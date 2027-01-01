// render.js: Крестики-нолики (C400): oxoChalk, oxoRing, oxoCross2, oxoLeft, oxoGround, oxoSpot, oxoAt, oxoRival, oxoAir, oxoMark, oxoLights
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
        // `oxoGround`: the slate on the ground, its lines and marks in chalk; `oxoRival`: the rival, among the foes; `oxoAir`, over all of them: the strokes; `oxoMark`: a small cross on whoever they have met
        static readonly string[] OXO_GOLD = { "#fff2b8", "#ffc83c", "#ff9a24" }, OXO_BLUE = { "#d8f2ff", "#8cd0ff", "#5aa4f0" }, OXO_WHITE = { "#ffffff", "#dfe8ee", "#b8c6d0" }, OXO_RED = { "#fff0c0", "#ff9a3c", "#f0482c" }, OXO_COLD = { "#e6d6a4", "#c4a462", "#a07c44" }, OXO_FAINT = { "#a8c4d4", "#7ea0b8", "#5c7c98" }, OXO_DARK = { "#6a1408", "#6a1408", "#6a1408" };
        static readonly string[] OXO_LINE = { "#ffffff", "#fff2b8", "#ffc83c", "#ff8a1c", "#8a3408" }, OXO_HOT = { "#ffffff", "#ffd890", "#ff7a2c", "#e02c1c", "#7a0c1c" };
        static void oxoChalk(double x0, double y0, double x1, double y1, double w, string[] cols, double q, double seed) {   // a line of chalk, drawn as far as `q`
          double d = Or(Hypot(x1 - x0, y1 - y0), 1), n = Ceil(d / 3), m = Max(1, Round(w / 2)), ux = (x1 - x0) / d, uy = (y1 - y0) / d;
          for (int i = 0; i <= n * q; i++) for (int j = 0; j < m; j++) {
            double h = hash(i * 7 + j, seed); if (h < (j == 0 || j == m - 1 ? 0.3 : 0.06)) continue;
            double v = (j - (m - 1) / 2) * 2; l.fillStyle = cols[(int)Floor(h * 97) % 3]; l.fillRect(Round(x0 + ux * i * 3 - uy * v) - 1, Round(y0 + uy * i * 3 + ux * v) - 1, 3, 3);
          }
        }
        static void oxoRing(double x, double y, double r, double w, string[] cols, double q, double seed) {
          double n = Ceil(PI * 2 * r / 3), m = Max(1, Round(w / 2));
          for (int i = 0; i < n * q; i++) for (int j = 0; j < m; j++) {
            double h = hash(i * 7 + j, seed); if (h < (j == 0 || j == m - 1 ? 0.3 : 0.06)) continue;
            double a = i / n * PI * 2 - 1.2, v = r + (j - (m - 1) / 2) * 2; l.fillStyle = cols[(int)Floor(h * 97) % 3]; l.fillRect(Round(x + Cos(a) * v) - 1, Round(y + Sin(a) * v) - 1, 3, 3);
          }
        }
        static void oxoCross2(double x, double y, double r, double w, string[] cols, double q, double seed) { oxoChalk(x - r, y - r, x + r, y + r, w, cols, Min(1, q * 2), seed); if (q > 0.5) oxoChalk(x + r, y - r, x - r, y + r, w, cols, Min(1, q * 2 - 1), seed + 3); }
        static double oxoLeft(OxoBoard B) => B.st == "play" ? 1 : Max(0, 1 - Max(0, B.t - (B.st == "won" ? B.L.Count * OXO.again + OXO.run : 0)) / OXO.fade);
        static void oxoGround(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var w in s.weapons) if (w.oxo != null) foreach (var B in w.oxo) {
            double c = B.c * PPU, x = Round(X(B.x)), y = Round(Y(B.y)), al = oxoLeft(B), R = Round(c * 1.5); bool play = B.st == "play", big = T(w.st.blind); double t = play ? B.t : 9; var CR = big ? OXO_RED : OXO_GOLD; if (al <= 0) continue;
            l.globalAlpha = 0.46 * al * Min(1, t / 0.15); l.fillStyle = big ? "#220c18" : "#0a1826"; l.fillRect(x - R, y - R, R * 2, R * 2); l.globalAlpha = 0.5 * al * Min(1, t / 0.15);
            l.fillRect(x - R, y - R, R * 2, 2); l.fillRect(x - R, y + R - 2, R * 2, 2); l.fillRect(x - R, y - R, 2, R * 2); l.fillRect(x + R - 2, y - R, 2, R * 2);
            if (play) foreach (var L in OXO_ROWS) {   // one step to a row: come here
              int e = 0, o = -1; foreach (int i in L) { if (B.m[i] == 1) e++; if (o < 0 && !T(B.m[i])) o = i; } if (e < 2 || o < 0) continue;
              double gx = Round(X(oxoX(B, o))), gy = Round(Y(oxoY(B, o))), u = 0.5 + 0.5 * Sin(s.t * 11), k = Round(c / 2) - 2; l.globalAlpha = 0.16 + 0.16 * u; l.fillStyle = CR[1]; l.fillRect(gx - k, gy - k, k * 2, k * 2); l.globalAlpha = 0.25 + 0.3 * u; oxoCross2(gx, gy, c * 0.27, 4, CR, 1, 40 + o);
            }
            l.globalAlpha = 0.9 * al; double h = Round(c / 2);
            for (int i = 0; i < 4; i++) { double q = Max(0, Min(1, (t - i * 0.05) / 0.16)), v = (i % 2 != 0 ? 1 : -1) * h; if (q <= 0) continue; if (i < 2) oxoChalk(x + v, y - R + 4, x + v, y + R - 4, 4, OXO_WHITE, q, B.id * 5 + i); else oxoChalk(x - R + 4, y + v, x + R - 4, y + v, 4, OXO_WHITE, q, B.id * 5 + i); }
            for (int i = 0; i < 9; i++) if (T(B.m[i])) {
              double mx = Round(X(oxoX(B, i))), my = Round(Y(oxoY(B, i))), age = Max(0, s.t - B.at[i]); bool one = B.m[i] == 1;
              if (age < 0.22) { l.globalAlpha = (1 - age / 0.22) * (one ? 0.6 : 0.35); l.fillStyle = one ? CR[0] : OXO_BLUE[1]; l.fillRect(mx - h + 2, my - h + 2, h * 2 - 4, h * 2 - 4); }
              double hot = one && play ? Max(0, 1 - age / OXO.hot) : 0; bool trod = one && s.t - B.g[i] < 0.18;
              if (hot > 0) { glow(mx, my, c * 0.75, big ? "rgba(255,90,40,A)" : "rgba(255,190,60,A)", (0.16 + 0.1 * Sin(s.t * 14 + i)) * Min(1, hot * 3) + (trod ? 0.25 : 0)); for (int k = 0; k < 7; k++) { double u = (s.t * 1.6 + hash(k, i + B.id)) % 1, v = hash(k, i * 3 + 1) * 2 - 1; l.globalAlpha = al * (1 - u) * Min(1, hot * 3); l.fillStyle = CR[k % 3]; l.fillRect(Round(mx + v * c * 0.3), Round(my + Abs(v) * c * 0.3 * (k % 2 != 0 ? 1 : -1) - u * 13), k % 3 != 0 ? 2 : 3, 3); } }
              l.globalAlpha = al; if (one) oxoCross2(mx, my, c * (0.3 + 0.12 * Max(0, 1 - age / 0.16) + (trod ? 0.05 : 0)), B.st == "won" ? 9 : trod ? 9 : 7, play && !T(hot) ? OXO_COLD : CR, Min(1, age / 0.12 + 0.2), B.id + i * 9); else { bool shut = play && age < w.st.grip; if (shut && age > 0.2) { l.globalAlpha = al * (0.3 + 0.15 * Sin(s.t * 9 + i)); oxoRing(mx, my, c * (0.4 + 0.02 * Sin(s.t * 9 + i)), 3, OXO_BLUE, 1, B.id + i); l.globalAlpha = al; } oxoRing(mx, my, c * 0.31, 6, !play || shut ? OXO_BLUE : OXO_FAINT, Min(1, age / 0.22), B.id + i * 9); }
            }
            if (B.st == "lost") foreach (var P in B.L) { l.globalAlpha = al; double q = Min(1, B.t / 0.2), u = Cos(P.a) * P.r, v = Sin(P.a) * P.r; oxoChalk(X(P.x - u), Y(P.y - v), X(P.x + u), Y(P.y + v), 8, OXO_BLUE, q, B.id); }
            l.globalAlpha = 1;
          }
        }
        static (double x, double y) oxoSpot(OxoBoard B, double i) => i < 0 ? (B.x + B.c * 1.5 + 7, B.y - B.c * 1.15) : (oxoX(B, (int)i), oxoY(B, (int)i) + B.c * 0.24);
        static (double x, double y, double z, double u) oxoAt(OxoBoard B) {   // where the rival is, how high, how far on in his hop
          var (x0, y0) = oxoSpot(B, B.was); if (B.aim < 0) return (x0, y0, 0, 1);
          var (x1, y1) = oxoSpot(B, B.aim); double u = Max(0, Min(1, (B.t - B.hop) / 0.3)); return (x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 4 * u * (1 - u) * 18, u);
        }
        static void oxoRival(Game s, Weapon w, OxoBoard B, Func<double, double> X, Func<double, double> Y) {
          double px, py, pz, pu; if (B.st == "play") (px, py, pz, pu) = oxoAt(B); else { (px, py) = oxoSpot(B, B.aim >= 0 ? B.aim : B.was); pz = B.st == "lost" ? Abs(Sin(B.t * 11)) * 8 : 0; pu = 1; }
          double x = Round(X(px)), y = Round(Y(py)), al = oxoLeft(B), last = double.NegativeInfinity; for (int i = 0; i < 9; i++) last = Max(last, B.m[i] == 2 ? B.at[i] : -9);
          int f = B.st == "won" ? 3 : B.st == "lost" ? 4 : B.st == "tie" ? 0 : B.aim >= 0 ? pu < 1 ? 1 : 2 : s.t - last < 0.3 ? 2 : 0; if (al <= 0 || B.st == "play" && B.t < 0.1) return;
          l.globalAlpha = al; shadow(x, y, 14); spr("oxorival", f + (T(w.st.blind) ? 5 : 0), x, y - 12 - Round(pz) - (f == 0 ? Round(Abs(Sin(s.t * 6)) * 2) : 0), px < s.hero.x == (f != 2), false);
          if (f == 2) for (int i = 0; i < 5; i++) { double u = (s.t * 3 + i / 5.0) % 1; l.globalAlpha = al * (1 - u); l.fillStyle = OXO_BLUE[i % 3]; l.fillRect(Round(x + (i - 2) * 4 + Sin(i * 9 + s.t * 5) * 3), Round(y - 2 - u * 10), 2, 2); }
          l.globalAlpha = 1;
        }
        static void oxoAir(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var w in s.weapons) if (w.oxo != null) foreach (var B in w.oxo) if (B.st == "won") {
            foreach (var P in B.L) {
              if (P.q <= 0) continue;
              double o = Max(0, B.t - P.from - OXO.run), al = 1 - o / 0.5; if (al <= 0) continue;
              double ux = Cos(P.a), uy = Sin(P.a), r = P.r * PPU, x = X(P.x), y = Y(P.y), hi = (P.q * 2 - 1) * r, W0 = P.w * PPU * (T(P.big) ? 1.15 : 0.95) * (1 - 0.35 * o / 0.5); bool hot = T(P.big) || T(w.st.blind);
              double N = Ceil(r / 2); int K = (int)Ceil(W0 / 8); var C = hot ? OXO_HOT : OXO_LINE;   // chalk: ragged at the edges, whole in the middle
              l.lineCap = "round"; l.globalAlpha = al * 0.4; l.strokeStyle = C[4]; l.lineWidth = Max(1, W0 * 1.1); l.beginPath(); l.moveTo(x - ux * r, y - uy * r); l.lineTo(x + ux * hi, y + uy * hi); l.stroke(); l.lineCap = "butt"; l.lineWidth = 1; l.globalAlpha = al;
              for (int i = 0; i <= N; i++) { double u = i / N * 2 * r - r; if (u > hi) break; double ax = x + ux * u, ay = y + uy * u; if (ax < -20 || ay < -20 || ax > W + 20 || ay > H + 20) continue; for (int j = -K; j <= K; j++) { double e = Math.Abs(j) / (double)K, h = hash(i * 31 + j, B.id + P.from * 50); if (h < e * e * 0.62 + 0.05 + o * 0.9) continue; l.fillStyle = C[(int)Max(0, Min(4, Floor(e * 3.4 + h * 1.4)))]; l.fillRect(Round(ax - uy * j * 4) - 2, Round(ay + ux * j * 4) - 2, 4, 4); } }
              for (int i = 0; i < 46; i++) { double h = hash(i, B.id + P.from * 50), u = h * 2 - 1; if (u * r > hi) continue; double side = i % 2 != 0 ? 1 : -1, v = side * W0 * (0.45 + hash(i, 5) * 0.4 + o * 1.6), z = o * 30 * hash(i, 9); l.globalAlpha = al; l.fillStyle = i % 3 != 0 ? "#ffe08a" : hot ? "#ff6a3c" : "#ffffff"; l.fillRect(Round(x + ux * u * r - uy * v), Round(y + uy * u * r + ux * v - z), i % 4 != 0 ? 3 : 5, 3); }
              if (P.q < 1) { glow(x + ux * hi, y + uy * hi, W0 * 2.2, "rgba(255,220,130,A)", 0.8); l.globalAlpha = 1; l.fillStyle = "#ffffff"; for (int i = 0; i < 8; i++) { double a = i * 0.785 + s.t * 20, d = W0 * (0.5 + hash(i, Floor(s.t * 30)) * 0.8); l.fillRect(Round(x + ux * hi + Cos(a) * d) - 2, Round(y + uy * hi + Sin(a) * d) - 2, 4, 4); } }
            }
            l.globalAlpha = 1; if (B.n > 1 && B.t > 0.15) { double u = Min(1, (B.t - 0.15) / 0.12), al = oxoLeft(B), y = Round(Y(B.y) - B.c * PPU * 1.5 - 16 - 6 * u), x = Round(X(B.x)); l.globalAlpha = al; for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? "#3a1408" : "#ffe08a"; for (int i = 0; i < 5; i++) { double a = i == 1 ? 2 : i == 2 || i == 3 ? 4 : 0, b = i == 1 ? 2 : i == 2 || i == 4 ? 4 : 0; l.fillRect(x - 13 + a - o, y + 2 + b - o, 2 + o * 2, 2 + o * 2); } } digits(x + 3, y, B.n, "#ffe08a", 2); l.globalAlpha = 1; }
          }
        }
        static void oxoDust(Fx f, Func<double, double> X, Func<double, double> Y) {   // chalk off the slate, all over the board and a little beyond
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q) * (1 - q), R = f.r * PPU, x = X(f.x), y = Y(f.y);
          for (int i = 0; i < 90; i++) { double a = hash(i, f.seed) * PI * 2, d = R * 1.35 * Sqrt(hash(i, f.seed + 7)) * (0.35 + 0.65 * e), z = 3 + Floor(hash(i, 3) * 4) * (q < 0.5 ? 1 : 0.6); l.globalAlpha = Min(0.85, (1 - q) * 1.5) * (0.5 + 0.5 * hash(i, 11)); l.fillStyle = OXO_WHITE[i % 3]; l.fillRect(Round(x + Cos(a) * d - z / 2), Round(y + Sin(a) * d - z / 2 - 10 * e * hash(i, 5)), Round(z), Round(z)); }
          l.globalAlpha = 1;
        }
        static void oxoMark(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, r = (T(f.k) ? 9 : 7) * (1 + 1.2 * Max(0, 1 - q * 5)); l.globalAlpha = Min(1, (1 - q) * 2.5); oxoCross2(Round(X(f.x)), Round(Y(f.y)) - 4, r, 6, OXO_DARK, 1, f.seed); oxoCross2(Round(X(f.x)), Round(Y(f.y)) - 4, r - 1, 3, OXO_RED, 1, f.seed + 1); l.globalAlpha = 1;
        }
        static void oxoLights(Weapon w, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          foreach (var B in w.oxo) { light(X(B.x), Y(B.y), B.c * PPU * 2, 0.55 * oxoLeft(B)); foreach (var P in B.L) if (B.st == "won" && P.q > 0) for (int i = -2; i < 3; i++) light(X(P.x + Cos(P.a) * P.r * i * 0.45), Y(P.y + Sin(P.a) * P.r * i * 0.45), 60, 0.7 * oxoLeft(B)); }
        }
    }
}
