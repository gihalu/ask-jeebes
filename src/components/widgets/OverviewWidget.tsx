"use client";

import { motion } from "motion/react";
import { MessageCircleQuestion, UserRound } from "lucide-react";

import { PROFILE, SUGGESTED_QUESTIONS } from "@/data/profile";
import { WidgetCard } from "./WidgetCard";

interface OverviewWidgetProps {
  /** Sends a starter question to the chat. */
  onAsk: (question: string) => void;
}

/** What a visitor sees first: who this is about and where to start. */
export function OverviewWidget({ onAsk }: OverviewWidgetProps) {
  return (
    <WidgetCard
      id="overview"
      source="overview"
      icon={UserRound}
      title={PROFILE.name}
      description={PROFILE.headline}
    >
      <p className="text-lg leading-relaxed text-slate-100">
        {PROFILE.summary}
      </p>

      <dl className="mt-8 grid grid-cols-3 gap-3">
        {PROFILE.highlights.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.08, duration: 0.3 }}
            className="flex flex-col-reverse rounded-xl border border-slate-600 bg-slate-800 p-4 text-center"
          >
            <dt className="mt-1 text-sm text-slate-300">{item.label}</dt>
            <dd className="font-serif text-4xl font-semibold text-amber-300">
              {item.value}
            </dd>
          </motion.div>
        ))}
      </dl>

      <div className="mt-8">
        <h3 className="flex items-center gap-2 text-base font-medium text-slate-100">
          <MessageCircleQuestion
            aria-hidden
            className="h-5 w-5 text-amber-400"
          />
          Ask Jeebes
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((question) => (
            <li key={question}>
              <button
                type="button"
                onClick={() => onAsk(question)}
                className="rounded-full border border-amber-400/70 bg-slate-900 px-4 py-2 text-sm text-amber-100 transition-colors hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-300">
          Or open Experience, Highlights, Skills, How it&apos;s built and API
          from the tabs above.
        </p>
      </div>
    </WidgetCard>
  );
}
