// render.js: Кубарь (C337): kubarRing, kubarSwift, kubarGround, kubarFore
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
        static void kubarRing(double x, double y, double r, double from, double to, double step, string col) {   // dots along a flattened ring
          l.fillStyle = col;
          for (double a = from; a < to; a += step) { double c = Sin(a), d = -Cos(a); l.fillRect(Round(x + c * r) - 1, Round(y + d * r * 0.82), 2, 2); }
        }
        static bool kubarSwift(KubarTop K) => K.vx * K.vx + K.vy * K.vy > KUBAR.slow * KUBAR.slow;
        // its shadow, the scratches it leaves, and round one that spins on the spot a ring: how near the whip reaches, and in it, running out, how long it will spin yet
        static void kubarGround(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var f in s.fx) if (f.type == "kubartrack") {
            double k = 1 - f.t / f.life, x = X(f.x), y = Y(f.y) + 6;
            l.fillStyle = $"rgba(44,26,20,{(0.5 * k).toFixed(3)})"; l.fillRect(Round(x), Round(y), 2, 1); l.fillRect(Round(x + f.tx * 3), Round(y + f.ty * 3), 2, 1);
            if (k > 0.72) { double q = (1 - k) / 0.28; l.fillStyle = $"rgba(236,214,170,{(0.55 * (1 - q)).toFixed(3)})"; for (int m = -1; m <= 1; m += 2) l.fillRect(Round(x - f.ty * m * (3 + q * 5)), Round(y + f.tx * m * (3 + q * 5) - q * 3), 2, 2); }
          }
          foreach (var w in s.weapons) if (w.tops != null) foreach (var K in w.tops) {
            double x = X(K.x), y = Y(K.y) + 6; var ws = weaponStats(w.id, w.level, 0);
            if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue;
            pxEllipse(l, x, y, 9, 3, "rgba(12,6,20,0.42)");
            if (K.st != "spin" || kubarSwift(K)) continue;
            double r = ws.reach * s.stats.area * PPU, left = Max(0, Min(1, K.sp / (ws.spin * s.stats.dur))), up = Min(1, K.zz / 0.2); bool hurry = K.sp < KUBAR.warn;
            if (WEAPONS[w.id].evolved) for (int i = 0; i < 3; i++) {   // his hum draws them in
              double z = (s.t * 0.55 + i / 3.0) % 1, R = ws.lull * s.stats.area * PPU * (1 - z);
              l.globalAlpha = 0.4 * up * Min(1, z * 4) * (1 - z * 0.6); l.strokeStyle = i != 0 ? "#8a9cff" : "#ffe27a"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, R, R * 0.82, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
            }
            l.globalAlpha = 0.5 * up; kubarRing(x, y, r, 0, PI * 2, 0.26, "#fff6dc");
            l.globalAlpha = (hurry && Floor(s.t * 8) % 2 != 0 ? 0.55 : 0.95) * up; kubarRing(x, y, r, 0, PI * 2 * left, 0.13, left > 0.5 ? "#8ef06a" : left > 0.25 ? "#ffd23a" : "#ff5a3a"); l.globalAlpha = 1;
          }
        }
        static void kubarFore(Game s, Func<double, double> X, Func<double, double> Y) {   // the top itself over the crowd, the pips of its lashes in a row, the whip
          foreach (var w in s.weapons) if (w.tops != null) foreach (var K in w.tops) {
            int king = WEAPONS[w.id].evolved ? 1 : 0; double x = X(K.x), y = Y(K.y) + 6;
            if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
            if (K.st == "down") {   // it rolls over and lies there
              double q = Min(1, K.t / KUBAR.down), roll = 1 - Min(1, q * 1.6);
              spr("kubarlie", king * 4 + Floor((1 - roll * roll) * 7) % 4, x + K.dir * (1 - roll * roll) * 7, y - 6, K.dir < 0, false, q > 0.7 ? (1 - q) / 0.3 : 1);
              continue;
            }
            bool swift = kubarSwift(K), full = K.row >= WEAPONS[w.id].@base.most;
            double v = Hypot(K.vx, K.vy), reel = swift ? 0 : Max(0, 1 - K.sp / KUBAR.warn);
            double lean = swift ? Round(K.vx / v * 1.6) : Round(Sin(s.t * 9 + K.id) * reel * 2), f = king * 40 + (lean + 2) * 8, turn = K.dir * Floor(s.t * (swift ? 26 : 16 - reel * 8) + K.id * 3);
            double ox = Cos(s.t * 9 + K.id) * reel * 3, oy = -8 + Sin(s.t * 9 + K.id) * reel;
            if (swift) for (int i = 3; i > 0; i--) spr("kubar", f + ((turn - i) % 8 + 8) % 8, x - K.vx * 0.022 * i, y - 8 - K.vy * 0.022 * i, false, false, 0.52 - i * 0.13);
            if (full || king != 0) { l.globalCompositeOperation = "lighter"; glow(x, y - 8, 20, full ? "rgba(255,150,60,A)" : "rgba(130,150,255,A)", 0.4 + 0.1 * Sin(s.t * 12)); l.globalCompositeOperation = "source-over"; }
            spr("kubar", f + (turn % 8 + 8) % 8, x + ox, y + oy);
            l.fillStyle = "#ffffff";   // the air it stirs
            for (int i = 0; i < 2; i++) { double a = K.dir * s.t * (swift ? 15 : 8) + i * PI; for (int j = 0; j < 6; j++) { l.globalAlpha = (swift ? 0.8 : 0.45) * (1 - j / 6.0); l.fillRect(Round(x + ox + Cos(a - K.dir * j * 0.2) * 12), Round(y - 9 + Sin(a - K.dir * j * 0.2) * 4), 1, 1); } }
            l.globalAlpha = 1;
            if (king != 0 && !swift && K.zz > 0.4) for (int i = 0; i < 2; i++) {   // fast asleep
              double z = (s.t * 0.6 + i / 2.0) % 1, zx = Round(x + 7 + z * 7 + Sin(z * 9) * 1.5), zy = Round(y - 20 - z * 13);
              l.globalAlpha = Min(1, (1 - z) * 2); l.fillStyle = "#141a4a"; l.fillRect(zx - 1, zy - 1, 6, 7); l.fillStyle = "#dfe6ff"; l.fillRect(zx, zy, 4, 1); l.fillRect(zx + 2, zy + 1, 1, 1); l.fillRect(zx + 1, zy + 2, 1, 1); l.fillRect(zx + 1, zy + 3, 1, 1); l.fillRect(zx, zy + 4, 4, 1); l.globalAlpha = 1;
            }
            if (K.row > 0) {   // lashes in a row
              double n = Min(WEAPONS[w.id].@base.most, K.row), bx = Round(x - n * 1.5), by = Round(y - 23);
              l.fillStyle = "rgba(20,10,26,0.8)"; l.fillRect(bx - 1, by - 1, n * 3 + 1, 4);
              for (int i = 0; i < n; i++) { l.fillStyle = full ? (Floor(s.t * 10) + i) % 3 != 0 ? "#ff8a3a" : "#fff2c0" : "#ffd23a"; l.fillRect(bx + i * 3, by, 2, 2); }
            }
          }
          foreach (var f in s.fx) {
            if (f.type == "kubarlash") {   // the whip: it curls out of his hand and cracks at the top
              double q = f.t / f.life, k = Min(1, q / 0.35), x0 = X(s.hero.x), y0 = Y(s.hero.y) - 4, x1 = X(f.tx), y1 = Y(f.ty) - 2, dx = x1 - x0, dy = y1 - y0, d = Or(Hypot(dx, dy), 1), bow = f.dir * (14 + d * 0.3) * (1 - k * 0.75);
              l.globalAlpha = q < 0.5 ? 1 : (1 - q) * 2;
              double n = Max(6, Ceil(d * 1.2)), m = Ceil(n * k); var P = new List<(double x, double y)>();
              for (int i = 0; i <= m; i++) { double u = i / n, b = Sin(u * PI) * bow + Sin(u * 9 - q * 16) * 2.5 * u; P.Add((Round(x0 + dx * u - dy / d * b), Round(y0 + dy * u + dx / d * b))); }
              l.fillStyle = "#4a2414"; foreach (var (x, y) in P) l.fillRect(x - 1, y, 3, 2);
              for (int i = 0; i < P.Count; i++) { l.fillStyle = i < n * 0.2 ? "#a8602c" : "#fff0c4"; l.fillRect(P[i].x, P[i].y, i < n * 0.6 ? 2 : 1, 1); }
              if (q > 0.25 && q < 0.75) { double z = (q - 0.25) / 0.5, R = 5 + z * 12; l.globalAlpha = 1 - z; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + 0.3; for (int j = 0; j < (i % 2 != 0 ? 3 : 5); j++) { l.fillStyle = j > 2 ? "#ffffff" : f.n > 5 ? "#ff9a3a" : "#ffe27a"; l.fillRect(Round(x1 + Cos(a) * (R - j)), Round(y1 + Sin(a) * (R - j)), 1, 1); } } }
              l.globalAlpha = 1;
            } else if (f.type == "kubarwake") {   // Спящий кубарь wakes
              double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), R = f.r * PPU * e, x = X(f.x), y = Y(f.y) + 2;
              l.globalCompositeOperation = "lighter"; glow(x, y, 16 + R, "rgba(110,130,255,A)", 0.5 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - q; foreach (var (m, c, z) in new (double, string, double)[] { (0, "#ffffff", 2), (-4, "#8a9cff", 2), (-8, "#ffe27a", 1) }) if (R + m > 2) { l.strokeStyle = c; l.lineWidth = z; l.beginPath(); l.ellipse(x, y, R + m, (R + m) * 0.82, 0, 0, PI * 2); l.stroke(); }
              for (int i = 0; i < 16; i++) { double a = i * 2.39996, d = R * (0.5 + 0.5 * hash(i, 11)), sx = Round(x + Cos(a) * d), sy = Round(y + Sin(a) * d * 0.82); l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ffffff"; l.fillRect(sx - 1, sy, 3, 1); l.fillRect(sx, sy - 1, 1, 3); }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
