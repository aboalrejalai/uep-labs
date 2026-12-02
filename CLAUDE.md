# CLAUDE.md / AGENTS.md

Agent instructions for this repository. `AGENTS.md` is a symlink to this file: edit only this one.

## Project

UEP Labs is the interactive 3D smart whiteboard, team UEP Labs' project in the Shiraa 2026 hackathon. Read `README.md` and `docs/MA-L-005-project-idea.html` before you start.

## Deadline

The final submission is on **4 Dec 2026**. No new features after 2 Dec. Build one complete scenario before anything else: a question, then a board with voice, then a 3D model (the electrical circuit lab).

## Rules

- **Stack:** Next.js 15 + React 19 + TypeScript + Tailwind + Three.js/R3F + Supabase + Gemini.
- **UI:** upstream shadcn/ui with the Saudi Soft identity, using the skill in `.agents/skills/saudi-soft`, in Mode C only (composition rules). Arabic, right to left.
- **AI output:** strict JSON checked with Zod. The model never returns x/y coordinates or free-form SVG. The layout engine in the front end places the elements.
- **Keys:** the Gemini key is never sent to the browser. AI calls go through a server route or an Edge Function.
- **Versions:** every set of changes raises the last number by one (`0.0.2-beta`, …) and adds an entry to `CHANGELOG.md` in the same commit.
- **Replies:** answer the owner in Arabic, in short, practical points.
