"use client";

import { Bot, Braces, Code2, LayoutGrid, RotateCcw } from "lucide-react";

import { useViewSource } from "@/components/source/ViewSourceProvider";
import { REPO_URL } from "@/data/profile";

interface ChatHeaderProps {
  /** Shows New chat once there is something to clear. */
  canStartOver: boolean;
  onStartOver: () => void;
  /** Phones only: switches to the details panels. */
  onBrowse: () => void;
}

const BUTTON =
  "flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

/** The chat's title bar, with New chat, View code and GitHub. */
export function ChatHeader({
  canStartOver,
  onStartOver,
  onBrowse,
}: ChatHeaderProps) {
  const { enabled: codeMode, setEnabled: setCodeMode } = useViewSource();

  return (
    <header
      data-source="chat-header"
      className="flex items-center justify-between gap-3 border-b border-slate-700 bg-slate-950 px-4 py-3.5 shadow-sm sm:px-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="rounded-full bg-amber-400 p-2 text-slate-950">
          <Bot aria-hidden className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 whitespace-nowrap font-serif text-lg font-semibold tracking-wide text-slate-100">
            Ask Jeebes
            {/* Only where there's room, so the title never wraps. */}
            <span className="hidden rounded bg-amber-400 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-normal text-slate-950 sm:inline lg:hidden 2xl:inline">
              Digital Butler
            </span>
          </h1>
          <p className="truncate text-sm text-slate-300">
            Aaron Wagner&apos;s portfolio concierge
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {canStartOver && (
          <button
            type="button"
            onClick={onStartOver}
            className={`${BUTTON} text-slate-300 hover:bg-slate-800 hover:text-white`}
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">New chat</span>
          </button>
        )}
        <button
          type="button"
          aria-pressed={codeMode}
          onClick={() => setCodeMode(!codeMode)}
          className={`${BUTTON} border ${
            codeMode
              ? "border-sky-400 bg-sky-900 text-sky-100"
              : "border-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Braces aria-hidden className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">View code</span>
        </button>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className={`${BUTTON} text-slate-300 hover:bg-slate-800 hover:text-white`}
        >
          <Code2 aria-hidden className="h-4 w-4" />
          <span className="hidden sm:inline">GitHub</span>
          <span className="sr-only sm:hidden">View source on GitHub</span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <button
          type="button"
          onClick={onBrowse}
          className={`${BUTTON} border border-amber-400 text-amber-300 hover:bg-amber-400 hover:text-slate-950 lg:hidden`}
        >
          <LayoutGrid aria-hidden className="h-4 w-4" />
          Browse
        </button>
      </div>
    </header>
  );
}
