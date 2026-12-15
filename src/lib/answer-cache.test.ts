import { afterEach, describe, expect, it, vi } from "vitest";

import { AnswerCache, cacheKeyFor } from "./answer-cache";

const answer = { text: "Indeed.", activeWidget: null };

describe("cacheKeyFor", () => {
  it("keys an opening question by its normalized words", () => {
    expect(cacheKeyFor([{ role: "user", content: "What's Up?" }])).toBe(
      "whats up",
    );
  });

  it("doesn't key follow-ups or punctuation-only questions", () => {
    expect(
      cacheKeyFor([
        { role: "user", content: "Hi" },
        { role: "assistant", content: "Hello" },
        { role: "user", content: "More" },
      ]),
    ).toBeNull();
    expect(cacheKeyFor([{ role: "user", content: "???" }])).toBeNull();
  });
});

describe("AnswerCache", () => {
  afterEach(() => vi.useRealTimers());

  it("returns a saved answer until it expires", () => {
    vi.useFakeTimers();
    const cache = new AnswerCache(10, 1_000);
    cache.set("q", answer);
    expect(cache.get("q")).toEqual(answer);
    vi.advanceTimersByTime(1_000);
    expect(cache.get("q")).toBeUndefined();
  });

  it("drops the oldest answer when full", () => {
    const cache = new AnswerCache(2);
    cache.set("a", answer);
    cache.set("b", answer);
    cache.set("a", answer); // a is now the newest
    cache.set("c", answer);
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toEqual(answer);
    expect(cache.size).toBe(2);
  });
});
