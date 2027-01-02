// Frame cost late in a run, on a phone-sized page: node tools/perf.js [maps] [--at 780] [--slow 4]
// Each map plays a real run up to --at seconds (seed 777, Странник with four weapons at level 6, levels and chests
// skipped, god mode), then:
//   draw  — the mean of 200 draws of that same field, each forced to raster (getImageData), unthrottled;
//   live  — 6 seconds of the game running for real with the CPU slowed --slow times (about a mid-range phone):
//           frames per second, the mean ms a frame spends simulating and drawing, and the 99th-percentile frame.
// Run ./build.sh first. Numbers move by about ±10% from run to run.
const path = require('path');
const { chromium, devices } = require('playwright');

const PAGE = 'file://' + path.resolve(path.join(__dirname, '..', 'dist', 'standalone.html')) + '?fps';
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? +argv[i + 1] : d; };
const maps = (argv[0] && !argv[0].startsWith('--') ? argv[0] : 'forest,pass,ash,marsh,ruins,mines,dunes').split(',');
const AT = arg('at', 780), SLOW = arg('slow', 4);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(PAGE);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('sr_meta', JSON.stringify({ gold: 0, tipsOff: true, maps: ['pass', 'ash', 'marsh', 'ruins', 'mines', 'dunes'] })); });
  await p.reload(); await p.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(p);
  console.log(`at ${Math.floor(AT / 60)}:${String(AT % 60).padStart(2, '0')}, CPU slowed ${SLOW}x for the live part`);
  console.log('map      foes gems   fx | draw ms | live: fps   sim ms  draw ms  p99 frame ms');
  for (const map of maps) {
    const bench = await p.evaluate(({ map, AT }) => {
      startGame({ seed: 777, hero: 'wanderer', map, challenges: [] });
      const S = window.__sr, g = S.game, cx = document.getElementById('screen').getContext('2d');
      g.god = true; g.weapons.length = 0;
      for (const id of ['bolt', 'axe', 'lightning', 'aura']) for (let l = 1; l <= 6; l++) S.applyUpgrade(g, { kind: 'weapon', id, level: l });
      g.xpNext = 1e9; g.pendingLevels = 0; S.CONFIG.omen.at = [];
      const clear = () => { g.events.length = 0; g.pendingLevels = g.pendingChests = 0; g.offer = null; g.omenOffer = null; if (g.shop) S.closeShop(g); };
      while (g.t < AT && !g.over) { S.stepGame(g, 1 / 60, { x: Math.cos(g.t * 0.3) * 0.8, y: Math.sin(g.t * 0.37) * 0.8 }); clear(); }
      for (let i = 0; i < 120; i++) { S.stepGame(g, 1 / 60, { x: 0.5, y: 0.2 }); S.renderer.draw(g, null, 0.5, 0); clear(); }   // bits and marks in flight
      let sum = 0;
      for (let i = 0; i < 200; i++) { const t0 = performance.now(); S.renderer.draw(g, null, 0.5, 0); cx.getImageData(0, 0, 1, 1); sum += performance.now() - t0; }
      // the live part: frame times from requestAnimationFrame, the game kept free of panels
      window.__ft = []; window.__keep = clear;
      if (!window.__rafWrapped) {
        window.__rafWrapped = true;
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = cb => raf(now => {
          const t0 = performance.now(); cb(now);
          if (window.__ft) window.__ft.push(performance.now() - t0);
          const g = window.__sr.game; if (g.pendingLevels || g.pendingChests || g.offer || g.shop || g.omenOffer) window.__keep();
        });
      }
      if (!document.getElementById('overlay').hidden) resume();
      return { draw: sum / 200, foes: g.enemies.length, gems: g.gems.length, fx: g.fx.length };
    }, { map, AT });
    await p.waitForTimeout(1000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    await p.evaluate(() => { window.__ft = []; });
    const perf = [];
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(1000); perf.push(await p.evaluate(() => window.__perf)); }
    const ft = (await p.evaluate(() => window.__ft)).sort((a, b) => a - b);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const avg = k => perf.slice(1).reduce((a, s) => a + s[k], 0) / (perf.length - 1);
    console.log(`${map.padEnd(7)} ${String(bench.foes).padStart(5)} ${String(bench.gems).padStart(4)} ${String(bench.fx).padStart(4)} | ${bench.draw.toFixed(2).padStart(7)} | ${avg('fps').toFixed(0).padStart(8)} ${avg('step').toFixed(1).padStart(8)} ${avg('draw').toFixed(1).padStart(8)} ${ft[Math.floor(ft.length * 0.99)].toFixed(0).padStart(13)}`);
  }
  if (errors.length) console.log('errors:', errors.slice(0, 5).join(' | '));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
