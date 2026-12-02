import { describe, expect, test } from "bun:test"
import { drawingEndRatio, estimateDurationMs, scheduleStep } from "./timing"

describe("step timing", () => {
  for (const duration of [2500, 5800, 10600]) {
    for (const count of [1, 2, 3, 4]) {
      test(`${count} actions in ${duration} ms end within 5% of the audio end`, () => {
        const ratio = drawingEndRatio(duration, count)
        expect(ratio).toBeGreaterThanOrEqual(0.95)
        expect(ratio).toBeLessThanOrEqual(1)
      })

      test(`${count} actions in ${duration} ms never overlap in time`, () => {
        const slots = scheduleStep(duration, count)
        expect(slots).toHaveLength(count)
        for (let i = 1; i < slots.length; i++)
          expect(slots[i].startMs).toBeGreaterThanOrEqual(slots[i - 1].startMs + slots[i - 1].durationMs)
      })
    }
  }

  test("a step with no actions has no slots", () => {
    expect(scheduleStep(5000, 0)).toEqual([])
  })

  test("a step without audio gets a duration from its sentence", () => {
    expect(estimateDurationMs("قصير")).toBe(2500)
    expect(estimateDurationMs("س".repeat(100))).toBe(7500)
  })
})
