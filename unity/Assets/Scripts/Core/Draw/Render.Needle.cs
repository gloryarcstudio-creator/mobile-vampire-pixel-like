// render.js: Портновская игла (C301): sewLine, sewCross, needleShape, drawNeedle, sewFall, the prick and the seam round the heap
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
        // Портновская игла: a thread through the points `P` (on the screen), hanging `sag` px between two of them; `a` how plainly it
        // shows, `hot` 0…1 how brightly it is pulled. A dark line under it keeps it plain over a crowd, lighter turns run along it
        static readonly string[][] SEW_INK = { new[] { "#4a0c1a", "#e8384c", "#ff9a94" }, new[] { "#2c1048", "#b05cf0", "#ffe08a" } };
        static void sewLine(List<(double, double)> P, double sag, bool gold, double a, double hot, double t)
        {
          var C = SEW_INK[gold ? 1 : 0];
          double run = Floor(t * 26);
          for (int i = 1; i < P.Count; i++) {
            var (x0, y0) = P[i - 1]; var (x1, y1) = P[i]; double n = Max(1, Round(Max(Abs(x1 - x0), Abs(y1 - y0))));
            if (n > 600) continue;
            for (int pass = 0; pass < 2; pass++) for (int j = 0; j <= n; j++) {
              double q = j / n, x = Round(x0 + (x1 - x0) * q), y = Round(y0 + (y1 - y0) * q + sag * 4 * q * (1 - q));
              if (pass == 0) { l.globalAlpha = 0.6 * a; l.fillStyle = C[0]; l.fillRect(x, y + 1, 1, 1); if (hot > 0.3) l.fillRect(x, y - 1, 1, 1); continue; }
              l.globalAlpha = a; l.fillStyle = hot > 0.75 ? "#ffffff" : ((j - run) % 5 + 5) % 5 < 2 ? C[2] : C[1]; l.fillRect(x, y, 1, 1);
            }
            run -= n;
          }
          l.globalAlpha = 1;
        }
        static void sewCross(double x, double y, bool gold, double a) {   // the stitch it left on a foe
          var C = SEW_INK[gold ? 1 : 0];
          l.globalAlpha = 0.7 * a; l.fillStyle = C[0]; for (int i = -2; i <= 2; i++) { l.fillRect(x + i, y + i + 1, 1, 1); l.fillRect(x - i, y + i + 1, 1, 1); }
          l.globalAlpha = a; for (int i = -2; i <= 2; i++) { l.fillStyle = C[1]; l.fillRect(x + i, y + i, 1, 1); l.fillStyle = i != 0 ? C[2] : C[1]; l.fillRect(x - i, y + i, 1, 1); }
          l.globalAlpha = 1;
        }
        // the needle, its point at (x, y): steel with a white edge (gold for Шито-крыто), the thread knotted through its eye
        static void needleShape(double x, double y, double ux, double uy, bool gold)
        {
          const int N = 11; var C = gold ? new[] { "#7a4a10", "#f0b830", "#fff2b0" } : new[] { "#46506a", "#b4c0d8", "#ffffff" }; (double, double) at(int i) => (Round(x - ux * i), Round(y - uy * i));
          l.fillStyle = "#140c20";
          for (int i = -1; i <= N + 1; i++) { var (a, b) = at(i); l.fillRect(a - 1, b, 3, 1); l.fillRect(a, b - 1, 1, 3); if (i > 6) l.fillRect(a - 1, b - 1, 3, 3); }
          for (int i = 0; i <= N; i++) { var (a, b) = at(i); l.fillStyle = i < 3 ? C[2] : i > N - 1 ? C[0] : i % 4 == 1 ? C[2] : C[1]; l.fillRect(a, b, 1, 1); }
          var (ex, ey) = at(N - 2); l.fillStyle = SEW_INK[gold ? 1 : 0][1]; l.fillRect(ex, ey, 1, 1);
        }
        static void drawNeedle(Game s, Needle c, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; bool gold = c.gold, pull = c.st == "pull"; double q = pull ? Min(1, c.t / SEW.tight) : 0;
          var K = pull ? c.k.Where(p => p.on).ToList() : c.k; var P = K.Select(p => (X(p.x), Y(p.y) - 3)).ToList(); var tip = (X(c.x), Y(c.y) - 4);
          if (!pull) {
            if (c.k.Count < 2) sewLine(new List<(double, double)> { (X(h.x), Y(h.y) - 5), P.Count > 0 ? P[0] : tip }, P.Count > 0 ? 7 : 4, gold, P.Count > 0 ? 0.55 : 1, 0, s.t);   // still in his hand
            else {   // the loose end hangs off the first stitch and sways
              var (x, y) = P[0]; double b = Sin(s.t * 9 + c.id) * 2;
              sewLine(new List<(double, double)> { (x - c.ux * 3, y + 3), (x - 5 + b, y + 8), (x - 3 + b * 1.6, y + 13) }, 0, gold, 0.9, 0, s.t);
            }
            if (P.Count > 0) sewLine(P.Append(tip).ToList(), 5, gold, 1, 0, s.t);
          } else if (P.Count > 1) {
            l.globalCompositeOperation = "lighter";
            for (int i = 1; i < P.Count; i++) glow((P[i].Item1 + P[i - 1].Item1) / 2, (P[i].Item2 + P[i - 1].Item2) / 2, 13, gold ? "rgba(170,90,255,A)" : "rgba(255,60,80,A)", 0.35 * q);
            l.globalCompositeOperation = "source-over";
            sewLine(P, 4 * (1 - Min(1, q * 3)), gold, 1, q < 0.15 ? 0 : q < 0.6 ? 0.5 : 1, s.t);
          }
          for (int i = 0; i < K.Count; i++) if (K[i].on) sewCross(Round(P[i].Item1), Round(P[i].Item2), gold, 1);
          if (!pull) needleShape(tip.Item1, tip.Item2, c.ux, c.uy, gold);
        }
        // …the thread left behind drops to the ground: whole if it held nobody, in curling pieces after the pull
        static void sewFall(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life; var P = f.pts.Select(p => (X(p.x), Y(p.y) - 3 + q * q * 9)).ToList();
          if (!f.up) { if (P.Count > 1) sewLine(P, 5 + q * 3, f.gold, 1 - q, 0, 0); return; }
          for (int i = 0; i < 9; i++) {
            double a = (i + hash(i, f.seed)) / 9 * PI * 2, d = 5 + 17 * Sqrt(q) * (0.6 + 0.6 * hash(i, 7)); var p = P.Count > 0 ? P[i % P.Count] : (X(f.x), Y(f.y)); double x = p.Item1 + Cos(a) * d, y = p.Item2 + Sin(a) * d * 0.7 + q * q * 10, b = a + q * 7;
            sewLine(new List<(double, double)> { (x - Cos(b) * 3, y - Sin(b) * 3), (x + Cos(b) * 3, y + Sin(b) * 3) }, i % 2 != 0 ? 2 : -2, f.gold, 1 - q, 0, 0);
          }
        }
        static void stitchFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) - 3; var C = SEW_INK[f.gold ? 1 : 0]; double r = 2 + Round(3 * (1 - k));
          l.globalAlpha = 1 - k; l.fillStyle = "#ffffff"; l.fillRect(Round(x) - r, Round(y), r * 2 + 1, 1); l.fillRect(Round(x), Round(y) - r, 1, r * 2 + 1);
          foreach (var sd in new[] { -0.5, 0.5 }) { double a = Atan2(-f.uy, -f.ux) + sd, d = 5 + 9 * Sqrt(k); l.fillStyle = C[2]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 1); l.fillStyle = C[1]; l.fillRect(Round(x + Cos(a) * (d + 3)), Round(y + Sin(a) * (d + 3)), 1, 1); }
          l.globalAlpha = 1;
        }
        static void sewHeapFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), big = Min(12, f.n), R0 = (10 + 2.2 * big) * PPU * 0.75, q = Min(1, k / 0.4), R = R0 * (0.35 + 0.65 * Sqrt(q)), m = 10 + big; var C = SEW_INK[f.gold ? 1 : 0];
          l.globalCompositeOperation = "lighter"; glow(x, y, R0 * 1.1, f.gold ? "rgba(170,90,255,A)" : "rgba(255,70,80,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < m; i++) {
            double a = (i + hash(f.seed, 3)) / m * PI * 2, cx = Cos(a), cy = Sin(a), px = x + cx * R, py = y + cy * R * 0.8;
            l.globalAlpha = Min(1, (1 - k) * 1.7);
            for (int j = -2; j <= 2; j++) { l.fillStyle = C[0]; l.fillRect(Round(px - cy * j), Round(py + cx * j) + 1, 1, 1); }
            for (int j = -2; j <= 2; j++) { l.fillStyle = k < 0.25 ? "#ffffff" : j % 2 != 0 ? C[2] : C[1]; l.fillRect(Round(px - cy * j), Round(py + cx * j), 1, 1); }
            l.globalAlpha = 0.6 * (1 - k); l.fillStyle = "#cbb894"; double d = R0 * (0.3 + 0.8 * hash(i, f.seed)) * Sqrt(k); l.fillRect(Round(x + cx * d), Round(y + cy * d * 0.6 + 4 - Sin(PI * k) * 5), 2, 1);
          }
          l.globalAlpha = 1;
        }
    }
}
