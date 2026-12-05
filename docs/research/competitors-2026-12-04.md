# Competitors and what sets UEP Labs apart (research, 2026-12-04)

Web research for the final submission. Every claim links its source; "unverified" marks what could not be confirmed.

## Closest products

| Product | What it does | Arabic | Labs | Price |
| :--- | :--- | :--- | :--- | :--- |
| Knowunity Whiteboard (tutor "Knowie") | AI explains aloud while drawing and writing on a board; type, speak or photograph a task; pause, mute, follow-ups, student pen ([help](https://knowunity.com/help/ai-and-study-tools/how-do-i-use-the-whiteboard-in-the-ai-chat)) | Yes, RTL; Saudi dialect voice unverified | None mentioned | Free: one whiteboard question every 5 days; Pro unlimited (~$49.99/yr, third-party, unverified) |
| Gauth AI Course + Unlimited Digital Canvas (Oct 2026) | Notes and formulas written in sync with an AI voice, quick checks, PDF export, share links ([Product Hunt](https://www.producthunt.com/p/gauth-ai-course/gauth-unlimited-digital-canvas)) | Not confirmed | 3D flythroughs in premium courses (vendor claim) | Gauth Plus ~$7.99–12.99/month (sources conflict) |
| ahaboard (Oct 2026) | Spoken explanation with a visual whiteboard from a photo, voice or own material ([listing](https://theresanaiforthat.com/ai/ahaboard/)) | Unknown | Unknown | Unknown |
| Penseum | Live voice tutor drawing on a shared canvas ([Product Hunt](https://www.producthunt.com/p/penseum/penseum-2)) | Unknown | No | ~$9.99–29.99/month |
| Google Learn Your Way | Textbook → narrated slides, quizzes, mind maps; +9% vs a PDF reader in a 60-student study ([Google Research](https://research.google/blog/learn-your-way-reimagining-textbooks-with-generative-ai/)) | No evidence | No | Free beta |
| Khanmigo | Text tutor; Arabic in beta, no Arabic voice ([support](https://support.khanacademy.org/hc/de/articles/33322691603469)) | Text only | No | — |

## Evidence behind the design

- Speech at the same time as the drawing (temporal contiguity): d = 1.31, 8 of 8 tests ([Mayer](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf)).
- Predict-observe-explain: high effect on science achievement over 35 studies ([meta-analysis](https://ouci.dntb.gov.ua/works/42rrr8W4)); cognitive-conflict strategies g = 1.10, k = 150 ([JRST 2024](https://ui.adsabs.harvard.edu/abs/2024JRScT..61.1263P/abstract)).
- PhET simulations: d = 0.83 over 20 studies (4,563 students), strongest in electricity and waves ([i-JOE](https://online-journals.org/index.php/i-joe/article/view/59007)).
- Generated video costs roughly $0.05–0.40 per second, about $9–72 for a 3-minute lesson ([third-party pricing](https://invideo.io/blog/ai-video-model-pricing)); a UEP Labs lesson is about 200 KB of JSON and audio (measured in this repo).
- 0.7% of websites use Arabic ([W3Techs](https://w3techs.com/technologies/details/cl-ar-)); HCDP under Vision 2030 ([vision2030.gov.sa](https://www.vision2030.gov.sa/v2030/vrps/hcdp/)).

## What is ours, in the code

| Differentiator | Where in the code | Gap in the others |
| :--- | :--- | :--- |
| The lesson opens a real lab beside the board (122 PhET simulations in Arabic, offline copy) | `src/lib/labs/catalog.ts`, `components/labs/LabFrame.tsx`, step `open_lab` | Knowunity and Penseum: no labs; Gauth: watch-only 3D in paid courses |
| Predict, then try in the lab | step `checkpoint` before `open_lab` | Quick checks elsewhere have no lab to test the answer |
| Saudi dialect voices (HUMAIN) or Gemini voices, switchable | `src/lib/tts.ts`, `AiMenu.tsx` | Saudi dialect not found in the others |
| Each drawing ends with its sentence, timed from the real audio length | `useLessonPlayer.ts`, `wavDurationMs` | Gauth also syncs; the measured timing is ours |
| The model returns checked JSON only; the app places every shape | `src/lib/schema.ts`, `src/lib/layoutEngine.ts` | Pipelines not public |
| Every lesson is saved: repeat in under 1 s, about 200 KB, history with the student's notes | `src/lib/cache.ts`, `src/lib/history.ts`, `components/board/ink.ts` | Knowunity free: one board question per 5 days |
| Real pictures and search-checked facts on any topic | `src/lib/images.ts`, Google Search grounding in `gemini.ts` | Not mentioned by the others |

## Cheap next steps (after the hackathon)

1. Offline Saudi curriculum pack: about 50 pre-made lessons (grades 10–12 physics, Tahsili) with their labs, no network needed.
2. Share link and PDF export for teachers (Madrasati).
3. Mistake log: wrong checkpoint answers become a short review lesson.
