"use client"

import type { Lesson } from "@/lib/schema"
import { SmartBoard } from "./SmartBoard"

// Client wrapper for the session page: it owns what the board needs from the client side.
export function SessionPlayer({ lesson }: { lesson: Lesson }) {
  return <SmartBoard lesson={lesson} />
}
