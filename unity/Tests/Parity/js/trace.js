// Runs one scenario of the JavaScript simulation and writes what `Parity run` needs to replay it in C#:
// the scenario, the bot's input at every step and the hash of the canonical state after every step (after the
// driver's choices). With --dump K it also writes the full canonical state after step K (0: just made).
//   node js/trace.js OUT.json --seed 1 --map forest --hero wanderer --steps 3600 [--chal a,b] [--give bolt:1,might:2]
//                    [--dump K] [--god] [--to-shaft] [--to-echo] [--hush] [--to-plough] [--to-burr] [--to-leech]
'use strict';
const fs = require('fs');
const { loadSim, botInput, settle } = require('./sim');
const { canon, hash } = require('./canon');
const S = loadSim();
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = process.argv[2];
const sc = {
  seed: +arg('seed', 1), map: arg('map', 'forest'), hero: arg('hero', 'wanderer'), steps: +arg('steps', 600),
  challenges: arg('chal', '') ? arg('chal').split(',') : [], give: arg('give', '') ? arg('give').split(',') : [],
  god: process.argv.includes('--god'), view: [260, 460],
};
const dumpAt = arg('dump', null) === null ? -1 : +arg('dump'), toShaft = process.argv.includes('--to-shaft'), toEcho = process.argv.includes('--to-echo'), toBurr = process.argv.includes('--to-burr'), toLeech = process.argv.includes('--to-leech'), toHelm = process.argv.includes('--to-helm'), hush = process.argv.includes('--hush'), toPlough = process.argv.includes('--to-plough');

const s = S.createGame(sc.seed, { map: sc.map, hero: sc.hero, challenges: sc.challenges, god: sc.god });
s.view = { w: sc.view[0], h: sc.view[1] };
for (const g of sc.give) {   // as balance.js --give: a weapon at a level, or an item's levels one by one
  const [id, lv] = g.split(':'), kind = S.WEAPONS[id] ? 'weapon' : 'passive';
  if (id === 'omen') { s.omenOffer = [lv]; S.takeOmen(s, 0); s.events.length = 0; continue; }   // --give omen:strew: an omen kept from the start
  if (id === 'trait') { for (const k of Object.keys(S.CONFIG.elite.traits)) if (k !== lv && k !== 'ward') delete S.CONFIG.elite.traits[k]; continue; }   // --give trait:rewind: elites get only this gift (or the ward, where it can't)
  for (let l = kind === 'weapon' ? 1 : +lv || 1; l <= (+lv || 1); l++) S.applyUpgrade(s, { kind, id, level: l });
}
const inputs = [], hashes = [];
const dump = k => { if (k === dumpAt) fs.writeFileSync(OUT.replace(/\.json$/, '') + `.state${k}.json`, canon(s)); };
hashes.push(hash(canon(s))); dump(0);
for (let k = 1; k <= sc.steps && !s.over; k++) {
  const inp = botInput(s, toShaft, toEcho, hush, toPlough, toBurr, toLeech, toHelm);
  inputs.push([inp.x, inp.y]);
  S.stepGame(s, 1 / 60, inp);
  settle(S, s, []);
  if (s.won && !s.endless) S.enterEndless(s);
  hashes.push(hash(canon(s)));
  dump(k);
  s.events.length = 0;
}
fs.writeFileSync(OUT, JSON.stringify({ scenario: sc, inputs, hashes }));
console.log(`steps ${inputs.length}, t ${s.t.toFixed(2)}, foes ${s.enemies.length}, kills ${s.kills}, level ${s.level}` + (s.elkRages || s.elkLeft ? `, elks: angered ${s.elkRages}, charges ${s.elkCharges}, gored ${s.elkGored} (felled ${s.elkKills}), hero ${s.elkHits}, calmed ${s.elkCalmed}, gone ${s.elkLeft}` : '') + (s.toadSnaps ? `, spells snapped up by toads ${s.toadSnaps}` : '') + (s.harvUps ? `, reapers: sickles raised ${s.harvUps}, thrown ${s.harvThrows} (hero ${s.harvHits}, foes cut ${s.harvCuts}, felled ${s.harvKills}, dropped ${s.harvDrops})` : '') + (s.heronFlights ? `, herons: flights ${s.heronFlights}, strikes ${s.heronJabs} (hero ${s.heronHits}, foes ${s.heronFoes}, felled ${s.heronKills}, swallowed ${s.heronGulps})` : '') + (s.mfN ? `, misfires ${s.mfN} (struck ${s.mfHits}, felled ${s.mfKills})` : '') + (s.rookDives ? `, rooks at the glow ${s.rookDives} (pecked ${s.rookPecks})` : '') + (s.iceBreaks ? `, thin ice broken ${s.iceBreaks} (fell in ${s.iceDunks}, drowned ${s.iceKills})` : '') + (s.carrionN ? `, carrion ${s.carrionN} (vultures down ${s.carrionGlides}, landed ${s.carrionFeeds}, felled there ${s.carrionFelled})` : '') + (s.ploughN ? `, ploughs ${s.ploughN} (taken ${s.ploughTaken}), rings ${s.ploughRings}, burnt ${s.ploughHits}, felled ${s.ploughKills}` : '') + (s.crownShards ? `, crown shards ${s.crownShards}, hits ${s.crownHits}, kills ${s.crownKills}, home ${s.crownHome}, lost ${s.crownLost}` + (s.crownSplits ? `, splinters ${s.crownSplits} (kills ${s.crownKidKills})` : "") : "") + (s.leopardLeaps ? `, leopard springs ${s.leopardLeaps} (from behind ${s.leopardBack}, landed ${s.leopardHits})` : "") + (s.moleRuns ? `, blind diggers heard him ${s.moleRuns} (lost ${s.moleLost}, bites ${s.moleBites})` : "") + (s.leafMends ? `, plantain mendings ${s.leafMends} (put ${s.leafIn.toFixed(1)}, mended ${s.leafMended.toFixed(1)})` : '') + (s.burrThrown ? `, burrs thrown ${s.burrThrown} (stuck ${s.burrStuck}, most ${s.burrPeak}, heavier by ${s.burrExtra.toFixed(1)}, shed ${s.burrShed})` : '') + (s.veilShots ? `, veiled shots ${s.veilShots} (hit ${s.veilHits})` : "") + (s.strewN ? `, strew flares ${s.strewN} (foes ${s.strewFoes}, felled ${s.strewKills})` : "") + (s.rewindN || s.rewindBroken ? `, rewinds ${s.rewindN} (health back ${Math.round(s.rewindHeal)}, echoes broken ${s.rewindBroken})` : "") + (s.pendN ? `, pendulums ${s.pendN} (cuts ${s.pendCuts}, felled ${s.pendKills}, elites ${s.pendHits}, hero cut ${s.pendHurt})` : "") + (s.strawBurn ? `, straw burns ${s.strawBurn}` : '') + (s.crowHops ? `, scarecrow hops ${s.crowHops} (frozen ${s.crowFreezes}, bites ${s.crowBites})` : '') + (s.arrowStuck ? `, arrows stuck in foes ${s.arrowStuck} (felled ${s.arrowKills})` : '') + (s.bankShots ? `, shots buried in snowbanks ${s.bankShots}` : '') + (s.lshadeN ? `, long shadows ${s.lshadeN} (walkers held ${s.lshadeHeld})` : '') + (s.mothLit ? `, fire moths alight ${s.mothLit} (burst ${s.mothBursts}, on the hero ${s.mothHits}, felled ${s.mothKills}, set alight ${s.mothCaught})` : '') + (s.pipeN ? `, pipe tunes ${s.pipeN} (spellbound ${s.thralls}, bites ${s.thrallBites}, felled ${s.thrallKills}, passed ${s.thrallPassed}, fed ${s.pipeFed})` : '') + (s.tumbleN ? `, tumbleweeds ${s.tumbleN} (struck ${s.tumbleHits}, felled ${s.tumbleKills}, bursts ${s.tumbleBursts} felled ${s.tumbleBurstKills}, most ${s.tumbleBest}, young ${s.tumbleYoung})` : '') + (s.augerN ? `, augers ${s.augerN} (bored ${s.augerBores}, felled ${s.augerKills}, pulled out ${s.augerPulls}, struck bursting out ${s.augerLine} felled ${s.augerLineKills}, most ${s.augerBest})` : '') + (s.catRuns ? `, black cats ${s.catRuns} (tripped ${s.catTrips}, blows doubled ${s.catCrits}, felled jinxed ${s.catKills})` : '') + (s.hornBlows ? `, horn calls ${s.hornBlows} (foes thrown back ${s.hornFoes}, scared ${s.hornFrights}, best ${s.hornBest})` : '') + (s.scarSum ? `, scars ${s.scarSum.toFixed(2)} in all (most ${s.scarPeak.toFixed(2)}, now ${s.scar.toFixed(2)}, healed by ${s.scarHeals} levels)` : '') + (s.leechT ? `, leeches drank ${s.leechXp.toFixed(2)} over ${s.leechT.toFixed(2)} s (spilled ${s.leechSpills}, back ${s.leechBack.toFixed(2)})` : '') + (s.dwN ? `, dead trees ${s.dwN} (blows ${s.dwHits}, felled ${s.dwFelled}, foes under ${s.dwCrushed}, felled there ${s.dwKills}, hero ${s.dwHero}, sank back ${s.dwGone})` : '') + (s.rickN ? `, hay ricks ${s.rickN} (alight ${s.rickLit}, by a foe ${s.rickByFoe}, blown away ${s.rickGone}, foes set alight ${s.rickSet}, burnt ${s.rickKills}, tufts ${s.rickEmbers})` : '') + (s.pouchDrops ? `, heavy pouch emptied ${s.pouchDrops} (pace lost ${s.pouchSlow.toFixed(2)} s)` : '') + (s.yearTurns ? `, seasons turned ${s.yearTurns} (now ${s.yearSeason}, spring could mend ${s.yearSpring.toFixed(2)})` : '') + (s.dollPins ? `, wax doll: pins ${s.dollPins}, struck ${s.dollHits} (${s.dollKinds} kinds), felled ${s.dollKills}, best ${s.dollBest}` : '') + (s.helmN ? `, helmets ${s.helmN} (kicked ${s.helmKicks}, sent on ${s.helmChains}, stood again ${s.helmRises}, struck ${s.helmHits}, felled ${s.helmKills}, best ${s.helmBest})` : '') + (s.dewN ? `, sundews ${s.dewN} (ate ${s.dewEaten}, bit elites ${s.dewBites}, stung the hero ${s.dewHits}, bloomed ${s.dewBlooms}, withered ${s.dewWithers})` : '') + (s.stubN ? `, candle stubs ${s.stubN} (waxed ${s.stubStuck}, pricked for the wax ${s.stubPricked})` : ''));
