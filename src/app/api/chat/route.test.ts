import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
const clientOptions = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
      constructor(options: unknown) {
        clientOptions(options);
      }
    },
  };
});

const {
  POST,
  candidateModels,
  resetChatState,
  GEMINI_API_VERSION,
  MIN_MODEL_TIMEOUT_MS,
  MODEL_TIMEOUT_MS,
  OUTAGE_COOLDOWN_MS,
  THINKING_LEVEL,
  TOTAL_BUDGET_MS,
} = await import("./route");
const { CEREBRAS_TIMEOUT_MS } = await import("@/lib/cerebras");
const { PREPARED_ANSWERS, UNAVAILABLE_REPLY } =
  await import("@/data/prepared-answers");

function chatRequest(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const question = {
  messages: [{ role: "user", content: "What's your experience?" }],
};

describe("candidateModels", () => {
  it("puts GEMINI_MODEL first and ends on the latest alias", () => {
    const models = candidateModels("my-model");
    expect(models[0]).toBe("my-model");
    expect(models.at(-1)).toBe("gemini-flash-latest");
  });

  it("spans several Flash generations, so one tier or retirement can't break the chat", () => {
    const models = candidateModels(undefined);
    expect(models).toContain("gemini-3.5-flash");
    expect(models).toContain("gemini-3.1-flash-lite");
    expect(models.length).toBeGreaterThanOrEqual(5);
  });

  it("ignores a blank override and drops duplicates", () => {
    expect(candidateModels("  ")).toEqual(candidateModels(undefined));
    const withDuplicate = candidateModels("gemini-3.6-flash");
    expect(new Set(withDuplicate).size).toBe(withDuplicate.length);
  });
});

describe("POST /api/chat", () => {
  beforeEach(() => {
    resetChatState();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("CEREBRAS_API_KEY", "");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    generateContent.mockReset();
    clientOptions.mockReset();
  });

  it("returns the model's reply and a known widget", async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ text: "Indeed.", activeWidget: "timeline" }),
    });

    const response = await POST(chatRequest(question));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      text: "Indeed.",
      activeWidget: "timeline",
      origin: "model",
    });
  });

  it("drops a widget id the UI doesn't know", async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ text: "Indeed.", activeWidget: "made-up" }),
    });

    const body = await (await POST(chatRequest(question))).json();
    expect(body.activeWidget).toBeNull();
  });

  it("falls back to the next model when one fails", async () => {
    generateContent
      .mockRejectedValueOnce(new Error("model unavailable"))
      .mockResolvedValueOnce({
        text: JSON.stringify({ text: "Second time lucky." }),
      });

    const response = await POST(chatRequest(question));

    expect(response.status).toBe(200);
    expect((await response.json()).text).toBe("Second time lucky.");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("calls the v1beta API with a per-model timeout", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ text: "Hi" }) });

    await POST(chatRequest(question));

    expect(GEMINI_API_VERSION).toBe("v1beta");
    expect(clientOptions).toHaveBeenCalledWith(
      expect.objectContaining({
        apiVersion: "v1beta",
        httpOptions: { timeout: MODEL_TIMEOUT_MS },
      }),
    );
  });

  it("asks for low thinking, so answers come back inside the deadline", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ text: "Hi" }) });

    await POST(chatRequest(question));

    expect(THINKING_LEVEL).toBe("LOW");
    expect(generateContent.mock.calls[0][0].config.thinkingConfig).toEqual({
      thinkingLevel: "LOW",
    });
  });

  it("tells the model where each skill was used and not to guess an employer", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ text: "Hi" }) });

    await POST(chatRequest(question));

    const prompt: string =
      generateContent.mock.calls[0][0].config.systemInstruction;
    expect(prompt).toContain("Never move work from one employer to another");
    expect(prompt).toMatch(
      /Nest\.js API gateway with GraphQL, and its OAuth 2\.0 sign-in with WebEAM Next over OpenID Connect \(BMW Manufacturing\)/,
    );
  });

  it("tries each model in order until one answers", async () => {
    generateContent
      .mockRejectedValueOnce(Object.assign(new Error("gone"), { status: 404 }))
      .mockRejectedValueOnce(Object.assign(new Error("gone"), { status: 404 }))
      .mockResolvedValueOnce({ text: JSON.stringify({ text: "Found one." }) });

    const response = await POST(chatRequest(question));

    expect(response.status).toBe(200);
    const tried = generateContent.mock.calls.map(([args]) => args.model);
    expect(tried).toEqual(candidateModels().slice(0, 3));
  });

  it("gives each model its own timeout and stops at the total budget", async () => {
    vi.useFakeTimers();
    try {
      // Every model hangs until its timeout, as a slow model would.
      generateContent.mockImplementation(
        ({ config }: { config: { httpOptions: { timeout: number } } }) =>
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("timed out")),
              config.httpOptions.timeout,
            ),
          ),
      );

      const pending = POST(chatRequest(question));
      await vi.advanceTimersByTimeAsync(TOTAL_BUDGET_MS + 1_000);
      const response = await pending;

      expect(response.status).toBe(503);
      const timeouts = generateContent.mock.calls.map(
        ([args]) => args.config.httpOptions.timeout,
      );
      // Gemini rejects a deadline under 10 seconds, so no model gets less,
      // and none gets more than the per-model timeout.
      expect(MIN_MODEL_TIMEOUT_MS).toBe(10_000);
      expect(
        timeouts.every(
          (t: number) => t >= MIN_MODEL_TIMEOUT_MS && t <= MODEL_TIMEOUT_MS,
        ),
      ).toBe(true);
      expect(timeouts[0]).toBe(MODEL_TIMEOUT_MS);
      expect(
        timeouts.reduce((a: number, b: number) => a + b, 0),
      ).toBeLessThanOrEqual(TOTAL_BUDGET_MS);
      expect(timeouts.length).toBeLessThan(candidateModels().length);
    } finally {
      vi.useRealTimers();
    }
  });

  it("says so plainly when every model fails and no prepared answer fits", async () => {
    generateContent.mockRejectedValue(new Error("down"));
    const response = await POST(chatRequest(question));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      text: UNAVAILABLE_REPLY,
      activeWidget: null,
      origin: "unavailable",
    });
  });

  it("answers a suggested question from its prepared answer when every model fails", async () => {
    generateContent.mockRejectedValue(new Error("down"));
    const response = await POST(
      chatRequest({
        messages: [{ role: "user", content: "whats aarons tech stack" }],
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ...PREPARED_ANSWERS["What's Aaron's tech stack?"],
      origin: "prepared",
    });
  });

  it("uses a prepared answer for a suggested question asked later in a chat", async () => {
    generateContent.mockRejectedValue(new Error("down"));
    const body = await (
      await POST(
        chatRequest({
          messages: [
            { role: "user", content: "Hello" },
            { role: "assistant", content: "Good day." },
            { role: "user", content: "How is this site built?" },
          ],
        }),
      )
    ).json();
    expect(body.origin).toBe("prepared");
    expect(body.activeWidget).toBe("architecture");
  });

  it("skips Gemini for a short while after every model failed, then tries again", async () => {
    vi.useFakeTimers();
    try {
      generateContent.mockRejectedValue(new Error("down"));
      await POST(chatRequest(question));
      const callsAfterOutage = generateContent.mock.calls.length;

      const during = await POST(chatRequest(question));
      expect(during.status).toBe(503);
      expect(generateContent).toHaveBeenCalledTimes(callsAfterOutage);

      vi.advanceTimersByTime(OUTAGE_COOLDOWN_MS);
      generateContent.mockResolvedValue({
        text: JSON.stringify({ text: "Back again." }),
      });
      const after = await (await POST(chatRequest(question))).json();
      expect(after).toMatchObject({ text: "Back again.", origin: "model" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("reuses an answer to the same opening question without calling Gemini", async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({ text: "Saved.", activeWidget: "timeline" }),
    });

    await POST(chatRequest(question));
    const again = await POST(
      chatRequest({
        messages: [{ role: "user", content: "  what's your EXPERIENCE " }],
      }),
    );

    expect(await again.json()).toEqual({
      text: "Saved.",
      activeWidget: "timeline",
      origin: "saved",
    });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("doesn't reuse answers to follow-up questions, which depend on the chat", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ text: "Hi" }) });
    const followUp = {
      messages: [
        { role: "user", content: "Hello" },
        { role: "assistant", content: "Good day." },
        { role: "user", content: "Tell me more" },
      ],
    };

    await POST(chatRequest(followUp));
    await POST(chatRequest(followUp));

    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("rejects an invalid conversation without calling the model", async () => {
    const response = await POST(chatRequest({ messages: [] }));
    expect(response.status).toBe(400);
    expect((await response.json()).origin).toBe("error");
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("still answers suggested questions when the API key is missing, without leaking details", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");

    const unknown = await POST(chatRequest(question));
    expect(unknown.status).toBe(503);
    expect(JSON.stringify(await unknown.json())).not.toContain(
      "GEMINI_API_KEY",
    );

    const suggested = await POST(
      chatRequest({
        messages: [{ role: "user", content: "How does Aaron work with AI?" }],
      }),
    );
    expect((await suggested.json()).origin).toBe("prepared");
    expect(generateContent).not.toHaveBeenCalled();
  });
});

describe("POST /api/chat with Cerebras first", () => {
  const cerebrasFetch = vi.fn<typeof fetch>();

  function cerebrasReplies(text: string, activeWidget = "none") {
    // A Response body can be read once, so each call gets a new one.
    cerebrasFetch.mockImplementation(async () =>
      Response.json({
        choices: [
          { message: { content: JSON.stringify({ text, activeWidget }) } },
        ],
      }),
    );
  }

  function cerebrasIsBusy() {
    cerebrasFetch.mockImplementation(
      async () => new Response("busy", { status: 429 }),
    );
  }

  beforeEach(() => {
    resetChatState();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("CEREBRAS_API_KEY", "cerebras-key");
    vi.stubGlobal("fetch", cerebrasFetch);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    generateContent.mockReset();
    cerebrasFetch.mockReset();
  });

  it("answers from Cerebras, with its widget, without calling Gemini", async () => {
    cerebrasReplies("Certainly.", "timeline");

    const response = await POST(chatRequest(question));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      text: "Certainly.",
      activeWidget: "timeline",
      origin: "model",
    });
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("gives the model Aaron's contact details for visitors who ask", async () => {
    cerebrasReplies("Certainly.", "none");

    await POST(chatRequest(question));

    const [, init] = cerebrasFetch.mock.calls[0];
    const { messages } = JSON.parse(String(init?.body)) as {
      messages: { role: string; content: string }[];
    };
    const system = messages.find((m) => m.role === "system")?.content ?? "";
    expect(system).toContain("gihalu@gmail.com");
    expect(system).toContain("https://www.linkedin.com/in/gihalu/");
  });

  it("asks Gemini when Cerebras is busy", async () => {
    cerebrasIsBusy();
    generateContent.mockResolvedValue({
      text: JSON.stringify({
        text: "Gemini here.",
        activeWidget: "skills-matrix",
      }),
    });

    const body = await (await POST(chatRequest(question))).json();

    expect(body).toEqual({
      text: "Gemini here.",
      activeWidget: "skills-matrix",
      origin: "backup",
    });
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Cerebras failed"),
    );
  });

  it("gives Gemini only the time Cerebras left inside the visitor's wait", async () => {
    vi.useFakeTimers();
    try {
      // Cerebras and every Gemini model hang until their timeouts.
      cerebrasFetch.mockImplementation(
        () =>
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("timed out")),
              CEREBRAS_TIMEOUT_MS,
            ),
          ),
      );
      generateContent.mockImplementation(
        ({ config }: { config: { httpOptions: { timeout: number } } }) =>
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error("timed out")),
              config.httpOptions.timeout,
            ),
          ),
      );

      const pending = POST(chatRequest(question));
      await vi.advanceTimersByTimeAsync(TOTAL_BUDGET_MS + 1_000);
      const response = await pending;

      expect(response.status).toBe(503);
      const geminiTime = generateContent.mock.calls
        .map(([args]) => args.config.httpOptions.timeout as number)
        .reduce((a, b) => a + b, 0);
      expect(geminiTime).toBeGreaterThan(0);
      expect(CEREBRAS_TIMEOUT_MS + geminiTime).toBeLessThanOrEqual(
        TOTAL_BUDGET_MS,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("still answers from Cerebras while Gemini is paused after an outage", async () => {
    cerebrasIsBusy();
    generateContent.mockRejectedValue(new Error("down"));
    await POST(chatRequest(question));
    const geminiCalls = generateContent.mock.calls.length;

    cerebrasReplies("Back on duty.");
    const body = await (
      await POST(
        chatRequest({ messages: [{ role: "user", content: "Another one" }] }),
      )
    ).json();

    expect(body).toMatchObject({ text: "Back on duty.", origin: "model" });
    expect(generateContent).toHaveBeenCalledTimes(geminiCalls);
  });

  it("answers from Cerebras when no Gemini key is set", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    cerebrasReplies("Cerebras alone.");
    const body = await (await POST(chatRequest(question))).json();
    expect(body.origin).toBe("model");
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("falls back to the prepared answers when both providers fail", async () => {
    cerebrasIsBusy();
    generateContent.mockRejectedValue(new Error("down"));

    const body = await (
      await POST(
        chatRequest({
          messages: [{ role: "user", content: "How is this site built?" }],
        }),
      )
    ).json();

    expect(body.origin).toBe("prepared");
  });

  it("saves a Cerebras answer to an opening question like any other", async () => {
    cerebrasReplies("Worth keeping.");
    await POST(chatRequest(question));

    const again = await (await POST(chatRequest(question))).json();

    expect(again).toMatchObject({ text: "Worth keeping.", origin: "saved" });
    expect(cerebrasFetch).toHaveBeenCalledTimes(1);
  });
});
