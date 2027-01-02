// render.js: испытание «Чёт и нечет» (C323): oddEach, oddGround, oddFlames, drawOddFire, oddLights, oddOver, oddHitFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Испытание «Чёт и нечет». The board is inlaid in the ground, a sun on one tile, a moon on the next, faint till the dice are thrown;
        // lit tiles glow and fill from the middle, then fire stands on them and leaves soot. `oddEach` goes over the tiles on the screen
        // with the corner of each (in pixels) and its kind; `since`: the time since that kind last burned
        static readonly string[] ODD_RGB = { "255,206,96", "160,204,255" };
        static void oddEach(Func<double, double> X, Func<double, double> Y, Action<double, double, int, int, int> draw) {
          double ox = X(0), oy = Y(0), w = CONFIG.odd.cell[0] * PPU, h = CONFIG.odd.cell[1] * PPU;
          for (int j = (int)Floor(-oy / h) - 1; oy + j * h < H + 40; j++) for (int i = (int)Floor(-ox / w); ox + i * w < W; i++) draw(Round(ox + i * w), Round(oy + j * h), (i + j) & 1, i, j);
        }
        static double oddSince(Game s, int k) => s.t - (k != 0 ? s.oddMoon : s.oddSun);
        static void oddGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.odd; var w = s.odd; double come = Min(1, (s.t - C.first + 3) / 2.5), late = w != null && w.st == "warn" ? w.t / w.warn : 0;
          if (come <= 0) return;
          var Ti = SP["oddtile"];
          oddEach(X, Y, (x, y, k, i, j) => {
            double soot = oddSince(s, k); bool lit = w != null && w.st != "roll" && w.k == k;
            if (soot < 4) { l.globalAlpha = 0.6 * (1 - soot / 4); l.drawImage(Ti[6 + k].n, x, y); }
            if (!lit) {   // at rest; flickering by turns while the dice tumble; the moons of a double glow a little: they are next
              l.globalAlpha = come * (w != null && w.st == "roll" ? (Floor(w.t * 11) % 2 == k ? 0.75 : 0.25) : w != null && w.more ? 0.45 + 0.25 * Sin(s.t * 12) : w != null ? 0.24 : 0.34);
              l.drawImage(Ti[k].n, x, y);
              return;
            }
            if (w.st == "burn") { l.globalAlpha = 1 - 0.6 * w.t / C.burn; l.drawImage(Ti[4 + k].n, x, y); l.globalAlpha = 1; l.drawImage(Ti[2 + k].n, x, y); return; }
            double beat = late * 3 % 1, a = 0.2 + 0.28 * late + 0.2 * (1 - beat), gw = Round(82 * late / 2) * 2, gh = Round(66 * late / 2) * 2;
            l.globalAlpha = a; l.drawImage(Ti[4 + k].n, x, y);
            l.globalAlpha = 1; l.fillStyle = $"rgba({ODD_RGB[k]},0.3)"; l.fillRect(x + 42 - gw / 2, y + 34 - gh / 2, gw, gh);   // the fire coming, from the middle to the rim
            l.fillStyle = $"rgba(255,255,240,{(0.35 + 0.5 * late).toFixed(3)})"; l.fillRect(x + 42 - gw / 2, y + 34 - gh / 2, gw, 1); l.fillRect(x + 42 - gw / 2, y + 33 + gh / 2, gw, 1); l.fillRect(x + 42 - gw / 2, y + 34 - gh / 2, 1, gh); l.fillRect(x + 41 + gw / 2, y + 34 - gh / 2, 1, gh);
            l.globalAlpha = beat < 0.5 ? 1 : 0.75; l.drawImage(Ti[2 + k].n, x, y);
          });
          l.globalAlpha = 1;
        }
        static void oddFlames(Game s, Func<double, double> X, Func<double, double> Y, List<Foe> actors) {   // two lanes of fire to a row of tiles, each an actor among the crowd; the tongues shoot up and sink back
          var C = CONFIG.odd; double h = C.cell[1]; int j0 = (int)Floor(-Y(0) / (h * PPU)) - 1;
          for (int k = 0; k < 2; k++) {
            double t = oddSince(s, k), up = Min(1, Min(t / 0.09, (C.burn + 0.25 - t) / 0.3));
            if (up > 0) for (int j = j0; Y(j * h) < H + 40; j++) for (int i = 0; i < 2; i++) actors.Add(new Foe { oddF = 1 + k, oddJ = j, oddI = i, oddUp = up, x = s.hero.x, y = (j + 0.4 + i * 0.48) * h });
          }
        }
        static void drawOddFire(Game s, Foe a, Func<double, double> X, Func<double, double> Y) {   // four tongues to a tile
          double cw = CONFIG.odd.cell[0], ch = CONFIG.odd.cell[1], x0 = X(0); int k = a.oddF - 1, j = a.oddJ;
          for (int i = (int)Floor(-x0 / (cw * PPU)); x0 + i * cw * PPU < W; i++) {
            if (((i + j) & 1) != k) continue;
            for (int n = a.oddI * 4; n < a.oddI * 4 + 4; n++) {
              double u = hash(i * 8 + n, j), v = hash(i * 8 + n, j + 77), h = Round(30 * a.oddUp * (0.65 + 0.35 * v)); var im = SP["oddfire"][(int)(k * 6 + Floor(s.t * 14 + u * 6) % 6)];
              l.drawImage(im.n, 0, 0, im.w, h, Round(X((i + (n % 4 + 0.25 + 0.5 * u) / 4) * cw)) - 8, Round(Y(a.y + (v - 0.5) * 0.2 * ch)) - h, im.w, h);
            }
          }
        }
        static void oddLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          var w = s.odd; var C = CONFIG.odd;
          if (w != null) light(X(s.hero.x), Y(s.hero.y) - 40, 26, 0.75);
          for (int k = 0; k < 2; k++) {
            double t = oddSince(s, k), hot = Max(0, Min(1, (C.burn + 0.5 - t) / 0.4)), a = Max(0.95 * hot, w != null && w.st == "warn" && w.k == k ? 0.3 + 0.4 * w.t / w.warn : 0); int kk = k;
            if (a > 0) oddEach(X, Y, (x, y, q, i, j) => { if (q == kk) light(x + 42, y + 30, 50 + 14 * hot, a); });
          }
        }
        static void oddOver(Game s, Func<double, double> X, Func<double, double> Y) {   // over the night: sparks above the soot, the dice over his head, arrowheads off a lit tile
          var C = CONFIG.odd; var w = s.odd; var h = s.hero; double hx = Round(X(h.x)), hy = Round(Y(h.y));
          for (int k = 0; k < 2; k++) {
            double t = oddSince(s, k) - 0.15; int kk = k;
            if (t <= 0 || t > 1.5) continue;
            oddEach(X, Y, (x, y, q, i, j) => {
              if (q != kk) return;
              for (int n = 0; n < 5; n++) { double a = hash(i * 5 + n, j + 31), b = hash(i * 5 + n, j + 57); if (t > 0.7 + 0.8 * b) continue; l.fillStyle = $"rgba({ODD_RGB[kk]},{(1 - t / (0.7 + 0.8 * b)).toFixed(3)})"; l.fillRect(Round(x + 8 + a * 68 + Sin(t * 5 + b * 9) * 3), Round(y + 14 + b * 48 - t * (20 + 22 * a)), b > 0.6 ? 2 : 1, 2); }
            });
          }
          foreach (var e in s.enemies) {   // the burnt run with their heels on fire
            if (!(e.hotT > 0) || e.dead || e.under) continue;
            var sp = SP[e.spr ?? ENEMIES[e.type].sprite]; double x = Round(X(e.x)), y = Round(Y(e.y) + (sp != null ? sp[0].h : 12) * (e.elite ? 0.75 : 0.5)); if (x < -10 || y < -10 || x > W + 10 || y > H + 20) continue;
            var im = SP["oddfire"][(int)(e.hotK * 6 + Floor(s.t * 14 + e.id) % 6)]; double n = Round(Min(1, e.hotT) * (7 + 2 * Sin(s.t * 20 + e.id)));
            for (int d = -4; d <= 3; d += 7) l.drawImage(im.n, 0, 0, im.w, im.h, x + d - 3, y - n + 1, 7, n);
            double u = (s.t * 2.2 + e.id * 0.37) % 1; l.fillStyle = $"rgba({ODD_RGB[(int)e.hotK]},{(0.8 * (1 - u)).toFixed(3)})"; l.fillRect(x + (e.id % 2 != 0 ? 5 : -6), y - 4 - Round(u * 12), 1, 2);
          }
          if (w == null) return;
          double qr = w.st == "roll" ? w.t / C.roll : 1, young = w.st == "warn" && w.t < 0.15 ? 2 : 0, yd = hy - 42;
          for (int d = 0; d < 2; d++) {   // thrown from on high, they bounce and lie down side by side
            double u = Max(0, Min(1, qr * 1.12 - d * 0.12)), hop = Abs(Cos(u * PI * 2.5)) * (1 - u) * 34, x = hx + (d != 0 ? 1 : -1) * Round(9 + 8 * (1 - u) * Sin(u * 7)); var im = SP["odddie"][(int)(u >= 1 ? 11 + (d != 0 ? w.b : w.a) : Floor(w.t * 22 + d * 5) % 12)];
            if (u >= 1) { l.fillStyle = $"rgba({ODD_RGB[(int)w.k]},{(0.35 + 0.25 * Sin(s.t * 12)).toFixed(3)})"; l.fillRect(x - 10, yd - 8 - young, 20, 18); l.fillRect(x - 9, yd - 9 - young, 18, 20); }
            l.drawImage(im.n, x - Floor(im.w / 2.0), Round(yd - Floor(im.h / 2.0) - hop - young));
          }
          double fy = h.y + CONFIG.bog.foot;
          if (w.st == "roll" || Sim.oddCell(h.x, fy) != w.k || h.hp <= 0) return;
          double cw = C.cell[0], ch = C.cell[1], u1 = h.x - Floor(h.x / cw) * cw, v1 = fy - Floor(fy / ch) * ch, m = Min(Min(u1, cw - u1), Min(v1, ch - v1)); int dir = m == u1 ? 4 : m == cw - u1 ? 0 : m == v1 ? 6 : 2;
          double ux = dir == 0 ? 1 : dir == 4 ? -1 : 0, uy = dir == 2 ? 1 : dir == 6 ? -1 : 0, run = s.t * 26 % 10, Yf = Round(Y(fy));
          for (int n = 0; n < 3; n++) { double R = 12 + n * 10 + run; l.globalAlpha = Min(1, Min((R - 10) / 6, (44 - R) / 8)); l.drawImage(SP["giantChev"][dir + (w.warn - w.t < 0.6 ? 8 : 0)].n, hx + Round(ux * R) - 8, Yf + Round(uy * R) - 8); }
          l.globalAlpha = 1;
        }
        static void oddHitFx(Fx f, Func<double, double> X, Func<double, double> Y) {   // his boots are on fire
          double q = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), up = Round(24 * Min(1, q / 0.15) * (1 - q) + 3); int k = (int)f.k;
          for (int d = -9; d <= 9; d += 9) { var im = SP["oddfire"][(int)(k * 6 + Floor(q * 9 + d + 9) % 6)]; l.drawImage(im.n, 0, 0, im.w, up, x + d - 8, y + 4 - up, im.w, up); }
          l.fillStyle = $"rgba({ODD_RGB[k]},{(1 - q).toFixed(3)})";
          for (int i = 0; i < 10; i++) { double a = i * PI / 5 + 0.3, R = 8 + 20 * Sqrt(q); l.fillRect(Round(x + Cos(a) * R) - 1, Round(y - 4 + Sin(a) * R * 0.6 - q * 10) - 1, 2, 2); }
        }
    }
}
