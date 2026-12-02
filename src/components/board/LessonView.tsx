"use client"

import * as React from "react"
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react"
import type { Lesson } from "@/lib/schema"
import { layoutLesson } from "@/lib/layoutEngine"
import { cn } from "@/lib/utils"
import { BoardItem } from "@/components/whiteboard/BoardItem"
import { CheckpointModal } from "@/components/whiteboard/CheckpointModal"
import { scheduleStep } from "@/components/whiteboard/timing"
import { LazyCircuitLab } from "@/components/labs3d/LazyCircuitLab"
import { useLessonPlayer } from "./useLessonPlayer"

const iconBtn =
  "flex size-9 items-center justify-center rounded-full text-[#1d1d1f] transition hover:bg-black/5 disabled:opacity-30 disabled:hover:bg-transparent"

/**
 * A lesson on the full-screen board: the writing in a centred column that scrolls with the
 * pen, a small player pill at the top, the 3D lab beside the board (a bottom panel on phones)
 * while a step summons it, and the checkpoint question.
 */
export function LessonView({
  lesson,
  autoStart,
  muted,
  captions,
  hold,
}: {
  lesson: Lesson
  autoStart: boolean
  muted: boolean
  captions: boolean
  /** Pause the lesson (a new question is being prepared). */
  hold: boolean
}) {
  const player = useLessonPlayer(lesson, muted)
  const { steps, step, index, status, runId, durationMs, start, pause, resume, advance } = player
  const boardRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)

  React.useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  React.useEffect(() => {
    if (autoStart) void start(0)
  }, [autoStart, start])

  React.useEffect(() => {
    if (hold) pause()
  }, [hold, pause])

  const layout = React.useMemo(() => (width ? layoutLesson(lesson, width) : null), [lesson, width])
  const currentItems = React.useMemo(() => layout?.items.filter((it) => it.stepIndex === index) ?? [], [layout, index])
  const slots = scheduleStep(durationMs, currentItems.length)

  // Follow the pen: bring each item into view as its slot starts.
  React.useEffect(() => {
    if (status !== "playing" || !scrollRef.current) return
    const scroller = scrollRef.current
    const timers = currentItems.map((item, i) =>
      window.setTimeout(() => {
        const bottomRoom = 170 // the question bar covers the bottom of the board
        const target = item.box.y + item.box.h - scroller.clientHeight + bottomRoom
        if (target > scroller.scrollTop || item.box.y < scroller.scrollTop + 60)
          scroller.scrollTo({ top: Math.max(0, Math.min(target, item.box.y - 70)), behavior: "smooth" })
      }, slots[i]?.startMs ?? 0)
    )
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run per step run, not per render
  }, [runId, status === "playing"])

  let activeSummon: { summon: NonNullable<(typeof steps)[number]["summon_3d"]>; stepId: string } | null = null
  if (status !== "ready")
    for (let i = index; i >= 0 && !activeSummon; i--) if (steps[i].summon_3d) activeSummon = { summon: steps[i].summon_3d!, stepId: steps[i].id }

  const started = status !== "ready"
  const showCaption = started && (captions || muted) && step

  return (
    <div className="absolute inset-0 flex flex-col lg:flex-row">
      {/* Board */}
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div ref={boardRef} className={cn("relative w-full", status === "paused" && "board-paused")} style={{ height: layout?.height ?? "100%" }}>
          {started &&
            layout?.items.map((item) => {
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
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 pb-32 text-center">
            <p className="font-board max-w-2xl text-4xl leading-[1.35] text-[#1d1d1f] md:text-5xl">{lesson.title}</p>
            <button
              type="button"
              onClick={() => void start(0)}
              className="flex items-center gap-2 rounded-full bg-[#1d1d1f] px-7 py-3.5 text-lg font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition hover:bg-black"
            >
              <Play className="size-5 fill-current" /> ابدأ الشرح
            </button>
          </div>
        )}
      </div>

      {/* 3D lab: beside the board on wide screens, a panel above the question bar on phones */}
      {activeSummon && (
        <div className="relative mx-3 mb-[104px] h-[40dvh] shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-[#0d1b1e] shadow-[0_10px_30px_rgba(0,0,0,0.18)] lg:mx-0 lg:me-4 lg:mt-20 lg:mb-[112px] lg:h-auto lg:w-[44%]">
          <LazyCircuitLab
            key={`${activeSummon.stepId}-${activeSummon.summon.mode}`}
            initialMode={activeSummon.summon.mode}
            highlight={activeSummon.summon.highlight_parts}
            animateCurrent={activeSummon.summon.animate_current}
            controls={activeSummon.summon.interactive_controls}
          />
        </div>
      )}

      {/* Player pill, beside the sound and account buttons (top left) */}
      {started && (
        <div className="absolute top-4 left-[7.5rem] z-40 flex items-center gap-0.5 rounded-full border border-black/10 bg-white/90 p-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur" dir="rtl">
          <button type="button" className={iconBtn} aria-label="الخطوة السابقة" disabled={index === 0} onClick={() => void start(index - 1)}>
            <SkipForward className="size-4" />
          </button>
          {status === "playing" || status === "loading" ? (
            <button type="button" className={iconBtn} aria-label="إيقاف مؤقت" onClick={pause} disabled={status === "loading"}>
              <Pause className="size-4 fill-current" />
            </button>
          ) : status === "paused" ? (
            <button type="button" className={iconBtn} aria-label="كمّل" onClick={resume}>
              <Play className="size-4 fill-current" />
            </button>
          ) : (
            <button type="button" className={iconBtn} aria-label="أعد الشرح" onClick={() => void start(0)}>
              <RotateCcw className="size-4" />
            </button>
          )}
          <button type="button" className={iconBtn} aria-label="الخطوة التالية" disabled={index + 1 >= steps.length} onClick={() => void start(index + 1)}>
            <SkipBack className="size-4" />
          </button>
          <span className="px-2 text-sm font-semibold tabular-nums text-[#55555c]">
            {Math.min(index + 1, steps.length)} / {steps.length}
          </span>
        </div>
      )}

      {/* Spoken sentence as text, for watching without sound */}
      {showCaption && (
        <p
          className="pointer-events-none absolute inset-x-0 bottom-[100px] z-20 mx-auto w-fit max-w-[min(48rem,calc(100%-2rem))] rounded-2xl bg-black/75 px-4 py-2 text-center text-[15px] leading-7 text-white backdrop-blur"
          aria-live="polite"
        >
          {step.say}
        </p>
      )}

      {step?.checkpoint && (
        <CheckpointModal key={`${step.id}#${runId}`} checkpoint={step.checkpoint} open={status === "checkpoint"} onContinue={() => advance()} />
      )}
    </div>
  )
}
