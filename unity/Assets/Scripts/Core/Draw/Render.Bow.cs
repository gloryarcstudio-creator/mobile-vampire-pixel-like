// render.js: Тугой лук (C364): bowWay, bowGround, bowStand, bowAir, bowFx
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
        // `bowGround`: the line he would shoot along, growing as he draws, golden at the full, and then which way to turn; shadows; `bowAir`: the bow over his shoulder,
        // the arrows on the wing; `bowStand`: a faithful arrow in the ground, among the foes; `bowFx`: the string let go, an arrow going through a foe
        static double bowWay(double a) => ((Round(a / PI * 8) % 16) + 16) % 16;
        static void bowGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double x = X(h.x), y = Y(h.y) + 2;
          if (s.bowRush > s.t && h.fly == null) {   // flung on by the string: golden wind off his back
            double k = (s.bowRush - s.t) / BOW.rushT, n = Or(Hypot(h.dirX, h.dirY), 1), ux = h.dirX / n, uy = h.dirY / n;
            for (int i = 0; i < 7; i++) {
              double j = (i - 3) * 3.4, q = (s.t * 4.5 + hash(i, 71)) % 1, d = 8 + q * 26, L = 7 + 9 * hash(i, 73);
              l.globalAlpha = Min(1, k * 2.5) * (1 - q); l.strokeStyle = i % 2 != 0 ? "#fff6c0" : "#ffc048"; l.lineWidth = i % 3 != 0 ? 1 : 2;
              l.beginPath(); l.moveTo(x - ux * d - uy * j, y - uy * d + ux * j); l.lineTo(x - ux * (d + L) - uy * j, y - uy * (d + L) + ux * j); l.stroke();
            }
            l.globalAlpha = 1;
          }
          foreach (var w in s.weapons) {
            if (w.arrows == null) continue;
            var B = w.bow; var ws = w.st; bool full = B.p >= 1; double n = Max(1, ws.count);
            if (B.p > BOW.min && h.fly == null) {
              double len = ws.len * s.stats.area * (BOW.near + (1 - BOW.near) * B.p) * PPU, puls = 0.5 + 0.5 * Sin(s.t * 22), q = Min(1, (B.p - BOW.min) / 0.2);
              for (int i = 0; i < n; i++) {   // chalk dashes running out along the line
                double a = B.a + (i - (n - 1) / 2) * BOW.fan, c = Cos(a), u = Sin(a);
                for (double d = 26 + (s.t * 60) % 12; d < len; d += 12) {
                  double e = Min(1, (len - d) / 40) * q;
                  l.globalAlpha = e * (full ? 0.95 : 0.65); l.strokeStyle = "rgba(30,18,40,0.6)"; l.lineWidth = full ? 4 : 3; l.beginPath(); l.moveTo(x + c * d, y + u * d); l.lineTo(x + c * (d + 6), y + u * (d + 6)); l.stroke();
                  l.strokeStyle = full ? puls > 0.5 ? "#fff6c0" : "#ffd040" : "#e6ecff"; l.lineWidth = full ? 2 : 1; l.beginPath(); l.moveTo(x + c * d, y + u * d); l.lineTo(x + c * (d + 6), y + u * (d + 6)); l.stroke();
                }
              }
              if (full) for (int m = -1; m <= 1; m += 2) {   // turn: this way or that
                double a = Atan2(B.uy, B.ux), r = 25 + 3 * puls, a0 = a + m * 0.35, a1 = a + m * (0.95 + 0.12 * puls), px = x + Cos(a1) * r, py = y - 4 + Sin(a1) * r, t = a1 + m * PI / 2;
                foreach (var (c, lw) in new (string, double)[] { ("#5a2c08", 5), ("#ffd040", 2) }) {
                  l.globalAlpha = 0.95; l.strokeStyle = c; l.lineWidth = lw; l.beginPath(); l.arc(x, y - 4, r, Min(a0, a1), Max(a0, a1)); l.stroke();
                  l.beginPath(); l.moveTo(px - Cos(t - 0.7) * 6, py - Sin(t - 0.7) * 6); l.lineTo(px + Cos(t) * 2, py + Sin(t) * 2); l.lineTo(px - Cos(t + 0.7) * 6, py - Sin(t + 0.7) * 6); l.stroke();
                }
              }
              l.globalAlpha = 1;
            }
            foreach (var o in w.arrows) if (o.st != "stuck") pxEllipse(l, X(o.x), Y(o.y) + 7, 7, 3, "rgba(12,6,20,0.34)");
          }
        }
        static void bowStand(Game s, BowArrow o, Func<double, double> X, Func<double, double> Y) {
          double x = X(o.x), y = Y(o.y) + 6, k = Max(0, 1 - o.t / 0.5), f = k > 0 ? 1 + Floor(o.t * 28) % 4 : Floor(s.t * 2 + o.id) % 6;
          if (x < -20 || y < -30 || x > W + 20 || y > H + 30) return;
          pxEllipse(l, x - 2, y, 6, 3, "rgba(12,6,20,0.4)");
          spr("bowstuck", f, x + 3, y - 10, false, false, Min(1, (BOW.stay - o.t) / 0.6));
          if (Floor(s.t * 3 + o.id * 0.7) % 4 == 0) { l.fillStyle = "#fff6c0"; double u = Round(x + 6 + (o.id % 3)), v = Round(y - 22 + (o.id % 4)); l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
        }
        static void bowAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var w in s.weapons) {
            if (w.arrows == null) continue;
            var B = w.bow; int king = WEAPONS[w.id].evolved ? 1 : 0;
            foreach (var o in w.arrows) {
              if (o.st == "stuck") continue;
              double ax = X(o.x), ay = Y(o.y) - 5 - (o.st == "home" ? Min(1, o.t * 8) * 3 : 0), k = king > 0 ? 2 : o.gold, a = Atan2(o.uy, o.ux), L = Min(o.st == "home" ? o.t * BOW.back : o.run, 26 + 34 * o.p) * PPU * 0.6;
              foreach (var (c, lw, al, m) in k > 0 ? new (string, double, double, double)[] { ("#ff9a2a", 5, 0.35, 1), ("#ffe07a", 3, 0.6, 0.75), ("#ffffff", 1, 0.95, 0.55) } : new (string, double, double, double)[] { ("#a8c0ec", 3, 0.35, 1), ("#ffffff", 1, 0.8, 0.7) }) { l.globalAlpha = al; l.strokeStyle = c; l.lineWidth = lw; l.beginPath(); l.moveTo(ax - o.ux * 8, ay - o.uy * 8); l.lineTo(ax - o.ux * (8 + L * m), ay - o.uy * (8 + L * m)); l.stroke(); }
              if (k > 0) for (int i = 0; i < 6; i++) { double q = 8 + L * hash(i, o.id % 89) * 1.2, j = (hash(i, o.id % 83 + 7) - 0.5) * 9; l.globalAlpha = 0.9 * (1 - q / (L * 1.3 + 10)); l.fillStyle = i % 2 != 0 ? "#fff6c0" : "#ffb03a"; l.fillRect(Round(ax - o.ux * q - o.uy * j), Round(ay - o.uy * q + o.ux * j), 2, 2); }
              l.globalAlpha = 1; spr("bowarrow", k * 16 + bowWay(a), ax, ay);
            }
            if (h.fly != null || B.p <= 0 && B.t > 0.5) continue;
            double d = B.p <= 0 ? 0 : 1 + Min(2, Floor(B.p * 2.999)), x = X(h.x) + Cos(B.a) * 13, y = Y(h.y) - 3 + Sin(B.a) * 13; bool full = B.p >= 1; double sh = full ? Round(Sin(s.t * 70) * 0.7) : 0, jolt = B.p <= 0 && B.t < 0.12 ? Sin(B.t * 90) * 2 : 0;
            if (full) { l.globalCompositeOperation = "lighter"; glow(x, y, 26, "rgba(255,200,80,A)", 0.45 + 0.2 * Sin(s.t * 22)); l.globalCompositeOperation = "source-over"; }
            spr("bow", king * 64 + bowWay(B.a) * 4 + d, x + sh + Cos(B.a) * jolt, y + Sin(B.a) * jolt, false, full && B.full < 0.06, B.p <= 0 ? Min(1, (0.5 - B.t) / 0.2) : 1);
            if (full) { double q = Min(1, B.full / 0.3), u = x + Cos(B.a) * 15, v = y + Sin(B.a) * 15, r = 3 + 6 * Sin(q * PI); l.fillStyle = "#ffffff"; if (q < 1) { l.fillRect(Round(u - r), Round(v), Round(r * 2 + 1), 1); l.fillRect(Round(u), Round(v - r), 1, Round(r * 2 + 1)); } }   // a gleam runs over the point
          }
        }
        static void bowFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y) - 4, c = Cos(f.a), u = Sin(f.a); bool gold = T(f.k);
          if (f.type == "bowloose") {
            double r = (10 + 22 * e) * (0.6 + 0.4 * f.n);
            foreach (var (col, lw) in gold ? new (string, double)[] { ("#ff9a2a", 5), ("#fff0a0", 2) } : new (string, double)[] { ("#6f86c0", 4), ("#ffffff", 2) }) { l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = col; l.lineWidth = lw; l.beginPath(); l.arc(x + c * 6, y + u * 6, r, f.a - 0.7, f.a + 0.7); l.stroke(); }
            for (int i = 0; i < 7; i++) { double a = f.a + (hash(i, 61) - 0.5) * 1.6, d = 10 + 24 * e * (0.5 + hash(i, 63)); l.globalAlpha = 1 - k; l.fillStyle = gold ? "#ffd040" : "#e6ecff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); }
          } else {
            double r = 5 + 12 * e; l.globalAlpha = 1 - k;
            l.strokeStyle = gold ? "#ffd040" : "#ffffff"; l.lineWidth = gold ? 3 : 2; l.beginPath(); l.moveTo(x - c * r, y - u * r); l.lineTo(x + c * r * 1.3, y + u * r * 1.3); l.stroke();
            for (int i = 0; i < 6; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 1.8, d = 4 + 20 * e * (0.4 + 0.6 * hash(i, f.seed + 5)); l.fillStyle = i % 3 != 0 ? gold ? "#fff0a0" : "#ffffff" : "#ff7a4a"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, i % 2 != 0 ? 1 : 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
