import "server-only"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { lessonSchema, type Lesson } from "./schema"

// Local disk cache for the hackathon: one JSON file per lesson in .cache/lessons, audio in
// public/audio/<key>/. Both are git-ignored. A database can replace this file later behind
// the same two functions.

const DIR = path.join(process.cwd(), ".cache", "lessons")
const KEY_RE = /^[a-f0-9]{24}$/

export function isLessonKey(key: string) {
  return KEY_RE.test(key)
}

export async function readCachedLesson(key: string): Promise<Lesson | null> {
  if (!isLessonKey(key)) return null
  try {
    const raw = await readFile(path.join(DIR, `${key}.json`), "utf8")
    const parsed = lessonSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function writeCachedLesson(key: string, lesson: Lesson) {
  if (!isLessonKey(key)) throw new Error("bad lesson key")
  await mkdir(DIR, { recursive: true })
  await writeFile(path.join(DIR, `${key}.json`), JSON.stringify(lesson))
}
