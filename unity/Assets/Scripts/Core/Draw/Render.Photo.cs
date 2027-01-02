// render.js: Элита-светописец (C412): sepia, phoGround, phoBox, phoGear, phoAir, phoFx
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
        // Элита-светописец: a foe brown as an old photograph (cached per image)
        static readonly Dictionary<HtmlCanvas, HtmlCanvas> sepiaCache = new Dictionary<HtmlCanvas, HtmlCanvas>();
        static readonly double[][] SEPIA_P = { new double[] { 34, 18, 14 }, new double[] { 92, 54, 32 }, new double[] { 150, 98, 58 }, new double[] { 206, 158, 102 }, new double[] { 250, 226, 180 } };
        static HtmlCanvas sepia(HtmlCanvas img)
        {
          if (sepiaCache.TryGetValue(img, out var c)) return c;
          c = new HtmlCanvas(img.Width, img.Height); var g = c.getContext("2d"); var d = g.createImageData(img.Width, img.Height); var q = d.data;
          for (int i = 0; i < img.px.Length; i++) {
            uint p = img.px[i]; double al = p >> 24; if (al == 0) continue;
            double r = (p & 255) * 255 / al, gr = (p >> 8 & 255) * 255 / al, b = (p >> 16 & 255) * 255 / al;
            double v = Min(0.999, Pow((r * 0.34 + gr * 0.5 + b * 0.16) / 255, 0.74) * 1.06) * 4, t = Round((v - Floor(v)) * 3) / 3; int a = (int)Floor(v);
            for (int j = 0; j < 3; j++) q[i * 4 + j] = (byte)Round(SEPIA_P[a][j] + (SEPIA_P[a + 1][j] - SEPIA_P[a][j]) * t);
            q[i * 4 + 3] = (byte)al;
          }
          g.putImageData(d, 0, 0);
          return sepiaCache[img] = c;
        }

        // Элита-светописец (Sim.Photo.cs). `phoGround`: the frame on the ground, what the lens looks at, the faces in it; `phoBox`, her box on three legs; `phoAir`: smiles over heads, and `phoFx`; `phoGear`: her beret, or the black cloth over her head
        static void phoGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["photo"];
          foreach (var P in s.phoC) {
            double bx = Round(X(P.x)), by = Round(Y(P.y)); var e = gspFoe(s, P.of, false);
            l.fillStyle = "rgba(10,8,20,0.35)"; l.beginPath(); l.ellipse(bx, by + 1, 13, 5, 0, 0, PI * 2); l.fill();
            if (P.st == "aim" || P.st == "lock") {
              double x = Round(X(P.fx)), y = Round(Y(P.fy)), w = Round(K.hw * PPU), h = Round(K.hh * PPU), blink = Floor(s.t * 16) % 2; bool lk = P.st == "lock"; string c = lk ? (P.he ? (T(blink) ? "#ff4030" : "#ffd0c0") : "#86ff9c") : P.me ? "#ffd23c" : "#fff6d8";
              double lx = bx + (x >= bx ? 11 : -11), ly = by - 19;   // what the lens looks at
              l.fillStyle = lk ? (P.he ? "rgba(255,90,70,0.16)" : "rgba(150,255,170,0.14)") : "rgba(255,240,190,0.1)"; l.beginPath(); l.moveTo(lx, ly); bool a = Abs(x - lx) * h > Abs(y - ly) * w; double m = x > lx ? -1 : 1, u = y > ly ? -1 : 1;
              if (a) { l.lineTo(x + w * m, y - h); l.lineTo(x + w * m, y + h); } else { l.lineTo(x - w, y + h * u); l.lineTo(x + w, y + h * u); } l.closePath(); l.fill();
              l.fillRect(x - w, y - h, w * 2, h * 2); l.fillStyle = lk ? "rgba(12,8,24,0.24)" : "rgba(12,8,24,0.13)"; l.fillRect(x - w, y - h, w * 2, h * 2);
              double k = lk ? 15 : 11, z = lk ? 4 : 3;
              for (int o = 1; o >= 0; o--) { l.fillStyle = o == 1 ? "#1a1020" : c; for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) { double cx = x + w * i, cy = y + h * j; l.fillRect((i < 0 ? cx : cx - k) - o, (j < 0 ? cy : cy - z) - o, k + o * 2, z + o * 2); l.fillRect((i < 0 ? cx : cx - z) - o, (j < 0 ? cy : cy - k) - o, z + o * 2, k + o * 2); } }
              l.fillStyle = "#1a1020"; l.fillRect(x - 5, y - 1, 11, 3); l.fillRect(x - 1, y - 5, 3, 11); l.fillStyle = c; l.fillRect(x - 4, y, 9, 1); l.fillRect(x, y - 4, 1, 9);
              double q = lk ? 1 : 1 - P.t / K.aim, n = w * 2 - 44, n2 = Floor(n / 2); l.fillStyle = "#1a1020"; l.fillRect(x - n2 - 1, y + h - 5, n + 2, 5); l.fillStyle = lk ? c : "#ffb840"; l.fillRect(x - n2, y + h - 4, Round(n * q), 3);   // how long yet
              if (lk || T(blink)) { l.fillStyle = "#1a1020"; l.fillRect(x - w + 7, y - h + 7, 7, 7); l.fillStyle = "#ff3a30"; l.fillRect(x - w + 8, y - h + 8, 5, 5); }
              if (P.k > 0) { spr("phogrin", 0, x + w - 26, y - h + 11, false); digits(x + w - 12, y - h + 9, P.k, "#ffffff"); }
              if (P.me) spr("phohat", blink, x, y - h + 3, false);   // she is on it herself!
            }
            if (e == null || e.dead || P.own || P.y < e.y) phoBox(s, P, X, Y);
          }
        }
        static void phoBox(Game s, PhoBox P, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["photo"]; double f = P.st == "set" ? (P.t > K.set * 0.4 ? 0 : 1) : P.st == "lock" || P.st == "aim" && P.t < 0.12 ? 2 : 1; bool left = P.st == "set" ? s.hero.x < P.x : P.fx < P.x; double jig = P.st == "aim" && Floor(s.t * 10) % 4 == 0 ? 1 : 0;
          spr("phobox", f, Round(X(P.x)) + (left ? -4 : 4), Round(Y(P.y)) - 15 - jig, left);
          if (P.st == "lock") { double r = 5 + Floor(s.t * 20) % 3 * 3, x = Round(X(P.x)) + (left ? -14 : 14), y = Round(Y(P.y)) - 22; l.fillStyle = "#fffbe0"; l.fillRect(x - r, y, r * 2 + 1, 1); l.fillRect(x, y - r, 1, r * 2 + 1); l.fillRect(x - 2, y - 2, 5, 5); }
        }
        static void phoGear(Game s, Foe a, double sx, double top, double k, bool flip, bool ice) {
          var (ox, hy) = wepHead(a, k); double dir = flip ? -1 : 1, x = Round(sx + dir * ox), y = Round(top + hy);
          if (a.phoK == 1 && !ice) spr("phocloth", Floor(s.t * 3) % 2, x, y + 11, flip); else spr("phohat", !ice && Floor(s.t * 3 + a.phase) % 6 == 0 ? 1 : 0, x, y, flip, !ice && a.phoS > s.t ? "sepia" : null);
        }
        static void phoAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var P in s.phoC) { var e = gspFoe(s, P.of, false); if (e != null && !e.dead && !P.own && P.y >= e.y) phoBox(s, P, X, Y); }
          bool many = false; foreach (var P in s.phoC) if (P.k > 8) many = true;   // in a crowd every third smile is enough
          if (s.phoC.Count > 0) foreach (var e in s.enemies) if (e.phoT > s.t && !e.dead && !T(e.under) && !(many && e.id % 3 != 0)) { var (_, eh, _) = gspSize(e); spr("phogrin", Floor(s.t * 5 + e.phase) % 4 == 0 ? 1 : 0, Round(X(e.x)), Round(Y(e.y) - eh / 2 - 6), false); }
          foreach (var f in s.fx) if (f.type.StartsWith("pho", StringComparison.Ordinal)) phoFx(s, f, X, Y);
          if (s.phoDim > s.t && h.hp > 0) {   // white spots before his eyes
            double q = (s.phoDim - s.t) / CONFIG.elite.traits["photo"].blind, x = X(h.x), y = Y(h.y) - 20; if (q > 0.7) { l.globalAlpha = (q - 0.7) * 1.2; l.fillStyle = "#ffffff"; l.fillRect(0, 0, W, H); l.globalAlpha = 1; }
            for (int i = 0; i < 5; i++) { double a = s.t * 4 + i * 1.2566, u = Round(x + Cos(a) * 12), v = Round(y + Sin(a) * 5), r = i % 2 != 0 ? 2 : 3; l.fillStyle = "#7a6a30"; l.fillRect(u - r + 1, v - r + 1, r * 2, r * 2); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#fff2a0"; l.fillRect(u - r + 2, v - r + 2, r * 2 - 2, r * 2 - 2); }
          }
        }
        static readonly double[] PHO_WING = { 0, 1, 2, 1 };
        static void phoFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["photo"]; double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = Round(X(f.x)), y = Round(Y(f.y));
          if (f.type == "phoflash") {
            double w = Round(K.hw * PPU), h = Round(K.hh * PPU), g = Round(e * K.glare * PPU); l.fillStyle = "#ffffff"; l.globalAlpha = 0.85 * (1 - q) * (1 - q); l.fillRect(x - w, y - h, w * 2, h * 2);
            l.globalAlpha = 0.5 * (1 - q); l.fillStyle = "#fff6c8"; for (int i = -1; i <= 1; i += 2) { l.fillRect(x - w - g, y + (h + g) * i - 1, (w + g) * 2, 3); l.fillRect(x + (w + g) * i - 1, y - h - g, 3, (h + g) * 2); } l.globalAlpha = 1; return;
          }
          if (f.type == "phobird") {   // magnesium goes up in smoke, and out flies the birdie
            double bx = x + f.ux * 14, by = y - 24;
            if (f.t < 0.16) { l.fillStyle = "#fffbe0"; for (int i = 0; i < 8; i++) { double a = i * PI / 4, r = i % 2 != 0 ? 13 : 24; for (double j = 4; j < r; j += 3) l.fillRect(Round(bx + Cos(a) * j) - 1, Round(by + Sin(a) * j) - 1, 3, 3); } l.fillRect(bx - 5, by - 5, 11, 11); }
            for (int i = 0; i < 7; i++) { double a = hash(f.seed, i) * 6.28, r = Round(3 + e * 6 * (0.6 + 0.4 * hash(i, 3))), u = Round(x + Cos(a) * 9 * e), v = Round(y - 34 + Sin(a) * 5 * e - e * 16), r2 = Floor(r / 2); l.globalAlpha = 0.5 * (1 - q); l.fillStyle = i % 2 != 0 ? "#e8e4f0" : "#c4bcd0"; l.fillRect(u - r2, v - r2, r, r); } l.globalAlpha = Min(1, (1 - q) * 4);
            spr("phobird", PHO_WING[(int)(Floor(f.t * 16) % 4)], Round(bx + f.ux * (62 * q + Sin(q * 9) * 9)), Round(by - 54 * q + Sin(q * 12) * 8), f.ux < 0, null, Min(1, (1 - q) * 4)); l.globalAlpha = 1; return;
          }
          if (f.type == "phofall") {
            if (T(f.k)) spr("phobox", 3, x, y - 13 - Round(Abs(Sin(q * 9)) * 5 * (1 - q)), false, null, Min(1, (1 - q) * 3));
            for (int i = 0; i < 8; i++) { double a = i * 0.785 + 0.3, r = Max(1, Round(6 * (1 - q))), u = Round(x + Cos(a) * 20 * e), v = Round(y + Sin(a) * 9 * e - e * 5), r2 = Floor(r / 2); l.globalAlpha = 0.6 * (1 - q); l.fillStyle = i % 2 != 0 ? "#e8dcc4" : "#b8a890"; l.fillRect(u - r2, v - r2, r, r); } l.globalAlpha = 1; return;
          }
          double up = q < 0.14 ? q / 0.14 : 1, k = f.k < 0 ? 2 : f.k > 0 ? 1 : T(f.n) ? 0 : 3, sw = Round(Sin(f.t * 7) * 3 * (q > 0.2 ? 1 : 0)), cy = y - 12 - Round(up * 26) + Round(Max(0, q - 0.7) * 30), al = Min(1, (1 - q) * 4);   // the picture
          spr("phocard", k, x + sw, cy, false, null, al);
          if (f.t < 0.25) { l.globalAlpha = 1 - f.t * 4; l.fillStyle = "#ffffff"; l.fillRect(x + sw - 14, cy - 15, 28, 31); l.globalAlpha = 1; }
          if (T(f.n)) { l.globalAlpha = al; double z = f.n >= 12 ? 3 : 2; string c = f.k > 0 ? "#ffd23c" : f.n >= 12 ? (Floor(f.t * 12) % 2 != 0 ? "#fff27a" : "#ff9a4a") : "#ffffff"; digits(x + sw + 27, cy - 5, "×" + JsNum.ToString(f.n), c, z); l.globalAlpha = 1; }
        }
    }
}
