import { z } from "zod"
import { BOARD_ICON_NAMES } from "./board-icons"
import { LAB_IDS as LIBRARY_LAB_IDS } from "./labs/catalog"

// The lesson contract shared by the API route, the model prompt and the board.
// It matches docs/schema/lesson-schema.txt. Every object is strict: the model may not
// add x/y, SVG or any field the layout engine does not own.

// Icons come from the board's local library (Fluent Emoji, see src/lib/board-icons.ts).
export const ICON_NAMES = BOARD_ICON_NAMES

export const LAYOUT_PATTERNS = ["flow_vertical", "comparison_split", "concept_cards", "lab_3d_split"] as const
export const GRADE_LEVELS = ["primary", "intermediate", "secondary"] as const
export const NOTE_TONES = ["info", "warning", "success"] as const
export const INK_COLORS = ["yellow", "pink", "blue", "green", "purple", "orange"] as const
export const LIST_STYLES = ["check", "number", "dot"] as const
export const IMAGE_KINDS = ["photo", "book_cover", "diagram", "clipart"] as const
export const CIRCUIT_COMPONENTS = ["bulb", "resistor"] as const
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
  z.strictObject({ type: z.literal("bubble"), text: text(40), color: z.enum(INK_COLORS).optional() }),
  // A hand-drawn box with a title and an optional second line.
  z.strictObject({ type: z.literal("box"), text: text(40), sub: text(60).optional(), color: z.enum(INK_COLORS).optional() }),
  // A short list of 2 to 5 points, ticked, numbered or dotted.
  z.strictObject({ type: z.literal("list"), items: z.array(text(60)).min(2).max(5), style: z.enum(LIST_STYLES) }),
  // A picture found by the server from the model's search words: a photo or a labelled
  // diagram (Wikimedia Commons), a book cover (Open Library) or a clipart drawing (Iconify,
  // open-licence sets). `src` and `credit` are filled in by the server.
  z.strictObject({
    type: z.literal("image"),
    kind: z.enum(IMAGE_KINDS),
    query: text(80),
    caption: text(60).optional(),
    src: z.string().optional(),
    credit: z.string().max(160).optional(),
  }),
  // A circuit diagram drawn on the board: a battery and 1 to 3 bulbs or resistors in series or
  // in parallel, with current flowing. `open` (1-based) takes one component out of the circuit.
  z.strictObject({
    type: z.literal("circuit"),
    arrangement: z.enum(CIRCUIT_MODES),
    component: z.enum(CIRCUIT_COMPONENTS),
    count: z.number().int().min(1).max(3),
    open: z.number().int().min(1).max(3).optional(),
    labels: z.array(text(10)).max(3).optional(),
    caption: text(60).optional(),
  }),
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

// Opens one of the 122 ready labs (PhET simulations) beside the board.
export const openLabSchema = z.strictObject({ lab_id: z.enum(LIBRARY_LAB_IDS) })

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
  open_lab: openLabSchema.optional(),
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
export type InkColor = (typeof INK_COLORS)[number]
export type OpenLab = z.infer<typeof openLabSchema>

/** The model's raw output has no audio yet: audio_url and duration_ms are added by the server. */
export const generatedLessonSchema = lessonSchema

export function parseLesson(input: unknown) {
  return lessonSchema.safeParse(input)
}
