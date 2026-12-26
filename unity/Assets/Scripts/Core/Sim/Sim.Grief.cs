// core.js: испытание «Горе верёвочкой» (C341): griefOn, griefNeed, griefTurn, griefSystem, griefWhirl, griefSpin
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
        // Испытание «Горе верёвочкой»: `s.grief` {st, t, x, y, rope, acc, pa, on, idle, a, dir, k, r0, hit}: st 'lie' (at the rope's end, dizzy), 'haul' (hand over hand
        // towards him), 'neck' (up there), 'spin' (whirled round him); `t` s in that; `rope` how long it is now; `acc` rad he has turned the same way, `pa` the
        // way he ran a step ago (if `on`), `idle` s without a turn; the whirl: `a` where it began, `dir` which way round, `k` how near it had been let, `r0` the rope then,
        // `hit` how many it has struck
        internal static bool griefOn(Game s) => chMod(s, "grief", 0, Max) > 0;
        public static double griefNeed(Grief w) => CONFIG.grief.turn * (w.st == "neck" ? CONFIG.grief.heavy : 1);   // rad to turn before it lets go
        static void griefTurn(Game s, Grief w, double dt)   // how far round he has run
        {
          var C = CONFIG.grief; var h = s.hero; double was = Floor(Abs(w.acc) / griefNeed(w) * 4);
          bool turned = false;
          if (h.moving) {
            double a = Atan2(h.dirY, h.dirX), d = Atan2(Sin(a - w.pa), Cos(a - w.pa));
            if (w.on && Abs(d) > 1e-3) {
              turned = true;
              if (Abs(d) > C.sharp) w.acc = 0;   // a corner or straight back is no way round
              else w.acc = d * w.acc < 0 && Abs(d) > 0.3 ? d : w.acc + d;
            }
            w.pa = a;
          }
          w.on = h.moving;
          if (turned) w.idle = 0; else w.idle += dt;
          w.acc -= Sign(w.acc) * Min(Abs(w.acc), (w.idle > C.idle ? C.fade : C.leak) * dt);   // a wide lazy bend doesn't count, only a ring
          double now = Min(3, Floor(Abs(w.acc) / griefNeed(w) * 4));
          if (now > was) s.events.Add("grfturn" + (int)now);
        }
        static void griefSystem(Game s, double dt)
        {
          var C = CONFIG.grief; var h = s.hero; var w = s.grief ??= new Grief { st = "lie", t = 0, x = h.x - C.rope * 0.7, y = h.y + 6, rope = C.rope, acc = 0, pa = 0, on = false, idle = 0, a = 0, dir = 1, k = 0, r0 = C.rope, hit = 0 };
          if (h.hp <= 0) return;
          w.t += dt;
          if (w.st == "spin") { griefSpin(s, w, dt); return; }
          bool free = !T(h.fly) && !T(s.swap) && mortarFree(s);   // carried off, he can't run rings, and it can only hold on
          if (w.st == "lie") { if (w.t >= (T(s.griefN) ? C.dizzy : C.first)) { w.st = "haul"; w.t = 0; w.acc = 0; w.on = false; s.events.Add("grfhaul"); } }
          else if (free) {
            griefTurn(s, w, dt);
            if (Abs(w.acc) >= griefNeed(w)) { griefWhirl(s, w); return; }
          } else { w.acc = 0; w.on = false; }
          if (w.st == "neck") { w.x = h.x; w.y = h.y; s.griefTime += dt; return; }
          if (w.st == "haul" && free) {
            double was = Ceil(w.rope / C.rope * 5);
            w.rope = Max(C.grab, w.rope - C.rope / C.haul * (h.moving ? 1 : C.still) * dt);
            if (Ceil(w.rope / C.rope * 5) < was) s.events.Add("grfpull");
          }
          double dx = w.x - h.x, dy = w.y - h.y, d = Or(Hypot(dx, dy), 1);
          if (d > w.rope) { w.x = h.x + dx / d * w.rope; w.y = h.y + dy / d * w.rope; }   // the rope is taut: it is dragged along
          if (w.st == "haul" && w.rope <= C.grab) {
            w.st = "neck"; w.t = 0; w.acc = 0; s.griefUps++; recalcStats(s);
            addFx(s, new Fx { type = "grfup", x = h.x, y = h.y, t = 0, life = 0.6 });
            s.events.Add("grfup");
          }
        }
        static void griefWhirl(Game s, Grief w)   // the ring is run: off it flies
        {
          var C = CONFIG.grief; var h = s.hero; bool neck = w.st == "neck", far = Hypot(w.x - h.x, w.y - h.y) > 1;
          w.k = neck ? 0 : Min(1, (C.rope - w.rope) / (C.rope - C.grab));
          w.a = far ? Atan2(w.y - h.y, w.x - h.x) : Atan2(-h.dirY, -h.dirX); w.dir = w.acc > 0 ? 1 : -1; w.r0 = w.rope;
          w.st = "spin"; w.t = 0; w.acc = 0; w.on = false; w.hit = 0;
          s.griefN++; s.griefK += w.k;
          if (neck) { s.griefOff++; recalcStats(s); }
          s.events.Add(w.k > 0.7 ? "grfspin1" : "grfspin0");
        }
        static void griefSpin(Game s, Grief w, double dt)   // round and round at the rope's end; the rope sweeps up whoever stands in its way, once a time round
        {
          var C = CONFIG.grief; var h = s.hero; double q0 = Min(1, (w.t - dt) / C.spin), q = Min(1, w.t / C.spin), all = PI * 2 * C.spins, step = all * (q - q0), a = w.a + w.dir * all * q0;
          w.rope = w.r0 + (C.rope - w.r0) * Min(1, w.t / 0.2);
          w.x = h.x + Cos(a + w.dir * step) * w.rope; w.y = h.y + Sin(a + w.dir * step) * w.rope;
          double key = s.griefN * 8 + Floor(C.spins * q0), R = w.rope + C.reach, k0 = s.kills, dmg = C.dmg * (C.low + (1 - C.low) * w.k) * enemyHpMul(s); var src = s.dmgSrc; var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, R + 16, e => {
            if (e.dead || T(e.prop) || T(e.sleep) || T(e.under) || T(e.blink) || e.riseT > 0 || e.calm || T(e.thrall) || e.grfN == key) return;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            if (d > R + e.r) return;
            double u = (Atan2(dy, dx) - a) * w.dir; u -= Floor(u / (PI * 2)) * PI * 2;   // rad ahead of the rope
            if (u <= step + Min(0.5, e.r / d)) L.Add(e);
          });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in L) {
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), ux = dx / d, uy = dy / d;
            e.grfN = key; w.hit++; s.griefHits++;
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            addFx(s, new Fx { type = "grfhit", x = e.x, y = e.y, t = 0, life = 0.25 });
            damageEnemy(s, e, dmg, ux * 0.8 - uy * w.dir * 0.6, uy * 0.8 + ux * w.dir * 0.6, C.kb);
          }
          s.dmgSrc = src; s.griefKills += s.kills - k0;
          if (L.Count > 0) s.events.Add("grfhit" + (int)(s.griefHits % 3));
          if (q < 1) return;
          s.griefBest = Max(s.griefBest, w.hit);
          w.st = "lie"; w.t = 0; w.rope = C.rope;
          addFx(s, new Fx { type = "grfland", x = w.x, y = w.y, t = 0, life = 0.5 });
          s.events.Add("grfland");
        }
    }
}
