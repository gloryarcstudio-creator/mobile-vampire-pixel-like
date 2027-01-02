// render.js: Молодильное яблоко (C375): molKidPic, molFoe, molGround, molDrop, molAir, molPetal, molPips, molHand, molGlow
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
        // Молодильное яблоко (molSystem). `molFoe`: a child, the same foe in small, in a bonnet, hopping off, looking back, and before it grows up again swelling and shaking; `molGround`: where the
        // apple will come down, then its juice in the grass, and the reach of the one who is «it»; `molAir`: the apple in the air, the splash, one tagged on its way home, one grown up, a second youth;
        // `molPips`: over the hero how many he has tagged of all of them, and how long they stay small; `molHand`: the apple at his side when he can throw it; `molGlow`: young himself, in apple blossom
        const double MOLZ = 0.6;
        static readonly (string c, double w)[] MOLAIM = { ("#6a3408", 4), ("#ffe678", 2) };
        static readonly (double m, string c)[] MOLJUICE = { (2, "#a8640e"), (0, "#f4ba38") };
        static readonly (double o, double w, string c)[] MOLRING = { (0, 5, "#a85a10"), (0, 3, "#ffca3a"), (-7, 2, "#fffbd2") }, MOLYOUTH = { (0, 5, "#b0406a"), (0, 3, "#ffb6d2"), (-8, 2, "#ffffff") };
        static double molKidPic(string name, double fr, double x, double foot, double z, bool flip, double cap, bool white, double hat, double tilt) {   // feet at `foot`; the bonnet `hat` above its head
          var list = SP[name]; var sp = list[(int)(fr % Min(2, list.Count))]; var (ox, hy) = soloHead(name); double w = Round(sp.w * z), hh = Round(sp.h * z), dir = flip ? -1 : 1, top = foot - hh + Round(hy * z);
          l.drawImage(flip ? (white ? sp.wf : sp.f) : white ? sp.wn : sp.n, 0, 0, sp.w, sp.h, Round(x - w / 2), foot - hh, w, hh);
          if (cap >= 0) spr("molcap", cap, Round(x + dir * ox * z) - dir + tilt, top - hat, flip);
          return top;
        }
        static void molFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.hero.apple; var L = e.lasso; var h = s.hero; double x = X(e.x), y = Y(e.y);
          if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          var name = Or(e.spr, ENEMIES[e.type].sprite); double d = Hypot(e.x - h.x, e.y - h.y), left = L.life - L.t, q = Min(1, L.t / 0.3), v = Sin(left * 21); bool run = molRuns(L, d), late = left < 1.1;
          double z = (1 - (1 - MOLZ) * (1 - (1 - q) * (1 - q))) * (late ? 1 + 0.14 * Max(0, v) : 1), up = L.t < 0.35 ? Round(Sin(q * PI) * 7) : run ? Round(Abs(Sin(L.t * 12 + L.i)) * 5) : Round(Abs(Sin(L.t * 8 + L.i)) * 3);
          bool flip = run ? h.x > e.x : h.x < e.x; double foot = Round(y + SP[name][0].h / 2.0), dir = flip ? -1 : 1;
          shadow(x, foot - 1, Max(7, Round(SP[name][0].w * z * 0.75) - up * 0.4));
          if (run && up < 2) { l.fillStyle = "#e8dcb4"; l.fillRect(Round(x - dir * 6), foot - 2, 2, 1); l.fillRect(Round(x - dir * 9), foot - 3, 1, 1); }
          double top = molKidPic(name, Floor(L.t * 9 + L.i), x, foot - up, z, flip, L.i % 4 * 2 + ((int)Floor(L.t * 8) & 1), q < 0.4 || late && v > 0.75, late ? 1 + Round(Max(0, v) * 2) : 0, late && v < -0.6 ? 1 : 0);
          if (!run && !late && L.t > 0.35) for (int i = -1; i < 2; i += 2) {   // it giggles
            double u = (L.t * 2.6 + (i > 0 ? 0.5 : 0) + L.i * 0.3) % 1, hx = Round(x + i * (8 + u * 3)), hy = Round(top - 1 - u * 5); l.globalAlpha = Min(1, (1 - u) * 2); l.fillStyle = "#3a1a10"; l.fillRect(hx - 1, hy - 1, 4, 4); l.fillStyle = "#ffe678"; l.fillRect(hx, hy, 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void molGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.mol; var K = CONFIG.hero.apple; var h = s.hero; double lv = Max(1, s.stats.apple) - 1, x = X(P.x1), y = Y(P.y1), R = (K.r + K.rPer * lv) * PPU;
          if (P.st == "fly") {
            double k = P.t / K.air; l.globalAlpha = 0.16 + 0.14 * k; l.fillStyle = "#ffd860"; l.beginPath(); l.ellipse(x, y + 5, R, R * 0.82, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 0.95; foreach (var (c, w) in MOLAIM) { l.strokeStyle = c; l.lineWidth = w; l.setLineDash(new double[] { 7, 5 }); l.lineDashOffset = -s.t * 30; l.beginPath(); l.ellipse(x, y + 5, R, R * 0.82, 0, 0, PI * 2); l.stroke(); } l.setLineDash(new double[0]);
          } else {
            double a = Max(0, Min(1, (3 - P.t) / 1.4)), g = 1 - Pow(1 - Min(1, P.t / 0.25), 2);
            if (a > 0) foreach (var (m, c) in MOLJUICE) for (int i = 0; i < 20; i++) { double b = i * 2.39996 + P.id, u = R * (i < 9 ? 0.4 * (0.4 + 0.6 * a) : 0.62 + 0.26 * hash(i, 4)) * Sqrt((i < 9 ? i + 0.5 : 10) / 10) * g, r = (i < 9 ? 11 + 6 * hash(i, P.id % 9) : 3 + 6 * hash(i, P.id % 7)) * a; if (r > 1) pxEllipse(l, x + Cos(b) * u, y + 5 + Sin(b) * u * 0.8, r + m, r * 0.7 + m, c); }
            if (a > 0.6) for (int i = 0; i < 9; i++) { double b = i * 2.39996 + P.id, u = R * 0.42 * Sqrt((i + 0.4) / 9) * g; l.fillStyle = i % 3 != 0 ? "#fff6c0" : "#ffe678"; l.fillRect(Round(x + Cos(b) * u) - 3, Round(y + 1 + Sin(b) * u * 0.8), 5 - i % 3, 1); }
            if (P.left > 0 && !T(h.fly)) {   // he is «it»
              double r = (h.r + K.arm + 3) * PPU, hx = X(h.x), hy = Y(h.y) + 8; l.globalAlpha = 0.85;
              for (int i = 0; i < 16; i++) { double b = i / 16.0 * PI * 2 + s.t * 2.2, u = Round(hx + Cos(b) * r), v = Round(hy + Sin(b) * r * 0.62); l.fillStyle = "#6a3408"; l.fillRect(u - 1, v - 1, 4, 4); l.fillStyle = i % 2 != 0 ? "#ffca3a" : "#fff6c0"; l.fillRect(u, v, 2, 2); }
            }
          }
          l.globalAlpha = 1;
        }
        static void molDrop(double x, double y, double r, string c) { l.fillStyle = "#7a4208"; l.fillRect(Round(x) - 1, Round(y) - 1, r + 2, r + 2); l.fillStyle = c; l.fillRect(Round(x), Round(y), r, r); }
        static void molAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.mol; var K = CONFIG.hero.apple;
          if (P != null && P.st == "fly") {
            (double, double) at(double m) => (X(P.x0 + (P.x1 - P.x0) * m), Y(P.y0 + (P.y1 - P.y0) * m) - Sin(m * PI) * 34 - 6 * (1 - m)); double k = Min(1, P.t / K.air); var (x, y) = at(k);
            shadow(X(P.x0 + (P.x1 - P.x0) * k), Y(P.y0 + (P.y1 - P.y0) * k) + 6, 10);
            for (int i = 1; i < 8; i++) { double u = k - i * 0.05; if (u < 0) break; var (a, b) = at(u); l.globalAlpha = 1 - i / 8.0; l.fillStyle = i % 2 != 0 ? "#fff6c0" : "#ffca3a"; l.fillRect(Round(a + Sin(i * 3) * 2), Round(b + Cos(i * 5) * 2), i < 4 ? 3 : 2, i < 4 ? 3 : 2); } l.globalAlpha = 1;
            l.globalCompositeOperation = "lighter"; glow(x, y, 22, "rgba(255,214,90,A)", 0.8); l.globalCompositeOperation = "source-over";
            spr("molapple", (int)Floor(P.t * 22) & 7, x, y);
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "molburst") {
              double R = f.r * PPU;
              l.globalCompositeOperation = "lighter"; glow(x, y, R * 1.2, "rgba(255,216,100,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              foreach (var (o, w, c) in MOLRING) { double r = R * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.82, 0, 0, PI * 2); l.stroke(); } }
              for (int i = 0; i < 22; i++) { double a = i * 2.39996, d = R * (0.35 + 0.75 * hash(i, 3)) * e, z = Sin(Min(1, q * 1.2) * PI) * (14 + 26 * hash(i, 7)); l.globalAlpha = Min(1, (1 - q) * 2.4); molDrop(x + Cos(a) * d, y + Sin(a) * d * 0.8 - z, i % 3 != 0 ? 2 : 4, i % 3 == 0 ? "#fff3cf" : i % 3 == 1 ? "#ffca3a" : "#ffe678"); }
              l.globalAlpha = 1;
            } else if (f.type == "moltag") {   // «Осалил!» — and off home it skips
              l.globalCompositeOperation = "lighter"; glow(x, y, 22, "rgba(255,226,130,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              if (q < 0.5) for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + 0.39, u = 7 + 18 * q * 2, n = Round(7 * (1 - q * 2)) + 1; for (int j = 0; j < n; j++) { l.fillStyle = j < 2 ? "#ffffff" : "#ffca3a"; l.fillRect(Round(x + Cos(a) * (u + j)) - 1, Round(y + Sin(a) * (u + j)) - 1, 2, 2); } }
              double dir = f.flip ? 1 : -1, zz = MOLZ * (1 - 0.35 * q), up = Abs(Sin(q * PI * 2)) * 11 + 24 * q; l.globalAlpha = Min(1, (1 - q) * 2.2);
              molKidPic(f.sprite, Floor(q * 9), x + dir * 16 * q, Round(y + SP[f.sprite][0].h / 2.0 - up), zz, !f.flip, f.k * 2 + ((int)Floor(q * 8) & 1), q < 0.15, 0, 0); l.globalAlpha = 1;
            } else if (f.type == "molgrow") {
              l.globalAlpha = 1 - q; l.strokeStyle = "#fff6c0"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 3, 5 + 12 * e, 4 + 9 * e, 0, 0, PI * 2); l.stroke();
              spr("molcap", f.k * 2 + ((int)Floor(q * 9) & 1), Round(x + 9 * q), Round(y - 12 - 22 * e + 12 * q * q), false, false, Min(1, (1 - q) * 2));
            } else if (f.type == "molall") {   // every one of them: he is young again
              l.globalCompositeOperation = "lighter"; glow(x, y, 56, "rgba(255,214,150,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              foreach (var (o, w, c) in MOLYOUTH) { double r = 50 * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.76, 0, 0, PI * 2); l.stroke(); } }
              for (int i = 0; i < 16; i++) { double a = i * 2.39996, d = 52 * e * (0.4 + 0.6 * hash(i, 5)), z = Sin(Min(1, q * 1.1) * PI) * (12 + 18 * hash(i, 8)); molPetal(x + Cos(a) * d, y + Sin(a) * d * 0.76 - z, i, Min(1, (1 - q) * 2)); }
              l.globalAlpha = 1;
            }
          }
        }
        static void molPetal(double x, double y, int i, double a) { l.globalAlpha = a; x = Round(x); y = Round(y); l.fillStyle = "#8e3a5c"; l.fillRect(x - 2, y - 1, 5, 3); l.fillRect(x - 1, y - 2, 3, 5); l.fillStyle = i % 3 != 0 ? "#ffd2e2" : "#ffffff"; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = "#ffca3a"; l.fillRect(x, y, 1, 1); }
        static void molPips(Game s, double sx, double sy) {
          var P = s.mol; var K = CONFIG.hero.apple; if (P == null || P.st != "play" || !(P.n > 0)) return;
          double w = P.n * 6, x0 = Round(sx - w / 2), y = Round(sy - 42), life = K.life + K.lifePer * (Max(1, s.stats.apple) - 1), k = Max(0, 1 - P.t / life);
          l.fillStyle = "#2a1408"; l.fillRect(x0 - 2, y - 2, w + 3, 11);
          for (int i = 0; i < P.n; i++) { double x = x0 + i * 6; bool on = i < P.tag; l.fillStyle = on ? "#ffca3a" : "#6a4a2a"; l.fillRect(x, y + 1, 5, 3); l.fillRect(x + 1, y, 3, 5); if (on) { l.fillStyle = "#fffbd2"; l.fillRect(x + 1, y + 1, 2, 1); l.fillStyle = "#7cd05a"; l.fillRect(x + 2, y - 1, 2, 1); } }
          l.fillStyle = k < 0.25 && Floor(s.t * 10) % 2 != 0 ? "#ff6a4a" : "#ffe678"; l.fillRect(x0, y + 6, Max(1, Round((w - 1) * k)), 2);
        }
        static void molHand(Game s, double sx, double sy) {
          if (s.mol != null || s.molT > 0) return;
          double dir = s.hero.facing < 0 ? -1 : 1, x = sx + dir * 12, y = sy - 1 + Round(Sin(s.t * 3.2) * 2);
          l.globalCompositeOperation = "lighter"; glow(x, y, 13, "rgba(255,214,90,A)", 0.5 + 0.15 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over"; spr("molapple", 0, x, y, dir < 0);
        }
        static void molGlow(Game s, double sx, double sy) {
          double k = Min(1, (s.molYoung - s.t) / 0.6); if (k <= 0) return;
          l.globalCompositeOperation = "lighter"; glow(sx, sy + 2, 24, "rgba(255,190,210,A)", (0.4 + 0.1 * Sin(s.t * 6)) * k); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 6; i++) { double a = s.t * 3.4 + i / 6.0 * PI * 2; molPetal(sx + Cos(a) * 17, sy + 4 + Sin(a) * 8 - i % 3 * 5, i, k); } l.globalAlpha = 1;
        }
    }
}
