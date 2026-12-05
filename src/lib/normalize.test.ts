import { describe, expect, test } from "bun:test"
import { lessonKey, normalizeQuestion } from "./normalize"

describe("question normalisation", () => {
  test("spelling variants give the same text", () => {
    expect(normalizeQuestion("  اشرح لي التوالي والتوازي؟ ")).toBe(normalizeQuestion("إشرح لي التَّوالي  والتوازي"))
  })

  test("same question and stage give the same key; another stage does not", () => {
    expect(lessonKey("ما هي الدائرة الكهربائية؟", "secondary")).toBe(lessonKey("ما هى الدائرة الكهربائيه", "secondary"))
    expect(lessonKey("ما هي الدائرة الكهربائية؟", "secondary")).not.toBe(lessonKey("ما هي الدائرة الكهربائية؟", "primary"))
  })

  test("a photo changes the key", () => {
    expect(lessonKey("", "secondary", "AAAA")).not.toBe(lessonKey("", "secondary", "BBBB"))
  })
})
