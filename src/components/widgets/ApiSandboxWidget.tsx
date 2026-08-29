"use client";

import { useState } from "react";
import { Terminal, Play, CheckCircle } from "lucide-react";

interface ApiSandboxWidgetProps {
  payload?: any;
}

export function ApiSandboxWidget({ payload }: ApiSandboxWidgetProps) {
  const [copied, setCopied] = useState(false);
  const sampleEndpoint = payload?.endpoint || "POST /api/chat";
  const sampleBody =
    payload?.body ||
    JSON.stringify(
      { messages: [{ role: "user", content: "Greetings Jeebes!" }] },
      null,
      2,
    );

  const handleCopy = () => {
    navigator.clipboard.writeText(
      `curl -X POST https://ask-jeebes.vercel.app${sampleEndpoint} -H "Content-Type: application/json" -d '${sampleBody}'`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-serif font-semibold text-slate-100 tracking-wide">
            Interactive API Sandbox
          </h2>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs font-medium text-amber-300 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 px-3 py-1.5 rounded-md transition-colors"
        >
          {copied ? (
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          <span>{copied ? "Copied curl!" : "Copy curl"}</span>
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
          <span className="text-amber-300 font-mono">// Request Payload</span>
          <pre className="mt-1 p-3 bg-slate-900/90 rounded border border-slate-800 text-slate-200 overflow-x-auto leading-relaxed">
            {sampleBody}
          </pre>
        </div>
        <div>
          <span className="text-amber-300 font-mono">
            // Expected Butler Response Schema
          </span>
          <pre className="mt-1 p-3 bg-slate-900/90 rounded border border-slate-800 text-slate-300 overflow-x-auto leading-relaxed">
            {`{\n  "text": "At your service...",\n  "activeWidget": "timeline" | "skills-matrix" | ...,\n  "widgetPayload": {}\n}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
