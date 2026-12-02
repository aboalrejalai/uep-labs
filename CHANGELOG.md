# Changelog

All notable changes to UEP Labs are recorded in this file, newest first.

## How versions are numbered

- The last number goes up by one with every set of changes: `0.0.1`, then `0.0.2`, and so on. The changelog entry is written in the same commit.

## Release index

| Version | Date | Highlights |
| :--- | :--- | :--- |
| [0.0.3](#003) | 2026-12-02 | The board becomes a full-screen app like the reference video, with a question bar, mic and a pen that writes. |
| [0.0.2](#002) | 2026-12-02 | The Next.js app starts: the Takwin Soft shell and the lesson contract. |
| [0.0.1](#001) | 2026-12-02 | The repository is set up with the project definition, the lesson contract and the Saudi Soft skill. |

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
