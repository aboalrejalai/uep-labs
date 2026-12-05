import { readFile } from "node:fs/promises"
import path from "node:path"

// Serves the files the server writes while it runs (lesson audio and pictures). `next start`
// serves only the public/ files that existed at build time, so next.config.ts sends
// /audio/* and /lesson-media/* here when no build-time file matches.

const ROOTS = new Set(["audio", "lesson-media"])
const TYPES: Record<string, string> = {
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
}

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const parts = (await ctx.params).path
  const type = TYPES[path.extname(parts.at(-1) ?? "").toLowerCase()]
  if (!ROOTS.has(parts[0]) || !type || parts.some((p) => p === ".." || p.includes("/") || p.includes("\\"))) {
    return new Response("Not found", { status: 404 })
  }
  try {
    const body = await readFile(path.join(process.cwd(), "public", ...parts))
    // svg files are sanitised when saved (svg-safe.ts); the CSP blocks scripts anyway.
    return new Response(body, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=31536000, immutable",
        ...(type === "image/svg+xml" && { "content-security-policy": "script-src 'none'" }),
      },
    })
  } catch {
    return new Response("Not found", { status: 404 })
  }
}
