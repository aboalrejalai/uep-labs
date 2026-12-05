"use client"

import * as React from "react"
import type { Lesson } from "@/lib/schema"
import { estimateDurationMs } from "@/components/whiteboard/timing"

export type PlayerStatus = "ready" | "loading" | "playing" | "paused" | "ended"

/**
 * Plays a lesson step by step. For each step it loads the audio clip and reads its real
 * duration, which the board uses to time the drawing. Muting keeps the audio running
 * silently, so the drawing stays in sync; with no clip, a timer of the estimated length runs.
 * The lesson plays straight through; its checkpoint questions wait in the quiz panel.
 */
export function useLessonPlayer(lesson: Lesson, muted: boolean) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const timerRef = React.useRef<{ id: number; endsAt: number; remaining: number } | null>(null)
  const stepEndedRef = React.useRef<() => void>(() => {})

  const [index, setIndex] = React.useState(0)
  const [status, setStatus] = React.useState<PlayerStatus>("ready")
  const [runId, setRunId] = React.useState(0)
  const [durations, setDurations] = React.useState<Record<number, number>>({})

  const steps = lesson.steps
  const step = steps[index]

  const clearTimer = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current.id)
    timerRef.current = null
  }

  const startTimer = (ms: number) => {
    timerRef.current = { id: window.setTimeout(() => stepEndedRef.current(), ms), endsAt: Date.now() + ms, remaining: ms }
  }

  const start = React.useCallback(
    async (i: number) => {
      clearTimer()
      const audio = audioRef.current ?? new Audio()
      audioRef.current = audio
      audio.pause()
      audio.muted = muted
      const s = steps[i]
      setIndex(i)
      setStatus("loading")

      let durationMs = s.duration_ms ?? estimateDurationMs(s.say)
      let useAudio = false
      if (s.audio_url) {
        try {
          audio.src = s.audio_url
          audio.onended = () => stepEndedRef.current()
          await new Promise<void>((resolve, reject) => {
            audio.onloadedmetadata = () => resolve()
            audio.onerror = () => reject(new Error("audio failed"))
            audio.load()
          })
          if (Number.isFinite(audio.duration) && audio.duration > 0) durationMs = Math.round(audio.duration * 1000)
          useAudio = true
        } catch {
          useAudio = false
        }
      }

      setDurations((d) => ({ ...d, [i]: durationMs }))
      setRunId((r) => r + 1)
      setStatus("playing")
      if (useAudio) {
        try {
          await audio.play()
          return
        } catch {
          // Autoplay blocked or decode error: fall back to a silent timer.
        }
      }
      startTimer(durationMs)
    },
    // `muted` is read at start; later changes go through the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps]
  )

  const advance = React.useCallback(() => {
    if (index + 1 < steps.length) void start(index + 1)
    else setStatus("ended")
  }, [index, start, steps.length])

  React.useLayoutEffect(() => {
    stepEndedRef.current = () => {
      // Questions never stop the lesson: the student opens them with «اختبرني».
      clearTimer()
      advance()
    }
  })

  const pause = React.useCallback(() => {
    audioRef.current?.pause()
    if (timerRef.current) {
      window.clearTimeout(timerRef.current.id)
      timerRef.current.remaining = Math.max(0, timerRef.current.endsAt - Date.now())
    }
    setStatus((s) => (s === "playing" ? "paused" : s))
  }, [])

  const resume = React.useCallback(() => {
    setStatus("playing")
    if (timerRef.current) startTimer(timerRef.current.remaining)
    else void audioRef.current?.play()
  }, [])

  React.useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted
  }, [muted])

  React.useEffect(
    () => () => {
      clearTimer()
      audioRef.current?.pause()
    },
    []
  )

  return { steps, step, index, status, runId, durationMs: durations[index] ?? 0, start, pause, resume, advance }
}
