import "server-only"
import { GoogleGenAI, ThinkingLevel } from "@google/genai"
import { DEFAULT_AI, type AiSettings } from "./ai-options"
import { lessonSchema, type GradeLevel, type Lesson } from "./schema"
import { modelJsonSchema, systemPrompt, userPrompt } from "./prompt"
import { toGeminiSchema } from "./gemini-schema"

// Server-only Gemini client. The key is read from GEMINI_API_KEY (.env.local) and never
// leaves the server: this module is imported only by route handlers.

// The model and thinking effort come from the board's settings; GEMINI_LESSON_MODEL overrides.
export const LESSON_MODEL = process.env.GEMINI_LESSON_MODEL ?? DEFAULT_AI.model
const THINKING: Record<AiSettings["effort"], ThinkingLevel> = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM, high: ThinkingLevel.HIGH }
// Grounding with Google Search, so answers about books and life topics use real facts.
// Set GEMINI_SEARCH=off to turn it off; it also turns itself off if the model refuses it.
const searchOff = process.env.GEMINI_SEARCH === "off"
// Models that refused search here (Hydrogen's free tier answers 429): later calls skip it.
const noSearch = new Set<string>()
// Lighter models tried once each when the chosen one is busy (503) or out of free quota (429).
const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]

export class LessonError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

let client: GoogleGenAI | null = null
export function gemini() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new LessonError("مفتاح Gemini غير موجود. أضفه في ملف ‎.env.local‎ ثم أعد تشغيل الخادم.", 500)
  client ??= new GoogleGenAI({ apiKey })
  return client
}


const RESPONSE_SCHEMA = toGeminiSchema(modelJsonSchema)

type Media = { mimeType: string; base64: string }
export type LessonInput = { question: string; stage?: GradeLevel; image?: Media; audio?: Media; settings?: AiSettings }

/** Ask Gemini for a lesson script. Invalid output is retried once with the validation errors. */
export async function generateLesson(input: LessonInput): Promise<Lesson> {
  const ai = gemini()
  let feedback = ""
  for (let attempt = 1; attempt <= 2; attempt++) {
    const parts: Array<Record<string, unknown>> = []
    if (input.image) parts.push({ inlineData: { mimeType: input.image.mimeType, data: input.image.base64 } })
    if (input.audio) parts.push({ inlineData: { mimeType: input.audio.mimeType, data: input.audio.base64 } })
    parts.push({ text: userPrompt(input.question, { image: Boolean(input.image), audio: Boolean(input.audio) }) + feedback })

    const settings = input.settings ?? DEFAULT_AI
    const model = process.env.GEMINI_LESSON_MODEL ?? settings.model
    const call = (model: string, search: boolean, think: boolean) =>
      ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: systemPrompt(input.stage),
          responseMimeType: "application/json",
          responseJsonSchema: RESPONSE_SCHEMA,
          temperature: 0.4,
          ...(think ? { thinkingConfig: { thinkingLevel: THINKING[settings.effort] } } : {}),
          ...(search ? { tools: [{ googleSearch: {} }] } : {}),
        },
      })

    // Try with search and the chosen thinking effort; step down if the model or plan refuses
    // one of them (for example, search is not in Hydrogen's free tier).
    const tries: Array<[string, boolean, boolean]> = [
      ...(!searchOff && !noSearch.has(model) ? [[model, true, true] as [string, boolean, boolean]] : []),
      [model, false, true],
      [model, false, false],
      ...FALLBACK_MODELS.filter((f) => f !== model).map((f) => [f, false, true] as [string, boolean, boolean]),
    ]
    let text: string | undefined
    let lastError: unknown
    for (const [m, search, think] of tries) {
      try {
        text = (await call(m, search, think)).text
        lastError = undefined
        break
      } catch (err) {
        lastError = err
        const msg = err instanceof Error ? err.message : String(err)
        console.warn(`[gemini] ${m} failed (search ${search}, thinking ${think}): ${msg.slice(0, 300)}`)
        if (/API key|PERMISSION_DENIED|UNAUTHENTICATED|401|403/i.test(msg)) break
        if (search && /search|tool|grounding|RESOURCE_EXHAUSTED|429/i.test(msg)) noSearch.add(m)
      }
    }
    if (lastError) {
      console.error("[gemini] lesson call failed", lastError)
      if (/UNAVAILABLE|503/.test(String(lastError))) throw new LessonError("نماذج Gemini مزدحمة الآن عند Google. جرّب بعد لحظات.", 503)
      if (/RESOURCE_EXHAUSTED|429/.test(String(lastError))) throw new LessonError("انتهت الحصة المجانية لهذا النموذج الآن. اختر نموذجاً آخر من قائمة الحساب أو انتظر دقيقة.", 429)
      throw new LessonError("تعذّر الاتصال بنموذج Gemini. تأكد من المفتاح والإنترنت ثم حاول مرة ثانية.", 502)
    }

    let json: unknown
    try {
      json = JSON.parse(text ?? "")
    } catch {
      feedback = "\n\nYour previous answer was not valid JSON. Return only the JSON lesson."
      continue
    }
    const parsed = lessonSchema.safeParse({ ...(json as object), ...(input.stage && { grade_level: input.stage }) })
    if (parsed.success) return parsed.data
    console.warn(`[gemini] attempt ${attempt} failed validation`, parsed.error.issues.slice(0, 5))
    feedback = `\n\nYour previous answer broke these rules, fix them: ${parsed.error.issues
      .slice(0, 8)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ")}`
  }
  throw new LessonError("النموذج أرجع درساً غير صالح مرتين. جرّب صياغة السؤال بشكل أوضح.", 502)
}
