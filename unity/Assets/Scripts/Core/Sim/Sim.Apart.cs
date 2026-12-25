// core.js: испытание «Душа нараспашку» (C332): apartOn, apartBiter, apartSystem, apartBack, apartHome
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
        // Испытание «Душа нараспашку»: `s.apart` {st, t, side, x, y, marks, got, all, tick, soul}: st 'open' (his breast opens), 'out' (the soul
        // is his reflection in the line at `x`, on its `side`); `marks`: the sparks {a, b, at}, `a` from the line, `b` from the height `y`, `at` when
        // it was taken (0: it lies there yet); `got` of them, `all` when the last was; `tick` s till the next bite of the cold; `soul` {x, y}
        internal static bool apartOn(Game s) => chMod(s, "apart", 0, Max) > 0;
        static bool apartBiter(Foe e) => e.dmg > 0 && !e.dead && !T(e.prop) && !T(e.sleep) && !T(e.illusion) && !e.calm && !T(e.thrall) && !T(e.hurl) && !T(e.blink) && !(e.riseT > 0) && !(e.downT > 0) && !lapBusy(e);   // who can bite it
        static void apartSystem(Game s, double dt)
        {
          var C = CONFIG.apart; var h = s.hero; var w = s.apart;
          if (w == null) {
            if (s.t < s.apartT || !swapFree(s) || h.hp <= 0) return;
            s.apart = new Apart { st = "open", t = 0, side = s.rng() < 0.5 ? -1 : 1, x = h.x, y = h.y, marks = new List<ApartMark>(), got = 0, all = 0, tick = 0, soul = new Soul { x = h.x, y = h.y, lureR = 0, pull = 1, lured = 0 } };
            s.events.Add("aptopen");
            return;
          }
          var o = w.soul;
          w.t += dt;
          if (w.st == "open") {
            o.x = h.x; o.y = h.y;
            if (w.t < C.open || !swapFree(s)) return;
            w.st = "out"; w.t = 0; w.x = h.x + w.side * C.line; w.y = h.y;
            for (int i = 0; i < C.n; i++) { double a = C.near + s.rng() * (C.far - C.near); w.marks.Add(new ApartMark { a = a, b = (i - (C.n - 1) / 2.0) * C.step + (s.rng() * 2 - 1) * C.sway, at = 0 }); }
            s.apartN++; s.apartLack = C.n; recalcStats(s);
            s.events.Add("aptout");
            return;
          }
          s.apartTime += dt;
          if (T(h.fly) || T(s.swap) || !mortarFree(s) || h.hp <= 0) { apartBack(s); return; }   // he is carried off: it hurries back into him, whole
          if ((w.x - h.x) * w.side > C.rope) w.x = h.x + w.side * C.rope;   // the line and the sparks come along with him
          w.y = Max(h.y - C.tall, Min(h.y + C.tall, w.y));
          double q = Min(1, w.t / C.@out), kk = q * q * (3 - 2 * q);
          o.x = h.x + 2 * (w.x - h.x) * kk; o.y = h.y;
          if (q < 1) return;
          for (int i = 0; i < w.marks.Count; i++) {
            var m = w.marks[i];
            if (T(m.at) || Hypot(w.x + w.side * m.a - o.x, w.y + m.b - o.y) > C.get) continue;
            m.at = s.t; s.apartSparks++; s.apartLack = Max(0, s.apartLack - 1); recalcStats(s);
            addFx(s, new Fx { type = "aptget", x = o.x, y = o.y, k = i, t = 0, life = 0.45 });
            s.events.Add("aptspark" + (int)Min(2, w.got));
            if (++w.got == C.n) { w.all = s.t; s.events.Add("aptready"); }
          }
          if (h.iframes <= 0) {
            Foe by = null;
            forEnemiesNear(s, o.x, o.y, C.touch + 20, e => { if (by == null && apartBiter(e) && Hypot(e.x - o.x, e.y - o.y) < e.r + C.touch) by = e; });
            if (by != null && hurtHero(s, by.dmg * C.bite, by.type, h.x + (o.x - by.x), h.y + by.y - o.y)) {
              s.apartBites++;
              addFx(s, new Fx { type = "aptbite", x = o.x, y = o.y, t = 0, life = 0.4 });
              s.events.Add("aptbite");
            }
          }
          if (w.t > C.cold && (w.tick -= dt) <= 0) {
            double d = Max(1, Round(h.maxHp * C.chill));
            w.tick += C.tick;
            h.hp -= d; s.hurtBy["apart"] = Or(s.hurtBy["apart"], 0) + d; s.lastHurt = "apart"; s.apartCold += d;
            addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = d, starve = true, t = 0, life = 0.6 });
            s.events.Add("aptcold");
          }
          if ((w.x - h.x) * w.side <= C.join && h.hp > 0) apartHome(s, w);
        }
        static void apartBack(Game s)
        {
          s.apart = null; s.apartT = s.t + CONFIG.apart.every; s.apartLack = 0; recalcStats(s);
          s.events.Add("aptback");
        }
        static void apartHome(Game s, Apart w)   // the two are one again
        {
          var C = CONFIG.apart; var h = s.hero; bool full = w.got == C.n; var src = s.dmgSrc; double dmg = C.dmg * enemyHpMul(s);
          s.apart = null; s.apartT = s.t + C.every;
          addFx(s, new Fx { type = "apthome", x = h.x, y = h.y, n = w.got, k = full ? 1 : 0, t = 0, life = full ? 0.9 : 0.6 });
          s.events.Add(full ? "apthome" : "apthalf");
          if (!full) { s.apartHalf++; return; }
          s.apartFull++;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, h.x, h.y, C.r, e => {
            if (e.dead || T(e.prop) || T(e.sleep) || e.under || T(e.blink) || e.riseT > 0) return;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg, dx / d, dy / d, C.kb);
            s.apartHits++;
            if (e.dead) s.apartKills++;
            else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
          });
          s.dmgSrc = src;
        }
    }
}
