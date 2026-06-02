"use client";

import { useMemo } from "react";
import { createRealAgentService } from "@/lib/agent/real-agent";
import { memoryStore } from "@/lib/memory";
import { useAriaChat } from "@/hooks/useAriaChat";
import { ChatInput } from "./ChatInput";
import { MessageList } from "./MessageList";
import { PanelHeader } from "./PanelHeader";

/** The centered glass conversation panel. Owns the chat state machine. */
export function ChatPanel() {
  // The real agent: Sonnet via the Vercel AI Gateway, with browser-backed memory.
  // Swap for `mockAgentService` to run fully offline.
  const agent = useMemo(
    () => createRealAgentService({ memory: memoryStore }),
    [],
  );
  const { messages, isStreaming, send } = useAriaChat(agent);

  return (
    <div
      className="glass-panel absolute top-[72px] right-[4vw] bottom-[116px] left-[4vw] z-[2] flex flex-col overflow-hidden rounded-[20px] sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:h-[clamp(380px,58vh,600px)] sm:w-[clamp(300px,30vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2"
    >
      <PanelHeader />
      <MessageList messages={messages} isStreaming={isStreaming} />
      <ChatInput onSend={send} disabled={isStreaming} />
    </div>
  );
}
