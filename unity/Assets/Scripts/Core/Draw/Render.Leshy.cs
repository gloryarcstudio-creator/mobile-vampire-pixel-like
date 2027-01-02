// render.js: Леший (C392): lshLook, lshGait, lshRise, lshTop, lshGround, lshLeaf, lshAir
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
        // `lshLook`: which of his five sizes; `lshRise`: how much higher its middle is, his feet staying where they are; `lshTop`: how much higher his head is; `lshGround`: his footprints, grass coming up in them,
        // and the round path the lost ones walk; `lshAir`: the leaves he shakes off as he grows, the hoot, the marks over those led astray
        static readonly double[] LSH_LOOK = { 0, 2, 3, 4 };
        static double lshLook(Game s) { var P = s.lsh; return P == null || s.over ? 0 : P.small ? 1 : LSH_LOOK[(int)P.sz]; }
        static double lshGait(Game s, double gait) {   // a tall one's legs keep time with his steps
          var P = s.lsh; var K = CONFIG.hero.leshy; double k = lshLook(s); if (k < 2 || !s.hero.moving || P.h < K.least) return k * 6 + gait;
          double w = P.way / (K.stride * (1 + K.@long * P.h)); return k * 6 + (w > 0.3 && w < 0.7 ? 0 : (w >= 0.7) == (P.foot > 0) ? 1 : 3);
        }
        static double lshRise(double k) => 18 - Floor(SP["leshy"][(int)k * 6].h / 2.0);
        static double lshTop(double k) => SP["leshy"][(int)k * 6].h - SP["leshy"][0].h;
        static readonly string[] LSH_AU = { ".##...#..#....#..#..#", "#..#..#..#....#..#..#", "####...###.##..###..#", "#..#.....#.......#...", "#..#..###.....###...#" };
        static readonly (double, double)[] LSH_TOES = { (4.6, -1.8), (5.4, 0), (4.6, 1.8) };
        static void lshGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.lsh; var h = s.hero; var K = CONFIG.hero.leshy;
          foreach (var f in s.fx) if (f.type == "lshstep") {
            double q = f.t / f.life, x = X(f.x), y = Y(f.y) + 13, c = Cos(f.a), n = Sin(f.a), z = 0.7 + f.h * 1.5, a = Min(1, (1 - q) * 3), e = Min(1, f.t / 0.32);
            if (e < 1) { double r = f.r * PPU * (0.35 + 0.65 * e); foreach (var (o, w, col) in new[] { (0.0, 5.0, "#2c1810"), (0.0, 3.0, T(f.n) ? "#dca468" : "#9c8a68"), (-4.0, 1.0, "#f6ecd6") }) if (r + o > 2) { l.globalAlpha = (1 - e) * 0.9; l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r + o, (r + o) * 0.62, 0, 0, PI * 2); l.stroke(); } }
            l.globalAlpha = 0.42 * a; pxEllipse(l, Round(x), Round(y), Round(4 * z), Round(2.4 * z), "#1a1010"); foreach (var (u, v) in LSH_TOES) pxEllipse(l, Round(x + (c * u - n * v) * z), Round(y + (n * u + c * v) * z * 0.62), Max(1, Round(1.3 * z)), Max(1, Round(0.8 * z)), "#1a1010");
            double g = Min(1, Max(0, f.t - 0.35) / 0.5); if (g > 0) for (int i = 0; i < 5; i++) {   // grass comes up in it, now and then a flower
              double u = Round(x + (hash(i, f.seed) - 0.5) * 8 * z), v = Round(y + (hash(i, f.seed + 7) - 0.5) * 4 * z), t = Round((2 + 3 * hash(i, f.seed + 3)) * g * z * 0.8);
              l.globalAlpha = a; l.fillStyle = "#1c3a1e"; l.fillRect(u - 1, v - t, 3, t + 1); l.fillStyle = i % 2 != 0 ? "#90c84a" : "#5a9634"; l.fillRect(u, v - t + 1, 1, t); if (i == 0 && f.seed % 3 == 0 && g > 0.7) { l.fillStyle = f.seed % 2 != 0 ? "#ffffff" : "#e8505a"; l.fillRect(u - 1, v - t - 1, 3, 2); l.fillStyle = "#ffd45a"; l.fillRect(u, v - t - 1, 1, 1); }
            }
            l.globalAlpha = 1;
          }
          if (P != null && s.t < P.led && !s.over) {   // the path they walk
            double x = X(h.x), y = Y(h.y) + 8, a = Min(1, Min((P.led - s.t) * 2, (s.t - P.hoot) * 4));
            for (int i = 0; i < 26; i++) { double t = i / 26.0 * PI * 2 + s.t * 1.3 * P.dir, r = (K.ring + 10 + (i % 3) * 9) * PPU, u = Round(x + Cos(t) * r), v = Round(y + Sin(t) * r); l.globalAlpha = a * (0.45 + 0.35 * (i % 2)); l.fillStyle = "#1c3a1e"; l.fillRect(u - 1, v - 1, 5, 4); l.fillStyle = i % 4 != 0 ? "#90c84a" : "#e8a03a"; l.fillRect(u, v, 3, 2); }
            l.globalAlpha = 1;
          }
        }
        static void lshLeaf(double x, double y, int i, double a) { l.globalAlpha = a; l.fillStyle = "#1c3a1e"; l.fillRect(Round(x) - 1, Round(y) - 1, 5, 4); l.fillStyle = i % 4 == 3 ? "#e8a03a" : i % 2 != 0 ? "#ccee80" : "#90c84a"; l.fillRect(Round(x), Round(y), 3, 2); }
        static void lshAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.lsh; var h = s.hero;
          foreach (var e in s.enemies) if (e.lshT > s.t && !e.dead) {
            double sx = X(e.x), sy = Y(e.y); if (sx < -20 || sy < -40 || sx > W + 20 || sy > H + 40) continue;
            var sp = SP[Or(e.spr, ENEMIES[e.type].sprite)]; double top = sy - (sp != null ? sp[0].h : 12) / 2.0 - 6;
            for (int i = 0; i < 3; i++) { double t = s.t * 7 * P.dir + i * 2.094 + e.id, u = Round(sx + Cos(t) * 6), v = Round(top + Sin(t) * 2.4); l.globalAlpha = Min(1, (e.lshT - s.t) * 4); l.fillStyle = "#1c3a1e"; l.fillRect(u - 1, v - 1, 4, 4); l.fillStyle = i != 0 ? "#90c84a" : "#ffffc8"; l.fillRect(u, v, 2, 2); }
            l.globalAlpha = 1;
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(h.x), y = Y(h.y);
            if (f.type == "lshgrow") {   // he shoots up, the leaves fly off him
              for (int i = 0; i < 8 + f.n * 5; i++) { double a = i * 2.4 + f.seed, d = (10 + 16 * hash(i, f.seed)) * (0.7 + f.n * 0.35) * e, z = (8 + f.n * 14) * hash(i, f.seed + 4); lshLeaf(x + Cos(a) * d, y + 8 - z - Sin(q * PI) * 8 + q * q * 14, i, Min(1, (1 - q) * 2.5)); }
              l.globalAlpha = 1;
            } else if (f.type == "lshlow") {   // down into the grass, or out of it
              for (int i = 0; i < 9; i++) { double a = i * 0.698, d = 7 + 9 * e; lshLeaf(X(f.x) + Cos(a) * d, Y(f.y) + 9 + Sin(a) * d * 0.5 - Sin(q * PI) * 6, i, 1 - q); }
              l.globalAlpha = 1;
            } else if (f.type == "lshover") {   // a shot goes by over his head
              l.globalAlpha = 1 - q; l.strokeStyle = "#ffffff"; l.lineWidth = 1; for (int i = 0; i < 3; i++) { l.beginPath(); l.ellipse(X(f.x), Y(f.y) - 6 - i * 4 * e, 9 + i * 3, 4 + i, 0, PI * 1.15, PI * 1.85); l.stroke(); } l.globalAlpha = 1;
            } else if (f.type == "lshhoot") {   // «Ау-у!» rolls out in rings
              for (int k = 0; k < 3; k++) { double w = Min(1, Max(0, f.t - k * 0.13) / 0.55), r = f.r * PPU * w; if (w <= 0 || w >= 1) continue; for (int j = 0; j < 2; j++) { l.globalAlpha = (1 - w) * 0.9; l.strokeStyle = j == 0 ? "#1c3a1e" : k != 0 ? "#90c84a" : "#ffffc8"; l.lineWidth = j == 0 ? 4 : 2; l.beginPath(); l.ellipse(x, y, r, r, 0, 0, PI * 2); l.stroke(); } }
              double u = Min(1, q * 6), z = 3, ww = LSH_AU[0].Length * z, tx = Max(2, Min(W - ww - 2, Round(x - ww / 2))), ty = Round(y - 96 + (1 - u) * 14 - q * 8), al = Min(1, (1 - q) * 4) * u;
              for (int o = 1; o >= 0; o--) { l.globalAlpha = al; l.fillStyle = o != 0 ? "#1c3a1e" : "#ffffc8"; for (int j = 0; j < LSH_AU.Length; j++) { var row = LSH_AU[j]; for (int i = 0; i < row.Length; i++) if (row[i] == '#') { double w = Round(Sin(s.t * 14 + i * 0.5) * 1.4); if (o != 0) l.fillRect(tx + i * z - 2, ty + j * z + w - 2, z + 4, z + 4); else l.fillRect(tx + i * z, ty + j * z + w, z, z); } } }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
