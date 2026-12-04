"use client"

import * as React from "react"
import { Eraser, GraduationCap, Grid3x3, Highlighter, ImagePlus, MousePointer2, Pencil, Trash2, Undo2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { PEN_COLORS, type InkTool } from "./ink"
import { PAPERS, paperClass, type Paper } from "./paper"

const btn = "flex size-10 items-center justify-center rounded-full text-[#1d1d1f] transition hover:bg-black/5 disabled:opacity-30"

/**
 * The student's tools, down the right side of the board: draw, highlight, erase, add a
 * picture, the board's paper, and «اختبرني» when the lesson has questions.
 */
export function Toolbar({
  tool,
  color,
  canUndo,
  onTool,
  onColor,
  onPicture,
  onUndo,
  onClear,
  paper,
  onPaper,
  quizCount = 0,
  quizOpen = false,
  onQuiz,
}: {
  tool: InkTool
  color: string
  canUndo: boolean
  onTool: (t: InkTool) => void
  onColor: (c: string) => void
  onPicture: (file: File) => void
  onUndo: () => void
  onClear: () => void
  paper: Paper
  onPaper: (p: Paper) => void
  /** Number of questions in the lesson; the «اختبرني» button shows when there are any. */
  quizCount?: number
  quizOpen?: boolean
  onQuiz?: () => void
}) {
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [papers, setPapers] = React.useState(false)
  const tools: { id: InkTool; label: string; icon: React.ReactNode }[] = [
    { id: "none", label: "مؤشر", icon: <MousePointer2 className="size-[18px]" /> },
    { id: "pen", label: "قلم", icon: <Pencil className="size-[18px]" /> },
    { id: "highlighter", label: "قلم تظليل", icon: <Highlighter className="size-[18px]" /> },
    { id: "eraser", label: "ممحاة", icon: <Eraser className="size-[18px]" /> },
  ]

  return (
    <div className="absolute top-1/2 right-4 z-40 flex -translate-y-1/2 items-center gap-2" dir="ltr">
      {papers && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-black/10 bg-white/95 p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur" dir="rtl">
          {PAPERS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={paper === p.id}
              onClick={() => {
                onPaper(p.id)
                setPapers(false)
              }}
              className={cn("flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-black/5", paper === p.id && "bg-black/5 font-semibold")}
            >
              <span className={cn("size-7 rounded-md border border-black/15 bg-[#fbf8f1] [background-size:10px_10px]", paperClass(p.id))} />
              {p.label}
            </button>
          ))}
        </div>
      )}
      {tool === "pen" && (
        <div className="flex flex-col gap-1.5 rounded-full border border-black/10 bg-white/95 p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`لون ${c}`}
              aria-pressed={color === c}
              onClick={() => onColor(c)}
              className={cn("size-6 rounded-full ring-offset-2 transition", color === c && "ring-2 ring-[#1d1d1f]")}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
      <div className="flex flex-col items-center gap-0.5 rounded-full border border-black/10 bg-white/95 p-1 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            title={t.label}
            aria-label={t.label}
            aria-pressed={tool === t.id}
            onClick={() => onTool(t.id)}
            className={cn(btn, tool === t.id && "bg-[#1d1d1f] text-white hover:bg-[#1d1d1f]")}
          >
            {t.icon}
          </button>
        ))}
        <span className="my-0.5 h-px w-6 bg-black/10" />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ""
            if (f) onPicture(f)
          }}
        />
        <button type="button" title="أضف صورة" aria-label="أضف صورة" className={btn} onClick={() => fileRef.current?.click()}>
          <ImagePlus className="size-[18px]" />
        </button>
        <button type="button" title="خلفية السبورة" aria-label="خلفية السبورة" aria-expanded={papers} className={cn(btn, papers && "bg-black/5")} onClick={() => setPapers((v) => !v)}>
          <Grid3x3 className="size-[18px]" />
        </button>
        <button type="button" title="تراجع" aria-label="تراجع" className={btn} disabled={!canUndo} onClick={onUndo}>
          <Undo2 className="size-[18px]" />
        </button>
        <button type="button" title="امسح ما كتبته" aria-label="امسح ما كتبته" className={btn} disabled={!canUndo} onClick={onClear}>
          <Trash2 className="size-[18px]" />
        </button>
        {quizCount > 0 && onQuiz && (
          <>
            <span className="my-0.5 h-px w-6 bg-black/10" />
            <button
              type="button"
              title="اختبرني"
              aria-label={`اختبرني (${quizCount} أسئلة)`}
              aria-pressed={quizOpen}
              onClick={onQuiz}
              className={cn(btn, "text-[#037272]", quizOpen && "bg-[#037272] text-white hover:bg-[#037272]")}
            >
              <GraduationCap className="size-[18px]" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
