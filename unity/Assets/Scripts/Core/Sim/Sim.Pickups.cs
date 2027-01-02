// core.js lines 5998–6700: pickups (gems, coins, chests, chalk, caches, starfall, altars, the trader, marks, captives, props, mimics, flies, mirages), gold, xp and levels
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
        internal static Gem dropGem(Game s, double x, double y, double v)
        {
          if (s.moonUp) { s.moonXp += v * (CONFIG.moon.xp - 1); v *= CONFIG.moon.xp; }   // «Кровавая луна»: the crystals that fall under it are worth more
          if (s.gems.Count >= CONFIG.maxGems) {
            // merge into the gem farthest from the hero so the floor never floods
            var far = s.gems[0]; double fd = -1;
            for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var gg = l_g[i_g];
              double d = Abs(gg.x - s.hero.x) + Abs(gg.y - s.hero.y);
              if (d > fd) { fd = d; far = gg; }
            }
            far.v += v; far.born = s.t; far.spent = false;   // a crystal that grew starts to melt (and, under Россыпь, to ripen) anew
            return far;
          }
          var g = new Gem { x = x + (s.rng() - 0.5) * 4, y = y + (s.rng() - 0.5) * 4, v = v, vx = 0, vy = 0, mag = false, born = s.t };
          s.gems.Add(g);
          return g;
        }

        // Застывший миг: below `low` of his health (and rested) the hero's foes fall all but still for `dur` (+ `durPer` a level) s;
        // returns the step the foes and their shots get meanwhile (`slow` of it)
        internal static double stasisSystem(Game s, double dt)
        {
            var C = CONFIG.hero.stasis; var h = s.hero; double lv = s.stats.stasis;
            if (s.stasisCd > 0) s.stasisCd -= dt;
            if (s.stasisT > 0)
            {
                s.stasisT -= dt; s.stasisTime += dt;
                if (s.stasisT <= 0) { s.stasisT = 0; s.events.Add("stasisout"); }
            }
            else if (lv > 0 && s.stasisCd <= 0 && h.hp > 0 && h.hp < h.maxHp * C.low)
            {
                s.stasisDur = s.stasisT = C.dur + C.durPer * (lv - 1); s.stasisCd = C.every + C.everyPer * (lv - 1); s.stasisAt = s.t; s.stasisN++;
                s.events.Add("stasisin"); addFx(s, new Fx { type = "stasisin", x = h.x, y = h.y, t = 0, life = 0.6 });
            }
            return s.stasisT > 0 ? dt * C.slow : dt;
        }

        // Шапка-невидимка: a blow that would have wounded the hero finds nobody there (hurtHero → hatOn), he goes unseen for a while;
        // whoever can be fooled runs to where he was last seen and claws at the air there. Those in the middle of a blow finish it
        // first; a tick lets go of him
        internal static void hatSystem(Game s, double dt)
        {
          var C = CONFIG.hero.hat; var h = s.hero;
          if (s.hatT > 0) {
            s.hatT -= dt; s.hatHid += dt;
            if (s.hatT > 0 && h.hp > 0) return;
            s.hatT = 0; s.hatOff = s.t; s.hatCd = Max(1, C.rest + C.restPer * (s.stats.hat - 1));
            double n = 0;
            foreach (var e in s.enemies) if (e.lost != null) { e.lost = null; e.foundAt = s.t; if (e.hatN == s.hatN && !e.dead) n++; }
            s.hatBest = Max(s.hatBest, n);
            addFx(s, new Fx { type = "hatoff", x = s.hatX, y = s.hatY, t = 0, life = 0.45 });
            s.events.Add("hatoff");
            return;
          }
          if (s.hatCd > 0) {
            if ((s.hatCd -= dt) > 0) return;
            s.hatCd = 0; s.events.Add("hatready");
          }
        }
        internal static void hatOn(Game s)
        {
          var C = CONFIG.hero.hat; var h = s.hero;
          h.iframes = Max(h.iframes, C.grace);
          s.hatT = C.dur + C.durPer * (s.stats.hat - 1); s.hatX = h.x; s.hatY = h.y; s.hatFace = h.facing; s.hatAt = s.t; s.hatN++;
          addFx(s, new Fx { type = "hat", x = h.x, y = h.y, t = 0, life = 0.5 });
          s.events.Add("haton");
        }
        internal static bool hatFools(Game s, Foe e, EnemyDef def)   // does the cap hide him from this one? (and it loses him, if it hasn't yet)
        {
          if (e.lost != null && e.hatN == s.hatN) return true;
          if (!murkBlind(e, def) || e.fearT > 0 || e.thrall != null) return false;
          if (e.state == "latch") e.state = null;
          if (T(e.state)) return false;
          e.lost = new FoeLost { x = s.hatX, y = s.hatY, wait = 0 }; e.lostAt = s.t; e.hatN = s.hatN; s.hatLost++;
          return true;
        }
        internal static (double, double) hatRush(Game s, Foe e, double spd)
        {
          var C = CONFIG.hero.hat; double lx = s.hatX - e.x, ly = s.hatY - e.y, ld = Or(Hypot(lx, ly), 1);
          e.cdx = lx / ld; e.cdy = ly / ld;
          if (ld > C.claw) return (lx / ld * spd * C.rush, ly / ld * spd * C.rush);
          double a = s.t * 9 + e.phase;   // there: it snatches at the air, this way and that
          return (Cos(a) * spd * 0.5, Sin(a * 1.3) * spd * 0.5);
        }

        internal static bool cuckooSystem(Game s, double dt)   // Часы с кукушкой: true while the weapons hurry
        {
          var C = CONFIG.hero.cuckoo; var h = s.hero; double t0 = s.cuckT;
          s.cuckRush = Max(0, s.cuckRush - dt);
          s.cuckT -= dt;
          if (t0 > C.warn && s.cuckT <= C.warn) {
            if (nearestTo(s, h.x, h.y, C.near) != null) { s.cuckTk = 0; s.events.Add("cucktick"); }
            else s.cuckT = t0;   // nobody about: the hands wait
          } else if (s.cuckT <= C.warn && s.cuckT > 0) {
            double k = Floor((C.warn - s.cuckT) / C.warn * 4);
            if (k > s.cuckTk) { s.cuckTk = k; s.events.Add(k % 2 != 0 ? "cucktock" : "cucktick"); }
          }
          if (s.cuckT <= 0) { s.cuckT += C.every; s.cuckLeft = s.stats.cuckoo; s.cuckBeat = 0; s.cuckN++; }
          if (s.cuckLeft > 0 && (s.cuckBeat -= dt) <= 0) {
            s.cuckLeft--; s.cuckBeat += C.beat; s.cuckRush = C.rush; s.cuckAt = s.t; s.cuckCalls++;
            addFx(s, new Fx { type = "cuckoo", x = h.x, y = h.y, n = s.cuckLeft, t = 0, life = 0.7 });
            s.events.Add("cuckoo");
          }
          return s.cuckRush > 0;
        }

        // Свисток ласки: the weasel trots at the hero's heels ('home'); when its time comes it picks the best gem lying beyond the
        // magnet's reach and runs to where it lies ('run'), sends every gem near there flying to the hero (as the magnet would) and
        // runs back ('back'). Nothing can hurt it, and it touches no foe
        internal static void weaselSystem(Game s, double dt)
        {
          var h = s.hero; var W = CONFIG.hero.weasel; double lv = s.stats.weasel;
          double hx = h.x - Or(h.facing, 1) * W.home, hy = h.y + 4;
          var wz = s.weasel ?? (s.weasel = new Weasel { x = hx, y = hy, st = "home", cd = W.every + W.everyPer * (lv - 1), tx = 0, ty = 0, face = Or(h.facing, 1), t = 0 });
          wz.t += dt;
          bool go(double x, double y, double sp)
          {
            double dx = x - wz.x, dy = y - wz.y, d = Hypot(dx, dy);
            if (d <= sp * dt || d < 0.5) { wz.x = x; wz.y = y; return true; }
            wz.x += dx / d * sp * dt; wz.y += dy / d * sp * dt; if (Abs(dx) > 0.5) wz.face = dx > 0 ? 1 : -1; return false;
          }
          if (wz.st == "home") {
            double d = Hypot(hx - wz.x, hy - wz.y);
            go(hx, hy, Max(70, d * 6)); if (d < 3) wz.face = Or(h.facing, 1);
            if ((wz.cd -= dt) > 0) return;
            double magR = CONFIG.hero.magnet * s.stats.magnet; Gem best = null; double bv = 0;
            foreach (var g in s.gems) {
              if (g.mag) continue; double d2 = Hypot(g.x - h.x, g.y - h.y);
              if (d2 <= magR || d2 > W.reach) continue; double v = g.v / (1 + d2 / W.near); if (v > bv) { bv = v; best = g; }
            }
            if (best == null) { wz.cd = 0.5; return; }
            wz.st = "run"; wz.tx = best.x; wz.ty = best.y; s.weaselRuns++;
            s.events.Add("weaselgo");
            return;
          }
          if (wz.st == "run") {
            if (!go(wz.tx, wz.ty, W.speed)) return;
            double R = W.scoop + W.scoopPer * (lv - 1), n = 0, xp = 0;
            foreach (var g in s.gems) if (!g.mag && Hypot(g.x - wz.x, g.y - wz.y) < R) { g.mag = true; n++; xp += g.v; }
            s.weaselGems += n; s.weaselXp += xp;
            addFx(s, new Fx { type = "weaselscoop", x = wz.x, y = wz.y, r = R, t = 0, life = 0.45 });
            s.events.Add("weaselscoop");
            wz.st = "back"; return;
          }
          if (go(hx, hy, W.speed)) { wz.st = "home"; wz.cd = W.every + W.everyPer * (lv - 1); }
        }

        // how far off the hero draws crystals and finds to himself
        internal static double magReach(Game s) => CONFIG.hero.magnet * s.stats.magnet * (inMortar(s) ? CONFIG.props.mortar.gather : s.league != null && s.league.st == "worn" ? CONFIG.props.league.gather : 1);   // Летучая ступа: the broom sweeps them up; Сапоги-скороходы: he has no time to stoop
        // «Пугливые кристаллы»: a crystal that has lain `wake` s has legs. While the hero is near (but not so near that his magnet has
        // it) it runs from him until its breath gives out (g.breath), then sits panting (g.pant); g.gait 0..1 is its own pace
        // and sway, g.run says it runs this step
        internal static void shySystem(Game s, double dt)
        {
          var C = CONFIG.shy; var h = s.hero; double R = magReach(s) + C.near;
          foreach (var g in s.gems) {
            if (g.mag) { if (g.run) { g.run = false; s.shyCaught++; } continue; }
            if (s.t - g.born < C.wake) continue;
            if (double.IsNaN(g.gait)) { g.gait = s.rng(); g.breath = C.breath; g.pant = 0; g.run = false; }
            if (g.pant > 0) { if ((g.pant -= dt) <= 0) g.breath = C.breath; continue; }
            double dx = g.x - h.x, dy = g.y - h.y, r = g.run ? R + C.far : R;
            if (dx * dx + dy * dy >= r * r || h.hp <= 0) { g.run = false; g.breath = Min(C.breath, g.breath + C.mend * dt); continue; }
            if (!g.run) {
              g.run = true; s.shyRuns++;
              if (s.t - s.shySndAt >= 0.7) { s.shySndAt = s.t; s.events.Add("shyrun"); }
            }
            if ((g.breath -= dt) <= 0) { g.run = false; g.pant = C.pant; s.shyTired++; continue; }
            double a = Atan2(dy, dx) + Sin(s.t * 5 + g.gait * 40) * C.wob, v = C.speed * (0.85 + 0.3 * g.gait) * dt;
            g.x += Cos(a) * v; g.y += Sin(a) * v;
          }
        }
        internal static void pickupSystem(Game s, double dt)
        {
          var h = s.hero;
          var magR = magReach(s);
          bool pull(Loot o)
          {
            var dx = h.x - o.x; var dy = h.y - o.y; var d = Or(Hypot(dx, dy), 1);
            if (!o.mag && d < magR) o.mag = true;
            if (o.mag) {
              var sp = Min(260, 60 + (o.age = (Or(o.age, 0)) + dt) * 400);
              o.x += dx / d * sp * dt; o.y += dy / d * sp * dt;
            }
            return d < 7;
          };
          var melt = gemMelt(s);
          for (int i = s.gems.Count - 1; i >= 0; i--) {
            var g = s.gems[i];
            if (T(melt) && !g.mag && s.t - g.born >= melt) {   // Тающие кристаллы: one left lying too long is gone
              s.gems.RemoveAt(i); s.melted++;
              addFx(s, new Fx { type = "melt", x = g.x, y = g.y, c = g.v >= 10 ? "#ff6e5e" : g.v >= 3 ? "#8af06c" : "#93d2ff", t = 0, life = 0.5 });
              continue;
            }
            if (pull(g)) {
              s.gems.RemoveAt(i);
              crownFeed(s, g);   // Гранёный венец: it comes out again as shards
              var c = g.v >= 10 ? "#ff6e5e" : g.v >= 3 ? "#8af06c" : "#93d2ff";
              var v = g.v * s.stats.growth;
              if (s.stats.sage > 0 && s.rng() < s.stats.sage) {   // Чаша мудреца: this one counts twice
                s.sageDoubles++; s.sageXp += v; v *= 2;
                if (s.t - s.sageFxAt >= CONFIG.hero.sage.fxGap) {
                  s.sageFxAt = s.t; s.events.Add("sagedouble");
                  addFx(s, new Fx { type = "sage", x = h.x, y = h.y, c = c, side = T(s.sageDoubles % 2) ? 1 : -1, t = 0, life = 0.65 });
                }
              }
              gainXp(s, v);
              if (s.stats.yoke > 0) yokeFill(s);   // Коромысло
              if (s.windOn) s.windEv++;   // «По ветру»
              if (hasOmen(s, "dew")) h.hp = Min(h.maxHp, h.hp + CONFIG.omen.dew.heal);   // Роса
              s.events.Add("gem");
              for (int k = 0; k < 2; k++) addFx(s, new Fx { type = "spark", x = h.x + (s.rng() - 0.5) * 6, y = h.y - 2, vx = (s.rng() - 0.5) * 30, vy = -30 - s.rng() * 30, c = c, t = 0, life = 0.35 });
            }
          }
          for (int i = s.pickups.Count - 1; i >= 0; i--) {
            var p = s.pickups[i];
            if (p.kind == "emelya" && !emlFree(s)) continue;   // Емелина печь: it waits while something else carries him
            if (p.kind == "mortar" && !mortarFree(s)) continue;   // it waits on the ground while he can't climb in
            if (pull(p)) {
              s.pickups.RemoveAt(i);
              if (p.kind == "potion") { h.hp = Min(h.maxHp, h.hp + 30); s.events.Add("heal"); }
              if (p.kind == "chest") {
                var B = p.big ? CONFIG.guardChest : null; var n = T(B) ? B.picks : 1;
                chestTurn(s);   // drop what the queue still holds of chests taken elsewhere
                s.chestQ.Add(T(B) ? "big" : "plain"); for (int k = 1; k < n; k++) s.chestQ.Add("more");
                s.pendingChests += n; s.events.Add("chest"); if (T(B)) s.events.Add("bigchest");
                var gr = B != null ? B.gold : CONFIG.gold.chest; double a = gr[0], b = gr[1]; var had = s.gold;
                addGold(s, a + Floor(s.rng() * (b - a + 1)));
                s.chestGold = s.gold - had;   // shown when the chest is opened
              }
              if (p.kind == "coin") { addGold(s, p.v); s.events.Add("coin"); }
              if (p.kind == "loaf") { h.hp = Min(h.maxHp, h.hp + ENEMIES["stove"].stove.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.stoveLoaves++; s.events.Add("loaf"); }   // Печь-погорелица
              if (p.kind == "bagel") { double was = h.hp; h.hp = Min(h.maxHp, h.hp + CONFIG.carousel.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.krsRings++; s.krsAte += h.hp - was; s.events.Add("krseat"); }   // Карусель на льду: a bread ring
              if (p.kind == "pie") { h.hp = Min(h.maxHp, h.hp + CONFIG.hut.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.hutPies++; s.events.Add("pie"); }   // Избушка на курьих ножках
              if (p.kind == "starshard") {   // Падающая звезда: a whole level at once, and a little healing
                s.shards++;
                h.hp = Min(h.maxHp, h.hp + CONFIG.starfall.heal);
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 60, c = "#d8f0ff", t = 0, life = 0.6 });
                s.events.Add("starshard");
                gainXp(s, Max(0, s.xpNext - s.xp));
              }
              if (p.kind == "scroll") thunderScroll(s);
              if (p.kind == "freeze") {
                s.freezeT = CONFIG.props.freeze;
                clearHazards(s, h.x, h.y, Hypot(s.view.w, s.view.h) / 2);   // orbs in flight shatter too
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 130, c = "#bfe6ff", t = 0, life = 0.7 });
                addFx(s, new Fx { type = "flash", c = "190,230,255", t = 0, life = 0.4 });
                s.events.Add("freeze");
              }
              if (p.kind == "drum") {   // Боевой барабан: a fresh drum starts the count again, it does not add up
                s.drumT = CONFIG.props.drum.t;
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 70, c = "#ffb04a", t = 0, life = 0.5 });
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 40, c = "#ff6e3a", t = 0, life = 0.35 });
                s.events.Add("drum");
              }
              if (p.kind == "ward") {   // Рябиновый оберег: a fresh one refills the berries and starts the count again
                s.wardT = CONFIG.props.ward.t; s.wardN = CONFIG.props.ward.n; s.wardsPicked++;
                s.events.Add("ward");
              }
              if (p.kind == "mortar") mortarUp(s);   // Летучая ступа
              if (p.kind == "seine") seineCast(s);   // Невод
              if (p.kind == "sword") swordDraw(s);   // Меч-кладенец
              if (p.kind == "salute") saluteTake(s);   // Потешные огни
              if (p.kind == "league") leagueTake(s);   // Сапоги-скороходы
              if (p.kind == "kasha") kasTake(s, p);   // Горшочек каши
              if (p.kind == "milk") mlkTake(s);   // Крынка молока
              if (p.kind == "suma") dvoTake(s);   // Двое из сумы
              if (p.kind == "knights") btrTake(s);   // Тридцать три богатыря
              if (p.kind == "koschei") kosTake(s);   // Кощеев ларец
              if (p.kind == "emelya") emlTake(s);   // Емелина печь
              if (p.kind == "swatter") muhTake(s);   // Мухобойка
              if (p.kind == "kalach") { double was = h.hp; h.hp = Min(h.maxHp, h.hp + CONFIG.props.emelya.end.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.emlAte += h.hp - was; s.events.Add("emleat"); }   // and a loaf out of it
              if (p.kind == "saucer") sauTake(s);   // Яблочко на блюдечке
              if (p.kind == "turnip") turnipTake(s);   // Репка
              if (p.kind == "turslice") { h.hp = Min(h.maxHp, h.hp + CONFIG.props.turnip.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.turSlices++; s.events.Add("turslice"); }
              if (p.kind == "cloth") clothTake(s);   // Скатерть-самобранка
              if (p.kind == "fern") fernTake(s);   // Цвет папоротника
              if (p.kind == "mirage") {   // Морок: a fresh flask: the old double bursts and a new one stands where he is now
                var M = CONFIG.props.mirage;
                if (T(s.mirage)) mirageBurst(s);
                s.mirage = new Mirage { x = h.x, y = h.y, t = M.t, flip = h.facing < 0, lured = 0, most = 0 };
                s.mirages++;
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 40, c = "#e0a8ff", t = 0, life = 0.5 });
                s.events.Add("mirage");
              }
              if (p.kind == "key") {   // Ржавый ключ: a cache shows some way off; a fresh key while one waits only winds its time back
                var K = CONFIG.props.key;
                if (T(s.cache)) s.cache.t = K.t;
                else {
                  for (int k = 0; k < 6; k++) {   // never in a mire pool (no rng spent past the first try on dry maps)
                    var a = s.rng() * PI * 2; var d = K.dist[0] + s.rng() * (K.dist[1] - K.dist[0]); var x = h.x + Cos(a) * d; var y = h.y + Sin(a) * d;
                    if (k < 5 && (T(bogAt(s, x, y)) || T(bogAt(s, x + K.r, y)) || T(bogAt(s, x - K.r, y)))) continue;
                    s.cache = new Cache { x = x, y = y, t = K.t, at = s.t }; break;
                  }
                }
                s.keys++;
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 46, c = "#ffd54a", t = 0, life = 0.5 });
                s.events.Add("key");
              }
              if (p.kind == "chalk") {   // Обережный мел: a circle round his feet; a fresh piece draws a new one where he stands
                var C = CONFIG.props.chalk;
                if (T(s.chalk)) addFx(s, new Fx { type = "chalkgone", x = s.chalk.x, y = s.chalk.y, t = 0, life = 0.7 });
                var c = s.chalk = new Chalk { x = h.x, y = h.y + CONFIG.bog.foot, t = C.t, age = 0, n = ++s.chalks, fxAt = 0, thrown = 0 };
                forEnemiesNear(s, c.x, c.y, C.r * 1.6, e => {   // whoever stood inside is thrown out over the line
                  if (e.boss || e.prop || e.sleep || e.under || ENEMIES[e.type].thief) return;
                  var dx = e.x - c.x; var dy = (e.y + e.r * 0.6 - c.y) / C.squash; double d = Hypot(dx, dy);
                  if (d >= C.r + e.r * 0.6) return;
                  var ux = d > 1e-6 ? dx / d : 1; var uy = d > 1e-6 ? dy / d : 0;
                  e.kbx += ux * C.kb; e.kby += uy * C.kb * C.squash; c.thrown++;
                });
                addFx(s, new Fx { type = "chalkdraw", x = c.x, y = c.y, t = 0, life = 0.5 });
                s.events.Add("chalk");
              }
              if (p.kind == "flies") {   // Банка светлячков: a fresh jar starts the count again
                s.fliesT = CONFIG.props.flies.t; s.fliesCd = new List<double>(new double[(int)CONFIG.props.flies.n]);
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 50, c = "#dcff8a", t = 0, life = 0.5 });
                s.events.Add("flies");
              }
              if (p.kind == "magnet") {
                for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; g.mag = true; g.age = 0; }
                for (var (l_c, i_c) = (s.pickups, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (c.kind == "coin") { c.mag = true; c.age = 0; } }
                addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 120, c = "#93d2ff", t = 0, life = 0.6 });
                s.events.Add("magnet");
              }
            }
          }
        }

        // ---------- Обережный мел: the chalk circle ----------
        // A foe whose feet came over the line (a flattened ring, `squash`) is set back on the rim, the way it came; the first time
        // in each circle it counts. Sparks fly where the crowd presses on the line (at most one every `fxGap` s)
        internal static bool chalkPush(Game s, Foe e)
        {
          var C = CONFIG.props.chalk; var c = s.chalk; var foot = e.r * 0.6; var R = C.r + foot;
          var dx = e.x - c.x; var dy = (e.y + foot - c.y) / C.squash; var d2 = dx * dx + dy * dy;
          if (d2 >= R * R) return false;
          double d = Sqrt(d2); var ux = d > 1e-6 ? dx / d : 1; var uy = d > 1e-6 ? dy / d : 0;
          e.x = c.x + ux * R; e.y = c.y - foot + uy * R * C.squash;
          if (e.kbx * ux + e.kby * uy < 0) { e.kbx = 0; e.kby = 0; }   // a blow that would knock it in spends itself on the line
          if (e.chalkN != c.n) { e.chalkN = c.n; e.chalkAt = s.t + C.tick; s.chalkFoes++; }
          else if (C.sear > 0 && s.t >= e.chalkAt) {   // the line sears what leans on it (not a weapon: out of the damage list)
            e.chalkAt = s.t + C.tick;
            var src = s.dmgSrc; s.dmgSrc = null; s.softHit = true;
            damageEnemy(s, e, C.sear, ux, uy * C.squash, 0); s.chalkSear++;
            if (e.dead) s.chalkKills++;
            s.dmgSrc = src; s.softHit = false;
          }
          if (s.t >= c.fxAt) { c.fxAt = s.t + C.fxGap; addFx(s, new Fx { type = "chalkspark", x = c.x + ux * C.r, y = c.y + uy * C.r * C.squash, a = Atan2(uy, ux), t = 0, life = 0.35 }); }
          return true;
        }
        // the circle's time; a foe's shot that flies into the ring crumbles on the line, and so does a pine cone or a clump of mire
        // thrown to come down inside it, as it comes over the line (a guardian's boulder comes over: he steps over it himself)
        internal static void chalkSystem(Game s, double dt)
        {
          var C = CONFIG.props.chalk; var c = s.chalk; var foot = CONFIG.bog.foot; Func<double, double, bool> inside = (x, y) => Hypot(x - c.x, (y - c.y) / C.squash) < C.r;
          c.age += dt;
          for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
            var x = z.x; var y = z.y;
            if (flyingShot(z)) { if (!inside(z.x, z.y + foot)) continue; }
            else if ((z.kind == "cone" || z.kind == "muckball") && !z.dead && inside(z.x, z.y)) {   // where it is now on its way down
              double q = Min(1, z.t / z.life);
              x = z.x0 + (z.x - z.x0) * q; y = z.y0 + (z.y - z.y0) * q;
              if (!inside(x, y)) continue;
              y -= 6;
            } else continue;
            z.dead = true; s.chalkShots++;
            addFx(s, new Fx { type = "chalkshot", x = x, y = y, t = 0, life = 0.4 });
            s.events.Add("chalkshot");
          }
          if ((c.t -= dt) <= 0) {   // worn out, the line flares: the crowd about it is thrown back and wades a moment
            s.chalk = null;
            double n = 0;
            forEnemiesNear(s, c.x, c.y, (C.r + C.flare) * 1.2, e => {
              if (e.boss || e.prop || e.sleep || e.under || ENEMIES[e.type].thief) return;
              var dx = e.x - c.x; var dy = (e.y + e.r * 0.6 - c.y) / C.squash; double d = Hypot(dx, dy);
              if (d >= C.r + C.flare + e.r * 0.6) return;
              var ux = d > 1e-6 ? dx / d : 1; var uy = d > 1e-6 ? dy / d : 0;
              e.kbx += ux * C.flareKb; e.kby += uy * C.flareKb * C.squash;
              if (C.slow > 0) { e.slowT = Max(Or(e.slowT, 0), C.slow); e.slowBy = "chalk"; }
              n++;
            });
            s.chalkFlung += n;
            addFx(s, new Fx { type = "chalkgone", x = c.x, y = c.y, n = n, t = 0, life = 0.7 });
            s.events.Add("chalkend");
          }
        }

        // ---------- Ржавый ключ: the buried cache ----------
        // The hero reaching it (feet within `r` + his own radius) breaks it open: a chest at the spot, coins round it. Its time
        // out, it sinks back into the ground
        internal static void cacheSystem(Game s, double dt)
        {
          var c = s.cache; var h = s.hero; var K = CONFIG.props.key;
          if (Hypot(h.x - c.x, h.y + CONFIG.bog.foot - c.y) < K.r + h.r) {
            s.pickups.Add(new Pickup { kind = "chest", x = c.x, y = c.y - CONFIG.bog.foot - 2 });
            var n = K.coins[0] + Floor(s.rng() * (K.coins[1] - K.coins[0] + 1));
            for (int i = 0; i < n; i++) {
              var a = i / n * PI * 2 + 0.4; var v = K.coin[0] + Floor(s.rng() * (K.coin[1] - K.coin[0] + 1));
              s.pickups.Add(new Pickup { kind = "coin", x = c.x + Cos(a) * 12, y = c.y - CONFIG.bog.foot + Sin(a) * 8, v = v });
            }
            s.cachesOpened++; s.cache = null;
            addFx(s, new Fx { type = "cacheopen", x = c.x, y = c.y, t = 0, life = 0.8 });
            s.events.Add("cacheopen");
          } else if ((c.t -= dt) <= 0) {
            s.cachesLost++; s.cache = null;
            addFx(s, new Fx { type = "cachelost", x = c.x, y = c.y, t = 0, life = 0.7 });
            s.events.Add("cachelost");
          }
        }

        // ---------- Падающая звезда ----------
        // Where it falls is hashed from the run seed (as the trader's spot), so the rng stream is untouched until it strikes.
        // s.star: the star in the sky, landing at (x, y) at time `at`; then a 'starshard' pickup with `life` left
        internal static void starfallSystem(Game s, double dt)
        {
          var F = CONFIG.starfall; var h = s.hero;
          for (int i = s.pickups.Count - 1; i >= 0; i--) {   // an unclaimed shard burns out
            var p = s.pickups[i];
            if (p.kind != "starshard") continue;
            if ((p.life -= dt) <= 0) { s.pickups.RemoveAt(i); addFx(s, new Fx { type = "puff", x = p.x, y = p.y, r = 6, t = 0, life = 0.5 }); s.events.Add("starfade"); }
          }
          var st = s.star;
          if (T(st)) {
            if (s.t < st.at) return;
            s.star = null;
            forEnemiesNear(s, st.x, st.y, F.r, e => {
              if (e.prop) return;
              var dx = e.x - st.x; var dy = e.y - st.y; var d = Or(Hypot(dx, dy), 1);
              damageEnemy(s, e, F.dmg + (e.boss ? 0 : e.hp * F.pct), dx / d, dy / d, 90);
            });
            s.pickups.Add(new Pickup { kind = "starshard", x = st.x, y = st.y, life = F.life, maxLife = F.life });
            addFx(s, new Fx { type = "ring", x = st.x, y = st.y, r = F.r * 1.3, c = "#d8f0ff", t = 0, life = 0.55 });
            addFx(s, new Fx { type = "starland", x = st.x, y = st.y, r = F.r, t = 0, life = 0.7 });
            s.events.Add("starland");
            return;
          }
          if ((s.finale && !s.endless) || s.t < s.starT) return;
          s.starN++; s.starT = s.t + F.every;
          var fw = h.moving ? Atan2(h.dirY, h.dirX) : 0;
          for (int k = 0; k < 6; k++) {
            var u = bogHash(s.bogSeed, 700 + s.starN, k);
            var ang = h.moving ? fw + (u - 0.5) * 2 : u * PI * 2; double c = Cos(ang); double sn = Sin(ang);
            double R = Min(s.view.w / 2 / Max(Abs(c), 1e-3), s.view.h / 2 / Max(Abs(sn), 1e-3)) + F.beyond;
            var x = h.x + c * R; var y = h.y + sn * R;
            if (T(bogAt(s, x, y))) continue;
            s.star = new Star { x = x, y = y, at = s.t + F.fall, n = s.starN };
            s.events.Add("starfall");
            return;
          }
        }

        // ---------- Алтарь обета ----------
        // An altar rises just past the edge of the view (where is hashed from the run seed, so the rng stream
        // is untouched until someone swears on it). Standing on it swears a vow: kill `need` in `time` seconds.
        internal static void altarSystem(Game s, double dt)
        {
          var A = CONFIG.altar; var h = s.hero;
          s.kps += ((s.kills - s.killsSeen) / dt - s.kps) * Min(1, dt / 20);   // kills per second, smoothed over ~20 s
          s.killsSeen = s.kills;
          var a = s.altar; var v = s.vow;
          if (T(v)) {
            v.got = s.kills - v.k0; v.t -= dt;
            if (v.got >= v.need) keepVow(s);
            else if (v.t <= 0) breakVow(s);
            return;
          }
          if (T(a)) {
            a.age += dt;
            if (Hypot(a.x - h.x, a.y - (h.y + CONFIG.bog.foot)) < A.r) { a.charge += dt; if (a.charge >= A.hold) swearVow(s); }
            else a.charge = Max(0, a.charge - dt * 2);
            if (!T(s.vow) && a.charge == 0 && (a.age > A.life || (s.finale && !s.endless))) {   // nobody came: it sinks back
              addFx(s, new Fx { type = "puff", x = a.x, y = a.y, r = 12, t = 0, life = 0.5 });
              s.altar = null; s.altarT = A.every;
            }
            return;
          }
          if (!s.endless && s.t > CONFIG.finale.at - A.time - 15) return;   // no vow that would run into the finale
          if ((s.altarT -= dt) > 0) return;
          s.altarN++;
          var fw = h.moving ? Atan2(h.dirY, h.dirX) : 0;
          for (int k = 0; k < 6; k++) {   // mostly ahead of a walking hero, never in a mire pool
            var u = bogHash(s.bogSeed, s.altarN, k);
            var ang = h.moving ? fw + (u - 0.5) * 2.2 : u * PI * 2; double c = Cos(ang); double sn = Sin(ang);
            double R = Min(s.view.w / 2 / Max(Abs(c), 1e-3), s.view.h / 2 / Max(Abs(sn), 1e-3)) + 26;
            var x = h.x + c * R; var y = h.y + sn * R;
            if (T(bogAt(s, x, y)) || T(bogAt(s, x + A.r, y)) || T(bogAt(s, x - A.r, y))) continue;
            s.altar = new Altar { x = x, y = y, age = 0, charge = 0, n = s.altarN };
            s.events.Add("altarup");
            return;
          }
          s.altarT = 5;   // all spots were wet: try again a little later
        }

        // Странствующий торговец: placed like the altar (from the run's bog hash, no rng, so bot runs stay the same)
        internal static void traderSystem(Game s, double dt)
        {
          var Tr = CONFIG.trader; var h = s.hero; var tr = s.trader;
          if (T(s.shop)) return;   // the browser pauses the run while the wares are open
          if (T(tr)) {
            tr.age += dt;
            if (Hypot(tr.x - h.x, tr.y - (h.y + CONFIG.bog.foot)) < Tr.r) { tr.charge += dt; if (tr.charge >= Tr.hold) openShop(s); }
            else tr.charge = Max(0, tr.charge - dt * 2);
            if (!T(s.shop) && tr.charge == 0 && (tr.age > Tr.life || (s.finale && !s.endless))) traderLeaves(s);
            return;
          }
          if ((s.finale && !s.endless) || s.t < s.traderT) return;
          s.traderN++;
          var fw = h.moving ? Atan2(h.dirY, h.dirX) : 0;
          for (int k = 0; k < 6; k++) {
            var u = bogHash(s.bogSeed, 500 + s.traderN, k);
            var ang = h.moving ? fw + (u - 0.5) * 2.6 : u * PI * 2; double c = Cos(ang); double sn = Sin(ang);
            double R = Min(s.view.w / 2 / Max(Abs(c), 1e-3), s.view.h / 2 / Max(Abs(sn), 1e-3)) + 30;
            var x = h.x + c * R; var y = h.y + sn * R;
            if (T(bogAt(s, x, y)) || T(bogAt(s, x + Tr.r, y)) || T(bogAt(s, x - Tr.r, y))) continue;
            if (T(s.altar) && Hypot(s.altar.x - x, s.altar.y - y) < 40) continue;
            s.trader = new Trader { x = x, y = y, age = 0, charge = 0, n = s.traderN };
            s.events.Add("trader");
            return;
          }
          s.traderT = s.t + 5;   // all spots were wet: try again a little later
        }
        // Знак ловчего (CONFIG.hero.mark): the toughest foe on the screen wears the mark until it falls or slips off the screen;
        // the next one is picked gap s later. Picked by health left, no rng
        internal static double markMight(Game s) => CONFIG.hero.mark.dmg + CONFIG.hero.mark.dmgPer * s.stats.mark;
        internal static bool markOk(Game s, Foe e, double m)
        {
          var h = s.hero;
          return !e.dead && !e.prop && !e.sleep && !e.under && !T(e.blink) && !T(e.illusion) && !ENEMIES[e.type].final   // the hunter's eye sees through a double
            && Abs(e.x - h.x) < s.view.w / 2 + m && Abs(e.y - h.y) < s.view.h / 2 + m;
        }
        internal static void markSystem(Game s)
        {
          var M = CONFIG.hero.mark;
          if (!double.IsNaN(s.markId)) {
            var e = s.enemies.Find(o => o.id == s.markId);
            if (T(e) && e.marked && s.stats.mark > 0 && markOk(s, e, M.margin)) return;
            if (T(e)) e.marked = false;   // it slipped away (or the item is gone): no reward, a new mark a little later
            s.markId = double.NaN; s.markT = s.t + M.gap;
            return;
          }
          if (!(s.stats.mark > 0) || s.t < s.markT) return;
          Foe best = null; double bh = 0;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!markOk(s, e, -6)) continue;
            var hp = e.hp + (Or(e.ward, 0));
            if (hp > bh) { bh = hp; best = e; }
          }
          if (!T(best)) return;
          best.marked = true; best.markAt = s.t; s.markId = best.id; s.huntMarks++;
          s.events.Add("markon");
        }
        internal static void markFell(Game s, Foe e)
        {
          var M = CONFIG.hero.mark; var h = s.hero; var heal = M.heal + M.healPer * s.stats.mark; var was = h.hp;
          if (h.hp > 0) h.hp = Min(h.maxHp, h.hp + heal);
          s.huntHeal += h.hp - was; s.huntDown++;
          e.marked = false; s.markId = double.NaN; s.markT = s.t + M.gap;
          addFx(s, new Fx { type = "markdown", x = e.x, y = e.y, r = e.r, t = 0, life = 0.5 });
          if (h.hp > was) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - was), heal = true, t = 0, life = 0.8 });
          s.events.Add("markdown");
        }

        // Пленный стрелок (CONFIG.captive): tied to a stake at the edge of the screen ahead (spots by the run's bog hash, like the
        // merchant's: a run that never frees him stays the same); cut free he walks at the hero's back and shoots (his arrows
        // count for no weapon), then bows, leaves a purse and goes
        internal static void captiveSystem(Game s, double dt)
        {
          var C = CONFIG.captive; var h = s.hero; var c = s.captive; var st = s.stats;
          if (T(c)) {
            c.t += dt;
            if (c.state == "tied") {
              var near = Hypot(c.x - h.x, c.y - (h.y + CONFIG.bog.foot)) < C.r;
              if (near) { if (!T(c.cut)) s.events.Add("captivecut"); c.cut += dt; }
              else c.cut = Max(0, c.cut - dt * C.heal);
              if (c.cut >= C.need) {
                c.state = "free"; c.t = 0; c.shotT = 0.5; s.captivesFreed++;
                addFx(s, new Fx { type = "ropes", x = c.x, y = c.y, t = 0, life = 0.6 });
                s.events.Add("captivefree");
              } else if (!T(c.cut) && (c.t > C.life || (s.finale && !s.endless))) {
                addFx(s, new Fx { type = "puff", x = c.x, y = c.y, r = 10, t = 0, life = 0.5 });
                s.captive = null; s.captiveT = s.t + C.every; s.events.Add("captivegone");
              }
              return;
            }
            if (c.state == "free") {
              var tx = h.x - h.facing * C.behind; var ty = h.y + 3; var dx = tx - c.x; var dy = ty - c.y; double d = Hypot(dx, dy);
              var sp = Max(C.speed, CONFIG.hero.speed * st.speed * 1.15) * (d > 50 ? 2.5 : 1);
              c.moving = d > 4;
              if (c.moving) { var k = Min(d, sp * dt) / d; c.x += dx * k; c.y += dy * k; if (Abs(dx) > 2) c.face = dx > 0 ? 1 : -1; }
              if (c.aim > 0) c.aim -= dt;
              if ((c.shotT -= dt) <= 0) {
                var e = nearestTo(s, c.x, c.y, C.range);
                if (T(e)) {
                  var ax = e.x - c.x; var ay = e.y - (c.y - 3); var ad = Or(Hypot(ax, ay), 1);
                  s.projectiles.Add(new Shot { kind = "allyarrow", x = c.x, y = c.y - 3, vx = ax / ad * C.arrow, vy = ay / ad * C.arrow, dmg = C.dmg + C.perMin * s.t / 60, pierce = C.pierce, r = 2.5, life = C.range / C.arrow + 0.15, hit = new HashSet<double>(), kb = 30, ally = true });
                  c.shotT = C.rate; c.aim = 0.22; c.face = ax > 0 ? 1 : -1; s.allyShots++;
                  s.events.Add("allyshot");
                } else c.shotT = 0.1;
              }
              if (c.t >= C.serve) {   // his time is up: a bow, a purse left on the ground, and he goes
                s.pickups.Add(new Pickup { kind = "coin", x = c.x + c.face * 6, y = c.y + 2, v = Round(C.gold + C.goldMin * s.t / 60) });
                c.state = "leave"; c.t = 0; c.lx = Or(c.x - h.x, 1); c.ly = c.y - h.y;
                s.events.Add("captivebye");
              }
              return;
            }
            // leaving: he walks off away from the hero and fades
            var l = Or(Hypot(c.lx, c.ly), 1);
            c.x += c.lx / l * C.speed * dt; c.y += c.ly / l * C.speed * dt; c.moving = true; c.face = c.lx > 0 ? 1 : -1;
            if (c.t >= 1.2) { s.captive = null; s.captiveT = s.t + C.every; }
            return;
          }
          if ((s.finale && !s.endless) || s.t < s.captiveT) return;
          s.captiveN++;
          var fw = h.moving ? Atan2(h.dirY, h.dirX) : 0;
          for (int k = 0; k < 6; k++) {
            var u = bogHash(s.bogSeed, 700 + s.captiveN, k);
            var ang = h.moving ? fw + (u - 0.5) * 2.2 : u * PI * 2; double cs = Cos(ang); double sn = Sin(ang);
            double R = Min(s.view.w / 2 / Max(Abs(cs), 1e-3), s.view.h / 2 / Max(Abs(sn), 1e-3)) + 20;
            var x = h.x + cs * R; var y = h.y + sn * R;
            if (T(bogAt(s, x, y)) || T(bogAt(s, x + C.r, y)) || T(bogAt(s, x - C.r, y))) continue;
            if ((T(s.altar) && Hypot(s.altar.x - x, s.altar.y - y) < 40) || (T(s.trader) && Hypot(s.trader.x - x, s.trader.y - y) < 40)) continue;
            s.captive = new Captive { x = x, y = y, t = 0, cut = 0, state = "tied", face = x > h.x ? -1 : 1, n = s.captiveN, shotT = 0, aim = 0, moving = false };
            s.events.Add("captive");
            return;
          }
          s.captiveT = s.t + 5;   // all spots were wet: try again a little later
        }
        internal static void traderLeaves(Game s)
        {
          var tr = s.trader;
          if (T(tr)) addFx(s, new Fx { type = "puff", x = tr.x, y = tr.y, r = 12, t = 0, life = 0.5 });
          s.trader = null; s.shop = null; s.traderT = s.t + CONFIG.trader.every;
        }
        internal static void openShop(Game s)
        {
          s.shop = new Shop { wares = traderWares(s.bogSeed, T(s.trader) ? s.trader.n : s.traderN), sold = new List<string>() };
          s.events.Add("shop");
        }
        // what he brings this visit: the potion, and `offer` − 1 of the other wares, picked by the run's bog hash and the
        // visit's number (no rng, so bot runs stay the same), shown in the order of the list
        internal static List<string> traderWares(double seed, double n)
        {
          var all = CONFIG.trader.wares.Keys; var keyed = new List<(double u, string id)>();
          for (int k = 1; k < all.Count; k++) keyed.Add((bogHash(seed, 600 + n, k - 1), all[k]));
          StableSort(keyed, (a, b) => Cmp(a.u - b.u));
          var pick = new List<string>();
          for (int k = 0; k < keyed.Count && k < CONFIG.trader.offer - 1; k++) pick.Add(keyed[k].id);
          var @out = new List<string>();
          for (int k = 0; k < all.Count; k++) if (k == 0 || pick.Contains(all[k])) @out.Add(all[k]);
          return @out;
        }
        public static double warePrice(Game s, string id)
        {
          var w = CONFIG.trader.wares[id];
          return Round(w.@base + w.perMin * s.t / 60);
        }
        // buys one ware with this run's gold; false when there is no shop, it is sold out or the purse is short
        public static bool buyWare(Game s, string id)
        {
          var sh = s.shop; var w = CONFIG.trader.wares[id]; var h = s.hero;
          if (!T(sh) || !T(w) || sh.sold.Contains(id)) return false;
          var price = warePrice(s, id);
          if (s.gold < price) return false;
          s.gold -= price; sh.sold.Add(id); s.traderBuys++;
          if (id == "potion") { h.hp = Min(h.maxHp, h.hp + h.maxHp * 0.5); s.events.Add("heal"); }
          else if (id == "tome") gainXp(s, s.xpNext - s.xp);
          else if (id == "dice") { s.rerollsUsed--; s.banishesUsed--; }
          else if (id == "dust") {
            for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; g.mag = true; g.age = 0; }
            for (var (l_c, i_c) = (s.pickups, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (c.kind == "coin") { c.mag = true; c.age = 0; } }
          }
          else if (id == "whet") { s.whets++; recalcStats(s); }   // Точильный камень: damage up to the end of the run
          else if (id == "casket") s.pickups.Add(new Pickup { kind = "chest", x = h.x + 4, y = h.y + 3 });   // Запертый ларец: at his feet, opened as the shop closes
          s.events.Add("buy");
          return true;
        }
        public static void closeShop(Game s)
        {
          if (T(s.shop)) { traderLeaves(s); s.events.Add("traderbye"); };
        }

        internal static void swearVow(Game s)
        {
          var A = CONFIG.altar; var a = s.altar;
          double need = Max(A.minNeed, Round(s.kps * A.time * A.need / 5) * 5);
          s.vow = new Vow { t = A.time, time = A.time, need = need, got = 0, k0 = s.kills };
          a.charge = A.hold;
          addFx(s, new Fx { type = "ring", x = a.x, y = a.y, r = 40, c = "#c9a6ff", t = 0, life = 0.7 });
          s.events.Add("vow");
        }

        internal static void keepVow(Game s)
        {
          var A = CONFIG.altar; var a = s.altar; var h = s.hero;
          s.vow = null; s.altar = null; s.altarT = A.every; s.vowsKept++;
          s.pickups.Add(new Pickup { kind = "chest", x = h.x + 14, y = h.y - 4 });
          for (int i = 0; i < A.coins; i++) {
            var ang = i / A.coins * PI * 2;
            s.pickups.Add(new Pickup { kind = "coin", x = h.x + 14 + Cos(ang) * 11, y = h.y - 4 + Sin(ang) * 8, v = A.coin[0] + i % (A.coin[1] - A.coin[0] + 1) });
          }
          addFx(s, new Fx { type = "ring", x = a.x, y = a.y, r = 46, c = "#ffd27a", t = 0, life = 0.8 });
          addFx(s, new Fx { type = "die", x = a.x, y = a.y - 6, sprite = "altarStone", flip = false, t = 0, life = 0.4 });
          s.events.Add("vowkept");
        }

        internal static void breakVow(Game s)
        {
          var a = s.altar;
          s.vow = null; s.altar = null; s.altarT = CONFIG.altar.every;
          for (int i = 0; i < 6; i++) addFx(s, new Fx { type = "puff", x = a.x + (i % 3 - 1) * 8, y = a.y + (i < 3 ? -3 : 3), r = 6, t = 0, life = 0.5 });
          addFx(s, new Fx { type = "die", x = a.x, y = a.y - 6, sprite = "altarStone", flip = false, t = 0, life = 0.4 });
          s.events.Add("vowbroken");
        }

        // ---------- lanterns ----------

        internal static void propSystem(Game s, double dt)
        {
          var P = CONFIG.props; var h = s.hero; double far = Hypot(s.view.w, s.view.h) * 0.9;
          for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            if (p.dead) continue;
            double d = Hypot(p.x - h.x, p.y - h.y);
            if (d > far) p.dead = true;                  // left far behind: gone quietly
            else if (d < p.r + h.r) breakProp(s, p);     // walked into it
          }
          if (s.props.Exists(p => p.dead)) s.props = s.props.FindAll(p => !p.dead);
          var lamps = hasOmen(s, "lamps");   // Свет фонарей: twice as often, three at once
          if ((s.propT -= dt) > 0 || s.props.Count >= (lamps ? CONFIG.omen.lamps.max : P.max)) return;
          s.propT = P.every * (lamps ? CONFIG.omen.lamps.every : 1) * (0.75 + s.rng() * 0.5);
          // just past the edge of the view, mostly ahead of a walking hero
          var a = h.moving && s.rng() < 0.7 ? Atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 1.4 : s.rng() * PI * 2;
          double c = Cos(a); double sn = Sin(a);
          double R = Min(s.view.w / 2 / Max(Abs(c), 1e-3), s.view.h / 2 / Max(Abs(sn), 1e-3)) + 14;
          var x = h.x + c * R; var y = h.y + sn * R;
          if (s.t >= P.mimic.from && s.rng() < P.mimic.chance) {   // Фонарь-обманка: looks like any other lantern until it wakes
            var m = spawnEnemy(s, "mimic", x, y);
            m.sleep = true; m.state = "sleep";
            if (lamps) s.events.Add("lampup");   // the same chime: it must pass for a lantern
            return;
          }
          s.props.Add(new Foe { id = s.nextId++, prop = true, x = x, y = y, r = P.r, dead = false, seed = s.rng() });
          if (lamps) s.events.Add("lampup");   // Свет фонарей: a lantern lit somewhere near
        }

        internal static string mimicSprite(Game s) => "mimic_" + Or((MAPS[s.mapId] ?? MAPS["forest"]).look.prop, "lantern");   // dressed as this map's lantern

        // a sleeping Фонарь-обманка: wakes when the hero comes close (or a weapon touches it, see damageEnemy); left far behind, gone
        internal static void mimicSleep(Game s, Foe e)
        {
          var M = ENEMIES[e.type].mimic; var h = s.hero; double d = Hypot(e.x - h.x, e.y - h.y);
          if (d > Hypot(s.view.w, s.view.h) * 0.9) { e.dead = true; return; }
          if (d < M.wake + h.r) wakeMimic(s, e);
        }
        internal static void wakeMimic(Game s, Foe e)
        {
          var M = ENEMIES[e.type].mimic; var h = s.hero; var dx = h.x - e.x; var dy = h.y - e.y; var d = Or(Hypot(dx, dy), 1);
          e.sleep = false; e.state = "wake"; e.stateT = M.rise; e.cdx = dx / d; e.cdy = dy / d;
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + 3, r = 7, t = 0, life = 0.45 });
          addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 18, c = "#ffd27a", t = 0, life = 0.4 });
          s.events.Add("mimic");
        }

        // what a lantern holds: one roll on CONFIG.props.drops (a beaten Фонарь-обманка gives it too)
        internal static void propFind(Game s, double x, double y)
        {
          var P = CONFIG.props;
          var lamps = hasOmen(s, "lamps"); var drops = lamps ? Array.FindAll(P.drops, d => d._0 != "coin" && d._0 != "gem") : P.drops;   // Свет фонарей: finds only
          double tot = 0; foreach (var d in drops) tot += d._1;
          var r = s.rng() * tot; var kind = drops[0]._0;
          foreach (var d in drops) if ((r -= d._1) <= 0) { kind = d._0; break; }
          if (lamps) s.lampFinds++;
          if (kind == "potion" && chMod(s, "potions", 1, (a, v) => a * v) <= 0) kind = "coin";   // «Без зелий» holds here too
          if (kind == "coin") s.pickups.Add(new Pickup { kind = kind, x = x, y = y, v = P.coin[0] + Floor(s.rng() * (P.coin[1] - P.coin[0] + 1)) });
          else if (kind == "gem") dropGem(s, x, y, P.gem);
          else s.pickups.Add(new Pickup { kind = kind, x = x, y = y });
        }

        internal static void breakProp(Game s, Foe p)
        {
          if (p.dead) return;
          p.dead = true; s.propsBroken++;
          propFind(s, p.x, p.y);
          var chips = (MAPS[s.mapId].look.propChips ?? new string[] { "#ffb347", "#6b4a2e" });
          addFx(s, new Fx { type = "die", x = p.x, y = p.y - 4, sprite = Or(MAPS[s.mapId].look.prop, "lantern"), flip = false, t = 0, life = 0.3 });
          addFx(s, new Fx { type = "puff", x = p.x, y = p.y + 2, r = 5, t = 0, life = 0.4 });
          for (int i = 0; i < 9; i++) {
            var a = s.rng() * PI * 2; var v = 25 + s.rng() * 45;
            addFx(s, new Fx { type = "spark", x = p.x, y = p.y - 6, vx = Cos(a) * v, vy = Sin(a) * v - 35, c = chips[i % chips.Length], t = 0, life = 0.45 + s.rng() * 0.3 });
          }
          s.events.Add("propbreak");
        }

        // ---------- Летучая ступа: the flying mortar ----------
        // Aboard it `h.fly` is { mortar, t0 (took off), end (comes down), told }, so all that lets a hero thrown up by a geyser pass
        // lets him pass too; the stick steers him as on foot
        public static bool inMortar(Game s) => s.hero.fly != null && s.hero.fly.mortar;
        internal static bool mortarFree(Game s) => s.chmIn == null && !(s.sail != null && s.sail.ride) && !(s.shaft != null && s.shaft.ride != null) && !(s.plough != null && s.plough.held) && !emlOn(s) && !kchOn(s);   // his hands and feet are free
        internal static void mortarUp(Game s)
        {
          var h = s.hero; var M = CONFIG.props.mortar;
          s.mortarN++;
          if (inMortar(s)) { h.fly.end = s.t + M.t; h.fly.told = false; s.events.Add("mortarmore"); return; }   // already up: the time winds back
          if (T(s.latchN)) shakeTicks(s, false);
          h.fly = new HeroFly { mortar = true, t0 = s.t, end = s.t + M.t, told = false };
          h.dashT = 0; h.vx = h.vy = 0; h.slip = 0; s.ropeT = 0; h.iframes = Max(h.iframes, 0.1);
          addFx(s, new Fx { type = "mortarup", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.6 });
          s.events.Add("mortarup");
        }
        internal static void mortarSystem(Game s)
        {
          var h = s.hero; var M = CONFIG.props.mortar; var f = h.fly;
          h.iframes = Max(h.iframes, 0.1);   // out of every foe's reach
          h.snareT = 0; h.pullT = 0; h.chillT = 0;
          if (!f.told && f.end - s.t <= M.warn) { f.told = true; s.events.Add("mortarwarn"); }
          if (s.t >= f.end) mortarLand(s);
        }
        // it comes down with a crash and flies to staves: the foes in the ring are struck, thrown out and dazed
        internal static void mortarLand(Game s)
        {
          var h = s.hero; var M = CONFIG.props.mortar; var foot = CONFIG.bog.foot; var src = s.dmgSrc; var dmg = M.dmg * enemyHpMul(s);
          double n = 0, k = 0;
          h.fly = null; h.dashT = 0; h.iframes = Max(h.iframes, M.grace);
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, h.x, h.y + foot, M.r + 12, e => {
            if (e.dead || e.under || T(e.blink) || e.riseT > 0) return;
            double ex = e.x - h.x, ey = e.y + e.r * 0.5 - h.y - foot, q = Hypot(ex, ey / M.squash);
            if (q >= M.r + e.r * 0.5) return;
            double L = Hypot(ex, ey), nx = L > 0.5 ? ex / L : 1, ny = L > 0.5 ? ey / L : 0;
            damageEnemy(s, e, dmg, nx, ny, e.boss || e.prop ? 0 : M.kb * (1 - 0.5 * q / (M.r + e.r * 0.5)));   // hardest right under him
            if (e.prop) return;
            n++;
            if (e.dead) k++;
            else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), M.daze);
          });
          s.dmgSrc = src;
          s.mortarLands++; s.mortarHits += n; s.mortarKills += k; s.mortarBest = Max(s.mortarBest, n);
          addFx(s, new Fx { type = "mortarland", x = h.x, y = h.y + foot, r = M.r, n = n, t = 0, life = 0.9 });
          s.events.Add("mortarland");
        }

        // ---------- Невод: a fishing net dragged behind the hero ----------
        // `s.seine`: x, y, r the bag (flattened by `squash`), vx, vy how it slides, st cast → drag → haul and t how long in it, n how
        // many it holds, pool the damage its strands have stored, hum when they last took a blow
        internal static bool seinable(Foe o) => lassoable(o, CONFIG.props.seine.big) && o.thrall == null && !o.calm;
        internal static void seineCast(Game s)
        {
          var h = s.hero; var N = CONFIG.props.seine;
          s.seineN++;
          if (s.seine != null) {   // one is out already: its time winds back
            if (s.seine.st != "cast") { s.seine.st = "drag"; s.seine.t = 0; }
            s.seine.told = false; s.events.Add("seinemore"); return;
          }
          var near = new List<Foe>();
          double bx = h.x + (h.facing < 0 ? -1 : 1) * (N.rope + N.open), by = h.y, best = 0;
          forEnemiesNear(s, h.x, h.y, N.cast, e => { if (seinable(e) && Hypot(e.x - h.x, e.y - h.y) < N.cast) near.Add(e); });
          foreach (var e in near) {   // round the foe with the most others about it
            double n = 0;
            foreach (var o in near) if (Hypot(o.x - e.x, (o.y - e.y) / N.squash) < N.open) n++;
            if (n > best) { best = n; bx = e.x; by = e.y; }
          }
          s.seine = new Seine { st = "cast", t = 0, x = h.x, y = h.y, x0 = h.x, y0 = h.y, x1 = bx, y1 = by, vx = 0, vy = 0, r = 5, n = 0, most = 0, got = 0, pool = 0, hum = -9, snd = -9, grab = -9, taut = false, r1 = 0, len = 0, told = false };
          s.events.Add("seinecast");
        }
        // in the net it can do nothing: the bag moves it (seineSystem, right after the foes' steps)
        internal static void seineHold(Game s, Foe e, double dt)
        {
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.kbx = e.kby = 0;
          if (s.seine == null) e.net = false;
        }
        internal static bool inSeine(Seine S, double x, double y, double pad) => Hypot(x - S.x, (y - S.y) / CONFIG.props.seine.squash) < S.r + pad;
        // whoever touches it is tangled; crystals and coins are swept up and fly to him
        internal static void seineSweep(Game s, Seine S)
        {
          var N = CONFIG.props.seine;
          double got = 0;
          if (S.n < N.max) forEnemiesNear(s, S.x, S.y, S.r + 14, e => {
            if (S.n >= N.max || !seinable(e) || !inSeine(S, e.x, e.y, e.r * 0.5)) return;
            e.net = true; e.kbx = e.kby = 0; S.n++; got++;
          });
          if (got > 0) {
            S.got += got; s.seineCaught += got; S.grab = s.t;
            if (s.t - S.snd >= 0.18) { S.snd = s.t; s.events.Add("seinegrab"); }
          }
          foreach (var g in s.gems) if (!g.mag && inSeine(S, g.x, g.y, 4)) { g.mag = true; g.age = 0; s.seineGems++; }
          foreach (var c in s.pickups) if (c.kind == "coin" && !c.mag && inSeine(S, c.x, c.y, 4)) { c.mag = true; c.age = 0; }
        }
        internal static void seineSystem(Game s, double dt)
        {
          var S = s.seine; var N = CONFIG.props.seine; var h = s.hero;
          S.t += dt;
          if (S.st == "cast") {   // it flies out, opening as it goes
            double q = Min(1, S.t / N.fly);
            S.x = S.x0 + (S.x1 - S.x0) * q; S.y = S.y0 + (S.y1 - S.y0) * q; S.r = 5 + (N.open - 5) * q;
            if (q < 1) return;
            S.st = "drag"; S.t = 0; S.r = N.open; S.len = Hypot(h.x - S.x, h.y - S.y);
            addFx(s, new Fx { type = "seineland", x = S.x, y = S.y, r = N.open, t = 0, life = 0.5 });
            s.events.Add("seineland");
          }
          var own = new List<Foe>();
          foreach (var e in s.enemies) if (e.net && !e.dead) own.Add(e);
          S.n = own.Count;
          double x0 = S.x, y0 = S.y;
          if (S.st == "drag") {
            S.x += S.vx * dt; S.y += S.vy * dt;
            double dx = h.x - S.x, dy = h.y - S.y, d = Or(Hypot(dx, dy), 1), L = S.len = Max(N.rope + S.r, S.len - N.reel * dt);
            if (d > L) { S.x += dx / d * (d - L); S.y += dy / d * (d - L); }   // the rope is taut
            double f = Max(0, 1 - N.drag * dt) / Max(dt, 1e-6);
            S.vx = (S.x - x0) * f; S.vy = (S.y - y0) * f;
            double v = Hypot(S.vx, S.vy);
            if (v > 260) { S.vx *= 260 / v; S.vy *= 260 / v; }
            S.taut = d > L;
            S.r += (N.r0 + N.grow * Sqrt(S.n) - S.r) * Min(1, dt * 5);
            seineSweep(s, S);
            if (!S.told && N.t - S.t <= N.warn) { S.told = true; s.events.Add("seinewarn"); }
            if (S.t >= N.t) { S.st = "haul"; S.t = 0; S.vx = S.vy = 0; S.r1 = S.r; s.events.Add("seinehaul"); }
          } else S.r = S.r1 * (1 - 0.45 * Min(1, S.t / N.haul));   // pulled tight
          S.most = Max(S.most, S.n); s.seineBest = Max(s.seineBest, S.n);
          double mx = S.x - x0, my = S.y - y0, k = Min(1, dt * 9);
          int n = own.Count;
          for (int i = 0; i < n; i++) {   // packed like seeds in a sunflower
            var e = own[i]; double q = Sqrt((i + 0.5) / n) * 0.8 * S.r, a = i * 2.39996;
            e.x += mx; e.y += my;
            e.x += (S.x + Cos(a) * q - e.x) * k; e.y += (S.y + Sin(a) * q * N.squash - e.y) * k;
          }
          if (S.st == "haul" && S.t >= N.haul) seineBurst(s, S);
        }
        // a blow on one of them goes into the strands
        internal static void seineStore(Game s, Foe e, double dmg)
        {
          var S = s.seine; double v = dmg * Max(CONFIG.props.seine.share, 1.0 / Max(1, S.n));
          S.pool += v; s.seineStored += v;
          if (!(e.flash > 0)) { e.flash = 0.1; e.soft = true; }
          if (s.t - S.hum >= 0.09) { S.hum = s.t; s.events.Add("seinehum"); }
        }
        // pulled tight, it bursts: the catch is struck, thrown out and dazed, and those about it too, a guardian among them
        internal static void seineBurst(Game s, Seine S)
        {
          var N = CONFIG.props.seine; var src = s.dmgSrc; var own = new List<Foe>(); var by = new List<Foe>(); double R = S.r1 + N.wide;
          foreach (var e in s.enemies) if (e.net && !e.dead) own.Add(e);
          int n = own.Count; double basic = (N.dmg + N.each * n) * enemyHpMul(s);
          forEnemiesNear(s, S.x, S.y, R + 14, e => { if (!e.dead && !e.net && !e.under && !T(e.blink) && !e.prop && !(e.riseT > 0) && Hypot(e.x - S.x, (e.y - S.y) / N.squash) < R + e.r * 0.5) by.Add(e); });
          s.seine = null; s.dmgSrc = null; s.seineHauls++;   // not a weapon: stays out of the damage report
          void blow(Foe e, double dmg)
          {
            double dx = e.x - S.x, dy = e.y - S.y, l = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg, dx / l, dy / l, e.boss ? 0 : N.kb);
            if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), N.daze);
          }
          int m = s.fx.Count, every = (int)Ceil(n / 6.0), nums = 0;
          foreach (var e in own) { blow(e, basic + S.pool); e.net = false; }
          if (every > 1) { var keep = new List<Fx>(); for (int i = 0; i < s.fx.Count; i++) if (i < m || s.fx[i].type != "num" || nums++ % every == 0) keep.Add(s.fx[i]); s.fx = keep; }   // half a dozen numbers are enough to read
          foreach (var e in by) if (!e.dead) blow(e, basic + S.pool);
          s.dmgSrc = src;
          foreach (var g in s.gems) if (!g.mag && inSeine(S, g.x, g.y, S.r1 - S.r + 14)) { g.mag = true; g.age = 0; s.seineGems++; }
          addFx(s, new Fx { type = "seineburst", x = S.x, y = S.y, r = S.r1, n = n, v = Round(S.pool), t = 0, life = 0.8 });
          s.events.Add(n >= 8 ? "seineburstbig" : "seineburst");
        }

        // Рябиновый оберег: where berry `i` is now, circling the hero's waist (a flattened ring), evenly spaced
        internal static (double, double, double) wardPos(Game s, double i)
        {
          var W = CONFIG.props.ward; var h = s.hero; var a = s.t * W.spin + i / W.n * PI * 2;
          return (h.x + Cos(a) * W.r, h.y - 2 + Sin(a) * W.r * 0.55, Sin(a));
        }
        // Банка светлячков: where firefly `i` is now. They circle the hero, odd and even ones at different speeds so the swarm
        // crosses itself, each swinging in and out between the two radii (the ring flattened like the ground)
        internal static (double, double) flyPos(Game s, double i)
        {
          var F = CONFIG.props.flies; var h = s.hero; var a = s.fliesA * (T(i % 2) ? 1 : 1.3) + i / F.n * PI * 2;
          var rr = F.r[0] + (F.r[1] - F.r[0]) * (0.5 + 0.5 * Sin(s.fliesA * 1.7 + i * 1.3));
          return (h.x + Cos(a) * rr, h.y - 4 + Sin(a) * rr * 0.8);
        }
        // each rested firefly stings the first foe within its reach (not a lantern, not a sleeping Фонарь-обманка); out of the
        // weapons' damage report, like the omens
        internal static void fliesSystem(Game s, double dt)
        {
          var F = CONFIG.props.flies; var src = s.dmgSrc;
          s.fliesA += dt * F.spin;
          s.dmgSrc = null;
          for (int i = 0; i < F.n; i++) {
            if ((s.fliesCd[i] = (Or(s.fliesCd[i], 0)) - dt) > 0) continue;
            var (x, y) = flyPos(s, i);
            Foe hit = null;
            forEnemiesNear(s, x, y, F.reach, e => { if (!T(hit) && !e.prop && !e.sleep) hit = e; });
            if (!T(hit)) continue;
            s.fliesCd[i] = F.hit; s.flyStings++;
            var d = Or(Hypot(hit.x - x, hit.y - y), 1);
            damageEnemy(s, hit, F.dmg, (hit.x - x) / d, (hit.y - y) / d, 0);
            addFx(s, new Fx { type = "spark", x = x, y = y, vx = (hit.x - x) / d * 40, vy = (hit.y - y) / d * 40 - 10, c = "#f2ffb0", t = 0, life = 0.25 });
          }
          s.dmgSrc = src;
          if ((s.fliesT = Max(0, s.fliesT - dt)) == 0) s.events.Add("fliesend");
        }

        // Морок: the double counts the most foes it held at once; when its time is out, or the hero is a screen away, it bursts
        internal static void mirageSystem(Game s, double dt)
        {
          var m = s.mirage; var h = s.hero;
          m.most = Max(m.most, Or(m.lured, 0));
          s.mirageMost = Max(s.mirageMost, m.most);
          if (Abs(m.x - h.x) > s.view.w || Abs(m.y - h.y) > s.view.h) m.t = 0;
          if ((m.t -= dt) <= 0) mirageBurst(s);
        }
        // the haze tears apart: walkers about it wade, slowed (not the guardians nor the Lord, nor a lantern)
        internal static void mirageBurst(Game s)
        {
          var m = s.mirage; var M = CONFIG.props.mirage;
          s.mirage = null;
          double n = 0;
          forEnemiesNear(s, m.x, m.y, M.burst, e => {
            if (e.boss || e.prop || e.sleep) return;
            e.slowT = Max(Or(e.slowT, 0), M.slow); e.slowBy = "mirage"; n++;
          });
          s.mirageSlowed += n;
          addFx(s, new Fx { type = "mirageburst", x = m.x, y = m.y, flip = m.flip, n = n, t = 0, life = 0.7 });
          s.events.Add("mirageburst");
        }

        // Громовой свиток: lightning on every non-boss enemy on screen
        internal static void thunderScroll(Game s)
        {
          var h = s.hero; var hw = s.view.w / 2 + 8; var hh = s.view.h / 2 + 8; var src = s.dmgSrc;
          s.dmgSrc = null;                              // not a weapon: stays out of the damage report
          double zaps = 0;
          for (var (l_e, i_e) = (new List<Foe>(s.enemies), 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.boss || e.under || e.sleep || Abs(e.x - h.x) > hw || Abs(e.y - h.y) > hh) continue;
            if (zaps++ < 24) addFx(s, new Fx { type = "zap", x = e.x, y = e.y, t = 0, life = 0.3, seed = Floor(s.rng() * 1e6) });
            var d = Or(Hypot(e.x - h.x, e.y - h.y), 1);
            damageEnemy(s, e, e.maxHp * CONFIG.props.scroll + 10, (e.x - h.x) / d, (e.y - h.y) / d, 60);
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "flash", c = "235,245,255", t = 0, life = 0.35 });
          s.events.Add("scroll");
        }

        internal static void addGold(Game s, double v)
        {
          double g = Max(1, Round(v * s.stats.greed));
          s.gold += g;
          addFx(s, new Fx { type = "num", x = s.hero.x, y = s.hero.y - 14, v = g, gold = true, t = 0, life = 0.7 });
        }

        internal static void gainXp(Game s, double v)
        {
          s.xp += v;
          while (s.xp >= s.xpNext) {
            s.xp -= s.xpNext;
            s.level++;
            s.xpNext = CONFIG.xpForLevel(s.level);
            s.pendingLevels++;
            s.events.Add("levelup");
            if (s.scar > 0) scarHeal(s);   // «Шрамы»: a new level heals them
            if (pouchOn(s)) { s.pouchDrops++; s.pouchWarned = false; addFx(s, new Fx { type = "pouchlight", x = s.hero.x, y = s.hero.y, flip = s.hero.facing < 0, t = 0, life = 0.6 }); }   // «Тяжёлая сума»: emptied
            levelUpWave(s);
            if (hasOmen(s, "gleam")) gleam(s);
          }
        }

        // Зарница: each new level lights the sky round the hero: every foe in reach is struck (the wave has already pushed them;
        // they are hit where they stood), bolts run out to the nearest few, and the hero heals a little
        internal static void gleam(Game s)
        {
          var G = CONFIG.omen.gleam; var h = s.hero; var r = G.r * s.stats.area; var src = s.dmgSrc; var hit = new List<(double d, double x, double y)>();
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, h.x, h.y, r, e => {
            if (e.prop || e.sleep) return;   // lanterns and a sleeping mimic are left to the weapons
            var dx = e.x - h.x; var dy = e.y - h.y; var d = Or(Hypot(dx, dy), 1);
            hit.Add((d, e.x, e.y));
            damageEnemy(s, e, G.dmg, dx / d, dy / d, 0);
          });
          s.dmgSrc = src;
          StableSort(hit, (a, b) => Cmp(a.d - b.d));
          for (int i = 0; i < hit.Count && i < G.arcs; i++) addFx(s, new Fx { type = "zap", x = hit[i].x, y = hit[i].y, fromX = h.x, fromY = h.y - 6, t = 0, life = 0.32, seed = s.level * 131 + i * 17 });
          addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = r, c = "#bfe4ff", t = 0, life = 0.55 });
          h.hp = Min(h.maxHp, h.hp + G.heal);
          s.events.Add("gleam");
        }

        // a burst that shoves nearby enemies away, so a level-up is a breather, not a trap
        internal static void levelUpWave(Game s)
        {
          var h = s.hero; var R = CONFIG.levelUpWave.radius;
          if (T(s.latchN)) shakeTicks(s, false);   // Лесной клещ: the burst throws them off too
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.boss || e.sleep) continue;
            var dx = e.x - h.x; var dy = e.y - h.y; var d = Or(Hypot(dx, dy), 1);
            if (d > R) continue;
            var k = CONFIG.levelUpWave.push * (1 - d / R * 0.5);
            e.kbx += dx / d * k; e.kby += dy / d * k;
          }
          addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = R, c = "#ffd54a", t = 0, life = 0.5 });
          clearHazards(s, h.x, h.y, R);
        }

        // ---------- effects ----------

    }
}
