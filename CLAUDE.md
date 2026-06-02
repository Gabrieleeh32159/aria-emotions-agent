# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

> The import above carries the Next.js version rules — this repo uses Next.js 16, which has breaking
> changes vs. older training data. Consult `node_modules/next/dist/docs/` before writing Next-specific code.

## What this is

Frontend for **ARIA — an agent _with emotions_**. Aria's feelings are rendered as a full-screen
canvas "emotion field" (radial filaments, halo, orbit rings, sparks, starfield) that shifts color
and physics with her state, wrapped around a glass chat panel. Ported from the `emotion-agent.html`
prototype (kept at repo root as the visual reference of record). Aria is powered by **Claude Sonnet
via the Vercel AI SDK** (`@ai-sdk/anthropic`, `ANTHROPIC_API_KEY`) through `src/app/api/chat/route.ts`;
a mock service is kept for offline/test use. She remembers the user via a browser-backed `MemoryStore`
(`src/lib/memory/`).

## Commands

Package manager is **Bun**. Node 22.

```bash
bun install
bun run dev          # dev server → http://localhost:3000
bun run build        # production build (Turbopack)
bun run typecheck    # tsc --noEmit
bun run lint         # eslint (flat config, eslint.config.mjs)
bun run format       # prettier --write . (sorts Tailwind classes)
```

There is **no test runner configured** (lean tooling was chosen). Verify changes with
`typecheck` + `lint` + `build`, and by exercising pure modules directly with Bun: a throwaway script
at repo root (so `@/*` tsconfig paths resolve) that imports from `@/lib/...` and runs via `bun script.ts`.
The agent stream and `EmotionFieldEngine` are framework-agnostic and testable this way.

## Core architectural principle: emotion is agent-controlled

**The user can never set Aria's mood.** Aria changes her own emotion by emitting a `set_emotion`
**tool call** mid-response. The UI only reacts to an agent event stream — it never decides the emotion
itself. The bottom emotion spectrum (`components/dock/EmotionLegend.tsx`) is a **read-only** indicator
(`aria-current`, no click handlers), not a selector. Do not reintroduce manual emotion controls.

### The agent swap point — `src/lib/agent/`

Everything funnels through one interface in `types.ts`:

```ts
type AgentEvent =
  | { type: "tool_call"; name: "set_emotion"; args: { emotion: EmotionKey } }
  | { type: "tool_call"; name: "remember"; args: { item: MemoryItem } } // service-internal
  | { type: "text_delta"; text: string }
  | { type: "error"; message: string } // service-internal
  | { type: "done" };
interface AgentService {
  sendMessage(input: SendMessageInput): AsyncIterable<AgentEvent>;
}
```

Two interchangeable `AgentService` implementations, injected via `useAriaChat(agent)`:

- **`real-agent.ts`** (default, wired in `ChatPanel`) — POSTs to `/api/chat` and adapts the route's
  **NDJSON** stream back into `AgentEvent`s. It also owns memory invisibly: reads the browser store
  before sending and persists any `remember` tool call, so the hook/components never deal with memory.
  Network/model failures degrade to a calm neutral apology.
- **`mock-agent.ts`** — offline simulation; emits `set_emotion` **first**, then streams a canned
  reply word-by-word, then `done`. `detect.ts` (keyword heuristic) is a **mock-only** stand-in for the
  model's judgement — NOT the frontend's source of truth.

**The route** (`src/app/api/chat/route.ts`, `runtime = "nodejs"`) calls AI-SDK `streamText` with
`anthropic("claude-sonnet-4-6")` and two zod-typed tools — `set_emotion` and `remember`.
It maps `result.fullStream` chunks → NDJSON `AgentEvent`s. Aria's persona (intense, fiercely
supportive, emotion-first, locale-aware) lives in `src/lib/agent/system-prompt.ts`. The wire contract
(event shapes + request body + encode/decode) is `src/lib/agent/protocol.ts`. Requires
`ANTHROPIC_API_KEY` (see `.env.example`). To route through the Vercel AI Gateway instead, swap the
`model` to the string `"anthropic/claude-sonnet-4-6"` and use `AI_GATEWAY_API_KEY`.

The `AgentEvent`/`AgentService` contract is the swap seam — keep it intact. `remember`/`error` are
handled inside the service and never reach the hook's `set_emotion`/`text_delta`/`done` switch.

### Memory — `src/lib/memory/`

`MemoryStore` is a fully **async** interface (`list/add/remove/clear`) so today's
`LocalStorageMemoryStore` (key `aria:memory:v1`, SSR-guarded, capped to ~50 items) can be swapped for
a DB-backed store later by changing the single `memoryStore` binding in `index.ts` — no call sites
change. Memory round-trips: client reads it → sends with the request → route injects it into the
system prompt → model recalls it and emits `remember` for new facts → client persists.

## Data flow

```
ChatInput → useAriaChat.send() → agentService.sendMessage() (async stream)
  ├─ tool_call set_emotion → EmotionContext.setEmotion(key, {fire:true})
  │     ├─ EmotionFieldEngine.setTarget()  (canvas lerps to new physics/color)
  │     ├─ writes --er/--eg/--eb on <html>  (all glows/borders cross-fade)
  │     └─ engine.fireEvent(key)            (burst/ring choreography)
  └─ text_delta → appended into Aria's streaming bubble
```

- **`context/EmotionContext.tsx`** is the single source of truth for the active emotion. It owns the
  `engineRef` and is the ONLY place that writes the `--er/--eg/--eb` CSS variables. Components read
  `activeEmotion`/`activeConfig` from `useEmotion()`; they must not set emotion color directly.
- **`lib/emotion/field-engine.ts`** — `EmotionFieldEngine`, plain TypeScript (no React). The canvas
  render loop ported 1:1 from the prototype. Lerps smoothly toward a target emotion and honors
  `prefers-reduced-motion`. `hooks/useEmotionField.ts` owns its lifecycle (instantiate, resize,
  start/stop, register with the context).
- **`lib/emotion/emotions.ts`** holds physics/color only — **no human-readable text**. All copy lives
  in i18n messages.
- **`components/chat/MessageBubble.tsx`** renders Aria's replies as **markdown** (`react-markdown` +
  `remark-gfm`) — she writes `**bold**`, `*italics*`, lists, etc. User messages render as literal text
  (never parsed). Markdown element styling is the `.md` helper in `globals.css` and tracks `--emo`.

## i18n (next-intl, cookie-based)

Bilingual **English / Spanish**, no URL routing — locale lives in the `ARIA_LOCALE` cookie so the
immersive view never navigates. `src/i18n/request.ts` reads the cookie; `LocaleToggle` calls the
`setLocale` server action (`src/i18n/actions.ts`) then `router.refresh()`. **All** strings — including
Aria's per-emotion reply pools and the seed conversation — live in `src/messages/{en,es}.json`. When
adding any user-facing text, add it to BOTH locale files; never hardcode copy in components.
Already-sent chat messages keep their original language; only new replies use the switched locale.

## Styling

Tailwind v4 (CSS-first, configured via `@theme` in `src/app/globals.css`) for layout/typography.
Emotion-reactive color is **runtime-dynamic**, so it stays in CSS as `rgb(var(--emo) / α)` where
`--emo: var(--er) var(--eg) var(--eb)`. The `@property` declarations and reactive helper classes
(`.glass-panel`, `.pulse-dot`, `.bub-aria`, `.legend-chip`, `.hud`, etc.) live in `globals.css`.
Prefer these helper classes for anything that must track the active emotion; use Tailwind utilities
for structural styling. Fonts: Sora (display/body) + Space Mono (HUD/labels) via `next/font/google`.
