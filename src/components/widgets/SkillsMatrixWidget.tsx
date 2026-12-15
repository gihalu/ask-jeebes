"use client";

import { motion } from "motion/react";
import { Cpu } from "lucide-react";

import { SKILL_GROUPS } from "@/data/profile";

/**
 * Skills grouped by how I use them. Deliberately no self-rated percentages:
 * "React 95%" means nothing to a reviewer, while "shipped in production" does.
 */
export function SkillsMatrixWidget() {
  return (
    <section
      aria-labelledby="skills-heading"
      className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-4">
        <Cpu aria-hidden className="w-5 h-5 text-amber-400" />
        <h2
          id="skills-heading"
          className="text-lg font-serif font-semibold text-slate-100 tracking-wide"
        >
          Technical Skills
        </h2>
      </div>

      <div className="space-y-6">
        {SKILL_GROUPS.map((group, idx) => (
          <motion.div
            key={group.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1, duration: 0.3 }}
          >
            <h3 className="text-sm font-medium text-slate-100">
              {group.label}
            </h3>
            <p className="text-xs text-slate-400 mb-2">{group.note}</p>
            <ul className="flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill}
                  className="text-xs font-mono text-amber-200 bg-amber-400/10 border border-amber-400/25 px-2 py-1 rounded"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
