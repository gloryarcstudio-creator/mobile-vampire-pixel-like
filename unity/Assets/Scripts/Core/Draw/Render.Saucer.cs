// render.js: Яблочко на блюдечке (C353): sauSpot, sauGround, sauFruit, sauFx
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
        // `sauGround`: the painted saucer, sinking on the side he runs to; `sauFruit`: the apple on it, then in his hand
        static (double x, double y) sauSpot(Game s, Saucer k, Func<double, double> X, Func<double, double> Y, double x, double y) {   // where a place on the saucer is on the screen
          var C = CONFIG.props.saucer;
          return (X(s.hero.x) + x * PPU, Y(s.hero.y + CONFIG.bog.foot) + y * C.squash * PPU * (1 + 0.08 * k.ty) + x * k.tx * PPU * 0.08);
        }
        static void sauGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.sau; var C = CONFIG.props.saucer; var h = s.hero; var img = SP["sauplate"][0].n; double w = img.width, hgt = img.height;
          double z = k.st == "lay" ? Min(1, k.t / C.lay * 1.15) : 1, q = 1 - (1 - z) * (1 - z), a = k.st == "bite" ? 1 - k.t / C.bite : k.left < C.late ? 0.62 + 0.38 * Cos(k.left * (k.left < 1 ? 16 : 8)) : 1;
          double cx = Round(X(h.x)), cy = Round(Y(h.y + CONFIG.bog.foot)), H1 = hgt * q * (1 + 0.08 * k.ty), n = 17;
          pxEllipse(l, cx + 2, cy + 7 * q, C.r * PPU * q, C.r * PPU * C.squash * q, $"rgba(14,12,40,{(0.3 * a).toFixed(3)})");
          l.globalAlpha = 0.72 * a;
          for (double x = 0; x < w; x += n) {   // in strips, each a pixel lower or higher: it leans
            double b = Min(n, w - x), x0 = Round(cx + (x - w / 2) * q), x1 = Round(cx + (x + b - w / 2) * q);
            l.drawImage(img, x, 0, b, hgt, x0, Round(cy - H1 * 0.476 + (x + b / 2 - w / 2) * k.tx * q * 0.08), x1 - x0, Round(H1));
          }
          l.globalAlpha = 1;
          if (k.st != "roll") return;
          double u = s.t - k.at;
          if (u < 0.4) {   // the rim still rings where it was struck
            double g = Atan2(k.ay, k.ax), W1 = 0.35 + u * 2.2, R0 = C.r * PPU;
            l.globalAlpha = 1 - u / 0.4;
            for (int i = 0; i < 2; i++) { double f = i == 0 ? 0.98 : 1.04 + u * 0.3; l.strokeStyle = i == 0 ? "#ffffff" : "#7fb0ff"; l.lineWidth = i == 0 ? 3 : 1; l.beginPath(); l.ellipse(cx, cy, R0 * f, R0 * C.squash * f, 0, g - W1, g + W1); l.stroke(); }
            l.globalAlpha = 1;
          }
          double v = Hypot(k.vx, k.vy);   // the faster, the longer its trace on the glaze
          if (v > C.least) for (int i = 1; i < 9; i++) {
            var (x, y) = sauSpot(s, k, X, Y, k.x - k.vx * 0.022 * i, k.y - k.vy * 0.022 * i);
            l.globalAlpha = Min(1, v / 200) * (1 - i / 9.0) * 0.6; l.fillStyle = k.ripe ? (i % 2 != 0 ? "#ffd45a" : "#ff8a5a") : i % 2 != 0 ? "#e8f4a0" : "#a8cc50";
            double r = Max(1, Round(sauSize(k) * 0.55 * (1 - i / 10.0))); l.fillRect(Round(x) - r, Round(y) - r + 1, r * 2, Max(1, r * 2 - 2));
          }
          l.globalAlpha = 1;
        }
        static void sauFruit(Game s, Saucer k, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.saucer; double j = sauJuice(k); int z = j >= 1 ? 2 : j >= 0.45 ? 1 : 0; double f = z * 8 + ((Round(k.rot / (PI / 4)) % 8) + 8) % 8, rp = z == 2 ? 15.5 : z == 1 ? 13.5 : 11.5;
          var (x, y) = sauSpot(s, k, X, Y, k.x, k.y);
          if (k.st == "bite") {   // up into his hand, and he bites
            double q = Min(1, k.t / C.bite / 0.55), hx = X(s.hero.x) + (s.hero.facing < 0 ? -9 : 9), hy = Y(s.hero.y) - 6 - heroUp(s);
            x += (hx - x) * q; y += (hy - y) * q - Sin(q * PI) * 26;
            spr(q < 0.7 ? "sauapple" : "saubite", q < 0.7 ? f : q < 1 ? 0 : 1, x, y); return;
          }
          double u = k.st == "lay" ? Min(1, k.t / C.lay) : 1, up = u < 0.35 ? 60 * (1 - u / 0.35) : u < 0.75 ? Sin((u - 0.35) / 0.4 * PI) * 9 : 0;   // it drops onto it and hops once
          pxEllipse(l, x, y + 1, rp * 0.85, rp * 0.4, "rgba(20,26,80,0.42)");
          if (k.ripe) { l.globalCompositeOperation = "lighter"; glow(x, y - rp * 0.8, 30, "rgba(255,170,70,A)", 0.4 + 0.12 * Sin(s.t * 7)); l.globalCompositeOperation = "source-over"; }
          spr("sauapple", f, x, y - rp * 0.8 - up, false, s.t - k.rowAt < 0.05);
          if (k.ripe && s.t % 0.9 < 0.14) { double gx = Round(x + rp * 0.4), gy = Round(y - rp * 1.3); l.fillStyle = "#ffffff"; l.fillRect(gx - 2, gy, 5, 1); l.fillRect(gx, gy - 2, 1, 5); }
        }
        static void sauFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = Round(X(f.x)), y = Round(Y(f.y));
          if (f.type == "sauhit") {   // juice, thrown the way it rolls
            l.globalAlpha = Min(1, (1 - k) * 2);
            for (int i = 0; i < 9; i++) { double a = f.a + (hash(i, 61) - 0.5) * 2.2, v = (8 + 18 * hash(i, 67)) * e; l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? "#ffe27a" : "#ff8a5a"; l.fillRect(Round(x + Cos(a) * v), Round(y - 4 + Sin(a) * v * 0.8 - Sin(k * PI) * 7), i % 3 != 0 ? 2 : 3, 2); }
            if (k < 0.4) { double r = 4 + 9 * k; l.fillStyle = "#ffffff"; l.fillRect(x - Round(r), y - 4, Round(r) * 2, 1); l.fillRect(x, y - 4 - Round(r), 1, Round(r) * 2); }
          } else if (f.type == "sauclang") {   // the porcelain rings: rings from the rim, notes off it
            l.globalCompositeOperation = "lighter"; if (k < 0.4) glow(x, y - 4, 34, "rgba(150,200,255,A)", 0.8 * (1 - k / 0.4)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 2; i++) { double q = Min(1, k * 1.25 - i * 0.22); if (q <= 0) continue; double r = f.r * PPU * (0.25 + 0.85 * q); l.globalAlpha = 0.95 * (1 - q); l.strokeStyle = i != 0 ? "#6f9cf4" : "#ffffff"; l.lineWidth = i != 0 ? 1 : 2; l.beginPath(); l.ellipse(x, y, r, r * CONFIG.props.saucer.squash, 0, 0, PI * 2); l.stroke(); }
            l.globalAlpha = 1 - k; for (int i = 0; i < 7; i++) { double a = f.a + (i - 3) * 0.32, v = 10 + 30 * e; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#4f7cdc"; l.fillRect(Round(x + Cos(a) * v), Round(y + Sin(a) * v * 0.8), 2, 2); }
          } else if (f.type == "sauripe") {
            l.globalCompositeOperation = "lighter"; glow(x, y - 12, 46, "rgba(255,190,80,A)", 0.9 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k; for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, v = 12 + 30 * e; l.fillStyle = i % 2 != 0 ? "#ffe88a" : "#ff6a4a"; l.fillRect(Round(x + Cos(a) * v) - 1, Round(y - 12 + Sin(a) * v), 3, 3); }
          } else {   // eaten: juice and pips, the core over his shoulder
            l.globalAlpha = Min(1, (1 - k) * 2.2);
            for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + 0.3, v = (5 + 9 * hash(i, 71)) * e; l.fillStyle = i % 3 == 0 ? "#4a2414" : i % 3 == 1 ? "#fff3cf" : "#ff8a5a"; l.fillRect(Round(x + Cos(a) * v), Round(y - 8 + Sin(a) * v + k * k * 16), 2, 2); }
            l.globalAlpha = 1; spr("saubite", 2, x - 26 * k, y - 10 - Sin(Min(1, k * 1.3) * PI) * 22 + k * 14, false, false, Min(1, (1 - k) * 3));
            if (T(f.n) && k < 0.5) { l.globalCompositeOperation = "lighter"; glow(x, y - 4, 40, "rgba(255,190,80,A)", 0.7 * (1 - k * 2)); l.globalCompositeOperation = "source-over"; }
          }
          l.globalAlpha = 1;
        }
    }
}
