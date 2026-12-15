"use client";

import { motion } from "motion/react";
import { Check, ExternalLink, Workflow } from "lucide-react";

import { REPO_URL } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

const SOURCE = `${REPO_URL}/blob/main/`;

/** How a question travels through this app, with a link to each file. */
const STEPS = [
  {
    title: "You ask a question",
    desc: "A useChat hook keeps the conversation and sends it to the server, so the components only render it.",
    file: "src/hooks/use-chat.ts",
    accent: "bg-sky-400 text-slate-950",
  },
  {
    title: "The route checks it",
    desc: "POST /api/chat rejects malformed or oversized questions and keeps only the last 20 turns.",
    file: "src/lib/chat.ts",
    accent: "bg-amber-400 text-slate-950",
  },
  {
    title: "A model answers in JSON",
    desc: "gpt-oss-120b on Cerebras, or Gemini when it's busy, answers from the public resume and returns a typed reply with an optional widget id.",
    file: "src/app/api/chat/route.ts",
    accent: "bg-violet-400 text-slate-950",
  },
  {
    title: "The panel shows real data",
    desc: "The widget id picks a component that renders static, typed data, so the model can't invent a job.",
    file: "src/data/profile.ts",
    accent: "bg-emerald-400 text-slate-950",
  },
];

const DECISIONS = [
  "The model chooses which panel to show; it never writes the panel's data.",
  "Questions are checked and capped in length before they reach the model.",
  "Cerebras answers first, in about a second; if it's busy, Gemini answers instead.",
  "Several Gemini models are tried in order, so one retired model doesn't take the site down.",
  "If no model can answer at all, the suggested questions still get prepared answers, and a repeated opening question reuses a recent answer.",
  "CI runs lint, type checks and Vitest tests on every push.",
];

export function ArchitectureWidget() {
  return (
    <WidgetCard
      id="architecture"
      source="architecture"
      icon={Workflow}
      title="How it's built"
      description="Next.js, React, Tailwind, Cerebras and Gemini. Every step links to its source."
    >
      <ol className="space-y-3">
        {STEPS.map((step, idx) => (
          <motion.li
            key={step.title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.3 }}
            className="relative flex gap-4"
          >
            <div className="flex flex-col items-center">
              <span
                aria-hidden
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-sm font-bold ${step.accent}`}
              >
                {idx + 1}
              </span>
              {idx < STEPS.length - 1 && (
                <span aria-hidden className="mt-1 w-0.5 flex-1 bg-slate-500" />
              )}
            </div>
            <div className="flex-1 rounded-xl border border-slate-700 bg-slate-800 p-4 sm:p-5">
              <h3 className="text-lg font-semibold text-slate-100">
                {step.title}
              </h3>
              <p className="mt-1 text-base leading-relaxed text-slate-200">
                {step.desc}
              </p>
              <a
                href={`${SOURCE}${step.file}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded font-mono text-sm text-amber-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {step.file}
                <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                <span className="sr-only">(opens GitHub)</span>
              </a>
            </div>
          </motion.li>
        ))}
      </ol>

      <h3 className="mt-8 text-lg font-semibold text-slate-100">
        Why it&apos;s built this way
      </h3>
      <ul className="mt-3 space-y-2.5">
        {DECISIONS.map((decision) => (
          <li key={decision} className="flex gap-2.5 text-base text-slate-200">
            <Check
              aria-hidden
              className="mt-1 h-4 w-4 shrink-0 text-emerald-400"
            />
            {decision}
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
