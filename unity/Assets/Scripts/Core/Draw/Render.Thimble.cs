// render.js: Элита-напёрсточница (C358): thbCup, thbDraw, thbGround, thbSigns, thbFx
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
        // Элита-напёрсточница (Sim.Thimble.cs). `thbDraw`: a thimble with whoever is under it; `thbGround`: rings where they come down, the arcs of a trade, beads that go out one by one round
        // each while he may pick; `thbSigns`: over the crowd's heads, a question over each, hers giving her away; `thbFx`: they fly off, the fist on its spring, picked right
        static readonly string[] THB_ASK = { ".###.", "#...#", "...#.", "..#..", ".....", "..#.." }, THB_HER = { "..#..", "..#..", "..#..", "..#..", ".....", "..#.." };
        const double THB_FOOT = 13;
        static int thbTurn(double f) => ((int)f % 4 + 4) % 4;
        static void thbCup(double x, double y, double f, double a, double kx, double ky)   // its foot at (x, y), leaning by `a`, squashed
        {
          var im = SP["thimble"][thbTurn(f)]; double w = im.w, h = im.h;
          l.save(); l.translate(Round(x), Round(y)); if (T(a)) l.rotate(a); l.scale(kx, ky); l.drawImage(im.n, -Round(w / 2), -h + 3, w, h); l.restore();
        }
        static void thbSpin(double x, double y, double a, double f)   // head over heels round its middle
        {
          var im = SP["thimble"][thbTurn(f)];
          l.save(); l.translate(Round(x), Round(y)); l.rotate(a); l.drawImage(im.n, -Round(im.w / 2.0), -Round(im.h / 2.0), im.w, im.h); l.restore();
        }
        static void thbDraw(Game s, ThbGame G, int i, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["thimble"]; var c = G.cups[i]; double x = X(c.x), y = Y(c.y) + THB_FOOT;
          if (x < -40 || y < -40 || x > W + 40 || y > H + 90 || (G.st == "hop" && c.n <= 0)) return;
          if (G.st == "drop") {   // one after another out of the sky
            double q = Max(0, Min(1, (G.t - i * 0.05) / (Tr.drop - 0.1))), z0 = (1 - q * q) * 170;
            if (q <= 0) return;
            l.globalAlpha = Min(1, q * 3); thbCup(x, y - z0, i, 0, 0.94, 1.08); l.globalAlpha = 1;
            return;
          }
          if (G.st == "hop") {
            double q = Min(1, c.t / Tr.hop), z1 = Sin(q * PI) * 40, dir = c.x1 < c.x0 ? -1 : 1, b = q < 0.15 ? 1 - q / 0.15 : 0;
            pxEllipse(l, Round(x), Round(y), Round(15 - z1 * 0.15), 5, "rgba(10,6,20,0.45)");
            if (b > 0) { thbCup(x, y, c.n, 0, 1 + b * 0.14, 1 - b * 0.2); return; }
            thbSpin(x, y - z1 - 21, dir * (q - 0.15) / 0.85 * PI * 2, c.n);
            return;
          }
          double a = 0, kx = 1, ky = 1, z = 0, sh = 0, f = 0;
          pxEllipse(l, Round(x), Round(y), 21, 6, "rgba(10,6,20,0.45)");
          if (G.st == "mix") {
            double L = thbSpan(Tr, G.k), q = Min(1, G.t / L), on = i == G.a ? 1 : i == G.b ? -1 : 0, b = G.k == 0 && G.t < 0.14 ? 1 - G.t / 0.14 : 0;
            a = on * Sin(q * PI) * 0.13; kx = 1 + b * 0.14; ky = 1 - b * 0.18; f = on != 0 ? Floor(q * 8) * on : 0; z = on != 0 ? 0 : Abs(Sin(q * PI)) * 2;
          } else {
            double left = Tr.wait - G.t; z = Max(0, Sin(s.t * 5 + i * 2.1)) * 2;
            if (c.her && left < Tr.hint && G.t % 0.5 < 0.3) { sh = Floor(s.t * 26) % 2 != 0 ? 1 : -1; a = sh * 0.05; }
          }
          if (c.her && G.st == "ask" && Tr.wait - G.t < Tr.hint) {   // her light gets out from under the rim
            l.globalCompositeOperation = "lighter"; glow(x, y - 2, 26, "rgba(255,220,90,A)", 0.55 + 0.25 * Sin(s.t * 14)); l.globalCompositeOperation = "source-over";
          }
          thbCup(x + sh, y - z, f, a, kx, ky);
        }
        static void thbGround(Game s, ThbGame G, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["thimble"]; double R = Round((Tr.R + Tr.touch) * PPU);
          if (G.st == "hop") {   // where each comes down next
            foreach (var c in G.cups) if (c.n > 0) { double x = Round(X(c.x1)), y = Round(Y(c.y1)) + THB_FOOT, r = Tr.r * PPU * (0.6 + 0.4 * Min(1, c.t / Tr.hop)); pxEllipse(l, x, y, r, r * 0.6, "rgba(255,214,90,0.2)"); lapRing(x, y, r, 0.6, 18, s.t * 3, "#ffe07a"); }
            return;
          }
          for (int i = 0; i < 3; i++) {
            var c = G.cups[i]; double x = Round(X(c.x)), y = Round(Y(c.y)) + THB_FOOT;
            if (G.st == "drop") {
              double q = Min(1, G.t / Tr.drop); pxEllipse(l, x, y, 6 + 14 * q, 2 + 5 * q, $"rgba(10,6,20,{(0.15 + 0.35 * q).toFixed(3)})"); lapRing(x, y, 38 - 16 * q, 0.42, 16, s.t * 2, i == 1 ? "#ffe07a" : "#c8d4ee");
              continue;
            }
            if (G.st == "mix") {
              if (i != G.a && i != G.b) continue;   // the way each has come: a streak of dust
              double L = thbSpan(Tr, G.k), dir = i == G.a ? 1 : -1, w = (G.b - G.a) * Tr.gap, x0 = G.x + (i - 1) * Tr.gap;
              for (int k = 1; k < 8; k++) {
                double q = Min(1, G.t / L) - k * 0.045; if (q < 0) break;
                double u = q * q * (3 - 2 * q); l.globalAlpha = 0.6 * (1 - k / 8.0); l.fillStyle = k % 2 != 0 ? "#e8eefc" : "#9aa6c4";
                l.fillRect(Round(X(x0 + dir * w * u)) - 7 + k % 3 * 5, Round(Y(G.y + dir * Sin(q * PI) * Tr.bow * (G.b - G.a > 1 ? 1.5 : 1))) + THB_FOOT, 5, 2);
              }
              l.globalAlpha = 1;
              continue;
            }
            int n = 16; double left = Ceil(n * (1 - G.t / Tr.wait)); bool hot = Tr.wait - G.t < 1.2 && Floor(s.t * 10) % 2 != 0;
            pxEllipse(l, x, y, R, R * 0.5, "rgba(255,220,110,0.13)");
            for (int k = 0; k < n; k++) { double a = -PI / 2 + (double)k / n * PI * 2; l.fillStyle = k < left ? hot ? "#ff6a4a" : "#ffe07a" : "#4a4258"; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * 0.5) - 1, 3, 2); }
          }
        }
        static void thbSigns(Game s, ThbGame G, Func<double, double> X, Func<double, double> Y)
        {
          if (G.st != "ask") return;
          var Tr = CONFIG.elite.traits["thimble"]; bool late = Tr.wait - G.t < Tr.hint; double on = Min(1, G.t / 0.18);
          for (int i = 0; i < 3; i++) {
            var c = G.cups[i]; bool her = c.her && late;
            double x = Round(X(c.x)), y = Round(Y(c.y)) + THB_FOOT - 62 - Round(Abs(Sin(s.t * 4 + i * 0.9)) * 6 + (1 - on) * -10);
            for (int j = 0; j < 2; j++) {
              int m = j == 0 ? 1 : 0; l.fillStyle = j == 0 ? "#3a1a08" : her ? "#fff6c0" : late ? "#b8b0c8" : "#ffe060";
              for (int v = 0; v < 6; v++) for (int u = 0; u < 5; u++) if ((her ? THB_HER : THB_ASK)[v][u] == '#') l.fillRect(x - 5 + u * 2 - m, y + v * 2 - m, 2 + m * 2, 2 + m * 2);
            }
          }
        }
        static readonly (string c, double z)[] THB_COIL = { ("#1a1222", 5), ("#cfd6e8", 3), ("#ffffff", 1) };
        static readonly string[] THB_SCRAP = { "#ffe078", "#cc2a48", "#e6eefc" };
        static void thbFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y) + THB_FOOT, e = 1 - (1 - q) * (1 - q);
          if (f.type == "thbfly") {   // up and away, head over heels
            l.globalAlpha = Min(1, (1 - q) * 2.4);
            thbSpin(x + (f.k - 1) * 46 * q, y - 21 - (1 - f.n) * 90 - e * 150, (f.k == 1 ? 1 : f.k - 1) * q * 5, f.seed);
            for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + f.seed; l.globalAlpha = 0.7 * (1 - q); l.fillStyle = i % 2 != 0 ? "#d8d0c0" : "#a89c90"; l.fillRect(Round(x + Cos(a) * (10 + e * 18)) - 1, Round(y + Sin(a) * (4 + e * 8)) - 1, 4, 3); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "thbpunch") {   // out it shoots, quivers, and is drawn in again
            double k = q < 0.16 ? q / 0.16 : q < 0.6 ? 1 + Sin((q - 0.16) * 60) * 0.08 * (0.6 - q) / 0.44 : Max(0, 1 - (q - 0.6) / 0.4), D = 34 * k, bx = x, by = y - 16; int n = 16;
            var im = SP["thbfist"][(((int)Round(Atan2(f.uy, f.ux) / (PI / 8)) % 16) + 16) % 16];
            foreach (var (c, z) in THB_COIL) for (int i = 0; i <= n * 3; i++) {   // the spring
              double u = i / (n * 3.0), w = Sin(u * PI * 9) * 6, px = bx + f.ux * D * u - f.uy * w, py = by + f.uy * D * u + f.ux * w; l.fillStyle = c; l.fillRect(Round(px - z / 2), Round(py - z / 2), z, z);
            }
            l.drawImage(im.n, Round(bx + f.ux * (D + 7) - im.w / 2.0), Round(by + f.uy * (D + 7) - im.h / 2.0));
            if (q > 0.12 && q < 0.4) { double u = (q - 0.12) / 0.28; l.globalAlpha = 1 - u; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2; for (int j = 0; j < 3; j++) { l.fillStyle = j != 0 ? "#ffd84a" : "#ffffff"; l.fillRect(Round(bx + f.ux * 52 + Cos(a) * (8 + u * 16 + j * 3)) - 1, Round(by + f.uy * 52 + Sin(a) * (8 + u * 16 + j * 3)) - 1, 3, 3); } } l.globalAlpha = 1; }
            return;
          }
          if (f.type == "thbland") {   // down on their heads
            double R = f.r * PPU;
            if (q < 0.2) { l.globalAlpha = 0.7; pxEllipse(l, Round(x), Round(y), R * 0.7, R * 0.36, "#ffffff"); }
            l.globalAlpha = 1 - q; l.lineWidth = 2; l.strokeStyle = f.n > 0 ? "#ffe07a" : "#c8d4ee"; l.beginPath(); l.ellipse(Round(x), Round(y), 8 + (R - 8) * e, (8 + (R - 8) * e) * 0.6, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            for (int i = 0; i < 10; i++) { double a = i * 2.39996 + f.seed, d = 10 + R * 0.9 * hash(i + f.seed, 3) * e; l.fillStyle = f.n > 0 && i % 2 != 0 ? "#ffe89a" : "#c8b8a0"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.6 - Sin(q * PI) * 10 * (i % 3)) - 1, 3, 3); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "thblate") {   // she laughs at him: three pairs of crooked little arcs
            l.globalAlpha = 1 - q * q; l.lineWidth = 2;
            for (int i = 0; i < 6; i++) {
              double u = i % 3, d = i < 3 ? -1 : 1, ax = Round(x + d * (f.r * PPU + 6 + u * 6 + e * 6)), ay = Round(y - THB_FOOT - 10 - u * 5 - Abs(Sin(q * 16 + u)) * 4);
              for (int j = 0; j < 2; j++) { int m = j == 0 ? 1 : 0; l.fillStyle = j == 0 ? "#3a1a08" : "#ffe060"; for (int k = 0; k < 4; k++) l.fillRect(ax + d * (k == 0 || k == 3 ? 0 : 2) - m, ay + k * 2 - m, 2 + m * 2, 2 + m * 2); }
            }
            l.lineWidth = 1; l.globalAlpha = 1; return;
          }
          if (q < 0.16) { l.globalAlpha = 0.9; pxEllipse(l, Round(x), Round(y - 14), 30, 24, "#fff6c8"); l.globalAlpha = 1; }   // thbwin: there she is!
          for (int i = 0; i < 14; i++) {
            double a = i / 14.0 * PI * 2 + 0.1, r0 = 20 + e * 34, len = (1 - q) * 14; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffd84a" : "#ffffff";
            for (int k = 0; k < len; k += 3) l.fillRect(Round(x + Cos(a) * (r0 + k)) - 1, Round(y - 14 + Sin(a) * (r0 + k) * 0.8) - 1, 3, 3);
          }
          for (int i = 0; i < 12; i++) { double a = i * 2.39996 + f.seed, d = (10 + 34 * hash(i + f.seed, 5)) * e; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = THB_SCRAP[i % 3]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y - 14 + Sin(a) * d * 0.7 - Sin(q * PI) * 22) - 1, 3, 3); }
          l.globalAlpha = 1;
        }
    }
}
