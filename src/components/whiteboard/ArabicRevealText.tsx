"use client"

import { cn } from "@/lib/utils"

// Arabic text that writes itself from right to left over `durationMs`, in a handwriting font.
// v1 of the reveal: a clip mask moves across whole words, so connected letters never break.
export function ArabicRevealText({
  text,
  delayMs = 0,
  durationMs = 1000,
  animate = true,
  className,
}: {
  text: string
  delayMs?: number
  durationMs?: number
  animate?: boolean
  className?: string
}) {
  return (
    <span
      className={cn("font-hand block", animate && "anim-reveal-rtl", className)}
      style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` } : undefined}
    >
      {text}
    </span>
  )
}
