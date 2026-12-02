# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

`AGENTS.md` is a symlink to this file: edit only this one.

## Project

UEP Labs is the interactive 3D smart whiteboard, team UEP Labs' project in the Shiraa 2026 hackathon. Read `README.md` and `docs/MA-L-005-project-idea.html` before you start. The HTML file is about 6 MB because its fonts, images and PDF are embedded; most of its text is rendered from inline data, so search it for Arabic strings rather than reading it whole.

## Deadline

The final submission is on **4 Dec 2026**. No new features after 2 Dec. Build one complete scenario before anything else: a question, then a board with voice, then a 3D model (the electrical circuit lab).

## Current state

No app is scaffolded yet: there is no `package.json`, so there are no build, lint or test commands. When you scaffold the Next.js app, follow the planned layout in `docs/schema/folder-tree.txt` and add the real commands to this file.

## Rules

- **Stack:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind + Three.js/R3F + Supabase + Gemini. Board drawing uses rough.js, SVG, Framer Motion and KaTeX.
- **UI:** upstream shadcn/ui with the Saudi Soft identity, using the skill in `.agents/skills/saudi-soft` (linked from `.claude/skills/saudi-soft`), in Mode C only (composition rules). Arabic, right to left.
- **AI output:** strict JSON checked with Zod. The model never returns x/y coordinates or free-form SVG. The layout engine in the front end places the elements.
- **Keys:** the Gemini key is never sent to the browser. AI calls go through a server route or an Edge Function.
- **Versions:** every set of changes raises the last number by one (`0.0.2`, …) and adds an entry to `CHANGELOG.md` (entry and release index row) in the same commit.
- **Replies:** answer the owner in Arabic, in short, practical points.

## Architecture

The system is a JSON-driven rendering pipeline: no video is streamed and the model draws nothing itself.

1. **Input** (`src/app/page.tsx`): a text question or a photo of a book page, plus the school stage.
2. **API** (`src/app/api/explain/route.ts`): hashes the normalized question with the stage and looks it up in the Supabase `lesson_cache` table. A hit returns the stored lesson straight away.
3. **Generation:** on a miss, Gemini is called with structured output; the result is validated against the Zod schema in `src/lib/schema.ts` before it is saved or shown. Each step's `say` text goes through TTS into a small Opus/MP3 file in Supabase Storage, and its URL and duration are written into the step.
4. **Playback** (`src/app/session/[id]/page.tsx`): `SmartBoard.tsx` plays the steps in order. For each step it reads the real `audio.duration` and passes it to `ArabicRevealText` and `RoughCanvas`, so writing and drawing end with the sentence. A step with `summon_3d` splits the screen (a panel on mobile) and passes `mode` and `highlight_parts` as props to the lab component under `components/labs3d/`.
5. **Interrupt:** a "stop and ask" button pauses the audio and sends the follow-up with the previous steps only; the answer is injected as an extra step into the same session.

### The lesson contract

`docs/schema/lesson-schema.txt` is the sample JSON the front end and back end agree on; `src/lib/schema.ts` must match it. Key fields:

- Lesson: `lesson_id`, `title`, `grade_level`, `layout_pattern`, `steps[]`.
- `layout_pattern` is one of `flow_vertical`, `comparison_split`, `concept_cards`, `lab_3d_split`. The model picks the pattern only; `src/lib/layoutEngine.ts` computes positions and sizes for the screen width, right to left.
- Step: `id`, `say`, `audio_url`, `duration_ms`, optional `board_actions[]`, `summon_3d`, `checkpoint`.
- `board_actions` types in the sample: `heading`, `badge_pair`, `formula` (LaTeX for KaTeX), `note` (with `tone`). Icons are referenced by name from the local SVG library in `src/lib/icons.ts`.
- `summon_3d`: `lab_id` (e.g. `electric_circuit`), `mode` (e.g. `series`/`parallel`), `highlight_parts`, `animate_current`, `interactive_controls`.
- `checkpoint`: `question`, `options`, `correct_index`, `explanation` ("predict before you try").

### 3D labs

Three planned labs: electric circuit (series/parallel), conic sections, molecules. The circuit lab is the one the first complete scenario needs.

### Targets

One lesson session under 500 KB and generated in under 8 seconds; audio/visual sync at least 95% accurate with no overlapping elements.
