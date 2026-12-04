const { chromium } = require('/Users/aboalrejal/Desktop/Project/handy/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 854, height: 517 } });
  await p.goto('http://localhost:3000/phet/circuit-construction-kit-dc.html?screens=1');
  await p.waitForFunction(() => window.phet?.joist?.sim?.navigationBar && !document.getElementById('splash-container'), null, { timeout: 60000 });
  await p.evaluate(() => { phet.joist.sim.navigationBar.visible = false });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: '../raw/probe.png' });
  await b.close();
})();
