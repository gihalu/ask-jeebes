"use client";

import { motion } from "motion/react";
import { Cpu } from "lucide-react";

import { SKILL_GROUPS } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

/**
 * One color per group, so the groups read apart at a glance. Full class
 * names are written out because Tailwind only ships classes it can find.
 */
const GROUP_COLORS = [
  {
    edge: "border-l-amber-400",
    pill: "border-amber-400/70 bg-amber-400/15 text-amber-50",
  },
  {
    edge: "border-l-violet-400",
    pill: "border-violet-400/70 bg-violet-400/15 text-violet-50",
  },
  {
    edge: "border-l-sky-400",
    pill: "border-sky-400/70 bg-sky-400/15 text-sky-50",
  },
  {
    edge: "border-l-emerald-400",
    pill: "border-emerald-400/70 bg-emerald-400/15 text-emerald-50",
  },
  {
    edge: "border-l-rose-400",
    pill: "border-rose-400/70 bg-rose-400/15 text-rose-50",
  },
];

/**
 * Skills grouped by how they are used. Deliberately no self-rated percentages:
 * "React 95%" means nothing to a reviewer, while "shipped in production" does.
 */
export function SkillsMatrixWidget() {
  return (
    <WidgetCard
      id="skills"
      source="skills"
      icon={Cpu}
      title="Skills"
      description="Grouped by how they are used, not by a self-rated score."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {SKILL_GROUPS.map((group, idx) => {
          const colors = GROUP_COLORS[idx % GROUP_COLORS.length];
          return (
            <motion.div
              key={group.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.3 }}
              className={`rounded-xl border border-l-4 border-slate-700 bg-slate-800 p-5 ${colors.edge}`}
            >
              <h3 className="text-lg font-semibold text-white">
                {group.label}
              </h3>
              <p className="mb-4 text-sm text-slate-300">{group.note}</p>
              <ul className="flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <li
                    key={skill}
                    className={`rounded-md border px-2.5 py-1 text-sm ${colors.pill}`}
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </WidgetCard>
  );
}
