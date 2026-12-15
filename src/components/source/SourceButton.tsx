"use client";

import { Braces } from "lucide-react";

import { SOURCE_FILES, type SourceId } from "@/lib/source-files";
import { useViewSource } from "./ViewSourceProvider";

/** The small "View code" button a section shows while View code mode is on. */
export function SourceButton({
  id,
  className = "",
}: {
  id: SourceId;
  className?: string;
}) {
  const { enabled, openSource } = useViewSource();
  if (!enabled) return null;

  return (
    <button
      type="button"
      onClick={() => openSource(id)}
      className={`flex shrink-0 items-center gap-1.5 rounded-md border border-sky-400/50 bg-sky-950/60 px-2.5 py-1.5 font-mono text-sm text-sky-200 transition-colors hover:bg-sky-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${className}`}
    >
      <Braces aria-hidden className="h-4 w-4" />
      View code
      <span className="sr-only">: {SOURCE_FILES[id].label}</span>
    </button>
  );
}
