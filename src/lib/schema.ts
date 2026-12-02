import { z } from "zod"

// The lesson contract shared by the API route, the model prompt and the board.
// It matches docs/schema/lesson-schema.txt. Every object is strict: the model may not
// add x/y, SVG or any field the layout engine does not own.

export const ICON_NAMES = [
  "battery",
  "bulb",
  "switch",
  "wire",
  "resistor",
  "ammeter",
  "voltmeter",
  "lightning",
  "atom",
  "molecule",
  "flask",
  "magnet",
  "planet",
  "triangle",
  "circle",
  "graph",
  "lightbulb_idea",
  "warning",
  "check",
  "question",
] as const

export const LAYOUT_PATTERNS = ["flow_vertical", "comparison_split", "concept_cards", "lab_3d_split"] as const
export const GRADE_LEVELS = ["primary", "intermediate", "secondary"] as const
export const NOTE_TONES = ["info", "warning", "success"] as const
export const GRAPH_CURVES = ["linear", "quadratic", "cubic", "exponential", "sine", "inverse", "decreasing"] as const

export const LAB_IDS = ["electric_circuit"] as const
export const CIRCUIT_MODES = ["series", "parallel"] as const
export const CIRCUIT_PARTS = ["battery", "bulb_1", "bulb_2", "switch", "wires"] as const
export const CIRCUIT_CONTROLS = ["switch_toggle", "voltage_slider", "remove_bulb"] as const

const text = (max: number) => z.string().trim().min(1).max(max)

export const boardActionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("heading"), text: text(80) }),
  z.strictObject({ type: z.literal("text"), text: text(160) }),
  z.strictObject({ type: z.literal("badge_pair"), items: z.tuple([text(40), text(40)]) }),
  z.strictObject({ type: z.literal("formula"), latex: text(120) }),
  z.strictObject({ type: z.literal("note"), text: text(120), tone: z.enum(NOTE_TONES) }),
  z.strictObject({ type: z.literal("icon"), name: z.enum(ICON_NAMES), label: text(30).optional() }),
  // A key idea in a yellow hand-drawn bubble. Consecutive bubbles and boxes are joined by a line.
  z.strictObject({ type: z.literal("bubble"), text: text(40) }),
  // A hand-drawn box with a title and an optional second line.
  z.strictObject({ type: z.literal("box"), text: text(40), sub: text(60).optional() }),
  // A sketched graph of a standard curve, optionally with the area under it shaded.
  z.strictObject({
    type: z.literal("graph"),
    curve: z.enum(GRAPH_CURVES),
    shade_area: z.boolean().optional(),
    x_label: text(12).optional(),
    y_label: text(12).optional(),
    caption: text(60).optional(),
  }),
])

export const summon3dSchema = z.strictObject({
  lab_id: z.enum(LAB_IDS),
  mode: z.enum(CIRCUIT_MODES),
  highlight_parts: z.array(z.enum(CIRCUIT_PARTS)).max(5),
  animate_current: z.boolean(),
  interactive_controls: z.array(z.enum(CIRCUIT_CONTROLS)).max(3),
})

export const checkpointSchema = z
  .strictObject({
    question: text(160),
    options: z.array(text(60)).min(2).max(4),
    correct_index: z.number().int().min(0),
    explanation: text(200),
  })
  .refine((c) => c.correct_index < c.options.length, { message: "correct_index is outside options" })

export const stepSchema = z.strictObject({
  id: text(40),
  say: text(400),
  audio_url: z.string().optional(),
  duration_ms: z.number().int().positive().optional(),
  board_actions: z.array(boardActionSchema).max(4).optional(),
  summon_3d: summon3dSchema.optional(),
  checkpoint: checkpointSchema.optional(),
})

export const lessonSchema = z.strictObject({
  lesson_id: text(80),
  title: text(100),
  grade_level: z.enum(GRADE_LEVELS),
  layout_pattern: z.enum(LAYOUT_PATTERNS),
  steps: z.array(stepSchema).min(1).max(10),
})

export type BoardAction = z.infer<typeof boardActionSchema>
export type Summon3d = z.infer<typeof summon3dSchema>
export type Checkpoint = z.infer<typeof checkpointSchema>
export type Step = z.infer<typeof stepSchema>
export type Lesson = z.infer<typeof lessonSchema>
export type LayoutPattern = (typeof LAYOUT_PATTERNS)[number]
export type GradeLevel = (typeof GRADE_LEVELS)[number]
export type IconName = (typeof ICON_NAMES)[number]

/** The model's raw output has no audio yet: audio_url and duration_ms are added by the server. */
export const generatedLessonSchema = lessonSchema

export function parseLesson(input: unknown) {
  return lessonSchema.safeParse(input)
}
