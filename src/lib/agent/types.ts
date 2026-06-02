import type { EmotionKey } from "@/lib/emotion/types";
import type { MemoryItem } from "@/lib/memory/types";

export type MessageRole = "user" | "aria";

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
}

/**
 * A single event in the agent's response stream.
 *
 * This mirrors how a real tool-calling LLM responds: it can emit tool calls
 * (which drive Aria's visual state and her memory) interleaved with streaming
 * text. The frontend never decides the emotion itself — it only reacts to these
 * events.
 *
 * The hook (`useAriaChat`) only handles `set_emotion`, `text_delta`, and `done`.
 * The `remember` and `error` branches are produced/handled inside the real
 * `AgentService` (memory persistence, graceful failures) and never need to reach
 * presentational components.
 */
export type AgentEvent =
  | { type: "tool_call"; name: "set_emotion"; args: { emotion: EmotionKey } }
  | { type: "tool_call"; name: "remember"; args: { item: MemoryItem } }
  | { type: "text_delta"; text: string }
  | { type: "error"; message: string }
  | { type: "done" };

/** Per-emotion reply pools, supplied by the active locale's messages. */
export type ReplyPool = Record<EmotionKey, string[]>;

export interface SendMessageInput {
  message: string;
  history: Message[];
  /** Localized reply pools — the mock picks from these. A real backend ignores it. */
  replies: ReplyPool;
}

/**
 * The contract the backend/AI team will implement. Replace `mockAgentService`
 * with a real implementation (e.g. an AI-SDK `streamText` call exposing a
 * `set_emotion` tool) and no UI code needs to change.
 */
export interface AgentService {
  sendMessage(input: SendMessageInput): AsyncIterable<AgentEvent>;
}
