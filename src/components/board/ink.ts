"use client"

import * as React from "react"

// The student's own layer on the board: pen and highlighter strokes, and pictures they add.
// Kept per lesson in localStorage, so notes stay when the lesson is opened again.

export type InkTool = "none" | "pen" | "highlighter" | "eraser"
export type Point = [number, number, number] // x, y, pressure
export type Stroke = { kind: "stroke"; id: string; tool: "pen" | "highlighter"; color: string; size: number; points: Point[] }
export type Picture = { kind: "picture"; id: string; src: string; x: number; y: number; w: number; h: number }
export type InkItem = Stroke | Picture

export const PEN_COLORS = ["#1d1d1f", "#7c5cff", "#e5484d", "#2f6fe4", "#1f9d55"] as const
export const HIGHLIGHT = "#ffd84d"

const uid = () => Math.random().toString(36).slice(2, 10)

export function useInk(storageKey: string) {
  const key = `uep_ink_${storageKey}`
  const [items, setItems] = React.useState<InkItem[]>([])

  React.useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- load this lesson's saved notes after hydration
      setItems(JSON.parse(localStorage.getItem(key) ?? "[]"))
    } catch {
      setItems([])
    }
  }, [key])

  const commit = React.useCallback(
    (next: InkItem[] | ((prev: InkItem[]) => InkItem[])) =>
      setItems((prev) => {
        const value = typeof next === "function" ? next(prev) : next
        try {
          localStorage.setItem(key, JSON.stringify(value))
        } catch {
          // Storage full (large pictures): the notes still work for this visit.
        }
        return value
      }),
    [key]
  )

  return {
    items,
    add: (item: Omit<Stroke, "id"> | Omit<Picture, "id">) => commit((p) => [...p, { ...item, id: uid() } as InkItem]),
    update: (id: string, patch: Partial<Picture>) => commit((p) => p.map((it) => (it.id === id && it.kind === "picture" ? { ...it, ...patch } : it))),
    remove: (ids: string[]) => commit((p) => p.filter((it) => !ids.includes(it.id))),
    undo: () => commit((p) => p.slice(0, -1)),
    clear: () => commit([]),
  }
}

export type Ink = ReturnType<typeof useInk>

/** Read a picked image, scaled down to at most `max` pixels on its long side, as a JPEG data URL. */
export function readPicture(file: File, max = 900): Promise<{ src: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = h
      canvas.getContext("2d")!.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      resolve({ src: canvas.toDataURL("image/jpeg", 0.85), w, h })
    }
    img.onerror = () => reject(new Error("bad image"))
    img.src = url
  })
}
