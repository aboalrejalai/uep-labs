// Reads an /api/explain response from stdin and checks it: valid lesson, steps, audio, size, time.
// Usage: curl -s -X POST localhost:3000/api/explain -H 'content-type: application/json' \
//          -d '{"question":"...","stage":"secondary"}' | bun scripts/check-lesson.ts
import { lessonSchema } from "../src/lib/schema"

const raw = await Bun.stdin.text()
let res: { id?: string; cached?: boolean; ms?: number; bytes?: number; error?: string; lesson?: unknown }
try {
  res = JSON.parse(raw)
} catch {
  console.error("FAIL not JSON:", raw.slice(0, 200))
  process.exit(1)
}
if (res.error) {
  console.error("FAIL error:", res.error)
  process.exit(1)
}
const parsed = lessonSchema.safeParse(res.lesson)
if (!parsed.success) {
  console.error("FAIL invalid lesson:", parsed.error.issues.slice(0, 5))
  process.exit(1)
}
const steps = parsed.data.steps
const withAudio = steps.filter((s) => s.audio_url && s.duration_ms).length
const seconds = steps.reduce((t, s) => t + (s.duration_ms ?? 0), 0) / 1000
console.log(
  `valid · ${steps.length} steps · ${withAudio}/${steps.length} with audio · ${seconds.toFixed(1)} s of speech · ` +
    `${res.cached ? "cached" : "generated"} in ${res.ms} ms${res.bytes ? ` · ${(res.bytes / 1024).toFixed(0)} KB` : ""} · id ${res.id}`
)
if (withAudio < steps.length) process.exit(2)
