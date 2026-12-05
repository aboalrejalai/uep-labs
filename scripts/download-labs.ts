// Saves every PhET simulation of the lab library to public/phet/<slug>.html, so the labs
// open without the internet. Each simulation is one self-contained HTML file.
// Usage: bun run labs:download   (skips files that are already there; git-ignored)

import { mkdir, stat, writeFile } from "node:fs/promises"
import { LABS, onlineUrl } from "../src/lib/labs/catalog"

const dir = "public/phet"
await mkdir(dir, { recursive: true })

let saved = 0
let skipped = 0
const failed: string[] = []
let bytes = 0

async function one(lab: (typeof LABS)[number]) {
  const file = `${dir}/${lab.slug}.html`
  if (await stat(file).then((s) => s.size > 0).catch(() => false)) return void skipped++
  let res = await fetch(onlineUrl(lab))
  // A few simulations have no Arabic file even when the catalog says so: fall back to English.
  if (!res.ok && lab.hasArabic) res = await fetch(onlineUrl({ ...lab, hasArabic: false }))
  if (!res.ok) return void failed.push(`${lab.id} (${res.status})`)
  const body = Buffer.from(await res.arrayBuffer())
  await writeFile(file, body)
  bytes += body.length
  saved++
  console.log(`saved ${lab.slug} (${(body.length / 1e6).toFixed(1)} MB)`)
}

// Four at a time, to be polite to the PhET servers.
const queue = [...LABS]
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let lab = queue.shift(); lab; lab = queue.shift()) await one(lab).catch((e) => failed.push(`${lab!.id} (${e})`))
}))

console.log(`\n${saved} saved (${(bytes / 1e6).toFixed(0)} MB), ${skipped} already there, ${failed.length} failed`)
if (failed.length) console.log("failed:", failed.join(", "))
