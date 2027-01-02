// render.js: Элита-несмеяна (C394): wepPud, wepGround, wepHead, wepGear, wepLying, wepHaha, wepAir, wepDrops, wepRing, wepFx, wepSigns, wepHero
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
        // Элита-несмеяна (Sim.Weep.cs). `wepGround`: her tears on the ground, and where the next will fall, the ring of her howl; `wepGear`: her kokoshnik, the streams from her eyes; `wepLying`: on her back, kicking with
        // laughter; `wepAir`: a tear on its way, «ХА-ХА» over all who laugh; `wepFx`: splashes, heels in the air, the howl; `wepSigns`: over her head how merry she is; `wepHero`: he skids on his back
        static readonly string[] WEP_C = { "#0e2c5e", "#2a78d8", "#6ab8ff", "#d4f0ff" };
        static readonly double wepFoot = CONFIG.bog.foot * PPU;
        static readonly (double o, string c)[] WEPLAY = { (2, "#0e2c5e"), (0, "#2a78d8"), (-3, "#3f92ec") };
        static readonly (double x, double y, double k)[] wepL = new (double, double, double)[6];
        static void wepPud(double x, double y, double r, double seed, double t) {   // a puddle of a few lobes, light running over it
          wepL[0] = (0, 0, 0.78); for (int i = 0; i < 5; i++) { double a = i * 1.2566 + hash(seed, i) * 0.7; wepL[i + 1] = (Cos(a) * r * 0.5, Sin(a) * r * 0.38, 0.4 + 0.14 * hash(seed, i + 7)); }
          foreach (var (o, c) in WEPLAY) foreach (var (u, v, k) in wepL) { double w = r * k + o; if (w > 1) pxEllipse(l, x + u, y + v, Round(w), Max(1, Round(w * 0.74)), c); }
          if (r < 8) return;
          for (int i = 0; i < 4; i++) { double q = (t * 0.45 + i / 4.0 + hash(seed, 3)) % 1, u = (q - 0.5) * r * 1.3, v = (hash(seed, i + 11) - 0.5) * r * 0.8, w = Round(r * 0.34 * Sin(q * PI)); if (w > 1) { l.fillStyle = i % 2 != 0 ? WEP_C[2] : WEP_C[3]; l.fillRect(Round(x + u - w / 2), Round(y + v), w, 1); l.fillRect(Round(x + u - w / 4), Round(y + v) + 1, (int)w >> 1, 1); } }
          l.fillStyle = "#ffffff"; l.fillRect(Round(x - r * 0.42), Round(y - r * 0.3), 4, 2); l.fillRect(Round(x - r * 0.42) - 2, Round(y - r * 0.3) + 2, 2, 2);
        }
        static void wepGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["weep"];
          foreach (var f in s.fx) if (f.type == "wepskid") {   // the wet track of his skid
            double q = f.t / f.life; l.globalAlpha = 0.8 * (1 - q); for (int i = 0; i < 9; i++) { double d = i / 8.0 * K.v * CONFIG.hero.speed * K.skid * PPU * 0.8 * Min(1, q * 1.6), x = X(f.x) + f.ux * d, y = Y(f.y) + wepFoot + f.uy * d; for (int m = -3; m <= 3; m += 6) { l.fillStyle = i % 2 != 0 ? WEP_C[2] : WEP_C[3]; l.fillRect(Round(x - f.uy * m) - 1, Round(y + f.ux * m), 4, 2); } } l.globalAlpha = 1;
          }
          foreach (var p in s.wepPuds) {
            double x = Round(X(p.x)), y = Round(Y(p.y)), R = K.r * PPU;
            if (p.t <= 0) {   // a tear is coming: its shadow, and a ring that draws in
              double q = Max(0, Min(1, 1 + p.t / K.air)); if (p.t < -K.air) continue;
              pxEllipse(l, x, y, Round(4 + 8 * q), Round(3 + 5 * q), "rgba(8,16,44,0.45)"); double r = R * (1.7 - 0.7 * q); l.fillStyle = WEP_C[3]; for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2 + s.t; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * 0.78) - 1, 3, 2); } continue;
            }
            double left = K.life - p.t, k = Min(1, 0.4 + p.t / 0.2 * 0.6) * (left < 1.2 ? 0.25 + 0.75 * left / 1.2 : 1) * (p.t < 0.45 ? 1 + 0.12 * Sin(p.t * 22) : 1);
            if (left < 0.4) l.globalAlpha = Max(0, left / 0.4); wepPud(x, y, R * k, p.id % 89, s.t); l.globalAlpha = 1;
          }
          foreach (var e in s.enemies) if (e.wepSt == "wail" && !e.dead) {
            double q = 1 - Max(0, e.wepK) / K.wind, x = X(e.x), y = Y(e.y), R = K.wail * PPU; bool late = q > 0.6 && Floor(s.t * 12) % 2 != 0; l.globalAlpha = 0.16 + 0.12 * q; l.fillStyle = "#3a78e0"; l.beginPath(); l.ellipse(x, y, R * q, R * q, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1;
            l.fillStyle = late ? "#ffffff" : "#7cc4ff"; for (int i = 0; i < 60; i++) { double a = i / 60.0 * PI * 2 + s.t * 0.4; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R) - 1, 4, 3); }
          }
        }
        static (double ox, double hy) wepHead(Foe a, double k) { var (ox, hy) = soloHead(Or(a.spr, ENEMIES[a.type].sprite)); return (ox * k, hy * k); }
        static void wepGear(Game s, Foe a, double sx, double top, double dw, double dh, double k, bool flip, bool ice) {   // the kokoshnik, and three streams
          var (ox, hy) = wepHead(a, k); double dir = flip ? -1 : 1, x = Round(sx + dir * ox), y = Round(top + hy); bool cry = a.wepSt == "cry", wail = a.wepSt == "wail";
          spr("wepkok", !ice && Floor(s.t * 3 + a.phase) % 5 == 0 ? 1 : 0, x, y - 2, false);
          if (ice || !cry && !wail) return;
          double ey = y + Round(Min(13, dh * 0.28)), n = wail ? 10 : 6, far = wail ? 36 : 24;
          for (int j = 0; j < 3; j++) for (int i = 0; i < n; i++) {
            double q = (s.t * 1.7 + i / n + j * 0.13) % 1, m = j == 0 ? -1 : j == 1 ? 1 : dir * 0.35, u = x + m * (4 + far * q), v = ey - Sin(Min(1, q * 1.5) * PI) * (wail ? 12 : j < 2 ? 6 : 2) + q * q * dh * 0.6, g = q < 0.15 ? 2 : 3;
            l.fillStyle = WEP_C[0]; l.fillRect(Round(u) - 1, Round(v) - 1, g + 2, g + 2); l.fillStyle = i % 3 != 0 ? WEP_C[2] : "#ffffff"; l.fillRect(Round(u), Round(v), g, g);
          }
        }
        static void wepLying(Game s, Foe a, HtmlCanvas img, double sx, double top, double dw, double dh, double k, bool flip, bool ice) {   // flat on her back, kicking
          var K = CONFIG.elite.traits["weep"]; double q = Min(1, (K.fun - a.wepK) / 0.25), w = ice ? 0 : s.t * 23, sd = flip ? 1 : -1, ang = sd * q * PI / 2 + (q == 1 ? Sin(w) * 0.16 : 0), up = Sin(q * PI) * 14 + (q == 1 ? Abs(Sin(w / 2)) * 3 : 0);
          var (ox, hy) = wepHead(a, k); double cx = Round(sx), cy = Round(top + dh * (0.5 + 0.28 * q) - up);
          l.save(); l.translate(cx, cy); l.rotate(ang); l.drawImage(img, -Floor(dw / 2), -Floor(dh / 2), dw, dh); l.translate(Round((flip ? -1 : 1) * ox), Round(-dh / 2 + hy) - 2); var c = SP["wepkok"][(int)(Floor(s.t * 6) % 2)]; l.drawImage(c.n, -Floor(c.w / 2.0), -Floor(c.h / 2.0)); l.restore();
        }
        static void wepHaha(Game s, double x, double y, double seed, int n, double r) { for (int i = 0; i < n; i++) { double z = s.t * 1.3 + i / (double)n + hash(seed, 2), q = z % 1, a = -PI / 2 + (hash(seed + i, Floor(z)) - 0.5) * 2.2; l.globalAlpha = Min(1, (1 - q) * 3); spr("wepha", i % 2, x + Cos(a) * r * (0.3 + q), y + Sin(a) * r * (0.3 + q * 0.9), false); l.globalAlpha = 1; } }
        static void wepAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["weep"];
          foreach (var p in s.wepPuds) if (p.t <= 0 && p.t > -K.air) { double q = 1 + p.t / K.air, x = X(p.sx + (p.x - p.sx) * q), y = Y(p.sy + (p.y - p.sy) * q) - 14 * (1 - q) - Sin(q * PI) * 46; for (int i = 1; i < 4; i++) { double u = Max(0, q - i * 0.07); l.fillStyle = i % 2 != 0 ? WEP_C[2] : WEP_C[3]; l.fillRect(Round(X(p.sx + (p.x - p.sx) * u)) - 1, Round(Y(p.sy + (p.y - p.sy) * u) - 14 * (1 - u) - Sin(u * PI) * 46) - 4, 4 - i, 4 - i); } spr("weptear", Floor(s.t * 14) % 2, x, y - 6, false); }
          foreach (var e in s.enemies) { if (e.dead) continue; if (e.wepSt == "fun") wepHaha(s, X(e.x), Y(e.y) - 14, e.id % 71, 4, 34); else if (e.wepHa > s.t && !T(e.under)) wepHaha(s, X(e.x), Y(e.y) - 14, e.id % 71, 1, 14); }
          foreach (var f in s.fx) if (f.type.StartsWith("wep", StringComparison.Ordinal)) wepFx(s, f, X, Y);
        }
        static void wepDrops(double x, double y, double r, double q, int n, double seed, double h) { double e = 1 - (1 - q) * (1 - q); for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + hash(seed, i), d = r * (0.45 + 0.6 * hash(seed + i, 4)) * e, z = Sin(Min(1, q * 1.1) * PI) * h * (0.5 + hash(i, 8)), g = i % 3 != 0 ? 3 : 4; l.globalAlpha = Min(1, (1 - q) * 2.6); l.fillStyle = WEP_C[0]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8 - z) - 1, g + 2, g + 2); l.fillStyle = i % 2 != 0 ? WEP_C[2] : WEP_C[3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - z), g, g); } l.globalAlpha = 1; }
        static void wepRing(double x, double y, double q, double r0, double w, string c, double k) { double r = r0 * (1 - (1 - q) * (1 - q)); if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r * k, 0, 0, PI * 2); l.stroke(); } l.globalAlpha = 1; l.lineWidth = 1; }
        static void wepFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y), P = f.r * PPU;
          if (f.type == "wepsplash") { wepRing(x, y, q, P * 1.35, 3, WEP_C[2], 0.8); wepRing(x, y, q, P * 1.05, 2, "#ffffff", 0.8); wepDrops(x, y, P * 1.2, q, 14, f.seed, 26); return; }
          if (f.type == "weptrip") { wepDrops(x, y + 7, 17, q, 8, f.seed, 16); l.globalAlpha = 1 - q; l.fillStyle = "#ffffff"; for (int i = 0; i < 5; i++) { double d = 6 + i * 5 * e, m = i % 2 != 0 ? 3 : -3; l.fillRect(Round(x - f.ux * d + m * f.uy), Round(y + 7 - f.uy * d + m * f.ux), 4, 2); } l.globalAlpha = 1; return; }
          if (f.type == "wepskid") { wepDrops(x, y + wepFoot, 26, q, 12, 5, 24); return; }
          if (f.type == "wepfun") {
            l.globalCompositeOperation = "lighter"; glow(x, y - 6, P, "rgba(255,220,110,A)", 0.55 * (1 - q)); l.globalCompositeOperation = "source-over";
            wepRing(x, y, q, P, 6, "#a05a10", 1); wepRing(x, y, q, P, 3, "#ffe070", 1); wepRing(x, y, q, P * 0.86, 2, "#ffffff", 1);
            for (int i = 0; i < 22; i++) { double a = i * 2.39996, d = P * 0.75 * e * (0.4 + 0.6 * hash(i, 5)), z = Sin(q * PI) * 26, u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.8 - z); l.globalAlpha = Min(1, (1 - q) * 3); l.fillStyle = "#7a4208"; l.fillRect(u - 3, v - 3, 6, 7); l.fillStyle = Floor(q * 14 + i) % 3 != 0 ? "#ffd23c" : "#fff6c8"; l.fillRect(u - 2, v - 2, 4, 5); } l.globalAlpha = 1; return;
          }
          if (f.type == "wepwail") { wepRing(x, y, q, P, 7, "#0e2c5e", 1); wepRing(x, y, q, P, 4, "#7cc4ff", 1); wepRing(x, y, q, P * 0.8, 3, "#d4f0ff", 1); wepRing(x, y, q, P * 0.6, 2, "#7cc4ff", 1); wepDrops(x, y, P, q, 30, f.seed, 22); }
        }
        static void wepSigns(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) {
            if (e.dead || !T(e.wepSt)) continue;
            var sp = SP[Or(e.spr, ENEMIES[e.type].sprite)][0]; bool fun = e.wepSt == "fun", wail = e.wepSt == "wail"; double k = (sp.w > 24 ? 1.5 : 2) * Or(e.grow, 1), x = Round(X(e.x)), y = Round(Y(e.y) - sp.h * k / 2 - (k - 1) * 4 - 31), q = Min(1, e.wepJ / e.wepNd), f = fun ? 5 : wail ? 0 : Min(4, 1 + Floor(q * 3.99));
            bool late = e.wepSt == "cry"; if (late) foreach (var p in s.wepPuds) if (p.of == e.id && !(CONFIG.elite.traits["weep"].life - p.t < 1.6)) { late = false; break; }
            double sh = fun ? Round(Sin(s.t * 22) * 2) : wail ? Floor(s.t * 20) % 2 : 0;
            spr("wepface", f, x, y + (fun ? Round(sp.h * k * 0.4) : 0) + sh, false); if (fun || wail) continue;
            l.fillStyle = "#1c1030"; l.fillRect(x - 21, y + 11, 42, 8); l.fillStyle = late && Floor(s.t * 9) % 2 != 0 ? "#a03048" : "#2a4a88"; l.fillRect(x - 19, y + 13, 38, 4); double w = Round(38 * q); if (w > 0) { l.fillStyle = q < 0.5 ? "#7cc4ff" : "#ffc83c"; l.fillRect(x - 19, y + 13, w, 4); l.fillStyle = "#ffffff"; l.fillRect(x - 19, y + 13, w, 1); } l.fillStyle = "#1c1030"; l.fillRect(x, y + 13, 1, 4);
          }
        }
        static void wepHero(Game s, double sx, double sy) {   // on the seat of his trousers, feet first
          double q = 1 - s.wepT / CONFIG.elite.traits["weep"].skid, sd = s.wepUx < 0 ? 1 : -1, a = sd * Min(1, q * 5) * PI / 3 * Min(1, (1 - q) * 5 + 0.2), w = Floor(s.t * 24) % 2; var im = SP[heroSprite(s)][4];
          for (int i = 0; i < 8; i++) { double u = (s.t * 4 + i / 8.0) % 1, m = i % 2 != 0 ? 1 : -1, x = sx - s.wepUx * u * 16 - s.wepUy * m * (4 + u * 11), y = sy + 13 - s.wepUy * u * 12 + s.wepUx * m * (2 + u * 7) - Sin(u * PI) * 9; l.globalAlpha = 1 - u * 0.7; l.fillStyle = WEP_C[0]; l.fillRect(Round(x) - 1, Round(y) - 1, 5, 5); l.fillStyle = (i + w) % 3 != 0 ? WEP_C[2] : "#ffffff"; l.fillRect(Round(x), Round(y), 3, 3); } l.globalAlpha = 1;
          l.save(); l.translate(sx, sy + 4 - Round(Sin(Min(1, q * 3) * PI) * 8)); l.rotate(Round(a * 12 / PI) * PI / 12); l.drawImage(s.wepUx < 0 ? im.f : im.n, -Floor(im.w / 2.0), -Floor(im.h / 2.0)); l.restore();
        }
    }
}
