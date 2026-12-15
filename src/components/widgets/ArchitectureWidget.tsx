"use client";

import { motion } from "motion/react";
import { Workflow, ArrowRight } from "lucide-react";

/** How a question travels through this app, shown as four steps. */
const STEPS = [
  {
    title: "User Query",
    desc: "React client component (src/app/page.tsx)",
    color: "border-sky-500/40 bg-sky-950/40 text-sky-100",
  },
  {
    title: "Route Handler",
    desc: "POST /api/chat validates and trims the conversation",
    color: "border-amber-400/40 bg-amber-950/40 text-amber-100",
  },
  {
    title: "Gemini",
    desc: "Structured JSON output grounded in public-resume.md",
    color: "border-purple-500/40 bg-purple-950/40 text-purple-100",
  },
  {
    title: "Dynamic Viewport",
    desc: "Typed widget id picks a component, animated with Motion",
    color: "border-emerald-500/40 bg-emerald-950/40 text-emerald-100",
  },
];

export function ArchitectureWidget() {
  return (
    <section
      aria-labelledby="architecture-heading"
      className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-4">
        <Workflow aria-hidden className="w-5 h-5 text-amber-400" />
        <h2
          id="architecture-heading"
          className="text-lg font-serif font-semibold text-slate-100 tracking-wide"
        >
          How This Site Works
        </h2>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {STEPS.map((step, idx) => (
          <motion.li
            key={step.title}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1, duration: 0.3 }}
            className={`p-4 rounded-lg border ${step.color} relative flex flex-col justify-between`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-semibold">
              Step {idx + 1}
            </span>
            <h3 className="text-sm font-medium text-slate-100 mt-1">
              {step.title}
            </h3>
            <p className="text-xs text-slate-300 mt-1">{step.desc}</p>
            {idx < STEPS.length - 1 && (
              <ArrowRight
                aria-hidden
                className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 text-amber-400/80 w-4 h-4 z-10"
              />
            )}
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
