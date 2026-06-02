# ARIA — Emotion Field

Aria is an agent **with emotions**. Her feelings are rendered as a living canvas
"emotion field" (radial filaments, halo, orbiting rings, sparks, starfield) that
shifts color and physics with her state. This is the frontend, ported from the
`emotion-agent.html` prototype to a modular Next.js app with **mocked services**
the backend / AI team will replace.

## Stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript** (strict)
- **Tailwind CSS v4** (CSS-first `@theme`)
- **next-intl** — bilingual (English / Spanish), cookie-based locale
- **Bun** for install / scripts

## Run it

```bash
bun install
bun run dev      # http://localhost:3000
```

Other scripts: `bun run build`, `bun run lint`, `bun run typecheck`, `bun run format`.

## The one thing to know: emotion is agent-controlled

The user **cannot** set Aria's mood. Aria changes her own emotion by emitting a
`set_emotion` **tool call** mid-response. The UI only reacts to an agent event
stream — it never decides the emotion itself. The bottom "emotion spectrum" is a
**read-only** indicator, not a selector.

### The swap point — `src/lib/agent/`

Everything funnels through one interface (`src/lib/agent/types.ts`):

```ts
export type AgentEvent =
  | { type: "tool_call"; name: "set_emotion"; args: { emotion: EmotionKey } }
  | { type: "text_delta"; text: string }
  | { type: "done" };

export interface AgentService {
  sendMessage(input: SendMessageInput): AsyncIterable<AgentEvent>;
}
```

`mockAgentService` (`src/lib/agent/mock-agent.ts`) simulates a tool-calling LLM:
it emits `set_emotion` first (the field reacts immediately), then streams the
reply word-by-word, then `done`. The keyword heuristic in `detect.ts` is a
stand-in for the model's judgement — **mock only**, not the source of truth.

**To wire the real agent:** implement `AgentService` (e.g. an AI-SDK
`streamText` call exposing a `set_emotion` tool, fetched via an `/api/chat`
route) and pass it to `useAriaChat(yourService)`. No component changes needed.

## Architecture

```
src/
├── app/                  # layout (fonts + i18n provider), page shell, globals.css
├── components/           # presentational + AriaExperience composition
│   ├── emotion-field/    # <canvas>
│   ├── chat/             # panel, header, message list, bubble, input, typing
│   ├── hud/              # corner readouts
│   ├── dock/             # EmotionLegend (read-only)
│   ├── i18n/             # LocaleToggle
│   └── overlays/         # vignette, grain
├── context/              # EmotionContext — shared active emotion + CSS vars + engine
├── hooks/                # useEmotionField (canvas lifecycle), useAriaChat (stream consumer)
├── lib/
│   ├── emotion/          # types, configs (physics/color), field-engine (canvas renderer)
│   └── agent/            # types, mock-agent, detect  ← backend swap lives here
├── i18n/                 # next-intl request config, locale cookie, setLocale action
└── messages/             # en.json, es.json (all copy + per-emotion reply pools)
```

- **`EmotionFieldEngine`** (`lib/emotion/field-engine.ts`) is plain TypeScript —
  no React — so it's testable and reusable. It lerps smoothly toward a target
  emotion and respects `prefers-reduced-motion`.
- **`EmotionContext`** is the single source of truth for the active emotion: it
  drives the canvas, the `--er/--eg/--eb` CSS variables (all glows/borders), and
  the legend/HUD.

## i18n

All copy — including Aria's reply pools — lives in `src/messages/{en,es}.json`.
`src/lib/emotion/emotions.ts` holds physics/color only, no text. The language
toggle sets a cookie and refreshes in place (no URL change), keeping the
immersive view intact. Already-sent messages keep their original language;
new replies use the selected one.
