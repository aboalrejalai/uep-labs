"use client"

import * as React from "react"
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react"
import type { Lesson, Summon3d } from "@/lib/schema"
import { layoutLesson } from "@/lib/layoutEngine"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { BoardItem } from "./BoardItem"
import { CheckpointModal } from "./CheckpointModal"
import { estimateDurationMs, scheduleStep } from "./timing"

type Status = "ready" | "loading" | "playing" | "paused" | "checkpoint" | "ended"

export type LabSlot = (summon: Summon3d, stepId: string) => React.ReactNode

/**
 * Plays a lesson step by step. For each step it loads the audio clip, reads its real
 * duration, and gives every board action of that step a time slot inside it, so the
 * writing ends with the sentence. A step with `summon_3d` shows the lab beside the board.
 */
export function SmartBoard({ lesson, renderLab }: { lesson: Lesson; renderLab?: LabSlot }) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const timerRef = React.useRef<{ id: number; endsAt: number; remaining: number } | null>(null)
  const boardRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const [width, setWidth] = React.useState(0)
  const [index, setIndex] = React.useState(0)
  const [status, setStatus] = React.useState<Status>("ready")
  const [runId, setRunId] = React.useState(0)
  const [durations, setDurations] = React.useState<Record<number, number>>({})

  const steps = lesson.steps
  const step = steps[index]
  const hasLab = steps.some((s) => s.summon_3d)

  React.useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const layout = React.useMemo(() => (width ? layoutLesson(lesson, width) : null), [lesson, width])

  const clearTimer = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current.id)
    timerRef.current = null
  }

  const stepEndedRef = React.useRef<() => void>(() => {})

  const startStep = React.useCallback(
    async (i: number) => {
      clearTimer()
      const audio = audioRef.current ?? new Audio()
      audioRef.current = audio
      audio.pause()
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
      timerRef.current = {
        id: window.setTimeout(() => stepEndedRef.current(), durationMs),
        endsAt: Date.now() + durationMs,
        remaining: durationMs,
      }
    },
    [steps]
  )

  stepEndedRef.current = () => {
    clearTimer()
    if (step?.checkpoint) {
      setStatus("checkpoint")
      return
    }
    advance()
  }

  function advance() {
    if (index + 1 < steps.length) void startStep(index + 1)
    else setStatus("ended")
  }

  function pause() {
    audioRef.current?.pause()
    if (timerRef.current) {
      window.clearTimeout(timerRef.current.id)
      timerRef.current.remaining = Math.max(0, timerRef.current.endsAt - Date.now())
    }
    setStatus("paused")
  }

  function resume() {
    setStatus("playing")
    if (timerRef.current) {
      const remaining = timerRef.current.remaining
      timerRef.current = { id: window.setTimeout(() => stepEndedRef.current(), remaining), endsAt: Date.now() + remaining, remaining }
    } else {
      void audioRef.current?.play()
    }
  }

  React.useEffect(
    () => () => {
      clearTimer()
      audioRef.current?.pause()
    },
    []
  )

  // Keep the step being written in view.
  React.useEffect(() => {
    const first = boardRef.current?.querySelector(`[data-board-item^="${steps[index]?.id}:"]`)
    first?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [index, runId, steps])

  const activeSummon = React.useMemo(() => {
    if (status === "ready") return null
    for (let i = index; i >= 0; i--) if (steps[i].summon_3d) return { summon: steps[i].summon_3d!, stepId: steps[i].id }
    return null
  }, [index, status, steps])

  const durationMs = durations[index] ?? 0
  const currentItems = layout?.items.filter((it) => it.stepIndex === index) ?? []
  const slots = scheduleStep(durationMs, currentItems.length)
  const started = status !== "ready" && status !== "loading"
  const progress = status === "ended" ? 100 : (index / steps.length) * 100

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold">{lesson.title}</h1>
          <p className="text-sm text-muted-foreground">
            الخطوة {Math.min(index + 1, steps.length)} من {steps.length}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="الخطوة السابقة" disabled={index === 0 || status === "ready"} onClick={() => void startStep(index - 1)}>
            <SkipForward />
          </Button>
          {status === "ready" ? (
            <Button onClick={() => void startStep(0)}>
              <Play /> ابدأ الدرس
            </Button>
          ) : status === "playing" || status === "loading" ? (
            <Button variant="secondary" onClick={pause} disabled={status === "loading"}>
              <Pause /> إيقاف مؤقت
            </Button>
          ) : status === "paused" ? (
            <Button onClick={resume}>
              <Play /> كمّل
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => void startStep(0)}>
              <RotateCcw /> أعد الدرس
            </Button>
          )}
          <Button variant="outline" size="icon" aria-label="الخطوة التالية" disabled={status === "ready" || index + 1 >= steps.length} onClick={() => void startStep(index + 1)}>
            <SkipBack />
          </Button>
        </div>
      </div>
      <Progress value={progress} className="h-1.5" />

      <div className={cn("grid min-h-0 gap-3", renderLab && hasLab && activeSummon && "lg:grid-cols-2")}>
        <div
          ref={scrollRef}
          className="board-surface relative h-[62dvh] min-h-[360px] overflow-y-auto rounded-xl border shadow-[var(--soft-shadow-e2)]"
        >
          <div
            ref={boardRef}
            className={cn("relative w-full", status === "paused" && "board-paused")}
            style={{ height: layout ? layout.height : undefined }}
          >
            {layout?.items.map((item) => {
              if (!started && item.stepIndex >= 0 && status === "ready") return null
              if (item.stepIndex > index) return null
              if (item.stepIndex === index && status === "loading") return null
              const isCurrent = item.stepIndex === index && status !== "ended"
              const slot = isCurrent ? slots[currentItems.indexOf(item)] : undefined
              return (
                <BoardItem
                  key={isCurrent ? `${item.key}#${runId}` : item.key}
                  item={item}
                  timing={slot ? { delayMs: slot.startMs, durationMs: slot.durationMs, animate: true } : { delayMs: 0, durationMs: 0, animate: false }}
                />
              )
            })}
          </div>
          {status === "ready" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="font-hand text-3xl text-[color:var(--tk-800)]">{lesson.title}</p>
              <Button size="lg" onClick={() => void startStep(0)}>
                <Play /> ابدأ الدرس
              </Button>
            </div>
          )}
        </div>
        {renderLab && activeSummon && (
          <div className="h-[42dvh] min-h-[300px] overflow-hidden rounded-xl border bg-[#0d1b1e] lg:h-[62dvh]">
            {renderLab(activeSummon.summon, activeSummon.stepId)}
          </div>
        )}
      </div>

      {step && (
        <p className="rounded-[10px] bg-muted/60 px-4 py-2 text-sm leading-6 text-muted-foreground" aria-live="polite">
          {started ? step.say : "اضغط «ابدأ الدرس» وارفع الصوت."}
        </p>
      )}

      {step?.checkpoint && (
        <CheckpointModal
          key={`${step.id}#${runId}`}
          checkpoint={step.checkpoint}
          open={status === "checkpoint"}
          onContinue={() => advance()}
        />
      )}
    </div>
  )
}
