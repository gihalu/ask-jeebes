"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, ExternalLink, FileCode2, X } from "lucide-react";

import { tokenize, toLines, type TokenType } from "@/lib/highlight";
import {
  SOURCE_FILES,
  filesFor,
  githubUrl,
  sourceUrl,
  type SourceId,
} from "@/lib/source-files";

// Every color here measures at least 7:1 against the viewer's slate-950
// background, so highlighting never costs readability.
const TOKEN_CLASSES: Record<TokenType, string> = {
  comment: "text-slate-400 italic",
  string: "text-emerald-300",
  keyword: "text-amber-300",
  number: "text-orange-300",
  tag: "text-sky-300",
  type: "text-violet-300",
  plain: "text-slate-200",
};

// Files don't change while the page is open, so fetch each one once.
const cache = new Map<SourceId, string>();

type LoadState =
  | { status: "loading" }
  | { status: "ready"; source: string }
  | { status: "error" };

function useSource(id: SourceId): LoadState {
  // Only failures need state: a loaded file lives in the cache.
  const [failed, setFailed] = useState<SourceId | null>(null);
  const [, setLoaded] = useState<SourceId | null>(null);

  useEffect(() => {
    if (cache.has(id)) return;
    const controller = new AbortController();
    fetch(sourceUrl(id), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((source) => {
        cache.set(id, source);
        setLoaded(id);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setFailed(id);
      });
    return () => controller.abort();
  }, [id]);

  const source = cache.get(id);
  if (source !== undefined) return { status: "ready", source };
  return failed === id ? { status: "error" } : { status: "loading" };
}

function HighlightedCode({ source }: { source: string }) {
  const lines = useMemo(() => toLines(tokenize(source)), [source]);
  const gutterWidth = `${String(lines.length).length + 1}ch`;

  return (
    <code className="block min-w-max py-3 font-mono text-[13px] leading-6 sm:text-sm">
      {lines.map((tokens, i) => (
        <span key={i} className="flex">
          <span
            aria-hidden
            style={{ width: gutterWidth }}
            className="shrink-0 select-none pr-4 text-right text-slate-400"
          >
            {i + 1}
          </span>
          <span className="whitespace-pre pr-6">
            {tokens.map((token, j) => (
              <span key={j} className={TOKEN_CLASSES[token.type]}>
                {token.text}
              </span>
            ))}
            {"\n"}
          </span>
        </span>
      ))}
    </code>
  );
}

/**
 * A modal that shows a component's TypeScript source, with the files it
 * builds on one click away. It uses the native <dialog> element, which traps
 * focus, closes on Escape and hands focus back when it closes.
 */
export function SourceViewer({
  id,
  onClose,
}: {
  id: SourceId;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [fileId, setFileId] = useState<SourceId>(id);
  const [copiedId, setCopiedId] = useState<SourceId | null>(null);
  const copied = copiedId === fileId;
  const state = useSource(fileId);
  const files = filesFor(id);
  const file = SOURCE_FILES[fileId];
  const headingId = "source-viewer-heading";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const copy = async () => {
    if (state.status !== "ready") return;
    try {
      await navigator.clipboard.writeText(state.source);
      setCopiedId(fileId);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto h-[min(52rem,calc(100dvh-2rem))] w-[min(72rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-0 open:flex text-slate-100 shadow-2xl backdrop:bg-black/75"
    >
      <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2
            id={headingId}
            className="font-serif text-lg font-semibold text-slate-100"
          >
            {file.label}
          </h2>
          <p className="truncate font-mono text-sm text-slate-400">
            {file.path}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => void copy()}
            disabled={state.status !== "ready"}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-40"
          >
            {copied ? (
              <Check aria-hidden className="h-4 w-4 text-emerald-300" />
            ) : (
              <Copy aria-hidden className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {copied ? "Copied" : "Copy"}
            </span>
            <span className="sr-only sm:hidden">Copy code</span>
          </button>
          <a
            href={githubUrl(fileId)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <ExternalLink aria-hidden className="h-4 w-4" />
            <span className="hidden sm:inline">GitHub</span>
            <span className="sr-only sm:hidden">View on GitHub</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close code viewer"
            className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </header>

      {files.length > 1 && (
        <nav
          aria-label="Files"
          className="flex gap-2 overflow-x-auto border-b border-slate-800 px-4 py-2 sm:px-5"
        >
          {files.map((other) => (
            <button
              key={other}
              type="button"
              aria-pressed={other === fileId}
              onClick={() => setFileId(other)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                other === fileId
                  ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                  : "border-slate-500 text-slate-300 hover:bg-slate-900"
              }`}
            >
              <FileCode2 aria-hidden className="h-4 w-4" />
              {SOURCE_FILES[other].path.split("/").at(-1)}
            </button>
          ))}
        </nav>
      )}

      <p aria-live="polite" className="sr-only">
        {copied ? "Code copied" : ""}
      </p>

      <div
        role="region"
        aria-label={`Source of ${file.path}`}
        aria-busy={state.status === "loading"}
        tabIndex={0}
        className="flex-1 overflow-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400"
      >
        {state.status === "ready" && (
          <pre>
            <HighlightedCode source={state.source} />
          </pre>
        )}
        {state.status === "loading" && (
          <p className="p-5 text-slate-300">Fetching the source...</p>
        )}
        {state.status === "error" && (
          <p className="p-5 text-slate-300">
            The source didn&apos;t load. The GitHub link above shows the same
            file.
          </p>
        )}
      </div>
    </dialog>
  );
}
