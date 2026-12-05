// Timing for one step: when each board action starts drawing and how long it takes,
// so that the last stroke ends just before the sentence ends.

export const END_AT = 0.97 // the drawing ends at 97% of the audio, inside the 95% sync target
const LEAD_IN = 0.04 // a short pause before the first stroke, like a teacher picking up the pen
const MS_PER_CHAR = 75 // speaking-rate estimate when a step has no audio

export type Slot = { startMs: number; durationMs: number }

/** Split a step of `durationMs` between `count` actions, in order, each in its own slot. */
export function scheduleStep(durationMs: number, count: number): Slot[] {
  if (count <= 0 || durationMs <= 0) return []
  const start = durationMs * LEAD_IN
  const span = durationMs * END_AT - start
  const each = span / count
  return Array.from({ length: count }, (_, i) => ({
    startMs: Math.round(start + i * each),
    // A short gap between strokes; the last stroke runs to the end of its slot.
    durationMs: Math.round(i === count - 1 ? each : each * 0.92),
  }))
}

/** When the last action finishes, as a fraction of the step's audio. */
export function drawingEndRatio(durationMs: number, count: number) {
  const slots = scheduleStep(durationMs, count)
  if (!slots.length) return 1
  const last = slots[slots.length - 1]
  return (last.startMs + last.durationMs) / durationMs
}

/** Fallback duration for a step with no audio clip. */
export function estimateDurationMs(say: string) {
  return Math.max(2500, say.length * MS_PER_CHAR)
}
