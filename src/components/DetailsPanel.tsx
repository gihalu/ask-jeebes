"use client";

import type { Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

import { ApiSandboxWidget } from "@/components/widgets/ApiSandboxWidget";
import { ArchitectureWidget } from "@/components/widgets/ArchitectureWidget";
import { HighlightsWidget } from "@/components/widgets/HighlightsWidget";
import { OverviewWidget } from "@/components/widgets/OverviewWidget";
import { SkillsMatrixWidget } from "@/components/widgets/SkillsMatrixWidget";
import { TimelineWidget } from "@/components/widgets/TimelineWidget";
import type { WidgetId } from "@/lib/chat-types";
import { WIDGET_LABELS } from "@/lib/widgets";

const TAB_ORDER: WidgetId[] = [
  "timeline",
  "highlights",
  "skills-matrix",
  "architecture",
  "api-sandbox",
];

const TABS: { id: WidgetId | null; label: string }[] = [
  { id: null, label: "Overview" },
  ...TAB_ORDER.map((id) => ({ id, label: WIDGET_LABELS[id] })),
];

function renderWidget(widget: WidgetId | null, onAsk: (q: string) => void) {
  switch (widget) {
    case "timeline":
      return <TimelineWidget />;
    case "highlights":
      return <HighlightsWidget />;
    case "skills-matrix":
      return <SkillsMatrixWidget />;
    case "api-sandbox":
      return <ApiSandboxWidget />;
    case "architecture":
      return <ArchitectureWidget />;
    default:
      return <OverviewWidget onAsk={onAsk} />;
  }
}

interface DetailsPanelProps {
  /** The scrolling area, so the page can move focus here on phones. */
  ref?: Ref<HTMLDivElement>;
  /** null shows the Overview. */
  activeWidget: WidgetId | null;
  onSelect: (widget: WidgetId | null) => void;
  /** Phones only: goes back to the chat. */
  onBack: () => void;
  /** Lets a panel send a question to the chat. */
  onAsk: (question: string) => void;
}

/** The tabs and the panel they show, beside the chat or on their own screen. */
export function DetailsPanel({
  ref,
  activeWidget,
  onSelect,
  onBack,
  onAsk,
}: DetailsPanelProps) {
  return (
    <>
      <nav
        aria-label="Details panels"
        data-source="details-panel"
        className="flex items-center gap-2 overflow-x-auto border-b border-slate-700 bg-slate-950 px-4 py-3 sm:px-6"
      >
        <button
          type="button"
          onClick={onBack}
          className="mr-1 flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 lg:hidden"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Chat
        </button>
        {TABS.map((tab) => {
          const isActive = tab.id === activeWidget;
          return (
            <button
              key={tab.id ?? "overview"}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(tab.id)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                isActive
                  ? "border-amber-400 bg-amber-400 font-medium text-slate-950"
                  : "border-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <p aria-live="polite" className="sr-only">
        {`Showing ${activeWidget ? WIDGET_LABELS[activeWidget] : "Overview"}`}
      </p>

      <div
        ref={ref}
        tabIndex={-1}
        className="flex-1 overflow-y-auto px-4 py-6 focus:outline-none sm:px-8 lg:py-10"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeWidget ?? "overview"}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ type: "spring", stiffness: 260, damping: 25 }}
            className="mx-auto w-full max-w-3xl"
          >
            {renderWidget(activeWidget, onAsk)}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}
