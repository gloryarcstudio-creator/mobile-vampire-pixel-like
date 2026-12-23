// core.js: Помело (C282): broomAct, broomOver, broomable, broomSweep, broomHeap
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
        // Помело: the sweep under way is w.sweep: `a0` where it began, `dir` its way round, `a` how far it has come, `got` how many
        // each broom has taken so far. A foe it has met carries the sweep's number (e.brN), its broom (e.brI, −1: only struck), its
        // place in the pile (e.brJ) and its distance from the hero (e.brR). The pile stands in rows of `row` across the twigs, `gap`
        // apart, its middle at `mid` of the reach; a foe is drawn to its row at `draw` a second. `fade`: s the broom is still
        // seen after the sweep
        internal sealed class BroomK { public readonly double row = 4, gap = 9, deep = 8, rows = 5, mid = 0.72, near = 14, draw = 9, fade = 0.18, on = 0.8; }
        internal static readonly BroomK BROOM = new BroomK();
        static double broomEase(double k) => k * k * (3 - 2 * k);   // the swing starts and ends gently
        internal static void broomAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var b = w.sweep;
          w.cd -= dt;
          if (b != null) {
            b.t += dt;
            if (b.t < ws.dur || !b.done) broomSweep(s, w, ws, b, dt);
            else if (b.t >= ws.dur + BROOM.fade) w.sweep = null;
            return;
          }
          if (w.cd > 0) return;
          double R = ws.range * s.stats.area; var e = nearestTo(s, h.x, h.y, R, null, true);
          if (e == null) { w.cd = 0.1; return; }
          w.cd = ws.cd * s.stats.cd;
          w.dir = w.dir == 1 ? -1 : 1;
          var got = new List<double>(); for (int i = 0; i < ws.count; i++) got.Add(0);
          w.sweep = new WeaponSweep { t = 0, R = R, n = ws.count, arc = ws.arc, dir = w.dir, a0 = Atan2(e.y - h.y, e.x - h.x) - w.dir * ws.arc / 2, a = 0, got = got, done = false, id = ++s.broomN };
          s.events.Add("broom");
        }
        // which broom passed over the bearing `a` this step (from `a0` to `a1` of the sweep, `pad` wide of it), −1 for none
        static int broomOver(WeaponSweep b, double a, double a0, double a1, double pad)
        {
          double T = PI * 2;
          for (int i = 0; i < b.n; i++) {
            double q = (b.dir * (a - b.a0) - i * T / b.n) % T;
            if (q < -pad) q += T; else if (q >= T - pad) q -= T;
            if (q >= a0 - pad && q <= a1 + pad) return i;
          }
          return -1;
        }
        static bool broomable(Foe o, double big) => lassoable(o, big) && o.thrall == null;
        static void broomSweep(Game s, Weapon w, WNums ws, WeaponSweep b, double dt)
        {
          var h = s.hero; var B = BROOM; double prev = b.a, TT = PI * 2;
          b.a = b.arc * broomEase(Min(1, b.t / ws.dur));
          double at(double i) => b.a0 + b.dir * (b.a + i * TT / b.n);
          double k0 = s.kills;
          forEnemiesNear(s, h.x, h.y, b.R, e => {
            if (e.sleep || e.thrall != null || e.calm) return true;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            if (e.brN != b.id) {   // not met yet
              int i = broomOver(b, Atan2(dy, dx), prev, b.a, Min(0.5, e.r / d));
              if (i < 0) return true;
              e.brN = b.id;
              if (!broomable(e, ws.big)) {   // it stands fast, and is struck in passing
                double a1 = at(i);
                e.brI = -1; s.broomHits++;
                damageEnemy(s, e, ws.dmg, -Sin(a1) * b.dir, Cos(a1) * b.dir, ws.kb * 0.4);
                return true;
              }
              e.brI = i; e.brJ = b.got[i]++; e.brR = Min(d, b.R); s.broomCarried++;
            }
            if (e.brI < 0 || !broomable(e, ws.big)) return true;
            double row = Min(B.rows, Floor(e.brJ / B.row)), want = Max(B.near + e.r, b.R * B.mid + (e.brJ % B.row - (B.row - 1) / 2) * B.gap);
            e.brR += (want - e.brR) * Min(1, B.draw * dt);
            double a = at(e.brI) + b.dir * (e.r + 2 + row * B.deep) / Max(B.near, e.brR);
            e.x = h.x + Cos(a) * e.brR; e.y = h.y + Sin(a) * e.brR; e.kbx = e.kby = 0;
            return true;
          });
          bool swept(double x, double y, double z) { double dx = x - h.x, dy = y - h.y, r = b.R + z; return dx * dx + dy * dy < r * r && broomOver(b, Atan2(dy, dx), prev, b.a, 0.05) >= 0; }
          foreach (var g in s.gems) if (!g.mag && swept(g.x, g.y, 0)) { g.mag = true; g.age = 0; s.broomGems++; }
          foreach (var c in s.pickups) if (c.kind == "coin" && !c.mag && swept(c.x, c.y, 0)) { c.mag = true; c.age = 0; }
          if (T(ws.clean)) foreach (var z in s.hazards) if (flyingShot(z) && swept(z.x, z.y, Or(z.r, 0))) {
            z.dead = true; s.blown++; s.events.Add("blowoff");
            addFx(s, new Fx { type = "blown", x = z.x, y = z.y, vx = z.x - h.x, vy = z.y - h.y, t = 0, life = 0.3 });
          }
          if (b.t >= ws.dur) { b.done = true; for (int i = 0; i < b.n; i++) broomHeap(s, ws, b, i, at(i)); }
          s.broomKills += s.kills - k0;
        }
        // the end of the sweep: the pile before broom `i` is struck and flung on, the way it was going and out from the hero
        static void broomHeap(Game s, WNums ws, WeaponSweep b, double i, double a)
        {
          var h = s.hero; var B = BROOM; double r = b.R * B.mid, a1 = a + b.dir * 10 / r, px = h.x + Cos(a1) * r, py = h.y + Sin(a1) * r, R = ws.r * s.stats.area; var hit = new List<Foe>();
          double n = 0;
          forEnemiesNear(s, h.x, h.y, b.R + 24, e => {
            if (e.sleep || e.thrall != null || e.calm) return true;
            bool mine = e.brN == b.id && e.brI == i;
            if (mine) n++;
            if (mine || (!(e.brN == b.id && e.brI >= 0) && Hypot(e.x - px, e.y - py) < R + e.r)) hit.Add(e);
            return true;
          });
          if (hit.Count == 0) return;
          double dmg = ws.dmg + ws.heap * Min(ws.cap, Max(0, n - 1)), ux = Cos(a) * B.on - Sin(a) * b.dir, uy = Sin(a) * B.on + Cos(a) * b.dir, u = Hypot(ux, uy);
          foreach (var e in hit) if (!e.dead) { damageEnemy(s, e, dmg, ux / u, uy / u, ws.kb); s.broomHits++; }
          if (n > s.broomBest) s.broomBest = n;
          if (T(ws.mendAt) && n >= ws.mendAt && h.hp > 0) {
            double hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + ws.mend); s.broomMend += h.hp - hp0;
            if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
          }
          addFx(s, new Fx { type = "broomheap", x = px, y = py, a = Atan2(uy, ux), n = n, t = 0, life = 0.6, seed = b.id % 97 + i * 7 });
          s.events.Add(n >= 5 ? "broomheapbig" : "broomheap");
        }
    }
}
