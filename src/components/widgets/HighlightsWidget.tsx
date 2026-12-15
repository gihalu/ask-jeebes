"use client";

import { motion } from "motion/react";
import { Trophy } from "lucide-react";

import { HIGHLIGHTS } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

const STEPS = [
  { key: "problem", label: "Problem" },
  { key: "action", label: "What Aaron did" },
  { key: "result", label: "Result" },
] as const;

export function HighlightsWidget() {
  return (
    <WidgetCard
      id="highlights"
      source="highlights"
      icon={Trophy}
      title="Highlights"
      description="Case studies from Aaron's time as a frontend tech lead."
    >
      <ul className="space-y-5">
        {HIGHLIGHTS.map((highlight, idx) => (
          <motion.li
            key={highlight.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.35 }}
          >
            <article className="rounded-xl border border-slate-700 bg-slate-800 p-5 transition-colors hover:border-amber-400">
              <h3 className="font-serif text-lg font-semibold text-white">
                {highlight.title}
              </h3>
              <dl className="mt-3 space-y-3">
                {STEPS.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="text-sm font-medium uppercase tracking-wide text-amber-300">
                      {label}
                    </dt>
                    <dd className="mt-0.5 text-base leading-relaxed text-slate-200">
                      {highlight[key]}
                    </dd>
                  </div>
                ))}
              </dl>
              <ul aria-label="Topics" className="mt-4 flex flex-wrap gap-2">
                {highlight.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-md border border-slate-500 bg-slate-900 px-2.5 py-1 text-sm text-slate-200"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </article>
          </motion.li>
        ))}
      </ul>
    </WidgetCard>
  );
}
