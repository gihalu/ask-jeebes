import type { ChatMessage, WidgetId } from "./chat-types";
import { normalizeQuestion } from "./questions";

export interface SavedAnswer {
  text: string;
  activeWidget: WidgetId | null;
}

/** How long a saved answer is reused before Gemini is asked again. */
export const SAVED_ANSWER_TTL_MS = 6 * 60 * 60 * 1000;

/** The most answers kept; the oldest is dropped first. */
export const MAX_SAVED_ANSWERS = 200;

/**
 * Only an opening question is saved. A follow-up depends on the earlier
 * turns, so the same words can need a different answer.
 */
export function cacheKeyFor(messages: ChatMessage[]): string | null {
  if (messages.length !== 1 || messages[0].role !== "user") return null;
  return normalizeQuestion(messages[0].content) || null;
}

/**
 * A small in-memory cache of Gemini answers, so the many visitors who click
 * the same suggested question don't each spend a request from the free tier.
 * It lives as long as the server instance does, which on Vercel is minutes
 * to hours, and that is enough to absorb bursts.
 */
export class AnswerCache {
  private readonly entries = new Map<
    string,
    { answer: SavedAnswer; expires: number }
  >();

  constructor(
    private readonly maxEntries = MAX_SAVED_ANSWERS,
    private readonly ttlMs = SAVED_ANSWER_TTL_MS,
  ) {}

  get(key: string): SavedAnswer | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (Date.now() >= entry.expires) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.answer;
  }

  set(key: string, answer: SavedAnswer) {
    // Re-inserting moves the key to the end, so the first key is the oldest.
    this.entries.delete(key);
    this.entries.set(key, { answer, expires: Date.now() + this.ttlMs });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  clear() {
    this.entries.clear();
  }

  get size() {
    return this.entries.size;
  }
}
