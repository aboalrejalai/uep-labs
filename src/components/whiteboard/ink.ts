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
  paper: "#ffffff",
} as const

export const TONE = { warning: INK.red, success: INK.green, info: INK.blue } as const

/** Highlighter fills for bubbles (strong) and boxes (soft), by colour name. */
export const FILL = {
  yellow: { strong: "#ffd84d", soft: "#fff6d1" },
  pink: { strong: "#ffb3c8", soft: "#ffe9ef" },
  blue: { strong: "#9fcbff", soft: "#e6f1ff" },
  green: { strong: "#a7e8b8", soft: "#e5f8ea" },
  purple: { strong: "#cdbbff", soft: "#efe9ff" },
  orange: { strong: "#ffc483", soft: "#fff0de" },
} as const
