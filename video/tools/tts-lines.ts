// Backup narration: each line of video/lines.json spoken by HUMAIN (the app's default voice).
import { writeFile } from "node:fs/promises"
import lines from "../lines.json"
import { speak, wavDurationMs } from "../../src/lib/tts"
import { DEFAULT_AI } from "../../src/lib/ai-options"
for (const [i, text] of lines.entries()) {
  const wav = await speak(text, DEFAULT_AI)
  const name = `video/voice-humain/L${String(i + 1).padStart(2, "0")}.wav`
  await writeFile(name, wav)
  console.log(name, wavDurationMs(wav))
}
