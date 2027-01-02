// render.js: Городки (C355): grdPose, grdFigure, grdGround, grdAir, grdFx
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // `grdPose`: how the i-th pin of a figure stands or lies before the blow (px from the middle, how high, which picture); `grdFigure`: the figure among the foes;
        // `grdGround`: the chalk line, shadows, the pins and the bat that lie; `grdAir`: pins and bat on the wing; `grdFx`: the swing, the blow, the stamp
        static (double x, double y, double z, double f) grdPose(double k, int i, double n) {
          if (k == 0) { if (i == 0) return (0, -1, 0, 0); double b = (i - 1) / (n - 1) * PI * 2 - PI / 2; return (Cos(b) * 14, Sin(b) * 10, 0, 1 + ((Round(b / PI * 8) % 8) + 8) % 8); }
          if (k == 1 || k == 2) { double r = Ceil(i / 2.0), m = i % 2 != 0 ? 1 : -1; return (m * r * 9, (k == 1 ? -5 : 5) * r + (k == 1 ? 6 : -6), 0, 0); }
          if (k == 3) { int j = i / 2, m = i % 2 != 0 ? 1 : -1; return j % 2 != 0 ? (m * 6, 0, j * 5, 5) : (0, m * 5, j * 5, 1); }   // laid crosswise, like the logs of a well
          if (i == n - 1) return (0, 0, 0, 0);
          double a = i / (n - 1) * PI * 2 + PI / 4; return (Cos(a) * 17, Sin(a) * 11, 0, 0);
        }
        static double grdTurn(double a) => ((Round(a / PI * 8) % 16) + 16) % 16;
        static void grdFigure(Game s, GrdFig F, int king, Func<double, double> X, Func<double, double> Y) {
          double x = X(F.x), y = Y(F.y) + 6; var P = new List<(double x, double y, double z, double f, int i)>();
          if (x < -40 || y < -60 || x > W + 40 || y > H + 60) return;
          for (int i = 0; i < F.n; i++) { var p = grdPose(F.k, i, F.n); P.Add((p.x, p.y, p.z, p.f, i)); }
          foreach (var (px, py, z, f, i) in P.OrderBy(p => p.z).ThenBy(p => p.y)) {
            double q = Max(0, Min(1, (F.t - i * 0.035) / 0.16)); if (q == 0) continue;
            double up = (1 - q * q) * 70, hop = q >= 1 ? Max(0, Sin((F.t - i * 0.035 - 0.16) * 24)) * 3 * Max(0, 1 - (F.t - i * 0.035 - 0.16) * 6) : 0;
            spr("grdpin", king * 9 + f, x + px, y + py - z - (f != 0 ? 2 : 6) - up - hop, false, q >= 1 && F.t - i * 0.035 < 0.2);
          }
        }
        static void grdGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var w in s.weapons) {
            if (w.figs == null) continue;
            int king = WEAPONS[w.id].evolved ? 1 : 0;
            foreach (var F in w.figs) {
              double x = X(F.x), y = Y(F.y) + 6;
              if (F.st == "set") {
                pxEllipse(l, x, y, 20, 12, "rgba(12,6,20,0.34)");
                if (king != 0) continue;
                double a = Atan2(h.y - F.y, h.x - F.x), R = GRD.line * PPU, q = Min(1, F.t / 0.25), wide = 0.52 * q; bool ok = Hypot(h.x - F.x, h.y - F.y) >= GRD.line;
                foreach (var (c, lw) in new (string, double)[] { ("rgba(20,12,30,0.55)", 5), (ok ? "#ffe08a" : "#f4f6ff", 3) }) { l.strokeStyle = c; l.lineWidth = lw; l.beginPath(); l.arc(x, y, R, a - wide, a + wide); l.stroke(); }
                l.fillStyle = ok ? "#fff6d0" : "#cfd6f0"; for (int i = -4; i <= 4; i++) { double b = a + i / 4.3 * wide, d = R + (i % 2 != 0 ? 4 : -4); l.fillRect(Round(x + Cos(b) * d) - 1, Round(y + Sin(b) * d) - 1, 2, 2); }   // chalk crumbs
                if (!ok) for (int i = 0; i < 3; i++) {   // this way, over it
                  double d = R - 22 + ((s.t * 2.4 + i / 3.0) % 1) * 30, c = Cos(a), n = Sin(a);
                  l.globalAlpha = 0.9 * Min(1, (R + 10 - d) / 12); l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath();
                  l.moveTo(x + c * (d - 4) - n * -5, y + n * (d - 4) + c * -5); l.lineTo(x + c * d, y + n * d); l.lineTo(x + c * (d - 4) - n * 5, y + n * (d - 4) + c * 5); l.stroke(); l.globalAlpha = 1;
                }
              } else if (F.st == "lie") for (int i = 0; i < F.n; i++) spr("grdpin", king * 9 + 1 + (i * 3 + F.k) % 8, X(F.px[i]), Y(F.py[i]) + 5, false, false, Min(1, (GRD.lie - F.t) / 0.35));
              else for (int i = 0; i < F.px.Count; i++) pxEllipse(l, X(F.px[i]), Y(F.py[i]) + 6, 6, 3, "rgba(12,6,20,0.4)");
            }
            foreach (var b in w.bats) if (b.st == "fall") spr("grdbat", king * 16 + grdTurn(b.turn), X(b.x), Y(b.y) + 4, false, false, Min(1, (GRD.lie - b.t) / 0.35)); else if (b.st != "gone") pxEllipse(l, X(b.x), Y(b.y) + 7, 14, 5, "rgba(12,6,20,0.36)");
          }
        }
        static void grdAir(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var w in s.weapons) {
            if (w.figs == null) continue;
            int king = WEAPONS[w.id].evolved ? 1 : 0;
            foreach (var F in w.figs) if (F.st == "go") for (int i = 0; i < F.px.Count; i++) {
              double u = Min(1, F.t / GRD.time[(int)F.k]), z = 4 + Sin(u * PI) * (F.k == 3 ? 8 : F.k == 4 ? 20 : 13), f = Floor(F.t * 26 + i * 3) % 8;
              for (int j = 2; j > 0; j--) { var (a, b) = grdSpot(F, i, Max(0, F.t - j * 0.035)); spr("grdpin", king * 9 + 1 + (f + 8 - j) % 8, X(F.x + a), Y(F.y + b) - z, false, false, 0.34 - j * 0.1); }
              spr("grdpin", king * 9 + 1 + f, X(F.px[i]), Y(F.py[i]) - z, false, F.t < 0.05);
            }
            foreach (var b in w.bats) if (b.st == "fly" || b.st == "home") {
              double x = X(b.x), y = Y(b.y) - 7, f = grdTurn(b.turn);
              if (king != 0) { double x0 = X(s.hero.x), y0 = Y(s.hero.y) - 4, n = Max(2, Floor(Hypot(x - x0, y - y0) / 4)); for (int i = 0; i <= n; i++) { double q = i / n; l.fillStyle = i % 2 != 0 ? "#ff6a5a" : "#c22a34"; l.fillRect(Round(x0 + (x - x0) * q), Round(y0 + (y - y0) * q + Sin(q * PI) * 6), 2, 1); } }   // the thread
              for (int j = 2; j > 0; j--) spr("grdbat", king * 16 + (f + 16 - j) % 16, x - b.ux * j * 7, y - b.uy * j * 7, false, false, 0.4 - j * 0.13);
              l.globalAlpha = 0.5; l.strokeStyle = king != 0 ? "#fff0a8" : "#ffffff"; l.lineWidth = 2; foreach (double o in new[] { 0, PI }) { l.beginPath(); l.arc(x, y, 19, b.turn + o - 1, b.turn + o - 0.25); l.stroke(); } l.globalAlpha = 1;
              spr("grdbat", king * 16 + f, x, y);
            }
          }
        }
        static void grdFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y); bool gold = T(f.k);
          if (f.type == "grdswing") {   // the bat comes round him
            double r = f.r * PPU, a = f.a - 4.4 + 4.4 * Min(1, k * 1.4);
            l.globalAlpha = (1 - k) * 0.85; foreach (var (c, w, d) in new (string, double, double)[] { (gold ? "#ffb42a" : "#8fb0e0", 7, -3), ("#ffffff", 3, 0) }) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.arc(x, y, r + d, a - 2.2 * (1 - k * 0.5), a); l.stroke(); }
            l.globalAlpha = 1; if (k < 0.7) spr("grdbat", (gold ? 16 : 0) + grdTurn(a), x + Cos(a) * 20, y + Sin(a) * 20);
          } else if (f.type == "grdclack") {
            bool g = T(f.n) || gold; double r = (g ? 30 : 22) * (0.4 + 0.8 * e);
            l.globalCompositeOperation = "lighter"; if (k < 0.5) glow(x, y - 4, g ? 52 : 36, g ? "rgba(255,210,110,A)" : "rgba(255,240,210,A)", 0.8 * (1 - k * 2)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff"; for (int i = 0; i < 8; i++) { double a = f.a + i * PI / 4, d = r * (i % 2 != 0 ? 0.65 : 1); for (int j = 0; j < 4; j++) l.fillRect(Round(x + Cos(a) * (d + j * 2)) - 1, Round(y - 4 + Sin(a) * (d + j * 2) * 0.85) - 1, 2, 2); }
            if (g) { l.strokeStyle = "#ffd45a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r + 8, (r + 8) * 0.85, 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 12; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 4, d = (8 + 26 * hash(i, f.seed + 3)) * e; l.fillStyle = i % 3 != 0 ? gold ? "#ffd860" : "#ecc684" : "#8a5a34"; l.fillRect(Round(x + Cos(a) * d), Round(y - 5 + Sin(a) * d * 0.85 - Sin(k * PI) * 9), i % 2 != 0 ? 3 : 2, 1 + i % 2); }
          } else if (f.type == "grdstamp") {   // the letter is sealed
            double r = f.r * PPU;
            l.globalAlpha = 1 - k; l.strokeStyle = gold ? "#ffd45a" : "#e8483c"; l.lineWidth = 4; l.beginPath(); l.ellipse(x, y + 6, r * e, r * e * 0.85, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#ffffff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 6, r * e * 0.82, r * e * 0.7, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, d = r * (0.5 + 0.6 * e); l.globalAlpha = 0.55 * (1 - k); pxEllipse(l, x + Cos(a) * d, y + 6 + Sin(a) * d * 0.85, 4 + 2 * e, 3, "#c8b898"); }
          } else {   // a shot knocked out of the air
            l.globalAlpha = 1 - k; for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.seed, d = 3 + 13 * e; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ecc684"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
