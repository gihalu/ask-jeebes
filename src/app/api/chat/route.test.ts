import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});

const { POST } = await import("./route");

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
