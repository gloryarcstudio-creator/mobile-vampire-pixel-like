// Records every field the simulation state takes, and the kinds of value in it, over many bot runs:
// the map from which the C# state classes are written.
//   node js/schema.js OUT.json [runs] [minutes]
'use strict';
const fs = require('fs');
const { loadSim, botInput, settle } = require('./sim');
const S = loadSim();
const OUT = process.argv[2], RUNS = +(process.argv[3] || 14), MIN = +(process.argv[4] || 22);
const part = +(process.env.PART || 0), parts = +(process.env.PARTS || 1);

const paths = {};        // path -> { kinds: {kind: n}, keys: {k: n} } for objects
const refs = {};         // path -> paths it shares an object with
const kind = v => v === null ? 'null' : v === undefined ? 'undefined' : Array.isArray(v) ? 'array' : v instanceof Map ? 'Map' : v instanceof Set ? 'Set' : typeof v === 'number' ? (Number.isNaN(v) ? 'NaN' : Number.isInteger(v) ? 'int' : 'num') : typeof v;
function note(p, k) { const P = paths[p] || (paths[p] = { kinds: {} }); P.kinds[k] = (P.kinds[k] || 0) + 1; return P; }
// objects whose keys are ids, not fields
const MAPLIKE = /^s\.(passives|boons|hurtBy|dmgBy|killsBy|killsW|killsWBanked|meta|meta\..*)$/;
function walk(v, p, seen) {
  const k = kind(v);
  const P = note(p, k);
  if (k === 'object' || k === 'array' || k === 'Map' || k === 'Set') {
    if (seen.has(v)) { (refs[p] || (refs[p] = {}))[seen.get(v)] = 1; return; }
    seen.set(v, p);
  }
  if (k === 'array') v.forEach(x => walk(x, p + '[]', seen));
  else if (k === 'Map') { for (const [a, b] of v) { note(p + '<key>', kind(a)); walk(b, p + '<>', seen); } }
  else if (k === 'Set') { for (const a of v) walk(a, p + '<>', seen); }
  else if (k === 'object') {
    const keys = P.keys || (P.keys = {});
    const ml = MAPLIKE.test(p);
    for (const [kk, x] of Object.entries(v)) {
      if (ml) { walk(x, p + '{}', seen); continue; }
      keys[kk] = (keys[kk] || 0) + 1;
      walk(x, p + '.' + kk, seen);
    }
  }
}

const maps = Object.keys(S.MAPS), heroes = Object.keys(S.HEROES), chals = Object.keys(S.CHALLENGES);
const plain = Object.keys(S.WEAPONS).filter(id => !S.WEAPONS[id].evolved), items = Object.keys(S.PASSIVES);
for (let r = part; r < RUNS; r += parts) {
  const rng = S.makeRng(9000 + r * 7919);
  for (let i = 0; i < 5; i++) rng();   // seeds side by side start alike: let them drift apart
  const pick = a => a[Math.floor(rng() * a.length)];
  const opts = { map: maps[r % maps.length], hero: heroes[(r * 5 + Math.floor(r / maps.length)) % heroes.length], god: true, challenges: rng() < 0.5 ? [pick(chals), pick(chals)] : [] };
  const s = S.createGame(r + 1, opts);
  s.view = { w: 260, h: 460 };
  // more weapons and items than a bot would pick, so their code runs
  for (let i = 0; i < 4; i++) { const id = pick(plain); if (!s.weapons.some(w => w.id === id) && s.weapons.length < 6) S.applyUpgrade(s, { kind: 'weapon', id, level: 1 }); }
  for (let i = 0; i < 4; i++) { const id = pick(items); const l = (s.passives[id] || 0) + 1; if (l <= S.PASSIVES[id].max) S.applyUpgrade(s, { kind: 'passive', id, level: l }); }
  const acts = [];
  let n = 0;
  while (s.t < MIN * 60) {
    S.stepGame(s, 1 / 60, botInput(s));
    settle(S, s, acts);
    if (s.won && !s.endless) S.enterEndless(s);
    if (++n % 20 === 0) walk(s, 's', new Map());
    s.events.length = 0;
  }
  walk(s, 's', new Map());
  process.stderr.write(`run ${r} ${opts.map} ${opts.hero} t ${Math.round(s.t)} foes ${s.enemies.length} kills ${s.kills}\n`);
}
fs.writeFileSync(OUT, JSON.stringify({ paths, refs }));
