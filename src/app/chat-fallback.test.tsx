// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { ChatResponse } from "@/lib/chat-types";
import Home from "./page";

beforeAll(() => {
  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
  Element.prototype.scrollIntoView ??= () => {};
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function answerWith(body: ChatResponse, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

async function ask(question: string) {
  render(<Home />);
  const input = screen.getByRole("textbox", { name: "Ask Jeebes a question" });
  await act(async () => {
    fireEvent.change(input, { target: { value: question } });
    fireEvent.submit(input.closest("form")!);
  });
}

describe("when Gemini is unavailable", () => {
  it("labels a prepared answer so visitors know it wasn't live", async () => {
    answerWith({
      text: "Prepared text.",
      activeWidget: "skills-matrix",
      origin: "prepared",
    });
    await ask("What's Aaron's tech stack?");

    expect(screen.getByText("Prepared text.")).toBeTruthy();
    expect(
      screen.getByText("Prepared answer, while the live model is unavailable."),
    ).toBeTruthy();
  });

  it("offers the suggested questions again after an answer it couldn't give", async () => {
    answerWith(
      { text: "Down.", activeWidget: null, origin: "unavailable" },
      503,
    );
    await ask("Something unusual");

    expect(screen.getByText("Try asking")).toBeTruthy();
  });

  it("shows no label or suggestions after a live answer", async () => {
    answerWith({ text: "Live.", activeWidget: null, origin: "model" });
    await ask("Something unusual");

    expect(screen.queryByText(/Prepared answer/)).toBeNull();
    expect(screen.queryByText("Try asking")).toBeNull();
  });
});
