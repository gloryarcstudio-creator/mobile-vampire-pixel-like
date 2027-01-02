// render.js: испытание «Холодно — горячо» (C404): wrmGround, wrmAir, wrmFrame, wrmEdge, wrmFx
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
        // «Холодно — горячо» (Sim.Warm.cs). `wrmGround`: his footprints in the colour of the warmth there, and the smouldering ground round him; `wrmAir`: the stone while he counts and when it is found, the glass by his side, the word over his head, ice on him,
        // `wrmEdge`, hoarfrost or glow along the edges of the screen, and `wrmFx`
        static readonly string[] WRM_COL = { "#3a6cff", "#4a9cff", "#7cd4ff", "#ffe27a", "#ffb02e", "#ff7420", "#ff3418" };
        static readonly (double r, double w, string c, double k)[] WRMHOPR = { (16, 3, "#ff6a1e", 0.92), (10, 2, "#ffe27a", 0.92) }, WRMFROZER = { (46, 6, "#3a6cff", 0.92), (46, 3, "#bfe6ff", 0.92), (30, 2, "#ffffff", 0.92) }, WRMOUTR = { (24, 3, "#bfe6ff", 0.92) };
        static string wrmCol(double q) => WRM_COL[(int)Max(0, Min(6, Floor(q * 6.99)))];
        static double wrmFeel(Game s) => s.wrmIce > s.t ? 0 : s.wrmHot > s.t ? 1 : s.wrm != null && s.wrm.st == "seek" ? s.wrm.q : 0.5;   // how warm he is now, all told
        static void wrmGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.wrm; var R = s.wrm; var h = s.hero; double q = wrmFeel(s);
          if (R != null && R.L.Count > 0) {
            var L = R.L; int n = L.Count / 3; double end = R.st == "seek" ? 1 : Max(0, 1 - R.t / C.show);
            for (int i = 0; i < n; i++) {
              int j = Math.Min(n - 2, i); double x = L[i * 3], y = L[i * 3 + 1], v = L[i * 3 + 2], dx = n > 1 ? L[j * 3 + 3] - L[j * 3] : 1, dy = n > 1 ? L[j * 3 + 4] - L[j * 3 + 1] : 0, d = Or(Hypot(dx, dy), 1), m = i % 2 != 0 ? 3 : -3, px = Round(X(x) - dy / d * m), py = Round(Y(y) + 9 + dx / d * m);
              if (px < -4 || py < -4 || px > W + 4 || py > H + 4) continue;
              double hx = Round(dx / d * 4), hy = Round(dy / d * 4);
              l.globalAlpha = end * (0.35 + 0.65 * (i + 1) / n); l.fillStyle = "rgba(16,10,34,0.75)"; l.fillRect(px - 2, py - 2, 6, 6); l.fillRect(px - hx - 2, py - hy - 2, 5, 5); l.fillStyle = wrmCol(v); l.fillRect(px - 1, py - 1, 4, 4); l.fillRect(px - hx - 1, py - hy - 1, 3, 3);
              if (v >= C.hot && Floor(s.t * 7 + i * 1.7) % 4 == 0) { l.fillStyle = "#fff2a0"; l.fillRect(px, py - 2 - Floor(s.t * 14 + i) % 3, 1, 2); }
            }
            l.globalAlpha = 1;
          }
          if (q >= C.hot && h.hp > 0) {   // embers in the grass, as far as they singe
            double r = wrmGlow(q) * PPU, x = X(h.x), y = Y(h.y) + 4; l.fillStyle = "rgba(255,90,20,0.16)"; l.beginPath(); l.ellipse(x, y, r, r * 0.9, 0, 0, PI * 2); l.fill(); l.fillStyle = "rgba(255,170,50,0.14)"; l.beginPath(); l.ellipse(x, y, r * 0.6, r * 0.54, 0, 0, PI * 2); l.fill();
            double n = Round(r * 0.55); for (int i = 0; i < n; i++) { double a = i * 2.39996, d = r * Sqrt((i + 0.5) / n), u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.9), k = (Floor(s.t * 6 + i * 1.3) + i) % 4; l.fillStyle = k == 0 ? "#fff2a0" : k == 1 ? "#ffb02e" : k == 2 ? "#ff6a1e" : "#a02410"; l.fillRect(u, v, k < 2 ? 2 : 3, 2); if (k == 0) l.fillRect(u, v - 3, 1, 2); }
          }
        }
        static void wrmAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.wrm; var R = s.wrm; var h = s.hero; double x = Round(X(h.x)), y = Round(Y(h.y)), q = wrmFeel(s);
          foreach (var f in s.fx) if (f.type.StartsWith("wrm", StringComparison.Ordinal)) wrmFx(s, f, X, Y);
          if (s.wrmIce > s.t) {   // ice to the waist, and icicles
            double k = Min(1, (s.wrmIce - s.t) / 0.4); l.globalAlpha = 0.75 * k; l.fillStyle = "#1c2c5a"; l.fillRect(x - 9, y - 2, 18, 13); l.fillStyle = "#7cc4ff"; l.fillRect(x - 8, y - 1, 16, 11); l.fillStyle = "#d8f2ff"; l.fillRect(x - 7, y, 5, 3); l.fillRect(x + 3, y + 3, 3, 5); l.fillStyle = "#ffffff"; for (int i = 0; i < 5; i++) l.fillRect(x - 8 + i * 4, y - 3 - i * 3 % 4, 2, 3 + i * 3 % 4); l.globalAlpha = 1;
          } else if (s.wrmHot > s.t) for (int i = 0; i < 7; i++) { double u = (s.t * 1.5 + i * 0.37) % 1; l.globalAlpha = Min(1, (s.wrmHot - s.t) / 0.5) * (1 - u); l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ff8a2a"; l.fillRect(Round(x + Sin(i * 2.3 + s.t * 2) * 12), Round(y + 8 - u * 32), 2, 3); l.globalAlpha = 1; }
          if (R != null && R.st == "hide") {   // it spins over his head, flares up, and down it goes, into the ground
            double u = R.t / C.hide, z = u < 0.2 ? u / 0.2 : 1, a = u * 15, dive = Max(0, (u - 0.72) / 0.28); l.globalAlpha = dive > 0.85 ? (1 - dive) / 0.15 : 1; double sx = Round(x + Sin(a) * 9 * (1 - dive)), sy = Round(y - 20 - 18 * z - Sin(Min(1, dive * 2) * PI / 2) * 14 + dive * dive * 56);
            for (int i = 0; i < 8; i++) { double b = i / 8.0 * PI * 2 + s.t * 3, d = 14 + Sin(s.t * 20 + i * 2) * 2; l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ff8a2a"; l.fillRect(Round(sx + Cos(b) * d), Round(sy + Sin(b) * d), 2, 2); }
            spr("wrmstone", Floor(s.t * 9) % 4, sx, sy, false); l.globalAlpha = 1;
          }
          if (R != null && R.st == "out") {   // up it leaps
            double u = R.t / C.show, sx = Round(X(R.x)), sy = Round(Y(R.y) - Sin(Min(1, u * 1.15) * PI) * 34); l.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1; for (int i = 0; i < 12; i++) { double b = i / 12.0 * PI * 2 + s.t * 2, d = 15 + i % 2 * 6; l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ff8a2a"; for (int j = 0; j < 4; j++) l.fillRect(Round(sx + Cos(b) * (d + j * 2)), Round(sy + Sin(b) * (d + j * 2)), 2, 2); } spr("wrmstone", Floor(s.t * 12) % 4, sx, sy, false); l.globalAlpha = 1;
          }
          wrmEdge(s, q);
          if (R == null || R.st == "hide") return;
          if (R.st == "seek") { double v = R.q - R.p, tr = v > 0.006 ? 1 : v < -0.006 ? 2 : 0, jx = R.q >= C.band[3] ? Round(Sin(s.t * 50)) : 0; spr("wrmgauge", Round(R.q * 11) + 12 * (tr != 0 && Floor(s.t * 5) % 3 != 0 ? tr : 0), x - 21 + jx, y - 8, false); }
          if (R.w >= 0 && R.wt < 1.1) { double u = Min(1, R.wt / 0.14); var k = SP["wrmword"][(int)R.w]; l.globalAlpha = R.wt > 0.9 ? (1.1 - R.wt) / 0.2 : 1; spr("wrmword", R.w, Round(Max(k.w / 2.0 + 3, Min(W - k.w / 2.0 - 3, x))) + (R.w == 4 || R.w == 0 ? Round(Sin(s.t * 55)) : 0), Round(y - 26 - u * 10 + (u < 1 ? 0 : Sin(R.wt * 9) * 1)), false); l.globalAlpha = 1; }
        }
        static void wrmFrame(double v, string c) { l.fillStyle = c; l.fillRect(0, 0, W, v); l.fillRect(0, H - v, W, v); l.fillRect(0, v, v, H - v * 2); l.fillRect(W - v, v, v, H - v * 2); }
        static void wrmEdge(Game s, double q) {   // hoarfrost grows from the edges, or a glow
          var C = CONFIG.wrm; double cold = Max(0, (C.mild - q) / C.mild), hot = Max(0, (q - C.hot) / (1 - C.hot));
          if (cold > 0.05) {
            double n = Ceil(W / 7.0), m = Ceil(H / 7.0); string c0 = $"rgba(120,180,255,{(0.16 * cold).toFixed(3)})", c1 = $"rgba(190,228,255,{(0.6 * cold).toFixed(3)})", c2 = $"rgba(244,252,255,{(0.75 * cold).toFixed(3)})";
            for (int i = 0; i < 3; i++) wrmFrame(3 + i * 4, c0);
            for (int k = 0; k < 2; k++) for (int i = 0; i < n; i++) { double g = Round((3 + 15 * Pow(hash(i, 31 + k), 2)) * cold), y = k != 0 ? H - g : 0; l.fillStyle = i % 3 != 0 ? c1 : c2; l.fillRect(i * 7, y, 4, g); l.fillRect(i * 7 + 1, k != 0 ? y - 3 : g, 2, 3); }
            for (int k = 0; k < 2; k++) for (int i = 0; i < m; i++) { double g = Round((2 + 13 * Pow(hash(i, 41 + k), 2)) * cold), x = k != 0 ? W - g : 0; l.fillStyle = i % 3 != 0 ? c1 : c2; l.fillRect(x, i * 7, g, 4); l.fillRect(k != 0 ? x - 3 : g, i * 7 + 1, 3, 2); }
            for (int i = 0; i < 9; i++) { double u = (s.t * (0.1 + 0.05 * hash(i, 3)) + hash(i, 7)) % 1; l.globalAlpha = cold * Min(1, Min(u * 6, (1 - u) * 6)) * 0.9; spr("wrmflake", i % 2, Round(hash(i, 11) * W + Sin(s.t * 0.9 + i) * 12), Round(u * H), false); } l.globalAlpha = 1;
          } else if (hot > 0) {
            string c0 = $"rgba(255,110,30,{(0.13 * hot * (0.85 + 0.15 * Sin(s.t * 6))).toFixed(3)})"; for (int i = 0; i < 3; i++) wrmFrame(3 + i * 4, c0);
            for (int i = 0; i < 12; i++) { double u = (s.t * (0.35 + 0.2 * hash(i, 5)) + hash(i, 9)) % 1; l.globalAlpha = hot * (1 - u); l.fillStyle = i % 3 != 0 ? "#ff9a3a" : "#ffe27a"; l.fillRect(Round(hash(i, 13) * W + Sin(s.t * 2 + i) * 6), Round(H - u * H * 0.5), 2, 3); } l.globalAlpha = 1;
          }
        }
        static void wrmFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "wrmflare") {   // the heat rolls out
            double r = f.r * PPU; if (q < 0.5) { l.globalAlpha = 0.35 * (1 - q * 2); l.fillStyle = "#ffb02e"; l.beginPath(); l.ellipse(x, y, r * e, r * e * 0.92, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1; }
            kntRings(x, y, e, q, new[] { (r, 10.0, "#a02410", 0.92), (r, 6.0, "#ff6a1e", 0.92), (r * 0.94, 3.0, "#ffe27a", 0.92), (r * 0.7, 4.0, "#ff8a2a", 0.92), (r * 0.45, 2.0, "#fffbe0", 0.92) });
            for (int i = 0; i < 40; i++) { double a = i * 2.39996, d = r * (0.3 + 0.75 * hash(f.seed, i)) * e, z = Sin(Min(1, q * 1.2) * PI) * (10 + 24 * hash(i, 4)), g = Max(1, Round((i % 3 != 0 ? 4 : 6) * (1 - q * 0.7))), u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.9 - z); l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = "#7a1410"; l.fillRect(u - 1, v - 1, g + 2, g + 2); l.fillStyle = WRM_COL[3 + i % 4]; l.fillRect(u, v, g, g); } l.globalAlpha = 1; return;
          }
          if (f.type == "wrmhop") {   // it burnt its heel
            kntRings(x, y, e, q, WRMHOPR); for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2 + f.seed, d = (5 + 9 * hash(f.seed, i)) * e, z = e * (14 + 10 * hash(i, 6)), g = Max(1, Round(4 * (1 - q))); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = WRM_COL[3 + i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y + 6 + Sin(a) * d * 0.5 - z), g, g + 1); }
            l.globalAlpha = Min(1, (1 - q) * 3); for (int z = 0; z < 2; z++) { l.fillStyle = z != 0 ? "#ffe27a" : "#5a1408"; double w = z != 0 ? 0 : 1, t = Round(y - 20 - e * 8); l.fillRect(Round(x) - 1 - w, t - w, 3 + w * 2, 7 + w * 2); l.fillRect(Round(x) - 1 - w, t + 9 - w, 3 + w * 2, 3 + w * 2); } l.globalAlpha = 1; return;
          }
          if (f.type == "wrmfroze") { kntRings(x, y, e, q, WRMFROZER); for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2, d = 44 * e * (0.6 + 0.5 * hash(i, 2)); l.globalAlpha = 1 - q; spr("wrmflake", i % 2, Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.9), false); } l.globalAlpha = 1; return; }
          if (f.type == "wrmout") { kntRings(x, y, e, q, WRMOUTR); l.globalAlpha = Min(1, (1 - q) * 4); spr("wrmstone", q < 0.25 ? Floor(s.t * 12) % 4 : q < 0.45 ? 4 : 5, Round(x), Round(y - Sin(Min(1, q * 2.5) * PI) * 10), false); l.globalAlpha = 1; }
        }
    }
}
