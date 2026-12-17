"use client";

import { useState, type FormEvent, type Ref } from "react";
import { Send } from "lucide-react";

import { MAX_MESSAGE_LENGTH } from "@/lib/chat";

interface ChatInputProps {
  /** Lets the page move focus here, for example after New chat. */
  ref?: Ref<HTMLInputElement>;
  /** True while a reply is on its way, so a second question waits. */
  busy: boolean;
  onSend: (question: string) => void;
}

/**
 * The question box, with a note that answers come from a model and can be
 * wrong. It keeps its own draft and clears it once sent.
 */
export function ChatInput({ ref, busy, onSend }: ChatInputProps) {
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      data-source="chat-input"
      className="border-t border-slate-700 bg-slate-950 px-4 pb-3 pt-4"
    >
      <div className="flex items-center gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Ask Jeebes a question
        </label>
        <input
          id="chat-input"
          ref={ref}
          type="text"
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          autoComplete="off"
          aria-describedby="chat-disclaimer"
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about experience, skills or this site..."
          className="flex-1 rounded-lg border border-slate-500 bg-slate-800 px-4 py-3 text-base text-white transition-all placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        />
        <button
          type="submit"
          aria-label="Send question"
          disabled={busy || !draft.trim()}
          className="rounded-lg bg-amber-400 p-3 text-slate-950 transition-all hover:bg-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
        >
          <Send aria-hidden className="h-5 w-5" />
        </button>
      </div>
      <p
        id="chat-disclaimer"
        className="mt-2 text-center text-sm text-slate-400"
      >
        Answers are AI-generated and may contain mistakes.
      </p>
    </form>
  );
}
