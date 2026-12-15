"use client";

import { useCallback, useRef, useState } from "react";

import type {
  AnswerOrigin,
  ChatMessage,
  ChatResponse,
  WidgetId,
} from "@/lib/chat-types";

/** One message in the chat, as the page shows it. */
export interface Message extends ChatMessage {
  id: string;
  /** The widget this reply opened, so the visitor can go back to it. */
  widget?: WidgetId | null;
  /** Where an assistant reply came from; see AnswerOrigin. */
  origin?: AnswerOrigin;
}

export const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Good day! I am Jeebes, Aaron Wagner's digital butler. Ask me anything about Aaron's experience and skills, or how this very site was built.",
};

export const CONNECTION_ERROR =
  "Pray forgive me, but I encountered an unforeseen disturbance while connecting to my intelligence engine. The panels beside me still work while I recover.";

interface UseChatOptions {
  /** Called when a reply names a widget, so the page can show it. */
  onWidget?: (widget: WidgetId) => void;
  /** Swappable for tests. */
  fetchImpl?: typeof fetch;
}

/**
 * The conversation with Jeebes: the messages so far, whether a reply is on
 * its way, and the actions that change them. It knows nothing about layout,
 * so the page decides where messages and widgets appear.
 */
export function useChat({ onWidget, fetchImpl = fetch }: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);

  // A ref, not state, so two quick sends can't both get through before the
  // re-render, and a counter so a reply that lands after New chat is dropped.
  const loadingRef = useRef(false);
  const conversationRef = useRef(0);

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || loadingRef.current) return;

      const conversation = conversationRef.current;
      const history: Message[] = [
        ...messages,
        { id: crypto.randomUUID(), role: "user", content: text },
      ];
      const addReply = (
        content: string,
        widget: WidgetId | null,
        origin: AnswerOrigin,
      ) => {
        if (conversation !== conversationRef.current) return;
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content,
            widget,
            origin,
          },
        ]);
      };

      setMessages(history);
      loadingRef.current = true;
      setIsLoading(true);

      try {
        const response = await fetchImpl("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // The welcome message is UI-only; the server gets the real
          // conversation.
          body: JSON.stringify({
            messages: history
              .filter((m) => m.id !== WELCOME_MESSAGE.id)
              .map(({ role, content }) => ({ role, content })),
          }),
        });

        const data = (await response.json()) as ChatResponse;
        const widget = response.ok ? data.activeWidget : null;
        addReply(
          data.text || "At your service.",
          widget,
          data.origin ?? (response.ok ? "model" : "unavailable"),
        );
        if (widget && conversation === conversationRef.current) {
          onWidget?.(widget);
        }
      } catch (err) {
        console.error(err);
        addReply(CONNECTION_ERROR, null, "unavailable");
      } finally {
        if (conversation === conversationRef.current) {
          loadingRef.current = false;
          setIsLoading(false);
        }
      }
    },
    [fetchImpl, messages, onWidget],
  );

  /** Starts over with only the welcome message. */
  const reset = useCallback(() => {
    conversationRef.current += 1;
    loadingRef.current = false;
    setIsLoading(false);
    setMessages([WELCOME_MESSAGE]);
  }, []);

  // Offer the suggested questions at the start, and again after Jeebes
  // couldn't answer, since those still have prepared answers.
  const showSuggestions =
    !isLoading &&
    (messages.length === 1 || messages.at(-1)?.origin === "unavailable");

  return { messages, isLoading, sendMessage, reset, showSuggestions };
}
