import { cookies } from "next/headers";
import { anthropic } from "@ai-sdk/anthropic";
import {
  generateId,
  stepCountIs,
  streamText,
  tool,
  type ModelMessage,
} from "ai";
import { z } from "zod";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/i18n/locale";
import { EMOTION_KEYS, type EmotionKey } from "@/lib/emotion/types";
import type { ChatRequestBody, WireEvent } from "@/lib/agent/protocol";
import { encodeEvent } from "@/lib/agent/protocol";
import type { Message } from "@/lib/agent/types";
import type { MemoryItem, MemoryKind } from "@/lib/memory/types";
import { buildSystemPrompt } from "@/lib/agent/system-prompt";

// Anthropic SDK + streaming → Node runtime (not edge).
export const runtime = "nodejs";

/** Aria runs on Claude Sonnet via the direct Anthropic provider (reads ANTHROPIC_API_KEY). */
const MODEL = anthropic("claude-sonnet-4-6");

export async function POST(request: Request): Promise<Response> {
  let body: Partial<ChatRequestBody>;
  try {
    body = (await request.json()) as Partial<ChatRequestBody>;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return Response.json({ error: "Missing `message`" }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history : [];
  const memories = Array.isArray(body.memories) ? body.memories : [];
  const locale = await resolveLocale(body.locale);

  const messages: ModelMessage[] = [
    ...history.map(toModelMessage),
    { role: "user", content: message },
  ];

  // `set_emotion` and `remember` are signal tools: they exist so the model can
  // emit structured side-effects mid-response. Their `execute` returns a trivial
  // ack so generation continues straight into the spoken reply.
  const tools = {
    set_emotion: tool({
      description:
        "Set Aria's current visible emotion. Call this BEFORE replying, every turn.",
      inputSchema: z.object({
        emotion: z.enum([...EMOTION_KEYS]),
      }),
      execute: async () => ({ ok: true }),
    }),
    remember: tool({
      description:
        "Store a durable fact about the user for future conversations (name, people in their life, job/boss, big events, clear preferences). Do not store trivial small talk.",
      inputSchema: z.object({
        content: z
          .string()
          .describe(
            "A concise statement of the fact, e.g. 'the user's dog is named Mango'.",
          ),
        kind: z.enum(["fact", "event", "preference"]).optional(),
      }),
      execute: async () => ({ ok: true }),
    }),
  };

  const result = streamText({
    model: MODEL,
    system: buildSystemPrompt({ locale, memories }),
    messages,
    tools,
    // Allow the model to call a tool and then continue into spoken text.
    stopWhen: stepCountIs(4),
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: WireEvent) =>
        controller.enqueue(encoder.encode(encodeEvent(event)));

      try {
        for await (const part of result.fullStream) {
          switch (part.type) {
            case "tool-call": {
              if (part.toolName === "set_emotion") {
                const { emotion } = part.input as { emotion: EmotionKey };
                emit({
                  type: "tool_call",
                  name: "set_emotion",
                  args: { emotion },
                });
              } else if (part.toolName === "remember") {
                const input = part.input as {
                  content: string;
                  kind?: MemoryKind;
                };
                const item: MemoryItem = {
                  id: generateId(),
                  content: input.content,
                  kind: input.kind ?? "fact",
                  createdAt: Date.now(),
                };
                emit({ type: "tool_call", name: "remember", args: { item } });
              }
              break;
            }
            case "text-delta": {
              if (part.text) emit({ type: "text_delta", text: part.text });
              break;
            }
            case "error": {
              emit({ type: "error", message: errorMessage(part.error) });
              break;
            }
            default:
              break;
          }
        }
        emit({ type: "done" });
      } catch (err) {
        emit({ type: "error", message: errorMessage(err) });
        emit({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function resolveLocale(fromBody: Locale | undefined): Promise<Locale> {
  if (isLocale(fromBody)) return fromBody;
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
}

function toModelMessage(m: Message): ModelMessage {
  return {
    role: m.role === "aria" ? "assistant" : "user",
    content: m.text,
  };
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "Unknown error";
}
