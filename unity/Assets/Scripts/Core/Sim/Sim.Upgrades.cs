// core.js lines 6716–7108: omens, level-up offers, chests, rerolls and banishes, evolutions, applying a card, the damage report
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
        // Место силы: now and then a golden circle lights up near the hero (ahead of him while he runs); while his feet are in
        // it, and `linger` s after he steps out (s.placeLeft), damage +might (recalcStats). It stands `life` s; the next comes
        // `every` s after the last one lit up
        internal static void placeStep(Game s, double dt)
        {
          var P = CONFIG.omen.place; var h = s.hero; double fy = h.y + CONFIG.bog.foot;
          if (s.place == null && s.t >= s.placeAt) {
            s.placeAt = s.t + P.every;
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 2 * P.spread : s.rng() * Math.PI * 2, d = P.dist[0] + s.rng() * (P.dist[1] - P.dist[0]);
            s.place = new Place { x = h.x + Cos(a) * d, y = fy + Sin(a) * d * P.flat, t = 0, seed = s.rng() };
            s.placeN++; s.events.Add("placeup");
          }
          var p = s.place;
          bool inside = false;
          if (p != null) {
            p.t += dt;
            if (p.t >= P.life) s.place = null;
            else { double qx = (h.x - p.x) / P.r, qy = (fy - p.y) / (P.r * P.flat); inside = qx * qx + qy * qy < 1; }
          }
          bool was = s.placeLeft > 0;
          if (inside) { s.placeTime += dt; s.placeLeft = P.linger; } else if (s.placeLeft > 0) s.placeLeft = Max(0, s.placeLeft - dt);
          if (s.placeLeft > 0) s.placeGold += dt;
          if (inside != s.placeIn) {
            s.placeIn = inside;
            if (inside) { s.placeEnter++; s.events.Add("placein"); addFx(s, new Fx { type = "placein", x = h.x, y = h.y, t = 0, life = 0.5 }); }
          }
          if (was != s.placeLeft > 0) { recalcStats(s); if (was) s.events.Add("placeout"); }   // the gold wears off `linger` s after he steps out
        }

        // Чёрная кошка: every `every` s a black cat runs across the screen between the hero and the nearest foe (CONFIG.omen.cat).
        // Her path crosses the line to that foe `gap` from the hero, clipped to the screen round him and `edge` beyond it. A foe
        // that steps within `w` of the part she has run, while she runs and `life` s after, stumbles and is jinxed (damageEnemy)
        internal static void catStep(Game s, double dt)
        {
          var K = CONFIG.omen.cat; var h = s.hero;
          if (s.cat == null && s.t >= s.catAt) {
            var list = nearestEnemies(s, 1); var t = list.Count > 0 ? list[0] : null;
            if (t == null) s.catAt = s.t + 1;   // nobody to cross: look again in a second
            else {
              s.catAt = s.t + K.every;
              double D = Hypot(t.x - h.x, t.y - h.y), a = Atan2(t.y - h.y, t.x - h.x), g = Max(K.near, Min(K.gap, D * 0.6));
              double nx = Cos(a), ny = Sin(a), side = s.rng() < 0.5 ? 1 : -1, ux = -ny * side, uy = nx * side;
              double cx = h.x + nx * g, cy = h.y + ny * g, W = s.view.w / 2 + K.edge, H = s.view.h / 2 + K.edge;
              double t0 = -1e9, t1 = 1e9;
              if (Math.Abs(ux) > 1e-9) { double a1 = (h.x - W - cx) / ux, a2 = (h.x + W - cx) / ux; t0 = Max(t0, Min(a1, a2)); t1 = Min(t1, Max(a1, a2)); }
              if (Math.Abs(uy) > 1e-9) { double a1 = (h.y - H - cy) / uy, a2 = (h.y + H - cy) / uy; t0 = Max(t0, Min(a1, a2)); t1 = Min(t1, Max(a1, a2)); }
              s.cat = new Cat { x = cx + ux * t0, y = cy + uy * t0, ux = ux, uy = uy, nx = nx, ny = ny, len = t1 - t0, d = 0, t = 0, n = 0, seed = s.rng() };
              s.catRuns++; s.events.Add("cat");
            }
          }
          var c = s.cat;
          if (c == null) return;
          if (c.d < c.len) c.d = Min(c.len, c.d + K.speed * dt);
          else if ((c.t += dt) >= K.life) { s.cat = null; return; }
          foreach (var e in s.enemies) {
            if (e.dead || e.boss || e.under || e.sleep || e.thrall != null || e.blink != null || e.catN == s.catRuns || e.state == "sky" || e.state == "hide" || e.state == "fly") continue;
            double rx = e.x - c.x, ry = e.y - c.y, along = rx * c.ux + ry * c.uy;
            if (along < 0 || along > c.d || Math.Abs(rx * c.nx + ry * c.ny) > K.w) continue;
            e.catN = s.catRuns; e.jinxT = K.jinx; e.dazeT = Max(Or(e.dazeT, 0), K.trip);
            c.n++; s.catTrips++;
            addFx(s, new Fx { type = "cattrip", x = e.x, y = e.y, t = 0, life = 0.45 });
            if (s.t - s.catSndT >= K.snd) { s.catSndT = s.t; s.events.Add("cattrip"); }
          }
        }

        // Иней: frost runs out from the hero's feet; every foe within `r` that walks the ground or flies low is slowed (a guardian
        // or the Lord only for a moment); a foe hidden in the grass, a vulture up in the sky and a lantern asleep are let be
        internal static void rimeBurst(Game s)
        {
          var R = CONFIG.omen.rime; var h = s.hero;
          s.rimeT = 0; s.rimes++;
          double n = 0;
          forEnemiesNear(s, h.x, h.y, R.r, e => {
            if (e.prop || e.sleep || e.state == "hide" || e.state == "sky") return;
            e.slowT = Max(Or(e.slowT, 0), e.boss ? R.boss : R.slow); e.slowBy = "ice"; n++;
          });
          s.rimeSlowed += n;
          addFx(s, new Fx { type = "rime", x = h.x, y = h.y, t = 0, life = 0.9, seed = s.rimes });
          s.events.Add("rime");
        }
        internal static void omenSystem(Game s, double dt)
        {
          var O = CONFIG.omen;
          var at = new List<double>();   // Звездочёт reads the first sign at 1:30
          if (O.at.Length > 0 && T(s.stats.omenEarly)) at.Add(O.early);
          at.AddRange(O.at);
          if (s.omenOffer == null && s.omenN < at.Count && s.t >= at[(int)s.omenN]) {
            s.omenN++;
            var pool = new List<string>(OMENS.Keys).FindAll(id => !s.omens.Contains(id));
            if (!s.finale && pool.Count > 0) {
              s.omenOffer = new List<string>();
              while (s.omenOffer.Count < O.offer + s.stats.omenPick && pool.Count > 0) s.omenOffer.Add(TakeAt(pool, (int)Floor(s.rng() * pool.Count)));
              s.events.Add("omen");
              addFx(s, new Fx { type = "flash", c = "170,130,255", t = 0, life = 0.7 });
            }
          }
          if (hasOmen(s, "poise") && !s.over) {   // Без царапины: one more step for every `every` s since the last wound
            var P = O.poise; var n = Min(P.cap, Floor((s.poiseT += dt) / P.every));
            if (n > s.poise) {
              s.poise = n; s.poiseBest = Max(s.poiseBest, n); recalcStats(s);
              addFx(s, new Fx { type = "poiseup", n = n, full = n >= P.cap, t = 0, life = n >= P.cap ? 0.8 : 0.45 });
              s.events.Add(n >= P.cap ? "poisefull" : "poiseup");
            }
          }
          if (hasOmen(s, "thick") && !s.over) {   // В гуще: every `every` s count the foes within `r` (a foe hidden in the grass,
            var Tr = O.thick; var h = s.hero;     // a vulture up in the sky and a lantern not yet awake don't count); each one is +`step` damage
            s.thickSum += s.thick * dt; s.thickHeld += dt;
            if ((s.thickT -= dt) <= 0) {
              s.thickT = Tr.every;
              double n = 0;
              forEnemiesNear(s, h.x, h.y, Tr.r, e => { if (!e.prop && !e.sleep && e.state != "hide" && e.state != "sky" && ++n >= Tr.cap) return false; return true; });
              if (n != s.thick) {
                var was = s.thick;
                s.thick = n; s.thickBest = Max(s.thickBest, n); recalcStats(s);
                if (n >= Tr.cap && was < Tr.cap && s.t - s.thickFullAt >= Tr.cue) {   // packed in all round: a roar, at most once in `cue` s
                  s.thickFullAt = s.t; s.thickFulls++; s.events.Add("thickfull");
                  addFx(s, new Fx { type = "thickfull", t = 0, life = 0.6 });
                }
              }
            }
          }
          if (hasOmen(s, "rime") && !s.over && (s.rimeT += dt) >= (T(s.rimes) ? O.rime.every : O.rime.first)) rimeBurst(s);
          if (hasOmen(s, "year") && !s.over) yearTurn(s, dt);   // Колесо года
          if (hasOmen(s, "rush") && !s.over) {   // Разбег: a step for every `every` s run without a stop; a stop past `grace` s loses them all
            var R = O.rush; var h = s.hero;
            if (s.stillT > R.grace && !(s.t < Or(s.rushHoldTo, 0))) { s.rushT = 0; if (T(s.rush)) rushDrop(s); }   // (rushHoldTo: main.js, after a panel)
            else if (s.stillT == 0 && !(h.snareT > 0) && !(h.pullT > 0)) {   // a breath's pause, or held by roots or a hook line: he keeps what he has
              var n = Min(R.cap, Floor((s.rushT += dt) / R.every));
              if (n > s.rush) {
                s.rush = n; s.rushBest = Max(s.rushBest, n); recalcStats(s);
                if (n >= R.cap) { s.rushFulls++; s.events.Add("rushfull"); addFx(s, new Fx { type = "rushfull", x = h.x, y = h.y, dx = h.moving ? h.dirX : h.facing, dy = h.moving ? h.dirY : 0, t = 0, life = 0.6 }); }
                else s.events.Add("rushup");
              }
            }
            s.rushSum += s.rush * dt; s.rushHeld += dt;
          }
          if (hasOmen(s, "umbra") && !s.over) umbraStep(s);
          if (hasOmen(s, "place") && !s.over) placeStep(s, dt);
          if (s.debt != null && !s.over && s.t - s.debt.t0 >= O.debt.t) debtPay(s, false);   // Отсрочка: the debt falls due
          if (hasOmen(s, "cat") && !s.over) catStep(s, dt);
          if (s.zodiac != null && !s.over) zodiacStep(s);   // Созвездие
          if (hasOmen(s, "fork") && !s.over) forkStep(s, dt);   // Распутье
          if (s.comet != null && !s.over) cometStep(s, dt);   // Хвостатая звезда
          if (s.iris != null && !s.over) irisStep(s, dt);   // Радуга
          if (s.china != null && !s.over) chinaStep(s, dt);   // Посуда к счастью
          if (s.crane != null && !s.over) craneStep(s, dt);   // Журавлиный клин
          if (s.rub != null && !s.over) insideStep(s, dt);   // Рубаха наизнанку
          if (s.daisy != null && !s.over) daisyStep(s, dt);   // Любит, не любит
          if (s.slumber != null && !s.over) slumberStep(s, dt);   // Летал во сне
          if (s.eagle != null && !s.over) eagleStep(s, dt);   // Орёл или решка
          if (s.guest != null && !s.over) guestStep(s, dt);   // Упала вилка
          if (s.rooster != null && !s.over) roosterStep(s, dt);   // Третьи петухи
          if (s.sneeze != null && !s.over) sneezeStep(s, dt);   // Чих к правде
          if (s.depart != null && !s.over) departStep(s, dt);   // Присядем на дорожку
          if (s.salt != null && !s.over) saltStep(s, dt);   // Просыпанная соль
          if (hasOmen(s, "storm") && (s.stormT -= dt) <= 0) {   // Гроза: the toughest foe on the screen, a boss above all
            var h = s.hero;
            Foe best = null;
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && !e.under && !e.sleep && !e.prop && Abs(e.x - h.x) < s.view.w / 2 && Abs(e.y - h.y) < s.view.h / 2 && (!T(best) || e.hp > best.hp)) best = e; }
            if (!T(best)) { s.stormT = 0.5; return; }
            s.stormT = O.storm.every;
            var src = s.dmgSrc; var x = best.x; var y = best.y;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            addFx(s, new Fx { type = "zap", x = x, y = y, t = 0, life = 0.3, seed = Floor(s.rng() * 1e6), omen = true });
            forEnemiesNear(s, x, y, O.storm.r, e => damageEnemy(s, e, O.storm.dmg, 0, 0, 0));
            s.dmgSrc = src;
            s.events.Add("zap");
          }
        }
        // Тень-спутница: where the hero was `lag` s ago (his way kept as [t, x, y, facing left, moving] since the omen came),
        // between the two marks around that moment; at first, before he has been anywhere that long, where the way begins
        internal static UmbraPt umbraAt(Game s)
        {
          var P = s.umbraPath; var t = s.t - CONFIG.omen.umbra.lag;
          if (P.Count == 0) return null;
          int i = 0;
          while (i < P.Count - 1 && P[i + 1].t <= t) i++;
          var a = P[i]; var b = i + 1 < P.Count ? P[i + 1] : a; var k = b.t > a.t ? Max(0, Min(1, (t - a.t) / (b.t - a.t))) : 0;
          return new UmbraPt { x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, flip = a.flip, moving = a.moving };
        }
        // the shadow walks on: a foe it touches is struck (not a weapon's blow: it stays out of the damage report)
        internal static void umbraStep(Game s)
        {
          var U = CONFIG.omen.umbra; var h = s.hero; var P = s.umbraPath;
          P.Add(new UmbraPt { t = s.t, x = h.x, y = h.y, flip = h.facing < 0, moving = h.moving });
          while (P.Count > 2 && P[1].t <= s.t - U.lag) P.RemoveAt(0);
          var sh = umbraAt(s); var src = s.dmgSrc;
          s.dmgSrc = null;
          forEnemiesNear(s, sh.x, sh.y, U.r + 12, e => {
            if (e.dead || e.prop || e.sleep || e.under || (Or(e.umbraAt, 0)) > s.t || Hypot(e.x - sh.x, e.y - sh.y) >= U.r + e.r) return;
            e.umbraAt = s.t + U.every;
            var hp0 = e.hp;
            damageEnemy(s, e, U.dmg * enemyHpMul(s) * (e.boss ? U.boss : 1), 0, 0, 0);   // (damageEnemy adds the might)
            s.umbraHits++; s.umbraDmg += Max(0, hp0 - Max(0, e.hp)); if (e.dead) s.umbraKills++;
            addFx(s, new Fx { type = "umbrahit", x = e.x, y = e.y, flip = e.x < sh.x, t = 0, life = 0.3 });
            if (s.t - s.umbraCue >= 0.15) { s.umbraCue = s.t; s.events.Add("umbrahit"); }
          });
          s.dmgSrc = src;
        }
        // a wound: the steps fall away (they scatter off the ring at his feet) and the count starts again from nothing
        // Разбег: the hero stood still too long: the steps are gone (a gust of dust at his feet when it was worth noticing)
        internal static void rushDrop(Game s)
        {
          var h = s.hero; var n = s.rush;
          s.rush = 0; s.rushDrops++; recalcStats(s);
          if (n >= CONFIG.omen.rush.cue) { addFx(s, new Fx { type = "rushdrop", x = h.x, y = h.y, n = n, t = 0, life = 0.5 }); s.events.Add("rushdrop"); }
        }
        internal static void poiseBreak(Game s)
        {
          var n = s.poise; var h = s.hero;
          s.poiseT = 0;
          if (!T(n)) return;
          s.poise = 0; s.poiseBreaks++; recalcStats(s);
          addFx(s, new Fx { type = "poisebreak", x = h.x, y = h.y, n = n, t = 0, life = 0.55, seed = Floor(s.t * 977) % 1000 });
          s.events.Add("poisebreak");
        }
        internal static void omenKill(Game s, Foe e)
        {
          var O = CONFIG.omen;
          if (s.debt != null) debtKill(s);   // Отсрочка
          if (s.zodiac != null && !e.prop) zodiacStar(s, e);   // Созвездие
          if (s.comet != null && !e.prop) cometKill(s, e);   // Хвостатая звезда
          if (e.snzT > 0 && s.sneeze != null) s.sneeze.q.Add(new SneezeLate { x = e.x, y = e.y, r = e.r, a = e.snzA, g = e.snzG, k = e.boss ? 2 : e.elite ? 1 : 0 });   // Чих к правде: it sneezes all the same
          if (hasOmen(s, "wrath") && s.kills % O.wrath.per == 0 && s.kills / O.wrath.per * O.wrath.step <= O.wrath.cap + 1e-9) recalcStats(s);
          if (hasOmen(s, "reap") && ++s.omenKills % O.reap.every == 0) {   // Жатва: this one bursts
            var src = s.dmgSrc;
            s.dmgSrc = null;
            forEnemiesNear(s, e.x, e.y, O.reap.r * s.stats.area, o => {
              if (o == e) return;
              var d = Or(Hypot(o.x - e.x, o.y - e.y), 1);
              damageEnemy(s, o, O.reap.dmg, (o.x - e.x) / d, (o.y - e.y) / d, 60);
            });
            s.dmgSrc = src;
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = O.reap.r * s.stats.area, c = "#c99cff", t = 0, life = 0.45 });
            s.events.Add("reap");
          }
        }
        // Созвездие (CONFIG.omen.zodiac): `s.zodiac.stars` {x, y, t born}, `next` when a kill may light the next one, `shut` when the
        // full figure flares (0: not full yet)
        internal static void zodiacStar(Game s, Foe e)
        {
          var Z = CONFIG.omen.zodiac; var z = s.zodiac; var h = s.hero;
          if (T(z.shut) || s.t < z.next || Hypot(e.x - h.x, e.y - h.y) > Z.reach) return;
          foreach (var p in z.stars) if (Hypot(p.x - e.x, p.y - e.y) < Z.gap) return;
          z.stars.Add(new ZodStar { x = e.x, y = e.y, t = s.t }); z.next = s.t + Z.every; s.zodStars++;
          int n = z.stars.Count;
          if (n >= Z.n) z.shut = s.t + Z.close;
          s.events.Add(n >= Z.n ? "zodshut" : "zodstar" + n);
        }
        // the hull of the stars, going round one way (Andrew's chain)
        internal static List<FurrowPt> zodiacHull(List<ZodStar> P)
        {
          var Q = P.ConvertAll(p => new FurrowPt { x = p.x, y = p.y });
          Q.Sort((a, b) => a.x != b.x ? a.x.CompareTo(b.x) : a.y.CompareTo(b.y));
          double side(FurrowPt a, FurrowPt b, FurrowPt c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
          List<FurrowPt> half(List<FurrowPt> L)
          {
            var H = new List<FurrowPt>();
            foreach (var p in L) { while (H.Count > 1 && side(H[H.Count - 2], H[H.Count - 1], p) <= 0) H.RemoveAt(H.Count - 1); H.Add(p); }
            H.RemoveAt(H.Count - 1); return H;
          }
          var lo = half(Q); Q.Reverse(); lo.AddRange(half(Q));
          return lo;
        }
        // is (x, y) inside the hull, or no further than `pad` from its edge
        internal static bool inZodiac(List<FurrowPt> H, double x, double y, double pad)
        {
          bool inside = true; double near = 1e9;
          for (int i = 0; i < H.Count; i++) {
            var a = H[i]; var b = H[(i + 1) % H.Count]; double dx = b.x - a.x, dy = b.y - a.y, l = Or(dx * dx + dy * dy, 1);
            if (dx * (y - a.y) - dy * (x - a.x) < 0) inside = false;
            double k = Max(0, Min(1, ((x - a.x) * dx + (y - a.y) * dy) / l));
            near = Min(near, Hypot(x - a.x - dx * k, y - a.y - dy * k));
          }
          return inside || near <= pad;
        }
        internal static void zodiacStep(Game s)
        {
          var Z = CONFIG.omen.zodiac; var z = s.zodiac;
          if (!T(z.shut)) { while (z.stars.Count > 0 && s.t - z.stars[0].t >= Z.life) z.stars.RemoveAt(0); return; }
          if (s.t < z.shut) return;
          var H = zodiacHull(z.stars); var hit = new List<Foe>();
          double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          foreach (var p in H) { x0 = Min(x0, p.x); x1 = Max(x1, p.x); y0 = Min(y0, p.y); y1 = Max(y1, p.y); }
          double cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          forEnemiesNear(s, cx, cy, Hypot(x1 - x0, y1 - y0) / 2 + Z.pad + 16, e => {
            if (e.dead || e.prop || e.sleep || e.under || e.riseT > 0 || e.state == "hide" || e.state == "sky") return;
            if (inZodiac(H, e.x, e.y, Z.pad + e.r)) hit.Add(e);
          });
          var src = s.dmgSrc; double dmg = Z.dmg * enemyHpMul(s); int m = s.fx.Count, every = (int)Ceil(hit.Count / 8.0), nums = 0;
          double kills = 0;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in hit) {
            if (e.dead) continue;
            double hp0 = e.hp, d = Or(Hypot(e.x - cx, e.y - cy), 1);
            damageEnemy(s, e, dmg * (e.boss ? Z.boss : e.elite ? Z.elite : 1), (e.x - cx) / d, (e.y - cy) / d, 0);
            s.zodDmg += Max(0, hp0 - Max(0, e.hp)); if (e.dead) kills++;
          }
          s.dmgSrc = src;
          if (every > 1) { var keep = new List<Fx>(); for (int i = 0; i < s.fx.Count; i++) if (i < m || s.fx[i].type != "num" || nums++ % every == 0) keep.Add(s.fx[i]); s.fx = keep; }   // eight numbers are enough to read
          foreach (var g in s.gems) if (!g.mag && inZodiac(H, g.x, g.y, Z.pad)) { g.mag = true; g.age = 0; s.zodGems++; }
          s.zodN++; s.zodHits += hit.Count; s.zodKills += kills; s.zodBest = Max(s.zodBest, hit.Count);
          addFx(s, new Fx { type = "zodiac", x = cx, y = cy, pts = H.ConvertAll(p => new FurrowPt { x = p.x, y = p.y }), n = hit.Count, t = 0, life = 0.9 });
          s.events.Add(hit.Count >= 12 ? "zodflarebig" : "zodflare");
          z.stars = new List<ZodStar>(); z.shut = 0; z.next = s.t + Z.every;
        }
        // Россыпь: each crystal lying `ripe` s (not drawn by the magnet, not spent) flares under the first foe to step on it:
        // every foe within `r` (× area) takes `dmg`; the crystal stays, spent (one that grows by a merge starts to ripen anew)
        internal static void strewStep(Game s)
        {
          var W = CONFIG.omen.strew;
          for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g];
            if (g.mag || g.spent || s.t - g.born < W.ripe) continue;
            var foe = false;
            forEnemiesNear(s, g.x, g.y, W.trip, e => { if (e.prop || e.sleep) return true; foe = true; return false; });
            if (!foe) continue;
            g.spent = true; s.strewN++;
            var src = s.dmgSrc; var R = W.r * s.stats.area; var k0 = s.kills;
            s.dmgSrc = null;
            forEnemiesNear(s, g.x, g.y, R, o => {
              var d = Or(Hypot(o.x - g.x, o.y - g.y), 1);
              if (!o.prop) s.strewFoes++;
              damageEnemy(s, o, W.dmg, (o.x - g.x) / d, (o.y - g.y) / d, W.kb);
            });
            s.dmgSrc = src; s.strewKills += s.kills - k0;
            addFx(s, new Fx { type = "strew", x = g.x, y = g.y, r = R, c = g.v >= 10 ? "255,110,94" : g.v >= 3 ? "138,240,108" : "147,210,255", t = 0, life = 0.45 });
            s.events.Add("strew");
          }
        }
        // Охотничий азарт: a felled elite is a trophy; the first `cap` of them each add `step` damage to the end of the run.
        // The trophy flies from where the elite fell to the hero
        internal static void huntTrophy(Game s, Foe e)
        {
          var H = CONFIG.omen.hunt;
          s.trophies++;
          if (s.trophies <= H.cap) recalcStats(s);
          addFx(s, new Fx { type = "trophy", x = e.x, y = e.y - e.r, n = s.trophies, full = s.trophies >= H.cap, t = 0, life = H.fly + 0.5 });
          s.events.Add(s.trophies <= H.cap ? "trophy" : "trophyfull");
        }
        // Колесо года: the seasons turn every `span` s from the moment the omen was taken; a new one shows in a burst round
        // the hero and a banner, and its gift goes into the stats (recalcStats)
        internal static void yearTurn(Game s, double dt)
        {
          var Y = CONFIG.omen.year;
          s.yearT += dt;
          var n = Floor(s.yearT / Y.span) % 4;
          if (s.yearSeason == 0) s.yearSpring += Min(Y.regen * dt, Max(0, s.hero.maxHp - s.hero.hp));   // what spring could still mend
          if (n == s.yearSeason) return;
          s.yearSeason = n; s.yearTurns++;
          recalcStats(s);
          s.events.Add("yearturn");
          addFx(s, new Fx { type = "yearturn", x = s.hero.x, y = s.hero.y, n = n, t = 0, life = 0.8 });
        }
        public static bool takeOmen(Game s, int i)
        {
          var id = s.omenOffer != null && i >= 0 && i < s.omenOffer.Count ? s.omenOffer[i] : null;
          if (!T(id)) return false;
          s.omens.Add(id); s.omenOffer = null; s.buildVersion++;
          if (id == "storm") s.stormT = 1;
          if (id == "place") s.placeAt = s.t + CONFIG.omen.place.first;   // Место силы: the first circle soon after
          if (id == "inside") s.rub = new Shirt { st = "rest", t = 0, at = s.t + CONFIG.omen.inside.first, id = 0, n = 0, h = 0, sl = -9, pt = -9, wt = -9, w = 0, snd = -9 };   // Рубаха наизнанку
          if (id == "daisy") s.daisy = new Daisy { st = "rest", t = 0, at = s.t + CONFIG.omen.daisy.first, id = 0, N = 0, n = 0, go = 0, still = 0, x = s.hero.x, y = s.hero.y, w = -1, wt = -9, q = 1, own = false, got = 0, S = new List<DsyDrop>(), sid = 0, Q = new List<DsyCatch>() };   // Любит, не любит
          if (id == "slumber") s.slumber = new Slumber { st = "rest", t = 0, at = s.t + CONFIG.omen.slumber.first, id = 0, x = 0, y = 0, ux = 0, uy = 0, v = 0, ix = 0, iy = 0, dash = false, px = new List<double>(), py = new List<double>(), on = 0, ct = 0, bx = 0, by = 0, gi = 0, gx = 0, gy = 0, dir = 1, feet = 0, n = 0 };   // Летал во сне
          if (id == "eagle") s.eagle = new Eagle { st = "rest", t = 0, at = s.t + CONFIG.omen.eagle.first, id = 0, x = 0, y = 0, s0 = 0, last = -1, row = 0, big = false, f = 1, n = 0, left = 0, u = 0, px = 0, py = 0, to = 0, tx = 0, ty = 0, hit = false, bx = 0, by = 0, bz = 0, ba = 0, ux = 1, uy = 0, cx = 0, cy = 0, r = 0, in_ = false };   // Орёл или решка
          if (id == "guest") s.guest = new Guest { st = "rest", t = 0, at = s.t + CONFIG.omen.guest.first, id = 0, i = 0, n = 0, x = 0, y = 0, a = 0, still = 0, hits = 0, dir = 1, by = 0, hx = 0, x0 = 0, x1 = 0, swept = 0, cake = null };   // Упала вилка
          if (id == "rooster") s.rooster = new Rooster { st = "rest", t = 0, at = s.t + CONFIG.omen.rooster.first, id = 0, ux = 1, uy = 0, n = 0, p = 0, to = 0, p0 = 0, up = 0, on = false, held = 0, hits = 0 };   // Третьи петухи
          if (id == "crane") s.crane = new Crane { st = "rest", t = 0, at = s.t + CONFIG.omen.crane.first, id = 0, x = 0, y = 0, ux = 1, uy = 0, run = 0, a = 0, dir = 1, n = 0, birds = new List<CraneBird>() };   // Журавлиный клин
          if (id == "sneeze") s.sneeze = new Sneeze { st = "rest", t = 0, at = s.t + CONFIG.omen.sneeze.first, id = 0, ux = 1, uy = 0, n = 0, got = 0, live = 0, q = new List<SneezeLate>() };   // Чих к правде
          if (id == "depart") s.depart = new Depart { st = "rest", t = 0, at = s.t + CONFIG.omen.depart.first, id = 0, x = 0, y = 0, sat = 0, best = 0, n = 0, wx = new List<double>(), wy = new List<double>(), posts = new List<DepPost>() };   // Присядем на дорожку
          if (id == "china") s.china = new China { at = s.t + CONFIG.omen.china.first, id = 0, n = 0, more = 0, row = 0, last = -9, ring = 0, slip = 0, q = new List<ChinaDue>() };   // Посуда к счастью
          if (id == "iris") s.iris = new Iris { st = "rest", t = 0, at = s.t + CONFIG.omen.iris.first, id = 0, ax = 0, ay = 0, bx = 0, by = 0, n = 0, @out = 0, gulp = 0, side = 0, passed = false };   // Радуга
          if (id == "salt") s.salt = new Salt { st = "rest", t = 0, at = s.t + CONFIG.omen.salt.first, x = 0, y = 0, x0 = 0, y0 = 0, to = 0 };   // Просыпанная соль
          if (id == "comet") cometRise(s);   // Хвостатая звезда
          if (id == "zodiac") s.zodiac = new Zodiac { stars = new List<ZodStar>(), next = s.t + CONFIG.omen.zodiac.first, shut = 0 };   // Созвездие
          if (id == "fork") s.forkAt = s.t + CONFIG.omen.fork.first;   // Распутье: the first stone soon after
          if (id == "cat") s.catAt = s.t + CONFIG.omen.cat.first;   // Чёрная кошка: the first cat soon after
          if (id == "year") { s.yearT = 0; s.yearSeason = 0; s.yearTurns++; s.events.Add("yearturn"); addFx(s, new Fx { type = "yearturn", x = s.hero.x, y = s.hero.y, n = 0, t = 0, life = 0.8 }); }   // Колесо года: spring first
          if (id == "lamps") s.propT = Min(s.propT, CONFIG.omen.lamps.first);   // Свет фонарей: the first lantern soon after
          if (id == "hunt") s.nextElite = s.t + Max(0, s.nextElite - s.t) * CONFIG.omen.hunt.every;   // the next elite comes sooner too
          recalcStats(s);
          s.events.Add("omenTaken");
          return true;
        }

        // ---------- level-up choices ----------

        // `avoid`: ids to keep out while the pool has enough else (a reroll shows new cards); `strict` keeps them out always.
        public static List<Choice> getUpgradeChoices(Game s, double n = 3, HashSet<string> avoid = null, bool strict = false)
        {
          var pool = new List<Choice>(); var kit = s.kitTurn;   // Походный мешок: new items only
          var banned = new HashSet<string>(s.banned ?? new List<string>());
          var owned = new HashSet<string>();
          for (var (l_w, i_w) = (armsOf(s), 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; owned.Add(w.id); var f = WEAPONS[w.id].from; if (f != null) owned.Add(f); }
          if (!kit) for (var (l_w, i_w) = (armsOf(s), 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (w.level < WEAPONS[w.id].max && !banned.Contains(w.id)) pool.Add(new Choice { kind = "weapon", id = w.id, level = w.level + 1, weight = 10 }); }
          if (!kit && armsOf(s).Count < chMod(s, "weapons", CONFIG.maxWeapons, Min))   // «Аскет»: one weapon only
            foreach (var id in WEAPONS.Keys) if (!owned.Contains(id) && !WEAPONS[id].evolved && !banned.Contains(id)) pool.Add(new Choice { kind = "weapon", id = id, level = 1, weight = 8 });
          double pCount = 0;   // `free` items take no slot
          foreach (var id in s.passives.Keys) if (!PASSIVES[id].free) pCount++;
          foreach (var id in PASSIVES.Keys) {
            var P = PASSIVES[id]; var lvl = Or(s.passives[id], 0);
            if (lvl >= P.max || banned.Contains(id) || (kit && T(lvl))) continue;
            if (lvl == 0 && !P.free && pCount >= CONFIG.maxPassives + chMod(s, "passives", 0, (x, v) => x + v)) continue;   // …and a fifth item
            if (lvl == 0 && P.with != null && !Array.Exists(P.with, w => owned.Contains(w))) continue;   // companion item: only beside its weapon(s)
            if (lvl == 0 && Or(s.dashes, 0) < Or(P.dashes, 0)) continue;   // a dash item only for one who dashes
            if (lvl == 0 && s.rerollsUsed + s.banishesUsed < Or(P.tweaks, 0)) continue;   // the clover only for one who weighs his cards
            pool.Add(new Choice { kind = "passive", id = id, level = lvl + 1, weight = T(lvl) ? 8 : 6 });
          }
          var dry = pool.Count == 0;   // no weapon or item can grow any more
          var @out = new List<Choice>();
          void draw(List<Choice> list, double lim)
          {
            while (@out.Count < lim && list.Count > 0) {
              double total = 0; for (var (l_c, i_c) = (list, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; total += c.weight; }
              var r = s.rng() * total; int i = 0;
              for (; i < list.Count; i++) if ((r -= list[i].weight) <= 0) break;
              @out.Add(TakeAt(list, Math.Min(i, list.Count - 1)));
            }
          }
          if (avoid != null) {
            draw(pool.FindAll(c => !avoid.Contains(c.id)), n);
            if (!strict) draw(pool.FindAll(c => avoid.Contains(c.id)), n);
          } else draw(pool, n);
          // Сверх предела: boons fill the cards the items leave empty; with no item left the bread keeps the last place
          if (@out.Count < n && !(kit && @out.Count > 0)) {
            var boons = boonPool(s); var lim = n - (dry && !strict ? 1 : 0);
            if (avoid != null) {
              draw(boons.FindAll(c => !avoid.Contains(c.id)), lim);
              if (!strict) draw(boons.FindAll(c => avoid.Contains(c.id)), lim);
            } else draw(boons, lim);
            if (dry && !strict) @out.Add(new Choice { kind = "heal" });
          }
          if (@out.Count == 0 && !strict) @out.Add(new Choice { kind = "heal" });
          return @out;
        }

        internal static List<Choice> boonPool(Game s)
        {
          var @out = new List<Choice>(); var banned = new HashSet<string>(s.banned ?? new List<string>());
          foreach (var id in BOONS.Keys) {
            var lv = Or(s.boons[id], 0);
            if (!banned.Contains(id) && lv < Or(BOONS[id].max, double.PositiveInfinity)) @out.Add(new Choice { kind = "boon", id = id, level = lv + 1, weight = 1 });
          }
          return @out;
        }

        // Evolutions available right now: a maxed weapon whose partner passive is owned
        public static List<Choice> getEvolutions(Game s)
        {
          var @out = new List<Choice>();
          for (var (l_w, i_w) = (armsOf(s), 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            if (w.level < WEAPONS[w.id].max) continue;
            foreach (var id in WEAPONS_EVOLVED.Keys) {
              var ev = WEAPONS_EVOLVED[id];
              if (ev.from == w.id && T(s.passives[ev.needs])) @out.Add(new Choice { kind = "evolve", id = id, from = w.id });
            }
          }
          return @out;
        }

        // A chest evolves a weapon when it can, otherwise it offers normal upgrades
        internal static List<Choice> getChestChoices(Game s, double n = 3)
        {
          var ev = getEvolutions(s);
          return ev.Count > 0 ? ev : getUpgradeChoices(s, n);
        }
        // Четырёхлистник: how many cards this choice deals (the rng is only asked when the hero has the clover)
        internal static double offerSize(Game s) => s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3;

        // ---------- the cards on screen: Переброс and Изгнание ----------
        // The cards of a level-up or chest stay in s.offer until one is taken, so a reload shows the same ones.
        public static bool isChestTurn(Game s) => s.pendingChests > 0 && s.pendingLevels == 0;
        // what the chest now being opened is: 'big' (a guardian's, its first reward), 'more' (the same chest's next one, no
        // scene) or 'plain'. s.chestQ holds one entry per pending chest reward; whatever took chests off without it is trimmed
        public static string chestTurn(Game s)
        {
          if (s.chestQ == null) s.chestQ = new List<string>();
          if (s.chestQ.Count > s.pendingChests) s.chestQ.RemoveRange(0, s.chestQ.Count - (int)s.pendingChests);
          return s.chestQ.Count == s.pendingChests ? Or(s.chestQ.Count > 0 ? s.chestQ[0] : null, "plain") : "plain";
        }
        public static List<Choice> currentOffer(Game s)
        {
          if (s.offer == null) {
            var n = offerSize(s); s.offer = isChestTurn(s) ? getChestChoices(s, n) : getUpgradeChoices(s, n);
            s.fatePick = fateOn(s) ? fateDraw(s, s.offer) : double.NaN;
          }
          return s.offer;
        }
        // «Жребий»: which of the cards the run gets, drawn as they are dealt (so a reload shows the same): an evolution if one
        // is there, else any of them alike
        public static bool fateOn(Game s) => chMod(s, "fate", 0, Max) > 0;
        internal static double fateDraw(Game s, List<Choice> offer)
        {
          var ev = offer.FindIndex(c => c.kind == "evolve");
          return ev >= 0 ? ev : Min(offer.Count - 1, Floor(s.rng() * offer.Count));
        }
        public static double rerollsLeft(Game s) => Max(0, s.stats.rerolls - s.rerollsUsed);
        public static double banishesLeft(Game s) => Max(0, s.stats.banishes - s.banishesUsed);
        // evolutions and the last-resort heal can't be rerolled or banished (the bread beside boons can't be banished either)
        public static bool offerTweakable(Game s) => !fateOn(s) && s.offer != null && s.offer.Exists(c => c.kind != "heal") && s.offer.TrueForAll(c => c.kind == "weapon" || c.kind == "passive" || c.kind == "boon" || c.kind == "heal");
        // Сверх предела, late on: when the cards hold nothing but a handful of coins and the bread, there is nothing to weigh.
        // The run takes the bread if the hero has lost most of what it gives back, else the coins, and goes on without a pause.
        // Returns the card to take, or -1 when the choice is a real one
        public static int plainOffer(Game s)
        {
          var o = currentOffer(s);
          if (o.Count == 0 || !o.TrueForAll(c => c.kind == "heal" || (c.kind == "boon" && T(BOONS[c.id].gold)))) return -1;
          int hi = o.FindIndex(c => c.kind == "heal"), gi = o.FindIndex(c => c.kind == "boon");
          if (hi < 0 || gi < 0) return Math.Max(hi, gi);
          return s.hero.maxHp - s.hero.hp >= HEAL_OPTION.heal * 0.75 ? hi : gi;
        }
        public static bool takeOffer(Game s, int i)
        {
          var o = currentOffer(s); var c = i >= 0 && i < o.Count ? o[i] : null;
          if (c == null) return false;
          applyUpgrade(s, c);
          s.offer = null; s.fatePick = double.NaN; s.kitTurn = false;
          if (fateOn(s)) s.fated++;
          if (s.pendingLevels > 0) s.pendingLevels--; else if (s.pendingChests > 0) { chestTurn(s); s.pendingChests--; if (s.chestQ.Count > 0) s.chestQ.RemoveAt(0); }
          return true;
        }
        // a fresh set of cards, other than the ones just shown while the pool allows it
        public static bool rerollOffer(Game s)
        {
          if (!offerTweakable(s) || rerollsLeft(s) <= 0) return false;
          s.rerollsUsed++;
          s.offer = getUpgradeChoices(s, s.offer.Count, new HashSet<string>(s.offer.ConvertAll(c => c.id)));
          return true;
        }
        // the card's item never comes again this run; a new card takes its place if the pool has one
        public static bool banishOffer(Game s, int i)
        {
          var c = s.offer != null && i >= 0 && i < s.offer.Count ? s.offer[i] : null;
          if (c == null || c.kind == "heal" || !offerTweakable(s) || banishesLeft(s) <= 0) return false;
          s.banishesUsed++;
          s.banned.Add(c.id);
          var picks = getUpgradeChoices(s, 1, new HashSet<string>(s.offer.ConvertAll(o => o.id)), true);
          if (picks.Count > 0) s.offer[i] = picks[0]; else s.offer.RemoveAt(i);
          if (s.offer.Count == 0) s.offer.Add(new Choice { kind = "heal" });
          return true;
        }

        public static WeaponDef evolutionOf(string weaponId)
        {
          foreach (var id in WEAPONS_EVOLVED.Keys) if (WEAPONS_EVOLVED[id].from == weaponId) return WEAPONS_EVOLVED[id];
          return null;
        }

        // what a card says: its name, icon, the badge over it, the text and a hint under it
        public static ChoiceView describeChoice(Choice c, Game s)
        {
          if (c.kind == "heal") return new ChoiceView { name = HEAL_OPTION.name, icon = HEAL_OPTION.icon, badge = "", text = HEAL_OPTION.text };
          if (c.kind == "boon") {
            var b = BOONS[c.id]; var had = s != null ? Or(s.boons[c.id], 0) : 0;
            return new ChoiceView { name = b.name, icon = b.icon, badge = "Дар", text = b.text, hint = T(had) ? "Взято: " + JsNum.ToString(had) + (T(b.max) ? " из " + JsNum.ToString(b.max) : "") : "" };
          }
          if (c.kind == "evolve") {
            var d = WEAPONS[c.id];
            return new ChoiceView { name = d.name, icon = d.icon, badge = "Эволюция", text = d.desc };
          }
          string name, icon, text, hint = "";
          if (c.kind == "weapon") {
            var def = WEAPONS[c.id]; name = def.name; icon = def.icon;
            text = c.level == 1 ? def.desc : def.levels[(int)c.level - 2].text;
            var ev = evolutionOf(c.id);
            if (ev != null) hint = "Эволюция: максимум + «" + PASSIVES[ev.needs].name + "»";
          } else {
            var def = PASSIVES[c.id]; name = def.name; icon = def.icon;
            text = def.text;
            if (s != null) for (var (l_w, i_w) = (armsOf(s), 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
              var ev = evolutionOf(w.id);
              if (ev != null && ev.needs == c.id) { hint = "Ключ к эволюции «" + WEAPONS[w.id].name + "»"; break; }
            }
          }
          return new ChoiceView { name = name, icon = icon, badge = c.level == 1 ? "Новое" : "Ур. " + JsNum.ToString(c.level), text = text, hint = hint };
        }

        public static void applyUpgrade(Game s, Choice c)
        {
          var h = s.hero;
          if (c.kind == "heal") {
            var hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + HEAL_OPTION.heal);
            if (h.hp > hp0) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
            return;
          }
          if (c.kind == "boon") {
            var b = BOONS[c.id];
            s.boons[c.id] = Or(s.boons[c.id], 0) + 1;
            s.buildVersion++;
            if (T(b.gold)) addGold(s, b.gold);
            if (T(b.stat)) recalcStats(s);
            if (b.stat == "maxHp") h.hp = Min(h.maxHp, h.hp + b.per);
            s.events.Add("boon");
            return;
          }
          if (c.kind == "evolve") {
            var w = armsOf(s).Find(x => x.id == c.from);
            if (w != null) { w.id = c.id; w.level = 1; restat(s, w); w.cd = 0.2; w.blades = new List<WeaponBlade>(); s.buildVersion++; }
            s.evolutions++;
            s.events.Add("evolve"); markRun(s, "evo", c.id);
            return;
          }
          if (c.kind == "weapon") {
            var w = armsOf(s).Find(x => x.id == c.id);
            if (w == null) addWeapon(s, c.id);
            else { w.level = c.level; restat(s, w); s.buildVersion++; }
          } else {
            s.passives[c.id] = c.level;
            s.buildVersion++;
            recalcStats(s);
            if (c.id == "heart") h.hp = Min(h.maxHp, h.hp + 20);
            if (PASSIVES[c.id].stat == "amount") for (var (l_w, i_w) = (armsOf(s), 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; restat(s, w); w.blades = new List<WeaponBlade>(); }
          }
        }

        // Damage per weapon the hero holds now; an evolved weapon also counts what its base form dealt.
        public static DamageReport damageReport(Game s)
        {
          var rows = armsOf(s).ConvertAll(w => {
            var from = WEAPONS[w.id].from;
            return new DamageRow { id = w.id, level = w.level, dmg = Round(Or(s.dmgBy[w.id], 0) + (T(from) ? Or(s.dmgBy[from], 0) : 0)) };
          });
          double total = 0; for (var (l_r, i_r) = (rows, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r]; total += r.dmg; }
          for (var (l_r, i_r) = (rows, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r]; r.share = T(total) ? r.dmg / total : 0; }
          StableSort(rows, (a, b) => Cmp(b.dmg - a.dmg));
          return new DamageReport { rows = rows, total = total, dps = s.t > 0 ? total / s.t : 0 };
        }
    }
}
