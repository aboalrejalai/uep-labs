"use client"

import * as React from "react"
import Link from "next/link"
import { Atom, Captions, Presentation, User, Volume2, VolumeX, X } from "lucide-react"
import type { GradeLevel, Lesson } from "@/lib/schema"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PenIcon } from "@/components/whiteboard/Pen"
import { Composer, type Ask } from "./Composer"
import { LessonView } from "./LessonView"
import { usePrefs } from "./usePrefs"
import { InkLayer } from "./InkLayer"
import { PEN_COLORS, readPicture, useInk, type InkTool } from "./ink"
import { Toolbar } from "./Toolbar"
import { AiMenu } from "./AiMenu"
import { addToHistory } from "@/lib/history"
import { QuizPanel } from "@/components/whiteboard/QuizPanel"
import { paperClass } from "./paper"
import { cn } from "@/lib/utils"

const STAGES: { value: GradeLevel; label: string }[] = [
  { value: "primary", label: "ابتدائي" },
  { value: "intermediate", label: "متوسط" },
  { value: "secondary", label: "ثانوي" },
]

const PHASES = ["نقرأ سؤالك…", "نرتّب السبورة…", "نسجّل صوت الشرح…"]

const roundBtn =
  "flex size-11 items-center justify-center rounded-full border border-black/10 bg-white/90 text-[#1d1d1f] shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur transition hover:bg-white"

/**
 * The board as its own full-screen app, laid out like the reference app: it covers the
 * sidebar and header, the X (top right) goes back to them, sound and the account menu sit at
 * the top left, and the question bar is always at the bottom. Questions are asked from here.
 */
export function BoardApp({ initialLesson, initialId }: { initialLesson?: Lesson; initialId?: string }) {
  const [prefs, setPrefs] = usePrefs()
  const [current, setCurrent] = React.useState<{ id: string; lesson: Lesson; autoStart: boolean } | null>(
    initialLesson && initialId ? { id: initialId, lesson: initialLesson, autoStart: false } : null
  )
  const [busy, setBusy] = React.useState(false)
  const [phase, setPhase] = React.useState(0)
  const [error, setError] = React.useState<string | null>(null)
  const [tool, setTool] = React.useState<InkTool>("none")
  const [penColor, setPenColor] = React.useState<string>(PEN_COLORS[1])
  // The student's pen keeps one layer per board page (page 0 keeps the lesson's own key).
  const [page, setPage] = React.useState(0)
  const ink = useInk(current ? (page ? `${current.id}#p${page}` : current.id) : "blank")
  const [quizOpen, setQuizOpen] = React.useState(false)
  const questions = React.useMemo(() => current?.lesson.steps.flatMap((s) => (s.checkpoint ? [s.checkpoint] : [])) ?? [], [current])

  // A picture the student adds lands in the middle of what they are looking at.
  async function addPicture(file: File) {
    try {
      const pic = await readPicture(file)
      const scroller = document.querySelector<HTMLElement>("[data-board-scroll]")
      const view = { top: scroller?.scrollTop ?? 0, width: scroller?.clientWidth ?? window.innerWidth, height: scroller?.clientHeight ?? window.innerHeight }
      const w = Math.min(320, pic.w, view.width - 120)
      const h = (w * pic.h) / pic.w
      ink.add({ kind: "picture", src: pic.src, w, h, x: (view.width - w) / 2, y: view.top + Math.max(90, (view.height - h) / 2 - 60) })
      setTool("none")
    } catch {
      setError("ما قدرنا نقرأ الصورة. جرّب صورة ثانية.")
    }
  }

  const layer = <InkLayer ink={ink} tool={tool} color={penColor} />

  React.useEffect(() => {
    if (!busy) return
    const id = window.setInterval(() => setPhase((p) => Math.min(p + 1, PHASES.length - 1)), 2600)
    return () => window.clearInterval(id)
  }, [busy])

  React.useEffect(() => {
    if (!error) return
    const id = window.setTimeout(() => setError(null), 6000)
    return () => window.clearTimeout(id)
  }, [error])

  async function ask(a: Ask) {
    setBusy(true)
    setPhase(0)
    setError(null)
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...a, stage: prefs.stage, settings: prefs.ai }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.lesson) throw new Error(data.error ?? "حدث خطأ. حاول مرة ثانية.")
      setCurrent({ id: data.id, lesson: data.lesson, autoStart: true })
      setQuizOpen(false)
      addToHistory({ id: data.id, title: data.lesson.title, question: a.question.trim() })
      if (data.voice_warning) setError(data.voice_warning)
      window.history.replaceState(null, "", `/session/${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ. حاول مرة ثانية.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="board-surface fixed inset-0 z-50 overflow-hidden text-[#1d1d1f]" dir="rtl">
      {current ? (
        <LessonView
          key={current.id}
          lesson={current.lesson}
          autoStart={current.autoStart}
          muted={prefs.muted}
          captions={prefs.captions}
          hold={busy}
          paperClassName={paperClass(prefs.paper)}
          onPage={setPage}
        >
          {layer}
        </LessonView>
      ) : (
        <div data-board-scroll className={cn("absolute inset-0", paperClass(prefs.paper))}>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pb-28">
            {!busy && !ink.items.length && (
              <p className="font-board max-w-xl text-center text-[32px] leading-[1.4] text-[#1d1d1f] md:text-[44px]">
                اسألني عن أي شيء وسأشرحه على السبورة
              </p>
            )}
          </div>
          {layer}
        </div>
      )}

      <Toolbar
        tool={tool}
        color={penColor}
        canUndo={ink.items.length > 0}
        onTool={setTool}
        onColor={setPenColor}
        onPicture={(f) => void addPicture(f)}
        onUndo={ink.undo}
        onClear={ink.clear}
        paper={prefs.paper}
        onPaper={(paper) => setPrefs({ paper })}
        quizCount={questions.length}
        quizOpen={quizOpen}
        onQuiz={() => setQuizOpen((v) => !v)}
      />

      {quizOpen && questions.length > 0 && <QuizPanel key={`quiz:${current?.id}`} questions={questions} onClose={() => setQuizOpen(false)} />}

      {busy && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#ffffff]/85 pb-28 backdrop-blur-[2px]" role="status">
          <PenIcon className="pen-bob size-14" />
          <p className="font-board text-2xl">{PHASES[phase]}</p>
        </div>
      )}

      {/* Top right: close the board and bring back the sidebar and header */}
      <Link href="/" aria-label="إغلاق السبورة" className={`${roundBtn} absolute top-4 right-4 z-40`}>
        <X className="size-5" />
      </Link>

      {/* Top left: sound and the account menu */}
      <div className="absolute top-4 left-4 z-40 flex items-center gap-2" dir="ltr">
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger aria-label="الحساب والإعدادات" className={roundBtn}>
            <User className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>الإعدادات</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">المرحلة الدراسية</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={prefs.stage} onValueChange={(v) => setPrefs({ stage: v as GradeLevel })}>
              {STAGES.map((s) => (
                <DropdownMenuRadioItem key={s.value} value={s.value}>
                  {s.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <AiMenu ai={prefs.ai} onChange={(ai) => setPrefs({ ai })} />
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={!prefs.muted} onCheckedChange={(on) => setPrefs({ muted: !on })}>
              <Volume2 /> صوت الشرح
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={prefs.captions} onCheckedChange={(on) => setPrefs({ captions: Boolean(on) })}>
              <Captions /> نص الشرح على الشاشة
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/session/demo">
                <Presentation /> درس تجريبي: الدوائر
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/session/money">
                <Presentation /> درس تجريبي: سيكولوجية المال
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/labs">
                <Atom /> المعامل الافتراضية
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          type="button"
          className={roundBtn}
          aria-label={prefs.muted ? "شغّل الصوت" : "اكتم الصوت"}
          aria-pressed={prefs.muted}
          onClick={() => setPrefs({ muted: !prefs.muted })}
        >
          {prefs.muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
      </div>

      {/* Bottom: the question bar, always there */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="pointer-events-auto max-w-xl rounded-2xl bg-red-600 px-4 py-2 text-center text-sm text-white shadow-lg">
            {error}
          </p>
        )}
        <Composer busy={busy} onAsk={(a) => void ask(a)} onError={setError} />
      </div>
    </div>
  )
}
