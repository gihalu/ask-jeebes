"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Bot, Send, Sparkles, User } from "lucide-react";

import { TieredLoadingIndicator } from "@/components/TieredLoadingIndicator";
import { ApiSandboxWidget } from "@/components/widgets/ApiSandboxWidget";
import { ArchitectureWidget } from "@/components/widgets/ArchitectureWidget";
import { IdleState } from "@/components/widgets/IdleState";
import { SkillsMatrixWidget } from "@/components/widgets/SkillsMatrixWidget";
import { TimelineWidget } from "@/components/widgets/TimelineWidget";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat";
import type { ChatMessage, ChatResponse, WidgetId } from "@/lib/chat-types";

interface Message extends ChatMessage {
  id: string;
}

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Good day! I am Jeebes, your personal digital butler. How may I be of assistance in presenting our candidate's credentials, experience, or system architecture today?",
};

const CONNECTION_ERROR =
  "Pray forgive me, but I encountered an unforeseen disturbance while connecting to my intelligence engine.";

function renderWidget(widget: WidgetId | null) {
  switch (widget) {
    case "timeline":
      return <TimelineWidget />;
    case "skills-matrix":
      return <SkillsMatrixWidget />;
    case "api-sandbox":
      return <ApiSandboxWidget />;
    case "architecture":
      return <ArchitectureWidget />;
    default:
      return <IdleState />;
  }
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeWidget, setActiveWidget] = useState<WidgetId | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const addAssistantMessage = (content: string) =>
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "assistant", content },
    ]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = input.trim();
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
      addAssistantMessage(data.text || "At your service.");
      if (response.ok) setActiveWidget(data.activeWidget);
    } catch (err) {
      console.error(err);
      addAssistantMessage(CONNECTION_ERROR);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex flex-col lg:flex-row h-screen w-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
        {/* Chat panel: 40% on desktop, top half on mobile */}
        <section
          aria-label="Chat with Jeebes"
          className="w-full lg:w-[40%] flex flex-col h-[50vh] lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 relative"
        >
          <header className="p-4 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400">
                <Bot aria-hidden className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-serif font-semibold text-slate-100 text-base tracking-wide flex items-center gap-2">
                  Ask Jeebes
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                    Digital Butler
                  </span>
                </h1>
                <p className="text-xs text-slate-400">
                  Portfolio & Credentials Concierge
                </p>
              </div>
            </div>
          </header>

          <div
            role="log"
            aria-live="polite"
            aria-busy={isLoading}
            className="flex-1 overflow-y-auto p-4 space-y-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-[90%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                >
                  <div
                    aria-hidden
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
                      isUser
                        ? "bg-sky-950/80 border-sky-500/40 text-sky-300"
                        : "bg-amber-500/15 border-amber-400/30 text-amber-400"
                    }`}
                  >
                    {isUser ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>

                  <div
                    className={`p-3.5 rounded-xl text-sm leading-relaxed border shadow-md whitespace-pre-wrap ${
                      isUser
                        ? "bg-sky-950/60 border-sky-500/40 text-sky-100 rounded-tr-none"
                        : "bg-slate-900 border-slate-700/80 text-slate-100 rounded-tl-none font-serif"
                    }`}
                  >
                    <span className="sr-only">
                      {isUser ? "You said: " : "Jeebes said: "}
                    </span>
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="py-1">
                <TieredLoadingIndicator />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-800 bg-slate-950/90 flex items-center gap-2"
          >
            <label htmlFor="chat-input" className="sr-only">
              Ask Jeebes a question
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              autoComplete="off"
              onChange={(e) => setInput(e.target.value)}
              placeholder="Inquire of Jeebes..."
              className="flex-1 bg-slate-900 border border-slate-700 focus:border-amber-400 text-slate-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all placeholder:text-slate-400"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={isLoading || !input.trim()}
              className="p-2.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-300 border border-amber-400/40 rounded-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Send aria-hidden className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Widget viewport: 60% on desktop, bottom half on mobile */}
        <section
          aria-label="Details"
          className="w-full lg:w-[60%] h-[50vh] lg:h-full bg-slate-950 flex items-center justify-center p-6 relative overflow-y-auto"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeWidget ?? "idle"}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ type: "spring", stiffness: 260, damping: 25 }}
              className="w-full flex justify-center"
            >
              {renderWidget(activeWidget)}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>
    </MotionConfig>
  );
}
