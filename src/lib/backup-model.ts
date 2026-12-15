import {
  isWidgetId,
  WIDGET_IDS,
  type ChatMessage,
  type WidgetId,
} from "./chat-types";

/**
 * A second model from another provider, tried when every Gemini model fails.
 * It speaks the OpenAI-compatible chat completions format, which most
 * providers offer, so it needs no extra package: plain fetch is enough.
 * Cerebras is the default because it answers in about a second and its free
 * tier allows a 65K-token context, enough for the whole resume.
 */
export const DEFAULT_BACKUP_BASE_URL = "https://api.cerebras.ai/v1";
export const DEFAULT_BACKUP_MODEL = "gpt-oss-120b";

/** How long to wait on the backup model before giving up. */
export const BACKUP_TIMEOUT_MS = 10_000;

/** Room for the model's short reasoning plus a reply of up to 150 words. */
const MAX_COMPLETION_TOKENS = 2_048;

/** Stands in for "no widget", because strict schemas need every field. */
const NO_WIDGET = "none";

export interface BackupConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

/** Reads the backup settings, or returns null when no key is set. */
export function backupConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): BackupConfig | null {
  const apiKey = env.BACKUP_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (env.BACKUP_BASE_URL?.trim() || DEFAULT_BACKUP_BASE_URL).replace(
      /\/+$/,
      "",
    ),
    model: env.BACKUP_MODEL?.trim() || DEFAULT_BACKUP_MODEL,
  };
}

/** The same reply shape as Gemini's, in JSON Schema for strict decoding. */
const RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "jeebes_reply",
    strict: true,
    schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description:
            "Polite, witty, formal butler persona response, capped at 150 words.",
        },
        activeWidget: {
          type: "string",
          enum: [...WIDGET_IDS, NO_WIDGET],
          description: `Widget to show alongside the response, or "${NO_WIDGET}".`,
        },
      },
      required: ["text", "activeWidget"],
      additionalProperties: false,
    },
  },
} as const;

export interface BackupAnswer {
  text: string;
  activeWidget: WidgetId | null;
}

/** An HTTP error from the provider, with its status for the logs. */
export class BackupModelError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "BackupModelError";
  }
}

/**
 * Asks the backup model the same question with the same system prompt.
 * Throws BackupModelError on an HTTP error or a reply it can't read.
 */
export async function askBackupModel(
  config: BackupConfig,
  systemPrompt: string,
  messages: ChatMessage[],
  fetchImpl: typeof fetch = fetch,
): Promise<BackupAnswer> {
  const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map(({ role, content }) => ({ role, content })),
      ],
      response_format: RESPONSE_FORMAT,
      // Looking facts up in a resume needs little reasoning, and low keeps
      // the reply fast.
      reasoning_effort: "low",
      max_completion_tokens: MAX_COMPLETION_TOKENS,
    }),
    signal: AbortSignal.timeout(BACKUP_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new BackupModelError(
      `${config.model}: HTTP ${response.status}`,
      response.status,
    );
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new BackupModelError(`${config.model}: empty reply`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new BackupModelError(`${config.model}: reply was not JSON`);
  }
  const { text, activeWidget } = (parsed ?? {}) as Record<string, unknown>;
  if (typeof text !== "string" || !text.trim()) {
    throw new BackupModelError(`${config.model}: reply had no text`);
  }
  return {
    text,
    activeWidget: isWidgetId(activeWidget) ? activeWidget : null,
  };
}
