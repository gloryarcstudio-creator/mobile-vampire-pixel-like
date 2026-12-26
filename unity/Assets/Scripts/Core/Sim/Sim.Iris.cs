// core.js: Радуга (C327): irisFit, irisSpot, irisSide, irisStep, irisRide, frogHold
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
        // Радуга (CONFIG.omen.iris). s.iris: the rainbow (see State.cs); on a foe e.irisT how long it has been on its way over, e.frogT s it is a frog yet
        static bool irisFit(Foe o) => feastFit(o) && !(o.feastT > 0) && !T(o.under);
        static bool irisSpot(Game s, Iris k) {   // the thickest knot he can see; true if it is worth a rainbow
          var C = CONFIG.omen.iris; var h = s.hero; var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.reach, e => { if (Hypot(e.x - h.x, e.y - h.y) < C.reach && irisFit(e) && !e.boss) L.Add(e); });
          double best = C.need - 1;
          for (int i = 0; i < L.Count; i += (L.Count + 29) / 30) {
            double n = 0;
            if (Abs(L[i].x - h.x) > s.view.w / 2 - C.edge || Abs(L[i].y - h.y) > s.view.h / 2 - C.edge) continue;
            foreach (var o in L) if (Hypot(o.x - L[i].x, (o.y - L[i].y) / C.squash) < C.r) n++;
            if (n > best) { best = n; k.ax = L[i].x; k.ay = L[i].y; }
          }
          if (best < C.need) return false;
          // the other foot: across the screen on the side with more room, leaning so that the way under lies `off` ahead of him
          double W = s.view.w / 2 - C.edge, H = s.view.h / 2 - C.edge, m = k.ax > h.x ? -1 : 1, X = Min(C.span, W + (h.x - k.ax) * m), low = 1e9;
          for (int i = -4; i <= 4; i++) {
            double Y = i / 4.0 * C.lean * X, l = Hypot(X, Y), nx = -Y / l, ny = X * m / l, d = (k.ax - h.x) * nx + (k.ay - h.y) * ny, v = h.dirX * nx + h.dirY * ny;
            double q = ((h.x - k.ax) * X * m + (h.y - k.ay) * Y) / (l * l), p = Abs((Abs(v) < 0.2 ? Abs(d) : d * Sign(v)) - C.off) + (q < 0.2 || q > 0.8 ? 40 : 0) + Abs(i);
            if (p < low && Abs(k.ay + Y - h.y) <= H) { low = p; k.bx = k.ax + X * m; k.by = k.ay + Y; }
          }
          return low < 1e9;
        }
        static double irisSide(Iris k, Hero h) => (k.bx - k.ax) * (h.y - k.ay) - (k.by - k.ay) * (h.x - k.ax) < 0 ? -1 : 1;
        internal static void irisStep(Game s, double dt) {
          var C = CONFIG.omen.iris; var k = s.iris; var h = s.hero;
          if (s.irisMight > 0 && (s.irisMight -= dt) <= 0) { s.irisMight = 0; recalcStats(s); s.events.Add("irisdim"); }
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            if (!irisSpot(s, k)) { k.at = s.t + C.again; s.irisMiss++; return; }
            k.st = "rise"; k.t = 0; k.id = ++s.irisSeq; k.n = k.@out = 0; k.gulp = 0; k.passed = false; k.side = irisSide(k, h); k.at = s.t + C.every; s.irisN++;
            s.events.Add("irisrise");
            return;
          }
          if (!k.passed) {   // he runs under it: from one side of the line between its feet to the other
            double a = irisSide(k, h), dx = k.bx - k.ax, dy = k.by - k.ay, q = ((h.x - k.ax) * dx + (h.y - k.ay) * dy) / (dx * dx + dy * dy);
            if (a != k.side && q > 0.06 && q < 0.94 && !(k.st == "rise" && q > k.t / C.rise)) {
              k.passed = true; s.irisPass++; s.irisMight = C.glow; recalcStats(s);
              addFx(s, new Fx { type = "irispass", x = h.x, y = h.y, t = 0, life = 0.8 }); s.events.Add("irispass");
            }
            k.side = a;
          }
          if (k.st == "rise") { if (k.t >= C.rise) { k.st = "drink"; k.t = 0; } return; }
          if (k.st == "drink") {
            Foe b = null; double bd = C.r;
            forEnemiesNear(s, k.ax, k.ay, C.r * C.draw + 8, e => {
              if (e.boss || !irisFit(e)) return;
              double x = k.ax - e.x, y = k.ay - e.y, d = Hypot(x, y / C.squash);
              if (d < C.r * C.draw && d > 3) { double m = Min(d, C.pull * (e.elite ? 0.5 : 1) * dt) / d; e.x += x * m; e.y += y * m; }   // it draws them in
              if (d < bd) { bd = d; b = e; }
            });
            if ((k.gulp -= dt) <= 0 && b != null && k.n < C.most) {
              k.gulp = C.gulp; b.irisT = 1e-6; b.irisN = k.id; b.irisK = k.n++; b.under = true; b.state = null; b.kbx = b.kby = 0; s.irisDrunk++; s.irisBest = Max(s.irisBest, k.n);
              s.events.Add("irisgulp" + JsNum.ToString(k.n % 3));
            }
            if (k.t >= C.drink || k.n >= C.most) { k.st = "fade"; k.t = 0; }
            return;
          }
          if (k.t >= C.ride + C.fade) { k.st = "rest"; k.t = 0; s.events.Add("irisfade"); }
        }
        static void irisRide(Game s, Foe e, double dt) {   // up one side and down the other
          var C = CONFIG.omen.iris; var k = s.iris; bool on = k != null && k.id == e.irisN && k.st != "rest";
          if (e.flash > 0) e.flash -= dt;
          e.kbx = e.kby = 0; e.irisT += dt;
          if (on && e.irisT < C.ride) { double q = e.irisT / C.ride; e.x = k.ax + (k.bx - k.ax) * q; e.y = k.ay + (k.by - k.ay) * q; return; }
          double a = e.irisK * 2.39996 + e.irisN, d = 3 + 4.4 * Sqrt(e.irisK); var src = s.dmgSrc;   // out it falls, a frog
          if (on) { e.x = k.bx + Cos(a) * d; e.y = k.by + Sin(a) * d * C.squash; k.@out++; }
          e.irisT = 0; e.under = false; e.frogT = C.frog * (e.elite ? C.elite : 1); e.frogC = e.irisK % 7; e.frogH = -0.3 * s.rng(); e.frogX = Cos(a); e.frogY = Sin(a); s.frogN++;
          addFx(s, new Fx { type = "irisplop", x = e.x, y = e.y, n = e.frogC, t = 0, life = 0.45 });
          if (s.t - s.irisSnd > 0.07) { s.irisSnd = s.t; s.events.Add("irisplop" + JsNum.ToString(e.irisK % 3)); }
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          damageEnemy(s, e, C.dmg * enemyHpMul(s), 0, 0, 0);
          s.dmgSrc = src;
          if (e.dead) s.irisKills++;
        }
        static void frogHold(Game s, Foe e, double dt) {   // hop, sit, hop
          var C = CONFIG.omen.iris;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (e.jinxT > 0) e.jinxT -= dt;
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (s.freezeT > 0) return;   // Ледяная печать
          if ((e.frogT -= dt) <= 0) {   // itself again, and none too sure of it
            e.frogT = 0; e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            addFx(s, new Fx { type = "irisback", x = e.x, y = e.y, n = e.frogC, t = 0, life = 0.4 });
            if (s.t - s.frogSnd > 0.12) { s.frogSnd = s.t; s.events.Add("frogback"); }
            return;
          }
          e.frogH += dt;
          if (e.frogH > C.hop / 2) { double v = C.leap / (C.hop / 2) * dt; e.x += e.frogX * v; e.y += e.frogY * v * C.squash; }
          if (e.frogH >= C.hop) {   // down: sit, and look where to next
            double a = s.rng() * PI * 2;
            e.frogH = -0.35 * s.rng(); e.frogX = Cos(a); e.frogY = Sin(a);
            if (s.t - s.frogSnd > 0.22 && inSight(s, e)) { s.frogSnd = s.t; s.events.Add("frogcroak" + JsNum.ToString(e.frogC % 3)); }
          }
        }
    }
}
