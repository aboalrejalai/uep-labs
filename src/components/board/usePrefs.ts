"use client"

import * as React from "react"
import type { GradeLevel } from "@/lib/schema"
import { DEFAULT_AI, aiSettingsSchema, type AiSettings } from "@/lib/ai-options"
import { PAPERS, type Paper } from "./paper"

export type Prefs = { stage: GradeLevel; muted: boolean; captions: boolean; ai: AiSettings; paper: Paper }

const KEY = "uep_board_prefs"
const DEFAULTS: Prefs = { stage: "secondary", muted: false, captions: false, ai: DEFAULT_AI, paper: "dotted" }

/** Board settings kept in localStorage. Read after hydration so server and client HTML match. */
export function usePrefs() {
  const [prefs, setPrefs] = React.useState<Prefs>(DEFAULTS)

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null
      if (saved)
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of saved settings after hydration
        setPrefs({
          ...DEFAULTS,
          ...saved,
          ai: aiSettingsSchema.catch(DEFAULT_AI).parse(saved.ai ?? {}),
          paper: PAPERS.some((p) => p.id === saved.paper) ? (saved.paper as Paper) : DEFAULTS.paper,
        })
    } catch {
      // Broken JSON: keep the defaults.
    }
  }, [])

  const update = React.useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // Private mode: settings last for this visit only.
      }
      return next
    })
  }, [])

  return [prefs, update] as const
}
