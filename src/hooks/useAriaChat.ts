"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useEmotion } from "@/context/EmotionContext";
import { mockAgentService } from "@/lib/agent/mock-agent";
import type { AgentService, Message, ReplyPool } from "@/lib/agent/types";

let messageCounter = 0;
function nextId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
}

/**
 * Chat state machine. Consumes the agent event stream and applies it:
 *   - `set_emotion` tool calls drive the field via the emotion context;
 *   - `text_delta` events stream into Aria's current bubble.
 *
 * `agent` defaults to the mock but is injectable so the real service can be
 * dropped in later.
 */
export function useAriaChat(agent: AgentService = mockAgentService) {
  const t = useTranslations();
  const { setEmotion } = useEmotion();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamingRef = useRef(false);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || streamingRef.current) return;

      streamingRef.current = true;
      setIsStreaming(true);
      setMessages((prev) => [
        ...prev,
        { id: nextId("user"), role: "user", text },
      ]);

      const replies = t.raw("replies") as ReplyPool;
      let ariaId: string | null = null;

      try {
        for await (const event of agent.sendMessage({
          message: text,
          history: messages,
          replies,
        })) {
          if (event.type === "tool_call" && event.name === "set_emotion") {
            setEmotion(event.args.emotion, { fire: true });
          } else if (event.type === "text_delta") {
            if (!ariaId) {
              ariaId = nextId("aria");
              const id = ariaId;
              setMessages((prev) => [
                ...prev,
                { id, role: "aria", text: event.text },
              ]);
            } else {
              const id = ariaId;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === id ? { ...m, text: m.text + event.text } : m,
                ),
              );
            }
          }
        }
      } finally {
        streamingRef.current = false;
        setIsStreaming(false);
      }
    },
    [agent, messages, setEmotion, t],
  );

  return { messages, isStreaming, send };
}
