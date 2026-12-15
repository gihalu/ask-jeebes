"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Sparkles, User } from "lucide-react";

import { TieredLoadingIndicator } from "@/components/TieredLoadingIndicator";
import { SUGGESTED_QUESTIONS } from "@/data/profile";
import type { Message } from "@/hooks/use-chat";
import type { WidgetId } from "@/lib/chat-types";
import { WIDGET_LABELS } from "@/lib/widgets";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  showSuggestions: boolean;
  /** The widget the details panel is showing now. */
  activeWidget: WidgetId | null;
  onAsk: (question: string) => void;
  onOpenWidget: (widget: WidgetId) => void;
}

/** The conversation, with starter questions and the loading indicator. */
export function MessageList({
  messages,
  isLoading,
  showSuggestions,
  activeWidget,
  onAsk,
  onOpenWidget,
}: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    endRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, isLoading]);

  return (
    <div
      role="log"
      aria-live="polite"
      aria-busy={isLoading}
      data-source="message-list"
      className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5"
    >
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          // Beside the chat on wide screens the panel may already be
          // showing, where an Open button would do nothing.
          widgetIsShowing={message.widget === activeWidget}
          onOpenWidget={onOpenWidget}
        />
      ))}

      {showSuggestions && (
        <div className="pl-11">
          <p className="mb-2 text-sm text-slate-300">Try asking</p>
          <ul className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  onClick={() => onAsk(question)}
                  className="rounded-full border border-amber-400/70 bg-slate-900 px-3.5 py-1.5 text-sm text-amber-100 transition-colors hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isLoading && <TieredLoadingIndicator />}
      <div ref={endRef} />
    </div>
  );
}

interface MessageBubbleProps {
  message: Message;
  widgetIsShowing: boolean;
  onOpenWidget: (widget: WidgetId) => void;
}

function MessageBubble({
  message,
  widgetIsShowing,
  onOpenWidget,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const { widget } = message;

  return (
    <div
      className={`flex max-w-[92%] gap-3 ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
    >
      <div
        aria-hidden
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
          isUser
            ? "border-sky-300 bg-sky-400 text-slate-950"
            : "border-amber-300 bg-amber-400 text-slate-950"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0">
        <div
          className={`whitespace-pre-wrap rounded-xl border px-4 py-3 text-[15px] leading-relaxed shadow-md ${
            isUser
              ? "rounded-tr-none border-sky-500 bg-sky-800 text-white"
              : "rounded-tl-none border-slate-600 bg-slate-800 font-serif text-slate-50"
          }`}
        >
          <span className="sr-only">
            {isUser ? "You said: " : "Jeebes said: "}
          </span>
          {message.content}
        </div>
        {message.origin === "prepared" && (
          <p className="mt-1.5 text-sm text-slate-300">
            Prepared answer, while the live model is unavailable.
          </p>
        )}
        {widget && (
          <button
            type="button"
            onClick={() => onOpenWidget(widget)}
            className={`${widgetIsShowing ? "lg:hidden" : ""} mt-2 flex items-center gap-1.5 rounded-md border border-amber-400 px-3 py-1.5 text-sm font-medium text-amber-300 transition-colors hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
          >
            Open {WIDGET_LABELS[widget]}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
