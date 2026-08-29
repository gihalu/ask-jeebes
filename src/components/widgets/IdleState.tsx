"use client";

import { motion } from "motion/react";
import { Compass, Sparkles } from "lucide-react";

export function IdleState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 text-slate-200">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        className="relative mb-6 flex items-center justify-center w-24 h-24 rounded-full border border-amber-400/30 bg-amber-500/10 shadow-[0_0_30px_rgba(245,158,11,0.15)]"
      >
        <Compass className="w-12 h-12 text-amber-400" />
        <motion.div
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 rounded-full border border-amber-400/50"
        />
      </motion.div>
      <div className="flex items-center gap-2 mb-2 text-amber-300 text-sm font-serif tracking-widest uppercase">
        <Sparkles className="w-4 h-4" />
        <span>Jeebes Auxiliary Viewport</span>
        <Sparkles className="w-4 h-4" />
      </div>
      <h3 className="text-xl font-medium text-slate-100 font-serif mb-2">
        Awaiting Your Command
      </h3>
      <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
        Ask Jeebes about work experience, technical capabilities, system
        architecture, or live endpoints to activate visual widgets.
      </p>
    </div>
  );
}
