"use client"

import * as React from "react"
import { CircleCheck, CircleX, Lightbulb } from "lucide-react"
import type { Checkpoint } from "@/lib/schema"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// "Predict before you try": the lesson waits on this question, and the explanation
// stays hidden until the student picks an answer.
export function CheckpointModal({
  checkpoint,
  open,
  onContinue,
}: {
  checkpoint: Checkpoint
  open: boolean
  onContinue: (correct: boolean) => void
}) {
  // The parent remounts this modal per step (key), so the answer starts empty each time.
  const [picked, setPicked] = React.useState<number | null>(null)

  const answered = picked !== null
  const correct = picked === checkpoint.correct_index

  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} dir="rtl" className="sm:max-w-md" onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="text-start">
          <DialogTitle className="flex items-center gap-2">
            <Lightbulb className="size-5 text-primary" />
            توقّع قبل أن تجرّب
          </DialogTitle>
          <DialogDescription className="text-base text-foreground">{checkpoint.question}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2" role="radiogroup">
          {checkpoint.options.map((option, i) => {
            const isRight = i === checkpoint.correct_index
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={picked === i}
                disabled={answered}
                onClick={() => setPicked(i)}
                className={cn(
                  "flex items-center justify-between rounded-[10px] border px-4 py-3 text-start transition-colors",
                  !answered && "hover:border-primary hover:bg-primary/5",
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
          <p className="rounded-[10px] bg-muted px-4 py-3 text-sm leading-6">
            <strong>{correct ? "إجابة صحيحة! " : "ليست هذه. "}</strong>
            {checkpoint.explanation}
          </p>
        )}
        <DialogFooter>
          <Button disabled={!answered} onClick={() => onContinue(correct)}>
            كمّل الشرح
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
