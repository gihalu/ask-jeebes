"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";

import { DetailsPanel } from "@/components/DetailsPanel";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { ChatInput } from "@/components/chat/ChatInput";
import { MessageList } from "@/components/chat/MessageList";
import { SourceButton } from "@/components/source/SourceButton";
import {
  ViewSourceProvider,
  useViewSource,
} from "@/components/source/ViewSourceProvider";
import { useChat } from "@/hooks/use-chat";
import type { WidgetId } from "@/lib/chat-types";

/** On phones only one of the two columns shows at a time. */
type MobileView = "chat" | "details";

export default function Home() {
  return (
    <ViewSourceProvider>
      <ChatApp />
    </ViewSourceProvider>
  );
}

/**
 * Lays out the chat beside the details panels and connects them: a reply
 * can open a panel, and a panel can ask the chat a question. The
 * conversation itself lives in useChat.
 */
function ChatApp() {
  const { enabled: codeMode } = useViewSource();
  const [activeWidget, setActiveWidget] = useState<WidgetId | null>(null);
  const [mobileView, setMobileView] = useState<MobileView>("chat");

  // On wide screens the panel sits beside the chat, so a reply switches it at
  // once. On phones the reply offers a button instead of yanking the view.
  const { messages, isLoading, sendMessage, reset, showSuggestions } = useChat({
    onWidget: setActiveWidget,
  });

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

  const showWidget = useCallback((widget: WidgetId) => {
    setActiveWidget(widget);
    setMobileView("details");
  }, []);

  const askFromPanel = (question: string) => {
    setMobileView("chat");
    void sendMessage(question);
  };

  const startOver = () => {
    reset();
    setActiveWidget(null);
    inputRef.current?.focus();
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex h-dvh w-full flex-col overflow-hidden bg-slate-950 font-sans text-slate-100 lg:flex-row">
        {/* Chat panel: left column on desktop, its own screen on phones */}
        <section
          aria-label="Chat with Jeebes"
          data-source="chat"
          className={`${mobileView === "chat" ? "flex" : "hidden"} relative h-full w-full flex-col bg-slate-900 lg:flex lg:w-[42%] lg:max-w-[640px] lg:border-r lg:border-slate-700`}
        >
          <ChatHeader
            canStartOver={messages.length > 1}
            onStartOver={startOver}
            onBrowse={() => setMobileView("details")}
          />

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

          <MessageList
            messages={messages}
            isLoading={isLoading}
            showSuggestions={showSuggestions}
            activeWidget={activeWidget}
            onAsk={(question) => void sendMessage(question)}
            onOpenWidget={showWidget}
          />

          <ChatInput
            ref={inputRef}
            busy={isLoading}
            onSend={(question) => void sendMessage(question)}
          />
        </section>

        {/* Details panel: right column on desktop, its own screen on phones */}
        <section
          aria-label="Details"
          className={`${mobileView === "details" ? "flex" : "hidden"} h-full min-w-0 flex-1 flex-col bg-slate-950 lg:flex`}
        >
          <DetailsPanel
            ref={panelRef}
            activeWidget={activeWidget}
            onSelect={setActiveWidget}
            onBack={() => setMobileView("chat")}
            onAsk={askFromPanel}
          />
        </section>
      </main>
    </MotionConfig>
  );
}
