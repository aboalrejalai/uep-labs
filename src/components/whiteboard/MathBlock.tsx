"use client"

import * as React from "react"
import katex from "katex"
import { cn } from "@/lib/utils"

// A formula rendered by KaTeX and written left to right, as formulas are.
export function MathBlock({
  latex,
  delayMs = 0,
  durationMs = 1000,
  animate = true,
  className,
}: {
  latex: string
  delayMs?: number
  durationMs?: number
  animate?: boolean
  className?: string
}) {
  const html = React.useMemo(
    () => katex.renderToString(latex, { throwOnError: false, displayMode: true, output: "html" }),
    [latex]
  )
  return (
    <div
      dir="ltr"
      className={cn("text-xl [&_.katex-display]:m-0", animate && "anim-reveal-ltr", className)}
      style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` } : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
