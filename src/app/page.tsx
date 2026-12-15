"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Braces,
  Code2,
  LayoutGrid,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from "lucide-react";

import { TieredLoadingIndicator } from "@/components/TieredLoadingIndicator";
import { SourceButton } from "@/components/source/SourceButton";
import {
  ViewSourceProvider,
  useViewSource,
} from "@/components/source/ViewSourceProvider";
import { ApiSandboxWidget } from "@/components/widgets/ApiSandboxWidget";
import { ArchitectureWidget } from "@/components/widgets/ArchitectureWidget";
import { HighlightsWidget } from "@/components/widgets/HighlightsWidget";
import { OverviewWidget } from "@/components/widgets/OverviewWidget";
import { SkillsMatrixWidget } from "@/components/widgets/SkillsMatrixWidget";
import { TimelineWidget } from "@/components/widgets/TimelineWidget";
import { REPO_URL, SUGGESTED_QUESTIONS } from "@/data/profile";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat";
import type {
  AnswerOrigin,
  ChatMessage,
  ChatResponse,
  WidgetId,
} from "@/lib/chat-types";
import { WIDGET_LABELS } from "@/lib/widgets";

interface Message extends ChatMessage {
  id: string;
  /** The widget this reply opened, so the visitor can go back to it. */
  widget?: WidgetId | null;
  /** Where an assistant reply came from; see AnswerOrigin. */
  origin?: AnswerOrigin;
}

type MobileView = "chat" | "details";

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Good day! I am Jeebes, Aaron Wagner's digital butler. Ask me anything about Aaron's experience and skills, or how this very site was built.",
};

const CONNECTION_ERROR =
  "Pray forgive me, but I encountered an unforeseen disturbance while connecting to my intelligence engine. The panels beside me still work while I recover.";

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

export default function Home() {
  return (
    <ViewSourceProvider>
      <ChatApp />
    </ViewSourceProvider>
  );
}

function ChatApp() {
  const { enabled: codeMode, setEnabled: setCodeMode } = useViewSource();
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeWidget, setActiveWidget] = useState<WidgetId | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>("chat");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  // When the view switches (on phones, one hides the other), move keyboard
  // and screen reader focus with it instead of leaving it on a hidden button.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (mobileView === "details") panelRef.current?.focus();
    else inputRef.current?.focus();
  }, [mobileView]);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    messagesEndRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, isLoading]);

  const addAssistantMessage = (
    content: string,
    widget: WidgetId | null,
    origin: AnswerOrigin,
  ) =>
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "assistant", content, widget, origin },
    ]);

  const showWidget = (widget: WidgetId | null) => {
    setActiveWidget(widget);
    setMobileView("details");
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    const history = [...messages, userMessage];

    setInput("");
    setMessages(history);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The welcome message is UI-only; the server gets the real conversation.
        body: JSON.stringify({
          messages: history
            .filter((m) => m.id !== WELCOME_MESSAGE.id)
            .map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = (await response.json()) as ChatResponse;
      const widget = response.ok ? data.activeWidget : null;
      addAssistantMessage(
        data.text || "At your service.",
        widget,
        data.origin ?? (response.ok ? "model" : "unavailable"),
      );
      // On wide screens the panel sits beside the chat, so switch it at once.
      // On phones the reply offers a button instead of yanking the view away.
      if (widget) setActiveWidget(widget);
    } catch (err) {
      console.error(err);
      addAssistantMessage(CONNECTION_ERROR, null, "unavailable");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const askFromPanel = (question: string) => {
    setMobileView("chat");
    void sendMessage(question);
  };

  const startOver = () => {
    setMessages([WELCOME_MESSAGE]);
    setActiveWidget(null);
    setInput("");
    inputRef.current?.focus();
  };

  // Offer the suggested questions at the start, and again after Jeebes
  // couldn't answer, since those still have prepared answers.
  const lastMessage = messages.at(-1);
  const showSuggestions =
    !isLoading &&
    (messages.length === 1 || lastMessage?.origin === "unavailable");

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex h-dvh w-full flex-col overflow-hidden bg-slate-950 font-sans text-slate-100 lg:flex-row">
        {/* Chat panel: left column on desktop, its own screen on phones */}
        <section
          aria-label="Chat with Jeebes"
          data-source="chat"
          className={`${mobileView === "chat" ? "flex" : "hidden"} relative h-full w-full flex-col bg-slate-900 lg:flex lg:w-[42%] lg:max-w-[640px] lg:border-r lg:border-slate-700`}
        >
          <header className="flex items-center justify-between gap-3 border-b border-slate-700 bg-slate-950 px-4 py-3.5 shadow-sm sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="rounded-full bg-amber-400 p-2 text-slate-950">
                <Bot aria-hidden className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="flex items-center gap-2 font-serif text-lg font-semibold tracking-wide text-slate-100">
                  Ask Jeebes
                  <span className="hidden rounded bg-amber-400 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-normal text-slate-950 sm:inline">
                    Digital Butler
                  </span>
                </h1>
                <p className="truncate text-sm text-slate-300">
                  Aaron Wagner&apos;s portfolio concierge
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={startOver}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <RotateCcw aria-hidden className="h-4 w-4" />
                  <span className="hidden sm:inline">New chat</span>
                  <span className="sr-only sm:hidden">New chat</span>
                </button>
              )}
              <button
                type="button"
                aria-pressed={codeMode}
                onClick={() => setCodeMode(!codeMode)}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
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
                className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Code2 aria-hidden className="h-4 w-4" />
                <span className="hidden sm:inline">GitHub</span>
                <span className="sr-only sm:hidden">View source on GitHub</span>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <button
                type="button"
                onClick={() => setMobileView("details")}
                className="flex items-center gap-1.5 rounded-md border border-amber-400 px-2.5 py-2 text-sm text-amber-300 transition-colors hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 lg:hidden"
              >
                <LayoutGrid aria-hidden className="h-4 w-4" />
                Browse
              </button>
            </div>
          </header>

          {codeMode && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-sky-400/60 bg-sky-950 px-4 py-2.5 sm:px-5">
              <p className="min-w-[14rem] flex-1 text-sm text-sky-100">
                Each section now has a View code button. With a mouse, you can
                also Ctrl+click any section (Cmd+click on a Mac).
              </p>
              <SourceButton id="chat" />
            </div>
          )}
          <p aria-live="polite" className="sr-only">
            {codeMode ? "View code is on." : ""}
          </p>

          <div
            role="log"
            aria-live="polite"
            aria-busy={isLoading}
            className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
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
                      {msg.content}
                    </div>
                    {msg.origin === "prepared" && (
                      <p className="mt-1.5 text-sm text-slate-300">
                        Prepared answer, while the live model is unavailable.
                      </p>
                    )}
                    {msg.widget && (
                      <button
                        type="button"
                        onClick={() => showWidget(msg.widget ?? null)}
                        // Beside the chat on wide screens the panel may already
                        // be showing, where this button would do nothing.
                        className={`${msg.widget === activeWidget ? "lg:hidden" : ""} mt-2 flex items-center gap-1.5 rounded-md border border-amber-400 px-3 py-1.5 text-sm font-medium text-amber-300 transition-colors hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
                      >
                        Open {WIDGET_LABELS[msg.widget]}
                        <ArrowRight aria-hidden className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {showSuggestions && (
              <div className="pl-11">
                <p className="mb-2 text-sm text-slate-300">Try asking</p>
                <ul className="flex flex-wrap gap-2">
                  {SUGGESTED_QUESTIONS.map((question) => (
                    <li key={question}>
                      <button
                        type="button"
                        onClick={() => void sendMessage(question)}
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
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-700 bg-slate-950 p-4"
          >
            <label htmlFor="chat-input" className="sr-only">
              Ask Jeebes a question
            </label>
            <input
              id="chat-input"
              ref={inputRef}
              type="text"
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              autoComplete="off"
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about experience, skills or this site..."
              className="flex-1 rounded-lg border border-slate-500 bg-slate-800 px-4 py-3 text-base text-white transition-all placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={isLoading || !input.trim()}
              className="rounded-lg bg-amber-400 p-3 text-slate-950 transition-all hover:bg-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:bg-slate-700 disabled:text-slate-400"
            >
              <Send aria-hidden className="h-5 w-5" />
            </button>
          </form>
        </section>

        {/* Details panel: right column on desktop, its own screen on phones */}
        <section
          aria-label="Details"
          className={`${mobileView === "details" ? "flex" : "hidden"} h-full min-w-0 flex-1 flex-col bg-slate-950 lg:flex`}
        >
          <nav
            aria-label="Details panels"
            className="flex items-center gap-2 overflow-x-auto border-b border-slate-700 bg-slate-950 px-4 py-3 sm:px-6"
          >
            <button
              type="button"
              onClick={() => setMobileView("chat")}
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
                  onClick={() => setActiveWidget(tab.id)}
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
            ref={panelRef}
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
                {renderWidget(activeWidget, askFromPanel)}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}
