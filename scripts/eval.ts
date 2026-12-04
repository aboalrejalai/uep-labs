// Runs the evaluation cases against the local app and writes docs/eval/results.md.
// Usage: bun dev (in another terminal), then: bun scripts/eval.ts [--base http://localhost:3000]
// Each case is asked twice: the first answer is generated, the second must come from the cache.

import { writeFile } from "node:fs/promises"
import cases from "../docs/eval/cases.json"
import { lessonSchema, type Lesson } from "../src/lib/schema"
import { layoutLesson, overlaps } from "../src/lib/layoutEngine"
import { drawingEndRatio } from "../src/components/whiteboard/timing"

type Case = { id: string; kind: string; stage: string; question: string; expect: "lesson" | "reject" | "polite"; lab?: boolean }
type Row = Case & { pass: boolean; status: number; ms: number; cachedMs: number | null; kb: number; steps: number; notes: string[] }

const base = process.argv.includes("--base") ? process.argv[process.argv.indexOf("--base") + 1] : "http://localhost:3000"

async function ask(c: Case) {
  const t = Date.now()
  const res = await fetch(`${base}/api/explain`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question: c.question, stage: c.stage }),
  })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, ms: Date.now() - t, data }
}

function checkLesson(lesson: Lesson, c: Case, notes: string[]) {
  let ok = true
  const fail = (note: string) => {
    ok = false
    notes.push(note)
  }
  const hasLab = lesson.steps.some((s) => s.summon_3d)
  if (c.lab === true && !hasLab) fail("no 3D lab")
  if (c.lab === false && hasLab) fail("3D lab on a non-circuit topic")
  if (c.expect === "lesson" && !lesson.steps.some((s) => s.checkpoint)) fail("no checkpoint")
  const noAudio = lesson.steps.filter((s) => !s.audio_url || !s.duration_ms).length
  if (noAudio) fail(`${noAudio} steps without audio`)
  for (const w of [375, 1280]) {
    const placed = layoutLesson(lesson, w).items
    for (let i = 0; i < placed.length; i++)
      for (let j = i + 1; j < placed.length; j++) if (placed[i].page === placed[j].page && overlaps(placed[i].box, placed[j].box)) fail(`overlap at ${w}px`)
  }
  const worstSync = Math.min(...lesson.steps.map((s) => drawingEndRatio(s.duration_ms ?? 1, s.board_actions?.length ?? 0)))
  if (worstSync < 0.95) fail(`sync ${(worstSync * 100).toFixed(0)}%`)
  return ok
}

const rows: Row[] = []
for (const c of cases as Case[]) {
  const notes: string[] = []
  const first = await ask(c)
  let pass = false
  let kb = 0
  let steps = 0
  let cachedMs: number | null = null

  if (c.expect === "reject") {
    pass = first.status === 400
    notes.push(first.data.error ?? "")
  } else if (first.status !== 200) {
    notes.push(`HTTP ${first.status}: ${first.data.error ?? ""}`)
  } else {
    const parsed = lessonSchema.safeParse(first.data.lesson)
    if (!parsed.success) notes.push("invalid lesson")
    else {
      steps = parsed.data.steps.length
      kb = Math.round((first.data.bytes ?? 0) / 1024)
      pass = checkLesson(parsed.data, c, notes)
      if (first.ms > 8000) notes.push(`slow: ${(first.ms / 1000).toFixed(1)} s`)
      if (kb > 500) {
        pass = false
        notes.push("over 500 KB")
      }
      if (c.expect === "polite") notes.push(`title: ${parsed.data.title}`)
      const second = await ask(c)
      cachedMs = second.ms
      if (!second.data.cached) {
        pass = false
        notes.push("second ask not cached")
      }
    }
  }
  const row: Row = { ...c, pass, status: first.status, ms: first.ms, cachedMs, kb, steps, notes }
  rows.push(row)
  console.log(`${pass ? "PASS" : "FAIL"} ${c.id} ${first.status} ${(first.ms / 1000).toFixed(1)}s ${kb}KB ${notes.join("; ")}`)
}

const lessons = rows.filter((r) => r.expect !== "reject" && r.status === 200)
const times = lessons.map((r) => r.ms).sort((a, b) => a - b)
const median = times.length ? times[Math.floor(times.length / 2)] : 0
const passed = rows.filter((r) => r.pass).length
const under8 = lessons.filter((r) => r.ms <= 8000).length
const md = `# Evaluation results

Run on ${new Date().toISOString().slice(0, 16).replace("T", " ")} against ${base}, with \`bun scripts/eval.ts\`.
Models: \`${process.env.GEMINI_LESSON_MODEL ?? "gemini-3.5-flash-lite"}\` for the lesson, \`${process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-lite-tts"}\` for the voice.

## Totals

- Passed: **${passed} of ${rows.length}** (${Math.round((passed / rows.length) * 100)}%)
- New lesson time: median **${(median / 1000).toFixed(1)} s**, max ${((times[times.length - 1] ?? 0) / 1000).toFixed(1)} s; ${under8} of ${lessons.length} under 8 s
- Cached lesson time: max ${Math.max(0, ...lessons.map((r) => r.cachedMs ?? 0))} ms
- Lesson size with audio: max **${Math.max(0, ...lessons.map((r) => r.kb))} KB** (target under 500 KB)
- Board: no overlapping elements at 375 px and 1280 px, and every step's drawing ends at ≥ 95% of its audio, unless a row says otherwise

## Cases

| ID | Kind | Question | Expected | Result | HTTP | Time | Cached | Size | Steps | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows
  .map(
    (r) =>
      `| ${r.id} | ${r.kind} | ${r.question || "(empty)"} | ${r.expect} | ${r.pass ? "pass" : "**fail**"} | ${r.status} | ${(r.ms / 1000).toFixed(1)} s | ${r.cachedMs ?? "-"} ms | ${r.kb} KB | ${r.steps} | ${r.notes.join("; ").replace(/\|/g, "/")} |`
  )
  .join("\n")}
`
await writeFile("docs/eval/results.md", md)
console.log(`\nwrote docs/eval/results.md — ${passed}/${rows.length} passed`)
