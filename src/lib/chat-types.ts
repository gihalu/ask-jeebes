/**
 * Types shared by the chat UI (src/hooks/use-chat.ts) and the chat API route
 * (src/app/api/chat/route.ts), so both sides agree on the wire format.
 */

/** Every widget the right-hand viewport can show. */
export const WIDGET_IDS = [
  "timeline",
  "highlights",
  "skills-matrix",
  "api-sandbox",
  "architecture",
] as const;

export type WidgetId = (typeof WIDGET_IDS)[number];

export function isWidgetId(value: unknown): value is WidgetId {
  return (
    typeof value === "string" &&
    (WIDGET_IDS as readonly string[]).includes(value)
  );
}

/** One turn of conversation as the client sends it to POST /api/chat. */
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
}

/**
 * Where a reply came from:
 * - "model": the first-choice model answered just now: gpt-oss-120b on
 *   Cerebras, or Gemini when no Cerebras key is set.
 * - "backup": Cerebras failed or was busy, and Gemini answered instead.
 * - "saved": a recent model answer to the same first question, reused.
 * - "prepared": no model was available, so a written-ahead answer to a
 *   suggested question was used.
 * - "unavailable": no model was available and no prepared answer fit.
 * - "error": the request itself was invalid.
 */
export type AnswerOrigin =
  "model" | "backup" | "saved" | "prepared" | "unavailable" | "error";

/** What POST /api/chat always returns, on success and on error. */
export interface ChatResponse {
  text: string;
  activeWidget: WidgetId | null;
  origin: AnswerOrigin;
}
