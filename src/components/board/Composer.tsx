"use client"

import * as React from "react"
import { ArrowUp, Camera, Loader2, Mic, Square, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type Media = { mimeType: string; base64: string }
export type Ask = { question: string; image?: Media; audio?: Media }

const MAX_RECORDING_MS = 60_000
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

function toBase64(blob: Blob): Promise<{ base64: string; url: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const url = String(reader.result)
      resolve({ base64: url.slice(url.indexOf(",") + 1), url })
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function pickMime() {
  if (typeof MediaRecorder === "undefined") return ""
  return ["audio/mp4", "audio/ogg;codecs=opus", "audio/webm;codecs=opus", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? ""
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/**
 * The question bar at the bottom of the board, like the reference app: a dark pill with the
 * text field, a camera button and a send button, and a separate round mic button.
 * While recording, the pill shows a timer and a waveform; pressing the mic again sends.
 */
export function Composer({ busy, onAsk, onError }: { busy: boolean; onAsk: (ask: Ask) => void; onError: (msg: string) => void }) {
  const [text, setText] = React.useState("")
  const [image, setImage] = React.useState<(Media & { preview: string }) | null>(null)
  const [recording, setRecording] = React.useState(false)
  const [elapsed, setElapsed] = React.useState(0)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const recRef = React.useRef<{ rec: MediaRecorder; stream: MediaStream; chunks: Blob[]; started: number; tick: number; stop: number } | null>(null)

  const canSend = !busy && (text.trim().length >= 3 || Boolean(image))

  function send() {
    if (!canSend) return
    onAsk({ question: text.trim(), image: image ? { mimeType: image.mimeType, base64: image.base64 } : undefined })
    setText("")
    setImage(null)
  }

  async function startRecording() {
    if (busy) return
    const mime = pickMime()
    if (!navigator.mediaDevices?.getUserMedia || !mime) {
      onError("المتصفح لا يدعم تسجيل الصوت. اكتب سؤالك بدلاً من ذلك.")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 })
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.start(250)
      const started = Date.now()
      recRef.current = {
        rec,
        stream,
        chunks,
        started,
        tick: window.setInterval(() => setElapsed(Date.now() - started), 200),
        stop: window.setTimeout(() => void stopRecording(true), MAX_RECORDING_MS),
      }
      setElapsed(0)
      setRecording(true)
    } catch {
      onError("ما قدرنا نفتح الميكروفون. اسمح للمتصفح باستخدامه ثم جرّب.")
    }
  }

  async function stopRecording(submit: boolean) {
    const r = recRef.current
    if (!r) return
    recRef.current = null
    window.clearInterval(r.tick)
    window.clearTimeout(r.stop)
    setRecording(false)
    await new Promise<void>((resolve) => {
      r.rec.onstop = () => resolve()
      r.rec.stop()
    })
    r.stream.getTracks().forEach((t) => t.stop())
    if (!submit) return
    if (Date.now() - r.started < 700) {
      onError("التسجيل قصير جداً. اضغط المايك، تكلّم، ثم اضغطه مرة ثانية.")
      return
    }
    const blob = new Blob(r.chunks, { type: r.rec.mimeType })
    const { base64 } = await toBase64(blob)
    onAsk({ question: text.trim(), audio: { mimeType: r.rec.mimeType || "audio/webm", base64 } })
    setText("")
  }

  // Release the microphone if the board closes mid-recording.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once, on unmount
  React.useEffect(() => () => void stopRecording(false), [])

  return (
    <div className="pointer-events-auto mx-auto flex w-full max-w-3xl items-end gap-2.5" dir="rtl">
      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-[28px] bg-[#1d1d1f] p-2 text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
        {image && (
          <div className="relative ms-2 mt-1 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the student's photo */}
            <img src={image.preview} alt="الصورة المرفقة" className="h-16 rounded-xl object-cover" />
            <button
              type="button"
              aria-label="إزالة الصورة"
              onClick={() => setImage(null)}
              className="absolute -top-2 -start-2 flex size-6 items-center justify-center rounded-full bg-white text-[#1d1d1f] shadow"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          {recording ? (
            <div className="flex h-11 flex-1 items-center gap-3 px-3" aria-live="polite">
              <span className="size-2.5 animate-pulse rounded-full bg-red-500" />
              <span className="text-sm text-white/80">اضغط على الميكروفون للإرسال</span>
              <span className="ms-auto flex h-6 items-end gap-[3px]" aria-hidden>
                {Array.from({ length: 14 }, (_, i) => (
                  <span
                    key={i}
                    className="w-[3px] origin-bottom rounded-full bg-white/80"
                    style={{ height: 24, animation: `rec-bar ${520 + ((i * 137) % 380)}ms ease-in-out ${(i * 83) % 400}ms infinite` }}
                  />
                ))}
              </span>
              <span className="w-10 text-end text-sm tabular-nums text-white/80" dir="ltr">
                {clock(elapsed)}
              </span>
            </div>
          ) : (
            <>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) send()
                }}
                maxLength={500}
                disabled={busy}
                placeholder="اسأل أي سؤال…"
                aria-label="سؤالك"
                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[17px] text-white placeholder:text-white/50 focus:outline-none disabled:opacity-60"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  if (!file) return
                  if (file.size > MAX_IMAGE_BYTES) return onError("الصورة أكبر من 4 ميجا. صغّرها وجرّب.")
                  const { base64, url } = await toBase64(file)
                  setImage({ mimeType: file.type, base64, preview: url })
                }}
              />
              <button
                type="button"
                aria-label="صوّر صفحة من الكتاب"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <Camera className="size-5" />
              </button>
              <button
                type="button"
                aria-label="أرسل"
                disabled={!canSend}
                onClick={send}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1d1d1f] transition disabled:bg-white/25 disabled:text-white/60"
              >
                {busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" strokeWidth={2.6} />}
              </button>
            </>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={recording ? "أرسل التسجيل" : "اسأل بصوتك"}
        aria-pressed={recording}
        disabled={busy}
        onClick={() => (recording ? void stopRecording(true) : void startRecording())}
        className={cn(
          "flex size-[60px] shrink-0 items-center justify-center rounded-full text-white shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition disabled:opacity-50",
          recording ? "bg-red-500 ring-4 ring-red-500/25" : "bg-[#1d1d1f] hover:bg-black"
        )}
      >
        {recording ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
      </button>
    </div>
  )
}
