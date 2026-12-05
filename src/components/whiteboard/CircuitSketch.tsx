"use client"

import * as React from "react"
import rough from "roughjs"
import type { BoardAction } from "@/lib/schema"
import { INK } from "./ink"

type CircuitAction = Extract<BoardAction, { type: "circuit" }>

// The circuit template: a battery and 1 to 3 bulbs or resistors, in series or in parallel,
// drawn by hand in a 420x250 frame and scaled to the board. The model only names the
// arrangement; this file owns every coordinate. After the wires are drawn, current (small
// dots) flows round each closed path; a component taken out (`open`) breaks its path, so in
// series everything stops and in parallel only that branch goes dark.

const W = 420
const H = 250
const L = 60 // left wire, where the battery sits
const R = 370
const T = 50
const B = 200
const MID = (T + B) / 2
const generator = rough.generator()

type Seg = { d: string; fill?: string; stroke: string; strokeWidth: number }
type Part = { x: number; y: number; vertical: boolean; open: boolean; label?: string }

/** Centre of each component and whether it runs vertically. */
export function circuitParts(action: Pick<CircuitAction, "arrangement" | "count" | "open" | "labels">): Part[] {
  return Array.from({ length: action.count }, (_, i) => {
    const open = action.open === i + 1
    const label = action.labels?.[i]
    if (action.arrangement === "series") return { x: L + ((R - L) * (i + 1)) / (action.count + 1), y: T, vertical: false, open, label }
    const x = action.count === 1 ? R : 170 + ((R - 170) * i) / (action.count - 1)
    return { x, y: MID, vertical: true, open, label }
  })
}

/** The closed loops current flows round, one per lit path. Empty when the circuit is open. */
export function currentPaths(action: Pick<CircuitAction, "arrangement" | "count" | "open">): string[] {
  const parts = circuitParts(action)
  if (action.arrangement === "series") return parts.some((p) => p.open) ? [] : [`M ${L} ${B} L ${L} ${T} L ${R} ${T} L ${R} ${B} Z`]
  return parts.filter((p) => !p.open).map((p) => `M ${L} ${B} L ${L} ${T} L ${p.x} ${T} L ${p.x} ${B} Z`)
}

export function CircuitSketch({
  action,
  width,
  seed,
  delayMs,
  durationMs,
  animate,
}: {
  action: CircuitAction
  width: number
  seed: number
  delayMs: number
  durationMs: number
  animate: boolean
}) {
  const parts = React.useMemo(() => circuitParts(action), [action])
  const loops = React.useMemo(() => currentPaths(action), [action])
  const lit = (p: Part) => !p.open && (action.arrangement === "parallel" || loops.length > 0)

  const strokes = React.useMemo(() => {
    const o = (extra: object = {}) => ({ seed, roughness: 1.1, bowing: 0.8, stroke: INK.main, strokeWidth: 2.6, ...extra })
    const out: Seg[] = []
    const add = (d: ReturnType<typeof generator.line>) => out.push(...generator.toPaths(d))
    const gap = 26 // half the length a component takes out of its wire

    // Battery on the left wire: a long (+) and a short (-) plate across it.
    add(generator.line(L, T, L, MID - 10, o()))
    add(generator.line(L, MID + 10, L, B, o()))
    add(generator.line(L - 24, MID - 10, L + 24, MID - 10, o({ strokeWidth: 3.4 })))
    add(generator.line(L - 12, MID + 10, L + 12, MID + 10, o({ strokeWidth: 5 })))

    if (action.arrangement === "series") {
      // Top wire broken by each component, then the right and bottom wires.
      let x = L
      for (const p of parts) {
        add(generator.line(x, T, p.x - gap, T, o()))
        x = p.x + gap
      }
      add(generator.line(x, T, R, T, o()))
      add(generator.line(R, T, R, B, o()))
      add(generator.line(R, B, L, B, o()))
    } else {
      const last = parts[parts.length - 1].x
      add(generator.line(L, T, last, T, o()))
      add(generator.line(L, B, last, B, o()))
      for (const p of parts) {
        add(generator.line(p.x, T, p.x, MID - gap, o()))
        add(generator.line(p.x, MID + gap, p.x, B, o()))
      }
    }

    for (const p of parts) {
      if (p.open) {
        // A component taken out: two loose wire ends and a cross.
        add(generator.line(p.x - 7, p.y - 7, p.x + 7, p.y + 7, o({ stroke: INK.red })))
        add(generator.line(p.x + 7, p.y - 7, p.x - 7, p.y + 7, o({ stroke: INK.red })))
        continue
      }
      if (action.component === "bulb") {
        add(generator.circle(p.x, p.y, 44, o({ fill: lit(p) ? INK.yellow : "#f4f4f5", fillStyle: "solid" })))
        add(generator.line(p.x - 15, p.y - 15, p.x + 15, p.y + 15, o({ strokeWidth: 2 })))
        add(generator.line(p.x + 15, p.y - 15, p.x - 15, p.y + 15, o({ strokeWidth: 2 })))
        // The leads from the wire to the bulb.
        if (p.vertical) {
          add(generator.line(p.x, p.y - gap, p.x, p.y - 22, o()))
          add(generator.line(p.x, p.y + 22, p.x, p.y + gap, o()))
        } else {
          add(generator.line(p.x - gap, p.y, p.x - 22, p.y, o()))
          add(generator.line(p.x + 22, p.y, p.x + gap, p.y, o()))
        }
      } else {
        // Resistor: a zigzag along the wire.
        const pts: [number, number][] = []
        for (let k = 0; k <= 8; k++) {
          const along = -gap + (2 * gap * k) / 8
          const across = k === 0 || k === 8 ? 0 : k % 2 ? 10 : -10
          pts.push(p.vertical ? [p.x + across, p.y + along] : [p.x + along, p.y + across])
        }
        add(generator.linearPath(pts, o()))
      }
    }
    return out
  }, [action, parts, seed, loops.length]) // eslint-disable-line react-hooks/exhaustive-deps -- lit() reads parts and loops

  const height = Math.round((width * H) / W)
  const drawMs = Math.round(durationMs * 0.7)
  const each = strokes.length ? drawMs / strokes.length : 0
  const flowFrom = (delayMs + drawMs) / 1000
  // The + sign and the labels appear once the wires are drawn.
  const after = animate ? { className: "anim-fade", style: { animationDelay: `${delayMs + drawMs}ms`, animationDuration: "400ms" } } : {}

  return (
    <svg aria-label={action.caption ?? "دائرة كهربائية"} role="img" width={width} height={height} viewBox={`0 0 ${W} ${H}`} className="overflow-visible">
      {/* Glow behind the lit bulbs, faded in after the drawing */}
      {action.component === "bulb" &&
        parts.filter(lit).map((p, i) => (
          <circle key={`g${i}`} cx={p.x} cy={p.y} r={34} fill={INK.yellow} opacity={0.35} className={animate ? "anim-fade" : undefined} style={animate ? { animationDelay: `${delayMs + drawMs}ms`, animationDuration: "500ms" } : undefined} />
        ))}
      {strokes.map((p, i) => {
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
            style={animate ? { animationDelay: `${Math.round(delayMs + i * each)}ms`, animationDuration: `${Math.max(120, Math.round(each * 1.6))}ms` } : undefined}
          />
        )
      })}
      <text x={L - 30} y={MID - 16} fontSize={20} fontWeight={800} fill={INK.red} textAnchor="middle" {...after}>
        +
      </text>
      {parts.map((p, i) =>
        p.label ? (
          <text key={`l${i}`} x={p.vertical ? p.x + 34 : p.x} y={p.vertical ? p.y + 6 : p.y - 32} fontSize={16} fontWeight={700} fill={INK.purple} textAnchor={p.vertical ? "start" : "middle"} direction="ltr" {...after}>
            {p.label}
          </text>
        ) : null
      )}
      {/* Current: dots running round each closed loop once the wires are drawn */}
      {loops.map((d, li) =>
        Array.from({ length: 6 }, (_, k) => (
          <circle key={`e${li}-${k}`} r={4.5} fill={INK.blue} opacity={0}>
            <set attributeName="opacity" to="0.9" begin={`${(animate ? flowFrom : 0) + k * 0.6}s`} fill="freeze" />
            <animateMotion dur="3.6s" repeatCount="indefinite" path={d} begin={`${(animate ? flowFrom : 0) + k * 0.6}s`} />
          </circle>
        ))
      )}
    </svg>
  )
}
