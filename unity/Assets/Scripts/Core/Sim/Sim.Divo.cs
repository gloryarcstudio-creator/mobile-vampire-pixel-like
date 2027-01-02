// core.js: Птичница (C410): divFit, divRow, divAt, divSystem, divLure, divElbow, divStick, divDrop, divRing, divShake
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
        // Птичница: s.div, her wonder goose and the string behind it (DivGoose in State.cs). Those who stuck are held in `e.lasso`, ph 'div' {t, m the string's id, i the place in it}; a foe has e.divW, the last shake that struck it, and e.divB, till when it is not shoved again
        static bool divFit(Foe e) => lassoable(e, 99) && goatFair(e) && !T(e.bub) && !T(e.net) && !T(e.pile);   // a plain foe of any size
        static double divCap(Game s) => CONFIG.hero.divo.most + Floor(CONFIG.hero.divo.mostPer * s.t / 60);
        public static List<Foe> divRow(Game s) => s.enemies.Where(e => !e.dead && e.lasso != null && e.lasso.ph == "div" && e.lasso.m == s.div.id).OrderBy(e => e.lasso.i).ToList();
        public static (double x, double y) divAt(DivGoose P, double back) {   // where she was so far back
          var L = P.T; double d = P.D - back; int i = L.Count - 1; while (i > 0 && L[i][2] > d) i--;
          var a = L[i]; if (i + 1 >= L.Count || d <= a[2]) return (a[0], a[1]);
          var b = L[i + 1]; double k = (d - a[2]) / Or(b[2] - a[2], 1); return (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
        }
        static (double x, double y, double m) divNear(CfgHeroDivo K, double dt, double x, double y, (double x, double y) to) { double a = to.x - x, b = to.y - y, d = Hypot(a, b), m = Min(d, K.run * dt); return d > 0.01 ? (x + a / d * m, y + b / d * m, m) : (x, y, 0); }
        static void divSystem(Game s, double dt) {
          var K = CONFIG.hero.divo; var h = s.hero; var P = s.div ??= new DivGoose { st = "go", t = 0, id = 1, T = new List<double[]> { new[] { h.x - 300, h.y, -300 }, new[] { h.x, h.y, 0 } }, D = 0, gx = h.x - K.back, gy = h.y, mv = false, n = 0, at = -9, since = -9, go = -9, k = 0, cx = 0, cy = 0, hit = 0, el = 0 };
          var W = P.T; var q = W[W.Count - 1]; double go = Hypot(h.x - q[0], h.y - q[1]); P.t += dt;
          if (go > 0) {
            P.D += go; if (W.Count < 3 || P.D - W[W.Count - 2][2] >= 3) W.Add(new[] { h.x, h.y, P.D }); else { q[0] = h.x; q[1] = h.y; q[2] = P.D; }
            while (W.Count > 2 && W[1][2] < P.D - K.back - K.step * (K.most + 12)) W.RemoveAt(0);
          }
          if (P.st == "shake") { h.iframes = Max(h.iframes, K.guard); divShake(s, K, P); return; }
          { var g = divNear(K, dt, P.gx, P.gy, divAt(P, K.back)); P.gx = g.x; P.gy = g.y; P.mv = g.m > 0.15; }
          var L = P.n > 0 ? divRow(s) : new List<Foe>(); P.n = L.Count;
          for (int i = 0; i < L.Count; i++) { var e = L[i]; var g = divNear(K, dt, e.x, e.y, divAt(P, K.back + K.step * (i + 1))); e.lasso.i = i; e.x = g.x; e.y = g.y; }
          if (P.st == "rest") { if (P.t >= K.rest) { P.st = "go"; P.t = 0; s.events.Add("divready"); } return; }
          if (clackBusy(s)) { if (P.n > 0) divDrop(s, K, P, L); return; }
          if (P.n > 0) {
            foreach (var z in s.hazards) if (flyingShot(z)) foreach (var e in L) if (Hypot(z.x - e.x, z.y - e.y) < e.r + z.r + 1) { z.dead = true; e.flash = 0.1; s.divShots++; addFx(s, new Fx { type = "goatshot", x = z.x, y = z.y, tx = -Or(z.vx, 0) / 200, ty = -Or(z.vy, 0) / 200, t = 0, life = 0.4 }); s.events.Add("blowoff"); break; }
            var o = L[L.Count - 1];
            if (P.n >= K.need && s.t - P.since > K.least && (P.n > K.need || o.lasso.t > 0.5)) {
              double d = Hypot(o.x - h.x, o.y - h.y) - h.r - o.r; if (d < K.@catch) { divRing(s, K, P, L); return; }
              if (d < K.lee * (K.back + K.step * P.n)) h.iframes = Max(h.iframes, 0.1);   // she has turned round for the tail: nobody gets at her
            }
            if (s.t - P.since > K.hold) { divDrop(s, K, P, L); return; }
          }
          if (P.n < divCap(s)) { divLure(s, K, P, L, dt); if (s.t - P.at >= K.beat) divStick(s, K, P, L); } else if ((P.el -= dt) <= 0) { P.el = K.full.every; divElbow(s, K, L); }
        }
        static void divLure(Game s, CfgHeroDivo K, DivGoose P, List<Foe> L, double dt) {   // gold! whoever is near the goose or the last of them makes for it
          var o = L.Count > 0 ? L[L.Count - 1] : null; double gx = P.gx, gy = P.gy, ox = o != null ? o.x : 0, oy = o != null ? o.y : 0;
          for (int j = 0; j < (o != null ? 2 : 1); j++) {
            double ax = j == 0 ? gx : ox, ay = j == 0 ? gy : oy; int i = j;
            forEnemiesNear(s, ax, ay, K.lure + 30, e => {
              double d = Hypot(e.x - ax, e.y - ay); if (d > K.lure || d < 2 || i > 0 && Hypot(e.x - gx, e.y - gy) <= d || i == 0 && o != null && Hypot(e.x - ox, e.y - oy) < d || !divFit(e) || e.dazeT > 0) return;
              double m = Min(d, K.pull * dt); e.x += (ax - e.x) / d * m; e.y += (ay - e.y) / d * m;
            });
          }
        }
        static void divElbow(Game s, CfgHeroDivo K, List<Foe> L) {   // no room: they shove the rest aside
          var F = K.full; var src = s.dmgSrc; double k0 = s.kills, dmg = K.dmg * (1 + K.grow * s.t / 60) * F.part; var hit = new List<(Foe m, double x, double y)>();
          foreach (var e in L) forEnemiesNear(s, e.x, e.y, e.r + F.pad + 30, m => { double d = Hypot(m.x - e.x, m.y - e.y); if (d < e.r + m.r + F.pad && !(m.divB > s.t) && goatFair(m) && m.lasso == null) { m.divB = s.t + F.again; hit.Add((m, (m.x - e.x) / Or(d, 1), (m.y - e.y) / Or(d, 1))); } });
          if (hit.Count == 0) return;
          s.dmgSrc = null; foreach (var (m, x, y) in hit) if (!m.dead) { s.divShoved++; damageEnemy(s, m, dmg, x, y, m.boss ? 0 : F.kb); }
          s.dmgSrc = src; s.divKills += s.kills - k0; s.events.Add("divelbow");
        }
        static void divStick(Game s, CfgHeroDivo K, DivGoose P, List<Foe> L) {   // who touches them, and where
          Foe o = null; double bd = 1e9; int at = 0;
          for (int i = 0; i <= L.Count; i++) {
            double x = i > 0 ? L[i - 1].x : P.gx, y = i > 0 ? L[i - 1].y : P.gy, r = i > 0 ? L[i - 1].r : K.goose; int here = i;
            forEnemiesNear(s, x, y, r + K.touch + 30, e => { double d = Hypot(e.x - x, e.y - y) - e.r - r; if (d < K.touch && d < bd && divFit(e)) { bd = d; o = e; at = here; } });
          }
          if (o == null) return;
          for (int i = at; i < L.Count; i++) L[i].lasso.i = i + 1;
          o.lasso = new Lasso { ph = "div", t = 0, m = P.id, i = at }; o.under = true; o.kbx = o.kby = 0; o.slowT = 0; o.state = null;
          if (P.n == 0) P.since = s.t; P.n++; P.at = s.t; s.divStuck++; s.divMost = Max(s.divMost, P.n);
          addFx(s, new Fx { type = "divstick", x = o.x, y = o.y, t = 0, life = 0.45 });
          s.events.Add("divstick" + Min(8, P.n)); if (P.n == K.need) s.events.Add("divset"); if (P.n == divCap(s)) s.events.Add("divfull");
        }
        static void divDrop(Game s, CfgHeroDivo K, DivGoose P, List<Foe> L) {   // they come off by themselves
          foreach (var e in L) skpFree(e, K.loose);
          s.divLoose += L.Count; P.n = 0; P.id++; P.st = "rest"; P.t = 0; s.events.Add("divloose");
        }
        static void divRing(Game s, CfgHeroDivo K, DivGoose P, List<Foe> L) {   // she has caught the tail
          var h = s.hero; double x = 0, y = 0; foreach (var e in L) { x += e.x; y += e.y; }
          P.cx = x / L.Count; P.cy = y / L.Count; P.st = "shake"; P.t = 0; P.k = 0; P.hit = 0; P.n = L.Count; s.divN++; P.go = s.t + K.dart; h.iframes = Max(h.iframes, K.guard);
          addFx(s, new Fx { type = "divring", x = P.cx, y = P.cy, n = L.Count, t = 0, life = 0.7 }); s.events.Add("divring");
        }
        static void divShake(Game s, CfgHeroDivo K, DivGoose P) {
          var L = divRow(s); var h = s.hero; double k0 = s.kills;
          while (L.Count > 0 && P.t >= P.k * K.ripple) {
            var e = L[L.Count - 1]; L.RemoveAt(L.Count - 1); double dmg = K.dmg * (1 + K.grow * s.t / 60) * (1 + K.row * P.n); var all = new List<Foe>(); var src = s.dmgSrc; e.lasso = null; e.under = false; s.divFlew++;
            forEnemiesNear(s, e.x, e.y, K.r + 34, m => { if (m != e && m.divW != P.id && goatFair(m) && m.lasso == null && Hypot(m.x - e.x, m.y - e.y) < K.r + m.r * 0.6) all.Add(m); });
            s.dmgSrc = null; all.Add(e); P.hit += all.Count; s.divHits += all.Count;
            foreach (var m in all) {
              if (m.dead) continue;
              double ox = m == e ? P.cx : e.x, oy = m == e ? P.cy : e.y, a = m.x - ox, b = m.y - oy, d = Or(Hypot(a, b), 1); m.divW = P.id;
              if (!m.boss) m.dazeT = Max(Or(m.dazeT, 0), K.daze * (m.elite ? 0.4 : 1));
              damageEnemy(s, m, dmg * (m == e ? K.self : m.boss ? K.boss : m.elite ? K.big : 1), a / d, b / d, K.kb);
            }
            s.dmgSrc = src; addFx(s, new Fx { type = "divpop", x = e.x, y = e.y, r = K.r, k = P.k, seed = (s.divFlew * 13) % 97, t = 0, life = 0.5 }); s.events.Add("divpop" + Min(9, P.k)); P.k++;
          }
          s.divKills += s.kills - k0;
          if (L.Count > 0) return;
          s.divBest = Max(s.divBest, P.hit); double v = h.hp > 0 ? Min(h.maxHp - h.hp, K.mend * P.k) : 0;
          if (v > 0) { h.hp += v; s.divMend += v; if (v >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 }); }
          P.n = 0; P.id++; P.st = "rest"; P.t = 0; s.events.Add("divdone");
        }
    }
}
