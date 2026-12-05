import { describe, expect, test } from "bun:test"
import fixture from "./fixtures/series-parallel.json"
import money from "./fixtures/psychology-of-money.json"
import { parseLesson } from "./schema"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tests break the lesson on purpose
const clone = () => structuredClone(fixture) as unknown as Record<string, any>

describe("lesson schema", () => {
  test("the sample lesson parses", () => {
    const result = parseLesson(fixture)
    expect(result.success).toBe(true)
  })

  test("a board action with x/y coordinates is rejected", () => {
    const lesson = clone()
    lesson.steps[0].board_actions[0] = { type: "heading", text: "عنوان", x: 50, y: 8 }
    expect(parseLesson(lesson).success).toBe(false)
  })

  test("an unknown action type such as free SVG is rejected", () => {
    const lesson = clone()
    lesson.steps[0].board_actions.push({ type: "svg", d: "M0 0 L10 10" })
    expect(parseLesson(lesson).success).toBe(false)
  })

  test("a checkpoint whose correct answer is outside the options is rejected", () => {
    const lesson = clone()
    lesson.steps.find((s: { checkpoint?: unknown }) => s.checkpoint).checkpoint.correct_index = 5
    expect(parseLesson(lesson).success).toBe(false)
  })

  test("an unknown layout pattern is rejected", () => {
    const lesson = clone()
    lesson.layout_pattern = "free_canvas"
    expect(parseLesson(lesson).success).toBe(false)
  })

  test("the book demo (life topic with image, list, colours) is a valid lesson", () => {
    const result = parseLesson(money)
    expect(result.success).toBe(true)
  })

  test("open_lab only accepts a lab from the library", () => {
    const lesson = clone()
    lesson.steps[0].open_lab = { lab_id: "pendulum-lab" }
    expect(parseLesson(lesson).success).toBe(true)
    lesson.steps[0].open_lab = { lab_id: "not-a-lab" }
    expect(parseLesson(lesson).success).toBe(false)
  })
})
