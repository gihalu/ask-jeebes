"use client";

import { motion } from "motion/react";
import { Cpu } from "lucide-react";

interface SkillsMatrixWidgetProps {
  payload?: any;
}

const DEFAULT_SKILLS = [
  { name: "TypeScript & React / Next.js", level: 95, category: "Frontend" },
  { name: "Node.js & Python APIs", level: 90, category: "Backend" },
  {
    name: "LLM Orchestration & Prompt Eng.",
    level: 88,
    category: "AI Infrastructure",
  },
  {
    name: "PostgreSQL / Redis / Vector DBs",
    level: 85,
    category: "Data Systems",
  },
  {
    name: "Tailwind CSS & Framer Motion",
    level: 92,
    category: "Design Systems",
  },
];

export function SkillsMatrixWidget({ payload }: SkillsMatrixWidgetProps) {
  const skills = payload?.skills || DEFAULT_SKILLS;

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-slate-900/80 rounded-xl border border-slate-800 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-6 border-b border-slate-800 pb-4">
        <Cpu className="w-5 h-5 text-amber-400" />
        <h2 className="text-lg font-serif font-semibold text-slate-100 tracking-wide">
          Technical Skills Matrix
        </h2>
      </div>

      <div className="space-y-5">
        {skills.map((skill: any, idx: number) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-200">{skill.name}</span>
              <span className="text-amber-300 font-mono">{skill.level}%</span>
            </div>
            <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${skill.level}%` }}
                transition={{
                  duration: 0.8,
                  delay: idx * 0.1,
                  ease: "easeOut",
                }}
                className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-300 rounded-full shadow-[0_0_10px_rgba(245,158,11,0.3)]"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
