// node js/appicon.js OUT.png [hero]: the HTML version's app icon (title.js iconURL at 1 px a pixel) from Chromium,
// to compare with `Parity appicon`'s icon45.png. The page gets V8's fdlibm math as in frames.js, so the sprites match.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..', '..');
const out = process.argv[2] || '/tmp/icon45-js.png', hero = process.argv[3] || 'hero';

(async () => {
  const src = ['config', 'pixelforge', 'sprites', 'core', 'render', 'title'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.setContent('<!doctype html><html><body><canvas id="c"></canvas></body></html>');
  await page.evaluate(async b64 => {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const m = (await WebAssembly.instantiate(bytes)).instance.exports;
    for (const f of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'pow', 'log2', 'log10', 'log1p', 'expm1', 'cbrt', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'])
      Math[f] = m['m_' + f];
  }, fs.readFileSync(path.join(__dirname, 'ieee754.wasm')).toString('base64'));
  await page.addScriptTag({ content: '{\n' + src + '\nwindow.__icon = h => createTitleArt(createRenderer(document.getElementById("c"))).iconURL(h, 1);\n}' });
  const url = await page.evaluate(h => window.__icon(h), hero);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', out);
  await browser.close();
})();
