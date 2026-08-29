"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, Sparkles, Bot, User, Loader2 } from "lucide-react";

import { IdleState } from "@/components/widgets/IdleState";
import { TimelineWidget } from "@/components/widgets/TimelineWidget";
import { SkillsMatrixWidget } from "@/components/widgets/SkillsMatrixWidget";
import { ApiSandboxWidget } from "@/components/widgets/ApiSandboxWidget";
import { ReactFlowWidget } from "@/components/widgets/ReactFlowWidget";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Good day! I am Jeebes, your personal digital butler. How may I be of assistance in presenting our candidate's credentials, experience, or system architecture today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeWidget, setActiveWidget] = useState<string | null>(null);
  const [widgetPayload, setWidgetPayload] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessageText = input.trim();
    setInput("");

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userMessageText,
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: m.content,
          })),
        }),
      });

      const data = await response.json();

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.text || "At your service, sir or madam.",
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setActiveWidget(data.activeWidget ?? null);
      setWidgetPayload(data.widgetPayload ?? null);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content:
            "Pray forgive me, but I encountered an unforeseen disturbance while connecting to my intelligence engine.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderWidget = () => {
    switch (activeWidget) {
      case "timeline":
        return <TimelineWidget payload={widgetPayload} />;
      case "skills-matrix":
        return <SkillsMatrixWidget payload={widgetPayload} />;
      case "api-sandbox":
        return <ApiSandboxWidget payload={widgetPayload} />;
      case "react-flow":
        return <ReactFlowWidget payload={widgetPayload} />;
      default:
        return <IdleState />;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen w-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* LEFT PANEL: Chat Panel (40% Desktop / Full Width Stacked Mobile) */}
      <section className="w-full lg:w-[40%] flex flex-col h-[50vh] lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 relative">
        {/* Header */}
        <header className="p-4 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400">
              <Bot className="w-5 h-5" />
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

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[90%] ${
                msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
                  msg.role === "user"
                    ? "bg-sky-950/80 border-sky-500/40 text-sky-300"
                    : "bg-amber-500/15 border-amber-400/30 text-amber-400"
                }`}
              >
                {msg.role === "user" ? (
                  <User className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>

              <div
                className={`p-3.5 rounded-xl text-sm leading-relaxed border shadow-md ${
                  msg.role === "user"
                    ? "bg-sky-950/60 border-sky-500/40 text-sky-100 rounded-tr-none"
                    : "bg-slate-900 border-slate-700/80 text-slate-100 rounded-tl-none font-serif"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {/* Typing State */}
          {isLoading && (
            <div className="flex items-center gap-2 text-amber-300 text-xs italic font-serif p-2">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>Jeebes is consulting his references...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-800 bg-slate-950/90 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Inquire of Jeebes..."
            className="flex-1 bg-slate-900 border border-slate-700 focus:border-amber-400 text-slate-100 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-2.5 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 text-amber-300 border border-amber-400/40 rounded-lg transition-all focus:outline-none focus:ring-1 focus:ring-amber-400"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* RIGHT PANEL: Dynamic Viewport (60% Desktop / Full Width Stacked Mobile) */}
      <section className="w-full lg:w-[60%] h-[50vh] lg:h-full bg-slate-950 flex items-center justify-center p-6 relative overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeWidget || "idle"}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ type: "spring", stiffness: 260, damping: 25 }}
            className="w-full flex justify-center"
          >
            {renderWidget()}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
