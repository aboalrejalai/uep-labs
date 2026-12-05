import "server-only"
import { execFile } from "node:child_process"
import { mkdir, writeFile, unlink } from "node:fs/promises"
import { dataDir } from "./data-dir"
import path from "node:path"
import { promisify } from "node:util"
import { DEFAULT_AI, GOOGLE_TTS_MODEL, HUMAIN_TTS_MODEL, type AiSettings } from "./ai-options"

const run = promisify(execFile)

// Two voice providers, picked in the board's settings: Google Gemini TTS (the Gemini key)
// and HUMAIN Voice (HUMAIN_VOICE_API_KEY). Both return a 24 kHz mono 16-bit WAV here.
export const TTS_MODEL = process.env.GEMINI_TTS_MODEL ?? GOOGLE_TTS_MODEL
const HUMAIN_URL = process.env.HUMAIN_VOICE_API_URL ?? "https://api.voice.humain.com"
const SAMPLE_RATE = 24000

/** Wrap raw 16-bit mono PCM in a WAV header. Gemini TTS may return raw PCM or a WAV file. */
export function toWav(bytes: Buffer, sampleRate = SAMPLE_RATE): Buffer {
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF") return bytes
  const header = Buffer.alloc(44)
  header.write("RIFF", 0)
  header.writeUInt32LE(36 + bytes.length, 4)
  header.write("WAVE", 8)
  header.write("fmt ", 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write("data", 36)
  header.writeUInt32LE(bytes.length, 40)
  return Buffer.concat([header, bytes])
}

/** Duration of a 16-bit WAV in milliseconds, read from its header. */
export function wavDurationMs(wav: Buffer): number {
  const sampleRate = wav.readUInt32LE(24)
  const channels = wav.readUInt16LE(22)
  const bits = wav.readUInt16LE(34)
  let offset = 12
  while (offset + 8 <= wav.length) {
    const id = wav.subarray(offset, offset + 4).toString("ascii")
    const size = wav.readUInt32LE(offset + 4)
    if (id === "data") {
      const dataBytes = Math.min(size, wav.length - offset - 8)
      return Math.round((dataBytes / (sampleRate * channels * (bits / 8))) * 1000)
    }
    offset += 8 + size
  }
  return 0
}

/** Speak one sentence with the chosen provider and return WAV bytes. */
export async function speak(text: string, settings: AiSettings = DEFAULT_AI): Promise<Buffer> {
  return settings.voiceProvider === "humain" ? speakHumain(text, settings.humainVoice) : speakGoogle(text, process.env.GEMINI_TTS_VOICE ?? settings.googleVoice)
}

// A direct REST call: @google/genai 3.6.1 sends speechConfig in a shape the 3.8 TTS models reject.
async function speakGoogle(text: string, voiceName: string): Promise<Buffer> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new VoiceError("مفتاح Gemini غير موجود. أضف GEMINI_API_KEY في ‎.env.local‎ ثم أعد تشغيل الخادم.")
  // A busy model (503) gets two more tries. A 429 is the free tier's 3 clips a minute:
  // waiting would hold the whole lesson, so it fails at once with a hint to use HUMAIN.
  let res: Response | undefined
  for (const wait of [0, 3000, 8000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait))
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } },
      }),
      signal: AbortSignal.timeout(60_000),
    })
    if (res.status !== 503) break
  }
  if (!res) throw new Error("Google TTS was not called")
  if (res.status === 429) throw new VoiceError("صوت Google المجاني يسمح بثلاث جمل في الدقيقة فقط. اختر صوت HUMAIN من قائمة الحساب.")
  if (!res.ok) throw new Error(`Google TTS ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const body = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] }
  const data = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data
  if (!data) throw new Error("Google TTS returned no audio")
  return toWav(Buffer.from(data, "base64"))
}

export class VoiceError extends Error {}

/** HUMAIN Voice, OpenAI-compatible speech route: POST /v1/audio/speech → a WAV file. */
async function speakHumain(text: string, voiceId: string): Promise<Buffer> {
  const key = process.env.HUMAIN_VOICE_API_KEY
  if (!key) throw new VoiceError("مفتاح HUMAIN غير موجود. أضف HUMAIN_VOICE_API_KEY في ‎.env.local‎ ثم أعد تشغيل الخادم.")
  const res = await fetch(`${HUMAIN_URL}/v1/audio/speech`, {
    method: "POST",
    headers: { "x-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ model: HUMAIN_TTS_MODEL, input: text.slice(0, 1500), response_format: "wav", ...(voiceId ? { voice: { id: voiceId } } : {}) }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { code?: string; detail?: string; error?: string }
    const code = err.code ?? String(res.status)
    if (code === "CREDITS_EXHAUSTED") throw new VoiceError("رصيد HUMAIN انتهى. غيّر الصوت إلى Google من الإعدادات.")
    if (res.status === 401 || res.status === 403) throw new VoiceError("مفتاح HUMAIN غير صحيح أو ما فيه صلاحية الصوت (tts).")
    throw new Error(`HUMAIN TTS ${code}: ${err.detail ?? err.error ?? ""}`)
  }
  return toWav(Buffer.from(await res.arrayBuffer()))
}

/**
 * Save a clip under the audio folder (data-dir.ts), served at /audio/<dir>/<name>. On macOS it is compressed to AAC (.m4a) with
 * afconvert (or ffmpeg on Linux), which keeps a lesson far under 500 KB; without either the WAV is kept.
 */
export async function saveClip(wav: Buffer, dir: string, name: string): Promise<{ url: string; bytes: number }> {
  const folder = path.join(dataDir("audio"), dir)
  await mkdir(folder, { recursive: true })
  const wavPath = path.join(folder, `${name}.wav`)
  await writeFile(wavPath, wav)
  try {
    const m4aPath = path.join(folder, `${name}.m4a`)
    // afconvert on macOS; ffmpeg on a Linux server when it is installed.
    await run("afconvert", ["-f", "m4af", "-d", "aac", "-b", "32000", wavPath, m4aPath]).catch(() =>
      run("ffmpeg", ["-loglevel", "error", "-y", "-i", wavPath, "-c:a", "aac", "-b:a", "32k", m4aPath])
    )
    await unlink(wavPath)
    const { size } = await import("node:fs/promises").then((fs) => fs.stat(m4aPath))
    return { url: `/audio/${dir}/${name}.m4a`, bytes: size }
  } catch {
    return { url: `/audio/${dir}/${name}.wav`, bytes: wav.length }
  }
}
