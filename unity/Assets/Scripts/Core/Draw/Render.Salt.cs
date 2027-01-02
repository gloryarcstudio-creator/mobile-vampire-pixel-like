// render.js: Просыпанная соль (C318): saltGround, saltAir, drawPile and its flashes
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
        static readonly int[] PILE_BITS = { 2, 0, 3 };
        // on the ground: where the pinch will fall, the salt that lies there, the shadow of a free-for-all
        static void saltGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.salt; var k = s.salt;
          foreach (var f in s.fx) if (f.type == "saltfall") {
            double q = f.t / f.life, x = X(f.x), y = Y(f.y) + 6, R = f.r * PPU, al = q < 0.6 ? 1 : (1 - q) / 0.4;
            for (int i = 0; i < 46; i++) {
              double a = i * 2.39996, d = Sqrt((i + 0.5) / 46) * R * Min(1, 0.45 + f.t * 5), z = i % 4 != 0 ? 1 : 2, gx = Round(x + Cos(a) * d), gy = Round(y + Sin(a) * d * C.squash);
              l.fillStyle = $"rgba(24,20,44,{(0.5 * al).toFixed(3)})"; l.fillRect(gx, gy + 1, z + 1, 1);
              l.fillStyle = $"rgba({((i + Floor(s.t * 5)) % 9 != 0 ? "236,242,255" : "255,255,255")},{al.toFixed(3)})"; l.fillRect(gx, gy, z, z);
            }
          }
          if (k != null && k.st != "rest") {
            double u = k.st == "up" ? Min(1, k.t / 0.2) : 1, x = X(k.x), y = Y(k.y) + 6, R = C.r * PPU;
            for (int i = 0; i < 30; i++) {
              double a = i / 30.0 * PI * 2 + s.t * 0.7, gx = Round(x + Cos(a) * R), gy = Round(y + Sin(a) * R * C.squash);
              l.fillStyle = $"rgba(20,16,40,{(0.5 * u).toFixed(3)})"; l.fillRect(gx, gy + 1, 2, 1); l.fillStyle = $"rgba(240,246,255,{(0.9 * u).toFixed(3)})"; l.fillRect(gx, gy, 2, 1);
            }
          }
          foreach (var P in s.piles) if (P.st == "mill") for (int w = 0; w < 2; w++) {   // the noise of it: broken rings that run out as far as it is heard
            double z = (P.t / 1.3 + w / 2.0) % 1, R = (P.r + (C.call - P.r) * z) * PPU, m = 72;
            if (P.t < w * 0.65) continue;
            l.fillStyle = $"rgba(255,238,176,{((1 - z) * 0.9).toFixed(3)})";
            for (int i = 0; i < m; i++) if (i % 9 < 5) { double a = i / m * PI * 2 + w * 0.35; l.fillRect(Round(X(P.x) + Cos(a) * R), Round(Y(P.y) + 6 + Sin(a) * R), 2, 1); }
          }
          foreach (var P in s.piles) if (P.st == "mill") { double u = Min(1, P.t / 0.2); pxEllipse(l, X(P.x), Y(P.y) + 7, Round((P.r * PPU + 4) * u), Max(1, Round((P.r * PPU * C.squash + 2) * u)), "rgba(12,8,22,0.42)"); }
        }
        // the pinch in his hand and in the air; those the salt has set at odds
        static void saltAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.salt; var k = s.salt; var h = s.hero;
          if (k.st == "up" || (k.st == "rest" && s.t >= k.at && s.piles.Count == 0)) {   // over his left shoulder; a glint there when he is ready
            double n = Or(Hypot(h.dirX, h.dirY), 1), x = Round(X(h.x) + h.dirY / n * 7), y = Round(Y(h.y) - 9 - h.dirX / n * 4); bool up = k.st == "up"; double q = up ? k.t / C.wind : (s.t % 1.1) / 1.1;
            if (up) { spr("saltpinch", 0, x, y - Round(q * 4)); for (int i = 0; i < 4; i++) { double z = (s.t * 2.4 + i / 4.0) % 1; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#c8d6f4"; l.fillRect(x - 3 + i * 2, y + Round(z * 12), 1, 1); } }
            else if (q < 0.3) { double z = q < 0.1 || q > 0.2 ? 1 : 2; l.fillStyle = "#ffffff"; l.fillRect(x - z, y, z * 2 + 1, 1); l.fillRect(x, y - z, 1, z * 2 + 1); }
          } else if (k.st == "fly") {
            (double, double) at(double u) => (X(k.x0 + (k.x - k.x0) * u), Y(k.y0 + (k.y - k.y0) * u) - 8 + 12 * u - Sin(PI * u) * 26);
            double q = Min(1, k.t / C.fly);
            for (int i = 9; i >= 1; i--) { var (gx, gy) = at(Max(0, q - i * 0.05)); l.fillStyle = i < 4 ? "#ffffff" : i < 7 ? "#c8d6f4" : "#8fa0c8"; l.fillRect(Round(gx + (hash(i, 3) - 0.5) * i), Round(gy + (hash(i, 5) - 0.5) * i + i * 0.4), i < 5 ? 2 : 1, i < 5 ? 2 : 1); }
            var (x, y) = at(q); spr("saltpinch", 0, x, y);
          }
          foreach (var f in s.fx) if (f.type == "saltfall" && f.t < 0.35) {   // it patters down
            double q = f.t / 0.35;
            for (int i = 0; i < 26; i++) { double a = i * 2.39996, d = Sqrt((i + 0.5) / 26) * f.r * PPU * (0.5 + q * 0.5), z = Max(0, Sin(PI * Min(1, q * 0.9 + 0.1)) * (6 + hash(i, 9) * 10)); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#c8d6f4"; l.fillRect(Round(X(f.x) + Cos(a) * d), Round(Y(f.y) + 6 + Sin(a) * d * C.squash - z), i % 4 != 0 ? 1 : 2, i % 4 != 0 ? 1 : 2); }
          }
          foreach (var P in s.piles) {
            if (P.st != "spat") {
              if (P.n >= 8) digits(X(P.x), Y(P.y) - P.r * PPU - 16, "×" + JsNum.ToString(P.n), s.t - s.pileSnd < 0.1 ? "#ffffff" : P.n >= C.huge ? "#ff9a3c" : "#ffd54a", P.n >= C.huge ? 2 : 1);   // how many
              continue;
            }
            double q = Min(1, P.t / 0.12);
            foreach (var e in s.enemies) {   // a red vein over each head, and a look that sparks
              if (e.pile != P.id || e.dead) continue;
              var sp = SP[T(e.spr) ? e.spr : ENEMIES[e.type].sprite];
              double x = Round(X(e.x)), y = Round(Y(e.y) - (sp != null ? sp[0].h : 12) / 2.0 - 6 * q);
              spr("pilebit", 6, x, y - (Floor(s.t * 14 + e.id) % 2));
              double cx = X(P.x), cy = Y(P.y), ey = Y(e.y) - 3;
              for (int i = 2; i < 9; i++) { double u = i / 10.0, w = (hash(i + e.id, Floor(s.t * 24)) - 0.5) * 7; l.fillStyle = i % 2 != 0 ? "#fff6b8" : "#ffb42a"; l.fillRect(Round(x + (cx - x) * u + w * 0.5), Round(ey + (cy - ey) * u + w), 2, 1); }
            }
          }
        }
        // the free-for-all itself: whoever shows of them tumbling, dust before and behind, fists and boots out of it, a burst at each blow
        static void drawPile(Game s, Pile P, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.salt; bool ice = s.freezeT > 0; double T = P.t, R = P.r * PPU, x = X(P.x), y = Y(P.y), up = Min(1, T / 0.18), hop = Round(Abs(Sin(T * 10)) * 3);
          if (x < -70 || y < -70 || x > W + 70 || y > H + 70) return;
          int np = 8 + (int)Floor(R / 5);
          void puffs(bool front) {
            for (int rim = 1; rim >= 0; rim--) {   // all the rims first: one cloud, not a heap of stones
              for (int i = 0; i < np; i++) {
                double a = i / (double)np * PI * 2 + T * 2.1, sn = Sin(a), d = R * (0.72 + 0.14 * Sin(T * 9 + i * 2.3)) * up;
                if ((sn > -0.1) != front) continue;
                spr("pilepuff", rim * 6 + (R > 23 && i % 3 != 0 ? 0 : 2) + i % 2, x + Cos(a) * d, y + sn * d * C.squash + (front ? 3 : -5) - hop * 0.5);
              }
              if (front) for (int i = 0; i < 2; i++) spr("pilepuff", rim * 6 + (R > 23 ? 0 : 2), x + (i != 0 ? 3 : -3), y + 2 + i * 6 - hop);
              if (front) for (int i = 0; i < 5; i++) spr("pilepuff", rim * 6 + 2 + i % 4, x + Cos(T * 4 + i * 1.3) * R * 0.42, y + 2 - hop + Sin(T * 5 + i * 1.3) * R * 0.22);
            }
          }
          puffs(false);
          int n = 0;
          foreach (var e in s.enemies) {
            if (e.pile != P.id || e.dead) continue;
            int i = n++; if (i >= 8 && s.t - e.pileT > 0.3) continue;
            var fl = SP[Js.T(e.spr) ? e.spr : ENEMIES[e.type].sprite]; var fs = fl[i % fl.Count]; bool left = i % 2 == 0; double ang = ice ? i * 0.8 : T * (7 + i % 3) * (left ? -1 : 1) + i * 1.3, lift = 4 + Abs(Sin(T * 8 + i * 1.9)) * (7 + R * 0.16);
            var img = ice ? icy(left ? fs.f : fs.n) : left ? fs.f : fs.n;
            l.save(); l.translate(Round(X(e.x)), Round(Y(e.y) - lift)); l.rotate(Round(ang / PI * 4) * PI / 4); l.drawImage(img, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
          }
          for (int j = 0; j < Min(R > 24 ? 5 : 4, P.n * 2); j++) {   // limbs thrust out all round
            double c = T * 3.4 + j * 0.27, m = Floor(c), q = c - m, a = -PI / 2 + (hash(m * 7 + j, P.id) - 0.5) * 3.9, @out = Sin(PI * q), d = R * 0.62 + @out * 11;
            if (q > 0.85) continue;
            var S = SP["pilebit"][(int)Floor(hash(m + j * 13, P.id + 5) * 6)];
            l.save(); l.translate(Round(x + Cos(a) * d), Round(y - 5 - hop + Sin(a) * d * 0.85)); l.rotate(Round((a + PI / 2) / PI * 4) * PI / 4); l.drawImage(m % 2 != 0 ? S.f : S.n, -7, -7); l.restore();
          }
          puffs(true);
          double b = C.beat - P.beat;
          if (P.hits > 0 && P.n > 1 && b < 0.17 && !ice) for (int j = 0; j < (P.n > 9 ? 2 : 1); j++) spr("pilebam", Floor(b / 0.057), x + (hash(P.hits, j) - 0.5) * R * 1.2, y - 6 - hash(P.hits, j + 7) * R * 0.7);
          for (int i = 0; i < 5; i++) {   // dust kicked up behind as it rolls
            double q = (T * 2 + i / 5.0) % 1, v = Hypot(P.vx, P.vy); if (v < 12) break;
            l.fillStyle = $"rgba(218,200,162,{(0.7 * (1 - q)).toFixed(3)})"; l.fillRect(Round(x - P.vx / v * (R * 0.8 + q * 16) + (hash(i, 3) - 0.5) * R), Round(y + 8 - P.vy / v * (R * 0.6 + q * 12) - q * 6), 3, 2);
          }
        }
        // his boot, and they fly apart
        static void saltFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y);
          if (f.type == "pilekick") {
            for (int i = -2; i <= 2; i++) { double a = Atan2(f.dy, f.dx) + i * 0.42, d0 = 4 + k * 14, d1 = d0 + 7 * (1 - k); l.fillStyle = i % 2 != 0 ? "#ffd54a" : "#ffffff"; for (double d = d0; d < d1; d += 1) l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); }
            return;
          }
          double q = 1 - (1 - k) * (1 - k), R = f.r * PPU; int m = 10 + (int)Min(8, Floor(f.n / 3));
          for (int rim = 6; rim >= 0; rim -= 6) for (int i = 0; i < m; i++) { double a = i / (double)m * PI * 2 + 0.3, d = R * 0.6 + q * (16 + 12 * hash(i, 2)); spr("pilepuff", rim + Min(2, Floor(k * 3.2)) * 2 + i % 2, x + Cos(a) * d, y + Sin(a) * d * 0.7 - q * 7, false, null, 1 - k * k); }
          for (int i = 0; i < 5; i++) { double a = -PI / 2 + (i - 2) * 0.55, d = R * 0.5 + q * 34; spr("pilebit", i % 2 != 0 ? 5 : PILE_BITS[i >> 1], x + Cos(a) * d, y - 6 + Sin(a) * d + k * k * 26, i > 2, null, k > 0.7 ? (1 - k) / 0.3 : 1); }
          if (f.n >= 8) { bool big = f.n >= CONFIG.omen.salt.huge; double z = Round(Min(1, k * 4) * 8); l.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; digits(x, y - R - 18 - z, "×" + JsNum.ToString(f.n), f.t < 0.08 ? "#ffffff" : big ? "#ff9a3c" : "#ffd54a", big ? 3 : 2); l.globalAlpha = 1; }
        }
    }
}
