"use client"

import * as React from "react"
import rough from "roughjs"
import type { BoardAction } from "@/lib/schema"
import { INK } from "./ink"

type GraphAction = Extract<BoardAction, { type: "graph" }>
type Curve = GraphAction["curve"]

// The graph template: hand-drawn axes, a standard curve and (optionally) the area under part
// of it shaded in yellow. Shapes are fixed SVG templates; the model only picks the curve.

/** Each curve maps x in [0, 1] to y in [0, 1] (0 at the x-axis). */
export const CURVES: Record<Curve, (x: number) => number> = {
  linear: (x) => 0.1 + 0.78 * x,
  quadratic: (x) => 0.06 + 0.86 * x * x,
  cubic: (x) => 0.5 + 0.44 * Math.pow(2 * x - 1, 3),
  exponential: (x) => 0.05 + (0.87 * (Math.exp(3 * x) - 1)) / (Math.exp(3) - 1),
  sine: (x) => 0.5 + 0.36 * Math.sin(2 * Math.PI * x),
  inverse: (x) => Math.min(0.92, 0.07 / (x + 0.02) + 0.05),
  decreasing: (x) => 0.06 + 0.84 * Math.pow(1 - x, 1.6),
}

const generator = rough.generator()
const SHADE_FROM = 0.3
const SHADE_TO = 0.75

export function GraphSketch({
  action,
  width,
  height,
  seed,
  delayMs,
  durationMs,
  animate,
}: {
  action: GraphAction
  width: number
  height: number
  seed: number
  delayMs: number
  durationMs: number
  animate: boolean
}) {
  const m = { l: 30, r: 26, t: 22, b: 30 }
  const pw = width - m.l - m.r
  const ph = height - m.t - m.b
  const px = (x: number) => m.l + x * pw
  const py = (y: number) => m.t + (1 - y) * ph

  const { axes, curve, shade } = React.useMemo(() => {
    const f = CURVES[action.curve]
    const pts: [number, number][] = Array.from({ length: 41 }, (_, i) => [px(i / 40), py(f(i / 40))])
    const base = { seed, roughness: 1.1, bowing: 1, stroke: INK.main, strokeWidth: 2.2 }
    const axes = [
      generator.line(px(0), py(0), px(1) + 14, py(0), base),
      generator.line(px(0), py(0), px(0), py(1) - 12, base),
      generator.linearPath([[px(1) + 6, py(0) - 6], [px(1) + 14, py(0)], [px(1) + 6, py(0) + 6]], base),
      generator.linearPath([[px(0) - 6, py(1) - 4], [px(0), py(1) - 12], [px(0) + 6, py(1) - 4]], base),
    ].flatMap((d) => generator.toPaths(d))
    const curve = generator.toPaths(generator.curve(pts, { ...base, stroke: INK.purple, strokeWidth: 3, roughness: 0.8 }))
    const area: [number, number][] = [
      [px(SHADE_FROM), py(0)],
      ...Array.from({ length: 16 }, (_, i): [number, number] => {
        const x = SHADE_FROM + ((SHADE_TO - SHADE_FROM) * i) / 15
        return [px(x), py(f(x))]
      }),
      [px(SHADE_TO), py(0)],
    ]
    const shade = generator.toPaths(
      generator.polygon(area, { seed, roughness: 0.9, stroke: "none", fill: INK.yellow, fillStyle: "hachure", hachureGap: 5, fillWeight: 2.2, hachureAngle: -41 })
    )
    return { axes, curve, shade }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- px/py depend only on width/height
  }, [action.curve, width, height, seed])

  const t = (from: number, to: number) =>
    animate ? { animationDelay: `${delayMs + durationMs * from}ms`, animationDuration: `${durationMs * (to - from)}ms` } : undefined

  return (
    <div dir="ltr">
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-label={action.caption ?? "رسم بياني"} className="overflow-visible">
      {action.shade_area &&
        shade.map((p, i) => (
          <path key={`s${i}`} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" className={animate ? "anim-fade" : undefined} style={t(0.7, 0.95)} />
        ))}
      {axes.map((p, i) => (
        <path key={`a${i}`} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" strokeLinecap="round" pathLength={1} className={animate ? "anim-draw" : undefined} style={t(0, 0.3)} />
      ))}
      {curve.map((p, i) => (
        <path key={`c${i}`} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill="none" strokeLinecap="round" pathLength={1} className={animate ? "anim-draw" : undefined} style={t(0.3, 0.7)} />
      ))}
      {action.x_label && (
        <text x={px(1) + 10} y={py(0) + 24} textAnchor="end" className="font-board anim-fade" fontSize={16} fill={INK.soft} style={t(0.25, 0.35)}>
          {action.x_label}
        </text>
      )}
      {action.y_label && (
        <text x={px(0) + 12} y={py(1) - 2} textAnchor="start" className="font-board anim-fade" fontSize={16} fill={INK.soft} style={t(0.25, 0.35)}>
          {action.y_label}
        </text>
      )}
    </svg>
    </div>
  )
}
