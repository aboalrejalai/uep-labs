import "server-only"
import demo from "./fixtures/series-parallel.json"
import money from "./fixtures/psychology-of-money.json"
import { lessonSchema, type Lesson } from "./schema"
import { readCachedLesson } from "./cache"

// Built-in lessons that need no Gemini call: a school topic with a lab, and a book.
const DEMOS: Record<string, unknown> = { demo, money }

/** Load a lesson for the session page: a built-in demo, or a cached lesson by id. */
export async function getLesson(id: string): Promise<Lesson | null> {
  if (id in DEMOS) return lessonSchema.parse(DEMOS[id])
  return readCachedLesson(id)
}
