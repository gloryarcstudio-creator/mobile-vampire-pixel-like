// core.js: испытание «Чёт и нечет» (C323): oddCell, oddDeep, oddSystem, oddFire
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Испытание «Чёт и нечет»: `s.odd` {st, t, a, b, k, more, warn, beat, hit}: st 'roll' (the dice `a` and `b` tumble), 'warn' (the
        // tiles of kind `k` light up, `warn` s of it), 'burn'; k 0 the suns, 1 the moons; `more`: a double, the moons burn next; `hit`: he
        // has been burnt by this fire
        internal static bool oddOn(Game s) => chMod(s, "odd", 0, Max) > 0;
        internal static int oddCell(double x, double y) => (int)((long)(Floor(x / CONFIG.odd.cell[0]) + Floor(y / CONFIG.odd.cell[1])) & 1);   // 0 a sun, 1 a moon
        internal static double oddDeep(double x, double y)   // how far it is to the nearest rim of the tile
        {
          double w = CONFIG.odd.cell[0], h = CONFIG.odd.cell[1], u = x - Floor(x / w) * w, v = y - Floor(y / h) * h;
          return Min(Min(u, w - u), Min(v, h - v));
        }
        static void oddSystem(Game s, double dt)
        {
          var C = CONFIG.odd; var h = s.hero; var w = s.odd; double late = Min(1, s.t / C.late);
          if (w == null) {
            if (s.t < s.oddT || !swapFree(s) || h.hp <= 0) return;
            double a = 1 + Floor(s.rng() * 6), b = 1 + Floor(s.rng() * 6);
            s.odd = new OddRoll { st = "roll", t = 0, a = a, b = b, k = (int)(a + b) & 1, more = a == b, warn = C.warn + (C.warnLate - C.warn) * late, beat = 0, hit = false };
            s.oddN++;
            s.events.Add("oddroll");
            return;
          }
          w.t += dt;
          if (w.st == "roll") {
            if (w.t < C.roll) return;
            w.st = "warn"; w.t = 0; if (w.more) s.oddPairs++;
            s.events.Add(w.more ? "oddpair" : w.k != 0 ? "oddmoon" : "oddsun");
          } else if (w.st == "warn") {
            double b = Min(2, Floor(w.t / w.warn * 3));
            if (b > w.beat) { w.beat = b; s.events.Add(b > 1 ? "oddbeat2" : "oddbeat1"); }
            if (w.t >= w.warn) oddFire(s, w);
          } else {
            double y = h.y + CONFIG.bog.foot;
            if (!w.hit && swapFree(s) && !(h.iframes > 0) && !(h.dashT > 0) && h.hp > 0 && oddCell(h.x, y) == w.k && oddDeep(h.x, y) > C.edge) {
              w.hit = true;
              if (hurtHero(s, C.dmg + C.perMin * s.t / 60, "odd")) s.oddHits++;
              addFx(s, new Fx { type = "oddhit", x = h.x, y = y, k = w.k, t = 0, life = 0.5 });
              s.events.Add("oddhit");
            }
            if (w.t < C.burn) return;
            if (w.more) { w.more = false; w.k = 1; w.st = "warn"; w.t = 0; w.warn = C.second; w.beat = 0; w.hit = false; s.events.Add("oddmoon"); }
            else { s.odd = null; s.oddT = s.t + C.every + (C.everyLate - C.every) * late; }
          }
        }
        // the tiles flare up: every foe in sight that stands on one is burnt
        static void oddFire(Game s, OddRoll w)
        {
          var C = CONFIG.odd; var h = s.hero; var src = s.dmgSrc; double W = s.view.w / 2 + C.pad, H = s.view.h / 2 + C.pad;
          int n = 0;
          w.st = "burn"; w.t = 0; s.oddFires++;
          if (w.k != 0) s.oddMoon = s.t; else s.oddSun = s.t;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (int i = 0, m = s.enemies.Count; i < m; i++) {
            var e = s.enemies[i];
            if (e.dead || e.prop || e.sleep || e.under || e.blink != null || e.riseT > 0 || Abs(e.x - h.x) > W || Abs(e.y - h.y) > H || oddCell(e.x, e.y + e.r * 0.5) != w.k) continue;
            s.pureHit = true;
            damageEnemy(s, e, e.maxHp * (e.boss ? C.boss : e.elite ? C.elite : C.foe), 0, 0, 0);
            n++;
            if (e.dead) s.oddKills++;
            else if (!e.boss) { e.dazeT = Max(Or(e.dazeT, 0), C.hop); e.hotT = C.hop + C.hot; e.hotK = w.k; }
          }
          s.dmgSrc = src;
          s.oddFoes += n; s.oddBest = Max(s.oddBest, n);
          s.events.Add(w.k != 0 ? "oddburn1" : "oddburn0");
        }
    }
}
