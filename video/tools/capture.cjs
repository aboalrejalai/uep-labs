// Records the UEP Labs demo in one 1920x1080 take and logs a time marker for each scene.
const { chromium } = require('/Users/aboalrejal/Desktop/Project/handy/node_modules/playwright');
const fs = require('fs');
const BASE = 'http://localhost:3000';
const W = 1920, H = 1080;

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: '../raw/take', size: { width: W, height: H } }, locale: 'ar-SA' });
  await ctx.addInitScript(() => {
    localStorage.setItem('uep_board_prefs', JSON.stringify({ stage: 'secondary', muted: false, captions: false, paper: 'dotted' }));
    // A visible cursor, moved by the script.
    window.addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div');
      c.id = '__cursor';
      c.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24"><path d="M4 2l16 9-7 2-3 7z" fill="#1d1d1f" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      Object.assign(c.style, { position: 'fixed', left: '960px', top: '700px', zIndex: 2147483647, pointerEvents: 'none', transition: 'transform .12s', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.3))' });
      document.documentElement.appendChild(c);
    });
  });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = [];
  const mark = (name) => { marks.push({ name, t: (Date.now() - t0) / 1000 }); console.log(name, ((Date.now() - t0) / 1000).toFixed(1)); };
  let cx = 960, cy = 700;
  const setCursor = (x, y) => page.evaluate(([x, y]) => { const c = document.getElementById('__cursor'); if (c) { c.style.left = x - 6 + 'px'; c.style.top = y - 4 + 'px'; } }, [x, y]).catch(() => {});
  const move = async (x, y, ms = 700) => {
    const n = Math.max(8, Math.round(ms / 25));
    for (let i = 1; i <= n; i++) {
      const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const nx = cx + (x - cx) * e, ny = cy + (y - cy) * e;
      await page.mouse.move(nx, ny); await setCursor(nx, ny); await page.waitForTimeout(ms / n);
    }
    cx = x; cy = y;
  };
  const press = async () => { await page.evaluate(() => { const c = document.getElementById('__cursor'); if (c) { c.style.transform = 'scale(.8)'; setTimeout(() => c.style.transform = '', 150); } }).catch(() => {}); };
  const clickAt = async (x, y, ms) => { await move(x, y, ms); await press(); await page.mouse.click(x, y); };
  const clickEl = async (loc, ms = 800) => { const b = await loc.boundingBox(); await clickAt(b.x + b.width / 2, b.y + b.height / 2, ms); };
  const drag = async (x1, y1, x2, y2) => { await move(x1, y1, 600); await page.mouse.down(); await press(); await move(x2, y2, 1100); await page.mouse.up(); await page.waitForTimeout(500); };
  const wait = (ms) => page.waitForTimeout(ms);

  // 1. Empty board
  await page.goto(BASE + '/board');
  await page.waitForSelector('text=اسألني عن أي شيء');
  await setCursor(cx, cy);
  mark('blank');
  await wait(4000);
  await move(1150, 620, 2500);
  await wait(9000);

  // 2. Ask
  const box = page.getByPlaceholder(/اسأل/);
  mark('ask');
  await clickEl(box, 1500);
  await box.pressSequentially('التوصيل على التوالي والتوازي', { delay: 110 });
  await wait(700);
  mark('send');
  await page.keyboard.press('Enter');
  await move(1500, 900, 900);

  // 3. Lesson plays (waits on the page dots and the lab)
  await page.waitForSelector('[aria-label="الصفحة 2"]', { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector('[aria-current="true"]')?.getAttribute('aria-label') === 'الصفحة 2', null, { timeout: 120000 });
  mark('page2');
  await page.waitForFunction(() => document.body.innerText.includes('انطفأ الجميع'), null, { timeout: 120000 });
  mark('burnt');
  await page.waitForFunction(() => document.querySelector('[aria-current="true"]')?.getAttribute('aria-label') === 'الصفحة 3', null, { timeout: 120000 });
  mark('page3');
  await page.waitForFunction(() => document.body.innerText.includes('الباقي يعمل'), null, { timeout: 120000 });
  mark('parallel_open');
  await page.waitForFunction(() => document.querySelector('[aria-current="true"]')?.getAttribute('aria-label') === 'الصفحة 4', null, { timeout: 120000 });
  mark('page4');
  const frame = page.locator('iframe[title="بناء الدوائر الكهربائية"]');
  await frame.waitFor({ timeout: 60000 });
  await page.waitForFunction(() => !document.body.innerText.includes('يجهّز المعمل'), null, { timeout: 60000 });
  await wait(3500);
  mark('lab');

  // 4. Try the lab: a battery, two bulbs, and show the values
  const fb = await frame.boundingBox();
  const at = (rx, ry) => [fb.x + fb.width * rx, fb.y + fb.height * ry];
  let [bx, by] = at(0.066, 0.22); await drag(bx, by, ...at(0.36, 0.62));
  let [lx, ly] = at(0.066, 0.348); await drag(lx, ly, ...at(0.30, 0.30));
  await drag(lx, ly, ...at(0.55, 0.30));
  [lx, ly] = at(0.066, 0.112); await drag(lx, ly, ...at(0.45, 0.80));
  await clickAt(...at(0.843, 0.182), 900);
  await wait(3000);
  mark('lab_done');

  // 5. Quiz
  await clickEl(page.locator('[aria-label^="اختبرني ("]'));
  await wait(2500);
  mark('quiz');
  await clickEl(page.getByRole('radio').first(), 1000);
  await wait(3500);
  await clickEl(page.getByText('السؤال التالي'), 900);
  await wait(2000);
  await clickEl(page.getByRole('radio').nth(1), 1000);
  await wait(3500);
  await clickEl(page.locator('[aria-label="أغلق الأسئلة"]'), 900);
  mark('quiz_done');

  // 6. The whole board
  await clickEl(page.locator('[aria-label="السبورة كاملة"]').first(), 1000);
  mark('map');
  await wait(6000);
  await clickEl(page.locator('[aria-label="أغلق"]'), 900);
  await wait(800);

  // 7. A short question gets a short answer
  mark('short_ask');
  await clickEl(box, 1000);
  await box.pressSequentially('ما وحدة قياس المقاومة الكهربائية', { delay: 100 });
  await page.keyboard.press('Enter');
  await move(1500, 900, 900);
  await page.waitForFunction(() => document.body.innerText.includes('أوم'), null, { timeout: 60000 });
  mark('short_answer');
  await wait(16000);

  // 8. Home: the logo and «دروسي»
  await page.goto(BASE + '/');
  await setCursor(1500, 700);
  mark('home');
  await wait(9000);
  mark('end');

  fs.writeFileSync('../raw/marks.json', JSON.stringify(marks, null, 2));
  await ctx.close();
  const v = await page.video().path();
  fs.renameSync(v, '../raw/take.webm');
  await browser.close();
  console.log('saved', v);
})().catch((e) => { console.error(e); process.exit(1); });
