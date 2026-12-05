import { describe, expect, test } from "bun:test"
import { modelJsonSchema } from "./prompt"
import { toGeminiSchema } from "./gemini-schema"

describe("toGeminiSchema", () => {
  test("turns a tuple into one item schema", () => {
    const out = toGeminiSchema({ type: "array", items: [{ type: "string" }, { type: "string" }], additionalItems: false, minItems: 2, maxItems: 2 })
    expect(out).toEqual({ type: "array", items: { type: "string" } })
  })

  test("the lesson schema sent to Gemini has no tuples, oneOf, const, limits or long enums", () => {
    const bad: string[] = []
    const walk = (n: unknown, path: string) => {
      if (Array.isArray(n)) return n.forEach((x, i) => walk(x, `${path}[${i}]`))
      if (!n || typeof n !== "object") return
      for (const [k, v] of Object.entries(n)) {
        if ((k === "items" && Array.isArray(v)) || k === "oneOf" || k === "const" || k === "additionalItems" || /^(min|max)/.test(k) || (k === "enum" && Array.isArray(v) && v.length > 20)) bad.push(`${path}.${k}`)
        walk(v, `${path}.${k}`)
      }
    }
    walk(toGeminiSchema(modelJsonSchema), "$")
    expect(bad).toEqual([])
  })
})
