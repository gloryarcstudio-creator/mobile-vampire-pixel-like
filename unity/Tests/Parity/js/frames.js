// Runs one scenario of the JavaScript game in headless Chromium with the real renderer drawing every step (or every
// --draw-every n), and writes what `Parity frames` needs to do the same in C#: the scenario, the bot's input at every
// step, the hash of the canonical state after every step (after the draw: the renderer writes s.view) and the pixels
// of the low-res frame at the steps asked for. The clock (performance.now) moves 1000/60 ms a step; Math.random is 0.5.
//   node js/frames.js OUT.json --seed 1 --map forest --hero wanderer --steps 1800 --frames 300,600,…
//                    [--every 300] [--size 390x844] [--dpr 3] [--draw-every 1] [--chal a,b] [--give bolt:1] [--god] [--dump K]
//                    [--from K] (frames of --every from step K on) [--if-hazard sun] (keep a frame only while such a hazard is about; a flag works too: --if-hazard drop; so does a clock of the state: --if-hazard hatT, a list: rugs, a foe's state: load, an effect: doorbang; several: rugs,load,fly)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { botInput, botDash, settle, ROOT } = require('./sim');
const { canon, hash } = require('./canon');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = process.argv[2];
const steps = +arg('steps', 600), every = +arg('every', 0), size = arg('size', '390x844').split('x').map(Number);
const frames = arg('frames', '') ? arg('frames').split(',').map(Number) : [];
const from = +arg('from', 0), ifHazard = arg('if-hazard', ''), toShaft = process.argv.includes('--to-shaft'), toEcho = process.argv.includes('--to-echo'), hush = process.argv.includes('--hush'), toPlough = process.argv.includes('--to-plough'), toBurr = process.argv.includes('--to-burr'), toLeech = process.argv.includes('--to-leech'), toHelm = process.argv.includes('--to-helm'), toTea = process.argv.includes('--to-tea'), toDrake = process.argv.includes('--to-drake');
if (every) for (let k = every; k <= steps; k += every) if (k >= from && !frames.includes(k)) frames.push(k);
frames.sort((a, b) => a - b);
const sc = {
  seed: +arg('seed', 1), map: arg('map', 'forest'), hero: arg('hero', 'wanderer'), steps,
  challenges: arg('chal', '') ? arg('chal').split(',') : [], give: arg('give', '') ? arg('give').split(',') : [],
  god: process.argv.includes('--god'), view: [260, 460], size, dpr: +arg('dpr', 3), drawEvery: +arg('draw-every', 1), dump: +arg('dump', -1),
};

(async () => {
  const src = ['config', 'pixelforge', 'sprites', 'core', 'render'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n');
  const expose = 'window.__S = { createGame, stepGame, applyUpgrade, getUpgradeChoices, getEvolutions, takeOmen, closeShop, enterEndless, WEAPONS, ENEMIES, CONFIG, createRenderer }; window.__lava = lavaPools;';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: sc.dpr });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.setContent(`<!doctype html><html><body style="margin:0"><div id="box" style="width:${size[0]}px;height:${size[1]}px"><canvas id="c"></canvas></div></body></html>`);
  // the clock and Math.random pinned in the page itself: an addInitScript does not reach a page made by setContent, so
  // until 2026-12-20 the renderer here read the real clock (the vulture's bob, the wind) and a real Math.random (shake)
  await page.evaluate(() => { window.__now = 0; performance.now = () => window.__now; Math.random = () => 0.5; });
  // Chromium's Math.sin, exp, pow… differ from Node's in the last bit for 1–20% of inputs; the C# port (JsMath) follows
  // Node's V8, which computes them with fdlibm (src/base/ieee754.cc). That file built to WebAssembly (ieee754.wasm, see
  // ieee754-wasm.sh) takes their place here before the game's scripts run, so the page's sprites and simulation are Node's
  await page.evaluate(async b64 => {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const m = (await WebAssembly.instantiate(bytes)).instance.exports;
    for (const f of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'pow', 'log2', 'log10', 'log1p', 'expm1', 'cbrt', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'])
      Math[f] = m['m_' + f];
  }, fs.readFileSync(path.join(__dirname, 'ieee754.wasm')).toString('base64'));
  await page.addScriptTag({ content: '{\n' + src + '\n' + expose + '\n}' });
  // the driver and the canonical dump, as the node trace uses them; the hash leaves out what render.js writes on the
  // state for itself (an effect's seen/lines, a spark's hx/hy: C# keeps those internal, out of its dump)
  await page.addScriptTag({ content: 'var plN = -1, plA = 0, TO_STOVE = ' + process.argv.some(a => a.includes('find:emelya')) + ', TO_NAIL = ' + process.argv.includes('--to-nail') + ', TO_SWAT = ' + process.argv.some(a => a.includes('find:swatter')) + ';\n' + [botInput, botDash, settle, canon, hash].map(f => f.toString()).join('\n') + `
    const SKIP = new Set(['grid']);
    const gone = v => v === undefined || v === null || v === false || typeof v === 'function' || (typeof v === 'number' && Number.isNaN(v));
    window.__canonText = s => {
      const kept = [];
      for (const f of s.fx) for (const k of ['seen', 'lines']) if (k in f) { kept.push([f, k, f[k]]); delete f[k]; }
      for (const j of s.jolts || []) for (const k of ['hx', 'hy']) if (k in j) { kept.push([j, k, j[k]]); delete j[k]; }
      const t = canon(s);
      for (const [o, k, v] of kept) o[k] = v;
      return t;
    };
    window.__canonHash = s => {
      const kept = [];
      for (const f of s.fx) for (const k of ['seen', 'lines']) if (k in f) { kept.push([f, k, f[k]]); delete f[k]; }
      for (const j of s.jolts || []) for (const k of ['hx', 'hy']) if (k in j) { kept.push([j, k, j[k]]); delete j[k]; }
      const h = hash(canon(s));
      for (const [o, k, v] of kept) o[k] = v;
      return h;
    };
    window.__botInput = botInput; window.__settle = settle; window.__toShaft = ${toShaft}; window.__toEcho = ${toEcho}; window.__hush = ${hush}; window.__toPlough = ${toPlough}; window.__toBurr = ${toBurr}; window.__toLeech = ${toLeech}; window.__toHelm = ${toHelm}; window.__toTea = ${toTea}; window.__toDrake = ${toDrake}; window.__toBall = ${process.argv.includes('--to-ball')}; window.__toRug = ${process.argv.includes('--to-rug')}; window.__toFoes = ${process.argv.includes('--to-foes')}; window.__toFork = ${process.argv.includes('--to-fork')}; window.__toToy = ${process.argv.includes('--to-toy')}; window.__toGoose = ${process.argv.includes('--to-goose')}; window.__toBeads = ${process.argv.includes('--to-beads')}; window.__toDoors = ${process.argv.includes('--to-doors')}; window.__toLapta = ${process.argv.includes('--to-lapta')}; window.__toSoul = ${process.argv.includes('--to-soul')}; window.__toBalloon = ${process.argv.includes('--to-balloon')}; window.__toGrief = ${process.argv.includes('--to-grief')}; window.__toSaw = ${process.argv.includes('--to-saw')}; window.__toKnife = ${process.argv.includes('--to-knife')}; window.__toTurnip = ${process.argv.includes('--to-turnip')}; window.__toAnvil = ${process.argv.includes('--to-anvil')}; window.__toLamp = ${process.argv.includes('--to-lamp')}; window.__toSaucer = ${process.argv.includes('--to-saucer')}; window.__toCrane = ${process.argv.includes('--to-crane')}; window.__toSwans = ${process.argv.includes('--to-swans')}; window.__toSphinx = ${process.argv.includes('--to-sphinx')}; window.__toLode = ${process.argv.includes('--to-lode')}; window.__toMilk = ${process.argv.includes('--to-milk')}; window.__toRooster = ${process.argv.includes('--to-rooster')}; window.__toUhvat = ${process.argv.includes('--to-uhvat')}; window.__toSkalka = ${process.argv.includes('--to-skalka')}; window.__toSieve = ${process.argv.includes('--to-sieve')}; window.__toLeshy = ${process.argv.includes('--to-leshy')}; window.__toSea = ${process.argv.includes('--to-sea')}; window.__toScamp = ${process.argv.includes('--to-scamp')}; window.__toDivo = ${process.argv.includes('--to-divo')}; window.__toRod = ${process.argv.includes('--to-rod')}; window.__toUzda = ${process.argv.includes('--to-uzda')}; window.__toWeep = ${process.argv.includes('--to-weep')}; window.__toGossip = ${process.argv.includes('--to-gossip')}; window.__toPhoto = ${process.argv.includes('--to-photo')}; window.__toCrock = ${process.argv.includes('--to-crock')}; window.__toZhmur = ${process.argv.includes('--to-zhmur')}; window.__toBrush = ${process.argv.includes('--to-brush')}; window.__toKolob = ${process.argv.includes('--to-kolob')}; window.__toApple = ${process.argv.includes('--to-apple')}; window.__toRope = ${process.argv.includes('--to-rope')}; window.__toFlax = ${process.argv.includes('--to-flax')}; window.__toKasha = ${process.argv.includes('--to-kasha')}; window.__toSneeze = ${process.argv.includes('--to-sneeze')}; window.__toBow = ${process.argv.includes('--to-bow')}; window.__toPave = ${process.argv.includes('--to-pave')}; window.__toPyatak = ${process.argv.includes('--to-pyatak')}; window.__toStilt = ${process.argv.includes('--to-stilt')}; window.__dash = ${process.argv.includes('--dash')} ? botDash : () => false;` });
  if (errors.length) throw new Error(errors.join('\n'));
  await page.evaluate(sc => {
    const S = window.__S;
    const s = S.createGame(sc.seed, { map: sc.map, hero: sc.hero, challenges: sc.challenges, god: sc.god });
    s.view = { w: sc.view[0], h: sc.view[1] };
    for (const g of sc.give) {
      const [id, lv] = g.split(':'), kind = S.WEAPONS[id] ? 'weapon' : 'passive';
      if (id === 'omen') { s.omenOffer = [lv]; S.takeOmen(s, 0); s.events.length = 0; continue; }   // --give omen:strew: an omen kept from the start
      if (id === 'find') { S.CONFIG.props.drops = [[lv, 1]]; S.CONFIG.props.first = 5; S.CONFIG.props.every = 8; S.CONFIG.props.max = 5; continue; }   // --give find:seine: every lantern holds this find
      if (id === 'soon') { S.ENEMIES[lv].from = 5; S.ENEMIES[lv].weight *= 4; continue; }   // --give soon:castle: this foe from the start, and often
      if (id === 'tough') { S.CONFIG.elite.hpMul = +lv; continue; }   // --give tough:30
      if (id === 'often') { S.CONFIG.elite.every = +lv; s.nextElite = +lv; continue; }   // --give often:15: an elite every 15 s
  if (id === 'trait') { for (const k of Object.keys(S.CONFIG.elite.traits)) if (k !== lv && k !== 'ward') delete S.CONFIG.elite.traits[k]; continue; }   // --give trait:rewind: elites get only this gift (or the ward, where it can't)
      for (let l = kind === 'weapon' ? 1 : +lv || 1; l <= (+lv || 1); l++) S.applyUpgrade(s, { kind, id, level: l });
    }
    window.__s = s; window.__k = 0; window.__inputs = []; window.__hashes = [window.__canonHash(s)];
    window.__r = S.createRenderer(document.getElementById('c'));
  }, sc);
  const out = { scenario: sc, inputs: [], hashes: [], frames: [] };
  let at = 0;
  for (const K of [...frames, steps]) {
    if (K <= at) continue;
    const res = await page.evaluate(({ K, sc, ifHazard }) => {
      const S = window.__S, s = window.__s;
      while (window.__k < K && !s.over) {
        const k = ++window.__k;
        const inp = window.__botInput(s, window.__toShaft, window.__toEcho, window.__hush, window.__toPlough, window.__toBurr, window.__toLeech, window.__toHelm, window.__toTea, window.__toDrake, window.__toBall, window.__toRug, window.__toFoes, window.__toFork, window.__toToy, window.__toGoose, window.__toBeads, window.__toDoors, window.__toLapta, window.__toSoul, window.__toBalloon, window.__toGrief, window.__toSaw, window.__toKnife, window.__toTurnip, window.__toAnvil, window.__toLamp, window.__toSaucer, window.__toCrane, window.__toSwans, window.__toFlax, window.__toKasha, window.__toSneeze, window.__toBow, window.__toPave, window.__toPyatak, window.__toStilt, window.__toSphinx, window.__toLode, window.__toMilk, window.__toRooster, window.__toUhvat, window.__toKolob, window.__toApple, window.__toRope, window.__toSkalka, window.__toCrock, window.__toZhmur, window.__toBrush, window.__toSieve, window.__toLeshy, window.__toUzda, window.__toWeep, window.__toScamp, window.__toSea, window.__toGossip, window.__toDivo, window.__toRod, window.__toPhoto);
        if (window.__dash(s)) inp.dash = true;
        window.__inputs.push(inp.dash ? [inp.x, inp.y, 1] : [inp.x, inp.y]);
        S.stepGame(s, 1 / 60, inp);
        window.__settle(S, s, []);
        if (s.won && !s.endless) S.enterEndless(s);
        window.__now += 1000 / 60;
        if (k % sc.drawEvery === 0) window.__r.draw(s, null, 0.5, 0);
        window.__hashes.push(window.__canonHash(s));
        if (k === sc.dump) window.__dumpText = window.__canonText(s);
        s.events.length = 0;
      }
      const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let bin = ''; for (let i = 0; i < d.length; i += 8192) bin += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
      return { k: window.__k, w: c.width, h: c.height, rgba: btoa(bin), over: s.over, has: !ifHazard || ifHazard.split(',').some(w => s[w] > 0 || s.fx.some(f => f.type === w) || (s.grief && s.grief.st === w) || (w === 'sawair' && s.enemies.some(e => e.sawFly)) || (w === 'sawslamming' && s.saw && s.saw.sl < 0.4) || (Array.isArray(s[w]) ? s[w].length > 0 : !!s[w] && typeof s[w] === 'object') || s.enemies.some(e => !e.dead && (e.state === w || e.blnSt === w || e.mntSt === w)) || s.hazards.some(z => !z.dead && (z.kind === w || z[w] === true))) };
    }, { K, sc, ifHazard });
    at = res.k;
    if (frames.includes(K) && res.k === K && res.has) out.frames.push({ k: res.k, w: res.w, h: res.h, rgba: res.rgba });
    if (res.over) break;
  }
  if (sc.dump >= 0) fs.writeFileSync(OUT.replace(/\.json$/, '') + `.state${sc.dump}.json`, await page.evaluate(() => window.__dumpText));
  out.inputs = await page.evaluate(() => window.__inputs);
  out.hashes = await page.evaluate(() => window.__hashes);
  if (errors.length) throw new Error(errors.join('\n'));
  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`steps ${out.inputs.length}, frames ${out.frames.map(f => f.k).join(',')} (${out.frames[0] ? out.frames[0].w + '×' + out.frames[0].h : '-'})`);
})().catch(e => { console.error(e); process.exit(1); });
