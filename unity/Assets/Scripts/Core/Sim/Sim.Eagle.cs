// core.js: Орёл или решка (C390): eglFair, eglSide, eglHurt, eglThrow, eglRest, eglTake, eglAim, eglStoop, eglFly, eglCage, eglHeld, eglBars, eagleStep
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
        // ---------- Орёл или решка: a coin spins on the road, and the side it is picked up with is what he gets ----------
        // `s.eagle` (see Eagle in State.cs): st 'rest' → 'drop' (it falls from the sky) → 'spin' → heads 'bird' | tails 'fall' → 'cage' → 'shut' → 'rest'. On a foe: `e.eglI`, `e.eglK` the coin whose eagle
        // has struck it and how many times, `e.eglC` the coin whose cage holds it, `e.eglT` till when
        static bool eglFair(Foe e) => craneFair(e) && e.hurl == null;
        public static double eglSide(Eagle k, CfgOmenEagle C) { double P = C.side + C.flip, n = Floor(k.t / P); return (k.s0 + n + (k.t - n * P >= C.side ? 1 : 0)) % 2; }   // which side is up, or coming up
        static void eglHurt(Game s, Foe e, CfgOmenEagle C, double dmg, double part, double ux, double uy, double kb) {
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : dmg * enemyHpMul(s) + e.maxHp * part, ux, uy, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.eglKills += s.kills - k0; s.eglHits++;
        }
        static void eglThrow(Game s, Eagle k, CfgOmenEagle C) {   // the sky tosses one, on firm ground if there is any
          var h = s.hero; double a0 = Atan2(h.dirY, h.dirX);
          for (int i = 0; i < 5; i++) {
            double a = a0 + (s.rng() * 2 - 1) * (C.lean + i * 0.5); k.x = h.x + Cos(a) * C.ahead; k.y = h.y + CONFIG.bog.foot + Sin(a) * C.ahead;
            if (bogAt(s, k.x, k.y) == null && !s.mounds.Exists(m => Hypot(m.x - k.x, m.y - k.y) < m.r + 8)) break;
          }
          k.st = "drop"; k.t = 0; k.id++; k.n = 0; k.s0 = s.rng() < 0.5 ? 0 : 1; s.eglN++; s.events.Add("eglcoin");
        }
        static void eglRest(Game s, Eagle k, CfgOmenEagle C) { k.st = "rest"; k.t = 0; k.at = s.t + C.every; }
        static void eglTake(Game s, Eagle k, CfgOmenEagle C, bool auto) {   // picked up, or fallen flat by itself
          double side = eglSide(k, C);
          if (auto) { k.row = 0; k.last = -1; s.eglAuto++; } else { k.row = side == k.last ? k.row + 1 : 1; k.last = side; }
          k.big = k.row >= C.row; if (k.big) { k.row = 0; s.eglBig++; }
          k.f = auto ? C.weak : k.big ? C.more : 1; k.t = 0; k.n = 0;
          addFx(s, new Fx { type = "eglburst", x = k.x, y = k.y, k = side, big = k.big, t = 0, life = 0.6 });
          s.events.Add(side > 0 ? "egltail" : "eglhead"); if (k.big) s.events.Add("eglbig");
          if (side > 0) { s.eglTail++; eglCage(s, k, C); return; }
          s.eglHead++; k.st = "bird"; k.left = Max(1, Round(C.bird.n * k.f)); k.u = -C.bird.rise; k.hit = false; k.to = 0; k.bx = k.px = k.tx = k.x; k.by = k.py = k.ty = k.y; k.bz = 0; k.ba = Atan2(k.y - s.hero.y, k.x - s.hero.x); k.ux = Cos(k.ba); k.uy = Sin(k.ba);
        }
        static double eglTimes(Eagle k, Foe e) => e.eglI == k.id ? e.eglK : 0;
        static bool eglAim(Game s, Eagle k, CfgOmenEagle C) {   // whom next: the strongest of the strong, or the thickest of the crowd
          var B = C.bird; var h = s.hero; var L = new List<Foe>(); Foe b = null; double bv = -1e9;
          foreach (var e in s.enemies) if (eglFair(e) && Hypot(e.x - h.x, e.y - h.y) < B.sees) L.Add(e);
          foreach (var e in L) if ((e.elite || e.boss) && eglTimes(k, e) < B.twice && e.hp > bv) { bv = e.hp; b = e; }
          if (b == null) foreach (var e in L) {
            if (e.elite || e.boss) continue;
            double n = 0; foreach (var o in L) if (Hypot(o.x - e.x, o.y - e.y) < B.r) n += eglTimes(k, o) > 0 ? 0.3 : 1;
            if (n > bv) { bv = n; b = e; }
          }
          k.px = k.bx; k.py = k.by; k.hit = false; if (b == null) return false;
          k.to = b.id; k.tx = b.x; k.ty = b.y + b.r * 0.6; return true;
        }
        static void eglStoop(Game s, Eagle k, CfgOmenEagle C) {   // it strikes
          var B = C.bird; double R = B.r * (k.big ? 1.2 : 1); int n = 0;
          for (int i = 0; i < s.enemies.Count; i++) {
            var e = s.enemies[i];
            if (!eglFair(e)) continue;
            double x = e.x - k.bx, y = e.y + e.r * 0.6 - k.by, d = Hypot(x, y); if (d >= R + e.r * 0.5) continue;
            if (e.eglI != k.id) { e.eglI = k.id; e.eglK = 0; } e.eglK++; n++;
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), B.daze * (e.elite ? 0.5 : 1));
            eglHurt(s, e, C, B.dmg, B.part, d > 0.01 ? x / d : k.ux, d > 0.01 ? y / d : k.uy, B.kb);
          }
          k.n += n; s.eglDive++; addFx(s, new Fx { type = "eglstoop", x = k.bx, y = k.by, a = k.ba, r = R, seed = (k.id * 7 + k.left) % 97, t = 0, life = 0.5 }); s.events.Add("eglstoop" + (int)(k.left % 2));
        }
        static void eglFly(Game s, Eagle k, CfgOmenEagle C, double dt) {
          var B = C.bird; double was = k.u; k.u += dt;
          if (k.u < 0) { double q = 1 + k.u / B.rise; k.bz = B.high * q * (2 - q); k.bx += k.ux * 30 * dt; k.by += k.uy * 30 * dt; return; }
          if (was < 0 && !eglAim(s, k, C)) k.left = 0;
          double T = B.gap;
          if (k.left > 0 && k.u < T / 2) {   // down on it
            double q = k.u / T * 2, w = q * q * (3 - 2 * q); var e = s.enemies.Find(o => o.id == k.to && !o.dead); if (e != null) { k.tx = e.x; k.ty = e.y + e.r * 0.6; }
            double x = k.px + (k.tx - k.px) * w, y = k.py + (k.ty - k.py) * w, dx = k.tx - k.px, dy = k.ty - k.py, d = Hypot(dx, dy);
            if (d > 1) { k.ux = dx / d; k.uy = dy / d; k.ba = Atan2(dy, dx); } k.bx = x; k.by = y; k.bz = B.high * (1 - q * q); return;
          }
          if (k.left > 0 && !k.hit) { k.hit = true; k.bx = k.tx; k.by = k.ty; k.bz = 0; eglStoop(s, k, C); }
          if (k.left > 0 && k.u < T) { double q = k.u / T * 2 - 1; k.bx = k.tx + k.ux * B.past * q; k.by = k.ty + k.uy * B.past * q; k.bz = B.high * q * (2 - q); return; }
          if (k.left > 0 && --k.left > 0) { k.u -= T; if (eglAim(s, k, C)) return; k.left = 0; }
          addFx(s, new Fx { type = "eglaway", x = k.bx, y = k.by, z = k.bz, a = k.ba, t = 0, life = 1.1 }); s.events.Add("eglaway"); eglRest(s, k, C);
        }
        static void eglCage(Game s, Eagle k, CfgOmenEagle C) {   // over the thickest knot, but not over him
          var G = C.cage; var h = s.hero; double foot = CONFIG.bog.foot; int bn = 0;
          var L = s.enemies.FindAll(e => eglFair(e) && !e.elite && !e.boss && Hypot(e.x - h.x, e.y - h.y) < G.far + G.r);
          k.r = G.r * (k.big ? G.wide : 1); k.cx = h.x + h.dirX * (k.r + G.clear); k.cy = h.y + foot + h.dirY * (k.r + G.clear);
          foreach (var e in L) {
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1), q = Min(G.far, Max(k.r + G.clear, d)) / d, cx = h.x + x * q, cy = h.y + foot + y * q; int n = 0;
            foreach (var o in L) if (Hypot(o.x - cx, o.y + o.r * 0.6 - cy) < k.r) n++;
            if (n > bn) { bn = n; k.cx = cx; k.cy = cy; }
          }
          k.st = "fall"; k.in_ = false;
        }
        static bool eglHeld(Eagle k, Foe e) => e.eglC == k.id && !e.dead && !e.under && e.lasso == null;
        static int eglBars(Game s, Eagle k, CfgOmenEagle C, double R) {   // whoever is in, or walks in, stays in; how many there are
          int n = 0;
          foreach (var e in s.enemies) {
            if (e.dead || e.elite || e.boss) continue;
            double x = e.x - k.cx, y = e.y + e.r * 0.6 - k.cy, d = Hypot(x, y);
            if (e.eglC == k.id) { n++; if (!eglHeld(k, e)) continue; e.eglT = s.t + 0.1; double m = Max(2, R - e.r * 0.8); if (d > m) { e.x -= x / d * (d - m); e.y -= y / d * (d - m); } continue; }
            if (k.st == "cage" && d < R && eglFair(e) && lassoable(e, 99)) { e.eglC = k.id; e.eglT = s.t + 0.1; n++; s.eglCaught++; k.n++; }
          }
          return n;
        }
        static void eagleStep(Game s, double dt) {
          var C = CONFIG.omen.eagle; var G = C.cage; var k = s.eagle; var h = s.hero;
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (eglFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need || T(h.fly)) { k.at = s.t + 0.5; return; }
            eglThrow(s, k, C); return;
          }
          if (k.st == "drop") { if (k.t >= C.air) { k.st = "spin"; k.t = 0; s.events.Add("eglland"); } return; }
          if (k.st == "spin") {
            double P = C.side + C.flip, was = k.t - dt, n0 = Floor((was + C.flip) / P), n1 = Floor((k.t + C.flip) / P);
            if (n1 > n0) s.events.Add("eglturn" + (int)eglSide(k, C));   // it turns over
            if (!T(h.fly) && h.hp > 0 && Hypot(k.x - h.x, k.y - h.y - CONFIG.bog.foot) < C.r) { eglTake(s, k, C, false); return; }
            if (k.t >= C.lie) eglTake(s, k, C, true);
            return;
          }
          if (k.st == "bird") { eglFly(s, k, C, dt); return; }
          if (k.st == "fall") {
            if (k.t < G.fall) return;
            k.st = "cage"; k.t = 0;
            for (int i = 0; i < s.enemies.Count; i++) { var e = s.enemies[i]; if ((e.elite || e.boss) && eglFair(e)) { double x = e.x - k.cx, y = e.y + e.r * 0.6 - k.cy, d = Hypot(x, y); if (d < k.r + e.r * 0.5) { if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), G.daze); eglHurt(s, e, C, 0, 0, d > 0.01 ? x / d : 1, d > 0.01 ? y / d : 0, G.kb); } } }   // they bend the bars aside, but not for nothing
            eglBars(s, k, C, k.r); addFx(s, new Fx { type = "eglslam", x = k.cx, y = k.cy, r = k.r, seed = k.id % 97, t = 0, life = 0.5 }); s.events.Add("eglslam");
            return;
          }
          k.in_ = Hypot(h.x - k.cx, h.y + CONFIG.bog.foot - k.cy) < k.r;
          if (k.st == "cage") {
            int n = eglBars(s, k, C, k.r); double hold = G.hold * (k.f < 1 ? C.weak : 1);
            if (n > 0 && Floor(k.t / 0.55) != Floor((k.t - dt) / 0.55)) s.events.Add("eglrattle");
            if (k.t >= hold) { k.st = "shut"; k.t = 0; s.events.Add("eglshut"); }
            return;
          }
          double q = Min(1, k.t / G.shut); eglBars(s, k, C, k.r + (8 - k.r) * q * q);   // the bars run together
          if (q < 1) return;
          for (int i = 0; i < s.enemies.Count; i++) {
            var e = s.enemies[i];
            if (e.eglC != k.id) continue;
            bool held = eglHeld(k, e); e.eglC = 0; e.eglT = 0; if (!held) continue;
            double a = e.id * 2.4; e.dazeT = Max(Or(e.dazeT, 0), G.daze); eglHurt(s, e, C, G.dmg * k.f, G.part * Min(k.f, 1.5), Cos(a), Sin(a), G.kb);
          }
          s.eglBest = Max(s.eglBest, k.n); addFx(s, new Fx { type = "eglclash", x = k.cx, y = k.cy, r = k.r, seed = k.id % 97, t = 0, life = 0.55 }); s.events.Add("eglclash");
          eglRest(s, k, C);
        }
    }
}
