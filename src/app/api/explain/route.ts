import { NextResponse } from "next/server"
import { z } from "zod"
import { GRADE_LEVELS } from "@/lib/schema"
import { generateLesson, LessonError } from "@/lib/gemini"
import { saveClip, speak, VoiceError, wavDurationMs } from "@/lib/tts"
import { aiSettingsSchema, settingsKey } from "@/lib/ai-options"
import { lessonKey } from "@/lib/normalize"
import { readCachedLesson, writeCachedLesson } from "@/lib/cache"
import { toGeminiAudio } from "@/lib/audioInput"
import { resolveImages } from "@/lib/images"

// POST /api/explain: question (and optional book-page photo) + stage → a lesson with audio.
// Same normalised question + stage → served from the local cache with no Gemini call.

export const runtime = "nodejs"
export const maxDuration = 60

const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const MAX_AUDIO_BYTES = 3 * 1024 * 1024
const b64Max = (bytes: number) => Math.ceil((bytes * 4) / 3)

const bodySchema = z
  .object({
    question: z.string().trim().max(500).default(""),
    // Optional: without it the model works out the level from the question.
    stage: z.enum(GRADE_LEVELS).optional(),
    // Model, thinking effort and voice chosen in the board's account menu.
    settings: aiSettingsSchema.default(aiSettingsSchema.parse({})),
    image: z
      .object({
        mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic"]),
        base64: z.string().max(b64Max(MAX_IMAGE_BYTES)),
      })
      .optional(),
    // A spoken question recorded with the board's mic button.
    audio: z
      .object({
        mimeType: z.string().regex(/^audio\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a)(;.*)?$/),
        base64: z.string().max(b64Max(MAX_AUDIO_BYTES)),
      })
      .optional(),
  })
  .refine((b) => b.question.length >= 3 || b.image || b.audio, { message: "اكتب سؤالك، أو صوّر صفحة من الكتاب، أو اسأل بصوتك." })

export async function POST(req: Request) {
  const started = Date.now()
  let body: z.infer<typeof bodySchema>
  try {
    const parsed = bodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "طلب غير صالح." }, { status: 400 })
    }
    body = parsed.data
  } catch {
    return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 })
  }

  const key = lessonKey(body.question, `${body.stage ?? "auto"}|${settingsKey(body.settings)}`, body.image?.base64, body.audio?.base64)
  const cached = await readCachedLesson(key)
  // A saved lesson with a missing voice clip is made again, so asking twice can fix it.
  if (cached && cached.steps.every((s) => s.audio_url)) {
    return NextResponse.json({ id: key, cached: true, ms: Date.now() - started, lesson: cached })
  }

  try {
    const audio = body.audio ? await toGeminiAudio(body.audio) : undefined
    const lesson = await generateLesson({ ...body, audio })
    const genMs = Date.now() - started

    // One clip per step and the lesson's pictures, all in parallel.
    let bytes = 0
    let ttsFailures = 0
    let voiceWarning: string | undefined
    const [steps, images] = await Promise.all([
      Promise.all(
        lesson.steps.map(async (step) => {
          try {
            const wav = await speak(step.say, body.settings)
            const clip = await saveClip(wav, key, step.id)
            bytes += clip.bytes
            return { audio_url: clip.url, duration_ms: wavDurationMs(wav) }
          } catch (err) {
            ttsFailures++
            if (err instanceof VoiceError) voiceWarning ??= err.message
            else voiceWarning ??= "ما قدرنا نجهّز صوت الشرح، فتنكتب السبورة بدون صوت."
            console.error(`[tts] ${step.id} failed`, err)
            return {}
          }
        })
      ),
      resolveImages(lesson, key),
    ])
    lesson.steps = images.lesson.steps.map((step, i) => ({ ...step, ...steps[i] }))
    bytes += images.bytes

    // Always kept, so the lesson stays in the student's history; a silent one is redone on the next ask.
    await writeCachedLesson(key, lesson)
    const ms = Date.now() - started
    bytes += Buffer.byteLength(JSON.stringify(lesson))
    console.info(`[explain] ${key} generated in ${ms} ms (lesson ${genMs} ms), ${bytes} bytes, tts failures ${ttsFailures}, images missing ${images.missing}`)
    return NextResponse.json({ id: key, cached: false, ms, lesson_ms: genMs, bytes, tts_failures: ttsFailures, voice_warning: voiceWarning, lesson })
  } catch (err) {
    if (err instanceof LessonError) return NextResponse.json({ error: err.message }, { status: err.status })
    console.error("[explain] failed", err)
    return NextResponse.json({ error: "حدث خطأ غير متوقع. حاول مرة ثانية." }, { status: 500 })
  }
}
