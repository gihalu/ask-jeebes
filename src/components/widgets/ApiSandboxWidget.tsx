"use client";

import { useEffect, useState } from "react";
import { Terminal, Copy, CheckCircle } from "lucide-react";

import type { ChatRequest } from "@/lib/chat-types";

const SAMPLE_REQUEST: ChatRequest = {
  messages: [
    { role: "user", content: "Greetings, Jeebes! What does Aaron work on?" },
  ],
};
const SAMPLE_BODY = JSON.stringify(SAMPLE_REQUEST, null, 2);

const RESPONSE_SHAPE = `{
  "text": "At your service...",
  "activeWidget": "timeline" | "skills-matrix" | "api-sandbox" | "architecture" | null
}`;

export function ApiSandboxWidget() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    const command = `curl -X POST ${window.location.origin}/api/chat -H "Content-Type: application/json" -d '${JSON.stringify(SAMPLE_REQUEST)}'`;
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
    } catch (error) {
      console.error("Could not copy to the clipboard:", error);
    }
  };

  return (
    <section
      aria-labelledby="api-heading"
      className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Terminal aria-hidden className="w-5 h-5 text-amber-400" />
          <h2
            id="api-heading"
            className="text-lg font-serif font-semibold text-slate-100 tracking-wide"
          >
            Try the API
          </h2>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs font-medium text-amber-300 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 px-3 py-1.5 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          {copied ? (
            <CheckCircle aria-hidden className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy aria-hidden className="w-3.5 h-3.5" />
          )}
          <span aria-live="polite">
            {copied ? "Copied curl!" : "Copy curl"}
          </span>
        </button>
      </div>

      <div className="bg-slate-950 rounded-lg border border-slate-800/90 p-4 font-mono text-xs text-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-2">
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-semibold">
            POST
          </span>
          <span className="text-slate-200">/api/chat</span>
        </div>
        <div>
          <h3 className="text-amber-300">Request body</h3>
          <pre className="mt-1 p-3 bg-slate-900/90 rounded border border-slate-800 text-slate-200 overflow-x-auto leading-relaxed">
            {SAMPLE_BODY}
          </pre>
        </div>
        <div>
          <h3 className="text-amber-300">Response shape</h3>
          <pre className="mt-1 p-3 bg-slate-900/90 rounded border border-slate-800 text-slate-300 overflow-x-auto leading-relaxed">
            {RESPONSE_SHAPE}
          </pre>
        </div>
      </div>
    </section>
  );
}
