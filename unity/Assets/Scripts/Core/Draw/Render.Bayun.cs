// render.js: Кот учёный (C356): bynPose, bynGauge, bynLinks, bynGround, bynAir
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
        static double bynPose(Game s) {   // his frame while he sings (6–9) or tells (10–13), −1 as any hero
          var B = s.bayun; var h = s.hero; if (B == null || B.act == null || h.fly != null) return -1;
          double t = s.t - B.at, w = h.moving ? Floor(s.t * 9) % 4 : Floor(t * 7) % 2 * 2;
          return B.act == "song" ? t < 0.6 ? 6 + w : -1 : B.act == "tale" ? t < 0.75 ? 10 + w : -1 : t < 0.5 ? 6 + w : -1;
        }
        static readonly int[][] BYNMOON = { new[] { 1, 0, 3 }, new[] { 0, 1, 3 }, new[] { 0, 2, 2 }, new[] { 0, 3, 2 }, new[] { 0, 4, 3 }, new[] { 1, 5, 4 }, new[] { 2, 6, 3 } };
        static void bynMoon(double x, double y, string c) { l.fillStyle = c; foreach (var r in BYNMOON) l.fillRect(x + r[0], y + r[1], r[2], 1); }
        // the chain at his feet, its right half filling with his way to the right, the left one to the left (`back`: the links behind him), a note beside it while a song
        // waits for its tale, a moon the other way round
        static void bynGauge(Game s, double sx, double sy, bool back) {
          var B = s.bayun; var K = CONFIG.hero.bayun; if (B == null || s.hero.fly != null || B.ring != null) return;
          double y0 = sy + 11; bool two = B.due > 0;
          for (int sd = 1; sd >= -1; sd -= 2) {
            double v = sd > 0 ? B.sung : B.told, at = sd > 0 ? B.songAt : B.taleAt; string C0 = sd > 0 ? "#ff8a5a" : "#7aa8ff", C1 = sd > 0 ? "#ffd8b8" : "#e0ecff";
            double left = two ? 9 : K.chain.keep - (s.t - at); bool kept = left > 0 && (left > 2 || Floor(s.t * 8) % 2 == 0), full = v >= 1;
            for (int i = 0; i < 6; i++) {
              double a = PI / 2 - sd * (i + 0.5) * PI / 6, z = Sin(a); if (z < 0 != back) continue;
              bool on = v * 6 > i + 0.02; double hop = two ? Sin(s.t * 30 + i * 2) * 1.5 : full ? Max(0, Sin(s.t * 9 - i * 0.9)) * 2 : 0, x = Round(sx + Cos(a) * 19), y = Round(y0 + z * 7.5 - hop), w = i % 2 != 0 ? 4 : 5, m = i % 2 != 0 ? 2 : 3;
              l.fillStyle = "#1c0c18"; l.fillRect(x - 3, y - 2, w + 2, m + 2);
              l.fillStyle = on ? kept ? C0 : full ? "#ffd45a" : "#e8a838" : kept ? C0 : "#5a4a5e"; l.fillRect(x - 2, y - 1, w, m);
              l.fillStyle = on ? "#fff6c8" : kept ? C1 : "#7e6c80"; l.fillRect(x - 2, y - 1, w - 1, 1);
              if (i % 2 == 0) { l.fillStyle = "#1c0c18"; l.fillRect(x, y, 1, 1); }
            }
            if (!back && kept) {   // what he remembers
              double x = Round(sx + sd * 25), y = Round(y0 - 5 + Sin(s.t * 5 + sd) * 1.5);
              if (sd > 0) spr("bynnote", 3, x, y); else { bynMoon(x - 3, y - 4, "#1c1c5a"); bynMoon(x - 1, y - 3, "#1c1c5a"); bynMoon(x - 2, y - 4, "#d4ecff"); }
            }
          }
        }
        static double bynTurn(BynRing G) => G.t * 1.5 + 5 * (1 - Exp(-G.t * 5));   // it whips round, then goes on steadily
        static void bynLinks(Game s, Func<double, double> X, Func<double, double> Y, bool near) {   // the great chain, its far half or the near one
          var G = s.bayun.ring; var K = CONFIG.hero.bayun.chain; var h = s.hero; double r = Max(4, bynReach(s, G) * PPU), x0 = X(h.x), y0 = Y(h.y), N = Max(8, Round(r * PI * 2 / 15.6) * 2), a0 = bynTurn(G), end = K.open + K.hold - G.t;
          for (int i = 0; i < N; i++) {
            double a = a0 + i / N * PI * 2, z = Sin(a); if (z >= 0 != near) continue;
            double x = x0 + Cos(a) * r, y = y0 + z * r, d = ((Round((a + PI / 2) / (PI / 8)) % 8) + 8) % 8;
            if (end < 0.35 && Floor(s.t * 20) % 2 != 0 && i % 3 != 0) continue;
            if (!near) { l.globalAlpha = 0.35; l.fillStyle = "#140a18"; l.fillRect(Round(x) - 4, Round(y) + 5, 8, 3); l.globalAlpha = 1; }
            spr("bynlink", (i % 2) * 8 + d, x, y);
          }
          l.globalCompositeOperation = "lighter";
          for (int k = 0; k < 3; k++) for (int j = 0; j < 7; j++) {   // three lights run along it, each with a tail
            double a = a0 * 1.6 + k * PI * 2 / 3 - j * 0.07, z = Sin(a); if (z >= 0 != near) continue;
            glow(x0 + Cos(a) * r, y0 + z * r, 12 - j, "rgba(255,214,120,A)", 0.4 * (1 - j / 7.0));
          }
          l.globalCompositeOperation = "source-over";
        }
        static readonly double[] BYNLIT = { 1, 0.93, 0.84 };
        // where the song and the tale reach, the far half of the great chain
        static void bynGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var B = s.bayun; var P = CONFIG.hero.bayun;
          foreach (var f in s.fx) {
            double q = f.t / f.life;
            if (f.type == "bynsong") {   // the ground lit before him
              double x = X(f.x), y = Y(f.y) + 4, r = Min(f.r, f.t * P.song.v) * PPU, a = Atan2(f.ny, f.nx), w = Math.Acos(P.song.cone);
              l.globalCompositeOperation = "lighter"; l.fillStyle = "#ff8a4a"; foreach (double k in BYNLIT) { l.globalAlpha = 0.055 * (1 - q * q); l.beginPath(); l.moveTo(x, y); l.arc(x, y, r * k, a - w * k, a + w * k); l.closePath(); l.fill(); } l.globalAlpha = 1; l.globalCompositeOperation = "source-over";
            } else if (f.type == "byntale") {   // night falls in a circle round him, stars come out in it
              double x = X(f.x), y = Y(f.y) + 4, e = 1 - Pow(1 - Min(1, q * 2), 3), r = f.r * PPU * e, a = Min(1, (1 - q) * 1.6);
              l.globalAlpha = 0.42 * a; l.fillStyle = "#141450"; l.beginPath(); l.arc(x, y, r, 0, PI * 2); l.fill();
              l.globalAlpha = a; l.lineWidth = 2; l.strokeStyle = "#8ab4ff"; l.beginPath(); l.arc(x, y, r, 0, PI * 2); l.stroke(); l.lineWidth = 1; l.strokeStyle = "#d4ecff"; l.beginPath(); l.arc(x, y, Max(1, r - 5), 0, PI * 2); l.stroke();
              for (int i = 0; i < 26; i++) { double b = i * 2.39996 + q * 0.8, d = r * Sqrt((i + 0.5) / 26) * 0.93, u = Round(x + Cos(b) * d), v = Round(y + Sin(b) * d), k = 0.5 + 0.5 * Sin(f.t * 12 + i * 1.7); l.globalAlpha = a * (0.4 + 0.6 * k); l.fillStyle = i % 3 != 0 ? "#e8f2ff" : "#ffe9a0"; l.fillRect(u, v, 1, 1); if (k > 0.6) { l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); } }
              l.globalAlpha = 1;
            }
          }
          if (B.ring != null && !s.over) bynLinks(s, X, Y, false);
        }
        static readonly string[] BYNWAVE = { "#fff6d0", "#ffd45a", "#ff9a5a", "#e0506a" };
        // its near half, the song itself, letters to those who listen, the blows
        static void bynAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var B = s.bayun; var P = CONFIG.hero.bayun;
          if (B != null && B.ring != null && !s.over) bynLinks(s, X, Y, true);
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "bynsong") {   // the song: four trembling waves, notes riding them
              double r = Min(f.r, f.t * P.song.v) * PPU, a0 = Atan2(f.ny, f.nx), w = Math.Acos(P.song.cone), a = Min(1, Max(0, (f.life - f.t) / 0.3));
              for (int j = 3; j >= 0; j--) {
                double m = r - j * 11; if (m < 8) continue;
                Action path = () => { l.beginPath(); for (int i = 0; i <= 28; i++) { double b = (i / 14.0 - 1) * w * (1 - j * 0.07), d = m + Sin(i * 1.4 + f.t * 34 + j * 2) * 2.2; l.lineTo(x + Cos(a0 + b) * d, y + Sin(a0 + b) * d); } l.stroke(); };
                l.globalAlpha = a * (1 - j * 0.18); l.strokeStyle = "#5a1030"; l.lineWidth = j != 0 ? 4 : 6; path(); l.strokeStyle = BYNWAVE[j]; l.lineWidth = j != 0 ? 2 : 3; path();
              }
              for (int i = 0; i < 9; i++) { double b = a0 + ((i + 0.5) / 4.5 - 1) * w * 0.9, d = r * (0.45 + 0.5 * hash(i, f.n + 3)) + 6; spr("bynnote", (i + f.n) % 6, x + Cos(b) * d, y + Sin(b) * d - Abs(Sin(f.t * 9 + i)) * 5, i % 2 == 1, false, a); }
              l.globalAlpha = 1; l.lineWidth = 1;
            } else if (f.type == "bynword") {   // a letter flies from the book to one who listens
              double u = Min(1, q * 1.25), k = u * u * (3 - 2 * u), px = x + f.tx * PPU * k, py = y - 6 + (f.ty * PPU - 2) * k - Sin(k * PI) * 16;
              for (int j = 1; j < 5; j++) { double v = Max(0, k - j * 0.07); l.globalAlpha = (1 - q) * (1 - j / 5.0); l.fillStyle = j % 2 != 0 ? "#8ab4ff" : "#d4ecff"; l.fillRect(Round(x + f.tx * PPU * v), Round(y - 6 + (f.ty * PPU - 2) * v - Sin(v * PI) * 16), 2, 2); }
              l.globalAlpha = 1; spr("bynword", f.k, px, py, false, false, u < 1 ? 1 : (1 - q) * 5);
            } else if (f.type == "byntale") {   // a moon rises over him
              double u = Min(1, q * 3), a = Min(1, (1 - q) * 3), mx = Round(x) - 5, my = Round(y - 30 - u * 8);
              l.globalAlpha = a; l.globalCompositeOperation = "lighter"; glow(mx + 5, my + 6, 18, "rgba(150,190,255,A)", 0.7 * a); l.globalCompositeOperation = "source-over";
              pxEllipse(l, mx + 5, my + 6, 7, 7, "#1c1c5a"); pxEllipse(l, mx + 5, my + 6, 6, 6, "#e8f2ff"); pxEllipse(l, mx + 8, my + 4, 5, 5, "#1c1c5a"); l.globalAlpha = 1;
            } else if (f.type == "bynhit") {   // struck by the chain
              double m = Round(9 * (1 - q)), u = Round(x + f.nx * 6 * e), v = Round(y + f.ny * 6 * e);
              l.fillStyle = "#5a2a0c"; l.fillRect(u - m - 1, v - 1, m * 2 + 3, 3); l.fillRect(u - 1, v - m - 1, 3, m * 2 + 3); l.fillStyle = "#ffe27a"; l.fillRect(u - m, v, m * 2 + 1, 1); l.fillRect(u, v - m, 1, m * 2 + 1); l.fillStyle = "#ffffff"; l.fillRect(u - 1, v - 1, 3, 3);
              l.globalAlpha = 1 - q; for (int i = 0; i < 5; i++) { double b = Atan2(f.ny, f.nx) + (hash(i, f.k) - 0.5) * 2, d = 18 * e * (0.5 + 0.5 * hash(i, f.k + 4)); l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#fff6c0"; l.fillRect(Round(x + Cos(b) * d), Round(y + Sin(b) * d + q * q * 6), 2, 2); } l.globalAlpha = 1;
            } else if (f.type == "bynshot") {   // a shot turned into a note, a letter or a spark of gold
              double d = Or(Hypot(f.tx, f.ty), 1), a = Min(1, (1 - q) * 2), m = Round(8 * (1 - q * 2.5));
              if (m > 0) { l.fillStyle = "#ffffff"; l.fillRect(Round(x) - m, Round(y), m * 2 + 1, 1); l.fillRect(Round(x), Round(y) - m, 1, m * 2 + 1); }
              if (f.n == 2) shotBits(f, X, Y); else spr(T(f.n) ? "bynword" : "bynnote", T(f.n) ? (long)Floor(f.x) & 3 : 3 + ((long)Floor(f.x) & 1), x + f.tx / d * 16 * e, y + (T(f.n) ? 10 * q * q : f.ty / d * 16 * e - 14 * e), false, false, a);
            } else if (f.type == "bynoff") {   // the chain comes apart, its links drop
              double r = f.r * PPU; for (int i = 0; i < 24; i++) { double b = i / 24.0 * PI * 2 + 0.7, d = r + 12 * e * hash(i, 5); l.globalAlpha = 1 - q; spr("bynlink", (i * 3 + Floor(q * 6)) % 16, x + Cos(b) * d, y + Sin(b) * d + q * q * 16 - Sin(q * PI) * 6, false, false, 1 - q); } l.globalAlpha = 1;
            }
          }
        }
    }
}
