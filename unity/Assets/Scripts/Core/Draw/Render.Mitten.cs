// render.js: Рукавичка (C357): mitFill, mitRhomb, mitGround, drawMitten, mitHand, mitFx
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
        static double mitFill(Game s, MitRun M) => M.n / (CONFIG.hero.mitten.room + CONFIG.hero.mitten.roomPer * (Max(1, s.stats.mitten) - 1));
        static void mitRhomb(double x, double y, int r, string c0, string c1)
        {
          x = Round(x); y = Round(y);
          for (int i = -r - 1; i <= r + 1; i++) { double m = r + 1 - Abs(i); l.fillStyle = "#3a0818"; l.fillRect(x - m, y + i, m * 2 + 1, 1); }
          for (int i = -r; i <= r; i++) { double m = r - Abs(i); l.fillStyle = c0; l.fillRect(x - m, y + i, m * 2 + 1, 1); }
          l.fillStyle = c1; l.fillRect(x, y, 1, 1);
        }
        // the warm ring on the ground while it calls them, the gold one, closing in, while it waits for him
        static void mitGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.mitten; var K = CONFIG.hero.mitten; if (M.st != "open" && M.st != "full") return;
          double x = X(M.x), y = Y(M.y) + 8; bool full = M.st == "full";
          if (!full) {   // warmth spreads over the ground
            double R = K.call * s.stats.area * PPU, q = s.t * 0.5 % 1;
            l.globalCompositeOperation = "lighter"; glow(x + M.dir * 20, y, 46, "rgba(255,150,70,A)", 0.3 + 0.06 * Sin(s.t * 5)); l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 2; j++) { double k = (q + j / 2.0) % 1, r = R * (1 - k); l.globalAlpha = 0.6 * Sin(k * PI); l.fillStyle = "#ffb46a"; for (int i = 0; i < 40; i++) { double a = i / 40.0 * PI * 2 + j * 0.08; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.62), 2, 1); } }
            l.globalAlpha = 1; return;
          }
          double p = Min(1, M.t / K.wait), rr = 30 + (1 - p) * 16; bool hot = p > 0.65 && Floor(s.t * 9) % 2 == 0;
          for (int i = 0; i < 44; i++) { if (i / 44.0 < p) continue; double a = -PI / 2 + i / 44.0 * PI * 2, u = Round(x + Cos(a) * rr), v = Round(y - 2 + Sin(a) * rr * 0.62); l.fillStyle = "#2a0a18"; l.fillRect(u - 1, v - 1, 4, 4); l.fillStyle = hot ? "#ff5a5a" : i % 4 != 0 ? "#ffd65a" : "#ffffff"; l.fillRect(u, v, 2, 2); }
        }
        static readonly string[] MITEYES = { "#ffe07a", "#b8ff9a", "#ffb0a0" };
        // the mitten there, those crawling in, the eyes of those inside
        static void drawMitten(Game s, MitRun M, Func<double, double> X, Func<double, double> Y)
        {
          var K = CONFIG.hero.mitten; double x = Round(X(M.x)), y = Round(Y(M.y) + 9);
          if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
          if (M.st == "toss") {
            double k = Min(1, M.t / K.air), up = 30 * 4 * k * (1 - k);
            pxEllipse(l, x, y, 6, 2.5, "rgba(24,4,12,0.4)");
            spr("mithand", (k > 0.6 ? 16 : 0) + ((int)Floor(M.t * 46) & 15), x, y - 8 - up, M.dir > 0);
            return;
          }
          double q = Min(1, mitFill(s, M)), I = Min(5, Round(q * 5)); int n = M.@in.Count; bool full = M.st == "full", late = full && M.t > K.wait - 1.2;
          double pop = !full && M.t < 0.18 ? Sin(M.t / 0.18 * PI) * 5 : 0, hop = full ? Abs(Sin(M.t * (late ? 15 : 8))) * (late ? 6 : 4) : 0, sh = full ? Round(Sin(M.t * (late ? 47 : 23)) * (late ? 2 : 1)) : 0;
          double fr = I * 4 + (n > 0 ? (int)Floor(s.t * (full ? 11 : 6) + 0.5 * Sin(s.t * 3)) & 3 : 0); var S = SP["mitten"][(int)fr]; double cy = Round(y - S.h / 2.0 + 3 - hop - pop); bool side = M.dir > 0;
          pxEllipse(l, x, y, S.w * 0.46, S.w * 0.15, "rgba(24,4,12,0.45)");
          spr("mitten", fr, x + sh, cy, side, late && Floor(M.t * 12) % 3 == 0);
          double mx = x + sh + M.dir * (S.w / 2.0 - 4 - I * 0.8), my = cy + 1 + I * 0.4;   // the dark of the cuff
          double eyes = Min(3, n), gap = Max(4, Round(S.h * 0.17));
          for (int j = 0; j < eyes; j++) { if (Floor(s.t * 3 + j * 1.7) % 7 == 0) continue; double ex = Round(mx - 1 + (j % 2 != 0 ? -M.dir : 0)), ey = Round(my + (j - (eyes - 1) / 2) * gap); l.fillStyle = MITEYES[j]; l.fillRect(ex, ey, 1, 2); l.fillRect(ex + M.dir * 3 - (M.dir < 0 ? -1 : 1), ey, 1, 2); }
          if (!full) foreach (var e in s.enemies) {   // on their way in, smaller and smaller
            var L = e.lasso; if (L == null || L.ph != "mit" || e.dead || L.t >= K.into) continue;
            var es = SP[ENEMIES[e.type].sprite][0]; double k = L.t / K.into, z = 1 - 0.55 * k; var im = M.dir > 0 ? es.f : es.n;
            l.drawImage(im, Round(X(e.x) - es.w * z / 2), Round(Y(e.y) - es.h * z / 2 - 3 * k), Round(es.w * z), Round(es.h * z));
          }
          if (n > 0) for (int j = 0; j < 4; j++) { double k = (s.t * 0.8 + j / 4.0) % 1; l.globalAlpha = 0.5 * (1 - k); pxEllipse(l, mx + M.dir * (3 + 5 * k) + Sin(s.t * 3 + j * 2) * 2, cy - S.h * 0.3 - k * 16, 1.5 + 2.5 * k, 1.2 + 2 * k, "#fff0e0"); }   // steam
          l.globalAlpha = 1;
          if (full) { l.globalCompositeOperation = "lighter"; glow(x, cy, S.w * 0.75, late ? "rgba(255,90,70,A)" : "rgba(255,190,90,A)", 0.25 + 0.15 * Sin(M.t * 12)); l.globalCompositeOperation = "source-over"; }
        }
        // on his hand: small on a string at his side when it is ready, warm and big with a rhomb over it for each blow it can still ward off
        static void mitHand(Game s, double sx, double sy)
        {
          var h = s.hero; var M = s.mitten; double dir = h.facing < 0 ? -1 : 1, step = h.moving ? Sin(s.t * 14) : 0;
          if (s.mitPads > 0 && s.mitWarm > 0) {
            if (s.mitWarm < 1 && Floor(s.t * 10) % 2 != 0) return;
            bool slap = false; foreach (var f in s.fx) if (f.type == "mitward") slap = true;
            l.globalCompositeOperation = "lighter"; glow(sx + dir * 12, sy, 22, "rgba(255,140,80,A)", 0.4 + 0.1 * Sin(s.t * 7)); l.globalCompositeOperation = "source-over";
            if (!slap) spr("mithand", M != null && M.st == "fling" ? 16 + ((int)Floor(s.t * 30) & 15) : 28, sx + dir * 13, sy + 1 + step, dir < 0);
            for (int i = 0; i < s.mitPads; i++) mitRhomb(sx + (i - (s.mitPads - 1) / 2) * 8, sy - 23 + Round(Sin(s.t * 4 + i) * 1), 2, i % 2 != 0 ? "#ffffff" : "#ffd65a", "#c92a40");
            return;
          }
          if (M != null || s.mitT > 0) return;
          double w = Sin(s.t * 3) * 1.5 + step * 2, x = sx - dir * 9;   // on its string, as children wear them
          l.fillStyle = "#3a0818"; for (int i = 0; i <= 6; i++) l.fillRect(Round(sx - dir * 5 + (x + w * 0.6 - sx + dir * 5) * i / 6), Round(sy - 1 + i), 1, 1);
          spr("mithand", 4, x + w, sy + 10, dir > 0);
        }
        // arrows caught in the wool, putting it on, a slap, the seams giving way
        static void mitFx(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "mitshot") {   // it turns aside and buries itself in the wool
              double u = X(f.tx), v = Y(f.ty) - 4;
              for (int j = 0; j < 6; j++) { double k = Max(0, q - j * 0.07), px = x + (u - x) * k * k, py = y + (v - y) * k * k - Sin(k * PI) * 8, z = j < 2 ? 3 : 2; l.globalAlpha = 1 - j * 0.15; l.fillStyle = j != 0 ? "#ffb46a" : "#ffffff"; l.fillRect(Round(px) - 1, Round(py) - 1, z, z); }
            } else if (f.type == "mitput") {   // warm: a gold ring, steam, flakes of wool
              l.globalAlpha = 1 - q; l.globalCompositeOperation = "lighter"; glow(x, y, 30 * (1 - q) + 12, "rgba(255,160,80,A)", 0.6); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 26; i++) { double a = i / 26.0 * PI * 2, r = 8 + 34 * e; l.fillStyle = i % 3 != 0 ? "#ffd65a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r), Round(y + 6 + Sin(a) * r * 0.62), 3, 2); }
              for (int i = 0; i < 9; i++) { double a = i * 0.7 + 0.2, r = 6 + 20 * e; pxEllipse(l, x + Cos(a) * r, y - e * 16 + Sin(a) * r * 0.5, 2 + 3 * e, 1.6 + 2.4 * e, "#fff0e0"); }
            } else if (f.type == "mitward") {   // the palm goes out to meet the blow
              double a = Atan2(f.ny, f.nx), d = 12 + 9 * Sin(Min(1, q * 1.6) * PI / 2);
              l.globalAlpha = 1 - q * q;
              for (int i = -9; i <= 9; i++) { double b = a + i * 0.11, r = d + 12 + 8 * e - Abs(i) * 0.5; l.fillStyle = Abs(i) < 4 ? "#ffffff" : Abs(i) < 7 ? "#ffd65a" : "#ee5a5c"; l.fillRect(Round(x + Cos(b) * r) - 1, Round(y + Sin(b) * r) - 1, 3, 3); }
              for (int i = 0; i < 7; i++) { double b = a + (i - 3) * 0.3, r = d + 12 + 18 * e; mitRhomb(x + Cos(b) * r, y + Sin(b) * r, 1, i % 2 != 0 ? "#ffd65a" : "#ffffff", "#ffffff"); }
              spr("mithand", 16 + (((int)Round(a / (PI / 8)) + 16) & 15), x + Cos(a) * d, y + Sin(a) * d, false, q < 0.2);
            } else if (f.type == "mitburst") {   // the seams give: scraps of knitting, threads and fluff
              double R = f.r * PPU; l.globalAlpha = 1 - q; l.globalCompositeOperation = "lighter"; glow(x, y, R * 0.55 * (1 - q) + 8, "rgba(255,150,90,A)", 0.75); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 36; i++) { double a = i / 36.0 * PI * 2, r = R * e; l.fillStyle = i % 2 != 0 ? "#ee5a5c" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r), Round(y + 6 + Sin(a) * r * 0.62), 3, 2); }
              for (int i = 0; i < 22; i++) {
                double a = hash(i, 3) * PI * 2, r = R * (0.25 + 0.75 * hash(i, 5)) * e, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.7 - Sin(Min(1, q * 1.3) * PI) * (10 + 16 * hash(i, 7))), z = 3 + Floor(hash(i, 8) * 4);
                if (i % 3 == 2) { pxEllipse(l, u, v, z * 0.6, z * 0.5, "#f1e8e4"); continue; }
                l.fillStyle = "#4a0a1e"; l.fillRect(u - 1, v - 1, z + 2, z + 1); l.fillStyle = i % 2 != 0 ? "#c92a40" : "#ee5a5c"; l.fillRect(u, v, z, z - 1); l.fillStyle = "#ffffff"; l.fillRect(u + (i & 1), v + 1, 2, 1);
                l.fillStyle = "#ee5a5c"; l.fillRect(u + z, v + z - 1, 2, 1); l.fillRect(u + z + 1, v + z, 1, 2);
              }
            }
            l.globalAlpha = 1;
          }
        }
    }
}
