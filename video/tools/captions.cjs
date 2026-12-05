// Renders one transparent 1920x1080 PNG per narration line: the Arabic caption in a dark pill.
const { chromium } = require('/Users/aboalrejal/Desktop/Project/handy/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const lines = JSON.parse(fs.readFileSync(path.join(__dirname, '../captions.json'), 'utf8'));
const font = path.join(__dirname, '../../node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  fs.mkdirSync(path.join(__dirname, '../raw/captions'), { recursive: true });
  for (const [i, text] of lines.entries()) {
    await p.setContent(`<html dir="rtl"><style>@font-face{font-family:P;src:url(file://${font})}
      body{margin:0;width:1920px;height:1080px;background:transparent;display:flex;align-items:flex-end;justify-content:center}
      div{margin-bottom:150px;max-width:1400px;padding:18px 34px;border-radius:24px;background:rgba(17,17,19,.82);color:#fff;font:700 40px/1.55 P;text-align:center}
      </style><body><div>${text}</div></body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, `../raw/captions/C${String(i + 1).padStart(2, '0')}.png`), omitBackground: true });
  }
  await b.close();
})();
