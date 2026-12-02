"use client"

import { cn } from "@/lib/utils"
import { PenTrack } from "./Pen"

// Arabic text that writes itself from right to left over `durationMs`, in the board's bold
// font, with the pen following it. A clip mask moves across whole words, so connected
// letters never break. The pen sits outside the mask so it stays visible.
export function ArabicRevealText({
  text,
  delayMs = 0,
  durationMs = 1000,
  animate = true,
  pen = true,
  className,
}: {
  text: string
  delayMs?: number
  durationMs?: number
  animate?: boolean
  pen?: boolean
  className?: string
}) {
  return (
    <span className={cn("font-board relative block w-fit max-w-full", className)}>
      <span
        className={cn("block", animate && "anim-reveal-rtl")}
        style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` } : undefined}
      >
        {text}
      </span>
      {animate && pen && <PenTrack delayMs={delayMs} durationMs={durationMs} />}
    </span>
  )
}
