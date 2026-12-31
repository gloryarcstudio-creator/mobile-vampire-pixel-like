// render.js: Горностай-фигурист (C397): ermHead, ermFrame, ermFlip, ermLift, ermFloe, ermLine, ermGround, ermAir, ermCard, ermFx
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
        // `ermHead`: which way he goes round the ring; `ermFloe`: the floe (0 its face, 1 its wet blue belly) or the hole in the ice (2), made once a size; `ermGround`: the ring as he cuts it, dots where he has still to go, the floe
        // turning over about its long axis, the water, the ice closing; `ermAir`: spray from the blade, streaks and stars of one tripped; `ermCard`: a judge's card
        static (double, double) ermHead(Game s, Foe a) { var r = s.ermR.Find(q => q.id == a.id && q.st == "cut"); if (r == null) return (1, 0); double g = r.a + r.w * r.u * PI * 2; return (-Sin(g) * r.w, Cos(g) * r.w); }
        static double ermFrame(Game s, Foe a, bool ice)
        {
          var K = ENEMIES["ermine"].rink;
          if (!T(a.state)) return ice ? 0 : Floor(s.t * 2.2 + a.phase) % 2;
          if (a.state == "ermjump") return 8 + Floor((1 - a.stateT / K.jump) * 8) % 4;
          if (a.state == "ermcut") { var (x, y) = ermHead(s, a); return Abs(x) > 0.6 ? (y > 0 ? 4 : 5) : y > 0 ? 6 : 7; }
          if (a.state == "ermbow") return a.stateT > K.bow * 0.55 ? 12 : 13;
          if (a.state == "ermslip") { double q = 1 - a.stateT / K.slip; return 14 + Floor(12 * (2 * q - q * q)) % 4; }
          return 18 + (ice ? 0 : Floor(s.t * 5) % 2);
        }
        static bool ermFlip(Game s, Foe a) => a.state == "ermcut" ? ermHead(s, a).Item1 < 0 : a.state == "ermjump" || a.state == "ermslip" ? false : a.state == "ermbow" ? a.stateT <= ENEMIES["ermine"].rink.bow * 0.55 && a.cdx < 0 : a.cdx < 0;
        static double ermLift(Foe a)
        {
          var K = ENEMIES["ermine"].rink; double big = a.elite ? 1.7 : 1;
          if (a.state == "ermjump") return Round(12 * big + Sin(PI * Max(0, Min(1, 1 - a.stateT / K.jump))) * 28);
          return Round((a.state == "ermslip" ? 3 : 12) * big);
        }
        static readonly Dictionary<string, HtmlCanvas> ermCache = new Dictionary<string, HtmlCanvas>();
        static readonly string[] ERM_FACE = { "#5f86b4", "#a4cdea", "#cbe7f8", "#f4fcff", "#8db8da" }, ERM_BELLY = { "#24507c", "#3f7cb0", "#5c9ccc", "#8cc4e8", "#2f6494" };
        static HtmlCanvas ermFloe(double rx, int kind)
        {
          var key = JsNum.ToString(rx) + "|" + kind;
          if (ermCache.TryGetValue(key, out var c)) return c;
          double ry = Round(rx * ENEMIES["ermine"].rink.flat), cx = rx + 4, cy = ry + 4;
          c = new HtmlCanvas(); c.width = rx * 2 + 8; c.height = ry * 2 + 8;
          var x = c.getContext("2d");
          (double, double) at(double i, double k) { double a = i * 2.4, q = Sqrt((i + 0.5) / k); return (Round(cx + Cos(a) * rx * 0.86 * q), Round(cy + Sin(a) * ry * 0.84 * q)); }
          if (kind == 2) {
            pxEllipse(x, cx, cy, rx + 2, ry + 2, "#4a5c8c", 1); pxEllipse(x, cx, cy, rx + 1, ry + 1, "#eaf6ff", 2); pxEllipse(x, cx, cy + 2, rx - 1, ry - 2, "#6fa4cc", 3); pxEllipse(x, cx, cy + 4, rx - 2, ry - 4, "#1f4468", 4); pxEllipse(x, cx + 2, cy + 7, rx * 0.78, ry * 0.7, "#173450", 5); pxEllipse(x, cx + 3, cy + 9, rx * 0.5, ry * 0.42, "#10263e", 6);
            for (int i = 0; i < 22; i++) { var (u, v) = at(i, 24); x.fillStyle = i % 3 != 0 ? "#2f5f88" : "#4f88b4"; x.fillRect(u - 3, v + 2, 5 + i % 3, 1); }
            for (int i = 0; i < 9; i++) { double a = i * 0.7 + 0.3, q = 0.72 + (i % 3) * 0.08, u = Round(cx + Cos(a) * rx * q), v = Round(cy + 2 + Sin(a) * ry * q); x.fillStyle = "#7fb0d6"; x.fillRect(u - 3, v + 1, 7, 2); x.fillStyle = "#eef9ff"; x.fillRect(u - 3, v - 1, 6 + i % 2, 2); x.fillRect(u - 1, v - 2, 3, 1); }   // crumbs of ice
          } else {
            var C = kind != 0 ? ERM_BELLY : ERM_FACE;
            pxEllipse(x, cx, cy, rx + 1, ry + 1, C[0], 1); pxEllipse(x, cx, cy, rx, ry, C[1], 2); pxEllipse(x, cx - 1, cy - 1, rx - 3, ry - 3, C[2], 3);
            for (int i = 0; i < 16; i++) { var (u, v) = at(i, 17); x.fillStyle = C[3]; x.fillRect(u, v, 6, 1); x.fillRect(u + 4, v - 1, 5, 1); if (i % 2 != 0) x.fillRect(u + 8, v - 2, 3, 1); }   // glints
            for (int i = 0; i < 6; i++) { var (u, v) = at(i * 2 + 1, 13); x.fillStyle = C[4]; for (int j = 0; j < 7; j++) { x.fillRect(u, v, 3, 1); u += 2 + (i + j) % 2; v += (i + j) % 3 - 1; } }   // hairline cracks
            if (kind != 0) for (int i = 0; i < 7; i++) { var (u, v) = at(i + 2, 9); x.fillStyle = "#1c3a30"; x.fillRect(u, v, 1, 5); x.fillStyle = "#3c7c58"; x.fillRect(u + 1, v + 1, 1, 5); x.fillRect(u - 1, v + 2, 1, 4); }   // weed on its belly
          }
          ermCache[key] = c;
          return c;
        }
        static void ermLine(ErmRing r, double x, double y, double u0, double u1, double step, Action<double, double, int> f)   // f(px, py, i) along the ring
        {
          double R = r.R * PPU, F = ENEMIES["ermine"].rink.flat, n = Max(1, Round((u1 - u0) * PI * 2 * R * 0.88 / step));
          for (int i = 0; i <= n; i++) { double u = u0 + (u1 - u0) * i / n, g = r.a + r.w * u * PI * 2; f(Round(x + Cos(g) * R), Round(y + Sin(g) * R * F), i); }
        }
        static void ermPut(double rx, double ry, double x, double y, int kind, double a, double dx, double dy) { l.globalAlpha = Max(0, Min(1, a)); l.drawImage(ermFloe(rx, kind), x - rx - 4 + dx, y - ry - 4 + dy); l.globalAlpha = 1; }
        static void ermGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["ermine"].rink; var h = s.hero;
          foreach (var r in s.ermR) {
            double x = Round(X(r.x)), y = Round(Y(r.y)), rx = Round(r.R * PPU), ry = Round(rx * K.flat);
            if (x < -rx - 20 || x > W + rx + 20 || y < -ry - 40 || y > H + ry + 40) continue;
            if (r.st == "jump" || r.st == "cut" || r.st == "crack" || r.st == "heal") {
              double fade = r.st == "heal" ? 1 - r.t / 0.8 : 1, sh = r.st == "crack" ? (Floor(s.t * 40) % 2 != 0 ? 1 : -1) : 0; bool on = r.st != "heal" && Hypot((h.x - r.x) * PPU, (h.y + CONFIG.bog.foot - r.y) * PPU / K.flat) < rx, late = r.st == "crack" || (r.st == "cut" && r.u > 0.6);
              ermPut(rx, ry, x, y, 0, (r.st == "jump" ? 0.12 : r.st == "crack" ? 0.9 : 0.2 + r.u * 0.5) * fade, sh, 0);
              if (r.st == "jump" || r.st == "cut") {   // where he has still to go
                l.fillStyle = late ? (Floor(s.t * 10) % 2 != 0 ? "#ff5a4a" : "#ffd0c0") : "#ffffff"; l.globalAlpha = r.st == "jump" ? 0.5 : 0.85;
                ermLine(r, x, y, r.u, 1, 9, (u, v, i) => l.fillRect(u - 1, v - 1, 3, 2)); l.globalAlpha = 1;
              }
              l.globalAlpha = fade;
              if (r.u > 0) {
                l.fillStyle = "#f6fdff"; ermLine(r, x + sh, y, 0, r.u, 3, (u, v, i) => { l.fillRect(u - 2, v - 3, 4, 2); if (i % 4 == 0) l.fillRect(u - 1, v - 4, 2, 1); });
                l.fillStyle = r.st == "heal" ? "#5c86b0" : "#16385a"; ermLine(r, x + sh, y, 0, r.u, 3, (u, v, i) => l.fillRect(u - 2, v - 1, 4, 3));
                l.fillStyle = "#6fb2e0"; ermLine(r, x + sh, y, 0, r.u, 3, (u, v, i) => l.fillRect(u - 2, v + 2, 4, 1));
              }
              if (r.st == "crack") for (int i = 0; i < 9; i++) { double g = i * 0.7 + r.n, n = Round(rx * 0.75 * Min(1, r.t / K.crack + 0.2)); l.fillStyle = "#2f5f8c"; for (double j = Round(rx * 0.12); j < n; j += 3) l.fillRect(Round(x + sh + Cos(g + Sin(j * 0.2 + i) * 0.12) * j), Round(y + Sin(g + Sin(j * 0.2 + i) * 0.12) * j * K.flat), 3, 1); }   // cracks run through it
              if (on && late && r.st == "cut" && !s.over) { l.globalAlpha = 0.25 + 0.2 * Sin(s.t * 20); pxEllipse(l, x, y, rx - 4, ry - 4, "#ff5a4a", 2); }
              l.globalAlpha = 1;
              continue;
            }
            double q = r.st == "freeze" ? r.t / K.freeze : 0;
            ermPut(rx, ry, x, y, 2, q > 0.6 ? (1 - q) / 0.4 : 1, 0, 0);
            if (r.st != "freeze") for (int i = 0; i < 3; i++) { double k = (s.t * 0.7 + i / 3.0) % 1; l.globalAlpha = 0.6 * (1 - k); l.fillStyle = "#9fd0f0"; for (int j = 0; j < 14; j++) { double g = j / 14.0 * PI * 2; if ((j + i) % 4 != 0) l.fillRect(Round(x + (i - 1) * rx * 0.3 + Cos(g) * rx * 0.3 * k), Round(y + 5 + ((i * 2) % 3 - 1) * ry * 0.22 + Sin(g) * ry * 0.3 * k), 3, 1); } l.globalAlpha = 1; }   // rings on the water
            if (r.st == "freeze") ermPut(rx, ry, x, y, 0, q > 0.6 ? (1 - q) / 0.4 : q / 0.6, 0, 0);
            if (r.st == "tip") {   // the floe goes over about its long axis
              double k = Min(1, r.t / K.tip), g = Pow(k, 0.8) * PI, c = Cos(g); var img = ermFloe(rx, c > 0 ? 0 : 1); double hh = Max(4, Round(img.height * Abs(c))), up = Round(Sin(g) * 20), thick = Round(3 + Sin(g) * 6), end = k > 0.8 ? (1 - k) / 0.2 : 1, hf = Floor(hh / 2);
              l.globalAlpha = end;
              for (double i = thick; i > 0; i -= 2) l.drawImage(ermFloe(rx, 1), x - rx - 4, y - hf - up + i, img.width, hh);
              l.drawImage(img, x - rx - 4, y - hf - up, img.width, hh); l.globalAlpha = 1;
            }
          }
        }
        static void ermAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["ermine"].rink;
          foreach (var e in s.enemies) {
            if (e.dead || !T(ENEMIES[e.type].rink) || !T(e.state)) continue;
            double x = X(e.x), y = Y(e.y) + e.r;
            if (e.state == "ermcut") {   // snow from under the blade
              var (gx, gy) = ermHead(s, e);
              for (int i = 0; i < 9; i++) { double k = (s.t * 3.4 + hash(i, 83)) % 1, d = k * (13 + i % 4 * 5); l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#ffffff" : "#a8d8f4"; l.fillRect(Round(x - gx * d + gy * (i % 3 - 1) * 4 * k), Round(y + 2 - gy * d * 0.74 - Sin(k * PI) * (5 + i % 3 * 3)), 2, 2); }
            } else if (e.state == "ermslip") {   // whirling away
              double q = e.stateT / K.slip;
              for (int j = -1; j <= 1; j++) for (int i = 0; i < 8; i++) { double d = 12 + i * 6 * q; l.globalAlpha = (1 - i / 8.0) * 0.9 * q; l.fillStyle = i % 2 != 0 ? "#8ccaf0" : "#ffffff"; l.fillRect(Round(x - e.ermDX * d - e.ermDY * j * 8) - 2, Round(y - e.ermDY * d + e.ermDX * j * 6) - 1, 4, 2); }
              for (int i = 0; i < 10; i++) { double g = s.t * 16 + i * 0.63, R = 20 + i % 2 * 5; l.globalAlpha = 0.8 * q; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#a8d8f4"; l.fillRect(Round(x + Cos(g) * R) - 1, Round(y + Sin(g) * R * 0.6) - 1, 3, 2); }
            } else if (e.state == "ermdown") dazeStars(x + 14, y - 22, s.t, e.elite ? 2 : 1);
            l.globalAlpha = 1;
          }
        }
        static void ermCard(double x, double y, double n, bool six)   // n in tenths
        {
          l.fillStyle = "#1c1020"; l.fillRect(x - 1, y + 7, 3, 10); l.fillStyle = "#b07a44"; l.fillRect(x, y + 8, 1, 8);
          l.fillStyle = "#1c1020"; l.fillRect(x - 10, y - 8, 21, 16); l.fillStyle = six ? "#ffd84a" : "#f4f0ff"; l.fillRect(x - 9, y - 7, 19, 14); l.fillStyle = six ? "#d8483c" : "#3c5aa8"; l.fillRect(x - 8, y - 6, 17, 12);
          digits(x - 3, y - 3, Floor(n / 10), "#ffffff"); l.fillStyle = "#120a1c"; l.fillRect(x - 1, y + 1, 3, 4); l.fillStyle = "#ffffff"; l.fillRect(x, y + 2, 1, 2); digits(x + 5, y - 3, n % 10, "#ffffff");
        }
        static void ermFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          if (f.type == "ermsplash") {   // the floe goes over, water flies up all round it
            double t = f.t, a = 1 - t / f.life, cx = X(f.x), cy = Y(f.y), R = f.r * PPU;
            for (int i = 0; i < 40; i++) { double g = i / 40.0 * PI * 2, v = 60 + i % 4 * 22, px = Round(cx + Cos(g) * (R + t * (16 + i % 3 * 12))), py = Round(cy + Sin(g) * (R + t * 14) * 0.74 - v * t + 170 * t * t), z = i % 3 != 0 ? 3 : 4; l.fillStyle = i % 2 != 0 ? "rgba(236,248,255," + a.toFixed(3) + ")" : "rgba(86,150,204," + a.toFixed(3) + ")"; l.fillRect(px - 1, py - 1, z, z); }
          } else if (f.type == "ermrose") {   // flowers onto the ice
            double k = Min(1, f.t / 0.45), a = f.t > f.life - 0.4 ? (f.life - f.t) / 0.4 : 1; l.globalAlpha = Max(0, a); l.drawImage(SP["ermrose"][(int)(f.k % 3)].n, Round(X(f.x) - 6 + (1 - k) * (f.k % 2 != 0 ? 40 : -40)), Round(Y(f.y) - 14 - (1 - k * k) * 90)); l.globalAlpha = 1;
          } else {   // the judges: three cards go up, one after another
            double cx = Round(X(f.x)), cy = Round(Y(f.y));
            for (int i = 0; i < 3; i++) { double t = f.t - i * 0.14; if (t <= 0) continue; double k = Min(1, t / 0.16), a = f.t > f.life - 0.35 ? Max(0, (f.life - f.t) / 0.35) : 1, m = f.six ? 60 : Min(59, Max(20, 32 + Round(f.n * 2.2) + (f.seed * 7 + i * 3) % 5 - 2)); l.globalAlpha = a; ermCard(cx + (i - 1) * 24, cy + Round((1 - k) * 14) - (k >= 1 && f.six ? Round(Abs(Sin(f.t * 7 + i)) * 4) : 0), m, f.six); l.globalAlpha = 1; }
          }
        }
    }
}
