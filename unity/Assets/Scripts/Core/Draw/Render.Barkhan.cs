// render.js: Бархан (C306): the dune, the sand on its way down, the heaps on the foes, its song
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
        // Бархан: the dune with the sand still up on its crest, cut piece by piece from the picture of it whole and the one with
        // all its sand slid down. Along the crest still standing glints run and grains blow off into the hollow; till he first sets
        // foot on it, footprints walk along it to show the way
        static readonly double[] BKH_PIC = { 0, 2, 2, 4, 4 }; const double BKH_OUT = 27;   // (BARKHAN.out in sprites.js)
        //   // by which way it opens: the picture; the third and the fifth are turned over
        static void bkhCut(Bkh k, double cx, double cy, double i0, double i1, double r0, double r1)
        {   // the outline of pieces i0 to i1 between two distances from the middle (px); the horns' ends go with the first and the last
          var C = CONFIG.barkhan; double h = C.span / C.n / 2, a0 = bkhAng(k, i0) - h - (i0 == 0 ? 0.2 : 0), a1 = bkhAng(k, i1) + h + (i1 == C.n - 1 ? 0.2 : 0), m = (i1 - i0 + 1) * 4;
          for (int j = 0; j <= m; j++) { double a = a0 + (a1 - a0) * j / m, x = cx + Cos(a) * r1, y = cy + Sin(a) * r1; if (j != 0) l.lineTo(x, y); else l.moveTo(x, y); }
          for (int j = (int)m; j >= 0; j--) { double a = a0 + (a1 - a0) * j / m; l.lineTo(cx + Cos(a) * r0, cy + Sin(a) * r0); }
          l.closePath();
        }
        static double bkhShow(Bkh k) => k.st == "gone" ? Max(0, 1 - k.stT / CONFIG.barkhan.fade) : Min(1, k.t / CONFIG.barkhan.rise);
        static void bkhGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.bkh; var C = CONFIG.barkhan; double R = C.r * PPU, cx = Round(X(k.x)), cy = Round(Y(k.y)), sh = bkhShow(k), far = R + BKH_OUT + 6; bool flip = k.o == 2 || k.o == 4;
          if (cx < -far || cy < -far || cx > W + far || cy > H + far) return;
          var lo = new List<double>();   // for each piece: how near the middle its sand has come; 0 all down, `far` still up
          for (int i = 0; i < C.n; i++) lo.Add(k.down.Contains(i) ? 0 : far);
          foreach (var z in k.pour) lo[(int)z.i] = Max(0, R * (1 - z.t / C.run));
          void pic(double n, bool up)
          {   // the pieces that show it, neighbours as one
            l.save(); l.beginPath();
            for (int i = 0; i < C.n; i++) {
              if (up ? lo[i] <= 0 : lo[i] >= far) continue;
              int j = i; while (j + 1 < C.n && lo[j + 1] == lo[i]) j++;
              bkhCut(k, cx, cy, i, j, up ? 6 : Max(6, lo[i]), up ? lo[i] : far);
              i = j;
            }
            l.clip(); spr("barkhan", BKH_PIC[(int)k.o] + n, cx, cy + Round((1 - Min(1, k.t / C.rise)) * 7), flip, null, sh * 0.96); l.restore();
          }
          if (k.down.Count > 0) pic(1, false);
          if (k.down.Count < C.n || k.pour.Count > 0) pic(0, true);
          foreach (var z in k.pour) {   // the sand on its way: streaks running down behind the front, a pale roll at it
            double q = Min(1, z.t / C.run), a = bkhAng(k, z.i), h = C.span / C.n / 2, end = z.t > C.run ? 1 - (z.t - C.run) / 0.25 : 1;
            for (int j = 0; j < 34; j++) {
              double b = a + (hash(j, 7) * 2 - 1) * h, u = R * (1 - q * ((j / 34.0 + s.t * 1.7) % 1)), L = 3 + hash(j, 3) * 5;
              l.globalAlpha = 0.75 * end; l.fillStyle = j % 3 == 0 ? "#fdf0c8" : j % 3 == 1 ? "#8c6638" : "#ecd29c";
              for (int m = 0; m < L; m += 2) l.fillRect(Round(cx + Cos(b) * (u + m)), Round(cy + Sin(b) * (u + m)), 1 + (j & 1), 1);
            }
            double r = R * (1 - q), wd = Max(C.lane * PPU, C.r * C.span / C.n / 2 * PPU * (1 - q)), fx = cx + Cos(a) * r, fy = cy + Sin(a) * r;
            for (int j = -3; j <= 3; j++) { double x = fx - Sin(a) * wd * j / 3, y = fy + Cos(a) * wd * j / 3, b = 3.4 - Abs(j) * 0.5 + hash(j + 9, z.i) * 1.4; l.globalAlpha = 0.9 * end; pxEllipse(l, x, y + 1, b + 1, b * 0.8 + 1, "#a07844"); pxEllipse(l, x, y, b, b * 0.8, (j & 1) != 0 ? "#fdf0c8" : "#ecd29c"); }
          }
          if (k.st == "up" && k.got > 0) {   // what lies buried in the hollow begins to shine through, the brighter the more foes the sand has taken
            double g = Min(1, k.got / C.need);
            l.globalCompositeOperation = "lighter"; glow(cx, cy, 10 + 16 * g, "rgba(255,200,90,A)", (0.15 + 0.4 * g) * (0.85 + 0.15 * Sin(s.t * 5))); l.globalCompositeOperation = "source-over";
            for (int j = 0; j < Min(k.got, C.need); j++) {
              double q = (s.t * 0.8 + hash(j, 11)) % 1, a = hash(j, 13) * 6.283, u = 3 + hash(j, 17) * 15 * g, x = Round(cx + Cos(a) * u), y = Round(cy + Sin(a) * u * 0.7 - q * 7);
              l.globalAlpha = Sin(q * PI); l.fillStyle = j % 3 != 0 ? "#ffd45a" : "#ffffff"; l.fillRect(x, y, 1, 1); if (q > 0.35 && q < 0.65) { l.fillRect(x - 1, y, 3, 1); l.fillRect(x, y - 1, 1, 3); }
            }
          }
          if (k.prize == "chest") {   // the song over, the chest comes up out of the sand in a shaft of light
            double q = Min(1, k.stT / C.show), e = 1 - (1 - q) * (1 - q), py = cy - CONFIG.bog.foot * PPU, top = Round(54 * e);
            l.globalCompositeOperation = "lighter";
            for (int j = 0; j < 3; j++) for (int m = 0; m < top; m += 3) { l.fillStyle = "rgba(255,206,110," + (0.2 * e * (1 - m / 54.0)).toFixed(3) + ")"; l.fillRect(cx - 4 - j * 4, Round(py) + 4 - m, 8 + j * 8, 3); }
            glow(cx, py, 22, "rgba(255,210,90,A)", 0.5 * e); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 0.8; pxEllipse(l, cx, py + 7, 13, 4, "#6e4a28"); l.globalAlpha = 1;
            l.save(); l.beginPath(); l.rect(cx - 16, py - 30, 32, 38); l.clip(); spr("chest", 0, cx, py + (1 - e) * 15); l.restore();
            for (int j = 0; j < 12; j++) { double v = hash(j, 21), p = Min(1, q * (1 + v)), x = (hash(j, 23) - 0.5) * 34 * p; l.globalAlpha = 1 - p; l.fillStyle = j % 2 != 0 ? "#fdf0c8" : "#d6b47a"; l.fillRect(Round(cx + x), Round(py + 5 - 26 * v * Sin(p * PI)), 2, 2); }
            l.globalAlpha = 1;
          }
          if (k.st == "up" && k.down.Count < C.n && sh >= 1) {
            bool late = k.t > C.rise + C.life - 6 && Floor(s.t * 6) % 2 == 0; double a0 = bkhAng(k, 0), a1 = bkhAng(k, C.n - 1); double at(double p) => a0 + (a1 - a0) * p; int pc(double p) => (int)Min(C.n - 1, Floor(p * C.n));
            for (int j = 0; j < 66; j++) {   // the crest glints, a wave of light along it
              double p = (j + 0.5) / 66; if (lo[pc(p)] < far) continue;
              double g = Sin(p * 14 - s.t * 5) * 0.5 + 0.5, a = at(p);
              l.globalAlpha = (0.25 + 0.75 * g * g) * (late ? 0.25 : 1); l.fillStyle = "#ffffff";
              l.fillRect(Round(cx + Cos(a) * R) - (g > 0.75 ? 1 : 0), Round(cy + Sin(a) * R) - (g > 0.75 ? 1 : 0), g > 0.75 ? 2 : 1, g > 0.75 ? 2 : 1);
            }
            for (int j = 0; j < 30; j++) {   // grains blown off it
              double q = (s.t * (0.5 + 0.4 * hash(j, 2)) + hash(j, 5)) % 1, p = hash(j, 9); if (lo[pc(p)] < far) continue;
              double a = at(p) + q * 0.12, u = R - 2 - q * 22; l.globalAlpha = 0.8 * (1 - q); l.fillStyle = j % 3 != 0 ? "#ecd29c" : "#fdf0c8"; l.fillRect(Round(cx + Cos(a) * u), Round(cy + Sin(a) * u), 1, 1);
            }
            if (k.down.Count == 0) for (int j = 0; j < 7; j++) {   // footprints on their way along it, from the horn nearest him
              var h = s.hero; double d0 = Hypot(k.x + Cos(a0) * C.r - h.x, k.y + Sin(a0) * C.r - h.y), d1 = Hypot(k.x + Cos(a1) * C.r - h.x, k.y + Sin(a1) * C.r - h.y);
              double q = s.t * 0.35 % 1.25 - j * 0.045; if (q < 0 || q > 1) continue;
              double st = Floor(q * 22) / 22, a = at(d0 < d1 ? st : 1 - st), sd = Floor(q * 22) % 2 != 0 ? 3 : -3, x = Round(cx + Cos(a) * (R + sd)), y = Round(cy + Sin(a) * (R + sd));
              l.globalAlpha = 0.9 - j * 0.11; l.fillStyle = "#3a200c"; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = "#fff8dc"; l.fillRect(x, y - 1, 1, 2);
            }
          }
          l.globalAlpha = 1;
        }
        // …over the foes: dust where the dune heaves up or blows away, and before each slide
        static void bkhOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.bkh; var C = CONFIG.barkhan; double R = C.r * PPU, cx = X(k.x), cy = Y(k.y), rise = k.t < C.rise ? Sin(k.t / C.rise * PI) : k.st == "gone" ? Sin(Min(1, k.stT / C.fade) * PI) * 0.8 : 0;
          if (cx < -R * 2 || cy < -R * 2 || cx > W + R * 2 || cy > H + R * 2) return;
          if (rise > 0) for (int i = 0; i < 26; i++) {
            double a = bkhAng(k, hash(i, 4) * C.n - 0.5), q = (s.t * 0.9 + hash(i, 6)) % 1, u = R + (hash(i, 8) - 0.4) * 26, b = 3 + 5 * q;
            l.globalAlpha = 0.5 * rise * (1 - q); pxEllipse(l, cx + Cos(a) * u + q * 9, cy + Sin(a) * u - q * 14, b, b * 0.75, i % 3 != 0 ? "#e2c48c" : "#fbeabc");
          }
          foreach (var z in k.pour) {
            double q = Min(1, z.t / C.run), a = bkhAng(k, z.i), r = R * (1 - q), end = z.t > C.run ? 1 - (z.t - C.run) / 0.25 : 1;
            for (int i = 0; i < 9; i++) {
              double w = (hash(i, z.i) - 0.5) * 24 * (0.5 + 0.5 * (1 - q)), v = hash(i, z.i + 20), b = 2 + 4 * v * (0.4 + q), x = cx + Cos(a) * (r + v * 10) - Sin(a) * w, y = cy + Sin(a) * (r + v * 10) + Cos(a) * w - 3 - 9 * v * Sin(q * PI);
              l.globalAlpha = 0.55 * end; pxEllipse(l, x, y, b, b * 0.8, i % 3 != 0 ? "#e2c48c" : "#fdf0c8");
            }
            for (int i = 0; i < 12; i++) { double v = hash(i, z.i + 40), p = (q * 1.6 + v) % 1, w = (hash(i, z.i + 60) - 0.5) * 26; l.globalAlpha = 0.95 * (1 - p) * end; l.fillStyle = i % 2 != 0 ? "#fdf0c8" : "#7a5430"; l.fillRect(Round(cx + Cos(a) * (r - p * 9) - Sin(a) * w), Round(cy + Sin(a) * (r - p * 9) + Cos(a) * w - 26 * p * (1 - p) * 2), 2, 2); }
          }
          l.globalAlpha = 1;
        }
        static double bkhSunk(Game s, Foe a) => a.bkhT > s.t && !a.dead ? Min(1, (a.bkhT - s.t) / 0.3) : 0;   // how deep a foe sits in the sand
        static void bkhFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
          {   // Бархан: all its sand down, the dune sings: rings of sound go out, the grains dance on them
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
            for (int j = 0; j < 4; j++) {
              double q = k * 1.5 - j * 0.14; if (q <= 0 || q >= 1) continue;
              double r = R * (1 - (1 - q) * (1 - q)), n = 90;
              l.globalAlpha = 0.9 * (1 - q); l.strokeStyle = j % 2 != 0 ? "#fff2c0" : "#ffc860"; l.lineWidth = j != 0 ? 1 : 2; l.beginPath();
              for (int i = 0; i <= n; i++) { double a = i / n * PI * 2, w = r + Sin(a * 18 + f.t * 30) * 2.4 * (1 - q), x = cx + Cos(a) * w, y = cy + Sin(a) * w; if (i != 0) l.lineTo(x, y); else l.moveTo(x, y); }
              l.stroke();
            }
            for (int i = 0; i < 70; i++) { double a = i * 2.39996 + f.seed * 6, u = R * 0.9 * Sqrt((i + 1) / 70.0), late = k * 1.5 - u / R * 0.7; if (late <= 0 || late >= 0.8) continue; double jump = Abs(Sin(late * 16)) * (1 - late / 0.8); l.globalAlpha = 1 - late / 0.8; l.fillStyle = i % 3 != 0 ? "#fdf0c8" : "#ffb84a"; l.fillRect(Round(cx + Cos(a) * u), Round(cy + Sin(a) * u - jump * 9), 2, 2); }
            l.globalAlpha = 1;
          }
        // the heap of sand a foe is stuck in up to the waist: `sz` its sprite, `sx, sy` its middle, `bob` its step
        static void bkhHeap(Game s, Foe a, SpriteImg sz, double sx, double sy, double bob)
        {
          double hh = sz.h * (a.elite ? 1.7 : 1), ww = sz.w * (a.elite ? 1.7 : 1), S = Round(hh * 0.2 * bkhSunk(s, a)), wl = Round(sy + bob + hh / 2), rx = Round(ww * 0.5) + 1, up = Round(S * 0.9) + 2, dn = S + 1;
          for (double y = -up; y <= dn; y++) {   // a low heap, lit from the left; its foot hides what is under the ground
            double v = (y + up) / (up + dn), w = Round(rx * (0.35 + 0.65 * Sqrt(v))) - (y == dn ? 2 : 0);
            l.fillStyle = y == dn ? "#6e4a28" : y < 1 - up ? "#fdf0c8" : v < 0.35 ? "#ecd29c" : v < 0.7 ? "#d6b47a" : "#c09a62"; l.fillRect(sx - w, wl + y, w * 2, 1);
            double e = Round(w * 0.45); if (y > -up) { l.fillStyle = y == dn ? "#54361c" : v < 0.5 ? "#b48e58" : "#a07844"; l.fillRect(sx + e, wl + y, w - e, 1); }
          }
          for (int i = 0; i < 7; i++) { l.fillStyle = i % 2 != 0 ? "#fdf0c8" : "#8c6638"; l.fillRect(Round(sx + (hash(i, 3) - 0.5) * rx * 1.4), Round(wl + dn * 0.7 - hash(i, 8) * (up + dn) * 0.7), 1, 1); }
        }
    }
}
