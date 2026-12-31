// render.js: Летал во сне (C399): slmDeep, slmLine, slmGround, slmPrint, slmZed, slmZeds, slmBed, slmDrowsy, slmSky, slmSelf, slmGiant, slmAir, slmFx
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
        // `slmDeep`: how deep in the dream the picture is; `slmGround`: the blue of the dream, the starry way, the giant's footprints; `slmBed`: he, asleep; `slmDrowsy`: he yawns; `slmAir`, over the night: the clouds
        // round the dream, his dream-self on a pillow, the giant; `slmFx`
        static readonly double[][] SLM_SOLE = { new double[] { -9, 0, 6 }, new double[] { -3, 1, 5 }, new double[] { 3, 0.5, 6 }, new double[] { 6, 0, 7 }, new double[] { 15, -5, 3 }, new double[] { 16, -1, 2.4 }, new double[] { 15, 2.6, 2.2 }, new double[] { 13, 6, 2 } },
            SLM_SHINE = { new double[] { -9, 0, 4 }, new double[] { 3, 0.5, 4 }, new double[] { 6, 0, 5 }, new double[] { 15, -5, 2 } };
        static readonly string[] SLM_DUST = { "#ffffff", "#ffe9a0", "#b4a4ff" };
        static double slmDeep(Slumber k, CfgOmenSlumber C) => k.st == "dream" ? Min(1, k.t / 0.5) : k.st == "rise" ? 1 - 0.35 * Min(1, k.t / C.rise) : k.st == "walk" ? 0.65 : 0;
        static void slmLine(Slumber k, int i0, Func<double, double> X, Func<double, double> Y) { l.beginPath(); l.moveTo(X(k.px[i0]), Y(k.py[i0])); for (int i = i0 + 1; i < k.px.Count; i++) l.lineTo(X(k.px[i]), Y(k.py[i])); if (k.st == "dream") l.lineTo(X(k.x), Y(k.y)); else if (i0 == k.px.Count - 1) l.lineTo(X(k.px[i0]) + 1, Y(k.py[i0])); l.stroke(); }
        static void slmGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.slumber; var C = CONFIG.omen.slumber; double q = slmDeep(k, C); if (q <= 0) return;
          l.globalAlpha = 0.42 * q; l.fillStyle = "#1c1262"; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
          if (k.px.Count == 0) return;
          int n = k.px.Count, i0 = k.st == "walk" ? Math.Min(n - 1, (int)Floor(k.gi)) : 0; l.lineCap = "round"; l.lineJoin = "round";
          l.globalAlpha = 0.3; l.strokeStyle = "#8e7cf0"; l.lineWidth = C.w * 2 * PPU; slmLine(k, i0, X, Y);
          l.globalAlpha = 0.24; l.strokeStyle = "#c8b8ff"; l.lineWidth = C.w * 1.3 * PPU; slmLine(k, i0, X, Y);
          l.globalAlpha = 0.2 + 0.05 * Sin(s.t * 5); l.strokeStyle = "#ffffff"; l.lineWidth = C.w * 0.5 * PPU; slmLine(k, i0, X, Y);
          l.lineCap = "butt"; l.lineJoin = "miter"; l.lineWidth = 1; l.globalAlpha = 1;
          for (int i = i0; i < n; i += 2) {   // the stars on it
            double a = hash(i, k.id) * 6.28, d = (0.2 + hash(i, k.id + 3) * 0.75) * C.w * PPU, tw = Sin(s.t * 6 + i * 1.7); l.globalAlpha = 0.6 + 0.4 * tw; spr("slmstar", i % 6 == 0 ? (tw > 0 ? 2 : 1) : i % 4 != 0 ? (tw > 0.3 ? 1 : 0) : 3, X(k.px[i]) + Cos(a) * d, Y(k.py[i]) + Sin(a) * d, false, false);
          }
          l.globalAlpha = 1;
        }
        static void slmPrint(Fx f, Func<double, double> X, Func<double, double> Y) {   // a bare foot as long as a cart
          double q = f.t / f.life, x = X(f.x) - Sin(f.a) * f.k * 9, y = Y(f.y) + Cos(f.a) * f.k * 9, c = Cos(f.a), n = Sin(f.a);
          foreach (var p in SLM_SOLE) { double a = Round(x + c * p[0] - n * p[1] * f.k), b = Round(y + n * p[0] + c * p[1] * f.k); l.globalAlpha = (1 - q) * 0.75; l.fillStyle = "#120c3c"; l.beginPath(); l.arc(a, b, p[2] + 1, 0, PI * 2); l.fill(); }
          foreach (var p in SLM_SHINE) { double a = Round(x + c * p[0] - n * p[1] * f.k), b = Round(y + n * p[0] + c * p[1] * f.k); l.globalAlpha = (1 - q) * 0.8; l.fillStyle = "#5a4ed0"; l.beginPath(); l.arc(a, b, p[2], 0, PI * 2); l.fill(); }
          l.globalAlpha = 1;
        }
        static void slmZed(double x, double y, double z, string c) { l.fillStyle = "#1a1048"; l.fillRect(x - 1, y - 1, z * 4 + 2, z * 5 + 2); l.fillStyle = c; l.fillRect(x, y, z * 4, z); l.fillRect(x + z * 2, y + z, z, z); l.fillRect(x + z, y + z * 2, z, z); l.fillRect(x + z, y + z * 3, z, z); l.fillRect(x, y + z * 4, z * 4, z); }
        static void slmZeds(Game s, double x, double y, double n) { for (int i = 0; i < n; i++) { double q = (s.t * 0.55 + i / n) % 1; l.globalAlpha = Min(1, Min(q * 5, (1 - q) * 3)); slmZed(Round(x + 6 + q * 16 + Sin(q * 9 + i) * 3), Round(y - q * 30), q > 0.45 ? 2 : 1, i % 2 != 0 ? "#ffe9a0" : "#ffffff"); } l.globalAlpha = 1; }
        static void slmBed(Game s, double sx, double sy) {
          var k = s.slumber; double q = Min(1, k.t / 0.18), z = Round((1 - q) * (1 - q) * 26); shadow(sx, sy + 24, 44); spr("slmbed", Floor(s.t * 2.6) % 4, sx, sy + 2 - z, false, false); slmZeds(s, sx + 4, sy - 22, 3);
        }
        static void slmDrowsy(Game s, double sx, double sy) {   // the sandman's stars close in on him
          var k = s.slumber; double q = Min(1, k.t / CONFIG.omen.slumber.yawn), R0 = 46 - 34 * q * q; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + s.t * 2.4; l.globalAlpha = 0.4 + 0.6 * q; spr("slmstar", i % 2 != 0 ? 3 : 1 + i / 2 % 2, sx + Cos(a) * R0, sy + Sin(a) * R0 * 0.8, false, false); }
          l.globalAlpha = 1; slmZeds(s, sx + 2, sy - 16, 2);
        }
        static void slmSky(Game s, Slumber k, CfgOmenSlumber C, Func<double, double> X, Func<double, double> Y) {   // clouds along the edge of where he can fly
          double q = k.st == "dream" ? Min(1, k.t / 0.6) : k.st == "rise" ? 1 - Min(1, k.t / C.rise) : 0; if (q <= 0) return;
          double x = X(k.bx), y = Y(k.by), a = C.far[0] * PPU + 13, b = C.far[1] * PPU + 24, away = (1 - q) * (1 - q) * 120, per = 4 * (a + b); const int n = 34;
          for (int i = 0; i < n; i++) {
            double d = ((double)i / n * per + s.t * 5) % per, px, py, ox = 0, oy = 0;
            if (d < 2 * a) { px = d - a; py = -b; oy = -1; } else if (d < 2 * a + 2 * b) { px = a; py = d - 2 * a - b; ox = 1; } else if (d < 4 * a + 2 * b) { px = a - (d - 2 * a - 2 * b); py = b; oy = 1; } else { px = -a; py = b - (d - 4 * a - 2 * b); ox = -1; }
            double sway = Sin(s.t * 1.3 + i * 2.1) * 4 + hash(i, 5) * 9; l.globalAlpha = 0.9 * q; spr("slmcloud", i % 3, x + px + ox * (away + sway), y + py + oy * (away + sway), i % 2 == 1, false);
          }
          for (int i = 0; i < 16; i++) { double tw = Sin(s.t * 3 + i * 2.6), px = (hash(i, 11) * 2 - 1) * (a + 10), py = (hash(i, 12) * 2 - 1) * (b + 10), e = Max(Abs(px) / a, Abs(py) / b); if (e < 0.8) continue; l.globalAlpha = q * (0.55 + 0.45 * tw); spr("slmstar", i % 4, x + px, y + py, false, false); }
          l.globalAlpha = 1;
        }
        static void slmSelf(Game s, Slumber k, Func<double, double> X, Func<double, double> Y) {   // light as down: he flies on his pillow
          double x = X(k.x), y = Y(k.y), up = Min(1, k.t / 0.35), z = Round((18 + Sin(s.t * 4) * 3) * up * (2 - up)); var sp = SP[heroSprite(s)][4 + (int)Floor(s.t * 1.6) % 2]; bool fl = k.dir < 0; double lean = Round(k.ux * 3);
          shadow(x, y, 22); glow(x, y - z - 12, 40, "rgba(200,184,255,A)", 0.5);
          for (int i = 1; i < 7; i++) { double u = (s.t * 2.2 + i / 6.0) % 1; l.globalAlpha = (1 - u) * 0.9 * Min(1, k.v * 2); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#ffe9a0"; l.fillRect(Round(x - k.ux * (12 + u * 26) + Sin(i * 5 + s.t * 3) * 5), Round(y - z - 4 - k.uy * (8 + u * 26) + Cos(i * 3) * 5 + u * 6), i % 2 != 0 ? 3 : 2, 2); } l.globalAlpha = 1;
          spr("slmpillow", Floor(s.t * 8) % 4, x, y - z, fl, false); double hy = y - z - 5 - Floor((double)sp.h / 2) + 4; l.drawImage(fl ? sp.f : sp.n, Round(x + lean - (double)sp.w / 2), Round(hy - (double)sp.h / 2));
          spr("nightcap", Floor(s.t * 3) % 2, x + lean - k.dir * 2, hy - (double)sp.h / 2 + 1, k.dir > 0, false);
          if (k.on > 0) digits(x, hy - (double)sp.h / 2 - 15, k.on, k.on >= 20 ? "#ffd85a" : "#ffffff", 2);
        }
        static void slmGiant(double x, double y, double f, double d, double k, double al) {   // its feet at x, y
          var im = SP["slmgiant"][(int)(f % 6)]; double w = Round(im.w * k), h = Round(im.h * k); l.globalAlpha = al; l.drawImage(d < 0 ? im.f : im.n, Round(x - (d < 0 ? 0.56 : 0.44) * w), Round(y - h * 0.955), w, h); l.globalAlpha = 1;
        }
        static void slmAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.slumber; var C = CONFIG.omen.slumber; if (k.st == "rest" || k.st == "yawn") return;
          slmSky(s, k, C, X, Y);
          if (k.st == "dream") { slmSelf(s, k, X, Y); return; }
          double x = X(k.gx), y = Y(k.gy), q = k.st == "rise" ? Min(1, k.t / C.rise) : 1, z = q * (2 - q), f = k.st == "rise" ? 1 : Floor(k.gi * C.step / C.foot * 3);
          l.globalAlpha = 0.4 * z; l.fillStyle = "#0e0834"; l.beginPath(); l.ellipse(x, y, 34 * z, 13 * z, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1; glow(x, y - 60 * z, 90 * z + 4, "rgba(150,130,255,A)", 0.45); slmGiant(x, y, f, k.dir, 0.2 + 0.8 * z, 0.95);
        }
        static void slmFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "slmnod" || f.type == "slmwake") {   // feathers
            for (int i = 0; i < 14; i++) { double a = i * 2.399 + f.seed, d = (10 + i * 7 % 23) * e; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#c8d8f4"; double w = Sin(q * 12 + i) > 0 ? 4 : 2; l.fillRect(Round(x + Cos(a) * d + Sin(q * 7 + i) * 3), Round(y + Sin(a) * d * 0.7 - 16 * Sin(q * 2.4)), w, 6 - w); }
            if (f.type == "slmwake") { l.globalAlpha = 1 - q * q; double u = Round(y - 26 - 6 * e); for (int o = 1; o >= 0; o--) { l.fillStyle = o == 1 ? "#1a1048" : "#ffe9a0"; l.fillRect(x - 2 - o, u - o, 4 + o * 2, 9 + o * 2); l.fillRect(x - 2 - o, u + 11 - o, 4 + o * 2, 4 + o * 2); } }
          } else if (f.type == "slmstep") {
            double r = f.r * PPU; l.globalAlpha = 1 - q; l.strokeStyle = "#d8ccff"; l.lineWidth = 3 - 2 * q; l.beginPath(); l.ellipse(x, y, Max(1, r * (0.5 + e * 0.8)), Max(1, r * (0.5 + e * 0.8) * 0.7), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 10; i++) { double a = i * 0.628 + f.seed, d = r * (0.5 + e * (0.5 + i * 7 % 10 * 0.06)); l.globalAlpha = 1 - q; l.fillStyle = SLM_DUST[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.7 - Sin(q * PI) * 14), i % 2 != 0 ? 2 : 3, i % 2 != 0 ? 2 : 3); }
          } else if (f.type == "slmgone") {   // it melts into stars
            if (q < 0.5) slmGiant(x, y - e * 16, 1, f.k, 1, 0.95 * (1 - q * 2));
            for (int i = 0; i < 34; i++) { double h = hash(i, f.seed), v = hash(i, f.seed + 7); l.globalAlpha = Max(0, Min(1, (1 - q) * 1.6 - v * 0.3)); spr("slmstar", i % 4, x + (h * 2 - 1) * (22 + 26 * e), y - 8 - v * 104 - e * 34, false, false); }
          } else if (f.type == "slmgrow") {   // he has grown
            for (int i = 0; i < 3; i++) { double u = (q * 1.6 + i / 3.0) % 1; l.globalAlpha = (1 - q) * (1 - u); l.fillStyle = "#9af0b0"; double w = 5 + i, v = Round(y + 10 - u * 40); l.fillRect(x - w, v, w * 2, 2); l.fillRect(x - w + 2, v - 2, w * 2 - 4, 2); l.fillRect(x - w + 4, v - 4, w * 2 - 8, 2); }
            l.globalAlpha = Min(1, (1 - q) * 3); { double v = Round(y - 30 - 10 * e); l.fillStyle = "#0c3a20"; l.fillRect(x - 15, v + 2, 8, 4); l.fillRect(x - 13, v, 4, 8); l.fillStyle = "#9af0b0"; l.fillRect(x - 14, v + 3, 6, 2); l.fillRect(x - 12, v + 1, 2, 6); digits(x + 4, v, f.n, "#9af0b0", 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
