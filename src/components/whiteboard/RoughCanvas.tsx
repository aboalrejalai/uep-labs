"use client"

import * as React from "react"
import rough from "roughjs"

// Hand-drawn strokes (the Excalidraw look) around or under a board item, drawn as SVG paths
// whose stroke is revealed over `durationMs`. The shape is seeded by `seed`, so it stays the
// same on every render.

export type RoughShape = "frame" | "underline" | "ellipse" | "connector"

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
  strokeWidth?: number
  roughness?: number
  className?: string
}

const generator = rough.generator()

export function RoughCanvas({
  shape,
  width,
  height,
  color,
  seed,
  delayMs = 0,
  durationMs = 600,
  animate = true,
  fill,
  strokeWidth = 2,
  roughness = 1.4,
  className,
}: Props) {
  const paths = React.useMemo(() => {
    const options = { seed, roughness, bowing: 1.2, stroke: color, strokeWidth, fill, fillStyle: "solid" as const }
    const m = 4
    if (shape === "connector") {
      // A vertical line down the middle with a small arrow head at the bottom.
      const x = width / 2
      return [
        ...generator.toPaths(generator.line(x, 2, x, height - 3, options)),
        ...generator.toPaths(generator.linearPath([[x - 6, height - 11], [x, height - 3], [x + 6, height - 11]], options)),
      ]
    }
    const drawable =
      shape === "frame"
        ? generator.rectangle(m, m, width - m * 2, height - m * 2, options)
        : shape === "ellipse"
          ? generator.ellipse(width / 2, height / 2, width - m * 2, height - m * 2, options)
          : generator.line(width - m, height - 6, m, height - 4, options)
    return generator.toPaths(drawable)
  }, [shape, width, height, color, seed, fill, strokeWidth, roughness])

  return (
    <svg
      aria-hidden
      className={className ?? "pointer-events-none absolute inset-0 overflow-visible"}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      {paths.map((p, i) => {
        // A fill path fades in with the outline; an outline path is drawn like a pen stroke.
        const isFill = Boolean(p.fill && p.fill !== "none")
        return (
          <path
            key={i}
            d={p.d}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            fill={p.fill ?? "none"}
            strokeLinecap="round"
            pathLength={isFill ? undefined : 1}
            className={animate ? (isFill ? "anim-fade" : "anim-draw") : undefined}
            style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` } : undefined}
          />
        )
      })}
    </svg>
  )
}
