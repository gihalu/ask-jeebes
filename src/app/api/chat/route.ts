import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

import { toGeminiContents, validateChatRequest } from "@/lib/chat";
import { isWidgetId, WIDGET_IDS, type ChatResponse } from "@/lib/chat-types";

const RESUME_PATH = path.join(process.cwd(), "src", "data", "public-resume.md");

/**
 * The SDK defaults to the v1 API, which doesn't serve aliases such as
 * gemini-flash-latest or newer models. Google's own generateContent samples
 * use v1beta, so pin it here.
 */
export const GEMINI_API_VERSION = "v1beta";

/** How long to wait on one model before trying the next. */
export const MODEL_TIMEOUT_MS = 10_000;

/** How long a visitor waits in total before Jeebes gives up. */
export const TOTAL_BUDGET_MS = 25_000;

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
Answer only from the candidate details below. If the details don't cover a question, say so plainly rather than guessing.
`;

const GUIDELINES = `
GUIDELINES:
1. Maintain a polite, polished, and witty butler persona at all times.
2. Keep your conversational response ('text') under 150 words. Write plain sentences with no Markdown, because the chat shows text as is.
3. Set 'activeWidget' when a visual would help:
   - "timeline": career history, experience, or chronology.
   - "skills-matrix": technical skills, stacks, or expertise.
   - "api-sandbox": how this site's API works, or interactive API demos.
   - "architecture": how this site is built, system design, or workflows.
   Leave it out for general conversation.
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description:
        "Polite, witty, formal butler persona response, capped at 150 words.",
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
  status = 200,
  activeWidget: ChatResponse["activeWidget"] = null,
) {
  return NextResponse.json<ChatResponse>({ text, activeWidget }, { status });
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set.");
    return reply(
      "My deepest apologies, but I am not fully configured at present. Do try again later.",
      500,
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply("Pardon me, but I could not read that request.", 400);
  }

  const validation = validateChatRequest(body);
  if (!validation.ok) {
    return reply(
      `Pardon me, but there is a problem with that request: ${validation.error}`,
      400,
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: GEMINI_API_VERSION,
    // A busy model answers 503 at once and the loop moves on. A slow one is
    // cut off here so the visitor isn't left waiting on it.
    httpOptions: { timeout: MODEL_TIMEOUT_MS },
  });
  const systemInstruction = await getSystemPrompt();
  const contents = toGeminiContents(validation.messages);

  const failures: string[] = [];
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  for (const modelName of candidateModels()) {
    const remaining = deadline - Date.now();
    if (remaining < 1_000) {
      failures.push(`${modelName}: skipped, out of time`);
      continue;
    }
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          // The last models get whatever time is left, not a full slot.
          httpOptions: { timeout: Math.min(MODEL_TIMEOUT_MS, remaining) },
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      });

      const parsed: unknown = JSON.parse(response.text ?? "{}");
      const { text, activeWidget } = (parsed ?? {}) as Record<string, unknown>;

      return reply(
        typeof text === "string" && text.trim() ? text : "At your service.",
        200,
        isWidgetId(activeWidget) ? activeWidget : null,
      );
    } catch (error) {
      console.warn(`Model "${modelName}" failed:`, error);
      failures.push(`${modelName}: ${describeError(error)}`);
    }
  }

  // One line that names every model tried, so the cause is easy to spot in logs.
  console.error(`All Gemini models failed. ${failures.join(" | ")}`);

  return reply(
    "Pray forgive the unexpected intrusion of a minor technical malfunction. Do try me again in a moment.",
    502,
  );
}
