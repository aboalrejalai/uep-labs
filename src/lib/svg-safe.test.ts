import { describe, expect, test } from "bun:test"
import { isSafeSvg } from "./svg-safe"

describe("isSafeSvg", () => {
  test("a plain icon passes", () => {
    expect(isSafeSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#f00" d="M0 0h32v32z"/><use href="#a"/></svg>')).toBe(true)
  })
  test("scripts, handlers, outside links and non-SVG are refused", () => {
    expect(isSafeSvg("<svg><script>alert(1)</script></svg>")).toBe(false)
    expect(isSafeSvg('<svg onload="alert(1)"></svg>')).toBe(false)
    expect(isSafeSvg('<svg><a href="https://evil.example">x</a></svg>')).toBe(false)
    expect(isSafeSvg('<svg><image xlink:href="javascript:alert(1)"/></svg>')).toBe(false)
    expect(isSafeSvg("<html><svg></svg></html>")).toBe(false)
  })
})
