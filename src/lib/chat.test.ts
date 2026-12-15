import { describe, expect, it } from "vitest";

import {
  MAX_ASSISTANT_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
  toGeminiContents,
  validateChatRequest,
} from "./chat";
import { isWidgetId } from "./chat-types";

const user = (content: string) => ({ role: "user", content });
const assistant = (content: string) => ({ role: "assistant", content });

describe("validateChatRequest", () => {
  it("accepts a well-formed conversation and trims whitespace", () => {
    const result = validateChatRequest({ messages: [user("  Hello  ")] });
    expect(result).toEqual({
      ok: true,
      messages: [{ role: "user", content: "Hello" }],
    });
  });

  it.each([
    ["a missing body", undefined],
    ["a body without messages", {}],
    ["an empty messages array", { messages: [] }],
    ["an unknown role", { messages: [{ role: "system", content: "hi" }] }],
    ["empty content", { messages: [user("   ")] }],
    ["non-string content", { messages: [{ role: "user", content: 42 }] }],
  ])("rejects %s", (_label, body) => {
    expect(validateChatRequest(body).ok).toBe(false);
  });

  it("clips long earlier replies instead of rejecting the conversation", () => {
    const result = validateChatRequest({
      messages: [
        user("Hi"),
        assistant("y".repeat(MAX_ASSISTANT_LENGTH + 50)),
        user("More, please"),
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.messages[1].content).toHaveLength(MAX_ASSISTANT_LENGTH);
    }
  });

  it("rejects questions over the length limit", () => {
    const result = validateChatRequest({
      messages: [user("x".repeat(MAX_MESSAGE_LENGTH + 1))],
    });
    expect(result.ok).toBe(false);
  });

  it("drops leading assistant turns so the conversation opens with the user", () => {
    const result = validateChatRequest({
      messages: [assistant("Welcome"), user("Hi")],
    });
    expect(result).toEqual({
      ok: true,
      messages: [{ role: "user", content: "Hi" }],
    });
  });

  it("rejects a conversation with no user turn", () => {
    expect(validateChatRequest({ messages: [assistant("Welcome")] }).ok).toBe(
      false,
    );
  });

  it(`keeps only the most recent ${MAX_MESSAGES} messages`, () => {
    const messages = Array.from({ length: MAX_MESSAGES + 5 }, (_, i) =>
      i % 2 === 0 ? user(`q${i}`) : assistant(`a${i}`),
    );
    const result = validateChatRequest({ messages });
    if (!result.ok) throw new Error(result.error);
    expect(result.messages.length).toBeLessThanOrEqual(MAX_MESSAGES);
    expect(result.messages.at(-1)?.content).toBe(`q${MAX_MESSAGES + 4}`);
    expect(result.messages[0].role).toBe("user");
  });
});

describe("toGeminiContents", () => {
  it("maps assistant turns to the model role", () => {
    expect(
      toGeminiContents([
        { role: "user", content: "Hi" },
        { role: "assistant", content: "Good day" },
      ]),
    ).toEqual([
      { role: "user", parts: [{ text: "Hi" }] },
      { role: "model", parts: [{ text: "Good day" }] },
    ]);
  });
});

describe("isWidgetId", () => {
  it("accepts known widgets and rejects anything else", () => {
    expect(isWidgetId("timeline")).toBe(true);
    expect(isWidgetId("react-flow")).toBe(false);
    expect(isWidgetId(null)).toBe(false);
  });
});
