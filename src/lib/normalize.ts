import { createHash } from "node:crypto"

/** Normalise an Arabic question so small spelling differences hit the same cache entry. */
export function normalizeQuestion(q: string) {
  return q
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // tashkeel and tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[؟?!.,،؛:"'«»()\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ة(?= |$)/g, "ه")
    .trim()
    .toLowerCase()
}

/** Cache key: the normalised question, the stage, and a hash of any photo or voice recording. */
export function lessonKey(question: string, stage: string, ...media: (string | undefined)[]) {
  const h = createHash("sha256").update(`${stage}|${normalizeQuestion(question)}`)
  for (const m of media) if (m) h.update("|media|").update(m)
  return h.digest("hex").slice(0, 24)
}
