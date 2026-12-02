// Board colours, taken from the reference app: near-black ink, a purple pen and underline,
// yellow highlighter bubbles, and red / green / blue markers for notes.
export const INK = {
  main: "#1d1d1f",
  soft: "#55555c",
  purple: "#7c5cff",
  yellow: "#ffd84d",
  yellowSoft: "#ffe68a",
  red: "#e5484d",
  green: "#1f9d55",
  blue: "#2f6fe4",
  paper: "#fbf8f1",
} as const

export const TONE = { warning: INK.red, success: INK.green, info: INK.blue } as const
