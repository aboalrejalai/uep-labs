import { describe, expect, test } from "bun:test"
import fixture from "./fixtures/series-parallel.json"
import { layoutLesson, overlaps } from "./layoutEngine"
import { LAYOUT_PATTERNS, type Lesson } from "./schema"

const base = fixture as unknown as Lesson

// A crowded lesson: many long items, so overflow and overlap would show.
const crowded: Lesson = {
  ...base,
  steps: Array.from({ length: 8 }, (_, i) => ({
    id: `s${i}`,
    say: "جملة",
    board_actions: [
      { type: "heading" as const, text: `عنوان طويل نسبياً للخطوة رقم ${i} في الدرس` },
      { type: "text" as const, text: "نص شرح طويل يمتد على أكثر من سطر حتى نتأكد أن المحرك يحسب الارتفاع بشكل صحيح ولا يتداخل" },
      { type: "note" as const, text: "ملاحظة مهمة للطالب في هذه الخطوة", tone: "warning" as const },
      { type: "icon" as const, name: "battery" as const, label: "بطارية" },
    ],
  })),
}

describe("layout engine", () => {
  for (const pattern of LAYOUT_PATTERNS) {
    for (const width of [375, 768, 1280]) {
      for (const [name, lesson] of [["sample", base], ["crowded", crowded]] as const) {
        test(`${pattern} at ${width}px (${name}): no overlap, all inside the board`, () => {
          const layout = layoutLesson({ ...lesson, layout_pattern: pattern }, width)
          const placed = [...layout.items, ...layout.labs]
          expect(placed.length).toBeGreaterThan(0)
          for (const { box: b, page } of placed) {
            expect(b.x).toBeGreaterThanOrEqual(0)
            expect(b.y).toBeGreaterThanOrEqual(0)
            expect(b.x + b.w).toBeLessThanOrEqual(width)
            expect(b.y + b.h).toBeLessThanOrEqual(layout.pages[page])
            expect(b.w).toBeGreaterThan(0)
          }
          // Items on the same page never overlap.
          for (let i = 0; i < placed.length; i++)
            for (let j = i + 1; j < placed.length; j++)
              if (placed[i].page === placed[j].page) expect(overlaps(placed[i].box, placed[j].box)).toBe(false)
        })
      }
    }
  }

  test("comparison_split uses two columns on a wide board", () => {
    const layout = layoutLesson({ ...crowded, layout_pattern: "comparison_split" }, 1280)
    // Items are centred in their column, so count the column centres.
    const centres = new Set(layout.items.filter((i) => i.action.type !== "heading").map((i) => Math.round(i.box.x + i.box.w / 2)))
    expect(centres.size).toBe(2)
  })

  test("a chain of bubbles and boxes gets connector lines, other items do not", () => {
    const chain: Lesson = {
      ...base,
      layout_pattern: "flow_vertical",
      steps: [
        {
          id: "s1",
          say: "جملة",
          board_actions: [
            { type: "heading", text: "عنوان" },
            { type: "bubble", text: "سبب" },
            { type: "box", text: "نتيجة", sub: "شرح قصير" },
            { type: "graph", curve: "linear", shade_area: true, caption: "رسم" },
          ],
        },
      ],
    }
    const [heading, bubble, box, graph] = layoutLesson(chain, 1280).items
    expect([heading.connectorAbove, bubble.connectorAbove, graph.connectorAbove]).toEqual([0, 0, 0])
    expect(box.connectorAbove).toBeGreaterThan(0)
    // The connector fits in the gap between the bubble and the box.
    expect(box.box.y - box.connectorAbove).toBeGreaterThanOrEqual(bubble.box.y + bubble.box.h)
  })

  test("items keep lesson order from top to bottom in one column, page by page", () => {
    const layout = layoutLesson({ ...base, layout_pattern: "flow_vertical" }, 375)
    for (let p = 0; p < layout.pages.length; p++) {
      const ys = layout.items.filter((i) => i.page === p).map((i) => i.box.y)
      expect([...ys].sort((a, b) => a - b)).toEqual(ys)
    }
  })
})

describe("labs on the board", () => {
  test("a step with open_lab gets a full-width lab block under its writing", () => {
    const layout = layoutLesson(base, 1280)
    const labSteps = base.steps.flatMap((s, i) => (s.open_lab ? [i] : []))
    expect(layout.labs.map((l) => l.stepIndex)).toEqual(labSteps)
    for (const lab of layout.labs) {
      const above = layout.items.filter((i) => i.stepIndex <= lab.stepIndex && i.page === lab.page)
      for (const item of above) expect(item.box.y + item.box.h).toBeLessThanOrEqual(lab.box.y)
      expect(lab.box.h).toBeGreaterThan(400)
    }
  })
})

describe("board pages", () => {
  test("each heading after the first starts a new page, and steps know their page", () => {
    const layout = layoutLesson(crowded, 1280)
    expect(layout.pages.length).toBe(crowded.steps.length)
    expect(layout.stepPage).toEqual(crowded.steps.map((_, i) => i))
    for (const item of layout.items) expect(item.page).toBe(item.stepIndex)
  })
  test("a lesson with one heading stays on one page", () => {
    const one = { ...crowded, steps: crowded.steps.map((s, i) => ({ ...s, board_actions: i ? s.board_actions?.slice(1) : s.board_actions })) }
    expect(layoutLesson(one, 1280).pages.length).toBe(1)
  })
})
