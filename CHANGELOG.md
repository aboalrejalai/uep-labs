# Changelog

All notable changes to UEP Labs are recorded in this file, newest first.

## How versions are numbered

- Every version is Beta until `1.0.0`.
- The last number goes up by one with every set of changes: `0.0.1-beta`, then `0.0.2-beta`, and so on. The changelog entry is written in the same commit.

## Release index

| Version | Date | Highlights |
| :--- | :--- | :--- |
| [0.0.1-beta](#001-beta) | 2026-12-02 | The repository is set up with the project definition, the lesson contract and the Saudi Soft skill. |

## 0.0.1-beta

2026-12-02

- The repository is set up for the Shiraa 2026 hackathon: a README that explains the project, this changelog, and agent instructions (`CLAUDE.md`, with `AGENTS.md` pointing to it).
- The project idea document MA-L-005 is in `docs/`, with the sample lesson JSON and the proposed folder layout.
- The `saudi-soft` skill is in `.agents/skills/saudi-soft` (linked from `.claude/skills`) for building the interface with upstream shadcn/ui in the Saudi Soft identity.
