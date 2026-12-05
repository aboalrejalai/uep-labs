"use client"

import * as React from "react"
import { LayoutGrid, Play, X } from "lucide-react"
import type { Lesson } from "@/lib/schema"
import { layoutLesson, type BoardLayout } from "@/lib/layoutEngine"
import { cn } from "@/lib/utils"
import { BoardItem } from "@/components/whiteboard/BoardItem"
import { scheduleStep } from "@/components/whiteboard/timing"
import { LazyCircuitLab } from "@/components/labs3d/LazyCircuitLab"
import { LabFrame } from "@/components/labs/LabFrame"
import { getLab } from "@/lib/labs/catalog"
import { useLessonPlayer } from "./useLessonPlayer"

/**
 * A lesson on the full-screen board: the writing in a centred column that scrolls with the
 * pen, and each lab drawn on the board itself under the step that opens it. Each section
 * (a heading after the first) is a new page, like a teacher wiping the board; the dots at
 * the top go back to earlier pages, and at the end the whole board shows as a map. The
 * older 3D circuit lab (summon_3d) still opens beside the board. Questions wait in «اختبرني».
 */
export function LessonView({
  lesson,
  autoStart,
  muted,
  captions,
  hold,
  paperClassName,
  onPage,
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
  /** The page on show, so the student's pen keeps a layer per page. */
  onPage?: (page: number) => void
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
  const [viewPage, setViewPage] = React.useState(0)
  const [overview, setOverview] = React.useState(false)
  const stepPage = layout?.stepPage[index] ?? 0
  const pageCount = layout?.pages.length ?? 1

  // Each new step shows the page it writes on.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the lesson to its page
    setViewPage(stepPage)
    setOverview(false)
  }, [stepPage, runId])

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
    onPage?.(viewPage)
  }, [viewPage, onPage])

  // At the end of a lesson with several pages, the whole board shows as a map, unless the
  // last page has a lab the student may still be using.
  const lastPageHasLab = Boolean(layout?.labs.some((l) => l.page === pageCount - 1))
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one switch when the lesson ends
    if (status === "ended" && pageCount > 1 && !lastPageHasLab) setOverview(true)
  }, [status, pageCount, lastPageHasLab])
  const currentItems = React.useMemo(() => layout?.items.filter((it) => it.stepIndex === index) ?? [], [layout, index])
  const slots = scheduleStep(durationMs, currentItems.length)
  // A lab opened by this step arrives once the step's writing is done.
  const lastSlot = slots[slots.length - 1]
  const labAt = Math.round(Math.min(durationMs * 0.6, lastSlot ? lastSlot.startMs + lastSlot.durationMs : 0))

  // Follow the pen: bring each item into view as its slot starts.
  React.useEffect(() => {
    if (status !== "playing" || !scrollRef.current || viewPage !== stepPage) return
    const scroller = scrollRef.current
    const timers = currentItems.map((item, i) =>
      window.setTimeout(() => {
        const bottomRoom = 170 // the question bar covers the bottom of the board
        const target = item.box.y + item.box.h - scroller.clientHeight + bottomRoom
        if (target > scroller.scrollTop || item.box.y < scroller.scrollTop + 60)
          scroller.scrollTo({ top: Math.max(0, Math.min(target, item.box.y - 70)), behavior: "smooth" })
      }, slots[i]?.startMs ?? 0)
    )
    // A lab opened by this step comes into view when it arrives.
    const lab = layout?.labs.find((l) => l.stepIndex === index)
    if (lab) timers.push(window.setTimeout(() => scroller.scrollTo({ top: Math.max(0, lab.box.y - 90), behavior: "smooth" }), labAt))
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run per step run, not per render
  }, [runId, status === "playing", viewPage])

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
        <div ref={boardRef} className={cn("relative mr-16", status === "paused" && "board-paused")} style={{ height: layout?.pages[viewPage] ?? "100%" }}>
          {children}
          <div key={viewPage} className="page-enter absolute inset-0">
          {started &&
            layout?.items.map((item) => {
              if (item.page !== viewPage || item.stepIndex > index) return null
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
              if (!lab || placed.page !== viewPage || placed.stepIndex > index || (placed.stepIndex === index && status === "loading")) return null
              return (
                <div
                  key={placed.key}
                  className="lab-enter absolute z-20 overflow-hidden rounded-2xl border-[3px] border-[#1d1d1f] bg-white shadow-[5px_6px_0_rgba(0,0,0,0.85)]"
                  style={{
                    right: placed.box.x,
                    top: placed.box.y,
                    width: placed.box.w,
                    height: placed.box.h,
                    // It loads hidden while the step is written, then slides in.
                    animationDelay: placed.stepIndex === index && status !== "ended" ? `${labAt}ms` : "0ms",
                  }}
                >
                  <LabFrame lab={lab} header />
                </div>
              )
            })}
          </div>
        </div>

        {status === "ready" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 pr-20 pl-6 pb-32 text-center md:px-6">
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

      {/* Pages: one dot per page so far, and the whole board as a map */}
      {started && layout && pageCount > 1 && (
        <div className="absolute top-[68px] left-1/2 z-30 flex -translate-x-1/2 md:top-4 items-center gap-1 rounded-full border border-black/10 bg-white/95 p-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur">
          {layout.pages.map((_, p) => {
            const reached = layout.stepPage.slice(0, index + 1).includes(p)
            return (
              <button
                key={p}
                type="button"
                disabled={!reached}
                onClick={() => {
                  setOverview(false)
                  setViewPage(p)
                }}
                aria-label={`الصفحة ${p + 1}`}
                aria-current={!overview && viewPage === p}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-sm font-bold transition disabled:opacity-30",
                  !overview && viewPage === p ? "bg-[#1d1d1f] text-white" : "hover:bg-black/5"
                )}
              >
                {(p + 1).toLocaleString("ar-SA")}
              </button>
            )
          })}
          <span className="mx-0.5 h-5 w-px bg-black/10" />
          <button
            type="button"
            onClick={() => setOverview((v) => !v)}
            aria-label="السبورة كاملة"
            title="السبورة كاملة"
            aria-pressed={overview}
            className={cn("flex size-8 items-center justify-center rounded-full transition", overview ? "bg-[#037272] text-white" : "hover:bg-black/5")}
          >
            <LayoutGrid className="size-4" />
          </button>
        </div>
      )}

      {overview && layout && (
        <BoardMap
          layout={layout}
          reachedStep={index}
          onPick={(p) => {
            setOverview(false)
            setViewPage(p)
          }}
          onClose={() => setOverview(false)}
        />
      )}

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

/** The whole board at a glance: every page so far, small, side by side. A click opens one. */
function BoardMap({ layout, reachedStep, onPick, onClose }: { layout: BoardLayout; reachedStep: number; onPick: (page: number) => void; onClose: () => void }) {
  const pages = layout.pages.map((h, p) => ({ h, p })).filter(({ p }) => layout.stepPage.slice(0, reachedStep + 1).includes(p))
  const thumbW = Math.min(420, (layout.width - 120) / Math.min(pages.length, 3))
  const scale = thumbW / layout.width
  return (
    <div className="page-enter absolute inset-0 z-30 overflow-y-auto bg-white/97 px-6 pt-20 pb-36 backdrop-blur" dir="rtl">
      <div className="mx-auto mb-6 flex max-w-5xl items-center gap-3">
        <p className="font-board flex-1 text-3xl">السبورة كاملة</p>
        <button type="button" onClick={onClose} aria-label="أغلق" className="flex size-10 items-center justify-center rounded-full border border-black/10 hover:bg-black/5">
          <X className="size-5" />
        </button>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-6">
        {pages.map(({ h, p }) => (
          <button
            key={p}
            type="button"
            onClick={() => onPick(p)}
            className="group relative overflow-hidden rounded-2xl border-[3px] border-[#1d1d1f] bg-white text-start shadow-[5px_6px_0_rgba(0,0,0,0.85)] transition hover:-translate-y-1"
            style={{ width: thumbW, height: Math.min(h, layout.width * 0.9) * scale }}
          >
            <span className="absolute top-2 left-2 z-10 flex size-7 items-center justify-center rounded-full bg-[#1d1d1f] text-xs font-bold text-white">{(p + 1).toLocaleString("ar-SA")}</span>
            <div className="pointer-events-none absolute top-0 right-0 origin-top-right" style={{ width: layout.width, height: h, transform: `scale(${scale})` }}>
              {layout.items
                .filter((it) => it.page === p && it.stepIndex <= reachedStep)
                .map((it) => (
                  <BoardItem key={it.key} item={it} timing={{ delayMs: 0, durationMs: 0, animate: false }} />
                ))}
              {layout.labs
                .filter((l) => l.page === p && l.stepIndex <= reachedStep)
                .map((l) => (
                  <div
                    key={l.key}
                    className="absolute flex items-center justify-center rounded-2xl border-[3px] border-[#1d1d1f] bg-[#f4f4f5] text-5xl font-bold"
                    style={{ right: l.box.x, top: l.box.y, width: l.box.w, height: l.box.h }}
                  >
                    {getLab(l.labId)?.title}
                  </div>
                ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
