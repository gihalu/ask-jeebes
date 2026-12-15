import { describe, expect, it, vi } from "vitest";

import {
  askBackupModel,
  backupConfigFromEnv,
  BackupModelError,
  DEFAULT_BACKUP_BASE_URL,
  DEFAULT_BACKUP_MODEL,
  type BackupConfig,
} from "./backup-model";

const config: BackupConfig = {
  apiKey: "backup-key",
  baseUrl: "https://example.test/v1",
  model: "test-model",
};

const messages = [{ role: "user" as const, content: "What's your stack?" }];

function completion(content: string | null, status = 200) {
  return vi.fn<typeof fetch>().mockResolvedValue(
    new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
      status,
    }),
  );
}

describe("backupConfigFromEnv", () => {
  it("is off when no key is set", () => {
    expect(backupConfigFromEnv({})).toBeNull();
    expect(backupConfigFromEnv({ BACKUP_API_KEY: "  " })).toBeNull();
  });

  it("defaults to Cerebras when only a key is set", () => {
    expect(backupConfigFromEnv({ BACKUP_API_KEY: "k" })).toEqual({
      apiKey: "k",
      baseUrl: DEFAULT_BACKUP_BASE_URL,
      model: DEFAULT_BACKUP_MODEL,
    });
  });

  it("takes another provider's address and model, without a trailing slash", () => {
    expect(
      backupConfigFromEnv({
        BACKUP_API_KEY: "k",
        BACKUP_BASE_URL: "https://openrouter.ai/api/v1/",
        BACKUP_MODEL: "some/model",
      }),
    ).toEqual({
      apiKey: "k",
      baseUrl: "https://openrouter.ai/api/v1",
      model: "some/model",
    });
  });
});

describe("askBackupModel", () => {
  it("sends the system prompt, the chat and a strict reply schema", async () => {
    const fetchImpl = completion(
      JSON.stringify({ text: "Indeed.", activeWidget: "skills-matrix" }),
    );

    const answer = await askBackupModel(config, "PROMPT", messages, fetchImpl);

    expect(answer).toEqual({ text: "Indeed.", activeWidget: "skills-matrix" });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://example.test/v1/chat/completions");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer backup-key",
    );
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("test-model");
    expect(body.messages).toEqual([
      { role: "system", content: "PROMPT" },
      { role: "user", content: "What's your stack?" },
    ]);
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.reasoning_effort).toBe("low");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('turns "none" or an unknown widget into no widget', async () => {
    for (const activeWidget of ["none", "made-up"]) {
      const fetchImpl = completion(
        JSON.stringify({ text: "Hi", activeWidget }),
      );
      const answer = await askBackupModel(config, "P", messages, fetchImpl);
      expect(answer.activeWidget).toBeNull();
    }
  });

  it("names the model and the HTTP status when the provider refuses", async () => {
    const fetchImpl = completion(null, 429);
    await expect(
      askBackupModel(config, "P", messages, fetchImpl),
    ).rejects.toThrow(new BackupModelError("test-model: HTTP 429", 429));
  });

  it("rejects an empty reply, a reply that isn't JSON, and one with no text", async () => {
    for (const content of [null, "not json", JSON.stringify({ text: " " })]) {
      await expect(
        askBackupModel(config, "P", messages, completion(content)),
      ).rejects.toBeInstanceOf(BackupModelError);
    }
  });
});
