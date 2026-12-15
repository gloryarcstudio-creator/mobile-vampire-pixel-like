// Draws a canvas scene (a JSON list of 2D-canvas calls) in headless Chromium and writes its pixels (RGBA, straight)
// as JSON, for `Parity canvas` to compare with Canvas2D.cs.
//   node js/canvas-ref.js SCENE.json OUT.json
'use strict';
const fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const scene = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const px = await page.evaluate(sc => {
    const c = document.createElement('canvas'); c.width = sc.w; c.height = sc.h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    let img = null;   // the scene's source image (sc.img: w, h, straight RGBA) for drawImage calls
    if (sc.img) {
      img = document.createElement('canvas'); img.width = sc.img.w; img.height = sc.img.h;
      const ig = img.getContext('2d'), d = ig.createImageData(sc.img.w, sc.img.h); d.data.set(sc.img.px); ig.putImageData(d, 0, 0);
    }
    for (const [m, ...a] of sc.calls) {
      if (m === 'set') g[a[0]] = a[1];
      else if (m === 'drawImage') g.drawImage(img, ...a);
      else if (m === 'radial') { const r = g.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]); for (const [t, col] of a[6]) r.addColorStop(t, col); g.fillStyle = r; }
      else g[m](...a);
    }
    return Array.from(g.getImageData(0, 0, sc.w, sc.h).data);
  }, scene);
  await browser.close();
  fs.writeFileSync(process.argv[3], JSON.stringify({ w: scene.w, h: scene.h, px }));
})();
