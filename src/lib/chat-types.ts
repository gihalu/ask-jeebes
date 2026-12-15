/**
 * Types shared by the chat UI (src/app/page.tsx) and the chat API route
 * (src/app/api/chat/route.ts), so both sides agree on the wire format.
 */

/** Every widget the right-hand viewport can show. */
export const WIDGET_IDS = [
  "timeline",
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

/** What POST /api/chat always returns, on success and on error. */
export interface ChatResponse {
  text: string;
  activeWidget: WidgetId | null;
}
