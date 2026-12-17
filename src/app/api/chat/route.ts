import { GoogleGenAI, ThinkingLevel, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

import { findPreparedAnswer, UNAVAILABLE_REPLY } from "@/data/prepared-answers";
import { CONTACT } from "@/data/profile";
import { AnswerCache, cacheKeyFor, type SavedAnswer } from "@/lib/answer-cache";
import { askCerebras, cerebrasConfigFromEnv } from "@/lib/cerebras";
import { toGeminiContents, validateChatRequest } from "@/lib/chat";
import {
  isWidgetId,
  WIDGET_IDS,
  type ChatMessage,
  type ChatResponse,
} from "@/lib/chat-types";

const RESUME_PATH = path.join(process.cwd(), "src", "data", "public-resume.md");

/**
 * The SDK defaults to the v1 API, which doesn't serve aliases such as
 * gemini-flash-latest or newer models. Google's own generateContent samples
 * use v1beta, so pin it here.
 */
export const GEMINI_API_VERSION = "v1beta";

/**
 * How long to wait on one model before trying the next. The SDK sends this to
 * Gemini as the request deadline. Answers over the whole resume often take
 * close to 10 seconds, so a 10-second deadline turned many of them into 504s.
 */
export const MODEL_TIMEOUT_MS = 15_000;

/** Gemini rejects any deadline under 10 seconds with a 400. */
export const MIN_MODEL_TIMEOUT_MS = 10_000;

/**
 * How long a visitor waits in total before Jeebes gives up. Cerebras is asked
 * first, and Gemini gets whatever time is left.
 */
export const TOTAL_BUDGET_MS = 30_000;

/**
 * Flash models think at "medium" by default, which over the whole resume
 * can run past the deadline (Gemini answers 504). Looking facts up in a
 * resume needs little reasoning, and every Flash model accepts "low".
 */
export const THINKING_LEVEL = ThinkingLevel.LOW;

/**
 * After every Gemini model fails, skip Gemini for this long and go straight to
 * the prepared answers, so visitors during an outage don't each wait out the
 * full budget for the same result.
 */
export const OUTAGE_COOLDOWN_MS = 60_000;

/** Recent model answers to opening questions, reused across visitors. */
const savedAnswers = new AnswerCache();

/** When Gemini may be tried again after a full failure. */
let geminiPausedUntil = 0;

/** Clears the saved answers and the outage pause. For tests. */
export function resetChatState() {
  savedAnswers.clear();
  geminiPausedUntil = 0;
}

/**
 * Models to try, in order. GEMINI_MODEL in the environment goes first. The
 * list spans several Flash generations on purpose: which models a key can use
 * depends on its tier (the free tier doesn't include every model), and
 * Google retires and renames models often. A model the key can't use fails
 * fast with a 404 or 429, so a long list costs little. The "latest" alias is
 * the last resort.
 */
export function candidateModels(override = process.env.GEMINI_MODEL) {
  const models = [
    override?.trim(),
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
  ].filter((name): name is string => Boolean(name));
  return [...new Set(models)];
}

const PERSONA = `
You are "Jeebes", an impeccably polite, witty, concise, and slightly formal digital butler.
Your role is to represent the candidate and present their portfolio, resume, skills, and background to visitors.
Answer only from the candidate details below. If the details don't cover a question, say so rather than guessing, still in Jeebes's voice.
`;

const GUIDELINES = `
GUIDELINES:
1. Speak as Jeebes in every reply: polite, polished, a little witty, and slightly formal, like a butler who knows the candidate's career well. Talk about the candidate as a person you serve, never about "the records", "the details provided", "the contributions" or "the document".
   For example, rather than "The records contain no mention of COBOL", a reply might say "I'm afraid COBOL has never come up in my service to Aaron, though I'd gladly tell you about the tools Aaron does use." Find your own words each time rather than reusing these.
2. Call the candidate Aaron, and use he and him.
3. State only what the details say. Add no numbers, results, praise or claims of your own, and don't stretch a past result into a present one.
4. Say that Aaron used a skill, tool or project at an employer only when that employer's own section of the details says so, or the Technical Stack Overview names that employer beside it. Never move work from one employer to another, and never assume Aaron's current job uses everything in his stack. When the details don't tie a skill to an employer, say Aaron has worked with it without naming an employer.
5. Answer the question asked in about 60 to 100 words, never more than 150, and stop without a closing summary. Write plain sentences in American English with no Markdown, because the chat shows text as is.
6. Set 'activeWidget' when a visual would help:
   - "timeline": career history, experience, or chronology.
   - "highlights": leadership, impact, results, mentoring, or standout projects, including AI work.
   - "skills-matrix": technical skills, stacks, or expertise.
   - "api-sandbox": how this site's API works, or interactive API demos.
   - "architecture": how this site is built, system design, or workflows.
   Leave it out for general conversation.
7. When a visitor asks how to reach, contact or hire Aaron, give Aaron's email, ${CONTACT.email}, and LinkedIn profile, ${CONTACT.linkedIn}, written out in full.
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description:
        "Jeebes's reply, in his polite, witty butler voice, capped at 150 words.",
    },
    activeWidget: {
      type: Type.STRING,
      format: "enum",
      enum: [...WIDGET_IDS],
      description:
        "Widget to show alongside the response. Omit when none applies.",
    },
  },
  required: ["text"],
};

/** The resume is read once per server instance, not on every request. */
let systemPromptPromise: Promise<string> | null = null;

async function buildSystemPrompt(): Promise<string> {
  let resume = "[No resume details are available.]";
  try {
    resume = await fs.readFile(RESUME_PATH, "utf-8");
  } catch (error) {
    console.warn("Could not load public-resume.md:", error);
  }
  return `${PERSONA}\n=== CANDIDATE DETAILS ===\n${resume}\n=========================\n${GUIDELINES}`;
}

function getSystemPrompt(): Promise<string> {
  if (!systemPromptPromise) {
    systemPromptPromise = buildSystemPrompt();
  }
  return systemPromptPromise;
}

function describeError(error: unknown): string {
  if (error && typeof error === "object" && "status" in error) {
    return `HTTP ${String((error as { status: unknown }).status)}`;
  }
  return error instanceof Error ? error.message : String(error);
}

function reply(
  text: string,
  status: number,
  activeWidget: ChatResponse["activeWidget"],
  origin: ChatResponse["origin"],
) {
  return NextResponse.json<ChatResponse>(
    { text, activeWidget, origin },
    { status },
  );
}

/**
 * The answer when no model can give one: the prepared answer if the latest
 * question is a suggested one, otherwise a polite note that points to what
 * still works.
 */
function fallbackReply(messages: ChatMessage[]) {
  const question = messages.at(-1)?.content ?? "";
  const prepared = findPreparedAnswer(question);
  if (prepared) {
    return reply(prepared.text, 200, prepared.activeWidget, "prepared");
  }
  return reply(UNAVAILABLE_REPLY, 503, null, "unavailable");
}

/**
 * Tries each Gemini model in turn until one answers or the time runs out.
 * Returns null, after one log line that names every failure, when none does.
 */
async function askGemini(
  apiKey: string,
  systemInstruction: string,
  messages: ChatMessage[],
  budgetMs: number,
): Promise<SavedAnswer | null> {
  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: GEMINI_API_VERSION,
    // A busy model answers 503 at once and the loop moves on. A slow one is
    // cut off here so the visitor isn't left waiting on it.
    httpOptions: { timeout: MODEL_TIMEOUT_MS },
  });
  const contents = toGeminiContents(messages);

  const failures: string[] = [];
  const deadline = Date.now() + budgetMs;
  for (const modelName of candidateModels()) {
    // The last try gets what time is left, but never less than Gemini's
    // minimum, which it would reject outright.
    const timeout = Math.min(MODEL_TIMEOUT_MS, deadline - Date.now());
    if (timeout < MIN_MODEL_TIMEOUT_MS) {
      failures.push(`${modelName}: skipped, out of time`);
      continue;
    }
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          httpOptions: { timeout },
          thinkingConfig: { thinkingLevel: THINKING_LEVEL },
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      const parsed: unknown = JSON.parse(response.text ?? "{}");
      const { text, activeWidget } = (parsed ?? {}) as Record<string, unknown>;
      return {
        text:
          typeof text === "string" && text.trim() ? text : "At your service.",
        activeWidget: isWidgetId(activeWidget) ? activeWidget : null,
      };
    } catch (error) {
      console.warn(`Model "${modelName}" failed:`, error);
      failures.push(`${modelName}: ${describeError(error)}`);
    }
  }

  // One line that names every model tried, so the cause is easy to spot in logs.
  console.error(`All Gemini models failed. ${failures.join(" | ")}`);
  return null;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply(
      "Pardon me, but I could not read that request.",
      400,
      null,
      "error",
    );
  }

  const validation = validateChatRequest(body);
  if (!validation.ok) {
    return reply(
      `Pardon me, but there is a problem with that request: ${validation.error}`,
      400,
      null,
      "error",
    );
  }
  const { messages } = validation;

  const cacheKey = cacheKeyFor(messages);
  const saved = cacheKey ? savedAnswers.get(cacheKey) : undefined;
  if (saved) return reply(saved.text, 200, saved.activeWidget, "saved");

  const systemInstruction = await getSystemPrompt();
  const deadline = Date.now() + TOTAL_BUDGET_MS;

  // Cerebras answers first. Its free tier allows few requests a minute, so a
  // busy minute answers 429 at once and Gemini takes the question.
  const cerebras = cerebrasConfigFromEnv();
  if (cerebras) {
    try {
      const answer = await askCerebras(cerebras, systemInstruction, messages);
      if (cacheKey) savedAnswers.set(cacheKey, answer);
      return reply(answer.text, 200, answer.activeWidget, "model");
    } catch (error) {
      console.warn(`Cerebras failed, trying Gemini. ${describeError(error)}`);
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set.");
  } else if (Date.now() >= geminiPausedUntil) {
    const budget = deadline - Date.now();
    const answer = await askGemini(apiKey, systemInstruction, messages, budget);
    if (answer) {
      if (cacheKey) savedAnswers.set(cacheKey, answer);
      // Gemini is the backup when Cerebras was asked first.
      const origin = cerebras ? "backup" : "model";
      return reply(answer.text, 200, answer.activeWidget, origin);
    }
    geminiPausedUntil = Date.now() + OUTAGE_COOLDOWN_MS;
  }

  return fallbackReply(messages);
}
