import "server-only"
import os from "node:os"
import path from "node:path"

// Where lessons, their audio and their pictures are saved.
// - `next dev`: inside the project (.cache/lessons, public/audio, public/lesson-media), served as
//   plain public files.
// - production: a folder outside the app (~/uep-labs-data, or UEP_DATA_DIR), so a redeploy on
//   Hostinger does not wipe the lessons. Audio and pictures are then served by /api/files.
const PROD = process.env.NODE_ENV === "production"
const ROOT = process.env.UEP_DATA_DIR || (PROD ? path.join(os.homedir(), "uep-labs-data") : null)

export type DataKind = "lessons" | "audio" | "lesson-media"

export function dataDir(kind: DataKind): string {
  if (ROOT) return path.join(ROOT, kind)
  return kind === "lessons" ? path.join(process.cwd(), ".cache", "lessons") : path.join(process.cwd(), "public", kind)
}
