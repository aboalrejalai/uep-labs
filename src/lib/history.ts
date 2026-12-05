"use client"

import * as React from "react"

// The student's lessons, newest first, kept on this device (like the pen notes in ink.ts).
// The lesson itself is saved on the server under its id, so /session/<id> opens it again.

export type HistoryEntry = { id: string; title: string; question: string; at: number }

const KEY = "uep_history"
const HIDDEN = "uep_history_hidden" // ids the student removed; the saved lesson stays on disk
const EVENT = "uep-history"
const MAX = 50
const EMPTY: HistoryEntry[] = []

let snapshot: HistoryEntry[] | null = null

function read(): HistoryEntry[] {
  if (snapshot) return snapshot
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    snapshot = Array.isArray(raw) ? raw.filter((e) => e && typeof e.id === "string" && typeof e.title === "string") : []
  } catch {
    snapshot = []
  }
  return snapshot
}

function write(list: HistoryEntry[]) {
  snapshot = list
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage full or private mode: the list lasts for this visit.
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Put a lesson at the top of the history (asking the same thing again moves it up). */
export function addToHistory(entry: Omit<HistoryEntry, "at">) {
  write([{ ...entry, at: Date.now() }, ...read().filter((e) => e.id !== entry.id)].slice(0, MAX))
}

export function removeFromHistory(id: string) {
  try {
    const hidden: string[] = JSON.parse(localStorage.getItem(HIDDEN) ?? "[]")
    localStorage.setItem(HIDDEN, JSON.stringify([...new Set([...hidden, id])]))
  } catch {
    // Private mode: it may come back on the next visit.
  }
  write(read().filter((e) => e.id !== id))
}

/** Add lessons saved on the server that this device does not list yet (made before, or in another browser). */
export async function syncHistory() {
  try {
    const res = await fetch("/api/lessons")
    if (!res.ok) return
    const { lessons } = (await res.json()) as { lessons: { id: string; title: string; at: number }[] }
    const hidden = new Set<string>(JSON.parse(localStorage.getItem(HIDDEN) ?? "[]"))
    const known = new Set(read().map((e) => e.id))
    const extra = lessons.filter((l) => !known.has(l.id) && !hidden.has(l.id)).map((l) => ({ ...l, question: "" }))
    if (extra.length) write([...read(), ...extra].sort((a, b) => b.at - a.at).slice(0, MAX))
  } catch {
    // Offline or no server: the local list is enough.
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    snapshot = null
    onChange()
  }
  window.addEventListener(EVENT, onChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener("storage", onStorage)
  }
}

export function useHistory(): HistoryEntry[] {
  return React.useSyncExternalStore(subscribe, read, () => EMPTY)
}
