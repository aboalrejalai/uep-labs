import { NextResponse } from "next/server"
import { TTSClient } from "@humain-voice/sdk"

// GET /api/voices: which keys are set (never the keys themselves) and the HUMAIN voices,
// so the board's settings can offer them. HUMAIN has no HTTP voice list; the SDK asks over
// its socket. The list is kept for 10 minutes.

export const runtime = "nodejs"

type Voice = { id: string; label: string; dialect?: string; gender?: string }
let cache: { at: number; voices: Voice[]; error?: string } | null = null

async function humainVoices(): Promise<{ voices: Voice[]; error?: string }> {
  if (cache && Date.now() - cache.at < 10 * 60_000) return cache
  const client = new TTSClient({ api_key: process.env.HUMAIN_VOICE_API_KEY, api_url: process.env.HUMAIN_VOICE_API_URL })
  try {
    const list = await client.listVoices({ timeoutSeconds: 8 })
    const voices = list.map((v) => ({ id: v.id, label: v.label, dialect: v.profile?.speaker.dialect, gender: v.profile?.speaker.gender }))
    cache = { at: Date.now(), voices }
    return cache
  } catch (err) {
    console.warn("[voices] HUMAIN voice list failed", err)
    return { voices: [], error: "ما قدرنا نجيب أصوات HUMAIN. تأكد من المفتاح." }
  } finally {
    await client.close().catch(() => {})
  }
}

export async function GET() {
  const google = Boolean(process.env.GEMINI_API_KEY)
  const humainKey = Boolean(process.env.HUMAIN_VOICE_API_KEY)
  const humain = humainKey ? await humainVoices() : { voices: [] }
  return NextResponse.json({ google: { ready: google }, humain: { ready: humainKey, ...humain } })
}
