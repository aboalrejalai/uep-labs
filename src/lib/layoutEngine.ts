import type { BoardAction, LayoutPattern, Lesson } from "./schema"

// The layout engine places every board action. The model never sends coordinates:
// it picks a layout_pattern, and this file turns the lesson's actions into boxes.
//
// Coordinates are pixels inside the board. `x` is measured from the board's RIGHT edge
// (the start edge in Arabic), so the board renders each box with `right: x; top: y`.
// Content sits in a centred column (like a teacher writing down the middle of the board),
// grows downwards, and the board scrolls to follow the pen. Every heading after the first
// starts a new page, the way a teacher wipes the board for a new section: `y` is measured
// from the top of the item's page.

export type Box = { x: number; y: number; w: number; h: number }
export type PlacedAction = {
  key: string
  stepIndex: number
  actionIndex: number
  action: BoardAction
  box: Box
  /** Height of the connector line drawn above this item (joins it to the bubble/box above). */
  connectorAbove: number
  /** The board page the item is on (0 = first). */
  page: number
}
/** A lab drawn on the board itself, below the writing of the step that opens it. */
export type PlacedLab = { key: string; stepIndex: number; labId: string; box: Box; page: number }
export type BoardLayout = {
  width: number
  /** Height of the tallest page. */
  height: number
  items: PlacedAction[]
  labs: PlacedLab[]
  /** Height of each page. */
  pages: number[]
  /** The page each step writes on. */
  stepPage: number[]
}

/** Height of a lab block at width `w`: the simulation (PhET's 1024x618 screen), its title bar. */
export const labHeight = (w: number) => Math.round(w * 0.6) + 56

export const BOARD_PADDING = 24
export const TOP_SPACE = 76 // room for the floating buttons at the top of the board
// On a phone the page numbers sit under those buttons (LessonView), so the board starts lower.
const PHONE_WIDTH = 700
const PHONE_TOP_SPACE = 124
export const BOTTOM_SPACE = 150 // room for the question bar at the bottom
export const GAP = 22
const CONNECTOR = 44
const MAX_COLUMN = 860

// Upper estimates of one character's width for each kind of text (bold system font).
const CHAR = { heading: 20, text: 13, note: 12, box: 14, bubble: 14 }

function lines(text: string, width: number, charWidth: number) {
  const perLine = Math.max(6, Math.floor(width / charWidth))
  return Math.max(1, Math.ceil(text.length / perLine))
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

/** Width an action wants inside a column of `col` pixels. */
export function widthOf(action: BoardAction, col: number): number {
  switch (action.type) {
    case "heading":
    case "formula":
      return col
    case "text":
      return Math.min(col, 640)
    case "note":
    case "badge_pair":
      return Math.min(col, 560)
    case "bubble":
      return clamp(action.text.length * CHAR.bubble + 90, Math.min(col, 190), Math.min(col, 360))
    case "box":
      return clamp(Math.max(action.text.length, (action.sub?.length ?? 0) * 0.8) * CHAR.box + 70, Math.min(col, 190), Math.min(col, 400))
    case "graph":
      return Math.min(col, 440)
    case "icon":
      return Math.min(col, 150)
    case "list":
      return Math.min(col, 520)
    case "image":
      return Math.min(col, { book_cover: 220, photo: 380, diagram: 460, clipart: 170 }[action.kind])
    case "circuit":
      return Math.min(col, 460)
  }
}

/** Height an action needs at width `w`. Generous on purpose so content never spills. */
export function measure(action: BoardAction, w: number): number {
  switch (action.type) {
    case "heading":
      return 30 + lines(action.text, w - 20, CHAR.heading) * 50
    case "text":
      return 12 + lines(action.text, w - 16, CHAR.text) * 36
    case "badge_pair": {
      // Same pill widths as BoardItem: the two pills stack when they do not fit on one line.
      const [a, b] = action.items.map((t) => Math.min(w, Math.max(160, t.length * 14 + 64)))
      return a + b + 12 > w ? 2 * 56 + 12 : 62
    }
    case "formula":
      return /\\frac|\\sum|\\int/.test(action.latex) ? 96 : 70
    case "note":
      return 32 + lines(action.text, w - 40, CHAR.note) * 34
    case "icon":
      return action.label ? 140 : 104
    case "bubble":
      return 44 + lines(action.text, w - 70, CHAR.bubble) * 32
    case "box":
      return 36 + lines(action.text, w - 40, CHAR.box) * 32 + (action.sub ? lines(action.sub, w - 40, 11) * 26 : 0)
    case "graph":
      return Math.round(w * 0.62) + (action.caption ? 44 : 8)
    case "list":
      return 12 + action.items.reduce((sum, item) => sum + lines(item, w - 56, CHAR.text) * 34 + 10, 0)
    case "image":
      if (action.kind === "clipart") return Math.round(w * 0.8) + (action.caption ? 40 : 6)
      return Math.round(w * { book_cover: 1.5, photo: 0.66, diagram: 0.75 }[action.kind]) + (action.caption ? 40 : 10)
    case "circuit":
      return Math.round((w * 250) / 420) + (action.caption ? 40 : 8)
  }
}

const joinable = (a: BoardAction | undefined) => a?.type === "bubble" || a?.type === "box"

function columnsFor(pattern: LayoutPattern, inner: number) {
  if (inner < 560) return 1
  if (pattern === "comparison_split") return 2
  if (pattern === "concept_cards") return inner >= 840 ? 3 : 2
  return 1
}

/**
 * Place all actions of a lesson, in order, for a board of `width` pixels.
 * A heading spans the column and starts a new row. Other actions go to the shortest
 * column (the first column is the rightmost one) and are centred in it. A bubble or box
 * that follows another bubble or box in the same column gets a connector line above it.
 */
export function layoutLesson(lesson: Pick<Lesson, "layout_pattern" | "steps">, width: number): BoardLayout {
  const labs: PlacedLab[] = []
  const pages: number[] = []
  const stepPage: number[] = []
  let page = 0
  let pageHasContent = false
  const inner = Math.max(240, Math.min(MAX_COLUMN, width - BOARD_PADDING * 2))
  const left = Math.max(BOARD_PADDING, (width - inner) / 2)
  const cols = columnsFor(lesson.layout_pattern, inner)
  const colGap = 28
  const colWidth = (inner - colGap * (cols - 1)) / cols
  const pageTop: number = width < PHONE_WIDTH ? PHONE_TOP_SPACE : TOP_SPACE
  const colTops = Array.from({ length: cols }, () => pageTop)
  const lastInCol: (BoardAction | undefined)[] = Array.from({ length: cols })
  const items: PlacedAction[] = []

  const closePage = () => {
    pages[page] = Math.max(...colTops) + BOTTOM_SPACE
  }

  lesson.steps.forEach((step, stepIndex) => {
    if (step.board_actions?.[0]?.type === "heading" && pageHasContent) {
      closePage()
      page++
      colTops.fill(pageTop)
      lastInCol.fill(undefined)
      pageHasContent = false
    }
    stepPage[stepIndex] = page
    step.board_actions?.forEach((action, actionIndex) => {
      const key = `${step.id}:${actionIndex}`
      pageHasContent = true
      if (action.type === "heading") {
        const top = Math.max(...colTops)
        const h = measure(action, inner)
        items.push({ key, stepIndex, actionIndex, action, box: { x: left, y: top, w: inner, h }, connectorAbove: 0, page })
        colTops.fill(top + h + GAP)
        lastInCol.fill(action)
        return
      }
      let col = 0
      for (let c = 1; c < cols; c++) if (colTops[c] < colTops[col]) col = c
      const w = widthOf(action, colWidth)
      const h = measure(action, w)
      const connectorAbove = joinable(action) && joinable(lastInCol[col]) ? CONNECTOR : 0
      const y = colTops[col] + (connectorAbove ? connectorAbove - GAP : 0)
      const x = left + col * (colWidth + colGap) + (colWidth - w) / 2
      items.push({ key, stepIndex, actionIndex, action, box: { x, y, w, h }, connectorAbove, page })
      colTops[col] = y + h + GAP
      lastInCol[col] = action
    })
    // A step that opens a lab puts it on the board, the full column wide, under its writing.
    if (step.open_lab) {
      const top = Math.max(...colTops)
      const h = labHeight(inner)
      labs.push({ key: `${step.id}:lab`, stepIndex, labId: step.open_lab.lab_id, box: { x: left, y: top, w: inner, h }, page })
      pageHasContent = true
      colTops.fill(top + h + GAP)
      lastInCol.fill(undefined)
    }
  })

  closePage()
  return { width, height: Math.max(...pages), items, labs, pages, stepPage }
}

export function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}
