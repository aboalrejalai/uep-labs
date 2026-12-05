"use client"

import * as React from "react"
import { getStroke } from "perfect-freehand"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { HIGHLIGHT, type Ink, type InkTool, type Picture, type Point, type Stroke } from "./ink"

/** perfect-freehand outline points → an SVG path. */
function toPath(points: Point[], size: number, highlighter: boolean) {
  const outline = getStroke(points, {
    size,
    thinning: highlighter ? 0 : 0.55,
    smoothing: 0.6,
    streamline: 0.45,
    simulatePressure: points.every((p) => p[2] === 0.5),
    last: true,
  })
  if (!outline.length) return ""
  const d = outline.reduce<(string | number)[]>(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length]
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
      return acc
    },
    ["M", ...outline[0], "Q"]
  )
  return `${d.join(" ")} Z`
}

const ERASE_RADIUS = 16

/**
 * The student's layer over the board. With the pen or highlighter it draws; with the
 * eraser it removes whole strokes it touches; pictures can be dragged, resized and removed.
 * With no tool, it lets clicks through to the board.
 */
export function InkLayer({ ink, tool, color, className }: { ink: Ink; tool: InkTool; color: string; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [live, setLive] = React.useState<Stroke | null>(null)

  const at = (e: React.PointerEvent): Point => {
    const r = ref.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top, e.pointerType === "pen" ? e.pressure : 0.5]
  }

  const eraseAt = ([x, y]: Point) => {
    const hit = ink.items
      .filter((it): it is Stroke => it.kind === "stroke")
      .filter((s) => s.points.some(([px, py]) => Math.hypot(px - x, py - y) < ERASE_RADIUS + s.size / 2))
      .map((s) => s.id)
    if (hit.length) ink.remove(hit)
  }

  function onPointerDown(e: React.PointerEvent) {
    if (tool === "none") return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = at(e)
    if (tool === "eraser") return eraseAt(p)
    const highlighter = tool === "highlighter"
    setLive({ kind: "stroke", id: "live", tool, color: highlighter ? HIGHLIGHT : color, size: highlighter ? 22 : 5, points: [p] })
  }

  function onPointerMove(e: React.PointerEvent) {
    if (tool === "eraser" && e.buttons) return eraseAt(at(e))
    if (live) setLive({ ...live, points: [...live.points, at(e)] })
  }

  function onPointerUp() {
    if (live && live.points.length > 1) {
      const { kind, tool: t, color: c, size, points } = live
      ink.add({ kind, tool: t, color: c, size, points })
    }
    setLive(null)
  }

  const strokes = ink.items.filter((it): it is Stroke => it.kind === "stroke")
  const pictures = ink.items.filter((it) => it.kind === "picture")

  return (
    <div
      ref={ref}
      className={cn("absolute inset-0 z-10", tool === "none" ? "pointer-events-none" : "touch-none", tool === "eraser" && "cursor-cell", (tool === "pen" || tool === "highlighter") && "cursor-crosshair", className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {pictures.map((pic) => (
        <PictureItem key={pic.id} pic={pic} onChange={(patch) => ink.update(pic.id, patch)} onRemove={() => ink.remove([pic.id])} />
      ))}
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
        {[...strokes, ...(live ? [live] : [])].map((s) => (
          <path key={s.id} d={toPath(s.points, s.size, s.tool === "highlighter")} fill={s.color} fillOpacity={s.tool === "highlighter" ? 0.45 : 1} style={s.tool === "highlighter" ? { mixBlendMode: "multiply" } : undefined} />
        ))}
      </svg>
    </div>
  )
}

type Box = { x: number; y: number; w: number; h: number }

/** A picture the student added: drag to move, the purple dot to resize, X to remove. */
function PictureItem({ pic, onChange, onRemove }: { pic: Picture; onChange: (box: Box) => void; onRemove: () => void }) {
  const [box, setBox] = React.useState<Box | null>(null)
  const [drag, setDrag] = React.useState<{ mode: "move" | "resize"; sx: number; sy: number } | null>(null)
  const pos = box ?? pic

  const start = (mode: "move" | "resize") => (e: React.PointerEvent) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ mode, sx: e.clientX, sy: e.clientY })
  }
  const move = (e: React.PointerEvent) => {
    if (!drag) return
    const dx = e.clientX - drag.sx
    const dy = e.clientY - drag.sy
    if (drag.mode === "move") setBox({ x: pic.x + dx, y: pic.y + dy, w: pic.w, h: pic.h })
    else {
      const w = Math.max(80, pic.w + dx)
      setBox({ x: pic.x, y: pic.y, w, h: (w * pic.h) / pic.w })
    }
  }
  const end = () => {
    if (box) onChange(box)
    setDrag(null)
    setBox(null)
  }

  return (
    <div
      className="group pointer-events-auto absolute cursor-move touch-none rounded-lg border-[3px] border-[#1d1d1f] bg-white shadow-[4px_5px_0_rgba(0,0,0,0.85)]"
      style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h }}
      onPointerDown={start("move")}
      onPointerMove={move}
      onPointerUp={end}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the student's own picture (data URL) */}
      <img src={pic.src} alt="صورة أضفتها" draggable={false} className="size-full rounded-[5px] object-cover" />
      <button
        type="button"
        aria-label="احذف الصورة"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        className="absolute -top-3 -right-3 flex size-7 items-center justify-center rounded-full bg-[#1d1d1f] text-white opacity-0 shadow transition group-hover:opacity-100"
      >
        <X className="size-4" />
      </button>
      <span
        aria-hidden
        onPointerDown={start("resize")}
        onPointerMove={move}
        onPointerUp={end}
        className="absolute -right-2 -bottom-2 size-5 cursor-nwse-resize rounded-full border-2 border-white bg-[#7c5cff] opacity-0 shadow transition group-hover:opacity-100"
      />
    </div>
  )
}
