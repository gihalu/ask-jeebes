"use client";

import { motion } from "motion/react";
import { Briefcase } from "lucide-react";

import { CAREER_TIMELINE } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

export function TimelineWidget() {
  return (
    <WidgetCard
      id="timeline"
      source="timeline"
      icon={Briefcase}
      title="Experience"
      description="From operations tooling in 2005 to frontend architecture today."
    >
      <ol className="relative space-y-6 pl-7 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-0.5 before:bg-gradient-to-b before:from-amber-400/80 before:via-amber-400/30 before:to-transparent">
        {CAREER_TIMELINE.map((entry, idx) => (
          <motion.li
            key={`${entry.company}-${entry.period}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.35 }}
            className="relative"
          >
            <div
              aria-hidden
              className={`absolute -left-7 top-2 h-[18px] w-[18px] rounded-full ring-4 ring-slate-900 ${
                idx === 0
                  ? "bg-amber-400"
                  : "border-2 border-amber-400/70 bg-slate-900"
              }`}
            />
            <article className="rounded-xl border border-slate-800 bg-slate-950/70 p-5 transition-colors hover:border-amber-400/40">
              <p className="font-mono text-sm text-amber-300">{entry.period}</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-100">
                {entry.role}
              </h3>
              <p className="font-serif text-base text-amber-100/80">
                {entry.company}
              </p>
              <p className="mt-3 text-base leading-relaxed text-slate-300">
                {entry.summary}
              </p>
              <ul aria-label="Main tools" className="mt-4 flex flex-wrap gap-2">
                {entry.stack.map((tool) => (
                  <li
                    key={tool}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-sm text-slate-300"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </article>
          </motion.li>
        ))}
      </ol>
    </WidgetCard>
  );
}
