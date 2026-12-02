import "server-only"
import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import type { BoardAction, Lesson } from "./schema"

// Finds the real pictures a lesson asks for and saves them next to the lesson, so the board
// never loads them from the internet again. The model only gives search words.
// Photos: Wikimedia Commons (free licences, credit kept). Book covers: Open Library.

type ImageAction = Extract<BoardAction, { type: "image" }>
const UA = "UEPLabs/0.1 (smart whiteboard, hackathon demo)"
const TIMEOUT_MS = 9000
const MAX_BYTES = 400 * 1024

const strip = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()

async function getJson(url: string) {
  const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

async function findPhoto(query: string) {
  const q = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "6",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: "520",
  })
  const data = await getJson(`https://commons.wikimedia.org/w/api.php?${q}`)
  const pages = Object.values<{ index: number; imageinfo?: Array<Record<string, unknown>> }>(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index)
  for (const page of pages) {
    const info = page.imageinfo?.[0] as { thumburl?: string; mime?: string; extmetadata?: Record<string, { value?: string }> } | undefined
    if (!info?.thumburl || !/^image\/(jpeg|png)$/.test(info.mime ?? "")) continue
    const meta = info.extmetadata ?? {}
    const credit = [strip(meta.Artist?.value ?? ""), meta.LicenseShortName?.value, "Wikimedia Commons"].filter(Boolean).join(" · ")
    return { url: info.thumburl, credit: credit.slice(0, 160) }
  }
  return null
}

async function findCover(query: string) {
  const q = new URLSearchParams({ q: query, limit: "5", fields: "title,author_name,cover_i" })
  const data = await getJson(`https://openlibrary.org/search.json?${q}`)
  const doc = (data?.docs ?? []).find((d: { cover_i?: number }) => d.cover_i)
  if (!doc) return null
  return { url: `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`, credit: `${doc.title} · Open Library` }
}

async function download(url: string, file: string) {
  const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const body = Buffer.from(await res.arrayBuffer())
  if (body.length > MAX_BYTES || body.length < 1500) throw new Error(`image size ${body.length}`)
  await writeFile(file, body)
  return body.length
}

/**
 * Resolve every image action of a lesson. Found images are saved to
 * public/lesson-media/<key>/ and get a local `src`; images that cannot be found are removed.
 */
export async function resolveImages(lesson: Lesson, key: string): Promise<{ lesson: Lesson; bytes: number; missing: number }> {
  const dir = join(process.cwd(), "public", "lesson-media", key)
  let bytes = 0
  let missing = 0
  let made = false

  const steps = await Promise.all(
    lesson.steps.map(async (step) => {
      if (!step.board_actions?.some((a) => a.type === "image")) return step
      const actions = await Promise.all(
        step.board_actions.map(async (action, i): Promise<BoardAction | null> => {
          if (action.type !== "image") return action
          const clean: ImageAction = { type: "image", kind: action.kind, query: action.query, caption: action.caption }
          try {
            const found = action.kind === "book_cover" ? await findCover(action.query) : await findPhoto(action.query)
            if (!found) throw new Error("not found")
            if (!made) {
              await mkdir(dir, { recursive: true })
              made = true
            }
            const name = `${step.id}_${i}.jpg`
            bytes += await download(found.url, join(dir, name))
            return { ...clean, src: `/lesson-media/${key}/${name}`, credit: found.credit }
          } catch (err) {
            missing++
            console.warn(`[images] "${action.query}" skipped:`, err instanceof Error ? err.message : err)
            return null
          }
        })
      )
      return { ...step, board_actions: actions.filter((a): a is BoardAction => a !== null) }
    })
  )
  return { lesson: { ...lesson, steps }, bytes, missing }
}
