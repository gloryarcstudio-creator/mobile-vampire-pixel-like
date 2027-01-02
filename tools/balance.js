#!/usr/bin/env node
// Balance check: runs the pure simulation (config + core) headless with simple bots.
//
//   node tools/balance.js solo [--runs 6]                 one weapon only, ideal upgrade order
//   node tools/balance.js mix  [--runs 24] [--hero id] [--map id] [--chal a,b] [--cfg '{"props":{"max":0}}']
//                                                         normal runs, first offered upgrade; --cfg overrides CONFIG;
//                                                         --smart picks like a player: evolution key, weapon levels, damage items
//                                                         --dash dashes on when a blow is about to land (else it never dashes)
//                                                         --sidestep steps off foes' shots in flight (else it never does)
//                                                         --castle walks onto the row or column of a stone tower that is ready to slide (then steps off it); --castle-blind never steps off
//                                                         --hose stands on the hose of a fireman (Костяной пожарный, ash) till it swells, then lets him fly
//                                                         --unwrap keeps the bandage of a mummy (Мумия-размотайка, dunes) taut, so that she spins through the crowd after him
//                                                         --floe leads the crowd onto the floe a figure skater cuts (Горностай-фигурист, pass) and steps off at the last moment
//                                                         --whistle runs up the hill of a whistling crayfish (Рак-свистун, marsh) and shoves him off
//                                                         --lace runs through the threads of a lace-maker (Кружевница, ruins); --lace-blind does not step out of the rings where her puppets come down
//                                                         --lode picks up the iron a lodestone beetle (Железняк, mines) has cast, so that he hums in vain; --lode-blind never steps off its lanes
//                                                         --mime leads the crystal dancer (Передразница) through the crowd; --mime-blind does not see her line on the floor
//                                                         --knife runs for the stump of Волкодлак (forest) and pulls his knife out; --knife-blind never steps off the lane of his spring
//                                                         --flax tells Полудница (field) her tale, sign after sign; --flax-blind steps out of the way of her sickle neither
//                                                         --genie runs for the lamp of Джинн (dunes) and rubs it; --genie-blind never steps out from between his palms
//                                                         --stove leads the draught of a stove (Печь-погорелица, ash) over the crowd and fetches her loaves; --stove-blind does not mind the draught, her coals nor her bursting
//                                                         --leopard-blind never steps off a crouching snow leopard's lane (and shies from it
//                                                         while it prowls, as from any foe)
//                                                         --pend-blind never keeps off a swinging pendulum's line (Маятник on the ruins)
//                                                         --mole-blind never stands still nor creeps for a blind digger (Слепыш in the mines)
//                                                         --crow-blind never turns to keep a scarecrow in sight (Пугало on the field)
//                                                         --helm runs into the helmets of fallen knights lying near (Шлем латника, ruins)
//                                                         --dew keeps a sundew just out of its reach between himself and the crowd (Росянка, marsh)
//                                                         --rug steps on a wild carpet shot down near him and flies off (Шальной ковёр, dunes); --rug-blind does not turn aside from the place where one sets its riders down
//                                                         --roll goes for the ball of snow, rolls it before him and keeps near the snowman (Снеговик, pass)
//                                                         --drake picks up a dragon's egg and keeps by the fires with it (Драконье яйцо, ash)
//                                                         --joust rides in the ghost tourney (Призрачный турнир, ruins)
//                                                         --swing swings on the village swing in time (Качели, forest)
//                                                         --karavay sings the round dance in tune (Каравай, field)
//                                                         --trolley leads the crowd onto the rails (Вагонетки, mines)
//                                                         --sled pushes the pole of the carousel on the ice round (Карусель на льду, pass)
//                                                         --sphinx answers the stone sphinx's riddles, stepping on the right slab, and gets out from under its paw; --sphinx-guess steps on any of them (Каменный сфинкс, dunes)
//                                                         --swans fetches the frog tsarevna her arrow and conducts her dance: a lake, then swans while the crowd wades in it (Царевна-лягушка, marsh)
//                                                         --why tells what wounds the hero, by 50 s and in the last 20 s of the lost runs (hurtBy)
//                                                         --anvil leads the hammer from the clouds onto the anvil and gets out from under it (Небесная кузня, ash)
//                                                         --seesaw waits by the high end of the plank and jumps on it once enough of them sit (Подкидная доска, field)
//                                                         --tea goes for the samovar's cones, stays by it at the boil and drinks (Самовар, field)
//                                                         --goose turns on the geese that come near him till they lose their nerve (Гуси, field)
//                                                         --dune circles a barkhan till six foes are in its hollow, then runs along its crest (Бархан, dunes)
//                                                         --hut runs round the hut on hen's legs till he is before its door, then fetches its pies (Избушка на курьих ножках, forest)
//                                                         --belt-blind leaves the fallen weapon lying («Дырявый пояс»; else he goes back for it)
//                                                         --odd-blind takes no notice of the burning tiles («Чёт и нечет»; else he steps off a lit tile)
//                                                         --pnk-blind does not care for the stumps in «Займи пенёк» (else it stays by one while the music plays, and sits down 0.28 s after it has stopped)
//                                                         --wrm-blind does not look for the stone in «Холодно — горячо» (else by the warmth of his footprints)
//                                                         --knt-blind does not know the rope in «Кто кого перетянет» (else he hauls, and lets go as they heave)
//                                                         --cuf-blind plays no «Цу-е-фа» (else he runs into those his sign beats)
//                                                         --hedge-blind walks about in the maze («Живая изгородь») as if it were not there (else he makes for the nearest way out)
//                                                         --vault-blind pays no heed to the row of leapers («Чехарда»; else he steps out of its way)
//                                                         --spud-blind pays no heed to the hot potato («Горячая картошка»; else he hands it over and runs from whoever has it)
//                                                         --chasm-blind takes no notice of the chasm behind him («Пропасть за спиной»; else he turns aside from it)
//                                                         --grief-blind lets Горе sit on his neck («Горе верёвочкой»; else he runs a ring when it is near)
//                                                         --apart-blind takes no notice of his soul («Душа нараспашку»; else he gathers its sparks and steps up to the line)
//                                                         --giant-blind takes no notice of the way the ground will lean («Спящий великан»; else he makes for the upper side)
//                                                         --stare-blind walks on under the eye («Око сумрака»; else he stands still)
//                                                         --wolf-blind never slips out of a ring of wolves at the howl
//                                                         (Седая волчица), and shies from the pack as from any foe
//                                                         --dew-blind never steps back from a sundew leaning to him
//                                                         --shade leans west while the hero's long shadow is out (Долгая тень on the field)
//                                                         --plough takes a ghost plough (≤ 3 foes within 40, health over 40%) and walks round in a ring with it
//                                                         --bank with a foe's shot flying at him within 70, veers through a snowbank within 40 that lies his way, ≤ 2 foes by it (Сугробы)
//                                                         --give feather:3,might:2 starts every run with these items (idol:6 a weapon at level 6)
//                                                         --meta forge:2,might:5 starts every run with these Sanctuary levels bought
//                                                         --omen dew keeps that omen whenever it is offered (else the first)
//                                                         --captives goes to free a tied archer (else it leaves him)
//                                                         --keys runs for the cache a rusty key shows (else it leaves it)
//                                                         --matry runs to tread on the empty shells of a nesting doll (Элита-матрёшка)
//                                                         --door runs to an open door of Элита-привратница and slams it
//                                                         --thimble keeps an eye on the thimble Элита-напёрсточница sits under, goes up to it and lifts it, and keeps clear of the other two
//                                                         --photo brings the frame of Элита-светописец upon her and gets out of it before the flash
//                                                         --gossip runs through the thread of Элита-сплетница where the word is or is about to come
//                                                         --weep skids through the tears of Элита-несмеяна at the thick of the crowd, and out of the ring when she draws breath to howl
//                                                         --brush runs over the wet pictures of Элита-рисовальщица, then to and fro over her
//                                                         --rope runs under the rope of Элита со скакалкой while it is up, three times
//                                                         --stilt knocks the standing stilt out from under Элита на ходулях while the other is in the air, and keeps out of the ring where that comes down
//                                                         --mantle steps aside from the red lane of Элита в мантии and onto her train once her court is on it
//                                                         --balloon runs into the taut ball of Надутая элита and dodges her darts
//                                                         --lapta stands in the ring where the ball of Элита с лаптой is to land and bats it back
//                                                         --charm runs to touch a charm stone (Заговорённая элита; else only weapons chip it)
//                                                         --sail boards a sand yacht and steers it at the nearest foes (else it leaves it)
//                                                         --wisps follows the marsh lights (else it leaves them)
//                                                         --gate runs through the fort's gateway time and again (Ворота заставы, ruins); --gate-blind walks into the wall
//                                                         --organ catches the notes of a crystal organ (Хрустальный орган, mines; else he pays it no heed)
//                                                         --mill pushes a ruins millstone into the thickest crowd beyond it (else it only bumps it)
//                                                         --lamps goes for lanterns and finds within 110
//                                                         --mortar flies a mortar (Летучая ступа) to the thick of the crowd
//                                                         --fern runs with the fern flower (Цвет папоротника) past the thick of the crowd and never looks back
//                                                         --league picks each step of the seven-league boots (Сапоги-скороходы) onto the thickest of the foes
//                                                         --turnip keeps by the turnip (Репка) while the foes line up, and takes hold of the end of the row
//                                                         --kasha keeps by the porridge pot (Горшочек каши) and tells it to stop in its last two seconds
//                                                         --suma runs in a ring while the two lads (Двое из сумы) play, so that the line between them sweeps the crowd
//                                                         --knights leads the thirty-three knights (Тридцать три богатыря) into the crowd, and stands inside their ring of shields when he is hurt or beset
//                                                         --needle drives the hare of Кощеев ларец through the crowd, catches it, then the egg, or picks the needle up
//                                                         --stove steers Емелина печь into the thickest of the crowd
//                                                         --swatter stands still as a bait for Мухобойка's fly and leaps out from under the blow
//                                                         --milk goes and stands in his river (Крынка молока) once it runs, and drinks
//                                                         --saucer swings the apple (Яблочко на блюдечке) back and forth at the crowd: runs the way it rolls
//                                                         --cloth lays the tablecloth (Скатерть-самобранка) where most foes can sit down to it, and has a dish left free when hurt
//                                                         --chalk stands in a chalk circle (Обережный мел) while it holds
//                                                         --spring wades into a hot spring on the pass when badly hurt and the water is clear
//                                                         --vein goes to a crystal vein in the mines and digs while the crowd round it is thin
//                                                         --shaft dives into an old shaft in the mines when the crowd round him is thick and thinner by the far mouth
//                                                         --caravan walks into a laden ghost camel of a passing caravan on the dunes, from its own side of the lane,
//                                                                   while the lane by it is thin (≤ 3 foes within 40) and the hero above 40% health
//                                                         --geyser steps onto a bubbling ash geyser near it when foes crowd in (else it walks over them by chance)
//                                                         --place heads for the golden circle of «Место силы» while no foe is at its heels
//                                                         --toy runs round a wind-up elite (Заводная элита) near him till her spring breaks
//                                                         --beads gathers Стеклянные бусы off the ground while no foe on its feet is close
//                                                         --fork walks down a road of «Распутье»: the heart's under 60% health, else the sword's
//                                                         (--fork gold: always the coins'; without it the bot steps on a road only by chance)
//                                                         --iris runs under the bow of «Радуга» for its +30%
//                                                         --clew runs along the thread of Клубок-путеводник to the ball at its end
//                                                         --rod runs straight away from the float as soon as one bites (Удочка)
//                                                         --sea runs where the most foes stand as each of the three waves rises, then from figure to figure (Море в бутылке)
//                                                         --uzda gallops through the thickest of the crowd and turns round so that the mount kicks at it (Уздечка)
//                                                         --zhmur leads the blindfolded foe through the crowd (Платок для жмурок)
//                                                         --apple plays tag with those the apple has made children (Молодильное яблоко)
//                                                         --pyatak stays near the foe that holds his coin (Неразменный пятак) and picks it up when it lies on the ground
//                                                         --mitten comes for Рукавичка when it is stuffed and puts it on
//                                                         --bayun goes right for a song and left for a tale by turns (Кот учёный)
//                                                         --divo runs round and catches the tail of the string behind the wonder goose (Птичница)
//                                                         --scamp aims between two foes ahead of him and runs through the «ручеёк» to its end (Пострел)
//                                                         --leshy walks over the crowd while it is led astray, and into it to grow when the next hoot is due (Леший)
//                                                         --crock stops to hide under the pot when a crowd is coming (Горшеня)
//                                                         --kolob steers a roll at the thickest of the crowd (Колобок)
//                                                         --pave keeps to a straight line for his road and walks it to its end (Китоврас)
//                                                         --goat runs straight at a foe with others behind it once her horns are down (Коза-дереза)
//                                                         --clack turns sharply when the hammering toy would catch a few (Игрушечник)
//                                                         --domino brings the row of slabs round a crowd and closes the ring («Каменное домино»)
//                                                         --gorodki runs out behind the chalk line before he throws the bat («Городки»)
//                                                         --paper goes so as to get all three figures of «Чистый лист»
//                                                         --pan runs under the pancakes of «Сковорода»
//                                                         --oxo plays «Крестики-нолики»: goes for the row that takes the fewest steps
//                                                         --sieve runs in zigzags while the sieve hangs over somebody («Решето»)
//                                                         --skalka runs so that the pin on its way home rolls over most foes («Скалка»)
//                                                         --uhvat runs at the crowd while there is room on the fork («Ухват»)
//                                                         --bow runs straight till the string gleams, then turns («Тугой лук»)
//                                                         --kubar runs up to a whipped top that has slowed down («Кубарь»)
//                                                         --sneeze turns to the thick of the crowd to sneeze at it («Чих к правде»)
//                                                         --inside runs into the crowd while his shirt is inside out («Рубаха наизнанку»)
//                                                         --daisy stops at the word he needs («Любит, не любит»)
//                                                         --slumber leads his dream-self over the crowd («Летал во сне»)
//                                                         --eagle picks the coin up with the side he needs («Орёл или решка»)
//                                                         --guest leads the shadow of the fork, the spoon, the knife («Упала вилка») onto the crowd and stops there, goes for the honey-cake
//                                                         --rooster runs into the light of the dawn and meets the third cock-crow there («Третьи петухи»)
//                                                         --crane runs to meet the shadow of the cranes' leader («Журавлиный клин»)
//                                                         --depart sits down when his bundle is ready and the crowd is near, then runs straight off («Присядем на дорожку»)
//                                                         --china runs into the foes that carry crockery («Посуда к счастью»)
//                                                         --salt runs at a free-for-all of «Просыпанная соль» to kick it on
//                                                         --comet goes round the crowd with the tail of «Хвостатая звезда», so that it lies in its light
//                                                         --hurl-blind runs on into the landing ring of a foe an «Элита-метательница» throws (else it turns aside)
//                                                         --burr-blind runs on into a «Репейная элита»'s burrs in flight and on the ground (else it turns aside)
//                                                         --loc-blind stays on the lane of a swarm of locusts (Саранча) (else it steps off it once the lane is set)
//                                                         --harv-blind runs on into a «Жница»'s sickle flying its loop (else it turns aside)
//                                                         --snare-blind walks straight over the old traps of «Забытые капканы» (else it turns aside)
//                                                         --seed0 96 starts the run seeds at 97 instead of 1 (a second sample, to tell a change from noise)
//
// solo prints, per weapon: kills by 5 and 15 minutes with an immortal hero that circles and
// lets enemies come to it (fair to close-range weapons), and the median survival time of a
// mortal hero that runs from enemies and grabs gems.
// mix prints median survival, finales, wins, and per-weapon damage share and damage per
// second while owned (from s.dmgBy); with boons taken, also from when the cards ran out of items (Сверх предела).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
function loadSim() {
  const src = ['config', 'core'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n');
  // config.js and core.js only declare globals; expose what the bots need.
  return new Function(src + '\nreturn { sklWay, spudFit, swnWade, sphSlab, CONFIG, WEAPONS, PASSIVES, ENEMIES, HEROES, MAPS, createGame, stepGame, applyUpgrade, getUpgradeChoices, fateOn, fateDraw, getChestChoices, getEvolutions, evolutionOf, enterEndless, closeShop, takeOmen, OMENS, closeRing, springWarm, geyserPhase, lavaPools, snowBank, bankAt, shadeLine, onShade, serpAt };')();
}

// «Забытые капканы»: keep off an old trap that lies in the way ahead, turning aside from it (twice, for a second one);
// --snare-blind walks straight on
function snareDodge(S, s, inp) {
  const h = s.hero, fy = h.y + S.CONFIG.bog.foot;
  for (let pass = 0; pass < 2; pass++) {
    const l = Math.hypot(inp.x, inp.y);
    if (l < 0.01 || h.dashT > 0) return;
    const ux = inp.x / l, uy = inp.y / l;
    let turn = 0;
    for (const k of s.traps) {
      if (!k.wild || !k.armed || k.dead) continue;
      const px = k.x - h.x, py = k.y - fy, along = px * ux + py * uy, side = py * ux - px * uy;
      if (along > -3 && along < 26 && Math.abs(side) < 10) { turn = side >= 0 ? -0.9 : 0.9; break; }
    }
    if (!turn) return;
    const c = Math.cos(turn), sn = Math.sin(turn);
    inp.x = (ux * c - uy * sn) * l; inp.y = (ux * sn + uy * c) * l;
  }
}
// Элита-метательница: where he would be when a thrown foe lands is inside its ring: turn aside, across his way and away
// from the ring's heart (standing, step out of it); --hurl-blind runs on
function hurlDodge(S, s, inp) {
  const T = S.CONFIG.elite.traits.hurler, h = s.hero, fy = h.y + S.CONFIG.bog.foot, sp = S.CONFIG.hero.speed * s.stats.speed;
  for (const o of s.enemies) {
    if (o.dead || !o.hurl) continue;
    const H = o.hurl, left = (H.ph === 'lift' ? T.lift - H.t : 0) + T.air - (H.ph === 'air' ? H.t : 0);
    const px = h.x + inp.x * sp * left, py = fy + inp.y * sp * left, R = T.r + h.r * 0.5 + 6, qx = (px - H.x1) / R, qy = (py - H.y1) / (R * T.flat);
    if (qx * qx + qy * qy >= 1) continue;
    const cx = H.x1 - h.x, cy = H.y1 - fy, il = Math.hypot(inp.x, inp.y);
    let ax, ay;
    if (il > 0.05) { ax = -inp.y; ay = inp.x; if (ax * cx + ay * cy > 0) { ax = -ax; ay = -ay; } }
    else { const cl = Math.hypot(cx, cy) || 1; ax = -cx / cl; ay = -cy / cl; }
    const mx = inp.x * 0.5 + ax, my = inp.y * 0.5 + ay, ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
  }
}
// Репейная элита: a burr in flight that will pass within reach of where he runs in the next 0.7 s, or one lying in his
// way: turn aside, across his way and away from it; --burr-blind runs on
function burrDodge(S, s, inp) {
  const h = s.hero, sp = S.CONFIG.hero.speed * s.stats.speed, il = Math.hypot(inp.x, inp.y);
  for (const z of s.hazards) {
    if (z.dead || z.kind !== 'burr') continue;
    let cx, cy;
    if (z.lay) {   // lying: is it within reach of where he will be a third of a second on?
      const px = h.x + inp.x * sp * 0.33, py = h.y + inp.y * sp * 0.33;
      if (Math.hypot(px - z.x, py - z.y) > h.r + 10) continue;
      cx = z.x - h.x; cy = z.y - h.y;
    } else {   // in flight: its closest pass to where he runs, in the next 0.7 s
      const rx = z.x - h.x, ry = z.y - h.y, vx = z.vx - inp.x * sp, vy = z.vy - inp.y * sp, vv = vx * vx + vy * vy || 1;
      const tc = Math.max(0, Math.min(0.7, -(rx * vx + ry * vy) / vv)), qx = rx + vx * tc, qy = ry + vy * tc;
      if (qx * qx + qy * qy > (h.r + z.r + 5) ** 2) continue;
      cx = qx; cy = qy;
    }
    let ax, ay;
    if (il > 0.05) { ax = -inp.y; ay = inp.x; if (ax * cx + ay * cy > 0) { ax = -ax; ay = -ay; } }
    else { const cl = Math.hypot(cx, cy) || 1; ax = -cx / cl; ay = -cy / cl; }
    const mx = inp.x * 0.5 + ax, my = inp.y * 0.5 + ay, ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
    return;
  }
}
// Жница: her sickle on its loop that will pass within reach of where he runs in the next 0.6 s: turn aside, across his
// way and away from it; --harv-blind runs on
function harvDodge(S, s, inp) {
  const h = s.hero, sp = S.CONFIG.hero.speed * s.stats.speed, il = Math.hypot(inp.x, inp.y);
  for (const z of s.hazards) {
    if (z.dead || z.kind !== 'serp' || z.struck) continue;
    const W = S.ENEMIES[z.by].toss.wide;
    let cx = null, cy = 0;
    for (let i = 1; i <= 12; i++) {
      const dt = i * 0.05, u = Math.min(1, (z.t + dt) / z.life), [x, y] = S.serpAt(z.ox, z.oy, z.ax, z.ay, z.side, W, z.ex, z.ey, u);
      const qx = x - (h.x + inp.x * sp * dt), qy = y - (h.y + inp.y * sp * dt);
      if (qx * qx + qy * qy < (h.r + z.r + 5) ** 2) { cx = qx; cy = qy; break; }
      if (u >= 1) break;
    }
    if (cx === null) continue;
    let ax, ay;
    if (il > 0.05) { ax = -inp.y; ay = inp.x; if (ax * cx + ay * cy > 0) { ax = -ax; ay = -ay; } }
    else { const cl = Math.hypot(cx, cy) || 1; ax = -cx / cl; ay = -cy / cl; }
    const mx = inp.x * 0.5 + ax, my = inp.y * 0.5 + ay, ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
    return;
  }
}
// Шальной ковёр: a carpet is about to set its riders down on his way: turn aside from the place; --rug-blind runs on.
// --rug goes for one that lies tame near him
function rugDodge(S, s, inp) {
  const h = s.hero, il = Math.hypot(inp.x, inp.y);
  if (il < 0.05 || h.fly) return;
  for (const e of s.enemies) {
    if (e.dead || !S.ENEMIES[e.type].rides || (e.state !== 'land' && e.state !== 'off')) continue;
    const cx = (e.state === 'off' ? e.x : e.landX) - h.x, cy = (e.state === 'off' ? e.y : e.landY) - h.y, along = (cx * inp.x + cy * inp.y) / il, side = (cy * inp.x - cx * inp.y) / il;
    if (along < -6 || along > 80 || Math.abs(side) > 26) continue;
    const sg = side >= 0 ? -1 : 1, mx = inp.x * 0.5 - inp.y * sg, my = inp.y * 0.5 + inp.x * sg, ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
    return;
  }
}
function rugGo(S, s, inp) {
  const h = s.hero;
  if (h.fly || h.dashT > 0) return;
  let r = null, bd = 80;
  for (const q of s.rugs) { const d = Math.hypot(q.x - h.x, q.y - h.y - S.CONFIG.bog.foot); if (d < bd) { bd = d; r = q; } }
  if (!r) return;
  let n = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && Math.hypot(e.x - r.x, e.y - r.y) < 20) n++;
  if (n > 4) return;
  const dx = r.x - h.x, dy = r.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1, mx = inp.x * 0.4 + dx / d, my = inp.y * 0.4 + dy / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Меч-кладенец: --sword goes at the nearest foes while he holds it (the blade strikes where he goes), if he is well enough
function swordGo(S, s, inp) {
  const h = s.hero, W = s.sword;
  if (W.st !== 'hold' || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4) return;
  let e = null, bd = 130;
  for (const q of s.enemies) { if (q.dead || q.prop || q.under || q.boss || q.thrall || q.calm) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
  if (!e || bd < 24) return;
  const dx = (e.x - h.x) / bd, dy = (e.y - h.y) / bd, mx = inp.x * 0.3 + dx, my = inp.y * 0.3 + dy, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Цвет папоротника: --fern never turns more than 80 degrees off his way while the flower burns, and of the ways left takes the one that
// leaves the most foes behind close to him, with few of them right in his path
function fernGo(S, s, inp) {
  const h = s.hero, F = s.fern, C = S.CONFIG.props.fern;
  if (h.fly || h.dashT > 0) return;
  let top = -1e9, bx = F.dx, by = F.dy;
  const live = s.enemies.filter(e => !e.dead && !e.prop && !e.under && !e.thrall && !e.calm && Math.hypot(e.x - h.x, e.y - h.y) < 110);
  for (let i = -4; i <= 4; i++) {
    const a = Math.atan2(F.dy, F.dx) + i * 0.33, ux = Math.cos(a), uy = Math.sin(a);
    let v = (ux * inp.x + uy * inp.y) * 1.5 - Math.abs(i) * 0.1;
    for (const e of live) {
      const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy, b = Math.abs(y * ux - x * uy);
      if (f < 0) continue;
      if (b < 11 + e.r && f < 60) v -= (e.fernT > 0 ? 0.6 : 1.1) * (e.boss || e.elite ? 5 : 1) * (1 - f / 80) * (h.hp < h.maxHp * 0.4 ? 3 : 1);
      else if (b < C.wide && e.fernN !== F.id) v += 0.55;
    }
    if (v > top) { top = v; bx = ux; by = uy; }
  }
  inp.x = bx; inp.y = by;
}
// Скатерть-самобранка: --cloth. While it lays itself he keeps going, of 16 ways the one with the most foes within a call of the places to come and few
// right in it; at the feast, badly hurt, he goes for a dish that nobody has taken
function clothGo(S, s, inp) {
  const h = s.hero, k = s.cloth, C = S.CONFIG.props.cloth;
  if (h.fly || h.dashT > 0) return;
  const near = (x, y, r) => s.enemies.reduce((n, e) => n + (!e.dead && !e.under && !(e.feastT > 1) && Math.hypot(e.x - x, e.y - y) < r ? 1 : 0), 0);
  if (k.st === 'feast' && h.hp < h.maxHp * 0.7) {
    let b = null, bd = 90;
    for (const q of k.seats) if (!q.e && q.left > 0) { const d = Math.hypot(q.tx - h.x, q.ty - h.y - S.CONFIG.bog.foot); if (d < bd && near(q.tx, q.ty, 16) < 2) { bd = d; b = q; } }
    if (b) { const dx = b.tx - h.x, dy = b.ty - h.y - S.CONFIG.bog.foot; inp.x = dx / (bd || 1); inp.y = dy / (bd || 1); }
    return;
  }
  if (k.st !== 'lay') return;
  const live = s.enemies.filter(e => !e.dead && !e.prop && !e.under && !e.thrall && !e.calm && !(e.feastT > 1) && Math.hypot(e.x - h.x, e.y - h.y) < 130);
  let top = -1e9;
  const wx = inp.x, wy = inp.y;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
    let v = (ux * wx + uy * wy) * 1.5 + (ux * h.dirX + uy * h.dirY) * 0.8;
    for (const e of live) {
      const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy, b = Math.abs(y * ux - x * uy);
      if (f < 0) continue;
      if (b < 11 + e.r && f < 50) v -= 1.2 * (e.boss || e.elite ? 5 : 1) * (1 - f / 70) * (h.hp < h.maxHp * 0.4 ? 3 : 1);
      else if (b < C.call && f < 90) v += 0.4;
    }
    if (v > top) { top = v; inp.x = ux; inp.y = uy; }
  }
}
// Репка: --turnip. While the row grows he keeps within reach of it; ten in it (or six, and he is hurt, or their time is running
// out): off to its end
function turnipGo(S, s, inp) {
  const h = s.hero, k = s.turnip, C = S.CONFIG.props.turnip;
  if (h.fly || h.dashT > 0 || k.st !== 'row' && k.st !== 'grow') return;
  const n = k.row.length, D = C.first + n * C.pitch, foot = S.CONFIG.bog.foot, tx = k.x + Math.cos(k.a) * D - h.x, ty = k.y + Math.sin(k.a) * D - h.y - foot, td = Math.hypot(tx, ty) || 1;
  if (k.st === 'row' && n >= C.need && (n >= C.full || h.hp < h.maxHp * 0.5 || C.t - k.t < 5)) { inp.x = tx / td; inp.y = ty / td; return; }
  const dx = k.x - h.x, dy = k.y - h.y - foot, d = Math.hypot(dx, dy) || 1;
  if (d > 60) { const q = Math.min(1.5, (d - 60) / 30), x = inp.x + dx / d * q, y = inp.y + dy / d * q, l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l; }
}
// Мухобойка: --swatter. With three foes or more within 75 (none at arm's length) he stands still, the fly sits down on his head; once the shadow has stopped, he leaps out the way with the fewest in it
function muhGo(S, s, inp) {
  const h = s.hero, P = s.muh, C = S.CONFIG.props.swatter; if (!P || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.35) return;
  const near = s.enemies.filter(e => !e.dead && !e.prop && Math.hypot(e.x - h.x, e.y - h.y) < 46);
  const out = P.st !== 'aim' && P.st !== 'gone' && P.bait && P.st === 'sit' && P.t >= C.self - C.lock || P.st === 'down' && Math.hypot(P.sx - h.x, P.sy - h.y) < C.own + 4;
  if (out) {   // the way with the fewest in it
    let best = -1e9, ba = 0; for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6, ux = Math.cos(a), uy = Math.sin(a); let v = ux * inp.x + uy * inp.y; for (const e of near) { const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1; if ((dx * ux + dy * uy) / d > 0.6) v -= 1 - d / 60; } if (v > best) { best = v; ba = a; } }
    inp.x = Math.cos(ba); inp.y = Math.sin(ba); return;
  }
  if (P.bait && (P.st === 'go' || P.st === 'sit')) { inp.x = inp.y = 0; return; }
  if (P.st === 'fly' && P.left > 1 && P.t > C.buzz - C.still - 0.05 && s.enemies.filter(e => !e.dead && !e.prop && Math.hypot(e.x - h.x, e.y - h.y) < 75).length >= 3 && near.every(e => Math.hypot(e.x - h.x, e.y - h.y) > h.r + e.r + 1)) inp.x = inp.y = 0;
}
// Емелина печь: --stove. On it he goes where the most foes stand in its way within 120 (an elite counts against it, a guardian more so, and so does a sharp turn), unless he has less than 0.3 of his health
function emlGo(S, s, inp) {
  const h = s.hero, P = s.eml; if (!P || P.st !== 'ride' || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.3) return;
  const L = s.enemies.filter(e => !e.dead && !e.prop && !e.lasso && !e.under && !(e.emlT > s.t + 0.3) && Math.hypot(e.x - h.x, e.y - h.y) < 130); let best = -1e9, ba = P.a;
  for (let q = -8; q < 8; q++) {
    const a = P.a + q * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a); let v = -Math.abs(q) * 0.45;
    for (const e of L) { const dx = e.x - h.x, dy = e.y - h.y, al = dx * ux + dy * uy, sd = Math.abs(dy * ux - dx * uy); if (al > 0 && al < 120 && sd < 15 + e.r * 0.5 + al * 0.12) v += (e.boss ? -5 : e.elite ? -1 : 1) * (1 - al / 170); }
    if (v > best) { best = v; ba = a; }
  }
  inp.x = Math.cos(ba); inp.y = Math.sin(ba);
}
// Кощеев ларец: --needle. He runs as he always does till fourteen deaths are on the needle or 4.5 s are gone (the hare finds the crowd by itself), then he is after the hare, to where it comes down; under the duck after 2 s, or with
// twenty-six; to the spot under the egg, or to the needle. On the way he goes round those who can bite. Under a third of his health he lets it all be, till the egg falls
function kosGo(S, s, inp) {
  const h = s.hero, D = s.kos, C = S.CONFIG.props.koschei; if (h.fly || h.dashT > 0) return; let x, y;
  if (h.hp < h.maxHp * 0.33 && D.st !== 'egg' && D.st !== 'lie') return;
  if (D.st === 'hare') { if (D.L.length < 14 && D.t < 4.5) return; x = D.up ? D.x1 : D.x; y = D.up ? D.y1 : D.y; }
  else if (D.st === 'duck') { if (D.t < 2 && D.L.length < 26) return; const a = D.a + D.dir * 0.5; x = D.cx + Math.cos(a) * D.r; y = D.cy + Math.sin(a) * D.r * C.duck.squash; }
  else if (D.st === 'egg' || D.st === 'lie') { x = D.x; y = D.y; } else return;
  const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d < 3) { inp.x = inp.y = 0; return; } const a0 = Math.atan2(dy, dx);
  const L = s.enemies.filter(e => !e.dead && !e.prop && !e.lasso && !e.under && !(e.dazeT > 0.3) && Math.hypot(e.x - h.x, e.y - h.y) < 50); let best = -1e9, bx = 0, by = 0;
  for (let q = -4; q <= 4; q++) { const a = a0 + q * 0.3, X = h.x + Math.cos(a) * 12, Y = h.y + Math.sin(a) * 12; let v = 26 * Math.cos(q * 0.3); for (const e of L) { const D = Math.hypot(e.x - X, e.y - Y) - e.r - 5; if (D < 12) v -= (12 - D) * 0.9; } if (v > best) { best = v; bx = Math.cos(a); by = Math.sin(a); } }
  inp.x = bx; inp.y = by;
}
// Тридцать три богатыря: --knights. He runs at the thickest of the crowd within 95, so that their wall goes through it, and once five foes are within 60 (or he is hurt, under 0.55 of his health, and any is near) he
// stands, and they lock shields round him till fewer than two are left there; with a guardian within 130 he only stands when he is hurt. Under 0.7 of his health, in their last 2.5 s and with fewer than fourteen men he runs as he always does
function btrGo(S, s, inp) {
  const h = s.hero, D = s.btr; if (D.st !== 'march' || h.fly || h.dashT > 0 || D.L.length + D.out < 14) return;
  const F = s.enemies.filter(e => !e.dead && !e.prop && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 95), near = F.filter(e => Math.hypot(e.x - h.x, e.y - h.y) < 60).length;
  const hurt = h.hp < h.maxHp * 0.55; if (!hurt && s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 130)) return;
  if (near >= (D.ring || hurt ? 2 : 5)) { inp.x = 0; inp.y = 0; return; }
  if (h.hp < h.maxHp * 0.7 || D.t > S.CONFIG.props.knights.t - 2.5) return;
  let b = null, bn = 0; for (const e of F) { let n = 0; for (const o of F) if (Math.hypot(o.x - e.x, o.y - e.y) < 34) n += o.boss ? 0 : 1; if (n > bn) { bn = n; b = e; } }
  if (!b) return; const d = Math.hypot(b.x - h.x, b.y - h.y) || 1; inp.x = (b.x - h.x) / d; inp.y = (b.y - h.y) / d;
}
// Двое из сумы: --suma. While they play he runs a ring round where he is, not away from the crowd, so the line between them sweeps through it; badly hurt he runs as he always does
function dvoGo(S, s, inp) {
  const h = s.hero, D = s.dvo; if (D.st !== 'play' || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4 || !s.enemies.some(e => !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 80)) return;
  const a = s.t * 1.7; inp.x = Math.cos(a); inp.y = Math.sin(a);
}
// Крынка молока: --milk. While it pours he runs as he always does; once it runs and he is hurt, he goes and stands in the milk, off the mouth, and drinks, unless an elite or a guardian is near
function mlkGo(S, s, inp) {
  const h = s.hero, foot = S.CONFIG.bog.foot, k = s.mlks.find(o => o.st === 'run');
  if (!k || h.fly || h.dashT > 0 || h.hp > h.maxHp * 0.85 || k.drunk >= S.CONFIG.props.milk.sip[1] || s.enemies.some(e => !e.dead && (e.elite || e.boss) && Math.hypot(e.x - h.x, e.y - h.y) < 45)) return;
  let b = null, bd = 130; for (const p of k.P) if (p[2] > 40) { const d = Math.hypot(p[0] - h.x, p[1] - h.y - foot); if (d < bd) { bd = d; b = p; } }
  if (!b) return;
  if (bd < 4) { inp.x = inp.y = 0; return; }
  inp.x = (b[0] - h.x) / bd; inp.y = (b[1] - h.y - foot) / bd;
}
// Горшочек каши: --kasha. He stays within a hundred steps of the pot, and goes back to it so as to be there two seconds before it boils over;
// under a third of his health he goes at once, for the bowl
function kasGo(S, s, inp) {
  const h = s.hero, C = S.CONFIG.props.kasha, foot = S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0) return;
  let k = null; for (const o of s.kas) if (o.st === 'boil' && (!k || o.t > k.t)) k = o;
  if (!k) return;
  const x = k.x - h.x, y = k.y - h.y - foot, d = Math.hypot(x, y) || 1, left = C.t - k.t, way = Math.max(0, d - C.grab) / (S.CONFIG.hero.speed * (s.stats.speed || 1) * 0.85);
  if (!k.on) { if (d < C.out + 6) { inp.x = -x / d; inp.y = -y / d; } return; }
  if (left < way + 2 || k.t > C.first && h.hp < h.maxHp * 0.35) { inp.x = x / d; inp.y = y / d; }   // badly hurt: for the bowl at once
  else if (d < C.out) { const q = 1.6 * (1 - d / C.out), l = Math.hypot(inp.x - x / d * q, inp.y - y / d * q) || 1; inp.x = (inp.x - x / d * q) / l; inp.y = (inp.y - y / d * q) / l; }   // not by accident
  else if (d > 95) { const l = Math.hypot(inp.x + x / d * 1.4, inp.y + y / d * 1.4) || 1; inp.x = (inp.x + x / d * 1.4) / l; inp.y = (inp.y + y / d * 1.4) / l; }
}
// Яблочко на блюдечке: --saucer. While nobody is close he swings the apple: toward the crowd as it rolls there, away as it rolls back
function sauGo(S, s, inp) {
  const h = s.hero, k = s.sau;
  if (h.fly || h.dashT > 0 || k.st !== 'roll') return;
  let ux = 0, uy = 0, gap = 1e9;
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.under || e.riseT > 0) continue;
    const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1;
    if (d > 130) continue;
    gap = Math.min(gap, d - e.r - h.r); ux += x / d / (d + 20); uy += y / d / (d + 20);
  }
  const l = Math.hypot(ux, uy); if (gap > 1e8 || l < 1e-6) return;
  ux /= l; uy /= l;
  const v = k.vx * ux + k.vy * uy, p = k.x * ux + k.y * uy;
  if (gap > 26 && (v > 15 || p < -25 && v > -15)) { inp.x = ux; inp.y = uy; }
}
// --league: in Сапоги-скороходы he picks each next step while still in the air: of sixteen ways the one that comes down on most foes (his own
// way tips the scale); none there: toward the nearest foe
function leagueGo(S, s, inp) {
  const h = s.hero, C = S.CONFIG.props.league, L = s.league, st = h.fly && h.fly.league;
  if (L.st !== 'worn' || h.fly && !st) return;
  const x0 = h.x + (st ? h.dashX * h.fly.v * h.dashT : 0), y0 = h.y + (st ? h.dashY * h.fly.v * h.dashT : 0), row = L.row + (st ? 1 : 0), big = row % C.seven === C.seven - 1;
  const len = big ? C.big.len : C.len, r = big ? C.big.r : C.r + C.grow * Math.min(row, C.seven - 1), wx = inp.x, wy = inp.y;
  const near = s.enemies.filter(e => !e.dead && !e.prop && !e.under && !(e.riseT > 0) && !e.blink && Math.hypot(e.x - x0, e.y - y0) < len + r + 20);
  let top = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), x = x0 + ux * len, y = y0 + uy * len;
    let v = 0;
    for (const e of near) if (Math.hypot(e.x - x, (e.y - y) / C.squash) < r + e.r * 0.5) v += e.boss ? 0.5 : e.elite ? 2 : 1;
    if (v && (v += (ux * wx + uy * wy) * 0.4) > top) { top = v; inp.x = ux; inp.y = uy; }
  }
  if (top) return;
  let d0 = 170;
  for (const e of s.enemies) { if (e.dead || e.prop || e.under || e.boss) continue; const d = Math.hypot(e.x - x0, e.y - y0); if (d < d0 && d > 1) { d0 = d; inp.x = (e.x - x0) / d; inp.y = (e.y - y0) / d; } }
}
// --goose: geese within 66 of him (Гуси): straight at the nearest one till they lose their nerve, unless three others stand in his way
function gooseRun(S, s, inp) {
  const h = s.hero;
  if (h.fly) return;
  let b = null, bd = 66;
  for (const G of s.gaggles) if (G.st !== 'flee' && G.st !== 'rest') for (const e of s.enemies) if (e.gan === G.id && !e.dead) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } }
  if (!b) return;
  const ux = (b.x - h.x) / (bd || 1), uy = (b.y - h.y) / (bd || 1);
  let n = 0;
  for (const e of s.enemies) if (!e.dead && !e.gan && !e.under) { const x = e.x - h.x, y = e.y - h.y, a = x * ux + y * uy; if (a > 0 && a < 28 && Math.abs(y * ux - x * uy) < 10) n++; }
  if (n < 3) { inp.x = ux; inp.y = uy; }
}
// --dune: he circles a barkhan till six foes, taking the straight way to him, are in its hollow (or it is about to blow
// away), then runs along its crest, from the end of what still stands that is nearest to him
function bkhRun(S, s, inp) {
  const k = s.bkh, h = s.hero, C = S.CONFIG.barkhan, foot = S.CONFIG.bog.foot;
  if (k.st !== 'up' || h.fly || h.dashT > 0) return;
  const up = i => i >= 0 && i < C.n && !k.down.includes(i), cx = h.x - k.x, cy = h.y + foot - k.y, cd = Math.hypot(cx, cy) || 1;
  if (cd > 170) return;
  let best = null, bd = 1e9, n = 0;
  for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - k.x, e.y - k.y) < C.r) n++;
  let tx, ty, w;
  if (!k.down.length && n < C.need && k.t < C.rise + C.life - 8) {   // round it, a little outside the crest, the way he is going
    const way = -cy * inp.x + cx * inp.y >= 0 ? 1 : -1, r = cd < C.r + 14 ? 0.7 : cd > C.r + 26 ? -0.7 : 0; w = 0.8;
    tx = (-cy * way + cx * r) / cd; ty = (cx * way + cy * r) / cd;
  } else {
    for (let i = 0; i < C.n; i++) {
      if (!up(i) || (up(i - 1) && up(i + 1))) continue;
      const a = k.a + Math.PI + ((i + 0.5) / C.n - 0.5) * C.span, x = k.x + Math.cos(a) * C.r - h.x, y = k.y + Math.sin(a) * C.r - foot - h.y, d = Math.hypot(x, y) || 1;
      if (d < bd) { bd = d; best = [x / d, y / d]; }
    }
    if (!best) return;
    [tx, ty] = best; w = k.down.length ? 1.3 : 0.9;
  }
  const mx = inp.x * 0.6 + tx * w, my = inp.y * 0.6 + ty * w, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Ворота заставы: he does not walk into the wall but along it, for the open gateway if that is near, else for its nearer end
// (unless --gate-blind). --gate: he runs through the open gateway, unless a crowd stands in his way, and waits on the far side for the portcullis to drop on the pursuers
function gateGo(S, s, inp, use) {
  const k = s.gate, h = s.hero, C = S.CONFIG.gate, foot = S.CONFIG.bog.foot;
  if (k.st === 'fall' || h.fly || h.dashT > 0) return;
  const dx = h.x - k.x, dy = h.y + foot - k.y, ax = Math.abs(dx), sy = dy < 0 ? -1 : 1, open = k.gs === 'open', turn = (x, y, a, b) => { const mx = inp.x * a + x * b, my = inp.y * a + y * b, ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml; };
  if (use && open && k.st === 'stand' && Math.hypot(dx, dy) < 130) {
    let wait = 0;
    for (const e of s.enemies) {
      if (e.dead || e.prop) continue;
      const D = S.ENEMIES[e.type], ey = e.y - k.y;
      if (D.float || D.wobble || D.ghost) continue;
      if (ey * sy < 12 && ey * sy > -45 && Math.abs(e.x - k.x) < 26) wait++;
    }
    if (k.into || wait < 3) {
      const tx = -dx, ty = ax < 9 || k.into ? -k.side * 40 : k.side * 16 - dy, l = Math.hypot(tx, ty) || 1;   // before the gateway, then straight on through it
      return turn(tx / l, ty / l, 0.35, 1.2);
    }
  }
  if (use && k.gs === 'arm' && !k.into) {   // through it: he waits for them on the far side, straight behind it
    const tx = -dx, ty = k.side * 40 - dy, l = Math.hypot(tx, ty);
    if (l > 6 && l < 90) return turn(tx / l, ty / l, 0.8, 0.8);
  }
  const py = dy + inp.y * 14, px = dx + inp.x * 14, pad = C.deep + h.r + 3;
  if (inp.y * sy >= 0 || Math.abs(dy) > pad + 14 || (Math.abs(py) > pad && py * sy > 0) || Math.abs(px) > C.half + h.r + 2 || (open && ax < C.open - h.r)) return;
  const way = open && ax < 34 ? -Math.sign(dx) || 1 : ax > C.half - 22 ? Math.sign(dx) || 1 : Math.abs(inp.x) > 0.25 ? Math.sign(inp.x) : Math.sign(dx) || 1;
  inp.x = way; inp.y = Math.abs(dy) < pad ? sy * 0.25 : 0;
}
// --organ: he runs to the string of the first note he can still reach, or of the next to come, and keeps some way off the
// pipes; up and down, and a little to the sides, he still flees
function organPlay(S, s, inp) {
  const o = s.organ, h = s.hero, C = S.CONFIG.organ, fy = h.y + S.CONFIG.bog.foot, at = k => o.x + (k - 2) * C.lane, rel = fy - o.y;
  if ((o.st !== 'play' && o.st !== 'count') || h.fly || h.dashT > 0) return;
  const z = o.notes.find(z => z.y < fy + C.reach && Math.max(0, Math.abs(h.x - at(z.k)) - C.grab * 0.6) / 58 < (fy - z.y) / C.speed + 0.15);
  const k = z ? z.k : o.next < o.tune.length ? o.tune[o.next] : null, dx = k === null ? 0 : at(k) - h.x;
  inp.x = Math.abs(dx) > 4 ? Math.max(-1, Math.min(1, dx / 8)) + inp.x * 0.25 : inp.x * 0.35;
  inp.y = rel < 45 ? 1 : rel > 135 ? -1 : inp.y;
  const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// Призрачный турнир (--joust): he walks up to the horse, gallops at the knight along his side of the barrier, waits at the other end; the horse won, he rides at the thickest of the crowd
function joustGo(S, s, inp) {
  const M = s.jst, h = s.hero, C = S.CONFIG.joust, foot = S.CONFIG.bog.foot, lane = M.y + C.lane - foot; if (h.fly || h.dashT > 0) return;
  let tx = 0, ty = 0;
  if (M.st === 'up' || M.st === 'call') { const x = M.x + M.side * C.half - h.x, y = lane - h.y; if (Math.hypot(x, y) > 140 || h.hp < h.maxHp * 0.25) return; tx = x; ty = y; const over = h.y + foot < M.y + 6 && Math.abs(h.x - M.x) < C.half + 8; if (over) { tx = M.side * 40; ty = 0; } }
  else if (!M.on) return;
  else if (M.st === 'set' || M.st === 'run') { const go = M.met ? M.kd : -M.kd, low = h.y + foot > M.y; if (!M.met && M.st === 'set' && M.stT < 0.35) { tx = 0; ty = (lane - h.y) * 0.1; if (Math.abs(lane - h.y) < 3) { inp.x = inp.y = 0; return; } } else { tx = -M.kd * 40; ty = low ? (lane - h.y) * 1.5 : 0; } }
  else if (M.st === 'turn') { const x = M.x + M.kd * (C.half + 4) - h.x; if (Math.abs(x) < 6) { inp.x = inp.y = 0; return; } tx = x; ty = lane - h.y; }
  else if (M.st === 'win') { let bx = 0, by = 0, n = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !(e.jstAt > s.t)) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y); if (d < 130 && d > 8) { bx += x / d / (d + 20); by += y / d / (d + 20); n++; } } if (n < 3) return; tx = bx; ty = by; }
  const l = Math.hypot(tx, ty); if (l > 0) { inp.x = tx / l; inp.y = ty / l; }
}
// Качели (--swing): walks up to the swing when no guardian is near, and leans the way it flies, 0.15 s after each turn; never leaps off before its time
function swingGo(S, s, inp) {
  const R = s.kch, h = s.hero, C = S.CONFIG.swing; if (h.fly || h.dashT > 0 || R.st === 'up' || R.st === 'gone') return;
  if (R.st === 'wait') {
    const dx = R.x - h.x, dy = R.y - S.CONFIG.bog.foot - h.y, d = Math.hypot(dx, dy) || 1; if (d > 110 || R.t > C.life - 1 || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - R.x, e.y - R.y) < 80)) return;
    if (d > 30 && s.enemies.filter(e => !e.dead && !e.lasso && Math.hypot(e.x - h.x, e.y - h.y) < 22).length > 3) return;
    inp.x = dx / d; inp.y = dy / d; inp.dash = false; return;
  }
  inp.dash = false; inp.y = 0; inp.x = R.st === 'ride' && R.half < 0.15 ? -R.dir : R.dir;
}
// Каравай (--karavay): goes up to the loaf when there are foes enough about, does as the line says, touches the nearest of them at the end
function karavayGo(S, s, inp) {
  const R = s.krv, h = s.hero, C = S.CONFIG.karavay; if (h.fly || h.dashT > 0 || R.st === 'up' || R.st === 'fly' || R.st === 'gone') return;
  const dx = R.x - h.x, dy = R.y - h.y, d = Math.hypot(dx, dy) || 1, go = (x, y) => { const l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l; inp.dash = false; };
  if (R.st === 'wait') {
    if (d > 110 || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < C.awe + 20)) return;
    if (s.enemies.filter(e => !e.dead && !e.boss && !e.elite && !e.prop && Math.hypot(e.x - R.x, e.y - R.y) < C.look).length < C.least + 3) return;
    const a = s.enemies.filter(e => !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 22); if (a.length > 3) return;
    go(dx, dy); return;
  }
  if (R.st === 'call') { if (d > 24) go(dx, dy); return; }
  if (R.st === 'pick') {
    let b = null, m = 1e9; for (const e of s.enemies) if (!e.dead && e.lasso && e.lasso.ph === 'krv') { const v = Math.hypot(e.x - h.x, e.y - h.y); if (v < m) { m = v; b = e; } }
    if (b) go(b.x - h.x, b.y - h.y); return;
  }
  const k = R.order[R.i], left = C.cue - R.t; if (left < 0) { if (d > 30) go(dx, dy); return; }
  if (k === 0) { if (left < 0.5) go(-dy, dx); }
  else if (k === 1) { if (left < 0.5) { inp.x = inp.y = 0; inp.dash = false; } }
  else if (k === 2) { if (d < C.edge + 4) go(-dx, -dy); else go(-dy, dx); }
  else if (d > C.hub - 5) go(dx, dy); else if (left < 0.5) { inp.x = inp.y = 0; }
}
// Вагонетки (--trolley): he goes about his business, but in the last two seconds before a train he crosses the live branch, so that the crowd at his heels is on it when the train comes, and stays off the rails himself; throws the lever when it is at hand and more of them stand on the other branch
function trolleyGo(S, s, inp) {
  const M = s.trl, h = s.hero, C = S.CONFIG.trolley, foot = S.CONFIG.bog.foot; if (h.fly || h.dashT > 0 || M.st === 'up' || M.st === 'gone' || M.st === 'tip') return;
  const lat = (f, sd) => { const q = Math.max(0, Math.min(1, f / C.bend)); return M.x + sd * C.wide * q * q * (3 - 2 * q); }, y = h.y + foot, f = (y - M.y) * M.uy, off = h.x - lat(f, M.side);
  const wait = M.st === 'calm' ? C.calm - M.stT + C.warn : M.st === 'warn' ? C.warn - M.stT : (f - M.head) / C.speed; if (f < -C.from + 20 || f > C.to - 20 || wait > 2.4 || M.st === 'go' && M.head - M.len * C.gap > f + 12) return;
  const aside = sd => { inp.x = sd; inp.y *= 0.5; const l = Math.hypot(inp.x, inp.y); inp.x /= l; inp.y /= l; };
  if (wait < 0.5) { if (Math.abs(off) < 20) aside(off < 0 ? -1 : 1); return; }   // off the rails!
  const near = s.enemies.filter(e => !e.dead && !e.prop && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 80); if (near.length < 4) return;
  const on = sd => near.filter(e => Math.abs(e.x - lat((e.y + e.r * 0.6 - M.y) * M.uy, sd)) < 14).length, lx = M.x + C.lever - h.x, ly = M.y - y, ld = Math.hypot(lx, ly);
  if (M.arm && ld < 32 && on(-M.side) > on(M.side) + 3) { inp.x = lx / ld; inp.y = ly / ld; return; }
  let m = 0; for (const e of near) m += e.x - lat(f, M.side); m /= near.length;   // on which side of the rails is the crowd?
  if (m * off < 0) { if (Math.abs(off) < 22) aside(off < 0 ? -1 : 1); else if (Math.abs(off) < 34 && inp.x * off < 0) inp.x *= 0.2; }
  else if (Math.abs(off) < wait * 60 && Math.abs(m) > Math.abs(off)) aside(off < 0 ? 1 : -1);   // he runs from it across the rails
}
// Карусель на льду (--sled): he runs up to the post and round it, pushing the pole before him, close in; hurt, he leaves it be
function sledGo(S, s, inp) {
  const k = s.krs, h = s.hero, C = S.CONFIG.carousel, x = h.x - k.x, y = (h.y + S.CONFIG.bog.foot - k.y) / C.squash, r = Math.hypot(x, y) || 1, il = Math.hypot(inp.x, inp.y);
  if (h.fly || h.dashT > 0 || k.st !== 'stand' || r > 130 || h.hp < h.maxHp * 0.2) return;
  let tx, ty; if (r > 34) { tx = -x; ty = -y; } else { const a = Math.atan2(y, x) + (k.turn < -0.3 ? -0.7 : 0.7); tx = Math.cos(a) * 18 - x; ty = Math.sin(a) * 18 - y; }
  ty *= C.squash; const l = Math.hypot(tx, ty) || 1, m = r > 34 ? 0.45 : 0.12, vx = tx / l + (il > 0.05 ? inp.x / il : 0) * m, vy = ty / l + (il > 0.05 ? inp.y / il : 0) * m, v = Math.hypot(vx, vy) || 1;
  inp.x = vx / v; inp.y = vy / v;
}
// --sphinx: he walks to the slab with the right answer (--sphinx-guess: to one picked by the riddle's number) and stands on it; wrong, he runs from the paw; hurt, he leaves it be
function sphPlay(S, s, inp, guess) {
  const k = s.sph, h = s.hero, C = S.CONFIG.sphinx, fy = h.y + S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0) return;
  if (k.st === 'no' && !k.struck && k.stT > 0.25) { const dx = h.x - k.px, d = dx < 0 ? -1 : 1; inp.x = d; inp.y = 0; return; }
  if (k.st !== 'ask' || k.stT < 0.8 || h.hp < h.maxHp * 0.25) return;   // he reads first
  const w = guess ? Math.floor(k.seed * 1000 + k.got) % 3 : k.right, p = S.sphSlab(k, w), dx = p.x - h.x, dy = p.y - fy, d = Math.hypot(dx, dy) || 1;
  if (k.off === w) { inp.y = 1; return; }
  if (d < C.r * 0.55) { inp.x = dx / 20; inp.y = dy / 20; return; }
  inp.x = inp.x * 0.35 + dx / d * 1.3; inp.y = inp.y * 0.35 + dy / d * 1.3; const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// --swans: he picks up the arrow, takes it to the frog, and while she dances steps left for a lake when few foes wade in one, else right for
// the swans; hurt, he leaves her be
function swnPlay(S, s, inp) {
  const k = s.swn, h = s.hero, C = S.CONFIG.swans, fy = h.y + S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0) return;
  if (k.st === 'dance') {
    if (k.lock || k.bt < C.beat - C.tell - 0.3) return;
    let wet = 0; for (const e of s.enemies) if (!e.dead && Math.abs(e.x - k.x) < 150 && Math.abs(e.y - k.y) < 190 && S.swnWade(s, e.x, e.y + e.r * 0.6)) wet++;
    const w = wet < 5 ? -1 : 1; inp.x = w * 0.8; inp.y = Math.max(-0.6, Math.min(0.6, inp.y));
    return;
  }
  if (k.st !== 'sit' || h.hp < h.maxHp * 0.3) return;
  const dx = (k.has ? k.x : k.ax) - h.x, dy = (k.has ? k.y : k.ay) - fy, d = Math.hypot(dx, dy) || 1;
  if (d > 220) return;
  inp.x = inp.x * 0.6 + dx / d * 1.2; inp.y = inp.y * 0.6 + dy / d * 1.2; const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// --why: what wounds the hero. Every second the run keeps a note; `whyTell` prints it by 50 s (with his level, kills, foes about, health) and for the last 20 s of the lost runs
function whySum(W, s) {
  const D = (a, b) => { const o = {}; for (const k of Object.keys(b)) { const d = b[k] - (a[k] || 0); if (d > 0.5) o[k] = Math.round(d); } return o; };
  const at = x => W[Math.min(W.length - 1, x)], B = []; for (let x = 0; x + 50 < W.length; x += 50) { const q = at(x + 50); B.push({ d: D(at(x)[0], q[0]), lv: q[1], k: q[2], n: q[3], hp: q[4], now: q[5] }); }
  return { B, last: s.won ? null : D(at(Math.max(0, W.length - 21))[0], s.hurtBy), by: s.lastHurt };
}
function whyTell(res) {
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
  const mean = (R, f) => { const o = {}; for (const r of R) for (const [k, v] of Object.entries(f(r))) o[k] = (o[k] || 0) + v / R.length; return o; };
  for (let i = 0; i < 18; i++) {
    const R = res.map(r => r.why.B[i]).filter(Boolean); if (R.length < 4) break;
    const o = mean(R, r => r.d), m = k => Math.round(R.reduce((a, r) => a + r[k], 0) / R.length);
    console.log(`why ${i * 50}-${i * 50 + 50} s, ${R.length} runs: hurt ${Math.round(Object.values(o).reduce((a, b) => a + b, 0))} (${top(o, 9)}); level ${m('lv')}, kills ${m('k')}, foes ${m('n')}, health ${m('now')}/${m('hp')}`);
  }
  for (const [a, b] of [[0, 250], [250, 300], [300, 400], [400, 1e9]]) {
    const R = res.filter(r => !r.won && r.t >= a && r.t < b), c = {}; if (!R.length) continue; for (const r of R) c[r.why.by] = (c[r.why.by] || 0) + 1;
    console.log(`why lost ${b > 1e8 ? `after ${a}` : `at ${a}-${b}`} s: ${R.length} runs; last 20 s: ${top(mean(R, r => r.why.last), 8)}; last blow: ${top(c, 8)}`);
  }
}
// --anvil: he comes up to the anvil in time for the hammer's shadow to stop over it, then gets out from under the blow; hurt, he only keeps out of its ring
function anvPlay(S, s, inp) {
  const k = s.anv, h = s.hero, C = S.CONFIG.anvil, fy = h.y + S.CONFIG.bog.foot;
  if (k.st !== 'up' || h.fly || h.dashT > 0) return;
  const add = (dx, dy, d, w, keep) => { inp.x = inp.x * keep + dx / d * w; inp.y = inp.y * keep + dy / d * w; const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; } };
  if (k.lock) { const dx = h.x - k.hx, dy = fy - k.hy, d = Math.hypot(dx, dy) || 1; if (d < C.r + 12) add(dx, dy, d, 1.3, 0.5); return; }
  const dx = k.x - h.x, dy = k.y - fy, d = Math.hypot(dx, dy) || 1, left = C.beat - C.warn - k.bt;
  if (d > 170 || h.hp < h.maxHp * 0.3) return;
  if (d > 20 && left < d / 55 + 0.45) add(dx, dy, d, 1.3, 0.5); else if (d > 60) add(dx, dy, d, 0.6, 1); else if (d <= 20) { inp.x *= 0.3; inp.y *= 0.3; }
}
// --seesaw: he keeps within sight of the high end of the plank till four of them sit (or one has sat for 5 s), then onto it
function sawPlay(S, s, inp) {
  const k = s.saw, h = s.hero, C = S.CONFIG.seesaw;
  if (k.st !== 'up' || k.t < C.rise * 0.5 || h.fly || h.dashT > 0) return;
  const dx = k.x - k.side * C.half - h.x, dy = k.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1;
  if (d > 170) return;
  const old = s.enemies.reduce((m, e) => e.sawI > 0 ? Math.max(m, e.sawW) : m, 0), go = k.sl >= C.still && (k.on >= 4 || old > 5);
  const r = go && h.hp > h.maxHp * 0.3 ? 1.2 : d > 70 ? 0.6 : 0;
  inp.x = inp.x * (go ? 0.6 : 1) + dx / d * r; inp.y = inp.y * (go ? 0.6 : 1) + dy / d * r;
  const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// Джинн: up or down out of the strip his palms will close over; --genie also runs for his lamp (still shying from foes)
function jinGo(S, s, inp, fetch) {
  const h = s.hero, J = S.ENEMIES.genie.jinn, foot = S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0) return;
  for (const k of s.jins) {
    if (fetch && (k.st === 'out' || k.st === 'lie') && h.hp > h.maxHp * 0.25) {
      const dx = k.x - h.x, dy = k.y - h.y - foot, d = Math.hypot(dx, dy) || 1;
      if (d < J.grab * 0.6) { inp.x = inp.y = 0; } else if (d < 160) { inp.x = inp.x * 0.8 + dx / d; inp.y = inp.y * 0.8 + dy / d; }
    }
    if (k.st !== 'out' || !(k.ct > 0)) continue;
    const dx = h.x - k.cx, dy = h.y + foot - k.cy;
    if (Math.abs(dx) < J.clap.r + 6 && Math.abs(dy) < J.clap.w + h.r * 0.4 + 5 && k.ct < J.clap.lock + 0.1) { inp.x *= 0.3; inp.y = dy >= 0 ? 1 : -1; }
  }
  const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// Полудница: out of the slice she lifts her sickle over; --flax also tells her the tale, from sign to sign (still shying from foes)
function flxGo(S, s, inp, tell) {
  const h = s.hero, W = S.ENEMIES.noon.flax.wrath, k = s.flax;
  if (h.fly || h.dashT > 0) return;
  for (const e of s.enemies) {
    if (e.dead || e.state !== 'flxup') continue;
    const px = h.x - e.x, py = h.y - e.y, d = Math.hypot(px, py) || 1, side = py * e.cdx - px * e.cdy, sg = side >= 0 ? 1 : -1;
    if (d < W.r + h.r + 4 && (px * e.cdx + py * e.cdy) / d > Math.cos(W.arc + 0.25)) { inp.x = inp.x * 0.2 + px / d * 0.7 - e.cdy * sg; inp.y = inp.y * 0.2 + py / d * 0.7 + e.cdx * sg; }
  }
  if (tell && k && k.st === 'ask') {
    const dx = k.mx - h.x, dy = k.my - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1;
    inp.x = inp.x * 0.8 + dx / d; inp.y = inp.y * 0.8 + dy / d;
  }
  const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// Волкодлак: sideways off the lane of a crouching wolf; --knife also runs for the stump while the knife is in it (still shying from foes)
function vlkGo(S, s, inp, fetch) {
  const h = s.hero, K = S.ENEMIES.volkodlak.knife;
  if (h.fly || h.dashT > 0) return;
  for (const e of s.enemies) {
    if (e.dead || e.state !== 'vlkcrouch') continue;
    const px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (along > -6 && along < e.vlkL + 10 && Math.abs(side) < e.r + h.r + 8) { const sg = side >= 0 ? 1 : -1; inp.x = inp.x * 0.3 - e.cdy * sg; inp.y = inp.y * 0.3 + e.cdx * sg; }
  }
  if (fetch) for (const k of s.knives) {
    if (k.st !== 'in' || h.hp < h.maxHp * 0.25) continue;
    const dx = k.x - h.x, dy = k.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1;
    if (d < K.far) { inp.x = inp.x * 0.8 + dx / d; inp.y = inp.y * 0.8 + dy / d; }
  }
  const l = Math.hypot(inp.x, inp.y); if (l > 1) { inp.x /= l; inp.y /= l; }
}
// --hut: he runs round the hut close to its wall, the shorter way to its door, till it sits down; then to its pies, if he is hurt
function hutRound(S, s, inp) {
  const k = s.hut, h = s.hero, C = S.CONFIG.hut, foot = S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0) return;
  const dx = h.x - k.x, dy = h.y + foot - k.y, d = Math.hypot(dx, dy) || 1;
  if (d > 150) return;
  let tx, ty, w = 1;
  if (k.st === 'stand') {
    if (k.botN !== k.n) { const q = Math.atan2(Math.sin(k.a - Math.atan2(dy, dx)), Math.cos(k.a - Math.atan2(dy, dx))); k.botN = k.n; k.botWay = q >= 0 ? 1 : -1; }
    const R = C.r + 14, r = d > R + 8 ? -0.8 : d < R - 3 ? 0.6 : 0;
    tx = (-dy * k.botWay + dx * r) / d; ty = (dx * k.botWay + dy * r) / d; w = 1.1;
  } else {
    let b = null, bd = 90;
    if (h.hp < h.maxHp) for (const p of s.pickups) { const q = Math.hypot(p.x - h.x, p.y - h.y); if (p.kind === 'pie' && q < bd) { bd = q; b = p; } }
    if (!b) return;
    tx = (b.x - h.x) / (bd || 1); ty = (b.y - h.y) / (bd || 1);
  }
  const mx = inp.x * 0.6 + tx * w, my = inp.y * 0.6 + ty * w, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Заводная элита: --toy runs round the nearest one within 110 (the way he has begun), 34 to 52 off her, blending in the flight,
// if he is well enough; without it he turns her key only as his flight happens to take him round
// «Дырявый пояс»: once the fallen weapon has lain a moment he turns back for it, blending in a little of the flight
function beltFetch(S, s, inp) {
  const b = s.belt, h = s.hero;
  if (!b || b.st !== 'lie' || b.t < 1.2 || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.35) return;
  const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy) || 1;
  if (d > 220) return;
  const mx = inp.x * 0.3 + dx / d, my = inp.y * 0.3 + dy / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// «Спящий великан»: once the gully lies still he steps out of it sideways, and keeps out of it while they roll
function giantStep(S, s, inp) {
  const G = s.giant, h = s.hero, C = S.CONFIG.giant;
  if (!G || G.st === 'doze' || h.fly || h.dashT > 0 || (G.st === 'warn' && !G.set)) return;
  const ux = Math.cos(G.a), uy = Math.sin(G.a), la = (h.x - G.x) * -uy + (h.y - G.y) * ux, far = C.half + 22;
  if (Math.abs(la) >= far) return;
  const free = inp.x * -uy + inp.y * ux, sg = Math.abs(la) < 3 ? (free < 0 ? -1 : 1) : Math.sign(la), w = Math.abs(la) < C.half + 10 ? 2.2 : 0.8;
  const mx = inp.x * 0.5 - uy * sg * w, my = inp.y * 0.5 + ux * sg * w, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// «Чёт и нечет»: off a lit tile over the rim that is nearest and most on his way, and not onto one that is about to burn
function oddGo(S, s, inp) {
  const w = s.odd, h = s.hero, C = S.CONFIG.odd;
  if (!w || w.st === 'roll' || h.fly || h.dashT > 0) return;
  const [cw, ch] = C.cell, y = h.y + S.CONFIG.bog.foot, u = h.x - Math.floor(h.x / cw) * cw, v = y - Math.floor(y / ch) * ch;
  const lit = ((Math.floor(h.x / cw) + Math.floor(y / ch)) & 1) === w.k, ways = [[-1, 0, u], [1, 0, cw - u], [0, -1, v], [0, 1, ch - v]];
  if (lit) {
    let best = null, bc = 1e9;
    for (const [x, z, d] of ways) { const c = d - 14 * (inp.x * x + inp.y * z); if (c < bc) { bc = c; best = [x, z, d]; } }
    const p = (w.st === 'burn' ? 0 : w.warn - w.t) < (best[2] + 6) / 45 + 0.35 ? 3 : 0.9, mx = inp.x * 0.6 + best[0] * p, my = inp.y * 0.6 + best[1] * p, ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
  } else if (w.st === 'burn' || w.warn - w.t < 0.3) for (const [x, z, d] of ways) if (d < 5) { if (inp.x * x > 0) inp.x = 0; if (inp.y * z > 0) inp.y = 0; }
}
// «Душа нараспашку»: to where the soul, his reflection, takes the nearest spark, then up to the line; and not over it before
// «Холодно — горячо»: he knows the colours of his footprints, six or so of them, and where a foe jumped: the spot that suits them best, looked for anew every 0.4 s; while they lie in a row, either side will do; not where he has been; round the foes at hand
function pnkGo(S, s, inp) {   // «Займи пенёк»: while the music plays it keeps close to a stump, not too close, out of the way of whoever bites; the music stops, and 0.28 s later it makes for the free one it can be first at
  const h = s.hero, R = s.pnk, C = S.CONFIG.pnk; if (!R || h.fly) return;
  const go = (x, y, k = 1) => { const X = x - h.x, Y = y - h.y, l = Math.hypot(X, Y); if (l < 2) { inp.x = inp.y = 0; } else { inp.x = X / l * k; inp.y = Y / l * k; } inp.dash = false; }, v = S.CONFIG.hero.speed * s.stats.speed;
  if (R.st === 'won') { if (Math.hypot(h.x - R.x, h.y - R.y) > 26) go(R.x, R.y); return; }
  if (R.st === 'rush') {
    if (R.t < 0.28) { inp.x = inp.y = 0; return; }
    let b = null, m = 1e9; for (const p of R.S) { if (p.by) continue; const t = Math.hypot(p.x - h.x, p.y - h.y) / v; let o = 1e9; for (const e of s.enemies) if (!e.dead && e.lasso && e.lasso.ph === 'pnk') o = Math.min(o, Math.max(0, e.lasso.w - R.t) + Math.hypot(p.x - e.x, p.y - e.y) / C.dash); const c = t + (o < t ? 1 : 0); if (c < m) { m = c; b = p; } }
    if (b) go(b.x, b.y); return;
  }
  if (R.st !== 'form' && R.st !== 'play') return;
  let best = 1e9, g = null;
  for (const p of R.S) for (let i = 0; i < 12; i++) {
    const x = p.x + Math.cos(i * Math.PI / 6) * (C.near + 4), y = p.y + Math.sin(i * Math.PI / 6) * (C.near + 4); if (R.S.some(q => Math.hypot(q.x - x, q.y - y) < C.near + 2)) continue;
    let c = Math.hypot(x - h.x, y - h.y) / 40; for (const e of s.enemies) if (!e.dead && !e.under && e.dmg > 0 && !(e.lasso && e.lasso.ph === 'pnk') && !(e.pnkT > s.t)) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < 34) c += (34 - d) / 12; }
    if (c < best) { best = c; g = [x, y]; }
  }
  if (g) go(g[0], g[1]);
}
function wrmGo(S, s, inp) {
  const h = s.hero, R = s.wrm, C = S.CONFIG.wrm; if (!R || R.st !== 'seek' || h.fly || h.hp < h.maxHp * 0.25) return;
  const M = wrmGo.M && wrmGo.M.id === R.id && wrmGo.M.s === s ? wrmGo.M : (wrmGo.M = { s, id: R.id, t: -1, x: h.x + Math.cos(R.id * 2.4) * 60, y: h.y + Math.sin(R.id * 2.4) * 60 }), L = R.L;
  for (const f of s.fx) if (f.type === 'wrmhop' && Math.abs(f.x - h.x) < 86 && Math.abs(f.y - h.y) < 140) { M.hop = true; M.x = f.x; M.y = f.y; }
  if (!M.hop && R.t > M.t) {
    M.t = R.t + 0.4; const P = [[h.x, h.y, R.q]]; for (let i = L.length - 3; i >= 0; i -= 6) P.push([L[i], L[i + 1], L[i + 2]]);
    let best = 1e9; const X = M.x, Y = M.y, o = R.t * 9 % 20 - 220;
    for (let u = o; u <= 220; u += 20) for (let v = o; v <= 220; v += 20) {
      const x = h.x + u, y = h.y + v; let c = Math.hypot(x - X, y - Y) * 1e-4;
      for (const p of P) { const q = 1 - Math.max(0, Math.min(1, (Math.hypot(p[0] - x, p[1] - y) - C.take) / (C.reach - C.take))), w = Math.round(p[2] * 6) / 6 - q; c += Math.max(0, Math.abs(w) - 0.06) / P.length + (Math.hypot(p[0] - x, p[1] - y) < C.take ? 0.05 : 0); }
      if (c < best) { best = c; M.x = x; M.y = y; }
    }
  }
  let x = M.x - h.x, y = M.y - h.y, l = Math.hypot(x, y) || 1; x /= l; y /= l;
  for (const e of s.enemies) if (!e.dead && !e.under && e.dmg > 0) { const u = h.x - e.x, v = h.y - e.y, d = Math.hypot(u, v) || 1, r = e.r + (e.boss ? 50 : 26); if (d < r) { const w = (e.boss ? 3 : 1.1) * (1 - d / r); x += u / d * w; y += v / d * w; } }
  l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l;
}
// «Кто кого перетянет»: he hauls away from the puddle, round the foes; as they draw the rope in he steps toward it, so that they heave at nothing
function kntGo(S, s, inp) {
  const R = s.knt, C = S.CONFIG.knt, h = s.hero; if (R.st === 'won' || R.st === 'lie' || R.st === 'lost' || h.fly || h.dashT > 0) return;
  const x = h.x - R.x, y = h.y - R.y, d = Math.hypot(x, y) || 1, a0 = Math.atan2(y, x), slack = R.A - d;
  if (R.st === 'cue' && R.t > 0.2 || R.st === 'heave' && R.t < C.late) { if (slack < Math.min(C.loose, (R.A - C.pool) * C.near) + 1 && d > C.pool + 1.2) { inp.x = -x / d; inp.y = -y / d; } else inp.x = inp.y = 0; inp.dash = false; return; }
  let best = -1e9, bx = 0, by = 0; const L = s.enemies.filter(e => !e.dead && !e.prop && !e.lasso && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 60);   // out, but not into anyone's arms
  for (let q = -4; q <= 4; q++) { const a = a0 + q * 0.3, X = h.x + Math.cos(a) * 14, Y = h.y + Math.sin(a) * 14; let v = 26 * Math.cos(q * 0.3); for (const e of L) { const D = Math.hypot(e.x - X, e.y - Y) - e.r; if (D < 26) v -= (26 - D) * 0.9; } if (v > best) { best = v; bx = Math.cos(a); by = Math.sin(a); } }
  inp.x = bx; inp.y = by;
}
// «Цу-е-фа»: in a round he makes for the nearest foe that his sign beats, by the way with the fewest of those that beat him
function cufGo(S, s, inp) {
  const M = s.cuf, C = S.CONFIG.cuf, h = s.hero; if (M.st !== 'play' || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.15) return;
  const beats = (a, b) => (b - a + 3) % 3 === 1, L = s.enemies.filter(e => !e.dead && !e.prop && !e.under && !e.sleep && !e.illusion && !e.lasso && Math.hypot(e.x - h.x, e.y - h.y) < 170); let best = -1e9, bx = 0, by = 0;
  if (!L.some(e => beats(M.k, e.id % 3))) return;
  for (let q = 0; q < 16; q++) {
    const a = q / 16 * Math.PI * 2, x = h.x + Math.cos(a) * 20, y = h.y + Math.sin(a) * 20; let v = 0, near = 1e9;
    for (const e of L) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (beats(M.k, e.id % 3)) { if (!(e.cufAt > s.t)) near = Math.min(near, d); } else if (d < 34) v -= (34 - d) * (beats(e.id % 3, M.k) ? 1.6 : 0.8); }
    v -= Math.min(200, near); if (v > best) { best = v; bx = Math.cos(a); by = Math.sin(a); }
  }
  inp.x = bx; inp.y = by;
}
// «Живая изгородь»: by the shortest way to an opening, a cell full of foes counting for more; the last cell through the gap
function hedgeGo(S, s, inp) {
  const M = s.hdg, C = S.CONFIG.hedge, h = s.hero, W = [[0, -1], [1, 0], [0, 1], [-1, 0]], foot = S.CONFIG.bog.foot;
  if (M.st !== 'up' || M.t < C.out || h.fly) return;
  const at = (x, y) => { const i = Math.floor((x - M.x0) / C.cell), j = Math.floor((y - M.y0) / C.cell); return i < 0 || j < 0 || i >= C.cols || j >= C.rows ? -1 : j * C.cols + i; };
  const wall = (i, j, d) => d === 0 ? M.H[j * C.cols + i] : d === 2 ? M.H[(j + 1) * C.cols + i] : d === 3 ? M.V[j * (C.cols + 1) + i] : M.V[j * (C.cols + 1) + i + 1];
  const c = at(h.x, h.y + foot), n = C.cols * C.rows, cost = Array(n).fill(1), D = Array(n).fill(1e9), go = Array(n).fill(-1), done = Array(n).fill(false);
  if (c < 0) { let b = null, bd = 1e9; for (const x of M.ex) { const gx = M.x0 + (x.i + 0.5 + W[x.d][0] * 0.5) * C.cell, gy = M.y0 + (x.j + 0.5 + W[x.d][1] * 0.5) * C.cell, d = Math.hypot(gx - h.x, gy - h.y - foot); if (d < bd) { bd = d; b = x; } } if (b) { inp.x = W[b.d][0]; inp.y = W[b.d][1]; } return; }   // on the threshold: on
  for (const e of s.enemies) if (!e.dead) { const k = at(e.x, e.y + e.r * 0.6); if (k >= 0) cost[k] += e.elite || e.boss ? 1.5 : 0.35; }
  for (const x of M.ex) { const k = x.j * C.cols + x.i; if (1 < D[k]) { D[k] = 1; go[k] = x.d; } }
  for (;;) {
    let k = -1; for (let i = 0; i < n; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i;
    if (k < 0) break;
    done[k] = true; const i = k % C.cols, j = Math.floor(k / C.cols);
    for (let d = 0; d < 4; d++) { const a = i + W[d][0], b = j + W[d][1], o = b * C.cols + a; if (a < 0 || b < 0 || a >= C.cols || b >= C.rows || wall(i, j, d) !== 0) continue; if (D[k] + cost[k] < D[o]) { D[o] = D[k] + cost[k]; go[o] = (d + 2) % 4; } }
  }
  if (go[c] < 0) return;
  const w = W[go[c]], i = c % C.cols, j = Math.floor(c / C.cols), tx = M.x0 + (i + 0.5 + w[0] * 0.8) * C.cell - h.x, ty = M.y0 + (j + 0.5 + w[1] * 0.8) * C.cell - h.y - foot, l = Math.hypot(tx, ty) || 1, il = Math.hypot(inp.x, inp.y) || 1;
  const x = tx / l + inp.x / il * 0.35, y = ty / l + inp.y / il * 0.35, m = Math.hypot(x, y) || 1;
  inp.x = x / m; inp.y = y / m;
}
// «Чехарда»: once the row is near and can turn no more he steps out of its way, to the side he is on already
function vaultGo(S, s, inp) {
  const R = s.vlt, h = s.hero, il = Math.hypot(inp.x, inp.y);
  if (R.st !== 'hop' || !R.lock || h.fly || h.dashT > 0) return;
  const rx = h.x - R.hx, ry = h.y - R.hy, sd = -rx * R.uy + ry * R.ux;
  if (rx * R.ux + ry * R.uy < -30 || Math.abs(sd) > 30) return;
  const k = sd < 0 ? -2.5 : 2.5, x = (il > 0.05 ? inp.x / il : 0) - R.uy * k, y = (il > 0.05 ? inp.y / il : 0) + R.ux * k, l = Math.hypot(x, y) || 1;
  inp.x = x / l; inp.y = y / l;
}
// «Горячая картошка»: with it in his hands he makes for the nearest foe that can take it; once it is out of them he keeps away from whoever has it;
// what is left of it he eats when he is hurt (--spud-blind pays no heed to it)
function spudGo(S, s, inp) {
  const C = S.CONFIG.spud, h = s.hero, P = s.spud, il = Math.hypot(inp.x, inp.y);
  if (h.fly || h.dashT > 0) return;
  let ux = 0, uy = 0, k = 0;
  if (P && P.st === 'lob') {   // out from under it
    const dx = h.x - P.x1, dy = h.y - P.y1, d = Math.hypot(dx, dy);
    if (d < 22) { if (d > 0.5) { ux = dx / d; uy = dy / d; } else { ux = -h.dirY; uy = h.dirX; } k = 3; }
  } else if (P && P.st === 'hands') {
    let bd = 170;
    for (const e of s.enemies) if (S.spudFit(e)) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; ux = (e.x - h.x) / (d || 1); uy = (e.y - h.y) / (d || 1); k = P.left < 5.5 ? 3 : 1; } }
  } else if (P && P.st !== 'fly') {
    const d = Math.hypot(h.x - P.x, h.y - P.y) || 1;
    if (P.left < 1.5 && d < C.close + 14) { ux = (h.x - P.x) / d; uy = (h.y - P.y) / d; k = 2; }
  } else if (h.hp < h.maxHp * 0.7) for (const b of s.spudBits) { const d = Math.hypot(b.x - h.x, b.y - h.y) || 1; if (d < 60) { ux = (b.x - h.x) / d; uy = (b.y - h.y) / d; k = 0.9; break; } }
  if (!k) return;
  const x = (il > 0.05 ? inp.x / il : 0) + ux * k, y = (il > 0.05 ? inp.y / il : 0) + uy * k, l = Math.hypot(x, y) || 1;
  inp.x = x / l; inp.y = y / l;
}
// «Пропасть за спиной»: he turns aside from his own chasm, and from ground that will have fallen in by the time he gets there; shut in, he
// dashes over it (--chasm-blind takes no notice of it)
function chasmGo(S, s, inp) {
  const C = S.CONFIG.chasm, h = s.hero, foot = S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0 || !s.chmP.length || Math.hypot(inp.x, inp.y) < 0.05) return;
  const v = S.CONFIG.hero.speed * s.stats.speed, a0 = Math.atan2(inp.y, inp.x), L = [];
  for (const p of s.chmP) if (p.t < C.crack + C.life && Math.hypot(p.x - h.x, p.y - h.y - foot) < 52) L.push(p);
  const clear = a => {   // how far that way is sound
    for (let d = 4; d <= 40; d += 4) {
      const x = h.x + Math.cos(a) * d, y = h.y + foot + Math.sin(a) * d;
      for (const p of L) if (p.t + d / v >= C.crack - 0.15 && p.t + d / v < C.crack + C.life && Math.hypot(x - p.x, (y - p.y) / C.flat) < C.r + (d < 8 ? -2 : 2)) return d;
    }
    return 44;
  };
  let best = a0, bv = -1e9;
  for (let i = 0; i < 24; i++) {
    const off = Math.ceil(i / 2) * Math.PI / 12, a = a0 + (i % 2 ? 1 : -1) * off, v1 = Math.min(clear(a), 32) - off * 7;
    if (v1 > bv) { bv = v1; best = a; }
  }
  inp.x = Math.cos(best); inp.y = Math.sin(best);
}
// «Горе верёвочкой»: he lets it come within `at` of the rope, then runs a ring (--grief-blind takes no notice of it)
function griefGo(S, s, inp, at) {
  const w = s.grief, h = s.hero, C = S.CONFIG.grief;
  if (h.fly || h.dashT > 0 || (w.st !== 'neck' && !(w.st === 'haul' && w.rope < C.rope * at))) return;
  const a = Math.atan2(h.dirY, h.dirX) + (w.acc < 0 ? -0.1 : 0.1); inp.x = Math.cos(a); inp.y = Math.sin(a);
}
function apartGo(S, s, inp) {
  const w = s.apart, h = s.hero, C = S.CONFIG.apart;
  if (!w || w.st !== 'out' || h.fly || h.dashT > 0) return;
  let tx = w.x, ty = h.y, bd = 1e9;
  for (const m of w.marks) if (!m.at) { const x = w.x - w.side * m.a, y = w.y + m.b, d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; tx = x; ty = y; } }
  const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy) || 1, p = 1.1;
  let mx = inp.x + dx / d * p, my = inp.y + dy / d * p;
  if (w.got < C.n && (w.x - h.x) * w.side < C.join + 7 && mx * w.side > 0) mx = 0;
  const ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Элита-матрёшка: --matry goes for the nearest empty shell within 90 that nobody has climbed into yet, if he is well enough,
// and through whoever stands in the way with a dash (--dash)
function matryGo(S, s, inp) {
  const h = s.hero;
  if (!s.husks.length || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4) return;
  let k = null, bd = 90;
  for (const q of s.husks) { const d = Math.hypot(q.x - h.x, q.y - (h.y + S.CONFIG.bog.foot)); if (d < bd) { bd = d; k = q; } }
  if (!k) return;
  const mx = inp.x * 0.25 + (k.x - h.x) / (bd || 1), my = inp.y * 0.25 + (k.y - h.y - S.CONFIG.bog.foot) / (bd || 1), ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Элита-привратница: --door runs to the nearer of her open doors within 130 and slams it, if he is well enough
function doorGo(S, s, inp) {
  const h = s.hero, foot = S.CONFIG.bog.foot;
  if (h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4) return;
  let to = null, bd = 130;
  for (const k of s.doors) if (k.open) for (const [x, y] of [[k.ax, k.ay], [k.bx, k.by]]) { const d = Math.hypot(x - h.x, y - h.y - foot); if (d < bd) { bd = d; to = [x, y - foot]; } }
  if (!to) return;
  const mx = inp.x * 0.25 + (to[0] - h.x) / (bd || 1), my = inp.y * 0.25 + (to[1] - h.y) / (bd || 1), ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Элита-напёрсточница: --thimble waits by the row while it is shuffled, then goes to the thimble she is under, round the others
function thbGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.thimble;
  if (h.fly || h.dashT > 0) return;
  const G = s.thbs.find(g => g.st === 'mix' || g.st === 'ask');
  if (!G || h.hp < h.maxHp * 0.25) return;
  const c = G.cups.find(q => q.her), dx = c.x - h.x, dy = c.y - h.y, d = Math.hypot(dx, dy) || 1, R = T.R + T.touch + 6;
  if (d > 130) return;
  let ux = dx / d, uy = dy / d, k = 0.85;
  if (G.st === 'mix' || G.t < T.young) { if (d < R + 14) { ux = -ux; uy = -uy; k = 0.6; } else if (d < 60) k = 0.35; else k = 0.6; }
  for (const q of G.cups) {   // not into the wrong one on the way
    if (q.her) continue;
    const qx = h.x - q.x, qy = h.y - q.y, l = Math.hypot(qx, qy) || 1;
    if (l < R + 8) { ux += qx / l * 1.4; uy += qy / l * 1.4; }
  }
  inp.x = inp.x * (1 - k) + ux * k; inp.y = inp.y * (1 - k) + uy * k;
}
// Элита-светописец: --photo runs at her while the frame is after him, if she is near, so that it comes upon her, and once it has clicked shut goes where the flash won't find him, out of the foes' way as far as can be
function phoGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.photo, v = S.CONFIG.hero.speed * s.stats.speed; if (h.fly || h.dashT > 0) return;
  for (const P of s.phoC) {
    const inn = (x, y, m) => Math.abs(x - P.fx) < T.hw + m && Math.abs(y - P.fy) < T.hh + m;
    if (P.st === 'aim') {
      const e = s.enemies.find(o => o.id === P.of && !o.dead && o.phoK); if (!e || h.hp < h.maxHp * 0.3) continue;
      const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d > v * P.t + 45 || d < 16) continue;
      const a = x / d + inp.x * 0.7, b = y / d + inp.y * 0.7, m = Math.hypot(a, b) || 1; inp.x = a / m; inp.y = b / m; inp.dash = false; return;
    }
    if (P.st !== 'lock' || !inn(h.x + inp.x * v * P.t, h.y + inp.y * v * P.t, 3) && !inn(h.x, h.y, 3)) continue;
    let best = 1e9, g = null;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, X = Math.cos(a), Y = Math.sin(a), px = h.x + X * v * P.t, py = h.y + Y * v * P.t; let c = (inn(px, py, 1) ? 40 : 0) - 2 * (X * inp.x + Y * inp.y);
      for (const o of s.enemies) if (!o.dead && !o.under && o.dmg > 0 && !inn(o.x, o.y, 0)) { const t = Math.max(0, Math.min(v * P.t, (o.x - h.x) * X + (o.y - h.y) * Y)), d = Math.hypot(o.x - h.x - X * t, o.y - h.y - Y * t) - o.r; if (d < 16) c += (16 - d) / 3; }
      if (c < best) { best = c; g = [X, Y]; }
    }
    inp.x = g[0]; inp.y = g[1]; return;
  }
}
// Элита-сплетница: --gossip runs through the thread the word is on, or is about to come to, the first he can be at in time
function gspGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.gossip; if (h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.2) return;
  let best = 1e9, g = null;
  for (const P of s.gspL) {
    if (P.k >= T.silly) continue; let ax = P.sx, ay = P.sy;
    for (let j = P.i; j < P.L.length; j++) {
      const o = s.enemies.find(e => e.id === P.L[j]); if (!o) break;
      const out = Math.max(0, -P.t) + (1 - P.q + j - P.i) * T.say, X = o.x - ax, Y = o.y - ay, l = Math.hypot(X, Y) || 1, u = Math.max(0.25, Math.min(0.75, ((h.x - ax) * X + (h.y - ay) * Y) / (l * l))), mx = ax + X * u, my = ay + Y * u, t = Math.hypot(mx - h.x, my - h.y) / (S.CONFIG.hero.speed * s.stats.speed);
      if (!(P.hum[j] > 0) && P.g !== o.id && t < out - 0.08 && out - T.say - T.hum < t && j < best) { best = j; const m = P.sd[j] > 0 ? 1 : -1; g = [mx + Y / l * 14 * m, my - X / l * 14 * m]; }
      ax = o.x; ay = o.y;
    }
  }
  if (g) { const x = g[0] - h.x, y = g[1] - h.y, d = Math.hypot(x, y) || 1; inp.x = x / d; inp.y = y / d; inp.dash = false; }
}
// Элита-несмеяна: --weep skids through her puddles, the one with the most foes in and behind it first; when she draws breath to howl, out of the ring
function wepGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.weep; if (h.fly || h.dashT > 0 || s.wepT > 0) return;
  const w = s.enemies.find(e => !e.dead && e.wepSt === 'wail' && Math.hypot(e.x - h.x, e.y - h.y) < T.wail + 8);
  if (w) { const x = h.x - w.x, y = h.y - w.y, d = Math.hypot(x, y) || 1; inp.x = x / d; inp.y = y / d; return; }
  if (s.wepUp - s.t > 0.35 || h.hp < h.maxHp * 0.2 || !s.enemies.some(e => !e.dead && e.wepSt === 'cry')) return;
  let best = 0, bp = null;
  for (const p of s.wepPuds) {
    if (p.t < -0.3 || p.t > T.life - 0.5) continue;
    const x = p.x - h.x, y = p.y - h.y, d = Math.hypot(x, y) || 1, ux = x / d, uy = y / d; let v = 2;
    for (const e of s.enemies) { if (e.dead || e.under || e.prop || e.wepUp > s.t) continue; const X = e.x - p.x, Y = e.y - p.y, f = X * ux + Y * uy; if (f > -T.r && f < 45 && Math.abs(Y * ux - X * uy) < 16) v += e.boss || e.elite ? -2 : 1; }
    v /= 1 + d / 60; if (v > best) { best = v; bp = p; }
  }
  if (bp) { const x = bp.x - h.x, y = bp.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(x, y) || 1; inp.x = x / d; inp.y = y / d; inp.dash = false; }
}
// Элита-рисовальщица: --brush runs over the wet pictures, the one that dries first first, and then to and fro over her
function brsGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.brush; if (h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.2) return;
  const to = (x, y) => { const X = x - h.x, Y = y - h.y, d = Math.hypot(X, Y) || 1; inp.x = X / d; inp.y = Y / d; };
  let m = null; for (const q of s.brsMen) if (Math.hypot(q.x - h.x, q.y - h.y) / 55 < T.line + T.dry - q.t + 0.15 && (!m || q.t > m.t)) m = q;
  if (m) { if (m.t <= 0 && Math.hypot(m.x - h.x, m.y - h.y) < 4) { inp.x = inp.y = 0; return; } to(m.x, m.y); return; }
  const e = s.enemies.find(q => !q.dead && q.brsSt === 'flat' && q.brsR < T.cut && Math.hypot(q.x - h.x, q.y - h.y) < 90); if (!e) return;
  const x = h.x - e.x, y = h.y - e.y, d = Math.hypot(x, y), R = e.r + T.wide - 3;
  if (d > R) to(e.x, e.y); else { const v = Math.hypot(h.vx || 0, h.vy || 0); if (!(e.botT > s.t)) { e.botT = s.t + 0.25; e.botA = Math.atan2(-y, -x) + 0.3; } inp.x = Math.cos(e.botA); inp.y = Math.sin(e.botA); }
}
// Элита со скакалкой: --rope runs under it while it is up, and stands clear of the line when it comes down
function skpGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.rope; let e = null, bd = T.half + 30;
  if (h.fly || h.dashT > 0) return;
  for (const q of s.enemies) if (!q.dead && (q.skpSt === 'turn' || q.skpSt === 'call')) { const d = Math.hypot(q.skpX - h.x, q.skpY - h.y); if (d < bd) { bd = d; e = q; } }
  if (!e) return;
  const x = h.x - e.skpX, y = h.y - e.skpY, a = x * e.skpUx + y * e.skpUy, d = y * e.skpUx - x * e.skpUy, nx = -e.skpUy, ny = e.skpUx, m = d >= 0 ? 1 : -1;
  const left = e.skpSt === 'call' ? e.skpK + e.skpT : (1 - e.skpQ) * e.skpT, clear = T.w + h.r * 0.5 + 2, side = e.skpSd || m;
  const to = -side, togo = clear + (d * side);   // to run on till he is clear of it on the far side
  let v = 0;
  if (!e.skpSd) v = Math.abs(d) < T.arm + 1 ? m : 0;   // off the line first
  else if (h.hp > h.maxHp * 0.25 && Math.abs(a) < T.half - 8 && e.skpAt !== e.skpB && (d * side > 0 ? togo / 75 + 0.06 < left : true)) v = to;   // time enough, or half across already
  else if (Math.abs(d) < clear + 3) v = m;
  else if (h.hp > h.maxHp * 0.25) v = 0; else return;
  const back = Math.abs(a) > T.half * 0.5 ? -Math.sign(a) * 0.6 : 0, X = nx * v + e.skpUx * back, Y = ny * v + e.skpUy * back, n = Math.hypot(X, Y);
  if (n < 0.1) { inp.x *= 0.4; inp.y *= 0.4; return; }
  inp.x = X / n; inp.y = Y / n;
}
// Элита на ходулях: --stilt runs into the stilt that stands while the other is in the air, if there is time enough; else out of the ring where that comes down
function stlGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.stilt; let e = null, bd = 90;
  if (h.fly || h.dashT > 0) return;
  for (const q of s.enemies) if (!q.dead && q.stlSt && q.stlSt !== 'sway' && q.stlSt !== 'off') { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
  if (!e) return;
  const B = e.stlF[1 - e.stlI], dx = B.x - h.x, dy = B.y - h.y, d = Math.hypot(dx, dy) || 1, need = Math.max(0, d - T.touch - h.r) / 58;
  if (e.stlSt === 'lift') {
    if (h.hp > h.maxHp * 0.25 && need < e.stlK - 0.05) { inp.x = dx / d; inp.y = dy / d; return; }
    const ax = h.x - e.stlTx, ay = h.y - e.stlTy, a = Math.hypot(ax, ay) || 1;
    if (a < T.r + h.r + 3) { inp.x = ax / a; inp.y = ay / a; }
    return;
  }
  if (h.hp > h.maxHp * 0.4 && d > 16) { inp.x = inp.x * 0.5 + dx / d * 0.7; inp.y = inp.y * 0.5 + dy / d * 0.7; }   // by the one that will stand next
}
// Элита в мантии: --mantle steps out of the red lane to the nearer side, and back onto the cloth once four of her court are on it or it is about to be drawn in
function mntGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.mantle;
  if (h.fly || h.dashT > 0) return;
  for (const e of s.enemies) {
    if (e.dead || e.trait !== 'mantle' || !e.mntSt) continue;
    const dx = h.x - e.x, dy = h.y - e.y, a = dx * e.mntUx + dy * e.mntUy, b = dy * e.mntUx - dx * e.mntUy, off = Math.max(0, Math.abs(b) - T.half), m = b >= 0 ? 1 : -1;
    if (e.mntSt === 'wind' || e.mntSt === 'roll' || e.mntIn) {
      if (a > -10 && a < T.len + 10 && Math.abs(b) < T.half + h.r + 4) { inp.x = -e.mntUy * m; inp.y = e.mntUx * m; return; }
      continue;
    }
    if (h.hp < h.maxHp * 0.3 || a < 20 || a > T.len + 20 || off > 60) continue;
    let n = 0;
    for (const o of s.enemies) if (o !== e && !o.dead && !o.elite && !o.boss) { const x = o.x - e.x, y = o.y - e.y, u = x * e.mntUx + y * e.mntUy; if (u > 0 && u < T.len && Math.abs(y * e.mntUx - x * e.mntUy) < T.half + o.r) n++; }
    if (n >= 4 || e.mntK < 0.6 + off / 58) { inp.x = e.mntUy * m; inp.y = -e.mntUx * m; } else if (off > 14) { inp.x = inp.x * 0.4 + e.mntUy * m * 0.8; inp.y = inp.y * 0.4 - e.mntUx * m * 0.8; }
    return;
  }
}
// Надутая элита: --balloon runs into the taut ball when he is well enough, best with her crowd behind her, and steps aside from the red lane
function blnGo(S, s, inp) {
  const h = s.hero, T = S.CONFIG.elite.traits.balloon; let e = null, bd = 130;
  if (h.fly || h.dashT > 0) return;
  for (const q of s.enemies) if (!q.dead && !q.under && (q.blnSt === 'aim' || q.blnSt === 'zip')) {   // across the lane, to the nearer side
    const dx = h.x - q.x, dy = h.y - q.y, a = dx * q.blnUx + dy * q.blnUy, b = dy * q.blnUx - dx * q.blnUy;
    if (a > -8 && a < T.zip * T.leg * 0.7 + 14 && Math.abs(b) < q.r + h.r + 6) { const m = b >= 0 ? 1 : -1; inp.x = -q.blnUy * m; inp.y = q.blnUx * m; return; }
  }
  if (h.hp < h.maxHp * 0.4) return;
  for (const q of s.enemies) if (!q.dead && !q.under && q.blnSt === 'ball') { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd && d - 14 < q.blnT * 58) { bd = d; e = q; } }
  if (!e) return;
  const mx = inp.x * 0.15 + (e.x - h.x) / (bd || 1), my = inp.y * 0.15 + (e.y - h.y) / (bd || 1), ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Элита с лаптой: --lapta runs to the ring where her ball is to land and waits in it, if he is well enough
function lapGo(S, s, inp) {
  const h = s.hero, k = s.laps.find(q => q.st === 'out');
  if (!k || h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4) return;
  const dx = k.x1 - h.x, dy = k.y1 - h.y, d = Math.hypot(dx, dy) || 1, near = d < S.CONFIG.elite.traits.lapta.catch * 0.6;
  const mx = near ? 0 : inp.x * 0.15 + dx / d, my = near ? 0 : inp.y * 0.15 + dy / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
function toyRound(S, s, inp) {
  const h = s.hero;
  if (h.fly || h.dashT > 0 || h.hp < h.maxHp * 0.4) return;
  let e = null, bd = 110;
  for (const q of s.enemies) { if (q.dead || q.trait !== 'toy' || (q.toySt !== 'run' && q.toySt !== 'rest') || q.under) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; e = q; } }
  if (!e) return;
  const bx = (h.x - e.x) / (bd || 1), by = (h.y - e.y) / (bd || 1), way = Math.abs(e.toyA) > 0.3 ? Math.sign(e.toyA) : -by * inp.x + bx * inp.y >= 0 ? 1 : -1, r = bd < 34 ? 0.8 : bd > 52 ? -0.8 : 0;
  const mx = inp.x * 0.45 - by * way + bx * r, my = inp.y * 0.45 + bx * way + by * r, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Саранча: once the lane of a swarm is set, or the swarm is on its way along it, step off it sideways; --loc-blind does not
function locDodge(S, s, inp) {
  const P = s.plague, h = s.hero;
  if (!P || P.hit) return;
  const K = S.ENEMIES.locust.plague;
  if (P.st === 'stir' && P.t > K.lock) return;
  const px = h.x - P.x, py = h.y - P.y, along = px * P.ux + py * P.uy, side = py * P.ux - px * P.uy;
  const left = P.st === 'fly' ? P.t * K.fly : P.len;
  if (along < -10 || along > left + 12 || Math.abs(side) > K.wide + h.r + 9) return;
  const sg = side >= 0 ? 1 : -1, mx = inp.x * 0.25 - P.uy * sg, my = inp.y * 0.25 + P.ux * sg, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Каменная тура: he steps sideways off the squares she is about to slide over (or is sliding over); --castle also draws the slide: he
// walks onto the row or column, whichever is nearer, of one ready to go
function castleDodge(S, s, inp, lure) {
  const h = s.hero;
  for (const e of s.enemies) {
    const K = S.ENEMIES[e.type].rank;
    if (!K || e.dead || !(e.rankCd !== undefined)) continue;
    let mx = 0, my = 0;
    if (e.state === 'rankset' || e.state === 'rankrun') {
      const px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy, left = e.lineL - ((e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy);
      if (along < -8 || along > left + 14 || Math.abs(side) > e.r + h.r + 7) continue;
      const sg = side >= 0 ? 1 : -1; mx = inp.x * 0.25 - e.cdy * sg; my = inp.y * 0.25 + e.cdx * sg;
    } else if (lure && !e.state && e.rankCd < 0.6) {
      const dx = e.x - h.x, dy = e.y - h.y, m = Math.max(Math.abs(dx), Math.abs(dy));
      if (m < 40 || m > K.near - 10) continue;
      mx = inp.x; my = inp.y; if (Math.abs(dx) < Math.abs(dy)) mx += Math.sign(dx) * 0.7; else my += Math.sign(dy) * 0.7;
    } else continue;
    const ml = Math.hypot(mx, my) || 1;
    inp.x = mx / ml; inp.y = my / ml;
    return;
  }
}
// Печь-погорелица: he backs out of her draught (faster the nearer her mouth), out of the ring she will burst to and off the marks of her
// coals; --stove plays with her: stays before her door, four fifths of the way out, and steps to the side where most of the crowd is, so
// that the draught sweeps over it; when hurt, he fetches the loaves
function stoveDance(S, s, inp, want) {
  const h = s.hero, K = S.ENEMIES.stove.stove, add = (x, y, w) => { const mx = inp.x * (1 - w) + x * w, my = inp.y * (1 - w) + y * w, l = Math.hypot(mx, my); if (l > 0.05) { inp.x = mx / l; inp.y = my / l; } };
  for (const p of s.stoveAir) {   // a coal on its way down to where he stands or is going
    if (p.k !== 'coal') continue;
    const dx = h.x + inp.x * 6 - p.x, dy = h.y + inp.y * 6 - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < K.coal.r + h.r + 3) add(dx / d, dy / d, 0.8);
  }
  for (const e of s.enemies) {
    if (e.dead || e.type !== 'stove' || !e.state) continue;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    if (e.state === 'stovefull') { if (d < K.boomR + 12) add(ux, uy, 0.85); continue; }
    if (e.state !== 'stovetell' && e.state !== 'stovepull') continue;
    let a = Math.atan2(dy, dx) - e.face; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > K.half + 0.25 || d > K.len + 16) continue;
    if (!want) { add(ux * 0.8 - uy * (a < 0 ? -0.6 : 0.6), uy * 0.8 + ux * (a < 0 ? -0.6 : 0.6), d < 45 ? 0.9 : d < 75 ? 0.6 : 0.4); continue; }
    let l = 0, r = 0;   // the crowd to either side of the line from her to him
    for (const o of s.enemies) { if (o.dead || o === e || o.prop || o.boss || o.elite) continue; const x = o.x - e.x, y = o.y - e.y; if (Math.hypot(x, y) > K.len) continue; const q = ux * y - uy * x; if (q > 0) r++; else l++; }
    const sd = Math.abs(r - l) < 2 ? 0 : r > l ? 0.6 : -0.6, out = d < K.len * 0.72 ? 1 : d > K.len * 0.92 ? -0.5 : 0.35;
    add(ux * out - uy * sd, uy * out + ux * sd, d < 45 ? 0.9 : 0.55);
  }
  if (want && h.hp < h.maxHp * 0.85) {
    let b = null, bd = 80;
    for (const p of s.pickups) { const q = Math.hypot(p.x - h.x, p.y - h.y); if (p.kind === 'loaf' && q < bd) { bd = q; b = p; } }
    if (b) add((b.x - h.x) / (bd || 1), (b.y - h.y) / (bd || 1), 0.5);
  }
}
// Костяной пожарный: --hose runs to the nearest point of the hose he has laid and stands on it till it is swollen nearly whole (or a guardian is at his back), then goes his way
function hosGo(S, s, inp) {
  const h = s.hero, e = s.enemies.find(o => !o.dead && S.ENEMIES[o.type].hose && (o.state === 'hosjet' || o.state === 'hosrun')); if (!e || h.fly) return;
  const x = e.x - e.hosX, y = e.y - e.hosY, L = x * x + y * y || 1, q = Math.max(0.3, Math.min(0.75, ((h.x - e.hosX) * x + (h.y - e.hosY) * y) / L)), tx = e.hosX + x * q - h.x, ty = e.hosY + y * q - h.y, d = Math.hypot(tx, ty);
  const boss = s.enemies.some(o => !o.dead && o.boss && Math.hypot(o.x - h.x, o.y - h.y) < o.r + 34);
  if (boss || d > 95 || (!(e.hosB > 0) && e.state === 'hosjet' && e.stateT < d / 60)) return;
  if (d < 4) { if (e.hosB < 0.9) inp.x = inp.y = 0; return; }
  inp.x = tx / d; inp.y = ty / d;
}
// Мумия-размотайка: --unwrap keeps the bandage on his leg taut: if his way is not from her, he turns from her by the clearest way near that; half wound up, he dashes
function mumGo(S, s, inp) {
  const h = s.hero, e = s.enemies.find(o => o.id === s.mumOn && !o.dead); if (!e || h.fly) return;
  const dx = h.x - e.x, dy = h.y - e.y; if (s.mumTaut || inp.x * dx + inp.y * dy > 0.45 * Math.hypot(dx, dy)) return;   // on his way from her already
  const a0 = Math.atan2(dy, dx); let best = a0, bc = 1e9;
  for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
    const a = a0 + o, x = Math.cos(a), y = Math.sin(a); let c = Math.abs(o) * 0.9 - (x * inp.x + y * inp.y) * 0.4;
    for (const q of s.enemies) if (!q.dead && !q.prop && q.dmg > 0 && q !== e && !(q.dazeT > 0)) { const u = (q.x - h.x) * x + (q.y - h.y) * y, v = Math.abs(-(q.x - h.x) * y + (q.y - h.y) * x); if (u > 0 && u < 42 && v < q.r + 8) c += 1.6 - u / 42; }
    if (c < bc) { bc = c; best = a; }
  }
  inp.x = Math.cos(best); inp.y = Math.sin(best);
  if (s.mumSw > 0.55 && !s.mumTaut) inp.dash = true;
}
// Горностай-фигурист: --floe runs through the middle of the floe just before the ring closes, the crowd at his heels, and steps off by the thinnest way with a third of a second to spare; keeps clear of the open water
function ermGo(S, s, inp) {
  const h = s.hero, K = S.ENEMIES.ermine.rink, hy = h.y + S.CONFIG.bog.foot, v = S.CONFIG.hero.speed * s.stats.speed; if (h.fly) return;
  for (const r of s.ermR) {
    if (r.st === 'heal' || r.st === 'freeze') continue;
    const dx = h.x - r.x, dy = (hy - r.y) / K.flat, d = Math.hypot(dx, dy) || 1;
    if (r.st === 'tip' || r.st === 'open') {   // round the water, not through it
      if (d < r.R + 12) { inp.x += dx / d * 1.2; inp.y += dy / d * 1.2; const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l; }
      continue;
    }
    if (d > r.R + 46) continue;
    const rem = r.st === 'crack' ? K.crack - r.t : (1 - r.u) * K.turn + K.crack + (r.st === 'jump' ? K.jump : 0), out = (r.R - d + 6) / v;
    if (d < r.R + 4 && rem < out + 0.35) {   // off it
      const a0 = Math.atan2(dy, dx); let best = a0, bc = 1e9;
      for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const a = a0 + o, x = Math.cos(a), y = Math.sin(a); let c = Math.abs(o) * (rem < out + 0.1 ? 4 : 1.2) * (d / r.R);
        for (const e of s.enemies) if (!e.dead && !e.prop && e.dmg > 0 && !e.state) { const u = (e.x - h.x) * x + (e.y - h.y) * y, q = Math.abs(-(e.x - h.x) * y + (e.y - h.y) * x); if (u > 0 && u < 34 && q < e.r + 7) c += 1.5 - u / 40; }
        if (c < bc) { bc = c; best = a; }
      }
      inp.x = Math.cos(best); inp.y = Math.sin(best); return;
    }
    if (h.hp < h.maxHp * 0.35) continue;
    if (rem > out + 0.35 && d > r.R * 0.35 && rem - d / v < 1.25) { inp.x = inp.x * 0.45 - dx / d; inp.y = inp.y * 0.45 - dy / d; const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l; }   // so as to be in the middle of it, the crowd at his heels, a second and a quarter before the end
  }
}
// Рак-свистун: --whistle runs up the hill of the crayfish while he sits on it, round the thick of the crowd, if the way is not too long and there is health for it
function rakGo(S, s, inp) {
  const h = s.hero, K = S.ENEMIES.cray.whistle, foot = S.CONFIG.bog.foot, hy = h.y + foot; if (h.hp < h.maxHp * 0.3 || h.fly) return;
  let b = null, bv = 118;
  for (const p of s.rakH) if (p.st === 'up' && p.t > 0.25) { const d = Math.hypot(p.x - h.x, p.y - hy), e = s.enemies.find(o => o.id === p.id); if (d < bv && e && e.state !== 'rakoff') { bv = d; b = p; } }
  if (!b) return;
  const a0 = Math.atan2(b.y - hy, b.x - h.x); let best = a0, bc = 1e9;
  for (const o of [0, 0.45, -0.45, 0.9, -0.9]) {   // the thinnest way, not far off the straight one
    if (o && bv < 26) continue;
    const a = a0 + o, x = Math.cos(a), y = Math.sin(a); let c = Math.abs(o) * 1.6;
    for (const e of s.enemies) if (!e.dead && !e.prop && e.dmg > 0 && e.id !== b.id) { const u = (e.x - h.x) * x + (e.y - h.y) * y, v = Math.abs(-(e.x - h.x) * y + (e.y - h.y) * x); if (u > 0 && u < Math.min(34, bv) && v < e.r + 7) c += 1.5 - u / 40; }
    if (c < bc) { bc = c; best = a; }
  }
  const mx = inp.x * 0.25 + Math.cos(best), my = inp.y * 0.25 + Math.sin(best), ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml;
}
// Кружевница: out of the rings where her puppets are about to come down; --lace also runs through her threads: the nearest one's middle, if nobody stands close to it
function lacGo(S, s, inp, want) {
  const h = s.hero, K = S.ENEMIES.lacer.lace, foot = S.CONFIG.bog.foot, hy = h.y + foot; let ox = 0, oy = 0;
  for (const o of s.enemies) if (!o.dead && o.lasso && o.lasso.ph === 'lac' && (o.lasso.k === 1 ? o.lasso.t > 0.12 : o.lasso.t > 0.5)) {   // he needs a moment to see it
    const x = h.x - o.lasso.x1, y = h.y - o.lasso.y1, d = Math.hypot(x, y) || 1;
    if (d < K.r + 9) { ox += x / d * (K.r + 12 - d); oy += y / d * (K.r + 12 - d); }
  }
  if (ox || oy) { const l = Math.hypot(ox, oy) || 1, mx = inp.x * 0.5 + ox / l, my = inp.y * 0.5 + oy / l, ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml; return; }
  if (!want || h.hp < h.maxHp * 0.35) return;
  let b = null, bv = 64;
  for (const p of s.lacs) if (p.st === 'on') for (let u = 0.2; u < 0.85; u += 0.1) {
    const x = p.x0 + (p.x1 - p.x0) * u, y = p.y0 + (p.y1 - p.y0) * u, d = Math.hypot(x - h.x, y - hy); if (d >= bv) continue;
    if (s.enemies.some(o => !o.dead && !o.prop && !o.under && (Math.hypot(o.x - x, o.y + foot - y) < o.r + 11 || Math.hypot(o.x - (x + h.x) / 2, o.y + foot - (y + hy) / 2) < o.r + 9))) continue;
    bv = d; b = [x, y];
  }
  if (b) { const mx = inp.x * 0.25 + (b[0] - h.x) / (bv || 1), my = inp.y * 0.25 + (b[1] - hy) / (bv || 1), ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml; }
}
// Железняк: sideways off the lane of a piece of iron, the shorter way out; --lode also goes for the iron that lies about while no foe is close to it
function lodeGo(S, s, inp, want) {
  const h = s.hero, K = S.ENEMIES.lode.lode, foot = S.CONFIG.bog.foot, fy = h.y + foot; let on = null;
  for (const p of s.lods) if ((p.st === 'call' || p.st === 'aim') && p.t > 0.3) {   // he needs a third of a second to see it
    const e = s.enemies.find(o => o.id === p.own); if (!e) continue;
    const c = p.st === 'call', ax = c ? p.x : e.x, ay = c ? p.y : e.y + foot, lx = (c ? e.x : p.x1) - ax, ly = (c ? e.y + foot : p.y1) - ay, l = Math.hypot(lx, ly) || 1, u = Math.max(0, Math.min(1, ((h.x - ax) * lx + (fy - ay) * ly) / l / l));
    const ox = h.x - ax - lx * u, oy = fy - ay - ly * u, d = Math.hypot(ox, oy), sd = oy * lx - ox * ly >= 0 ? 1 : -1;
    if (d < K.w + 6 && (!on || d < on.d)) on = { d, x: -ly / l * sd, y: lx / l * sd };
  }
  if (on) { const mx = inp.x * 0.35 + on.x, my = inp.y * 0.35 + on.y, ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml; return; }
  if (!want || h.hp < h.maxHp * 0.4) return;
  let b = null, bv = 70;
  for (const p of s.lods) if (p.st === 'lie') {
    const d = Math.hypot(p.x - h.x, p.y - fy); if (d >= bv) continue;
    if (s.enemies.some(o => !o.dead && !o.prop && !o.under && (Math.hypot(o.x - p.x, o.y + foot - p.y) < o.r + 12 || Math.hypot(o.x - h.x, o.y - h.y) < o.r + 14))) continue;
    bv = d; b = p;
  }
  if (b) { const mx = inp.x * 0.3 + (b.x - h.x) / bv, my = inp.y * 0.3 + (b.y - fy) / bv, ml = Math.hypot(mx, my) || 1; inp.x = mx / ml; inp.y = my / ml; }
}
// Передразница: he keeps off the line she is his reflection across, sliding along it when his way leads there; --mime also dances: of
// sixteen ways he takes the one that leads her through the most foes and himself past the fewest
function mimeDance(S, s, inp, want) {
  const h = s.hero, e = s.enemies.find(o => !o.dead && (o.state === 'mime' || o.state === 'mimebow'));
  if (!e) return;
  const off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny;
  if (want && e.state === 'mime') {
    let best = -1e9, bx = inp.x, by = inp.y;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), toward = -(ux * e.mnx + uy * e.mny), rx = ux + 2 * toward * e.mnx, ry = uy + 2 * toward * e.mny;
      if (off - toward * 30 < 14) continue;
      let v = (ux * inp.x + uy * inp.y) * 1.5;
      for (const o of s.enemies) {
        if (o.dead || o === e || o.prop) continue;
        const px = o.x - h.x, py = o.y - h.y, al = px * ux + py * uy, sd = Math.abs(py * ux - px * uy); if (al > -4 && al < 36 && sd < o.r + h.r + 3) v -= 3 - al / 18;
        const qx = o.x - e.x, qy = o.y - e.y, bl = qx * rx + qy * ry, bd = Math.abs(qy * rx - qx * ry); if (bl > 0 && bl < 40 && bd < o.r + e.r + 2 && !(s.t - o.mimeAt < 0.5)) v += 1.6 - bl / 40;
      }
      if (v > best) { best = v; bx = ux; by = uy; }
    }
    inp.x = bx; inp.y = by;
    return;
  }
  const toward = -(inp.x * e.mnx + inp.y * e.mny);
  if (off > 24 || toward <= 0) return;
  let mx = inp.x + toward * e.mnx, my = inp.y + toward * e.mny; if (off < 14) { mx += e.mnx * 0.6; my += e.mny * 0.6; }
  if (Math.hypot(mx, my) < 0.2) { mx = -e.mny; my = e.mnx; }
  const ml = Math.hypot(mx, my); inp.x = mx / ml; inp.y = my / ml;
}
// Место силы: --place heads for the golden circle while no foe is within 36 and the gold on him is about to wear off
// (blending in the flight a little), and runs as usual once in it
function placeSeek(S, s, inp) {
  const p = s.place, P = S.CONFIG.omen.place, h = s.hero, fy = h.y + S.CONFIG.bog.foot;
  if (!p || p.t > P.life - 1 || s.placeLeft > 1.5) return;   // still golden: run as usual, and step back in as it wears off
  let near = 1e9;
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.sleep) near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y));
  if (near < 36) return;   // foes close by: flee as usual, and come back once they are shaken off
  const dx = p.x - h.x, dy = (p.y - fy) / P.flat, d = Math.hypot(dx, dy);
  if (d < P.r * 0.55) return;   // well inside: dodge about within it
  const mx = inp.x * 0.3 + dx / d, my = inp.y * 0.3 + dy * P.flat / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Распутье: --fork walks to the end of a road: the heart's under 60% health, else the sword's (--fork gold: the coins'),
// blending in the flight; round foes close by it waits till they are shaken off
function forkSeek(S, s, inp, want) {
  const k = s.fork, F = S.CONFIG.omen.fork, h = s.hero;
  if (!k || k.got >= 0 || k.t > F.life - F.sink) return;
  const kind = S.CONFIG.omen.fork[want] ? want : h.hp < h.maxHp * 0.6 ? 'mend' : 'might', i = k.kinds.indexOf(kind), a = k.a + (i - 1) * F.fan;
  const dx = k.x + Math.cos(a) * F.len - h.x, dy = k.y + Math.sin(a) * F.len - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1;
  let near = 1e9;
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.sleep) near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y));
  if (near < 24 && d > 24) return;
  const mx = inp.x * 0.35 + dx / d, my = inp.y * 0.35 + dy / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Стеклянные бусы: --beads gathers them: to the nearest bead within 90 that has been out for long enough, blending in the flight;
// round foes on their feet close by it waits till they are shaken off
function beadSeek(S, s, inp) {
  const C = S.CONFIG.hero.beads, h = s.hero;
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.sleep && !(e.downT > 0.3) && Math.hypot(e.x - h.x, e.y - h.y) < 24) return;
  let b = null, bd = 90;
  for (const o of s.beads) { const d = Math.hypot(o.x - h.x, o.y - h.y - 4); if (o.t > C.wait && d < bd) { bd = d; b = o; } }
  if (!b) return;
  const mx = inp.x * 0.35 + (b.x - h.x) / (bd || 1), my = inp.y * 0.35 + (b.y - h.y - 4) / (bd || 1), ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
// Гребень Яги: --comb goes for the strawberries in the wood while he is wounded, the nearest first, unless a guardian is by them
function combSeek(S, s, inp) {
  const h = s.hero, C = s.comb; let b = null, d = 100;
  if (!C || C.st !== 'stand' || h.fly || h.hp > h.maxHp - 2) return;
  for (const o of C.bs) { const q = Math.hypot(o.x - h.x, o.y - h.y); if (q < d && !s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - o.x, e.y - o.y) < e.r + 24)) { d = q; b = o; } }
  if (b && d > 1) { inp.x = (b.x - h.x) / d; inp.y = (b.y - h.y) / d; }
}
// Рукавичка: --mitten comes for it when it is stuffed (or five have got in and nobody stands before it), and stays out of the way till then
function mittenSeek(S, s, inp) {
  const h = s.hero, M = s.mitten;
  if (!M || h.fly || M.st === 'toss' || M.st === 'fling' || (M.st === 'open' && (M.in.length < 5 || M.t < 3))) return;
  const x = M.x - h.x, y = M.y - h.y, d = Math.hypot(x, y);
  if (d > 1 && d < 110) { inp.x = x / d; inp.y = y / d; }
}
// Море в бутылке: --sea turns, as the next wave is about to rise, to where it would catch the most foes, and runs with it; then it touches the figures, the nearest first
// Удочка: --rod runs straight away from the float as soon as one bites, a little to the side if somebody stands there
function rodSeek(S, s, inp) {
  const h = s.hero, P = s.rod; if (!P || P.st !== 'bite' || h.dashT > 0) return;
  const a0 = Math.atan2(h.y - P.y, h.x - P.x), L = s.enemies.filter(e => !e.dead && !e.prop && !e.lasso && !e.under && !(e.dazeT > 0.3) && Math.hypot(e.x - h.x, e.y - h.y) < 50); let best = -1e9, bx = 0, by = 0;
  for (let q = -4; q <= 4; q++) { const a = a0 + q * 0.26, X = h.x + Math.cos(a) * 14, Y = h.y + Math.sin(a) * 14; let v = 20 * Math.cos(q * 0.26); for (const e of L) { const D = Math.hypot(e.x - X, e.y - Y) - e.r - 5; if (D < 10) v -= (10 - D) * 0.9; } if (v > best) { best = v; bx = Math.cos(a); by = Math.sin(a); } }
  inp.x = bx; inp.y = by;
}
function seaSeek(S, s, inp) {
  const h = s.hero, P = s.sea, K = S.CONFIG.hero.sea; if (!P || h.fly) return;
  if (P.st === 'still') {
    let o = null, b = 1e9; for (const e of s.enemies) if (!e.dead && e.seaF > s.t) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < b) { b = d; o = e; } }
    if (o) { const d = b || 1; inp.x = (o.x - h.x) / d; inp.y = (o.y - h.y) / d; inp.dash = false; }
    return;
  }
  const due = P.st === 'pour' || P.i < 3 && P.t > K.beat - 0.2;
  if (due && !(s.t - (P.botT || -9) < 0.1) || P.botA === undefined) {
    P.botT = s.t; let best = -1;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); let v = 0;
      for (const e of s.enemies) { if (e.dead || e.under || e.prop) continue; const x = e.x - h.x, y = e.y - h.y, f = x * c + y * q; if (f > -K.back && f < K.len && Math.abs(y * c - x * q) < P.w) v += e.elite ? 2 : 1; }
      if (v > best) { best = v; P.botA = a; }
    }
  }
  inp.x = Math.cos(P.botA); inp.y = Math.sin(P.botA); inp.dash = false;
}
// Уздечка: --uzda rides along the line with the most foes on it, five times a second; with four of them close before it and the kick ready it turns round, so that the hooves strike them
function uzdaSeek(S, s, inp) {
  const h = s.hero, P = s.uzd, K = S.CONFIG.hero.uzda; if (!P || P.st !== 'ride' || h.fly) return;
  if (!(s.t - (P.botT || -9) < 0.2)) {
    P.botT = s.t; let best = -1e9, a = P.a, near = 0; const cd = s.t - P.kick >= K.kickEvery;
    for (const e of s.enemies) if (!e.dead && !e.under && !e.prop) { const x = e.x - h.x, y = e.y - h.y, q = Math.atan2(y, x) - P.a; if (Math.hypot(x, y) < K.kickR + e.r && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < K.kickA) near += e.boss ? 6 : e.elite ? 3 : 1; }
    if (cd && near >= 4) { P.botA = P.a + Math.PI; P.botT = s.t + 0.1; }
    else {
      for (let i = 0; i < 16; i++) {
        const b = i / 16 * Math.PI * 2, c = Math.cos(b), d = Math.sin(b), q = Math.abs(Math.atan2(Math.sin(b - P.a), Math.cos(b - P.a))); let v = -q * 0.8;
        if (q > K.rear && cd) v -= 2;
        for (const e of s.enemies) { if (e.dead || e.under || e.prop || e.sleep) continue; const x = e.x - h.x, y = e.y - h.y, f = x * c + y * d; if (f > 0 && f < 90 && Math.abs(y * c - x * d) < K.body + e.r) v += P.hp > 1 ? 1 : f < 30 ? -1 : 0.4; }
        if (v > best) { best = v; a = b; }
      }
      P.botA = a;
    }
  }
  inp.x = Math.cos(P.botA); inp.y = Math.sin(P.botA); inp.dash = false;
}
// Платок для жмурок: --zhmur leads him who is «it»: five times a second he picks, of twelve ways, the one that draws him through the most foes, not too near him and past those who still bite
function zhmurSeek(S, s, inp) {
  const h = s.hero, P = s.zhm, K = S.CONFIG.hero.zhmur; if (!P || h.fly) return;
  const o = s.enemies.find(e => !e.dead && e.lasso && e.lasso.ph === 'zhm'); if (!o) return;
  if (!(s.t - (P.botT || -9) < 0.2)) {
    P.botT = s.t; let best = -1e9; const R = K.call + K.callPer * (Math.max(1, s.stats.zhmur) - 1);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, px = h.x + Math.cos(a) * 42, py = h.y + Math.sin(a) * 42, vx = px - o.x, vy = py - o.y, l = Math.hypot(vx, vy) || 1; let v = (l < 26 ? -8 : 0) + (inp.x * Math.cos(a) + inp.y * Math.sin(a)) * 1.5;
      const ux = Math.cos(a), uy = Math.sin(a); { const f = (o.x - h.x) * ux + (o.y - h.y) * uy; if (f > 0 && f < 60 && Math.abs((o.y - h.y) * ux - (o.x - h.x) * uy) < o.r + h.r + 6) v -= 8; }
      for (const e of s.enemies) {
        if (e.dead || e.under || e.prop || e.sleep) continue;
        const x = e.x - o.x, y = e.y - o.y, f = (x * vx + y * vy) / l;
        if (e.zhmC !== P.id && f > 0 && f < l + 20 && Math.abs(y * vx - x * vy) / l < o.r + K.arm + e.r) v += e.boss || e.elite ? 1.5 : 1;
        if (e.boss || e.elite || Math.hypot(x, y) > R) { const X = e.x - h.x, Y = e.y - h.y, g = X * ux + Y * uy; if (g > -4 && g < 48 && Math.abs(Y * ux - X * uy) < e.r + h.r + 6) v -= e.boss || e.elite ? 6 : 3; }
      }
      if (v > best) { best = v; P.botA = a; }
    }
  }
  inp.x = Math.cos(P.botA); inp.y = Math.sin(P.botA);
}
// Молодильное яблоко: --apple plays tag: after the nearest child, unless a grown foe stands in the way
function appleSeek(S, s, inp) {
  const h = s.hero, P = s.mol; if (!P || P.st !== 'play' || h.fly) return;
  let best = 1e9, bx = 0, by = 0;
  for (const e of s.enemies) {
    if (e.dead || !e.lasso || e.lasso.ph !== 'mol') continue;
    const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1, ux = x / d, uy = y / d; let v = d;
    if (d > (e.lasso.life - e.lasso.t) * 70 + 15) continue;
    for (const o of s.enemies) { if (o.dead || o.prop || o.sleep || o.under || !(o.dmg > 0)) continue; const X = o.x - h.x, Y = o.y - h.y, f = X * ux + Y * uy; if (f > -6 && f < d + 14 && Math.abs(Y * ux - X * uy) < o.r + h.r + 7) v += o.boss || o.elite ? 200 : 60; }
    if (v < best) { best = v; bx = ux; by = uy; }
  }
  if (best < 95) { inp.x = bx; inp.y = by; }
}
// Неразменный пятак: --pyatak stays about while a foe holds his coin, near enough for his weapons to reach it, and goes to pick the coin up when it lies on the ground
function pyatakSeek(S, s, inp) {
  const h = s.hero, P = s.pyt;
  if (!P || h.fly || (P.st !== 'hold' && P.st !== 'lie')) return;
  const x = P.x - h.x, y = P.y - h.y, d = Math.hypot(x, y) || 1;
  if (P.st === 'lie') { if (d < 90 && !s.enemies.some(e => !e.dead && !e.prop && !e.sleep && Math.hypot(e.x - P.x, e.y - P.y) < e.r + 10)) { inp.x = x / d; inp.y = y / d; } return; }
  if (d < 45) return;
  const k = d > 65 ? 2 : 0.8; inp.x += x / d * k; inp.y += y / d * k; const q = Math.hypot(inp.x, inp.y) || 1; inp.x /= q; inp.y /= q;
}
// Клубок-путеводник: --clew runs along the thread, a few steps ahead of what he winds up, if he is not too far from it
function clewSeek(S, s, inp) {
  const h = s.hero, C = s.clew;
  if (!C || C.st === 'back' || C.i >= C.pts.length || h.fly) return;
  const o = C.pts[C.i]; if (Math.hypot(o.x - h.x, o.y - h.y) > 60) return;
  const p = C.pts[Math.min(C.pts.length - 1, C.i + 2)], x = p.x - h.x, y = p.y - h.y, d = Math.hypot(x, y);
  if (d > 1) { inp.x = x / d; inp.y = y / d; }
}
// Коза-дереза: --goat keeps to her way while she takes her run, and once the horns are down goes for the foe before her with the most others in line behind it
function goatSeek(S, s, inp) {
  const h = s.hero, G = s.goat, K = S.CONFIG.hero.goat;
  if (!G || h.hp < h.maxHp * 0.35) return;
  const l = Math.hypot(G.ux, G.uy); if (l < 0.3) return;
  const ux = G.ux / l, uy = G.uy / l;
  if (G.run < K.least || G.rest > 0.15) { if (inp.x * ux + inp.y * uy > 0) { inp.x += ux * 0.5; inp.y += uy * 0.5; const q = Math.hypot(inp.x, inp.y) || 1; inp.x /= q; inp.y /= q; } return; }
  let b = null, bs = 0.5;
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.under || e.sleep || e.illusion || e.thrall || e.riseT > 0) continue;
    const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1, vx = x / d, vy = y / d;
    if (d > 62 || vx * ux + vy * uy < 0.45) continue;
    let n = 0;
    if (!e.boss) for (const m of s.enemies) if (m !== e && !m.dead && !m.prop && !m.under) { const a = m.x - e.x, c = m.y - e.y, f = a * vx + c * vy; if (f > 0 && f < 75 && Math.abs(a * vy - c * vx) < e.r + m.r + 4) n++; }
    const q = n - d / 25; if (q > bs) { bs = q; b = [vx, vy]; }
  }
  if (b) { inp.x = b[0]; inp.y = b[1]; }
}
// Кот учёный: --bayun leans to the side whose half of the chain he wants: the tale once a song is remembered, the song once a tale is, else the fuller one, and turns
// that way for a moment when that half is full and someone would hear it
function bayunSeek(S, s, inp) {
  const h = s.hero, B = s.bayun, K = S.CONFIG.hero.bayun;
  if (!B || h.hp < h.maxHp * 0.25) return;
  const song = s.t - B.songAt < K.chain.keep, tale = s.t - B.taleAt < K.chain.keep, sd = song === tale ? (B.sung >= B.told ? 1 : -1) : song ? -1 : 1, full = (sd > 0 ? B.sung : B.told) >= 1;
  if (full && B.rest > 0) return;
  let n = 0;
  if (full) for (const e of s.enemies) if (!e.dead && !e.prop && !e.sleep && Math.hypot(e.x - h.x, e.y - h.y) < 60) n++;
  if (full ? n < 2 : inp.x * sd < -0.6) return;
  inp.x += sd * (full ? 1 : 0.7); const q = Math.hypot(inp.x, inp.y) || 1; inp.x /= q; inp.y /= q;
}
// Птичница: --divo turns and runs after the last of the string once it is long or its time is running out
function divSeek(S, s, inp) {
  const K = S.CONFIG.hero.divo, h = s.hero, P = s.div; if (!P || P.st !== 'go' || h.dashT > 0 || P.n < K.need) return;
  if (P.n < 7 && s.t - P.since < K.hold - 6) return;
  const o = s.enemies.find(e => !e.dead && e.lasso && e.lasso.ph === 'div' && e.lasso.m === P.id && e.lasso.i === P.n - 1); if (!o) return;
  const a0 = Math.atan2(o.y - h.y, o.x - h.x); let best = -1e9, bx = 0, by = 0;
  const L = s.enemies.filter(e => !e.dead && !e.prop && !e.lasso && !e.under && !(e.dazeT > 0.3) && Math.hypot(e.x - h.x, e.y - h.y) < 50);
  for (let q = -4; q <= 4; q++) { const a = a0 + q * 0.3, X = h.x + Math.cos(a) * 12, Y = h.y + Math.sin(a) * 12; let v = 26 * Math.cos(q * 0.3); for (const e of L) { const D = Math.hypot(e.x - X, e.y - Y) - e.r - 5; if (D < 10) v -= (10 - D) * 0.9; } if (v > best) { best = v; bx = Math.cos(a); by = Math.sin(a); } }
  inp.x = bx; inp.y = by;
}
// Пострел: --scamp runs through the «ручеёк» to its end, and while there is none aims between two foes near his way who stand wide enough for him
function scpSeek(S, s, inp) {
  const K = S.CONFIG.hero.scamp, h = s.hero, R = s.scpRow, P = s.scp; if (!P || h.dashT > 0) return;
  if (R) {
    const x = h.x - R.x, y = h.y - R.y, at = x * R.ux + y * R.uy, off = x * -R.uy + y * R.ux, a = R.ux * 24 + R.uy * off, b = R.uy * 24 - R.ux * off, m = Math.hypot(a, b) || 1;
    if (Math.abs(off) < K.out && at > -20) { inp.x = a / m; inp.y = b / m; inp.dash = false; } return;
  }
  const v = Math.hypot(inp.x, inp.y); if (v < 0.3) return;
  const ux = inp.x / v, uy = inp.y / v; let L = []; let best = -1e9, bx = 0, by = 0;
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && !e.boss && !(e.scpT > s.t) && !(e.riseT > 0)) { const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y); if (d < 85 && x * ux + y * uy > -8) L.push([x, y, e.r, d]); }
  L = L.sort((a, b) => a[3] - b[3]).slice(0, 14);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], w = Math.hypot(a[0] - b[0], a[1] - b[1]), g = w - a[2] - b[2]; if (g < 20 || g > K.gap) continue;
    const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, d = Math.hypot(x, y) || 1, f = (x * ux + y * uy) / d; if (f < 0.5 || d < 6) continue;
    const c = Math.abs((a[0] - b[0]) * y / d - (a[1] - b[1]) * x / d) / w; if (c < 0.6) continue;
    let in2 = 0; for (const q of L) if (q !== a && q !== b && Math.abs(q[0] * y / d - q[1] * x / d) < q[2] + 9 && q[0] * x / d + q[1] * y / d < d + 30) in2++;
    const val = f * 2 + g / K.gap - d / 60 - in2 * 1.2; if (val > best) { best = val; bx = x / d; by = y / d; }
  }
  if (best > 0.6) { inp.x = bx; inp.y = by; }
}
// Леший: --leshy walks over the thickest of the crowd while it walks round and round him, and goes near it to grow when the next hoot is due and he is hale enough
function lshSeek(S, s, inp) {
  const P = s.lsh, h = s.hero, K = S.CONFIG.hero.leshy; if (!P || h.dashT > 0) return;
  const led = s.t < P.led - 0.3; if (!led && !(s.t - P.hoot > K.rest - 1.5 && h.hp > h.maxHp * 0.6)) return;
  let x = 0, y = 0, n = 0;
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && !(e.riseT > 0)) { const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy); if (d > 6 && d < 95) { const w = (e.boss || e.elite ? -2 : 1) / d; x += dx * w; y += dy * w; n++; } }
  const m = Math.hypot(x, y); if (n < (led ? 3 : 8) || m < 0.5) return;
  inp.x = x / m; inp.y = y / m; inp.dash = false;
}
// Горшеня: --crock stops to hide as soon as the pot is ready, one foe is close and eight are coming (or he is badly hurt and one is close), stays while they rap on it, and sets off the way he would
function crkSeek(S, s, inp) {
  const P = s.crk, h = s.hero, K = S.CONFIG.hero.crock; if (!P) return;
  const near = r => { let n = 0; for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && !(e.riseT > 0) && Math.hypot(e.x - h.x, e.y - h.y) - e.r - h.r < r) n += e.boss || e.elite ? 2 : 1; return n; };
  if (P.on ? !(P.t > 1.6 && near(45) < 3) : P.k >= 1 && !(h.dashT > 0) && near(40) >= 1 && (near(80) >= 8 || h.hp < h.maxHp * 0.4)) { inp.x = 0; inp.y = 0; inp.dash = false; }
}
// Колобок: --kolob turns a roll at the thickest of the crowd ahead of him
function kolSeek(S, s, inp) {
  const h = s.hero, R = s.kol && s.kol.R; if (!R) return;
  let best = 0, ba = null;
  for (let i = -8; i <= 8; i++) {
    const a = R.a + i * 0.35, ux = Math.cos(a), uy = Math.sin(a); let n = 0;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under || e.kolR === R.id) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > 0 && f < 110 && Math.abs(y * ux - x * uy) < 14 + e.r) n += (e.boss ? 4 : e.elite ? 2 : 1) * (1 - f / 220); }
    n *= 1 - Math.abs(i) * 0.05; if (n > best) { best = n; ba = a; }
  }
  if (ba !== null) { inp.x = Math.cos(ba); inp.y = Math.sin(ba); }
}
// Китоврас: --pave holds the line of his road to its end, and before that the line he runs on once a road is due, as long as no guardian is near and the way is not
// blocked; at the end of the road he goes where the bot would
function paveSeek(S, s, inp) {
  const h = s.hero, P = s.pave, K = S.CONFIG.hero.pave, R = P && P.road;
  if (!P || h.fly || Math.hypot(inp.x, inp.y) < 0.05 || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 60)) return;
  if (R && R.ph === 'run') { const x = h.x - R.x, y = h.y - R.y, v = y * R.ux - x * R.uy; inp.x = R.ux + R.uy * v * 0.04; inp.y = R.uy - R.ux * v * 0.04; const q = Math.hypot(inp.x, inp.y); inp.x /= q; inp.y /= q; return; }
  const l = Math.hypot(P.ux, P.uy);
  if (R || s.t - P.from < K.every - 0.4 || l < 0.3 || P.run < 4) return;
  const ux = P.ux / l, uy = P.uy / l;
  if (inp.x * ux + inp.y * uy < 0.2) return;
  for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > -4 && f < 26 && Math.abs(y * ux - x * uy) < 9 + e.r) return; }
  inp.x = ux; inp.y = uy;
}
// Игрушечник: --clack turns back for a moment (`hold` s, as a thumb would) when the toy's next blow would catch four foes or more after a fair run, two after a full one, a shot or a foe about to reach him
function clackSeek(S, s, inp, hold = 0.18) {
  const h = s.hero, C = s.clack, K = S.CONFIG.hero.clack; let f = s.botFlick;
  if (!C) return;
  if (f && s.t < f.to) { inp.x = f.x; inp.y = f.y; return; }
  if (C.run < K.least + 14 || C.rest > 0) return;
  const B = C.side ? K.bear : K.man, k = (C.run - K.least) / (K.most - K.least), R = (B.r[0] + (B.r[1] - B.r[0]) * k) * s.stats.area; let n = 0, near = false;
  for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - h.x, e.y - h.y) < R + e.r) { n += e.boss ? 2 : 1; if (h.iframes <= 0 && e.dmg > 0 && !(e.luchT > 0) && Math.hypot(e.x - h.x, e.y - h.y) < h.r + e.r + 3) near = true; }
  if (n < (k >= 1 ? 2 : 4) && !near && !s.hazards.some(z => {   // a shot about to reach him
    const x = z.x - h.x, y = z.y - h.y, v = Math.hypot(z.vx, z.vy), d = Math.hypot(x, y);
    return !z.dead && !z.kind && v > 0 && d < Math.min(R - 6, 34) && Math.abs(x * z.vy - y * z.vx) / v < h.r + z.r + 3 && x * z.vx + y * z.vy < 0;
  })) return;
  const l = Math.hypot(C.ux, C.uy) || 1;
  s.botFlick = f = { to: s.t + hold, x: -C.ux / l, y: -C.uy / l }; inp.x = f.x; inp.y = f.y;
}
// Каменное домино: --domino brings the row round, a crowd in the middle, and closes the ring by the first slab; with fewer than four foes to ring he runs on as he would
function dominoSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => (w.doms || []).some(R => R.st === 'lay'));
  if (!w || h.hp < h.maxHp * 0.35) return;
  const L = w.doms.find(R => R.st === 'lay').L;
  let B = s.botDom;
  if (!B || B.x !== L[0].x || B.y !== L[0].y) {   // a new row: round whom?
    let n = 0, cx = 0, cy = 0, big = false;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < 70) { if (e.boss) big = true; n++; cx += e.x; cy += e.y; } }
    B = s.botDom = { x: L[0].x, y: L[0].y, r: Math.min(30, (w.st.count + 4) * w.st.gap / (Math.PI * 2)), side: 0, cx: 0, cy: 0 };
    if (n >= 8 && !big && h.hp > h.maxHp * 0.6) {
      const dx = cx / n - h.x, dy = cy / n - h.y, d = Math.hypot(dx, dy) || 1;
      B.cx = h.x + dx / d * B.r; B.cy = h.y + dy / d * B.r; B.side = -dy * h.dirX + dx * h.dirY > 0 ? -1 : 1;
      s.botRound = (s.botRound || 0) + 1;
    }
  }
  if (!B.side) return;
  const x = h.x - B.cx, y = h.y - B.cy, d = Math.hypot(x, y) || 1, home = Math.hypot(h.x - L[0].x, h.y - L[0].y);
  let tx = -y / d * B.side + x / d * (B.r - d) / 12, ty = x / d * B.side + y / d * (B.r - d) / 12;
  if (L.length >= 6 && home < 45) { tx = (L[0].x - h.x) / (home || 1); ty = (L[0].y - h.y) / (home || 1); }
  const q = Math.hypot(tx, ty) || 1;
  inp.x = inp.x * 0.3 + tx / q; inp.y = inp.y * 0.3 + ty / q;
  const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l;
}
// Чистый лист: --paper goes so as to get the figure he has not got yet: stands if nobody is near, turns aside, or keeps straight on
let papBotA = 99;
function papSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.pap && w.pap.st === 'fold'); if (!w || h.fly) return; const P = w.pap, l = Math.hypot(inp.x, inp.y); if (P.t < 0.02) papBotA = 99;
  let near = 1e9; for (const e of s.enemies) if (!e.dead && !e.prop && !(e.papT > s.t)) near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y) - e.r);
  if (!(P.set & 2) && near > 30) { inp.x = inp.y = 0; return; }
  if (l < 0.1) return; const a = Math.atan2(inp.y, inp.x);
  if (!(P.set & 4)) { if (papBotA === 99) papBotA = a; const b = papBotA + P.t * 2.4; inp.x = Math.cos(b); inp.y = Math.sin(b); return; }
  if (near > 16) { if (papBotA === 99) papBotA = a; inp.x = Math.cos(papBotA); inp.y = Math.sin(papBotA); }
}
// Сковорода: --pan runs under the pancake in the air, unless there is a crowd where it comes down
function panSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.pan && w.pan.st === 'up'); if (!w || h.fly) return; const P = w.pan, dx = P.x - h.x, dy = P.y - h.y, d = Math.hypot(dx, dy), left = 0.95 - P.t;
  if (d > S.CONFIG.hero.speed * s.stats.speed * left + 14) return; let n = 0; const L = d || 1;
  for (const e of s.enemies) { if (e.dead || e.prop || e.dazeT > 0 || e.panT > s.t) continue; const ex = e.x - h.x, ey = e.y - h.y, u = Math.max(0, Math.min(L, (ex * dx + ey * dy) / L)); if (Math.hypot(ex - dx / L * u, ey - dy / L * u) < e.r + 10) n += e.boss || e.elite ? 3 : 1; }
  if (n > (h.hp > h.maxHp * 0.6 ? 1 : 0)) return;
  if (d < 6) { if (!s.enemies.some(e => !e.dead && !e.prop && !(e.panT > s.t) && Math.hypot(e.x - h.x, e.y - h.y) < e.r + 16)) inp.x = inp.y = 0; return; }
  inp.x = dx / d; inp.y = dy / d;
}
// Крестики-нолики: --oxo plays the game: he goes for the row that takes the fewest steps, round those in his way, unless he is badly hurt or there is a crowd on it
function oxoSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.oxo), B = w && w.oxo.find(B => B.st === 'play'); if (!B || h.fly || h.hp < h.maxHp * 0.3) return;
  const X = i => B.x + (i % 3 - 1) * B.c, Y = i => B.y + (Math.floor(i / 3) - 1) * B.c - S.CONFIG.bog.foot; let best = 160, to = -1;
  const hard = i => { const dx = X(i) - h.x, dy = Y(i) - h.y, L = Math.hypot(dx, dy) || 1; let n = 0; for (const e of s.enemies) { if (e.dead || e.prop || e.dazeT > 0 || e.oxoT > s.t || Math.abs(e.x - h.x) > 70 || Math.abs(e.y - h.y) > 70) continue; const u = Math.max(0, Math.min(L, ((e.x - h.x) * dx + (e.y - h.y) * dy) / L)); if (Math.hypot(e.x - h.x - dx / L * u, e.y - h.y - dy / L * u) < e.r + 11) n += e.boss || e.elite ? 3 : 1; } return n; }, H = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => B.m[i] ? 0 : hard(i));
  for (const L of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]) {
    if (L.some(i => B.m[i] === 2)) continue; let x = h.x, y = h.y, d = 0, first = -1; const R = L.filter(i => !B.m[i]);
    while (R.length) { let k = 0, q = 1e9; R.forEach((i, n) => { const v = Math.hypot(X(i) - x, Y(i) - y); if (v < q) { q = v; k = n; } }); const i = R.splice(k, 1)[0]; d += q; x = X(i); y = Y(i); if (first < 0) first = i; }
    if (first < 0) continue; d += H[first] * 45; if (d < best) { best = d; to = first; }
  }
  if (to < 0) return; const dx = X(to) - h.x, dy = Y(to) - h.y, d = Math.hypot(dx, dy) || 1; inp.x = dx / d; inp.y = dy / d;
}
// Решето: --sieve runs on in zigzags while the sieve hangs over somebody and there are swings left
function sieveSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.rsh), P = w && w.rsh.find(P => P.st === 'hold' && P.own < w.st.wag);
  if (!P || h.fly || !(Math.hypot(inp.x, inp.y) > 0.1)) { s.rshZig = null; return; }
  const Z = s.rshZig || (s.rshZig = { t: s.t, a: Math.atan2(inp.y, inp.x), k: 1 });
  if (s.t - Z.t > 0.2) { Z.t = s.t; Z.k = -Z.k; Z.a = Math.atan2(inp.y, inp.x); }
  inp.x = Math.cos(Z.a + Z.k * 0.65); inp.y = Math.sin(Z.a + Z.k * 0.65);
}
// Скалка: --skalka runs, no more than 60 degrees off the way it would, so that the pin on its way home rolls over most foes, and most stand beyond him
function skalkaSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.skl), P = w && w.skl.find(P => P.st === 'turn' || P.st === 'back');
  if (!P || h.fly || !(Math.hypot(inp.x, inp.y) > 0.1) || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 60)) return;
  const V = 58 * s.stats.speed, T = Math.min(1.5, Math.hypot(P.x - h.x, P.y - h.y) / Math.max(30, w.st.speed - V * 0.5)), a0 = Math.atan2(inp.y, inp.x), F = [];
  if (s.sklMind && s.t < s.sklMind.t && s.t > s.sklMind.t - 0.2) { inp.x = Math.cos(a0 + s.sklMind.g); inp.y = Math.sin(a0 + s.sklMind.g); return; }   // it makes up its mind five times a second
  for (const e of s.enemies) if (!e.dead && !e.prop && !e.under && !e.lasso && Math.hypot(e.x - h.x, e.y - h.y) < 170) F.push(e);
  let best = -1e9, bg = 0;
  for (const g of [0, 0.5, -0.5, 1, -1]) {
    const x = h.x + Math.cos(a0 + g) * V * T, y = h.y + Math.sin(a0 + g) * V * T, met = new Set(); let v = g ? 0 : 1, a = P.a;
    S.sklWay(P, x, y, w.st.speed, (px, py, b) => { a = b; const c = Math.cos(b), q = Math.sin(b); for (const e of F) if (Math.abs((e.x - px) * c + (e.y - py) * q) < 7 && Math.abs((e.y - py) * c - (e.x - px) * q) < P.half + 5) met.add(e); });
    v += met.size;
    for (const e of F) { const f = (e.x - x) * Math.cos(a) + (e.y - y) * Math.sin(a), o = Math.abs((e.y - y) * Math.cos(a) - (e.x - x) * Math.sin(a)); if (f > 0 && f < 80 && o < P.half + 3) v += 0.7; if (Math.hypot(e.x - x, e.y - y) < 14 && !(e.sklF > s.t + T)) v -= 1.2; }
    if (v > best) { best = v; bg = g; }
  }
  s.sklMind = { t: s.t + 0.2, g: bg }; inp.x = Math.cos(a0 + bg); inp.y = Math.sin(a0 + bg);
}
// Ухват: --uhvat runs at the nearest foe who fits on the fork while he carries some and there is room yet, unless he is badly hurt or a guardian is near
function uhvatSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.uhv), F = w && w.uhv;
  if (!F || F.st !== 'hold' || h.fly || F.n >= w.st.count || h.hp < h.maxHp * 0.35 || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 70)) return;
  let best = 1e9, bx = 0, by = 0;
  for (const e of s.enemies) {
    if (e.dead || e.elite || e.boss || e.prop || e.under || e.lasso) continue;
    const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d > 75) continue;
    const v = d - (x * Math.cos(F.a) + y * Math.sin(F.a)) / d * 25; if (v < best) { best = v; bx = x / d; by = y / d; }
  }
  if (best < 1e9) { inp.x = bx; inp.y = by; }
}
// Тугой лук: --bow holds the line he has taken while the way ahead is clear and no guardian is near, and turns by 60° as soon as the string is drawn to the full, to the side with fewer foes
function bowSeek(S, s, inp) {
  const h = s.hero, w = s.weapons.find(w => w.bow), B = w && w.bow;
  if (!B || h.fly || !(B.p > 0) || Math.hypot(inp.x, inp.y) < 0.05 || s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 60)) return;
  const crowd = (ux, uy) => { let n = 0; for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > -4 && f < 50 && Math.abs(y * ux - x * uy) < 9 + e.r) n += e.boss ? 8 : e.elite ? 3 : 1; } return n; };
  if (B.p < 1) { if (crowd(B.ux, B.uy) < 1) { inp.x = B.ux; inp.y = B.uy; } return; }
  const way = m => [B.ux * 0.5 - B.uy * m * 0.866, B.uy * 0.5 + B.ux * m * 0.866], a = way(1), b = way(-1), [x, y] = crowd(...a) <= crowd(...b) ? a : b;
  inp.x = x; inp.y = y;
}
// Городки: --gorodki gets behind the chalk line before the throw: away from the figure, of the ways within 60° of that the one with fewest foes on it
function gorodkiSeek(S, s, inp) {
  const h = s.hero;
  for (const w of s.weapons) {
    const F = w.figs && !w.st.home && w.figs.find(F => F.st === 'set');
    if (!F || h.fly) continue;
    const dx = h.x - F.x, dy = h.y - F.y, d = Math.hypot(dx, dy) || 1;
    if (d >= 60) return;
    let best = 1e9, bx = 0, by = 0;
    for (let i = 0; i < 16; i++) {
      const a = i / 8 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), on = (ux * dx + uy * dy) / d;
      if (on < 0.5) continue;
      let v = -on * 3;
      for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > 0 && f < 46 && Math.abs(y * ux - x * uy) < 9 + e.r) v += (e.boss ? 12 : e.elite ? 4 : 1) * (1.2 - f / 46); }
      if (v < best) { best = v; bx = ux; by = uy; }
    }
    inp.x = bx; inp.y = by; return;
  }
}
// Кубарь: --kubar runs up to a top that spins on the spot, the one that will fall soonest first, to lash it on before it falls
function kubarSeek(S, s, inp) {
  const h = s.hero, L = s.weapons.flatMap(w => w.tops || []).filter(T => T.st === 'spin' && Math.hypot(T.vx, T.vy) < 70);
  if (!L.length || h.hp < h.maxHp * 0.3) return;
  let b = null, bd = 1e9;
  for (const T of L) { if (s.enemies.some(e => e.boss && Math.hypot(e.x - T.x, e.y - T.y) < 45)) continue; const d = Math.hypot(T.x - h.x, T.y - h.y), q = d + T.sp * 12; if (d < 150 && q < bd) { bd = q; b = T; } }
  if (!b) return;
  const d = Math.hypot(b.x - h.x, b.y - h.y) || 1;
  if (d < 14) return;
  inp.x = inp.x * 0.6 + (b.x - h.x) / d; inp.y = inp.y * 0.6 + (b.y - h.y) / d;
  const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l;
}
// Чих к правде: --sneeze turns for the last quarter of a second to where the gust will reach most foes (an elite counts for three, a guardian for five)
function sneezeSeek(S, s, inp) {
  const k = s.sneeze, h = s.hero, C = S.CONFIG.omen.sneeze, G = C.cone;
  if (h.fly || k.st !== 'itch' || k.t < C.itch - 0.25) return;
  let best = 0;
  for (let i = 0; i < 24; i++) {
    const a = i / 12 * Math.PI, ux = Math.cos(a), uy = Math.sin(a); let w = 0;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1; if (d < G.len && x * ux + y * uy > d * Math.cos(G.half)) w += (e.boss ? 5 : e.elite ? 3 : 1) * (1.2 - d / G.len); }
    if (w > best) { best = w; inp.x = ux; inp.y = uy; }
  }
}
// Рубаха наизнанку: --inside. While the seams are out he runs into the crowd instead of away from it
function insideSeek(S, s, inp) {   // Рубаха наизнанку: into the thick of them while the seams are out, at the last moment as well (the dust clears the way)
  const k = s.rub, h = s.hero; if (k.st !== 'on' || h.fly || h.dashT > 0) return; const L = []; for (const e of s.enemies) { if (e.dead || e.prop || e.under || e.illusion || e.rubT > 0 || e.boss) continue; const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y); if (d < 110 && d > 1) L.push([x / d, y / d, d]); }
  if (!L.length) return; let b = 0, best = -1; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), g = Math.sin(a); let v = 0; for (const [x, y, d] of L) { const q = x * c + y * g; if (q > 0.7) v += (q - 0.7) * (130 - d); } if (v > best) { best = v; b = a; } }
  inp.x = Math.cos(b); inp.y = Math.sin(b); inp.dash = false;
}
// Любит, не любит: --daisy. He knows which word he needs, runs till it comes up and stands still
function daisyWish(s) {   // which word he needs now
  const h = s.hero; let big = 0, near = 0, far = 0; for (const e of s.enemies) { if (e.dead || e.prop || e.under || e.illusion) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (e.elite && d < 110 || e.boss && d < 120) big++; if (d < 46) near++; if (d < 84) far++; }
  return h.hp < h.maxHp * 0.5 ? 3 : big > 0 ? 5 : far >= 8 ? 4 : near >= 5 ? 1 : 5;
}
function daisySeek(S, s, inp) {   // Любит, не любит: he runs till the word he needs, and stands
  const k = s.daisy; if (k.st !== 'pick' && k.st !== 'last' || k.n < 1 || s.hero.fly || s.hero.dashT > 0) return; const w = (k.n - 1) % 6, h = s.hero;
  if (w !== daisyWish(s) || (k.n < 4 && h.hp > h.maxHp * 0.4)) return; inp.x = inp.y = 0; inp.dash = false;
}
// Летал во сне: --slumber. Asleep, he leads his dream-self to where the most of those stand who are not on the starry way yet
function slumberSeek(S, s, inp) {   // asleep: where the most of those not yet on the way stand
  const k = s.slumber, C = S.CONFIG.omen.slumber, h = s.hero; if (k.st !== 'dream') return; inp.dash = false;
  const L = [];
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.under || e.illusion || Math.abs(e.x - k.bx) > C.far[0] + 12 || Math.abs(e.y - k.by) > C.far[1] + 12) continue;
    const y = e.y + e.r * 0.6, R = C.w + e.r * 0.5; let on = false; for (let i = 0; i < k.px.length && !on; i++) on = Math.hypot(e.x - k.px[i], y - k.py[i]) < R; if (!on) L.push([e.x, y, R, e.boss ? 3 : e.elite ? 2 : 1]);
  }
  const left = Math.max(12, (C.t - k.t) * C.speed), a0 = Math.atan2(k.uy, k.ux); let best = -1e9, bx = 0, by = 0;
  for (let q = 0; q < 16; q++) {
    const a = q / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a); let v = k.v > 0.2 ? Math.cos(a - a0) * 0.6 : 0;
    for (const [x, y, R, w] of L) { const dx = x - k.x, dy = y - k.y, along = dx * ux + dy * uy, off = Math.abs(dx * uy - dy * ux); if (along > -4 && along < Math.min(left, 80) && off < R) v += w * (1 - along / 110); }
    const X = k.x + ux * 14, Y = k.y + uy * 14; if (Math.abs(X - k.bx) > C.far[0] || Math.abs(Y - k.by) > C.far[1]) v -= 3;
    if (v > best) { best = v; bx = ux; by = uy; }
  }
  inp.x = bx; inp.y = by;
}
// Орёл или решка: --eagle. He wants heads when an elite or a guardian is about, tails when the crowd is thick (and the third time running, if it is near), waits beside the coin for the right side, and steps on it then
function eagleSeek(S, s, inp) {
  const k = s.eagle, h = s.hero, C = S.CONFIG.omen.eagle; if (h.fly || h.dashT > 0 || k.st !== 'spin' && k.st !== 'drop' || h.hp < h.maxHp * 0.3) return;
  const x = k.x - h.x, y = k.y - 7 - h.y, d = Math.hypot(x, y) || 1; if (d > 130) return;
  const A = s.enemies.filter(e => !e.dead && !e.prop && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 150), B = A.filter(e => e.elite || e.boss);
  if (B.some(e => Math.hypot(e.x - h.x, e.y - h.y) < e.r + 26) || A.filter(e => Math.hypot(e.x - k.x, e.y - k.y + 7) < 20).length > 3 && h.hp < h.maxHp * 0.7) return;   // first out of harm's way
  const want = k.row === C.row - 1 ? k.last : B.length ? 0 : A.length > 9 ? 1 : 0, P = C.side + C.flip, t = Math.max(0, (d - C.r) / 58) + (k.st === 'drop' ? C.air - k.t : 0), at = (k.st === 'drop' ? 0 : k.t) + t + 0.05;   // when he would be there
  const side = (k.s0 + Math.floor(at / P) + (at % P >= C.side ? 1 : 0)) % 2, late = at > C.lie - 1.3;
  if (side === want || late) { inp.x = x / d; inp.y = y / d; return; }
  if (d < C.r + 16) { const m = d < C.r + 7 ? -0.8 : 0.1, q = Math.hypot(1, m); inp.x = (-y / d + x / d * m) / q; inp.y = (x / d + y / d * m) / q; return; }   // round it
  inp.x = x / d; inp.y = y / d;
}
// Упала вилка: --guest. While a thing hangs over the field he runs at the spot where it would strike the most, stops when its shadow is there, and goes for the honey-cake
function guestSeek(S, s, inp) {
  const k = s.guest, h = s.hero, C = S.CONFIG.omen.guest; if (h.fly || h.dashT > 0) return;
  if (k.cake && k.cake.t > 0.4 && h.hp < h.maxHp * 0.9) { const x = k.cake.x - h.x, y = k.cake.y - 5 - h.y, d = Math.hypot(x, y); if (d < 90 && d > 1) { inp.x = x / d; inp.y = y / d; } }
  if (k.st !== 'hang' || h.hp < h.maxHp * 0.3) return;
  const I = C[['fork', 'spoon', 'knife'][k.i]], A = s.enemies.filter(e => !e.dead && !e.prop && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 150), F = A.filter(e => !e.elite && !e.boss), B = A.filter(e => e.elite || e.boss); let b = null, bn = 0;
  const under = (x, y, c, n, L) => { let v = 0; for (const e of L) { let dx = e.x - x, dy = e.y + e.r * 0.6 - y; if (I.half) { const f = Math.max(-I.half, Math.min(I.half, dx * c + dy * n)); dx -= c * f; dy -= n * f; } if (Math.hypot(dx, dy) < (I.r || I.w) + e.r * 0.5) v++; } return v; };
  if (s.hazards.some(z => !z.dead && Math.hypot(z.x - h.x, z.y - h.y) < 34) || B.some(e => Math.hypot(e.x - h.x, e.y - h.y) < e.r + 26)) { if (k.t < C.hang - 1) return; }   // first out of harm's way
  const now = under(k.x, k.y, Math.cos(k.a), Math.sin(k.a), F) + under(k.x, k.y, Math.cos(k.a), Math.sin(k.a), B) * 2;
  if (now >= (k.t < 2 ? 12 : k.t < 4 ? 8 : 5) && k.t > C.ready - 0.15 || k.still > 0) { inp.x = 0; inp.y = 0; return; }   // enough of them have gathered
  for (let i = 0; i < 24; i++) {   // round him: where are the most, with no elite in the way
    const a = i / 24 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), x = h.x + c * I.ahead, y = h.y + 5 + n * I.ahead; let v = under(x, y, c, n, F) + 0.35 * F.filter(e => Math.hypot(e.x - x, e.y - y) < 60).length;
    for (const e of B) if (Math.hypot(e.x - h.x - c * 20, e.y - h.y - n * 20) < e.r + 30) v -= 6;
    if (v > bn) { bn = v; b = a; }
  }
  if (b !== null) { inp.x = Math.cos(b); inp.y = Math.sin(b); }
}
// Третьи петухи: --rooster runs into the light by the way with the fewest foes on it, stays some way within it till the third crow and there keeps clear of the elites
function roosterSeek(S, s, inp) {
  const k = s.rooster, h = s.hero;
  if (h.fly || k.st !== 'crow') return;
  const in_ = k.n ? k.to - (h.x * k.ux + (h.y + S.CONFIG.bog.foot) * k.uy) : -60;   // how far within
  let best = 1e9, bx = 0, by = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), on = -(ux * k.ux + uy * k.uy);   // 1 straight to the sun
    let w = in_ < 16 ? -on * 6 : in_ > 50 ? on * 3 : Math.abs(on) * 2;
    if (in_ < 16 && on < 0.3) continue;
    w -= (ux * h.dirX + uy * h.dirY) * 0.7;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under || (e.dwnI === k.id && !e.elite && !e.boss)) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > 0 && f < 50 && Math.abs(y * ux - x * uy) < 9 + e.r) w += (e.boss ? 12 : e.elite ? 5 : 1) * (1.2 - f / 50); }
    if (w < best) { best = w; bx = ux; by = uy; }
  }
  inp.x = bx; inp.y = by;
}
// Журавлиный клин: --crane works out where he can meet the leader's shadow and goes there, round the thickest of the crowd and any guardian
function craneSeek(S, s, inp) {
  const k = s.crane, h = s.hero, C = S.CONFIG.omen.crane, y0 = h.y + S.CONFIG.bog.foot, v = S.CONFIG.hero.speed * s.stats.speed;
  if (h.fly || k.st !== 'fly') return;
  let t = 0; while (t < 5 && Math.hypot(k.x + k.ux * C.pass.speed * t - h.x, k.y + k.uy * C.pass.speed * t - y0) > v * t + C.pass.reach * 0.7) t += 0.1;
  if (t >= 5) return;
  const dx = k.x + k.ux * C.pass.speed * t - h.x, dy = k.y + k.uy * C.pass.speed * t - y0, d = Math.hypot(dx, dy) || 1;
  let best = 1e9, bx = 0, by = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), on = (ux * dx + uy * dy) / d;
    if (on < 0.5) continue;
    let w = -on * 5;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > 0 && f < 46 && Math.abs(y * ux - x * uy) < 9 + e.r) w += (e.boss ? 12 : e.elite ? 4 : 1) * (1.2 - f / 46); }
    if (w < best) { best = w; bx = ux; by = uy; }
  }
  inp.x = bx; inp.y = by;
}
// Присядем на дорожку: --depart stops for a rest when his bundle is ready, ten foes or more are within 80 (or he is badly hurt and three are) and no guardian is near;
// then off he goes: straight away from there, of the ways within 50° the one with fewest foes on it
function departSeek(S, s, inp) {
  const k = s.depart, h = s.hero, C = S.CONFIG.omen.depart;
  if (h.fly) return;
  if (k.st === 'ready') {
    let n = 0;
    for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (e.boss && d < 110) return; if (d < 80) n++; }
    if (n >= (h.hp < h.maxHp * 0.4 ? 3 : 10)) inp.x = inp.y = 0;
    return;
  }
  if (k.st === 'sit') {
    if (!s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 40)) inp.x = inp.y = 0;
    return;
  }
  if (k.st !== 'go' || k.n >= C.posts) return;
  const load = (ux, uy) => { let v = 0; for (const e of s.enemies) { if (e.dead || e.prop || e.under) continue; const x = e.x - h.x, y = e.y - h.y, a = x * ux + y * uy; if (a > 0 && a < 70 && Math.abs(y * ux - x * uy) < 16 + e.r) v += (e.boss ? 12 : e.elite ? 4 : 1) * (1.3 - a / 70); } return v; };
  const from = Math.hypot(h.x - k.x, h.y - k.y);
  let best = 1e9, bx = inp.x, by = inp.y;
  for (let i = 0; i < 16; i++) {
    const a = i / 8 * Math.PI, ux = Math.cos(a), uy = Math.sin(a), on = from > 8 ? (ux * (h.x - k.x) + uy * (h.y - k.y)) / from : 1;
    if (on < 0.64) continue;
    const v = load(ux, uy) - on * 1.5 - (ux * h.dirX + uy * h.dirY) * 0.5;
    if (v < best) { best = v; bx = ux; by = uy; }
  }
  inp.x = bx; inp.y = by;
}
// Посуда к счастью: --china runs into the nearest foe with a stack on its head that has no foe with free hands by it
function chinaSeek(S, s, inp) {
  const h = s.hero, C = S.CONFIG.omen.china;
  if (h.hp < h.maxHp * 0.35) return;
  let b = null, bd = 85;
  for (const e of s.enemies) if (e.chinaT > 0 && e.chinaA >= C.fall && !e.dead) {
    let d = Math.hypot(e.x - h.x, e.y - h.y);
    for (const o of s.enemies) if (!o.dead && !o.prop && !(o.chinaT > 0) && !(o.dazeT > 0.3) && Math.hypot(o.x - e.x, o.y - e.y) < 16) d += 25;
    if (d < bd) { bd = d; b = e; }
  }
  if (!b) return;
  const L = s.enemies.filter(e => e.chinaT > 0 && !e.dead), hit = new Set([b]);   // how far would the ring go? if not to most of them, and there is time yet, he lets them come together
  for (const p of hit) for (const o of L) if (!hit.has(o) && Math.hypot(o.x - p.x, o.y - p.y) < C.ring) hit.add(o);
  if (hit.size < L.length * 0.8 && b.chinaT > 2.5 && s.t - s.china.last > C.run) return;
  const d = Math.hypot(b.x - h.x, b.y - h.y) || 1;
  inp.x = inp.x * 0.5 + (b.x - h.x) / d; inp.y = inp.y * 0.5 + (b.y - h.y) / d;
  const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l;
}
// Радуга: --iris runs at the middle of the way under the bow while it stands and he has not been, if that is near
function irisSeek(S, s, inp) {
  const k = s.iris, h = s.hero;
  if (k.st === 'rest' || k.passed) return;
  let bx = 0, by = 0, bd = 1e9;
  for (let i = 3; i <= 8; i++) { const x = k.ax + (k.bx - k.ax) * i / 10, y = k.ay + (k.by - k.ay) * i / 10, d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; bx = x; by = y; } }
  if (bd > 75) return;
  if (bd < 4) { const dx = k.bx - k.ax, dy = k.by - k.ay, l = Math.hypot(dx, dy), m = k.side; inp.x = dy / l * m; inp.y = -dx / l * m; return; }   // on it: straight across
  const m = 1.3; inp.x += (bx - h.x) / bd * m; inp.y += (by - h.y) / bd * m;
  const l = Math.hypot(inp.x, inp.y) || 1; inp.x /= l; inp.y /= l;
}
// Просыпанная соль: --salt runs at the nearest free-for-all, if it is near and he may kick it, so as to send it on
function saltSeek(S, s, inp) {
  const h = s.hero;
  let b = null, bd = 95;
  for (const P of s.piles) { const d = Math.hypot(P.x - h.x, P.y - h.y); if (P.st === 'mill' && s.t >= P.boot && P.life - P.t > 1 && d < bd) { bd = d; b = P; } }
  if (b) { inp.x = (b.x - h.x) / (bd || 1); inp.y = (b.y - h.y) / (bd || 1); }
}
// Хвостатая звезда: --comet goes round the crowd so that it lies in her tail: he makes for the spot 55 this side of the middle of
// the foes within 110, against the way the tail points, blending in the flight; while foes press him close he only flees
function cometSeek(S, s, inp) {
  const k = s.comet, h = s.hero;
  if (k.whip >= 0) return;
  let near = 0, n = 0, x = 0, y = 0;
  for (const e of s.enemies) { if (e.dead || e.prop || e.sleep) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < 22) near++; if (d < 110) { n++; x += e.x; y += e.y; } }
  if (near > 2 || n < 3) return;
  const dx = x / n - k.ux * 55 - h.x, dy = y / n - k.uy * 55 - h.y, d = Math.hypot(dx, dy);
  if (d < 12) return;
  const mx = inp.x * 0.7 + dx / d, my = inp.y * 0.7 + dy / d, ml = Math.hypot(mx, my) || 1;
  inp.x = mx / ml; inp.y = my / ml;
}
function fleeInput(S, s, altars, sidestep, captives, wisps, sail, mill, geyser, keys, charm, spring, chalk, lamps, vein, caravan, shaft, leopardBlind, pendBlind, moleBlind, crowBlind, plough, bank, shade, helm, dew, dewBlind, wolfBlind, mortar, tea, drake, roll) {
  const h = s.hero;
  let fx = 0, fy = 0;
  for (const e of s.enemies) {
    if (e.sleep || e.state === 'hide' || e.state === 'sky') continue;   // a false lantern looks like any other lantern; ticks in
                                                           // the grass are not seen, a vulture in the sky is no threat
    if (!leopardBlind && S.ENEMIES[e.type].prowl && !e.state) continue;   // a snow leopard slinking round keeps off: watch for the crouch instead
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) + 1;
    if (!wolfBlind && d > 26 && (S.ENEMIES[e.type].howl || e.den && !e.state)) continue;   // the grey she-wolf keeps off, and so do her wolves while they circle
    if (d < 80) { fx += dx / d / d; fy += dy / d / d; }
  }
  let gx = 0, gy = 0, gd = 1e9;
  for (const g of s.gems) {
    const d = Math.hypot(g.x - h.x, g.y - h.y);
    if (d < gd) { gd = d; gx = (g.x - h.x) / d; gy = (g.y - h.y) / d; }
  }
  fx = fx * 40 + gx * 0.6; fy = fy * 40 + gy * 0.6;
  for (const e of s.enemies) {                              // step out of a guardian's slam circle while it winds up
    const sl = S.ENEMIES[e.type].slam;
    if (!sl || e.state !== 'slam') continue;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (d < sl.r + 12) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const e of s.enemies) {                              // and out past a convict's ring while his ball whirls (or winds up)
    const K = S.ENEMIES[e.type].chainBall;
    if (!K || (e.state !== 'wind' && e.state !== 'whirl')) continue;
    const dx = h.x - e.x, dy = (h.y - e.y) / K.sq, d = Math.hypot(dx, dy) || 1;
    if (d > K.R - K.ball - h.r - 4 && d < K.R + K.ball + h.r + 8) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const z of s.hazards) {                              // and out of a Солнцелов's spot of sunlight (it creeps slower than him)
    if (z.dead || z.kind !== 'sun' || z.out >= 0) continue;
    const sq = S.ENEMIES[z.by].lens.sq, dx = h.x - z.x, dy = (h.y + S.CONFIG.bog.foot - z.y) / sq, d = Math.hypot(dx, dy) || 1;
    if (d < z.r + 14) { fx += dx / d * 5; fy += dy / d * 5 * sq; }
  }
  for (const e of s.enemies) {                              // and out of the fan a Горнодув is about to sweep (or sweeping): straight away from him
    const J = S.ENEMIES[e.type].jet;
    if (!J || (e.state !== 'pump' && e.state !== 'blow')) continue;
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
    let da = Math.atan2(dy, dx) - e.jetA; while (da > Math.PI) da -= Math.PI * 2; while (da <= -Math.PI) da += Math.PI * 2;
    if (d < J.len + h.r + 8 && Math.abs(da) < J.arc / 2 + (h.r + 6) / d) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const e of s.enemies) {                              // and sideways off a Водомерка's line (ahead of it, or behind it, where it sprays)
    const K = S.ENEMIES[e.type].skate;
    if (!K || e.dead || e.sdx === undefined) continue;
    const dx = h.x - e.x, dy = h.y - e.y;
    if (Math.hypot(dx, dy) > 96) continue;
    const off = dx * -e.sdy + dy * e.sdx;   // how far off its line, and to which side
    if (Math.abs(off) < 16) { const sg = off < 0 ? -1 : 1; fx += -e.sdy * sg * 5; fy += e.sdx * sg * 5; }
  }
  for (const z of s.hazards) {                              // and out from under a guardian's boulder in flight
    if (z.dead || z.kind !== 'boulder') continue;
    const dx = h.x - z.x, dy = h.y + S.CONFIG.bog.foot - z.y, d = Math.hypot(dx, dy) || 1;
    if (d < z.r + 10) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const z of s.hazards) {                              // and out from under a squirrel's cone, and the spot it will bounce to
    if (z.dead || z.kind !== 'cone') continue;
    const L = S.ENEMIES[z.by].lob;
    for (const [px, py, r] of z.hop ? [[z.x, z.y, z.r]] : [[z.x, z.y, z.r], [z.x + z.ux * L.hop, z.y + z.uy * L.hop, L.r2]]) {
      const dx = h.x - px, dy = h.y + S.CONFIG.bog.foot - py, d = Math.hypot(dx, dy) || 1;
      if (d < r + 10) { fx += dx / d * 5; fy += dy / d * 5; }
    }
  }
  for (const c of s.gas || []) {                            // and out of a lit cloud of Гремучий газ before it bursts
    if (!c.lit) continue;
    const q = S.CONFIG.gas.squash, dx = h.x - c.x, dy = (h.y + S.CONFIG.bog.foot - c.y) / q, d = Math.hypot(dx, dy) || 1;
    if (d < c.r * S.CONFIG.gas.reach + 10) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const z of s.hazards) {                              // step out of a charge's ring before it goes off (Пороховая ночь);
    if (z.dead || z.kind !== 'powder') continue;            // keep off a goblin's smouldering charge
    const dx = h.x - z.x, dy = h.y - z.y, d = Math.hypot(dx, dy) || 1, R = z.sap && !z.lit ? z.trip + 6 : z.r + 10;
    if (d < R) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const e of s.enemies) {                              // step off the Dusk Lord's lane while he aims a rush
    if (e.state !== 'aim' || !S.ENEMIES[e.type].lord) continue;
    const px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (along > -10 && along < S.ENEMIES[e.type].lord.rush.len + 10 && Math.abs(side) < e.r + h.r + 6) {
      const sg = side >= 0 ? 1 : -1; fx += -e.cdy * sg * 6; fy += e.cdx * sg * 6;
    }
  }
  for (const e of s.enemies) {                              // step off a yeti's lane just before he lets the ball go
    if (e.state !== 'heave') continue;
    const Rl = S.ENEMIES[e.type].roll, px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (e.stateT < 0.5 && along > 0 && along < Rl.speed * 1.2 && Math.abs(side) < Rl.r[1] + h.r + 4) { const sg = side >= 0 ? 1 : -1; fx += -e.cdy * sg * 4; fy += e.cdx * sg * 4; }
  }
  for (const e of s.enemies) {                              // and sideways off a snow leopard's lane while it crouches
    if (e.state !== 'crouch' || leopardBlind) continue;
    const P = S.ENEMIES[e.type].prowl, px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (P && along > -6 && along < e.leapL + 10 && Math.abs(side) < e.r + h.r + 8) { const sg = side >= 0 ? 1 : -1; fx += -e.cdy * sg * 6; fy += e.cdx * sg * 6; }
  }
  for (const L of s.enemies) {                              // and out through a gap in the ring once the pack crouches (Седая волчица)
    if (L.dead || wolfBlind || !(L.howlSet && L.stateT <= S.ENEMIES[L.type].howl.fix || L.rushT > 0)) continue;
    const K = S.ENEMIES[L.type].howl, pk = s.enemies.filter(o => !o.dead && o.den === L.id && (o.state === 'ringset' || o.state === 'ringrush'));
    if (!pk.length) continue;
    const go = (L.rushT > 0 ? L.rushT : L.stateT + K.fly) * S.CONFIG.hero.speed * (s.stats.speed || 1), fl = Math.hypot(fx, fy) || 1;
    let best = -1e9, bx = 0, by = 0;
    for (let i = 0; i < 24; i++) {
      const ux = Math.cos(i / 12 * Math.PI), uy = Math.sin(i / 12 * Math.PI);
      let near = 20;
      for (const o of pk) for (const q of [0.7, 0.85, 1]) {   // how close each wolf's line runs to his way out
        const px = h.x + ux * go * q - o.x, py = h.y + uy * go * q - o.y, wx = L.howlX - o.x, wy = L.howlY - o.y, wl = Math.hypot(wx, wy) || 1;
        const al = Math.max(wl * (1 - K.land), Math.min(wl + 12, (px * wx + py * wy) / wl));   // (in the air they pass over him)
        near = Math.min(near, Math.hypot(px - wx / wl * al, py - wy / wl * al));
      }
      const sc = near + 5 * (ux * fx + uy * fy) / fl;
      if (sc > best) { best = sc; bx = ux; by = uy; }
    }
    fx += bx * 8; fy += by * 8;
  }
  for (const e of s.enemies) {                              // and off an angler's line just before he casts
    if (e.state !== 'lure' || e.stateT > 0.45) continue;
    const K = S.ENEMIES[e.type].hook, px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (along > 0 && along < K.len + 6 && Math.abs(side) < K.r + h.r + 4) { const sg = side >= 0 ? 1 : -1; fx += -e.cdy * sg * 4; fy += e.cdx * sg * 4; }
  }
  for (const e of s.enemies) {                              // and sideways off a crossbowman's line once he holds his aim
    if (e.dead || e.state !== 'sight' || !e.aimLock) continue;
    const P = S.ENEMIES[e.type].siege, ux = Math.cos(e.aimA), uy = Math.sin(e.aimA), px = h.x - e.x, py = h.y - e.y, along = px * ux + py * uy, side = py * ux - px * uy;
    if (P && along > 0 && along < P.len + 6 && Math.abs(side) < P.w + h.r + 8) { const sg = side >= 0 ? 1 : -1; fx += -uy * sg * 6; fy += ux * sg * 6; }
  }
  for (const z of s.hazards) {                             // and off a crossbow quarrel's line while it flies
    if (z.dead || z.kind !== 'quarrel' || z.struck) continue;
    const vl = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / vl, uy = z.vy / vl, px = h.x - z.x, py = h.y - z.y;
    const along = px * ux + py * uy, side = py * ux - px * uy;
    if (along > -z.r - 6 && along < vl * (z.life - z.t) + 6 && Math.abs(side) < z.r + h.r + 8) { const sg = side >= 0 ? 1 : -1; fx += -uy * sg * 6; fy += ux * sg * 6; }
  }
  for (const z of s.hazards) {                             // and off a snowball's path when it is about a second away
    if (z.kind !== 'snowball') continue;
    const vl = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / vl, uy = z.vy / vl, px = h.x - z.x, py = h.y - z.y;
    const along = px * ux + py * uy, side = py * ux - px * uy;
    if (along > -z.r && along < vl * Math.min(1.2, z.life - z.t) && Math.abs(side) < z.r + h.r + 6) { const sg = side >= 0 ? 1 : -1; fx += -uy * sg * 4; fy += ux * sg * 4; }
  }
  if (sidestep) for (const z of s.hazards) {                // --sidestep: and off a shaman's orb, an imp's fire or an arrow
    if (z.kind || z.dead) continue;                         // about to land (they fly to where the hero stood)
    const vl = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / vl, uy = z.vy / vl, px = h.x - z.x, py = h.y - z.y;
    const along = px * ux + py * uy, side = py * ux - px * uy;
    if (along > -z.r && along < vl * 0.8 && Math.abs(side) < z.r + h.r + 4) { const sg = side >= 0 ? 1 : -1; fx += -uy * sg * 4; fy += ux * sg * 4; }
  }
  for (const z of s.hazards) {                             // or a hook in flight
    if (z.kind !== 'hook' || z.mode !== 'out') continue;
    const vl = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / vl, uy = z.vy / vl, px = h.x - z.x, py = h.y - z.y;
    const along = px * ux + py * uy, side = py * ux - px * uy;
    if (along > -z.r && along < vl * 0.5 && Math.abs(side) < z.r + h.r + 4) { const sg = side >= 0 ? 1 : -1; fx += -uy * sg * 4; fy += ux * sg * 4; }
  }
  for (const e of s.enemies) {                              // and sideways out of a sentry's lantern light once it falls on it
    if (e.dead || !(e.eye > 0) || !S.ENEMIES[e.type].watch) continue;
    const px = h.x - e.x, py = h.y - e.y, sg = py * e.cdx - px * e.cdy >= 0 ? 1 : -1;
    fx += -e.cdy * sg * 5; fy += e.cdx * sg * 5;
  }
  for (const e of s.enemies) {                              // and out of a singing statue head's circle (or out of reach as it wakes)
    if (e.dead || (e.state !== 'wake' && e.state !== 'sing') || !S.ENEMIES[e.type].song) continue;
    const F = S.ENEMIES[e.type].song, px = h.x - e.x, py = h.y - e.y, d = Math.hypot(px, py) || 1;
    if (d < F.len + 12) { fx += px / d * 6; fy += py / d * 6; }
  }
  for (const e of s.enemies) {                              // and off a vulture's lane just before it dives
    if (e.state !== 'aim' || !S.ENEMIES[e.type].dive || e.stateT > 0.45) continue;
    const px = h.x - e.x, py = h.y - e.y, along = px * e.cdx + py * e.cdy, side = py * e.cdx - px * e.cdy;
    if (along > -6 && along < e.diveLen + 6 && Math.abs(side) < e.r + h.r + 6) { const sg = side >= 0 ? 1 : -1; fx += -e.cdy * sg * 5; fy += e.cdx * sg * 5; }
  }
  for (const e of s.enemies) {                              // and out of a scorpion's mark on the sand once it is about to strike
    if (e.state !== 'sting' || e.stateT > 0.4) continue;
    const K = S.ENEMIES[e.type].sting, dx = h.x - e.stx, dy = h.y - e.sty, d = Math.hypot(dx, dy) || 1;
    if (d < K.r + h.r + 6) { fx += dx / d * 5; fy += dy / d * 5; }
  }
  for (const z of s.hazards) {                             // step out of a Корнехват's ring of root tips before they shoot up
    if (z.kind !== 'roots' || z.sprung) continue;
    const dx = h.x - z.x, dy = h.y + S.CONFIG.bog.foot - z.y, d = Math.hypot(dx, dy) || 1;
    if (d < z.r + 8) { fx += dx / d * 4; fy += dy / d * 4; }
  }
  for (const m of s.mounds || []) {                        // go round a beaver's dam: off the log, towards the dam's nearer end
    if (!m.dam) continue;
    const n = S.ENEMIES.beaver.dam.n, q = S.CONFIG.cavein.squash, dx = h.x - m.x, dy = (h.y + S.CONFIG.bog.foot - m.y) / q, d = Math.hypot(dx, dy) || 1;
    if (d > m.r + h.r + 12) continue;
    const end = m.i < (n - 1) / 2 ? -1 : 1;
    fx += dx / d * 3 + m.ax * end * 4; fy += dy / d * q * 3 + m.ay * end * 4;
  }
  if (s.cave) {                                            // run out from under a cracking roof
    const c = s.cave, q = S.CONFIG.cavein.squash, dx = h.x - c.x, dy = (h.y + S.CONFIG.bog.foot - c.y) / q, d = Math.hypot(dx, dy) || 1;
    if (d < c.r + 10) { fx += dx / d * 8; fy += dy / d * q * 8; }
  }
  if (s.sundew && !s.sundew.end && !dewBlind) {            // step back from a sundew while he is the nearest to it
    const C = S.CONFIG.sundew, k = s.sundew, dx = h.x - k.x, dy = (h.y + S.CONFIG.bog.foot - k.y) / C.squash, d = Math.hypot(dx, dy) || 1;
    if (d < C.reach + 4 && (k.prey === -1 || d < 16)) { fx += dx / d * 5; fy += dy / d * C.squash * 5; }
  }
  if (s.funnel) {                                          // keep off a singing funnel's middle, and lean out against its pull
    const C = S.CONFIG.funnel, f = s.funnel, dx = h.x - f.x, dy = h.y + S.CONFIG.bog.foot - f.y, d = Math.hypot(dx, dy) || 1;
    const w = f.t < C.warn ? (d < C.core * 3 ? 4 : 0) : (d < C.r ? 2 + 6 * (1 - d / C.r) : 0);
    fx += dx / d * w; fy += dy / d * w;
  }
  if (s.rift && s.rift.t > S.CONFIG.rift.warn - 1.2 && s.rift.t < S.CONFIG.rift.warn + S.CONFIG.rift.open) {   // step off a crack before the lava comes up
    const pts = s.rift.pts, X = h.x, Y = h.y + S.CONFIG.bog.foot;
    let best = 1e9, nx = 0, ny = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1;
      const k = Math.max(0, Math.min(1, ((X - ax) * vx + (Y - ay) * vy) / L)), qx = ax + vx * k, qy = ay + vy * k, d = Math.hypot(X - qx, Y - qy);
      if (d < best) { best = d; const l = Math.sqrt(L); nx = d > 0.5 ? (X - qx) / d : -vy / l; ny = d > 0.5 ? (Y - qy) / d : vx / l; }
    }
    if (best < S.CONFIG.rift.w + 12) { fx += nx * 7; fy += ny * 7; }
  }
  if (s.thunder) {                                        // Сухая гроза: keep off burning grass and the cells about to catch, and off a bolt's mark
    const T = S.CONFIG.thunder, st = s.thunder, X = h.x, Y = h.y + S.CONFIG.bog.foot, ci = Math.floor(X / T.cell), cj = Math.floor(Y / T.cell);
    for (let di = -3; di <= 3; di++) for (let dj = -3; dj <= 3; dj++) {
      const c = st.cells[(ci + di) + ',' + (cj + dj)];
      if (!c) continue;
      const age = st.t - c.at;
      if (age >= T.burn || age < -0.6) continue;           // ash is safe; a cell far from catching is no threat yet
      const dx = X - (c.i + 0.5) * T.cell, dy = Y - (c.j + 0.5) * T.cell, d = Math.hypot(dx, dy) || 1, w = 3 / Math.max(0.5, d / T.cell);
      fx += dx / d * w; fy += dy / d * w;
    }
    for (const B of st.bolts) if (!B.hit) { const dx = X - B.x, dy = Y - B.y, d = Math.hypot(dx, dy) || 1; if (d < T.boltR + 10) { fx += dx / d * 5; fy += dy / d * 5; } }
  }
  for (const z of s.hazards) {                             // step out of a falling stone's mark
    if (z.kind !== 'meteor') continue;
    const dx = h.x - z.x, dy = h.y + S.CONFIG.bog.foot - z.y, d = Math.hypot(dx, dy) || 1;
    if (d < z.r + 8) { fx += dx / d * 4; fy += dy / d * 4; }
  }
  if (s.pend && !pendBlind) {                              // Маятник: keep off its line while the blade is near on it (cross when it is at the far end)
    const C = S.CONFIG.pendulum, p = s.pend, X = h.x - p.x, Y = h.y + S.CONFIG.bog.foot - p.y, along = X * p.ux + Y * p.uy, side = Y * p.ux - X * p.uy;
    const th = 2 * Math.PI * Math.max(0, p.t - C.warn) / C.period, b = C.amp * Math.cos(th);
    if (p.t > C.warn - 0.6 && p.t < C.warn + C.life && Math.abs(along) < C.amp + C.r + 6 && Math.abs(side) < C.r + h.r + 14 && Math.abs(b - along) < 34) {
      const sg = side >= 0 ? 1 : -1; fx += -p.uy * sg * 8; fy += p.ux * sg * 8;
    }
  }
  if (s.herd) {                                            // step off the stags' lane
    const H = S.CONFIG.herd, dy = h.y - s.herd.y;
    if (Math.abs(dy) < H.half + h.r + 6) fy += (dy >= 0 ? 1 : -1) * 6;
  }
  if (s.boss && S.ENEMIES[s.boss.type].final) {           // stay in range of the final boss
    const bx = s.boss.x - h.x, by = s.boss.y - h.y, bd = Math.hypot(bx, by) || 1;
    const k = bd > 45 ? 1.2 : bd < 30 ? -0.6 : 0;
    fx += bx / bd * k; fy += by / bd * k;
  }
  if (s.closeR > 0) {                                     // «Тесный круг»: stay inside the ring and the next one
    const N = S.closeRing(s.t).next, r = N ? Math.min(s.closeR, N.r) : s.closeR;
    const dx = h.x - s.closeX, dy = h.y - s.closeY, d = Math.hypot(dx, dy) || 1;
    if (d > r - 40) { const w = d > s.closeR ? 40 : Math.min(10, (d - (r - 40)) / 20); fx -= dx / d * w; fy -= dy / d * w; }   // caught out: back in first
  }
  const l = Math.hypot(fx, fy);
  let creep = 1;
  if (!moleBlind) {   // Слепыш: one running at him from close by and no other foe at hand: stand still till it loses him (his
                      // weapons work on it meanwhile); one listening or sniffing within earshot: creep off, the stick just
                      // far enough out that it can't hear him (pace × range < distance), never below the quietest step
    let run = false, quiet = 1, other = false;
    for (const e of s.enemies) {
      if (e.dead || e.sleep || e.state === 'hide' || e.state === 'sky') continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y), H = S.ENEMIES[e.type].hear;
      if (H) { if (e.state === 'run' && d < 90) run = true; else if (e.state === 'listen' || e.state === 'sniff') quiet = Math.min(quiet, Math.max(H.hush, (d - 6) / H.r)); }
      else if (d < 26) other = true;
    }
    if (run && !other) return { x: 0, y: 0 };
    if (!other) creep = quiet;
  }
  const out = l > 0.001 ? { x: fx / l * creep, y: fy / l * creep } : { x: Math.cos(s.t * 0.3) * creep, y: Math.sin(s.t * 0.3) * creep };
  if (!crowBlind) {   // Пугало: the nearest one hopping at him within 40 that this way would leave at his back: go sideways to it
                      // instead (just off square, a little away), so it stays in sight and stands
    let c = null, cd = 40;
    for (const e of s.enemies) {
      if (e.dead || !S.ENEMIES[e.type].gaze || e.state !== 'hop') continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < cd) { cd = d; c = e; }
    }
    const ol = Math.hypot(out.x, out.y);
    if (c && ol > 0.01) {
      const vx = (c.x - h.x) / (cd || 1), vy = (c.y - h.y) / (cd || 1), G = S.ENEMIES[c.type].gaze;
      if ((out.x * vx + out.y * vy) / ol <= G.cos + 0.1) {
        let px = -vy, py = vx;
        if (px * out.x + py * out.y < 0) { px = -px; py = -py; }
        const mx = px - vx * 0.15, my = py - vy * 0.15, ml = Math.hypot(mx, my);
        out.x = mx / ml * ol; out.y = my / ml * ol;
      }
    }
  }
  if (wisps && s.wisps && !s.wisps.end && !s.wisps.flare) {   // --wisps: head for the marsh light (still shying from enemies)
    const p = s.wisps.pts[s.wisps.k], dx = p.x - h.x, dy = p.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);
    if (d < 3) return { x: 0, y: 0 };
    const mx = out.x * 0.8 + dx / d, my = out.y * 0.8 + dy / d, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  if (chalk && s.chalk && s.chalk.t > 0.4 && !s.enemies.some(e => e.boss && !e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 90)) {   // --chalk: stand in the
    const c = s.chalk, dx = c.x - h.x, dy = c.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);   // chalk circle while it holds (not with a guardian near: it steps over)
    if (d < 4) return { x: 0, y: 0 };
    if (d < 90) return { x: dx / d, y: dy / d };
  }
  if (lamps) {   // --lamps: goes for a lantern (or a find lying about) within 110, still shying from enemies
    let best = null, bd = 110;
    for (const p of s.props) if (!p.dead) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
    for (const p of s.pickups) if (p.kind !== 'coin' && p.kind !== 'chest') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
    if (best) {
      const dx = best.x - h.x, dy = best.y - h.y, mx = out.x * 0.6 + dx / bd, my = out.y * 0.6 + dy / bd, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (helm && s.helms.length) {   // --helm: runs into a fallen knight's helmet lying near (still shying from enemies)
    let best = null, bd = 80;
    for (const m of s.helms) if (m.st === 'lie') { const d = Math.hypot(m.x - h.x, m.y - h.y - S.CONFIG.bog.foot) || 0.01; if (d < bd && d / 60 < S.CONFIG.helm.gather - m.t) { bd = d; best = m; } }
    if (best) {
      const dx = best.x - h.x, dy = best.y - h.y - S.CONFIG.bog.foot, mx = out.x * 0.7 + dx / bd, my = out.y * 0.7 + dy / bd, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (mortar && h.fly && h.fly.mortar) {   // --mortar: aloft, he makes for the thick of the crowd within reach and comes down on it
    const live = s.enemies.filter(e => !e.dead && !e.prop && !e.under && Math.hypot(e.x - h.x, e.y - h.y) < 150), st = Math.max(1, Math.floor(live.length / 40));
    let best = null, bn = 0;
    for (let i = 0; i < live.length; i += st) {
      let n = -Math.hypot(live[i].x - h.x, live[i].y - h.y) * 0.05;
      for (const o of live) if (Math.hypot(o.x - live[i].x, o.y - live[i].y) < S.CONFIG.props.mortar.r * 0.8) n++;
      if (!best || n > bn) { bn = n; best = live[i]; }
    }
    if (!best) return { x: 0, y: 0 };
    const dx = best.x - h.x, dy = best.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy);
    return d < 6 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
  }
  if (mortar) {   // …and goes for a mortar in sight (still shying from enemies)
    let best = null, bd = 120;
    for (const p of s.pickups) if (p.kind === 'mortar') { const d = Math.hypot(p.x - h.x, p.y - h.y) || 0.01; if (d < bd) { bd = d; best = p; } }
    if (best) {
      const dx = best.x - h.x, dy = best.y - h.y, mx = out.x * 0.6 + dx / bd, my = out.y * 0.6 + dy / bd, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (chalk && !s.chalk) {   // …and goes for a piece of chalk in sight (still shying from enemies)
    let best = null, bd = 120;
    for (const p of s.pickups) if (p.kind === 'chalk') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
    if (best) {
      const dx = best.x - h.x, dy = best.y - h.y, mx = out.x * 0.6 + dx / bd, my = out.y * 0.6 + dy / bd, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (shaft && s.shaft && !s.shaft.end && !s.shaft.ride && s.shaft.t >= S.CONFIG.shaft.rise && s.shaft.cd <= 0) {   // --shaft: hemmed in? dive into the nearer mouth if the far one is clearer
    const m = s.shaft, foot = S.CONFIG.bog.foot, da = Math.hypot(m.ax - h.x, m.ay - h.y - foot), db = Math.hypot(m.bx - h.x, m.by - h.y - foot);
    const [tx, ty, ox, oy, d] = da <= db ? [m.ax, m.ay, m.bx, m.by, da] : [m.bx, m.by, m.ax, m.ay, db];
    let here = 0, there = 0;
    for (const e of s.enemies) if (!e.dead && !e.prop && !e.sleep) { if (Math.hypot(e.x - h.x, e.y - h.y) < 40) here++; if (Math.hypot(e.x - ox, e.y - oy + foot) < 40) there++; }
    if (d < 90 && here >= 4 && there < here) {
      const dx = tx - h.x, dy = ty - h.y - foot, mx = out.x * 0.4 + dx / d, my = out.y * 0.4 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (roll && s.sman && (s.sman.st === 'ball' && s.sman.t > S.CONFIG.snowman.rise || s.sman.st === 'man' || s.sman.st === 'up')) {   // --roll: up to the ball if few foes stand there; at it he goes his own way, leaning on the ball; later he keeps within the snowman's reach
    const k = s.sman, dx = k.x - h.x, dy = k.y - h.y - S.CONFIG.bog.foot, d = Math.hypot(dx, dy) || 1;
    let n = 0, w = 0; for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - k.x, e.y - k.y) < 30) n++;
    if (k.st !== 'ball') w = d > 60 && d < 200 ? 0.45 : 0; else if (k.push) w = 0.7; else if (d < 130 && n <= 4) w = 1;
    if (w > 0) { const mx = out.x * 0.7 + dx / d * w, my = out.y * 0.7 + dy / d * w, ml = Math.hypot(mx, my) || 1; return { x: mx / ml, y: my / ml }; }
  }
  if (drake && s.drake && (s.drake.st === 'held' || (s.drake.st === 'egg' && s.drake.t >= S.CONFIG.drake.rise))) {   // --drake: goes for the egg if few foes stand there; with it, up to the nearest lava or burning ground
    const k = s.drake, foot = S.CONFIG.bog.foot, crowdAt = (x, y, r) => { let n = 0; for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - x, e.y - y) < r) n++; return n; };
    let to = null, w = 1;
    if (k.st === 'egg') { if (Math.hypot(k.x - h.x, k.y - h.y - foot) < 130 && crowdAt(k.x, k.y, 30) <= 4) to = { x: k.x, y: k.y - foot }; }
    else { let bd = 110; for (const [x, y] of S.lavaPools(s, h.x, h.y + foot, 110)) { const d = Math.hypot(x - h.x, y - foot - h.y) - 6; if (d < bd && d > 12 && crowdAt(x, y, 34) <= 3) { bd = d; to = { x, y: y - foot }; } } for (const z of s.hazards) if (z.kind === 'ember' && !z.dead) { const d = Math.hypot(z.x - h.x, z.y - h.y) - z.r; if (d < bd && d > 12 && crowdAt(z.x, z.y, 30) <= 3) { bd = d; to = z; } } w = 0.6; }
    if (to) { const dx = to.x - h.x, dy = to.y - h.y, d = Math.hypot(dx, dy) || 1, mx = out.x * 0.6 + dx / d * w, my = out.y * 0.6 + dy / d * w, ml = Math.hypot(mx, my) || 1; return { x: mx / ml, y: my / ml }; }
  }
  if (tea && s.samovar && s.samovar.st !== 'gone' && s.samovar.t >= S.CONFIG.samovar.rise) {   // --tea: the nearest cone with few foes about it; at the boil he keeps by the samovar, then drinks
    const k = s.samovar, foot = S.CONFIG.bog.foot, crowdAt = (x, y, r) => { let n = 0; for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - x, e.y - y) < r) n++; return n; };
    let to = null, w = 1;
    if (k.st === 'cold') { let bd = 110; for (const c of k.cones) if (c.ft < 0) { const d = Math.hypot(c.x - h.x, c.y - h.y - foot); if (d < bd && crowdAt(c.x, c.y, 30) <= 3) { bd = d; to = c; } } }
    else if (Math.hypot(k.x - h.x, k.y - h.y - foot) > (k.st === 'tea' ? 1 : 16) && (k.st !== 'tea' || crowdAt(k.x, k.y, 30) <= 4)) { to = k; w = k.st === 'tea' ? 1 : 0.8; }
    if (to) {
      const dx = to.x - h.x, dy = to.y - h.y - foot, d = Math.hypot(dx, dy) || 1, mx = out.x * 0.6 + dx / d * w, my = out.y * 0.6 + dy / d * w, ml = Math.hypot(mx, my) || 1;
      if (d < 120) return { x: mx / ml, y: my / ml };
    }
  }
  if (vein && s.vein && !s.vein.dead && s.vein.t >= S.CONFIG.vein.rise) {   // --vein: a crystal vein up and the crowd thin round it? go and dig
    const v = s.vein, foot = S.CONFIG.bog.foot, dx = v.x - h.x, dy = v.y - (h.y + foot), d = Math.hypot(dx, dy);
    let crowd = 0, near = 1e9;
    for (const e of s.enemies) if (!e.dead && !e.prop) { if (Math.hypot(e.x - v.x, e.y - v.y) < 40) crowd++; near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y)); }
    if (d < 110 && crowd <= 3) {
      if (v.digging) return near > 18 ? { x: 0, y: 0 } : out;   // at it: dig while no foe is close
      const mx = out.x * 0.6 + dx / d, my = out.y * 0.6 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (caravan && s.caravan && !s.caravan.end) {   // --caravan: a laden camel near? walk into it from this side of the lane while no foe is close
    const v = s.caravan, foot = S.CONFIG.bog.foot, side = h.y + foot < v.y ? -1 : 1;
    let c = null, cd = 1e9;
    for (const o of v.camels) { const d = Math.hypot(o.x - h.x, v.y - (h.y + foot)); if (o.packs > 0 && d < cd) { cd = d; c = o; } }
    let near = 1e9, crowd = 0;   // as a careful player: only while the lane by that camel is thin and the hero not badly hurt
    const tx = c ? c.x + v.dir * 2 : 0, ty = v.y + side * 5;
    for (const e of s.enemies) if (!e.dead && !e.prop) { near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y)); if (Math.hypot(e.x - tx, e.y - ty) < 40) crowd++; }
    if (c && cd < 120 && near > 16 && crowd <= 3 && h.hp > h.maxHp * 0.4) {
      const dx = tx - h.x, dy = ty - (h.y + foot), d = Math.hypot(dx, dy);
      if (d < 2.5) return { x: 0, y: 0 };
      const mx = out.x * 0.4 + dx / d, my = out.y * 0.4 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (spring && s.spring && S.springWarm(s.spring) > 0.3 && s.spring.left > 5 && h.hp < h.maxHp * 0.55) {   // --spring: badly hurt? wade into the hot spring
    const v = s.spring, dx = v.x - h.x, dy = v.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);
    let crowd = 0;   // only while the water is clear of the crowd
    for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - v.x, e.y - v.y) < 32) crowd++;
    if (d < 100 && crowd <= 2) {
      if (d < 6) {   // in the water: stay while no foe is close, else run on through
        let near = 1e9;
        for (const e of s.enemies) if (!e.dead && !e.prop) near = Math.min(near, Math.hypot(e.x - h.x, e.y - h.y));
        return near > 22 ? { x: 0, y: 0 } : out;
      }
      const mx = out.x * 0.6 + dx / d, my = out.y * 0.6 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (geyser && s.geysers.length && !h.fly) {   // --geyser: crowded? step onto a vent that bubbles and ride it out
    const fy = h.y + S.CONFIG.bog.foot, G = S.CONFIG.geyser;
    let crowd = 0;
    for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - h.x, e.y - h.y) < 45) crowd++;
    let best = null, bd = 1e9;
    for (const v of s.geysers) {
      const P = S.geyserPhase(v), d = Math.hypot(v.x - h.x, (v.y - fy) / G.squash);
      if (P && (P.tell || P.blow) && d < 60 && d < bd) { best = v; bd = d; }
    }
    if (best && crowd >= 2) {
      if (bd < 3) return { x: 0, y: 0 };
      return { x: (best.x - h.x) / bd, y: (best.y - fy) / bd };
    }
  }
  if (mill && s.mill && Math.hypot(s.mill.vx, s.mill.vy) < 25) {   // --mill: get behind the stone and walk it into the crowd beyond
    const m = s.mill, fy = h.y + S.CONFIG.bog.foot, R = S.CONFIG.mill.r + h.r;
    let cx = 0, cy = 0, n = 0;
    for (const e of s.enemies) { if (e.dead || e.prop || e.boss || S.ENEMIES[e.type].float || S.ENEMIES[e.type].ghost || S.ENEMIES[e.type].wobble) continue; const dx = e.x - m.x, dy = e.y - m.y; if (dx * dx + dy * dy < 90 * 90) { cx += dx; cy += dy; n++; } }
    const dm = Math.hypot(m.x - h.x, m.y - fy);
    if (n >= 5 && dm < 90) {
      const ul = Math.hypot(cx, cy) || 1, ux = cx / ul, uy = cy / ul, tx = m.x - ux * (R + 3), ty = m.y - uy * (R + 3), dx = tx - h.x, dy = ty - fy, d = Math.hypot(dx, dy);
      if (d < 4) return { x: ux, y: uy };   // behind it: shove
      const sx = m.x - h.x, sy = m.y - fy, side = sx * dy - sy * dx;   // go round it, not into it from the wrong side
      let mx = dx / d, my = dy / d;
      if (dm < R + 6 && sx * mx + sy * my > 0) { mx += (side > 0 ? sy : -sy) / dm; my += (side > 0 ? -sx : sx) / dm; }
      const nx = out.x * 0.35 + mx, ny = out.y * 0.35 + my, nl = Math.hypot(nx, ny) || 1;
      return { x: nx / nl, y: ny / nl };
    }
  }
  if (bank && S.MAPS[s.mapId].banks) {   // --bank: a foe's shot flying at him within 70: veer through the nearest snowbank within 40,
    // if it lies roughly the way he flees and few foes stand by it; he never stops in it (a bank is cover, not a refuge)
    const fy = h.y + S.CONFIG.bog.foot;
    let threat = false;
    for (const z of s.hazards) {
      if (z.dead || z.kind || !(z.vx || z.vy)) continue;
      const dx = h.x - z.x, dy = h.y - z.y;
      if (dx * dx + dy * dy < 70 * 70 && dx * z.vx + dy * z.vy > 0) { threat = true; break; }
    }
    if (threat && !S.bankAt(s, h.x, fy)) {
      const B = S.CONFIG.snowbank, cx = Math.floor(h.x / B.cell), cy = Math.floor(fy / B.cell);
      let best = null, bd = 40;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const b = S.snowBank(s, cx + i, cy + j);
        if (!b) continue;
        const d = Math.hypot(b.x - h.x, b.y - fy) || 1;
        if (d - b.rx >= bd || ((b.x - h.x) * out.x + (b.y - fy) * out.y) / d < -0.1) continue;
        let near = 0;
        for (const e of s.enemies) if (!e.dead && Math.abs(e.x - b.x) < 45 && Math.abs(e.y - b.y) < 45) near++;
        if (near <= 2) { bd = d - b.rx; best = b; }
      }
      if (best) {
        const dx = best.x - h.x, dy = best.y - fy, d = Math.hypot(dx, dy) || 1;
        const mx = out.x * 0.7 + dx / d * 0.5, my = out.y * 0.7 + dy / d * 0.5, ml = Math.hypot(mx, my) || 1;
        return { x: mx / ml, y: my / ml };
      }
    }
  }
  if (dew && s.sundew && !s.sundew.end) {   // --dew: circle a sundew 14 beyond its reach, the way he is already going round, shying from the crowd
    const C = S.CONFIG.sundew, k = s.sundew, dx = h.x - k.x, dy = h.y + S.CONFIG.bog.foot - k.y, d = Math.hypot(dx, dy) || 1, R = C.reach + 14;
    if (d < 130) {
      const turn = dx * h.dirY - dy * h.dirX >= 0 ? 1 : -1, off = Math.max(-1, Math.min(1, (R - d) / 16));
      const mx = -dy / d * turn * 0.8 + dx / d * off + out.x * 0.75, my = dx / d * turn * 0.8 + dy / d * off + out.y * 0.75, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (shade && s.lshade && !s.lshade.end) {   // --shade: while the shadow is long, lean west, so it falls behind him across the chase
    const mx = out.x * 0.75 - 0.45, my = out.y * 0.75, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  if (plough && s.plough && !s.plough.end) {   // --plough: take a ghost plough when few foes are by it; held, walk round in a
    // ring 36 across (its heading turning 1.45 rad a second), shying a little from the crowd, which cuts inside after him
    const P = s.plough, foot = S.CONFIG.bog.foot;
    if (P.held) {
      if (s._plN !== P.n) { s._plN = P.n; s._plA = Math.atan2(h.dirY, h.dirX); }   // the bot's own heading, turned at a steady rate
      const a = s._plA += 1.45 / 60, mx = Math.cos(a) + out.x * 0.3, my = Math.sin(a) + out.y * 0.3, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
    let near = 0;
    for (const e of s.enemies) if (!e.dead && !e.prop && Math.hypot(e.x - P.x, e.y + foot - P.y) < 40) near++;
    if (near <= 3 && h.hp > h.maxHp * 0.4) {
      const dx = P.x - h.x, dy = P.y - (h.y + foot), d = Math.hypot(dx, dy) || 1;
      const mx = out.x * 0.5 + dx / d, my = out.y * 0.5 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (sail && s.sail && !s.sail.end) {   // --sail: walk to a beached sand yacht; aboard, steer at the nearest foe it can ram
    if (s.sail.ride) {
      let best = null, bd = 90;
      for (const e of s.enemies) { if (e.dead || e.boss || e.prop || e.ramT > s.t) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; best = e; } }
      if (best) { const dx = best.x - h.x, dy = best.y - h.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
      return out;
    }
    const dx = s.sail.x - h.x, dy = s.sail.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy) || 1;
    const mx = out.x * 0.5 + dx / d, my = out.y * 0.5 + dy / d, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  if (charm && s.charms && s.charms.length) {   // --charm: run to touch the nearest charm stone (still shying from enemies)
    let c = null, cd = 1e9;
    for (const o of s.charms) { const d = Math.hypot(o.x - h.x, o.y - (h.y + S.CONFIG.bog.foot)); if (!o.dead && d < cd) { cd = d; c = o; } }
    if (c) {
      const dx = c.x - h.x, dy = c.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy) || 1;
      const mx = out.x * 0.8 + dx / d, my = out.y * 0.8 + dy / d, ml = Math.hypot(mx, my) || 1;
      return { x: mx / ml, y: my / ml };
    }
  }
  if (keys && s.cache) {   // --keys: run for a cache a rusty key showed (still shying from enemies)
    const dx = s.cache.x - h.x, dy = s.cache.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy) || 1;
    const mx = out.x * 0.8 + dx / d, my = out.y * 0.8 + dy / d, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  if (captives && s.captive && s.captive.state === 'tied') {   // --captives: head for a tied archer (still shying from enemies) and stand by him
    const dx = s.captive.x - h.x, dy = s.captive.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);
    if (d < 3) return { x: 0, y: 0 };
    const mx = out.x * 0.8 + dx / d, my = out.y * 0.8 + dy / d, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  if (altars && s.altar && !s.vow) {   // --altars: head for a waiting altar (still shying from enemies) and stand on it
    const dx = s.altar.x - h.x, dy = s.altar.y - (h.y + S.CONFIG.bog.foot), d = Math.hypot(dx, dy);
    if (d < 3) return { x: 0, y: 0 };
    const mx = out.x * 0.8 + dx / d, my = out.y * 0.8 + dy / d, ml = Math.hypot(mx, my) || 1;
    return { x: mx / ml, y: my / ml };
  }
  return out;
}
const circleInput = s => ({ x: Math.cos(s.t * 0.25) * 0.6, y: Math.sin(s.t * 0.25) * 0.6 });

// --dash: the bot dashes on along its way when a blow is about to land (a foe about to touch it, a sting about to fall on
// it), when the crowd closes in (`crowd` foes within 30) or when two ticks cling on. Without the flag it never dashes
function wantDash(S, s, crowd = 3) {
  const h = s.hero;
  if ((s.dashCd > 0 && !(s.dashSpare > 0)) || h.dashT > 0) return false;   // (a dash in store counts: Ветер в сапогах, the herald)
  if (s.latchN >= 2) return true;   // Лесной клещ: shake them off
  if (h.iframes > 0) return false;
  let near = 0;
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.sleep || e.under || !(e.dmg > 0) || S.ENEMIES[e.type].thief) continue;
    const d = Math.hypot(h.x - e.x, h.y - e.y);
    if (d < e.r + h.r + 3) return true;
    if (d < 30 && ++near >= crowd) return true;
    if (e.state === 'sting' && e.stateT < 0.12 && Math.hypot(h.x - e.stx, h.y - e.sty) < S.ENEMIES[e.type].sting.r + h.r) return true;
  }
  return false;
}

// --dash with Перо буревестника: when the dash is ready, cut through the line with the most foes on it (at least
// `min`), as long as the spot it lands on is not in the thick of them. Returns the direction, or null
function cutDash(S, s, min = 3) {
  const h = s.hero, D = S.CONFIG.dash, F = D.feather;
  if (!(s.stats.feather > 0) || (s.dashCd > 0 && !(s.dashSpare > 0)) || h.dashT > 0) return null;
  let best = null, bestV = min - 0.5;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), ex = h.x + ux * D.dist, ey = h.y + uy * D.dist;
    let cut = 0, crowd = 0;
    for (const e of s.enemies) {
      if (e.dead || e.prop || e.sleep || e.under) continue;
      const px = e.x - h.x, py = e.y - h.y, along = px * ux + py * uy, side = Math.abs(py * ux - px * uy);
      if (along > -4 && along < D.dist + 4 && side < F.r + e.r) cut++;
      if (Math.hypot(e.x - ex, e.y - ey) < 16) crowd++;
    }
    const v = cut - crowd * 1.5;
    if (cut >= min && v > bestV) { bestV = v; best = { x: ux, y: uy }; }
  }
  return best;
}

const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) merge(a[k], b[k]); else a[k] = b[k]; };

// One job = one run. Returns a plain object.
function runJob(job) {
  const S = loadSim();
  if (job.cfg) { const { heroes, weapons, enemies, maps, omens, ...rest } = job.cfg; merge(S.CONFIG, rest); if (heroes) merge(S.HEROES, heroes); if (weapons) merge(S.WEAPONS, weapons); if (enemies) merge(S.ENEMIES, enemies); if (maps) merge(S.MAPS, maps); if (omens) for (const id of Object.keys(S.OMENS)) if (!omens.includes(id)) delete S.OMENS[id]; }   // {"heroes":{"princess":{"mods":{…}}}} tries a hero's numbers, {"weapons":{"crown":{"base":{…}}}} a weapon's, {"enemies":{"leopard":{"prowl":{…}}}} a foe's, {"maps":{"pass":{"roster":[…]}}} a map's, {"omens":["strew"]} keeps only those omens in the deck ([] none)
  const base = id => S.WEAPONS[id].from || id;
  const meta = {};   // --meta forge:2: Sanctuary levels bought before the run
  for (const m of job.meta || []) { const [id, lv] = m.split(':'); meta[id] = +lv || 1; }
  const s = S.createGame(job.seed, { hero: job.hero || 'wanderer', map: job.map || 'forest', god: !!job.god, challenges: job.chal || [], meta });
  s.view = { w: 234, h: 480 };
  if (job.ban) s.banned = job.ban.slice();   // --ban: leave these weapons / items out of the cards
  for (const g of job.give || []) {   // --give: start with these items (a weapon is raised to that level as well)
    const [id, lv] = g.split(':'), kind = S.WEAPONS[id] ? 'weapon' : 'passive';
    for (let l = kind === 'weapon' ? 1 : +lv || 1; l <= (+lv || 1); l++) S.applyUpgrade(s, { kind, id, level: l });
  }
  let pick;
  if (job.weapon) {
    const W = job.weapon, evo = S.evolutionOf(W);
    s.weapons.length = 0;
    S.applyUpgrade(s, { kind: 'weapon', id: W, level: 1 });
    const pri = [evo.needs, 'might', 'tome', 'area', 'heart', 'armor', 'haste', 'magnet', 'regen'].filter((v, i, a) => a.indexOf(v) === i);
    pick = () => {
      const w = s.weapons[0];
      if (w.level < S.WEAPONS[w.id].max) return { kind: 'weapon', id: w.id, level: w.level + 1 };
      const n = Object.keys(s.passives).filter(id => !S.PASSIVES[id].free).length;
      for (const id of pri) {
        const l = s.passives[id] || 0;
        if (l >= S.PASSIVES[id].max || (!l && n >= S.CONFIG.maxPassives)) continue;
        return { kind: 'passive', id, level: l + 1 };
      }
      return { kind: 'heal' };
    };
  } else if (job.smart) {   // --smart: of the three cards, a held weapon's evolution key first, then its levels, then damage items
    const rank = c => {
      if (c.kind === 'passive' && s.weapons.some(w => { const e = S.evolutionOf(w.id); return e && e.needs === c.id; })) return 0;
      if (c.kind === 'weapon' && c.level > 1) return 1;
      const i = ['might', 'tome', 'area', 'twin'].indexOf(c.id);
      if (c.kind === 'passive' && i >= 0) return 2 + i * 0.1;
      if (c.kind === 'weapon') return 3;
      return c.kind === 'passive' ? 4 : 5;
    };
    pick = () => S.getUpgradeChoices(s, s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3).map((c, i) => [rank(c) + i * 0.001, c]).sort((a, b) => a[0] - b[0])[0][1];
  } else {
    pick = () => S.getUpgradeChoices(s, 3)[0];
  }
  if (S.fateOn(s)) pick = () => { const o = S.getUpgradeChoices(s, s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3); s.fated++; return o[S.fateDraw(s, o)]; };   // «Жребий»: as the game deals it
  const got = {}, marks = {}, qmarks = {};   // qmarks: Поручения дня counts at 5:00 and 10:00
  const kpm = [], lowFull = [1e9];   // kills at each minute; lowest fullness in each minute («Голодный край»)
  let boonAt = null;   // Сверх предела: when the first boon card was taken
  let sworn = 0, rolls = 0, snowhits = 0, crushed = 0, casts = 0, hooked = 0, mimics = 0, rings = 0, snared = 0, stings = 0, stung = 0, cuts = 0, latched = 0, shook = 0, nests = 0, dives = 0, lit = 0, hornups = 0, hornstops = 0, crawlcuts = 0;
  for (const w of s.weapons) got[base(w.id)] = 0;
  const whyN = [];   // --why
  while (!s.over && s.t < job.tmax) {
    const inp = job.bot === 'circle' ? circleInput(s) : fleeInput(S, s, job.altars, job.sidestep, job.captives, job.wisps, job.sail, job.mill, job.geyser, job.keys, job.charm, job.spring, job.chalk, job.lamps, job.vein, job.caravan, job.shaft, job.leopardBlind, job.pendBlind, job.moleBlind, job.crowBlind, job.plough, job.bank, job.shade, job.helm, job.dew, job.dewBlind, job.wolfBlind, job.mortar, job.tea, job.drake, job.roll);
    if (job.place && s.place) placeSeek(S, s, inp);
    if (job.fork && s.fork) forkSeek(S, s, inp, job.fork);
    if (job.comet && s.comet) cometSeek(S, s, inp);
    if (job.salt && s.piles.length) saltSeek(S, s, inp);
    if (job.iris && s.iris) irisSeek(S, s, inp);
    if (job.kubar && s.kubarN) kubarSeek(S, s, inp);
    if (job.domino) dominoSeek(S, s, inp);
    if (job.gorodki && s.grdSeq) gorodkiSeek(S, s, inp);
    if (job.paper) papSeek(S, s, inp);
    if (job.pan) panSeek(S, s, inp);
    if (job.oxo) oxoSeek(S, s, inp);
    if (job.sieve) sieveSeek(S, s, inp);
    if (job.skalka) skalkaSeek(S, s, inp);
    if (job.uhvat) uhvatSeek(S, s, inp);
    if (job.bow) bowSeek(S, s, inp);
    if (job.goat && s.stats.goat) goatSeek(S, s, inp);
    if (job.bayun && s.stats.bayun) bayunSeek(S, s, inp);
    if (job.pave && s.stats.pave) paveSeek(S, s, inp);
    if (job.kolob && s.stats.kolob) kolSeek(S, s, inp);
    if (job.divo && s.stats.divo) divSeek(S, s, inp);
    if (job.scamp && s.stats.scamp) scpSeek(S, s, inp);
    if (job.leshy && s.stats.leshy) lshSeek(S, s, inp);
    if (job.crock && s.stats.crock) crkSeek(S, s, inp);
    if (job.clack && s.stats.clack) clackSeek(S, s, inp);
    if (job.comb) combSeek(S, s, inp);
    if (job.clew) clewSeek(S, s, inp);
    if (job.mitten) mittenSeek(S, s, inp);
    if (job.pyatak) pyatakSeek(S, s, inp);
    if (job.apple) appleSeek(S, s, inp);
    if (job.rod) rodSeek(S, s, inp);
    if (job.sea) seaSeek(S, s, inp);
    if (job.uzda) uzdaSeek(S, s, inp);
    if (job.zhmur) zhmurSeek(S, s, inp);
    if (job.china && s.china) chinaSeek(S, s, inp);
    if (job.sneeze && s.sneeze) sneezeSeek(S, s, inp);
    if (job.rooster && s.rooster) roosterSeek(S, s, inp);
    if (job.inside && s.rub) insideSeek(S, s, inp);
    if (job.daisy && s.daisy) daisySeek(S, s, inp);
    if (job.slumber && s.slumber) slumberSeek(S, s, inp);
    if (job.eagle && s.eagle) eagleSeek(S, s, inp);
    if (job.guest && s.guest) guestSeek(S, s, inp);
    if (job.crane && s.crane) craneSeek(S, s, inp);
    if (job.depart && s.depart) departSeek(S, s, inp);
    if (!job.snareBlind && s.traps.length) snareDodge(S, s, inp);
    if (!job.hurlBlind && s.hurlGrabs) hurlDodge(S, s, inp);
    if (!job.burrBlind && s.burrThrown) burrDodge(S, s, inp);
    if (!job.harvBlind && s.harvThrows) harvDodge(S, s, inp);
    if (!job.locBlind && s.plague) locDodge(S, s, inp);
    if (!job.castleBlind && s.castleSeen) castleDodge(S, s, inp, job.castle);
    if (!job.stoveBlind && s.stoveSeen) stoveDance(S, s, inp, job.stove);
    if (!job.lodeBlind && s.lods.length) lodeGo(S, s, inp, job.lode);
    if (!job.laceBlind && s.lacs.length) lacGo(S, s, inp, job.lace);
    if (job.hose && s.hosSeen) hosGo(S, s, inp);
    if (job.unwrap && s.mumOn) mumGo(S, s, inp);
    if (job.floe && s.ermR.length) ermGo(S, s, inp);
    if (job.whistle && s.rakH.length) rakGo(S, s, inp);
    if (!job.mimeBlind && s.mimeSeen) mimeDance(S, s, inp, job.mime);
    if (!job.knifeBlind && s.vlkSeen) vlkGo(S, s, inp, job.knife);
    if (!job.flaxBlind && s.flxSeen) flxGo(S, s, inp, job.flax);
    if (!job.genieBlind && s.jins.length) jinGo(S, s, inp, job.genie);
    if (!job.rugBlind) rugDodge(S, s, inp);
    if (job.rug && s.rugs.length) rugGo(S, s, inp);
    if (job.sword && s.sword) swordGo(S, s, inp);
    if (job.kasha && s.kas.length) kasGo(S, s, inp);
    if (job.milk && s.mlks.length) mlkGo(S, s, inp);
    if (job.suma && s.dvo) dvoGo(S, s, inp);
    if (job.knights && s.btr) btrGo(S, s, inp);
    if (job.needle && s.kos) kosGo(S, s, inp);
    if (job.stove && s.eml) emlGo(S, s, inp);
    if (job.swatter && s.muh) muhGo(S, s, inp);
    if (job.saucer && s.sau) sauGo(S, s, inp);
    if (job.turnip && s.turnip) turnipGo(S, s, inp);
    if (job.cloth && s.cloth) clothGo(S, s, inp);
    if (job.league && s.league) leagueGo(S, s, inp);
    if (job.fern && s.fern) fernGo(S, s, inp);
    if (job.toy) toyRound(S, s, inp);
    if (job.matry) matryGo(S, s, inp);
    if (job.door && s.doors.length) doorGo(S, s, inp);
    if (job.lapta && s.laps.length) lapGo(S, s, inp);
    if (job.balloon && s.blnN) blnGo(S, s, inp);
    if (job.mantle && s.mntN) mntGo(S, s, inp);
    if (job.thimble && s.thbs.length) thbGo(S, s, inp);
    if (job.stilt && s.stlN) stlGo(S, s, inp);
    if (job.rope && s.skpN) skpGo(S, s, inp);
    if (job.photo && s.phoC.length) phoGo(S, s, inp);
    if (job.gossip && s.gspL.length) gspGo(S, s, inp);
    if (job.weep && s.wepN) wepGo(S, s, inp);
    if (job.brush && s.brsN) brsGo(S, s, inp);
    if (job.dash) {
      const cut = cutDash(S, s);
      if (cut) { inp.x = cut.x; inp.y = cut.y; inp.dash = true; } else if (wantDash(S, s)) inp.dash = true;
    }
    if (s.bkh && job.dune) bkhRun(S, s, inp);
    if (s.saw && job.seesaw) sawPlay(S, s, inp);
    if (s.anv && job.anvil) anvPlay(S, s, inp);
    if (s.krs && job.sled) sledGo(S, s, inp);
    if (s.trl && job.trolley) trolleyGo(S, s, inp);
    if (s.kch && job.swing) swingGo(S, s, inp);
    if (s.krv && job.karavay) karavayGo(S, s, inp);
    if (s.jst && job.joust) joustGo(S, s, inp);
    if (s.sph && (job.sphinx || job.sphinxGuess)) sphPlay(S, s, inp, job.sphinxGuess);
    if (s.swn && job.swans) swnPlay(S, s, inp);
    if (s.hut && job.hut) hutRound(S, s, inp);
    if (s.gate && !job.gateBlind) gateGo(S, s, inp, job.gate);
    if (s.organ && job.organ) organPlay(S, s, inp);
    if (job.goose && s.gaggles.length) gooseRun(S, s, inp);
    if (job.beads && s.beads.length) beadSeek(S, s, inp);
    if (s.belt && !job.beltBlind) beltFetch(S, s, inp);
    if (s.giant && !job.giantBlind) giantStep(S, s, inp);
    if (s.odd && !job.oddBlind) oddGo(S, s, inp);
    if (s.apart && !job.apartBlind) apartGo(S, s, inp);
    if (s.grief && !job.griefBlind) griefGo(S, s, inp, 0.4);
    if (s.chmP.length && !job.chasmBlind) chasmGo(S, s, inp);
    if (s.vlt && !job.vaultBlind) vaultGo(S, s, inp);
    if (s.hdg && !job.hedgeBlind) hedgeGo(S, s, inp);
    if (s.cuf && !job.cufBlind) cufGo(S, s, inp);
    if (s.pnk && !job.pnkBlind) pnkGo(S, s, inp);
    if (s.wrm && !job.wrmBlind) wrmGo(S, s, inp);
    if (s.knt && !job.kntBlind) kntGo(S, s, inp);
    if ((s.spud || s.spudBits.length) && !job.spudBlind) spudGo(S, s, inp);
    if (s.stare && s.stare.st === 'look' && !job.stareBlind) { inp.x = inp.y = 0; inp.dash = false; }   // «Око сумрака»: he stands still while it looks
    S.stepGame(s, 1 / 60, inp);
    if (job.why && s.t >= whyN.length) whyN.push([{ ...s.hurtBy }, s.level, s.kills, s.enemies.length, Math.round(s.hero.maxHp), Math.round(s.hero.hp)]);
    if (s.events.includes('vow')) sworn++;
    if (s.guest) { const q = s.gstLog = s.gstLog || { fork: [0, 0], spoon: [0, 0], knife: [0, 0], hang: [0, 0], else: [0, 0], hp: s.hero.hp }; for (const id of ['fork', 'spoon', 'knife']) if (s.events.includes('gst' + id)) { q[id][0]++; q[id][1] += s.guest.hits; } const w = s.guest.st === 'hang' || s.guest.st === 'fall' ? q.hang : q.else; w[0] += 1 / 60; if (s.hero.hp < q.hp) w[1] += q.hp - s.hero.hp; q.hp = s.hero.hp; }   // Упала вилка: whom each thing struck, what it costs him to lead its shadow
    for (const ev of s.events) { if (ev === 'roll') rolls++; else if (ev === 'snowhit') snowhits++; else if (ev === 'crush') crushed++; else if (ev === 'hookcast') casts++; else if (ev === 'hooked') hooked++; else if (ev === 'mimic') mimics++; else if (ev === 'rootwarn') rings++; else if (ev === 'snared') snared++; else if (ev === 'stingup') stings++; else if (ev === 'stung') stung++; else if (ev === 'cut') cuts++; else if (ev === 'latch') latched++; else if (ev === 'ticknest') nests++; else if (ev === 'dive') dives++; else if (ev === 'shake') shook++; else if (ev === 'sentrylit') lit++; else if (ev === 'hornup') hornups++; else if (ev === 'hornstop') hornstops++; else if (ev === 'crawlcut') crawlcuts++; }
    if (s.shop) S.closeShop(s);   // the bot never buys: if it wanders onto the merchant he just moves on
    if (job.endless && s.won && !s.endless) S.enterEndless(s);   // stay for Вечная ночь
    while (s.pendingLevels || s.pendingChests) {
      if (s.pendingLevels) { S.applyUpgrade(s, pick()); s.pendingLevels--; s.kitTurn = false; }   // Походный мешок: one card turn
      else { const ev = S.getEvolutions(s); S.applyUpgrade(s, ev.length ? ev[0] : pick()); s.pendingChests--; }
    }
    if (boonAt === null && Object.keys(s.boons).length) boonAt = s.t;
    if (s.omenOffer) S.takeOmen(s, job.omen ? Math.max(0, s.omenOffer.indexOf(job.omen)) : 0);   // Знамения: the first, or --omen id when offered
    for (const w of s.weapons) if (got[base(w.id)] === undefined) got[base(w.id)] = s.t;
    for (const m of [300, 900]) if (marks[m] === undefined && s.t >= m) marks[m] = s.kills;
    if (s.t >= kpm.length * 60) kpm.push(s.kills);   // kills at each minute (the hunger line)
    if (s.t > 15 && s.full < lowFull[lowFull.length - 1]) lowFull[lowFull.length - 1] = s.full;
    if (s.t >= lowFull.length * 60) lowFull.push(1e9);
    for (const m of [300, 600]) if (qmarks[m] === undefined && s.t >= m) qmarks[m] = { props: s.propsBroken || 0, dodges: s.dodges || 0, gifts: (s.eliteKinds || []).length };
    s.events.length = 0;
  }
  const dmg = {};
  for (const [k, v] of Object.entries(s.dmgBy || {})) dmg[base(k)] = (dmg[base(k)] || 0) + v;
  const total = Object.values(dmg).reduce((a, b) => a + b, 0) || 1;
  return {
    why: job.why ? whySum(whyN, s) : null, t: Math.round(s.t), won: !!s.won, qShots: s.quarrelShots || 0, qHits: s.quarrelHits || 0, qFoes: s.quarrelFoes || 0, qKills: s.quarrelKills || 0, qGrazes: s.quarrelGrazes || 0, lensSpots: s.lensSpots || 0, lensBurns: s.lensBurns || 0, lensFoes: s.lensFoes || 0, lensKills: s.lensKills || 0, jetSweeps: s.jetSweeps || 0, jetBurns: s.jetBurns || 0, jetFoes: s.jetFoes || 0, jetKills: s.jetKills || 0, skateSeen: s.skateSeen || 0, skateBites: s.skateBites || 0, skateTurns: s.skateTurns || 0, skateSprays: s.skateSprays || 0, skateWet: s.skateWet || 0, leopardLeaps: s.leopardLeaps || 0, moleRuns: s.moleRuns || 0, moleBites: s.moleBites || 0, arrowStuck: s.arrowStuck || 0, arrowKills: s.arrowKills || 0, crowHops: s.crowHops || 0, crowFreezes: s.crowFreezes || 0, crowBites: s.crowBites || 0, crowKills: (s.killsBy || {}).scarecrow || 0, moleLost: s.moleLost || 0, moleKills: (s.killsBy || {}).mole || 0, leopardBack: s.leopardBack || 0, leopardHits: s.leopardHits || 0, leopardKills: (s.killsBy || {}).leopard || 0, veilLv: s.stats.veil || 0, veilShots: s.veilShots || 0, veilHits: s.veilHits || 0, leafLv: s.stats.plantain || 0, hatLv: s.stats.hat, hatN: s.hatN || 0, hatLost: s.hatLost || 0, hatBest: s.hatBest || 0, hatHid: s.hatHid || 0, cuckLv: s.stats.cuckoo || 0, cuckN: s.cuckN || 0, cuckCalls: s.cuckCalls || 0, hornLv: s.stats.horn || 0, hornBlows: s.hornBlows || 0, hornFoes: s.hornFoes || 0, hornFrights: s.hornFrights || 0, hornBest: s.hornBest || 0, streakTop: s.streakBest || 0, leafIn: s.leafIn || 0, leafMended: s.leafMended || 0, leafMends: s.leafMends || 0, hurtSum: Object.values(s.hurtBy || {}).reduce((a, b) => a + b, 0),
    ...Object.fromEntries(['shaftN', 'shaftTrips', 'shaftHits', 'shaftKills', 'shaftUnused'].map(k => [k, s[k] || 0])),
    bankShots: s.bankShots || 0,
    ...Object.fromEntries(['lshadeN', 'lshadeHeld', 'lshadeBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['mfN', 'mfHits', 'mfKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['rookDives', 'rookPecks', 'locLots', 'locStirs', 'locBreaks', 'locFlights', 'locHits', 'locBest', 'locFelled', 'locSwept', 'locHunts', 'locPecked'].map(k => [k, s[k] || 0])), locKills: (s.killsBy || {}).locust || 0,
    ...Object.fromEntries(['iceBreaks', 'iceDunks', 'iceKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['carrionN', 'carrionGlides', 'carrionFeeds', 'carrionFelled'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['mothLit', 'mothBursts', 'mothHits', 'mothKills', 'mothCaught'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['pipeN', 'thralls', 'thrallBites', 'thrallKills', 'thrallPassed', 'pipeFed'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['tumbleN', 'tumbleHits', 'tumbleKills', 'tumbleBursts', 'tumbleBurstKills', 'tumbleYoung'].map(k => [k, s[k] || 0])), tumbleBest: s.tumbleBest || 0,
    ...Object.fromEntries(['leafN', 'leafLit', 'leafSwept', 'leafBlazed'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['phoN', 'phoGo', 'phoShots', 'phoPosed', 'phoFaces', 'phoBest', 'phoSpoilt', 'phoSmear', 'phoBare', 'phoSelf', 'phoKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['gspN', 'gspGo', 'gspHeard', 'gspPicks', 'gspPlucks', 'gspTwists', 'gspSpoilt', 'gspBad', 'gspMad', 'gspBites', 'gspScolds', 'gspReds', 'gspCut', 'gspBest', 'gspKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['wepN', 'wepGo', 'wepMade', 'wepTrips', 'wepChain', 'wepSkids', 'wepBowls', 'wepBest', 'wepFun', 'wepGiggles', 'wepCalm', 'wepWails', 'wepHits', 'wepKills', 'wepDied'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['brsN', 'brsGo', 'brsMade', 'brsWiped', 'brsAlive', 'brsFlat', 'brsRubs', 'brsOut', 'brsKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['skpN', 'skpTurns', 'skpBeats', 'skpHurt', 'skpJumps', 'skpKnots', 'skpHits', 'skpWhip', 'skpBest', 'skpBossed', 'skpKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['stlN', 'stlUps', 'stlSteps', 'stlStomps', 'stlKicks', 'stlFalls', 'stlHits', 'stlBest', 'stlBossed', 'stlKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['thbN', 'thbGames', 'thbWins', 'thbMiss', 'thbLate', 'thbHops', 'thbHits', 'thbBest', 'thbKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['mntN', 'mntLays', 'mntHits', 'mntPulls', 'mntFell', 'mntBest', 'mntTrips', 'mntKills', 'mntSaved'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['blnN', 'blnFull', 'blnKicks', 'blnHits', 'blnBangs', 'blnBossed', 'blnKills', 'blnZips', 'blnBites'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['lapN', 'lapServes', 'lapBacks', 'lapOuts', 'lapLate', 'lapWounds', 'lapHits', 'lapKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['dorN', 'dorOpens', 'dorIn', 'dorSlams', 'dorFalls', 'dorHits', 'dorKills'].map(k => [k, s[k] || 0])),
    yawnLv: s.stats.yawn, ...Object.fromEntries(['yawnW', 'yawnF', 'yawnBest', 'napHits', 'napFelled', 'dreams', 'dreamSaved'].map(k => [k, s[k] || 0])),
    beadLv: s.stats.beads, ...Object.fromEntries(['beadN', 'beadTrips', 'beadFell', 'beadKills', 'beadBest', 'beadGot', 'beadMend', 'beadEased'].map(k => [k, s[k] || 0])),
    vankaLv: s.stats.vanka, ...Object.fromEntries(['vankaN', 'vankaSlaps', 'vankaHits', 'vankaKills', 'vankaBest', 'vankaShoves'].map(k => [k, s[k] || 0])),
    yokeLv: s.stats.yoke, ...Object.fromEntries(['yokeN', 'yokeHits', 'yokeKills', 'yokeBest', 'yokeDrinks', 'yokeHeal'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['quiltN', 'quiltScraps', 'quiltCovered', 'quiltFelled', 'quiltBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['glassN', 'glassEchoes', 'glassHits', 'glassKills', 'glassBroke'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['gildN', 'gildG', 'gildBest', 'gildBroke', 'gildHit', 'gildKills', 'gildFed', 'gildMend'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['taleN', 'taleBites', 'taleBit', 'taleBest', 'taleBlown', 'taleLured', 'taleBonk', 'taleKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['soloN', 'soloKicks', 'soloHit', 'soloKills', 'soloBest', 'soloDone'].map(k => [k, s[k] || 0])),
    rodLv: s.stats.rod, ...Object.fromEntries(['rodN', 'rodBites', 'rodFish', 'rodSlips', 'rodHits', 'rodKills', 'rodSoups', 'rodMend', 'rodBest'].map(k => [k, s[k] || 0])),
    seaLv: s.stats.sea, ...Object.fromEntries(['seaN', 'seaWet', 'seaThrice', 'seaHits', 'seaKills', 'seaShots', 'seaMend', 'seaAll', 'seaBest'].map(k => [k, s[k] || 0])),
    uzdLv: s.stats.uzda, uzdKinds: s.uzdWho.length, ...Object.fromEntries(['uzdN', 'uzdTrod', 'uzdKicks', 'uzdHits', 'uzdKills', 'uzdTook', 'uzdFell', 'uzdJump', 'uzdBest', 'uzdShots'].map(k => [k, s[k] || 0])),
    zhmLv: s.stats.zhmur, ...Object.fromEntries(['zhmN', 'zhmCaught', 'zhmWon', 'zhmBest', 'zhmGot', 'zhmShots', 'zhmKills', 'zhmMend'].map(k => [k, s[k] || 0])),
    molLv: s.stats.apple, ...Object.fromEntries(['molN', 'molKids', 'molTags', 'molAll', 'molBest', 'molGrew', 'molShots', 'molMend'].map(k => [k, s[k] || 0])),
    pytLv: s.stats.pyatak, ...Object.fromEntries(['pytN', 'pytSaved', 'pytFells', 'pytSlips', 'pytRolls', 'pytPicks', 'pytHits', 'pytKills', 'pytBest', 'pytMend', 'pytGold'].map(k => [k, s[k] || 0])),
    mitLv: s.stats.mitten, ...Object.fromEntries(['mitN', 'mitIn', 'mitPuts', 'mitBursts', 'mitEmpty', 'mitMost', 'mitShots', 'mitMend', 'mitCaught', 'mitHit', 'mitKills', 'mitBest'].map(k => [k, s[k] || 0])),
    clewLv: s.stats.clew, ...Object.fromEntries(['clewN', 'clewFull', 'clewLost', 'clewWound', 'clewMend', 'clewSpared', 'clewTrips', 'clewBump', 'clewHit', 'clewKills', 'clewBest'].map(k => [k, s[k] || 0])),
    combLv: s.stats.comb, ...Object.fromEntries(['combN', 'combHeld', 'combShots', 'combHit', 'combKills', 'combBest', 'combHid', 'combEat', 'combHeal'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['divN', 'divStuck', 'divShots', 'divLoose', 'divShoved', 'divFlew', 'divHits', 'divKills', 'divMost', 'divBest', 'divMend'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['scpN', 'scpHits', 'scpKills', 'scpRows', 'scpIn', 'scpPast', 'scpFull', 'scpBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['lshSteps', 'lshHits', 'lshKills', 'lshHoots', 'lshLed', 'lshShots', 'lshOver', 'lshFull', 'lshBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['crkN', 'crkScare', 'crkRaps', 'crkShots', 'crkFull', 'crkHits', 'crkCuts', 'crkKills', 'crkBest', 'crkLeg'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kolSlips', 'kolN', 'kolHits', 'kolBowl', 'kolKills', 'kolShots', 'kolStrikes', 'kolBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['pavN', 'pavEnds', 'pavParted', 'pavHits', 'pavFollow', 'pavBest', 'pavShots', 'pavKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['bynSongs', 'bynHits', 'bynTales', 'bynSlept', 'bynChains', 'bynStruck', 'bynBest', 'bynShots', 'bynKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['goatN', 'goatFull', 'goatBig', 'goatBowl', 'goatBest', 'goatKills', 'goatShots', 'goatParry', 'goatTop', 'goatTopHits'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['clackN', 'clackFull', 'clackHits', 'clackKills', 'clackBest', 'clackTops', 'clackShots'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['papN', 'papSeq', 'papPlanes', 'papWheels', 'papCranes', 'papSets', 'papFolded', 'papHits', 'papKills', 'papDoves', 'papPecks', 'papBoats', 'papAboard', 'papBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['panN', 'panSeq', 'panUp', 'panGot', 'panMiss', 'panFull', 'panHits', 'panKnock', 'panSlapped', 'panBlind', 'panBurnt', 'panKills', 'panAte', 'panSuns', 'panMost', 'panBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['oxoN', 'oxoSeq', 'oxoX', 'oxoO', 'oxoFell', 'oxoHits', 'oxoTrod', 'oxoDust', 'oxoLined', 'oxoHeld', 'oxoKills', 'oxoWins', 'oxoTwice', 'oxoTies', 'oxoLost', 'oxoBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['rshN', 'rshTook', 'rshOut', 'rshShakes', 'rshOwn', 'rshHits', 'rshKills', 'rshTossed', 'rshClean', 'rshBest', 'rshGems', 'rshWon', 'rshFed', 'rshBlind'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['sklN', 'sklRolls', 'sklFlat', 'sklHits', 'sklKills', 'sklWound', 'sklFull', 'sklBest', 'sklGems', 'sklFed'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['uhvN', 'uhvTaken', 'uhvHits', 'uhvKills', 'uhvFlung', 'uhvFull', 'uhvBest', 'uhvShots', 'uhvGems', 'uhvBaked'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['bowN', 'bowFull', 'bowGold', 'bowHits', 'bowKills', 'bowHome', 'bowBest', 'bowGems'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['grdFigs', 'grdThrows', 'grdSure', 'grdHits', 'grdKills', 'grdShots', 'grdGems', 'grdBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['domRows', 'domRings', 'domRound', 'domShots', 'domGems', 'domShort', 'domSlabs', 'domHits', 'domKills', 'domBest', 'domSlips'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kubarN', 'kubarLash', 'kubarHits', 'kubarGrinds', 'kubarKills', 'kubarBest', 'kubarFell', 'kubarWakes'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['snakeN', 'snakeRings', 'snakeIn', 'snakeKills', 'snakeBest', 'snakeGrazed', 'snakeFlew'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['luchN', 'luchCast', 'luchBeats', 'luchBit', 'luchRan', 'luchKills', 'luchBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['gusN', 'gusStamps', 'gusDanced', 'gusHits', 'gusKills', 'gusBest', 'gusReek'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['needleN', 'needleStitch', 'needlePulls', 'needlePulled', 'needleKills', 'needleBest', 'needleHid'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['hareN', 'hareHits', 'hareKills', 'hareBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['broomN', 'broomCarried', 'broomHits', 'broomKills', 'broomGems', 'broomMend'].map(k => [k, s[k] || 0])), broomBest: s.broomBest || 0,
    ...Object.fromEntries(['augerN', 'augerBores', 'augerKills', 'augerLine', 'augerLineKills', 'augerPulls'].map(k => [k, s[k] || 0])), augerBest: s.augerBest || 0,
    ...Object.fromEntries(['dollPins', 'dollHits', 'dollKills', 'dollKinds', 'stubN', 'stubStuck', 'stubPricked', 'helmN', 'helmKicks', 'helmRises', 'helmHits', 'helmKills', 'helmChains', 'helmBest'].map(k => [k, s[k] || 0])), dollBest: s.dollBest || 0,
    toadSnaps: s.toadSnaps || 0, shamanHurt: (s.hurtBy || {}).shaman || 0,
    ...Object.fromEntries(['stoveSeen', 'stoveBreaths', 'stoveEaten', 'stoveBites', 'stoveBaked', 'stoveLoaves', 'stoveCoals', 'stoveBurns', 'stoveFull', 'stoveStruck', 'stoveKills', 'stoveHungry'].map(k => [k, s[k] || 0])), stoveFelled: (s.killsBy || {}).stove || 0, stoveHurt: (s.hurtBy || {}).stove || 0,
    ...Object.fromEntries(['flxSeen', 'flxTold', 'flxHeld', 'flxDone', 'flxWraths', 'flxReaped', 'flxBest', 'flxKills', 'flxSlashes', 'flxHits', 'flxCuts', 'flxLeft', 'shirtTook'].map(k => [k, s[k] || 0])), flxHurt: (s.hurtBy || {}).noon || 0,
    ...Object.fromEntries(['jinSeen', 'jinOuts', 'jinClaps', 'jinHit', 'jinFoes', 'jinRubs', 'jinHeals', 'jinSmites', 'jinSmote', 'jinGifts', 'jinBest', 'jinHealed', 'jinKills', 'jinLost'].map(k => [k, s[k] || 0])), jinHurt: (s.hurtBy || {}).genie || 0,
    ...Object.fromEntries(['vlkSeen', 'vlkTurns', 'vlkLeaps', 'vlkBites', 'vlkFalls', 'vlkPulls', 'vlkCuts', 'vlkKills', 'vlkBest', 'vlkLapsed', 'vlkSpent'].map(k => [k, s[k] || 0])), vlkFelled: (s.killsBy || {}).volkodlak || 0, vlkHurt: (s.hurtBy || {}).volkodlak || 0,
    ...Object.fromEntries(['hosSeen', 'hosSets', 'hosStings', 'hosShove', 'hosStands', 'hosSquirts', 'hosFlights', 'hosHits', 'hosKills', 'hosBest', 'hosIdle', 'hosQuench', 'hosWet', 'hosMend', 'hosLeaks', 'hosFull'].map(k => [k, s[k] || 0])), hosFelled: (s.killsBy || {}).fireman || 0, hosHurt: (s.hurtBy || {}).fireman || 0,
    ...Object.fromEntries(['mumSeen', 'mumThrows', 'mumTies', 'mumMiss', 'mumCoils', 'mumHits', 'mumKills', 'mumTrips', 'mumWound', 'mumBared', 'mumLaughs', 'mumMend'].map(k => [k, s[k] || 0])), mumFelled: (s.killsBy || {}).mummy || 0, mumHurt: (s.hurtBy || {}).mummy || 0,
    ...Object.fromEntries(['ermSeen', 'ermRings', 'ermShut', 'ermSunk', 'ermKills', 'ermHits', 'ermSix', 'ermBest', 'ermTrips', 'ermBowled', 'ermRoll'].map(k => [k, s[k] || 0])), ermFelled: (s.killsBy || {}).ermine || 0, ermHurt: (s.hurtBy || {}).ermine || 0,
    ...Object.fromEntries(['rakSeen', 'rakBlown', 'rakSwept', 'rakHits', 'rakShoved', 'rakOwn', 'rakOwnSwept', 'rakKills', 'rakBest'].map(k => [k, s[k] || 0])), rakFelled: (s.killsBy || {}).cray || 0, rakHurt: (s.hurtBy || {}).cray || 0,
    ...Object.fromEntries(['lacSeen', 'lacCasts', 'lacThreads', 'lacCut', 'lacBest', 'lacTangles', 'lacJumps', 'lacHits', 'lacKills', 'lacFell'].map(k => [k, s[k] || 0])), lacFelled: (s.killsBy || {}).lacer || 0, lacHurt: (s.hurtBy || {}).lacer || 0,
    ...Object.fromEntries(['lodSeen', 'lodCalls', 'lodVain', 'lodCasts', 'lodHits', 'lodStruck', 'lodKills', 'lodBest', 'lodPicked', 'lodShed'].map(k => [k, s[k] || 0])), lodFelled: (s.killsBy || {}).lode || 0, lodHurt: (s.hurtBy || {}).lode || 0,
    ...Object.fromEntries(['mimeSeen', 'mimeDances', 'mimeCuts', 'mimeKills', 'mimeBroke', 'mimeDashed', 'mimeBumps', 'mimeBursts', 'mimeStruck', 'mimeShards', 'mimeOver'].map(k => [k, s[k] || 0])), mimeFelled: (s.killsBy || {}).mime || 0, mimeHurt: (s.hurtBy || {}).mime || 0,
    ...Object.fromEntries(['castleSeen', 'castleRuns', 'castleHits', 'castleTrod', 'castleKills', 'castleBest', 'castleCracks', 'castleProps'].map(k => [k, s[k] || 0])), castleFelled: (s.killsBy || {}).castle || 0, castleHurt: (s.hurtBy || {}).castle || 0,
    ...Object.fromEntries(['elkRages', 'elkCharges', 'elkGored', 'elkKills', 'elkHits', 'elkLeft', 'elkCalmed'].map(k => [k, s[k] || 0])), elkFelled: (s.killsBy || {}).elk || 0, elkHurt: (s.hurtBy || {}).elk || 0,
    ...Object.fromEntries(['heronFlights', 'heronJabs', 'heronHits', 'heronFoes', 'heronKills', 'heronGulps'].map(k => [k, s[k] || 0])), heronFelled: (s.killsBy || {}).heron || 0,
    ...Object.fromEntries(['harvUps', 'harvThrows', 'harvHits', 'harvCuts', 'harvKills', 'harvDrops'].map(k => [k, s[k] || 0])), harvFelled: (s.killsBy || {}).harvester || 0,
    ...Object.fromEntries(['dwN', 'dwHits', 'dwFelled', 'dwCrushed', 'dwKills', 'dwHero', 'dwGone', 'dwBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['packHowls', 'packRushes', 'packSprung', 'packBites', 'packCrashes', 'packDowned', 'packBest', 'packFelled', 'packScared'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['dewN', 'dewEaten', 'dewBites', 'dewHits', 'dewBlooms', 'dewWithers', 'dewXp'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['rugN', 'rugLoads', 'rugFlights', 'rugDrops', 'rugBrought', 'rugShot', 'rugFell', 'rugFellKills', 'rugShed', 'rugRides', 'rugLandHits'].map(k => [k, s[k] || 0])), rugKills: (s.killsBy || {}).carpet || 0,
    ...Object.fromEntries(['smanN', 'smanRolled', 'smanUp', 'smanBig', 'smanLost', 'smanShots', 'smanYeti', 'smanNudge', 'smanThrows', 'smanHits', 'smanKills', 'smanSpoilt', 'smanBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['drakeN', 'drakeTaken', 'drakeLost', 'drakeHatched', 'drakeWarm', 'drakeGulps', 'drakeBlows', 'drakeHits', 'drakeKills', 'drakeBest', 'drakeSips'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['jstN', 'jstRode', 'jstPass', 'jstHits', 'jstOuts', 'jstMiss', 'jstWon', 'jstLost', 'jstClean', 'jstTrod', 'jstRing', 'jstKills', 'jstEased'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kchN', 'kchRides', 'kchGood', 'kchMiss', 'kchBad', 'kchSuns', 'kchLeaps', 'kchFell', 'kchHits', 'kchKills', 'kchBest', 'kchFlung', 'kchIdle', 'kchEased', 'kchTop'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['krvN', 'krvSongs', 'krvLines', 'krvSour', 'krvFull', 'krvHits', 'krvKills', 'krvBest', 'krvFlung', 'krvOff', 'krvCold', 'krvShy', 'krvGems', 'krvMend', 'krvShots'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['trlN', 'trlTrains', 'trlFlips', 'trlHits', 'trlBest', 'trlKills', 'trlOuch', 'trlSmash', 'trlGems', 'trlGold', 'trlEmpty'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['krsN', 'krsPushed', 'krsLaps', 'krsDone', 'krsLost', 'krsHits', 'krsKills', 'krsRid', 'krsBest', 'krsRings', 'krsAte', 'krsEased', 'samN', 'samCones', 'samBoils', 'samCold', 'samHits', 'samKills', 'samBest', 'samShots', 'samTeas', 'sawN', 'sawFlips', 'sawThrown', 'sawHits', 'sawKills', 'sawBest', 'sawRich', 'sawLost', 'sawBored', 'anvN', 'anvBlows', 'anvForged', 'anvDone', 'anvLost', 'anvHits', 'anvKills', 'anvBest', 'anvHurt', 'anvNails', 'anvPops', 'anvEased', 'sphN', 'sphAsked', 'sphRight', 'sphWrong', 'sphBored', 'sphWhole', 'sphSand', 'sphStone', 'sphBest', 'sphOuch', 'swnN', 'swnTaken', 'swnDone', 'swnLost', 'swnL', 'swnR', 'swnSoaked', 'swnHits', 'swnWet', 'swnKills', 'swnBest', 'swnShots', 'swnGifts'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['rickN', 'rickLit', 'rickByFoe', 'rickGone', 'rickSet', 'rickKills', 'rickEmbers', 'rickBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['ploughN', 'ploughTaken', 'ploughGone', 'ploughRings', 'ploughHits', 'ploughKills', 'ploughBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['organN', 'organNotes', 'organMiss', 'organBest', 'organHits', 'organKills', 'organRich', 'organFull', 'organLost'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['pnkN', 'pnkRounds', 'pnkWon', 'pnkLost', 'pnkLeft', 'pnkOff', 'pnkEarly', 'pnkBest', 'pnkHit', 'pnkKills', 'pnkMend', 'pnkLate'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['wrmId', 'wrmFound', 'wrmLost', 'wrmBest', 'wrmSinged', 'wrmHops', 'wrmHit', 'wrmKills', 'wrmGems', 'wrmMend', 'wrmSum'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kntId', 'kntN', 'kntWon', 'kntLost', 'kntFew', 'kntHeaves', 'kntSat', 'kntDown', 'kntWave', 'kntKills', 'kntGems'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['cufId', 'cufN', 'cufWon', 'cufLost', 'cufBroke', 'cufBit', 'cufHits', 'cufBest', 'cufKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['hdgN', 'hdgOut', 'hdgShut', 'hdgIn', 'hdgBest', 'hdgTorn', 'hdgKills', 'hdgTime'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['vltN', 'vltFoes', 'vltLeaps', 'vltOuch', 'vltMiss', 'vltTire', 'vltFew', 'vltDown', 'vltBest', 'vltKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['spdN', 'spdGiven', 'spdLobs', 'spdBack', 'spdMiss', 'spdHops', 'spdOuch', 'spdNear', 'spdFoes', 'spdKills', 'spdBest', 'spdEaten', 'spdHeld'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['chmN', 'chmFalls', 'chmFoes', 'chmKills', 'chmGems', 'chmBack', 'chmLeaps'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['griefN', 'griefUps', 'griefOff', 'griefTime', 'griefK', 'griefHits', 'griefKills', 'griefBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['muhN', 'muhSlaps', 'muhHits', 'muhKills', 'muhBest', 'muhBait', 'muhBaitHits', 'muhOwn', 'muhEmpty', 'muhPops', 'muhLost', 'muhGold'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['emlN', 'emlHits', 'emlKills', 'emlBest', 'emlHot', 'emlWish', 'emlPails', 'emlAxe', 'emlSled', 'emlBurst', 'emlPies', 'emlAte', 'emlEased'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kosN', 'kosHops', 'kosMarks', 'kosPassed', 'kosMore', 'kosHares', 'kosEggs', 'kosSplats', 'kosSnaps', 'kosKills', 'kosStruck', 'kosBest', 'kosLost', 'kosGold'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['btrN', 'btrHits', 'btrWashed', 'btrKills', 'btrBest', 'btrFell', 'btrShots', 'btrRings', 'btrHome'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['dvoN', 'dvoPass', 'dvoHits', 'dvoBeats', 'dvoKills', 'dvoBest', 'dvoBalls', 'dvoBursts'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['mlkN', 'mlkHeld', 'mlkHits', 'mlkKills', 'mlkBest', 'mlkButters', 'mlkGold', 'mlkShy', 'mlkDrunk'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['kasN', 'kasStops', 'kasLate', 'kasOver', 'kasHeld', 'kasHits', 'kasKills', 'kasBest', 'kasAte', 'kasGold', 'kasFed'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['sauN', 'sauHits', 'sauKills', 'sauClangs', 'sauRang', 'sauShots', 'sauRipe', 'sauAte', 'sauSeeds', 'sauBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['turN', 'turJoined', 'turTugs', 'turPulls', 'turSelf', 'turFell', 'turHits', 'turKills', 'turBest', 'turSlices', 'turGold', 'turChests'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['apartN', 'apartFull', 'apartHalf', 'apartSparks', 'apartBites', 'apartTime', 'apartCold', 'apartHits', 'apartKills', 'oddN', 'oddPairs', 'oddFires', 'oddHits', 'oddFoes', 'oddKills', 'oddBest', 'giantN', 'giantRolled', 'giantBumps', 'giantBest', 'giantDown', 'leagueN', 'leagueSteps', 'leagueFull', 'leagueSevens', 'leagueBest', 'leagueBroke', 'leagueHits', 'leagueKills', 'leagueSolo', 'leagueSoloHits', 'clothN', 'clothSat', 'clothFed', 'clothAte', 'clothRolled', 'clothStruck', 'clothKills', 'clothChests', 'clothGold', 'clothBest', 'clothBare', 'fernN', 'fernTwined', 'fernBlooms', 'fernHits', 'fernKills', 'fernOuts', 'fernDug', 'fernGold', 'fernChests', 'fernBest', 'salN', 'salSet', 'salSeen', 'salHits', 'salKills', 'salBirds', 'salBirdHits', 'salBest', 'salSeq', 'gooseLots', 'gooseChases', 'gooseBites', 'gooseScares', 'gooseHits', 'gooseKills', 'gooseBest', 'hutN', 'hutSat', 'hutLost', 'hutTrod', 'hutKicks', 'hutThumps', 'hutKills', 'hutPies', 'hutBest', 'gateN', 'gateRuns', 'gateSlams', 'gateCrushed', 'gateKills', 'gateBest', 'gateRich', 'gateLost', 'gateBreach', 'gateShots', 'gateStones', 'bkhN', 'bkhCuts', 'bkhHits', 'bkhKills', 'bkhBest', 'bkhGot', 'bkhWhole', 'bkhRich', 'bkhLost', 'belts', 'beltGrabs', 'beltHits', 'beltKills', 'beltHome', 'beltOff', 'beltMost', 'stares', 'stareSeen', 'stareHits', 'stareTurns', 'stareFoes', 'stareKills', 'swordN', 'swordSwings', 'swordHits', 'swordFelled', 'swordShots', 'swordBest', 'swordLong', 'swordThrown', 'seineN', 'seineCaught', 'seineFelled', 'seineStored', 'seineGems', 'seineBest', 'seineHauls', 'mortarN', 'mortarLands', 'mortarHits', 'mortarKills', 'mortarBest', 'debtN', 'debtSum', 'debtCut', 'debtPaid', 'debtHalves', 'debtCalled', 'zodN', 'zodStars', 'zodHits', 'zodKills', 'zodDmg', 'zodBest', 'zodGems', 'caravanN', 'caravanPacks', 'caravanGold', 'caravanXp', 'caravanPotions', 'caravanLost', 'caravanBest', 'caravanFull', 'caravanHeld'].map(k => [k, s[k] || 0])), caravanAll: (s.caravanN || 0) * S.CONFIG.caravan.n * S.CONFIG.caravan.packs, night: s.endless ? Math.round(s.t - s.endlessFrom) : null, lords: s.lordsDown || 0, k300: marks[300], k900: marks[900], qmarks, props: s.propsBroken || 0, sworn, kept: s.vowsKept || 0, rains: s.rains || 0, dry: s.rainsDry || 0, herds: s.herds || 0, trampled: s.trampled || 0, herdBest: s.herdBest || 0, avals: s.avalanches || 0, heelHits: s.heelHits || 0, mucks: s.mucks || 0, muckHits: s.muckHits || 0, dams: s.dams || 0, damBump: s.damBumpT || 0, damFoe: s.damFoeT || 0, ringWaves: s.rings || 0, boulders: s.boulders || 0, boulderHits: s.boulderHits || 0, cones: s.cones || 0, coneHops: s.coneHops || 0, coneHits: s.coneHits || 0, coneHopHits: s.coneHopHits || 0, eggsLaid: s.eggsLaid || 0, eggsHatched: s.eggsHatched || 0, blasts: s.blasts || 0, blastHits: s.blastHits || 0, blastsFelled: s.blastsFelled || 0, blastKills: s.blastKills || 0, gasUps: s.gasUps || 0, gasBooms: s.gasBooms || 0, gasHits: s.gasHits || 0, gasKills: s.gasKills || 0, gasBest: s.gasBest || 0, blows: s.blows || 0, blowHits: s.blowHits || 0, blownBy: Math.round(s.blownBy || 0), vineLatches: s.vineLatches || 0, discThrows: s.discThrows || 0, discGlances: s.discGlances || 0, discPearls: s.discPearls || 0, starved: s.starved || 0, starveDmg: Math.round(s.starveDmg || 0), fed: Math.round(s.fed || 0), hungerOn: (s.challenges || []).includes('hunger') ? 1 : 0, kpm, lowFull, vineSips: s.vineSips || 0, vineHealed: Math.round(s.vineHealed || 0), ringHits: s.ringHits || 0, ringGaps: s.ringGaps || 0, thunders: s.thunders || 0, thunderHits: s.thunderHits || 0, thunderBurns: s.thunderBurns || 0, thunderDry: s.thunderDry || 0, thunderKills: s.thunderKills || 0, thunderBest: s.thunderBest || 0, rifts: s.rifts || 0, riftHits: s.riftHits || 0, riftDry: s.riftDry || 0, riftKills: s.riftKills || 0, riftBest: s.riftBest || 0, hmarks: s.huntMarks || 0, bindLinks: s.bindLinks || 0, lagShots: s.lagShots || 0, twinPops: s.twinPops || 0, frights: s.frights || 0, dreadLv: (s.passives || {}).dread || 0, tempers: s.tempers || 0, temperBest: s.temperBest || 0, temperLv: (s.passives || {}).temper || 0, spillLv: (s.passives || {}).spill || 0, joltN: s.joltN || 0, joltDmg: Math.round(s.joltDmg || 0), joltKills: s.joltKills || 0, joltLost: s.joltLost || 0, joltBest: s.joltBest || 0, springN: s.springN || 0, veinN: s.veinN || 0, veinChips: s.veinChips || 0, veinDug: s.veinDug || 0, veinXp: s.veinXp || 0, veinDone: s.veinDone || 0, veinLost: s.veinLost || 0, springHeal: Math.round(s.springHeal || 0), chalks: s.chalks || 0, lampFinds: s.lampFinds || 0, lampsOn: (s.omens || []).includes('lamps'), propsBroken: s.propsBroken || 0, chalkFoes: s.chalkFoes || 0, chalkShots: s.chalkShots || 0, chalkSear: s.chalkSear || 0, chalkKills: s.chalkKills || 0, chalkFlung: s.chalkFlung || 0, springTime: s.springTime || 0, springThaw: s.springThaw || 0, springMelt: s.springMelt || 0, springKills: s.springKills || 0, springSlowed: s.springSlowed || 0, sapPlanted: s.sapPlanted || 0, sapTrips: s.sapTrips || 0, sapHits: s.sapHits || 0, sapFoes: s.sapFoes || 0, sapKills: s.sapKills || 0, sapGas: s.sapGas || 0, restlessUp: s.restlessUp || 0, restlessDown: s.restlessDown || 0, seasonRanks: s.seasonRanks || 0, seasonTop: s.seasonTop || 0, seasonFelled: s.seasonFelled || 0, charmsUp: s.charmsUp || 0, charmsTouched: s.charmsTouched || 0, charmsChipped: s.charmsChipped || 0, charmsFaded: s.charmsFaded || 0, charmCut: Math.round(s.charmCut || 0), twinSwaps: s.twinSwaps || 0, glutMeals: s.gluttonMeals || 0, glutSpills: s.gluttonSpills || 0, glutXp: s.gluttonXp || 0, numbs: s.numbs || 0, numbTime: s.numbTime || 0, closeOn: s.closeR > 0 ? 1 : 0, closeBurns: s.closeBurns || 0, closeOutT: s.closeOutT || 0, bindSnaps: s.bindSnaps || 0, bindPassed: Math.round(s.bindPassed || 0), hmarksDown: s.huntDown || 0, hmarkHeal: Math.round(s.huntHeal || 0), markLv: (s.passives || {}).mark || 0, freed: s.captivesFreed || 0, trophies: (s.omens || []).includes('hunt') ? s.trophies || 0 : -1, poiseBest: (s.omens || []).includes('poise') ? s.poiseBest || 0 : -1, poiseBreaks: s.poiseBreaks || 0, thickMean: (s.omens || []).includes('thick') ? (s.thickSum || 0) / Math.max(1e-9, s.thickHeld || 0) : -1, keys: s.keys || 0, cOpen: s.cachesOpened || 0, cLost: s.cachesLost || 0, rushMean: (s.omens || []).includes('rush') ? (s.rushSum || 0) / Math.max(1e-9, s.rushHeld || 0) : -1, strewOn: (s.omens || []).includes('strew') ? 1 : 0, strewN: s.strewN || 0, strewFoes: s.strewFoes || 0, strewKills: s.strewKills || 0, catOn: (s.omens || []).includes('cat') ? 1 : 0, catRuns: s.catRuns || 0, catTrips: s.catTrips || 0, catCrits: s.catCrits || 0, catKills: s.catKills || 0, ...Object.fromEntries(['pendN', 'pendCuts', 'pendKills', 'pendBest', 'pendHits', 'pendHurt'].map(k => [k, s[k] || 0])), umbraOn: (s.omens || []).includes('umbra') ? 1 : 0, umbraHits: s.umbraHits || 0, umbraKills: s.umbraKills || 0, umbraDmg: Math.round(s.umbraDmg || 0), rushFulls: s.rushFulls || 0, rushDrops: s.rushDrops || 0, thickBest: s.thickBest || 0, thickFulls: s.thickFulls || 0, sailN: s.sailN || 0, sailRides: s.sailRides || 0, sailRams: s.sailRams || 0, sailKills: s.sailKills || 0, sailBest: s.sailBest || 0, sailGone: s.sailGone || 0, millN: s.millN || 0, geyBlows: s.geyserBlows || 0, ropePairs: s.ropePairs || 0, ropeHits: s.ropeHits || 0, ropeTime: s.ropeTime || 0, geyFlights: s.geyserFlights || 0, geyScalds: s.geyserScalds || 0, geyKills: s.geyserKills || 0, geyLands: s.geyserLandHits || 0, millPushes: s.millPushes || 0, millKills: s.millKills || 0, millBest: Math.max(s.millBest || 0, s.mill ? s.mill.kills : 0), millHits: s.millHits || 0, watchN: s.watchN || 0, watchHeld: s.watchHeld || 0, watchLost: s.watchLost || 0, watchBurnt: s.watchBurnt || 0, watchKills: s.watchKills || 0, watchWarm: Math.round(s.watchWarm || 0), wispUp: s.wispN || 0, murks: s.murks || 0, murkLost: s.murkLost || 0, murkFound: s.murkFound || 0, murkBest: Math.max(s.murkBest || 0, s.murk ? s.murk.most : 0), wispCaught: s.wispCaught || 0, wispChains: s.wispChains || 0, wispBurnt: s.wispBurnt || 0, wispKills: s.wispKills || 0, allyShots: s.allyShots || 0, allyKills: s.allyKills || 0, wards: s.wardsPicked || 0, wardBlocks: s.wardBlocks || 0, mirages: s.mirages || 0, mirageMost: s.mirageMost || 0, mirageSlowed: s.mirageSlowed || 0, heelOn: (s.challenges || []).includes('heels') ? 1 : 0, avalHits: s.avalHits || 0, buried: s.buried || 0, avalBest: s.avalBest || 0, caves: s.caves || 0, caveHits: s.caveHits || 0, caveBest: s.caveBest || 0, caveKills: s.caveKills || 0, funnels: s.funnels || 0, funnelHits: s.funnelHits || 0, funnelKills: s.funnelKills || 0, funnelBest: s.funnelBest || 0, gulped: s.gulped || 0, gemsBack: s.gemsBack || 0, xpTotal: s.xpTotal || 0, rolls, snowhits, crushed, casts, hooked, mimics, mimicsDown: s.mimicsDown || 0, rings, snared, stings, stung, cuts, latched, shook, nests, dives, diveHits: s.diveHits || 0, lit, hornups, hornstops, crawlcuts, chains: s.chains || 0, faces: s.faces || 0, songHits: s.songHits || 0, songsCut: s.songsCut || 0, songsMissed: s.songsMissed || 0, crawlSplit: s.crawlSplit || 0, chainsClean: s.chainsClean || 0, songsNipped: s.songsNipped || 0, horns: s.horns || 0, tshook: s.ticksShook || 0, dodges: s.dodges || 0, melted: s.melted || 0, blown: s.blown || 0, lv: s.level, hurtBy: s.hurtBy || {}, lastHurt: s.lastHurt || null, alarms: s.alarms || 0, alarmBest: s.alarmBest || 0, tides: s.tides || 0, tidesDry: s.tidesDry || 0, winds: s.winds || 0, windBest: s.windBest || 0, untouched: s.mapId === 'dunes' && !(s.diveHits > 0) && s.t >= 600 ? 1 : 0, quiet: s.mapId === 'ruins' && !(s.horns > 0) && s.t >= 600 ? 1 : 0, drunk: Math.round(s.drunk || 0), dashes: s.dashes || 0, feather: s.passives.feather || 0, revenges: s.revenges || 0, shellLv: (s.passives || {}).shell || 0, shellTurned: s.shellTurned || 0, sporeOwn: s.weapons.some(w => w.id === 'spores' || w.id === 'mycel') ? 1 : 0, soulOwn: s.weapons.some(w => w.id === 'souls' || w.id === 'soulfire') ? 1 : 0, threadOwn: s.weapons.some(w => w.id === 'thread' || w.id === 'web') ? 1 : 0, shackles: s.shackles || 0, shackMiss: s.shackMiss || 0, shackSnaps: s.shackSnaps || 0, shackOpen: s.shackOpen || 0, shackFall: s.shackFall || 0, shackDrag: Math.round(s.shackDrag || 0), shackTaut: +(s.shackTaut || 0).toFixed(1), shackHeld: +(s.shackHeld || 0).toFixed(1), gyreUp: s.gyreUp || 0, gyreChips: s.gyreChips || 0, gyreBroken: s.gyreBroken || 0, gyreRegrown: s.gyreRegrown || 0, gyreHits: s.gyreHits || 0, ravenOwn: s.weapons.some(w => w.id === 'raven' || w.id === 'seers') ? 1 : 0, kiteOwn: s.weapons.some(w => w.id === 'kite' || w.id === 'dragonkite') ? 1 : 0, dragonKite: s.weapons.some(w => w.id === 'dragonkite') ? 1 : 0, kiteCuts: s.kiteCuts || 0, kiteFrights: s.kiteFrights || 0, stakeOwn: s.weapons.some(w => w.id === 'stakes' || w.id === 'stockade') ? 1 : 0, bubbleOwn: s.weapons.some(w => w.id === 'bubble' || w.id === 'froth') ? 1 : 0, froth: s.weapons.some(w => w.id === 'froth') ? 1 : 0,
    crownOwn: s.weapons.some(w => w.id === 'crown' || w.id === 'diadem') ? 1 : 0, diadem: s.weapons.some(w => w.id === 'diadem') ? 1 : 0, ...Object.fromEntries(['crownShards', 'crownGems', 'crownLost', 'crownHits', 'crownKills', 'crownHome', 'crownSplits', 'crownKidKills', 'crownSelfN'].map(k => [k, s[k] || 0])),
    lassoOwn: s.weapons.some(w => w.id === 'lasso' || w.id === 'noose') ? 1 : 0, noose: s.weapons.some(w => w.id === 'noose') ? 1 : 0, ...Object.fromEntries(['lassoCaught', 'lassoHits', 'lassoSplash', 'lassoKills', 'lassoBound', 'lassoGems', 'lassoSpins', 'lassoSwept'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['snzN', 'snzHits', 'snzKills', 'snzF', 'snzBest', 'snzShots', 'snzBless', 'snzHeal'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['rubN', 'rubCuffs', 'rubBest', 'rubTurned', 'rubHits', 'rubKills', 'rubHeal', 'rubShook', 'rubOwn'].map(q => [q, s[q]])),
    ...Object.fromEntries(['dsyN', 'dsyPet', 'dsyHeld', 'dsyAuto', 'dsyKinds', 'dsyHits', 'dsyKills', 'dsyBest', 'dsyLove', 'dsyHeal', 'dsyTaken', 'dsyW'].map(q => [q, s[q]])),
    ...Object.fromEntries(['slmN', 'slmWay', 'slmEarly', 'slmHits', 'slmKills', 'slmBest', 'slmGrew'].map(q => [q, s[q]])),
    ...Object.fromEntries(['eglN', 'eglHead', 'eglTail', 'eglAuto', 'eglBig', 'eglDive', 'eglHits', 'eglCaught', 'eglBest', 'eglKills'].map(q => [q, s[q]])),
    gstLog: s.gstLog || null, ...Object.fromEntries(['gstN', 'gstAuto', 'gstHits', 'gstKills', 'gstPins', 'gstMeet', 'gstSwept', 'gstBest', 'gstMost', 'gstCakes', 'gstGold', 'gstGems'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['dwnN', 'dwnMet', 'dwnCaught', 'dwnHits', 'dwnPack', 'dwnKills', 'dwnBest', 'dwnShots', 'dwnGems'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['crnN', 'crnMiss', 'crnCaught', 'crnHits', 'crnKills', 'crnShots', 'crnRoad', 'crnGems', 'crnBest'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['depN', 'depBroke', 'depSat', 'depBest', 'depShots', 'depRoads', 'depPosts', 'depFull', 'depBack', 'depHits', 'depKills'].map(k => [k, s[k] || 0])),
    ...Object.fromEntries(['chinaN', 'chinaMiss', 'chinaPut', 'chinaBroke', 'chinaTouch', 'chinaSlip', 'chinaHits', 'chinaKills', 'chinaBest', 'chinaWhole', 'irisN', 'irisMiss', 'irisDrunk', 'irisKills', 'irisPass', 'irisBest', 'frogN', 'frogKills', 'saltN', 'saltMiss', 'saltTook', 'pileN', 'pileIn', 'pileKills', 'pileKicks', 'pileBest', 'pileDmg', 'pileBig', 'pileFelled', 'pileShots', 'cometN', 'cometFelled', 'cometHits', 'cometKills', 'cometBest', 'cometLit', 'cometBlows', 'forkN', 'forkTook', 'forkM', 'forkG', 'forkH', 'forkToll', 'forkHeal', 'forkCoins', 'forkHot'].map(k => [k, s[k] || 0])), ...Object.fromEntries(['bubbleN', 'bubbleCaught', 'bubbleBurst', 'bubbleFaded', 'bubblePops', 'bubbleSplash', 'bubbleKids', 'bubbleSqueeze', 'bubbleHeld'].map(k => [k, s[k] || 0])), stockade: s.weapons.some(w => w.id === 'stockade') ? 1 : 0, ...Object.fromEntries(['stakeRows', 'stakeHits', 'stakeRisen', 'stakeFoes', 'stakeBroken', 'stakeTrod', 'stakeSplint', 'stakeTwins', 'trapsSet', 'trapsSprung', 'trapsHeld', 'trapsRusted', 'trapKills', 'snaresLaid', 'snaresHero', 'snaresFoes', 'snareKills', 'placeN', 'placeEnter', 'hurlGrabs', 'hurls', 'hurlHits', 'hurlFoes', 'hurlKills', 'hurlDrops', 'rewindN', 'rewindHeal', 'rewindBroken', 'burrThrown', 'burrStuck', 'burrPeak', 'burrExtra', 'burrShed', 'leechXp', 'leechT', 'leechSpills', 'leechBack', 'tabBeats', 'tabSurged', 'tabBites', 'tabFalls', 'tabDazed', 'swaps', 'swapSnaps', 'swapCrowd', 'swapHurts', 'matN', 'matOpens', 'matFelled', 'matIn', 'matFoot', 'matBroke', 'matBursts', 'matHits', 'matKills', 'toyBreaks', 'toyRuns', 'toyHits', 'toyKills', 'shyRuns', 'shyTired', 'shyCaught', 'pouchSlow', 'pouchDrops', 'scarSum', 'scarPeak', 'scarHeals', 'yearTurns', 'yearSpring'].map(k => [k, s[k] || 0])), placeTime: Math.round(s.placeTime || 0), placeGold: Math.round(s.placeGold || 0), snaresOn: (s.challenges || []).includes('snares') ? 1 : 0, trapLv: (s.passives || {}).trap || 0, weaselLv: (s.passives || {}).weasel || 0, stasisLv: (s.passives || {}).stasis || 0, stasisN: s.stasisN || 0, stasisTime: +(s.stasisTime || 0).toFixed(1), ...Object.fromEntries(['weaselRuns', 'weaselGems', 'weaselXp'].map(k => [k, s[k] || 0])), ravenDives: s.ravenDives || 0, ravenPecks: s.ravenPecks || 0, ravenExec: s.ravenExec || 0, ravenGems: s.ravenGems || 0, webOwn: s.weapons.some(w => w.id === 'web') ? 1 : 0, threadPegs: s.threadPegs || 0, threadTwangs: s.threadTwangs || 0, threadHits: s.threadHits || 0, soulfire: s.weapons.some(w => w.id === 'soulfire') ? 1 : 0, soulsCaught: s.soulsCaught || 0, soulVolleys: s.soulVolleys || 0, soulFlames: s.soulFlames || 0, sporePuffs: s.sporePuffs || 0, sporeLayers: s.sporeLayers || 0, sporeFull: s.sporeFull || 0, poisonDmg: Math.round(s.poisonDmg || 0), poisonKills: s.poisonKills || 0, mycel: s.weapons.some(w => w.id === 'mycel') ? 1 : 0, kits: s.kitsOpened || 0, moons: s.moons || 0, moonXp: Math.round(s.moonXp || 0), rimes: s.rimes || 0, rimeSlowed: s.rimeSlowed || 0, sageLv: (s.passives || {}).chalice || 0, flintLv: (s.passives || {}).flint || 0, foxLv: (s.passives || {}).foxtail || 0, foxDodges: s.foxDodges || 0, flintLit: s.flintLit || 0, sageDoubles: s.sageDoubles || 0, sageXp: Math.round(s.sageXp || 0), xpAll: (() => { let a = s.xp; for (let l = 1; l < s.level; l++) a += S.CONFIG.xpForLevel(l); return Math.round(a); })(), pawLv: (s.passives || {}).paw || 0, pawTop: ((s.passives || {}).paw || 0) >= S.PASSIVES.paw.max ? 1 : 0, bumps: s.bumps || 0, beeStings: s.beeStings || 0, beeHops: s.beeHops || 0, stBest: s.streakBest || 0, stN: s.streaks || 0, stMarks: s.streakMarks || 0, stEnd: s.streak || 0, kills: s.kills, whirls: s.whirls || 0, whirlHits: s.whirlHits || 0, whirlFoes: s.whirlFoes || 0, bumpDmg: Math.round(s.bumpDmg || 0), bowlBest: s.bowlBest || 0, revengeDmg: Math.round(s.revengeDmg || 0), boons: Object.values(s.boons || {}).reduce((a, b) => a + b, 0), boonAt, omens: (s.omens || []).slice(),
    weapons: s.weapons.map(w => {
      const b = base(w.id);
      const kills = Object.entries(s.killsW || {}).filter(([k]) => base(k) === b).reduce((n, [, v]) => n + v, 0);   // Мастерство оружия
      return { id: b, share: (dmg[b] || 0) / total, dps: (dmg[b] || 0) / Math.max(1, s.t - got[b]), kills };
    }),
  };
}

// ---- parent: fan jobs out over child processes ----
function runAll(jobs) {
  const par = Math.max(1, Math.min(4, os.cpus().length));
  const out = new Array(jobs.length);
  let next = 0, done = 0;
  return new Promise((resolve, reject) => {
    const launch = () => {
      if (next >= jobs.length) return;
      const i = next++;
      execFile(process.execPath, [__filename, '--job', JSON.stringify(jobs[i])], { maxBuffer: 1 << 20 }, (err, stdout) => {
        if (err) return reject(err);
        out[i] = JSON.parse(stdout);
        process.stderr.write(`\r${++done}/${jobs.length}`);
        if (done === jobs.length) { process.stderr.write('\n'); resolve(out); } else launch();
      });
    };
    for (let k = 0; k < par; k++) launch();
  });
}

const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[(b.length - 1) >> 1] : 0; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const pad = (v, n) => String(v).padStart(n);

async function solo(runs, only) {
  const S = loadSim();
  const ids = Object.keys(S.WEAPONS).filter(id => !S.WEAPONS[id].evolved && (!only.length || only.includes(id)));
  const jobs = [];
  for (const weapon of ids) for (let r = 0; r < runs; r++) {
    jobs.push({ weapon, seed: r + 1, god: true, bot: 'circle', tmax: 900 });
    jobs.push({ weapon, seed: r + 1, god: false, bot: 'flee', tmax: 900 });
  }
  const res = await runAll(jobs);
  console.log('weapon       kills@5m  kills@15m   survival (median, s)');
  for (const id of ids) {
    const g = res.filter((r, i) => jobs[i].weapon === id && jobs[i].god);
    const m = res.filter((r, i) => jobs[i].weapon === id && !jobs[i].god);
    console.log(`${id.padEnd(10)} ${pad(Math.round(mean(g.map(r => r.k300))), 9)} ${pad(Math.round(mean(g.map(r => r.k900))), 10)} ${pad(median(m.map(r => r.t)), 12)}`);
  }
}

async function mix(runs, opts) {
  const jobs = [];
  for (let r = 0; r < runs; r++) jobs.push({ seed: r + 1 + (opts.seed0 || 0), hero: opts.hero, map: opts.map, chal: opts.chal, cfg: opts.cfg, bot: 'flee', smart: opts.smart,
    why: opts.why, hose: opts.hose, swing: opts.swing, photo: opts.photo, gossip: opts.gossip, weep: opts.weep, brush: opts.brush, rope: opts.rope, rod: opts.rod, sea: opts.sea, uzda: opts.uzda, zhmur: opts.zhmur, apple: opts.apple, divo: opts.divo, scamp: opts.scamp, leshy: opts.leshy, crock: opts.crock, kolob: opts.kolob, uhvat: opts.uhvat, skalka: opts.skalka, sieve: opts.sieve, oxo: opts.oxo, pan: opts.pan, paper: opts.paper, turnip: opts.turnip, saucer: opts.saucer, kasha: opts.kasha, milk: opts.milk, suma: opts.suma, knights: opts.knights, needle: opts.needle, stove: opts.stove, swatter: opts.swatter, seesaw: opts.seesaw, anvil: opts.anvil, swans: opts.swans, sled: opts.sled, trolley: opts.trolley, karavay: opts.karavay, joust: opts.joust, sphinx: opts.sphinx, sphinxGuess: opts.sphinxGuess, flax: opts.flax, flaxBlind: opts.flaxBlind, genie: opts.genie, genieBlind: opts.genieBlind, knife: opts.knife, knifeBlind: opts.knifeBlind, china: opts.china, rooster: opts.rooster, guest: opts.guest, eagle: opts.eagle, slumber: opts.slumber, daisy: opts.daisy, inside: opts.inside, crane: opts.crane, sneeze: opts.sneeze, depart: opts.depart, kubar: opts.kubar, gorodki: opts.gorodki, bow: opts.bow, domino: opts.domino, clack: opts.clack, goat: opts.goat, bayun: opts.bayun, pave: opts.pave, comb: opts.comb, clew: opts.clew, mitten: opts.mitten, pyatak: opts.pyatak, thimble: opts.thimble, stilt: opts.stilt, mantle: opts.mantle, balloon: opts.balloon, griefBlind: opts.griefBlind, chasmBlind: opts.chasmBlind, spudBlind: opts.spudBlind, vaultBlind: opts.vaultBlind, hedgeBlind: opts.hedgeBlind, cufBlind: opts.cufBlind, kntBlind: opts.kntBlind, pnkBlind: opts.pnkBlind, wrmBlind: opts.wrmBlind, tmax: opts.endless ? 3600 : 1200, endless: opts.endless, stove: opts.stove, stoveBlind: opts.stoveBlind, altars: opts.altars, beads: opts.beads, door: opts.door, lapta: opts.lapta, gate: opts.gate, organ: opts.organ, gateBlind: opts.gateBlind, captives: opts.captives, stareBlind: opts.stareBlind, beltBlind: opts.beltBlind, oddBlind: opts.oddBlind, apartBlind: opts.apartBlind, giantBlind: opts.giantBlind, castle: opts.castle, castleBlind: opts.castleBlind, lode: opts.lode, lodeBlind: opts.lodeBlind, lace: opts.lace, whistle: opts.whistle, floe: opts.floe, unwrap: opts.unwrap, laceBlind: opts.laceBlind, mime: opts.mime, mimeBlind: opts.mimeBlind, dune: opts.dune, hut: opts.hut, goose: opts.goose, rug: opts.rug, sword: opts.sword, league: opts.league, cloth: opts.cloth, fern: opts.fern, toy: opts.toy, matry: opts.matry, rugBlind: opts.rugBlind, keys: opts.keys, charm: opts.charm, wisps: opts.wisps, sail: opts.sail, mill: opts.mill, geyser: opts.geyser, spring: opts.spring, chalk: opts.chalk, lamps: opts.lamps, vein: opts.vein, caravan: opts.caravan, shaft: opts.shaft, snareBlind: opts.snareBlind, burrBlind: opts.burrBlind, harvBlind: opts.harvBlind, locBlind: opts.locBlind, hurlBlind: opts.hurlBlind, leopardBlind: opts.leopardBlind, place: opts.place, fork: opts.fork, comet: opts.comet, iris: opts.iris, salt: opts.salt, pendBlind: opts.pendBlind, moleBlind: opts.moleBlind, crowBlind: opts.crowBlind, plough: opts.plough, bank: opts.bank, shade: opts.shade, helm: opts.helm, dew: opts.dew, dewBlind: opts.dewBlind, wolfBlind: opts.wolfBlind, tea: opts.tea, drake: opts.drake, roll: opts.roll, mortar: opts.mortar, ban: opts.ban, dash: opts.dash, sidestep: opts.sidestep, give: opts.give, omen: opts.omen, meta: opts.meta });
  const res = await runAll(jobs);
  if (opts.endless) {
    const n = res.filter(r => r.night !== null), ts = n.map(r => r.night);
    console.log(`Вечная ночь: ${n.length} runs stayed after the win  time after the win: median ${median(ts)}s  max ${Math.max(0, ...ts)}s` +
      `  reached 20:00 ${n.filter(r => r.t >= 1200).length}  Lord beaten again ${n.filter(r => r.lords > 0).length}`);
  }
  const sum = k => res.reduce((a, r) => a + (r[k] || 0), 0);
  if (opts.why) whyTell(res);
  console.log(`runs ${runs}  median survival ${median(res.map(r => r.t))}s  finale (15:00) ${res.filter(r => r.t >= 900).length}  wins ${res.filter(r => r.won).length}  lanterns/min ${(mean(res.map(r => r.props / Math.max(1, r.t / 60)))).toFixed(1)}  vows ${sum('kept')}/${sum('sworn')}  dry rains ${sum('dry')}/${sum('rains')}  trampled ${sum('trampled')} in ${sum('herds')} herds (best herd per run: ${(() => { const b = res.map(r => r.herdBest || 0).sort((x, y) => x - y); return b.length ? `median ${b[b.length >> 1]}, max ${b[b.length - 1]}, 100+ in ${b.filter(x => x >= 100).length}` : '-'; })()})`);
  if (sum('rolls')) console.log(`snowballs ${sum('rolls')}  hit the hero ${sum('snowhits')}  foes crushed ${sum('crushed')}`);
  if (sum('casts')) console.log(`hooks cast ${sum('casts')}  hooked the hero ${sum('hooked')}`);
  if (sum('mimics')) console.log(`false lanterns woke ${sum('mimics')}  beaten ${sum('mimicsDown')}`);
  if (sum('rings')) console.log(`root rings ${sum('rings')}  held the hero ${sum('snared')}`);
  const om = {};   // Знамения: how often each was kept, and how those runs ended
  for (const r of res) for (const id of r.omens || []) { const o = om[id] || (om[id] = { n: 0, won: 0 }); o.n++; if (r.won) o.won++; }
  if (Object.keys(om).length) console.log('omens kept (runs, of them won): ' + Object.entries(om).map(([id, o]) => `${id} ${o.n}/${o.won}`).join('  '));
  const bo = res.filter(r => r.boonAt !== null);   // Сверх предела
  if (bo.length) console.log(`boons: in ${bo.length} runs, first at ${Math.round(median(bo.map(r => r.boonAt)))}s (median), ${(sum('boons') / bo.length).toFixed(1)} per such run`);
  if (sum('hungerOn')) { const st = res.filter(r => r.starved); console.log(`hunger: starved in ${st.length} runs, ${sum('starved')} s in all (per run, sorted: ${res.map(r => r.starved).sort((a, b) => a - b).join(' ')}), health lost ${sum('starveDmg')}, fullness eaten ${Math.round(sum('fed') / res.length)} a run`); }
  if (sum('hungerOn')) { const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1]; const rate = [], low = [];
    for (let m = 1; m <= 15; m++) { const k = res.filter(r => r.kpm.length > m).map(r => r.kpm[m] - r.kpm[m - 1]); if (k.length) rate.push(med(k)); const f = res.filter(r => r.lowFull.length > m - 1).map(r => Math.round(r.lowFull[m - 1])); if (f.length) low.push(med(f)); }
    console.log(`hunger: kills a minute (median) ${rate.join(' ')}; lowest fullness a minute (median) ${low.join(' ')}`); }
  {   // Серия: the longest streak a run, how many streaks of `show`+ a run ended, marks reached, the streak still running at the end
    const med = k => { const v = res.map(r => r[k] || 0).sort((a, b) => a - b); return v[v.length >> 1]; };
    console.log(`kill streaks (Серия): best a run median ${med('stBest')} (max ${Math.max(...res.map(r => r.stBest || 0))})  shown streaks ended a run median ${med('stN')}  marks ${sum('stMarks')}  still running at the end median ${med('stEnd')} of ${med('kills')} foes`);
  }
  if (sum('sailN')) console.log(`dunes sand yachts (Песчаная ладья): came ${sum('sailN')}  boarded ${sum('sailRides')}  left to the wind ${sum('sailGone')}  foes rammed ${sum('sailRams')} (${(sum('sailRams') / Math.max(1, sum('sailRides'))).toFixed(1)} a ride), rammed down ${sum('sailKills')}  most in a ride per run, sorted: ${res.map(r => r.sailBest || 0).sort((a, b) => a - b).join(' ')}`);
  if (sum('beeStings')) console.log(`bee swarms (Пчелиный рой) in ${res.filter(r => r.beeStings).length} runs  stings ${sum('beeStings')}  of them leaps on (Гнев улья) ${sum('beeHops')}`);
  if (sum('discThrows')) console.log(`mirror discs: flung ${sum('discThrows')} in ${res.filter(r => r.discThrows).length} runs  glanced off the edges ${sum('discGlances')} (${(sum('discGlances') / sum('discThrows')).toFixed(1)} a disc)  shots turned back by the evolution ${sum('discPearls')}`);
  if (sum('vineLatches')) console.log(`greedy vines: foes caught ${sum('vineLatches')} in ${res.filter(r => r.vineLatches).length} runs  sips ${sum('vineSips')}  health drunk back ${sum('vineHealed')} (${Math.round(sum('vineHealed') / res.filter(r => r.vineLatches).length)} a run)`);
  { const pr = res.filter(r => r.pawLv); if (pr.length) console.log(`bear paws (Медвежья лапа) in ${pr.length} runs (at the top level: ${pr.filter(r => r.pawTop).length}), foes knocked over ${sum('bumps')}, damage ${sum('bumpDmg')}, longest run of skittles per run, sorted: ${pr.map(r => r.bowlBest).sort((a, b) => a - b).join(' ')}; won ${pr.filter(r => r.won).length}`); }
  { const fx = res.filter(r => r.foxLv); if (fx.length) console.log(`fox tails (Лисий хвост) in ${fx.length} runs (at 5: ${fx.filter(r => r.foxLv >= 5).length}): blows dodged ${sum('foxDodges')}, per run, sorted: ${fx.map(r => r.foxDodges).sort((a, b) => a - b).join(' ')}; won ${fx.filter(r => r.won).length}`); }
  { const lr = res.filter(r => r.threadOwn); if (lr.length) console.log(`silver threads (Серебряная нить) in ${lr.length} runs (Поющая сеть in ${lr.filter(r => r.webOwn).length}): pegs ${sum('threadPegs')}, rang ${sum('threadTwangs')} times, ${sum('threadHits')} foes struck (${(sum('threadHits') / Math.max(1, sum('threadTwangs'))).toFixed(1)} a ring); won ${lr.filter(r => r.won).length}`); }
  { const lr = res.filter(r => r.soulOwn); if (lr.length) console.log(`soul lanterns (Фонарь душ) in ${lr.length} runs (Негасимый фонарь in ${lr.filter(r => r.soulfire).length}): souls caught ${sum('soulsCaught')}, volleys ${sum('soulVolleys')}, flames ${sum('soulFlames')} (${(sum('soulFlames') / Math.max(1, sum('soulVolleys'))).toFixed(1)} a volley); won ${lr.filter(r => r.won).length}`); }
  { const pr = res.filter(r => r.sporeOwn); if (pr.length) console.log(`puffballs (Гриб-пылевик) in ${pr.length} runs (Грибница in ${pr.filter(r => r.mycel).length}): clouds ${sum('sporePuffs')}, layers of poison laid ${sum('sporeLayers')}, foes brought to the most layers ${sum('sporeFull')}, poison dealt ${sum('poisonDmg')} and finished ${sum('poisonKills')} foes; won ${pr.filter(r => r.won).length}`); }
  { const fr = res.filter(r => r.flintLv); if (fr.length) console.log(`flint (Огниво) in ${fr.length} runs (at 5: ${fr.filter(r => r.flintLv >= 5).length}): foes set alight ${fr.reduce((a, r) => a + r.flintLit, 0)}, per run, sorted: ${fr.map(r => r.flintLit).sort((a, b) => a - b).join(' ')}; won ${fr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.rimes); if (rr.length) console.log(`frost (Иней) in ${rr.length} runs: bursts ${rr.reduce((a, r) => a + r.rimes, 0)}, foes slowed per burst ${(rr.reduce((a, r) => a + r.rimeSlowed, 0) / Math.max(1, rr.reduce((a, r) => a + r.rimes, 0))).toFixed(1)}; won ${rr.filter(r => r.won).length}`); }
  { const kr = res.filter(r => r.kits); if (kr.length) console.log(`travel packs (Походный мешок) opened ${kr.reduce((a, r) => a + r.kits, 0)} in ${kr.length} runs; won ${kr.filter(r => r.won).length}`); }
  { const cr = res.filter(r => r.sageLv); if (cr.length) { const xp = cr.reduce((a, r) => a + r.xpAll, 0), add = cr.reduce((a, r) => a + r.sageXp, 0);
    console.log(`sage's cups (Чаша мудреца) in ${cr.length} runs (at 5: ${cr.filter(r => r.sageLv >= 5).length}), crystals counted twice ${cr.reduce((a, r) => a + r.sageDoubles, 0)}, xp they added ${Math.round(add / Math.max(1, xp - add) * 100)}% over the rest, level at the end per run, sorted: ${cr.map(r => r.lv).sort((a, b) => a - b).join(' ')}; won ${cr.filter(r => r.won).length}`); } }
  { const sr = res.filter(r => r.shellLv); if (sr.length) console.log(`pearl shells (Перламутровая раковина) in ${sr.length} runs (at 5: ${sr.filter(r => r.shellLv >= 5).length}), shots turned back ${sum('shellTurned')}, per run, sorted: ${sr.map(r => r.shellTurned).sort((a, b) => a - b).join(' ')}; won ${sr.filter(r => r.won).length}`); }
  if (sum('eggsLaid')) console.log(`ash brooders' eggs: laid ${sum('eggsLaid')} (${res.filter(r => r.eggsLaid).length} runs), hatched ${sum('eggsHatched')} (${(100 * sum('eggsHatched') / sum('eggsLaid')).toFixed(0)}%), cinders out of them ${sum('eggsHatched') * 3}`);
  if (sum('blasts') + sum('blastsFelled')) console.log(`ash bloaters (Жаробрюх): burst by their own fuse ${sum('blasts')} (on the hero ${sum('blastHits')}), felled first ${sum('blastsFelled')}; foes the fire killed ${sum('blastKills')}`);
  if (sum('gasUps')) console.log(`mine gas: ${sum('gasUps')} seeps (${3 * sum('gasUps')} clouds), burst ${sum('gasBooms')}, hurt the hero ${sum('gasHits')}, foes felled ${sum('gasKills')}; best burst per run, sorted: ${res.map(r => r.gasBest).sort((x, y) => x - y).join(' ')}`);
  if (sum('cones')) console.log(`forest squirrels (Белка-шишкомёт): cones ${sum('cones')} (${res.filter(r => r.cones).length} runs), bounced on ${sum('coneHops')}, struck the hero ${sum('coneHits')} (${(100 * sum('coneHits') / sum('cones')).toFixed(0)}%), of them on the bounce ${sum('coneHopHits')}`);
  if (sum('boulders')) console.log(`guardian boulders ${sum('boulders')} (${res.filter(r => r.boulders).length} runs)  struck the hero ${sum('boulderHits')} (${(100 * sum('boulderHits') / sum('boulders')).toFixed(0)}%)`);
  { const mr = res.filter(r => r.moons); if (mr.length) console.log(`blood moon (Кровавая луна) in ${mr.length} runs: ${sum('moons')} moonrises, ${sum('moonXp')} extra xp (${Math.round(sum('moonXp') / Math.max(1, sum('xpAll')) * 100)}% of all xp); won ${mr.filter(r => r.won).length}`); }
  if (sum('closeOn')) console.log(`tight ring (Тесный круг): ${sum('closeBurns')} burns outside the ring in ${res.filter(r => r.closeBurns).length} of ${sum('closeOn')} runs, ${Math.round(sum('closeOutT'))} s outside in all (median a run ${median(res.filter(r => r.closeOn).map(r => Math.round(r.closeOutT)))} s)`);
  if (sum('numbs')) console.log(`frost witches (Ледяная ворожея): the hero numbed ${sum('numbs')} times in ${res.filter(r => r.numbs).length} runs, ${Math.round(sum('numbTime'))} s with numb hands in all (median a run where numbed ${median(res.filter(r => r.numbs).map(r => Math.round(r.numbTime)))} s)`);
  if (sum('lagShots')) console.log(`viscous elites (Вязкая элита) in ${res.filter(r => r.lagShots).length} runs: the hero's shots slowed in their circles ${sum('lagShots')}`);
  if (sum('stoveSeen')) console.log(`walking stoves (Печь-погорелица): came ${sum('stoveSeen')} (${res.filter(r => r.stoveSeen).length} runs), felled ${sum('stoveFelled')}; breaths ${sum('stoveBreaths')} (${sum('stoveHungry')} for nothing), eaten ${sum('stoveEaten')}; burst ${sum('stoveFull')}, struck ${sum('stoveStruck')}, felled by it ${sum('stoveKills')}; loaves ${sum('stoveBaked')}, taken ${sum('stoveLoaves')}; he was swallowed ${sum('stoveBites')}, coals ${sum('stoveCoals')}, burnt ${sum('stoveBurns')}; hurt ${Math.round(sum('stoveHurt'))}, last blow ${res.filter(r => !r.won && r.lastHurt === 'stove').length}; burst, by run: ${res.map(r => r.stoveFull).sort((a, b) => b - a).join(' ')}`);
  if (sum('flxSeen')) console.log(`noon maids (Полудница): came ${sum('flxSeen')} (${res.filter(r => r.flxSeen).length} runs), signs told ${sum('flxTold')} (the flax held ${sum('flxHeld')}), tales told out ${sum('flxDone')}, rages ${sum('flxWraths')}; mown down ${sum('flxReaped')} (${(sum('flxReaped') / Math.max(1, sum('flxDone'))).toFixed(1)} a tale), felled ${sum('flxKills')}, shirts took ${Math.round(sum('shirtTook'))}; strokes in a rage ${sum('flxSlashes')}, on the hero ${sum('flxHits')} (hurt ${Math.round(sum('flxHurt'))}), on foes ${sum('flxCuts')}, left ${sum('flxLeft')}  tales a run, sorted: ${res.map(r => r.flxDone).sort((a, b) => a - b).join(' ')}  most mown at once: ${res.map(r => r.flxBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('jinSeen')) console.log(`genies (Джинн): came ${sum('jinSeen')} (${res.filter(r => r.jinSeen).length} runs), out of the lamp ${sum('jinOuts')}, clapped ${sum('jinClaps')} (on the hero ${sum('jinHit')}, on foes ${sum('jinFoes')}), hurt ${Math.round(sum('jinHurt'))}; lamps rubbed ${sum('jinRubs')}, sunk ${sum('jinLost')}; wishes: health ${sum('jinHeals')} (${Math.round(sum('jinHealed'))}), claps ${sum('jinSmites')} on ${sum('jinSmote')} foes, riches ${sum('jinGifts')}; felled by the palms ${sum('jinKills')}; lamps rubbed by run: ${res.map(r => r.jinRubs).sort((a, b) => b - a).join(' ')}; most under one clap: ${res.map(r => r.jinBest).sort((a, b) => b - a).join(' ')}`);
  if (sum('vlkSeen')) console.log(`knife in the stump (Волкодлак): came ${sum('vlkSeen')} (${res.filter(r => r.vlkSeen).length} runs), turned wolf ${sum('vlkTurns')}, sprang ${sum('vlkLeaps')} (bit ${sum('vlkBites')}), lay down and rose ${sum('vlkFalls')}; knives pulled ${sum('vlkPulls')}, struck ${sum('vlkCuts')} foes, felled ${sum('vlkKills')}; spells run out ${sum('vlkLapsed')}, wolves felled for good without it ${sum('vlkSpent')}, felled in all ${sum('vlkFelled')}; hurt ${Math.round(sum('vlkHurt'))}; most by one knife, by run: ${res.map(r => r.vlkBest).sort((a, b) => b - a).join(' ')}`);
  if (sum('hosSeen')) { const F = Math.max(1, sum('hosFlights')); console.log(`firemen (Костяной пожарный): came ${sum('hosSeen')} (${res.filter(r => r.hosSeen).length} of ${res.length} runs), felled ${sum('hosFelled')}; hoses laid ${sum('hosSets')}, wound up again ${sum('hosIdle')}; stood on ${sum('hosStands')}, squirts ${sum('hosSquirts')}, flights ${sum('hosFlights')} (swollen whole ${sum('hosFull')}); a flight: struck ${(sum('hosHits') / F).toFixed(1)}, felled ${(sum('hosKills') / F).toFixed(1)}; stung him ${sum('hosStings')}, shoved ${Math.round(sum('hosShove'))}, health lost to them ${Math.round(sum('hosHurt'))}; foes soaked ${sum('hosWet')}, fires out ${sum('hosQuench')}, thrown by leaks ${sum('hosLeaks')}, health mended ${Math.round(sum('hosMend'))}; most struck in a flight, by run: ${res.map(r => r.hosBest).sort((a, b) => b - a).join(' ')}`); }
  if (sum('mumSeen')) console.log(`mummies (Мумия-размотайка): came ${sum('mumSeen')} (${res.filter(r => r.mumSeen).length} of ${res.length} runs), felled ${sum('mumFelled')}; bandages thrown ${sum('mumThrows')}, caught him ${sum('mumTies')}, missed ${sum('mumMiss')}; turns paid out ${sum('mumCoils')}, foes struck ${sum('mumHits')}, felled ${sum('mumKills')}, tripped ${sum('mumTrips')}; he was wound up ${sum('mumWound')}, health lost to them ${Math.round(sum('mumHurt'))}; unwound ${sum('mumBared')}, laughed at by ${sum('mumLaughs')}, health mended ${Math.round(sum('mumMend'))}; unwound, by run: ${res.map(r => r.mumBared).sort((a, b) => b - a).join(' ')}`);
  if (sum('ermSeen')) console.log(`figure skaters (Горностай-фигурист): came ${sum('ermSeen')} (${res.filter(r => r.ermSeen).length} of ${res.length} runs), felled ${sum('ermFelled')}; rings begun ${sum('ermRings')}, closed ${sum('ermShut')}, foes sunk ${sum('ermSunk')} (${(sum('ermSunk') / (sum('ermShut') || 1)).toFixed(1)} each), felled ${sum('ermKills')}, the hero sunk ${sum('ermHits')}, health lost to him ${Math.round(sum('ermHurt'))}; tripped ${sum('ermTrips')}, bowled over ${sum('ermBowled')} (${(sum('ermBowled') / (sum('ermTrips') || 1)).toFixed(1)} each); marks of 6,0: ${sum('ermSix')}; most in one floe, by run: ${res.map(r => r.ermBest).sort((a, b) => b - a).join(' ')}; 6,0 by run: ${res.map(r => r.ermSix).sort((a, b) => b - a).join(' ')}; tripped, by run: ${res.map(r => r.ermTrips).sort((a, b) => b - a).join(' ')}; most by one roll: ${res.map(r => r.ermRoll).sort((a, b) => b - a).join(' ')}`);
  if (sum('rakSeen')) console.log(`crayfish (Рак-свистун): came ${sum('rakSeen')} (${res.filter(r => r.rakSeen).length} of ${res.length} runs), felled ${sum('rakFelled')}; whistles ${sum('rakBlown')}, foes carried ${sum('rakSwept')} (${(sum('rakSwept') / (sum('rakBlown') || 1)).toFixed(1)} each), into the hero ${sum('rakHits')}, health lost to him ${Math.round(sum('rakHurt'))}; shoved off ${sum('rakShoved')}, blasts of the hero's own ${sum('rakOwn')}, foes carried ${sum('rakOwnSwept')} (${(sum('rakOwnSwept') / (sum('rakOwn') || 1)).toFixed(1)} each), felled ${sum('rakKills')}; most by one blast, by run: ${res.map(r => r.rakBest).sort((a, b) => b - a).join(' ')}; shoved, by run: ${res.map(r => r.rakShoved).sort((a, b) => b - a).join(' ')}`);
  if (sum('lacSeen')) console.log(`lace-makers (Кружевница): came ${sum('lacSeen')} (${res.filter(r => r.lacSeen).length} of ${res.length} runs), felled ${sum('lacFelled')}; casts ${sum('lacCasts')}, threads ${sum('lacThreads')}, snapped ${sum('lacCut')} (${(100 * sum('lacCut') / (sum('lacThreads') || 1)).toFixed(0)}%), felled by that ${sum('lacKills')}, she tangled ${sum('lacTangles')} times, foes that fell with her ${sum('lacFell')}; leaps ${sum('lacJumps')}, hits on the hero ${sum('lacHits')}, health lost to her ${Math.round(sum('lacHurt'))}; snapped by run: ${res.map(r => r.lacCut).sort((a, b) => b - a).join(' ')}`);
  if (sum('lodSeen')) console.log(`lodestone beetles (Железняк): came ${sum('lodSeen')} (${res.filter(r => r.lodSeen).length} runs), felled ${sum('lodFelled')}; hums ${sum('lodCalls')} (in vain ${sum('lodVain')}), casts ${sum('lodCasts')}  foes struck ${sum('lodStruck')} (${(sum('lodStruck') / Math.max(1, sum('lodCalls'))).toFixed(1)} a hum), slain ${sum('lodKills')}, most by one piece ${Math.max(...res.map(r => r.lodBest || 0))}  on him ${sum('lodHits')} (health lost to him ${sum('lodHurt').toFixed(0)})  picked up ${sum('lodPicked')}, shed as coins ${sum('lodShed')}`);
  if (sum('mimeSeen')) console.log(`crystal dancers (Передразница): came ${sum('mimeSeen')} (${res.filter(r => r.mimeSeen).length} runs), felled ${sum('mimeFelled')}; dances ${sum('mimeDances')}: broken on the crowd ${sum('mimeBroke')}, dashed through ${sum('mimeDashed')}, walked into ${sum('mimeBumps')}, danced out ${sum('mimeOver')}; cut ${sum('mimeCuts')} foes, felled ${sum('mimeKills')}; bursts ${sum('mimeBursts')} struck ${sum('mimeStruck')}; splinters ${sum('mimeShards')}; hurt ${Math.round(sum('mimeHurt'))}; broken on the crowd, by run: ${res.map(r => r.mimeBroke).sort((a, b) => b - a).join(' ')}`);
  if (sum('castleSeen')) console.log(`stone towers (Каменная тура): came ${sum('castleSeen')} (${res.filter(r => r.castleSeen).length} runs), felled ${sum('castleFelled')}; slides ${sum('castleRuns')}, struck the hero ${sum('castleHits')}, hurt ${Math.round(sum('castleHurt'))}; crushed ${sum('castleTrod')} foes, felled ${sum('castleKills')}, lanterns ${sum('castleProps')}, cracks ${sum('castleCracks')}; most felled in one slide, by run: ${res.map(r => r.castleBest).sort((a, b) => b - a).join(' ')}`);
  if (sum('whirls')) console.log(`ruins convicts' whirls ${sum('whirls')} (${res.filter(r => r.whirls).length} runs)  struck the hero ${sum('whirlHits')} (${(100 * sum('whirlHits') / sum('whirls')).toFixed(0)}%)  struck their own ${sum('whirlFoes')}`);
  if (sum('blows')) console.log(`sand blowers' blasts ${sum('blows')} (${res.filter(r => r.blows).length} runs)  caught the hero ${sum('blowHits')}  pushed him ${sum('blownBy')} in all (${(sum('blownBy') / Math.max(1, sum('blowHits'))).toFixed(0)} a blast that caught him)`);
  if (sum('ringWaves')) console.log(`quartz ringers' rings ${sum('ringWaves')} (${res.filter(r => r.ringWaves).length} runs)  struck the hero ${sum('ringHits')}  let by through an opening ${sum('ringGaps')}`);
  if (sum('twinSwaps') || sum('twinPops')) console.log(`twin elites (Двоящаяся элита) in ${res.filter(r => r.twinSwaps || r.twinPops).length} runs: doubles burst ${sum('twinPops')}  places swapped ${sum('twinSwaps')}`);
  if (res.some(r => r.spillLv)) console.log(`vial sparks (Искра в склянке) in ${res.filter(r => r.spillLv).length} runs (at 5: ${res.filter(r => r.spillLv >= 5).length}): sparks ${sum('joltN')}, dealt ${sum('joltDmg')} (per run, sorted: ${res.filter(r => r.spillLv).map(r => r.joltDmg).sort((x, y) => x - y).join(' ')}), felled ${sum('joltKills')}, fizzled ${sum('joltLost')}, longest chain ${Math.max(...res.map(r => r.joltBest))}; won ${res.filter(r => r.spillLv && r.won).length}`);
  if (res.some(r => r.temperLv)) console.log(`tempered heads (Калёный наконечник) in ${res.filter(r => r.temperLv).length} runs (at 5: ${res.filter(r => r.temperLv >= 5).length}): shots flew on ${sum('tempers')}, per run, sorted: ${res.filter(r => r.temperLv).map(r => r.tempers).sort((x, y) => x - y).join(' ')}; most through one shot ${Math.max(...res.map(r => r.temperBest))}; won ${res.filter(r => r.temperLv && r.won).length}`);
  if (res.some(r => r.dreadLv)) console.log(`scaring masks (Страшная личина) in ${res.filter(r => r.dreadLv).length} runs (at 5: ${res.filter(r => r.dreadLv >= 5).length}): foes scared off ${sum('frights')}, per run, sorted: ${res.filter(r => r.dreadLv).map(r => r.frights).sort((x, y) => x - y).join(' ')}; won ${res.filter(r => r.dreadLv && r.won).length}`);
  { const rr = res.filter(r => r.lampsOn); if (rr.length) console.log(`lantern light (Свет фонарей) in ${rr.length} runs (won ${rr.filter(r => r.won).length}): finds ${rr.reduce((a, r) => a + r.lampFinds, 0)}, lanterns broken ${rr.reduce((a, r) => a + r.propsBroken, 0)}`); }
  if (sum('salN')) { const rr = res.filter(r => r.salN); console.log(`fireworks (Потешные огни): ${sum('salN')} in ${rr.length} runs, rockets ${sum('salSet')}, rows ${sum('salSeq')}, foes that stared ${sum('salSeen')} (${(sum('salSeen') / Math.max(1, sum('salSeq'))).toFixed(1)} a row), struck by sparks ${sum('salHits')}, by the Firebird ${sum('salBirdHits')}, felled ${sum('salKills')}; Firebirds ${sum('salBirds')}; the most at one row per run, sorted: ${rr.map(r => r.salBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('leagueN')) { const rr = res.filter(r => r.leagueN), N = sum('leagueN'); console.log(`seven-league boots (Сапоги-скороходы): ${N} in ${rr.length} runs, strides ${sum('leagueSteps')} (${(sum('leagueSteps') / N).toFixed(1)} a pair), on foes ${sum('leagueFull')} (${Math.round(100 * sum('leagueFull') / Math.max(1, sum('leagueSteps')))}%), rows broken ${sum('leagueBroke')}, seven-league ones ${sum('leagueSevens')}, struck ${sum('leagueHits')}, felled ${sum('leagueKills')} (${(sum('leagueKills') / N).toFixed(1)}); by themselves ${sum('leagueSolo')} steps on ${sum('leagueSoloHits')}; the longest row per run, sorted: ${rr.map(r => r.leagueBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('muhN')) { const rr = res.filter(r => r.muhN), N = sum('muhN'), B = sum('muhBait'), D = rr.map(r => r.muhBest).sort((a, b) => b - a), q = k => (sum(k) / N).toFixed(1); console.log(`flies (Мухобойка): ${N} in ${rr.length} runs; a fly: blows ${q('muhSlaps')}, struck ${q('muhHits')}, felled ${q('muhKills')}; lured down ${q('muhBait')} (${(sum('muhBaitHits') / (B || 1)).toFixed(1)} under each, the others ${((sum('muhHits') - sum('muhBaitHits')) / (sum('muhSlaps') - B || 1)).toFixed(1)}), on his own head ${q('muhOwn')}, at nobody ${q('muhEmpty')}, health lost ${Math.round(sum('muhLost'))}; the most at one blow, by run: ${D.join(' ')}`); }
  if (sum('emlN')) { const rr = res.filter(r => r.emlN), N = sum('emlN'), D = rr.map(r => r.emlBest).sort((a, b) => b - a), q = k => (sum(k) / N).toFixed(1); console.log(`Емелина печь: ${N} stoves in ${rr.length} runs; a stove: run over ${q('emlHits')}, felled ${q('emlKills')}, wishes ${q('emlWish')}, hot ${q('emlHot')}, splashed ${q('emlPails')}, chopped ${q('emlAxe')}, by the sledge ${q('emlSled')}, by the soot ${q('emlBurst')}, loaves ${q('emlPies')}, health by them ${q('emlAte')}, wounds eased by ${q('emlEased')}; best ride of a run ${D.join(' ')}`); }
  if (sum('kosN')) { const rr = res.filter(r => r.kosN), N = sum('kosN'), Z = Math.max(1, sum('kosSnaps')), D = rr.map(r => r.kosBest).sort((a, b) => b - a); console.log(`Кощеев ларец: ${N} caskets in ${rr.length} runs; hares caught ${sum('kosHares')}, eggs caught ${sum('kosEggs')}, smashed ${sum('kosSplats')}, needles broken ${sum('kosSnaps')}, lost ${sum('kosLost')}; a casket: leaps ${(sum('kosHops') / N).toFixed(1)}, marked ${(sum('kosMarks') / N).toFixed(1)}, passed on ${(sum('kosPassed') / N).toFixed(1)}, more by that ${(sum('kosMore') / N).toFixed(1)}; a needle: struck ${(sum('kosStruck') / Z).toFixed(1)}, slain ${(sum('kosKills') / Z).toFixed(1)}, gold ${(sum('kosGold') / Z).toFixed(1)}; best needle of a run ${D.join(' ')}`); }
  if (sum('btrN')) { const rr = res.filter(r => r.btrN), N = sum('btrN'), D = rr.map(r => r.btrBest).sort((a, b) => b - a); console.log(`thirty-three knights (Тридцать три богатыря): ${N} squads in ${rr.length} runs; a squad: stabs ${(sum('btrHits') / N).toFixed(1)}, washed away ${(sum('btrWashed') / N).toFixed(1)}, slain ${(sum('btrKills') / N).toFixed(1)}, men lost ${(sum('btrFell') / N).toFixed(1)}, gone home ${(sum('btrHome') / N).toFixed(1)}, shots caught ${(sum('btrShots') / N).toFixed(1)}, rings ${(sum('btrRings') / N).toFixed(1)}; most by one squad, by run: ${D.join(' ')}`); }
  if (sum('dvoN')) { const rr = res.filter(r => r.dvoN), N = sum('dvoN'), D = rr.map(r => r.dvoBest).sort((a, b) => b - a); console.log(`two out of the sack (Двое из сумы): ${N} in ${rr.length} runs, passes ${(sum('dvoPass') / N).toFixed(1)} a sack, balls ${(sum('dvoBalls') / N).toFixed(1)}, struck by a ball ${(sum('dvoHits') / N).toFixed(1)}, by a cudgel ${(sum('dvoBeats') / N).toFixed(1)}, slain ${(sum('dvoKills') / N).toFixed(1)}, bursts ${(sum('dvoBursts') / N).toFixed(1)}; most by one pair, by run: ${D.join(' ')}`); }
  if (sum('mlkN')) { const rr = res.filter(r => r.mlkN), N = Math.max(1, sum('mlkN')); console.log(`jugs of milk (Крынка молока): ${sum('mlkN')} in ${rr.length} runs, foes carried off ${sum('mlkHeld')} (${(sum('mlkHeld') / N).toFixed(1)} a jug, most ${Math.max(...rr.map(r => r.mlkBest))}), struck ${sum('mlkHits')}, slain ${sum('mlkKills')} (${(sum('mlkKills') / N).toFixed(1)} a jug), elites struck ${sum('mlkShy')}, churned to butter ${sum('mlkButters')}, gold ${sum('mlkGold')}, health drunk ${(sum('mlkDrunk') / N).toFixed(1)} a jug`); }
  if (sum('kasN')) { const rr = res.filter(r => r.kasN), N = Math.max(1, sum('kasN')), M = Math.max(1, sum('kasStops')); console.log(`porridge pots (Горшочек каши): ${sum('kasN')} in ${rr.length} runs, told to stop ${sum('kasStops')} (${sum('kasLate')} in the last seconds), boiled over ${sum('kasOver')} (${sum('kasFed')} foes fed), foes dragged in ${sum('kasHeld')} (${(sum('kasHeld') / M).toFixed(1)}), struck ${sum('kasHits')} (${(sum('kasHits') / M).toFixed(1)} a pot told to stop), felled ${sum('kasKills')} (${(sum('kasKills') / M).toFixed(1)}), health eaten ${sum('kasAte').toFixed(0)}, coins ${sum('kasGold')}; most by one per run, sorted: ${rr.map(r => r.kasBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('sauN')) { const rr = res.filter(r => r.sauN), N = Math.max(1, sum('sauN')); console.log(`saucers (Яблочко на блюдечке): ${sum('sauN')} in ${rr.length} runs, foes struck ${sum('sauHits')} (${(sum('sauHits') / N).toFixed(1)} a saucer), felled ${sum('sauKills')} (${(sum('sauKills') / N).toFixed(1)}), the rim rang ${sum('sauClangs')} (${(sum('sauClangs') / N).toFixed(1)}) and struck ${sum('sauRang')}, shots crushed ${sum('sauShots')}, ripe ${sum('sauRipe')}, health eaten ${Math.round(sum('sauAte'))}, crystals ${sum('sauSeeds')}; the most by one apple per run, sorted: ${rr.map(r => r.sauBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('turN')) { const rr = res.filter(r => r.turN), N = Math.max(1, sum('turN')); console.log(`turnips (Репка): ${sum('turN')} in ${rr.length} runs, took hold ${sum('turJoined')} (${(sum('turJoined') / N).toFixed(1)} a turnip), his tugs too soon ${sum('turTugs')}, pulled out with him ${sum('turPulls')}, without him ${sum('turSelf')}, toppled ${sum('turFell')}, struck where it fell ${sum('turHits')}, felled ${sum('turKills')} (${(sum('turKills') / N).toFixed(1)}), slices ${sum('turSlices')}, gold ${sum('turGold')}, chests ${sum('turChests')}; the longest row per run, sorted: ${rr.map(r => r.turBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('clothN')) { const rr = res.filter(r => r.clothN), N = Math.max(1, sum('clothN')); console.log(`tablecloths (Скатерть-самобранка): ${sum('clothN')} in ${rr.length} runs, sat down ${sum('clothSat')} (${(sum('clothSat') / N).toFixed(1)} a cloth), ate their fill ${sum('clothFed')} (${(sum('clothFed') / N).toFixed(1)}), dishes he had himself ${sum('clothAte')}, eaten bare ${sum('clothBare')}, rolled up ${sum('clothRolled')}, struck as it is shaken out ${sum('clothStruck')}, felled ${sum('clothKills')} (${(sum('clothKills') / N).toFixed(1)}), gold ${sum('clothGold')}, chests ${sum('clothChests')}; the most fed at one per run, sorted: ${rr.map(r => r.clothBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('fernN')) { const rr = res.filter(r => r.fernN), N = Math.max(1, sum('fernN')); console.log(`fern flowers (Цвет папоротника): ${sum('fernN')} in ${rr.length} runs, gone out as he looked back ${sum('fernOuts')}, foes caught ${sum('fernTwined')} (${(sum('fernTwined') / N).toFixed(1)} a flower), flowers of fire ${sum('fernBlooms')}, struck ${sum('fernHits')}, felled ${sum('fernKills')} (${(sum('fernKills') / N).toFixed(1)}), pots ${sum('fernDug')}, gold in them ${sum('fernGold')}, chests ${sum('fernChests')}; the most caught with one per run, sorted: ${rr.map(r => r.fernBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('swordN')) { const rr = res.filter(r => r.swordN); console.log(`hewing swords (Меч-кладенец): ${sum('swordN')} in ${rr.length} runs, sweeps ${sum('swordSwings')}, blows ${sum('swordHits')} (${(sum('swordHits') / Math.max(1, sum('swordN'))).toFixed(1)} a sword, ${sum('swordThrown')} by the last flight), felled ${sum('swordFelled')} (${(sum('swordFelled') / Math.max(1, sum('swordN'))).toFixed(1)} a sword), shots cut ${sum('swordShots')}, longest blade median ${median(rr.map(r => Math.round(r.swordLong)))}, the most one felled per run, sorted: ${rr.map(r => r.swordBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('seineN')) console.log(`nets (Невод): ${sum('seineN')} in ${res.filter(r => r.seineN).length} runs, hauled in ${sum('seineHauls')}; tangled ${sum('seineCaught')} (${(sum('seineCaught') / Math.max(1, sum('seineN'))).toFixed(1)} a net, most at once ${Math.max(...res.map(r => r.seineBest))}, median best ${median(res.filter(r => r.seineN).map(r => r.seineBest))}, 25+ in ${res.filter(r => r.seineBest >= 25).length}), felled in it ${sum('seineFelled')}, stored ${Math.round(sum('seineStored'))} damage; crystals swept ${sum('seineGems')}`);
  if (sum('mortarN')) console.log(`flying mortars (Летучая ступа): ${sum('mortarN')} in ${res.filter(r => r.mortarN).length} runs, came down ${sum('mortarLands')} times on ${sum('mortarHits')} foes (${(sum('mortarHits') / Math.max(1, sum('mortarLands'))).toFixed(1)} a landing, felled ${sum('mortarKills')}), the most at one landing per run, sorted: ${res.filter(r => r.mortarN).map(r => r.mortarBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('chalks')) console.log(`chalk circles (Обережный мел): ${sum('chalks')} in ${res.filter(r => r.chalks).length} runs, foes held at the line ${sum('chalkFoes')} (seared ${sum('chalkSear')} times, ${sum('chalkKills')} died of it), shots crumbled ${sum('chalkShots')}, thrown back by the flare ${sum('chalkFlung')}`);
  if (sum('shaftN')) console.log(`old shafts (Старая штольня): ${sum('shaftN')} in ${res.filter(r => r.shaftN).length} runs, runs underground ${sum('shaftTrips')} (in ${res.filter(r => r.shaftTrips).length} runs), never used ${sum('shaftUnused')}; foes hit by the burst ${sum('shaftHits')}, killed ${sum('shaftKills')}; runs underground per run, sorted: ${res.map(r => r.shaftTrips).sort((x, y) => x - y).join(' ')}`);
  if (sum('veinN')) console.log(`crystal veins (Самоцветная жила): ${sum('veinN')} in ${res.filter(r => r.veinN).length} runs, crystals knocked out ${sum('veinChips')} (dug by the hero ${sum('veinDug')}), worth ${sum('veinXp')} xp, mined to the heart ${sum('veinDone')}, sank with ${sum('veinLost')} left; mined to the heart per run, sorted: ${res.map(r => r.veinDone).sort((x, y) => x - y).join(' ')}`);
  if (sum('springN')) console.log(`hot springs (Горячий источник): ${sum('springN')} in ${res.filter(r => r.springN).length} runs, hero in them ${Math.round(sum('springTime'))} s, healed ${sum('springHeal')}, hands thawed ${sum('springThaw').toFixed(1)} s, ice foes melted ${sum('springMelt')} times (killed ${sum('springKills')}), foes slowed ${sum('springSlowed')} times; healed per run, sorted: ${res.map(r => r.springHeal).sort((x, y) => x - y).join(' ')}`);
  if (sum('carrionN')) console.log(`carrion (Падаль): ${sum('carrionN')} carcasses left (per run ${(sum('carrionN') / res.length).toFixed(1)}), vultures went down to one ${sum('carrionGlides')}, landed ${sum('carrionFeeds')}, felled at the meal ${sum('carrionFelled')}`);
  if (sum('mothLit') || sum('mothBursts')) console.log(`fire moths (Огнёвки): caught fire ${sum('mothLit')} (per run ${(sum('mothLit') / res.length).toFixed(1)}), burst ${sum('mothBursts')}, on the hero ${sum('mothHits')} (per run ${(sum('mothHits') / res.length).toFixed(2)}), foes felled by bursts ${sum('mothKills')}, foes set alight ${sum('mothCaught')}`);
  if (sum('pipeN')) console.log(`witch pipe (Колдовская свирель): tunes ${sum('pipeN')} (per run ${(sum('pipeN') / res.length).toFixed(1)}), foes spellbound ${sum('thralls')} (per run ${(sum('thralls') / res.length).toFixed(1)}), their bites ${sum('thrallBites')}, foes they bit to death ${sum('thrallKills')} (per run ${(sum('thrallKills') / res.length).toFixed(1)}), spells passed on ${sum('thrallPassed')}, fed by a kill (Дударь) ${sum('pipeFed')}`);
  if (sum('tumbleN')) console.log(`tumbleweeds (Перекати-поле): rolled ${sum('tumbleN')} (per run ${(sum('tumbleN') / res.length).toFixed(1)}), foes struck ${sum('tumbleHits')} (${(sum('tumbleHits') / Math.max(1, sum('tumbleN'))).toFixed(1)} a bush), felled ${sum('tumbleKills')}, thorn bursts ${sum('tumbleBursts')} felled ${sum('tumbleBurstKills')}, young bushes (Суховей) ${sum('tumbleYoung')}, most foes one bush took, per run sorted: ${res.map(r => r.tumbleBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('augerN')) console.log(`augers (Гномий бурав): sent ${sum('augerN')} (per run ${(sum('augerN') / res.length).toFixed(1)}), bored into ${sum('augerBores')} foes, felled by boring ${sum('augerKills')} (${(100 * sum('augerKills') / Math.max(1, sum('augerBores'))).toFixed(0)}%), pulled out unfelled ${sum('augerPulls')}, struck bursting out ${sum('augerLine')} felled ${sum('augerLineKills')}, most foes one auger felled, per run sorted: ${res.map(r => r.augerBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('dollPins')) console.log(`wax doll (Восковая кукла): pins ${sum('dollPins')} (per run ${(sum('dollPins') / res.length).toFixed(1)}), foes struck ${sum('dollHits')} (${(sum('dollHits') / sum('dollPins')).toFixed(1)} a pin, ${(sum('dollKinds') / sum('dollPins')).toFixed(2)} kinds a pin), felled by a pin ${sum('dollKills')}, most foes one pin struck, per run sorted: ${res.map(r => r.dollBest).sort((a, b) => a - b).join(' ')}`);
  { const rr = res.filter(r => r.yawnLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`dream herb (Сон-трава) in ${rr.length} runs (at 5: ${rr.filter(r => r.yawnLv >= 5).length}): yawns ran ${sum('yawnW')} times (${(sum('yawnW') / rr.length).toFixed(1)} a run), caught ${sum('yawnF')} (${(sum('yawnF') / Math.max(1, sum('yawnW'))).toFixed(1)} a time, most ${Math.max(...rr.map(r => r.yawnBest))}), struck asleep ${sum('napHits')}, felled so ${sum('napFelled')}; wounds that were a dream ${sum('dreams')} (harm spared ${Math.round(sum('dreamSaved') / rr.length)} a run); the most at one go per run, sorted: ${rr.map(r => r.yawnBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.beadLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`beads (Стеклянные бусы) in ${rr.length} runs (at 5: ${rr.filter(r => r.beadLv >= 5).length}): the string snapped ${sum('beadN')} times (${(sum('beadN') / rr.length).toFixed(1)} a run), trod on ${sum('beadTrips')}, fell ${sum('beadFell')} (${(sum('beadFell') / Math.max(1, sum('beadN'))).toFixed(1)} a string, most ${Math.max(...rr.map(r => r.beadBest))}), felled ${sum('beadKills')}; gathered ${sum('beadGot')}, health mended ${Math.round(sum('beadMend'))} (${(sum('beadMend') / rr.length).toFixed(0)} a run); harm the string took ${sum('beadEased').toFixed(0)}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.vankaLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`dolls (Ванька-встанька) in ${rr.length} runs (at 5: ${rr.filter(r => r.vankaLv >= 5).length}): outings ${sum('vankaN')} (${(sum('vankaN') / rr.length).toFixed(1)} a run), blows ${sum('vankaSlaps')} (${(sum('vankaSlaps') / Math.max(1, sum('vankaN'))).toFixed(1)} an outing), foes struck ${sum('vankaHits')} (${(sum('vankaHits') / Math.max(1, sum('vankaSlaps'))).toFixed(1)} a blow), felled ${sum('vankaKills')}, most in one ${Math.max(...rr.map(r => r.vankaBest))}, shoved by the hero ${sum('vankaShoves')}`); }
  { const rr = res.filter(r => r.yokeLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`yokes (Коромысло) in ${rr.length} runs (at 5: ${rr.filter(r => r.yokeLv >= 5).length}): waves ${sum('yokeN')} (${(sum('yokeN') / rr.length).toFixed(1)} a run), foes struck ${sum('yokeHits')} (${(sum('yokeHits') / (sum('yokeN') || 1)).toFixed(1)} a wave, ${Math.max(...rr.map(r => r.yokeBest))} at most), felled ${sum('yokeKills')}; living water ${sum('yokeDrinks')} times, ${(sum('yokeHeal') / rr.length).toFixed(0)} health a run; won ${rr.filter(r => r.won).length}`); }
  if (sum('quiltN')) console.log(`quilts (Лоскутница): ${sum('quiltN')} (per run ${(sum('quiltN') / res.length).toFixed(1)}), foes covered ${sum('quiltCovered')} (${(sum('quiltCovered') / sum('quiltN')).toFixed(1)} each, ${Math.max(...res.map(r => r.quiltBest))} at most), felled under one ${sum('quiltFelled')} (${(sum('quiltFelled') / sum('quiltCovered') * 100).toFixed(0)}%), scraps ${sum('quiltScraps')}`);
  if (sum('glassN')) console.log(`mirrors (Зеркальщица): ${sum('glassN')} (per run ${(sum('glassN') / res.length).toFixed(0)}), reflections ${sum('glassEchoes')} (${(sum('glassEchoes') / sum('glassN')).toFixed(1)} a mirror), foes struck by them and the splinters ${sum('glassHits')}, felled ${sum('glassKills')}, shattered ${sum('glassBroke')}`);
  if (sum('gildN')) console.log(`little snake (Змеёвка): slipped away ${sum('gildN')} times (per run ${(sum('gildN') / res.length).toFixed(1)}), gilded ${sum('gildG')} (${(sum('gildG') / sum('gildN')).toFixed(1)} a time, most ${Math.max(...res.map(r => r.gildBest))}), broken ${sum('gildBroke')}, struck by the pieces ${sum('gildHit')}, felled by them ${sum('gildKills')}, fed to the golden snake ${sum('gildFed')}, health the gold gave her ${Math.round(sum('gildMend'))} (${Math.round(sum('gildMend') / res.length)} a run)`);
  if (sum('taleN')) console.log(`hand shadows (Сказочница): ${sum('taleN')} (per run ${(sum('taleN') / res.length).toFixed(1)}); the wolf snapped ${sum('taleBites')} times on ${sum('taleBit')} (${(sum('taleBit') / Math.max(1, sum('taleBites'))).toFixed(1)} a bite, most ${Math.max(...res.map(r => r.taleBest))}); the owl threw off ${sum('taleBlown')}; after the hare at most ${Math.max(...res.map(r => r.taleLured))} at once, heads knocked ${sum('taleBonk')}; felled ${sum('taleKills')}`);
  if (sum('soloN')) console.log(`soloists (Гусляр): ${sum('soloN')} (per run ${(sum('soloN') / res.length).toFixed(1)}), danced to the end ${sum('soloDone')}, kicks ${sum('soloKicks')}, kicked ${sum('soloHit')} (${(sum('soloHit') / Math.max(1, sum('soloKicks'))).toFixed(1)} a kick), felled ${sum('soloKills')}; the most in one kick ${Math.max(...res.map(r => r.soloBest))}`);
  { const rr = res.filter(r => r.combLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`Yaga's comb (Гребень Яги) in ${rr.length} runs (at 5: ${rr.filter(r => r.combLv >= 5).length}): woods ${sum('combN')} (${(sum('combN') / rr.length).toFixed(1)} a run), caught ${sum('combHeld')} (${(sum('combHeld') / Math.max(1, sum('combN'))).toFixed(1)} a wood), shots stuck ${sum('combShots')}, struck by the trees ${sum('combHit')} (most ${Math.max(...rr.map(r => r.combBest))}), felled ${sum('combKills')}, he was among them ${(sum('combHid') / Math.max(1, sum('combN'))).toFixed(1)} s a wood, strawberries ${sum('combEat')} (${(sum('combEat') / Math.max(1, sum('combN'))).toFixed(1)} a wood), health from them ${Math.round(sum('combHeal') / rr.length)} a run; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.rodLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1); if (rr.length) console.log(`rod (Удочка) in ${rr.length} runs (at 5: ${rr.filter(r => r.rodLv >= 5).length}): ${a('rodN')} fishings a run, ${a('rodBites')} bites, ${(100 * sum('rodSlips') / Math.max(1, sum('rodBites'))).toFixed(0)}% slipped, ${a('rodFish')} pulled out; ${(sum('rodHits') / Math.max(1, sum('rodFish'))).toFixed(1)} struck by each, felled ${a('rodKills')} a run; soups ${a('rodSoups')}, +${a('rodMend')} health; the longest row, per run ${rr.map(r => r.rodBest).sort((x, y) => x - y).join(' ')}`); }
  { const rr = res.filter(r => r.seaLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1), N = Math.max(1, sum('seaN')); if (rr.length) console.log(`sea (Море в бутылке) in ${rr.length} runs (at 5: ${rr.filter(r => r.seaLv >= 5).length}): ${a('seaN')} seas a run, ${(sum('seaWet') / N).toFixed(1)} wet in each, ${(sum('seaThrice') / N).toFixed(1)} of them thrice, ${(sum('seaHits') / N).toFixed(1)} touched, ${(sum('seaKills') / N).toFixed(1)} felled, ${(sum('seaShots') / N).toFixed(1)} shots washed off; all touched ${a('seaAll')} a run, +${a('seaMend')} health; best sea of a run: ${rr.map(r => r.seaBest).sort((x, y) => x - y).join(' ')}`); }
  { const rr = res.filter(r => r.uzdLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1), N = Math.max(1, sum('uzdN')); if (rr.length) console.log(`bridle (Уздечка) in ${rr.length} runs (at 5: ${rr.filter(r => r.uzdLv >= 5).length}): ${a('uzdN')} rides a run, ${(sum('uzdTrod') / N).toFixed(1)} trodden down in each, ${(sum('uzdKicks') / N).toFixed(1)} kicks at ${(sum('uzdHits') / Math.max(1, sum('uzdKicks'))).toFixed(1)}, felled ${(sum('uzdKills') / N).toFixed(1)}, the most in one ${Math.max(...rr.map(r => r.uzdBest))}; the mounts took ${(sum('uzdTook') / N).toFixed(1)} wounds a ride, ${(100 * sum('uzdFell') / N).toFixed(0)}% fell under him, ${(100 * sum('uzdJump') / N).toFixed(0)}% left at a dash; shots ${a('uzdShots')} a run; kinds ridden ${a('uzdKinds')} a run; the most in one ride, per run ${rr.map(r => r.uzdBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => r.zhmLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1), N = Math.max(1, sum('zhmN')); if (rr.length) console.log(`kerchief (Платок для жмурок) in ${rr.length} runs (at 5: ${rr.filter(r => r.zhmLv >= 5).length}): ${a('zhmN')} games a run, ${(sum('zhmCaught') / N).toFixed(1)} caught in each, felled ${(sum('zhmKills') / N).toFixed(1)}, won ${(100 * sum('zhmWon') / N).toFixed(0)}%, the most ${Math.max(...rr.map(r => r.zhmBest))}, caught the hero ${(100 * sum('zhmGot') / N).toFixed(0)}%; shots ${a('zhmShots')}, health ${a('zhmMend')} a run; games won a run ${rr.map(r => r.zhmWon).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => r.molLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1), N = Math.max(1, sum('molN')); if (rr.length) console.log(`apple (Молодильное яблоко) in ${rr.length} runs (at 5: ${rr.filter(r => r.molLv >= 5).length}): ${a('molN')} apples a run, each made ${(sum('molKids') / N).toFixed(1)} children, tagged ${(sum('molTags') / N).toFixed(1)}, all of them in ${(100 * sum('molAll') / N).toFixed(0)}%, the most ${Math.max(...rr.map(r => r.molBest))}; ${a('molGrew')} grew up again, shots ${a('molShots')}, health ${a('molMend')} a run`); }
  { const rr = res.filter(r => r.pytLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / rr.length).toFixed(1), F = Math.max(1, sum('pytFells')); if (rr.length) console.log(`pyatak (Неразменный пятак) in ${rr.length} runs (at 5: ${rr.filter(r => r.pytLv >= 5).length}): ransoms ${sum('pytN')} (${a('pytN')} a run), wounds bought off ${a('pytSaved')} health a run, holders felled ${sum('pytFells')} (${(100 * sum('pytFells') / Math.max(1, sum('pytN'))).toFixed(0)}%), slipped home ${sum('pytSlips')}, rolled off ${sum('pytRolls')} (picked up ${sum('pytPicks')}), heads ${(sum('pytHits') / F).toFixed(1)} a way home (most ${Math.max(...rr.map(r => r.pytBest))}), felled ${a('pytKills')} a run, health ${a('pytMend')} and coins ${a('pytGold')} a run`); }
  { const rr = res.filter(r => r.mitLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / Math.max(1, sum('mitN'))).toFixed(1); if (rr.length) console.log(`mitten (Рукавичка) in ${rr.length} runs (at 5: ${rr.filter(r => r.mitLv >= 5).length}): dropped ${sum('mitN')} (${(sum('mitN') / rr.length).toFixed(1)} a run), put on ${sum('mitPuts')}, burst ${sum('mitBursts')}, empty ${sum('mitEmpty')}, crawled in ${a('mitIn')} each (most ${Math.max(...rr.map(r => r.mitMost))}), shots caught ${a('mitShots')}, health ${Math.round(sum('mitMend') / rr.length)} a run, blows warded off ${(sum('mitCaught') / rr.length).toFixed(1)} a run, foes struck ${a('mitHit')} each, felled ${(sum('mitKills') / rr.length).toFixed(1)} a run`); }
  { const rr = res.filter(r => r.clewLv), sum = k => rr.reduce((n, r) => n + r[k], 0), a = k => (sum(k) / Math.max(1, sum('clewN'))).toFixed(1); if (rr.length) console.log(`guiding ball (Клубок-путеводник) in ${rr.length} runs (at 5: ${rr.filter(r => r.clewLv >= 5).length}): rolled out ${sum('clewN')} (${(sum('clewN') / rr.length).toFixed(1)} a run), wound to the end ${sum('clewFull')}, given up ${sum('clewLost')}, points wound ${a('clewWound')} a ball, health ${Math.round(sum('clewMend') / rr.length)} a run, blows that missed ${a('clewSpared')} a ball, fell over the thread ${a('clewTrips')}, knocked aside ${a('clewBump')}, struck on the way back ${a('clewHit')} (most ${Math.max(...rr.map(r => r.clewBest))}), felled ${sum('clewKills')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('divStuck')) { const n = res.length, a = k => (sum(k) / n).toFixed(0), med = k => { const B = res.map(r => r[k]).sort((p, q) => p - q); return `${B[B.length >> 1]} (median), ${B[B.length - 1]} (best)`; }; console.log(`goose (Птичница): ${a('divStuck')} stuck a run, ${a('divLoose')} came off by themselves, ${a('divShots')} shots stopped, ${a('divShoved')} shoved; ${a('divN')} shakes of ${(sum('divFlew') / Math.max(1, sum('divN'))).toFixed(1)}, ${a('divHits')} struck, felled ${a('divKills')}, health +${a('divMend')}; longest string ${med('divMost')}, most struck by one shake ${med('divBest')}`); }
  if (sum('scpN')) { const n = res.length, a = k => (sum(k) / n).toFixed(0), B = res.map(r => r.scpBest).sort((p, q) => p - q); console.log(`scamp (Пострел): ${a('scpN')} pairs slipped between a run, ${a('scpHits')} struck, felled ${a('scpKills')}; ${a('scpRows')} rows, ${(sum('scpPast') / Math.max(1, sum('scpRows'))).toFixed(1)} pairs passed in each, ${a('scpFull')} run to the end; most felled in one ${B[B.length >> 1]} (median), ${B[B.length - 1]} (best)`); }
  if (sum('lshSteps')) { const n = res.length, a = k => (sum(k) / n).toFixed(0); console.log(`wood goblin (Леший): ${a('lshSteps')} steps on heads a run, ${(sum('lshHits') / sum('lshSteps')).toFixed(1)} struck each, felled ${a('lshKills')}; ${a('lshHoots')} hoots, ${(sum('lshLed') / Math.max(1, sum('lshHoots'))).toFixed(1)} led astray each, shots broken ${a('lshShots')}, flew over him ${a('lshOver')}; ${a('lshFull')} s at his full height; most under one step ${Math.max(...res.map(r => r.lshBest))}`); }
  if (sum('crkN')) { const n = sum('crkN'); console.log(`crock (Горшеня): hid ${(n / res.length).toFixed(1)} times a run (${(100 * sum('crkScare') / n).toFixed(0)}% after a wound), ${(sum('crkRaps') / n).toFixed(1)} raps each, full ${(100 * sum('crkFull') / n).toFixed(0)}%; the burst struck ${(sum('crkHits') / n).toFixed(1)}, sherds ${(sum('crkCuts') / n).toFixed(1)}, felled ${(sum('crkKills') / n).toFixed(1)}; shots ${(sum('crkShots') / res.length).toFixed(0)} a run; full pots a run ${res.map(r => r.crkFull).sort((a, b) => a - b).join(' ')}`); }
  if (sum('kolSlips')) console.log(`kolob (Колобок): got away from ${(sum('kolSlips') / res.length).toFixed(0)} a run, ${(sum('kolN') / res.length).toFixed(1)} rolls; each struck ${(sum('kolHits') / Math.max(1, sum('kolN'))).toFixed(1)}, ${(sum('kolBowl') / Math.max(1, sum('kolN'))).toFixed(1)} more knocked over by those, felled ${(sum('kolKills') / Math.max(1, sum('kolN'))).toFixed(1)}; shots ${sum('kolShots')}, strikes ${(100 * sum('kolStrikes') / Math.max(1, sum('kolN'))).toFixed(0)}%, most by one ${Math.max(...res.map(r => r.kolBest))}`);
  if (sum('pavN')) console.log(`pave (Китоврас): roads ${sum('pavN')} (per run ${(sum('pavN') / res.length).toFixed(1)}), walked to the end ${sum('pavEnds')} (${(100 * sum('pavEnds') / sum('pavN')).toFixed(0)}%), ${(sum('pavParted') / sum('pavN')).toFixed(1)} foes moved aside by each; ${(sum('pavHits') / Math.max(1, sum('pavEnds'))).toFixed(1)} struck at the end (${(sum('pavFollow') / Math.max(1, sum('pavEnds'))).toFixed(1)} of them on the road; most ${Math.max(...res.map(r => r.pavBest))}); shots ${sum('pavShots')}, felled ${sum('pavKills')}`);
  if (sum('bynSongs') + sum('bynTales')) console.log(`bayun (Кот учёный): songs ${sum('bynSongs')} (per run ${(sum('bynSongs') / res.length).toFixed(1)}), ${(sum('bynHits') / Math.max(1, sum('bynSongs'))).toFixed(1)} foes each; tales ${sum('bynTales')} (${(sum('bynTales') / res.length).toFixed(1)}), ${(sum('bynSlept') / Math.max(1, sum('bynTales'))).toFixed(1)} asleep by one; the chain ${sum('bynChains')} times (${(sum('bynChains') / res.length).toFixed(1)}), ${(sum('bynStruck') / Math.max(1, sum('bynChains'))).toFixed(1)} struck (most ${Math.max(...res.map(r => r.bynBest))}); shots broken ${sum('bynShots')}, felled ${sum('bynKills')}`);
  if (sum('goatN')) console.log(`goat (Коза-дереза): butted ${sum('goatN')} times (per run ${(sum('goatN') / res.length).toFixed(1)}), after a full run ${sum('goatFull')}, elites and guardians ${sum('goatBig')}, ${(sum('goatBowl') / sum('goatN')).toFixed(1)} knocked aside by one (most ${Math.max(...res.map(r => r.goatBest))}), felled ${sum('goatKills')}; stamped ${sum('goatTop')} times, ${(sum('goatTopHits') / Math.max(1, sum('goatTop'))).toFixed(1)} foes each; shots knocked down ${sum('goatShots')}, by her horns ${sum('goatParry')}`);
  if (sum('clackN')) console.log(`hammering toy (Игрушечник): struck ${sum('clackN')} times (per run ${(sum('clackN') / res.length).toFixed(1)}), after a full run ${sum('clackFull')}, ${(sum('clackHits') / sum('clackN')).toFixed(1)} foes a blow (most ${Math.max(...res.map(r => r.clackBest))}), felled ${sum('clackKills')}, tops sent on ${sum('clackTops')}, shots knocked down ${sum('clackShots')}`);
  if (sum('papN')) { const rr = res.filter(r => r.papN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`paper (Чистый лист) in ${rr.length} runs: ${(sum('papN') / rr.length).toFixed(0)} sheets a run: planes ${(100 * sum('papPlanes') / sum('papN')).toFixed(0)}%, pinwheels ${(100 * sum('papWheels') / sum('papN')).toFixed(0)}%, cranes ${(100 * sum('papCranes') / sum('papN')).toFixed(0)}%; sets ${(sum('papSets') / rr.length).toFixed(1)}; a sheet: blows ${per('papHits', 'papN')}, folded ${per('papFolded', 'papN')}, felled ${per('papKills', 'papN')}, doves ${per('papDoves', 'papN')} (${per('papPecks', 'papDoves')} pecks each); boats ${(sum('papBoats') / rr.length).toFixed(0)}, aboard ${per('papAboard', 'papBoats')}; most folded by one, median ${rr.map(r => r.papBest).sort((a, b) => a - b)[rr.length >> 1]}; sets by run: ${rr.map(r => r.papSets).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('panN')) { const rr = res.filter(r => r.panN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`pancakes (Сковорода) in ${rr.length} runs: ${(sum('panN') / rr.length).toFixed(0)} stacks a run, tossed ${(sum('panUp') / rr.length).toFixed(0)}, caught ${(100 * sum('panGot') / Math.max(1, sum('panUp'))).toFixed(0)}%, whole stacks ${(100 * sum('panFull') / sum('panN')).toFixed(0)}%; ${per('panSlapped', 'panGot')} under a caught one (most ${Math.max(...rr.map(r => r.panMost))}), suns ${(sum('panSuns') / rr.length).toFixed(0)}; knocked ${per('panKnock', 'panN')} by the lumps of a stack, blinded ${per('panBlind', 'panN')}; blows ${(sum('panHits') / rr.length).toFixed(0)}, burns ${(sum('panBurnt') / rr.length).toFixed(0)}, felled ${(sum('panKills') / rr.length).toFixed(0)}, health ${(sum('panAte') / rr.length).toFixed(0)} a run; most caught running, by run: ${rr.map(r => r.panBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('oxoN')) { const rr = res.filter(r => r.oxoN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`noughts and crosses (Крестики-нолики) in ${rr.length} runs: ${(sum('oxoN') / rr.length).toFixed(0)} games a run, won ${(100 * sum('oxoWins') / sum('oxoN')).toFixed(0)}% (two rows at once ${sum('oxoTwice')}), lost ${(100 * sum('oxoLost') / sum('oxoN')).toFixed(0)}%; a game: crosses ${per('oxoX', 'oxoN')} (by the fallen ${per('oxoFell', 'oxoN')}), noughts ${per('oxoO', 'oxoN')}, held ${per('oxoHeld', 'oxoN')}; chalk in the eyes ${per('oxoDust', 'oxoWins')} a win; ${per('oxoLined', 'oxoWins')} struck a stroke; blows ${(sum('oxoHits') / rr.length).toFixed(0)}, felled ${(sum('oxoKills') / rr.length).toFixed(0)} a run; most games won running, by run: ${rr.map(r => r.oxoBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('rshN')) { const rr = res.filter(r => r.rshN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`sieve (Решето) in ${rr.length} runs: ${(sum('rshN') / rr.length).toFixed(0)} a run, ${per('rshTook', 'rshN')} scooped up, ${per('rshShakes', 'rshN')} shakes (${per('rshOwn', 'rshN')} his own), ${per('rshOut', 'rshN')} fell through, ${per('rshTossed', 'rshN')} tossed; clean ${Math.round(100 * sum('rshClean') / sum('rshN'))}%, ${per('rshHits', 'rshN')} blows and ${per('rshKills', 'rshN')} felled each, ${per('rshGems', 'rshN')} crystals, ${per('rshBlind', 'rshN')} blinded; wonders ${(sum('rshWon') / rr.length).toFixed(0)}, health from pies ${(sum('rshFed') / rr.length).toFixed(0)}; most through one ${Math.max(...rr.map(r => r.rshBest))}; clean a run ${rr.map(r => r.rshClean).sort((a, b) => a - b).join(' ')}`); }
  if (sum('sklN')) { const rr = res.filter(r => r.sklN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`rolling pin (Скалка) in ${rr.length} runs: ${(sum('sklN') / rr.length).toFixed(0)} throws a run, ${per('sklFlat', 'sklN')} flattened, ${per('sklWound', 'sklN')} wound up (${per('sklWound', 'sklRolls')} a roll), full ${Math.round(100 * sum('sklFull') / sum('sklN'))}%, ${per('sklHits', 'sklN')} blows and ${per('sklKills', 'sklN')} felled a throw, ${per('sklGems', 'sklN')} crystals; health from slices ${(sum('sklFed') / rr.length).toFixed(0)}; full rolls a run ${rr.map(r => r.sklFull).sort((a, b) => a - b).join(' ')}`); }
  if (sum('uhvN')) { const rr = res.filter(r => r.uhvN), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); console.log(`fork (Ухват) in ${rr.length} runs: ${(sum('uhvN') / rr.length).toFixed(0)} jabs a run, ${per('uhvTaken', 'uhvN')} caught a jab, full ${Math.round(100 * sum('uhvFull') / sum('uhvN'))}%; ${per('uhvHits', 'uhvN')} blows and ${per('uhvKills', 'uhvN')} felled a jab, ${per('uhvGems', 'uhvN')} crystals; ${(sum('uhvShots') / rr.length).toFixed(1)} shots stopped a run, ${(sum('uhvBaked') / rr.length).toFixed(0)} baked`); }
  if (sum('bowN')) { const rr = res.filter(r => r.bowN); console.log(`bow (Тугой лук) in ${rr.length} runs: ${(sum('bowN') / rr.length).toFixed(0)} shots a run, drawn to the full ${Math.round(100 * sum('bowFull') / sum('bowN'))}%, at the gleam ${Math.round(100 * sum('bowGold') / sum('bowN'))}%; ${(sum('bowHits') / sum('bowN')).toFixed(1)} blows a shot, ${(sum('bowKills') / sum('bowN')).toFixed(1)} felled; crystals sent ${(sum('bowGems') / rr.length).toFixed(0)} a run; arrows back ${(sum('bowHome') / rr.length).toFixed(0)}; most by one arrow, by run: ${rr.map(r => r.bowBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('grdThrows')) { const rr = res.filter(r => r.grdThrows); console.log(`gorodki (Городки) in ${rr.length} runs: ${(sum('grdThrows') / rr.length).toFixed(1)} throws a run, from behind the line ${Math.round(100 * sum('grdSure') / sum('grdThrows'))}%; ${(sum('grdHits') / sum('grdFigs')).toFixed(1)} blows a figure, ${(sum('grdKills') / sum('grdFigs')).toFixed(1)} felled; shots knocked away ${(sum('grdShots') / rr.length).toFixed(1)} a run, crystals ${(sum('grdGems') / rr.length).toFixed(0)}; most blows by one figure, by run: ${rr.map(r => r.grdBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  if (sum('domRows')) console.log(`stone dominoes (Каменное домино): ${sum('domRows')} rows (per run ${(sum('domRows') / res.length).toFixed(1)}), ${sum('domRings')} brought round (${(sum('domRound') / Math.max(1, sum('domRings'))).toFixed(1)} blows each), ${sum('domShort')} short; ${(sum('domSlabs') / sum('domRows')).toFixed(1)} slabs a row, ${(sum('domHits') / sum('domRows')).toFixed(1)} blows a row, most in one ${Math.max(...res.map(r => r.domBest))}, on average ${(sum('domBest') / res.length).toFixed(1)}; ${sum('domShots')} shots stopped, ${sum('domGems')} crystals sent to him, laid flat ${sum('domSlips')}, felled ${sum('domKills')}`);
  if (sum('kubarN')) console.log(`whipped top (Кубарь): wound up ${sum('kubarN')} (per run ${(sum('kubarN') / res.length).toFixed(1)}), lashed on ${sum('kubarLash')} (${(sum('kubarLash') / sum('kubarN')).toFixed(1)} a top, most in a row ${Math.max(...res.map(r => r.kubarBest))}, on average ${(sum('kubarBest') / res.length).toFixed(1)}), fell ${sum('kubarFell')}, ${(sum('kubarHits') / (sum('kubarN') + sum('kubarLash'))).toFixed(1)} foes a dash, ground ${sum('kubarGrinds')}, sleepers woken ${sum('kubarWakes')}, felled ${sum('kubarKills')}`);
  if (sum('snakeN')) console.log(`golden snake (Золотой полоз): came ${sum('snakeN')} (per run ${(sum('snakeN') / res.length).toFixed(1)}), rings closed ${sum('snakeRings')}, ${(sum('snakeIn') / Math.max(1, sum('snakeRings'))).toFixed(1)} foes in one (most ${Math.max(...res.map(r => r.snakeBest))}), grazed ${sum('snakeGrazed')}, struck by the scales ${sum('snakeFlew')}, felled ${sum('snakeKills')}`);
  if (sum('luchN')) console.log(`splinter (Лучина): flares ${sum('luchN')} (per run ${(sum('luchN') / res.length).toFixed(1)}), shadows ${(sum('luchCast') / sum('luchN')).toFixed(1)} a flare, bites ${sum('luchBit')} (${(sum('luchBit') / sum('luchBeats')).toFixed(1)} a beat, most ${Math.max(...res.map(r => r.luchBest))}), by those on the run ${sum('luchRan')}, felled ${sum('luchKills')}`);
  if (sum('gusN')) console.log(`psaltery (Гусли-самогуды): tunes ${sum('gusN')} (per run ${(sum('gusN') / res.length).toFixed(1)}), beats ${sum('gusStamps')}, danced ${sum('gusDanced')} (${(sum('gusDanced') / sum('gusN')).toFixed(1)} a tune), struck ${sum('gusHits')} (${(sum('gusHits') / Math.max(1, sum('gusStamps'))).toFixed(1)} a beat), by the smoke ${sum('gusReek')}, felled ${sum('gusKills')}; the most in one ring per run, sorted: ${res.map(r => r.gusBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('needleN')) console.log(`tailor's needle (Портновская игла): thrown ${sum('needleN')} (per run ${(sum('needleN') / res.length).toFixed(1)}), foes sewn ${sum('needleStitch')} (${(sum('needleStitch') / sum('needleN')).toFixed(1)} a needle), threads pulled ${sum('needlePulls')} with ${(sum('needlePulled') / Math.max(1, sum('needlePulls'))).toFixed(1)} foes left on them (most ${Math.max(...res.map(r => r.needleBest || 0))}), felled ${sum('needleKills')}, lost sight of him ${sum('needleHid')}`);
  if (sum('hareN')) console.log(`sun's hare (Солнечный зайчик): landings ${sum('hareN')} (per run ${(sum('hareN') / res.length).toFixed(1)}), foes struck ${sum('hareHits')} (${(sum('hareHits') / sum('hareN')).toFixed(2)} a landing, most ${Math.max(...res.map(r => r.hareBest || 0))}), felled ${sum('hareKills')}`);
  if (sum('broomN')) console.log(`besom (Помело): sweeps ${sum('broomN')} (per run ${(sum('broomN') / res.length).toFixed(1)}), foes swept along ${sum('broomCarried')} (${(sum('broomCarried') / sum('broomN')).toFixed(1)} a sweep), struck ${sum('broomHits')}, felled ${sum('broomKills')}, crystals swept in ${sum('broomGems')} (${(sum('broomGems') / sum('broomN')).toFixed(1)} a sweep), healed ${Math.round(sum('broomMend'))}, biggest pile, per run sorted: ${res.map(r => r.broomBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('leafN')) console.log(`heaps of leaves (Метельщица): ${sum('leafN')} (per run ${(sum('leafN') / res.length).toFixed(0)}), foes that caught fire in them ${sum('leafLit')} (${(sum('leafLit') / sum('leafN')).toFixed(1)} a heap), swept up again ${sum('leafSwept')} (${(100 * sum('leafSwept') / sum('leafN')).toFixed(0)}%), foes set ablaze in such piles ${sum('leafBlazed')}`);
  if (sum('helmN')) console.log(`knights' helmets (Шлем латника): rolled aside ${sum('helmN')} (per run ${(sum('helmN') / res.length).toFixed(0)}), kicked ${sum('helmKicks')} (sent on by another ${sum('helmChains')}), knights that stood again ${sum('helmRises')}; foes struck ${sum('helmHits')} (${(sum('helmHits') / Math.max(1, sum('helmKicks'))).toFixed(1)} a kick), felled ${sum('helmKills')}; most one struck, per run sorted: ${res.map(r => r.helmBest).sort((x, y) => x - y).join(' ')}`);
  if (sum('stubN')) console.log(`candle stubs (Свечница): ${sum('stubN')} (per run ${(sum('stubN') / res.length).toFixed(0)}), foes that got wax on them ${sum('stubStuck')}, pricked for the wax alone ${sum('stubPricked')} (${(100 * sum('stubPricked') / Math.max(1, sum('dollHits'))).toFixed(0)}% of all pricked)`);
  if (sum('iceBreaks')) console.log(`thin ice (Тонкий лёд): ${sum('iceBreaks')} sheets broken (per run ${(sum('iceBreaks') / res.length).toFixed(1)}), foes fell in ${sum('iceDunks')}, drowned ${sum('iceKills')}`);
  if (sum('locLots')) console.log(`locusts (Саранча): lots ${sum('locLots')}, darkened ${sum('locStirs')} times (${res.filter(r => r.locStirs).length} runs), lost heart ${sum('locBreaks')}, rose ${sum('locFlights')}, struck the hero ${sum('locHits')}, felled in the air to the last ${sum('locFelled')}, swept along ${sum('locSwept')}, biggest swarm ${Math.max(...res.map(r => r.locBest || 0))}; rooks after them ${sum('locHunts')}, got one ${sum('locPecked')}; felled ${sum('locKills')}`);
  if (sum('rookDives')) console.log(`rooks at the glow (Грач на огонёк): ${sum('rookDives')} dives, ${sum('rookPecks')} pecked in time (per run ${(sum('rookPecks') / res.length).toFixed(1)})`);
  if (sum('mfN')) console.log(`misfires (Осечка): ${sum('mfN')}  per run ${(sum('mfN') / res.length).toFixed(1)}, foes struck ${sum('mfHits')}, felled ${sum('mfKills')}`);
  if (sum('lshadeN')) console.log(`long shadows (Долгая тень): ${sum('lshadeN')}  walkers held ${sum('lshadeHeld')} (per sunset ${(sum('lshadeHeld') / sum('lshadeN')).toFixed(1)}, most in one ${Math.max(...res.map(r => r.lshadeBest))})`);
  if (sum('bankShots')) console.log(`snowbanks (Сугробы): foes' shots buried ${sum('bankShots')} (per run, sorted: ${res.map(r => r.bankShots).sort((x, y) => x - y).join(' ')})`);
  if (sum('dwN')) console.log(`dead trees (Сухостой): stood ${sum('dwN')}  blows ${sum('dwHits')}  felled ${sum('dwFelled')}  sank back ${sum('dwGone')}  foes under a trunk ${sum('dwCrushed')} (${(sum('dwCrushed') / Math.max(1, sum('dwFelled'))).toFixed(1)} a tree)  felled there ${sum('dwKills')}  hero under one ${sum('dwHero')}  best from one ${Math.max(...res.map(r => r.dwBest))}`);
  if (sum('dewN')) console.log(`sundews (Росянка): unfolded ${sum('dewN')}  bloomed ${sum('dewBlooms')}  withered ${sum('dewWithers')}  foes eaten ${sum('dewEaten')}  elites bitten ${sum('dewBites')}  hero stung ${sum('dewHits')}  gave back ${Math.round(sum('dewXp'))} xp  blooms per run, sorted: ${res.map(r => r.dewBlooms).sort((x, y) => x - y).join(' ')}`);
  if (sum('rugLoads')) console.log(`wild carpets (Шальной ковёр): took riders ${sum('rugLoads')} times, rose ${sum('rugFlights')}, set down ${sum('rugDrops')} (${sum('rugBrought')} foes), shot down loaded ${sum('rugShot')}, felled ${sum('rugKills')} in all, riders fell ${sum('rugFell')} (${sum('rugFellKills')} died of it), let go ${sum('rugShed')}, the hero's rides ${sum('rugRides')} (runs with 3+: ${res.filter(r => r.rugRides >= 3).length}), thrown back ${sum('rugLandHits')}`);
  if (sum('smanN')) console.log(`snowmen (Снеговик): balls ${sum('smanN')}  rolled ${Math.round(sum('smanRolled'))}  stood up ${sum('smanUp')} (full size ${sum('smanBig')}, runs with 3+: ${res.filter(r => r.smanBig >= 3).length})  left ${sum('smanLost')}  shots buried ${sum('smanShots')}  yeti balls ${sum('smanYeti')}  shoved ${sum('smanNudge')}  thrown ${sum('smanThrows')}  hits ${sum('smanHits')}  felled ${sum('smanKills')} (best ${Math.max(...res.map(r => r.smanBest))})  casters put off ${sum('smanSpoilt')}`);
  if (sum('drakeN')) console.log(`dragon eggs (Драконье яйцо): lay ${sum('drakeN')}  picked up ${sum('drakeTaken')}  left ${sum('drakeLost')}  hatched ${sum('drakeHatched')} (runs with 3+: ${res.filter(r => r.drakeHatched >= 3).length})  warmed by a fire ${(sum('drakeWarm') / Math.max(1, sum('drakeTaken'))).toFixed(1)} s an egg, burns into the shell ${sum('drakeGulps')}  breaths ${sum('drakeBlows')}  foes burnt ${sum('drakeHits')} (${(sum('drakeHits') / Math.max(1, sum('drakeHatched'))).toFixed(1)} a dragon)  felled ${sum('drakeKills')} (best ${Math.max(...res.map(r => r.drakeBest))})  fires drunk ${sum('drakeSips')}`);
  if (sum('kchN')) { const R = Math.max(1, sum('kchRides')), F = Math.max(1, sum('kchGood') + sum('kchMiss') + sum('kchBad')); console.log(`swing (Качели): ${sum('kchN')}, rides ${sum('kchRides')}, nobody came ${sum('kchIdle')}, foes thrown off it ${sum('kchFlung')}; flights in time ${Math.round(100 * sum('kchGood') / F)}% of ${F}; a ride: over the top ${Math.round(100 * sum('kchSuns') / R)}%, leapt ${Math.round(100 * sum('kchLeaps') / R)}%, fell ${Math.round(100 * sum('kchFell') / R)}%, struck ${(sum('kchHits') / R).toFixed(1)}, felled ${(sum('kchKills') / R).toFixed(1)}; harm eased ${(sum('kchEased') / res.length).toFixed(1)} a run; most struck by run ${res.map(r => r.kchBest).sort((a, b) => a - b).join(' ')}; suns by run ${res.map(r => r.kchSuns).sort((a, b) => a - b).join(' ')}`); }
  if (sum('krvN')) console.log(`round dance (Каравай): loaves ${sum('krvN')}, songs ${sum('krvSongs')}, broken off ${sum('krvOff')}, nobody came ${sum('krvCold')}, nobody chosen ${sum('krvShy')}, shots caught ${sum('krvShots')}; lines in tune ${sum('krvLines')} of ${sum('krvLines') + sum('krvSour')}, without a slip ${sum('krvFull')}; a song: struck ${(sum('krvHits') / Math.max(1, sum('krvSongs'))).toFixed(1)}, felled ${(sum('krvKills') / Math.max(1, sum('krvSongs'))).toFixed(1)}, flung ${(sum('krvFlung') / Math.max(1, sum('krvSongs'))).toFixed(1)}, crystals ${(sum('krvGems') / Math.max(1, sum('krvSongs'))).toFixed(1)}, health ${(sum('krvMend') / Math.max(1, sum('krvSongs'))).toFixed(1)}; songs without a slip per run ${res.map(r => r.krvFull).sort((a, b) => a - b).join(' ')}; the most struck by one per run ${res.map(r => r.krvBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('trlN')) console.log(`mine trains (Вагонетки): tracks ${sum('trlN')}, trains ${sum('trlTrains')}, he threw the lever ${sum('trlFlips')}; struck ${(sum('trlHits') / Math.max(1, sum('trlTrains'))).toFixed(1)} a train, felled ${(sum('trlKills') / Math.max(1, sum('trlTrains'))).toFixed(1)}; he was struck ${sum('trlOuch')} (${Math.round(100 * sum('trlOuch') / Math.max(1, sum('trlTrains')))}% of the trains); heaps smashed ${sum('trlSmash')}; crystals ${(sum('trlGems') / sum('trlN')).toFixed(1)} and gold ${(sum('trlGold') / sum('trlN')).toFixed(1)} a track, empty ${sum('trlEmpty')}; the most by one train per run, sorted: ${res.map(r => r.trlBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('jstN')) console.log(`tourneys (Призрачный турнир): came ${sum('jstN')}, mounted ${sum('jstRode')}, passes ${sum('jstPass')}: his ${sum('jstHits')}, the knight's ${sum('jstOuts')}, missed ${sum('jstMiss')}; won ${sum('jstWon')} (clean ${sum('jstClean')}), lost ${sum('jstLost')}; ridden down ${(sum('jstTrod') / res.length).toFixed(0)} a run, thrown by the blows ${(sum('jstRing') / res.length).toFixed(0)}, felled ${(sum('jstKills') / res.length).toFixed(0)}, harm spared ${(sum('jstEased') / res.length).toFixed(0)}`);
  if (sum('krsN')) console.log(`carousels (Карусель на льду): came ${sum('krsN')}, pushed ${sum('krsPushed')}, turns ${sum('krsLaps')} (${(sum('krsLaps') / sum('krsN')).toFixed(1)} each), let fly ${sum('krsDone')}, sank ${sum('krsLost')}; foes struck ${sum('krsHits')} (${(sum('krsHits') / (sum('krsDone') || 1)).toFixed(1)} each), felled ${sum('krsKills')}, scooped up ${sum('krsRid')}, most by one ${Math.max(...res.map(r => r.krsBest))}; bread rings ${sum('krsRings')}, health ${(sum('krsAte') / res.length).toFixed(0)} a run, harm spared ${(sum('krsEased') / res.length).toFixed(0)} a run`);
  if (sum('sphN')) console.log(`the sphinx (Каменный сфинкс): came ${sum('sphN')}  riddles ${sum('sphAsked')} (${(sum('sphAsked') / sum('sphN')).toFixed(1)} a visit), right ${sum('sphRight')}, wrong ${sum('sphWrong')}, gave up ${sum('sphBored')}, all three ${sum('sphWhole')}  foes to sand ${sum('sphSand')} (${(sum('sphSand') / Math.max(1, sum('sphRight'))).toFixed(1)} an answer, most ${Math.max(...res.map(r => r.sphBest))}), to stone ${sum('sphStone')} (${(sum('sphStone') / Math.max(1, sum('sphRight'))).toFixed(1)})  its paw on him ${sum('sphOuch')}; right answers a run, sorted: ${res.map(r => r.sphRight).sort((a, b) => b - a).join(' ')}`);
  if (sum('swnN')) console.log(`the frog tsarevna (Царевна-лягушка): came ${sum('swnN')}  arrows taken ${sum('swnTaken')}, brought ${sum('swnDone')}  gone without ${sum('swnLost')}  lakes ${sum('swnL')}, foes wading ${sum('swnSoaked')}  flocks ${sum('swnR')}, foes struck ${sum('swnHits')} (${(sum('swnHits') / Math.max(1, sum('swnDone'))).toFixed(1)} a dance), in the water ${sum('swnWet')}, felled ${sum('swnKills')}  shots beaten down ${sum('swnShots')}  chests ${sum('swnGifts')}  best dance of a run, sorted: ${res.map(r => r.swnBest || 0).sort((a, b) => a - b).join(' ')}`);
  if (sum('anvN')) console.log(`forges (Небесная кузня): came ${sum('anvN')}  blows ${sum('anvBlows')}, on the iron ${sum('anvForged')} (${(sum('anvForged') / sum('anvN')).toFixed(1)} a forge)  keys ${sum('anvDone')}  gone cold ${sum('anvLost')}  foes under the hammer ${sum('anvHits')} (${(sum('anvHits') / Math.max(1, sum('anvBlows'))).toFixed(1)} a blow), felled ${sum('anvKills')}  the hero under it ${sum('anvHurt')} (driven in ${sum('anvNails')}, popped out ${sum('anvPops')}), wounds eased by ${(sum('anvEased') / res.length).toFixed(0)} a run; keys a run, sorted: ${res.map(r => r.anvDone).sort((a, b) => a - b).join(' ')}; most under one blow: ${res.map(r => r.anvBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('sawN')) console.log(`planks (Подкидная доска): fell ${sum('sawN')}  slammed ${sum('sawFlips')}  foes thrown ${sum('sawThrown')} (${(sum('sawThrown') / Math.max(1, sum('sawN'))).toFixed(1)} a plank, most at once ${Math.max(...res.map(r => r.sawBest))}; runs with 8 at once: ${res.filter(r => r.sawBest >= 8).length})  came down on ${sum('sawHits')}  felled ${sum('sawKills')}  chests ${sum('sawRich')}  fell apart ${sum('sawLost')}  got bored ${sum('sawBored')}`);
  if (sum('samN')) console.log(`samovars (Самовар): stood ${sum('samN')}  boiled ${sum('samBoils')} (runs with 3+: ${res.filter(r => r.samBoils >= 3).length})  gone cold ${sum('samCold')}  cones ${sum('samCones')}  foes scalded ${sum('samHits')} (${(sum('samHits') / Math.max(1, sum('samBoils'))).toFixed(1)} a boil)  felled ${sum('samKills')} (best ${Math.max(...res.map(r => r.samBest))})  shots blown ${sum('samShots')}  teas ${sum('samTeas')} (runs with 3+: ${res.filter(r => r.samTeas >= 3).length})`);
  if (sum('rickN')) console.log(`hay ricks (Скирда): stood ${sum('rickN')}  set alight ${sum('rickLit')} (by a burning foe ${sum('rickByFoe')})  blown away ${sum('rickGone')}  foes set alight ${sum('rickSet')} (${(sum('rickSet') / Math.max(1, sum('rickLit'))).toFixed(1)} a rick, best ${Math.max(...res.map(r => r.rickBest))})  felled burning ${sum('rickKills')}  tufts flung ${sum('rickEmbers')}`);
  if (sum('ploughN')) console.log(`ghost ploughs (Обережная борозда): came ${sum('ploughN')}  taken ${sum('ploughTaken')} (${res.filter(r => r.ploughTaken).length} runs)  left ${sum('ploughGone')}  rings ${sum('ploughRings')}  foes burnt ${sum('ploughHits')}, felled ${sum('ploughKills')}; most by one ring per run, sorted: ${res.filter(r => r.ploughTaken).map(r => r.ploughBest).sort((x, y) => x - y).join(' ')}`);
  if (sum('caravanN')) console.log(`ghost caravans (Призрачный караван): ${sum('caravanN')} in ${res.filter(r => r.caravanN).length} runs, bundles knocked off ${sum('caravanPacks')} of ${sum('caravanAll')}, gave ${sum('caravanXp')} xp, ${sum('caravanGold')} gold, ${sum('caravanPotions')} potions; emptied ${sum('caravanFull')}, most off one per run, sorted: ${res.filter(r => r.caravanN).map(r => r.caravanBest).sort((x, y) => x - y).join(' ')}; foes held up ${sum('caravanHeld')}`);
  if (sum('lensSpots')) console.log(`sun-catchers (Солнцелов): spots ${sum('lensSpots')} (${res.filter(r => r.lensSpots).length} runs), burnt the hero ${sum('lensBurns')}, singed foes ${sum('lensFoes')}, felled ${sum('lensKills')}`);
  if (sum('skateSeen')) console.log(`water striders (Водомерка): ${sum('skateSeen')} seen (${res.filter(r => r.skateSeen).length} runs), turned at the edge ${sum('skateTurns')}, bit the hero ${sum('skateBites')}, sprays ${sum('skateSprays')}, drops on the hero ${sum('skateWet')}`);
  if (sum('moleRuns')) console.log(`blind diggers (Слепыш): heard the hero ${sum('moleRuns')} times (${res.filter(r => r.moleRuns).length} runs), bit him at the run ${sum('moleBites')}, lost him ${sum('moleLost')}, felled ${sum('moleKills')}`);
  if (sum('elkRages') || sum('elkLeft')) console.log(`elks (Сохатый): angered ${sum('elkRages')} (${res.filter(r => r.elkRages).length} runs), charges ${sum('elkCharges')}, foes gored ${sum('elkGored')}, felled by it ${sum('elkKills')}, on the hero ${sum('elkHits')} (per run ${(sum('elkHits') / res.length).toFixed(1)}, health ${(sum('elkHurt') / res.length).toFixed(1)}), calmed ${sum('elkCalmed')}, walked off ${sum('elkLeft')}, elks felled ${sum('elkFelled')}`);
  if (sum('toadSnaps')) console.log(`toads' tongues (Жабий язык): shots snapped up ${sum('toadSnaps')} (per run ${(sum('toadSnaps') / res.length).toFixed(1)}, ${res.filter(r => r.toadSnaps).length} runs), shaman wounds per run ${(sum('shamanHurt') / res.length).toFixed(1)}`);
  if (sum('heronFlights')) console.log(`herons (Цапля): flights to a pool ${sum('heronFlights')} (${res.filter(r => r.heronFlights).length} runs), strikes ${sum('heronJabs')}, on the hero ${sum('heronHits')} (per run ${(sum('heronHits') / res.length).toFixed(1)}), on foes ${sum('heronFoes')}, felled ${sum('heronKills')}, swallowed ${sum('heronGulps')}, herons felled ${sum('heronFelled')}`);
  if (sum('crowHops')) console.log(`scarecrows (Пугало): hops at his back ${sum('crowHops')} (${res.filter(r => r.crowHops).length} runs), frozen by a look ${sum('crowFreezes')}, bites ${sum('crowBites')}, felled ${sum('crowKills')}`);
  if (sum('harvUps')) console.log(`reapers (Жница): sickles raised ${sum('harvUps')} (${res.filter(r => r.harvUps).length} runs), thrown ${sum('harvThrows')}, cuts on the hero ${sum('harvHits')}, foes cut ${sum('harvCuts')}, felled by the sickle ${sum('harvKills')}, dropped ${sum('harvDrops')}, reapers felled ${sum('harvFelled')}`);
  if (sum('arrowStuck')) console.log(`arrows stuck in foes (Мёртвый стрелок): ${sum('arrowStuck')} (${res.filter(r => r.arrowStuck).length} runs), felled ${sum('arrowKills')}`);
  if (sum('packHowls') || sum('packFelled')) console.log(`grey she-wolves (Седая волчица): howls ${sum('packHowls')} (${res.filter(r => r.packHowls).length} runs), springs ${sum('packRushes')} by ${sum('packSprung')} wolves, bites ${sum('packBites')}, ran into each other ${sum('packCrashes')} times (${sum('packDowned')} wolves, best ${Math.max(...res.map(r => r.packBest || 0))}), she-wolves felled ${sum('packFelled')}, wolves scared off ${sum('packScared')}`);
  if (sum('leopardLeaps')) console.log(`snow leopards (Снежный барс): ${sum('leopardLeaps')} springs (${res.filter(r => r.leopardLeaps).length} runs), from behind ${sum('leopardBack')}, landed on the hero ${sum('leopardHits')}, felled ${sum('leopardKills')}`);
  if (sum('jetSweeps')) console.log(`forge-blowers (Горнодув): jets ${sum('jetSweeps')} (${res.filter(r => r.jetSweeps).length} runs), burnt the hero ${sum('jetBurns')}, burnt foes ${sum('jetFoes')}, felled ${sum('jetKills')}`);
  if (sum('qShots')) console.log(`crossbowmen (Самострельщик): quarrels ${sum('qShots')}, struck the hero ${sum('qHits')}, just missed him ${sum('qGrazes')}, foes pierced ${sum('qFoes')}, felled ${sum('qKills')}`);
  if (sum('sapPlanted')) console.log(`mine sappers (Гоблин-подрывник): charges set ${sum('sapPlanted')}, flared by the hero ${sum('sapTrips')}, struck the hero ${sum('sapHits')}, foes caught ${sum('sapFoes')}, felled ${sum('sapKills')}, clouds of gas lit ${sum('sapGas')}; charges per run, sorted: ${res.map(r => r.sapPlanted).sort((x, y) => x - y).join(' ')}`);
  if (sum('restlessUp')) console.log(`restless shades («Неупокоенные»): rose ${sum('restlessUp')}, laid to rest again ${sum('restlessDown')}, rose per run, sorted: ${res.map(r => r.restlessUp).sort((x, y) => x - y).join(' ')}`);
  if (sum('seasonRanks')) console.log(`seasoned foes («Матёрые»): ranks gained ${sum('seasonRanks')}, foes at the top rank ${sum('seasonTop')}, ranked foes felled ${sum('seasonFelled')}`);
  if (sum('charmsUp')) console.log(`charm elites (Заговорённая элита) ${sum('charmsUp')} in ${res.filter(r => r.charmsUp).length} runs: stones touched ${sum('charmsTouched')}, chipped down ${sum('charmsChipped')}, crumbled with the elite ${sum('charmsFaded')}; harm glanced off ${sum('charmCut')}`);
  if (sum('glutMeals')) console.log(`glutton elites (Ненасытная элита) in ${res.filter(r => r.glutMeals).length} runs: foes eaten ${sum('glutMeals')}  spilled on death ${sum('glutSpills')} times, ${Math.round(sum('glutXp'))} xp`);
  if (sum('mucks')) console.log(`kikimora clumps thrown ${sum('mucks')}  struck the hero ${sum('muckHits')}`);
  if (sum('dams')) console.log(`beaver dams raised ${sum('dams')}  hero leant on a log ${sum('damBump').toFixed(0)} s (${(sum('damBump') / sum('dams')).toFixed(2)} s a dam)  foes held ${sum('damFoe').toFixed(0)} foe-s`);
  if (sum('mirages')) console.log(`mirage flasks (Морок) picked ${sum('mirages')} in ${res.filter(r => r.mirages).length} runs, most foes drawn at once per run, sorted: ${res.filter(r => r.mirages).map(r => r.mirageMost).sort((a, b) => a - b).join(' ')}; slowed by the bursts ${sum('mirageSlowed')}`);
  if (sum('wards')) console.log(`rowan wards picked ${sum('wards')} in ${res.filter(r => r.wards).length} runs, blows turned aside ${sum('wardBlocks')} (${(sum('wardBlocks') / sum('wards')).toFixed(1)} a ward)`);
  if (sum('heelOn')) console.log(`own shadow (Тень по пятам): ${sum('heelHits')} blows, ${(sum('heelHits') / res.length).toFixed(1)} a run, runs with none ${res.filter(r => !r.heelHits).length} of ${res.length}`);
  if (sum('avals')) console.log(`avalanches ${sum('avals')}  hero caught ${sum('avalHits')}  buried ${sum('buried')} (${Math.round(sum('buried') / sum('avals'))} an avalanche, best ${Math.max(...res.map(r => r.avalBest))})`);
  if (sum('freed')) console.log(`captive archers freed ${sum('freed')} in ${res.filter(r => r.freed).length} runs, arrows ${sum('allyShots')}, kills ${sum('allyKills')} (${Math.round(sum('allyKills') / sum('freed'))} a archer)`);
  { const hr = res.filter(r => r.trophies >= 0); if (hr.length) console.log(`hunt trophies (Охотничий азарт) in ${hr.length} runs, per run, sorted: ${hr.map(r => r.trophies).sort((a, b) => a - b).join(' ')}; won ${hr.filter(r => r.won).length}`); }
  { const pr = res.filter(r => r.poiseBest >= 0); if (pr.length) { const med = a => a.sort((x, y) => x - y)[a.length >> 1];   // Без царапины
    console.log(`unscathed (Без царапины) in ${pr.length} runs: best sparks per run, sorted: ${pr.map(r => r.poiseBest).sort((a, b) => a - b).join(' ')}; rings broken a run, median ${med(pr.map(r => r.poiseBreaks))}; won ${pr.filter(r => r.won).length}`); } }
  if (sum('keys')) console.log(`rusty keys ${sum('keys')} in ${res.filter(r => r.keys).length} runs: caches opened ${sum('cOpen')}, sunk ${sum('cLost')}`);
  { const rr = res.filter(r => r.hurlGrabs), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`hurler elites (Элита-метательница) in ${rr.length} runs: grabbed ${sum('hurlGrabs')} foes, threw ${sum('hurls')} (dropped ${sum('hurlDrops')}), struck the hero ${sum('hurlHits')} times, foes struck on landing ${sum('hurlFoes')}, felled ${sum('hurlKills')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.yearTurns), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`wheel of the year («Колесо года») in ${rr.length} runs: seasons turned ${sum('yearTurns')} (${(sum('yearTurns') / rr.length).toFixed(1)} a run), spring could mend ${Math.round(sum('yearSpring'))} health; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.scarSum), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`scars («Шрамы») in ${rr.length} runs: greatest health scarred ${Math.round(sum('scarSum'))} in all (${Math.round(sum('scarSum') / rr.length)} a run), most at once per run median ${[...rr.map(r => r.scarPeak)].sort((a, b) => a - b)[rr.length >> 1].toFixed(1)}, levels that healed them ${sum('scarHeals')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.pouchDrops || r.pouchSlow), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`heavy pouch («Тяжёлая сума») in ${rr.length} runs: pace lost ${Math.round(sum('pouchSlow'))} s of running in all (${Math.round(sum('pouchSlow') / rr.length)} a run, ${(100 * sum('pouchSlow') / Math.max(1, rr.reduce((n, r) => n + r.t, 0))).toFixed(1)}% of the time alive), emptied ${sum('pouchDrops')} times; won ${rr.filter(r => r.won).length}`); }
  if (sum('gooseLots')) console.log(`geese (Гуси): gaggles ${sum('gooseLots')}, chased the hero ${sum('gooseChases')} times, bit him ${sum('gooseBites')}, scared ${sum('gooseScares')} times, foes knocked aside ${sum('gooseHits')} (${sum('gooseKills')} died; most in one flight per run, sorted: ${res.map(r => r.gooseBest).sort((a, b) => a - b).join(' ')})`);
  if (sum('organN')) console.log(`crystal organs (Хрустальный орган): ${sum('organN')} grew, notes caught ${sum('organNotes')} and missed ${sum('organMiss')}, foes struck ${sum('organHits')} (${(sum('organHits') / Math.max(1, sum('organNotes'))).toFixed(1)} a note), felled ${sum('organKills')}, chests ${sum('organRich')}, without a miss ${sum('organFull')}, left unheard ${sum('organLost')}; the longest row (sorted): ${res.map(r => r.organBest).sort((a, b) => a - b).join(' ')}; without a miss, by runs: ${res.map(r => r.organFull).sort((a, b) => a - b).join(' ')}`);
  if (sum('gateN')) console.log(`fort gates (Ворота заставы): ${sum('gateN')} stood, run through ${sum('gateRuns')} times (never ${sum('gateLost')}), foes crushed ${sum('gateCrushed')} (${(sum('gateCrushed') / Math.max(1, sum('gateSlams'))).toFixed(1)} a drop, felled ${sum('gateKills')}), chests ${sum('gateRich')}, broken by guardians ${sum('gateBreach')}, shots stopped ${sum('gateShots')}, struck by its stones ${sum('gateStones')}; the most at once (sorted): ${res.map(r => r.gateBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('hutN')) console.log(`huts on hen's legs (Избушка на курьих ножках): ${sum('hutN')}, sat down ${sum('hutSat')} (runs with 3+: ${res.filter(r => r.hutSat >= 3).length}, 5+: ${res.filter(r => r.hutSat >= 5).length}), left unfaced ${sum('hutLost')}; foes trodden on ${sum('hutTrod')}, raked ${sum('hutKicks')} (most by one ${Math.max(...res.map(r => r.hutBest))}), struck by the thump ${sum('hutThumps')}, felled ${sum('hutKills')}; pies eaten ${sum('hutPies')} (${(sum('hutPies') / Math.max(1, sum('hutSat'))).toFixed(1)} a sitting)`);
  if (sum('bkhN')) console.log(`barkhans (Бархан): ${sum('bkhN')}, pieces of crest brought down ${sum('bkhCuts')} (${(sum('bkhHits') / Math.max(1, sum('bkhCuts'))).toFixed(1)} foes each), felled ${sum('bkhKills')} (most by one ${Math.max(...res.map(r => r.bkhBest))}), foes buried ${sum('bkhGot')}, whole crests ${sum('bkhWhole')}, chests ${sum('bkhRich')} (runs with 3+: ${res.filter(r => r.bkhRich >= 3).length}, 2: ${res.filter(r => r.bkhRich === 2).length}), blown away ${sum('bkhLost')}`);
  if (sum('pnkN')) { const v = k => (sum(k) / res.length).toFixed(1), N = sum('pnkN'), G = Math.max(1, sum('pnkRounds')), pc = k => Math.round(100 * sum(k) / N); console.log(`musical stumps («Займи пенёк»): ${v('pnkN')} games a run; won ${pc('pnkWon')}%, lost ${pc('pnkLost')}%, ran away ${pc('pnkLeft')}%, broken off ${pc('pnkOff')}%; ${(sum('pnkRounds') / N).toFixed(2)} rounds won a game, in ${(sum('pnkLate') / G).toFixed(2)} s; ${v('pnkEarly')} kicks a run; ${(sum('pnkHit') / G).toFixed(1)} struck a round, felled by it ${v('pnkKills')}, +${v('pnkMend')} health; best row by run ${res.map(r => r.pnkBest).sort((a, b) => a - b).join(' ')}`); }
  if (sum('wrmId')) { const v = k => (sum(k) / res.length).toFixed(1), f = Math.max(1, sum('wrmFound')); console.log(`hot and cold («Холодно — горячо»): ${v('wrmId')} searches a run; found ${Math.round(100 * sum('wrmFound') / sum('wrmId'))}%, in ${(sum('wrmSum') / f).toFixed(1)} s, too late ${Math.round(100 * sum('wrmLost') / sum('wrmId'))}%; ${(sum('wrmHit') / f).toFixed(1)} struck as one bursts out, ${(sum('wrmGems') / f).toFixed(1)} crystals; ${v('wrmSinged')} singed and ${v('wrmHops')} jumped a run, felled by it ${v('wrmKills')}, +${v('wrmMend')} health; best row by run ${res.map(r => r.wrmBest).sort((a, b) => a - b).join(' ')}`); }
  if (sum('kntN')) { const v = k => (sum(k) / res.length).toFixed(1), p = k => Math.round(100 * sum(k) / sum('kntN')); console.log(`tug of war («Кто кого перетянет»): ${v('kntN')} bouts a run; won ${p('kntWon')}%, lost ${p('kntLost')}%, broken off ${p('kntFew')}%; ${(sum('kntHeaves') / sum('kntN')).toFixed(1)} heaves and ${(sum('kntSat') / sum('kntN')).toFixed(1)} times they sat a bout; ${(sum('kntDown') / Math.max(1, sum('kntWon'))).toFixed(1)} in the puddle and ${(sum('kntWave') / Math.max(1, sum('kntWon'))).toFixed(1)} thrown by the wave a bout won; ${(sum('kntGems') / Math.max(1, sum('kntWon'))).toFixed(1)} crystals washed to him; felled by it ${v('kntKills')} a run`); }
  if (sum('cufN')) { const v = k => (sum(k) / res.length).toFixed(1); console.log(`cuefa («Цу-е-фа»): ${v('cufN')} rounds a run; won ${v('cufWon')} (${Math.round(100 * sum('cufWon') / sum('cufN'))}%), lost ${v('cufLost')}; foes broken ${(sum('cufBroke') / sum('cufN')).toFixed(1)} a round, bites of those that beat him ${v('cufBit')} a run; flicked ${(sum('cufHits') / Math.max(1, sum('cufWon'))).toFixed(1)} each time, most ${Math.max(...res.map(r => r.cufBest))}, felled ${v('cufKills')} a run`); }
  if (sum('hdgN')) { const v = k => (sum(k) / res.length).toFixed(1); console.log(`hedges («Живая изгородь»): ${v('hdgN')} mazes a run, ${(sum('hdgTime') / sum('hdgN')).toFixed(1)} s in each; out in time ${v('hdgOut')} (${Math.round(100 * sum('hdgOut') / sum('hdgN'))}%), closed on him ${v('hdgShut')}; foes caught ${(sum('hdgIn') / Math.max(1, sum('hdgOut'))).toFixed(1)} each time, most ${Math.max(...res.map(r => r.hdgBest))}, felled ${v('hdgKills')} a run; hedges torn ${v('hdgTorn')}`); }
  if (sum('vltN')) { const v = k => (sum(k) / res.length).toFixed(1); console.log(`leapfrog («Чехарда»): ${v('vltN')} rows a run of ${(sum('vltFoes') / sum('vltN')).toFixed(1)}, leaps ${v('vltLeaps')}; came down on him ${v('vltOuch')}, fell in a heap ${v('vltMiss')}, out of breath ${v('vltTire')}, cut down ${v('vltFew')}; foes in the heaps ${v('vltDown')} (most ${Math.max(...res.map(r => r.vltBest || 0))}), felled by the fall ${v('vltKills')}`); }
  if (sum('spdN')) { const v = k => (sum(k) / res.length).toFixed(1); console.log(`the hot potato («Горячая картошка») came ${v('spdN')} times a run: ${v('spdHeld')} s in his hands, given away ${v('spdGiven')}, thrown at him ${v('spdLobs')} (caught ${v('spdBack')}, missed ${v('spdMiss')}), from foe to foe ${v('spdHops')}; burst in his hands ${v('spdOuch')}, beside him ${v('spdNear')}; foes struck ${v('spdFoes')} (most ${Math.max(...res.map(r => r.spdBest || 0))}), felled ${v('spdKills')}, pieces eaten ${v('spdEaten')}`); }
  if (sum('chmN')) console.log(`the chasm behind him («Пропасть за спиной»): ${(sum('chmN') / res.length).toFixed(0)} marks fell in a run; he fell ${(sum('chmFalls') / res.length).toFixed(1)} times, leapt it ${(sum('chmLeaps') / res.length).toFixed(1)}; foes in ${(sum('chmFoes') / res.length).toFixed(0)}, dead of it ${(sum('chmKills') / res.length).toFixed(0)}; crystals down ${(sum('chmGems') / res.length).toFixed(0)}, up again ${(sum('chmBack') / res.length).toFixed(0)}`);
  if (sum('griefN') || sum('griefUps')) console.log(`misery on a rope («Горе верёвочкой»): whirled ${(sum('griefN') / res.length).toFixed(1)} times a run (let ${(sum('griefK') / Math.max(1, sum('griefN')) * 100).toFixed(0)}% near), ${(sum('griefHits') / Math.max(1, sum('griefN'))).toFixed(1)} foes struck a whirl (best ${Math.max(...res.map(r => r.griefBest))}), felled ${(sum('griefKills') / res.length).toFixed(0)} a run; on his neck ${(sum('griefUps') / res.length).toFixed(1)} times, ${(sum('griefTime') / res.length).toFixed(0)} s a run, whirled off ${(sum('griefOff') / res.length).toFixed(1)}`);
  if (sum('apartN')) console.log(`soul apart («Душа нараспашку»): flew out ${(sum('apartN') / res.length).toFixed(1)} times a run, ${(sum('apartSparks') / sum('apartN')).toFixed(1)} sparks each, home whole ${(sum('apartFull') / sum('apartN') * 100).toFixed(0)}%, short of some ${(sum('apartHalf') / sum('apartN') * 100).toFixed(0)}%; ${(sum('apartTime') / sum('apartN')).toFixed(1)} s apart; bitten through it ${(sum('apartBites') / res.length).toFixed(1)} a run, frozen ${(sum('apartCold') / res.length).toFixed(0)} health a run; its light struck ${(sum('apartHits') / Math.max(1, sum('apartFull'))).toFixed(1)}, felled ${(sum('apartKills') / Math.max(1, sum('apartFull'))).toFixed(1)}`);
  if (sum('oddN')) console.log(`odd or even («Чёт и нечет»): dice rolled ${sum('oddN')} times, ${sum('oddPairs')} doubles, ${sum('oddFires')} fires; burnt the hero ${(sum('oddHits') / res.length).toFixed(1)} times a run (${(sum('oddHits') / sum('oddFires') * 100).toFixed(0)}% of the fires); foes burnt ${(sum('oddFoes') / sum('oddFires')).toFixed(1)} a fire, felled ${(sum('oddKills') / sum('oddFires')).toFixed(1)}; the most in one fire (sorted): ${res.map(r => r.oddBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('giantN')) console.log(`sleeping giant («Спящий великан»): stirred ${sum('giantN')} times, ${(sum('giantRolled') / sum('giantN')).toFixed(1)} foes rolled each time, ran the hero over ${(sum('giantBumps') / res.length).toFixed(1)} times a run, felled rolling or laid out ${(sum('giantDown') / sum('giantN')).toFixed(1)}, the biggest heap (sorted): ${res.map(r => r.giantBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('belts')) console.log(`fallen weapons («Дырявый пояс»): ${sum('belts')}, snatched up ${sum('beltGrabs')} (${(sum('beltHits') / Math.max(1, sum('beltGrabs'))).toFixed(1)} foes a swing, ${sum('beltKills')} felled), came home ${sum('beltHome')}; ${(sum("beltOff") / res.length).toFixed(0)} s a run without one`);
  if (sum('stares')) console.log(`eyes («Око сумрака»): ${sum('stares')} opened, ${sum('stareSeen')} saw him, ${sum('stareHits')} blows; ${sum('stareTurns')} turned on the foes, ${sum('stareFoes')} struck, ${sum('stareKills')} felled`);
  { const rr = res.filter(r => r.shyRuns), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`shy crystals («Пугливые кристаллы») in ${rr.length} runs: took to their heels ${Math.round(sum('shyRuns') / rr.length)} times a run, ran out of breath ${Math.round(sum('shyTired') / rr.length)}, caught on the run ${Math.round(sum('shyCaught') / rr.length)}`); }
  { const rr = res.filter(r => r.tabBeats), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`tambourine elites (Элита с бубном) in ${rr.length} runs: ${sum('tabBeats')} beats (${(sum('tabBeats') / rr.length).toFixed(1)} a run) sent ${sum('tabSurged')} foes bounding (${(sum('tabSurged') / Math.max(1, sum('tabBeats'))).toFixed(1)} a beat), ${sum('tabBites')} bites in the bound (${(sum('tabBites') / rr.length).toFixed(1)} a run), ${sum('tabFalls')} fell and dazed ${sum('tabDazed')} foes; won ${rr.filter(r => r.won).length} of ${rr.length}`); }
  { const rr = res.filter(r => r.phoN), sum = k => rr.reduce((n, r) => n + r[k], 0), G = Math.max(1, sum('phoShots')), pc = k => Math.round(sum(k) / G * 100), b = rr.map(r => r.phoBest).sort((x, y) => x - y); if (rr.length) console.log(`light-writing elites (Элита-светописец) ${sum('phoN')} in ${rr.length} runs: ${sum('phoGo')} boxes, ${sum('phoShots')} pictures, ${(sum('phoFaces') / G).toFixed(1)} faces on each (best of a run ${b[b.length >> 1]}, of all ${b[b.length - 1]}), he spoilt ${pc('phoSpoilt')}%, smeared in a dash ${pc('phoSmear')}%, empty ${pc('phoBare')}%, of herself ${pc('phoSelf')}%, ${sum('phoKills')} felled by it`); }
  { const rr = res.filter(r => r.gspN), sum = k => rr.reduce((n, r) => n + r[k], 0), G = Math.max(1, sum('gspGo')), pg = k => (sum(k) / G).toFixed(1), pc = k => Math.round(sum(k) / G * 100); if (rr.length) console.log(`gossiping elites (Элита-сплетница) ${sum('gspN')} in ${rr.length} runs: ${sum('gspGo')} words, heard by ${pg('gspHeard')} each (${pg('gspPicks')} cans picked up), he ran through ${pg('gspPlucks')} threads, garbled ${pg('gspTwists')} times; spoilt ${pc('gspSpoilt')}%, ${pg('gspBad')} heard nonsense, ${pg('gspScolds')} told her off, she blushed ${pc('gspReds')}%; ${pg('gspMad')} rushed at him (${sum('gspBites')} bites in all), cut short ${pc('gspCut')}%, a telling-off felled ${sum('gspKills')}; most wrong ears in a word by run ${rr.map(r => r.gspBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => r.wepN), sum = k => rr.reduce((n, r) => n + r[k], 0), G = Math.max(1, sum('wepGo')), pc = k => Math.round(sum(k) / G * 100); if (rr.length) console.log(`weeping elites (Элита-несмеяна) ${sum('wepN')} in ${rr.length} runs: ${sum('wepGo')} fits, ${(sum('wepTrips') / G).toFixed(1)} foes down in each (${(sum('wepChain') / G).toFixed(1)} taken along, ${(sum('wepBowls') / G).toFixed(1)} bowled over), he skids ${(sum('wepSkids') / G).toFixed(1)} times; laughed ${pc('wepFun')}% (${(sum('wepGiggles') / Math.max(1, sum('wepFun'))).toFixed(1)} foes with her, felled laughing ${sum('wepDied')}), sniffed ${pc('wepCalm')}%, howled ${pc('wepWails')}% (hit ${sum('wepHits')}); a fall felled ${sum('wepKills')}; most down in a fit by run ${rr.map(r => r.wepBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => r.brsN), sum = k => rr.reduce((n, r) => n + r[k], 0), M = Math.max(1, sum('brsMade')), G = Math.max(1, sum('brsGo')); if (rr.length) console.log(`brush elites (Элита-рисовальщица) ${sum('brsN')} in ${rr.length} runs of ${res.length}: painted ${sum('brsGo')} times (${(sum('brsGo') / sum('brsN')).toFixed(1)} each), men ${sum('brsMade')}, smeared ${(100 * sum('brsWiped') / M).toFixed(0)}%, got up ${(100 * sum('brsAlive') / M).toFixed(0)}% and ${sum('brsKills')} of them felled; she flat ${sum('brsFlat')} (${(100 * sum('brsFlat') / G).toFixed(0)}%), rubs ${(sum('brsRubs') / Math.max(1, sum('brsFlat'))).toFixed(1)} each, rubbed out ${sum('brsOut')}`); }
  { const rr = res.filter(r => r.skpN), sum = k => rr.reduce((n, r) => n + r[k], 0), U1 = Math.max(1, sum('skpTurns')), F1 = Math.max(1, sum('skpKnots')); if (rr.length) console.log(`rope elites (Элита со скакалкой) ${sum('skpN')} in ${rr.length} runs of ${res.length}: ropes ${sum('skpTurns')} (${(sum('skpTurns') / sum('skpN')).toFixed(1)} each), beats ${sum('skpBeats')}, on the hero ${sum('skpHurt')} (${(sum('skpHurt') / sum('skpN')).toFixed(1)} an elite), on foes ${sum('skpWhip')}, run under ${sum('skpJumps')}, tangled ${sum('skpKnots')} (${(sum('skpKnots') / U1 * 100).toFixed(0)}%), foes lashed ${sum('skpHits')} (${(sum('skpHits') / F1).toFixed(1)} a tangle, most ${Math.max(...rr.map(r => r.skpBest))}), guardians ${sum('skpBossed')}, felled ${sum('skpKills')}`); }
  { const rr = res.filter(r => r.stlN), sum = k => rr.reduce((n, r) => n + r[k], 0), U1 = Math.max(1, sum('stlUps')), F1 = Math.max(1, sum('stlFalls')); if (rr.length) console.log(`stilt elites (Элита на ходулях) ${sum('stlN')} in ${rr.length} runs of ${res.length}: up ${sum('stlUps')} (${(sum('stlUps') / sum('stlN')).toFixed(1)} each), steps ${sum('stlSteps')}, on the hero ${sum('stlStomps')} (${(sum('stlStomps') / sum('stlN')).toFixed(1)} an elite), knocked out ${sum('stlKicks')} (${(sum('stlKicks') / U1 * 100).toFixed(0)}%), falls ${sum('stlFalls')}, foes under them ${sum('stlHits')} (${(sum('stlHits') / F1).toFixed(1)} a fall, most ${Math.max(...rr.map(r => r.stlBest))}), guardians ${sum('stlBossed')}, felled ${sum('stlKills')}`); }
  { const rr = res.filter(r => r.thbN), sum = k => rr.reduce((n, r) => n + r[k], 0), W1 = Math.max(1, sum('thbWins')), G1 = Math.max(1, sum('thbGames')); if (rr.length) console.log(`thimble elites (Элита-напёрсточница) ${sum('thbN')} in ${rr.length} runs of ${res.length}: games ${sum('thbGames')} (${(sum('thbGames') / sum('thbN')).toFixed(1)} each), picked right ${sum('thbWins')} (${(sum('thbWins') / G1 * 100).toFixed(0)}%), wrong ${sum('thbMiss')} (${(sum('thbMiss') / G1 * 100).toFixed(0)}%), not at all ${sum('thbLate')}, bounds ${sum('thbHops')}, foes struck ${sum('thbHits')} (${(sum('thbHits') / W1).toFixed(1)} a win, most in one ${Math.max(...rr.map(r => r.thbBest))}), felled ${sum('thbKills')}`); }
  { const rr = res.filter(r => r.mntN), sum = k => rr.reduce((n, r) => n + r[k], 0), P1 = Math.max(1, sum('mntPulls')); if (rr.length) console.log(`mantle elites (Элита в мантии) ${sum('mntN')} in ${rr.length} runs of ${res.length}: thrown out ${sum('mntLays')} (${(sum('mntLays') / sum('mntN')).toFixed(1)} each), struck the hero ${sum('mntHits')}, pulled ${sum('mntPulls')} (${(sum('mntPulls') / sum('mntN') * 100).toFixed(0)}% of them), foes down ${sum('mntFell')} (${(sum('mntFell') / P1).toFixed(1)} each, most ${Math.max(...rr.map(r => r.mntBest))}), slipped on his train ${sum('mntTrips')} (${(sum('mntTrips') / P1).toFixed(1)} a wearing), felled ${sum('mntKills')}, harm softened ${(sum('mntSaved') / rr.length).toFixed(0)} a run`); }
  { const rr = res.filter(r => r.blnN), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`balloon elites (Надутая элита) ${sum('blnN')} in ${rr.length} runs of ${res.length}: taut ${sum('blnFull')} (${(sum('blnFull') / sum('blnN')).toFixed(1)} each), kicked ${sum('blnKicks')} (${(sum('blnKicks') / Math.max(1, sum('blnFull')) * 100).toFixed(0)}%), burst ${sum('blnBangs')}, foes struck ${sum('blnHits')} (${(sum('blnHits') / Math.max(1, sum('blnBangs'))).toFixed(1)} a burst), felled ${sum('blnKills')}, guardians ${sum('blnBossed')}; darts ${sum('blnZips')}, wounds from them ${sum('blnBites')}`); }
  { const rr = res.filter(r => r.lapN), sum = k => rr.reduce((n, r) => n + r[k], 0), S1 = Math.max(1, sum('lapServes')); if (rr.length) console.log(`lapta elites (Элита с лаптой) ${sum('lapN')} in ${rr.length} runs of ${res.length}: balls batted ${sum('lapServes')} (${(sum('lapServes') / sum('lapN')).toFixed(1)} each), batted back ${sum('lapBacks')} (${(sum('lapBacks') / S1 * 100).toFixed(0)}%), missed by her ${sum('lapOuts')}, let fall ${sum('lapLate')} (wounded him ${sum('lapWounds')}); foes struck ${sum('lapHits')} (${(sum('lapHits') / Math.max(1, sum('lapBacks'))).toFixed(1)} a return), felled ${sum('lapKills')}`); }
  { const rr = res.filter(r => r.dorN), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`gatekeeper elites (Элита-привратница) ${sum('dorN')} in ${rr.length} runs of ${res.length}: pairs of doors ${sum('dorOpens')}, foes through a pair ${(sum('dorIn') / Math.max(1, sum('dorOpens'))).toFixed(1)}; slammed by the hero ${sum('dorSlams')}, by her fall ${sum('dorFalls')}; foes struck by a slam ${(sum('dorHits') / Math.max(1, sum('dorSlams') + sum('dorFalls'))).toFixed(1)}, felled ${sum('dorKills')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.matN), sum = k => rr.reduce((n, r) => n + r[k], 0), per = k => (sum(k) / Math.max(1, sum('matN'))).toFixed(1); if (rr.length) console.log(`nesting-doll elites (Элита-матрёшка) ${sum('matN')} in ${rr.length} runs of ${res.length}: ${sum('matFelled')} felled for good, shells opened ${per('matOpens')} each, ${per('matIn')} climbed into, ${per('matFoot')} trodden on; ${sum('matBursts')} bursts struck ${(sum('matHits') / Math.max(1, sum('matBursts'))).toFixed(1)} foes each, felled ${(sum('matKills') / Math.max(1, sum('matBursts'))).toFixed(1)}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.toyBreaks), sum = k => rr.reduce((n, r) => n + r[k], 0), per = k => (sum(k) / Math.max(1, sum('toyBreaks'))).toFixed(1); if (rr.length) console.log(`wind-up elites (Заводная элита) in ${rr.length} runs of ${res.length}: springs broken ${sum('toyBreaks')} (${(sum('toyBreaks') / res.length).toFixed(1)} a run), ${per('toyHits')} foes struck a break, ${per('toyKills')} felled; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.swaps || r.swapSnaps), sum = k => rr.reduce((n, r) => n + r[k], 0), per = k => (sum(k) / Math.max(1, sum('swaps'))).toFixed(1); if (rr.length) console.log(`changeling elites (Элита-подменыш) in ${rr.length} runs: traded places ${sum('swaps')} times (${(sum('swaps') / rr.length).toFixed(1)} a run), threads broken ${sum('swapSnaps')}; ${per('swapCrowd')} foes round him as he landed, ${per('swapHurts')} wounds in the second and a half after; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.leechT), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`leech elites (Элита-пиявка) in ${rr.length} runs: drank ${Math.round(sum('leechXp'))} crystals' worth (${Math.round(sum('leechXp') / rr.length)} a run) over ${Math.round(sum('leechT'))} s (${(sum('leechT') / rr.length).toFixed(1)} s a run), ${sum('leechSpills')} felled spilled back ${Math.round(sum('leechBack'))} (${Math.round(100 * sum('leechBack') / Math.max(1, sum('leechXp')))}% of what they drank); won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.burrThrown), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`burr elites (Репейная элита) in ${rr.length} runs: burrs thrown ${sum('burrThrown')}, stuck on the hero ${sum('burrStuck')} (${Math.round(100 * sum('burrStuck') / Math.max(1, sum('burrThrown')))}%), most at once ${Math.max(...rr.map(r => r.burrPeak))}, wounds heavier by ${Math.round(sum('burrExtra'))} hp in all (${Math.round(sum('burrExtra') / rr.length)} a run, ${(100 * sum('burrExtra') / Math.max(1, rr.reduce((n, r) => n + (r.hurtSum || 0), 0))).toFixed(1)}% of all wounds), shed by its fall ${sum('burrShed')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.rewindN || r.rewindBroken), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`rewind elites (Возвратная элита) in ${rr.length} runs: stepped back ${sum('rewindN')} times, health taken back ${Math.round(sum('rewindHeal'))} (${Math.round(sum('rewindHeal') / Math.max(1, sum('rewindN')))} a step), echoes broken by the hero ${sum('rewindBroken')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.shackles || r.shackMiss); if (rr.length) console.log(`shackle elites: chained the hero ${sum('shackles')} times in ${rr.length} runs, missed ${sum('shackMiss')}; snapped by a dash ${sum('shackSnaps')}, sprang open ${sum('shackOpen')}, dropped (elite fell) ${sum('shackFall')}; held ${sum('shackHeld').toFixed(0)} s, ${sum('shackTaut').toFixed(0)} s of it taut; elites dragged ${sum('shackDrag')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.gyreUp); if (rr.length) console.log(`stone whirl elites: ${rr.reduce((n, r) => n + r.gyreUp, 0)} in ${rr.length} runs; stones chipped ${rr.reduce((n, r) => n + r.gyreChips, 0)}, broken ${rr.reduce((n, r) => n + r.gyreBroken, 0)}, grown back ${rr.reduce((n, r) => n + r.gyreRegrown, 0)}; struck the hero ${rr.reduce((n, r) => n + r.gyreHits, 0)} times; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.placeN), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`circles of power («Место силы») in ${rr.length} runs: ${sum('placeN')} lit, stepped into ${sum('placeEnter')} times, ${sum('placeTime')} s inside (${(100 * sum('placeTime') / Math.max(1, sum('placeN') * 14)).toFixed(0)}% of their time), ${sum('placeGold')} s golden; s golden per run, sorted: ${rr.map(r => r.placeGold).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.snaresOn), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`forgotten traps («Забытые капканы») in ${rr.length} runs: laid ${sum('snaresLaid')}, the hero caught ${sum('snaresHero')} times, foes caught ${sum('snaresFoes')}, felled by the jaws ${sum('snareKills')}; hero caught per run, sorted: ${rr.map(r => r.snaresHero).sort((a, b) => a - b).join(' ')}; wounds from them ${Math.round(rr.reduce((n, r) => n + ((r.hurtBy || {}).snares || 0), 0))}`); }
  { const rr = res.filter(r => r.hatLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`caps of invisibility (Шапка-невидимка) in ${rr.length} runs (at 5: ${rr.filter(r => r.hatLv >= 5).length}): worn ${sum('hatN')} times (${(sum('hatN') / rr.length).toFixed(1)} a run), hidden ${sum('hatHid').toFixed(0)} s (${(100 * sum('hatHid') / Math.max(1, sum('t'))).toFixed(1)}% of their time), foes fooled ${sum('hatLost')} (${(sum('hatLost') / Math.max(1, sum('hatN'))).toFixed(1)} a time, most still at it when it wore off ${Math.max(...rr.map(r => r.hatBest))}); won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.cuckLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`cuckoo clocks (Часы с кукушкой) in ${rr.length} runs (at 5: ${rr.filter(r => r.cuckLv >= 5).length}): struck ${sum('cuckN')} hours (${(sum('cuckN') / rr.length).toFixed(1)} a run), ${sum('cuckCalls')} calls; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.hornLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`hunting horns (Охотничий рог) in ${rr.length} runs (at 5: ${rr.filter(r => r.hornLv >= 5).length}): ${sum('hornBlows')} calls (${(sum('hornBlows') / rr.length).toFixed(1)} a run), ${sum('hornFoes')} foes thrown back (${(sum('hornFoes') / Math.max(1, sum('hornBlows'))).toFixed(1)} a call, best ${Math.max(...rr.map(r => r.hornBest))}), ${sum('hornFrights')} scared off; calls per run, sorted: ${rr.map(r => r.hornBlows).sort((a, b) => a - b).join(' ')}; best streak per run, median ${rr.map(r => r.streakTop).sort((a, b) => a - b)[rr.length >> 1]}`); }
  { const rr = res.filter(r => r.leafLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`plantain leaves (Подорожник) in ${rr.length} runs (at 5: ${rr.filter(r => r.leafLv >= 5).length}): wounds ${Math.round(sum('hurtSum'))} health, put to mend ${Math.round(sum('leafIn'))}, mended back ${Math.round(sum('leafMended'))} (${(100 * sum('leafMended') / Math.max(1, sum('hurtSum'))).toFixed(0)}% of the wounds) in ${sum('leafMends')} mendings; mended per run, sorted: ${rr.map(r => Math.round(r.leafMended)).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.veilLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`veils (Туманная вуаль) in ${rr.length} runs (at 5: ${rr.filter(r => r.veilLv >= 5).length}): shots slowed ${sum('veilShots')}, of them hit the hero ${sum('veilHits')} (${(100 * sum('veilHits') / Math.max(1, sum('veilShots'))).toFixed(0)}%); won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.stasisLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`stasis (Застывший миг) in ${rr.length} runs (at 5: ${rr.filter(r => r.stasisLv >= 5).length}): time stopped ${sum('stasisN')} times, ${Math.round(sum('stasisTime'))} s in all; stops per run, sorted: ${rr.map(r => r.stasisN).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.weaselLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`weasel (Свисток ласки) in ${rr.length} runs (at 5: ${rr.filter(r => r.weaselLv >= 5).length}): errands ${sum('weaselRuns')}, gems fetched ${sum('weaselGems')}, their xp ${Math.round(sum('weaselXp'))}; xp fetched per run, sorted: ${rr.map(r => Math.round(r.weaselXp)).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.trapLv), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`wolf traps (Волчий капкан) in ${rr.length} runs (at 5: ${rr.filter(r => r.trapLv >= 5).length}): set ${sum('trapsSet')}, sprung ${sum('trapsSprung')} (held a foe ${sum('trapsHeld')}), rusted away ${sum('trapsRusted')}, foes felled by the jaws ${sum('trapKills')}; sprung per run, sorted: ${rr.map(r => r.trapsSprung).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.crownOwn), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`crowns (Гранёный венец) in ${rr.length} runs (Самоцветная диадема in ${rr.filter(r => r.diadem).length}): crystals fed ${sum('crownGems')}, shards ${sum('crownShards')} (lost to a full crown ${sum('crownLost')}), foes struck ${sum('crownHits')} (${(sum('crownHits') / Math.max(1, sum('crownShards'))).toFixed(2)} a shard), felled ${sum('crownKills')}, crystals sent home ${sum('crownHome')}${sum('crownSplits') ? `, Княжна's splinters ${sum('crownSplits')} (felled ${sum('crownKidKills')}), shards by themselves ${sum('crownSelfN')}` : ''}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.lassoOwn), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`lassos (Аркан) in ${rr.length} runs (Ловчий аркан in ${rr.filter(r => r.noose).length}): foes roped ${sum('lassoCaught')}, thrown down ${sum('lassoHits')}, foes struck in the ring ${sum('lassoSplash')}, killed by the fall ${sum('lassoKills')}, crystals sent to the hero ${sum('lassoGems')}, left bound ${sum('lassoBound')}, swung round (Табунщик) ${sum('lassoSpins')} striking ${sum('lassoSwept')} foes; roped per run, sorted: ${rr.map(r => r.lassoCaught).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.bubbleOwn), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`bubbles (Зачарованные пузыри) in ${rr.length} runs (Пенная гроздь in ${rr.filter(r => r.froth).length}): blown ${sum('bubbleN')} (small ${sum('bubbleKids')}), foes caught ${sum('bubbleCaught')}, burst on big ones ${sum('bubbleBurst')}, faded ${sum('bubbleFaded')}, squeezes ${sum('bubbleSqueeze')}, splashed ${sum('bubbleSplash')}, held ${Math.round(sum('bubbleHeld'))} s; caught per run, sorted: ${rr.map(r => r.bubbleCaught).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.stakeOwn), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`palisades (Частокол) in ${rr.length} runs (Калёный острог in ${rr.filter(r => r.stockade).length}): rows ${sum('stakeRows')}, foes stopped ${sum('stakeFoes')}, wounds ${sum('stakeHits')}, run through as they came up ${sum('stakeRisen')}, stakes broken ${sum('stakeBroken')} (trampled by a guardian ${sum('stakeTrod')}), splinter wounds ${sum('stakeSplint')}, second rows (Порубежник) ${sum('stakeTwins')}; foes stopped per run, sorted: ${rr.map(r => r.stakeFoes).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.kiteOwn); if (rr.length) console.log(`kites (Воздушный змей) in ${rr.length} runs (Драконий змей in ${rr.filter(r => r.dragonKite).length}): ${rr.reduce((n, r) => n + r.kiteCuts, 0)} cuts, ${rr.reduce((n, r) => n + r.kiteFrights, 0)} foes scared off; cuts per run, sorted: ${rr.map(r => r.kiteCuts).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.ravenOwn); if (rr.length) console.log(`ravens in ${rr.length} runs: ${rr.reduce((n, r) => n + r.ravenDives, 0)} dives, ${rr.reduce((n, r) => n + r.ravenPecks, 0)} pecks, ${rr.reduce((n, r) => n + r.ravenExec, 0)} finished off, ${rr.reduce((n, r) => n + r.ravenGems, 0)} crystals sent; finished off per run, sorted: ${rr.map(r => r.ravenExec).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.pendN); if (rr.length) console.log(`pendulums (Маятник) in ${rr.length} runs: ${rr.reduce((n, r) => n + r.pendN, 0)} came down, foes cut ${rr.reduce((n, r) => n + r.pendCuts, 0)}, slain ${rr.reduce((n, r) => n + r.pendKills, 0)} (best one ${Math.max(...rr.map(r => r.pendBest))}), elites and guardians struck ${rr.reduce((n, r) => n + r.pendHits, 0)}, the hero cut ${rr.reduce((n, r) => n + r.pendHurt, 0)} times; slain per run, sorted: ${rr.map(r => r.pendKills).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('zodiac')); if (rr.length) { const sum = k => rr.reduce((a, r) => a + r[k], 0), n = sum('zodN') || 1; console.log(`constellations (Созвездие) in ${rr.length} runs: ${sum('zodN')} closed (${(sum('zodN') / rr.length).toFixed(1)} a run) of ${sum('zodStars')} stars, foes struck ${sum('zodHits')} (${(sum('zodHits') / n).toFixed(1)} each, most at once ${Math.max(...rr.map(r => r.zodBest))}), felled ${sum('zodKills')}, damage ${Math.round(sum('zodDmg') / rr.length)} a run, crystals ${sum('zodGems')}; won ${rr.filter(r => r.won).length}`); } }
  { const rr = res.filter(r => (r.omens || []).includes('sneeze')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`sneezes (Чих к правде) in ${rr.length} runs: ${(sum('snzN') / rr.length).toFixed(1)} a run; after each ${per('snzF', 'snzN')} foes sneezed, ${per('snzHits', 'snzN')} blows, ${per('snzKills', 'snzN')} felled, ${per('snzShots', 'snzN')} shots blown away; «Будь здоров!» ${(sum('snzBless') / rr.length).toFixed(1)} a run, ${(sum('snzHeal') / rr.length).toFixed(0)} health; most foes after one sneeze, by run: ${rr.map(r => r.snzBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('inside')), sum = k => rr.reduce((n, r) => n + r[k], 0), N = Math.max(1, sum('rubN')); if (rr.length) console.log(`shirts (Рубаха наизнанку) in ${rr.length} runs: ${(sum('rubN') / rr.length).toFixed(1)} a run; a shirt: cuffs ${(sum('rubCuffs') / N).toFixed(1)}, turned ${(sum('rubTurned') / N).toFixed(1)}, blows to their own ${(sum('rubHits') / N).toFixed(1)}, felled ${(sum('rubKills') / N).toFixed(1)}, shaken off ${(sum('rubShook') / N).toFixed(1)}, health ${(sum('rubHeal') / N).toFixed(1)}; the shirt itself beat him ${Math.round(100 * sum('rubOwn') / N)}% of the times; most cuffs at once: ${rr.map(r => r.rubBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => (r.omens || []).includes('daisy')), sum = k => rr.reduce((n, r) => n + r[k], 0), N = Math.max(1, sum('dsyN')), W = sum('dsyHeld') + sum('dsyAuto') || 1; if (rr.length) console.log(`daisies (Любит, не любит) in ${rr.length} runs: ${(sum('dsyN') / rr.length).toFixed(1)} a run, ${(sum('dsyPet') / N).toFixed(1)} petals off one, ${Math.round(100 * sum('dsyHeld') / W)}% of the words chosen (${[0, 1, 2, 3, 4, 5].map(w => rr.reduce((n, r) => n + r.dsyW[w], 0)).join(' ')}); a word: struck ${(sum('dsyHits') / W).toFixed(1)}, felled ${(sum('dsyKills') / W).toFixed(1)}, smitten ${(sum('dsyLove') / W).toFixed(1)}, taken ${(sum('dsyTaken') / W).toFixed(1)}; health by kisses ${(sum('dsyHeal') / rr.length).toFixed(1)} a run; different words: ${rr.map(r => r.dsyKinds).sort((a, b) => a - b).join(' ')}; most by one: ${rr.map(r => r.dsyBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => (r.omens || []).includes('slumber')), sum = k => rr.reduce((n, r) => n + r[k], 0), N = Math.max(1, sum('slmN')); if (rr.length) console.log(`dreams (Летал во сне) in ${rr.length} runs: ${(sum('slmN') / rr.length).toFixed(1)} a run, ${(sum('slmWay') / N).toFixed(0)} units flown and ${(sum('slmHits') / N).toFixed(1)} foes trampled a dream, ${(sum('slmKills') / N).toFixed(1)} felled, ${Math.round(100 * sum('slmEarly') / N)}% broken off by a dash; grown by ${(sum('slmGrew') / rr.length).toFixed(1)} health a run; best dream of a run: ${rr.map(r => r.slmBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => (r.omens || []).includes('eagle')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`heads or tails (Орёл или решка) in ${rr.length} runs: ${(sum('eglN') / rr.length).toFixed(1)} coins a run, heads ${sum('eglHead')}, tails ${sum('eglTail')}, ${Math.round(100 * sum('eglAuto') / Math.max(1, sum('eglN')))}% fell by themselves, ${Math.round(100 * sum('eglBig') / Math.max(1, sum('eglN')))}% counted double; ${per('eglDive', 'eglHead')} stoops an eagle; caught ${per('eglCaught', 'eglTail')} a cage; ${per('eglHits', 'eglN')} blows and ${per('eglKills', 'eglN')} felled a coin; most in one cage, by run: ${rr.map(r => r.eglBest).sort((a, b) => b - a).join(' ')}`); }   // Орёл или решка
  { const rr = res.filter(r => (r.omens || []).includes('guest')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`the guest (Упала вилка) in ${rr.length} runs: ${(sum('gstN') / rr.length).toFixed(1)} things fell a run, ${Math.round(100 * sum('gstAuto') / Math.max(1, sum('gstN')))}% by themselves, each struck ${per('gstHits', 'gstN')} (most ${Math.max(...rr.map(r => r.gstMost))}); ${per('gstPins', 'gstMeet')} pinned a fork, ${(sum('gstMeet') / rr.length).toFixed(1)} guests a run, ${per('gstSwept', 'gstMeet')} swept, ${per('gstGems', 'gstMeet')} crystals; felled ${per('gstKills', 'gstMeet')} a round; cakes ${per('gstCakes', 'gstMeet')}; struck by a fork, a spoon, a knife ${['fork', 'spoon', 'knife'].map(id => (rr.reduce((n, r) => n + r.gstLog[id][1], 0) / Math.max(1, rr.reduce((n, r) => n + r.gstLog[id][0], 0))).toFixed(1)).join(' ')}; health lost a minute while one hangs ${['hang', 'else'].map(id => (60 * rr.reduce((n, r) => n + r.gstLog[id][1], 0) / Math.max(1, rr.reduce((n, r) => n + r.gstLog[id][0], 0))).toFixed(0)).join(', else ')}; most swept, by run: ${rr.map(r => r.gstBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('rooster')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`cocks (Третьи петухи) in ${rr.length} runs: ${(sum('dwnN') / rr.length).toFixed(1)} dawns a run, third crow met in the light ${Math.round(100 * sum('dwnMet') / Math.max(1, sum('dwnN')))}%; ${per('dwnCaught', 'dwnN')} caught a dawn, a flood strikes ${per('dwnHits', 'dwnMet')} (${per('dwnPack', 'dwnMet')} at the line), ${per('dwnKills', 'dwnN')} felled a dawn, ${per('dwnShots', 'dwnN')} shots burnt, ${per('dwnGems', 'dwnMet')} crystals; most by one flood, by run: ${rr.map(r => r.dwnBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('crane')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`cranes (Журавлиный клин) in ${rr.length} runs: ${(sum('crnN') / rr.length).toFixed(1)} flocks a run, he met ${Math.round(100 * sum('crnCaught') / Math.max(1, sum('crnN')))}%; with each ${per('crnHits', 'crnCaught')} blows, ${per('crnKills', 'crnCaught')} felled, ${per('crnRoad', 'crnCaught')} flung off the road, ${per('crnShots', 'crnCaught')} shots swept off, ${per('crnGems', 'crnCaught')} crystals; most blows by one flock, by run: ${rr.map(r => r.crnBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('depart')), sum = k => rr.reduce((n, r) => n + r[k], 0), per = (a, b) => (sum(a) / Math.max(1, sum(b))).toFixed(1); if (rr.length) console.log(`before a journey (Присядем на дорожку) in ${rr.length} runs: he sat down ${(sum('depN') / rr.length).toFixed(1)} times a run (up too soon ${sum('depBroke')}), ${per('depSat', 'depN')} foes with him, ${sum('depShots')} shots fell; milestones ${per('depPosts', 'depRoads')} a road, ${per('depHits', 'depPosts')} foes thrown and ${per('depKills', 'depPosts')} felled by each; whole roads ${Math.round(100 * sum('depFull') / Math.max(1, sum('depRoads')))}%, turned back on ${Math.round(100 * sum('depBack') / Math.max(1, sum('depRoads')))}%; most seated at once, by run: ${rr.map(r => r.depBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('china')), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`crockery (Посуда к счастью) in ${rr.length} runs: ${(sum('chinaN') / rr.length).toFixed(1)} sets a run, ${sum('chinaMiss')} looked for nobody; ${(sum('chinaPut') / Math.max(1, sum('chinaN'))).toFixed(1)} stacks a set, smashed ${Math.round(100 * sum('chinaBroke') / Math.max(1, sum('chinaPut')))}% (by his own touch ${sum('chinaTouch')}), slipped off ${sum('chinaSlip')}; the shards struck ${(sum('chinaHits') / Math.max(1, sum('chinaBroke'))).toFixed(1)} a stack, felled ${(sum('chinaKills') / Math.max(1, sum('chinaBroke'))).toFixed(1)}; whole sets ${sum('chinaWhole')} (${Math.round(100 * sum('chinaWhole') / Math.max(1, sum('chinaN')))}%); the longest row per run, sorted: ${rr.map(r => r.chinaBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('iris')), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`rainbows (Радуга) in ${rr.length} runs: ${(sum('irisN') / rr.length).toFixed(1)} a run, ${sum('irisMiss')} looked for nobody; ${(sum('irisDrunk') / Math.max(1, sum('irisN'))).toFixed(1)} foes drunk by one, ${sum('irisKills')} of ${sum('irisDrunk')} killed by the fall, ${sum('frogKills')} of ${sum('frogN')} frogs felled; he ran under ${sum('irisPass')} of ${sum('irisN')}; most by one, by run: ${rr.map(r => r.irisBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => (r.omens || []).includes('salt')), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`free-for-alls (Просыпанная соль) in ${rr.length} runs: ${(sum('saltN') / rr.length).toFixed(1)} pinches a run, ${sum('saltMiss')} on nobody; ${(sum('pileIn') / Math.max(1, sum('pileN'))).toFixed(1)} foes in one (${(sum('saltTook') / Math.max(1, sum('pileN'))).toFixed(1)} salted), ${Math.round(100 * sum('pileKills') / Math.max(1, sum('pileIn')))}% felled there, ${Math.round(sum('pileDmg') / rr.length)} damage a run, ${(sum('pileKicks') / rr.length).toFixed(1)} kicks a run, ${Math.round(sum('pileBig') / rr.length)} damage a run to elites and guardians, ${(sum('pileFelled') / rr.length).toFixed(1)} of them felled, ${Math.round(sum('pileShots') / rr.length)} shots put out; best ${rr.map(r => r.pileBest).sort((a, b) => a - b).join(' ')}`); }
  { const rr = res.filter(r => (r.omens || []).includes('comet')), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`comets (Хвостатая звезда) in ${rr.length} runs: ${Math.round(100 * sum('cometLit') / (sum('cometBlows') || 1))}% of the blows fell in her light, felled there ${sum('cometFelled')}, lashes ${sum('cometN')} (${(sum('cometN') / rr.length).toFixed(1)} a run), foes struck ${sum('cometHits')} (${(sum('cometHits') / (sum('cometN') || 1)).toFixed(1)} each), felled ${sum('cometKills')}; the most felled by one per run, sorted: ${rr.map(r => r.cometBest).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.forkN), sum = k => rr.reduce((n, r) => n + r[k], 0); if (rr.length) console.log(`crossroads (Распутье) in ${rr.length} runs: ${sum('forkN')} stones, roads taken ${sum('forkTook')} (${Math.round(100 * sum('forkTook') / sum('forkN'))}%): sword ${sum('forkM')}, coins ${sum('forkG')}, heart ${sum('forkH')}; a run: ${(sum('forkHot') / rr.length).toFixed(0)} s strong, health paid ${(sum('forkToll') / rr.length).toFixed(0)}, given ${(sum('forkHeal') / rr.length).toFixed(0)}, gold ${(sum('forkCoins') / rr.length).toFixed(0)}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => (r.omens || []).includes('debt')); if (rr.length) { const sum = k => rr.reduce((a, r) => a + r[k], 0), n = sum('debtN') || 1; console.log(`debts (Отсрочка) in ${rr.length} runs: ${n} wounds of ${(sum('debtSum') / n).toFixed(1)} put off, ${Math.round(100 * sum('debtCut') / (sum('debtSum') || 1))}% struck off (half gone in ${Math.round(100 * sum('debtHalves') / n)}%), called in by the next wound ${Math.round(100 * sum('debtCalled') / n)}%; won ${rr.filter(r => r.won).length}`); } }
  { const rr = res.filter(r => r.catOn); if (rr.length) { const n = rr.reduce((a, r) => a + r.catRuns, 0), t = rr.reduce((a, r) => a + r.catTrips, 0); console.log(`black cats (Чёрная кошка) in ${rr.length} runs: ran across ${n} times, foes tripped ${t} (${(t / Math.max(1, n)).toFixed(1)} a cat), blows doubled by bad luck ${rr.reduce((a, r) => a + r.catCrits, 0)}, felled while jinxed ${rr.reduce((a, r) => a + r.catKills, 0)}; tripped per run, sorted: ${rr.map(r => r.catTrips).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); } }
  { const rr = res.filter(r => r.strewOn); if (rr.length) console.log(`strewn crystals (Россыпь) in ${rr.length} runs: flares ${rr.reduce((n, r) => n + r.strewN, 0)}, foes struck ${rr.reduce((n, r) => n + r.strewFoes, 0)}, felled ${rr.reduce((n, r) => n + r.strewKills, 0)}; flares per run, sorted: ${rr.map(r => r.strewN).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.umbraOn); if (rr.length) console.log(`shadow (Тень-спутница) in ${rr.length} runs: struck ${rr.reduce((n, r) => n + r.umbraHits, 0)} times, ${rr.reduce((n, r) => n + r.umbraDmg, 0)} damage, ${rr.reduce((n, r) => n + r.umbraKills, 0)} foes finished; damage per run, sorted: ${rr.map(r => r.umbraDmg).sort((a, b) => a - b).join(' ')}; won ${rr.filter(r => r.won).length}`); }
  { const rr = res.filter(r => r.rushMean >= 0); if (rr.length) console.log(`rush (Разбег) in ${rr.length} runs: mean steps (of 15) while held per run, sorted: ${rr.map(r => r.rushMean.toFixed(1)).sort((a, b) => a - b).join(' ')}; reached full ${rr.reduce((n, r) => n + r.rushFulls, 0)} times, lost ${rr.reduce((n, r) => n + r.rushDrops, 0)} times; won ${rr.filter(r => r.won).length}`); }
  { const tr = res.filter(r => r.thickMean >= 0); if (tr.length) console.log(`in the thick (В гуще) in ${tr.length} runs: mean foes counted while held per run, sorted: ${tr.map(r => r.thickMean.toFixed(1)).sort((a, b) => a - b).join(' ')}; full (12) roars ${tr.reduce((n, r) => n + r.thickFulls, 0)}; won ${tr.filter(r => r.won).length}`); }
  if (sum('murks')) console.log(`marsh murk (Болотный морок) ${sum('murks')}: foes lost the hero ${sum('murkLost')} times, found him again ${sum('murkFound')}; most lost at once per run, sorted: ${res.filter(r => r.murks).map(r => r.murkBest).sort((a, b) => a - b).join(' ')}; won ${res.filter(r => r.murks && r.won).length} of ${res.filter(r => r.murks).length}`);
  if (sum('wispUp')) console.log(`marsh lights: chains ${sum('wispUp')}, lights caught ${sum('wispCaught')}, followed to the end ${sum('wispChains')} (in ${res.filter(r => r.wispChains).length} runs; per run, sorted ${res.map(r => r.wispChains).sort((a, b) => a - b).join(' ')}), foes burnt ${sum('wispBurnt')} (${(sum('wispBurnt') / Math.max(1, sum('wispChains'))).toFixed(1)} a flame), killed ${sum('wispKills')}`);
  if (sum('ropePairs')) console.log(`snow trappers (Снежные ловчие): ${sum('ropePairs')} pairs in ${res.filter(r => r.ropePairs).length} runs  the hero caught ${sum('ropeHits')} times (${(sum('ropeHits') / sum('ropePairs')).toFixed(2)} a pair)  tangled ${Math.round(sum('ropeTime'))} s in all`);
  if (sum('geyBlows')) console.log(`ash geysers (Гейзеры): blew ${sum('geyBlows')}  hero thrown ${sum('geyFlights')} times in ${res.filter(r => r.geyFlights).length} runs  foes scalded ${sum('geyScalds')} (killed ${sum('geyKills')})  knocked by landings ${sum('geyLands')}`);
  if (sum('millN')) console.log(`ruins millstones (Жернов): came ${sum('millN')}  pushed ${sum('millPushes')}  foes crushed ${sum('millKills')}  elites/guardians struck ${sum('millHits')}  most by one stone per run, sorted: ${res.map(r => r.millBest).sort((a, b) => a - b).join(' ')}`);
  if (sum('watchN')) console.log(`ruins watch fires (Сторожевой костёр): lit ${sum('watchN')}  held ${sum('watchHeld')}  trampled out ${sum('watchLost')}  foes burnt by the flare ${sum('watchBurnt')} (felled ${sum('watchKills')})  health warmed back ${sum('watchWarm')}`);
  if (sum('thunders')) console.log(`dry storms (Сухая гроза) ${sum('thunders')}  hero burnt in ${sum('thunderHits')} (${sum('thunderBurns')} burns, dry ${sum('thunderDry')})  foes burnt ${sum('thunderKills')} (${Math.round(sum('thunderKills') / sum('thunders'))} a storm; best per run sorted: ${res.map(r => r.thunderBest).sort((x, y) => x - y).join(' ')})`);
  if (sum('rifts')) console.log(`rifts ${sum('rifts')}  hero burnt in ${sum('riftHits')} (dry ${sum('riftDry')})  foes burnt ${sum('riftKills')} (${Math.round(sum('riftKills') / sum('rifts'))} a rift, best ${Math.max(...res.map(r => r.riftBest))})`);
  if (sum('bindLinks')) console.log(`binding elites: chains thrown ${sum('bindLinks')} in ${res.filter(r => r.bindLinks).length} runs, snapped ${sum('bindSnaps')}, damage carried to the chained ${sum('bindPassed')}`);
  if (sum('hmarks')) console.log(`hunter's marks ${sum('hmarks')} in ${res.filter(r => r.hmarks).length} runs (item taken in ${res.filter(r => r.markLv).length}, at 5: ${res.filter(r => r.markLv >= 5).length}), struck down ${sum('hmarksDown')}, healed ${sum('hmarkHeal')}`);
  if (sum('revenges')) console.log(`medallion rings ${sum('revenges')} in ${res.filter(r => r.revenges).length} runs, dealt ${sum('revengeDmg')} (${Math.round(sum('revengeDmg') / sum('revenges'))} a ring)`);
  if (sum('dashes')) console.log(`dashes per minute ${(sum('dashes') / (sum('t') / 60)).toFixed(1)}  feather taken in ${res.filter(r => r.feather).length} runs (at 3: ${res.filter(r => r.feather >= 3).length})  foes cut ${sum('cuts')}`);
  if (sum('dives')) console.log(`vulture dives ${sum('dives')}  hit the hero ${sum('diveHits')}`);
  if (sum('tshook') || sum('untouched') || sum('quiet')) console.log(`lessons: ${res.filter(r => r.tshook >= 8).length} runs shook 8+ ticks off by dash (most ${Math.max(...res.map(r => r.tshook))})  untouched by vultures to 10:00 ${sum('untouched')}  quiet ruins to 10:00 ${sum('quiet')}`);
  if (sum('faces')) console.log(`statue heads woke ${sum('faces')}  song hits on the hero ${sum('songHits')}  songs missed ${sum('songsMissed')} (runs with 10+: ${res.filter(r => r.songsMissed >= 10).length}, most ${Math.max(...res.map(r => r.songsMissed))})  broken mid-song ${sum('songsCut')} (runs with 3+: ${res.filter(r => r.songsCut >= 3).length}, most ${Math.max(...res.map(r => r.songsCut))})`);
  const spread = k => res.map(r => r[k]).sort((a, b) => a - b).join(' ');
  if (sum('dodges')) console.log(`near misses (shots flown just past the hero) per run, sorted: ${spread('dodges')}`);
  if (sum('blown')) console.log(`shots blown away by the wind ward: ${sum('blown')} in ${res.filter(r => r.blown).length} runs`);   // Ветряной оберег
  if (sum('melted')) {   // Тающие кристаллы
    const mid = k => { const a = res.map(r => r[k]).sort((x, y) => x - y); return a[a.length >> 1]; };
    console.log(`crystals melted per run: median ${mid('melted')}, level at the end: median ${mid('lv')}`);
  }
  {   // Поручения дня: the median count by 5:00 and 10:00 (runs that got there) and the share of runs that reached each goal by 10:00
    const at = (m, k) => res.filter(r => r.qmarks && r.qmarks[m]).map(r => r.qmarks[m][k]);
    const line = (k, goals) => { const a5 = at(300, k), a10 = at(600, k);
      return `${k} ${a5.length ? median(a5) : '-'} / ${a10.length ? median(a10) : '-'} (by 10:00 ${goals.map(g => `${g}+ in ${a10.filter(v => v >= g).length}`).join(', ')})`; };
    console.log(`quests, median by 5:00 / 10:00: ${line('props', [5, 10, 15])}  ${line('dodges', [5, 20])}  ${line('gifts', [2, 3, 4])}`);
  }
  if (sum('faces')) console.log(`per run, sorted: songs missed ${spread('songsMissed')}\n  broken mid-song ${spread('songsCut')}\n  broken while waking ${spread('songsNipped')}`);
  {   // Раны: health lost per foe or map event over all runs, and who struck the last blow of the falls
    const tot = {}, last = {}; let all = 0;
    for (const r of res) { for (const [k, v] of Object.entries(r.hurtBy || {})) { tot[k] = (tot[k] || 0) + v; all += v; } if (!r.won && r.lastHurt) last[r.lastHurt] = (last[r.lastHurt] || 0) + 1; }
    if (all) console.log('wounds (share of health lost): ' + Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${Math.round(v / all * 100)}%`).join('  ')
      + '\n  last blow of the falls: ' + (Object.entries(last).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('  ') || '-'));
  }
  if (sum('alarms')) console.log(`alarms ${sum('alarms')}  per run, sorted: most foes beaten in one alarm ${spread('alarmBest')}`);
  if (sum('tides')) console.log(`tides ${sum('tides')}  kept out of the mire ${sum('tidesDry')}  per run, sorted: dry tides ${spread('tidesDry')}`);
  if (sum('winds')) console.log(`blizzards ${sum('winds')}  per run, sorted: most crystals picked up in one ${spread('windBest')}`);
  if (sum('chains')) console.log(`per run, sorted: crawlers killed whole ${spread('chainsClean')}\n  most pieces ${spread('crawlSplit')}`);
  if (sum('chains')) console.log(`crawlers ${sum('chains')}  most pieces one was cut into: ${[2, 3, 4, 5].map(k => k + '+ in ' + res.filter(r => r.crawlSplit >= k).length + ' runs').join(', ')}  killed whole without a split ${sum('chainsClean')} (per run: ${[5, 10, 15, 20].map(k => k + '+ in ' + res.filter(r => r.chainsClean >= k).length).join(', ')}, most ${Math.max(...res.map(r => r.chainsClean))})`);
  if (sum('chains')) console.log(`crawler chains ${sum('chains')}  heads regrown ${sum('crawlcuts')}`);
  if (sum('lit')) console.log(`sentry light on the hero ${sum('lit')}  horns raised ${sum('hornups')}  blown ${sum('horns')}  cut short ${sum('hornstops')}`);
  if (sum('latched')) console.log(`tick nests ${sum('nests')}  ticks latched ${sum('latched')}  shaken off ${sum('shook')} times  health drunk ${sum('drunk')} (${(sum('drunk') / res.length).toFixed(0)} per run)`);
  if (sum('stings')) console.log(`scorpion stings ${sum('stings')}  hit the hero ${sum('stung')}`);
  if (sum('gulped')) console.log(`gem eaters swallowed ${Math.round(sum('gulped'))} xp, gave back ${Math.round(sum('gemsBack'))} (per run: ${Math.round(sum('gulped') / runs)} in, ${Math.round(sum('gemsBack') / runs)} out)`);
  if (sum('funnels')) console.log(`funnels ${sum('funnels')}  burnt the hero ${sum('funnelHits')}  foes swallowed ${sum('funnelKills')}  (best per run: ${(() => { const b = res.map(r => r.funnelBest).sort((x, y) => x - y); return `median ${b[b.length >> 1]}, max ${b[b.length - 1]}`; })()})`);
  if (sum('caves')) console.log(`cave-ins ${sum('caves')}  hit the hero ${sum('caveHits')}  foes crushed ${sum('caveKills')}  (best per run: ${(() => { const b = res.map(r => r.caveBest).sort((x, y) => x - y); return `median ${b[b.length >> 1]}, max ${b[b.length - 1]}`; })()})`);
  const agg = {};
  for (const r of res) for (const w of r.weapons) (agg[w.id] = agg[w.id] || []).push(w);
  console.log('weapon     owned  share  dmg/s while owned  kills a run');
  for (const [id, a] of Object.entries(agg).sort((x, y) => mean(y[1].map(w => w.dps)) - mean(x[1].map(w => w.dps))))
    console.log(`${id.padEnd(10)} ${pad(a.length, 5)} ${pad(Math.round(mean(a.map(w => w.share)) * 100) + '%', 6)} ${pad(Math.round(mean(a.map(w => w.dps))), 10)} ${pad(Math.round(mean(a.map(w => w.kills))), 18)}`);
}

const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
if (argv[0] === '--job') {
  process.stdout.write(JSON.stringify(runJob(JSON.parse(argv[1]))));
} else if (argv[0] === 'solo') {
  solo(+arg('runs', 6), (arg('weapons', '') || '').split(',').filter(Boolean));
} else if (argv[0] === 'mix') {
  mix(+arg('runs', 24), { why: argv.includes('--why'), hose: argv.includes('--hose'), swing: argv.includes('--swing'), photo: argv.includes('--photo'), gossip: argv.includes('--gossip'), weep: argv.includes('--weep'), brush: argv.includes('--brush'), rope: argv.includes('--rope'), rod: argv.includes('--rod'), sea: argv.includes('--sea'), uzda: argv.includes('--uzda'), zhmur: argv.includes('--zhmur'), apple: argv.includes('--apple'), divo: argv.includes('--divo'), scamp: argv.includes('--scamp'), leshy: argv.includes('--leshy'), crock: argv.includes('--crock'), kolob: argv.includes('--kolob'), uhvat: argv.includes('--uhvat'), skalka: argv.includes('--skalka'), sieve: argv.includes('--sieve'), oxo: argv.includes('--oxo'), pan: argv.includes('--pan'), paper: argv.includes('--paper'), turnip: argv.includes('--turnip'), saucer: argv.includes('--saucer'), kasha: argv.includes('--kasha'), milk: argv.includes('--milk'), suma: argv.includes('--suma'), knights: argv.includes('--knights'), needle: argv.includes('--needle'), swatter: argv.includes('--swatter'), stove: argv.includes('--stove'), seesaw: argv.includes('--seesaw'), anvil: argv.includes('--anvil'), swans: argv.includes('--swans'), sled: argv.includes('--sled'), trolley: argv.includes('--trolley'), karavay: argv.includes('--karavay'), joust: argv.includes('--joust'), sphinx: argv.includes('--sphinx'), sphinxGuess: argv.includes('--sphinx-guess'), flax: argv.includes('--flax'), flaxBlind: argv.includes('--flax-blind'), genie: argv.includes('--genie'), genieBlind: argv.includes('--genie-blind'), knife: argv.includes('--knife'), knifeBlind: argv.includes('--knife-blind'), china: argv.includes('--china'), rooster: argv.includes('--rooster'), guest: argv.includes('--guest'), eagle: argv.includes('--eagle'), slumber: argv.includes('--slumber'), daisy: argv.includes('--daisy'), inside: argv.includes('--inside'), crane: argv.includes('--crane'), sneeze: argv.includes('--sneeze'), depart: argv.includes('--depart'), kubar: argv.includes('--kubar'), gorodki: argv.includes('--gorodki'), bow: argv.includes('--bow'), domino: argv.includes('--domino'), clack: argv.includes('--clack'), goat: argv.includes('--goat'), bayun: argv.includes('--bayun'), pave: argv.includes('--pave'), comb: argv.includes('--comb'), clew: argv.includes('--clew'), mitten: argv.includes('--mitten'), pyatak: argv.includes('--pyatak'), thimble: argv.includes('--thimble'), stilt: argv.includes('--stilt'), mantle: argv.includes('--mantle'), balloon: argv.includes('--balloon'), griefBlind: argv.includes('--grief-blind'), chasmBlind: argv.includes('--chasm-blind'), spudBlind: argv.includes('--spud-blind'), vaultBlind: argv.includes('--vault-blind'), hedgeBlind: argv.includes('--hedge-blind'), cufBlind: argv.includes('--cuf-blind'), kntBlind: argv.includes('--knt-blind'), pnkBlind: argv.includes('--pnk-blind'), wrmBlind: argv.includes('--wrm-blind'), stove: argv.includes('--stove'), stoveBlind: argv.includes('--stove-blind'), smart: argv.includes('--smart'), dash: argv.includes('--dash'), stareBlind: argv.includes('--stare-blind'), beltBlind: argv.includes('--belt-blind'), oddBlind: argv.includes('--odd-blind'), apartBlind: argv.includes('--apart-blind'), giantBlind: argv.includes('--giant-blind'), castle: argv.includes('--castle'), castleBlind: argv.includes('--castle-blind'), lode: argv.includes('--lode'), lodeBlind: argv.includes('--lode-blind'), lace: argv.includes('--lace'), whistle: argv.includes('--whistle'), floe: argv.includes('--floe'), unwrap: argv.includes('--unwrap'), laceBlind: argv.includes('--lace-blind'), mime: argv.includes('--mime'), mimeBlind: argv.includes('--mime-blind'), dune: argv.includes('--dune'), hut: argv.includes('--hut'), goose: argv.includes('--goose'), beads: argv.includes('--beads'), rug: argv.includes('--rug'), sword: argv.includes('--sword'), league: argv.includes('--league'), cloth: argv.includes('--cloth'), fern: argv.includes('--fern'), toy: argv.includes('--toy'), matry: argv.includes('--matry'), door: argv.includes('--door'), lapta: argv.includes('--lapta'), gate: argv.includes('--gate'), organ: argv.includes('--organ'), gateBlind: argv.includes('--gate-blind'), rugBlind: argv.includes('--rug-blind'), sidestep: argv.includes('--sidestep'), give: (arg('give', '') || '').split(',').filter(Boolean), meta: (arg('meta', '') || '').split(',').filter(Boolean), omen: arg('omen', null), endless: argv.includes('--endless'), altars: argv.includes('--altars'), captives: argv.includes('--captives'), keys: argv.includes('--keys'), charm: argv.includes('--charm'), wisps: argv.includes('--wisps'), sail: argv.includes('--sail'), mill: argv.includes('--mill'), geyser: argv.includes('--geyser'), spring: argv.includes('--spring'), chalk: argv.includes('--chalk'), lamps: argv.includes('--lamps'), vein: argv.includes('--vein'), shaft: argv.includes('--shaft'), caravan: argv.includes('--caravan'), snareBlind: argv.includes('--snare-blind'), burrBlind: argv.includes('--burr-blind'), harvBlind: argv.includes('--harv-blind'), locBlind: argv.includes('--loc-blind'), hurlBlind: argv.includes('--hurl-blind'), leopardBlind: argv.includes('--leopard-blind'), place: argv.includes('--place'), comet: argv.includes('--comet'), iris: argv.includes('--iris'), salt: argv.includes('--salt'), fork: argv.includes('--fork') ? argv[argv.indexOf('--fork') + 1] || 'best' : '', pendBlind: argv.includes('--pend-blind'), moleBlind: argv.includes('--mole-blind'), crowBlind: argv.includes('--crow-blind'), plough: argv.includes('--plough'), bank: argv.includes('--bank'), shade: argv.includes('--shade'), helm: argv.includes('--helm'), dew: argv.includes('--dew'), dewBlind: argv.includes('--dew-blind'), wolfBlind: argv.includes('--wolf-blind'), tea: argv.includes('--tea'), drake: argv.includes('--drake'), roll: argv.includes('--roll'), mortar: argv.includes('--mortar'), ban: (arg('ban', '') || '').split(',').filter(Boolean), hero: arg('hero', 'wanderer'), map: arg('map', 'forest'), chal: (arg('chal', '') || '').split(',').filter(Boolean), cfg: JSON.parse(arg('cfg', 'null')), seed0: +arg('seed0', 0) });
} else {
  console.log('usage: node tools/balance.js solo [--runs 6] | mix [--runs 24] [--hero id] [--map id] [--chal a,b] [--endless]');
}
