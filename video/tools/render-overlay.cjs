// Renders the v2 overlay (comp/overlay.html) to PNGs with Playwright.
// usage (from video/): node tools/render-overlay.cjs [still <t>...]
//   no args: raw/v2/bg.png, raw/v2/mask.png, then every frame of the moving layer to raw/v2/ov/%05d.png
//   still t…: a full composite preview at those seconds is made later by tools/compose2.sh; this writes ov stills only
const path = require("path")
const fs = require("fs")
const { chromium } = require(path.join(process.env.HOME, "Desktop/Project/handy/node_modules/playwright"))
const FPS = 30
const url = (mode) => "file://" + path.resolve("comp/overlay.html") + "?mode=" + mode
const DATA = JSON.parse(fs.readFileSync("comp/data.js", "utf8").replace(/^window.DATA = /, ""))

async function page(browser, w, h, mode) {
  const pg = await browser.newPage({ viewport: { width: w, height: h } })
  await pg.goto(url(mode))
  await pg.evaluate(() => document.fonts.ready)
  await pg.waitForTimeout(300)
  return pg
}

;(async () => {
  const browser = await chromium.launch()
  const args = process.argv.slice(2)
  fs.mkdirSync("raw/v2/ov", { recursive: true })
  const bg = await page(browser, 1920, 1080, "bg")
  await bg.screenshot({ path: "raw/v2/bg.png" })
  const mask = await page(browser, 1392, 784, "mask")
  await mask.screenshot({ path: "raw/v2/mask.png" })
  if (args[0] === "still") {
    const pg = await page(browser, 1920, 1080, "ov")
    for (const t of args.slice(1).map(Number)) {
      await pg.evaluate((t) => window.render(t), t)
      await pg.screenshot({ path: `raw/v2/still-ov-${t}.png`, omitBackground: true })
    }
    await browser.close()
    return
  }
  const total = Math.ceil(DATA.dur * FPS)
  const workers = 4
  await Promise.all(
    Array.from({ length: workers }, async (_, w) => {
      const pg = await page(browser, 1920, 1080, "ov")
      for (let f = w; f < total; f += workers) {
        await pg.evaluate((t) => window.render(t), f / FPS)
        await pg.screenshot({ path: `raw/v2/ov/${String(f).padStart(5, "0")}.png`, omitBackground: true })
      }
    })
  )
  console.log("frames", total)
  await browser.close()
})()
