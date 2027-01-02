// render.js: испытание «Горе верёвочкой» (C341): griefRope, drawGrief, griefNeck, griefOver, griefFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // «Горе верёвочкой». `griefRope`: the bast rope from his belt to it, slack or taut; `drawGrief`: it, hauling, flat out or whirled; `griefNeck`: on his neck, over
        // him; `griefOver`: the ring he is running (gold, as far as he has got) and two arrows that ask for it; the whirl, over the crowd; `griefFx`: blows, falls, tears
        static void griefRope(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var w = s.grief; var h = s.hero; double x0 = X(h.x), y0 = Y(h.y) + 4, x1 = X(w.x), y1 = Y(w.y) + (w.st == "spin" ? 0 : 5), d = Hypot(x1 - x0, y1 - y0), sag = w.st == "spin" ? 0 : Max(0, w.rope * PPU - d) * 0.35 + 2; int n = (int)Max(2, Ceil(d / 3));
          for (int dy = 1; dy >= 0; dy--) for (int i = 0; i <= n; i++) {
            double u = (double)i / n; l.fillStyle = dy == 1 ? "#2a1a10" : i % 3 != 0 ? "#e8c86a" : "#a87c30";
            l.fillRect(Round(x0 + (x1 - x0) * u) - 1, Round(y0 + (y1 - y0) * u + Sin(u * PI) * sag) - 1 + dy, dy == 1 ? 3 : 2, 2);
          }
        }
        static void drawGrief(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var w = s.grief; var h = s.hero; double x = Round(X(w.x)), y = Round(Y(w.y)); bool flip = h.x < w.x;
          if (w.st == "spin") {
            var im = SP["grief"][6 + (int)Floor(s.t * 14) % 2]; double a = Atan2(h.y - w.y, h.x - w.x);
            for (int i = 3; i >= 0; i--) {   // where it was a moment ago
              double b = a - w.dir * i * 0.24, bx = X(h.x) - Cos(b) * w.rope * PPU, by = Y(h.y) - Sin(b) * w.rope * PPU;
              l.globalAlpha = i > 0 ? 0.4 - i * 0.1 : 1; l.save(); l.translate(Round(bx), Round(by)); l.rotate(Round((b + w.dir * PI / 2) * 4) / 4); l.drawImage(im.n, -Floor(im.w / 2.0), -Floor(im.h / 2.0)); l.restore();
            }
            l.globalAlpha = 1;
            return;
          }
          pxEllipse(l, x, y + 9, 9, 3, "rgba(12,8,30,0.4)");
          if (w.st == "lie") {
            spr("grief", 4 + (int)Floor(s.t * 3) % 2, x, y, flip);
            for (int i = 0; i < 3; i++) { double a = s.t * 5 + i * 2.1, u = Round(x + (flip ? -4 : 4) + Cos(a) * 8), v = Round(y - 6 + Sin(a) * 3); l.fillStyle = Sin(a) > 0 ? "#ffe880" : "#b89840"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
            return;
          }
          bool near = w.rope < CONFIG.grief.rope * 0.5;
          spr("grief", (int)Floor(s.t * (near ? 9 : 6)) % 4, x, y + (Floor(s.t * 6) % 2 != 0 ? 0 : -1), flip);
          for (int i = 0; i < 2; i++) { double q = (s.t * 1.4 + i * 0.5) % 1; l.globalAlpha = 1 - q; l.fillStyle = "#7ad8ff"; l.fillRect(x + (flip ? 1 : -2) + Round((flip ? 1 : -1) * q * 7), y - 4 + Round(q * q * 14 - q * 4), 2, 2); }
          l.globalAlpha = 1;
        }
        static void griefNeck(Game s, double sx, double sy, double fr)
        {
          var w = s.grief; bool f = s.hero.facing < 0;
          spr("grief", 8 + (int)Floor(s.t * 5) % 4, sx - (f ? -1 : 1), sy - 17 + (fr < 4 ? fr % 2 : 0) + (w.t < 0.2 ? -Round((0.2 - w.t) * 40) : 0), f);
          for (int i = 0; i < 4; i++) { double q = (s.t * 1.2 + i * 0.25) % 1, d = i % 2 != 0 ? 1 : -1; l.globalAlpha = 1 - q; l.fillStyle = i < 2 ? "#7ad8ff" : "#c8f0ff"; l.fillRect(Round(sx + d * (4 + q * 9)), Round(sy - 20 + q * q * 26 - q * 8), 2, 3); }
          l.globalAlpha = 1;
        }
        static void griefOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var w = s.grief; var C = CONFIG.grief; var h = s.hero; double x = X(h.x), y = Y(h.y) + 4;
          if (w.st == "spin") {   // the swept ring: a tail of light behind the rope
            double Q = (w.rope + C.reach) * PPU, a = Atan2(w.y - h.y, w.x - h.x), k = 0.4 + 0.6 * w.k, cx = X(h.x), cy = Y(h.y), far = Min(1.9, w.t * 9);
            for (int i = 0; i < 5; i++) {   // five blades of light, the farther behind the paler
              double b0 = a - w.dir * far * i / 5, b1 = a - w.dir * far * (i + 1) / 5;
              l.globalAlpha = k * (0.3 - i * 0.05); l.fillStyle = i > 0 ? "#ffd84a" : "#fff6c0"; l.beginPath(); l.moveTo(cx, cy); l.arc(cx, cy, Q, b0, b1, w.dir > 0); l.closePath(); l.fill();
              l.globalAlpha = k * (1 - i * 0.19); l.strokeStyle = i > 0 ? "#ffe07a" : "#ffffff"; l.lineWidth = i < 2 ? 3 : 2; l.beginPath(); l.arc(cx, cy, Q, b0, b1, w.dir > 0); l.stroke();
            }
            l.globalAlpha = 1; l.lineWidth = 1;
            griefRope(s, X, Y); drawGrief(s, X, Y);
            return;
          }
          if (w.st != "haul" && w.st != "neck") return;
          double need = Sim.griefNeed(w), q = Min(1, Abs(w.acc) / need); bool up = w.st == "neck", ask = up || w.rope < C.rope * 0.5; const double R = 24, F = 0.62;
          if (q < 0.08 && !ask) return;
          void at(double a, string c, int z) { l.fillStyle = c; l.fillRect(Round(x + Cos(a) * R) - (z >> 1), Round(y + Sin(a) * R * F) - (z >> 1), z, z); }
          void head(double a, double dd, string c) { for (int j = 0; j < 4; j++) foreach (int u in new[] { -1, 1 }) { double b = a - dd * j * 0.09, r = R + u * j * 2; l.fillStyle = c; l.fillRect(Round(x + Cos(b) * r) - 1, Round(y + Sin(b) * r * F) - 1, 3, 3); } }
          const int n = 40; double d = w.acc < 0 ? -1 : 1, a1 = w.on ? w.pa - d * PI / 2 : 0;
          if (q >= 0.08) {   // how much of the ring is run
            for (int i = 0; i < n; i++) at(a1 - d * i / n * PI * 2 * q, "#4a2a08", 5);
            for (int i = 0; i < n; i++) at(a1 - d * i / n * PI * 2 * q, i % 2 != 0 ? "#ffe060" : "#fff6c0", 3);
            head(a1 + d * 0.15, d, "#ffffff");
            return;
          }
          string col = up ? "#ff9a8a" : "#ffd84a"; double a0 = s.t * 4;   // two arrows chase each other round him: run a ring
          l.globalAlpha = 0.72 + 0.28 * Sin(s.t * 9);
          foreach (double o in new[] { 0, PI }) { for (int i = 0; i < 12; i++) at(a0 + o - i * 0.13, "#2a1608", 5); for (int i = 0; i < 12; i++) at(a0 + o - i * 0.13, col, 3); head(a0 + o + 0.1, 1, col); }
          l.globalAlpha = 1;
        }
        static void griefFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y);
          l.globalAlpha = 1 - q;
          if (f.type == "grfhit") { for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.x, d = 3 + q * 11; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffe07a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d) - 1, 3, 3); } }
          else if (f.type == "grfup") { for (int i = 0; i < 14; i++) { double a = (double)i / 14 * PI * 2, d = 5 + (1 - (1 - q) * (1 - q)) * 20; l.fillStyle = i % 2 != 0 ? "#7ad8ff" : "#e0f8ff"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y - 14 + Sin(a) * d * 0.7 + q * q * 14) - 1, 2, 3); } }
          else { for (int i = 0; i < 10; i++) { double a = (double)i / 10 * PI * 2, d = 4 + (1 - (1 - q) * (1 - q)) * 14; l.fillStyle = i % 2 != 0 ? "#b8a888" : "#8a7a60"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + 8 + Sin(a) * d * 0.4 - q * 4) - 1, 3, 2); } }
          l.globalAlpha = 1;
        }
    }
}
