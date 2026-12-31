// Banks a run into the progress between runs (sr_meta) with core.js's meta functions and writes the canonical JSON of
// every result, for `Parity meta` to do the same in C#: the run of a trace from js/trace.js is replayed with its
// inputs, banked halfway (a quit) and at the end (a fall or a win, the second time through the chronicle line of the
// first), with the achievements, errands, mastery, bestiary and records each time; then the day's errands of a month,
// the maps of every foe, and the shrine, map and hero shops.
//   node js/metacheck.js TRACE.json OUT.json
'use strict';
const fs = require('fs');
const { loadSim, settle } = require('./sim');
const { canon } = require('./canon');
const S = loadSim();
const tr = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), sc = tr.scenario;
const META0 = fs.readFileSync(require('path').join(__dirname, 'meta0.json'), 'utf8');
const meta = JSON.parse(META0);
meta.quests = S.questPlan('2026-12-15', meta);

const s = S.createGame(sc.seed, { map: sc.map, hero: sc.hero, challenges: sc.challenges, god: sc.god });
s.view = { w: sc.view[0], h: sc.view[1] };
for (const g of sc.give) {
  const [id, lv] = g.split(':'), kind = S.WEAPONS[id] ? 'weapon' : 'passive';
  if (id === 'omen') { s.omenOffer = [lv]; S.takeOmen(s, 0); s.events.length = 0; continue; }   // as js/trace.js
  if (id === 'find') { S.CONFIG.props.drops = [[lv, 1]]; S.CONFIG.props.first = 5; S.CONFIG.props.every = 8; S.CONFIG.props.max = 5; continue; }
  if (id === 'trait') { for (const k of Object.keys(S.CONFIG.elite.traits)) if (k !== lv && k !== 'ward') delete S.CONFIG.elite.traits[k]; continue; }
  if (id === 'soon') { S.ENEMIES[lv].from = 5; S.ENEMIES[lv].weight *= 4; continue; }
  if (id === 'tough') { S.CONFIG.elite.hpMul = +lv; continue; }
  if (id === 'often') { S.CONFIG.elite.every = +lv; s.nextElite = +lv; continue; }
  for (let l = kind === 'weapon' ? 1 : +lv || 1; l <= (+lv || 1); l++) S.applyUpgrade(s, { kind, id, level: l });
}
const out = { banks: [] };
function bank(result) {
  const r = {};
  r.stats = S.runStats(s, meta);
  r.aims = Object.keys(S.ACHIEVEMENTS).map(id => { const a = S.aimState(s, meta, id); return [id, a.v, a.goal, a.need, !!a.lost, a.live]; });   // Цель забега
  r.near = S.aimNear(s, meta);
  r.ach = S.checkAchievements(s, meta);
  r.quests = S.checkQuests(s, meta);
  r.mastNow = S.masteryOfRun(s, meta);
  r.mast = S.bankMastery(s, meta);
  S.bankArms(s, meta);
  S.bankBeasts(s, meta, result === 'fall');
  const e = S.chronicleEntry(s, result, '2026-12-15', Math.round(s.gold * 1.5));
  r.entry = JSON.parse(JSON.stringify(e));
  S.bankChronicle(s, meta, e);
  S.bankAim(s, meta);
  r.maps = S.mapsEarned(meta, s.t);
  r.heroesWon = S.heroesWon(meta, s); r.evos = S.evolutionsKnown(meta, s); r.beasts = S.beastsKnown(meta, s); r.witnessed = S.witnessed(meta);
  r.recs = S.runRecords(meta); r.heroRecs = S.heroRecs(meta);
  r.meta = JSON.parse(JSON.stringify(meta));
  out.banks.push(r);
}
const steps = tr.inputs.length, half = Math.floor(steps / 2);
for (let k = 1; k <= steps && !s.over; k++) {
  const inp = tr.inputs[k - 1];
  S.stepGame(s, 1 / 60, { x: inp[0], y: inp[1], dash: inp.length > 2 });
  settle(S, s, []);
  if (s.won && !s.endless) S.enterEndless(s);
  s.events.length = 0;
  if (k === half) bank('quit');
}
bank(s.won ? 'night' : 'fall');
out.armsOfRun = S.armsOfRun(s);
out.plans = [];
for (let d = 1; d <= 30; d++) out.plans.push(S.questPlan('2026-11-' + String(d).padStart(2, '0'), meta));
out.beastMaps = Object.keys(S.ENEMIES).map(id => S.beastMaps(id));
out.ranks = [0, 999, 1000, 4999, 5000, 19999, 20000, 1e6].map(S.masteryRank);
out.hashes = ['', 'a', 'quests:2026-12-15', 'Сумеречный рубеж'].map(S.strHash);
out.buys = [];
meta.gold = 5000;
for (const id in S.SHRINE) { out.buys.push(S.shrineCanBuy(meta, id), S.shrineBuy(meta, id), S.shrineBuy(meta, id)); }
for (const id in S.MAPS) { out.buys.push(S.mapUnlocked(meta, id), S.mapBuy(meta, id)); }
for (const id in S.HEROES) { out.buys.push(S.heroUnlocked(meta, id), S.heroBuy(meta, id)); }
out.metaEnd = meta;
fs.writeFileSync(process.argv[3], canon(out));
console.log(`banked twice (t ${s.t.toFixed(1)}, ${out.banks[1].ach.length + out.banks[0].ach.length} achievements), gold left ${meta.gold}`);
