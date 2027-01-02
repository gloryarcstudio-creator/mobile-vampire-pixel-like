// render.js: Элита с лаптой (C331): lapBatAt, lapHand, lapZ, lapIn, lapRing, lapGround, lapAir, lapStars, lapFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Элита с лаптой. `lapHand`: the bat in her hand, on her shoulder, drawn back as she throws the ball up, through its swing, at the ready
        // while the ball is away; `lapGround`: the ring where the ball will land, a second one closing in on it, and the red spot of the hop;
        // `lapAir`: the ball with its trail, a bat bobbing over the ring till he stands in it; `lapFx`: the blows
        static void lapBatAt(double x, double y, double a) => spr("lapbat", Round(a / (PI * 2) * 16), x, y);
        static void lapHand(Game s, Foe a, double sx, double top, double dw, double dh, bool flip) {
          var Tr = CONFIG.elite.traits["lapta"]; double dir = flip ? -1 : 1, x = Round(sx + dir * dw * 0.4), y = Round(top + dh * 0.56), sw = (s.t - a.lapAt) / 0.24; double turn(double g) => dir > 0 ? g : PI - g;
          if (a.dazeT > 0) { if (a.dazeT < Tr.daze - 0.9) lapBatAt(x, y, turn(1.1)); return; }   // it lies in a slack hand
          if (a.lapK > 0) {   // up goes the ball, back goes the bat
            double q = 1 - a.lapK / Tr.toss;
            lapBatAt(x, y - 2, turn(-1.9 - q * 0.9));
            spr("lapball", Floor(s.t * 14), sx + dir * (dw * 0.5 + 3 + q * 2), y - 8 - Sin(q * PI * 0.86) * 27);
            return;
          }
          if (sw >= 0 && sw < 1) {   // the swing, two pale bats behind it
            for (int i = 2; i >= 0; i--) { double u = Max(0, sw - i * 0.14), e = 1 - (1 - u) * (1 - u); l.globalAlpha = i != 0 ? 0.35 : 1; lapBatAt(x, y - 2, turn(-2.8 + e * 3.3)); }
            l.globalAlpha = 1; return;
          }
          lapBatAt(x, y, turn(a.lapId > 0 ? -2.3 + Sin(s.t * 9) * 0.22 : -1.75));
        }
        static double lapZ(string st, double t, double dur) { double q = Min(1, t / dur); return st == "out" ? 14 + (4 - 14) * q + Sin(q * PI) * 52 : st == "hop" ? 4 - 2 * q + Sin(q * PI) * 20 : st == "back" ? 9 + Sin(q * PI) * 6 : 7; }
        static bool lapIn(Game s, LapBall k) { var Tr = CONFIG.elite.traits["lapta"]; var h = s.hero; return Hypot(k.x1 - h.x, (k.y1 - h.y) / Tr.flat) < Tr.@catch + h.r; }
        static void lapRing(double x, double y, double R, double F, int n, double spin, string col) { l.fillStyle = col; for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + spin; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * F) - 1, 2, 2); } }
        static void lapGround(Game s, LapBall k, Func<double, double> X, Func<double, double> Y) {
          var Tr = CONFIG.elite.traits["lapta"]; double bx = X(k.x), by = Y(k.y) + CONFIG.bog.foot * PPU;
          l.fillStyle = "rgba(16,8,28,0.4)"; l.fillRect(Round(bx) - 4, Round(by) - 1, 8, 3); l.fillRect(Round(bx) - 3, Round(by) - 2, 6, 5);
          if (k.st != "out" && k.st != "hop") return;
          double x = Round(X(k.x1)), y = Round(Y(k.y1) + CONFIG.bog.foot * PPU), q = Min(1, k.t / k.dur);
          if (k.st == "hop") {   // where it hops on to: get off it
            double R1 = (Tr.hopR + s.hero.r) * PPU; bool on = Floor(s.t * 14) % 2 != 0;
            pxEllipse(l, x, y, R1, R1 * Tr.flat, on ? "rgba(255,60,50,0.34)" : "rgba(255,60,50,0.2)"); lapRing(x, y, R1, Tr.flat, 14, 0, "#ff5a4a");
            return;
          }
          double R = (Tr.@catch + s.hero.r) * PPU, near = 1 + (1 - q) * 1.5; bool inn = lapIn(s, k);
          pxEllipse(l, x, y, R, R * Tr.flat, inn ? "rgba(150,255,140,0.34)" : $"rgba(255,214,80,{(0.16 + 0.12 * Sin(s.t * 10)).toFixed(3)})");
          lapRing(x, y, R, Tr.flat, 24, s.t * 0.8, inn ? "#d8ffc0" : "#ffe07a");
          l.globalAlpha = 0.35 + 0.65 * q; lapRing(x, y, R * near, Tr.flat, 32, -s.t * 0.5, inn ? "#8aff8a" : "#ffffff"); l.globalAlpha = 1;   // it closes in as the ball comes down
        }
        static void lapAir(Game s, LapBall k, Func<double, double> X, Func<double, double> Y) {
          double q0 = Min(1, k.t / k.dur), z0 = k.t; bool back = k.st == "back" || k.st == "pin";
          for (int i = 7; i >= 1; i--) {   // the trail
            double t = z0 - i * 0.022; if (t < 0) continue;
            double u = Min(1, t / k.dur), x = Round(X(k.x0 + (k.x1 - k.x0) * u)), y = Round(Y(k.y0 + (k.y1 - k.y0) * u) - lapZ(k.st, t, k.dur));
            l.globalAlpha = 0.6 * (1 - i / 8.0); pxEllipse(l, x, y, 4 - i * 0.4, 4 - i * 0.4, back ? (i % 2 != 0 ? "#fff6c0" : "#8aff9a") : i % 2 != 0 ? "#ffe07a" : "#ff8a5a");
          }
          l.globalAlpha = 1;
          spr("lapball", Floor(s.t * 22), X(k.x), Y(k.y) - lapZ(k.st, k.t, k.dur));
          if (k.st != "out") return;
          if (!lapIn(s, k)) {   // stand here: a bat bobs over the ring
            double x = Round(X(k.x1)), y = Round(Y(k.y1)) - 12 + Round(Sin(s.t * 8) * 2);
            l.globalAlpha = q0 < 0.12 ? q0 / 0.12 : 1; lapBatAt(x - 5, y + 6, -PI / 4); l.globalAlpha = 1;
          } else {   // he holds one of light, drawn back
            var h = s.hero; double dir = k.x0 < h.x ? -1 : 1; l.globalAlpha = 0.8; lapBatAt(X(h.x) + dir * 7, Y(h.y) - 1, dir > 0 ? -2.6 : -0.54); l.globalAlpha = 1;
          }
        }
        static void lapStars(double x, double y, int n, double r, string c1, string c2, double seed) { for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + seed, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.85); l.fillStyle = i % 2 != 0 ? c1 : c2; l.fillRect(u - 2, v, 5, 1); l.fillRect(u, v - 2, 1, 5); l.fillRect(u - 1, v - 1, 3, 3); } }
        static void lapFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = X(f.x), y = Y(f.y), q = f.t / f.life, e = 1 - (1 - q) * (1 - q);
          if (f.type == "lapbat") {   // the crack of the bat
            double px = x + (f.flip ? -1 : 1) * (f.r * PPU + 6), py = y - 8; l.globalAlpha = 1 - q; lapStars(px, py, 6, 4 + e * 12, "#ffffff", "#ffe07a", 0.4); if (q < 0.4) pxEllipse(l, px, py, 7 * (1 - q), 7 * (1 - q), "#ffffff");
          } else if (f.type == "lapland") {   // it thuds down
            l.globalAlpha = 1 - q; for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2, r = 5 + e * 16; l.fillStyle = i % 2 != 0 ? "#d8c8a0" : "#a89068"; l.fillRect(Round(x + Cos(a) * r), Round(y + CONFIG.bog.foot * PPU + Sin(a) * r * 0.5 - Sin(q * PI) * 5), 3, 2); }
          } else if (f.type == "lapswing") {   // he bats it back: a bat of light sweeps round him
            double dir = f.flip ? -1 : 1, u = Min(1, q * 2.2); double turn(double g) => dir > 0 ? g : PI - g;
            for (int i = 3; i >= 0; i--) { double v = Max(0, u - i * 0.1); l.globalAlpha = Min(1, (1 - q) * 2) * (i != 0 ? 0.3 : 1); lapBatAt(x + dir * 7, y - 1, turn(-2.6 + v * 3.2)); }
            l.globalAlpha = 1 - q; lapStars(x + dir * 14, y - 4, 8, 5 + e * 22, "#8aff9a", "#fff6c0", 0.2); l.strokeStyle = "#d8ffc0"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 4, 10 + e * 26, (10 + e * 26) * 0.6, 0, 0, PI * 2); l.stroke();
            double py = Round(y - 26 - e * 8); l.globalAlpha = Min(1, (1 - q) * 3); digits(Round(x), py, f.k, "#fff6c0", 2);
          } else if (f.type == "laphit") {
            l.globalAlpha = 1 - q; lapStars(x, y - 4, 5, 3 + e * 11, "#fff6c0", "#ff9a4a", f.k * 0.7);
          } else if (f.type == "lapout") {   // right on the nose: her bat goes spinning
            l.globalAlpha = 1 - q; lapStars(x, y - 6, 10, 8 + e * 30, "#ffe07a", "#ffffff", 0.3); l.strokeStyle = "#ffe07a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, 8 + e * 34, (8 + e * 34) * 0.7, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            l.globalAlpha = q < 0.7 ? 1 : (1 - q) / 0.3; lapBatAt(x + e * 26, y - 14 - Sin(q * PI) * 26 + q * 14, q * 22);
          } else if (f.type == "lapend") {   // it bounces away and is gone
            double b = Abs(Sin(q * PI * 2.5)) * 9 * (1 - q); spr("lapball", Floor(f.t * 14), x + q * 16, y + 4 - b, false, null, q < 0.6 ? 1 : (1 - q) / 0.4);
          }
          l.globalAlpha = 1;
        }
    }
}
