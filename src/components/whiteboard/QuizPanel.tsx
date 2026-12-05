"use client"

import * as React from "react"
import { CircleCheck, CircleX, GraduationCap, RotateCcw, X } from "lucide-react"
import type { Checkpoint } from "@/lib/schema"
import { cn } from "@/lib/utils"

/**
 * «اختبرني»: the lesson's questions, one at a time, in a card on the board. It opens only
 * when the student asks for it, never stops the lesson, and closes with X.
 */
export function QuizPanel({ questions, onClose }: { questions: Checkpoint[]; onClose: () => void }) {
  const [at, setAt] = React.useState(0)
  const [picked, setPicked] = React.useState<number | null>(null)
  const [score, setScore] = React.useState(0)

  const done = at >= questions.length
  const q = questions[at]
  const answered = picked !== null

  const pick = (i: number) => {
    if (answered) return
    setPicked(i)
    if (i === q.correct_index) setScore((s) => s + 1)
  }
  const next = () => {
    setPicked(null)
    setAt((a) => a + 1)
  }
  const again = () => {
    setPicked(null)
    setAt(0)
    setScore(0)
  }

  return (
    <div
      className="absolute top-20 left-4 z-40 w-[min(380px,calc(100%-6rem))] rounded-2xl border border-black/10 bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,0.16)]"
      dir="rtl"
      role="dialog"
      aria-label="اختبرني"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-full bg-[#037272]/10 text-[#037272]">
          <GraduationCap className="size-[18px]" />
        </span>
        <p className="flex-1 font-bold">اختبرني</p>
        {!done && (
          <span className="text-xs text-[#55555c]">
            {at + 1} من {questions.length}
          </span>
        )}
        <button type="button" onClick={onClose} aria-label="أغلق الأسئلة" className="flex size-8 items-center justify-center rounded-full hover:bg-black/5">
          <X className="size-4" />
        </button>
      </div>

      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="font-board text-4xl text-[#037272]">
            {score} / {questions.length}
          </p>
          <p className="text-sm text-[#55555c]">{score === questions.length ? "ممتاز! فهمت الدرس كامل." : "راجع الخطوات اللي أخطأت فيها وجرّب مرة ثانية."}</p>
          <button type="button" onClick={again} className="flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-sm font-semibold text-white">
            <RotateCcw className="size-4" /> من جديد
          </button>
        </div>
      ) : (
        <>
          <p className="mb-3 leading-7 font-semibold">{q.question}</p>
          <div className="flex flex-col gap-2" role="radiogroup">
            {q.options.map((option, i) => {
              const isRight = i === q.correct_index
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={picked === i}
                  disabled={answered}
                  onClick={() => pick(i)}
                  className={cn(
                    "flex items-center justify-between rounded-[10px] border px-3.5 py-2.5 text-start text-sm transition-colors",
                    !answered && "hover:border-[#037272] hover:bg-[#037272]/5",
                    answered && isRight && "border-green-600 bg-green-50 text-green-800",
                    answered && picked === i && !isRight && "border-red-500 bg-red-50 text-red-800"
                  )}
                >
                  <span>{option}</span>
                  {answered && isRight && <CircleCheck className="size-5" />}
                  {answered && picked === i && !isRight && <CircleX className="size-5" />}
                </button>
              )
            })}
          </div>
          {answered && (
            <>
              <p className="mt-3 rounded-[10px] bg-[#f4f4f5] px-3.5 py-2.5 text-sm leading-6">
                <strong>{picked === q.correct_index ? "صح! " : "مو هذي. "}</strong>
                {q.explanation}
              </p>
              <button type="button" onClick={next} className="mt-3 w-full rounded-full bg-[#037272] py-2.5 text-sm font-semibold text-white hover:bg-[#025e5e]">
                {at + 1 < questions.length ? "السؤال التالي" : "النتيجة"}
              </button>
            </>
          )}
        </>
      )}
    </div>
  )
}
