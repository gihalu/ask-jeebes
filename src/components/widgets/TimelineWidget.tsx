"use client";

import { motion } from "motion/react";
import { Briefcase, Calendar } from "lucide-react";

interface TimelineWidgetProps {
  payload?: any;
}

const DEFAULT_TIMELINE = [
  {
    role: "Senior Full-Stack Engineer",
    company: "Aether Labs",
    period: "2023 - Present",
    description:
      "Architected distributed agentic AI workflows and resilient Next.js micro-frontends.",
  },
  {
    role: "Full-Stack Software Engineer",
    company: "Nexus Technologies",
    period: "2021 - 2023",
    description:
      "Built real-time streaming analytics pipelines and high-throughput REST/gRPC APIs.",
  },
  {
    role: "Frontend Developer",
    company: "Vanguard Digital",
    period: "2019 - 2021",
    description:
      "Developed accessible, performance-driven web applications with React and TypeScript.",
  },
];

export function TimelineWidget({ payload }: TimelineWidgetProps) {
  const items = payload?.items || DEFAULT_TIMELINE;

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-4">
        <Briefcase className="w-5 h-5 text-amber-400" />
        <h2 className="text-lg font-serif font-semibold text-slate-100 tracking-wide">
          Career Experience Timeline
        </h2>
      </div>

      <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-amber-400/80 before:via-amber-400/30 before:to-transparent">
        {items.map((item: any, idx: number) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.15, duration: 0.4 }}
            className="relative group"
          >
            <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-amber-400 ring-4 ring-slate-950 group-hover:scale-125 transition-transform" />
            <div className="bg-slate-950/80 border border-slate-800/90 p-4 rounded-lg hover:border-amber-400/40 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h3 className="text-base font-medium text-slate-100">
                  {item.role}
                </h3>
                <span className="flex items-center gap-1 text-xs text-amber-300 font-mono bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/25">
                  <Calendar className="w-3 h-3" />
                  {item.period}
                </span>
              </div>
              <p className="text-xs text-amber-200/90 font-serif mb-2">
                {item.company}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {item.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
