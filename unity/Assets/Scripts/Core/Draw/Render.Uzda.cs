// render.js: Уздечка (C393): uzdSeat, uzdRock, uzdAt, uzdLift, uzdBody, uzdGear, uzdDust, uzdUnder, uzdFoe, uzdGround, uzdHandy, uzdAir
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
        // Уздечка (uzdSystem). `uzdSeat`: where one can sit on a foe's picture; `uzdBody`: the foe, its hind part and its fore part so many pixels up; `uzdGear`: the cloth on its back, the headstall and the reins; `uzdLift`: how many pixels up it carries him;
        // `uzdUnder`: the mount under the hero, over his legs; `uzdFoe`: the same while the bridle is on its way to it, while it runs up, and while it runs on without him; `uzdGround`: where it goes, and whether it can kick; `uzdAir`: the bridle in the air, blows, falls
        sealed class UzdSeat { public double z, x, top, low, w, h, mx, my; public bool man; public double[] tops; public UzdSeat At(double zz) => new UzdSeat { z = zz, x = x, top = top, low = low, w = w, h = h, mx = mx, my = my, man = man, tops = tops }; }
        static readonly Dictionary<string, UzdSeat> uzdSeats = new Dictionary<string, UzdSeat>();
        static readonly (double w, string c)[] UZDREIN = { (3, "#2a0a14"), (1, "#ff8060") };
        static UzdSeat uzdSeat(string name) {   // z: enlarged so, man: it walks upright and he sits on its shoulders, x: the column of the seat, top: rows down to it, tops: the same for each column, mx, my: its mouth
          if (uzdSeats.TryGetValue(name, out var v)) return v;
          var p = SP[name][0]; int pw = (int)p.w, ph = (int)p.h; double z = pw < 20 ? 1.5 : pw < 26 ? 1.3 : pw < 32 ? 1.1 : 1; var tops = new double[pw]; int low = 0;
          for (int x = 0; x < pw; x++) { int y = 0; while (y < ph && !p.Solid(y * pw + x)) y++; tops[x] = y; }
          for (int y = ph - 1; y >= 0 && low == 0; y--) for (int x = 0; x < pw; x++) if (p.Solid(y * pw + x)) { low = y + 1; break; }
          double hi = tops.Min(), wide = tops.Count(y => y < low - 2); bool man = low - hi > wide * 1.02; int c = (int)Round(pw * (man ? 0.5 : 0.44)); var near = tops.Skip(Math.Max(0, c - 3)).Take(c + 4 - Math.Max(0, c - 3)).OrderBy(y => y).ToArray(); double top = near[3] + (man ? 3 : 0), my = Min(low - 3, hi + Round((low - hi) * (man ? 0.24 : 0.36))); int mx = pw - 1; while (mx > c && !p.Solid((int)my * pw + mx)) mx--;
          return uzdSeats[name] = new UzdSeat { z = z, man = man, x = c, top = top, tops = tops, low = low, w = pw, h = ph, mx = Min(mx - 1, Round(pw * 0.5 + 9)), my = my };
        }
        static string uzdSpr(Foe e) => e.spr ?? ENEMIES[e.type].sprite;
        static (double a, double b, double c) uzdRock(Game s, UzdRide P, bool alone = false) {   // (hind, fore, both) px up: rocking as it gallops, on its hind legs as he gets on, on its forelegs as it kicks
          double g = alone ? 0.6 : P.gal; string st = alone ? "run" : P.st; double w = s.t * (11 + 5 * g), go = st == "run" || s.hero.moving ? 1 : 0.35, k = (s.t - P.kick) / 0.32, up = st == "ride" ? Max(0, 1 - P.t / 0.45) : 0, v = Sin(w) * (1.4 + 2.6 * g) * go, q = k >= 0 && k < 1 ? Sin(Pow(k, 0.6) * PI) : 0;
          return (v + 13 * q - 2 * up, -v - 3 * q + 11 * Sin(up * PI), Abs(Sin(w)) * (1 + 2 * g) * go);
        }
        static double uzdAt(UzdSeat S0, (double a, double b, double c) r, double x) { double k = x / S0.w; return r.a * (1 - k) + r.b * k + r.c; }   // how much the column x of the picture is up
        static double uzdLift(Game s) {
          if (!uzdOn(s) || s.over) return 0; var e = uzdMount(s); if (e == null) return 0;
          var S0 = uzdSeat(uzdSpr(e)); double q = Min(1, s.uzd.t / 0.22); var r = uzdRock(s, s.uzd); return Round(((S0.low - S0.top) * S0.z - 7) * q + Sin(q * PI) * 14 + uzdAt(S0, r, S0.x));
        }
        static void uzdBody(string name, UzdSeat S0, (double a, double b, double c) r, double fr, bool flip, bool white, double x, double foot) {
          var list = SP[name]; var sp = list[(int)(fr % Min(list.Count, 4))]; var img = flip ? white ? sp.wf : sp.f : white ? sp.wn : sp.n; double z = S0.z, w = Round(sp.w * z), h = Round(sp.h * z), x0 = Round(x - w / 2), y0 = foot - Round(S0.low * z);
          for (double a = 0; a < sp.w; a += 3) { double b = Min(sp.w, a + 3), u = Round(a * z), v = Round(b * z), m = (a + b) / 2; l.drawImage(img, a, 0, b - a, sp.h, x0 + u, y0 - Round(uzdAt(S0, r, flip ? sp.w - m : m)), v - u, h); }
        }
        static void uzdGear(UzdSeat S0, (double a, double b, double c) r, bool flip, double x, double foot, (double x, double y)? hand, double t) {   // `hand`: the reins' other end
          double d = flip ? -1 : 1, z = S0.z; double px(double c) => Round(x + d * (c - S0.w / 2) * z); double py(double c, double y) => Round(foot - (S0.low - y) * z - uzdAt(S0, r, c));
          if (hand != null && !S0.man) for (int k = 0; k < 2; k++) for (double c = S0.x - 5; c <= S0.x + 4; c++) {   // the cloth, as the back goes
            double y = c < 0 || c >= S0.w ? 1e9 : S0.tops[(int)c]; if (c < 0 || c >= S0.w || y > S0.top + 5) continue;
            double u = px(c), v = py(c, Max(y, S0.top - 1)); if (k == 0) { l.fillStyle = "#2a0a14"; l.fillRect(u - 1, v, 4, 8); continue; } l.fillStyle = c % 3 != 0 ? "#e23c34" : "#a81e30"; l.fillRect(u, v, 2, 5); l.fillStyle = "#ffd45a"; l.fillRect(u, v + 5, 2, 2);
          }
          double mx = px(S0.mx), my = py(S0.mx, S0.my);
          l.fillStyle = "#2a0a14"; l.fillRect(mx - (d > 0 ? 6 : 1), my - 2, 8, 5); l.fillStyle = "#e23c34"; l.fillRect(mx - (d > 0 ? 5 : 0), my - 1, 6, 3); l.fillStyle = "#ff8060"; l.fillRect(mx - (d > 0 ? 5 : 0), my - 1, 6, 1);
          double n = 14, hx = hand != null ? hand.Value.x : mx - d * 16, hy = hand != null ? hand.Value.y : my - 3 + Sin(t * 15) * 5, sag = hand != null ? 3 : 1;
          foreach (var (w, c) in UZDREIN) { l.fillStyle = c; double o = Floor(w / 2); for (int i = 0; i <= n; i++) { double k = i / n; l.fillRect(Round(mx - d * 4 + (hx - mx + d * 4) * k) - o, Round(my + (hy - my) * k + Sin(k * PI) * sag) - o, w, w); } }
          l.fillStyle = "#7a4210"; l.fillRect(mx - d * 4 - 2, my - 2, 5, 5); l.fillStyle = "#ffd45a"; l.fillRect(mx - d * 4 - 1, my - 1, 3, 3); l.fillStyle = "#ffffff"; l.fillRect(mx - d * 4 - 1, my - 1, 1, 1);
        }
        static void uzdDust(double x, double foot, double d, double t, double g) { for (int i = 0; i < 5; i++) { double q = (t * 2.6 + i / 5.0) % 1; l.globalAlpha = (1 - q) * 0.75 * g; l.fillStyle = i % 2 != 0 ? "#e6d4ae" : "#ffffff"; double z = 2 + Round(q * 3); l.fillRect(Round(x - d * (9 + q * 20) + Sin(i * 5) * 4), Round(foot - 2 - q * 7 - i % 3), z, z); } l.globalAlpha = 1; }
        static void uzdUnder(Game s, Func<double, double> X, Func<double, double> Y, double al) {
          var P = s.uzd; var h = s.hero; var e = uzdMount(s); if (e == null) return;
          var K = CONFIG.hero.uzda; string name = uzdSpr(e); var S0 = uzdSeat(name); var r = uzdRock(s, P); bool flip = h.facing < 0; double d = flip ? -1 : 1, foot = Round(Y(h.y + CONFIG.bog.foot)), x = X(h.x) - d * Round((S0.x - S0.w / 2) * S0.z), top = Round(foot - (S0.low - S0.top) * S0.z - uzdAt(S0, r, S0.x)), hx = Round(X(h.x));
          if (P.gal > 0.3 && h.moving) uzdDust(x, foot, d, s.t, P.gal);
          bool wt = s.t - P.hit < 0.12 && P.hp < K.lives + (P.big > 1 ? 1 : 0) || P.hp == 1 && Floor(s.t * 6) % 4 == 0;
          l.globalAlpha = al; uzdBody(name, S0, r, Floor(s.t * (h.moving ? 9 + 5 * P.gal : 3)), flip, wt, x, foot); uzdGear(S0, r, flip, x, foot, (hx + d * 5, top - 8), s.t);
          for (int j = 0; j < (S0.man ? 2 : 1); j++) { double u = hx + (S0.man ? j == 0 ? -5 : 4 : 0), m = flip ? -2 : 0; l.fillStyle = "#1c0c14"; l.fillRect(u - 2, top - 3, 5, 9); l.fillRect(u - 2 + m, top + 4, 7, 4); l.fillStyle = "#4d5a8c"; l.fillRect(u - 1, top - 2, 3, 4); l.fillStyle = "#8a4e28"; l.fillRect(u - 1, top + 2, 3, 4); l.fillRect(u - 1 + m, top + 5, 5, 2); l.fillStyle = "#ffd45a"; l.fillRect(u - 1, top + 2, 3, 1); }   // his near leg, or both on its breast
          l.globalAlpha = 1;
          double lv = Max(1, s.stats.uzda) - 1, n = K.lives + (P.big > 1 ? 1 : 0), w = n * 7, x0 = Round(hx - w / 2), by = top - 33, k = Max(0, 1 - P.t / (K.time + K.timePer * lv));   // over him: the wounds it can bear yet, and how long it will carry him
          l.fillStyle = "#2a0c18"; l.fillRect(x0 - 2, by - 2, w + 3, 12);
          for (int i = 0; i < n; i++) { bool on = i < P.hp; double a = x0 + i * 7; l.fillStyle = on ? "#ffc84a" : "#5c2a38"; l.fillRect(a, by, 6, 2); l.fillRect(a, by + 2, 2, 3); l.fillRect(a + 4, by + 2, 2, 3); if (on) { l.fillStyle = "#fff6c4"; l.fillRect(a, by, 3, 1); } }   // horseshoes
          l.fillStyle = k < 0.25 && Floor(s.t * 10) % 2 != 0 ? "#ff5a4a" : "#ffe9c0"; l.fillRect(x0, by + 7, Max(1, Round((w - 1) * k)), 2);
        }
        static void uzdFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var P = s.uzd; if (P == null || P.st == "ride") return;
          string name = uzdSpr(e); var S0 = uzdSeat(name); bool run = P.st == "run", come = P.st == "come", flip = run ? Cos(P.a) < 0 : s.hero.x < e.x; double d = flip ? -1 : 1, x = X(e.x), foot = Round(Y(e.y + CONFIG.bog.foot)), big = come ? 1 : P.st == "throw" ? P.t / CONFIG.hero.uzda.air : 1; if (x < -50 || foot < -20 || x > W + 50 || foot > H + 60) return;
          var Z = S0.At(1 + (S0.z - 1) * big); var r = run || come ? uzdRock(s, P, !run) : (0, 0, 0); shadow(x, foot, S0.w * Z.z * 0.7);
          if (run || come) uzdDust(x, foot, d, s.t, 1);
          if (run) for (int i = 0; i < 4; i++) { l.globalAlpha = 0.5; l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#ffffff"; l.fillRect(Round(x - Cos(P.a) * (16 + i * 5) - (d > 0 ? 10 : 0)), Round(foot - 6 - i * 7 - Sin(P.a) * 14), 10, 1); } l.globalAlpha = 1;
          uzdBody(name, Z, r, Floor(s.t * (run || come ? 14 : 3)), flip, P.st == "throw" && P.t > CONFIG.hero.uzda.air - 0.06, x, foot); if (P.st != "throw") uzdGear(Z, r, flip, x, foot, null, s.t);
        }
        static void uzdGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.uzd; var K = CONFIG.hero.uzda; var h = s.hero; if (P == null || P.st != "ride" || s.over) return;
          var e = uzdMount(s); bool hot = s.t - P.kick >= K.kickEvery; double x = X(h.x), y = Y(h.y + CONFIG.bog.foot), c = Cos(P.a), q = Sin(P.a), R = (K.body + (e != null ? e.r : 6)) * PPU, o = (s.t * (1 + P.gal * 2)) % 1;
          shadow(x, y, uzdSeat(e != null ? uzdSpr(e) : "skeleton").w * 0.9);
          for (int p = 0; p < 2; p++) {   // chevrons where it is going: gold when it can kick that way
            double w = p == 0 ? 5 : 3, al = p == 0 ? 0.55 : 0.9; l.fillStyle = p == 0 ? "#4a0a14" : hot ? "#ffd45a" : "#b8a08c";
            for (int i = 0; i < 4; i++) { double f = 22 + (i + o) * 13; l.globalAlpha = al * Sin(Min(1, (i + o) / 4) * PI) * (0.45 + 0.55 * P.gal); for (int j = -4; j <= 4; j++) { double g = f - Abs(j) * 1.3, m = j * 2.1; l.fillRect(Round(x + c * g - q * m - w / 2), Round(y - 4 + (q * g + c * m) * 0.9 - w / 2), w, w); } }
          }
          if (P.gal > 0.55) for (int i = -9; i <= 9; i++) { double a = P.a + i * 0.12, z = 3 - Floor(Abs(i) / 4.0); l.globalAlpha = (P.gal - 0.55) * 1.6 * (1 - Abs(i) / 11.0); l.fillStyle = i % 2 != 0 ? "#ffe9a0" : "#ffffff"; l.fillRect(Round(x + c * 8 + Cos(a) * (R + 5)), Round(y - 5 + q * 8 + Sin(a) * (R + 5) * 0.9), z, z); }   // the wave before its breast
          l.globalAlpha = 1;
        }
        static void uzdHandy(Game s, double sx, double sy) {
          if (s.uzd != null || s.uzdT > 0) return;
          double dir = s.hero.facing < 0 ? -1 : 1, x = Round(sx - dir * 13), y = Round(sy - 1 + Sin(s.t * 3) * 2);
          l.globalCompositeOperation = "lighter"; glow(x, y, 14, "rgba(255,170,90,A)", 0.4 + 0.12 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over"; spr("uzdloop", (int)Floor(s.t * 7) & 7, x, y, dir < 0);
        }
        static void uzdAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.uzd; var K = CONFIG.hero.uzda; var o = P != null && P.st == "throw" ? uzdMount(s) : null;
          if (o != null) {
            double k = Min(1, P.t / K.air); (double, double) at(double j) => (X(P.x0 + (o.x - P.x0) * j), Y(P.y0 + (o.y - o.r - P.y0) * j) - Sin(j * PI) * 26); var (x, y) = at(k);
            for (int i = 1; i < 8; i++) { double u = k - i * 0.05; if (u < 0) break; var (a, b) = at(u); l.globalAlpha = 0.85 - i * 0.1; l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#ff6a50"; l.fillRect(Round(a) - 1, Round(b) - 1, 3, 3); } l.globalAlpha = 1;
            spr("uzdloop", (int)Floor(P.t * 22) & 7, Round(x), Round(y), o.x < P.x0);
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "uzdup" || f.type == "uzdoff") {
              double n = 12; bool up = f.type == "uzdup";
              for (int i = 0; i < n; i++) { double a = i / n * PI * 2, d = 8 + e * (up ? 26 : 20), z = i % 2 != 0 ? 2 : 3; l.globalAlpha = 1 - q; l.fillStyle = up ? i % 2 != 0 ? "#ffd45a" : "#ff8060" : i % 2 != 0 ? "#e6d4ae" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y + 14 + Sin(a) * d * 0.5 - Sin(q * PI) * 6), z, z); } l.globalAlpha = 1;
            } else if (f.type == "uzdtrod") {   // trodden down: a print of a hoof, dust, stars
              double n = T(f.n) ? 9 : 6, R = f.n > 1 ? 24 : T(f.n) ? 18 : 13;
              for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + f.seed, d = R * (0.3 + 0.7 * e), z = i % 3 != 0 ? 2 : 3; l.globalAlpha = (1 - q) * 0.95; l.fillStyle = i % 3 != 0 ? "#efe0bc" : "#ffd45a"; l.fillRect(Round(x + Cos(a) * d), Round(y + 3 + Sin(a) * d * 0.6 - Sin(q * PI) * 6), z, z); }
              if (q < 0.4) { l.globalAlpha = 1; double m = Round((T(f.n) ? 9 : 6) * (1 - q)); l.fillStyle = "#ffffff"; l.fillRect(Round(x) - m, Round(y), m * 2 + 1, 2); l.fillRect(Round(x), Round(y) - m, 2, m * 2 + 1); } l.globalAlpha = 1;
            } else if (f.type == "uzdkick") {   // out go the hind legs
              double R = f.r * PPU, c = Cos(f.a), g = Sin(f.a); bool full = f.n > 0;
              for (int p = 0; p < 3; p++) { double d = R * Min(1, 0.25 + e * 0.85) - p * 7; if (d < 8) continue; l.globalAlpha = (1 - q) * (0.95 - p * 0.28); for (int i = -14; i <= 14; i++) { double a = f.a + i / 14.0 * CONFIG.hero.uzda.kickA, z = p != 0 ? 2 : 4 - Floor(Abs(i) / 6.0); l.fillStyle = p != 0 ? "#ffb03a" : i % 3 != 0 ? "#fff6c4" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d - z / 2), Round(y + 6 + Sin(a) * d - z / 2), z, z); } }
              l.globalAlpha = Min(1, (1 - q) * 2.4); for (int i = -1; i < 2; i += 2) { double d = 12 + e * (R - 14), sx = x + c * d - g * i * (6 + e * 8), sy = y + 4 + g * d + c * i * (6 + e * 8); spr("uzdshoe", ((int)Round(f.a / (PI / 4)) + 16) & 7, Round(sx), Round(sy)); }
              if (full && q < 0.5) for (int i = 0; i < 9; i++) { double a = f.a + (i - 4) * 0.24, d0 = 14 + e * 22, d1 = d0 + 9; l.globalAlpha = 1 - q * 2; krsBar(x + Cos(a) * d0, y + 5 + Sin(a) * d0, x + Cos(a) * d1, y + 5 + Sin(a) * d1, i % 2 != 0 ? "#ffffff" : "#ffd45a", 2); } l.globalAlpha = 1;
            } else if (f.type == "uzdhit") {   // a shoe lost
              double n = 7; for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + 0.4, d = 6 + e * 18; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ff5a4a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y - 4 + Sin(a) * d * 0.8), 3, 3); }
              l.globalAlpha = Min(1, (1 - q) * 2); spr("uzdshoe", (int)Floor(f.t * 18) & 7, Round(x + 16 * e), Round(y - 26 - Sin(q * PI) * 14 + q * 20)); l.globalAlpha = 1;
            } else if (f.type == "uzdfall") {
              for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2, d = 6 + e * (22 + i % 3 * 5), z = 5 - Round(q * 3); l.globalAlpha = (1 - q) * 0.9; l.fillStyle = i % 3 != 0 ? "#e6d4ae" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d + Cos(f.a) * e * 10), Round(y + 8 + Sin(a) * d * 0.5 - Sin(q * PI) * 9), z, z); }
              l.globalAlpha = Min(1, (1 - q) * 2); spr("uzdloop", (int)Floor(f.t * 14) & 7, Round(x), Round(y - 6 - e * 22)); l.globalAlpha = 1;
            }
          }
        }
    }
}
