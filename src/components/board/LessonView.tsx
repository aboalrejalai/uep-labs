"use client"

import * as React from "react"
import { Play } from "lucide-react"
import type { Lesson } from "@/lib/schema"
import { layoutLesson } from "@/lib/layoutEngine"
import { cn } from "@/lib/utils"
import { BoardItem } from "@/components/whiteboard/BoardItem"
import { scheduleStep } from "@/components/whiteboard/timing"
import { LazyCircuitLab } from "@/components/labs3d/LazyCircuitLab"
import { LabFrame } from "@/components/labs/LabFrame"
import { getLab } from "@/lib/labs/catalog"
import { useLessonPlayer } from "./useLessonPlayer"

/**
 * A lesson on the full-screen board: the writing in a centred column that scrolls with the
 * pen, and each lab drawn on the board itself under the step that opens it. The older 3D
 * circuit lab (summon_3d) still opens beside the board. Questions wait in «اختبرني».
 */
export function LessonView({
  lesson,
  autoStart,
  muted,
  captions,
  hold,
  paperClassName,
  children,
}: {
  lesson: Lesson
  autoStart: boolean
  muted: boolean
  captions: boolean
  /** Pause the lesson (a new question is being prepared). */
  hold: boolean
  /** The board's paper (lined, dotted…), drawn on the scrolling board. */
  paperClassName?: string
  /** The student's own layer (pen, pictures), drawn over the lesson and scrolling with it. */
  children?: React.ReactNode
}) {
  const player = useLessonPlayer(lesson, muted)
  const { steps, step, index, status, runId, durationMs, start, pause } = player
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
    // A lab opened by this step comes into view once the step's writing has started.
    const lab = layout?.labs.find((l) => l.stepIndex === index)
    if (lab) {
      const at = Math.min(durationMs * 0.5, (slots[slots.length - 1]?.startMs ?? 0) + 800)
      timers.push(window.setTimeout(() => scroller.scrollTo({ top: Math.max(0, lab.box.y - 90), behavior: "smooth" }), at))
    }
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run per step run, not per render
  }, [runId, status === "playing"])

  // The older 3D circuit lab, beside the board: the latest step so far that summons it.
  let activeLab: { summon: NonNullable<(typeof steps)[number]["summon_3d"]>; stepId: string } | null = null
  if (status !== "ready")
    for (let i = index; i >= 0 && !activeLab; i--) {
      const s = steps[i]
      if (s.summon_3d) activeLab = { summon: s.summon_3d, stepId: s.id }
    }

  const started = status !== "ready"
  const showCaption = started && (captions || muted) && step

  return (
    <div className="absolute inset-0 flex flex-col lg:flex-row">
      {/* Board */}
      <div ref={scrollRef} data-board-scroll className={cn("relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain", paperClassName)}>
        <div ref={boardRef} className={cn("relative mr-16", status === "paused" && "board-paused")} style={{ height: layout?.height ?? "100%" }}>
          {children}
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
          {started &&
            layout?.labs.map((placed) => {
              const lab = getLab(placed.labId)
              if (!lab || placed.stepIndex > index || (placed.stepIndex === index && status === "loading")) return null
              return (
                <div
                  key={placed.key}
                  className="lab-enter absolute z-20 overflow-hidden rounded-2xl border-[3px] border-[#1d1d1f] bg-white shadow-[5px_6px_0_rgba(0,0,0,0.85)]"
                  style={{ right: placed.box.x, top: placed.box.y, width: placed.box.w, height: placed.box.h }}
                >
                  <LabFrame lab={lab} header />
                </div>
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

      {/* The older 3D lab: beside the board on wide screens, a panel above the question bar on phones */}
      {activeLab && (
        <div className="relative mx-3 mb-[104px] h-[42dvh] shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.18)] lg:mx-0 lg:me-4 lg:mt-20 lg:mb-[112px] lg:h-auto lg:w-[46%]">
          <LazyCircuitLab
            key={`${activeLab.stepId}-${activeLab.summon.mode}`}
            initialMode={activeLab.summon.mode}
            highlight={activeLab.summon.highlight_parts}
            animateCurrent={activeLab.summon.animate_current}
            controls={activeLab.summon.interactive_controls}
          />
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

    </div>
  )
}
