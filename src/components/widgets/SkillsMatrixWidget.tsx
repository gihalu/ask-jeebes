"use client";

import { motion } from "motion/react";
import { Cpu } from "lucide-react";

import { SKILL_GROUPS } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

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
        {SKILL_GROUPS.map((group, idx) => (
          <motion.div
            key={group.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08, duration: 0.3 }}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-5"
          >
            <h3 className="text-lg font-semibold text-slate-100">
              {group.label}
            </h3>
            <p className="mb-4 text-sm text-slate-400">{group.note}</p>
            <ul className="flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-sm text-amber-100"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </WidgetCard>
  );
}
