// Writes src/config.js's tables as canonical JSON, for `Parity data` to compare with the C# tables.
// Canonical: keys sorted, but tables keyed by id in their own order; false, null and undefined left out (C# cannot tell them from a missing field);
// rows of mixed scalars stay arrays; PASSIVES.*.with always an array.
//   node js/datadump.js OUT [src/config.js]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = process.argv[3] || path.join(__dirname, '..', '..', '..', '..', 'src', 'config.js');
const src = fs.readFileSync(file, 'utf8');
const names = [...src.matchAll(/^const ([A-Za-z_][A-Za-z_0-9]*)/gm)].map(m => m[1]);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src + '\n;this.__ = {' + names.join(',') + '};', ctx);
const C = ctx.__;
for (const p of Object.values(C.PASSIVES)) if (p.with !== undefined) p.with = [].concat(p.with);
// tables keyed by id keep their key order (it is part of what a seed means); other objects are sorted
const TABLES = new Set(['WEAPONS', 'WEAPONS_EVOLVED', 'PASSIVES', 'SHRINE', 'ENEMIES', 'LORE', 'MAPS', 'HEROES', 'OMENS', 'BOONS',
  'TIPS', 'QUESTS', 'ACHIEVEMENTS', 'CHALLENGES', 'CONFIG.elite.traits', 'CONFIG.trader.wares']);
function canon(v, at) {
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(x => canon(x, at + '[]')).join(',') + ']';
  const ks = Object.keys(v).filter(k => v[k] !== undefined && v[k] !== null && v[k] !== false && typeof v[k] !== 'function');
  if (!TABLES.has(at)) ks.sort();
  return '{' + ks.map(k => JSON.stringify(k) + ':' + canon(v[k], at ? at + '.' + k : k)).join(',') + '}';
}
const top = {};
for (const n of names) if (typeof C[n] !== 'function') top[n] = C[n];
fs.writeFileSync(process.argv[2], canon(top, ''));
console.log('wrote', process.argv[2]);
// the two functions, at every level the game can reach: OUT with .fn for its extension
let fn = '';
for (let l = 1; l <= 400; l++) fn += String(C.CONFIG.xpForLevel(l)) + ',';
for (const id of Object.keys(C.SHRINE)) for (let l = 1; l <= 12; l++) fn += String(C.shrineCost(id, l)) + ',';
fs.writeFileSync(process.argv[2].replace(/\.[^./]*$/, '') + '.fn', fn);
