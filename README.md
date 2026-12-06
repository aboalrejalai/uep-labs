# UEP Labs: The Interactive 3D Smart Whiteboard

UEP Labs is team UEP Labs' entry in the **Shiraa 2026** hackathon (Education and Learning track). It is an Arabic smart whiteboard: a student writes a question or uploads a photo of the page, and gets an explanation in steps. Each step has a voice that speaks it, hand-drawn writing on the board in time with the voice, and an interactive 3D model when the lesson needs one, such as an electrical circuit, conic sections or molecules.

## Links

- **Demo video:** https://www.youtube.com/watch?v=p9J_FyBn1Tw
- **Live app:** https://labs.aboalrejal.com
- **Evaluation results:** `docs/eval/results.md`

## How it works

1. **Student input:** a question or an image, plus the school stage.
2. **Cache:** if the same lesson was generated before, it comes back from the local disk cache (`.cache/lessons`) straight away and at almost no cost.
3. **Generation:** Gemini returns a strict JSON lesson (`steps`, `say`, `board_actions`, `summon_3d`, `checkpoint`), checked with Zod. The model never returns x/y coordinates or free-form SVG.
4. **Display:** the front end lays out the board for the screen size, right to left. It syncs the voice (TTS) with the drawing (rough.js) and calls up the 3D model (React Three Fiber) when needed.

Target: one lesson session under 500 KB, generated in under 8 seconds.

## Tech stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **UI:** upstream shadcn/ui with the Takwin Soft identity; the skill is in `.agents/skills/takwin-soft`
- **Board:** rough.js, SVG, Framer Motion, KaTeX
- **3D:** Three.js and React Three Fiber
- **Back end:** Next.js route handler; lessons and audio cached on local disk (no database for the hackathon)
- **AI:** Google Gemini (structured output) and TTS

## Files

- `docs/MA-L-005-project-idea.html`: the project idea document (the workshop 01 submission and the full architecture)
- `docs/schema/lesson-schema.txt`: a sample lesson JSON (the contract between the back end and the front end)
- `docs/schema/folder-tree.txt`: the proposed folder layout
- `CHANGELOG.md`: what each release changed

## Key dates (Shiraa 2026)

- **2 Dec 2026:** last day to add a feature
- **3–4 Dec 2026:** fixes and preparation only
- **4 Dec 2026:** final submission (the working prototype, the presentation, and a 2–3 minute video)

## Team

UEP Labs: Mohammed Abo Alrejal (Tech Lead), Abdulhakim, Bilal, Amer, Nizar.
