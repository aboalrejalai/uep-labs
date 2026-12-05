// Record the voice of a built-in demo lesson (src/lib/fixtures/<name>.json) with the default
// voice (HUMAIN Abdullah), save the clips under public/demo/<name>/ (committed, so the demo
// plays offline), and write each step's audio_url and duration_ms back into the fixture.
// It also stores the lesson in the local cache under the question given, with the default
// settings and the secondary stage, so asking that question on the board opens this lesson.
//
//   bun --conditions=react-server scripts/voice-demo.ts series-parallel "التوصيل على التوالي والتوازي"
//
// A step that already has its clip keeps it (only the board changed); add --revoice to record all again.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { saveClip, speak, wavDurationMs } from "../src/lib/tts"
import { DEFAULT_AI, settingsKey } from "../src/lib/ai-options"
import { lessonKey } from "../src/lib/normalize"
import { writeCachedLesson } from "../src/lib/cache"
import { lessonSchema } from "../src/lib/schema"

const revoice = process.argv.includes("--revoice")
const [name, question] = process.argv.slice(2).filter((a) => !a.startsWith("--"))
if (!name) throw new Error("usage: voice-demo.ts <fixture-name> [question]")

const file = path.join("src/lib/fixtures", `${name}.json`)
const lesson = lessonSchema.parse(JSON.parse(await readFile(file, "utf8")))
const outDir = path.join("public/demo", name)
await mkdir(outDir, { recursive: true })

for (const step of lesson.steps) {
  if (!revoice && step.audio_url && step.duration_ms) continue
  const wav = await speak(step.say, DEFAULT_AI)
  const clip = await saveClip(wav, `demo-${name}`, step.id)
  const ext = path.extname(clip.url)
  await rename(path.join("public", clip.url), path.join(outDir, `${step.id}${ext}`))
  step.audio_url = `/demo/${name}/${step.id}${ext}`
  step.duration_ms = wavDurationMs(wav)
  console.log(`${step.id}: ${step.duration_ms} ms, ${clip.bytes} bytes`)
}

await writeFile(file, JSON.stringify(lesson, null, 2) + "\n")
if (question) {
  const key = lessonKey(question, `${lesson.grade_level}|${settingsKey(DEFAULT_AI)}`)
  await writeCachedLesson(key, lesson)
  console.log(`cached as ${key} for «${question}»`)
}
