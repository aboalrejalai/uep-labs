import "server-only"
import demo from "./fixtures/series-parallel.json"
import { lessonSchema, type Lesson } from "./schema"

export const DEMO_ID = "demo"

/** Load a lesson for the session page: the built-in demo, or a cached lesson by id. */
export async function getLesson(id: string): Promise<Lesson | null> {
  if (id === DEMO_ID) return lessonSchema.parse(demo)
  return null
}
