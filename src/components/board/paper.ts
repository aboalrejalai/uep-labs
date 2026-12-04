// The board's paper, picked from the toolbar. Each one is a CSS background in globals.css
// that scrolls with the writing (background-attachment: local).
export const PAPERS = [
  { id: "plain", label: "سادة" },
  { id: "lined", label: "مسطّرة" },
  { id: "dotted", label: "منقّطة" },
  { id: "grid", label: "مربّعات" },
] as const

export type Paper = (typeof PAPERS)[number]["id"]

export const paperClass = (paper: Paper) => `paper-${paper}`
