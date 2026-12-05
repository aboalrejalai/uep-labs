# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

`AGENTS.md` is a symlink to this file: edit only this one.

## Project

UEP Labs is the interactive 3D smart whiteboard, team UEP Labs' project in the Shiraa 2026 hackathon. Read `README.md` and `docs/MA-L-005-project-idea.html` before you start. The HTML file is about 6 MB because its fonts, images and PDF are embedded; most of its text is rendered from inline data, so search it for Arabic strings rather than reading it whole.

## Deadline

The final submission is on **4 Dec 2026**. No new features after 2 Dec. Build one complete scenario before anything else: a question, then a board with voice, then a 3D model (the electrical circuit lab).

## Current state

The Next.js app is scaffolded; plan `.agents/plans/001-smart-whiteboard-mvp.plan.md` is being built. Commands (bun):

- `bun install`: install dependencies
- `bun dev`: run locally on http://localhost:3000
- `bun run build`: production build
- `bun test`: unit tests (`src/**/*.test.ts`)
- `bun run lint`: ESLint

The keys live in `.env.local` (git-ignored, server only): `GEMINI_API_KEY` and `HUMAIN_VOICE_API_KEY`. `.env.example` lists them with the optional overrides.

## Rules

- **Stack:** Next.js 16 (App Router) + React 19.3 + TypeScript + Tailwind + Three.js/R3F + Gemini (lessons: `gemini-4-hydrogen` by default; voice: `gemini-3.8-flash-tts`) + HUMAIN Voice (`nebula` TTS). The model is fixed to Hydrogen on low effort (`withFixedModel` in `src/lib/ai-options.ts`); the student picks only the voice in the board's account menu (`components/board/AiMenu.tsx`); the settings are part of the cache key. HUMAIN (Abdullah) is the default voice because Google's free TTS allows 3 clips a minute; a busy lesson model falls back to 3.8 Flash, then 3.5 Flash-Lite. Everything runs locally for the hackathon: no Supabase or database; lessons and audio are cached on disk. Board drawing uses rough.js, SVG, Framer Motion and KaTeX.
- **UI:** upstream shadcn/ui with the Takwin Soft identity (teal `#037272`, IBM Plex Sans Arabic, lucide, light only), using the skill in `.agents/skills/takwin-soft` (linked from `.claude/skills/takwin-soft`). The sidebar and header are copied from the Takwin club app (`~/Desktop/Project/Takwin/components`). Arabic, right to left.
- **AI output:** strict JSON checked with Zod. The model never returns x/y coordinates or free-form SVG. The layout engine in the front end places the elements.
- **Keys:** the Gemini key is never sent to the browser. AI calls go through a server route or an Edge Function.
- **Versions:** every set of changes raises the last number by one (`0.0.2`, …) and adds an entry to `CHANGELOG.md` (entry and release index row) in the same commit.
- **Replies:** answer the owner in Arabic, in short, practical points.

## Architecture

The system is a JSON-driven rendering pipeline: no video is streamed and the model draws nothing itself.

1. **Input** (the board's question bar, `components/board/Composer.tsx`): a typed question, a spoken one (mic), or a photo of a book page. No school stage is sent: the model works out the level from the question (`stage` is optional in the API).
2. **API** (`src/app/api/explain/route.ts`): hashes the normalized question with the stage (`auto` when none) and looks it up in the local disk cache (`.cache/lessons/<hash>.json`). A hit returns the stored lesson straight away.
3. **Generation:** on a miss, Gemini is called with structured output; the result is validated against the Zod schema in `src/lib/schema.ts` before it is saved or shown. Each step's `say` text goes through TTS into a small audio file under `public/audio/<hash>/`, and its URL and duration are written into the step. In production lessons, audio and pictures are saved in `~/uep-labs-data` (`src/lib/data-dir.ts`, outside the app so a redeploy keeps them) and shared with the whole team in the sidebar's «دروس الفريق». Files written while the server runs are served by `src/app/api/files/[...path]` (a fallback rewrite in `next.config.ts`), since `next start` serves only build-time `public/` files. Deploy notes: `docs/deploy-hostinger.md`.
4. **Playback** (`src/app/session/[id]/page.tsx`, `src/app/board/page.tsx`): `components/board/BoardApp.tsx` is a full-screen board over the shell (X back to `/`, sound and account menu top left, the question bar at the bottom). `LessonView.tsx` with `useLessonPlayer.ts` plays the steps in order: for each step it reads the real `audio.duration` and passes it to `BoardItem` (`ArabicRevealText` with the pen, `RoughCanvas`, `GraphSketch`), so writing and drawing end with the sentence; muting keeps the timing. A step with `summon_3d` shows the lab beside the board (a panel on mobile) and passes `mode` and `highlight_parts` as props to the lab component under `components/labs3d/`.
5. **Interrupt:** a "stop and ask" button pauses the audio and sends the follow-up with the previous steps only; the answer is injected as an extra step into the same session.

### The lesson contract

`docs/schema/lesson-schema.txt` is the sample JSON the front end and back end agree on; `src/lib/schema.ts` must match it. Key fields:

- Lesson: `lesson_id`, `title`, `grade_level`, `layout_pattern`, `steps[]`.
- `layout_pattern` is one of `flow_vertical`, `comparison_split`, `concept_cards`, `lab_3d_split`. The model picks the pattern only; `src/lib/layoutEngine.ts` computes positions and sizes for the screen width, right to left.
- Step: `id`, `say`, `audio_url`, `duration_ms`, optional `board_actions[]`, `summon_3d`, `checkpoint`.
- `board_actions` types in the sample: `heading`, `badge_pair`, `formula` (LaTeX for KaTeX), `note` (with `tone`). The app adds `text`, `icon`, `bubble` and `box` (with a colour name), `list`, `image` (search words; the server adds `src`: kind `photo` or `diagram` from Wikimedia Commons, `book_cover` from Open Library, `clipart` from Iconify's MIT/Apache sets, checked by `src/lib/svg-safe.ts`), `graph` (a standard curve by name) and `circuit` (series or parallel, 1 to 3 bulbs or resistors, drawn with flowing current). Every heading after the first starts a new board page (`layoutEngine.ts`); questions (`checkpoint`) wait behind the «اختبرني» button. Every shape is a fixed SVG template; icons are referenced by name from `src/lib/icons.ts`.
- `open_lab`: `lab_id` from the lab library. `summon_3d` (the older 3D circuit lab): `lab_id`, `mode`, `highlight_parts`, `animate_current`, `interactive_controls`.
- `checkpoint`: `question`, `options`, `correct_index`, `explanation` ("predict before you try").

### Labs

The lab library is 122 PhET simulations (`src/lib/labs/catalog.ts`, from the UEP app's `phetSimulations.ts`, icons in `public/labs/icons`). A step's `open_lab: { lab_id }` shows one beside the board (`components/labs/LabFrame.tsx`); `/labs` lists them. `bun run labs:download` saves them to `public/phet/` (git-ignored, ~370 MB) so they run offline. The older hand-built 3D circuit lab (`summon_3d`, `/lab/circuit`) is kept but no longer used by lessons.

### Topics

Lessons cover any safe topic, not only school: books, money, habits, study skills. Gemini uses Google Search grounding when allowed (`GEMINI_SEARCH=off` turns it off). `image` actions carry search words only; `src/lib/images.ts` finds the picture (Wikimedia Commons or Open Library) and saves it to `public/lesson-media/<key>/`. Icons come from a local Fluent Emoji subset (`src/lib/board-icons.ts`, rebuilt by `bun scripts/build-icons.ts`). The student's pen, highlighter and pictures live in `components/board/InkLayer.tsx`, saved per lesson in localStorage.

### Targets

One lesson session under 500 KB and generated in under 8 seconds; audio/visual sync at least 95% accurate with no overlapping elements.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
