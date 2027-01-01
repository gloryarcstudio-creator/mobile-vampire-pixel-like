// render.js: Пострел (C401): scpDarts, scpPose, scpGround, scpStar, scpArch, scpAir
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
        // `scpPose`: bent low as he darts; `scpGround`: the gap he could slip through, chalk arrows along the «ручеёк»; `scpAir`: the arches of raised hands with a gay ribbon to each, stars off two foreheads, his count over his head
        static readonly string[][] SCPCOL = { new[] { "#8a1c34", "#ff5a6a", "#ffb0b0" }, new[] { "#8a4a0c", "#ffc23a", "#fff0a0" }, new[] { "#1c5a2a", "#5ad06a", "#c0ffb0" }, new[] { "#1c3a8c", "#5aa0ff", "#c0e4ff" }, new[] { "#6a1c6a", "#f07ae0", "#ffd0f8" } };
        const string SCPINK = "#150d1c";
        static bool scpDarts(Game s) { var P = s.scp; var R = s.scpRow; return P != null && (s.t < P.at + 0.34 && s.scpN > 0 || R != null && R.past > 0 && s.hero.moving); }
        static double scpPose(Game s, double gait) => scpDarts(s) && s.hero.moving ? 6 + Floor(s.t * 14) % 2 : gait;
        static void scpGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.hero.scamp; var h = s.hero; var R = s.scpRow;
          if (R != null) {
            double end = K.first + (R.n - 1) * K.step + 12, ang = Atan2(R.uy, R.ux), c = Cos(ang), n = Sin(ang);
            for (double d = 10; d < end; d += 10) {   // chalk arrows, running on
              double u = (d + s.t * 26) % end, x = Round(X(R.x + c * u)), y = Round(Y(R.y + n * u)) + 8, a = u < R.far - 4 ? 0.15 : Min(1, R.t * 4) * 0.9 * Min(1, (end - u) / 12);
              for (int o = 1; o >= 0; o--) { l.globalAlpha = a; l.fillStyle = o != 0 ? SCPINK : "#ffffff"; for (int i = 0; i < 4; i++) for (int v = -1; v <= 1; v += 2) l.fillRect(Round(x + (c * -i * 1.4 - n * i * 1.4 * v)) - o, Round(y + (n * -i * 1.4 + c * i * 1.4 * v)) - o, 2 + o * 2, 2 + o * 2); }
            }
            l.globalAlpha = 1; return;
          }
          var G = h.moving && h.fly == null && !s.over ? scpGate(s) : null; if (G == null) return;
          { var (a, b) = G.Value; double ax = X(a.x), ay = Y(a.y) + 7, bx = X(b.x), by = Y(b.y) + 7, w = Or(Hypot(bx - ax, by - ay), 1), ux = (bx - ax) / w, uy = (by - ay) / w, p = (s.t * 3) % 1, mx = (ax + bx) / 2, my = (ay + by) / 2, side = (-uy * h.dirX + ux * h.dirY) >= 0 ? 1 : -1, nx = -uy * side, ny = ux * side;
            for (int j = 0; j < 2; j++) for (int i = 0; i < 3; i++) {   // from both of them towards the gap
              double q = j == 0 ? ax : bx, r = j == 0 ? ay : by, t = a.r * PPU + 2 + i * 4 + p * 4; if (t > w / 2 - 3) continue; double x = Round(q + (j == 0 ? ux : -ux) * t), y = Round(r + (j == 0 ? uy : -uy) * t);
              l.globalAlpha = 1 - i * 0.15; l.fillStyle = SCPINK; l.fillRect(x - 2, y - 2, 5, 5); l.fillStyle = "#ffe07a"; l.fillRect(x - 1, y - 1, 3, 3);
            }
            l.globalAlpha = 0.85; for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? SCPINK : "#ffffff"; for (int i = 0; i < 4; i++) for (int v = -1; v <= 1; v += 2) l.fillRect(Round(mx + nx * (4 - i * 1.5 + p * 3) + ux * i * 1.5 * v) - o, Round(my + ny * (4 - i * 1.5 + p * 3) + uy * i * 1.5 * v) - o, 2 + o * 2, 2 + o * 2); }
            l.globalAlpha = 1; }
        }
        static void scpStar(double x, double y, double r, string c0, string c1) {   // a four-pointed star
          x = Round(x); y = Round(y); l.fillStyle = SCPINK; l.fillRect(x - r - 1, y - 1, r * 2 + 3, 3); l.fillRect(x - 1, y - r - 1, 3, r * 2 + 3); l.fillRect(x - 2, y - 2, 5, 5);
          l.fillStyle = c0; l.fillRect(x - r, y, r * 2 + 1, 1); l.fillRect(x, y - r, 1, r * 2 + 1); l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = c1; l.fillRect(x, y, 1, 1);
        }
        static double scpTop(Foe e, Func<double, double> Y) { var S = SP[Or(e.spr, ENEMIES[e.type].sprite)]; return Y(e.y) - lassoLift(e) - (S != null ? S[0].h / 2.0 : 9); }
        static void scpArch(Game s, Foe a, Foe b, int i, Func<double, double> X, Func<double, double> Y) {   // two with their hands held up, a ribbon between them
          var C = SCPCOL[i % 5]; double d = X(b.x) >= X(a.x) ? 1 : -1; bool wide = Abs(X(b.x) - X(a.x)) > 14;
          double ax = X(a.x) + (wide ? d * 5 : 4), ay = scpTop(a, Y) - 3, bx = X(b.x) - (wide ? d * 5 : -4), by = scpTop(b, Y) - 3, sway = Sin(s.t * 7 + i) * 1.5, mx = (ax + bx) / 2 + sway, my = (ay + by) / 2 - 15, n = Max(8, Ceil(Hypot(bx - ax, by - ay) + 14));
          for (int j = 0; j < 2; j++) { Foe e = j == 0 ? a : b; double hx = j == 0 ? ax : bx, hy = j == 0 ? ay : by; for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? SCPINK : "#ffe0b8"; for (int k = 0; k <= 8; k++) l.fillRect(Round(X(e.x) + (hx - X(e.x)) * k / 8) - o, Round(hy + 9 * (1 - k / 8.0)) - o, 2 + o * 2, 2 + o * 2); } }
          for (int w = 0; w < 3; w++) for (int k = 0; k <= n; k++) {
            double t = k / n, q = 1 - t, x = q * q * ax + 2 * q * t * mx + t * t * bx, y = q * q * ay + 2 * q * t * my + t * t * by + Sin(t * 9 + s.t * 8 + i) * 0.8;
            if (w == 0) { l.fillStyle = SCPINK; l.fillRect(Round(x) - 1, Round(y) - 1, 4, 6); } else if (w == 1) { l.fillStyle = C[1]; l.fillRect(Round(x), Round(y), 2, 4); } else { l.fillStyle = k % 6 < 2 ? "#ffffff" : C[2]; l.fillRect(Round(x), Round(y), 2, 1); }
          }
          for (int j = 1; j < 4; j++) { double t = j * 0.25, q = 1 - t, x = Round(q * q * ax + 2 * q * t * mx + t * t * bx), y = Round(q * q * ay + 2 * q * t * my + t * t * by) + 4, f = Round(Sin(s.t * 9 + t * 8 + i) * 1.2); l.fillStyle = SCPINK; l.fillRect(x - 2 + f, y, 5, 7); l.fillStyle = C[1]; l.fillRect(x - 1 + f, y, 3, 6); l.fillStyle = C[0]; l.fillRect(x + 1 + f, y + 2, 1, 4); }   // its tassels
        }
        static void scpAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.scp; var K = CONFIG.hero.scamp; var h = s.hero; var R = s.scpRow; double x0 = X(h.x), y0 = Y(h.y);
          if (R != null) for (int i = (int)R.n - 1; i >= 0; i--) {
            var L = s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "scr" && e.lasso.m == R.id && e.lasso.i == i && e.lasso.t > K.hop * 0.7);
            if (L.Count == 2) scpArch(s, L[0], L[1], i, X, Y);
          }
          if (scpDarts(s) && h.moving && !s.over) for (int i = 0; i < 4; i++) {   // the wind of it
            double q = (s.t * 5 + i * 0.25) % 1, o = (i - 1.5) * 6, x = Round(x0 - h.dirX * (9 + q * 14) - h.dirY * o), y = Round(y0 - h.dirY * (9 + q * 14) + h.dirX * o); l.globalAlpha = (1 - q) * 0.9; l.fillStyle = "#ffffff"; for (int k = 0; k < 6; k++) l.fillRect(Round(x - h.dirX * k), Round(y - h.dirY * k), 1, 1);
          }
          l.globalAlpha = 1;
          if (R == null && P != null && !s.over && h.fly == null && P.n > 0 && (s.t < P.at + 2.2 || P.n >= K.need)) {   // his count
            double a = P.n >= K.need ? 1 : Min(1, (P.at + 2.2 - s.t) * 3), y = Round(y0 - 30); l.globalAlpha = a;
            for (int i = 0; i < K.need; i++) { double x = Round(x0 - (K.need - 1) * 4.5 + i * 9), new1 = i == P.n - 1 ? Max(0, 1 - (s.t - P.at) / 0.3) : 0, up = P.n >= K.need ? Round(Sin(s.t * 12 - i) * 2) : 0; if (i < P.n) scpStar(x, y - up - Round(new1 * 4), 2 + Round(new1 * 2), "#ffc23a", "#ffffff"); else { l.fillStyle = SCPINK; l.fillRect(x - 1, y - 1, 4, 4); l.fillStyle = "#8fa2c8"; l.fillRect(x, y, 2, 2); } }
            l.globalAlpha = 1;
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "scpbump") {   // foreheads
              double g = Max(0, 1 - q * 2.6), r = Round((f.n > 2 ? 15 : 12) * g), rr = f.r * PPU * Min(1, q * 2.4);
              if (rr > 3 && q < 0.5) for (int j = 0; j < 2; j++) { l.globalAlpha = (1 - q * 2) * 0.9; l.strokeStyle = j == 0 ? SCPINK : "#ffe07a"; l.lineWidth = j == 0 ? 4 : 2; l.beginPath(); l.ellipse(x, y, rr, rr * 0.86, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = 1; if (r > 1) { double yy = y - 6; for (int i = 0; i < 8; i++) { double a = i * 0.785 + f.seed, m = r * (i % 2 != 0 ? 0.62 : 1); for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? SCPINK : i % 2 != 0 ? "#ff9a42" : "#ffe07a"; for (double k = 0; k <= m; k += 1.5) l.fillRect(Round(x + Cos(a) * k) - o, Round(yy + Sin(a) * k) - o, 2 + o * 2, 2 + o * 2); } } l.fillStyle = "#ffffff"; l.fillRect(Round(x) - 3, Round(yy) - 3, 7, 7); }
              l.globalAlpha = Min(1, (1 - q) * 2.5); for (int i = 0; i < 4; i++) { double a = -PI / 2 + (i - 1.5) * 0.75 + (hash(i, f.seed) - 0.5) * 0.4, m = 24 * e; scpStar(x + Cos(a) * m, y - 8 + Sin(a) * m + q * q * 12, i % 2 != 0 ? 2 : 3, i % 2 != 0 ? "#ffffff" : "#ffc23a", "#ffffff"); }
              l.globalAlpha = 1;
            } else if (f.type == "scpset") {   // five: the row is due
              for (int i = 0; i < 10; i++) { double a = i * 0.628, m = 12 + 20 * e; l.globalAlpha = 1 - q; scpStar(x0 + Cos(a) * m, y0 + Sin(a) * m * 0.8, i % 2 != 0 ? 3 : 2, SCPCOL[i % 5][1], "#ffffff"); }
              l.globalAlpha = 1;
            } else if (f.type == "scpline") {   // «Ручеёк!»: notes off him, dust under their feet
              for (int i = 0; i < 5; i++) { double u = Round(x0 - 20 + i * 10 + Sin(s.t * 8 + i) * 2), v = Round(y0 - 22 - e * 22 - (i % 2) * 6); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = SCPINK; l.fillRect(u - 1, v - 7, 6, 9); l.fillRect(u - 3, v - 1, 6, 5); l.fillStyle = SCPCOL[i][1]; l.fillRect(u + 1, v - 6, 1, 7); l.fillRect(u + 1, v - 6, 3, 2); l.fillRect(u - 2, v, 4, 3); }
              l.globalAlpha = 1;
            } else if (f.type == "scpdone") {   // out at the far end: ribbons fly
              for (int i = 0; i < 20; i++) { double a = i * 2.4, m = (14 + 30 * hash(i, 5)) * e, u = Round(x0 + Cos(a) * m), v = Round(y0 - 6 + Sin(a) * m * 0.8 - Sin(q * PI) * 14 + q * q * 20); bool w = Floor(q * 12 + i) % 2 != 0; l.globalAlpha = Min(1, (1 - q) * 2.5); l.fillStyle = SCPINK; l.fillRect(u - 1, v - 1, w ? 6 : 4, w ? 4 : 6); l.fillStyle = SCPCOL[i % 5][1]; l.fillRect(u, v, w ? 4 : 2, w ? 2 : 4); l.fillStyle = SCPCOL[i % 5][2]; l.fillRect(u, v, w ? 2 : 1, 1); }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
