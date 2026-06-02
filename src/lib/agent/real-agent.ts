import { isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/locale";
import type { MemoryStore } from "@/lib/memory/types";
import type { ChatRequestBody } from "./protocol";
import { decodeLine } from "./protocol";
import type { AgentEvent, AgentService, SendMessageInput } from "./types";

interface RealAgentOptions {
  /** Where Aria's memories are read from and written to (browser store today). */
  memory: MemoryStore;
  /** Override the chat endpoint (defaults to the in-app route). */
  endpoint?: string;
}

/**
 * The production `AgentService`: talks to `/api/chat` (Sonnet via the Vercel AI
 * Gateway) and adapts its NDJSON stream back into `AgentEvent`s for the UI.
 *
 * Memory is handled here, invisibly: it reads the browser store before sending,
 * and persists any `remember` tool call the model makes — so `useAriaChat` and
 * every presentational component stay untouched. Failures degrade to a calm,
 * neutral apology rather than crashing the chat.
 */
export function createRealAgentService({
  memory,
  endpoint = "/api/chat",
}: RealAgentOptions): AgentService {
  return {
    async *sendMessage({
      message,
      history,
    }: SendMessageInput): AsyncIterable<AgentEvent> {
      const locale = readLocaleFromCookie();
      const memories = await memory.list();
      const body: ChatRequestBody = { message, history, memories, locale };

      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        yield* gracefulFailure(locale);
        return;
      }

      if (!response.ok || !response.body) {
        yield* gracefulFailure(locale);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let newline: number;
          while ((newline = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, newline);
            buffer = buffer.slice(newline + 1);
            yield* consumeLine(line, locale, memory);
          }
        }
        // Flush any trailing partial line.
        if (buffer.trim()) yield* consumeLine(buffer, locale, memory);
      } finally {
        reader.releaseLock();
      }
    },
  };
}

/** Decode one NDJSON line and turn it into the events the UI should see. */
async function* consumeLine(
  line: string,
  locale: Locale | undefined,
  memory: MemoryStore,
): AsyncIterable<AgentEvent> {
  const event = decodeLine(line);
  if (!event) return;

  switch (event.type) {
    case "tool_call":
      if (event.name === "remember") {
        // Side-effect only — persist and swallow; the hook never sees it.
        await memory.add({
          content: event.args.item.content,
          kind: event.args.item.kind,
        });
      } else {
        yield event; // set_emotion → straight through to the field.
      }
      break;
    case "text_delta":
    case "done":
      yield event;
      break;
    case "error":
      // Don't surface raw model/gateway errors; speak a calm apology instead.
      yield { type: "text_delta", text: apology(locale) };
      break;
  }
}

/** Whole-request failure (network down, non-200): keep Aria calm and honest. */
async function* gracefulFailure(
  locale: Locale | undefined,
): AsyncIterable<AgentEvent> {
  yield {
    type: "tool_call",
    name: "set_emotion",
    args: { emotion: "neutral" },
  };
  yield { type: "text_delta", text: apology(locale) };
  yield { type: "done" };
}

function apology(locale: Locale | undefined): string {
  return locale === "es"
    ? "Algo se interpuso entre nosotros y no pude responder. Inténtalo de nuevo en un momento."
    : "Something came between us and I couldn't reach you. Try me again in a moment.";
}

function readLocaleFromCookie(): Locale | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`),
  );
  const value = match?.[1];
  return isLocale(value) ? value : undefined;
}
