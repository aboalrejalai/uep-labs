import "server-only"
import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"

const run = promisify(execFile)

// Gemini reads wav, mp3, aac, ogg and flac. Chrome records webm/opus, so a webm clip is
// converted to 16 kHz mono wav with ffmpeg when it is installed; otherwise it is sent as is.
const READY = /^audio\/(ogg|mpeg|wav|aac|mp4|x-m4a)/

export async function toGeminiAudio(audio: { mimeType: string; base64: string }) {
  const mime = audio.mimeType.split(";")[0]
  if (READY.test(mime)) return { mimeType: mime === "audio/x-m4a" ? "audio/mp4" : mime, base64: audio.base64 }
  const dir = await mkdtemp(join(tmpdir(), "uep-mic-"))
  try {
    const input = join(dir, "in.webm")
    const output = join(dir, "out.wav")
    await writeFile(input, Buffer.from(audio.base64, "base64"))
    await run("ffmpeg", ["-v", "error", "-y", "-i", input, "-ac", "1", "-ar", "16000", output], { timeout: 15000 })
    return { mimeType: "audio/wav", base64: (await readFile(output)).toString("base64") }
  } catch (err) {
    console.warn("[mic] ffmpeg conversion failed, sending the original clip", err)
    return { mimeType: mime, base64: audio.base64 }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
