"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/agent/types";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";

interface MessageListProps {
  messages: Message[];
  isStreaming: boolean;
}

export function MessageList({ messages, isStreaming }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isStreaming]);

  // Only show the typing dots during the "thinking" gap, before Aria's bubble
  // starts streaming text.
  const showTyping =
    isStreaming && messages[messages.length - 1]?.role === "user";

  return (
    <div
      ref={scrollRef}
      className="msg-scroll flex flex-1 flex-col gap-[11px] overflow-y-auto px-4 pt-4 pb-[6px]"
    >
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
      {showTyping && <TypingIndicator />}
    </div>
  );
}
