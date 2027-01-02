// render.js: Лоскутница (C302): quiltCloth, drawQuilt, quiltPile, a scrap on its way to her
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
        // Лоскутница's quilt. The cloth is a grid of cells 2 px wide: 64 × 44 of them, a red binding round 6 × 4 patches of ten
        // cells, a patch for every scrap. `quiltCloth`: what each cell shows, ramp × 4 + shade
        static readonly string[][] QUILT_C = { new[] {"#5a101c", "#9c2434", "#d04a4c", "#f48a78"}, new[] {"#5e3c08", "#a8741a", "#e0ac34", "#ffe07c"}, new[] {"#08343c", "#14626a", "#2c9698", "#74d0c4"}, new[] {"#6c5c42", "#b0a07c", "#e6dab4", "#fffaea"}, new[] {"#321642", "#5e3076", "#9058ac", "#c496d8"}, new[] {"#163a14", "#34661f", "#5c9838", "#a0d068"}, new[] {"#3a0a12", "#7a1626", "#b02a38", "#ffe6c8"} };
        const int QUILT_W = 64, QUILT_H = 44; static readonly Dictionary<double, byte[]> quiltCloths = new Dictionary<double, byte[]>();
        static byte[] quiltCloth(double seed)
        {
          if (quiltCloths.TryGetValue(seed, out var c)) return c;
          c = new byte[QUILT_W * QUILT_H];
          for (int j = 0; j < QUILT_H; j++) for (int i = 0; i < QUILT_W; i++) {
            int u = i - 2, v = j - 2;
            double r = 6, sh = 2;
            if (u >= 0 && v >= 0 && u < 60 && v < 40) {
              int px = u / 10, py = v / 10, a = u % 10, b = v % 10; double m = Floor(hash(px * 7 + py, seed + 3) * 5);
              r = (px * 2 + py * 3 + seed + Floor(hash(px + py * 11, seed) * 2)) % 6;
              if (a == 0 || b == 0) { sh = (a + b) % 4 == 2 ? 3 : 0; if (sh != 0) r = 3; }   // the seams, cream stitches along them
              else if (m == 1) sh = a % 3 == 2 && b % 3 == 2 ? 3 : 1;   // dots
              else if (m == 2) sh = a % 4 < 2 ? 1 : 2;   // stripes
              else if (m == 3) sh = (a / 3 + b / 3) % 2 != 0 ? 1 : 2;   // checks
              else if (m == 4) sh = (a + b) % 5 < 2 ? 3 : 2;   // slanting
            } else sh = (i + j) % 4 < 2 && (i == 1 || j == 1 || i == QUILT_W - 2 || j == QUILT_H - 2) ? 3 : 1;
            c[j * QUILT_W + i] = (byte)(r * 4 + sh);
          }
          quiltCloths[seed] = c;
          return c;
        }
        // …thrown it flutters open as it flies; lying, it humps over whoever is under it, and they struggle; then it comes apart
        // patch by patch
        static readonly float[] quiltHump = new float[QUILT_W * QUILT_H];
        static void drawQuilt(Game s, Quilt q, Func<double, double> X, Func<double, double> Y)
        {
          var Q = CONFIG.hero.quilt; var cl = quiltCloth(q.seed); double end = Q.fly + Q.lie, u = Min(1, q.t / Q.fly); bool up = u < 1; double off = Max(0, (q.t - end) / Q.off);
          double wx = q.x0 + (q.x - q.x0) * u, wy = q.y0 + (q.y - q.y0) * u, k = up ? 0.25 + 0.75 * u : 1, cs = 2 * k, w = QUILT_W * cs, hg = QUILT_H * cs;
          double cx = X(wx), cy = Y(wy) + 3, z = up ? Sin(PI * u) * 34 + (1 - u) * 8 : 0, x0 = cx - w / 2, y0 = cy - hg / 2 - z;
          if (cx + w < -8 || cx - w > W + 8 || cy + hg < -8 || y0 > H + 30) return;
          l.globalAlpha = up ? 0.12 + 0.2 * u : 0.34 * (1 - off); l.fillStyle = "#0a0812"; l.fillRect(Round(cx - w / 2) + 2, Round(cy - hg / 2) + 4, Round(w), Round(hg));   // its shadow
          if (off > 0) {   // each patch blows off by itself
            for (int py = 0; py < 4; py++) for (int px = 0; px < 6; px++) {
              double n = px + py * 6, d = Max(0, Min(1, off * 1.5 - hash(n, q.seed) * 0.5)), a = Atan2(py - 1.5, px - 2.5) + (hash(n, 5) - 0.5), f = Abs(Cos(d * 9 + n)), cw = Max(3, Round(18 * (1 - d * 0.6) * (d > 0 ? 0.35 + 0.65 * f : 1))), ch = Round(18 * (1 - d * 0.6));
              if (d >= 1) continue;
              double x = Round(x0 + 4 + px * 20 + 10 + Cos(a) * 26 * d - cw / 2), y = Round(y0 + 4 + py * 20 + 10 + Sin(a) * 14 * d - 22 * d - ch / 2); var C = QUILT_C[cl[(py * 10 + 7) * QUILT_W + px * 10 + 7] >> 2];
              l.globalAlpha = 1 - d * d; l.fillStyle = C[0]; l.fillRect(x - 1, y - 1, cw + 2, ch + 2); l.fillStyle = C[2]; l.fillRect(x, y, cw, ch); l.fillStyle = C[3]; l.fillRect(x, y, cw, 2); l.fillStyle = C[1]; l.fillRect(x, y + ch - 3, cw, 3);
            }
            l.globalAlpha = 1;
            return;
          }
          var hump = quiltHump;
          Array.Clear(hump, 0, hump.Length);
          if (!up) foreach (var e in s.enemies) if (e.quiltN == q.id && !e.dead) {
            var sz = SP[Or(e.spr, ENEMIES[e.type].sprite)][0]; double R = Max(5, Min(12, sz.w * 0.3)), top = Min(20, 5 + sz.h * 0.34) * (1 + 0.16 * Sin(s.t * 11 + e.phase * 3)) * Min(1, (q.t - Q.fly) * 9);
            double ex = (X(e.x) + Sin(s.t * 13 + e.phase * 5) * 1.6 - x0) / 2, ey = (Y(e.y) + 4 - y0) / 2, lift = e.flash > 0 ? 3 : 0;
            for (int j = (int)Max(0, Floor(ey - R)); j <= Min(QUILT_H - 1, ey + R); j++) for (int i = (int)Max(0, Floor(ex - R)); i <= Min(QUILT_W - 1, ex + R); i++) {
              double d = ((i - ex) * (i - ex) + (j - ey) * (j - ey)) / (R * R);
              if (d < 1) hump[j * QUILT_W + i] = (float)Max(hump[j * QUILT_W + i], (top + lift) * (1 - d) * (1 - d * 0.5));
            }
          }
          double wave = up ? 5 * (1 - u * 0.5) : 5 * Exp(-(q.t - Q.fly) * 9); double hi(int i, int j) => hump[j * QUILT_W + i] + (wave > 0.2 ? wave * (Sin(i * 0.28 + q.t * 22) + Cos(j * 0.36 + q.t * 17)) * 0.6 : 0);
          double sewn = up ? 0 : Min(1, (q.t - Q.fly) / 0.3) * 216;   // cream stitches run round it as it settles
          double clear = 1;   // over a spot a blow is about to land on it goes sheer, so the warning under it shows
          foreach (var o in s.hazards) if (Abs(o.x - q.x) < Q.hw + Or(o.r, 0) && Abs(o.y - q.y) < Q.hh + Or(o.r, 0)) clear = 0.5;
          l.globalAlpha = clear;
          for (int i = 0; i < QUILT_W; i++) {
            double x = Round(x0 + i * cs), x1 = Max(x + 1, Round(x0 + (i + 1) * cs));
            double y = Round(y0 - hi(i, 0)), hy = hi(i, 0), from = y; string was = "";   // cells of one colour in a row go down at once
            for (int j = 0; j < QUILT_H; j++) {
              bool last = j == QUILT_H - 1; double h1 = last ? hy : hi(i, j + 1), y1 = Round(y0 + (j + 1) * cs - h1), hl = i > 0 ? hi(i - 1, j) : hy;
              if (y1 > y) {
                int c = cl[j * QUILT_W + i]; bool edge = i == 0 || j == 0 || i == QUILT_W - 1 || last; double n = j == 0 ? i : i == QUILT_W - 1 ? 64 + j : last ? 172 - i : 216 - j, sl = (hy - hl) * 0.55 + (h1 - hy) * 0.45;
                double sh = c & 3;
                if (sl > 0.9) sh++; else if (sl < -0.9) sh--;
                if (sl < -2.2) sh--;
                string ink = edge && !up ? (n < sewn && n % 5 < 3 ? "#fff4d8" : QUILT_C[6][0]) : QUILT_C[c >> 2][(int)Max(0, Min(3, sh))];
                if (ink != was) { if (y > from) { l.fillStyle = was; l.fillRect(x, from, x1 - x, y - from); } was = ink; from = y; }
                y = y1;
              }
              hy = h1;
            }
            if (y > from) { l.fillStyle = was; l.fillRect(x, from, x1 - x, y - from); }
            l.fillStyle = "#24060e"; l.fillRect(x, y, x1 - x, 2);   // its thickness
          }
          l.globalAlpha = 1;
        }
        // …the scraps she has in hand lie folded over her arm, more of them the nearer the next quilt is
        static double quiltPile(Game s) => Min(4, Floor(s.scraps / CONFIG.hero.quilt.need * 5));
        static void scrapFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero;
          double k = f.t / f.life, q = k * k * (3 - 2 * k), x = X(f.x) + (X(h.x) - X(f.x)) * q, y = Y(f.y) + (Y(h.y) - 2 - Y(f.y)) * q - Sin(PI * k) * 16; var C = QUILT_C[(int)(f.seed % 6)]; double w = 2 + Round(Abs(Cos(f.t * 16 + f.seed)) * 3);
          l.globalAlpha = Min(1, (1 - k) * 5); l.fillStyle = C[0]; l.fillRect(Round(x) - 1, Round(y) - 1, w + 2, 7); l.fillStyle = C[2]; l.fillRect(Round(x), Round(y), w, 5); l.fillStyle = C[3]; l.fillRect(Round(x), Round(y), w, 1);
          l.globalAlpha = 1;
        }
    }
}
