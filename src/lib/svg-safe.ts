// A drawing from outside (Iconify) is saved only when it is a plain SVG: no scripts, no event
// handlers, no embedded HTML and no links to other sites. The board also shows it through
// <img>, which never runs scripts, so this is a second wall.

const MAX_SVG_BYTES = 200 * 1024

export function isSafeSvg(svg: string): boolean {
  const s = svg.trim()
  if (!s || Buffer.byteLength(s) > MAX_SVG_BYTES) return false
  if (!/^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(s)) return false
  if (/<script|<foreignObject|<iframe|<object|<embed/i.test(s)) return false
  if (/\son[a-z]+\s*=/i.test(s)) return false
  if (/javascript:|data:text\/html/i.test(s)) return false
  // Links may only point inside the file (#id).
  for (const m of s.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi)) if (!m[1].startsWith("#")) return false
  return true
}
