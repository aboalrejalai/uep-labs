---
goal: A student asks a question and gets a spoken lesson that writes itself on a board, with the 3D circuit lab, inside the Takwin Soft app shell
status: Planned
risk: high
date_created: 2026-12-02
branch: feat/001-smart-whiteboard-mvp
series:
part:
milestone: https://github.com/aboalrejalai/uep-labs/milestone/1
---
<!-- status: Planned | In progress | In review | Approved | Shipped | Completed | Deprecated | On Hold
     The kickoff line runs this plan: the kickoff-implement skill builds it task by task, then invokes kickoff-review;
     the kickoff-ship skill merges it once the owner says "اعتمد". Any agent working this plan uses those skills. -->


# Smart whiteboard MVP (Shiraa 2026)

## Overview
**Now:** The repo has docs only: the idea (MA-L-005), the sample lesson JSON and the planned folder tree. No app.
**After:** A Next.js web app with the Takwin club's sidebar and header. A student types a question (or uploads a book page) and picks a stage. The app plays a lesson: a voice speaks, and the board writes headings, notes and formulas in step with it. When the lesson needs it, the screen splits and the 3D circuit lab shows series or parallel. A "predict before you try" question checks understanding.
**For the owner:** You will open one link, type "اشرح لي التوالي والتوازي", and watch the board write while it talks, then turn the 3D circuit. The same question a second time opens at once from the cache. Everything runs on your Mac.

### The Problem
Students read static book pages and cannot see what a circuit does. Video lessons cost a lot to make and cannot answer a new question. The app turns any question into a short, narrated board lesson, built from JSON, so it is cheap, fast and works for every question. The hackathon needs one complete scenario working by 4 Dec 2026, with numbers for the evaluation form.

### Goals
- One full scenario works end to end: question → narrated board → 3D circuit lab → checkpoint.
- A new lesson is ready in under 8 seconds, and a cached lesson in under 1 second.
- The lesson JSON plus its audio is under 500 KB.
- Writing on the board ends with its sentence (sync ≥ 95%), and no two board elements overlap.
- A script runs 10–20 test questions and reports pass/fail and timings for form W04.

### Non-Goals
- Accounts, login, plans, quotas or payments.
- Live voice mode, voice questions (speech to text) or follow-up chat. The "stop and ask" button is a stretch goal, not in this plan.
- The conic sections and molecules labs.
- The interactive digital book (UEP issue #1012).
- Mobile apps. The web app must work on a phone browser.

## 1. Requirements and constraints
- **REQ-001**: The model returns strict JSON that matches `src/lib/schema.ts` (Zod). Invalid output is retried once, then shown as a clear error, never drawn broken.
- **REQ-002**: The model never returns x/y or SVG. `layoutEngine.ts` places every element, right to left.
- **REQ-003**: Each step's audio duration drives its drawing time.
- **REQ-004**: Same normalized question + stage returns the cached lesson without calling Gemini.
- **CON-005**: Everything runs locally for the hackathon (demo, photos, video). No Supabase, no database, no hosting.
- **CON-001**: The Gemini key stays on the server (route handler only). It is never in client code or `NEXT_PUBLIC_*`.
- **CON-002**: UI is upstream shadcn/ui with the Takwin Soft skill (`.agents/skills/takwin-soft`): teal `#037272`, IBM Plex Sans Arabic, lucide icons, RTL. The sidebar and header are copied from the Takwin club app (`~/Desktop/Project/Takwin/components/app-sidebar.tsx`, `site-header.tsx`, `nav-main.tsx`, `nav-user.tsx`, `components/ui/sidebar.tsx`), with react-router links swapped for `next/link`.
- **CON-003**: No new features after 2 Dec end of day; 3–4 Dec are fixes, tests, the video and the forms.
- **CON-004**: Every change set bumps the version (0.0.2, …) and adds a CHANGELOG entry in the same commit.

### Critical User Journeys
- **CUJ-1: Ask and learn**: Given the home page; When the student types "اشرح لي التوالي والتوازي" and picks "ثانوي"; Then within 8 s the session page plays step 1 with voice, and the heading writes itself as the sentence is spoken.
- **CUJ-2: See it in 3D**: Given a step with `summon_3d`; When it plays; Then the screen splits (a bottom panel on mobile) and the circuit shows the right mode with current moving and the named parts highlighted.
- **CUJ-3: Predict first**: Given a step with `checkpoint`; When it plays; Then playback pauses on the question, and the explanation shows only after the student answers.
- **CUJ-4: Cache hit**: Given a lesson was made before; When the same question is asked again; Then the lesson opens in under 1 s with no Gemini call.

## 2. Decisions
- **D1**: Next.js 16 (App Router, current stable 16.5) + React 19.3, not Next.js 15 as CLAUDE.md said. The owner asked for the newest Next.js and React. Rejected: Vite SPA like Takwin, because the owner wants SEO and server routes for the key.
- **D2**: Text model `gemini-3.5-flash-lite` ($0.30 in / $2.50 out per 1M tokens, structured JSON and image input supported; Google names it for new projects). Rejected: `gemini-3.1-flash-lite` (cheaper but older), `gemini-3.8-flash` (3× the price, slower).
- **D3**: Voice `gemini-3.8-flash-lite-tts` (Standard Arabic supported; $0.50 in / $6.00 out per 1M tokens until 31 Dec 2026). One clip per step, generated in parallel. Rejected: ElevenLabs (paid key, cost), browser speech (bad Arabic, no duration up front).
- **D4**: Use the official `@google/genai` SDK, checked against the current docs in TASK-005.
- **D5**: Takwin Soft replaces Saudi Soft in this repo, so UEP Labs does not look like the owner's other projects.
- **D6**: Cache on local disk: `.cache/lessons/<hash>.json` for the lesson and `public/audio/<hash>/<step>.wav` for the clips (both git-ignored). The owner said no Supabase or database for now. Rejected: Supabase (not needed for a local demo; can come later behind the same `cache.ts` interface).
- **D7**: Reverse engineering Knowunity is not needed. The mechanism is already clear and written in UEP issue #1011: a text model returns a JSON script, and the front end performs it.

### Technical Plan
```
page.tsx (question + stage) ──POST──▶ api/explain/route.ts
                                        │ hash(normalize(q)+stage)
                                        ├─ hit ─▶ .cache/lessons ─▶ lesson JSON
                                        └─ miss ─▶ Gemini 3.5 Flash-Lite (JSON schema)
                                                   ─▶ Zod parse (retry once)
                                                   ─▶ TTS per step (parallel) ─▶ public/audio
                                                   ─▶ save to .cache ─▶ lesson JSON
session/[id]/page.tsx ─▶ SmartBoard: for each step
     audio.play() → duration → ArabicRevealText / RoughCanvas / MathBlock (timed)
     summon_3d → LabStage(CircuitLab3D mode, highlight_parts, animate_current)
     checkpoint → CheckpointModal (pause until answered)
layoutEngine(pattern, width) → positions for every board action
```
State owner: the lesson JSON (server) is the only source. The client keeps only the playback index and the checkpoint answer.

## 3. Dependencies
- **DEP-001**: next 16.5, react 19.3, tailwindcss 4, shadcn/ui (TASK-001)
- **DEP-002**: zod 4, @google/genai (TASK-002, TASK-005)
- **DEP-003**: roughjs, katex, motion (TASK-003, TASK-004)
- **DEP-004**: three, @react-three/fiber 9, @react-three/drei 10 (TASK-008)
- **DEP-005**: `GEMINI_API_KEY` from the owner in `.env.local`

## 4. Tasks

### Phase 1: App shell and contract
- [x] TASK-001 [US1] #1: Next.js 16 app with Takwin Soft theme and the Takwin sidebar and header
  - Done: `bun dev` shows the RTL shell with the Takwin sidebar (logo block "UEP Labs", items: سؤال جديد، دروسي) and header (trigger + breadcrumb); light and dark both use teal `#037272`
  - Check: `bun run build` → pass; open `/` in the browser → sidebar on the right, IBM Plex Sans Arabic, teal primary
  - Files: `package.json`, `src/app/layout.tsx`, `src/app/globals.css`, `components.json`, `src/components/app-sidebar.tsx`, `src/components/site-header.tsx`, `src/components/nav-main.tsx`, `src/components/ui/**`, `CLAUDE.md`, `CHANGELOG.md`
- [x] TASK-002 [US1] #2: Lesson contract in Zod matching `docs/schema/lesson-schema.txt`
  - Done: the sample JSON parses; a lesson with x/y or an unknown action type fails
  - Check: `bun test src/lib/schema.test.ts` → pass
  - Files: `src/lib/schema.ts`, `src/lib/schema.test.ts`, `src/lib/fixtures/series-parallel.json`
- Checkpoint: `bun run build && bun test` pass. Owner: open the link and see the Takwin shell in UEP Labs.

### Phase 2: The board plays a fixed lesson
- [x] TASK-003 [US1] #3: Layout engine and board pieces (heading, badge_pair, formula, note, icon)
  - Done: for each of the 4 layout patterns and widths 375/768/1280, no two element boxes overlap, all inside the board
  - Check: `bun test src/lib/layoutEngine.test.ts` → pass
  - Files: `src/lib/layoutEngine.ts`, `src/lib/layoutEngine.test.ts`, `src/lib/icons.ts`, `src/components/whiteboard/RoughCanvas.tsx`, `src/components/whiteboard/ArabicRevealText.tsx`, `src/components/whiteboard/MathBlock.tsx`
- [x] TASK-004 [US1] #4: SmartBoard plays steps with audio-timed drawing and the checkpoint
  - Done: the fixture lesson plays in order; each step's drawing ends within 5% of its audio end; checkpoint pauses until answered; play/pause/replay work
  - Check: open `/session/demo` (fixture with a local test audio) in the browser → steps play in order; `bun test src/components/whiteboard/timing.test.ts` → pass
  - Files: `src/components/whiteboard/SmartBoard.tsx`, `src/components/whiteboard/CheckpointModal.tsx`, `src/components/whiteboard/timing.ts`, `src/components/whiteboard/timing.test.ts`, `src/app/session/[id]/page.tsx`, `public/demo/*`
- Checkpoint: `bun test` pass. Owner: open `/session/demo` and watch the board write the circuit lesson.

### Phase 3: Real lessons from Gemini
- [x] TASK-005 (high) [US1] #5: `/api/explain` calls Gemini with the JSON schema, validates, and makes one TTS clip per step
  - Done: a question returns a valid lesson with an audio URL and real `duration_ms` per step; the key never reaches the browser; bad JSON retried once then a 502 with an Arabic message
  - Check: `curl -s -X POST localhost:3000/api/explain -d '{"question":"اشرح لي التوالي والتوازي","stage":"secondary"}' | bun scripts/check-lesson.ts` → valid, N steps, total seconds; `grep -r GEMINI .next/static` → nothing
  - Files: `src/app/api/explain/route.ts`, `src/lib/gemini.ts`, `src/lib/prompt.ts`, `src/lib/tts.ts`, `scripts/check-lesson.ts`, `.env.example`
  - Risk: a leaked key costs the owner money; a wrong prompt gives every student wrong physics
- [x] TASK-006 [US1] #6: Local disk cache for lessons and audio
  - Done: second identical request returns in < 1 s with `"cached":true` and makes no Gemini call; cache files are git-ignored
  - Check: run the TASK-005 curl twice → second has `"cached":true` and < 1000 ms; `git status --short` shows no `.cache` or `public/audio` files
  - Files: `src/lib/cache.ts`, `src/app/api/explain/route.ts`, `.gitignore`
- [ ] TASK-007 [US1] #7: Full-screen board like the reference app: question bar (text, camera, send, separate mic), sound and settings, X back to the shell (changed by owner 2026-12-02: «عبيك تنسخ الUI والUX يكون نفسه … مربع في الاسفل دائم فيه زر الكاميرا وفيه زر ارسال وزر المايك منفصل … في الاعلى تشغيل او كتم الصوت ويقونة الحساب … والاكس على اليمين» — the home question form, stage picker and examples are removed; the font is a bold Apple system font, not Ruqaa; the board draws from SVG templates: bubble, box, graph)
  - Done: `/board` and `/session/<id>` cover the sidebar and header; X goes back to `/` with them; mute keeps the drawing in sync and can show the spoken text; the account menu holds the stage; a question (typed, spoken with the mic, or a book photo) is asked from the bottom bar, generates in place and plays, and the URL becomes `/session/<id>`; errors show in Arabic; a purple pen follows the writing; bubbles and boxes are joined by arrows
  - Check: `bun test` → pass; browser `/board` → empty state and the bar; `/session/demo` → plays with pen, bubbles, box, graph and the lab; with the Gemini key, ask the CUJ-1 question by text and by mic → plays within 8 s
  - Files: `src/components/board/*`, `src/components/whiteboard/*`, `src/lib/layoutEngine.ts`, `src/lib/schema.ts`, `src/app/page.tsx`, `src/app/board/page.tsx`, `src/app/session/[id]/page.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/app-nav.ts`
- [x] TASK-011 [US1] #11: Lab library (122 PhET), any-topic lessons with search and pictures, the student's pen on the board (added by owner 2026-12-03: «ما أبغى … الأعداد والسابق واللاحق والتشغيل وتوقيف … أسأل على أي شيء في الحياة … خذ كل هالمعامل الافتراضية … أكتب بالقلم الخاص فيني»)
  - Done: no player buttons; no Next.js badge; `/labs` lists 122 labs with search and subjects, `/labs/<id>` runs a lab (local copy first); a step's `open_lab` shows the lab beside the board; icons from a local Fluent Emoji set; bubbles and boxes in six colours; `list` and `image` templates (pictures found and saved by the server); pen, highlighter, eraser, pictures, undo and clear, saved per lesson; the prompt explains any safe topic and uses Google Search when the model allows it
  - Check: `bun test` → pass; `bun run build` → pass; browser `/session/money` and `/session/demo` → templates, colours, cover picture, PhET lab beside the board; pen and highlighter draw; `/labs/pendulum-lab` loads `/phet/pendulum-lab.html`
  - Files: `src/lib/labs/catalog.ts`, `public/labs/icons/*`, `scripts/download-labs.ts`, `scripts/build-icons.ts`, `src/lib/board-icons.ts`, `src/components/labs/*`, `src/app/labs/**`, `src/components/board/*`, `src/components/whiteboard/*`, `src/lib/schema.ts`, `src/lib/layoutEngine.ts`, `src/lib/fixtures/*`, `public/demo/money/*`, `next.config.ts`
- [x] TASK-012 [US1] #12: Model, thinking effort and voice provider (Google or HUMAIN) from the account menu (added by owner 2026-12-03: «بغاك تضيف لي حق هيومين وبغاك تضيف لي حق جوجل … ابغى تبديل بين النماذج … Gemini فور هايدروجين على الميديم … اقدر احدد الاي فورت»)
  - Done: the account menu has «النموذج» (Gemini 4 Hydrogen default, Neon, Carbon, 3.8 Flash, 3.5 Flash-Lite), «عمق التفكير» (low, medium, high) and «الصوت» (Google `gemini-3.8-flash-tts` with six voices, or HUMAIN `nebula` with the voices listed live from the account); the choice is saved on the device, sent with each question and part of the cache key; a missing key shows «المفتاح ناقص» in the menu and an Arabic error, never the key; `/api/voices` reports which provider is ready; `.env.example` lists `GEMINI_API_KEY` and `HUMAIN_VOICE_API_KEY`
  - Check: `bun test` → pass; `bun run lint` → clean; `bun run build` → pass; browser `/board` → the three submenus open; `curl /api/voices` with no keys → both `ready:false`; with the keys, a question by text with each voice provider → plays
  - Files: `src/lib/ai-options.ts`, `src/lib/gemini.ts`, `src/lib/tts.ts`, `src/app/api/explain/route.ts`, `src/app/api/voices/route.ts`, `src/components/board/AiMenu.tsx`, `src/components/board/usePrefs.ts`, `src/components/board/BoardApp.tsx`, `.env.example`, `package.json`
- Checkpoint: CUJ-1 and CUJ-4 pass in the browser. Owner: ask any question and hear the lesson. Owner Review before the next phase (voice quality and Arabic tone).

### Phase 4: 3D circuit lab
- [x] TASK-008 [US2] #8: CircuitLab3D (series/parallel, highlight, moving current, switch and voltage controls) in a split screen
  - Done: a `summon_3d` step splits the screen (bottom sheet under 768 px); mode, highlight_parts and animate_current follow the JSON; switch off stops the current; in series removing bulb 1 turns bulb 2 off, in parallel it stays on
  - Check: open `/session/demo` → step 2 shows the series circuit; `/lab/circuit?mode=parallel` → parallel; `bun run build` → pass
  - Files: `src/components/labs3d/LabStage.tsx`, `src/components/labs3d/CircuitLab3D.tsx`, `src/components/whiteboard/SmartBoard.tsx`, `src/app/lab/circuit/page.tsx`
- Checkpoint: CUJ-2 and CUJ-3 pass. Owner: watch the full scenario on laptop and phone.

### Phase 5: Evidence for the forms
- [ ] TASK-009 [US3] #9: Test runner: 15 questions (normal, edge, failure) → pass/fail, time, size, sync
  - Done: writes `docs/eval/results.md` with one row per case and the totals (success %, median time, max size)
  - Check: `bun scripts/eval.ts` → `docs/eval/results.md` exists with 15 rows
  - Files: `scripts/eval.ts`, `docs/eval/cases.json`, `docs/eval/results.md`
- [ ] TASK-010 [US3] #10: Local release 0.0.x with real commands in the docs
  - Done: `bun run build && bun start` serves CUJ-1 locally; README and CLAUDE.md list the real commands; CHANGELOG entry
  - Check: `bun run build` → pass; open `localhost:3000` → CUJ-1 passes
  - Files: `README.md`, `CHANGELOG.md`, `CLAUDE.md`, `package.json`
- Checkpoint: eval results exist and the local build works. Owner: record the video locally and use the results for the W03/W04 forms.

## 6. Risks
| ID | Risk | Impact | Mitigation |
|----|------|--------|------------|
| RISK-001 | Gemini TTS is slow for 6–8 steps and breaks the 8 s target | High | Run TTS in parallel; start playback when step 1's audio is ready |
| RISK-002 | Model gives wrong physics | High | Prompt pins the stage and the book wording; eval cases check key facts |
| RISK-003 | Arabic handwriting reveal looks cut on connected letters | Med | v1 uses a clip mask right to left over whole words, not per letter |
| RISK-004 | Two days are not enough | High | Phases ship in order; Phase 4 can use a simpler 2D fallback if 3D slips |
| ASM-001 | Model IDs and prices are as read on 2026-12-02 from aistudio.google.com/docs | | TASK-005 checks the docs again |

### Non-Functional Requirements
- **Security and privacy**: no accounts, no personal data. Gemini key server-only, in `.env.local`.
- **Performance**: new lesson < 8 s, cached < 1 s, lesson + audio < 500 KB.
- **Rollout and rollback**: local only; revert the commit.

## 8. Rollback
- Revert the merge commit. The app is new, so nothing else depends on it. Delete `.cache/` and `public/audio/`.

## 8.5 Plan Review
Plan review: not run (deadline is 4 Dec 2026; owner reviews the summary directly)

## 9. Implementation Log
- TASK-001 · #1 · `bun run build` → pass (routes / and /_not-found) · browser localhost:3000 → Takwin shell, sidebar right, teal primary, no console errors on a fresh load · evidence: none saved · deviation: the shell is light only, as Takwin is light only (plan said light and dark); the Takwin skill swap (`.agents/skills/takwin-soft`, `.claude/skills/takwin-soft`, removal of saudi-soft) and `.claude/launch.json`, `.gitignore` are in this commit; sidebar state now loads after hydration to avoid an SSR mismatch

- TASK-002 · #2 · `bun test src/lib/schema.test.ts` → pass (5 pass, 0 fail) · evidence: none · deviation: the sample lesson has 5 steps (the docs sample has 3) and audio paths under `/demo/`; the contract adds `text` and `icon` board actions

- TASK-003 · #3 · `bun test src/lib/layoutEngine.test.ts` → pass (26 pass: 4 patterns × 375/768/1280 × sample and crowded lessons, no overlap, all inside) · evidence: none · deviation: a `BoardItem.tsx` file holds the per-type drawing; the handwriting font is Aref Ruqaa Ink (`@fontsource/aref-ruqaa-ink`); `x` is measured from the right edge

- TASK-004 · #4 · `bun test src/components/whiteboard/timing.test.ts` → pass (26 pass; drawing ends at 97% of the audio for 1–4 actions) · browser `/session/demo` at 800 and 1280 px → steps 1–2 played with the Majed demo voice, heading, badges, battery icon and formula written in order; owner paused it during the test · `bun run lint` → clean · `bun run build` → pass · evidence: none saved · deviation: demo audio is macOS `say -v Majed` (m4a in `public/demo/`) until Gemini TTS replaces it; `src/lib/lessons.ts`, `SessionPlayer.tsx`, `eslint.config.mjs`, `sidebar.tsx`, `use-mobile.ts` also changed (lint fixes, page loader); checkpoint pause (CUJ-3) to be confirmed in the phase 4 full run

- TASK-008 · #8 · `bun test src/components/labs3d/circuit.test.ts` → pass (6 tests: series R=R1+R2, parallel 1/R, remove bulb 1 → series off / parallel bulb 2 on, open switch) · browser `/lab/circuit` → series lit with moving current; «فكّ المصباح ١» → total current 0; «توازي» → bulb 2 stays lit · browser `/session/demo` at 1280 px → step 2 splits the screen with the series lab and highlights; step 3 checkpoint pauses until answered; step 4 resets the lab to parallel; lesson plays to the end · `bun run lint` → clean · evidence: none saved · deviation: physics lives in `circuit.ts`; the lab loads with `next/dynamic` (`LazyCircuitLab.tsx`); dev-only React warnings «Attempted to synchronously unmount a root» come from drei `<Html>` labels

- TASK-007 · #7 · `bun test` → pass (67 pass, 0 fail, new connector test) · `bun run lint` → clean · `bun run build` → pass (routes /, /board, /session/[id], /lab/circuit, /api/explain) · browser `/board` at 800 px → cream board, X top right, account and sound top left, dark question bar with camera and send plus a round mic · browser `/session/demo` → heading with purple underline, two yellow bubbles joined by an arrow, a box, formula, note, the series lab beside the board; owner closed the board with X and the shell came back · SSR render of the graph template for all 7 curves → no NaN · evidence: none saved · not ticked: the generation check needs the Gemini key (deferred)
  - deviation: `SmartBoard.tsx`, `SessionPlayer.tsx` and `ask-form.tsx` are replaced by `src/components/board/` (`BoardApp`, `LessonView`, `Composer`, `useLessonPlayer`, `usePrefs`); the route also accepts a recorded `audio` question (`src/lib/audioInput.ts` converts webm to wav with ffmpeg), which lands with TASK-005; `@fontsource/aref-ruqaa-ink` removed; the demo lesson now uses bubble, box and graph

- TASK-011 · #11 · `bun test` → pass (69 pass, 0 fail; new: book demo valid, `open_lab` only accepts library ids) · `bun run lint` → clean · `bun run build` → pass (adds /labs, /labs/[id]) · `bun run labs:download` → 122 saved (368 MB, git-ignored), 0 failed · browser `/session/money` → book cover, purple bubble, green box, exponential graph, list; pen and highlighter strokes drawn; `/labs` → 122 cards; `/labs/pendulum-lab` → Arabic simulation loaded from `/phet/pendulum-lab.html`; `/session/demo` step 2 → Circuit Construction Kit beside the board; no console errors on these loads · image lookup script → Open Library cover and Wikimedia photo saved (138 KB) · evidence: none saved
  - deviation: the lessons no longer use the 3D circuit lab (owner: «المعمل الذكي هذا احسه بداية جدا … مو بعاجبني»); `summon_3d` and `/lab/circuit` stay in the code but out of the menu and the prompt; its drei `<Html>` labels still log React errors on `/lab/circuit` only. `src/lib/cache.ts` and `src/lib/lessons.ts` (TASK-006 files) are committed here because the second demo needs `lessons.ts`. The server side (`images.ts`, Google Search in `gemini.ts`, the new prompt, `docs/eval/cases.json` with two life-topic cases) waits for the Gemini key with TASK-005/009.
  - decision: the demo voice for `/session/money` is macOS `say -v Majed` until Gemini TTS runs.

- TASK-012 · #12 · `bun test` → pass (69 pass, 0 fail) · `bun run lint` → clean · `bun run build` → pass (adds /api/voices) · browser `/board` → account menu shows «النموذج: Gemini 4 Hydrogen», «عمق التفكير: متوسط», «الصوت: Google»; the model submenu lists five models and «مفتاح Gemini ناقص في .env.local» · `curl /api/voices` → google and humain `ready:false` · `curl /api/explain` with no key → Arabic missing-key error; unknown model → 400 · real generation with either voice → deferred until the owner adds the keys · evidence: none saved
  - deviation: the server pipeline files that waited for the key (`gemini.ts`, `tts.ts`, `prompt.ts`, `images.ts`, `audioInput.ts`, `normalize.ts`, the route, `scripts/eval.ts`, `docs/eval/cases.json`) are committed here because the settings run through them; TASK-005, 006 and 009 stay unticked until a real run with the key.
  - decision: Gemini 4 Hydrogen's free tier has no Google Search grounding, so the server retries without search and then without thinking. HUMAIN has one TTS model, `nebula` (1500 characters a request, ~14.9K characters free); its voices come from the account through `@humain-voice/sdk` `listVoices`.


- TASK-005 · #5 · `curl … {"question":"اشرح لي التوالي والتوازي","stage":"secondary"} | bun scripts/check-lesson.ts` → pass: valid · 5 steps · 5/5 with audio · 44.5 s of speech · generated in 30180 ms · 205 KB · `grep -rlE "GEMINI|HUMAIN_VOICE_API_KEY" .next/static` → nothing · live runs: Hydrogen + Google voice (circuits, 5/5 audio, 248 KB, 21 s); Hydrogen + HUMAIN Abdullah (procrastination, 6/6 audio, 247 KB, 46 s); browser `/session/9bf2…` plays with icons, coloured boxes, bubbles joined by arrows, audio 206, no console errors · evidence: none saved
  - deviation: the 8-second target is missed: Hydrogen at medium thinking takes 14–42 s for the lesson alone; 3.5 Flash-Lite in the menu is the fast option. Mic question not tried (needs a person speaking).
  - fixes found in the live run: the draft-7 tuple (`badge_pair`) and the 183-name icon / 122-lab enums made Gemini refuse the schema («too many states»), so `src/lib/gemini-schema.ts` sends a simpler copy (no tuples, limits or long enums; the lists stay in the prompt, Zod still checks); @google/genai 3.6.1 sends `speechConfig` in a shape the 3.8 TTS models reject, so Google TTS is a direct REST call; Hydrogen's free tier answers search with 429, so the model is remembered without search; a busy model (503) falls back to 3.8 Flash, then 3.5 Flash-Lite; a lesson whose voice failed is not cached.
  - decision: HUMAIN (Abdullah, `mul_abdullah`) is the default voice: Google's free `gemini-3.8-flash-tts` allows 3 requests a minute (measured 429 «limit: 3»), fewer than one lesson's 5–6 clips.
- TASK-006 · #6 · second identical request → `"cached":true`, 1 ms in the route, 0.004 s by curl · `git check-ignore .cache public/audio` → both ignored · evidence: none saved

- Owner request 2026-12-04 (no task line; filming day): «ما يظهر في السايد بار … هستوري للدروس السابقة … صمم شعار … في الهيدر … ابحث … وش اللي يميزني» · `bun test` → pass (71) · `bun run lint` → clean · `bun run build` → pass (adds /api/lessons, /icon.svg) · browser `/labs` at 1280 px → «دروسي» lists the 4 saved lessons, logo in header and sidebar · evidence: none saved
  - decision: the history list lives on the device (`src/lib/history.ts`) and is filled from `/api/lessons` (all lessons saved on this machine); removing hides the lesson from the list and does not delete it. Lessons with a failed voice are now cached too and redone on the next ask.

## 10. Review

## 11. Approval
- Plan: approved (2026-12-02), with the change: local only, no Supabase or database

## 12. Ship
