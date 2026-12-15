"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle, Copy, Loader2, Play, Terminal } from "lucide-react";

import { MAX_MESSAGE_LENGTH } from "@/lib/chat";
import type { ChatRequest } from "@/lib/chat-types";
import { WidgetCard } from "./WidgetCard";

const DEFAULT_QUESTION = "Greetings, Jeebes! What does Aaron work on?";

const RESPONSE_SHAPE = `{
  "text": string,
  "activeWidget": "timeline" | "highlights" | "skills-matrix" | "api-sandbox" | "architecture" | null,
  "origin": "model" | "backup" | "saved" | "prepared" | "unavailable" | "error"
}`;

interface LiveResult {
  status: number;
  body: string;
}

function buildRequest(question: string): ChatRequest {
  return { messages: [{ role: "user", content: question }] };
}

/** A small, working client for the same endpoint the chat uses. */
export function ApiSandboxWidget() {
  const [question, setQuestion] = useState(DEFAULT_QUESTION);
  const [result, setResult] = useState<LiveResult | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const request = buildRequest(question.trim() || DEFAULT_QUESTION);

  const handleSend = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const data: unknown = await response.json();
      setResult({
        status: response.status,
        body: JSON.stringify(data, null, 2),
      });
    } catch (error) {
      setResult({ status: 0, body: String(error) });
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async () => {
    // Single quotes inside the JSON would end the shell string early.
    const payload = JSON.stringify(request).replaceAll("'", "'\\''");
    const command = `curl -X POST ${window.location.origin}/api/chat -H "Content-Type: application/json" -d '${payload}'`;
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch (error) {
      console.error("Could not copy to the clipboard:", error);
    }
  };

  const statusTone =
    result && result.status >= 200 && result.status < 300
      ? "border-emerald-400 bg-emerald-400 text-slate-950"
      : "border-red-400 bg-red-400 text-slate-950";

  return (
    <WidgetCard
      id="api"
      source="api-sandbox"
      icon={Terminal}
      title="API"
      description="The chat runs on one JSON endpoint. Send it a question here, or copy the request as curl."
    >
      <form onSubmit={handleSend} className="space-y-3">
        <label
          htmlFor="api-question"
          className="block text-base font-medium text-slate-200"
        >
          Question
        </label>
        <input
          id="api-question"
          type="text"
          value={question}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded-lg border border-slate-500 bg-slate-800 px-4 py-3 text-base text-white focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={isSending}
            className="flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 disabled:bg-slate-700 disabled:text-slate-300"
          >
            {isSending ? (
              <Loader2
                aria-hidden
                className="h-4 w-4 motion-safe:animate-spin"
              />
            ) : (
              <Play aria-hidden className="h-4 w-4" />
            )}
            {isSending ? "Sending..." : "Send request"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-2 rounded-lg border border-slate-500 px-4 py-2 text-sm text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {copied ? (
              <CheckCircle aria-hidden className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy aria-hidden className="h-4 w-4" />
            )}
            <span aria-live="polite">{copied ? "Copied" : "Copy as curl"}</span>
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-5 font-mono text-sm">
        <div>
          <h3 className="mb-2 flex items-center gap-2 font-sans text-base font-medium text-slate-200">
            Request
            <span className="rounded bg-emerald-400 px-2 py-0.5 font-mono text-xs font-semibold text-slate-950">
              POST /api/chat
            </span>
          </h3>
          <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-4 leading-relaxed text-slate-100">
            {JSON.stringify(request, null, 2)}
          </pre>
        </div>

        <div aria-live="polite">
          <h3 className="mb-2 flex items-center gap-2 font-sans text-base font-medium text-slate-200">
            Response
            {result && (
              <span
                className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold ${statusTone}`}
              >
                {result.status || "Network error"}
              </span>
            )}
          </h3>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-700 bg-slate-950 p-4 leading-relaxed text-slate-200">
            {result ? result.body : RESPONSE_SHAPE}
          </pre>
        </div>
      </div>
    </WidgetCard>
  );
}
