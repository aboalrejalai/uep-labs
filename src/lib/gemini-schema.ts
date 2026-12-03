// Zod JSON Schema → the subset Gemini structured output accepts and can serve.
// Gemini refuses schemas with "too many states", so this copy drops length limits and long
// enums (icon names, lab ids). Those lists are in the prompt, and the full Zod schema still
// checks the answer; a broken rule is sent back to the model once.

const DROP = new Set(["$schema", "additionalItems", "minLength", "maxLength", "minItems", "maxItems", "minimum", "maximum", "pattern", "format"])
const MAX_ENUM = 20

export function toGeminiSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toGeminiSchema)
  if (!node || typeof node !== "object") return node
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(node)) {
    if (DROP.has(k)) continue
    // A draft-7 tuple (`items: [a, b]`) is not accepted: send one item schema.
    if (k === "items" && Array.isArray(v)) out.items = toGeminiSchema(new Set(v.map((x) => JSON.stringify(x))).size === 1 ? v[0] : { anyOf: v })
    else if (k === "enum" && Array.isArray(v) && v.length > MAX_ENUM) continue
    else if (k === "oneOf") out.anyOf = toGeminiSchema(v)
    else if (k === "const") out.enum = [v]
    else out[k] = toGeminiSchema(v)
  }
  return out
}
