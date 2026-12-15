// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ChatResponse } from "@/lib/chat-types";
import { CONNECTION_ERROR, WELCOME_MESSAGE, useChat } from "./use-chat";

function replyWith(body: ChatResponse, status = 200) {
  return vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
}

/** A fetch that waits until the test lets it answer. */
function heldReply(body: ChatResponse) {
  let release = () => {};
  const fetchImpl = vi.fn<typeof fetch>(
    () =>
      new Promise((resolve) => {
        release = () => resolve(new Response(JSON.stringify(body)));
      }),
  );
  return { fetchImpl, release: () => release() };
}

describe("useChat", () => {
  it("starts with the welcome message and the suggestions", () => {
    const { result } = renderHook(() => useChat());

    expect(result.current.messages).toEqual([WELCOME_MESSAGE]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.showSuggestions).toBe(true);
  });

  it("sends the conversation without the welcome message and adds the reply", async () => {
    const fetchImpl = replyWith({
      text: "Certainly.",
      activeWidget: "timeline",
      origin: "model",
    });
    const onWidget = vi.fn();
    const { result } = renderHook(() => useChat({ fetchImpl, onWidget }));

    await act(() => result.current.sendMessage("  Walk me through it  "));

    const [, init] = fetchImpl.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      messages: [{ role: "user", content: "Walk me through it" }],
    });
    expect(result.current.messages.slice(1)).toMatchObject([
      { role: "user", content: "Walk me through it" },
      {
        role: "assistant",
        content: "Certainly.",
        widget: "timeline",
        origin: "model",
      },
    ]);
    expect(onWidget).toHaveBeenCalledWith("timeline");
    expect(result.current.showSuggestions).toBe(false);
  });

  it("ignores blank questions", async () => {
    const fetchImpl = replyWith({
      text: "Hi",
      activeWidget: null,
      origin: "model",
    });
    const { result } = renderHook(() => useChat({ fetchImpl }));

    await act(() => result.current.sendMessage("   "));

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.current.messages).toHaveLength(1);
  });

  it("sends one question at a time", async () => {
    const { fetchImpl, release } = heldReply({
      text: "First.",
      activeWidget: null,
      origin: "model",
    });
    const { result } = renderHook(() => useChat({ fetchImpl }));

    let first!: Promise<void>;
    act(() => {
      first = result.current.sendMessage("One");
    });
    expect(result.current.isLoading).toBe(true);
    await act(() => result.current.sendMessage("Two"));
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    await act(async () => {
      release();
      await first;
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("offers the suggestions again when it can't connect", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() => useChat({ fetchImpl }));

    await act(() => result.current.sendMessage("Hello?"));

    expect(result.current.messages.at(-1)).toMatchObject({
      content: CONNECTION_ERROR,
      origin: "unavailable",
    });
    expect(result.current.showSuggestions).toBe(true);
  });

  it("drops a reply that arrives after New chat", async () => {
    const { fetchImpl, release } = heldReply({
      text: "Too late.",
      activeWidget: "timeline",
      origin: "model",
    });
    const onWidget = vi.fn();
    const { result } = renderHook(() => useChat({ fetchImpl, onWidget }));

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.sendMessage("Slow question");
    });
    act(() => result.current.reset());
    await act(async () => {
      release();
      await pending;
    });

    expect(result.current.messages).toEqual([WELCOME_MESSAGE]);
    expect(result.current.isLoading).toBe(false);
    expect(onWidget).not.toHaveBeenCalled();
  });
});
