import { detectEmotion } from "./detect";
import type { AgentEvent, AgentService, SendMessageInput } from "./types";

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Mocked agent. Simulates a tool-calling LLM:
 *   1. decides an emotion and emits a `set_emotion` tool call FIRST, so the
 *      field reacts the instant the "thought" lands;
 *   2. streams a canned reply word-by-word as `text_delta` events;
 *   3. emits `done`.
 *
 * Swap this single object for a real `AgentService` (e.g. fetching `/api/chat`
 * and parsing an SSE stream from an AI-SDK agent) and the UI is unchanged.
 */
export const mockAgentService: AgentService = {
  async *sendMessage({
    message,
    replies,
  }: SendMessageInput): AsyncIterable<AgentEvent> {
    // Simulated "thinking" latency before the agent commits to a feeling.
    await delay(420);

    const emotion = detectEmotion(message);
    yield { type: "tool_call", name: "set_emotion", args: { emotion } };

    // Small beat after the emotion lands before words start.
    await delay(340);

    const reply = pick(replies[emotion]);
    const words = reply.split(" ");
    for (let i = 0; i < words.length; i++) {
      yield { type: "text_delta", text: i === 0 ? words[i] : ` ${words[i]}` };
      await delay(55 + Math.random() * 70);
    }

    yield { type: "done" };
  },
};
