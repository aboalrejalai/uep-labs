// UEP Labs' look for a running PhET simulation. The local copies in public/phet are served
// from our own origin, so the page can reach the simulation's objects (window.phet) and
// restyle it after it starts: hide PhET's bar, paint the background white like the board, outline
// the panels in Takwin teal and write every label in the board's font. Nothing in the
// simulation's code changes; a lab from phet.colorado.edu (another origin) is left as is.

const FONT = '-apple-system, BlinkMacSystemFont, "SF Arabic", system-ui, sans-serif'
const THEME: Record<string, string> = {
  screenBackgroundColorProperty: "#ffffff",
  panelFillProperty: "#ffffff",
  panelStrokeProperty: "#037272",
  highlightStrokeProperty: "#ffd84d",
  textFillProperty: "#1d1d1f",
}

type SceneNode = { _children?: SceneNode[]; _font?: unknown; fontFamily?: string }
type ColorProperty = { value: unknown }
type Phet = {
  joist?: { sim?: { navigationBar?: { visible: boolean }; rootNode?: SceneNode } }
  scenery?: { Color: new (c: string) => unknown }
  [namespace: string]: unknown
}

/** The running simulation in a same-origin frame, or null while it is still loading. */
export function simOf(frame: HTMLIFrameElement | null): Phet | null {
  try {
    const phet = (frame?.contentWindow as (Window & { phet?: Phet }) | null)?.phet
    const splash = frame?.contentDocument?.getElementById("splash-container")
    return phet?.joist?.sim?.navigationBar && !splash ? phet : null
  } catch {
    return null
  }
}

/** Apply the colours once: every "...Colors" object of the simulation that has these entries. */
export function applyTheme(phet: Phet) {
  const Color = phet.scenery?.Color
  if (!Color) return
  for (const ns of Object.values(phet)) {
    if (!ns || typeof ns !== "object") continue
    for (const [name, group] of Object.entries(ns as Record<string, unknown>)) {
      if (!name.endsWith("Colors") || !group || typeof group !== "object") continue
      for (const [key, color] of Object.entries(THEME)) {
        const prop = (group as Record<string, ColorProperty | undefined>)[key]
        if (!prop || !("value" in prop)) continue
        try {
          prop.value = new Color(color)
        } catch {
          // A colour this simulation does not let us change.
        }
      }
    }
  }
}

/** Hide the bar and set the font. Run again from time to time: new labels appear as the student builds. */
export function applySkin(phet: Phet) {
  const sim = phet.joist?.sim
  if (sim?.navigationBar) sim.navigationBar.visible = false
  const seen = new Set<SceneNode>()
  const walk = (node: SceneNode | undefined) => {
    if (!node || seen.has(node)) return
    seen.add(node)
    if (node._font !== undefined && "fontFamily" in node && node.fontFamily !== FONT) {
      try {
        node.fontFamily = FONT
      } catch {
        // Not a text node after all.
      }
    }
    node._children?.forEach(walk)
  }
  walk(sim?.rootNode)
}
