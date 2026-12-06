# Changelog

All notable changes to UEP Labs are recorded in this file, newest first.

## How versions are numbered

- The last number goes up by one with every set of changes: `0.0.1`, then `0.0.2`, and so on. The changelog entry is written in the same commit.

## Release index

| Version | Date | Highlights |
| :--- | :--- | :--- |
| [0.0.18](#0018) | 2026-12-06 | The submission: the demo video link and the evaluation results. |
| [0.0.17](#0017) | 2026-12-06 | Works on phones and iPads; the team's lessons are kept on the server for everyone. |
| [0.0.16](#0016) | 2026-12-06 | The app builds on Hostinger. |
| [0.0.15](#0015) | 2026-12-06 | A simpler settings menu for the team test, and the app runs on a server. |
| [0.0.14](#0014) | 2026-12-05 | Version 2 of the video in the aboalrejal look; the evaluation counts PhET labs. |
| [0.0.13](#0013) | 2026-12-04 | The tools that record and cut the submission video. |
| [0.0.12](#0012) | 2026-12-04 | The video script; the evaluation run knows about board pages. |
| [0.0.11](#0011) | 2026-12-04 | Circuit diagrams with flowing current, board pages with a map, answers sized to the question, a picture library. |
| [0.0.10](#0010) | 2026-12-04 | A white board, and no credit line under the lab. |
| [0.0.9](#009) | 2026-12-04 | The lab sits on the board in UEP Labs' look; questions only on «اختبرني»; board paper; a full series and parallel lesson. |
| [0.0.8](#008) | 2026-12-04 | Labs open in UEP Labs' own frame, without PhET's bar or loading screen. |
| [0.0.7](#007) | 2026-12-04 | «دروسي» in the sidebar keeps every lesson; the UEP Labs logo. |
| [0.0.6](#006) | 2026-12-03 | Real lessons from Gemini with real voice; HUMAIN is the default voice. |
| [0.0.5](#005) | 2026-12-03 | Pick the Gemini model, thinking effort and the voice (Google or HUMAIN) from the account menu. |
| [0.0.4](#004) | 2026-12-03 | 122 ready labs, lessons on any topic with pictures and colours, and your own pen on the board. |
| [0.0.3](#003) | 2026-12-02 | The board becomes a full-screen app like the reference video, with a question bar, mic and a pen that writes. |
| [0.0.2](#002) | 2026-12-02 | The Next.js app starts: the Takwin Soft shell and the lesson contract. |
| [0.0.1](#001) | 2026-12-02 | The repository is set up with the project definition, the lesson contract and the Saudi Soft skill. |

## 0.0.18

2026-12-06

- README links the final demo video (https://www.youtube.com/watch?v=p9J_FyBn1Tw), the live app and the evaluation results.
- `docs/eval/results.md`: the last evaluation run (14 of 16 cases pass; lessons 115 to 303 KB; repeated lessons from the cache).

## 0.0.17

2026-12-06

- Phones: the voice choice sits inside the account menu instead of a submenu that opened off the screen; the menu scrolls when it is taller than the screen. The welcome text and a lesson's title stay clear of the pen toolbar, and the page numbers sit under the top buttons, with the board starting lower (`PHONE_TOP_SPACE` in `layoutEngine.ts`). Checked at 375x812 and 768x1024: board, account menu, a full lesson with its lab, the quiz panel, home, labs and the sidebar.
- Lessons are kept for the whole team: in production they are saved outside the app (`~/uep-labs-data`, or `UEP_DATA_DIR`; `src/lib/data-dir.ts`), so a redeploy keeps them, and audio and pictures are served from there by `/api/files`. The sidebar list is now «دروس الفريق»: it shows every lesson saved on the server and refreshes when the tab comes back into view, so a question one member asked opens at once for the others.

## 0.0.16

2026-12-06

- Hostinger's build server cannot run Next's native compiler (old glibc), so `next.config.ts` failed to load and the deploy of labs.aboalrejal.com failed. The config is now `next.config.mjs` (plain JavaScript), the build is `next build --webpack`, and Tailwind runs through `postcss.config.mjs` (`@tailwindcss/postcss`) instead of the Turbopack-only loader.

## 0.0.15

2026-12-06

- The account menu keeps only the voice, sound and on-screen text. The school stage, model and thinking effort are gone from it; every lesson uses Gemini 4 Hydrogen on low effort (`withFixedModel` in `ai-options.ts`), and the demo lessons and labs stay in the sidebar.
- The level is automatic: `/api/explain` takes `stage` as optional, and without it the prompt asks the model to work out the level from the question and set `grade_level` (cache key `auto`). A fractions question came back as `primary`.
- `src/app/api/files/[...path]`: `next start` serves only the `public/` files that existed at build time, so lesson audio and pictures made on a server gave 404. A fallback rewrite in `next.config.ts` now sends `/audio/*` and `/lesson-media/*` to this route (checked: a new lesson's audio returns 200 in production).
- Audio is compressed with ffmpeg when afconvert is missing (Linux servers); without either the WAV is kept. `docs/deploy-hostinger.md` explains the deploy and where the keys go. ESLint skips `video/`.

## 0.0.14

2026-12-05

- `video/tools/build2.py`, `prep2.py`, `render-overlay.cjs`, `compose2.sh` and `video/comp/overlay.html`: version 2 of the submission video. The take sits in a browser frame on dotted paper, a camera zooms on what is being said, captions pop word by word on Whisper timings, chapter titles, labels, four fact cards and an end card with the team. Sound is the approved aboalrejal pack, no music, at -14 LUFS.
- Line 13 of the narration now says 100 to 300 KB, the range the evaluation measured (115 to 303 KB). `tts-lines.ts` can re-voice single lines.
- `scripts/eval.ts` counts a PhET lab (`open_lab`) as the lab a circuit question needs, and names the current models. Latest run: 14 of 16 cases pass; a new lesson takes a median of 26 s, a repeated one comes from the cache in 11 ms or less.

## 0.0.13

2026-12-04

- `video/tools/`: `capture.cjs` records the whole demo in one 1920x1080 take with Playwright and logs a time marker per scene; `captions.cjs` renders the Arabic captions as images; `build.py` cuts the take on a narration folder (one file per line of `video/lines.json`), with the captions, about 7 seconds of the lesson's own voice, and a quiet CC0 piano bed («First Light Particles», Yoiyami) ducked under the voice. `tts-lines.ts` makes a backup narration with HUMAIN.

## 0.0.12

2026-12-04

- `docs/video-script.md`: the 2–3 minute submission video, scene by scene, with what to show and what to say.
- `scripts/eval.ts` checks overlap only between items on the same board page.

## 0.0.11

2026-12-04

- **Circuit diagrams on the board** (`circuit`): a battery and 1 to 3 bulbs or resistors, in series or in parallel, drawn by hand, then current flows round each closed loop. Taking one out (`open`) shows the difference: in series every bulb goes dark, in parallel only that branch.
- **Board pages:** each new section (a heading after the first) wipes the board and starts a new page, like a teacher. Page dots at the top go back to earlier pages; the map button (and the end of a lesson) shows the whole board at a glance. The student's pen keeps one layer per page.
- **Answers sized to the question:** a short question gets 2 or 3 steps, an explanation 4 to 6, a whole chapter up to 9; one idea per step and a summary list at the end. Tried with Gemini: «ما وحدة قياس المقاومة» gave 2 steps in 9.6 s, «اشرح قانون أوم مع مثال» 5 steps with a circuit in 17 s.
- **Picture library:** besides photos and book covers, `image` can be a labelled `diagram` (Wikimedia Commons, saved as PNG) or `clipart` (Iconify, 200,000+ drawings from MIT or Apache 2.0 sets). Every SVG is checked by `src/lib/svg-safe.ts` (no scripts, handlers or outside links) and shown through `<img>`.
- The built-in series and parallel lesson draws its circuits: two bulbs in series, the resistor examples, a burnt bulb in series, three bulbs in parallel and one taken out.
- A lab now slides in once its step's writing is done.

## 0.0.10

2026-12-04

- The board is white, like a real whiteboard, and so is the lab's background.
- The PhET credit line under the lab is gone; the credit CC BY 4.0 asks for now sits behind an (i) in the lab's title bar and on the library's lab page.

## 0.0.9

2026-12-04

- The lab is drawn on the board itself, under the step that opens it, instead of splitting the screen. The board scrolls to it.
- The lab wears UEP Labs' look: the board's cream background, Takwin teal panel outlines, a yellow highlight and the board's font on every label (`components/labs/skin.ts`). The simulation's code is not changed; the look is applied to the running copy from our own origin.
- Questions no longer stop the lesson. A «اختبرني» button in the toolbar opens them one at a time, with the score at the end.
- Board paper from the toolbar: plain, lined, dotted (the default) or grid. It scrolls with the writing and is remembered.
- Lessons start with the topic: no greeting, no "يا بطل", no goodbye.
- The built-in lesson «التوصيل على التوالي والتوازي» (`/session/demo`) is rewritten in 10 steps with worked examples (6 Ω and 3 Ω with a 9 V battery, in series and in parallel), 4 questions and the lab at the end, voiced with HUMAIN. Asking the same question on the board with the default settings opens it. `scripts/voice-demo.ts` records a demo lesson's voice.
- Fix: a long badge pair no longer runs into the item under it.

## 0.0.8

2026-12-04

- A lab in a lesson opens in UEP Labs' own frame: its title, subject, a restart button and full screen. PhET's loading screen and bottom bar are hidden, so only the experiment shows. This works for the local copies in `public/phet` (same origin); a lab loaded from phet.colorado.edu keeps PhET's look.
- Each lab opens straight on its first screen.
- The credit line «محاكاة PhET، جامعة كولورادو بولدر (CC BY 4.0)» stays under the lab, as the licence asks.

## 0.0.7

2026-12-04

- «دروسي» in the sidebar: every lesson you ask for is kept, newest first, and opens again with your pen notes and pictures. Lessons made before, or in another browser on the same machine, show up too. The X beside a lesson takes it off the list.
- A lesson whose voice failed is still kept, so it stays in the list; asking the same question again makes its voice.
- The UEP Labs logo: a teal board on a stand with a rising yellow line. It is in the header, the sidebar and the browser tab.
- `docs/research/competitors-2026-12-04.md`: the closest products (Knowunity, Gauth, ahaboard, Penseum, Learn Your Way, Khanmigo) and what sets UEP Labs apart, with sources.

## 0.0.6

2026-12-03

- Lessons are now generated for real from Gemini with the keys in `.env.local`, spoken, cached and played on the board.
- The default voice is HUMAIN (Abdullah, Saudi). Google's free voice allows only three sentences a minute, fewer than one lesson needs; it stays in the menu.
- When the chosen model is busy at Google, the lesson comes from Gemini 3.8 Flash or 3.5 Flash-Lite instead of failing, and busy or used-up limits show a clear Arabic message.
- Fixed: Gemini refused the lesson format; Google's voice settings were rejected; a lesson whose voice failed was saved silent.

## 0.0.5

2026-12-03

- The account menu on the board now has «النموذج», «عمق التفكير» and «الصوت». Gemini 4 Hydrogen at medium thinking is the default; Neon, Carbon, 3.8 Flash and 3.5 Flash-Lite are there too.
- Two voice providers: Google (`gemini-3.8-flash-tts`, six voices) and HUMAIN Voice (`nebula`, with the Saudi and other Arabic voices listed live from your account).
- The keys stay on the server in `.env.local` (`GEMINI_API_KEY`, `HUMAIN_VOICE_API_KEY`). The menu says when a key is missing, and errors such as used-up HUMAIN credits show in Arabic.
- The lesson server (Gemini with Google Search, voice, pictures, the cache key that includes the chosen model and voice) and the evaluation script are now in the repository.

## 0.0.4

2026-12-03

- The lab library: 122 ready interactive labs (PhET simulations from the University of Colorado Boulder, CC BY 4.0) with Arabic titles and their own icons, taken from the UEP app. Browse them at `/labs`, open one full screen, or let a lesson open the right lab beside the board. `bun run labs:download` saves them all so they work without the internet.
- The board explains any topic, not only school lessons: books, money, habits, study skills. The model checks facts with Google Search when it is allowed to.
- Livelier boards: colourful icons from a local Fluent Emoji set, bubbles and boxes in six colours, ticked or numbered lists, and real pictures (photos from Wikimedia Commons, book covers from Open Library) saved with the lesson.
- Your own layer on the board: pen in five colours, highlighter, eraser, your own pictures (move, resize, remove), undo and clear. Notes are kept per lesson on the device.
- The lesson plays like a teacher, not a video: the step numbers and the play, pause, back and next buttons are gone.
- A second demo lesson, «سيكولوجية المال», shows a book lesson.
- The Next.js badge no longer shows on screen.

## 0.0.3

2026-12-02

- The board is now a full-screen app (`/board`, `/session/<id>`) laid out like the reference app: the X at the top right goes back to the sidebar and header, sound and the account menu (stage, sound, on-screen text) sit at the top left, and the question bar is always at the bottom with a text field, a camera button, a send button and a separate mic button.
- Questions are asked from the board itself, by typing, by voice or with a photo of a book page; the lesson is generated in place.
- Board writing uses a big bold Apple system font in place of the Ruqaa handwriting font, and a purple pen follows the writing.
- New board shapes drawn from SVG templates: yellow bubbles and boxes joined by arrows, and sketched graphs with a shaded area. The demo lesson uses them.
- Muting keeps the drawing in time with the sentence, and the spoken text can be shown on screen.
- The home page is reduced to one way in: open the board, watch the demo or open the circuit lab.

## 0.0.2

2026-12-02

- The web app is set up with Next.js 16 and React 19.3, using bun.
- The interface uses the Takwin Soft identity in place of Saudi Soft: the skill is in `.agents/skills/takwin-soft`, and the sidebar and header come from the Takwin club app.
- The lesson contract is written in Zod (`src/lib/schema.ts`) with tests, and a five-step sample lesson on series and parallel circuits.
- Plan 001 (smart whiteboard MVP) is in `.agents/plans/`, mirrored as GitHub issues #1–#10.

## 0.0.1

2026-12-02

- The repository is set up for the Shiraa 2026 hackathon: a README that explains the project, this changelog, and agent instructions (`CLAUDE.md`, with `AGENTS.md` pointing to it).
- The project idea document MA-L-005 is in `docs/`, with the sample lesson JSON and the proposed folder layout.
- The `saudi-soft` skill is in `.agents/skills/saudi-soft` (linked from `.claude/skills`) for building the interface with upstream shadcn/ui in the Saudi Soft identity.
