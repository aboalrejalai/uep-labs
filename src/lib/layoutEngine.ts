import type { BoardAction, LayoutPattern, Lesson } from "./schema"

// The layout engine places every board action. The model never sends coordinates:
// it picks a layout_pattern, and this file turns the lesson's actions into boxes.
//
// Coordinates are pixels inside the board. `x` is measured from the board's RIGHT edge
// (the start edge in Arabic), so the board renders each box with `right: x; top: y`.
// The board grows downwards and scrolls; nothing is ever placed outside its width.

export type Box = { x: number; y: number; w: number; h: number }
export type PlacedAction = { key: string; stepIndex: number; actionIndex: number; action: BoardAction; box: Box }
export type BoardLayout = { width: number; height: number; items: PlacedAction[] }

export const BOARD_PADDING = 24
export const GAP = 16
const LINE_HEIGHT = 34
const AVG_CHAR_WIDTH = 13 // Arabic handwriting at ~22px, a safe upper estimate

function textLines(text: string, width: number) {
  const perLine = Math.max(8, Math.floor((width - 24) / AVG_CHAR_WIDTH))
  return Math.max(1, Math.ceil(text.length / perLine))
}

/** Height a board action needs at a given width. Generous on purpose so content never spills. */
export function measure(action: BoardAction, width: number): number {
  switch (action.type) {
    case "heading":
      return 22 + Math.max(1, Math.ceil((action.text.length * 15) / Math.max(200, width - 24))) * 46
    case "text":
      return 16 + textLines(action.text, width) * LINE_HEIGHT
    case "badge_pair": {
      const total = action.items.reduce((sum, t) => sum + Math.max(150, t.length * 13 + 56), 12)
      return total > width ? 2 * 48 + 12 : 56
    }
    case "formula":
      return /\\frac/.test(action.latex) ? 92 : 68
    case "note":
      return 28 + textLines(action.text, width - 32) * LINE_HEIGHT
    case "icon":
      return action.label ? 132 : 100
  }
}

/** Whether an action takes the whole board width, whatever the pattern. */
function isFullWidth(action: BoardAction) {
  return action.type === "heading"
}

function columnsFor(pattern: LayoutPattern, width: number) {
  if (width < 560) return 1
  if (pattern === "comparison_split") return 2
  if (pattern === "concept_cards") return width >= 1000 ? 3 : 2
  return 1
}

/**
 * Place all actions of a lesson, in order, for a board of `width` pixels.
 * Each action goes into the column that is currently shortest (the first column is the
 * rightmost one), and a heading spans all columns and starts a new row.
 */
export function layoutLesson(lesson: Pick<Lesson, "layout_pattern" | "steps">, width: number): BoardLayout {
  const inner = Math.max(240, width - BOARD_PADDING * 2)
  const cols = columnsFor(lesson.layout_pattern, width)
  const colWidth = (inner - GAP * (cols - 1)) / cols
  const colTops = Array.from({ length: cols }, () => BOARD_PADDING)
  const items: PlacedAction[] = []

  lesson.steps.forEach((step, stepIndex) => {
    step.board_actions?.forEach((action, actionIndex) => {
      const key = `${step.id}:${actionIndex}`
      if (isFullWidth(action)) {
        const top = Math.max(...colTops)
        const h = measure(action, inner)
        items.push({ key, stepIndex, actionIndex, action, box: { x: BOARD_PADDING, y: top, w: inner, h } })
        colTops.fill(top + h + GAP)
        return
      }
      let col = 0
      for (let c = 1; c < cols; c++) if (colTops[c] < colTops[col]) col = c
      const w = action.type === "icon" ? Math.min(colWidth, 160) : colWidth
      const h = measure(action, w)
      const x = BOARD_PADDING + col * (colWidth + GAP)
      items.push({ key, stepIndex, actionIndex, action, box: { x, y: colTops[col], w, h } })
      colTops[col] += h + GAP
    })
  })

  return { width, height: Math.max(...colTops) + BOARD_PADDING - GAP, items }
}

export function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}
