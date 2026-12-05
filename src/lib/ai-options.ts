import { z } from "zod"

// The models and voices the student can pick from the board's account menu. Shared by the
// menu (labels) and the server (validation). Model ids as listed on aistudio.google.com/docs
// on 2026-12-03 and docs.voice.humain.com.

export const LESSON_MODELS = [
  { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "الأحدث" },
  { id: "gemini-4-neon", label: "Gemini 4 Neon", note: "" },
  { id: "gemini-4-carbon", label: "Gemini 4 Carbon", note: "" },
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", note: "" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", note: "الأسرع والأرخص" },
] as const

export const EFFORTS = [
  { id: "low", label: "منخفض", note: "أسرع" },
  { id: "medium", label: "متوسط", note: "" },
  { id: "high", label: "عالي", note: "أدق وأبطأ" },
] as const

export const VOICE_PROVIDERS = [
  { id: "google", label: "Google Gemini TTS" },
  { id: "humain", label: "HUMAIN Voice" },
] as const

export const GOOGLE_TTS_MODEL = "gemini-3.8-flash-tts"
export const GOOGLE_VOICES = [
  { id: "Charon", label: "Charon (رجالي هادئ)" },
  { id: "Orus", label: "Orus (رجالي واضح)" },
  { id: "Fenrir", label: "Fenrir (رجالي حماسي)" },
  { id: "Kore", label: "Kore (نسائي واضح)" },
  { id: "Aoede", label: "Aoede (نسائي هادئ)" },
  { id: "Sulafat", label: "Sulafat (نسائي دافئ)" },
] as const

export const HUMAIN_TTS_MODEL = "nebula"
// mul_abdullah, Saudi male voice (id from TTSClient.listVoices).
export const HUMAIN_DEFAULT_VOICE = "cabd361b-cb91-4eb6-8d35-c8660bf82e7a"

const ids = <T extends readonly { id: string }[]>(list: T) => list.map((x) => x.id) as [T[number]["id"], ...T[number]["id"][]]

export const aiSettingsSchema = z.object({
  model: z.enum(ids(LESSON_MODELS)).default("gemini-4-hydrogen"),
  effort: z.enum(ids(EFFORTS)).default("low"),
  // HUMAIN is the default: Google's free TTS allows only 3 clips a minute, fewer than one lesson needs.
  voiceProvider: z.enum(ids(VOICE_PROVIDERS)).default("humain"),
  googleVoice: z.enum(ids(GOOGLE_VOICES)).default("Charon"),
  // A HUMAIN voice profile id (UUID) from /api/voices; empty means HUMAIN's default voice.
  humainVoice: z.string().max(64).regex(/^[\w-]*$/).default(HUMAIN_DEFAULT_VOICE),
})

export type AiSettings = z.infer<typeof aiSettingsSchema>
export const DEFAULT_AI: AiSettings = aiSettingsSchema.parse({})

/** The menu no longer offers a model or thinking effort: every lesson uses Hydrogen on low effort. */
export function withFixedModel(s: AiSettings): AiSettings {
  return { ...s, model: DEFAULT_AI.model, effort: DEFAULT_AI.effort }
}

/** The part of the settings that changes the lesson or its audio (goes into the cache key). */
export function settingsKey(s: AiSettings) {
  const voice = s.voiceProvider === "google" ? `google:${s.googleVoice}` : `humain:${s.humainVoice || "default"}`
  return `${s.model}|${s.effort}|${voice}`
}
