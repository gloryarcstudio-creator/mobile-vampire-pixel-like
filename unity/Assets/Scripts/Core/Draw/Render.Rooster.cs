// render.js: Третьи петухи (C372): dawnEnd, dawnStrip, dawnGround, dawnAir, dawnCock, dawnFx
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
        // `dawnGround`: the light over the field, its line and the long shadows of those in it; `dawnAir`: smoke over the blinded, sparks at the line; `dawnCock`: the sun
        // and the cock at the edge of the screen; `dawnFx`: burns
        static (double x, double y, double q) dawnEnd(Game s, Rooster k, Func<double, double> X, Func<double, double> Y) {   // where the line crosses the hero's own way to the sun, on the screen, and how bright it all is
          var h = s.hero; var C = CONFIG.omen.rooster; double d = k.p - (h.x * k.ux + (h.y + CONFIG.bog.foot) * k.uy);
          return (X(h.x) + k.ux * d * PPU, Y(h.y + CONFIG.bog.foot) + k.uy * d * PPU, k.st == "out" ? Max(0, 1 - k.t / C.@out) : 1);
        }
        static void dawnStrip(Ctx2D c, double x, double y, Rooster k, double a, double b) {   // from `a` to `b` pixels before the line (the sun's side)
          double L = 900, tx = -k.uy * L, ty = k.ux * L;
          c.beginPath(); c.moveTo(x - k.ux * a + tx, y - k.uy * a + ty); c.lineTo(x - k.ux * a - tx, y - k.uy * a - ty); c.lineTo(x - k.ux * b - tx, y - k.uy * b - ty); c.lineTo(x - k.ux * b + tx, y - k.uy * b + ty); c.closePath(); c.fill();
        }
        static void dawnGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.rooster; var h = s.hero;
          if (k.st == "rest") return;
          if (k.st == "crow" && !k.on && !s.over) {   // this way
            double a = Atan2(-k.uy, -k.ux), hx = X(h.x), hy = Y(h.y + CONFIG.bog.foot), q0 = Min(1, k.t / 0.4);
            for (int i = 0; i < 4; i++) { double e = (i + s.t * 1.8) % 4, d = 20 + e * 13; l.globalAlpha = q0 * Min(1, Min(e * 2, (4 - e) * 0.9)); craneChevron(hx + Cos(a) * d, hy + Sin(a) * d, a, 6, "#6a2408", 5); craneChevron(hx + Cos(a) * d, hy + Sin(a) * d, a, 6, "#ffd45a", 2); }
            l.globalAlpha = 1;
          }
          if (!(k.n > 0)) return;
          var (x, y, q) = dawnEnd(s, k, X, Y); bool stand = k.st == "crow"; double p = 0.5 + 0.5 * Sin(s.t * 5);
          l.globalAlpha = q * 0.2; l.fillStyle = "#2a1050"; if (stand) dawnStrip(l, x, y, k, -900, 0);   // the night beyond it is deeper
          l.globalAlpha = q * 0.3; l.fillStyle = "#ffb040"; dawnStrip(l, x, y, k, 0, 1200);
          l.globalAlpha = q * 0.1; l.fillStyle = "#ffe8a0";
          for (int i = 0; i < 5; i++) {   // beams along the light
            double o = ((i * 97 + s.t * 6) % 480) - 240, w = 10 + i % 3 * 8, sx = -k.uy, sy = k.ux;
            l.beginPath(); l.moveTo(x + sx * o, y + sy * o); l.lineTo(x + sx * (o + w * 1.6), y + sy * (o + w * 1.6)); l.lineTo(x + sx * (o + w) - k.ux * 700, y + sy * (o + w) - k.uy * 700); l.lineTo(x + sx * (o + 4) - k.ux * 700, y + sy * (o + 4) - k.uy * 700); l.closePath(); l.fill();
          }
          l.fillStyle = "#3a1430"; l.globalAlpha = q * 0.3; l.beginPath();   // long shadows
          void shade(double wx, double wy, double er, double f) {
            double ex = X(wx), ey = Y(wy + f);
            if (wx * k.ux + (wy + f) * k.uy > k.p || ex < -40 || ey < -40 || ex > W + 40 || ey > H + 40) return;
            double r = er * PPU * 0.62, n = er * PPU * 4.6, nx = -k.uy, ny = k.ux;
            l.moveTo(ex + nx * r, ey + ny * r * 0.7); l.lineTo(ex - nx * r, ey - ny * r * 0.7); l.lineTo(ex + k.ux * n - nx * r * 0.7, ey + k.uy * n - ny * r * 0.5); l.lineTo(ex + k.ux * (n + r) , ey + k.uy * (n + r)); l.lineTo(ex + k.ux * n + nx * r * 0.7, ey + k.uy * n + ny * r * 0.5); l.closePath();
          }
          shade(h.x, h.y, h.r, CONFIG.bog.foot);
          foreach (var e in s.enemies) if (!(e.dead || e.under || e.prop || T(e.illusion))) shade(e.x, e.y, e.r, e.r * 0.8);
          l.fill();
          if (k.st == "noon" || k.st == "out") { l.globalAlpha = 1; return; }
          double wide = k.st == "flood" ? 3 : 1;
          void band(double w, double a, string c) { l.globalAlpha = q * a * (0.8 + 0.2 * p); l.fillStyle = c; dawnStrip(l, x, y, k, 0, w * wide); }
          band(30, 0.1, "#fff0b0"); band(16, 0.16, "#fff0b0"); band(6, 0.4, "#ffd45a");
          l.globalAlpha = q; l.fillStyle = "#7a2c10"; dawnStrip(l, x, y, k, -3, 0); l.fillStyle = "#fff6c8"; dawnStrip(l, x, y, k, 0, 2 * wide);
          l.fillStyle = "#ffd45a";
          for (int i = 0; i < 40; i++) {   // it shimmers: tongues of light over the line
            double o = (i - 20) * 17 + 8 * hash(i, 21), b = (s.t * 1.6 + hash(i, 23)) % 1, z = 3 + 9 * b * wide;
            l.globalAlpha = q * (1 - b); l.fillRect(Round(x - k.uy * o + k.ux * z), Round(y + k.ux * o + k.uy * z), 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void dawnAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.rooster;
          if (k.st == "rest" || !(k.n > 0)) return;
          foreach (var e in s.enemies) {
            if (e.dead || e.under) continue;
            bool blind = e.dwnB > s.t, at = s.t - e.dwnH < 0.1;
            if (!blind && !at) continue;
            double x = X(e.x), y = Y(e.y);
            if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
            if (blind) for (int i = 0; i < 3; i++) { double b = (s.t * 1.3 + i / 3.0 + e.id * 0.37) % 1; l.globalAlpha = (1 - b) * 0.75; l.fillStyle = i != 0 ? "#f0e4f4" : "#ffb050"; l.fillRect(Round(x + (i - 1) * 4 + Sin(b * 6 + i) * 2), Round(y - e.r * PPU - b * 13), 2, 2); }
            else for (int i = 0; i < 3; i++) { double b = (s.t * 3 + i / 3.0 + e.id * 0.29) % 1; l.globalAlpha = 1 - b; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(x - k.ux * e.r * PPU + (i - 1) * 3 - k.uy * (i - 1) * 3), Round(y + e.r * 0.8 * PPU - k.uy * e.r * PPU - b * 9), 2, 2); }
          }
          l.globalAlpha = 1;
        }
        static void dawnCock(Game s, Func<double, double, double, (double, double)> spot) {   // at the edge of the screen, over the night
          var k = s.rooster; var C = CONFIG.omen.rooster;
          if (k.st == "rest") return;
          var (ex, ey) = spot(W / 2 - k.ux * 2000, H / 2 - k.uy * 2000, 36); double q = k.st == "out" ? Max(0, 1 - k.t / C.@out) : 1, off = (1 - k.up) * 40 - 4, gone = 1 - q;
          double sx = ex - k.ux * off, sy = ey - k.uy * off, sun = k.st == "crow" ? k.up : 1;
          l.globalCompositeOperation = "lighter"; glow(sx, sy, 58, "rgba(255,190,90,A)", 0.55 * sun * q); l.globalCompositeOperation = "source-over";
          spr("dwnsun", Floor(s.t * 5), sx, sy, false, false, Min(1, k.t * 3 + (k.st == "crow" ? 0 : 1)) * q);
          double fly = k.st == "crow" && k.t < 0.5 ? 1 - k.t / 0.5 : k.st == "out" ? gone * 1.6 : 0; bool flip = ex > W / 2;
          double last = C.rise + (k.n - 1) * C.gap, since = k.st == "crow" ? k.n > 0 ? k.t - last : 9 : k.st == "flood" ? k.t : k.st == "noon" ? k.t + 0.5 : 9, till = k.st == "crow" ? C.rise + k.n * C.gap - k.t : 9;
          double f = fly > 0 ? 5 + Floor(s.t * 14) % 2 : since < 1.1 ? 3 + Floor(s.t * 16) % 2 : till < 0.35 ? 2 : Floor(s.t * 1.4) % 2;
          double cx = ex + (flip ? 1 : -1) * fly * 60, cy = ey + 6 - fly * 34;
          if (since < 1.1) for (int i = 0; i < 3; i++) {   // «Ку-ка-ре-ку!»
            double b = since * 1.5 - i * 0.22; if (b <= 0 || b >= 1) continue;
            double m = flip ? PI : 0, r = 8 + 34 * b; l.globalAlpha = 1 - b;
            for (int j = 0; j < 2; j++) { l.strokeStyle = j == 0 ? "#6a2408" : "#fff2b0"; l.lineWidth = j == 0 ? 4 : 2; l.beginPath(); l.arc(cx + (flip ? -9 : 9), cy - 16, r, m - 0.55 + (flip ? 0.3 : -0.3), m + 0.55 + (flip ? 0.3 : -0.3)); l.stroke(); }
          }
          l.globalAlpha = 1;
          spr("rooster", f, Round(cx), Round(cy), flip, false, k.st == "out" ? Min(1, q * 2) : 1);
        }
        static void dawnFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y);
          if (f.type == "dwnshot") {
            l.globalAlpha = 1 - k; l.fillStyle = "#fff2b0"; if (k < 0.4) { l.fillRect(Round(x) - 4, Round(y), 9, 1); l.fillRect(Round(x), Round(y) - 4, 1, 9); }
            for (int i = 0; i < 4; i++) { l.fillStyle = i % 2 != 0 ? "#ff9a3c" : "#ffffff"; l.fillRect(Round(x + (i - 1.5) * 3), Round(y - 12 * e - (i % 2) * 3), 2, 2); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "dwnsear") {   // it smokes, a tongue of fire licks up
            for (int i = 0; i < 4; i++) { double d = (hash(i, 31 + f.seed) - 0.5) * f.r * PPU * 1.6; l.globalAlpha = (1 - k) * 0.9; l.fillStyle = i == 0 ? "#ffe27a" : i == 1 ? "#ff9a3c" : i == 2 ? "#ff6a2a" : "#8a6a80"; l.fillRect(Round(x + d), Round(y + f.r - (8 + 12 * hash(i, 33 + f.seed)) * e), 2, i == 3 ? 2 : 3); }
            l.globalAlpha = 1; return;
          }
          double r = f.r * PPU; bool big = f.k > 0;   // the light goes through it: a flash, ash flies off along the light
          if (k < 0.4) {
            double b = 1 - k / 0.4; l.globalCompositeOperation = "lighter"; glow(x, y, r * (big ? 2.6 : 1.7), "rgba(255,206,110,A)", (big ? 0.5 : 0.4) * b); l.globalCompositeOperation = "source-over";
            if (big) { l.globalAlpha = b; l.fillStyle = "#ffffff"; l.fillRect(Round(x - r * 1.6), Round(y) - 1, Round(r * 3.2), 2); l.fillRect(Round(x) - 1, Round(y - r * 1.6), 2, Round(r * 3.2)); }
          }
          for (int i = 0; i < (big ? 9 : 6); i++) {
            double o = (hash(i, 41 + f.seed) - 0.5) * r * 1.8, d = (10 + 30 * hash(i, 43 + f.seed)) * e; l.globalAlpha = Min(1, (1 - k) * 1.8); l.fillStyle = i % 4 == 0 ? "#ffe27a" : i % 4 == 1 ? "#ff8a3a" : i % 4 == 2 ? "#5a4058" : "#a08aa0";
            l.fillRect(Round(x - Sin(f.a) * o + Cos(f.a) * d), Round(y + Cos(f.a) * o + Sin(f.a) * d - 5 * Sin(k * PI)), 2, 2);
          }
          l.globalAlpha = 1;
        }
    }
}
