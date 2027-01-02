// Loads the JavaScript simulation (src/config.js + src/core.js) headless, as tools/balance.js does, and a plain bot to
// drive it: runs from the gems it wants and the foes near it, takes the first card, the first omen, never shops.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..', '..');

function loadSim() {
  const src = ['config', 'core'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n');
  const names = [...src.matchAll(/^(?:const|function|let) ([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  const S = new Function(src + '\nreturn {' + [...new Set(names)].join(',') + '};')();
  globalThis.__lava = S.lavaPools;   // for the bot (--to-drake); frames.js sets it in the page
  return S;
}

// a deterministic bot: flee foes within 80, drift toward the nearest gem
// `toShaft` (trace/frames --to-shaft): while an old shaft (Старая штольня) is open and will take him, walk into the nearer
// mouth, so its run underground, the burst and its fall show up in a trace
// `toEcho` (--to-echo): walk into the nearest ripe echo of a rewind elite (Возвратная элита) within 150, so the
// echo breaking shows up in a trace
// `hush` (--hush): a blind digger (Слепыш) running at him within 90: stand still; one listening or sniffing within 60:
// creep, the stick a quarter out (so its listening, sniffing and the creeping hero show up in a trace)
// `toPlough` (--to-plough): walk to a ghost plough (Обережная борозда); held, walk round in a ring, the heading turning
// 1.45 rad a second (kept here, out of the state), so its furrow and the rings it closes show up in a trace
// `toBurr` (--to-burr): walk onto the nearest burr lying within 60, else toward a burr elite (Репейная элита) within 150
// that is winding up, so burrs sticking, heavier wounds and burrs falling off show up in a trace
// `toBall` (--to-ball): rolls the ball of snow (Снеговик) round in a ring
// `toRug` (--to-rug): waits by a wild carpet shot down, then steps on it and flies in a curve
// `toFoes` (--to-foes): goes at the nearest foe while he holds a hewing sword
// `toToy` (--to-toy): round the nearest wind-up elite (Заводная элита) within 130, so her spring breaks
// `toGoose` (--to-goose): two gaggles of three (Гуси) he turns on once they are within 60, so they bolt through the crowd
// `toDoors` (--to-doors): two pairs of three of Элита-привратница he slams, once they have stood open 1.2 s: at the nearest of the two doors
// `toTurnip` (--to-turnip): keeps by the turnip and takes hold of the row's end: with six in it, with ten, having tugged too soon first; every fourth he keeps away from and leaves to them
// `toKnife` (--to-knife): treads on Волкодлак's stump: one at once, the next with the wolf lying by, the next after it has got up twice; every fourth he leaves alone
// `toLode` (--to-lode): of four lodestone beetles he steps off the lanes of the first and picks up his iron, stands in the lanes of the second, only steps aside for the third, pays the fourth no heed
// `toSphinx` (--to-sphinx): answers all the sphinx's riddles; the next time one right, then a wrong one and stands under the paw; the third time he pays it no heed; the fourth is wrong at once and runs
// `toSwans` (--to-swans): brings the frog tsarevna her arrow and conducts the first dance (left, right, left…), stands now and then in the second; the third time he keeps the arrow, every fourth he leaves it
// `toFlax` (--to-flax): Полудница: tells her the tale of the flax to the end every other time; the second time he stops after three signs and stands under her sickle, the fourth he tells nothing and runs
// `toAnvil` (--to-anvil): goes to the anvil and gets out from under the hammer (every third blow with a dash); the second time he stays under one blow, the third he leaves after two, every fourth he leaves alone
// `toSaw` (--to-saw): waits near the high end of the plank till 2, 5, 1 or 7 of them sit (in turns), then treads on it, every third time in a dash; every fourth plank he leaves alone
// `toGrief` (--to-grief): runs its ring with Горе near (one way, then the other), lets it climb on his neck every third time and shakes it off 3 s later; one ring of five he breaks off half-way
// `toBalloon` (--to-balloon): kicks Надутая элита three times of four, awaits her darts standing still the fourth and steps aside from the second of them
// `toLapta` (--to-lapta): into the ring of four balls of five that Элита с лаптой bats at him, so he bats them back and she misses; the fifth he awaits standing still
// `toSoul` (--to-soul): «Душа нараспашку»: to the soul's sparks, then up to the line; every third time with one left behind, every fourth he stays away till he freezes
// `toBeads` (--to-beads): while he has the health for it, at the nearest foe until Стеклянные бусы snap, then after the beads one by one
// `toFork` (--to-fork): down a road of each stone of «Распутье»: the sword's, the coins', the heart's, then one stone left alone
// `toLeech` (--to-leech): walk toward a leech elite (Элита-пиявка) within 160 and stand 24 off it, so its drinking, the
// drained bar and its spill when it falls show up in a trace
let plN = -1, plA = 0;
// `--dash` (trace, frames): a dash every 4 s, and at every second try of an elite to trade places with him (Элита-подменыш;
// the first it lets through), so dashes and broken threads show up too; recorded as a third number of that step's input
function botDash(s) {
  if (s.dashCd > 0 || s.hero.dashT > 0) return false;
  const e = s.enemies.find(o => o.swapT > 0 && !o.dead);
  return e ? e.swapT < 0.4 && (s.swaps + s.swapSnaps) % 2 === 1 : Math.floor(s.t * 60) % 240 === 0;
}
// `toLamp` (--to-lamp): Джинн: rubs one lamp as soon as it is out, stands between the palms by the next and rubs it once he is felled, runs from the third till it is far behind; every fourth he leaves alone
// `toSaucer` (--to-saucer): Яблочко на блюдечке: swings the apple at the crowd, runs the way it rolls; with every third saucer he stands, with every fourth he does as he likes
// `toRope` (--to-rope): Элита со скакалкой: up to her while she has none; then to and fro under the rope while it is up; every fourth rope he stands on the line and is whipped
// `toApple` (--to-apple): Молодильное яблоко: he goes after the nearest child; every fourth apple he runs off instead and they grow up again
// `toKolob` (--to-kolob): Колобок: he runs close past the nearest foe; in a roll, by its number: lets the stick go; turns at the nearest foe not struck yet; holds one way; weaves
// `toBrush` (--to-brush): Элита-рисовальщица: up to her while she does not paint; then over the wet pictures one after another, and to and fro over her; every fourth time he lets the men get up
// `toZhmur` (--to-zhmur): Платок для жмурок: before a game he goes to where the foes are; then he walks round him who is «it», one way or the other by its number; every fourth game he walks into his arms
// `toCrock` (--to-crock): Горшеня: with the pot ready he walks up to the nearest foe and stops; under it, by its number: till it bursts by itself; a second and a half; hardly at all; dashes out of it
// `toPhoto` (--to-photo): Элита-светописец: to her; then, by the number of the picture: brings the frame upon her and steps aside; stays in it; into the thick of the foes and aside once it has clicked; a dash through the flash; away from the box for good
// `toGossip` (--to-gossip): Элита-сплетница: near her till she whispers; then, by the word's number: through the thread the word is on, again and again; through the one after it; stands where he is and hears them come; runs round the crowd and plucks nothing on purpose
// `toWeep` (--to-weep): Элита-несмеяна: up to her while she does not weep; then, by the fit's number: skids through her puddles; stands and lets the crowd come through them; runs off from the crowd and lets her howl, in the ring
// `toUzda` (--to-uzda): Уздечка: to the foes when it is ready; in the saddle, by the ride's number: sharp turns; straight on; off at a dash; round and round on one spot, then he stands
// `toRod` (--to-rod): Удочка: to the foes till one bites; then, by the number of the fishing: away from the fish, away with a dash, after it (slips), away but standing half the time
// `toDivo` (--to-divo): Птичница: into the crowd, now and then in circles or past it; once the string is long she runs after the last of it, but every fourth nine seconds she lets them come off by themselves
// `toScamp` (--to-scamp): Пострел: into the crowd, now and then in circles; through the «ручеёк» to its end, but every fourth seven seconds he strays from it
// `toSea` (--to-sea): Море в бутылке: to the foes when it is ready; then, by the game's number: with every wave into the thick of them and from figure to figure; a new way for each wave; he stands; off he runs and touches none
// `toLeshy` (--to-leshy): Леший: by the clock, seven seconds each: into the crowd; round in circles; away from all; stands still
// `toSieve` (--to-sieve): Решето: while a sieve hangs he, by its number, jerks to and fro; runs in zigzags; round in circles; stands still
// `toSkalka` (--to-skalka): Скалка: while a pin comes home he, by its number, runs across its way; round in circles; stands still; runs away from it
// `toUhvat` (--to-uhvat): Ухват: with a load he runs, by the jab's number: straight at the nearest foe; round in circles; away from the crowd; stands still
// `toRooster` (--to-rooster): Третьи петухи: by the dawn's number: goes his own way; into the light and stays there; in and out again; away from the sun
// `toCrane` (--to-crane): Журавлиный клин: every third flock he lets go by, the rest he runs to meet
// `toMilk` (--to-milk): Крынка молока: by the river's number: pours it in a ring and keeps inside; pours it out straight and walks back along it; winds across his own river; stands still half
// the time, and then goes his own way
// `toKasha` (--to-kasha): Горшочек каши: by the pot's number: stays about and tells it to stop in the last two seconds; as soon as it may be told; stands in the porridge till it boils over;
// comes back when it is done, straight through the crowd
// `toSneeze` (--to-sneeze): Чих к правде: in the last quarter of a second turns to the thickest of the crowd, with every fourth sneeze to the toughest foe in reach, with the next one does as he likes
// `toPave` (--to-pave): Китоврас: he runs straight for a road; of five the first two he walks to the end (then turns, or runs on), at the third he steps off, at the fourth stands still on it, at the fifth turns back
// `toStilt` (--to-stilt): Элита на ходулях, by her number: he knocks a stilt out at once, or after three steps, or stands under it till the fifth, or keeps clear of her
// `toPyatak` (--to-pyatak): Неразменный пятак: he stays near the foe that holds his coin, but runs from every fifth of them; picks up every other coin that lies on the ground; with the coin ready he goes to be bitten
// `toBow` (--to-bow): Тугой лук: he runs straight; of four shots at the first he turns in the gleam, at the second runs on till it goes off, at the third turns at the half, at the fourth stands still
const TO_STOVE = process.argv.some(a => a.includes('find:emelya'));
const TO_NAIL = process.argv.includes('--to-nail');
const TO_SWAT = process.argv.some(a => a.includes('find:swatter'));
function botInput(s, toShaft, toEcho, hush, toPlough, toBurr, toLeech, toHelm, toTea, toDrake, toBall, toRug, toFoes, toFork, toToy, toGoose, toBeads, toDoors, toLapta, toSoul, toBalloon, toGrief, toSaw, toKnife, toTurnip, toAnvil, toLamp, toSaucer, toCrane, toSwans, toFlax, toKasha, toSneeze, toBow, toPave, toPyatak, toStilt, toSphinx, toLode, toMilk, toRooster, toUhvat, toKolob, toApple, toRope, toSkalka, toCrock, toZhmur, toBrush, toSieve, toLeshy, toUzda, toWeep, toScamp, toSea, toGossip, toDivo, toRod, toPhoto) {
  const h = s.hero;
  if (toGoose && !h.fly) {
    let b = null, bd = 60;
    for (const G of s.gaggles) if (G.id % 3 && G.st !== 'flee' && G.st !== 'rest') for (const e of s.enemies) if (e.gan === G.id && !e.dead) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (b) return { x: (b.x - h.x) / (bd || 1), y: (b.y - h.y) / (bd || 1) };
  }
  if (s.iris && s.iris.st !== 'rest' && !s.iris.passed && s.iris.id % 3 && !h.fly) {   // Радуга: he runs under two of three
    const k = s.iris, x = (k.ax + k.bx) / 2 - h.x, y = (k.ay + k.by) / 2 - h.y, d = Math.hypot(x, y), dx = k.bx - k.ax, dy = k.by - k.ay, l = Math.hypot(dx, dy);
    if (d < 100) return d < 6 ? { x: dy / l * k.side, y: -dx / l * k.side } : { x: x / d, y: y / d };
  }
  if (s.comb && s.comb.st !== 'fly' && s.comb.id % 3 && !h.fly) {   // Гребень Яги: of three woods he walks one through for its strawberries, waits in the next till it falls, leaves the third behind him
    const C = s.comb, b = C.id % 3 === 1 ? C.bs[0] : null, x = (b ? b.x : C.x) - h.x, y = (b ? b.y : C.y) - h.y, d = Math.hypot(x, y);
    if ((b || C.id % 3 === 2) && d < 120) return d > 4 ? { x: x / d, y: y / d } : { x: 0, y: 0 };
  }
  if (s.vlt && !h.fly && s.vlt.st === 'hop') {   // «Чехарда»: by its number: he steps out of its way, or stands till it comes down on him, or runs from it, or goes on as he was
    const R = s.vlt, no = R.id % 5, rx = h.x - R.hx, ry = h.y - R.hy, al = rx * R.ux + ry * R.uy, sd = -rx * R.uy + ry * R.ux, k = sd < 0 ? -1 : 1;
    if (no < 2 && R.lock && al > -30 && Math.abs(sd) < 30) return { x: -R.uy * k, y: R.ux * k };
    if (no === 2) return { x: 0, y: 0 };
    if (no === 3 && al > -30) return { x: R.ux, y: R.uy };
  }
  if (s.spud && !h.fly && s.spud.st !== 'fly') {   // «Горячая картошка»: of four he hands over three and keeps the fourth till it bursts; every other one he catches when it is thrown back, eats what is left of it
    const P = s.spud, no = s.spdN % 4;
    if (P.st === 'hands' && no) {
      let o = null, bd = 160;
      for (const e of s.enemies) if (!e.dead && !e.elite && !e.boss && !e.prop && !e.sleep && !e.under && !e.state && !e.lasso && !(e.riseT > 0)) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; o = e; } }
      if (o) return { x: (o.x - h.x) / (bd || 1), y: (o.y - h.y) / (bd || 1) };
    }
    if (P.st === 'lob') { const x = P.x1 - h.x, y = P.y1 - h.y, d = Math.hypot(x, y) || 1; if (no % 2) return d > 3 ? { x: x / d, y: y / d } : { x: 0, y: 0 }; return { x: -x / d, y: -y / d }; }
    if (P.st === 'foe' && no % 2 && s.t - P.given > 1 && Math.hypot(P.x - h.x, P.y - h.y) < 70) return { x: 0, y: 0 };
  }
  if (s.spudBits.length && !h.fly && Math.hypot(s.spudBits[0].x - h.x, s.spudBits[0].y - h.y) < 90) { const b = s.spudBits[0], x = b.x - h.x, y = b.y - h.y, d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; }
  const tg = !h.fly ? s.thbs.find(g => g.st === 'mix' || g.st === 'ask') : null;
  if (tg && Math.hypot(tg.x - h.x, tg.y - h.y) < 170) {   // Элита-напёрсточница: of five games he wins three, puts his hand on a wrong thimble in the fourth, waits the fifth out
    const no = s.thbGames % 5, i = tg.cups.findIndex(c => c.her), c = tg.cups[no === 3 ? (i + 1) % 3 : i], x = c.x - h.x, y = c.y - h.y, d = Math.hypot(x, y) || 1;
    if (no !== 4 && (tg.st === 'ask' || d > 40)) return { x: x / d, y: y / d };
    if (no === 4 || d < 26) return { x: -x / d, y: -y / d };
    return { x: 0, y: 0 };
  }
  const me = s.mntN && !h.fly ? s.enemies.find(e => !e.dead && e.mntSt && Math.hypot(e.x - h.x, e.y - h.y) < 170) : null;
  if (me) {   // Элита в мантии: he steps out of the red lane and back onto the cloth when a second of it is left; every fourth throw he waits for standing still, then leaves it
    const dx = h.x - me.x, dy = h.y - me.y, b = dy * me.mntUx - dx * me.mntUy, m = b >= 0 ? 1 : -1, no = me.mntSt === 'wind' ? s.mntLays + 1 : s.mntLays;
    if (me.mntSt === 'wind' || me.mntSt === 'roll') return no % 4 === 3 ? { x: 0, y: 0 } : { x: -me.mntUy * m, y: me.mntUx * m };
    if (me.mntIn) return { x: -me.mntUy * m, y: me.mntUx * m };
    if (me.mntK < 1 && no % 4 !== 3) return { x: me.mntUy * m, y: -me.mntUx * m };
    if (me.mntK >= 1) return { x: 0, y: 0 };
  }
  if (s.mitten && !h.fly && s.mitten.id % 4 && (s.mitten.st === 'full' || (s.mitten.st === 'open' && s.mitten.id % 4 === 3 && s.mitten.in.length > 2))) {   // Рукавичка: of four mittens he puts on two when they are stuffed, the third as soon as he may, and lets the fourth burst
    const x = s.mitten.x - h.x, y = s.mitten.y - h.y, d = Math.hypot(x, y);
    if (d > 1 && d < 150) return { x: x / d, y: y / d };
  }
  if (s.clew && s.clew.st !== 'back' && s.clew.i < s.clew.pts.length && !h.fly && s.clew.id % 4) {   // Клубок-путеводник: of four balls he runs along the thread of two at once, joins the third halfway, leaves the fourth
    const C = s.clew, p = C.id % 4 === 3 && C.n < 1 ? C.pts[Math.min(C.pts.length - 1, 14)] : C.pts[Math.min(C.pts.length - 1, C.i + 2)], x = p.x - h.x, y = p.y - h.y, d = Math.hypot(x, y);
    if (d > 1 && d < 90) return { x: x / d, y: y / d };
  }
  if (s.stats.goat > 0 && s.goat && !h.fly) {   // Коза-дереза: she keeps to her way while she takes her run, short and long by turns, then goes for the nearest foe before her; stands still for 0.8 s of every 29
    const G = s.goat, l = Math.hypot(G.ux, G.uy);
    if (s.t % 29 < 0.8) return { x: 0, y: 0 };
    if (l > 0.3 && s.t % 11 > 1.5) {
      let b = null, bd = 70;
      if (G.rest <= 0 && G.run >= [30, 50, 80][s.goatN % 3]) for (const e of s.enemies) { if (e.dead || e.under || e.prop) continue; const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d < bd && (x * G.ux + y * G.uy) / d / l > 0.35) { bd = d; b = { x: x / d, y: y / d }; } }
      if (b) return b;
      if (s.t % 7 > 3) return { x: G.ux / l, y: G.uy / l };
    }
  }
  if (s.stats.clack > 0 && s.clack && !h.fly) {   // Игрушечник: he turns back when foes are about him, after short runs and long ones, and stands still for 1 s of every 25
    const C = s.clack, l = Math.hypot(C.ux, C.uy);
    if (s.t % 25 < 1) return { x: 0, y: 0 };
    if (l > 0.3 && C.rest <= 0 && C.run >= (s.clackN % 3 === 0 ? 40 : s.clackN % 3 === 1 ? 70 : 100) && (s.enemies.some(e => !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 30) || s.hazards.some(z => !z.dead && !z.kind && (z.vx || z.vy) && Math.hypot(z.x - h.x, z.y - h.y) < 36))) return { x: -C.ux / l, y: -C.uy / l };
  }
  if (s.domLaid > 0 && !h.fly) {   // Каменное домино: every third row he brings round to its first slab, every third he stands still before it is whole
    const w = s.weapons.find(w => (w.doms || []).some(R => R.st === 'lay')), L = w && w.doms.find(R => R.st === 'lay').L, k = s.domRows % 3;
    if (L && k === 2 && L.length === 4) return { x: 0, y: 0 };
    if (L && k === 1) {
      const m = s.domRows % 2 ? 1 : -1, r = Math.min(28, (w.st.count + 4) * w.st.gap / (Math.PI * 2)), x = h.x - L[0].x + L[0].oy * m * r, y = h.y - L[0].y - L[0].ox * m * r, d = Math.hypot(x, y) || 1, hx = L[0].x - h.x, hy = L[0].y - h.y, home = Math.hypot(hx, hy) || 1;
      if (L.length >= 6 && home < 45) return { x: hx / home, y: hy / home };
      const tx = -y / d * m + x / d * (r - d) / 12, ty = x / d * m + y / d * (r - d) / 12, q = Math.hypot(tx, ty) || 1;
      return { x: tx / q, y: ty / q };
    }
  }
  if (s.kubarN && !h.fly && s.t % 20 > 6) {   // Кубарь: he runs up to one that has slowed down, and for 6 s of every 20 leaves them to fall
    let b = null, bd = 120;
    for (const w of s.weapons) for (const T of w.tops || []) if (T.st === 'spin' && Math.hypot(T.vx, T.vy) < 70) { const d = Math.hypot(T.x - h.x, T.y - h.y); if (d < bd && d > 12) { bd = d; b = T; } }
    if (b) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (s.depart && s.depart.st !== 'rest' && !h.fly) {   // Присядем на дорожку: he sits down whenever he may; every fifth time he is up too soon, else off he goes, once in four there and back again, once in four no farther than the first milestone
    const k = s.depart, dx = h.x - k.x, dy = h.y - k.y, d = Math.hypot(dx, dy) || 1, a = k.id * 2.4, z = k.id % 4;
    if (k.st === 'ready') return { x: 0, y: 0 };
    if (k.st === 'sit') return k.id % 5 === 4 && k.t > 0.9 ? { x: Math.cos(a), y: Math.sin(a) } : { x: 0, y: 0 };
    if (z === 1 && (k.n > 1 || k.t > 5)) return { x: -dx / d, y: -dy / d };
    if (z === 2 && k.n > 0) return k.t % 2 < 1 ? { x: 0, y: 0 } : { x: -dy / d, y: dx / d };
    return { x: Math.cos(a), y: Math.sin(a) };
  }
  if (s.china && s.china.n && s.china.id % 4 && !h.fly) {   // Посуда к счастью: of four sets he runs into the carriers of two, and away from those of the third
    let b = null, bd = 110;
    for (const e of s.enemies) if (e.chinaT > 0 && !e.dead) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (b) { const m = (s.china.id % 4 === 3 ? -1 : 1) / (bd || 1); return { x: (b.x - h.x) * m, y: (b.y - h.y) * m }; }
  }
  if (s.salt && !h.fly) for (const P of s.piles) {   // Просыпанная соль: he runs at two free-for-alls of three to kick them on
    const d = Math.hypot(P.x - h.x, P.y - h.y);
    if (P.id % 3 && P.st === 'mill' && s.t >= P.boot && d < 120) return { x: (P.x - h.x) / (d || 1), y: (P.y - h.y) / (d || 1) };
  }
  if (s.league && s.league.st === 'worn' && s.leagueN % 4 < 3) {   // Сапоги-скороходы: of four pairs two go for a foe a stride away, one straight on, now and then standing still
    if (s.leagueN % 4 === 2) return Math.floor(s.t / 1.5) % 3 === 2 ? { x: 0, y: 0 } : { x: Math.cos(s.leagueN), y: Math.sin(s.leagueN) };
    const st = !!(h.fly && h.fly.league), x = h.x + (st ? h.dashX * h.fly.v * h.dashT : 0), y = h.y + (st ? h.dashY * h.fly.v * h.dashT : 0), len = (s.league.row + (st ? 1 : 0)) % 7 === 6 ? 80 : 54;
    let b = null, bd = 60;
    for (const e of s.enemies) if (!e.dead && !e.prop) { const d = Math.abs(Math.hypot(e.x - x, e.y - y) - len); if (d < bd) { bd = d; b = e; } }
    if (b) { const d = Math.hypot(b.x - x, b.y - y) || 1; return { x: (b.x - x) / d, y: (b.y - y) / d }; }
  }
  if (s.leagueN > 0 && !s.league && !h.fly) {   // …and after the first he makes for the next pair, or a lantern in sight
    let b = null, bd = 220;
    for (const p of [...s.pickups.filter(p => p.kind === 'league'), ...s.props]) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y) - (p.kind === 'league' ? 60 : 0); if (d < bd) { bd = d; b = p; } }
    if (b) { const d = Math.hypot(b.x - h.x, b.y - h.y) || 1; return { x: (b.x - h.x) / d, y: (b.y - h.y) / d }; }
  }
  if (s.cloth && !h.fly) {   // Скатерть-самобранка: he winds along while it lays itself (every third one he stands still); hurt, he goes for a free dish, else stands in the way of the roll now and then
    const k = s.cloth;
    if (k.st === 'lay') { if (k.id % 3 === 0) return { x: 0, y: 0 }; const a = k.id * 1.7 + Math.sin(s.t * 1.3) * 1.1; return { x: Math.cos(a), y: Math.sin(a) }; }
    let b = null, bd = 150;
    if (k.st === 'feast' && h.hp < h.maxHp) for (const q of k.seats) if (!q.e && q.left > 0) { const d = Math.hypot(q.tx - h.x, q.ty - h.y - 5); if (d < bd) { bd = d; b = q; } }
    if (b) return { x: (b.tx - h.x) / (bd || 1), y: (b.ty - h.y - 5) / (bd || 1) };
  }
  for (const p of s.pickups) if (p.kind === 'cloth' && !h.fly && Math.hypot(p.x - h.x, p.y - h.y) < 140 && !(s.cloth && s.cloth.st === 'lay')) { const d = Math.hypot(p.x - h.x, p.y - h.y) || 1; return { x: (p.x - h.x) / d, y: (p.y - h.y) / d }; }
  if (s.clothN > 0 && !s.cloth && !h.fly) {   // …and after the first he makes for lanterns in sight, for more
    let b = null, bd = 220;
    for (const p of s.props) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b) return { x: (b.x - h.x) / (bd || 1), y: (b.y - h.y) / (bd || 1) };
  }
  if (s.fern && !h.fly) {   // Цвет папоротника: he keeps his way, winding; of four flowers he glances back with one (not for long enough) and turns right round with another
    const F = s.fern, a = Math.atan2(F.dy, F.dx) + Math.sin(s.t * 0.9) * 0.5, k = (F.id % 4 === 1 && F.t > 3 && F.t < 3.25) || (F.id % 4 === 3 && F.t > 4) ? -1 : 1;
    return { x: Math.cos(a) * k, y: Math.sin(a) * k };
  }
  for (const p of s.pickups) if (p.kind === 'fern' && !h.fly && Math.hypot(p.x - h.x, p.y - h.y) < 140) { const d = Math.hypot(p.x - h.x, p.y - h.y) || 1; return { x: (p.x - h.x) / d, y: (p.y - h.y) / d }; }
  if (s.fernN > 0 && !h.fly) {   // …and after the first flower he makes for lanterns in sight, for more
    let b = null, bd = 220;
    for (const p of s.props) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b) return { x: (b.x - h.x) / (bd || 1), y: (b.y - h.y) / (bd || 1) };
  }
  if (!h.fly) for (const e of s.enemies) {   // Передразница: he walks up to one that is ready; in the dance now along the line, now to and fro before it; every fifth he steps onto the line
    if (e.dead || e.mimeCd === undefined) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (!e.state && e.mimeCd < 1 && d > 70 && d < 170) return { x: dx / d, y: dy / d };
    if (e.state !== 'mime') continue;
    const off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny, k = s.mimeDances % 5, q = Math.floor(s.t / 1.3) % 4;
    if (k === 0 && e.stateT < 5) return { x: -e.mnx, y: -e.mny };
    if (q === 3 && off > 24) return { x: -e.mnx, y: -e.mny };
    const sg = q === 1 ? -1 : 1; return { x: -e.mny * sg, y: e.mnx * sg };
  }
  if (!h.fly) for (const e of s.enemies) {   // Каменная тура: of three he steps off the lane of two and stands in the way of the third; he walks onto the line of one ready to slide
    if (e.dead || e.rankCd === undefined) continue;
    const dx = e.x - h.x, dy = e.y - h.y;
    if (e.state === 'rankset' || e.state === 'rankrun') {
      const off = e.cdx ? dy : dx;
      if (Math.abs(off) > 24 || Math.hypot(dx, dy) > 200) continue;
      if (e.id % 3 === 0) return { x: 0, y: 0 };
      const sg = off > 0 ? -1 : 1; return e.cdx ? { x: 0, y: sg } : { x: sg, y: 0 };
    }
    if (!e.state && e.rankCd < 0.5 && Math.hypot(dx, dy) < 110 && Math.min(Math.abs(dx), Math.abs(dy)) > 3) return Math.abs(dx) < Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  }
  if (toToy && !h.fly) {
    let e = null, bd = 130;
    for (const q of s.enemies) { if (q.dead || q.trait !== 'toy' || (q.toySt !== 'run' && q.toySt !== 'rest')) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
    if (e) { const b = Math.atan2(h.y - e.y, h.x - e.x), r = bd < 38 ? 0.7 : bd > 50 ? -0.7 : 0, x = -Math.sin(b) + Math.cos(b) * r, y = Math.cos(b) + Math.sin(b) * r, m = Math.hypot(x, y); return { x: x / m, y: y / m }; }
  }
  if (s.husks.length && !h.fly) {   // Элита-матрёшка: he runs to tread on two of her shells of three
    let k = null, bd = 140;
    for (const q of s.husks) if (q.id % 3) { const d = Math.hypot(q.x - h.x, q.y - h.y - 8); if (d < bd) { bd = d; k = q; } }
    if (k) return { x: (k.x - h.x) / (bd || 1), y: (k.y - h.y - 8) / (bd || 1) };
  }
  if (s.vanka && s.vanka.st === 'sway' && s.vanka.id % 3 && s.vanka.t > 1 && s.vankaShoves < s.vanka.id && !h.fly) {   // Ванька-встанька: he goes back to give him a shove at two outings of three, at every second of those at a dash
    const v = s.vanka, dx = v.x - h.x, dy = v.y - h.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d, ...(v.id % 3 === 1 && d < 45 && s.dashCd <= 0 && h.dashT <= 0 ? { dash: true } : {}) };
  }
  if (s.pnk && !h.fly && s.pnk.id % 6 !== 4) {   // «Займи пенёк»: by the game's number: plays as he should (0, 1, 5); up to a stump too soon (2); stands in the middle and is late (3); pays it no mind (4); 5: walks off in the second round
    const R = s.pnk, m = R.id % 6, to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y); return d < 2 ? { x: 0, y: 0 } : { x: X / d, y: Y / d }; };
    if (m === 5 && R.r > 0) return to(h.x * 2 - R.x + 1, h.y * 2 - R.y);
    if (m === 3 || R.st === 'won' || R.st === 'king' || R.st === 'lost') return to(R.x, R.y);
    let b = null, bd = 1e9; for (const p of R.S) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (!p.by && d < bd) { bd = d; b = p; } }
    if (!b) return { x: 0, y: 0 };
    if (R.st === 'rush' || m === 2 && R.st === 'play') return to(b.x, b.y);
    const k = 25 / (bd || 1); return to(b.x + (h.x - b.x) * k, b.y + (h.y - b.y) * k);
  }
  if (s.wrm && s.wrm.st === 'seek' && !h.fly && s.wrm.id % 4 !== 3) {   // «Холодно — горячо»: by the search's number: round about and nearer, then there; straight there; away from it, and there in the end; pays it no mind
    const R = s.wrm, m = R.id % 4, X = R.x - h.x, Y = R.y - h.y, d = Math.hypot(X, Y) || 1, a = m === 0 && R.t < 9 ? 1.25 : m === 2 && R.t < 4 ? Math.PI : 0;
    return { x: (X * Math.cos(a) - Y * Math.sin(a)) / d, y: (X * Math.sin(a) + Y * Math.cos(a)) / d };
  }
  if (s.knt && !h.fly && s.knt.id % 4 !== 3) {   // «Кто кого перетянет»: by the bout's number: to the puddle on their «и-и-и», else away; away all the while; stands; pays it no mind
    const R = s.knt, m = R.id % 4, k = m === 1 && (R.st === 'cue' || R.st === 'heave' && R.t < 0.18) ? -1 : 1;
    if (R.st !== 'won' && R.st !== 'lie' && R.st !== 'lost') return m === 0 && R.n < 4 || m === 1 || m === 2 && R.st !== 'call' ? m === 2 ? { x: 0, y: 0 } : { x: Math.cos(R.a) * k, y: Math.sin(R.a) * k } : { x: 0, y: 0 };
  }
  if (s.cuf && s.cuf.st === 'play' && !h.fly && s.cuf.id % 3) {   // «Цу-е-фа»: two rounds of three he runs to the nearest foe that his sign beats, in the third he pays them no mind
    const M = s.cuf; let to = null, bd = 220;
    for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && !e.sleep && !e.illusion && !e.lasso && !(e.cufAt > s.t) && (e.id % 3 - M.k + 3) % 3 === 1) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; to = e; } }
    if (to) return { x: (to.x - h.x) / (bd || 1), y: (to.y - h.y) / (bd || 1) };
  }
  if (s.hdg && s.hdg.st === 'up' && !h.fly && s.hdg.id % 3 && s.hdg.c >= 0 && s.hdg.D.length) {   // «Живая изгородь»: two mazes of three he makes for a way out, the nearest or the first of the three (CONFIG.hedge: cols 5, rows 7, cell 34); in the third he stays till it closes on him
    const M = s.hdg, W = [[0, -1], [1, 0], [0, 1], [-1, 0]], wall = (i, j, d) => d === 0 ? M.H[j * 5 + i] : d === 2 ? M.H[(j + 1) * 5 + i] : d === 3 ? M.V[j * 6 + i] : M.V[j * 6 + i + 1];
    const ex = M.ex.slice().sort((p, q) => M.D[p.j * 5 + p.i] - M.D[q.j * 5 + q.i]), g = M.id % 2 ? ex[0] : M.ex[0]; let k = g.j * 5 + g.i, d = g.d, tx, ty;
    if (k === M.c) { tx = M.x0 + (g.i + 0.5 + W[d][0]) * 34; ty = M.y0 + (g.j + 0.5 + W[d][1]) * 34; }
    else {
      while (M.D[k] > 1) { let to = -1; for (let q = 0; q < 4 && to < 0; q++) { const a = k % 5 + W[q][0], b = Math.floor(k / 5) + W[q][1]; if (a >= 0 && b >= 0 && a < 5 && b < 7 && wall(k % 5, Math.floor(k / 5), q) === 0 && M.D[b * 5 + a] === M.D[k] - 1) to = b * 5 + a; } if (to < 0) break; k = to; }
      const ci = M.c % 5, cj = Math.floor(M.c / 5); tx = M.x0 + (ci + 0.5 + (k % 5 - ci) * 0.8) * 34; ty = M.y0 + (cj + 0.5 + (Math.floor(k / 5) - cj) * 0.8) * 34;
    }
    const x = tx - h.x, y = ty - h.y - 5, l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }
  if (s.hosSeen && !h.fly) {   // Костяной пожарный: of four hoses he stands on the first till it tears, on the second for half a second, touches the third and is off again, pays the fourth no heed
    const e = s.enemies.find(q => !q.dead && q.type === 'fireman' && (q.state === 'hosjet' || q.state === 'hosrun')), m = s.hosSets % 4;
    if (e && m && !(m === 3 && s.hosSquirts % 2 > 0)) { const x = e.hosX + (e.x - e.hosX) * 0.5 - h.x, y = e.hosY + (e.y - e.hosY) * 0.5 - h.y, l = Math.hypot(x, y) || 1, out = m === 2 && e.hosB > 0.34 || m === 3 && e.hosB > 0.04; return out ? { x: -(e.y - e.hosY) / 54, y: (e.x - e.hosX) / 54 } : l < 2 ? { x: 0, y: 0 } : { x: x / l, y: y / l }; }
  }
  if (s.mumOn && !h.fly) {   // Мумия-размотайка: of four bandages he runs straight from her on the first, stands on the second till he is wound up, on the third stands till he is half wound and then runs (a dash if he has one), pays the fourth no heed
    const e = s.enemies.find(q => q.id === s.mumOn && !q.dead), m = s.mumTies % 4; if (e && (m === 1 || m === 3 && (s.mumSw > 0.5 || s.mumTaut || e.mumN > 0))) { const x = h.x - e.x, y = h.y - e.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, dash: m === 3 && s.mumSw > 0.5 && s.dashCd <= 0 }; }
    if (e && m > 1) return { x: 0, y: 0 };
  }
  if (s.ermR && !h.fly) {   // Горностай-фигурист: of four rings he stays on the floe of the first to the end, steps off the second at the last moment, runs into the skater on the third, pays the fourth no heed
    const p = s.ermR.find(q => q.st === 'cut' || q.st === 'jump' || q.st === 'crack'), m = p ? p.n % 4 : 3, e = p && s.enemies.find(q => q.id === p.id && !q.dead);
    if (p && m < 2) { const x = p.x - h.x, y = p.y - h.y - 5, l = Math.hypot(x, y) || 1; if (m === 1 && (p.u > 0.72 || p.st === 'crack')) return l < p.R + 14 ? { x: -x / l, y: -y / l } : { x: 0, y: 0 }; return l > 8 ? { x: x / l, y: y / l } : { x: 0, y: 0 }; }
    if (p && m === 2 && e && e.state === 'ermcut') { const g = p.a + p.w * (p.u + 0.07) * Math.PI * 2, x = p.x + Math.cos(g) * p.R - h.x, y = p.y + Math.sin(g) * p.R * 0.74 - h.y - 5, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; }
  }
  if (s.rakH && !h.fly) {   // Рак-свистун: of four of them he runs up the hill of the first at once and of the second after two whistles, stands still for the third, pays the fourth no heed; with the clay whistle in hand he goes for the crowd
    const p = s.rakH.find(q => q.st === 'up'), e = p && s.enemies.find(q => q.id === p.id && !q.dead), m = p ? p.id % 4 : 3;
    if (e && (m === 0 || m === 1 && e.rakN >= 2)) { const x = p.x - h.x, y = p.y - h.y - 7, l = Math.hypot(x, y) || 1; if (l < 170) return { x: x / l, y: y / l }; }
    if (e && m === 2) return { x: 0, y: 0 };
    if (s.rakP && s.rakP.i % 2) { let b = null, bd = 90; for (const q of s.enemies) if (!q.dead && !q.prop) { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd && d > 12) { bd = d; b = q; } } if (b) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd }; }
  }
  if (s.lacs && s.lacs.length && !h.fly) {   // Кружевница: of four of them he runs through the threads of the first, stands still for the second, steps out of the rings of the third, pays the fourth no heed
    const p = s.lacs.find(q => q.st === 'on' || q.st === 'fly'), m = p ? p.own % 4 : 3;
    if (m === 0 && p.st === 'on') { const x = p.x0 + (p.x1 - p.x0) * 0.6 - h.x, y = p.y0 + (p.y1 - p.y0) * 0.6 - h.y - 5, l = Math.hypot(x, y) || 1; if (l < 120) return { x: x / l, y: y / l }; }
    if (m === 1) return { x: 0, y: 0 };
    if (m === 2) { const o = s.enemies.find(q => !q.dead && q.lasso && q.lasso.ph === 'lac' && Math.hypot(h.x - q.lasso.x1, h.y - q.lasso.y1) < 24); if (o) { const x = h.x - o.lasso.x1, y = h.y - o.lasso.y1, l = Math.hypot(x, y); return l > 0.01 ? { x: x / l, y: y / l } : { x: 1, y: 0 }; } }
  }
  if (s.muh && !h.fly && s.muh.id % 4 !== 2 && s.muh.left < 14) {   // Мухобойка: of four flies he baits the first and leaps out once the shadow stands, goes on his way with the second, is the pancake with the third, and baits the fourth every other time
    const P = s.muh, D = P.bait && P.st === 'sit' && P.t > 0.5 || P.st === 'down', odd = P.id % 4 === 0 && P.n % 2; if (!odd) { if (P.id % 4 === 3) { if (P.st !== 'down') return { x: 0, y: 0 }; } else if (!D) return { x: 0, y: 0 }; else return { x: P.n % 2 ? 1 : -0.6, y: P.n % 2 ? 0 : 0.8 }; }
  }
  if (TO_NAIL && s.nail && s.anvNails % 4 !== 0) return s.anvNails % 4 === 1 ? { x: -0.7, y: 0.5 } : s.anvNails % 4 === 2 ? { x: 1, y: 0, dash: s.nail.t > 0.4 } : { x: 0, y: -1, dash: true };   // in the ash like a nail: he waits for it, pulls with the dash late, or at once; every fourth time no stick
  if (TO_NAIL && s.nail) return { x: 0, y: 0 };
  if (TO_NAIL && !h.fly && s.anv && s.anv.st === 'up' && s.anv.lock && s.anvBlows % 5 !== 4) return { x: 0, y: 0 };   // stands under the hammer, four blows of five
  if (!h.fly && !s.muh && TO_SWAT) {   // with the swatter in every lantern: to it, or through the lantern
    let b = null, bd = 220; for (const p of [...s.pickups.filter(q => q.kind === 'swatter'), ...s.props]) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (s.eml && s.eml.st === 'ride' && !h.fly && s.eml.id % 4) {   // Емелина печь: of four stoves he steers two into the thick of them, lets go of the stick on the third, goes where he was going with the fourth
    if (s.eml.id % 4 === 3) return { x: 0, y: 0 };
    let bx = 0, by = 0, bw = 0; for (const e of s.enemies) if (!e.dead) { const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy); if (d < 150 && d > 8) { const q = Math.atan2(dy, dx) - s.eml.a, w = (1.6 + Math.cos(q)) / (d + 20); bx += dx / d * w; by += dy / d * w; bw += w; } }
    const l = Math.hypot(bx, by); if (bw > 0 && l > 0.0001) return { x: bx / l, y: by / l };
  }
  if (!h.fly && !s.eml && TO_STOVE) {   // with the stove in every lantern: to it, or through the lantern
    let b = null, bd = 220; for (const p of [...s.pickups.filter(q => q.kind === 'emelya'), ...s.props]) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (s.kos && !h.fly && s.kos.id % 5) {   // Кощеев ларец: of five caskets with the first he is after the hare at once and catches the egg, with the second after 5 s and under the duck, with the third he lets the egg fall and picks the needle up late, with the fourth
    // he catches the hare and leaves the needle in the yolk, with the fifth he goes where he was going
    const D = s.kos, m = D.id % 5, go = (x, y) => { const d = Math.hypot(x - h.x, y - h.y); return d > 2 ? { x: (x - h.x) / d, y: (y - h.y) / d } : { x: 0, y: 0 }; };
    if (D.st === 'hare' && (m !== 2 || D.t > 5)) return D.up ? go(D.x1, D.y1) : go(D.x, D.y);
    if (D.st === 'duck' && m === 2 && D.t > 1.2) { const a = D.a + D.dir * 0.5; return go(D.cx + Math.cos(a) * D.r, D.cy + Math.sin(a) * D.r * 0.85); }
    if (D.st === 'egg' && m < 3 || D.st === 'lie' && (m < 3 || m === 3 && D.t > 1.5)) return go(D.x, D.y);
  }
  if (!h.fly && s.pickups.some(p => p.kind === 'koschei')) {   // in sight: that way
    let b = null, bd = 220; for (const p of s.pickups) if (p.kind === 'koschei') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (s.btr && !h.fly && s.btr.id % 4) {   // Тридцать три богатыря: of four squads the first he leads into the nearest foe and stands every other 2 s, with the second he runs a ring, with the third he stands, with the fourth he goes where he was going
    const m = s.btr.id % 4; if (m === 3 || m === 1 && s.t % 4 < 2) return { x: 0, y: 0 };
    if (m === 2) return { x: Math.cos(s.t * 0.9), y: Math.sin(s.t * 0.9) };
    let b = null, bd = 1e9; for (const e of s.enemies) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (!e.dead && !e.prop && d > 1 && d < bd) { bd = d; b = e; } } if (b) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (!h.fly && s.pickups.some(p => p.kind === 'knights')) {   // in sight: that way
    let b = null, bd = 220; for (const p of s.pickups) if (p.kind === 'knights') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (s.dvo && !h.fly && s.dvo.id % 4) {   // Двое из сумы: of four pairs with the first he runs a ring, with the second a zigzag, with the third he stands, with the fourth he goes where he was going
    const m = s.dvo.id % 4; if (m === 3) return { x: 0, y: 0 };
    return m === 1 ? { x: Math.cos(s.t * 1.7), y: Math.sin(s.t * 1.7) } : { x: s.t % 2 < 1 ? 0.8 : -0.8, y: 0.6 };
  }
  if (!h.fly && s.pickups.some(p => p.kind === 'suma')) {   // a sack in sight: that way
    let b = null, bd = 220; for (const p of s.pickups) if (p.kind === 'suma') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  const ppw = !h.fly && s.weapons.find(w => w.pap && w.pap.st === 'fold');
  if (ppw && s.papN % 5 < 4) {   // Чистый лист: of five sheets one straight on, one he stands through, two he turns for (one each way), the fifth as it comes
    const k = s.papN % 5, b = k === 0 ? 0.7 : (k === 2 ? 1 : -1) * ppw.pap.t * 3 + s.papN; return k === 1 ? { x: 0, y: 0 } : { x: Math.cos(b), y: Math.sin(b) };
  }
  const pnw = !h.fly && s.weapons.find(w => w.pan && w.pan.st === 'up');
  if (pnw && pnw.pan.id % 5 < 4) {   // Сковорода: of five stacks three he catches whole, the fourth he stands through, the fifth he pays no heed
    const P = pnw.pan, dx = P.x - h.x, dy = P.y - h.y, d = Math.hypot(dx, dy) || 1; return P.id % 5 === 3 || d < 3 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
  }
  const oxw = !h.fly && s.weapons.find(w => w.oxo && w.oxo.some(B => B.st === 'play'));
  if (oxw && oxw.oxo.find(B => B.st === 'play').id % 6 < 5) {   // Крестики-нолики: of six games two he plays to win, the third he runs away from, the fourth he stands through, the fifth he walks the cells one after another, the sixth he pays no heed
    const B = oxw.oxo.find(B => B.st === 'play'), m = B.id % 6, f = 5, X = i => B.x + (i % 3 - 1) * B.c, Y = i => B.y + (Math.floor(i / 3) - 1) * B.c - f; if (m === 2) return { x: Math.cos(B.id), y: Math.sin(B.id) }; if (m === 3) return { x: 0, y: 0 };
    const R = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; let to = -1, bd = 1e9;
    if (m === 4) to = [4, 0, 5, 7, 2, 3, 8, 1, 6].find(i => !B.m[i]); else for (const L of R) { if (L.some(i => B.m[i] === 2)) continue; const free = L.filter(i => !B.m[i]), q = free.map(i => Math.hypot(X(i) - h.x, Y(i) - h.y)), d = Math.min(...q) + free.length * B.c; if (d < bd) { bd = d; to = free[q.indexOf(Math.min(...q))]; } }
    if (to >= 0) { const dx = X(to) - h.x, dy = Y(to) - h.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
  }
  if (s.rub && s.rub.st === 'on' && s.rub.id % 4 && !h.fly) {   // Рубаха наизнанку: into the nearest of them, three shirts of four; the third of them he only stands
    let b = null, bd = 120; for (const e of s.enemies) { if (e.dead || e.prop || e.under || e.illusion || e.rubT > 0) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (s.rub.id % 4 === 3) return { x: 0, y: 0 }; if (b) return { x: (b.x - h.x) / (bd || 1), y: (b.y - h.y) / (bd || 1) };
  }
  if (s.daisy && (s.daisy.st === 'pick' || s.daisy.st === 'last') && s.daisy.n > 0) { const w = (s.daisy.id + 3) % 7; if (w < 6 && (s.daisy.n - 1) % 6 === w) return { x: 0, y: 0 }; }   // Любит, не любит: each daisy he stands at another word, the seventh he pays no heed
  if (s.slumber && s.slumber.st === 'dream' && s.slumber.id % 5) {   // Летал во сне: of five dreams the first he leads from foe to foe, the second in a ring, the third along the edge, the fourth he hardly stirs, the fifth he pays no heed
    const k = s.slumber, m = k.id % 5; if (m === 2) return { x: Math.cos(k.t * 2.4), y: Math.sin(k.t * 2.4) }; if (m === 3) return { x: k.t < 1.2 ? 1 : k.t < 2.6 ? 0.2 : -1, y: k.t < 1.2 ? 0.3 : 1 }; if (m === 4) return k.t < 0.3 ? { x: 1, y: 0 } : { x: 0, y: 0 };
    let b = null, bd = 1e9; for (const e of s.enemies) { if (e.dead || e.prop || Math.abs(e.x - k.bx) > 76 || Math.abs(e.y - k.by) > 100) continue; let on = false; for (let i = 0; i < k.px.length && !on; i++) on = Math.hypot(e.x - k.px[i], e.y + e.r * 0.6 - k.py[i]) < 15; if (on) continue; const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < bd) { bd = d; b = e; } }
    return b && bd > 1 ? { x: (b.x - k.x) / bd, y: (b.y - k.y) / bd } : { x: 0, y: 1 };
  }
  if (s.eagle && (s.eagle.st === 'drop' || s.eagle.st === 'spin') && !h.fly && s.eagle.id % 4) {   // Орёл или решка: of four coins the first he takes at once, the second with the side of the last one, the third with tails, the fourth he forgets
    const k = s.eagle, m = k.id % 4, P = 1.24, u = k.t % P, now = (k.s0 + Math.floor(k.t / P)) % 2, want = m === 1 ? now : m === 2 ? Math.max(0, k.last) : 1, x = k.x - h.x, y = k.y - 7 - h.y, d = Math.hypot(x, y) || 1;
    if (k.st === 'spin' && now === want && u < 0.75) return { x: x / d, y: y / d };
    return d > 26 ? { x: x / d, y: y / d } : d < 20 ? { x: -x / d, y: -y / d } : { x: -y / d * 0.6, y: x / d * 0.6 };
  }
  if (s.eagle && s.eagle.st === 'cage' && s.eagle.id % 8 === 3 && !h.fly) { const k = s.eagle, x = k.cx - h.x, y = k.cy - 7 - h.y, d = Math.hypot(x, y); return d > 3 ? { x: x / d, y: y / d } : { x: 0, y: 0 }; }   // now and then he walks into the cage
  if (s.guest && s.guest.st === 'hang' && !h.fly && s.guest.id % 4) {   // Упала вилка: of four things the first he leads round and drops, the second he drops at once, the third he leads till it falls by itself, the fourth he forgets
    const k = s.guest, m = k.id % 4, w = m === 2 ? 0.3 : m === 1 ? 2 : 99; if (k.t > w) return { x: 0, y: 0 };
    return { x: Math.cos(s.t * 1.5), y: Math.sin(s.t * 1.5) };
  }
  if (s.guest && s.guest.cake && s.guest.id % 2 && !h.fly && Math.hypot(s.guest.cake.x - h.x, s.guest.cake.y - 5 - h.y) > 2) { const c = s.guest.cake, x = c.x - h.x, y = c.y - 5 - h.y, d = Math.hypot(x, y); return { x: x / d, y: y / d }; }   // every other cake he goes for
  if (s.kch && !h.fly && s.kch.st !== 'up' && s.kch.st !== 'gone' && (s.kch.n + Math.floor(s.kch.seed * 6)) % 6 !== 5) {   // Качели, by the swing's number and seed: in time (0, 1); in time and a dash off it after the third or fifth step (2); only stands there (3); against it at first, then in time (4); the sixth he does not heed (near 11, foot 7)
    const R = s.kch, m = (R.n + Math.floor(R.seed * 6)) % 6, dx = R.x - h.x, dy = R.y - 7 - h.y, l = Math.hypot(dx, dy) || 1;
    if (R.st === 'wait') { if (l < 320) return { x: dx / l, y: dy / l }; }
    else if (m === 3) return { x: 0, y: 0 };
    else if (m === 4 && R.w < 3) return { x: -R.dir, y: 0 };
    else return { x: R.half < 0.15 && R.st === 'ride' ? -R.dir : R.dir, y: R.n % 2 ? 0.3 : -0.3, ...(m === 2 && R.st === 'ride' && R.q >= (R.n % 2 ? 3 : 5) && R.half > 0.4 ? { dash: true } : {}) };
  }
  if (s.krv && !h.fly && s.krv.st !== 'up' && s.krv.st !== 'gone' && s.krv.st !== 'fly' && (s.krv.n + Math.floor(s.krv.seed * 5)) % 5 !== 4) {   // Каравай, by the loaf's number and seed: in tune; stands all the while; runs round all the while; in tune but the line before the last and nobody chosen; the fifth he does not heed (edge 27, hub 15, round 50, near 20)
    const R = s.krv, m = (R.n + Math.floor(R.seed * 5)) % 5, k = R.order[R.i], dx = R.x - h.x, dy = R.y - h.y, l = Math.hypot(dx, dy) || 1, to = v => ({ x: dx / l * v, y: dy / l * v }), run = () => { const w = l > 30 ? 0.8 : l < 14 ? -0.8 : 0, x = -dy / l + dx / l * w, y = dx / l + dy / l * w, q = Math.hypot(x, y) || 1; return { x: x / q, y: y / q }; };
    if (l < 320) {
      if (R.st === 'wait') return to(l > 12 ? 1 : 0);
      if (R.st === 'call') return to(0);
      if (m === 2) return run();
      if (R.st === 'song') { if (m === 1 || m === 3 && R.i === 2) return to(0); return k === 0 ? run() : k === 1 ? to(0) : k === 2 ? to(l < 33 ? -1 : 0) : to(l > 10 ? 1 : 0); }
      if (R.st === 'pick') return m === 3 ? to(0) : to(-1);
    }
  }
  if (s.trl && !h.fly && (s.trl.n + Math.floor(s.trl.seed * 4)) % 4 !== 3) {   // Вагонетки, by the track's number and seed: between the branches, off to the side of the live one while a train goes; on the live rails all the while; to the lever and away from it again and again; the third he leaves be (wide 44, bend 64, lever 15, foot 7)
    const M = s.trl, m = (M.n + Math.floor(M.seed * 4)) % 4, go = (tx, ty) => { const l = Math.hypot(tx, ty); return l < 2 ? { x: 0, y: 0 } : { x: tx / l, y: ty / l }; }, y = h.y + 7;
    if (M.st !== 'gone' && Math.hypot(h.x - M.x, y - M.y) < 320) {
      if (m === 1) return go(M.x - h.x, M.y + M.uy * 70 - y);
      if (m === 2) return go(M.x + M.side * 44 - h.x, M.y + M.uy * (M.st === 'tip' ? 60 : 90) - y);
      return go(M.x + 15 + (M.arm ? 0 : 60) - h.x, M.y - y);
    }
  }
  if (s.jst && !h.fly && s.jst.n % 4 !== 3) {   // Призрачный турнир: the first and every fourth he rides to win, the second he stands still in the first pass, the fourth he rides off after the first; the third he leaves be (half 80, lane 15, foot 7)
    const M = s.jst, m = M.n % 4, lane = M.y + 15 - 7, go = (tx, ty) => { const l = Math.hypot(tx, ty); return l < 1 ? { x: 0, y: 0 } : { x: tx / l, y: ty / l }; };
    if (M.st === 'up' || M.st === 'call') { const tx = M.x + M.side * 80 - h.x, ty = lane - h.y; if (Math.hypot(tx, ty) < 170) return h.y + 7 < M.y + 6 && Math.abs(h.x - M.x) < 88 ? go(M.side * 40, 0) : go(tx, ty); }
    else if (M.on && m === 0 && M.won + M.lost > 0 && M.st !== 'win') return go(-M.kd * 20, 40);
    else if (M.on && (M.st === 'set' || M.st === 'run')) return m === 2 && M.won + M.lost === 0 || M.st === 'set' && M.stT < 0.4 ? { x: 0, y: 0 } : go(-M.kd * 40, lane - h.y);
    else if (M.on && M.st === 'turn') { const tx = M.x + M.kd * 84 - h.x; return Math.abs(tx) < 6 ? { x: 0, y: 0 } : go(tx, lane - h.y); }
    else if (M.on && M.st === 'win') { let bx = 0, by = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !(e.jstAt > s.t)) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y); if (d < 130 && d > 8) { bx += x / d / (d + 20); by += y / d / (d + 20); } } if (Math.hypot(bx, by) > 0) return go(bx * 1e3, by * 1e3); }
  }
  if (s.krs && s.krs.st === 'stand' && !h.fly && s.krs.n % 4) {   // Карусель на льду: the first and every fourth he pushes to the end, the second he lets go of after two turns, the third he turns the other way round and changes his mind once (squash 0.72, foot 5); the fourth he leaves be
    const k = s.krs, m = k.n % 4, x = h.x - k.x, y = (h.y + 5 - k.y) / 0.72, r = Math.hypot(x, y) || 1, dir = m === 3 && k.stT > 4 ? -1 : 1;
    if (!(m === 2 && k.laps >= 2) && r < 170) {
      let tx = -x, ty = -y; if (r <= 34) { const a = Math.atan2(y, x) + dir * 0.7, R = m === 3 ? 26 : 18; tx = Math.cos(a) * R - x; ty = Math.sin(a) * R - y; }
      ty *= 0.72; const l = Math.hypot(tx, ty) || 1; return { x: tx / l, y: ty / l };
    }
  }
  if (s.odd && s.odd.st !== 'roll' && !h.fly && s.oddN % 3) {   // «Чёт и нечет»: he steps off a lit tile (CONFIG.odd.cell) two times of three, and stands still on the third
    const w = 50, q = 40, y = h.y + 5, u = h.x - Math.floor(h.x / w) * w;
    if (((Math.floor(h.x / w) + Math.floor(y / q)) & 1) === s.odd.k) return { x: u < w / 2 ? -1 : 1, y: 0 };
  } else if (s.odd && s.odd.st !== 'roll' && !h.fly) return { x: 0, y: 0 };
  if (s.giant && s.giant.st !== 'doze' && s.giant.set && s.giantN % 3 === 1 && !h.fly) {   // «Спящий великан»: he steps out of one gully of three, sideways
    const G = s.giant, nx = -Math.sin(G.a), ny = Math.cos(G.a), la = (h.x - G.x) * nx + (h.y - G.y) * ny, sg = la < 0 ? -1 : 1;
    if (Math.abs(la) < 40) return { x: nx * sg, y: ny * sg };
  }
  if (s.giant && s.giant.st === 'lean' && s.giantN % 3 === 2 && !h.fly) {   // …in the second he stays in the middle, so they run him over
    const G = s.giant, nx = -Math.sin(G.a), ny = Math.cos(G.a), la = (h.x - G.x) * nx + (h.y - G.y) * ny;
    return Math.abs(la) > 4 ? { x: -nx * Math.sign(la), y: -ny * Math.sign(la) } : { x: 0, y: 0 };
  }
  if (s.belt && s.belt.st === 'lie' && s.belt.t > 1.2 && s.belts % 3 && !h.fly) {   // «Дырявый пояс»: he goes back for two fallen weapons of three
    const b = s.belt, dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d };
  }
  for (const e of s.enemies) {   // Печь-погорелица: he backs off slowly from one, stands before the next, steps aside from the third, runs from the fourth; half her rings and coals he takes
    if (e.dead || e.type !== 'stove' || !e.state || h.fly) continue;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, k = e.id % 4;
    if (e.state === 'stovetell' || e.state === 'stovepull') return k === 0 ? { x: dx / d * 0.45, y: dy / d * 0.45 } : k === 1 ? { x: 0, y: 0 } : k === 2 ? { x: -dy / d * 0.7, y: dx / d * 0.7 } : { x: dx / d, y: dy / d };
    if ((e.state === 'stovefull' || e.state === 'stovecoal') && k % 2) return { x: 0, y: 0 };
  }
  if (s.organ && (s.organ.st === 'play' || s.organ.st === 'count') && !h.fly && s.organ.n % 4 !== 0) {   // Хрустальный орган: he plays the first without a miss, lets every fifth note of the second go and every other one of the third, and walks away from the fourth
    const o = s.organ, gap = [0, 1e9, 5, 2][o.n % 4], z = o.notes.find(z => z.y < h.y + 14 && z.i % gap !== gap - 1), k = z ? z.k : o.next < o.tune.length ? o.tune[o.next] : 2, dx = o.x + (k - 2) * 22 - h.x, dy = o.y + 80 - h.y, m = Math.hypot(dx, dy) || 1;
    return m > 3 ? { x: dx / m, y: dy / m } : { x: 0, y: 0 };
  }
  if (s.organ && s.organ.n % 4 === 0 && !h.fly) return { x: 0, y: 1 };
  if (s.gate && s.gate.st === 'stand' && !h.fly && (s.gate.n + Math.floor(s.gate.seed * 3)) % 3 && Math.hypot(h.x - s.gate.x, h.y + 5 - s.gate.y) < 200) {   // Ворота заставы: of three gates he runs through two, time and again, and waits for the garrison on the far side
    const k = s.gate, dx = h.x - k.x, dy = h.y + 5 - k.y, ax = Math.abs(dx), go = (x, y) => { const m = Math.hypot(x, y) || 1; return { x: x / m, y: y / m }; };
    if (k.gs === 'open') return go(-dx, ax < 9 || k.into ? -k.side * 40 : k.side * 16 - dy);
    if (Math.hypot(dx, k.side * 40 - dy) > 6) return go(-dx, k.side * 40 - dy);
  }
  if (s.hut && !h.fly && (s.hut.n + Math.floor(s.hut.seed * 2)) % 2 && Math.hypot(h.x - s.hut.x, h.y + 5 - s.hut.y) < 160) {   // Избушка на курьих ножках: of two huts he runs round one, and then to its pies
    const k = s.hut, dx = h.x - k.x, dy = h.y + 5 - k.y, d = Math.hypot(dx, dy) || 1, p = s.pickups.find(p => p.kind === 'pie');
    if (k.st === 'stand') { const r = d > 40 ? -0.8 : d < 30 ? 0.6 : 0, mx = (-dy + dx * r) / d, my = (dx + dy * r) / d, m = Math.hypot(mx, my) || 1; return { x: mx / m, y: my / m }; }
    if (p) { const q = Math.hypot(p.x - h.x, p.y - h.y) || 1; return { x: (p.x - h.x) / q, y: (p.y - h.y) / q }; }
  }
  if (s.bkh && s.bkh.st === 'up' && s.bkh.n % 3 && !h.fly && s.bkh.t < 30 && s.bkh.down.length < (s.bkh.n % 3 === 1 ? 10 : 5)) {   // Бархан: of three dunes one all down, one half, one left alone; he circles it first, then along its crest from the end that is nearer
    const k = s.bkh, up = i => i >= 0 && i < 10 && !k.down.includes(i), cx = h.x - k.x, cy = h.y + 5 - k.y, cd = Math.hypot(cx, cy) || 1;
    if (k.t < 9 && cd < 160) { const r = cd < 48 ? 0.8 : cd > 58 ? -0.8 : 0, x = -cy / cd + cx / cd * r, y = cx / cd + cy / cd * r, m = Math.hypot(x, y); return { x: x / m, y: y / m }; }
    let b = null, bd = 220;
    for (let i = 0; i < 10; i++) { if (!up(i) || (up(i - 1) && up(i + 1))) continue; const a = k.a + Math.PI + ((i + 0.5) / 10 - 0.5) * 3.6, x = k.x + Math.cos(a) * 36 - h.x, y = k.y + Math.sin(a) * 36 - 5 - h.y, d = Math.hypot(x, y) || 1; if (d < bd) { bd = d; b = { x: x / d, y: y / d }; } }
    if (b) return b;
  }
  if (s.stare && s.stare.st === 'look' && s.stares % 3) return { x: 0, y: 0 };   // «Око сумрака»: he stands still under two eyes of three
  if (toRug && !h.fly && s.rugs.length) {   // --to-rug: onto a wild carpet shot down (Шальной ковёр); in the air he turns with the clock
    const k = s.rugs[0], dx = k.x - h.x, dy = k.y - h.y - 5, d = Math.hypot(dx, dy) || 1; return k.t < 1.6 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
  }
  if (toRug && h.fly && h.fly.rug) return { x: Math.cos(s.t * 1.7), y: Math.sin(s.t * 1.7) };
  if (toFork && s.fork && s.fork.got < 0 && s.forkN % 4) {
    const k = s.fork, a = k.a + (k.kinds.indexOf(['might', 'gold', 'mend'][s.forkN % 4 - 1]) - 1) * 1.05, dx = k.x + Math.cos(a) * 38 - h.x, dy = k.y + Math.sin(a) * 38 - h.y - 5, d = Math.hypot(dx, dy) || 1;
    if (d > 2) return { x: dx / d, y: dy / d };
  }
  if (toSoul && !h.fly && s.apart && s.apart.st === 'out') {
    const w = s.apart; let tx = w.x, ty = h.y, bd = 1e9;
    if (s.apartN % 4 === 0 && w.t < 12.5) return { x: 0, y: 0 };
    if (w.got < (s.apartN % 3 ? 3 : 2)) for (const m of w.marks) if (!m.at) { const x = w.x - w.side * m.a, y = w.y + m.b, d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; tx = x; ty = y; } }
    const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d };
  }
  const tu = toTurnip && !h.fly && s.turnip && (s.turnip.st === 'grow' || s.turnip.st === 'row') ? s.turnip : null;
  if (tu) {
    const n = tu.row.length, D = 19 + n * 9, z = tu.id % 4, go = tu.st === 'row' && (z === 0 ? n >= 6 : z === 1 ? n >= 10 || tu.t > 13 : z === 2 ? n > 1 : false);
    const dx = tu.x + (go ? Math.cos(tu.a) * D : 0) - h.x, dy = tu.y + (go ? Math.sin(tu.a) * D : 0) - 5 - h.y, d = Math.hypot(dx, dy) || 1;
    if (go ? d > 3 : d > 70 && z !== 3) return { x: dx / d, y: dy / d };
    const ex = h.x - tu.x - Math.cos(tu.a) * D, ey = h.y + 5 - tu.y - Math.sin(tu.a) * D, ed = Math.hypot(ex, ey) || 1;
    if (z === 3 && ed < 50) return { x: ex / ed, y: ey / ed };
  }
  const kn = toKnife && !h.fly ? s.knives.find(k => k.st === 'in' && k.id % 4 !== 3) : null;
  if (kn) {
    const go = kn.id % 4 === 1 || (kn.id % 4 === 2 ? kn.lie > 0 : kn.falls > 1), dx = kn.x - h.x, dy = kn.y - 5 - h.y, d = Math.hypot(dx, dy) || 1;
    if (go || d > 60) return { x: dx / d, y: dy / d };
    if (d < 24) return { x: -dx / d, y: -dy / d };
  }
  if (toSaucer && !h.fly && s.sau && s.sau.st === 'roll' && s.sauN % 4) {
    const k = s.sau; let ux = 0, uy = 0, gap = 1e9;
    if (s.sauN % 4 === 3) return { x: 0, y: 0 };
    for (const e of s.enemies) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (e.dead || e.prop || e.under || d > 130) continue; gap = Math.min(gap, d); ux += x / d / (d + 20); uy += y / d / (d + 20); }
    const l = Math.hypot(ux, uy); if (l > 1e-6) { ux /= l; uy /= l; const on = k.vx * ux + k.vy * uy > 15 || k.x * ux + k.y * uy < -25; if (gap > 30 || !on) return on ? { x: ux, y: uy } : { x: -ux, y: -uy }; }
  }
  if (toRope && !h.fly) {
    let e = null, bd = 1e9; for (const q of s.enemies) if (!q.dead && q.trait === 'rope' && !(q.dazeT > 0)) { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
    if (e && !e.skpSt && bd > 60 && bd < 260) return { x: (e.x - h.x) / bd, y: (e.y - h.y) / bd };
    if (e && e.skpSt && s.skpTurns % 4) {
      const x = h.x - e.skpX, y = h.y - e.skpY, d = y * e.skpUx - x * e.skpUy, a = x * e.skpUx + y * e.skpUy, m = d >= 0 ? 1 : -1, side = e.skpSd || m;
      const v = !e.skpSd ? (Math.abs(d) < 12 ? m : 0) : e.skpAt !== e.skpB && (d * side <= 0 || (10 + d * side) / 70 < (1 - e.skpQ) * e.skpT) ? -side : Math.abs(d) < 13 ? m : 0, b = Math.abs(a) > 18 ? -Math.sign(a) * 0.6 : 0;
      return { x: -e.skpUy * v + e.skpUx * b, y: e.skpUx * v + e.skpUy * b };
    }
    if (e && e.skpSt) return { x: 0, y: 0 };
  }
  if (toApple && !h.fly && s.mol && s.mol.st === 'play') {
    let b = null, bd = 1e9; for (const e of s.enemies) if (!e.dead && e.lasso && e.lasso.ph === 'mol') { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (b) { const k = (s.mol.id % 4 ? 1 : -1) / (bd || 1); return { x: (b.x - h.x) * k, y: (b.y - h.y) * k }; }
  }
  if (toKolob && !h.fly && s.kol) {
    const R = s.kol.R, m = R ? R.id % 4 : 0;
    if (R && m === 1) return { x: 0, y: 0 };
    if (R && m === 3) return { x: Math.cos(R.id), y: Math.sin(R.id) };
    if (R && m === 0) return { x: Math.cos(R.t * 5), y: Math.sin(R.t * 5) };
    let b = null, bd = 1e9; for (const e of s.enemies) if (!e.dead && !e.prop && !e.lasso && !(R && e.kolR === R.id) && !(s.t - e.kolAt < 3)) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (b) { const x = (b.x - h.x) / (bd || 1), y = (b.y - h.y) / (bd || 1), o = R ? 0 : bd < 60 ? 0.9 : 0.35; return { x: x * (1 - o) - y * o, y: y * (1 - o) + x * o }; }
  }
  if (toBrush && !h.fly) {
    const to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y) || 1; return { x: X / d, y: Y / d }; };
    let m = null; for (const q of s.brsMen) if (!m || q.t > m.t) m = q;
    if (m && s.brsGo % 4 === 3) return { x: 0, y: 0 };
    if (m) return m.t <= 0 && Math.hypot(m.x - h.x, m.y - h.y) < 4 ? { x: 0, y: 0 } : to(m.x, m.y);
    let e = null, bd = 1e9; for (const q of s.enemies) if (!q.dead && q.trait === 'brush') { const d = Math.hypot(q.x - h.x, q.y - h.y) - (q.brsSt === 'flat' ? 500 : 0); if (d < bd) { bd = d; e = q; } }
    if (e && e.brsSt === 'flat') return Math.hypot(e.x - h.x, e.y - h.y) > e.r + 5 ? to(e.x, e.y) : Math.floor(s.t * 4) % 2 ? { x: 1, y: 0.2 } : { x: -1, y: -0.2 };
    if (e && bd > 70 && bd < 260) return to(e.x, e.y);
  }
  if (toZhmur && !h.fly && s.stats.zhmur > 0 && (s.zhm || !(s.zhmT > 0))) {
    const P = s.zhm, o = P && s.enemies.find(e => !e.dead && e.lasso && e.lasso.ph === 'zhm');
    if (o) {
      const x = h.x - o.x, y = h.y - o.y, d = Math.hypot(x, y) || 1, w = P.id % 2 ? 1 : -1, k = P.id % 4 === 3 && P.t > 2 ? -1 : d < 40 ? 1 : d > 60 ? -1 : 0;
      return { x: (x * k - y * w * (k < 0 && P.id % 4 === 3 ? 0 : 1)) / d, y: (y * k + x * w * (k < 0 && P.id % 4 === 3 ? 0 : 1)) / d };
    }
    if (!P) { let b = null, bd = 1e9; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } } if (b && bd > 50) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd }; }
  }
  if (toCrock && !h.fly && s.crk) {
    const P = s.crk, m = P.id % 4;
    if (P.on) return m === 1 || m === 2 && P.t < 1.5 || m === 3 && P.t < 0.4 || m === 0 && P.t < 0.9 ? { x: 0, y: 0 } : { x: Math.cos(P.id * 2.1), y: Math.sin(P.id * 2.1), dash: m === 0 };
    if (P.k >= 1) {
      let b = null, bd = 1e9; for (const e of s.enemies) if (!e.dead && !e.prop && !e.lasso && !e.under) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
      if (b) return bd < 45 && P.id % 3 !== 2 ? { x: 0, y: 0 } : { x: (b.x - h.x) / (bd || 1), y: (b.y - h.y) / (bd || 1) };
    }
  }
  if (toPhoto && !h.fly && s.phoN) {
    const to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y) || 1; return { x: X / d, y: Y / d }; }, P = s.phoC[0], m = s.phoShots % 7, e0 = P && s.enemies.find(q => q.id === P.of && !q.dead);
    if (P && m === 6) return to(h.x * 2 - P.x, h.y * 2 - P.y);
    if (P && P.st === 'aim') {
      if ((m === 0 || m === 3) && e0) return to(e0.x, e0.y);
      if (m === 1) return { x: Math.cos(s.t), y: Math.sin(s.t) };
      let gx = 0, gy = 0; for (const q of s.enemies) if (!q.dead && !q.prop && !q.under) { const x = q.x - h.x, y = q.y - h.y, d = Math.hypot(x, y) || 1; if (d < 120) { gx += x / d / (d + 20); gy += y / d / (d + 20); } }
      if (Math.hypot(gx, gy) > 1e-9) return to(h.x + gx * 1000, h.y + gy * 1000);
    }
    if (P && P.st === 'lock' && m !== 1) { const k = h.y > P.fy ? 1 : -1; return m === 4 ? { x: 1, y: 0, dash: P.t < 0.05 } : { x: 0.2, y: k * 0.98 }; }
    let e = null, bd = 1e9; for (const q of s.enemies) if (!q.dead && q.trait === 'photo') { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
    if (e && bd > 70 && bd < 300) return to(e.x, e.y);
  }
  if (toGossip && !h.fly && s.gspN) {
    const to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y) || 1; return { x: X / d, y: Y / d }; }, P = s.gspL[0], m = s.gspGo % 4;
    if (P && m === 2) return { x: 0, y: 0 };
    if (P && m === 3) return { x: Math.cos(s.t * 1.3), y: Math.sin(s.t * 1.3) };
    if (P) {
      let ax = P.sx, ay = P.sy; for (let j = P.i; j < P.L.length; j++) {
        const o = s.enemies.find(e => e.id === P.L[j]); if (!o) break;
        if (j >= Math.min(P.L.length - 1, P.i + (m === 1 ? 1 : 0)) && !(P.hum[j] > 0)) { const X = o.x - ax, Y = o.y - ay, l = Math.hypot(X, Y) || 1, k = P.sd[j] > 0 ? 14 : -14; return to(ax + X / 2 + Y / l * k, ay + Y / 2 - X / l * k); }
        ax = o.x; ay = o.y;
      }
    }
    let e = null, bd = 1e9; for (const q of s.enemies) if (!q.dead && q.trait === 'gossip') { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
    if (e && bd > 80 && bd < 300) return to(e.x, e.y);
  }
  if (toWeep && !h.fly && s.wepN) {
    const to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y) || 1; return { x: X / d, y: Y / d }; }, m = s.wepGo % 3;
    let e = null, bd = 1e9; for (const q of s.enemies) if (!q.dead && q.trait === 'weep') { const d = Math.hypot(q.x - h.x, q.y - h.y) - (q.wepSt ? 500 : 0); if (d < bd) { bd = d; e = q; } }
    if (e && e.wepSt === 'wail') return bd + 500 > 50 ? to(e.x, e.y) : { x: 0, y: 0 };
    if (e && e.wepSt === 'fun') return bd + 500 > 30 ? to(e.x, e.y) : { x: 0, y: 0 };
    if (e && e.wepSt === 'cry') {
      if (m === 2) return { x: 0, y: 0 };
      if (m === 0) return Math.hypot(e.x - h.x, e.y - h.y) > 40 ? to(e.x, e.y) : { x: Math.cos(s.t), y: Math.sin(s.t) };
      let p = null, pd = 1e9; for (const q of s.wepPuds) if (q.t > -0.3) { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < pd) { pd = d; p = q; } }
      if (p && !(s.wepUp - s.t > 0.4)) return to(p.x, p.y - 5);
    }
    if (e && !e.wepSt && bd > 70 && bd < 260) return to(e.x, e.y);
  }
  if (toUzda && !h.fly && s.stats.uzda > 0 && (s.uzd ? s.uzd.st === 'ride' : !(s.uzdT > 0))) {
    const P = s.uzd, m = P ? P.id % 4 : 0, a = P ? P.id * 1.7 : 0;
    if (P && m === 3) return P.t < 3 ? { x: Math.cos(a + P.t * 4.4), y: Math.sin(a + P.t * 4.4) } : { x: 0, y: 0 };
    if (P && m === 1) return { x: Math.cos(a + P.t * 0.3), y: Math.sin(a + P.t * 0.3) };
    if (P && m === 2) return { x: Math.cos(a), y: Math.sin(a), dash: P.t > 2.5 };
    if (P) { const f = Math.floor(P.t / 1.1) % 2 ? -1 : 1; return { x: Math.cos(a) * f, y: Math.sin(a) * f }; }
    let gx = 0, gy = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d < 220) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) return { x: gx / l, y: gy / l };
  }
  if (toRod && !h.fly && s.stats.rod > 0 && (s.rod || s.rodT < 1.5)) {
    const P = s.rod, m = P ? P.id % 7 : 0;
    if (P && P.st === 'bite') { const k = m === 3 ? 1 : -1; if (m === 5 && Math.floor(s.t * 3) % 2) return { x: 0, y: 0 }; return { x: k * Math.cos(P.a), y: k * Math.sin(P.a), dash: m === 2 && P.t > 0.5 }; }
    if (P && P.st === 'yank') return { x: P.ux, y: P.uy };
    let gx = 0, gy = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d > 30 && d < 240) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) { const a = Math.atan2(gy, gx) + Math.sin(s.t * 1.1) * 0.8; return { x: Math.cos(a), y: Math.sin(a) }; }
  }
  if (toDivo && !h.fly && s.div) {
    const m = Math.floor(s.t / 9) % 4, P = s.div;
    if (P.st === 'go' && P.n >= (m === 1 ? 4 : 8) && m !== 3 && (m || s.t - P.since > 9)) { const o = s.enemies.find(e => !e.dead && e.lasso && e.lasso.ph === 'div' && e.lasso.m === P.id && e.lasso.i === P.n - 1); if (o) { const x = o.x - h.x, y = o.y - h.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; } }
    if (m === 2) return { x: Math.cos(s.t * 1.4), y: Math.sin(s.t * 1.4) };
    let gx = 0, gy = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d > 20 && d < 220) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) { const a = Math.atan2(gy, gx) + Math.sin(s.t * 1.3) * 1.1; return { x: Math.cos(a), y: Math.sin(a), dash: s.divStuck % 19 === 7 }; }
  }
  if (toScamp && !h.fly && s.scp) {
    const m = Math.floor(s.t / 7) % 4, R = s.scpRow;
    if (R) { if (m === 3) return { x: -R.uy, y: R.ux }; const off = (h.x - R.x) * -R.uy + (h.y - R.y) * R.ux, a = R.ux * 24 + R.uy * off, b = R.uy * 24 - R.ux * off, l = Math.hypot(a, b) || 1; return { x: a / l, y: b / l }; }
    if (m === 1) return { x: Math.cos(s.t * 1.8), y: Math.sin(s.t * 1.8) };
    let gx = 0, gy = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d > 20 && d < 220) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) { const a = Math.atan2(gy, gx) + Math.sin(s.t * 2.2) * 0.8; return { x: Math.cos(a), y: Math.sin(a), dash: s.scpN % 9 === 4 }; }
  }
  if (toSea && !h.fly && s.stats.sea > 0 && (s.sea || !(s.seaT > 0))) {
    const P = s.sea, m = P ? P.id % 4 : 0, a = P ? P.id * 1.7 + (m === 1 ? Math.floor(P.i + (P.t > 0.8 ? 1 : 0)) * 1.9 : 0) : 0;
    if (P && P.st !== 'still' && m) return m === 2 ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) };
    if (P && m === 3) return { x: -Math.cos(a), y: -Math.sin(a), dash: P.t > 1 };
    let gx = 0, gy = 0, b = 1e9; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (P && P.st === 'still') { if (e.seaF > s.t && d < b) { b = d; gx = x; gy = y; } } else if (d < 220) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) return { x: gx / l, y: gy / l };
  }
  if (toLeshy && !h.fly && s.lsh) {
    const m = Math.floor(s.t / 7) % 4; if (m === 1) return { x: Math.cos(s.t * 1.8), y: Math.sin(s.t * 1.8) }; if (m === 3) return { x: 0, y: 0 };
    let gx = 0, gy = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d < 220) { const w = 1 / (d + 20); gx += x / d * w; gy += y / d * w; } }
    const l = Math.hypot(gx, gy); if (l > 1e-9) return m === 0 ? { x: gx / l, y: gy / l, dash: s.lsh.id % 11 === 5 } : { x: -gx / l, y: -gy / l };
  }
  if (toSieve && !h.fly) {
    const w = s.weapons.find(w => w.rsh && w.rsh.some(P => P.st === 'hold')), P = w && w.rsh.find(P => P.st === 'hold');
    if (P) { const m = P.id % 4, k = Math.floor(P.t / 0.2) % 2, a = P.id * 1.7; return m === 0 ? { x: k ? 1 : -1, y: 0 } : m === 1 ? { x: Math.cos(a + (k ? 0.7 : -0.7)), y: Math.sin(a + (k ? 0.7 : -0.7)) } : m === 2 ? { x: Math.cos(s.t * 3), y: Math.sin(s.t * 3) } : { x: 0, y: 0 }; }
  }
  if (toSkalka && !h.fly) {
    const w = s.weapons.find(w => w.skl && w.skl.some(P => P.st === 'turn' || P.st === 'back')), P = w && w.skl.find(P => P.st === 'turn' || P.st === 'back');
    if (P) { const m = P.id % 4, d = Math.hypot(h.x - P.x, h.y - P.y) || 1, x = (h.x - P.x) / d, y = (h.y - P.y) / d; return m === 0 ? { x: -y, y: x } : m === 1 ? { x: Math.cos(s.t * 3), y: Math.sin(s.t * 3) } : m === 2 ? { x: 0, y: 0 } : { x, y }; }
  }
  if (toUhvat && !h.fly) {
    const w = s.weapons.find(w => w.uhv && w.uhv.st === 'hold'), F = w && w.uhv, m = F ? F.id % 4 : 0;
    if (F && m === 3) return { x: 0, y: 0 };
    if (F && m === 1) return { x: Math.cos(F.t * 4 + F.id), y: Math.sin(F.t * 4 + F.id) };
    let b = null, bd = 90; for (const e of s.enemies) if (!e.dead && !e.prop && !e.lasso) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
    if (b && (F || bd > 34)) { const k = F && m === 2 ? -1 : 1; return { x: (b.x - h.x) / (bd || 1) * k, y: (b.y - h.y) / (bd || 1) * k }; }
  }
  if (toRooster && !h.fly && s.rooster && s.rooster.st === 'crow' && s.rooster.id % 4) {
    const k = s.rooster, m = k.id % 4, d = k.p - (h.x * k.ux + (h.y + 5) * k.uy);
    if (m === 3) return { x: k.ux, y: k.uy };
    if (m === 2 && k.n === 2) return d > -20 ? { x: k.ux, y: k.uy } : { x: -k.uy, y: k.ux };
    return d < 18 ? { x: -k.ux, y: -k.uy } : d > 60 ? { x: k.ux, y: k.uy } : { x: 0, y: 0 };
  }
  if (toCrane && !h.fly && s.crane && s.crane.st === 'fly' && s.crane.id % 3) {
    const k = s.crane, dx = k.x + k.ux * 26 - h.x, dy = k.y + k.uy * 26 - h.y - 8, d = Math.hypot(dx, dy) || 1;
    if (k.run > 60) return { x: dx / d, y: dy / d };
  }
  const jl = toLamp && !h.fly ? s.jins.find(k => (k.st === 'out' || k.st === 'lie') && k.id % 4 !== 3) : null;
  if (jl) {
    const z = jl.id % 4, dx = jl.x - h.x, dy = jl.y - h.y - 5, d = Math.hypot(dx, dy) || 1;
    if (z === 2 && jl.st === 'out') return { x: -dx / d, y: -dy / d };
    if (z !== 1 || jl.st === 'lie') return d > 4 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
    if (jl.ct > 0) return { x: 0, y: 0 };
    if (d > 70) return { x: dx / d, y: dy / d };
  }
  if (toLode && !h.fly && s.lods.length) {
    let on = null, lie = null;
    for (const p of s.lods) {
      const e = s.enemies.find(o => o.id === p.own); if (!e) continue;
      const m = e.id % 4, c = p.st === 'call', far = Math.hypot(p.x - h.x, p.y - h.y - 5);
      if (m === 3) continue;
      if (p.st === 'lie' && m === 0 && far < 110 && (!lie || far < lie.d)) lie = { d: far, x: p.x - h.x, y: p.y - h.y - 5 };
      if (!c && p.st !== 'aim') continue;
      const ax = c ? p.x : e.x, ay = c ? p.y : e.y + 5, lx = (c ? e.x : p.x1) - ax, ly = (c ? e.y + 5 : p.y1) - ay, l = Math.hypot(lx, ly) || 1, u = Math.max(0, Math.min(1, ((h.x - ax) * lx + (h.y + 5 - ay) * ly) / l / l)), ox = h.x - ax - lx * u, oy = h.y + 5 - ay - ly * u, d = Math.hypot(ox, oy);
      if (d < 14 && (!on || d < on.d)) on = { d, m, sd: oy * lx - ox * ly >= 0 ? 1 : -1, x: -ly / l, y: lx / l };
    }
    if (on) return on.m === 1 ? { x: 0, y: 0 } : { x: on.x * on.sd, y: on.y * on.sd };
    if (lie) return { x: lie.x / (lie.d || 1), y: lie.y / (lie.d || 1) };
  }
  if (toSphinx && !h.fly && s.sph) {
    const k = s.sph, m = k.n % 4, w = m === 1 || (m === 2 && k.got < 1) ? k.right : (k.right + 1) % 3, x = k.x + [-34, 0, 34][w], y = k.y + 38 + [-2, 7, -2][w], dx = x - h.x, dy = y - h.y - 5, d = Math.hypot(dx, dy) || 1;
    if (k.st === 'ask' && m !== 3 && h.y + 5 < k.y + 8 && Math.abs(h.x - k.x) < 34) return { x: h.x < k.x ? -1 : 1, y: 0.3 };   // from behind it: round it
    if (k.st === 'ask' && m !== 3 && k.stT > 0.4) return k.off === w ? { x: 0, y: 1 } : d < 5 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
    if (k.st === 'no' && k.stT > 0.3 && !k.struck) return m === 2 ? { x: 0, y: 0 } : { x: 1, y: 0.2 };
  }
  if (toSwans && !h.fly && s.swn) {
    const k = s.swn, m = k.n % 4, to = (x, y) => { const dx = x - h.x, dy = y - h.y - 5, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
    if (k.st === 'sit' && k.t > 0.6 && m) { if (!k.has) return to(k.ax, k.ay); if (m !== 3) return to(k.x, k.y); }   // the third time he keeps the arrow, the fourth he leaves it
    if (k.st === 'dance') { if (m === 1) return { x: k.step % 3 === 1 ? 1 : -1, y: Math.sin(k.stT) * 0.5 }; if (k.step % 4 === 2) return { x: 0, y: 0 }; }
  }
  if (toStilt && !h.fly && s.stlN > 0) {
    let e = null, bd = 130; for (const o of s.enemies) if (!o.dead && o.trait === 'stilt') { const d = Math.hypot(o.x - h.x, o.y - h.y); if (d < bd) { bd = d; e = o; } }
    if (e && !e.stlSt && e.id % 4 < 3) return bd < 50 ? { x: 0, y: 0 } : { x: (e.x - h.x) / bd, y: (e.y - h.y) / bd };   // he waits for her to climb on
    if (e && e.stlSt === 'lift' && e.id % 4 < 3) {
      const B = e.stlF[1 - e.stlI], dx = B.x - h.x, dy = B.y - h.y, d = Math.hypot(dx, dy) || 1;
      if (e.stlC >= [0, 3, 5][e.id % 4]) return { x: dx / d, y: dy / d };
      if (e.id % 4 === 2) return { x: 0, y: 0 };
      const ax = h.x - e.stlTx, ay = h.y - e.stlTy, a = Math.hypot(ax, ay) || 1; if (a < 26) return { x: ax / a, y: ay / a };
    }
  }
  if (toPyatak && !h.fly && s.pyt) {
    const P = s.pyt, x = P.x - h.x, y = P.y - h.y, d = Math.hypot(x, y) || 1, m = s.pytN % 5;
    if (P.st === 'lie' && s.pytRolls % 2) return { x: x / d, y: y / d };
    if (P.st === 'hold' && (m === 3 || d < 28)) return { x: -x / d, y: -y / d };
    if (P.st === 'hold') return d > 55 ? { x: x / d, y: y / d } : { x: -y / d, y: x / d };
  }
  if (toPyatak && !h.fly && !s.pyt && !(s.pytT > 0) && s.stats.pyatak > 0) {   // ready: he goes to be bitten
    let o = null, bd = 150; for (const e of s.enemies) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (!e.dead && !e.prop && !e.under && e.dmg > 0 && d < bd) { bd = d; o = e; } }
    if (o && bd > 1) return { x: (o.x - h.x) / bd, y: (o.y - h.y) / bd };
  }
  if (toPave && !h.fly && s.pave) {
    const P = s.pave, R = P.road, m = s.pavN % 5, l = Math.hypot(P.ux, P.uy), since = s.t - P.from;
    if (R && R.ph === 'run') { if (m === 3 && R.at > 45) return { x: R.uy, y: -R.ux }; if (m === 4 && R.at > 60) return { x: 0, y: 0 }; if (m === 0 && R.at > 50) return { x: -R.ux, y: -R.uy }; return { x: R.ux, y: R.uy }; }
    if (R && R.ph === 'blow' && m === 2) return { x: R.ux, y: R.uy };
    if (!R && l > 0.3 && since > 5 && since < 12) return { x: P.ux / l, y: P.uy / l };
  }
  if (toBow && !h.fly) {
    const w = s.weapons.find(w => w.bow), B = w && w.bow, m = s.bowN % 4;
    if (B && B.p > 0.05) {
      if (m === 3 && B.p > 0.7 && B.p < 1) return { x: 0, y: 0 };
      if (m === 0 && B.full > 0.1 || m === 2 && B.p > 0.5) { const k = s.bowN % 8 < 4 ? 1 : -1; return { x: B.ux * 0.4 - B.uy * k * 0.917, y: B.uy * 0.4 + B.ux * k * 0.917 }; }
      return { x: B.ux, y: B.uy };
    }
  }
  if (toSneeze && !h.fly && s.sneeze && s.sneeze.st === 'itch' && s.sneeze.id % 4 !== 3 && s.sneeze.t > 1.55) {
    let ux = 0, uy = 0, best = null;
    for (const e of s.enemies) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (e.dead || e.prop || d > 130) continue; ux += x / d / (d + 30); uy += y / d / (d + 30); if (!best || e.maxHp > best.maxHp) best = e; }
    if (best && s.sneeze.id % 4 === 2) { ux = best.x - h.x; uy = best.y - h.y; }
    const l = Math.hypot(ux, uy); if (l > 1e-6) return { x: ux / l, y: uy / l };
  }
  if (toMilk && !h.fly && !s.mlks.some(o => o.st === 'pour' || o.st === 'run')) {   // none running: for the next jug, or a lantern to break
    let b = null, bd = 220; for (const p of [...s.pickups.filter(q => q.kind === 'milk'), ...s.props]) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; b = p; } }
    if (b && bd > 3) return { x: (b.x - h.x) / bd, y: (b.y - h.y) / bd };
  }
  if (toMilk && !h.fly && s.mlks.length) {
    const k = s.mlks.find(o => o.st === 'pour') || s.mlks.find(o => o.st === 'run');
    if (k) {
      const m = k.id % 4, go = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
      if (k.st === 'pour') {
        if (m === 1) return go(Math.cos(k.L / 38), Math.sin(k.L / 38));
        if (m === 2) return go(k.seed - 0.5, 1);
        if (m === 3) return go(Math.cos(k.L / 17), Math.sin(k.L / 17) + 0.2);
        if (k.t % 2 < 1) return { x: 0, y: 0 };
      } else if (m === 1 || m === 3) {
        let x = 0, y = 0; for (const p of k.P) { x += p[0] / k.P.length; y += p[1] / k.P.length; }
        return Math.hypot(x - h.x, y - h.y - 5) > 8 ? go(x - h.x, y - h.y - 5) : { x: 0, y: 0 };
      } else if (m === 2) { const p = k.P[Math.max(0, k.P.length - 1 - Math.floor(k.t * 6))]; return Math.hypot(p[0] - h.x, p[1] - h.y - 5) > 6 ? go(p[0] - h.x, p[1] - h.y - 5) : { x: 0, y: 0 }; }
    }
  }
  if (toKasha && !h.fly) {
    const k = s.kas.find(o => o.st === 'boil');
    if (k) {
      const dx = k.x - h.x, dy = k.y - h.y - 5, d = Math.hypot(dx, dy) || 1, m = k.id % 4, to = { x: dx / d, y: dy / d }, go = m === 1 ? k.t > 10 : m === 2 ? k.t > 4 : m === 3 ? k.t > 9 : false;
      if (m === 0) { if (d > 40) return to; if (d > 30 || k.t % 3 < 2) return { x: 0, y: 0 }; }
      else if (!k.on) return d > 1 ? { x: -dx / d, y: -dy / d } : { x: 1, y: 0 };
      else if (go) return to;
      else if (d > (m === 3 ? 60 : 90)) return to;
    }
  }
  if (toFlax && !h.fly) {
    const k = s.flax, m = s.flxSeen % 4, e = s.flxWraths ? s.enemies.find(o => o.type === 'noon' && !o.dead) : null;
    if (k && k.st === 'ask' && (m % 2 || (m === 2 && k.k < 3))) { const dx = k.mx - h.x, dy = k.my - h.y - 5, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
    if (e && m === 2 && Math.hypot(e.x - h.x, e.y - h.y) < 60) return { x: 0, y: 0 };
  }
  if (toAnvil && !h.fly && s.anv && s.anv.st === 'up' && s.anv.n % 4 !== 3) {
    const k = s.anv, dx = k.x - h.x, dy = k.y - h.y - 5, d = Math.hypot(dx, dy) || 1, ex = h.x - k.hx, ey = h.y + 5 - k.hy, e = Math.hypot(ex, ey) || 1;
    if (k.lock) { if (k.n % 4 === 1 && k.step === 1) return { x: 0, y: 0 }; if (e < 36) return k.step % 3 === 2 ? { x: ex / e, y: ey / e, dash: true } : { x: ex / e, y: ey / e }; }
    else if (!(k.n % 4 === 2 && k.step >= 2)) return d > 17 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
  }
  if (toSaw && !h.fly && s.saw && s.saw.st === 'up' && s.saw.n % 4 !== 3) {
    const k = s.saw, go = k.sl >= 0.45 && k.on >= [2, 5, 1, 7][k.flips % 4], dx = k.x - k.side * 29 - h.x, dy = k.y - h.y - 5, d = Math.hypot(dx, dy) || 1;
    if (go) return k.flips % 3 === 1 && d < 26 ? { x: dx / d, y: dy / d, dash: true } : { x: dx / d, y: dy / d };
    if (d > 40) return { x: dx / d, y: dy / d };
    if (d < 24) return { x: -dx / d, y: -dy / d };
  }
  if (toGrief && !h.fly && s.grief) {
    const w = s.grief, d = s.griefN % 2 ? -1 : 1, on = w.st === 'neck' ? w.t > 3 : w.st === 'haul' && s.griefN % 3 !== 2 && w.rope < 18;
    if (on && !(s.griefN % 5 === 3 && w.st === 'haul' && w.rope > 14 && Math.abs(w.acc) > 2.5)) { const a = Math.atan2(h.dirY, h.dirX) + d * 0.1; return { x: Math.cos(a), y: Math.sin(a) }; }
    if (on) return { x: -h.dirX, y: -h.dirY };
  }
  if (toBalloon && !h.fly && s.blnN) {
    const q = s.enemies.find(e => !e.dead && !e.under && e.blnSt);
    if (q && q.blnSt === 'ball') { if (s.blnFull % 4 === 0) return { x: 0, y: 0 }; const dx = q.x - h.x, dy = q.y - h.y, d = Math.hypot(dx, dy) || 1; if (d < 150) return { x: dx / d, y: dy / d }; }
    if (q && (q.blnSt === 'aim' || q.blnSt === 'zip')) return q.blnLeg === 2 ? { x: -q.blnUy, y: q.blnUx } : { x: 0, y: 0 };
  }
  if (toLapta && !h.fly && s.laps.length) {
    const k = s.laps.find(q => q.st === 'out');
    if (s.lapServes % 5 === 0) return { x: 0, y: 0 };
    if (k) { const dx = k.x1 - h.x, dy = k.y1 - h.y, d = Math.hypot(dx, dy); return d < 5 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; }
  }
  if (toDoors && !h.fly && s.dorOpens % 3) for (const k of s.doors) if (k.t > 2.1) {
    const a = Math.hypot(k.ax - h.x, k.ay - h.y) < Math.hypot(k.bx - h.x, k.by - h.y), dx = (a ? k.ax : k.bx) - h.x, dy = (a ? k.ay : k.by) - h.y - 5, d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }
  if (toBeads && !h.fly && h.hp > h.maxHp * 0.45) {
    let to = null, bd = 200; const at = (x, y, o) => { const d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; to = o; } };
    if (s.beads.length) for (const b of s.beads) at(b.x, b.y - 4, { x: b.x, y: b.y - 4 }); else if (!s.beadOff) for (const q of s.enemies) if (!q.dead && !q.prop && !q.under && !q.boss) at(q.x, q.y, q);
    if (to && bd > 1) return { x: (to.x - h.x) / bd, y: (to.y - h.y) / bd };
  }
  if (toFoes && !h.fly && s.sword && s.sword.st === 'hold') {   // --to-foes: at the nearest foe while he holds Меч-кладенец
    let e = null, bd = 160; for (const q of s.enemies) { if (q.dead || q.prop || q.under || q.boss) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
    if (e && bd > 18) return { x: (e.x - h.x) / bd, y: (e.y - h.y) / bd };
  }
  if (toBall && s.sman && (s.sman.st === 'ball' || s.sman.st === 'man' && s.sman.stT < 6)) {   // --to-ball: up to the ball of snow (Снеговик) and round with it in a wide ring; every second one is left at a third of its size; then he stands by a while
    const k = s.sman, dx = k.x - h.x, dy = k.y - h.y - 5, d = Math.hypot(dx, dy) || 1;
    if (k.st === 'man' || s.smanN % 2 === 0 && k.q > 0.33) return { x: 0, y: 0 };
    if (!k.push) return { x: dx / d, y: dy / d };
    const a = Math.atan2(dy, dx) + 0.12; return { x: Math.cos(a), y: Math.sin(a) };
  }
  if (toDrake && s.drake && (s.drake.st === 'egg' || s.drake.st === 'held')) {   // --to-drake: up to the dragon's egg (Драконье яйцо), then with it to the edge of the nearest fire (every second egg: into it)
    const k = s.drake, h = s.hero; let to = { x: k.x, y: k.y - 5 }, near = 2;
    if (k.st === 'held') { to = null; let bd = 1e9; if (s.drakeN > 1 || k.heat > 20) for (const [x, y] of globalThis.__lava(s, h.x, h.y + 5, 120)) { const d = Math.hypot(x - h.x, y - 5 - h.y); if (d < bd) { bd = d; to = { x, y: y - 5 }; near = 14; } } for (const z of s.hazards) if (z.kind === 'ember' && !z.dead) { const d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd) { bd = d; to = z; near = s.drakeN % 2 ? z.r + 6 : 2; } } }
    if (to) { const dx = to.x - h.x, dy = to.y - h.y, d = Math.hypot(dx, dy); return d > near ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; }
  }
  if (toTea && s.samovar && s.samovar.st !== 'gone') {   // --to-tea: over the samovar's cones one by one (Самовар), then up to it for the tea
    const k = s.samovar, h = s.hero; let to = k, bd = 1e9;
    for (const c of k.cones) { const d = Math.hypot(c.x - h.x, c.y - 9 - h.y); if (c.ft < 0 && d < bd) { bd = d; to = c; } }
    if (k.st === 'tea' && k.stT < 3) to = { x: k.x + 34, y: k.y };   // it stands ready a while first, so the frames show it
    const dx = to.x - h.x, dy = to.y - 9 - h.y, d = Math.hypot(dx, dy); return d > 3 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
  }
  if (toHelm && s.helms.length) {   // --to-helm: straight at the nearest helmet of a fallen knight (Шлем латника) within 120
    let m = null, bd = 120;
    for (const o of s.helms) if (o.st === 'lie') { const d = Math.hypot(o.x - s.hero.x, o.y - s.hero.y - 9); if (d < bd) { bd = d; m = o; } }
    if (m && bd > 1) return { x: (m.x - s.hero.x) / bd, y: (m.y - s.hero.y - 9) / bd };
  }
  if (toLeech) {
    let best = null, bd = 160;
    for (const e of s.enemies) { if (e.dead || e.trait !== 'leech') continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; best = e; } }
    if (best) return bd > 24 ? { x: (best.x - h.x) / bd, y: (best.y - h.y) / bd } : { x: 0, y: 0 };
  }
  if (toBurr) {
    let best = null, bd = 60;
    for (const z of s.hazards) { if (z.dead || z.kind !== 'burr' || !z.lay) continue; const d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd) { bd = d; best = z; } }
    if (!best) { bd = 150; for (const e of s.enemies) { if (e.dead || e.trait !== 'burr' || !(e.burrT > 0)) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; best = e; } } }
    if (best && bd > 0.5) return { x: (best.x - h.x) / bd, y: (best.y - h.y) / bd };
  }
  if (toPlough && s.plough && !s.plough.end) {
    const P = s.plough;
    if (P.held) { if (plN !== P.n) { plN = P.n; plA = Math.atan2(h.dirY, h.dirX); } plA += 1.45 / 60; return { x: Math.cos(plA), y: Math.sin(plA) }; }
    const dx = P.x - h.x, dy = P.y - h.y - 5, d = Math.hypot(dx, dy);
    if (d > 0.5) return { x: dx / d, y: dy / d };
  }
  let creep = 1;
  if (hush) {
    for (const e of s.enemies) {
      if (e.dead || e.type !== 'mole') continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (e.state === 'run' && d < 90) return { x: 0, y: 0 };
      if ((e.state === 'listen' || e.state === 'sniff') && d < 60) creep = 0.25;
    }
  }
  if (toEcho) {
    let best = null, bd = 150;
    for (const e of s.enemies) {
      if (e.trait !== 'rewind' || !e.past || !e.past.length || e.rwClock - e.past[0].c < 1.5) continue;
      const o = e.past[0], d = Math.hypot(o.x - h.x, o.y - h.y);
      if (d < bd) { bd = d; best = o; }
    }
    if (best && bd > 0.5) return { x: (best.x - h.x) / bd, y: (best.y - h.y) / bd };
  }
  if (toShaft && s.shaft && !s.shaft.end && !s.shaft.ride && s.shaft.t >= 0.6 && s.shaft.cd <= 0) {
    const m = s.shaft, da = Math.hypot(m.ax - h.x, m.ay - h.y - 5), db = Math.hypot(m.bx - h.x, m.by - h.y - 5);
    const [tx, ty, d] = da <= db ? [m.ax, m.ay, da] : [m.bx, m.by, db];
    if (d > 0.5) return { x: (tx - h.x) / d, y: (ty - h.y - 5) / d };
  }
  let fx = 0, fy = 0;
  for (const e of s.enemies) {
    if (e.sleep || e.state === 'hide' || e.state === 'sky') continue;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) + 1;
    if (d < 80) { fx += dx / d / d; fy += dy / d / d; }
  }
  let gx = 0, gy = 0, gd = 1e9;
  for (const g of s.gems) {
    const d = Math.hypot(g.x - h.x, g.y - h.y);
    if (d < gd) { gd = d; gx = (g.x - h.x) / d; gy = (g.y - h.y) / d; }
  }
  fx = fx * 40 + gx * 0.6; fy = fy * 40 + gy * 0.6;
  const l = Math.hypot(fx, fy);
  return l > 0.05 ? { x: fx / l * creep, y: fy / l * creep } : { x: 0, y: 0 };
}

// what the driver does between steps, as a list of actions the C# side replays: ['up', i] takes card i of
// getUpgradeChoices(s, n), ['evo'] the first evolution, ['omen', i], ['shop'] closes the shop, ['night'] enters endless
function settle(S, s, acts) {
  if (s.shop) { S.closeShop(s); acts.push(['shop']); }
  while (s.pendingLevels || s.pendingChests) {
    if (s.pendingLevels) {
      const n = s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3;
      acts.push(['up', n]);
      S.applyUpgrade(s, S.getUpgradeChoices(s, n)[0]); s.pendingLevels--; s.kitTurn = false;
    } else {
      const ev = S.getEvolutions(s);
      if (ev.length) { acts.push(['evo']); S.applyUpgrade(s, ev[0]); }
      else { acts.push(['up', 3]); S.applyUpgrade(s, S.getUpgradeChoices(s, 3)[0]); }
      s.pendingChests--;
    }
  }
  if (s.omenOffer) { acts.push(['omen', 0]); S.takeOmen(s, 0); }
}

module.exports = { loadSim, botInput, botDash, settle, ROOT };
