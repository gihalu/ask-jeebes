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
  GEMINI_API_VERSION,
  MODEL_TIMEOUT_MS,
  TOTAL_BUDGET_MS,
} = await import("./route");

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
    vi.stubEnv("GEMINI_API_KEY", "test-key");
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

      expect(response.status).toBe(502);
      const timeouts = generateContent.mock.calls.map(
        ([args]) => args.config.httpOptions.timeout,
      );
      expect(timeouts[0]).toBe(MODEL_TIMEOUT_MS);
      expect(
        timeouts.reduce((a: number, b: number) => a + b, 0),
      ).toBeLessThanOrEqual(TOTAL_BUDGET_MS);
      expect(timeouts.length).toBeLessThan(candidateModels().length);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns 502 when every model fails", async () => {
    generateContent.mockRejectedValue(new Error("down"));
    expect((await POST(chatRequest(question))).status).toBe(502);
  });

  it("rejects an invalid conversation without calling the model", async () => {
    const response = await POST(chatRequest({ messages: [] }));
    expect(response.status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("returns 500 without leaking details when the API key is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const response = await POST(chatRequest(question));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain(
      "GEMINI_API_KEY",
    );
  });
});
