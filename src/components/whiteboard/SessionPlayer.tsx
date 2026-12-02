"use client"

import type { Lesson } from "@/lib/schema"
import { LazyCircuitLab } from "@/components/labs3d/LazyCircuitLab"
import { SmartBoard } from "./SmartBoard"

// Client wrapper for the session page: it gives the board its 3D lab.
export function SessionPlayer({ lesson }: { lesson: Lesson }) {
  return (
    <SmartBoard
      lesson={lesson}
      renderLab={(summon, stepId) => (
        // A new step that summons the lab resets it to that step's mode and highlights.
        <LazyCircuitLab
          key={`${stepId}-${summon.mode}`}
          initialMode={summon.mode}
          highlight={summon.highlight_parts}
          animateCurrent={summon.animate_current}
          controls={summon.interactive_controls}
        />
      )}
    />
  )
}
