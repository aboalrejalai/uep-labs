import { describe, expect, test } from "bun:test"
import { readCircuit, type CircuitState } from "./circuit"

const base: CircuitState = { mode: "series", voltage: 6, closed: true, bulb1In: true, bulb2In: true }

describe("circuit physics", () => {
  test("series: R = R1 + R2 and the same current in both bulbs", () => {
    const r = readCircuit(base)
    expect(r.totalResistance).toBe(20)
    expect(r.totalCurrent).toBeCloseTo(0.3)
    expect(r.bulb1.current).toBeCloseTo(r.bulb2.current)
  })

  test("series: removing bulb 1 turns bulb 2 off", () => {
    const r = readCircuit({ ...base, bulb1In: false })
    expect(r.bulb2.brightness).toBe(0)
    expect(r.totalCurrent).toBe(0)
  })

  test("parallel: removing bulb 1 leaves bulb 2 on", () => {
    const r = readCircuit({ ...base, mode: "parallel", bulb1In: false })
    expect(r.bulb1.brightness).toBe(0)
    expect(r.bulb2.brightness).toBeGreaterThan(0)
  })

  test("parallel: 1/R = 1/R1 + 1/R2 and bulbs are brighter than in series", () => {
    const p = readCircuit({ ...base, mode: "parallel" })
    expect(p.totalResistance).toBe(5)
    expect(p.totalCurrent).toBeCloseTo(1.2)
    expect(p.bulb1.brightness).toBeGreaterThan(readCircuit(base).bulb1.brightness)
  })

  test("an open switch stops all current", () => {
    for (const mode of ["series", "parallel"] as const) {
      const r = readCircuit({ ...base, mode, closed: false })
      expect(r.totalCurrent).toBe(0)
      expect(r.bulb1.brightness + r.bulb2.brightness).toBe(0)
    }
  })

  test("more voltage means brighter bulbs, capped at 1", () => {
    expect(readCircuit({ ...base, voltage: 9 }).bulb1.brightness).toBeGreaterThan(readCircuit({ ...base, voltage: 3 }).bulb1.brightness)
    expect(readCircuit({ ...base, mode: "parallel", voltage: 9 }).bulb1.brightness).toBeLessThanOrEqual(1)
  })
})
