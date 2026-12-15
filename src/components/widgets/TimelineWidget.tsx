"use client";

import { motion } from "motion/react";
import { Briefcase, Calendar } from "lucide-react";

import { CAREER_TIMELINE } from "@/data/profile";

export function TimelineWidget() {
  return (
    <section
      aria-labelledby="timeline-heading"
      className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-4">
        <Briefcase aria-hidden className="w-5 h-5 text-amber-400" />
        <h2
          id="timeline-heading"
          className="text-lg font-serif font-semibold text-slate-100 tracking-wide"
        >
          Career Experience Timeline
        </h2>
      </div>

      <ol className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-amber-400/80 before:via-amber-400/30 before:to-transparent">
        {CAREER_TIMELINE.map((entry, idx) => (
          <motion.li
            key={`${entry.company}-${entry.period}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.15, duration: 0.4 }}
            className="relative group"
          >
            <div
              aria-hidden
              className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-amber-400 ring-4 ring-slate-950 group-hover:scale-125 transition-transform"
            />
            <article className="bg-slate-950/80 border border-slate-800/90 p-4 rounded-lg hover:border-amber-400/40 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h3 className="text-base font-medium text-slate-100">
                  {entry.role}
                </h3>
                <span className="flex items-center gap-1 text-xs text-amber-300 font-mono bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/25">
                  <Calendar aria-hidden className="w-3 h-3" />
                  {entry.period}
                </span>
              </div>
              <p className="text-xs text-amber-200/90 font-serif mb-2">
                {entry.company}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {entry.summary}
              </p>
            </article>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
