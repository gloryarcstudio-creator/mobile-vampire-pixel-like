// render.js: Каменное домино (C346): dominoSlab, dominoGround, dominoFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // sprites.js DOMINO_CUT: how big a picture is, where in it the foot of the slab stands, how tall the slab is
        static readonly (double w, double h, double x, double y, double H)[] DOMINO_CUT = { (58, 77, 12, 42, 36), (66, 91, 13, 50, 43) };
        // one slab, standing, turning, falling or getting up
        static void dominoSlab(DomSlab p, DomRow R, int king, Func<double, double> X, Func<double, double> Y, double now) {
          var S = DOMINO_CUT[king]; double x = X(p.x), y = Y(p.y) + 7;
          if (x < -70 || y < -70 || x > W + 70 || y > H + 80) return;
          double a = Atan2(p.uy, p.ux), tilt = 0;
          if (R.st == "turn") {   // round to the middle, by the shorter way
            double o = Atan2(p.oy, p.ox), d = ((a - o) % PI + PI) % PI;
            if (d > PI / 2) d -= PI;
            a -= d * (1 - Min(1, R.t / DOMINO.turn));
          }
          if (R.st == "rise") tilt = 4 - Min(4, Floor(R.t / DOMINO.rise * 5)); else if (p.f >= 0) { double q = Min(1, p.f / DOMINO.drop); tilt = q >= 1 ? 4 : Min(3, Floor(q * q * 4.6)); }
          bool flip = Cos(a) < -1e-6; double yaw = Max(0, Min(8, Round((Atan2(Sin(a), Abs(Cos(a))) / PI + 0.5) * 8)));
          double up = p.t < DOMINO.up ? p.t / DOMINO.up : 1, left = R.st == "lie" && R.back == 2 ? Min(1, (DOMINO.lie + DOMINO.sink - R.t) / DOMINO.sink) : 1;
          double jolt = now - p.hurt < 0.12 ? 1 : 0, cx = x + (S.w / 2 - S.x) * (flip ? -1 : 1), cy = y + S.h / 2 - S.y;
          if (up < 1) { l.save(); l.beginPath(); l.rect(x - 40, y - 80, 80, 84); l.clip(); }
          spr("domino", king * 45 + yaw * 5 + tilt, cx + jolt, cy + Round((1 - up) * S.H * 0.7), flip, false, left);
          if (up < 1) { l.restore(); l.fillStyle = king != 0 ? "#cfeeff" : "#8a7a5a"; for (int i = 0; i < 6; i++) l.fillRect(Round(x - 9 + i * 3.4), Round(y + 1 - up * (3 + i * 5 % 4)), 2, 2); }
        }
        // the fallen ones, the shadows of the rest, the way to the first slab when the ring can be closed, the dust they throw up
        static void dominoGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var w in s.weapons) if (w.doms != null) foreach (var R in w.doms) {
            int king = WEAPONS[w.id].evolved ? 1 : 0; var L = R.L;
            foreach (var p in L) if (p.f < DOMINO.drop) pxEllipse(l, X(p.x), Y(p.y) + 7, 10, 4, "rgba(12,6,20,0.38)"); else dominoSlab(p, R, king, X, Y, s.t);
            if (R.st != "lay" || L.Count < DOMINO.need - 1) continue;
            double d = Hypot(h.x - L[0].x, h.y - L[0].y), k = Max(0, Min(1, (90 - d) / 30));
            if (k <= 0) continue;
            double x = X(L[0].x), y = Y(L[0].y) + 7, r = DOMINO.close * PPU, x1 = X(h.x), y1 = Y(h.y) + 7, n = Floor(Hypot(x1 - x, y1 - y) / 6), run = s.t * 5 % 1;   // close it here
            l.globalAlpha = k * (0.65 + 0.25 * Sin(s.t * 9)); kubarRing(x, y, r, 0, PI * 2, 0.2, king != 0 ? "#a8ecff" : "#ffc24a");
            l.fillStyle = king != 0 ? "#dff8ff" : "#ffe2a0"; for (int i = 0; i < n; i++) { double u = (i + run) / n; if (Hypot(x1 - x, y1 - y) * (1 - u) > r) l.fillRect(Round(x1 + (x - x1) * u) - 1, Round(y1 + (y - y1) * u), 2, 2); }
            l.globalAlpha = 1;
          }
          foreach (var f in s.fx) if (f.type == "domslam") {   // the dust to its sides
            double q = f.t / f.life, k = (1 - q) * (1 - q), e = 1 - (1 - q) * (1 - q), px = -f.uy, py = f.ux;
            for (int i = 0; i < 14; i++) {
              double m = i % 2 != 0 ? 1 : -1, a = f.d * (0.12 + 0.88 * hash(i, f.seed)), b = m * (f.w * 0.7 + f.r * (0.25 + 0.75 * hash(i, f.seed + 3)) * e), r = 2.4 + 3.8 * hash(i, f.seed + 5) * (0.5 + e);
              l.globalAlpha = 0.62 * k; pxEllipse(l, X(f.x + f.ux * a + px * b), Y(f.y + f.uy * a + py * b) + 7 - e * 4, r + 1.5, r, T(f.k) ? "#bfeaff" : i % 3 != 0 ? "#a89a86" : "#d8ccb4");
            }
            l.globalAlpha = 1;
          }
        }
        // chips, splinters, the blow of the far end, the flash of a closed ring and the heave after it
        static void dominoFx(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var w in s.weapons) if (w.doms != null) foreach (var R in w.doms) if (R.st == "wait") {   // the row is ready: a glint runs along it
            int n = R.L.Count, i = (int)(Floor(s.t * 14) % (n + 3));
            if (n - 1 - i >= 0) { var p = R.L[n - 1 - i]; l.globalCompositeOperation = "lighter"; glow(X(p.x), Y(p.y) - 6, 15, WEAPONS[w.id].evolved ? "rgba(150,225,255,A)" : "rgba(255,190,90,A)", 0.6); l.globalCompositeOperation = "source-over"; }
          }
          foreach (var f in s.fx) {
            if (f.type == "domslam" && T(f.k)) {   // Хрустальное домино: splinters fly far to both sides
              double q = f.t / f.life, e = 1 - (1 - q) * (1 - q);
              l.globalAlpha = Min(1, (1 - q) * 2.5);
              for (int i = 0; i < 12; i++) {
                double m = i % 2 != 0 ? 1 : -1, a = f.d * hash(i, f.seed + 11), b = m * (f.w * 0.6 + f.r * (0.35 + 0.65 * hash(i, f.seed + 13)) * e), h = Sin(q * PI) * (5 + 11 * hash(i, f.seed + 17)), x = Round(X(f.x + f.ux * a - f.uy * b)), y = Round(Y(f.y + f.uy * a + f.ux * b) + 5 - h);
                double lean = (i % 3 - 1) * 0.7; int n = 2 + i % 4;   // a sliver, dark at its rim
                l.fillStyle = "#3c80d4"; for (int j = -n - 1; j <= n + 1; j++) l.fillRect(x + Round(j * lean) - 1, y + j, 3, 1);
                l.fillStyle = i % 4 > 1 ? "#ecfaff" : "#8fd6ff"; for (int j = -n; j <= n; j++) l.fillRect(x + Round(j * lean), y + j, 1, 1);
              }
              l.globalAlpha = 1;
            }
            if (f.type == "domchip") {   // a shot breaks on a slab
              double q = f.t / f.life, x = X(f.x), y = Y(f.y) - 5;
              for (int i = 0; i < 7; i++) { double a = i * 2.4 + f.seed, d = 3 + q * (9 + i % 3 * 4); l.fillStyle = i % 3 != 0 ? "#cfcad6" : "#ffc24a"; l.globalAlpha = 1 - q; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.7 + q * q * 10), 2, 2); }
              l.globalAlpha = 1;
            } else if (f.type == "domslam" && f.t < 0.16) {   // the far end strikes the ground
              double q = f.t / 0.16, x = X(f.x + f.ux * f.d), y = Y(f.y + f.uy * f.d) + 6;
              l.globalAlpha = 1 - q; l.fillStyle = T(f.k) ? "#ffffff" : "#fff0c8";
              for (int i = -2; i <= 2; i++) { double d = 3 + q * 9; l.fillRect(Round(x + f.ux * d * (1 - Math.Abs(i) * 0.2) - f.uy * i * 5), Round(y + f.uy * d * (1 - Math.Abs(i) * 0.2) + f.ux * i * 5 - 2), 3, 2); }
              if (T(f.k)) for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.seed, d = 4 + q * 16; l.fillStyle = i % 2 != 0 ? "#8fe0ff" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.7), 2, 2); }
              l.globalAlpha = 1;
            } else if (f.type == "domboom") {   // the ring is down: the ground heaves
              double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + 7, r = f.r * PPU;
              l.globalCompositeOperation = "lighter"; glow(x, y, r * (0.6 + 0.5 * e), T(f.k) ? "rgba(130,215,255,A)" : "rgba(255,190,100,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 30; i++) {   // clods and dust in a widening ring
                double a = i * 2.39996, d = r * e * (0.72 + 0.3 * hash(i, 5)), h = Sin(Min(1, q * 1.25) * PI) * (7 + 13 * hash(i, 9)), px = x + Cos(a) * d, py = y + Sin(a) * d * 0.9;
                l.globalAlpha = 0.6 * (1 - q); pxEllipse(l, px, py, 5 + 4 * e, 3 + 2 * e, T(f.k) ? "#a8dcf6" : "#b4a48c");
                l.globalAlpha = 1 - q * q; l.fillStyle = T(f.k) ? i % 3 != 0 ? "#8fe0ff" : "#ffffff" : i % 3 != 0 ? "#8d8998" : "#d8d5da"; l.fillRect(Round(px), Round(py - h), 2 + i % 2, 2 + i % 2);
              }
              l.globalAlpha = 1 - q; l.strokeStyle = T(f.k) ? "#dff8ff" : "#fff0c8"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r * e, r * e * 0.9, 0, 0, PI * 2); l.stroke();
              l.globalAlpha = 1;
            } else if (f.type == "domring") {   // closed
              double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + 7, r = f.r * PPU;
              l.globalCompositeOperation = "lighter"; glow(x, y, r * 1.3, "rgba(255,200,100,A)", 0.55 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - q; foreach (var (m, c) in new (double, string)[] { (1.25 - 0.95 * e, "#fff6dc"), (1.1 - 0.7 * e, "#ffc24a") }) { l.strokeStyle = c; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r * m, r * m, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
