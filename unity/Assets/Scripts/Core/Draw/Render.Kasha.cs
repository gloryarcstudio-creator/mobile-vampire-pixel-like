// render.js: Горшочек каши (C362): kasEdge, kasBlob, kasGround, drawKasPot, kasLip, kasAir, kasAura, kasFx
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
        // `kasGround`: the porridge on the ground; `drawKasPot`: the pot among the crowd; `kasLip`: the porridge round the feet of whoever stands in it;
        // `kasAir`: the steam, the smell that calls them, the sign over the pot
        static readonly string[] KAS_COL = { "#7a4a18", "#d8a24a", "#f0ca78", "#fbe6ac", "#fffbe4" };
        static double kasEdge(double R, double a, double seed, double t) => R * (1 + 0.055 * Sin(a * 3 + seed * 9) + 0.04 * Sin(a * 5 - t * 0.5 + seed * 4) + 0.022 * Sin(a * 9 + t * 0.8));   // it runs in tongues, and they creep
        static readonly double[] kasLo = new double[400], kasHi = new double[400];
        static void kasBlob(double x, double y, double R, double seed, double t, string col) {   // one layer of it: an outline of 56 points, filled row by row
          double sq = CONFIG.props.kasha.squash; int hy = (int)Min(199, Ceil(R * 1.13 * sq)); const int n = 56;
          for (int j = 0; j <= hy * 2; j++) { kasLo[j] = 1e9; kasHi[j] = -1e9; }
          double u0 = 0, v0 = 0;
          for (int i = 0; i <= n; i++) {
            double a = i / (double)n * PI * 2, r = kasEdge(R, a, seed, t), u = Cos(a) * r, v = Sin(a) * r * sq + hy;
            if (i > 0) for (int j = (int)Max(0, Ceil(Min(v0, v))), e = (int)Min(hy * 2, Floor(Max(v0, v))); j <= e; j++) {
              double q = v == v0 ? 0 : (j - v0) / (v - v0), w = u0 + (u - u0) * q; if (w < kasLo[j]) kasLo[j] = w; if (w > kasHi[j]) kasHi[j] = w;
            }
            u0 = u; v0 = v;
          }
          l.fillStyle = col;
          for (int j = 0; j <= hy * 2; j++) if (kasHi[j] > kasLo[j]) { double a = Round(kasLo[j]); l.fillRect(x + a, y - hy + j, Round(kasHi[j]) - a, 1); }
        }
        static void kasGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.kasha; double sq = C.squash;
          foreach (var k in s.kas) {
            double R = kasReach(k) * PPU, x = Round(X(k.x)), y = Round(Y(k.y)), full = C.r[1] * PPU; bool late = k.st == "boil" && k.t > C.t - C.late; double fade = k.st == "over" ? Max(0, Min(1, (C.over.t - k.t) / 0.5)) : 1;
            if (k.st == "done") {   // a few dabs of it are left where it lay, sinking into the ground
              double q = 1 - k.t / C.done; l.globalAlpha = 0.75 * q;
              for (int i = 0; i < 16; i++) { double a = i * 2.4 + k.seed * 6, d = k.R * PPU * (0.25 + 0.7 * ((i * 37 % 17) / 17.0)); pxEllipse(l, x + Cos(a) * d, y + Sin(a) * d * sq, (2 + i % 4) * (0.5 + 0.5 * q), (1.4 + i % 3 * 0.7) * (0.5 + 0.5 * q), KAS_COL[2 + i % 2]); }
              l.globalAlpha = 1; continue;
            }
            if (R < 4) continue;
            double t = k.st == "suck" ? s.t * 5 : s.t;
            l.globalAlpha = 0.45 * fade; kasBlob(x + 1, y + 4, R + 1, k.seed, t, KAS_COL[0]);
            l.globalAlpha = 0.95 * fade; kasBlob(x, y + 2, R, k.seed, t, "#b87c30"); kasBlob(x, y, R, k.seed, t, KAS_COL[1]);
            l.globalAlpha = fade; kasBlob(x, y - 1, R * 0.96, k.seed, t, KAS_COL[2]); kasBlob(x - 1, y - 3, R * 0.88, k.seed, t, "#f7da94"); kasBlob(x - 2, y - 4, R * 0.74, k.seed + 0.2, t, KAS_COL[3]);
            void put(double a, double d, double w, double h, string col) { l.fillStyle = col; l.fillRect(Round(x + Cos(a) * d - w / 2), Round(y - 1 + Sin(a) * d * sq), w, h); }
            if (k.st != "suck") {
              for (int i = 0; i < 2; i++) {   // a slow swell after each helping
                double q = (s.t * 0.3 + i / 2.0 + k.seed) % 1, r = R * (0.2 + 0.7 * q); l.globalAlpha = 0.55 * fade * Sin(q * PI);
                double n = Max(8, Round(r * 0.5)); for (int j = 0; j < n; j++) if ((j + i) % 5 < 3) put(j / n * PI * 2 + k.seed * 3, kasEdge(r, j / n * PI * 2, k.seed, t), 2, 1, j % 5 != 0 ? KAS_COL[4] : KAS_COL[1]);
              }
              for (int i = 0; i < 9; i++) {   // folds, as of something thick stirred round
                double r0 = 0.3 + 0.07 * i, a0 = i * 2.2 + k.seed * 6 + Sin(s.t * 0.3 + i) * 0.15, r = kasEdge(R * r0, a0, k.seed, t); if (r < 20) continue;
                double n = Round(r * (0.7 + i % 3 * 0.25)); for (int j = 0; j < n; j++) { double a = a0 + j / r, e = Sin(j / n * PI); l.globalAlpha = 0.85 * e * fade; put(a, r, 1, 1, "#dcae58"); put(a, r - 1.6, 1, 1, KAS_COL[4]); }
              }
              l.globalAlpha = 0.9 * fade;
              double m = Round(R * 0.8); for (int i = 0; i < m; i++) { double a = -2.75 + i / m * 1.15; if (i % 13 < 10) put(a, kasEdge(R * 0.9, a, k.seed, t), 2, 1, "#ffffff"); }   // it shines along the far edge
              for (int i = 0; i < 46; i++) { double a = i * 2.399 + k.seed * 6, d = full * 0.94 * Sqrt((i + 0.5) / 46); if (d < R * 0.9) put(a, d, 1 + (i % 3 == 0 ? 1 : 0), 1, i % 4 == 0 ? KAS_COL[4] : i % 2 != 0 ? "#e2b45c" : "#c98e3a"); }   // grains
              double bx = x + 17, by = y + Round(13 * sq), br = Min(1, (R - 26) / 20);   // butter, and the pool it melts into
              if (br > 0) { pxEllipse(l, bx, by, 11 * br + Sin(s.t * 2) * 0.6, 5 * br, "#f0b028"); pxEllipse(l, bx - 1, by - 1, 8.6 * br, 3.6 * br, "#ffd84a"); l.fillStyle = "#fff6b8"; l.fillRect(bx - 4, by - 5, 6, 3); l.fillStyle = "#ffe680"; l.fillRect(bx - 4, by - 2, 6, 2); l.fillStyle = "#e0a020"; l.fillRect(bx + 2, by - 4, 1, 4); }
              int B = late ? 14 : 9; for (int i = 0; i < B; i++) {   // bubbles: they swell, stand a moment, burst
                double p = s.t * (late ? 1.7 : 0.8) + i / (double)B * 7 + k.seed * 3, c = Floor(p), q = p - c, a = (i * 5.1 + c * 2.7) % 6.283, d = R * (0.24 + 0.62 * ((i * 7 + c * 5) % 11) / 11), px = Round(x + Cos(a) * d), py = Round(y - 1 + Sin(a) * d * sq), r = 2.6 + (i + c) % 4;
                l.globalAlpha = fade;
                if (q < 0.72) { double g = r * Min(1, q / 0.5); pxEllipse(l, px, py + 1, g + 1, g * 0.8 + 0.8, "#cf9640"); pxEllipse(l, px, py - 1, g, g * 0.85, KAS_COL[3]); if (g > 1.6) { l.fillStyle = "#ffffff"; l.fillRect(px - Round(g * 0.5), py - Round(g * 0.8), 2, 1); l.fillRect(px - Round(g * 0.5), py - Round(g * 0.8), 1, 2); } }
                else { double g = (q - 0.72) / 0.28; pxEllipse(l, px, py, r + 1, r * 0.6 + 0.5, "#cf9640"); pxEllipse(l, px, py + 1, r * 0.8, r * 0.4, KAS_COL[2]); l.fillStyle = KAS_COL[4]; for (int e = -1; e <= 1; e++) l.fillRect(px + Round(e * (r + g * 4)), py - Round(Sin(g * PI) * 5) - (e != 0 ? 0 : 2), 1, 1); }
              }
            } else {   // all of it runs back at once
              l.globalAlpha = 0.95;
              for (int i = 0; i < 34; i++) { double a = i * 2.399, q = (s.t * 2.6 + i * 0.37) % 1, d = R * (1 - q * 0.95), w = 6 * (1 - q) + 2; for (int j = 0; j < w; j++) put(a + j * 0.012, d + j, 1, 1, i % 3 != 0 ? KAS_COL[4] : KAS_COL[1]); }
            }
            if (k.st == "boil" && k.t >= C.first) {   // how near he must come to tell it to stop
              bool hot = k.on; double r = C.grab * PPU + 4 + Sin(s.t * 5) * 1.2; const double n = 18; l.globalAlpha = hot ? 0.95 : 0.35;
              for (int i = 0; i < n; i++) if (i % 3 < 2) put(i / n * PI * 2 + s.t * (late ? 3 : 1), r, 2, 2, late && Floor(s.t * 8) % 2 != 0 ? "#ff5a2a" : "#b0581a");
            }
            l.globalAlpha = 1;
          }
        }
        static void drawKasPot(Game s, KasPot k, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.kasha; double x = Round(X(k.x)), y = Round(Y(k.y)), f, dx = 0, up = 0, a = 1;
          if (k.st == "boil") {
            double left = C.t - k.t; bool late = left < C.late;
            f = late ? 3 + Floor(k.t / 0.15) % 2 : Floor(k.t * (2.5 + 4 * kasDone(k))) % 3;
            dx = late ? Round(Sin(k.t * 47) * 1.4) : 0; if (k.t < 0.3) up = Round(Pow(1 - k.t / 0.3, 2) * 26);   // it comes down with a thump
          } else if (k.st == "suck") f = k.t < C.pull * 0.72 ? 5 : 6;
          else if (k.st == "done") { f = 7; a = Min(1, (C.done - k.t) / 0.35); if (k.t < 0.25) up = Round(Sin(k.t / 0.25 * PI) * 7); }
          else { f = 8; a = Min(1, (C.over.t - k.t) / 0.5); }
          if (k.st == "suck") dx = Round(Sin(k.t * 60) * (1 + 2 * k.t / C.pull));
          l.globalAlpha = 0.4 * a; pxEllipse(l, x, y + 1, 17 - up * 0.2, 5 - up * 0.05, k.st == "done" ? "#0a0608" : "#7a4a18"); l.globalAlpha = 1;
          spr("kaspot", f, x + dx, y - 21 - up, false, k.st == "suck" && k.t > C.pull - 0.07, a);
        }
        static void kasLip(Game s, Foe a, double sx, double sy) {   // …it comes up to their ankles
          if (!kasIn(s, a.x, a.y + a.r * 0.6)) return;
          double w = Max(4, Round(a.r * PPU * 0.75)), q = Sin(s.t * 6 + a.phase);
          pxEllipse(l, sx, sy + 1, w + 2, 2.6, KAS_COL[1]); pxEllipse(l, sx, sy, w + 1, 2, KAS_COL[3]); l.fillStyle = KAS_COL[4]; l.fillRect(sx - w + 1, sy - 1, 3, 1); l.fillRect(sx + w - 4, sy, 3, 1);
          if (q > 0.55 && !(a.dazeT > 0)) { l.fillStyle = KAS_COL[4]; double u = (q - 0.55) / 0.45, d = a.id % 2 != 0 ? 1 : -1; l.fillRect(sx + d * Round(3 + u * 2), sy - Round(6 + u * 6), 2, 2); l.fillRect(sx + d * Round(5 + u * 3), sy - Round(3 + u * 5), 1, 1); }   // scooping it up
        }
        static void kasAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.kasha;
          foreach (var k in s.kas) {
            if (k.st == "done") continue;
            double x = Round(X(k.x)), y = Round(Y(k.y)); bool late = k.st == "boil" && k.t > C.t - C.late; double q0 = Min(1, k.t / 0.8), top = y - 50;
            l.fillStyle = "#ffffff";
            for (int i = 0; i < (late ? 8 : 5); i++) {   // steam
              double q = (s.t * (late ? 1.1 : 0.6) + i / 5.0 + k.seed) % 1, r = 2 + q * 5; l.globalAlpha = (k.st == "over" ? 0.5 * Max(0, 1 - k.t / C.over.t) : 0.42) * (1 - q) * q0;
              pxEllipse(l, x + Sin(q * 5 + i * 2) * (3 + q * 5) + (late ? (i % 2 != 0 ? 7 : -7) : 0), top - q * 26, r, r * 0.8, "#fff6e4");
            }
            if (k.st == "boil") {   // the smell of it: ribbons that wander off to every side
              for (int i = 0; i < 5; i++) {
                double q = (s.t * 0.32 + i / 5.0 + k.seed) % 1, a = i * 1.2566 + k.seed * 6 + Floor(s.t * 0.32 + i / 5.0 + k.seed) * 2.1, d = 22 + q * C.call * PPU * 0.5;
                for (int j = 0; j < 22; j++) { double e = d + j * 2, w = Sin(j * 0.45 - s.t * 5) * 3.4, u = Cos(a), v = Sin(a); l.globalAlpha = 0.5 * Sin(q * PI) * Sin((j + 1) / 23.0 * PI) * q0; l.fillStyle = j % 3 != 0 ? "#ffe9b0" : "#ffffff"; l.fillRect(Round(x + u * e - v * w), Round(y - 22 + (v * e + u * w) * C.squash), 2, 1); }
              }
              if (k.on && k.t >= C.t * C.ripe && !s.over) {   // done: come and say it
                double b = Round(Abs(Sin(s.t * (late ? 9 : 5))) * 4), ty = top - 14 - b; string c = late && Floor(s.t * 8) % 2 != 0 ? "#ff6a3a" : "#ffd84a"; l.globalAlpha = 1;
                l.fillStyle = "#2a1408"; for (int i = 0; i < 8; i++) l.fillRect(x - 8 + i, ty + i - 1, 17 - i * 2, 2); l.fillRect(x - 4, ty - 7, 9, 8); l.fillStyle = c; for (int i = 0; i < 7; i++) l.fillRect(x - 6 + i, ty + i, 13 - i * 2, 1); l.fillRect(x - 3, ty - 6, 7, 6); l.fillStyle = "#fff6c0"; l.fillRect(x - 3, ty - 6, 2, 6);
              }
            }
          }
          l.globalAlpha = 1;
        }
        static readonly double[] KAS_HEART = { -13, 12, -6, 16 };
        static readonly double[] KAS_STEAM = { -9, 8, -5, 10 };
        static void kasAura(Game s, double x, double y) {   // the strength of a good bowl: warm in the belly, steam off his shoulders
          double m = s.kasMight, a = m < 2 ? 0.45 + 0.55 * Abs(Cos(m * 6)) : 1, u = s.t * 1.1;
          l.globalCompositeOperation = "lighter"; glow(x, y + 2, 24, "rgba(255,190,80,A)", (0.42 + 0.1 * Sin(s.t * 6)) * a); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 4; i++) { double q = (u + i / 4.0) % 1; l.globalAlpha = 0.6 * (1 - q) * a; l.fillStyle = i % 2 != 0 ? "#ffe9b0" : "#ffc24a"; l.fillRect(Round(x + KAS_STEAM[i] + Sin(q * 7 + i) * 2), Round(y - 4 - q * 18), 2, 3); }
          l.globalAlpha = 1;
        }
        static void kasFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = Round(X(f.x)), y = Round(Y(f.y)), k = f.t / f.life; var C = CONFIG.props.kasha;
          if (f.type == "kasboom") {   // out with it all: a crown of porridge, the lid sky-high
            double e = 1 - Pow(1 - k, 3), R = f.r * PPU, sq = C.squash;
            if (k < 0.12) { l.globalCompositeOperation = "lighter"; glow(x, y - 20, R * 0.9, "rgba(255,240,190,A)", 0.8 * (1 - k / 0.12)); l.globalCompositeOperation = "source-over"; }
            for (int i = 0; i < 72; i++) {   // a wave of it along the ground
              double a = i / 72.0 * PI * 2, q = kasEdge(R * Min(1, e), a, f.seed / 97, k * 9), r = (3.6 + (i * 29 % 7) * 0.5) * (1 - k), px = x + Cos(a) * q, py = y + Sin(a) * q * sq; l.globalAlpha = Min(1, (1 - k) * 1.8);
              if (r > 0.6) { pxEllipse(l, px, py + 1, r + 0.8, r * 0.7 + 0.5, KAS_COL[1]); pxEllipse(l, px, py - 1, r, r * 0.7, i % 4 != 0 ? KAS_COL[3] : "#ffffff"); }
            }
            for (int i = 0; i < 44; i++) {   // gobbets
              double h1 = (i * 73 + f.seed * 31) % 97 / 97, h2 = (i * 41 + f.seed * 17) % 89 / 89, a = i * 2.399 + f.seed, d = (0.3 + 0.75 * h1) * R * e, up = Sin(Min(1, k * 1.25) * PI) * (16 + 34 * h2), r = 1.4 + h2 * 3 * (1 - k * 0.5), px = x + Cos(a) * d, py = y + Sin(a) * d * sq - up; l.globalAlpha = Min(1, (1 - k) * 2.2);
              pxEllipse(l, px, py + 1, r + 0.7, r * 0.8 + 0.6, KAS_COL[1]); pxEllipse(l, px, py, r, r * 0.8, i % 3 != 0 ? KAS_COL[3] : KAS_COL[4]);
            }
            double lift = Sin(Min(1, k * 1.05) * PI) * 92; l.globalAlpha = 1; spr("kaslid", Floor(f.t * 14) % 4, x + 20 * k, y - 40 - lift, false, false, Min(1, (1 - k) * 5));
          } else if (f.type == "kaseat") {   // a bowl for him
            double u = Min(1, f.t / 0.15), n = k < 0.35 ? 0 : k < 0.65 ? 1 : 2, by = y - 26 - 6 * u, a = Min(1, (1 - k) * 4);
            if (n < 2) { l.globalCompositeOperation = "lighter"; glow(x, by, 18, "rgba(255,220,130,A)", 0.4 * a); l.globalCompositeOperation = "source-over"; }
            spr("kasbowl", n, x, by, false, false, a); if (n < 2) { double q = f.t * 9; spr("kasspoon", 0, x + 9 + Cos(q) * 2, by - 7 + Sin(q) * 4, false, false, a); }
            l.fillStyle = "#ff9ab0"; for (int i = 0; i < 4; i++) { double q = k * 1.4 - i * 0.16; if (q <= 0 || q >= 1) continue; double hx = x + KAS_HEART[i] + Round(Sin(q * 6 + i) * 2), hy = Round(by + 6 - q * 22); l.globalAlpha = 1 - q; l.fillRect(hx - 2, hy, 2, 2); l.fillRect(hx + 1, hy, 2, 2); l.fillRect(hx - 2, hy + 1, 5, 2); l.fillRect(hx - 1, hy + 3, 3, 1); l.fillRect(hx, hy + 4, 1, 1); }
          } else {   // kasfed: one of them has eaten himself whole
            l.globalAlpha = 1 - k; l.fillStyle = "#8af06a"; double py = y - 16 - Round(k * 12); l.fillRect(x - 3, py, 7, 1); l.fillRect(x, py - 3, 1, 7);
          }
          l.globalAlpha = 1;
        }
    }
}
