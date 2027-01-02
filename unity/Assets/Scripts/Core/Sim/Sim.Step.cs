// core.js lines 309–535: the dash, the main step (stepGame) and the run's trace.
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
        // Перо буревестника: a dash cuts each foe it passes once, and throws it aside, away from its line
        internal static void dashCut(Game s, Hero h)
        {
            var F = CONFIG.dash.feather; var cut = h.cut ??= new List<double>(); string src = s.dmgSrc;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            forEnemiesNear(s, h.x, h.y, F.r, e =>
            {
                if (e.prop || Has(cut, e.id)) return;
                cut.Add(e.id);
                double side = (e.x - h.x) * -h.dashY + (e.y - h.y) * h.dashX >= 0 ? 1 : -1;
                damageEnemy(s, e, F.cut * s.stats.feather, -h.dashY * side, h.dashX * side, F.kb);
                for (int i = 0; i < 3; i++) addFx(s, new Fx { type = "spark", x = e.x, y = e.y - 2, vx = (h.dashX * 60 + (s.rng() - 0.5) * 40), vy = (h.dashY * 60 - 20 + (s.rng() - 0.5) * 30), c = i != 0 ? "#d6deef" : "#ffffff", t = 0, life = 0.3 });
                s.events.Add("cut");
            });
            s.dmgSrc = src;
        }

        // Рывок: a short dash along the stick, or where the hero faces when it is let go; the hero cannot be hurt meanwhile
        public static bool dashHero(Game s, double ix, double iy)
        {
            var h = s.hero; var D = CONFIG.dash; bool spare = s.dashCd > 0 && s.dashSpare > 0;   // Ветер в сапогах: the dash held in store
            if ((s.dashCd > 0 && !spare) || h.dashT > 0) return false;
            double l = Hypot(ix, iy);
            if (l < 0.2) { ix = h.moving ? h.dirX : Or(h.facing, 1); iy = h.moving ? h.dirY : 0; l = Or(Hypot(ix, iy), 1); }
            h.dashX = ix / l; h.dashY = iy / l; h.dashT = D.dur;
            h.iframes = Max(h.iframes, D.iframes);
            double cd = D.cd * (1 - D.feather.cd * s.stats.feather);
            if (spare) { s.dashSpare--; s.spareUsed = Or(s.spareUsed, 0) + 1; if (!(s.spareCd > 0)) s.spareCd = s.spareMax = cd; }   // it comes back on its own
            else s.dashCd = s.dashMax = cd;
            s.dashes = Or(s.dashes, 0) + 1;
            h.cut = new List<double>();   // Перо буревестника: who this dash has cut already
            if (Abs(h.dashX) > 0.1) h.facing = h.dashX > 0 ? 1 : -1;
            addFx(s, new Fx { type = "puff", x = h.x, y = h.y + 8, r = 4, t = 0, life = 0.35 });
            s.events.Add(spare ? "dash2" : "dash");
            return true;
        }

        // ---------- main step ----------

        public static void stepGame(Game s, double dt, Input input)
        {
            if (s.over) return;
            if (s.slumber != null && s.slumber.st == "dream") input = slmInput(s, input);   // Летал во сне: it is his dream-self who runs now
            s.t += dt;
            if (T(s.streak) && s.t - s.streakAt > CONFIG.streak.gap) streakEnd(s);
            var h = s.hero; var st = s.stats;

            // hero movement
            double ix = Or(input.x, 0), iy = Or(input.y, 0);
            if (s.kol != null && s.kol.R != null) (ix, iy) = kolWay(s, ix, iy, dt);   // Колобок: in a roll
            if (s.eml != null) (ix, iy) = emlWay(s, ix, iy, dt);   // Емелина печь: it turns slowly
            if (uzdOn(s)) (ix, iy) = uzdWay(s, ix, iy, dt);   // Уздечка: the mount has a will of its own
            if (s.crk != null && T(s.crk.on)) { s.crk.wx = ix; s.crk.wy = iy; if (!input.dash) ix = iy = 0; }   // Горшеня: under the pot; the stick bursts it
            double il = Hypot(ix, iy);
            if (il > 1) { ix /= il; iy /= il; }
            s.pace = Min(1, il);   // how far the stick is pushed: a hero who creeps is heard from nearer (Слепыш)
            if (h.chillT > 0) h.chillT -= dt;
            bool air = inMortar(s), over = air || inStride(s);   // Летучая ступа: up in the air nothing on the ground holds him (nor in a stride of Сапоги-скороходы)
            h.wade = !over && (T(bogAt(s, h.x, h.y + CONFIG.bog.foot)) || (s.hazards.Count > 0 && T(muckAt(s, h.x, h.y + CONFIG.bog.foot))) || iceOpenAt(s, h.x, h.y + CONFIG.bog.foot) || (s.ermR.Count > 0 && ermWater(s, h.x, h.y + CONFIG.bog.foot)));   // knee-deep in the mire (or in a puddle a Кикимора threw)
            var B = CONFIG.omen.beast; bool beast = hasOmen(s, "beast") && h.hp > 0 && h.hp < h.maxHp * B.below;   // Загнанный зверь: wounded below half, he fights harder
            if (beast && !s.beastOn && !(s.t - s.beastAt < B.cue)) { s.beastAt = s.t; s.events.Add("beast"); }   // the growl, not again while health hovers at the line
            s.beastOn = beast;
            if (beast) s.beastT += dt;
            var load = pouchLoad(s);   // «Тяжёлая сума»: the crystals toward the next level weigh him down
            if (load > 0) {
              s.pouchSlow += CONFIG.pouch.slow * load * dt;
              if (load >= CONFIG.pouch.warn && !s.pouchWarned) { s.pouchWarned = true; s.events.Add("pouchheavy"); }
            }
            double sp = CONFIG.hero.speed * (1 - CONFIG.pouch.slow * load) * st.speed * (h.chillT > 0 ? h.chill : 1) * (h.wade ? CONFIG.bog.slow : 1) * (1 - Or(s.latchSlow, 0))   // Лесной клещ: ticks weigh him down
                * (s.kas.Count > 0 && kasIn(s, h.x, h.y + CONFIG.bog.foot) ? CONFIG.props.kasha.hero : 1)   // Горшочек каши: he wades in it too
                * (beast ? 1 + B.speed : 1) * (s.ropeT > 0 ? ENEMIES["trapper"].rope.slow : 1) * (s.foxT > 0 ? CONFIG.hero.fox.speed : 1)   // Снежные ловчие: feet tangled in the rope; Лисий хвост: off after a dodge
                * (s.plough != null && s.plough.held ? CONFIG.plough.slow : 1)   // Обережная борозда: dragging the plough
                * (s.t < s.kchReel ? CONFIG.swing.slow : 1)   // Качели: dizzy, off a swing that came to nothing
                * (s.briskT > 0 ? CONFIG.samovar.speed : 1)   // Самовар: hot tea in him
                * (s.pave != null && s.pave.road != null && s.pave.road.ph == "run" ? CONFIG.hero.pave.speed : 1)   // Китоврас: on his own road
                * (s.kol != null && s.kol.R != null ? CONFIG.hero.kolob.speed : 1)   // Колобок: rolling
                * (s.div != null && s.t < s.div.go ? CONFIG.hero.divo.quick : 1)   // Птичница: the goose has just shaken them off
                * (s.scp != null && s.t < s.scp.go ? CONFIG.hero.scamp.quick : 1)   // Пострел: has just slipped through
                * (s.lsh != null && s.lsh.small ? CONFIG.hero.leshy.quick : 1)   // Леший: lower than the grass
                * (s.crk != null && s.t < s.crk.go ? CONFIG.hero.crock.brisk : 1)   // Горшеня: out from under the pot
                * (s.mol != null && s.mol.st == "play" && s.mol.left > 0 ? CONFIG.hero.apple.chase : 1) * (s.molYoung > s.t ? CONFIG.hero.apple.young : 1)   // Молодильное яблоко: he is «it»; young himself
                * (s.uhvOn > s.t ? UHV.haste : 1)   // Ухват: with a load on the fork he charges
                * (s.bowRush > s.t ? BOW.rush : 1)   // Тугой лук: off with the string, after a golden shot
                * (s.sman != null && s.sman.push ? 1 - CONFIG.snowman.heavy * s.sman.q : 1)   // Снеговик: rolling the ball
                * (s.gild != null ? CONFIG.hero.gild.speed : 1)   // Змеёвка: a little snake
                * (jstOn(s) ? CONFIG.joust.pace : 1)   // Призрачный турнир: in the saddle
                * (uzdOn(s) ? uzdPace(s) : 1)   // Уздечка: riding a foe
                * (s.eml != null ? emlPace(s) : 1)   // Емелина печь
                * (s.muhFlat > 0 ? 0.4 : 1)   // Мухобойка: a pancake crawls
                * (s.t < s.phoDim ? CONFIG.elite.traits["photo"].dim : 1)   // Элита-светописец: dazzled
                * (s.t < s.rodGo ? CONFIG.hero.rod.quick : 1)   // Удочка: he has just pulled one out
                * (s.sea != null ? seaPace(s) : 1)   // Море в бутылке: the wave bears him along
                * (s.clewOn > 0 ? CONFIG.hero.clew.speed : 1)   // Клубок-путеводник: along the thread
                * (T(s.mumOn) || s.mumSw > 0 ? mumPace(s) : 1)   // Мумия-размотайка: a taut bandage on his leg, or wound up in it
                * (T(s.wrmId) ? wrmPace(s) : 1)   // «Холодно — горячо»: stiff with cold, or light on his feet
                * (s.kntMud > s.t ? CONFIG.knt.mud : 1)   // «Кто кого перетянет»: muddy to the ears
                * (s.grief != null && s.grief.st == "neck" ? 1 - CONFIG.grief.slow : 1)   // «Горе верёвочкой»: on his neck
                * (air ? CONFIG.props.mortar.speed : 1);
            if (s.dashCd > 0) s.dashCd -= dt;
            if (s.spareCd > 0 && (s.spareCd -= dt) <= 0 && s.dashSpare < st.dashMore)
            {   // Ветер в сапогах: a stored dash is back
                s.dashSpare++; s.events.Add("dashback");
                if (s.dashSpare < st.dashMore) s.spareCd += s.spareMax;   // and the next one starts to fill (two in store: the herald with the boots)
            }
            double grip = air ? 0 : iceGrip(s);
            Foe puller = null;
            if (h.pullT > 0)
            {   // on a marsh angler's line: a dash tears free, and so does his death
                puller = s.enemies.Find(e => e.id == h.pullBy && !e.dead);
                if (puller == null || (input.dash && (s.dashCd <= 0 || s.dashSpare > 0) && h.dashT <= 0)) { h.pullT = 0; puller = null; s.events.Add("unhook"); }
            }
            bool riding = s.sail != null && s.sail.ride && !T(s.sail.end);   // Песчаная ладья: aboard, the yacht steers and the dash waits
            bool under = s.shaft != null && s.shaft.ride != null;   // Старая штольня: underground (carried along in shaftSystem), the stick and the dash wait
            bool down = s.chmIn != null;   // «Пропасть за спиной»: at the bottom, or leaping out (carried along in chasmSystem)
            bool swing = kchOn(s);   // Качели: on the plank
            bool nailed = s.nail != null && nailStep(s, h, ix, iy, input.dash, dt);   // Небесная кузня: in the ash like a nail; the stick and the dash pull him out
            if (input.dash && !riding && !under && !down && s.swap == null && !swing && !nailed) dashHero(s, ix, iy);
            if (h.dashT > 0) h.tumT = 0;
            if (h.dashT > 0 && T(s.latchN)) shakeTicks(s, true);   // a dash shakes off the ticks (counted for «Отряхнулся»)
            if (h.snareT > 0)
            {   // held by a Корнехват's roots: a dash tears free
                if (h.dashT > 0) { h.snareT = 0; s.events.Add("unroot"); addFx(s, new Fx { type = "puff", x = h.x, y = h.y + 8, r = 6, t = 0, life = 0.4 }); }
                else h.snareT -= dt;
            }
            if (nailed) { if (T(grip)) h.vx = h.vy = h.slip = 0; }
            else if (riding) sailMove(s, h, ix, iy, dt);
            else if (swing) { kchRide(s, h, ix, iy, input.dash, dt); if (T(grip)) h.vx = h.vy = h.slip = 0; }
            else if (under || down) { if (T(grip)) h.vx = h.vy = h.slip = 0; }
            else if (puller != null)
            {   // dragged through the mire to his maw; the stick, the mire and the wind do not count
                var P = ENEMIES[puller.type].hook; double px = puller.x - h.x, py = puller.y - h.y, pd = Or(Hypot(px, py), 1);
                double step = Min(P.pull * dt, Max(0, pd - P.to));
                h.x += px / pd * step; h.y += py / pd * step; h.pullT -= dt;
                if (Abs(px) > 1) h.facing = px > 0 ? 1 : -1;
                if (pd - step <= P.to + 0.5) h.pullT = 0;
                if (Floor(h.pullT / 0.06) != Floor((h.pullT + dt) / 0.06)) addFx(s, new Fx { type = "puff", x = h.x, y = h.y + 8, r = 3, t = 0, life = 0.35 });
                if (T(grip)) h.vx = h.vy = h.slip = 0;
            }
            else if (h.tumT > 0 && !(h.dashT > 0))
            {   // «Спящий великан»: knocked off his feet, he rolls down the slope (a dash gets him up)
                var G = s.giant; double v = CONFIG.giant.knock * Min(1, h.tumT / 0.2);
                if (G != null) { h.x += Cos(G.a) * v * dt; h.y += Sin(G.a) * v * dt; h.tumA += v * dt / 7 * (Cos(G.a) < -0.1 ? -1 : 1); }
                h.tumT = G != null ? Max(0, h.tumT - dt) : 0;
            }
            else if (s.wepT > 0 && !(h.dashT > 0))
            {   // Элита-несмеяна: his heels go from under him in a puddle of her tears, and he skids straight on
                var W = CONFIG.elite.traits["weep"]; double k = Min(dt, s.wepT), v = CONFIG.hero.speed * st.speed * W.v * (0.5 + 0.5 * Min(1, s.wepT / W.skid * 1.4));
                if (h.snareT > 0) s.wepT = 0; else { h.x += s.wepUx * v * k; h.y += s.wepUy * v * k; s.wepT = Max(0, s.wepT - dt); }
                if (T(grip)) { h.vx = s.wepUx * v; h.vy = s.wepUy * v; h.slip = 0; }
            }
            else if (h.dashT > 0)
            {   // mid-dash the stick, the mire and the wind do not count
                var D = CONFIG.dash; double k = Min(dt, h.dashT), v = h.fly != null && !air ? h.fly.v : D.dist / D.dur;   // Гейзеры: thrown by the steam, slower and longer
                h.x += h.dashX * v * k; h.y += h.dashY * v * k; h.dashT -= dt;
                if (T(grip)) { h.vx = h.dashX * sp; h.vy = h.dashY * sp; h.slip = 0; }   // on ice the dash goes on as a skid
                if (s.stats.feather > 0 && h.fly == null) dashCut(s, h);
                if (h.fly == null && Floor(h.dashT / 0.04) != Floor((h.dashT + dt) / 0.04)) addFx(s, new Fx { type = "dashGhost", x = h.x, y = h.y, flip = h.dashX < 0, t = 0, life = 0.25 });
            }
            else if (!(h.snareT > 0))
            {
                double vx = ix * sp, vy = iy * sp;
                if (T(grip))
                {   // «Гололёд»: the speed eases toward the stick; `slip` is how hard he skids (fast, and not where he is steered)
                    bool go = vx * h.vx + vy * h.vy >= h.vx * h.vx + h.vy * h.vy;   // the stick asks for more of the same way
                    double k = 1 - Exp(-(go ? chMod(s, "gripGo", grip, MaxOf) : grip) * dt), @base = CONFIG.hero.speed * st.speed;
                    h.vx += (vx - h.vx) * k; h.vy += (vy - h.vy) * k;
                    h.slip = Min(Hypot(h.vx, h.vy), Hypot(h.vx - vx, h.vy - vy)) / @base;
                    if (h.slip > 0.5 && !(s.t - Nz(s.skidAt, -9) < 1)) { s.skidAt = s.t; s.events.Add("skid"); }
                    vx = h.vx; vy = h.vy;
                }
                h.x += vx * dt + Or(s.wind, 0) * CONFIG.blizzard.push * dt + s.leanX * CONFIG.giant.hero * dt; h.y += vy * dt + s.leanY * CONFIG.giant.hero * dt;   // Метель blows the hero along
            }
            else if (T(grip)) { h.vx = h.vy = 0; h.slip = 0; }   // held by roots: the ice does not carry him off
            if (s.gate != null && !under && !over) gatePush(s, h, CONFIG.bog.foot, h.r, dt);   // Ворота заставы: solid wall, not even a dash goes through it
            if (s.hut != null && !under && !over && !riding) hutPush(s, h, CONFIG.bog.foot, h.r, dt);   // Избушка на курьих ножках: round it, not through it
            if (s.mounds.Count > 0 && !under && !over && moundPush(s, h, CONFIG.bog.foot, h.r, h.dashT > 0) && !riding) s.damBumpT += dt;   // nothing, not even a dash, goes through fallen rock; a dash jumps a beaver's log
            if (s.organ != null && !under && !over) organPush(s, h, CONFIG.bog.foot, h.r, dt);   // Хрустальный орган: between its pipes, not through them
            if (s.vein != null && !under && !over) veinPush(s, h, CONFIG.bog.foot, h.r);   // Самоцветная жила: solid rock
            if (s.sph != null && !under && !over) sphPush(s, h, CONFIG.bog.foot, h.r);   // Каменный сфинкс: a solid statue
            if (s.krs != null && !under && !over) krsPush(s, h, CONFIG.bog.foot, h.r);   // Карусель на льду: a solid post
            if (s.jst != null && !under && !over) jstPush(s, h, CONFIG.bog.foot, h.r);   // Призрачный турнир: a solid barrier
            if (s.anv != null && !under && !over) anvPush(s, h, CONFIG.bog.foot, h.r);   // Небесная кузня: a solid anvil
            if (s.hdg != null && !under && !over && !T(h.fly)) hdgPush(s, h, CONFIG.bog.foot, h.r, false);   // «Живая изгородь»: not even a dash goes through
            h.moving = (il > 0.05 && !down && !swing) || riding || under;
            s.stillT = h.moving || h.dashT > 0 || (T(grip) && Hypot(h.vx, h.vy) > 5) ? 0 : Or(s.stillT, 0) + dt;   // Затишье: how long the hero has stood still (a slide on ice is no rest)
            bool lull = hasOmen(s, "lull") && s.stillT >= CONFIG.omen.lull.still;
            if (lull && !s.lullOn) s.events.Add("lull");
            s.lullOn = lull;
            if (riding) { h.dirX = Cos(s.sail.a); h.dirY = Sin(s.sail.a); if (Abs(h.dirX) > 0.1) h.facing = h.dirX > 0 ? 1 : -1; }
            else if (down) { /* he looks the way he will leap */ }
            else if (under) { var R = s.shaft.ride; h.dirX = R.dx; h.dirY = R.dy; if (Abs(R.dx) > 0.1) h.facing = R.dx > 0 ? 1 : -1; }
            else
            {
                if (h.moving) { h.dirX = ix / Max(il, 1e-6); h.dirY = iy / Max(il, 1e-6); }
                if (Abs(ix) > 0.1) h.facing = ix > 0 ? 1 : -1;
            }
            if (h.iframes > 0) h.iframes -= dt;
            if (h.hurt > 0) h.hurt -= dt;
            if (st.regen > 0) h.hp = Min(h.maxHp, h.hp + st.regen * dt);
            if (s.leafPool > 0) leafMend(s, dt);   // Подорожник: the wound mends once he is clear of the foes a moment
            if (s.burrs.Count > 0) burrDrop(s, dt);   // Репейная элита: the burrs on him fall off in time
            if (s.freezeT > 0) s.freezeT = Max(0, s.freezeT - dt);
            if (s.drumT > 0 && (s.drumT = Max(0, s.drumT - dt)) == 0) s.events.Add("drumend");
            if (s.foxT > 0) s.foxT = Max(0, s.foxT - dt);
            if (s.briskT > 0) s.briskT = Max(0, s.briskT - dt);   // Самовар: the tea wears off
            if (s.ropeT > 0) { s.ropeTime += Min(dt, s.ropeT); if ((s.ropeT = Max(0, s.ropeT - dt)) == 0) s.events.Add("ropefree"); }
            if (s.numbT > 0) { s.numbTime += Min(dt, s.numbT); if ((s.numbT = Max(0, s.numbT - dt)) == 0) s.events.Add("numbend"); }   // Ледяная ворожея: the hands thaw
            if (s.wardT > 0 && (s.wardT = Max(0, s.wardT - dt)) == 0) { if (T(s.wardN)) s.events.Add("wardend"); s.wardN = 0; }

            heelSystem(s, dt);
            closingSystem(s, dt);
            moonSystem(s);
            if (stareOn(s)) stareSystem(s, dt);   // «Око сумрака»
            if (beltOn(s)) beltSystem(s, dt);   // «Дырявый пояс»
            if (giantOn(s)) giantSystem(s, dt);   // «Спящий великан»
            if (oddOn(s)) oddSystem(s, dt);   // «Чёт и нечет»
            if (apartOn(s)) apartSystem(s, dt);   // «Душа нараспашку»
            if (griefOn(s)) griefSystem(s, dt);   // «Горе верёвочкой»
            if (s.chmP.Count > 0 || chasmOn(s)) chasmSystem(s, dt);   // «Пропасть за спиной»
            if ((s.pnk != null || pnkOn(s)) && !(s.freezeT > 0)) pnkSystem(s, dt);   // «Займи пенёк»
            if (s.wrm != null || wrmOn(s)) wrmSystem(s, dt);   // «Холодно — горячо»
            if ((s.knt != null || kntOn(s)) && !(s.freezeT > 0)) kntSystem(s, dt);   // «Кто кого перетянет»
            if (s.cuf != null || cufOn(s)) cufSystem(s, dt);   // «Цу-е-фа»
            if (s.hdg != null || hdgOn(s)) hdgSystem(s, dt);   // «Живая изгородь»
            if ((s.vlt != null || vltOn(s)) && !(s.freezeT > 0)) vltSystem(s, dt);   // «Чехарда»
            if ((s.spud != null || s.spudBits.Count > 0 || spudOn(s)) && !(s.freezeT > 0)) spudSystem(s, dt);   // «Горячая картошка»
            if (s.challenges.Count > 0 && seasonedOn(s)) seasonSystem(s, dt);
            hungerSystem(s, dt);
            if (s.kitLeft > 0) kitSystem(s);
            spawnSystem(s, dt);
            propSystem(s, dt);
            if (s.charms.Count > 0) charmSystem(s, dt);
            if (s.gyres.Count > 0) gyreSystem(s, dt);
            if (s.laps.Count > 0 && !(s.freezeT > 0)) lapsSystem(s, dt);   // Элита с лаптой: the balls in play
            if (s.mntT > 0) mantleSystem(s, dt);   // Элита в мантии: her mantle on his shoulders
            if (s.thbs.Count > 0 && !(s.freezeT > 0)) thbSystem(s, dt);   // Элита-напёрсточница: her thimbles
            if (s.doors.Count > 0 && !(s.freezeT > 0)) doorsSystem(s, dt);   // Элита-привратница: her two doors
            if (s.husks.Count > 0 || s.huskQ.Count > 0) matrySystem(s, dt);   // Элита-матрёшка: her empty shells
            altarSystem(s, dt);
            omenSystem(s, dt);
            traderSystem(s, dt);
            starfallSystem(s, dt);
            meteorSystem(s, dt);
            if (s.rift != null || s.t >= s.riftT) riftSystem(s, dt);
            if (s.thunder != null || s.t >= s.thunderT) thunderSystem(s, dt);
            blizzardSystem(s, dt);
            avalancheSystem(s, dt);
            tideSystem(s, dt);
            if (s.murk != null || s.t >= s.murkT) murkSystem(s, dt);
            alarmSystem(s, dt);
            buildGrid(s);
            herdSystem(s, dt);
            caveSystem(s, dt);
            if (s.gas.Count > 0 || s.t >= s.gasT) gasSystem(s, dt);
            if (s.vein != null || s.t >= s.veinT) veinSystem(s, dt);
            if (s.organ != null || s.t >= s.organT) organSystem(s, dt);   // Хрустальный орган
            if (s.shaft != null || s.t >= s.shaftT) shaftSystem(s, dt);
            if (inMortar(s)) mortarSystem(s);   // Летучая ступа
            if (s.league != null) leagueSystem(s, dt);   // Сапоги-скороходы
            if (s.swap != null) swapSystem(s, dt);   // Элита-подменыш: they fly past each other
            if (s.geysers.Count > 0 || s.t >= s.geyserT || s.hero.fly != null) geyserSystem(s, dt);
            if (s.spring != null || s.t >= s.springT) springSystem(s, dt);
            funnelSystem(s, dt);
            if (s.sail != null || s.t >= s.sailT) sailSystem(s, dt);
            if (s.caravan != null || s.t >= s.caravanT) caravanSystem(s, dt);
            if (s.plough != null || s.t >= s.ploughT) ploughSystem(s, dt);
            if (s.lshade != null || s.t >= s.lshadeT) longshadeSystem(s, dt);
            if (s.rick != null || s.t >= s.rickT) rickSystem(s, dt);   // Скирда
            if (s.samovar != null || s.t >= s.samT) samovarSystem(s, dt);   // Самовар
            if (s.saw != null || s.t >= s.sawT) sawSystem(s, dt);   // Подкидная доска
            if (s.drake != null || s.t >= s.drakeT) drakeSystem(s, dt);   // Драконье яйцо
            if (s.sph != null || s.t >= s.sphT) sphSystem(s, dt);   // Каменный сфинкс
            if (s.krs != null || s.t >= s.krsT) krsSystem(s, dt);   // Карусель на льду
            if (s.trl != null || s.t >= s.trlT) trlSystem(s, dt);   // Вагонетки
            if (s.kch != null || s.t >= s.kchT) kchSystem(s, dt);   // Качели
            if ((s.krv != null || s.t >= s.krvT) && !(s.freezeT > 0)) krvSystem(s, dt);   // Каравай
            if (s.jst != null || s.t >= s.jstT) jstSystem(s, dt);   // Призрачный турнир
            if (s.anv != null || s.t >= s.anvT) anvSystem(s, dt);   // Небесная кузня
            if (s.sman != null || s.smanBalls.Count > 0 || s.t >= s.smanT) smanSystem(s, dt);   // Снеговик
            if (s.bkh != null || s.t >= s.bkhT) bkhSystem(s, dt);   // Бархан
            if (s.gate != null || s.t >= s.gateT) gateSystem(s, dt);   // Ворота заставы
            if (s.stoveAir.Count > 0 || s.stoveSpit != null) stoveSystem(s, dt);   // Печь-погорелица: what she has tossed out
            if (s.hut != null || s.t >= s.hutT) hutSystem(s, dt);   // Избушка на курьих ножках
            if (s.dw != null || s.t >= s.dwT) dwSystem(s, dt);   // Сухостой
            if (s.sundew != null || s.t >= s.sundewT) sundewSystem(s, dt);   // Росянка
            if (s.swn != null || s.swnLakes.Count > 0 || s.swnFlocks.Count > 0 || s.t >= s.swnT) swnSystem(s, dt);   // Царевна-лягушка
            if (MAPS[s.mapId].thinice) iceSystem(s, dt);   // Тонкий лёд
            if (s.carrion.Count > 0) carrionSystem(s, dt);   // Падаль
            if (s.rugs.Count > 0 || (s.hero.fly != null && s.hero.fly.rug)) rugSystem(s, dt);   // Шальной ковёр: shot down, it serves the hero
            fairySystem(s, dt);
            wispSystem(s, dt);
            if (s.watch != null || s.t >= s.watchT) watchSystem(s, dt);
            if (s.stats.dread > 0) dreadSystem(s);
            if (s.stakes.Count > 0) stakeSystem(s, dt);   // Частокол
            if (s.stubs.Count > 0) stubSystem(s, dt);   // Свечница's pools of wax
            if (s.leaves.Count > 0) leafSystem(s, dt);   // Метельщица's smouldering leaves
            if (s.stats.yoke > 0 || s.waves.Count > 0) yokeSystem(s, dt);   // Коромысло
            if (s.stats.vanka > 0 || s.vanka != null) vankaSystem(s, dt);   // Ванька-встанька
            if (s.stats.quilt > 0 || s.quilts.Count > 0) quiltSystem(s, dt);   // Лоскутница
            if (s.stats.yawn > 0) yawnSystem(s, dt);   // Сон-трава
            if (s.stats.gild > 0 || s.gild != null || s.gildQ.Count > 0) gildSystem(s, dt);   // Змеёвка
            if (s.stats.clack > 0) clackSystem(s, dt);   // Игрушечник
            if (s.stats.goat > 0) goatSystem(s, dt);   // Коза-дереза
            if (s.stats.bayun > 0) bayunSystem(s, dt);   // Кот учёный
            if (s.stats.pave > 0) paveSystem(s, dt);   // Китоврас
            if (s.stats.kolob > 0) kolSystem(s, dt);   // Колобок
            if (s.stats.crock > 0) crkSystem(s, dt);   // Горшеня
            if (s.stats.divo > 0) divSystem(s, dt);   // Птичница
            if (s.stats.scamp > 0) scpSystem(s, dt);   // Пострел
            if (s.stats.leshy > 0) lshSystem(s, dt);   // Леший
            if (s.stats.comb > 0 || s.comb != null) combSystem(s, dt);   // Гребень Яги
            if (s.stats.clew > 0 || s.clew != null || s.clewOn > 0) clewSystem(s, dt);   // Клубок-путеводник
            if (s.stats.mitten > 0 || s.mitten != null || s.mitWarm > 0) mittenSystem(s, dt);   // Рукавичка
            if (s.brsMen.Count > 0 || s.brsFeet > 0) brsSystem(s, dt);   // Элита-рисовальщица
            if (s.wepPuds.Count > 0 || s.wepT > 0 || s.wepTill > s.t) wepSystem(s, dt);   // Элита-несмеяна
            if (s.gspL.Count > 0 || s.gspTill > s.t) gspSystem(s, dt);   // Элита-сплетница
            if (s.phoC.Count > 0) phoSystem(s, dt);   // Элита-светописец
            if (s.stats.rod > 0 || s.rod != null) rodSystem(s, dt);   // Удочка
            if (s.stats.sea > 0 || s.sea != null) seaSystem(s, dt);   // Море в бутылке
            if (s.stats.uzda > 0 || s.uzd != null) uzdSystem(s, dt);   // Уздечка
            if (s.stats.zhmur > 0 || s.zhm != null) zhmSystem(s, dt);   // Платок для жмурок
            if (s.stats.apple > 0 || s.mol != null) molSystem(s, dt);   // Молодильное яблоко
            if (s.stats.pyatak > 0 || s.pyt != null) pytSystem(s, dt);   // Неразменный пятак
            if (s.tale != null) taleSystem(s, dt);   // Сказочница
            if (s.beadOff || s.beads.Count > 0) beadSystem(s, dt);   // Стеклянные бусы
            if (s.stats.trap > 0 || s.traps.Count > 0 || snaresOn(s)) trapSystem(s, dt);   // Волчий капкан, «Забытые капканы»
            if (s.stats.hat > 0 || s.hatT > 0) hatSystem(s, dt);   // Шапка-невидимка
            double fdt = s.stats.stasis > 0 || s.stasisT > 0 ? stasisSystem(s, dt) : dt;   // Застывший миг: the foes' own step
            enemySystem(s, fdt);
            if (s.jins.Count > 0) jinSystem(s, dt);   // Джинн: his lamp, and he himself in the hero's service
            if (T(s.mumOn) || s.mumSw > 0) mumSystem(s, dt);   // Мумия-размотайка
            if (s.ermR.Count > 0) ermSystem(s, dt);   // Горностай-фигурист
            if (s.rakH.Count > 0 || s.rakW.Count > 0 || s.rakP != null || s.t < s.rakTill) rakSystem(s, dt);   // Рак-свистун
            if (s.lacs.Count > 0) lacSystem(s, dt);   // Кружевница: her threads
            if (s.lods.Count > 0) lodSystem(s, dt);   // Железняк: the iron he calls, casts and leaves about
            if (s.flax != null) flxSystem(s, dt);   // Полудница: she listens to the tale of the flax, or mows for him
            if (s.knives.Count > 0) vlkSystem(s, dt);   // Волкодлак: the stumps, the knife in one or on its way
            if (s.shackle != null) shackleHold(s, dt);   // Кандальная элита: the hero on its chain
            if (s.chalk != null) chalkSystem(s, dt);
            if (s.mill != null || s.t >= s.millT) millSystem(s, dt);
            if (s.helms.Count > 0) helmSystem(s, dt);   // Шлем латника
            if (s.pend != null || s.t >= s.pendT) pendSystem(s, dt);
            if (s.mirage != null) mirageSystem(s, dt);
            if (s.seine != null) seineSystem(s, dt);   // Невод
            if (s.sword != null) swordSystem(s, dt);   // Меч-кладенец
            if (s.salute != null || s.salRows.Count > 0) saluteSystem(s, dt);   // Потешные огни
            if (s.kas.Count > 0 || s.kasMight > 0) kasSystem(s, dt);   // Горшочек каши
            if (s.mlks.Count > 0) mlkSystem(s, dt);   // Крынка молока
            if (s.dvo != null) dvoSystem(s, dt);   // Двое из сумы
            if (s.btr != null) btrSystem(s, dt);   // Тридцать три богатыря
            if (s.kos != null) kosSystem(s, dt);   // Кощеев ларец
            if (s.eml != null) emlSystem(s, dt);   // Емелина печь
            if (s.muhFlat > 0) s.muhFlat = Max(0, s.muhFlat - dt);   // Мухобойка: he is flat
            if (s.muh != null) muhSystem(s, dt);   // Мухобойка
            if (s.sau != null) sauSystem(s, dt);   // Яблочко на блюдечке
            if (s.turnip != null) turnipSystem(s, dt);   // Репка
            if (s.cloth != null) clothSystem(s, dt);   // Скатерть-самобранка
            if (s.fern != null || s.fernPots.Count > 0 || s.fernQ.Count > 0) fernSystem(s, dt);   // Цвет папоротника
            if (st.mark > 0 || !Undef(s.markId)) markSystem(s);
            double wdt = dt * (s.drumT > 0 ? CONFIG.props.drum.rate : 1) * (s.lullOn ? CONFIG.omen.lull.rate : 1) * (s.numbT > 0 ? s.numbRate : 1) * (inMortar(s) ? CONFIG.props.mortar.arms : 1) * slmArms(s) * (T(s.wrmId) ? wrmArms(s) : 1) * (T(s.pnkId) ? pnkArms(s) : 1);   // Боевой барабан and Затишье: the weapons' clocks run faster; numb hands, slower
            weaponSystem(s, wdt); if (s.uhvOvs.Count > 0) uhvOvens(s, wdt);   // Садись на лопату
            if (s.sklCuts.Count > 0) sklSlices(s, wdt);   // Яблочный рулет
            if (s.rshW.Count > 0) rshWonders(s, wdt);   // Чудеса в решете
            if (s.stats.cuckoo > 0 && cuckooSystem(s, dt)) for (int i = 0; i < CONFIG.hero.cuckoo.extra; i++) weaponSystem(s, wdt);   // Часы с кукушкой
            if (s.fliesT > 0) fliesSystem(s, dt);
            if (s.cache != null) cacheSystem(s, dt);
            captiveSystem(s, dt);
            projectileSystem(s, dt);
            if (s.bubbles.Count > 0) bubbleSystem(s, dt);   // Зачарованные пузыри
            if (s.jolts.Count > 0) joltSystem(s, dt);   // Искра в склянке
            burnSystem(s, dt);
            if (s.psnOn) poisonSystem(s, dt);
            hazardSystem(s, fdt);
            if (s.stats.weasel > 0) weaselSystem(s, dt);   // Свисток ласки
            if (s.mfQ.Count > 0) misfireSystem(s);   // Осечка: after every blow of the step
            if (chMod(s, "shy", 0, Max) > 0) shySystem(s, dt);   // «Пугливые кристаллы»
            pickupSystem(s, dt);
            if (hasOmen(s, "strew") && !s.over) strewStep(s);   // Россыпь: after the pickups, so a crystal taken this step never flares
            fxSystem(s, dt);
            traceRun(s);

            // cleanup
            if (s.enemies.Exists(e => e.dead)) s.enemies = s.enemies.FindAll(e => !e.dead);
            if (s.hazards.Exists(z => z.dead)) s.hazards = s.hazards.FindAll(z => !z.dead);
            if (s.boss != null && s.boss.dead) s.boss = null;
            if (s.won && !s.endless) { s.over = true; return; }

            if (s.god) h.hp = h.maxHp;
            if (h.hp <= 0 && s.revivesUsed < s.stats.revives)
            {
                s.revivesUsed++; s.debt = null;   // (Отсрочка: death wipes the debt)
                h.hp = h.maxHp * 0.5; h.iframes = 2.5;
                for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                    if (e.boss || e.sleep) continue;
                    double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
                    if (d < 90) { e.kbx += dx / d * 420; e.kby += dy / d * 420; }
                }
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 90, c = "#ffffff", t = 0, life = 0.7 });
                clearHazards(s, h.x, h.y, 90);
                s.events.Add("revive"); markRun(s, "revive"); s.brink = false;
            }
            if (h.hp <= 0)
            {
                h.hp = 0; s.over = true; s.events.Add("gameover");
                clearHazards(s, h.x, h.y, 1e9);
                for (int i = 0; i < 30; i++)
                {
                    double a = s.rng() * PI * 2, v = 20 + s.rng() * 70;
                    addFx(s, new Fx { type = "spark", x = h.x, y = h.y, vx = Cos(a) * v, vy = Sin(a) * v - 30, c = i % 3 != 0 ? "#e0433f" : "#4b84e6", t = 0, life = 0.6 + s.rng() * 0.6 });
                }
            }
        }

        // Ход забега, for the chart in the results: the lowest share of health in each stretch of CONFIG.trace.every
        // seconds (a long night halves the detail), and how many times the hero fell below the brink and got back
        internal static void traceRun(Game s)
        {
            var h = s.hero; var Tr = CONFIG.trace; double pct = Max(0, h.hp) / h.maxHp;
            if (pct < s.traceLow) s.traceLow = pct;
            if (!s.brink && pct < Tr.brink) s.brink = true;
            else if (s.brink && pct >= Tr.safe) { s.brink = false; s.brinks++; }
            if (s.t < s.traceT) return;
            s.trace.Add(new[] { Round(s.t), Round(s.traceLow * 100) });
            s.traceLow = pct; s.traceT += s.traceEvery;
            if (s.trace.Count >= Tr.max)
            {
                var @out = new List<double[]>();
                for (int i = 0; i < s.trace.Count; i += 2) { var a = s.trace[i]; var b = i + 1 < s.trace.Count ? s.trace[i + 1] : null; @out.Add(b != null ? new[] { b[0], Min(a[1], b[1]) } : a); }
                s.trace = @out; s.traceEvery *= 2; s.traceT = s.trace[s.trace.Count - 1][0] + s.traceEvery;
            }
        }
        // its turning points: a guardian wakes ('boss', with its type) and falls ('down'), the Lord comes and falls,
        // a weapon evolves (with the new id), the hero rises again
        public static void markRun(Game s, string k, string id = null)
        {
            if (s.marks.Count < CONFIG.trace.marks) s.marks.Add(new Mark { t = Round(s.t), k = k, id = T(id) ? id : null });
        }
    }
}
