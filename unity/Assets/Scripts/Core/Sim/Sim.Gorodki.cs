// core.js: Городки (C355): grdFair, grdSpot, gorodkiAct, grdSet, grdBlow, grdSweep, grdThrow, grdBat, grdBurst, grdStep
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
        // Городки: w.figs, the figures about now, w.bats, the bats, w.figN how many figures so far (see State.cs). On a foe: e.grdAt till when no pin strikes it again, e.grdB the throw whose
        // bat has struck it. `see`: with no foe so near he waits; `gather`: how wide a crowd counts for a figure, `lead`: it is set so much nearer to him, for they come on, and no farther than
        // `aside` to the left or the right: he runs off, and a phone is narrow; `apart`: two figures; `set` s it stands; `line`, `sure`, `wide`: behind the line; `swing`, `push`, `stun`: the
        // bat round him as he throws; `speed`, `half`: the bat in flight, `on`: how far past the figure; `pin`: how wide a pin strikes, `mid`: who is so near the middle takes several at once
        // (`all` of them a guardian, `few` the rest); `again` s
        internal sealed class GrdK { public readonly double see = 125, near = 30, far = 74, aside = 46, gather = 26, lead = 6, apart = 42, set = 0.65, line = 60, sure = 1.5, wide = 1.25, swing = 21, push = 130, stun = 0.35, speed = 290, half = 9, on = 34, pin = 7, mid = 12, all = 0.7, few = 1.6, again = 0.45, fan = 1.3, run = 1.7, gap = 10, well = 0.62, turn = 8.5, stamp = 24, daze = 0.5, lie = 0.7, shot = 11; public readonly double[] time = { 0.45, 0.5, 0.6, 1.15, 0.9 }; }
        internal static readonly GrdK GRD = new GrdK();
        static bool grdFair(Foe o) => swordFair(o) && o.state != "hide" && o.state != "sky";
        internal static (double x, double y) grdSpot(GrdFig F, int i, double t) {   // where the i-th pin is, t s after the blow, from the middle of the figure
          double n = F.n, u = Min(1, t / GRD.time[(int)F.k]), q = 1 - (1 - u) * (1 - u);
          if (F.k == 2) {   // an arrow: a wedge flies on
            double r = Ceil(i / 2.0), x = 6 + F.fly * GRD.run * q - r * GRD.gap * q, y = (i % 2 != 0 ? 1 : -1) * r * GRD.gap * 0.7;
            return (Cos(F.a) * x - Sin(F.a) * y, Sin(F.a) * x + Cos(F.a) * y);
          }
          double a = F.a + i / n * PI * 2, d = 6 + F.fly * q;   // a star
          if (F.k == 1) { a = F.a + (n > 1 ? i / (n - 1) - 0.5 : 0) * GRD.fan; d = 6 + F.fly * 1.3 * q; }   // a fork: all on ahead, spread
          if (F.k == 3) { a += GRD.turn * t; d = 6 + F.fly * GRD.well * Min(1, t / 0.4); }   // a well: round and round
          if (F.k == 4) { double b = u < 0.42 ? 1 - (1 - u / 0.42) * (1 - u / 0.42) : u < 0.58 ? 1 : 1 - (u - 0.58) / 0.42 * (u - 0.58) / 0.42; a += PI / 4; d = 4 + F.fly * b; }   // a letter: to the corners, and back
          return (Cos(a) * d, Sin(a) * d);
        }
        internal static void gorodkiAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var L = w.figs ??= new List<GrdFig>(); var B = w.bats ??= new List<GrdBat>(); bool off = h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.tumT > 0 || h.hp <= 0; double k0 = s.kills;
          foreach (var K in L) grdStep(s, w, ws, K, dt);
          foreach (var b in B) grdBat(s, w, ws, b, dt);
          var F = L.Find(K => K.st == "set");
          if (F != null && F.t >= GRD.set && !off && !B.Exists(b => b.id == F.id)) grdThrow(s, w, ws, F.id);
          if (L.Exists(K => K.st == "gone")) w.figs = L.FindAll(K => K.st != "gone");
          if (B.Exists(b => b.st == "gone")) w.bats = B.FindAll(b => b.st != "gone");
          s.grdKills += s.kills - k0;
          if ((w.cd -= dt) > 0 || off) return;
          var near = nearestEnemies(s, 1).FirstOrDefault();
          if (near == null || Hypot(near.x - h.x, near.y - h.y) > GRD.see || !grdSet(s, w, ws)) { w.cd = 0.2; return; }
          w.cd = ws.cd * s.stats.cd;
        }
        static bool grdSet(Game s, Weapon w, WNums ws) {   // where the foes stand thickest
          var h = s.hero; var all = new List<Foe>(); var P = new List<(double x, double y, double n)>();
          foreach (var e in s.enemies) if (grdFair(e) && !e.prop && inSight(s, e) && Hypot(e.x - h.x, e.y - h.y) < GRD.far + 12) all.Add(e);
          int step = Math.Max(1, (int)Ceil(all.Count / 24.0));
          for (int i = 0; i < all.Count; i += step) {
            var e = all[i]; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), r = Max(GRD.near, Min(GRD.far, Min(d - GRD.lead, GRD.aside / (Abs(dx) / d + 1e-6)))), x = h.x + dx / d * r, y = h.y + dy / d * r;
            double n = 0;
            foreach (var o in all) if (Abs(o.x - x) < GRD.gather && Abs(o.y - y) < GRD.gather) n += o.boss ? 6 : o.elite ? 3 : 1;
            P.Add((x, y, n + r / GRD.far));   // of two alike the farther
          }
          double id = s.grdSeq + 1; var set = new List<(double x, double y)>();
          foreach (var p in P.OrderByDescending(p => p.n)) {
            if (set.Count >= ws.figs) break;
            if (set.Exists(q => Hypot(q.x - p.x, q.y - p.y) < GRD.apart)) continue;
            set.Add((p.x, p.y)); w.figN = Or(w.figN, 0) + 1;
            w.figs.Add(new GrdFig { id = id, st = "set", t = 0, k = (w.figN - 1) % 5, x = p.x, y = p.y, n = ws.count, fly = ws.fly * s.stats.area, a = Atan2(p.y - h.y, p.x - h.x), sure = 0, hits = 0, px = new List<double>(), py = new List<double>() });
          }
          if (set.Count == 0) return false;
          s.grdSeq = id; s.events.Add("grdset");
          return true;
        }
        static void grdBlow(Game s, GrdFig F, Foe e, double dmg, double x, double y, double kb, double daze) {
          double d = Or(Hypot(x, y), 1);
          s.grdHits++; if (F != null) { F.hits++; s.grdBest = Max(s.grdBest, F.hits); }
          if (T(daze) && !e.boss && !e.prop) e.dazeT = Max(Or(e.dazeT, 0), daze * (e.elite ? 0.5 : 1));
          damageEnemy(s, e, dmg, x / d, y / d, e.boss || e.prop ? 0 : kb);
        }
        static void grdSweep(Game s, double x, double y, double r) {   // a shot in the way of the wood
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - x, z.y - y) < r + z.r) { z.dead = true; s.grdShots++; addFx(s, new Fx { type = "grdshot", x = z.x, y = z.y, seed = s.grdShots % 9, t = 0, life = 0.3 }); s.events.Add("grdshot"); }
        }
        static void grdThrow(Game s, Weapon w, WNums ws, double id) {   // a full swing, and off it goes
          var h = s.hero; double r = GRD.swing * s.stats.area; var near = new List<Foe>(); var figs = w.figs.FindAll(F => F.id == id); double sure = T(ws.home) || figs.Exists(F => Hypot(F.x - h.x, F.y - h.y) >= GRD.line) ? 1 : 0;
          foreach (var K in figs) K.sure = sure;
          var first = figs[0]; double a = Atan2(first.y - h.y, first.x - h.x);
          forEnemiesNear(s, h.x, h.y, r + 14, e => { if (grdFair(e) && Hypot(e.x - h.x, e.y - h.y) < r + e.r) near.Add(e); });
          foreach (var e in near) if (!e.dead) { e.grdB = id; grdBlow(s, null, e, ws.bat, e.x - h.x, e.y - h.y, GRD.push, GRD.stun); }
          grdSweep(s, h.x, h.y, r);
          w.bats.Add(new GrdBat { id = id, st = "fly", t = 0, x = h.x, y = h.y, ux = Cos(a), uy = Sin(a), run = 0, turn = 0 });
          s.grdThrows++; if (T(sure) && !T(ws.home)) s.grdSure++;
          addFx(s, new Fx { type = "grdswing", x = h.x, y = h.y, a = a, r = r, k = T(ws.home) ? 1 : 0, t = 0, life = 0.3 });
          s.events.Add(T(sure) && !T(ws.home) ? "grdline" : "grdthrow");
        }
        static void grdBat(Game s, Weapon w, WNums ws, GrdBat b, double dt) {
          var h = s.hero; var near = new List<Foe>(); double v = GRD.speed * dt, r = GRD.half * s.stats.area;
          b.t += dt;
          if (b.st == "fall") { if (b.t > GRD.lie) b.st = "gone"; return; }
          b.turn += dt * 22;
          if (b.st == "home") {
            double dx = h.x - b.x, dy = h.y - b.y, d = Or(Hypot(dx, dy), 1); b.ux = dx / d; b.uy = dy / d;
            if (d < v + 6 || b.t > 2) { b.st = "gone"; s.events.Add("grdback"); return; }
          } else {
            var F = w.figs.Find(K => K.id == b.id && K.st == "set");
            if (F != null) {
              double dx = F.x - b.x, dy = F.y - b.y, d = Or(Hypot(dx, dy), 1);
              if (d <= v) { b.x = F.x; b.y = F.y; b.run = 0; grdBurst(s, w, ws, F, b); return; }
              b.ux = dx / d; b.uy = dy / d;
            } else if (T(ws.home)) { b.st = "home"; b.t = 0; return; } else if (b.run >= GRD.on) { b.st = "fall"; b.t = 0; return; }
          }
          b.x += b.ux * v; b.y += b.uy * v; b.run += v;
          forEnemiesNear(s, b.x, b.y, r + 14, e => { if (e.grdB != b.id && grdFair(e) && Hypot(e.x - b.x, e.y - b.y) < r + e.r) near.Add(e); });
          foreach (var e in near) if (!e.dead) { double m = (e.y - b.y) * b.ux - (e.x - b.x) * b.uy < 0 ? -1 : 1; e.grdB = b.id; grdBlow(s, null, e, ws.bat, b.ux * 0.6 - b.uy * m, b.uy * 0.6 + b.ux * m, ws.kb, 0); }
          grdSweep(s, b.x, b.y, GRD.shot);
        }
        static void grdBurst(Game s, Weapon w, WNums ws, GrdFig F, GrdBat b) {   // the bat is in the figure: who stands in the middle of it takes several pins at once
          var near = new List<Foe>(); double m = GRD.mid * s.stats.area, dmg = ws.dmg * (T(F.sure) ? GRD.sure : 1);
          F.st = "go"; F.t = 0; F.a = Atan2(b.uy, b.ux); if (T(F.sure)) F.fly *= GRD.wide;
          s.grdFigs++;
          forEnemiesNear(s, F.x, F.y, m + 14, e => { if (grdFair(e) && Hypot(e.x - F.x, e.y - F.y) < m + e.r * 0.5) near.Add(e); });
          foreach (var e in near) if (!e.dead) { e.grdAt = s.t + GRD.again; grdBlow(s, F, e, dmg * (e.boss ? Max(1, F.n * GRD.all) : GRD.few), e.x - F.x + b.ux * 6, e.y - F.y + b.uy * 6, ws.kb, GRD.daze); }
          addFx(s, new Fx { type = "grdclack", x = F.x, y = F.y, a = F.a, n = F.sure, k = T(ws.home) ? 1 : 0, seed = s.grdFigs % 97, t = 0, life = 0.45 });
          s.events.Add((T(F.sure) ? "grdhard" : "grdclack") + (int)F.k);
        }
        static void grdStep(Game s, Weapon w, WNums ws, GrdFig F, double dt) {
          F.t += dt;
          if (F.st == "lie") { if (F.t > GRD.lie) F.st = "gone"; return; }
          if (F.st != "go") return;
          double end = GRD.time[(int)F.k], r = GRD.pin * s.stats.area, dmg = ws.dmg * (T(F.sure) ? GRD.sure : 1); var near = new List<Foe>();
          for (int i = 0; i < F.n; i++) {
            var (x0, y0) = grdSpot(F, i, F.t - dt); var (x1, y1) = grdSpot(F, i, F.t); double x = F.x + x1, y = F.y + y1;
            if (F.px.Count > i) { F.px[i] = x; F.py[i] = y; } else { F.px.Add(x); F.py.Add(y); }
            near.Clear();
            forEnemiesNear(s, x, y, r + 14, e => { if (!(e.grdAt > s.t) && grdFair(e) && Hypot(e.x - x, e.y - y) < r + e.r) near.Add(e); });
            foreach (var e in near) if (!e.dead) { e.grdAt = s.t + GRD.again; grdBlow(s, F, e, dmg, x1 - x0, y1 - y0, ws.kb, 0); }
            foreach (var g in s.gems) if (!g.mag && Abs(g.x - x) < r && Abs(g.y - y) < r) { g.mag = true; g.age = 0; s.grdGems++; }
          }
          if (F.t < end) return;
          F.st = "lie"; F.t = 0;
          if (F.k != 4) return;
          near.Clear();   // the letter is stamped: they all come down on the middle
          forEnemiesNear(s, F.x, F.y, GRD.stamp * s.stats.area + 14, e => { if (grdFair(e) && Hypot(e.x - F.x, e.y - F.y) < GRD.stamp * s.stats.area + e.r * 0.5) near.Add(e); });
          foreach (var e in near) if (!e.dead) grdBlow(s, F, e, dmg, e.x - F.x, e.y - F.y, 0, GRD.daze);
          addFx(s, new Fx { type = "grdstamp", x = F.x, y = F.y, r = GRD.stamp * s.stats.area, k = T(ws.home) ? 1 : 0, t = 0, life = 0.4 }); s.events.Add("grdstamp");
        }
    }
}
