import "server-only"
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises"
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

/** Every saved lesson on this machine, newest first: id, title and when it was made. */
export async function listCachedLessons(): Promise<{ id: string; title: string; at: number }[]> {
  let files: string[]
  try {
    files = await readdir(DIR)
  } catch {
    return []
  }
  const rows = await Promise.all(
    files
      .filter((f) => f.endsWith(".json") && isLessonKey(f.slice(0, -5)))
      .map(async (f) => {
        const id = f.slice(0, -5)
        const [lesson, info] = await Promise.all([readCachedLesson(id), stat(path.join(DIR, f))])
        return lesson ? { id, title: lesson.title, at: info.mtimeMs } : null
      })
  )
  return rows.filter((r) => r !== null).sort((a, b) => b.at - a.at)
}
