# Changelog

All notable changes to UEP Labs are recorded in this file, newest first.

## How versions are numbered

- The last number goes up by one with every set of changes: `0.0.1`, then `0.0.2`, and so on. The changelog entry is written in the same commit.

## Release index

| Version | Date | Highlights |
| :--- | :--- | :--- |
| [0.0.2](#002) | 2026-12-02 | The Next.js app starts: the Takwin Soft shell and the lesson contract. |
| [0.0.1](#001) | 2026-12-02 | The repository is set up with the project definition, the lesson contract and the Saudi Soft skill. |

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
