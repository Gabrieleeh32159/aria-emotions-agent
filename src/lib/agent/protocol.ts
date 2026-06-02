import type { Locale } from "@/i18n/locale";
import type { MemoryItem } from "@/lib/memory/types";
import type { AgentEvent, Message } from "./types";

/**
 * Wire contract between the browser (`real-agent.ts`) and the chat route
 * (`/api/chat`). The server streams **newline-delimited JSON** (NDJSON): one
 * `WireEvent` per line. Each line is exactly an `AgentEvent`, so the client can
 * decode straight into the type the rest of the app already understands.
 */
export type WireEvent = AgentEvent;

/** POST body the browser sends to `/api/chat`. */
export interface ChatRequestBody {
  message: string;
  history: Message[];
  /** Aria's current memories, read from the browser store and sent for context. */
  memories: MemoryItem[];
  /**
   * Active UI locale; Aria replies in this language. Optional — when omitted the
   * route falls back to the `ARIA_LOCALE` cookie, then the default locale.
   */
  locale?: Locale;
}

/** Serialize one event as a single NDJSON line (trailing newline included). */
export function encodeEvent(event: WireEvent): string {
  return JSON.stringify(event) + "\n";
}

/** Parse one NDJSON line into an event, or `null` if it is blank/garbage. */
export function decodeLine(line: string): WireEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as WireEvent;
  } catch {
    return null;
  }
}
