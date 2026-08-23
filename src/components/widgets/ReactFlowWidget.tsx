"use client";

import { motion } from "motion/react";
import { Workflow, ArrowRight } from "lucide-react";

interface ReactFlowWidgetProps {
  payload?: any;
}

const NODES = [
  { id: "1", title: "User Query", desc: "Next.js App Router UI", color: "border-blue-500/40 bg-blue-500/10" },
  { id: "2", title: "Serverless Route", desc: "POST /api/chat Route Handler", color: "border-amber-500/40 bg-amber-500/10" },
  { id: "3", title: "Gemini AI Engine", desc: "Structured Output Prompting", color: "border-purple-500/40 bg-purple-500/10" },
  { id: "4", title: "Dynamic Viewport", desc: "Framer Motion Dynamic Widgets", color: "border-emerald-500/40 bg-emerald-500/10" },
];

export function ReactFlowWidget({ payload }: ReactFlowWidgetProps) {
  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-zinc-900/60 rounded-xl border border-amber-500/20 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-6 border-b border-amber-500/10 pb-4">
        <Workflow className="w-5 h-5 text-amber-400" />
        <h2 className="text-lg font-serif font-semibold text-amber-100 tracking-wide">
          System Architecture Diagram
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {NODES.map((node, idx) => (
          <motion.div
            key={node.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1, duration: 0.3 }}
            className={`p-4 rounded-lg border ${node.color} relative group flex flex-col justify-between`}
          >
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400/80">
                Node 0{node.id}
              </span>
              <h3 className="text-sm font-medium text-amber-50 mt-1">{node.title}</h3>
              <p className="text-xs text-zinc-400 mt-1">{node.desc}</p>
            </div>
            {idx < NODES.length - 1 && (
              <ArrowRight className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 text-amber-500/40 w-4 h-4 z-10" />
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
