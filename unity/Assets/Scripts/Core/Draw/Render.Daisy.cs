// render.js: Любит, не любит (C408): dsyHeartX, dsyHeartY, dsyHeartLine, dsyReach, dsyGround, dsyFlower, dsyAir, dsyBits, dsyFx, fxPop
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public static partial class Render
    {
        // `dsyGround`: how far the word that is up now will reach, and the heart he draws them into; `dsyFlower`: the daisy in his hand, its petals and its face; `dsyAir`, over the night: hearts over the smitten, the spit, the flower, its
        // word, the ring that closes round him as he stands; `dsyFx`
        static readonly string[] DSY_INK = { "#ff8aa8", "#ff8a2e", "#7cc4ff", "#ff5a7c", "#ff6a8a", "#ff5a2e" }, DSY_HEARTS = { "#ff5a7c", "#ffb0c0", "#ffffff" }, DSY_WET = { "#c4ecff", "#ffffff", "#6ab8f4" }, DSY_DROPS = { "#c4ecff", "#ffffff", "#4a98e0" }, DSY_HELL = { "#ff5a2e", "#2a1030", "#ffb03a" }, DSY_CRUMB = { "#ff8a2e", "#4e3058", "#ffd06a" };
        static double dsyHeartX(double a) { double u = Sin(a); return u * u * u * 0.98; }
        static double dsyHeartY(double a) => -(13 * Cos(a) - 5 * Cos(2 * a) - 2 * Cos(3 * a) - Cos(4 * a)) / 15;
        static void dsyHeartLine(double x, double y, double R, string c, int w) {   // a heart R high and wide, in dots
          double n = 50 + Round(R * 1.7); l.fillStyle = c; for (int i = 0; i < n; i++) { double a = i / n * PI * 2; l.fillRect(Round(x + dsyHeartX(a) * R) - (w >> 1), Round(y + dsyHeartY(a) * R) - (w >> 1), w, w); }
        }
        static double dsyReach(int w) { var C = CONFIG.omen.daisy; return w == 0 ? C.love.r : w == 1 ? C.hate.r : w == 4 ? C.hug.r : 0; }
        static void dsyGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.daisy; var h = s.hero; var C = CONFIG.omen.daisy; double x = X(h.x), y = Y(h.y); if (h.hp <= 0) return;
          if (k.st == "hug") {
            double q = Min(1, k.t / C.hug.t), R = (C.hug.r * (1 - q * q) + C.hug.at * q * q) * PPU * 0.94; l.globalAlpha = 0.16; l.fillStyle = "#ff4a68"; l.beginPath(); l.moveTo(x, y + dsyHeartY(0) * R); for (int i = 1; i < 48; i++) l.lineTo(x + dsyHeartX(i * 0.1309) * R, y + dsyHeartY(i * 0.1309) * R); l.closePath(); l.fill();
            for (int i = 0; i < 20; i++) { double a = i * 0.314 + 0.1, u = (s.t * 2.6 + i * 0.37) % 1, d = R * (1.05 - u * 0.7); l.globalAlpha = 0.7 * Min(1, u * 3) * (1 - u); l.fillStyle = i % 2 != 0 ? "#ffb0c0" : "#ffffff"; for (int j = 0; j < 3; j++) l.fillRect(Round(x + Cos(a) * (d + j * 5)), Round(y + Sin(a) * (d + j * 5)), 2, 2); } l.globalAlpha = 1; return;
          }
          if (k.st != "pick" && k.st != "last" || k.n < 1) return;
          int w = (int)(k.n - 1) % 6; double r = dsyReach(w) * PPU, q0 = Min(1, k.still / C.hold); if (r == 0) return;
          l.fillStyle = DSY_INK[w]; const int n = 44; for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + s.t * 0.25; l.globalAlpha = 0.34 + 0.4 * q0; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r) - 1, i % 2 != 0 ? 2 : 3, 2); } l.globalAlpha = 1;
        }
        static double dsyTurn(int i, double N) => (Round((i / N - 0.25) * 24) % 24 + 24) % 24;
        static void dsyFlower(Game s, Daisy k, double x, double y, double n, int face, double sh) {   // `n` petals are off, of k.N; `sh` shivers
          spr("dsystem", 0, x + 1, y + 17, false, false); double g = Sin(s.t * 31) * sh;
          for (int i = (int)n; i < k.N; i++) spr("dsypetal", dsyTurn(i, k.N), x + (i == n ? g : 0), y, false, false);
          spr("dsyeye", face * 2 + Floor(s.t * 4) % 2, x, y, false, false);
        }
        static void dsyAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.daisy; var h = s.hero; var C = CONFIG.omen.daisy; double hx = X(h.x), hy = Y(h.y) - heroUp(s);
          foreach (var e in s.enemies) {   // the smitten
            if (e.dead || !(e.lovT > s.t)) continue; var name = Or(e.spr, ENEMIES[e.type].sprite); double x = X(e.x), y = Y(e.y) - SP[name][0].h * (e.elite ? eliteScale(name) : 1) * 0.5 - 5, t = s.t * 1.1 + e.id * 0.37; int f = Sin(s.t * 7 + e.id) > 0 ? 1 : 0;
            spr("dsyheart", f, x, y + Round(Sin(s.t * 7 + e.id)), false, false); for (int i = 0; i < 2; i++) { double q = (t + i * 0.5) % 1; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = DSY_HEARTS[i]; double a = Round(x + Sin(q * 6 + i * 3) * 6), b = Round(y - 4 - q * 15); l.fillRect(a - 2, b, 2, 2); l.fillRect(a + 1, b, 2, 2); l.fillRect(a - 2, b + 1, 5, 2); l.fillRect(a - 1, b + 3, 3, 1); l.fillRect(a, b + 4, 1, 1); } l.globalAlpha = 1;
          }
          foreach (var o in k.S) {
            double x = X(o.x), y = Y(o.y) - 6, a = Atan2(o.uy, o.ux); for (int i = 1; i < 6; i++) { l.globalAlpha = 0.7 - i * 0.12; l.fillStyle = i % 2 != 0 ? "#c4ecff" : "#6ab8f4"; l.fillRect(Round(x - o.ux * i * 7 + Sin(i * 3 + o.go) * 2) - 1, Round(y - o.uy * i * 7) - 1, i > 3 ? 2 : 3, i > 3 ? 2 : 3); }
            l.globalAlpha = 1; spr("dsydrop", (Round(a / PI * 8) % 16 + 16) % 16, x, y, false, false);
          }
          if (h.hp <= 0) return;
          if (k.st == "hug") {
            double q = Min(1, k.t / C.hug.t), R = (C.hug.r * (1 - q * q) + C.hug.at * q * q) * PPU * 0.94; dsyHeartLine(hx, hy, R, "#6a0420", 5); dsyHeartLine(hx, hy, R, "#ff4a68", 3);
            dsyFlower(s, k, hx + 12, hy - 20, k.n, 5, 0); return;
          }
          double side = h.dirX < -0.05 ? -1 : 1, fx = hx + 14 * side, fy = hy - 20;
          if (k.st == "rest") { double u = s.t - k.wt; if (u < 0.8 && k.w >= 0) { double d = Max(0, u - 0.45) * 2.9; l.globalAlpha = Min(1, (0.8 - u) * 5); dsyFlower(s, k, fx, fy + d * d * 22, k.n, (int)k.w + 1, 0); l.globalAlpha = 1; } return; }
          if (k.st == "grow") {
            double q = Min(1, k.t / C.grow), m = Floor(Max(0, q - 0.35) / 0.65 * k.N + 0.5), up = Round((1 - Min(1, q / 0.35)) * 16);
            spr("dsystem", 0, fx + 1, fy + 17 + up, false, false); for (int i = 0; i < m; i++) spr("dsypetal", dsyTurn(i, k.N), fx, fy, false, false); if (q > 0.25) spr("dsyeye", 0, fx, fy + up, false, false); return;
          }
          int w = k.n > 0 ? (int)(k.n - 1) % 6 : -1; double st = k.n > 0 ? Min(1, k.still / C.hold) : 0, sh = k.st == "last" ? 2 : Min(1, k.go / C.way) * 1.4;
          if (st > 0) { for (int i = 0; i < 26; i++) { if (i / 26.0 > st) break; double a = -PI / 2 + i / 26.0 * PI * 2; for (int o = 1; o >= 0; o--) { l.fillStyle = o > 0 ? "#1a0a20" : DSY_INK[w]; l.fillRect(Round(hx + Cos(a) * 24) - 1 - o, Round(hy + 2 + Sin(a) * 20) - 1 - o, 3 + o * 2, 3 + o * 2); } } }
          dsyFlower(s, k, fx, fy, k.n, w + 1, sh);
          if (w >= 0) { var im = SP["dsyword"][w]; double j = k.st == "last" ? Round(Sin(s.t * 40)) : 0; l.drawImage(im.n, Round(fx - im.w / 2.0) + j, Max(im.h + 2, Round(fy - 18 - 2 * st)) - im.h); }
        }
        static void dsyBits(double x, double y, double q, int n, double R, string[] L, double g, int z) {   // `n` crumbs of the colours L, out to R, falling by g
          double e = 1 - (1 - q) * (1 - q); for (int i = 0; i < n; i++) { double a = i * 2.399, d = R * e * (0.45 + 0.55 * hash(i, n)); int w = i % 3 != 0 ? z : z + 1; l.globalAlpha = Min(1, (1 - q) * 2.2); l.fillStyle = L[i % L.Length]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 + g * q * q), w, w); } l.globalAlpha = 1;
        }
        static void dsyFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y); var C = CONFIG.omen.daisy;
          if (f.type == "dsypetal") {   // it flutters down
            double a = (f.k / 12 - 0.25) * PI * 2, px = x + 14 + Cos(a) * (10 + 12 * e) + Sin(q * 11) * 6, py = y - 20 + Sin(a) * (10 + 8 * e) - 6 * Sin(q * PI) + 30 * q * q; l.globalAlpha = Min(1, (1 - q) * 3); spr("dsyleaf", Floor(q * 14) % 4, px, py, false, false);
          } else if (f.type == "dsyword") {
            int w = (int)f.k; double r = dsyReach(w) * PPU;
            if (w != 4 && r > 0) for (int p = 0; p < 2; p++) { double o = p > 0 ? 5 : 0, z = p > 0 ? 5 : 2; l.globalAlpha = (1 - q) * 0.9; l.strokeStyle = p > 0 ? DSY_INK[w] : "#ffffff"; l.lineWidth = Max(1, z * (1 - q)); l.beginPath(); l.ellipse(x, y, Max(1, r * e - o), Max(1, r * e - o), 0, 0, PI * 2); l.stroke(); }
            if (w == 0 || w == 3) for (int i = 0; i < 12; i++) { double a = i * 0.5236 + 0.2, d = (w != 0 ? 44 : r) * e * (i % 2 != 0 ? 1 : 0.7); l.globalAlpha = Min(1, (1 - q) * 2.4); spr("dsyheart", i % 2, x + Cos(a) * d, y + Sin(a) * d * 0.9 - 10 * Sin(q * PI), false, false); }
            if (w == 1) for (int i = 0; i < 14; i++) { double a = i * 0.4488, d = r * (0.25 + e * 0.75); l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffd08a" : "#ff5a1e"; for (int j = 0; j < 5; j++) l.fillRect(Round(x + Cos(a) * (d - j * 4) + (j % 2 != 0 ? 3 : -3) * Sin(a)), Round(y + Sin(a) * (d - j * 4) + (j % 2 != 0 ? -3 : 3) * Cos(a)), 3, 3); }
            if (w == 2) dsyBits(x, y - 8, q, 12, 26, DSY_WET, 10, 2);
            if (w == 3) { l.globalAlpha = Min(1, (1 - q) * 3); spr("dsylips", q < 0.12 || q > 0.3 && q < 0.42 ? 1 : 0, x, y - 4 - 16 * e, false, false); for (int i = 0; i < 6; i++) { double u = (q * 1.4 + i / 6.0) % 1; l.globalAlpha = (1 - q) * (1 - u); l.fillStyle = "#8af0a0"; double px = Round(x - 14 + i * 5.6), py = Round(y + 12 - u * 34); l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5); } }
            if (w == 5) dsyBits(x, y - 20, q, 16, 30, DSY_HELL, -14, 2);
            var im = SP["dsyword"][w]; double up = Round(fxPop(q) * 14); l.globalAlpha = Min(1, (1 - q) * 4); l.drawImage(im.n, Round(x - im.w / 2.0), Max(im.h + 2, Round(y - 42 - up)) - im.h);
          } else if (f.type == "dsysplash") {
            dsyBits(x, y - 5, q, 9, 15, DSY_DROPS, 8, 2); l.globalAlpha = 1 - q; l.strokeStyle = "#e4f8ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 4, 4 + 10 * e, 2 + 5 * e, 0, 0, PI * 2); l.stroke();
          } else if (f.type == "dsypaw") {   // up, grab, down
            double t = f.t - C.devil.wait, j = t < 0 && t > -0.24 ? Round(Sin(f.t * 60)) : 0; int n = t < -0.24 ? 0 : t < 0 ? 1 : t < 0.14 ? 2 : t < 0.36 ? 3 : 4; glow(x, y + 4, 26, "rgba(255,110,40,A)", 0.5 * Min(1, (1 - q) * 4)); spr("dsypaw", n, x + j, y - 10, f.k % 2 == 1, false);
            if (t > 0) dsyBits(x, y + 2, Min(1, t / 0.65), 12, 24, DSY_CRUMB, -12, 2);
          } else if (f.type == "dsyhug") {   // and let go
            double R = f.r * PPU * (0.5 + 0.9 * e); l.globalAlpha = 1 - q; dsyHeartLine(x, y, R, "#ffb0c0", 3); for (int i = 0; i < 10; i++) { double a = i * 0.628, d = R * 1.05; l.globalAlpha = Min(1, (1 - q) * 2); spr("dsyheart", i % 2, x + Cos(a) * d, y + Sin(a) * d, false, false); }
          }
          l.globalAlpha = 1;
        }
        static double fxPop(double q) => q < 0.15 ? q / 0.15 : 1;
    }
}
