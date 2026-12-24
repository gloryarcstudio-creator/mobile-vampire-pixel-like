// render.js: Коромысло (C303): heroYoke, drawWave, yokeHealFx, the wave breaking over a foe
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
        // Коромысло: a bent yoke across the hero's shoulders, a pail swinging from each end: on the left dead water, dark and violet,
        // on the right living water, green gold. The water shines through the staves as high as it stands; a full pail glows and
        // drips over, one just tipped hangs over on its side
        static readonly string[][] YOKE_WATER = { new[] { "#2a1c66", "#5648b8", "#9a8ff0", "#e8e4ff" }, new[] { "#0c5a50", "#1fa07c", "#7ce8a0", "#fff6b0" } };
        static void heroYoke(Game s, double sx, double sy, double fr)
        {
          var h = s.hero; double need = yokeNeed(s), bob = h.moving ? fr % 2 : 0, y = Round(sy) - 5 + bob, x = Round(sx);
          spr("yokeBeam", 0, x, y - 1);
          for (int i = 0; i < 2; i++) {
            bool R = i != 0; double n = R ? s.yokeB : s.yokeA, age = s.t - (R ? s.yokeAtB : s.yokeAtA); bool tip = age < 0.4, full = n >= need; var W4 = YOKE_WATER[i];
            double sw = Round(Sin(s.t * (h.moving ? 9 : 2) + i * 2) * (h.moving ? 1.2 : 0.6)), px = x + (R ? 16 : -16) + sw, py = y + 10;
            l.fillStyle = "#d8c49a"; l.fillRect(x + (R ? 15 : -16), y + 1, 1, 3); l.fillRect(px - 2, y + 4, 1, 1); l.fillRect(px + 1, y + 4, 1, 1);   // the cord and the bail
            if (full) { l.globalCompositeOperation = "lighter"; glow(px, py, 9, R ? "rgba(140,255,170,A)" : "rgba(150,130,255,A)", 0.32 + 0.14 * Sin(s.t * 6 + i)); l.globalCompositeOperation = "source-over"; }
            spr("pail", tip ? 1 : 0, px, py, i == 1);
            if (tip) continue;
            double lv = Round(Min(1, n / need) * 5);
            for (int k = 0; k < lv; k++) { l.fillStyle = W4[k == lv - 1 ? 2 : 1]; l.fillRect(px - 2, py + 2 - k, 4, 1); }   // …through the staves
            if (n > 0) { l.fillStyle = W4[2]; l.fillRect(px - 3, py - 3, 6, 1); if ((s.t * 2 + i) % 1 < 0.3) { l.fillStyle = W4[3]; l.fillRect(px - 2 + Floor(s.t * 3) % 4, py - 3, 1, 1); } }
            if (full) for (int k = 0; k < 2; k++) { double q = (s.t * 1.3 + k / 2.0 + i * 0.3) % 1; l.globalAlpha = 1 - q; l.fillStyle = W4[3]; l.fillRect(px + (k != 0 ? 3 : -4), Round(py - 3 + q * 10), 1, 2); l.globalAlpha = 1; }   // it drips over
          }
        }
        // …the wave of dead water: a crest with foam on it, the water behind it thinning out into streaks, all in cells of 2 px
        static readonly string[] WAVE_C = { "#f6f4ff", "#c4bcfa", "#8478dc", "#5648b8", "#3a2c8c" };
        static void drawWave(Game s, Wave w, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.hero.yoke; double A = s.stats.area, len = C.len * A, F = yokeFront(C, w.t) * len, over = Max(0, w.t - C.run) / 0.6, ox = X(w.x), oy = Y(w.y) + 4, dep = 30 * (1 - over * 0.6);
          double hw = yokeHalf(C, F, len) * A + 4, px = -w.uy, py = w.ux; var xs = new List<double>(); var ys = new List<double>();
          foreach (var a in new[] { Max(0, F - dep - 6), F + 6 }) foreach (var c in new[] { -hw, hw }) { xs.Add(ox + (w.ux * a + px * c) * PPU); ys.Add(oy + (w.uy * a + py * c) * PPU); }
          double x0 = Max(-2, Floor(xs.Min() / 2) * 2), x1 = Min(W + 2, xs.Max()), y0 = Max(-2, Floor(ys.Min() / 2) * 2), y1 = Min(H + 2, ys.Max());
          l.globalAlpha = 0.92 * (1 - over * over);
          for (double y = y0; y <= y1; y += 2) {
            double from = 0; int was = -1;
            for (double x = x0; x <= x1 + 2; x += 2) {
              int ink = -1;
              double dx = (x + 1 - ox) / PPU, dy = (y + 1 - oy) / PPU, a = dx * w.ux + dy * w.uy, c = dx * px + dy * py, half = yokeHalf(C, a, len) * A, u = Abs(c) / half;
              if (x <= x1 && a > 3 && u < 1) {
                double crest = F - u * u * 9 + Sin(c * 0.32 + w.t * 11 + w.id) * 1.6 + Sin(c * 0.75 - w.t * 7) * 0.8, d = crest - a, D = dep * (1 - u * u * 0.4);
                if (d >= 0 && d < D) {
                  double q = d / D, g = hash(Floor(c / 1.4) + w.id * 7, Floor((a - F * 0.35) / 2.2));
                  if (q > 0.35 && g < (q - 0.35) * 1.5 + over * 0.7) ink = -1;   // it tears into streaks
                  else ink = d < 2 ? 0 : d < 4.5 ? (g < 0.45 ? 0 : 1) : d < 9 ? (g < 0.18 ? 1 : 2) : g < 0.1 ? 1 : g < 0.55 ? 3 : 4;
                }
              }
              if (ink != was) { if (was >= 0) { l.fillStyle = WAVE_C[was]; l.fillRect(from, y, x - from, 2); } was = ink; from = x; }
            }
          }
          l.globalAlpha = 1;
          for (int i = 0; i < 26; i++) {   // the wet it leaves glints a while; drops fly off the crest
            double a = hash(i, w.id) * len, c = (hash(i, w.id + 9) * 2 - 1) * yokeHalf(C, a, len) * A * 0.9, x = Round(ox + (w.ux * a + px * c) * PPU), y = Round(oy + (w.uy * a + py * c) * PPU);
            if (a < F - 14) { l.globalAlpha = 0.5 * Max(0, 1 - w.t / (C.run + 0.6)); l.fillStyle = i % 3 != 0 ? "#6a5cc8" : "#c4bcfa"; l.fillRect(x - 2, y, 3 + i % 3, 1); }
            else if (a < F + 4 && over == 0) { double q = (F + 4 - a) / 18; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#f6f4ff" : "#a498f0"; l.fillRect(x, Round(y - Sin(PI * q) * 11), 2, 2); }
          }
          l.globalAlpha = 1;
        }
        // …living water poured over him: it runs down in green gold, and grass and flowers spring up round his feet and fade again
        static void yokeHealFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double t = f.t, k = f.t / f.life, cx = X(h.x), cy = Y(h.y);
          if (t < 0.45) for (int i = 0; i < 16; i++) {   // the pour
            double q = t / 0.45 * 1.4 - hash(i, f.seed) * 0.4;
            if (q < 0 || q > 1) continue;
            double x = Round(cx + (hash(i, f.seed + 3) - 0.5) * 18), y = Round(cy - 20 + q * q * 32);
            l.globalAlpha = 0.9 * (1 - q * 0.4); l.fillStyle = YOKE_WATER[1][1 + i % 3]; l.fillRect(x, y, 1 + i % 2, 3 + i % 3);
          }
          double gx = X(f.x), gy = Y(f.y) + 13, up = Min(1, t / 0.35), gone = Min(1, (f.life - t) / 0.4);
          l.globalAlpha = 0.5 * gone * up; l.strokeStyle = "#7ce8a0"; l.lineWidth = 1; l.beginPath(); l.ellipse(gx, gy, 6 + 16 * up, (6 + 16 * up) * 0.5, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 15; i++) {   // the grass
            double a = i / 15.0 * PI * 2 + hash(i, f.seed + 5) * 0.4, r = 11 + hash(i, f.seed + 7) * 11, x = Round(gx + Cos(a) * r), y = Round(gy + Sin(a) * r * 0.5), n = Sin(a) < 0 && Abs(x - gx) < 11 ? 0 : Round((3 + hash(i, f.seed + 1) * 4) * Max(0, Min(1, up * 1.5 - i % 4 * 0.12)));
            l.globalAlpha = gone;
            for (int j = 0; j < n; j++) { l.fillStyle = j == n - 1 ? "#a8f080" : j != 0 ? "#4fae4c" : "#256a34"; l.fillRect(x + (j > 2 ? (i % 2 != 0 ? 1 : -1) : 0), y - j, 1, 1); }
            if (i % 3 == 0 && n > 3) { double fx = x + (i % 2 != 0 ? 1 : -1), fy = y - n; l.fillStyle = new[] { "#ffe07c", "#ff9ac0", "#ffffff", "#8ad4ff", "#ffb060" }[i / 3 % 5]; l.fillRect(fx - 1, fy, 3, 1); l.fillRect(fx, fy - 1, 1, 3); l.fillStyle = "#b06a10"; l.fillRect(fx, fy, 1, 1); }
          }
          l.globalAlpha = 1;
        }
        static void yokeHitFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y);
          for (int i = 0; i < 7; i++) {
            double a = Atan2(f.uy, f.ux) + (i - 3) * 0.42, r = 4 + (12 + hash(i, f.seed) * 8) * (1 - (1 - k) * (1 - k)), z = Sin(PI * k) * (6 + i % 3 * 3);
            l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#dcd8ff" : "#7a6ce0"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.8 - z), 2, 2);
          }
          l.globalAlpha = 1;
        }
    }
}
