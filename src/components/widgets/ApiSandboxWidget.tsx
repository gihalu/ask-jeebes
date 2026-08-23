"use client";

import { useState } from "react";
import { Terminal, Play, CheckCircle } from "lucide-react";

interface ApiSandboxWidgetProps {
  payload?: any;
}

export function ApiSandboxWidget({ payload }: ApiSandboxWidgetProps) {
  const [copied, setCopied] = useState(false);
  const sampleEndpoint = payload?.endpoint || "POST /api/chat";
  const sampleBody = payload?.body || JSON.stringify({ messages: [{ role: "user", content: "Greetings Jeebes!" }] }, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(`curl -X POST https://ask-jeebes.vercel.app${sampleEndpoint} -H "Content-Type: application/json" -d '${sampleBody}'`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-zinc-900/60 rounded-xl border border-amber-500/20 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-4 border-b border-amber-500/10 pb-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-serif font-semibold text-amber-100 tracking-wide">
            Interactive API Sandbox
          </h2>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-md transition-colors"
        >
          {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Play className="w-3.5 h-3.5" />}
          <span>{copied ? "Copied curl!" : "Copy curl"}</span>
        </button>
      </div>

      <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 font-mono text-xs text-zinc-300 space-y-3">
        <div className="flex items-center gap-2 text-emerald-400 border-b border-zinc-800/80 pb-2">
          <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px]">POST</span>
          <span>/api/chat</span>
        </div>
        <div>
          <span className="text-amber-400/80">// Request Payload</span>
          <pre className="mt-1 p-3 bg-zinc-900/80 rounded border border-zinc-800 text-amber-100/90 overflow-x-auto">
            {sampleBody}
          </pre>
        </div>
        <div>
          <span className="text-amber-400/80">// Expected Butler Response Schema</span>
          <pre className="mt-1 p-3 bg-zinc-900/80 rounded border border-zinc-800 text-zinc-400 overflow-x-auto">
            {`{\n  "text": "At your service...",\n  "activeWidget": "timeline" | "skills-matrix" | ...,\n  "widgetPayload": {}\n}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
