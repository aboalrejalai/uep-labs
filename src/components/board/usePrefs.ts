"use client"

import * as React from "react"
import type { GradeLevel } from "@/lib/schema"

export type Prefs = { stage: GradeLevel; muted: boolean; captions: boolean }

const KEY = "uep_board_prefs"
const DEFAULTS: Prefs = { stage: "secondary", muted: false, captions: false }

/** Board settings kept in localStorage. Read after hydration so server and client HTML match. */
export function usePrefs() {
  const [prefs, setPrefs] = React.useState<Prefs>(DEFAULTS)

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of saved settings after hydration
      if (saved) setPrefs({ ...DEFAULTS, ...saved })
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
