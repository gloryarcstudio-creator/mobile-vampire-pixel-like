// Bakes every sprite of src/sprites.js (each frame of each entry of SPRITES, the heroes' second looks and the item icons
// included) into one binary file Unity loads as a TextAsset: unity/Assets/Resources/Art/sprites.bytes.
//   node unity/Tools/spritebake.js            (run from anywhere; prints what it wrote)
// The sprites are made exactly as the browser makes them (same code, same seeds), so the port draws the same pixels.
//
// Format (little-endian):
//   "TWSP", u16 version (1), u16 sprite count
//   per sprite: u8 name length, name (UTF-8), u16 frame count
//     per frame: u16 w, u16 h, u8 palette size P (≤ 255), P × RGB, then w·h bytes: 0 = empty, k = palette colour k
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'unity', 'Assets', 'Resources', 'Art', 'sprites.bytes');

// sprites.js reads CONFIG/HEROES (config.js), makeRng (core.js) and PF (pixelforge.js)
const src = ['config', 'core', 'pixelforge', 'sprites'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n');
const { SPRITES } = new Function(src + '\nreturn { SPRITES };')();

const parts = [];
const u8 = v => { const b = Buffer.alloc(1); b.writeUInt8(v); parts.push(b); };
const u16 = v => { const b = Buffer.alloc(2); b.writeUInt16LE(v); parts.push(b); };
parts.push(Buffer.from('TWSP', 'ascii')); u16(1);
const names = Object.keys(SPRITES);
u16(names.length);
let frames = 0, pixels = 0;
for (const name of names) {
  const d = SPRITES[name], nb = Buffer.from(name, 'utf8');
  if (nb.length > 255) throw new Error('sprite name too long: ' + name);
  u8(nb.length); parts.push(nb); u16(d.n);
  for (let f = 0; f < d.n; f++) {
    const p = d.make(f), pal = [], idx = new Map(), body = Buffer.alloc(p.w * p.h);
    for (let i = 0; i < p.px.length; i++) {
      const c = p.px[i];
      if (!c) continue;
      if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`${name}[${f}]: colour ${c} is not #rrggbb`);
      const k = c.toLowerCase();
      if (!idx.has(k)) { pal.push(k); idx.set(k, pal.length); }
      body[i] = idx.get(k);
    }
    if (pal.length > 255) throw new Error(`${name}[${f}]: ${pal.length} colours`);
    u16(p.w); u16(p.h); u8(pal.length);
    for (const c of pal) { const n = parseInt(c.slice(1), 16); u8(n >> 16 & 255); u8(n >> 8 & 255); u8(n & 255); }
    parts.push(body);
    frames++; pixels += p.w * p.h;
  }
}
const buf = Buffer.concat(parts);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, buf);
console.log(`${names.length} sprites, ${frames} frames, ${pixels} pixels → ${path.relative(ROOT, OUT)} (${buf.length} bytes)`);
