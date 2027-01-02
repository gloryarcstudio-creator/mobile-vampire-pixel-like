// render.js: испытание «Цу-е-фа» (C386): cufGround, cufTag, cufSigns, cufFx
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
        // «Цу-е-фа» (Sim.Cuefa.cs). `cufGround`: a ring under each foe that matters, green or red; `cufSigns`: over the crowd and the night, the tags of the foes, his fist as it swings, then his own tag, the points and the
        // time; the giant hand; `cufFx`: his sign shown, a foe broken, a point lost, the flick, the one on his own forehead
        static readonly string[][] CUF_RING = { new[] { "#0c3a1c", "#8af06a" }, new[] { "#4a0a14", "#ff6a5a" } }, CUF_BITS = { new[] { "#d4dce8", "#a0aabc", "#fffbe8" }, new[] { "#f4f8ff", "#ffb83a", "#d4dce8" }, new[] { "#fffbe8", "#cabd96", "#ffffff" } };
        static readonly (double o, double w, string c)[] CUFSHOWR = { (0, 6, "#1c3c8a"), (0, 3, "#ffe07a"), (-7, 2, "#ffffff") }, CUFBREAKR = { (0, 5, "#0c3a1c"), (0, 3, "#8af06a"), (-5, 2, "#ffffff") }, CUFOUCHR = { (0, 5, "#4a0a14"), (0, 3, "#ff8a7a"), (-6, 2, "#ffffff") };
        static readonly (string c, double w)[] CUFCROSS = { ("#4a0a14", 5), ("#ff6a5a", 3) };
        static void cufGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var M = s.cuf; if (M.st != "play") return;
          foreach (var e in s.enemies) {
            bool w = cufWeak(s, e); if (!w && !cufStrong(s, e)) continue;
            double x = X(e.x), y = Y(e.y) + e.r * PPU * 0.8; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
            double R = Max(7, e.r * PPU * 1.05) + (w ? 0 : Sin(s.t * 9 + e.id) * 1); var C = CUF_RING[w ? 0 : 1]; l.globalAlpha = w && e.cufAt > s.t ? 0.35 : 0.8;
            for (int i = 0; i < 2; i++) { l.strokeStyle = C[i]; l.lineWidth = i == 0 ? 4 : 2; l.beginPath(); l.ellipse(x, y, R, R * 0.5, 0, 0, PI * 2); l.stroke(); }
          }
          l.globalAlpha = 1; l.lineWidth = 1;
        }
        static void cufTag(Game s, Foe e, int f, Func<double, double> X, Func<double, double> Y) { var sp = SP[Or(e.spr, ENEMIES[e.type].sprite)][0]; double k = T(e.elite) ? 1.5 : 1, up = f % 3 == 1 ? Abs(Sin(s.t * 7 + e.id)) * 2 : 0; spr("cufsign", f, X(e.x), Y(e.y) - sp.h * k / 2 - 8 - up, false); }
        static void cufSigns(Game s, Func<double, double> X, Func<double, double> Y) {
          var M = s.cuf; var C = CONFIG.cuf; var h = s.hero; double x = Round(X(h.x)), y = Round(Y(h.y));
          bool see(Foe e) { double u = X(e.x), v = Y(e.y); return u > -12 && v > -12 && u < W + 12 && v < H + 24; }
          if (M.st == "call") {
            foreach (var e in s.enemies) if (cufPlays(e) && see(e)) cufTag(s, e, cufSign(e) * 3, X, Y);
            double q = M.t / C.call * 3 % 1; spr("cufhand", 0, x, y - 38 - Round(Sin(q * PI) * 11), false);
            return;
          }
          if (M.st == "play") {
            foreach (var e in s.enemies) if (cufStrong(s, e) && see(e)) cufTag(s, e, cufSign(e) * 3 + 2, X, Y);
            l.globalAlpha = 1; foreach (var e in s.enemies) if (cufWeak(s, e) && !(e.cufAt > s.t) && see(e)) cufTag(s, e, cufSign(e) * 3 + 1, X, Y);
            double n = M.need, w = n * 6 + 17, x0 = Round(x - w / 2), y0 = y - 38, k = 1 - M.t / C.play; bool late = C.play - M.t < C.warn && Floor(s.t * 9) % 2 != 0;
            if (M.t < 0.9) spr("cufhand", (int)M.k, x, y0 - 16 - Round(6 * Max(0, 1 - M.t / 0.15)), false);
            l.fillStyle = "#1a1230"; l.fillRect(x0 + 10, y0 - 4, w - 8, 11);
            for (int i = 0; i < n; i++) { bool on = i < M.n; l.fillStyle = on ? "#8af06a" : "#4a4268"; l.fillRect(x0 + 18 + i * 6, y0 - 2, 5, 4); if (on) { l.fillStyle = "#e4ffd0"; l.fillRect(x0 + 18 + i * 6, y0 - 2, 5, 1); } }
            l.fillStyle = late ? "#ff5a4a" : "#ffe07a"; l.fillRect(x0 + 18, y0 + 4, Max(1, Round((n * 6 - 1) * k)), 2);
            spr("cufsign", 9 + (int)M.k, x0 + 8, y0 + 1, false);
            return;
          }
          {
            bool win = M.st == "win", left = Cos(M.a) < -0.01, hit = T(M.hit); double d = left ? -1 : 1, hx = hit ? X(M.x) : X(h.x), hy = hit ? Y(M.y) : Y(h.y); int f = hit ? 2 : M.t > C.aim * 0.45 ? 1 : 0; double sh = f == 1 ? Round(Sin(s.t * 70)) : 0, go = hit ? Max(0, (M.t - C.aim - C.gone * 0.5) / (C.gone * 0.5)) : 0, come = Max(0, 1 - M.t / 0.16);
            double cx = win ? hx - Cos(M.a) * 34 : hx - d * 40, cy = win ? hy - Sin(M.a) * 30 - 6 : hy - 9;
            l.globalAlpha = 1 - go; spr("cufflick", (win ? 0 : 3) + f, cx - d * (come * 40 + go * 24) + sh, cy, left); l.globalAlpha = 1;
          }
        }
        static void cufRings(double x, double y, double r0, double k, double e, double q, (double o, double w, string c)[] L) { foreach (var (o, w, c) in L) { double r = r0 * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r * k, 0, 0, PI * 2); l.stroke(); } } l.globalAlpha = 1; l.lineWidth = 1; }
        static void cufFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "cufshow") { cufRings(x, y, 70, 0.8, e, q, CUFSHOWR); return; }
          if (f.type == "cufbite") { l.globalAlpha = 1 - q; foreach (var (c, w) in CUFCROSS) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.moveTo(x - 9, y - 46 - e * 8); l.lineTo(x + 9, y - 28 - e * 8); l.moveTo(x + 9, y - 46 - e * 8); l.lineTo(x - 9, y - 28 - e * 8); l.stroke(); } l.lineWidth = 1; l.globalAlpha = 1; return; }
          if (f.type == "cufbreak") {
            var B = CUF_BITS[(int)f.k]; cufRings(x, y, f.r * PPU + 14, 0.8, e, q, CUFBREAKR);
            for (int i = 0; i < 12; i++) { double a = i * 2.39996 + f.seed, d = (10 + 22 * hash(i + f.seed, 4)) * e, z = Sin(Min(1, q * 1.15) * PI) * (8 + 14 * hash(i, 8)), g = i % 3 != 0 ? 3 : 5, px = Round(x + Cos(a) * d), py = Round(y + Sin(a) * d * 0.8 - z); bool tall = (i + Floor(q * 9)) % 2 != 0; l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = "#241c38"; l.fillRect(px - 1, py - 1, (tall ? 3 : g) + 2, (tall ? g : 3) + 2); l.fillStyle = B[i % 3]; l.fillRect(px, py, tall ? 3 : g, tall ? g : 3); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "cufflick") {   // a wave of air, and dust
            double R = f.r * PPU, K = CONFIG.cuf.cone;
            for (int j = 0; j < 3; j++) { double u = Max(0, Min(1, e * 1.25 - j * 0.16)), r = R * u; if (r < 6) continue; for (int i = 0; i < 2; i++) { l.globalAlpha = (1 - q) * (1 - j * 0.25); l.strokeStyle = i == 0 ? "#1c3c8a" : "#e4f0ff"; l.lineWidth = i == 0 ? 6 - j : 3 - j * 0.6; l.beginPath(); l.ellipse(x, y, r, r, 0, f.a - K, f.a + K); l.stroke(); } }
            for (int i = 0; i < 26; i++) { double a = f.a + (hash(i + f.seed, 3) * 2 - 1) * K, d = R * (0.15 + 0.95 * hash(i + f.seed, 5)) * Min(1, e * 1.2), g = Round((7 - 5 * q) * (0.6 + 0.6 * hash(i, 4))); l.globalAlpha = 0.75 * (1 - q); pxEllipse(l, Round(x + Cos(a) * d), Round(y + Sin(a) * d + 6 - Sin(q * PI) * 8), g + 1, g, i % 2 != 0 ? "#e8dcc4" : "#b8a888"); }
            l.lineWidth = 1; l.globalAlpha = 1; return;
          }
          cufRings(x, y, 34, 0.8, e, q, CUFOUCHR);   // cufouch: stars round his head
          double hx = X(s.hero.x), hy = Y(s.hero.y) - 17; l.globalAlpha = Min(1, (1 - q) * 3);
          for (int i = 0; i < 5; i++) { double a = f.t * 9 + i * 1.2566, u = Round(hx + Cos(a) * 15), v = Round(hy + Sin(a) * 5); l.fillStyle = "#4a2a08"; l.fillRect(u - 3, v - 1, 7, 3); l.fillRect(u - 1, v - 3, 3, 7); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffd24a"; l.fillRect(u - 2, v, 5, 1); l.fillRect(u, v - 2, 1, 5); l.fillRect(u - 1, v - 1, 3, 3); }
          l.globalAlpha = 1;
        }
    }
}
