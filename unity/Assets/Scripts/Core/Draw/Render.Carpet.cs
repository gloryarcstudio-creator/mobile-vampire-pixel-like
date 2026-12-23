// render.js: Шальной ковёр (C298): rugLift, riderLift, drawCarpet, rugMark, drawRug, rugFlight, its effects
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Шальной ковёр (ENEMIES.carpet.rides): how high the carpet flies, how high one of its riders is, the carpet itself, the
        // place it will come down on, and the tame one on the ground
        static double rugLift(Foe a, EnemyDefRides K, double t, bool ice) {
          double top = K.high * PPU, bob = ice ? 0 : Sin(t * 3 + a.phase) * 1.6;
          if (a.state == "load") return 1 + (1 - a.stateT / K.load) * 2;
          if (a.state == "fly") { double q = Min(1, (K.@long - a.stateT) / K.up); return 3 + (top - 3) * q * (2 - q) + bob * q; }
          if (a.state == "land") { double q = Min(1, Max(0, a.stateT) / K.down); return top * q * (2 - q) + bob * q; }
          return a.state == "off" ? 0 : (a.state == "seek" ? 4 : 9) + bob;
        }
        static double riderLift(Game s, Foe a) {
          var K = ENEMIES["carpet"].rides;
          if (a.rideP == "fall") { double q = 1 - a.rideT / K.drop; return Round((K.high * PPU + 6) * (1 - q * q)); }
          if (a.rideP == "off") { double q = 1 - a.rideT / K.hop; return Round((1 - q) * 4 + Sin(PI * q) * 9); }
          if (a.rideP == "up") { double q = 1 - a.rideT / K.load, u = Max(0, Min(1, q * 1.6 - a.rideI * 0.2)); return Round(u * 6 + Sin(PI * u) * 10); }
          var c = s.enemies.Find(e => e.id == a.ride);
          return c != null ? Round(rugLift(c, K, s.t, s.freezeT > 0)) + 5 + (s.freezeT > 0 ? 0 : Round(Sin(s.t * 9 + a.rideI * 2.1) * 1.2)) : 0;
        }
        static void drawCarpet(Game s, Foe a, EnemyDef d, double sx, double sy, bool ice) {
          var K = d.rides; double z = Round(rugLift(a, K, s.t, ice)), gy = sy + 9; bool flat = a.state == "load" || a.state == "off", flip = a.cdx < 0, fast = a.state == "fly" || a.state == "land" || a.state == "seek";
          pxEllipse(l, sx, gy, Round(19 - z * 0.25), Max(2, Round(6 - z * 0.08)), $"rgba(20,8,20,{(0.42 - z * 0.006).toFixed(3)})");
          if (fast && !ice) {   // threads of gold trail off its fringe
            double v = Or(Hypot(a.cdx, a.cdy), 1), ux = a.state == "land" ? a.landX - a.x : a.cdx, uy = a.state == "land" ? a.landY - a.y : a.cdy, ul = Or(Hypot(ux, uy), v);
            for (int i = 0; i < 10; i++) {
              double q = (s.t * 2.6 + i / 10.0) % 1, x = Round(sx - ux / ul * (16 + q * 26) + (hash(i, 3) - 0.5) * 26), y = Round(sy + 6 - z - uy / ul * (6 + q * 26) + (hash(i, 5) - 0.5) * 10 + q * 5);
              l.globalAlpha = 0.85 * (1 - q); l.fillStyle = i % 3 != 0 ? "#ffd870" : "#fff6cc"; l.fillRect(x, y, q < 0.5 ? 2 : 1, 1);
            }
            l.globalAlpha = 1;
          }
          double jit = a.fearT > 0 && !ice && Floor(s.t * 20 + a.id) % 3 == 0 ? 1 : 0;
          spr("carpet", flat ? 6 : ice ? 0 : Floor(s.t * (fast ? 13 : 7) + a.phase), sx + jit, sy + 5 - z, flip, a.flash > 0 && !a.soft ? "white" : ice ? "ice" : a.slowT > 0 && a.slowBy == "ice" ? "frost" : null);
          if (a.flash > 0 && a.soft) spr("carpet", flat ? 6 : Floor(s.t * (fast ? 13 : 7) + a.phase), sx, sy + 5 - z, flip, "white", 0.4 * Min(1, a.flash / 0.1));
        }
        static void rugMark(Game s, Foe a, EnemyDefRides K, Func<double, double> X, Func<double, double> Y) {   // a red rug drawn in light on the sand, its lines closing in as the carpet comes down
          double cx = Round(X(a.landX)), cy = Round(Y(a.landY)) + 9, k = 1 - Max(0, a.stateT) / K.@lock, w = 25, hh = 9, g = Round((1 - k) * 16); bool hot = a.stateT < 0.32 && Floor(s.t * 16) % 2 != 0;
          l.fillStyle = $"rgba(170,20,30,{(0.12 + 0.22 * k).toFixed(3)})"; l.fillRect(cx - w, cy - hh, w * 2, hh * 2);
          foreach (var (o, col) in new[] { (1, "rgba(50,8,14,0.6)"), (0, hot ? "rgba(255,240,200,0.95)" : $"rgba(255,92,72,{(0.55 + 0.4 * k).toFixed(3)})") }) {
            l.fillStyle = col;
            l.fillRect(cx - w, cy - hh + o, w * 2, 1); l.fillRect(cx - w, cy + hh - 1 + o, w * 2, 1);
            for (int i = 0; i < 5; i++) { double y = cy - hh + 1 + i * 4 + o; l.fillRect(cx - w - 4, y, 4, 1); l.fillRect(cx + w, y, 4, 1); }   // the fringe
            for (int i = 0; i <= 7; i++) { l.fillRect(cx - i * 2 - 1, cy - 7 + i + o, 2, 1); l.fillRect(cx + i * 2 - 1, cy - 7 + i + o, 2, 1); l.fillRect(cx - i * 2 - 1, cy + 7 - i + o, 2, 1); l.fillRect(cx + i * 2 - 1, cy + 7 - i + o, 2, 1); }   // the medallion
            if (g > 1) foreach (var (sg, tg) in new[] { (-1, -1), (1, -1), (-1, 1), (1, 1) }) { double x = cx + sg * (w + g), y = cy + tg * (hh + Round(g * 0.5)) + o; l.fillRect(sg > 0 ? x - 6 : x, y, 6, 1); l.fillRect(sg > 0 ? x - 1 : x, tg > 0 ? y - 3 : y, 1, 4); }   // corners closing in
          }
        }
        static void drawRug(Game s, Rug r, Func<double, double> X, Func<double, double> Y) {
          var K = ENEMIES["carpet"].rides; double sx = Round(X(r.x)), gy = Round(Y(r.y));
          if (sx < -40 || gy < -50 || sx > W + 40 || gy > H + 40) return;
          if (r.t < K.drop) {   // fluttering down
            double q = r.t / K.drop, z = Round(K.high * PPU * (1 - q * q));
            pxEllipse(l, sx, gy, 14 + Round(q * 5), 5, "rgba(20,8,20,0.35)");
            spr("carpet", Floor(s.t * 22), sx + Round(Sin(q * 9) * 3 * (1 - q)), gy - 6 - z, r.flip);
            return;
          }
          double left = K.rug.life - r.t; bool blink = left < 2 && Floor(s.t * 7) % 2 != 0; double puls = 0.5 + 0.5 * Sin(s.t * 4), up = Floor((s.t * 1.1 % 1) * 6);
          l.globalCompositeOperation = "lighter"; glow(sx, gy - 2, 30, "rgba(255,206,96,A)", (0.2 + 0.14 * puls) * (blink ? 0.4 : 1)); l.globalCompositeOperation = "source-over";
          spr("carpet", 6, sx, gy - 6, r.flip, null, blink ? 0.6 : 1);
          for (int i = 0; i < 6; i++) { double q = (s.t * 0.7 + i / 6.0) % 1; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffe694" : "#fffbe0"; l.fillRect(Round(sx - 20 + hash(i, r.n) * 40), Round(gy - 4 + (hash(i, r.n + 9) - 0.5) * 8 - q * 14), 1, 2); }
          l.globalAlpha = 1;
          if (s.hero.fly == null) foreach (var (o, col) in new[] { (1, "#3a1c08"), (0, "#ffe694") }) { l.fillStyle = col; for (int j = 0; j < 2; j++) for (int i = 0; i < 4; i++) { double y = gy - 20 - up + j * 4 + i + o; l.fillRect(sx - i - 1, y, 2, 1); l.fillRect(sx + i - 1, y, 2, 1); } }   // two chevrons pointing up over it: step on
        }
        static void rugFlight(Game s, double sx, double sy, double gy) {   // under the hero"s feet, sparks streaming off the fringe
          var h = s.hero; double z = gy - sy;
          pxEllipse(l, sx, gy + 13, Max(10, 19 - Round(z * 0.2)), 5, "rgba(20,8,20,0.32)");
          for (int i = 0; i < 16; i++) {
            double q = (s.t * 3 + i / 16.0) % 1;
            l.globalAlpha = 0.95 * (1 - q); l.fillStyle = i % 3 != 0 ? "#ffd870" : "#fff6cc";
            l.fillRect(Round(sx - h.dashX * (12 + q * 34) + (hash(i, 7) - 0.5) * 28), Round(sy + 13 - h.dashY * (4 + q * 34) + (hash(i, 11) - 0.5) * 10 + q * 4), q < 0.5 ? 2 : 1, q < 0.3 ? 2 : 1);
          }
          l.globalAlpha = 1;
          l.globalCompositeOperation = "lighter"; glow(sx, sy + 12, 26, "rgba(255,206,96,A)", 0.3); l.globalCompositeOperation = "source-over";
          spr("carpet", Floor(s.t * 15), sx, sy + 13, h.dashX < 0);
        }
        static void rugFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
              if (f.type == "rugland") {   // Шальной ковёр comes down: sand puffs out from under its edges
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 10;
            l.globalAlpha = (1 - k) * 0.9;
            for (int i = 0; i < 18; i++) {
              double a = i / 18 * PI * 2, R = 20 + k * 16, x = Round(cx + Cos(a) * R), y = Round(cy + Sin(a) * R * 0.42 - Sin(PI * k) * 4);
              l.fillStyle = i % 2 != 0 ? "#f2d8a0" : "#c89a5a"; l.fillRect(x - 1, y, k < 0.5 ? 3 : 2, k < 0.4 ? 2 : 1);
            }
            l.globalAlpha = 1;
              } else {   // a tame one comes apart into gold thread
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) - 6;
            spr("carpet", 6, cx, cy, f.flip, null, Max(0, 1 - k * 1.8));
            for (int i = 0; i < 24; i++) { double u = hash(i, 21), x = Round(cx - 20 + u * 40 + Sin(k * 6 + i) * 2), y = Round(cy - 5 + hash(i, 23) * 12 - k * (8 + hash(i, 25) * 16)); l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#ffd870" : "#d8504c"; l.fillRect(x, y, 2, 1); }
            l.globalAlpha = 1;
          }
        }
    }
}
