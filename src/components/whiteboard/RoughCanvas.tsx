"use client"

import * as React from "react"
import rough from "roughjs"

// Hand-drawn strokes (the Excalidraw look) around or under a board item, drawn as SVG paths
// whose stroke is revealed over `durationMs`. The shape is seeded by `seed`, so it stays the
// same on every render.

export type RoughShape = "frame" | "underline" | "ellipse"

type Props = {
  shape: RoughShape
  width: number
  height: number
  color: string
  seed: number
  delayMs?: number
  durationMs?: number
  animate?: boolean
  fill?: string
  className?: string
}

const generator = rough.generator()

export function RoughCanvas({ shape, width, height, color, seed, delayMs = 0, durationMs = 600, animate = true, fill, className }: Props) {
  const paths = React.useMemo(() => {
    const options = { seed, roughness: 1.4, bowing: 1.2, stroke: color, strokeWidth: 2, fill, fillStyle: "solid" as const }
    const m = 4
    const drawable =
      shape === "frame"
        ? generator.rectangle(m, m, width - m * 2, height - m * 2, options)
        : shape === "ellipse"
          ? generator.ellipse(width / 2, height / 2, width - m * 2, height - m * 2, options)
          : generator.line(width - m, height - 6, m, height - 4, options)
    return generator.toPaths(drawable)
  }, [shape, width, height, color, seed, fill])

  return (
    <svg
      aria-hidden
      className={className ?? "pointer-events-none absolute inset-0 overflow-visible"}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          fill={p.fill ?? "none"}
          fillOpacity={p.fill && p.fill !== "none" ? 1 : undefined}
          strokeLinecap="round"
          pathLength={1}
          className={animate ? "anim-draw" : undefined}
          style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` } : undefined}
        />
      ))}
    </svg>
  )
}
