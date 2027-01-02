// core.js lines 1171–1436: enemySystem, every foe's step: how it walks, what it does, how it shoves and bites.
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        internal static void enemySystem(Game s, double dt)
        {
            var h = s.hero;
            double farX = s.view.w * 0.85, farY = s.view.h * 0.85;
            var lures = runeLures(s);   // Руна-ловушка: armed runes draw walkers off their way
            s.latchN = 0; s.latchSlow = 0;   // Лесной клещ: counted afresh as they cling on
            Dictionary<double, Foe> parts = null;   // Жильный многоног: its parts by id, gathered once the first one moves
            var list = s.enemies;
            for (int i = 0; i < list.Count; i++) { var e = list[i]; if (!e.dead && T(ENEMIES[e.type].banner) && !(s.freezeT > 0)) rally(s, e); }   // Павший знаменосец
            List<Foe> leads = null;   // Седая волчица: the leaders about, each with her pack
            for (int i = 0; i < list.Count; i++) { var e = list[i]; if (!e.dead && !T(e.illusion) && T(ENEMIES[e.type].howl)) (leads ??= new List<Foe>()).Add(e); }
            if (leads != null && !(s.freezeT > 0)) foreach (var e in leads) packLead(s, e, dt);
            if (s.gaggles.Count > 0 && !(s.freezeT > 0)) gaggleSystem(s, dt, farX, farY);   // Гуси: walk, chase or flee
            if (Array.IndexOf(MAPS[s.mapId].roster, "locust") >= 0 && !(s.freezeT > 0)) plagueSystem(s, dt);   // Саранча: do they swarm?
            for (int i = 0; i < list.Count; i++)
            {
                var e = list[i];
                if (e.dead) continue;
                if (e.sleep) { mimicSleep(s, e); continue; }   // a lantern like any other, as far as anyone can tell
                if (e.matT > 0 && !(s.freezeT > 0)) { matryLeap(s, e, dt); continue; }   // Элита-матрёшка: leaping out of her shell
                if (e.dorT > 0 && !(s.freezeT > 0)) { doorPass(s, e, dt); continue; }   // Элита-привратница: between her two doors
                if (T(e.illusion)) { twinHold(s, e, dt); continue; }   // Двоящаяся элита: a double goes where its elite puts it
                if (e.sawFly != null) { sawAir(s, e, dt); continue; }   // Подкидная доска: thrown off it, high over the rye
                if (e.hurl != null) { hurlFly(s, e, dt); continue; }   // Элита-метательница: held up over its head, or flying at the hero
                if (e.lasso != null) { lassoFly(s, e, dt); continue; }   // Аркан: caught in the hero's noose, or flying back into the crowd
                if (e.bub != null) { bubbleHold(s, e, dt); continue; }   // Зачарованные пузыри: caught in a bubble
                if (e.net) { seineHold(s, e, dt); continue; }   // Невод: tangled in the net
                if (e.pile > 0) { pileHold(s, e, dt); continue; }   // Просыпанная соль: in a free-for-all
                if (T(e.ride)) { if (e.flash > 0) e.flash -= dt; continue; }   // Шальной ковёр: aboard one (rideSystem moves it)
                if (e.quiltN > 0 && quiltHold(s, e, dt)) continue;   // Лоскутница: under her quilt
                if (e.irisT > 0) { irisRide(s, e, dt); continue; }   // Радуга: on its way over
                if (e.chinaT > 0) { chinaHold(s, e, dt); continue; }   // Посуда к счастью: a stack of crockery on its head
                if (e.gildT > 0) { gildHold(s, e, dt); continue; }   // Змеёвка: a golden statue for a while
                if (e.yawnT > 0 || e.napT > 0) { napHold(s, e, dt); continue; }   // Сон-трава: yawning, or fast asleep
                if (e.combT > 0) { combHold(s, e, dt); continue; }   // Гребень Яги: caught among the trees
                if (e.frogT > 0) { frogHold(s, e, dt); continue; }   // Радуга: a frog for a while
                if (e.rubT > 0) { rubHold(s, e, dt); continue; }   // Рубаха наизнанку: inside out, at its own kind
                if (e.depT > 0) { departHold(s, e, dt); continue; }   // Присядем на дорожку: it sits
                if (e.turT > 0) { turnipHold(s, e, dt); continue; }   // Репка: in the row, or on the way to it
                if (e.feastT > 0) { feastHold(s, e, dt); continue; }   // Скатерть-самобранка: at the table, or on the way to it
                if (e.fernT > 0) { fernHold(s, e, dt); continue; }   // Цвет папоротника: caught by the ferns
                if (e.gazeT > 0) { gazeHold(e, dt); continue; }   // Потешные огни: staring at the sky
                if (e.jigT > 0) { jigHold(e, dt); continue; }   // Гусли-самогуды: dancing
                if (e.sawI > 0) { sawSit(s, e, dt); continue; }   // Подкидная доска: sitting on its low end
                if (s.freezeT > 0 && !e.boss)
                {   // Ледяная печать: no steps, no casts, no bites; knockback still slides them
                    if (e.state == "latch") e.state = null;   // a frozen tick lets go
                    e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
                    if (e.flash > 0) e.flash -= dt;
                    if (e.orbitCd > 0) e.orbitCd -= dt;
                    if (e.stepCd > 0) e.stepCd -= dt;
                    continue;
                }
                if (e.riseT > 0)
                {   // climbing out of the mire: no steps, no bite yet
                    e.riseT -= dt;
                    if (e.flash > 0) e.flash -= dt;
                    continue;
                }
                if (T(e.trait)) eliteTrait(s, e, dt);
                if (e.luchT > 0) e.luchT -= dt;   // Лучина: it looks into the light
                if (e.downT > 0) e.downT -= dt;   // Стеклянные бусы: flat on its back
                if (e.muhT > 0 && (e.muhT = Max(0, e.muhT - dt)) == 0) muhPop(s, e, CONFIG.props.swatter);   // Мухобойка: pops back up
                if (e.pitT > 0 && (e.pitT -= dt) <= 0) { e.pitT = 0; e.pitUp = s.t + CONFIG.chasm.hop; e.pitRush = s.t + CONFIG.chasm.rushT; addFx(s, new Fx { type = "chmout", x = e.x, y = e.y + e.r * 0.6, r = e.r, t = 0, life = 0.4 }); }   // «Пропасть за спиной»: it springs out, and angry
                if (e.dazeT > 0) e.dazeT -= dt;   // thrown by a hurler: it lies dazed a moment where it came down
                if (e.jinxT > 0) e.jinxT -= dt;   // Чёрная кошка: the bad luck wears off
                if (e.swapT > 0 || e.swapFly)
                {   // Элита-подменыш winding up: no steps, no bites, though a blow still slides it; or in the air
                    if (!e.swapFly) { e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86; }
                    if (e.flash > 0) e.flash -= dt;
                    if (e.orbitCd > 0) e.orbitCd -= dt;
                    if (e.stepCd > 0) e.stepCd -= dt;
                    continue;
                }
                if (e.thbId > 0)
                {   // Элита-напёрсточница, a game on: she stands while the thimbles come down, or sits under hers (thbSystem moves it)
                    if (!e.under) { e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86; }
                    if (e.flash > 0) e.flash -= dt;
                    if (e.orbitCd > 0) e.orbitCd -= dt;
                    if (e.stepCd > 0) e.stepCd -= dt;
                    continue;
                }
                if (T(e.blnSt)) { blnAct(s, e, dt); continue; }   // Надутая элита: a taut ball, flying off, or with the air rushing out
                if (e.brsSt == "flat") { brsAct(s, e, dt); continue; }   // Элита-рисовальщица, a picture herself
                if (wepLies(e)) { wepAct(s, e, dt); continue; }   // Элита-несмеяна, laughing on her back or drawing breath to howl
                if (T(e.skpSt)) { skpAct(s, e, dt); continue; }   // Элита со скакалкой, turning it
                if (T(e.stlSt)) { stlAct(s, e, dt); continue; }   // Элита на ходулях, up on them: strides, or falls
                if (e.toySt == "spin") { toySpin(s, e, dt); continue; }   // Заводная элита with her spring broken: whirling through the crowd
                if (T(e.blink)) { if (e.flash > 0) e.flash -= dt; continue; }   // Теневая элита in its shadow, or coming up out of it: no steps, no bites
                if (T(ENEMIES[e.type].egg)) { if (e.flash > 0) e.flash -= dt; eggAct(s, e, dt); continue; }   // Жаркое яйцо: lies still, harmless, then hatches
                double dx = h.x - e.x, dy = h.y - e.y;
                // enemies left far behind wrap around to the front
                if (!e.boss && !T(ENEMIES[e.type].thief) && !T(ENEMIES[e.type].song) && !T(ENEMIES[e.type].elk) && !T(e.plg) && !T(e.gan) && !(e.lapId > 0) && !T(e.mntSt) && !T(e.gspSt) && !T(e.phoK) && !(T(ENEMIES[e.type].rides) && T(e.state)) && !(T(ENEMIES[e.type].rank) && T(e.state)) && !(T(ENEMIES[e.type].mime) && T(e.state)) && !(T(ENEMIES[e.type].lode) && T(e.state)) && !(T(ENEMIES[e.type].lace) && T(e.state)) && !(T(ENEMIES[e.type].whistle) && T(e.state)) && !(T(ENEMIES[e.type].rink) && T(e.state)) && !(T(ENEMIES[e.type].hose) && T(e.state)) && !(T(ENEMIES[e.type].wrap) && T(e.state)) && !(T(ENEMIES[e.type].stove) && T(e.state)) && !(T(ENEMIES[e.type].knife) && T(e.state)) && !T(e.jin) && (Abs(dx) > farX || Abs(dy) > farY))
                {   // (a statue head stays put)
                    e.x = h.x + dx * 0.9; e.y = h.y + dy * 0.9;
                    dx = h.x - e.x; dy = h.y - e.y;
                }
                double d = Or(Hypot(dx, dy), 1);
                var def = ENEMIES[e.type];
                if (s.hatT > 0 && hatFools(s, e, def)) { /* Шапка-невидимка: it has no idea where he is */ }
                else if (e.sewT > 0) e.sewT -= dt;   // Шито-крыто: fresh out of the heap, it looks for him in the wrong place
                else if (s.murk != null) murkSees(s, e, def, d); else if (e.lost != null) e.lost = null;   // Болотный морок: past the sight it loses the hero
                double slow = e.trapT > 0 || e.dazeT > 0 || e.luchT > 0 || e.hurlHold || e.dorK > 0 || e.lapK > 0 || (e.lapId > 0 && d < CONFIG.elite.traits["lapta"].keep) || T(e.mntSt) || e.lshadeT > 0 || e.swimT > 0 || e.gstU > s.t || e.slmT > s.t || e.oxoT > s.t || e.gspRed > 0 || e.phoK > 0 ? 0 : e.slowT > 0 ? 0.45 : 1;   // in a trap's jaws it doesn't step (nor dazed, nor heaving a foe up, nor standing on the hero's long shadow)
                double spd = e.speed * slow * (T(s.alarm) && !e.boss ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1)   // Набат: they rush
                    * (T(def.shield) && e.shield <= 0 ? def.shield.fast : 1)   // a shieldman with his slab gone runs
                    * (e.rallyT > 0 ? e.rally : 1)   // by a fallen standard-bearer's banner they march faster
                    * (e.surgeT > 0 ? e.surge : e.hushT > 0 ? CONFIG.elite.traits["tabor"].still : 1)   // Элита с бубном: bounding on its beat, or holding still before it
                    * (e.rileT > 0 ? CONFIG.giant.mad : 1)   // «Спящий великан»: up again after the tumble, and angry
                    * (e.hotT > 0 ? CONFIG.odd.rush : 1)   // «Чёт и нечет»: its heels are on fire
                    * (e.gateT > 0 ? CONFIG.gate.run : 1)   // Ворота заставы: the garrison at the double
                    * (s.crk != null && T(s.crk.on) && !e.boss && Hypot(e.x - s.hero.x, e.y - s.hero.y) < CONFIG.hero.crock.call ? CONFIG.hero.crock.haste : 1)   // Горшеня: they hurry to rap on his pot
                    * (e.huskHp > 0 ? CONFIG.elite.traits["matry"].trot : 1)   // Элита-матрёшка: a foe in one of her shells
                    * (e.blnK > 0 ? 1 - CONFIG.elite.traits["balloon"].slack * e.blnK : 1)   // Надутая элита: the rounder, the slower
                    * (e.pitUp > s.t ? CONFIG.chasm.spring : e.pitRush > s.t ? CONFIG.chasm.rush : 1)   // «Пропасть за спиной»: out of the pit, and angry
                    * (e.mntRush > s.t ? CONFIG.elite.traits["mantle"].rush : 1)   // Элита в мантии: along the carpet
                    * (s.spud != null && s.spud.who == e.id ? CONFIG.spud.rush : 1)   // «Горячая картошка»: off to give it back
                    * (T(e.gspSt) ? gspPace(e, CONFIG.elite.traits["gossip"], d) : 1)   // Элита-сплетница: they listen, rush at him, or go back to her
                    * (e.trait == "gossip" && s.gspL.Count > 0 ? CONFIG.elite.traits["gossip"].trudge : 1)   // and she whispers
                    * (e.wepSt == "cry" ? CONFIG.elite.traits["weep"].trudge : 1)   // Элита-несмеяна: with her hands to her eyes
                    * (e.trait == "toy" ? toyPace(e) : 1)   // Заводная элита: as fast as her spring is wound
                    * (s.knt != null && s.knt.st != "lost" ? (e.boss ? (1 + CONFIG.knt.meek) / 2 : CONFIG.knt.meek) : 1)   // «Кто кого перетянет»: they look on
                    * (e.pnkRage > s.t ? CONFIG.pnk.rage[1] : 1)   // «Займи пенёк»: he has lost, and they come faster
                    * (s.cuf != null ? cufPace(s, e) : 1)   // «Цу-е-фа»: those he beats shuffle, those that beat him run
                    * (s.moonUp && !e.boss ? CONFIG.moon.speed : 1)   // «Кровавая луна»: under the moon they run
                    * (s.rick != null && rickSlows(s, e, def) ? CONFIG.rick.slow : 1)   // Скирда: wading through the hay
                    * (s.organ != null && s.organ.streak > 0 ? organLull(s, e) : 1)   // Хрустальный орган: they listen
                    * (s.bkh != null && bkhSlows(s, e, def) ? CONFIG.barkhan.slow : 1)   // Бархан: wading through the loose sand of its hollow
                    * (s.kas.Count > 0 && !e.boss && !T(def.@float) && !T(def.wobble) && !T(def.dive) && !T(def.ghost) && kasIn(s, e.x, e.y + e.r * 0.6) ? CONFIG.props.kasha.wade : 1)   // Горшочек каши: wading through the porridge
                    * (e.mlkB > s.t ? CONFIG.props.milk.stick[e.boss ? 2 : e.elite ? 1 : 0] : 1)   // Крынка молока: stuck in the kissel
                    * (s.flax != null && !e.boss && flxLulls(s, e) ? ENEMIES["noon"].flax.lazy : 1)   // Полудница: in her noon nobody hurries
                    * (e.dwnT > s.t && !e.boss ? CONFIG.omen.rooster.squint : 1)   // Третьи петухи: an elite squints in the light
                    * (s.yearSeason == 3 && !e.boss ? CONFIG.omen.year.chill : 1);   // Колесо года: winter holds them back
                if (e.slowT > 0) e.slowT -= dt;
                if (e.trapT > 0) e.trapT -= dt;
                if (e.lshadeT > 0) e.lshadeT -= dt;
                if (e.swimT > 0) e.swimT -= dt;   // Тонкий лёд: in the water
                if (e.rallyT > 0) e.rallyT -= dt;
                if (e.hushT > 0) e.hushT -= dt;
                if (e.surgeT > 0) e.surgeT -= dt;
                if (e.rileT > 0) e.rileT -= dt;
                if (e.hotT > 0) e.hotT -= dt;
                if (e.gateT > 0) e.gateT -= dt;
                double vx = dx / d * spd, vy = dy / d * spd;
                var lure = lureOf(s, e, def, lures);
                if (lure != null)
                {   // turned aside towards the glowing rune
                    double lx = lure.x - e.x, ly = lure.y - e.y, ld = Or(Hypot(lx, ly), 1), P = Or(lure.pull, RUNE.lure.pull);
                    double ux = dx / d * (1 - P) + lx / ld * P, uy = dy / d * (1 - P) + ly / ld * P, ul = Or(Hypot(ux, uy), 1);
                    vx = ux / ul * spd * Or(lure.rush, 1); vy = uy / ul * spd * Or(lure.rush, 1);
                    if (P >= 1 && ld < Or(lure.stop, e.r + 4)) { vx = 0; vy = 0; }   // at the double: it claws at the haze
                    lure.lured++;
                }
                if (T(def.eat))
                {   // Рудоед: a gem lying about is worth more to him than the hero
                    var G = gemTarget(s, e, def.eat, dt);
                    if (G != null)
                    {
                        double gx = G.x - e.x, gy = G.y - e.y, gd = Or(Hypot(gx, gy), 1);
                        vx = gx / gd * spd * def.eat.rush; vy = gy / gd * spd * def.eat.rush; e.cdx = gx / gd; e.cdy = gy / gd;   // and faces it
                        if (gd < e.r + 3) swallowGem(s, e, G, def.eat);
                    }
                }
                if (T(def.wobble))
                {
                    double w = Sin(s.t * 6 + e.phase) * 18;
                    vx += -dy / d * w; vy += dx / d * w;
                }
                if (e.actCd > 0) e.actCd -= dt;
                if (T(def.tongue)) { if (e.tongueCd > 0) e.tongueCd -= dt; if (e.bellyT > 0) e.bellyT -= dt; }   // Жабий язык
                if ((e.fearT > 0 || e.lost != null) && T(def.siege) && T(e.state)) { e.state = null; e.spr = null; e.siegeCd = def.siege.every; }   // a crossbowman scared off (or lost) leaves his stand
                if ((e.fearT > 0 || e.lost != null) && T(def.lens) && T(e.state)) { e.state = null; e.spr = null; e.lensCd = def.lens.every; }   // a lens-bearer scared off (or lost) drops the light
                if ((e.fearT > 0 || e.lost != null) && T(def.jet) && T(e.state)) { e.state = null; e.spr = null; e.jetCd = def.jet.every; }   // so does a smith his nozzle
                if ((e.fearT > 0 || e.lost != null) && T(def.prowl) && T(e.state)) { e.state = null; e.actCd = def.prowl.cd; }   // and a snow leopard its spring
                if ((e.fearT > 0 || e.lost != null) && T(def.hear) && T(e.state)) e.state = null;   // a blind digger forgets what it heard
                if ((e.fearT > 0 || e.lost != null) && T(def.gaze) && T(e.state)) { e.state = null; e.hopP = 0; }   // a scarecrow scared off (or lost) just walks
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.jab) && T(e.state)) { e.state = null; e.actCd = 0.5; }   // a heron scared off, lost or charmed leaves her pool
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.elk) && T(e.state)) e.state = null;   // an elk scared off or charmed forgets its charge (not its anger)
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.rank) && T(e.state)) { e.state = null; e.ckA = 0; e.rankCd = def.rank.every; }   // a stone tower scared off, lost or charmed leaves its line
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.stove) && T(e.state) && e.state != "stovefull") { e.state = null; e.stoveCd = def.stove.every; }   // a stove scared off, lost or charmed shuts her door (choking, she has other cares)
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.jinn) && (e.state == "jinclap" || e.state == "jinshake")) { var lamp = s.jins.Find(q => q.id == e.jinK); if (lamp != null) lamp.ct = 0; e.state = null; e.jinCd = 1; }   // a genie scared off, lost or charmed lets his hands drop
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.flax) && T(e.state) && e.state != "flxgo") { e.state = null; e.flxCd = 1; }   // Полудница scared off, lost or charmed lowers her sickle
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.knife) && T(e.state) && e.state != "vlkflip") { if (e.state == "vlkstick") vlkDrop(s, e); e.state = null; e.vlkCd = 2; }   // Волкодлак scared off, lost or charmed forgets the knife (or his spring)
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.wrap) && T(e.state) && e.state != "mumbare" && e.state != "mumdress") { mumDrop(s, e); e.state = null; e.mumCd = 2; }   // a mummy scared off, lost or charmed lets go of her bandage
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.hose) && T(e.state) && e.state != "hosfly" && e.state != "hossit") { hosDrop(s, e); e.state = null; e.hosCd = 2; }   // a fireman scared off, lost or charmed throws his hose down
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.rink) && T(e.state) && e.state != "ermslip" && e.state != "ermdown") { ermDrop(s, e); e.state = null; e.ermCd = 2; }   // a skater scared off, lost or charmed leaves his ring uncut
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.whistle) && T(e.state) && e.state != "rakback") { rakDrop(s, e); e.state = null; e.rakCd = 2; }   // a crayfish scared off, lost or charmed slides down his hill
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.lace) && T(e.state)) { lacDrop(s, e); e.state = null; e.lacCd = 2; }   // a lace-maker scared off, lost or charmed lets go of her threads
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.lode) && T(e.state)) { lodDrop(s, e); e.state = null; e.lodCd = 2; }   // a lodestone beetle scared off, lost or charmed lets go of his iron
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.mime) && T(e.state)) { e.state = null; e.mimeCd = def.mime.every; }   // a crystal dancer scared off, lost or charmed forgets the dance
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.toss) && e.state == "wind") { e.state = null; e.actCd = 0.5; }   // a reaper scared off, lost or charmed lowers her sickle
                if ((e.fearT > 0 || e.lost != null || e.thrall != null) && T(def.rides) && T(e.state)) { e.state = null; e.rideCd = def.rides.every * 0.5; }   // a carpet scared off, lost or charmed lets its riders go
                if (T(e.den) && !packLed(leads, e.den)) packLeave(e);   // its leader is gone
                if (T(def.peck) && !(e.fearT > 0) && e.lost == null && e.thrall == null) (vx, vy) = rookPeck(s, e, def.peck, dt, vx, vy);   // Грач на огонёк
                if (e.rollV > 0) (vx, vy) = giantRoll(s, e, dt);   // «Спящий великан»: head over heels down the slope
                else if (e.downT > 0 || e.pitT > 0) { vx = 0; vy = 0; }   // Стеклянные бусы: flat on its back, it does nothing at all
                else if (e.thrall != null)
                {   // Колдовская свирель: under the spell it goes for its own kind and does nothing else
                    (vx, vy) = thrallAct(s, e, dt, spd);
                }
                else if (e.fearT > 0)
                {   // Страшная личина: scared, it runs from the hero and does nothing else
                    e.fearT -= dt; vx = -dx / d * spd * CONFIG.hero.dread.run; vy = -dy / d * spd * CONFIG.hero.dread.run; e.cdx = -dx / d; e.cdy = -dy / d;
                }
                else if (e.papT > s.t) (vx, vy) = papWalk(s, e);   // Чистый лист: a paper doll
                else if (e.panT > s.t) (vx, vy) = panWalk(s, e, spd);   // Сковорода: a hot pancake over its eyes
                else if (e.lshT > s.t) (vx, vy) = lshWalk(s, e, dx, dy, d, spd);   // Леший: led astray, round and round
                else if (e.lost != null)
                {   // Болотный морок: lost in the murk, it goes where it last saw the hero and does nothing else
                    (vx, vy) = s.hatT > 0 && e.hatN == s.hatN ? hatRush(s, e, spd) : murkWander(s, e, dt, spd);   // (or under Шапка-невидимка)
                }
                else if (e.huskTo > 0 || e.huskHp > 0)
                {   // Элита-матрёшка: after an empty shell, or in one
                    (vx, vy) = huskWalk(s, e, vx, vy, spd);
                }
                else if (s.pnk != null && e.pnkT > s.t && e.pnkOut) { double X = e.x - s.pnk.x, Y = e.y - s.pnk.y, D = Or(Hypot(X, Y), 1), v = spd > 0 ? CONFIG.pnk.walk : 0; vx = X / D * v; vy = Y / D * v; }   // «Займи пенёк»: makes room
                else if (e.phoW > s.t) { double X = e.phoX - e.x, Y = e.phoY - e.y, D = Or(Hypot(X, Y), 1), v = spd > 0 ? Max(spd, CONFIG.elite.traits["photo"].keen) : 0; vx = X / D * v; vy = Y / D * v; }   // Элита-светописец: to be on the picture too
                else if (e.gspSt == "back") (vx, vy) = gspWalk(s, e, vx, vy, spd);   // Элита-сплетница: back to tell her off
                else if (e.dorTo > 0) (vx, vy) = doorWalk(s, e, vx, vy, spd);   // Элита-привратница: making for her door
                else if (T(def.moth))
                {
                    (vx, vy) = mothAct(s, e, dt, dx, dy, d, spd);
                    if (e.dead) continue;
                }
                else if (T(def.ranged) && lure == null)
                {
                    // keep at range, strafe, stop to cast an orb aimed where the hero stands
                    var R = def.ranged;
                    if (d < R.keep * 0.75) { vx = -vx; vy = -vy; }
                    else if (d < R.keep * 1.15) { double sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
                    if (e.state == "cast")
                    {
                        vx = vy = 0; e.stateT -= dt;
                        if (e.stateT <= 0)
                        {
                            e.state = null; e.actCd = R.every * (0.85 + s.rng() * 0.3);
                            double ox = e.x + (dx > 0 ? 5 : -5), oy = e.y - 6;
                            double ax = h.x - ox, ay = h.y - oy, al = Or(Hypot(ax, ay), 1);
                            s.hazards.Add(new Hazard { x = ox, y = oy, vx = ax / al * R.speed, vy = ay / al * R.speed, r = R.r, dmg = e.shotDmg, t = 0, life = R.life, dead = false, arrow = R.arrow, by = e.type,
                                numb = T(def.numb) ? def.numb : null, stick = T(R.stick) ? R.stick : null, from = T(R.stick) ? e.id : double.NaN });   // Ледяная ворожея: a hex of frost that numbs the hero's hands
                            s.events.Add(R.arrow ? "loose" : R.hex ? "hex" : "cast");   // a bowstring's twang, or a hex flung
                        }
                    }
                    else if (e.actCd <= 0 && d < R.keep * 1.6 && !phoMeek(s, e))
                    {   // the windup is heard too: a shot is coming, step aside
                        e.state = "cast"; e.stateT = R.windup; s.events.Add(R.arrow ? "draw" : R.hex ? "hexup" : "castup");
                    }
                }
                else if (T(def.banner))
                {   // Павший знаменосец: holds back behind the crowd, the banner up
                    var K = def.banner;
                    if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
                    else if (d < K.keep * 1.15) { vx *= 0.15; vy *= 0.15; }
                }
                else if (T(def.quills)) (vx, vy) = hedgehogAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.burrow)) (vx, vy) = wormAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.trail)) (vx, vy) = salamanderAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.raise)) (vx, vy) = necroAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.roll)) (vx, vy) = yetiAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.muck)) (vx, vy) = kikimoraAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.lob)) (vx, vy) = squirrelAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.sap)) (vx, vy) = sapperAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.dam)) (vx, vy) = beaverAct(s, e, dt, dx, dy, d, vx, vy);
                else if (T(def.rope)) (vx, vy) = trapperAct(s, e, dt, dx, dy, d, spd, vx, vy);
                else if (T(def.ring)) (vx, vy) = ringerAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.blow)) (vx, vy) = blowerAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.lay)) (vx, vy) = brooderAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.blast))
                {
                    (vx, vy) = bloaterAct(s, e, dt, d, vx, vy);
                    if (e.dead) continue;
                }
                else if (T(def.chainBall)) (vx, vy) = convictAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.rank))
                {
                    (vx, vy) = castleAct(s, e, dt, spd, slow);
                    if (e.dead) continue;   // split against another tower
                }
                else if (T(def.wrap)) (vx, vy) = mumAct(s, e, dt, dx, dy, d, vx, vy, slow);
                else if (T(def.hose)) (vx, vy) = hosAct(s, e, dt, dx, dy, d, vx, vy, slow);
                else if (T(def.rink)) (vx, vy) = ermAct(s, e, dt, dx, dy, d, vx, vy, spd, slow);
                else if (T(def.whistle)) (vx, vy) = rakAct(s, e, dt, dx, dy, d, vx, vy, spd, slow);
                else if (T(def.lace)) (vx, vy) = lacAct(s, e, dt, dx, dy, d, vx, vy, spd, slow);
                else if (T(def.lode)) (vx, vy) = lodAct(s, e, dt, dx, dy, d, vx, vy, slow);
                else if (T(def.mime))
                {
                    (vx, vy) = mimeAct(s, e, dt, dx, dy, d, vx, vy, slow);
                    if (e.dead) continue;   // shattered
                }
                else if (T(def.stove))
                {
                    (vx, vy) = stoveAct(s, e, dt, dx, dy, d, spd);
                    if (e.dead) continue;   // burst
                }
                else if (T(def.jinn)) (vx, vy) = jinAct(s, e, dt, dx, dy, d, vx, vy, spd, slow);
                else if (T(def.flax))
                {
                    (vx, vy) = flxAct(s, e, dt, dx, dy, d, spd, slow);
                    if (e.dead) continue;   // she has done, and is gone
                }
                else if (T(def.knife)) (vx, vy) = vlkAct(s, e, dt, dx, dy, d, vx, vy, slow);
                else if (T(def.siege)) (vx, vy) = arbalistAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.lens)) (vx, vy) = lensmanAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.jet)) (vx, vy) = bellowsAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.skate)) (vx, vy) = striderAct(s, e, dt, dx, dy, d, slow);
                else if (T(def.prowl)) (vx, vy) = leopardAct(s, e, dt, dx, dy, d, spd, slow);
                else if (T(def.howl)) (vx, vy) = shewolfAct(s, e, dx, dy, d, slow);
                else if (T(e.den) && lure == null) (vx, vy) = packAct(s, e, dt, dx, dy, d, slow);   // a wolf that runs with her
                else if (T(def.gaggle)) { if (T(e.gan) && (lure == null || T(e.state))) (vx, vy) = gooseAct(s, e, dx, dy, d, spd, slow); }
                else if (T(def.plague)) (vx, vy) = locustAct(s, e, dt, dx, dy, d, slow);
                else if (T(def.hear)) (vx, vy) = moleAct(s, e, dt, dx, dy, d, spd, slow);
                else if (T(def.gaze)) (vx, vy) = crowAct(s, e, dt, dx, dy, d, slow);
                else if (T(def.toss)) (vx, vy) = harvAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.rides)) (vx, vy) = carpetAct(s, e, dt, dx, dy, d, spd, slow);
                else if (T(def.jab)) (vx, vy) = heronAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.elk))
                {
                    (vx, vy) = elkAct(s, e, dt, dx, dy, d, spd);
                    if (e.dead) continue;   // gone back into the trees
                }
                else if (T(def.hook)) (vx, vy) = anglerAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.sting)) (vx, vy) = stingAct(s, e, dt, dx, dy, d, spd, vx, vy);
                else if (T(def.snare)) (vx, vy) = rootAct(s, e, dt, dx, dy, d, spd);
                else if (T(def.dive)) (vx, vy) = vultureAct(s, e, dt, dx, dy, spd, def.dive);
                else if (T(def.watch)) (vx, vy) = sentryAct(s, e, dt, dx, dy, d, spd, def.watch);
                else if (T(def.song))
                {
                    (vx, vy) = faceAct(s, e, dt, dx, dy, d, def.song);
                    if (e.dead) continue;
                }
                else if (T(def.chain))
                {
                    parts ??= chainParts(s);
                    (vx, vy) = crawlerAct(s, e, dt, dx, dy, spd, def.chain, parts);
                }
                else if (T(def.latch))
                {
                    (vx, vy) = tickAct(s, e, dt, dx, dy, d, vx, vy, def.latch);
                    if (e.state == "latch")
                    {   // it rides on the hero: no steps, no jostling
                        if (e.flash > 0) e.flash -= dt;
                        if (e.orbitCd > 0) e.orbitCd -= dt;
                        if (e.stepCd > 0) e.stepCd -= dt;
                        continue;
                    }
                }
                else if (T(def.mimic) && e.state == "wake")
                {   // springing up on its legs, then a pounce
                    vx = vy = 0;
                    if ((e.stateT -= dt) <= 0) { e.state = null; e.kbx += e.cdx * def.mimic.pounce; e.kby += e.cdy * def.mimic.pounce; }
                }
                else if (T(def.lord))
                {
                    var mv = lordAct(s, e, dt, dx / d, dy / d, d);
                    if (mv != null) { vx = mv[0]; vy = mv[1]; }
                }
                else if (T(def.thief))
                {
                    // flies off in bursts away from the hero, perches to rest; slower once well away so it stays in sight
                    var Th = CONFIG.thief;
                    e.life -= dt; e.stateT -= dt;
                    if (e.state == "perch") { vx = vy = 0; if (e.stateT <= 0) { e.state = "fly"; e.stateT = Th.fly * (0.8 + s.rng() * 0.4); } }
                    else
                    {
                        // once well away it stops gaining distance and circles, so it stays on screen
                        double away = d > Min(s.view.w, s.view.h) * Th.far ? 0 : 1, w = Sin(s.t * 5 + e.phase) * 14 + (1 - away) * spd * 0.5;
                        vx = -dx / d * spd * away - dy / d * w; vy = -dy / d * spd * away + dx / d * w;
                        if (Abs(vx) > 1) e.cdx = Sign(vx);
                        if (e.stateT <= 0) { e.state = "perch"; e.stateT = Th.perch; }
                    }
                    if (e.life <= 0)
                    {   // gone with the hoard
                        e.dead = true;
                        addFx(s, new Fx { type = "puff", x = e.x, y = e.y, r = 8, t = 0, life = 0.5 });
                        s.events.Add("thiefgone");
                        continue;
                    }
                }
                else if (T(def.slam))
                {
                    // a guardian near the hero raises its fists, then slams the ground
                    var S = def.slam; var R = CONFIG.guardRage;
                    if (Undef(e.slamCd)) e.slamCd = S.first;
                    if (!e.rage && e.hp <= e.maxHp * R.at)
                    {   // Страж в ярости: wounded deep, it walks faster and slams more often
                        e.rage = true; e.speed *= R.speed; e.slamCd = Min(e.slamCd, R.soon);
                        addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 26, c = "#ff5a3a", t = 0, life = 0.6 });
                        s.events.Add("guardrage");
                    }
                    var G = CONFIG.guardThrow;
                    if (Undef(e.throwCd)) e.throwCd = G.first;
                    if (e.state == "slam")
                    {
                        vx = vy = 0; e.stateT -= dt;
                        if (e.stateT <= 0) { e.state = null; e.slamCd = S.every * (e.rage ? R.every : 1); guardianSlam(s, e, S); }
                    }
                    else if (e.state == "heft")
                    {   // Глыба стража: tearing a boulder out of the ground, then away it goes
                        vx = vy = 0;
                        if ((e.stateT -= dt) <= 0) guardianHurl(s, e, G);
                    }
                    else if (e.state == "hurl")
                    {
                        vx = vy = 0;
                        if ((e.stateT -= dt) <= 0) { e.state = null; e.throwCd = G.every * (e.rage ? R.every : 1); }
                    }
                    else if ((e.slamCd -= dt) <= 0 && d < S.r * 1.3)
                    {
                        e.state = "slam"; e.stateT = S.windup;
                        s.events.Add("slamup");
                    }
                    else if ((e.throwCd -= dt) <= 0 && d > G.far && d < G.range && Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6)
                    {
                        e.state = "heft"; e.stateT = G.heft; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
                        s.events.Add("heft");
                    }
                }
                else if (T(def.charge))
                {
                    // telegraphed dash along a lane locked at the start of the wind-up
                    var C = def.charge;
                    if (e.state == "windup")
                    {
                        vx = vy = 0; e.stateT -= dt;
                        if (e.stateT <= 0) { e.state = "dash"; e.stateT = C.dash; if (!C.hop) s.events.Add("charge"); }
                    }
                    else if (e.state == "dash")
                    {
                        vx = e.cdx * C.speed * slow; vy = e.cdy * C.speed * slow; e.stateT -= dt;
                        if (!C.hop && Floor(e.stateT * 16) != Floor((e.stateT + dt) * 16)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 4, y = e.y + e.r * 0.7, r = 3, t = 0, life = 0.35 });
                        if (e.stateT <= 0)
                        {
                            e.state = "rest"; e.stateT = C.rest;
                            if (C.hop) addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 3, t = 0, life = 0.3 });   // a plop on landing
                        }
                    }
                    else if (e.state == "rest")
                    {
                        vx *= 0.2; vy *= 0.2; e.stateT -= dt;
                        if (e.stateT <= 0) { e.state = null; e.actCd = C.cd * (0.85 + s.rng() * 0.3); }
                    }
                    else if (e.actCd <= 0 && d < C.range)
                    {
                        e.state = "windup"; e.stateT = C.windup; e.cdx = dx / d; e.cdy = dy / d;
                    }
                }
                if (e.lacI > 0) (vx, vy) = lacHold(e, vx, vy, dx, dy, d, spd);   // Кружевница: on her thread
                if (s.gate != null && lure == null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss && !T(def.rank) && !(e.fearT > 0) && e.lost == null && e.thrall == null && !(T(def.charge) && e.state == "dash")) (vx, vy) = gateWay(s, e, vx, vy);   // Ворота заставы: for the gateway, or round the wall
                if (s.hdg != null && lure == null && !(e.fearT > 0) && e.lost == null && e.thrall == null) (vx, vy) = hdgWay(s, e, def, vx, vy, dx, dy, d);   // «Живая изгородь»: by the ways of the maze
                e.x += (vx + e.kbx) * dt; e.y += (vy + e.kby) * dt;
                e.kbx *= 0.86; e.kby *= 0.86;
                if (s.stats.shove > 0 && !e.boss && !e.dead && e.kbx * e.kbx + e.kby * e.kby > CONFIG.hero.paw.min * CONFIG.hero.paw.min)
                {   // Медвежья лапа
                    if (Floor(s.t * 24) != Floor((s.t - dt) * 24)) addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 2.5, t = 0, life = 0.4 });   // dust kicked up where it flies
                    pawBowl(s, e);
                }
                if (e.flash > 0) e.flash -= dt;
                if (e.orbitCd > 0) e.orbitCd -= dt;
                if (e.stepCd > 0) e.stepCd -= dt;

                if (T(e.under)) continue;   // under the ash it neither jostles nor bites
                // separation from neighbours (cheap, same-cell-ish)
                double k = gkey(Floor(e.x / GRID_CELL), Floor(e.y / GRID_CELL));
                if (s.grid.TryGetValue(k, out var a))
                    for (int j = 0; j < a.Count; j++)
                    {
                        var o = a[j];
                        if (o == e || o.prop || o.sleep || T(o.illusion) || o.hurl != null || o.lasso != null || o.bub != null || o.net || o.pile > 0 || (T(e.chain) && o.chain == e.chain) || e.state == "mime" || o.state == "mime" || (e.state == "swarm") != (o.state == "swarm")) continue;   // a crawler's parts don't shove each other; a double is haze; a thrown foe is up in the air, and so is a swarm
                        double ox = e.x - o.x, oy = e.y - o.y;
                        double rr = e.r + o.r - 1;
                        double dd = ox * ox + oy * oy;
                        if (dd < rr * rr && dd > 0.0001 && !T(def.flax) && !T(ENEMIES[o.type].flax))   // Полудница in a rage flies over their heads
                        {
                            double dl = Sqrt(dd), push = (rr - dl) * 0.5;
                            double wE = o.boss || T(ENEMIES[o.type].song) || T(ENEMIES[o.type].elk) || T(ENEMIES[o.type].rank) || T(ENEMIES[o.type].stove) || lodStill(o) || lacStill(o) || rakStill(o) || ermStill(o) || hosStill(o) || mumStill(o) || heronHeld(o) ? 1 : (e.boss || T(def.song) || T(def.elk) || T(def.rank) || T(def.stove) || lodStill(e) || lacStill(e) || rakStill(e) || ermStill(e) || hosStill(e) || mumStill(e) || heronHeld(e) ? 0 : 0.5);   // a guardian, a statue head, an elk and a heron in her pool stand their ground
                            e.x += ox / dl * push * wE * 2; e.y += oy / dl * push * wE * 2;
                        }
                    }
                if (s.gate != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.prop) gateFoe(s, e, def, dt);   // Ворота заставы
                if (s.hut != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) hutPush(s, e, e.r * 0.6, e.r * 0.6, dt);   // Избушка на курьих ножках
                if (s.mounds.Count > 0 && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && moundPush(s, e, e.r * 0.6, e.r * 0.6)) s.damFoeT += dt;   // walkers go round a heap of fallen rock (or a log); bats, gnats and spirits pass over
                if (s.organ != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) organPush(s, e, e.r * 0.6, e.r * 0.6, dt);   // round the pipes of a crystal organ
                if (s.vein != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost)) veinPush(s, e, e.r * 0.6, e.r * 0.6);   // and round a crystal vein
                if (s.sph != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) sphPush(s, e, e.r * 0.6, e.r * 0.6);   // round the sphinx
                if (s.krs != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) krsPush(s, e, e.r * 0.6, e.r * 0.6);   // round the post of the carousel
                if (s.jst != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) jstPush(s, e, e.r * 0.6, e.r * 0.6);   // round the barrier of the tourney
                if (s.anv != null && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !e.boss) anvPush(s, e, e.r * 0.6, e.r * 0.6);   // and round the anvil
                if (s.hdg != null) hdgFoe(s, e, def);   // «Живая изгородь»
                if (s.caravan != null && !s.caravan.end && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !T(def.dive) && !e.boss && caravanPush(s, e, e.r * 0.6, e.r * 0.6) && !Eq(e.caravanHeld, s.caravan.n)) { e.caravanHeld = s.caravan.n; s.caravanHeld++; }   // and round a ghost camel
                if (s.chalk != null && !e.boss && !T(def.thief) && chalkPush(s, e) && e.dead) continue;   // Обережный мел: none but a guardian or the Lord steps over the line (it sears)
                if (s.btr != null && !T(def.thief) && !e.prop) btrPush(s, e, dt);   // Тридцать три богатыря
                if (s.stakes.Count > 0 && !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !T(def.dive) && !e.prop && stakePush(s, e) && e.dead) continue;   // Частокол: walkers go round it

                // contact damage
                if (T(def.thief))
                {   // a hand on the magpie: every touch knocks a third of its strength out of it
                    if (e.swatT > 0) e.swatT -= dt;
                    else if (Hypot(h.x - e.x, h.y - e.y) < e.r + h.r + 3)
                    {
                        e.swatT = 0.4; e.hp -= e.maxHp * CONFIG.thief.swat; e.flash = 0.1;
                        addFx(s, new Fx { type = "puff", x = e.x, y = e.y, r = 5, t = 0, life = 0.3 });
                        if (e.hp <= 0) killEnemy(s, e);
                    }
                }
                else if (e.dmg > 0 && h.iframes <= 0 && !gspMeek(e) && !muhMeek(s, e) && !pnkMeek(s, e) && !kchOn(s) && !phoMeek(s, e) && !(s.cuf != null && cufWeak(s, e)) && !(e.chinaC > s.t) && !(e.lovT > s.t) && !(e.snzT > 0) && !(e.dwnB > s.t) && !(e.uhvB > s.t) && !(e.sklF > s.t) && !(e.rshB > s.t) && !(e.papT > s.t) && !(e.panT > s.t) && !(e.lshT > s.t) && !(e.gstU > s.t) && !(e.eglT > s.t && s.eagle != null && !s.eagle.in_) && !(e.rakT > 0) && !(T(def.whistle) && T(e.state)) && !(T(def.rink) && T(e.state)) && !(T(def.hose) && T(e.state)) && !(T(def.wrap) && mumMeek(s, e)) && !(lure != null && lure.brawl) && !(e.mlkB > s.t && !e.elite && !e.boss) && !(s.hatT > 0 && e.lost != null) && !(e.fearT > 0) && !(e.luchT > 0) && !(e.downT > 0) && !(e.pitT > 0) && !(T(def.dive) && e.state == "feed") && e.state != "flxup" && !(T(def.moth) && e.litT > 0) && e.thrall == null && !(T(def.jab) && e.state == "fly") && !T(def.elk) && !T(def.plague) && !(T(def.rank) && (e.state == "rankrun" || e.state == "rankjam")) && !(T(def.gaggle) && (e.state == "flee" || e.state == "rest")) && !(T(def.knife) && (e.state == "vlkup" || e.state == "vlkback")) && e.state != "ringdown" && !(e.state == "ringrush" && e.stateT > ENEMIES["shewolf"].howl.on + ENEMIES["shewolf"].howl.fly * ENEMIES["shewolf"].howl.land) && Hypot(h.x - e.x, h.y - e.y) < e.r + h.r)   // a vulture at its meal bites nobody; a moth alight bursts instead; one under the spell bites its own
                {
                    var leap = T(def.prowl) && e.state == "leap";   // Снежный барс: the spring bites harder, and ends where it lands on him
                    var run = T(def.hear) && e.state == "run";   // Слепыш: so does a blind digger's at the run
                    var spring = e.state == "ringrush";   // Седая волчица: and a wolf's when the pack springs at her howl (her doing, so hers in the tally)
                    var pounce = e.state == "vlkspring";   // Волкодлак: and a wolf's own
                    if (hurtHero(s, leap ? e.dmg * def.prowl.bite : pounce ? e.dmg * def.knife.spring.bite : run ? e.dmg * def.hear.bite : spring ? e.dmg * ENEMIES["shewolf"].howl.bite : e.rollV > 0 ? e.dmg * CONFIG.giant.bite : e.rileT > 0 ? e.dmg * CONFIG.giant.madBite : e.dmg * (s.cuf != null && cufStrong(s, e) ? CONFIG.cuf.bite : 1) * (e.gspSt == "mad" ? CONFIG.elite.traits["gossip"].nip : 1), spring ? "shewolf" : e.type))
                    {
                        if (s.cuf != null && cufStrong(s, e)) cufBite(s, e);   // «Цу-е-фа»
                        if (spring) { s.packBites++; s.events.Add("packbite"); }
                        if (T(def.skate)) s.skateBites++;
                        if (run) { s.moleBites++; s.events.Add("molebite"); }
                        if (e.rollV > 0) giantKnock(s, e);   // «Спящий великан»
                        if (e.surgeT > 0) s.tabBites++;
                        if (e.gspSt == "mad") s.gspBites++;   // Элита-сплетница
                        if (T(def.gaggle)) { s.gooseBites++; s.events.Add("goosebite"); }
                        if (T(def.gaze)) s.crowBites++;
                        if (leap) { s.leopardHits++; s.events.Add("leopardhit"); }
                        if (pounce) { s.vlkBites++; s.events.Add("vlkbite"); }
                    }
                    if (leap) { e.state = "rest"; e.stateT = def.prowl.rest; }
                    if (pounce) { e.state = "vlkrest"; e.stateT = def.knife.spring.rest; }
                    if (e.state == "dive") s.diveHits = Or(s.diveHits, 0) + 1;   // Пустынный гриф: counted for the balance runs and «Песчаный вихрь»
                }
            }
            if (Array.IndexOf(MAPS[s.mapId].roster, "carpet") >= 0) rideSystem(s, dt);   // Шальной ковёр: those aboard one
        }
    }
}
