// The physics behind the circuit lab: two identical bulbs, an ideal battery and a switch.
// Kept apart from the 3D code so it can be tested and so the numbers shown are correct.

export type CircuitMode = "series" | "parallel"
export type CircuitState = { mode: CircuitMode; voltage: number; closed: boolean; bulb1In: boolean; bulb2In: boolean }
export type CircuitReading = {
  totalResistance: number | null // ohms; null when the circuit is open
  totalCurrent: number // amps from the battery
  bulb1: { current: number; brightness: number } // brightness 0..1
  bulb2: { current: number; brightness: number }
}

export const BULB_RESISTANCE = 10 // ohms
export const MAX_VOLTAGE = 9
const MAX_POWER = (MAX_VOLTAGE * MAX_VOLTAGE) / BULB_RESISTANCE // one bulb straight across 9 V

const brightness = (current: number) => Math.min(1, (current * current * BULB_RESISTANCE) / MAX_POWER)

export function readCircuit(s: CircuitState): CircuitReading {
  const off = { current: 0, brightness: 0 }
  if (!s.closed || s.voltage <= 0) return { totalResistance: null, totalCurrent: 0, bulb1: off, bulb2: off }

  if (s.mode === "series") {
    // One path: a missing bulb breaks it, so nothing lights.
    if (!s.bulb1In || !s.bulb2In) return { totalResistance: null, totalCurrent: 0, bulb1: off, bulb2: off }
    const r = 2 * BULB_RESISTANCE
    const i = s.voltage / r
    const b = { current: i, brightness: brightness(i) }
    return { totalResistance: r, totalCurrent: i, bulb1: b, bulb2: b }
  }

  // Parallel: each branch has the full battery voltage and works on its own.
  const branch = (present: boolean) =>
    present ? { current: s.voltage / BULB_RESISTANCE, brightness: brightness(s.voltage / BULB_RESISTANCE) } : off
  const b1 = branch(s.bulb1In)
  const b2 = branch(s.bulb2In)
  const count = Number(s.bulb1In) + Number(s.bulb2In)
  return {
    totalResistance: count ? BULB_RESISTANCE / count : null,
    totalCurrent: b1.current + b2.current,
    bulb1: b1,
    bulb2: b2,
  }
}
