// Plays every sound effect, theme and map's air of src/audio.js in headless Chromium's OfflineAudioContext and writes
// their loudness envelopes (RMS and zero crossings per 10 ms), for `Parity sound` to compare with Core/Sound.
//   node js/sound.js OUT.json [name,name…] [--raw]
// The samples themselves go to OUT.raw/NAME.f32 (float32, trailing silence cut), for Parity to compare window by window
// (both use the same seeded Math.random, so even the noise matches); --raw also puts them in the JSON, and Parity
// then writes the two side by side.
// A sound is `sfx:NAME` (2 s, its SFX entry alone, a fresh synth each), `track:NAME` (8 s, as renderTrack plays it),
// `amb:MAP` / `amb:MAP/dusk` (8 s, as renderAmb plays it).
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..', '..');

let src = fs.readFileSync(path.join(ROOT, 'src', 'audio.js'), 'utf8');
// the offline renders hand their samples back, and one more for a single sound
src = src.split('return { rms: Math.sqrt(sum / d.length), peak };').join('return { rms: Math.sqrt(sum / d.length), peak, d };');
const hook = `
  function renderSfx(name, seconds) {
    const off = new OfflineAudioContext(1, Math.round(44100 * seconds), 44100);
    ctx = off; on = true;
    bus = off.createGain(); bus.gain.value = 1; bus.connect(off.destination);
    ambBus = off.createGain(); ambBus.gain.value = 1; ambBus.connect(bus);
    musicBus = off.createGain(); musicBus.gain.value = 0.7; musicBus.connect(off.destination);
    ambNoise = null;
    noise = off.createBuffer(1, 22050, 44100);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    SFX[name][1]();
    return off.startRendering().then(b => ({ d: b.getChannelData(0) }));
  }
  window.__render = { renderSfx, renderTrack, renderAmb, sfx: Object.keys(SFX), tracks: Object.keys(MUSIC), maps: Object.keys(AMB).map(m => [m, !!AMB[m].dusk]) };
  return { unlock,`;
if (!src.includes('  return { unlock,')) throw new Error('audio.js changed: no return { unlock,');
src = src.replace('  return { unlock,', hook);

(async () => {
  const raw = process.argv.includes('--raw'), args = process.argv.slice(2).filter(a => a !== '--raw');
  const out = args[0], only = args[1] ? new Set(args[1].split(',')) : null;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', e => console.error('page error:', e.message));
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: src + '\ncreateAudio();' });
  const res = await page.evaluate(async ([onlyList, raw]) => {
    const only = onlyList && new Set(onlyList);
    const env = d => {   // 10 ms windows: rms and zero crossings (same as SoundCheck.cs's Envelope)
      const W = 441, n = Math.floor(d.length / W), rms = [], zc = [];
      let sum = 0, peak = 0;
      for (let w = 0; w < n; w++) {
        let s = 0, z = 0;
        for (let i = w * W; i < (w + 1) * W; i++) { s += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
        // crossings with a little hysteresis (a third of the window's RMS), so ripple near zero doesn't count
        const r = Math.sqrt(s / W), th = r / 3;
        let sg = 0;
        for (let i = w * W; i < (w + 1) * W; i++) { const g = d[i] > th ? 1 : d[i] < -th ? -1 : 0; if (g && g !== sg) { if (sg) z++; sg = g; } }
        sum += s; rms.push(+r.toPrecision(5)); zc.push(z);
      }
      return { rms, zc, all: Math.sqrt(sum / (n * W)), peak };
    };
    const mulberry32 = a => () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const R = window.__render, list = [];
    for (const n of R.sfx) list.push('sfx:' + n);
    for (const n of R.tracks) list.push('track:' + n);
    for (const [m, dusk] of R.maps) { list.push('amb:' + m); if (dusk) list.push('amb:' + m + '/dusk'); }
    const res = {};
    for (const k of list) {
      if (only && !only.has(k)) continue;
      Math.random = mulberry32(1);   // the same as Audio.Render.cs's, so the noise and the random picks match
      createAudio();   // a fresh synth: the sounds that count (crystals, strings, lights) start from the bottom
      const r = window.__render, [kind, name] = k.split(':');
      let p;
      if (kind === 'sfx') p = r.renderSfx(name, 2);
      else if (kind === 'track') p = r.renderTrack(name, 8);
      else { const [m, dusk] = name.split('/'); p = r.renderAmb(m, !!dusk, 8); }
      const d = (await p).d;
      res[k] = env(d);
      let n = d.length; while (n > 0 && d[n - 1] === 0) n--;
      const u8 = new Uint8Array(d.buffer, 0, n * 4);
      let bin = '';
      for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      res[k].f32 = btoa(bin);
      if (raw) res[k].raw = Array.from(d);
    }
    return res;
  }, [only && [...only], raw]);
  await browser.close();
  const dir = out.replace(/\.json$/, '') + '.raw';
  fs.mkdirSync(dir, { recursive: true });
  for (const k in res) { fs.writeFileSync(path.join(dir, k.replace(/[:/]/g, '_') + '.f32'), Buffer.from(res[k].f32, 'base64')); delete res[k].f32; }
  fs.writeFileSync(out, JSON.stringify(res));
  console.log(Object.keys(res).length + ' sounds → ' + out);
})();
