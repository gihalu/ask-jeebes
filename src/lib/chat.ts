import type { ChatMessage } from "./chat-types";

/** Limits that keep a public endpoint from being used to run up the API bill. */
export const MAX_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 1_000;
/**
 * Earlier replies come back as history. They are clipped rather than
 * rejected, so one long answer can't break the rest of the conversation.
 */
export const MAX_ASSISTANT_LENGTH = 2_000;

export type ValidationResult =
  { ok: true; messages: ChatMessage[] } | { ok: false; error: string };

/**
 * Checks an untrusted request body and returns the conversation in a
 * known-good shape. Only the most recent MAX_MESSAGES turns are kept.
 */
export function validateChatRequest(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || !("messages" in body)) {
    return { ok: false, error: "Expected a JSON body with a messages array." };
  }

  const { messages } = body as { messages: unknown };
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: "messages must be a non-empty array." };
  }

  const cleaned: ChatMessage[] = [];
  for (const message of messages.slice(-MAX_MESSAGES)) {
    if (typeof message !== "object" || message === null) {
      return { ok: false, error: "Each message must be an object." };
    }
    const { role, content } = message as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") {
      return {
        ok: false,
        error: 'Each message role must be "user" or "assistant".',
      };
    }
    if (typeof content !== "string" || content.trim() === "") {
      return {
        ok: false,
        error: "Each message needs non-empty string content.",
      };
    }
    if (role === "user" && content.length > MAX_MESSAGE_LENGTH) {
      return {
        ok: false,
        error: `Messages are limited to ${MAX_MESSAGE_LENGTH} characters.`,
      };
    }
    const text = content.trim();
    cleaned.push({
      role,
      content:
        role === "assistant" ? text.slice(0, MAX_ASSISTANT_LENGTH) : text,
    });
  }

  // Gemini expects a conversation to open with a user turn, so drop any
  // leading assistant turns (such as the UI's welcome message).
  const firstUser = cleaned.findIndex((m) => m.role === "user");
  if (firstUser === -1) {
    return {
      ok: false,
      error: "The conversation needs at least one user message.",
    };
  }

  return { ok: true, messages: cleaned.slice(firstUser) };
}

/** Converts our message shape to the shape the Gemini SDK expects. */
export function toGeminiContents(messages: ChatMessage[]) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));
}
