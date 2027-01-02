// render.js: Орёл или решка (C390): eglTurn, eglR, eglZ, eglRing, eglGround, eglCoin, eglSpot, eglBarDraw, eglDome, eglAir, eglFx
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
        // `eglGround`: the ring round the coin, gold for heads, blue for tails, going out as its time runs, the eagle's shadow, where the cage comes down; `eglCoin`: the coin;
        // `eglBarDraw`: one bar of the cage and the hoops from it to the next; `eglAir`: the cage on its way down, its dome, the eagle; `eglFx`: sparks, the stoop, dust, the bars together
        const int EGL_N = 26;
        static readonly int[] EGL_FLAP = { 0, 1, 2, 1 }, EGL_TILT = { 0, 0, 1, 0, 0, 15 };
        static (double b, double q, double left) eglTurn(Eagle k, CfgOmenEagle C) { double P = C.side + C.flip, n = Floor(k.t / P), u = k.t - n * P; return ((k.s0 + n) % 2 * 8, u < C.side ? 0 : (u - C.side) / C.flip, Max(0, 1 - u / C.side)); }
        static double eglR(Eagle k) => k.st == "shut" ? k.r + (8 - k.r) * Pow(Min(1, k.t / CONFIG.omen.eagle.cage.shut), 2) : k.r;
        static double eglZ(Eagle k) => k.st == "fall" ? 200 * (1 - Pow(Min(1, k.t / CONFIG.omen.eagle.cage.fall), 2)) : 0;
        static void eglRing(double x, double y, double r, double n, double turn, string col, double part, double z) { for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + turn, px = Round(x + Cos(a) * r), py = Round(y + Sin(a) * r); l.fillStyle = "#2a1030"; l.fillRect(px - 1, py, z, z); l.fillStyle = i / n < part ? col : "#6a5a80"; l.fillRect(px - 1, py - 1, z, z); } }
        static void eglGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.eagle; var C = CONFIG.omen.eagle;
          if (k.st == "drop" || k.st == "spin") {
            double x = X(k.x), y = Y(k.y); var T = eglTurn(k, C); bool spin = k.st == "spin", tail = eglSide(k, C) > 0; double q = spin ? 1 : Min(1, k.t / 0.25), R0 = C.r * PPU; string col = !spin ? "#ffffff" : tail ? "#9fd0ff" : "#ffd45a";
            if (C.lie - k.t < 1.6 && spin && Floor(s.t * 9) % 2 != 0) l.globalAlpha = 0.4; else l.globalAlpha = q;
            if (spin) { l.globalAlpha *= 0.2; l.fillStyle = col; l.beginPath(); l.arc(x, y, R0, 0, PI * 2); l.fill(); l.globalAlpha = q; }
            eglRing(x, y, R0, 24, -PI / 2, col, spin ? (T.q != 0 ? 1 : T.left) : 1, 3); l.globalAlpha = 1;
          }
          if (k.st == "bird") { l.globalAlpha = 0.34 - k.bz * 0.002; spr("eglshade", craneDir(k.ba) * 2 + (k.u > 0 && k.bz < 26 ? 1 : 0), X(k.bx), Y(k.by), false, false); l.globalAlpha = 1; }
          if (k.st == "fall" || k.st == "cage" || k.st == "shut") {
            double x = X(k.cx), y = Y(k.cy), R0 = eglR(k) * PPU, q = k.st == "fall" ? Min(1, k.t / CONFIG.omen.eagle.cage.fall) : 1;
            l.globalAlpha = 0.12 + 0.14 * q; l.fillStyle = k.st == "fall" ? "#180a28" : "#ffd45a"; l.beginPath(); l.arc(x, y, R0, 0, PI * 2); l.fill();
            if (k.st == "fall") { l.globalAlpha = 1; eglRing(x, y, R0, 40, s.t * 0.8, Floor(s.t * 10) % 2 != 0 ? "#ffffff" : "#ffd45a", 1, 3); }
            l.globalAlpha = 1;
          }
        }
        static void eglCoin(Game s, Eagle k, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.eagle; double x = X(k.x), y = Y(k.y); var T = eglTurn(k, C);
          if (k.st == "drop") { double q = Min(1, k.t / C.air), z0 = 230 * (1 - q * q); shadow(x, y, 6 + 14 * q); spr("eglcoin", Floor(k.t * 34), x, y - 15 - z0, false, false); return; }
          if (C.lie - k.t < 1.6 && Floor(s.t * 9) % 2 != 0) return;
          double z = T.q != 0 ? Sin(T.q * PI) * 9 : Abs(Sin(s.t * 3)) * 2, f = T.q != 0 ? Round(T.q * 8) : EGL_TILT[(int)(Floor(s.t * 5) % 6)];
          shadow(x, y, 20); spr("eglcoin", (T.b + f) % 16, x, y - 15 - z, false, false);
          if (T.q == 0 && T.left > 0.7) { double u = (1 - T.left) / 0.3; l.globalAlpha = 1 - u; l.strokeStyle = T.b != 0 ? "#cfe0f6" : "#fff3b4"; l.lineWidth = 2; l.beginPath(); l.arc(x, y - 15 - z, 14 + u * 9, 0, PI * 2); l.stroke(); l.globalAlpha = 1; }
        }
        static (double x, double y) eglSpot(Eagle k, double i, Func<double, double> X, Func<double, double> Y) { double a = (i + 0.5) / EGL_N * PI * 2, r = eglR(k) * PPU; return (X(k.cx) + Cos(a) * r, Y(k.cy) + Sin(a) * r); }
        static readonly (double h, string c, double w)[] EGL_HOOPS = { (8, "#3a1608", 4), (8, "#e69a1e", 2), (32, "#3a1608", 4), (32, "#ffd04e", 2) };
        static void eglBarDraw(Game s, Eagle k, int i, Func<double, double> X, Func<double, double> Y, double z) {
          var (x, y) = eglSpot(k, i, X, Y); var (x2, y2) = eglSpot(k, (i + 1) % EGL_N, X, Y); double sh = k.st == "cage" && k.t < 0.3 ? Round(Sin(k.t * 60 + i) * 2 * (1 - k.t / 0.3)) : 0;
          foreach (var (h, c, w) in EGL_HOOPS) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.moveTo(Round(x) + sh, Round(y - h - z)); l.lineTo(Round(x2) + sh, Round(y2 - h - z)); l.stroke(); }
          spr("eglbar", (i + Floor(s.t * 12)) % EGL_N == 0 ? 1 : 0, x + sh, y - 19 - z, false, false);
        }
        static readonly (string c, double w, double al)[] EGL_DOME = { ("#3a1608", 3, 0.45), ("#ffd04e", 1, 0.9) };
        static void eglDome(Eagle k, Func<double, double> X, Func<double, double> Y, double z) {
          double x = X(k.cx), y = Y(k.cy), r = eglR(k) / k.r, top = y - 32 - z - 46 * (0.5 + 0.5 * r) - k.r * PPU * r * 0.25;
          foreach (var (c, w, al) in EGL_DOME) {
            l.globalAlpha = al; l.strokeStyle = c; l.lineWidth = w;
            for (int i = 0; i < EGL_N; i += 2) { var (bx, by) = eglSpot(k, i, X, Y); l.beginPath(); l.moveTo(bx, by - 34 - z); l.quadraticCurveTo(x + (bx - x) * 0.8, top + (by - y) * 0.3 + 4, x, top); l.stroke(); }
          }
          l.globalAlpha = 1; l.fillStyle = "#3a1608"; l.fillRect(Round(x) - 5, Round(top) - 7, 10, 9); l.fillStyle = "#ffd04e"; l.fillRect(Round(x) - 4, Round(top) - 6, 8, 7); l.fillStyle = "#3a1608"; l.fillRect(Round(x) - 2, Round(top) - 4, 4, 3); l.fillStyle = "#fff3b4"; l.fillRect(Round(x) - 4, Round(top) - 6, 3, 1);
        }
        static void eglAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.eagle; var C = CONFIG.omen.eagle;
          if (k.st == "fall") { double z = eglZ(k); for (int j = 0; j < EGL_N; j++) { double i = (EGL_N - EGL_N / 4.0 - 1 - (j % 2 != 0 ? (j + 1) / 2 : -(j / 2)) + EGL_N * 2) % EGL_N; eglBarDraw(s, k, (int)Floor(i), X, Y, z); } }
          if (k.st == "fall" || k.st == "cage" || k.st == "shut") eglDome(k, X, Y, eglZ(k));
          if (k.st != "bird") return;
          double q = k.u / C.bird.gap, x = X(k.bx), y = Y(k.by) - 10 - k.bz * PPU; bool dive = k.u > 0 && q > 0.16 && q < 0.6; double f = craneDir(k.ba) * 4 + (dive ? 3 : EGL_FLAP[(int)(Floor(s.t * 11) % 4)]);
          if (dive && q < 0.5) { l.fillStyle = "#fff3b4"; for (int i = 0; i < 6; i++) { double m = (i - 2.5) * 5, d = 16 + i * 7 % 11; l.globalAlpha = 0.55; for (int j = 0; j < 5; j++) l.fillRect(Round(x - Cos(k.ba) * (d + j * 5) - Sin(k.ba) * m), Round(y - Sin(k.ba) * (d + j * 5) * 0.8 + Cos(k.ba) * m - j * 5), 2, 2); } l.globalAlpha = 1; }
          if (k.big) glow(x, y, 34, "rgba(255,210,90,A)", 0.35);
          spr("eglbird", f, x, y, false, false);
        }
        static readonly string[] EGL_SILVER = { "#ffffff", "#9fd0ff", "#4a6296" }, EGL_GOLD = { "#ffffff", "#ffd04e", "#e69a1e" }, EGL_FEATHERS = { "#ffd04e", "#fffaf0", "#a3560c" }, EGL_DUST = { "#e8d8b4", "#a87a48", "#fff6da" }, EGL_FLASH = { "#ffd04e", "#ffffff", "#e69a1e" };
        static readonly (string c, double w)[] EGL_CLAW = { ("#5e2204", 6), ("#ffd04e", 4), ("#ffffff", 2) };
        static void eglFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "eglaway") { double d = 150 * q * q + 30 * q; l.globalAlpha = Min(1, (1 - q) * 3); spr("eglbird", craneDir(f.a) * 4 + EGL_FLAP[(int)(Floor(f.t * 11) % 4)], x + Cos(f.a) * d, y - 10 - f.z * PPU + Sin(f.a) * d * 0.6 - 210 * q * q, false, false); l.globalAlpha = 1; return; }
          if (f.type == "eglburst") {   // the coin rings out: gold or silver
            var C = f.k > 0 ? EGL_SILVER : EGL_GOLD; double B0 = f.big ? 62 : 40;
            for (int j = 0; j < (f.big ? 3 : 2); j++) { double u = Min(1, e * 1.2 - j * 0.18); if (u <= 0) continue; l.globalAlpha = 1 - q; l.strokeStyle = C[j]; l.lineWidth = 3 - j; l.beginPath(); l.arc(x, y - 10, B0 * u, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2, d = (12 + i * 17 % 26) * e; l.globalAlpha = 1 - q * q; l.fillStyle = C[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y - 14 + Sin(a) * d - Sin(q * PI) * 16), i % 3 != 0 ? 2 : 3, i % 3 != 0 ? 2 : 3); }
            l.globalAlpha = 1; return;
          }
          double R0 = f.r * PPU;
          if (f.type == "eglstoop") {   // three claw marks, a ring, feathers
            l.globalAlpha = 1 - q; l.strokeStyle = "#ffffff"; l.lineWidth = 3 - 2 * q; l.beginPath(); l.arc(x, y, Max(1, R0 * e), 0, PI * 2); l.stroke();
            if (q < 0.7) for (int m = -1; m <= 1; m++) { double c = Cos(f.a), n = Sin(f.a), h = R0 * (0.75 - Abs(m) * 0.15), u = Min(1, q * 4); foreach (var (col, w) in EGL_CLAW) { l.globalAlpha = 1 - q / 0.7; l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.moveTo(x - c * h - n * m * 12, y - n * h + c * m * 12); l.lineTo(x - c * h - n * m * 12 + c * h * 2 * u, y - n * h + c * m * 12 + n * h * 2 * u); l.stroke(); } }
            for (int i = 0; i < 9; i++) { double a = i * 2.399 + f.seed, d = (10 + i * 11 % 22) * e; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = EGL_FEATHERS[i % 3]; l.fillRect(Round(x + Cos(a) * d + Sin(q * 9 + i) * 2), Round(y - 8 + Sin(a) * d - 12 * e + 18 * q * q), i % 2 != 0 ? 4 : 3, 2); }
            l.globalAlpha = 1; return;
          }
          bool slam = f.type == "eglslam"; double r = slam ? R0 * (1 + 0.25 * e) : R0 * (0.2 + 0.9 * e);   // dust along the bars, or a flash from the middle
          l.globalAlpha = (1 - q) * 0.9; l.strokeStyle = slam ? "#e8d8b4" : "#ffffff"; l.lineWidth = slam ? 4 - 3 * q : 3; l.beginPath(); l.arc(x, y, Max(1, r), 0, PI * 2); l.stroke();
          if (!slam) { l.globalAlpha = (1 - q) * 0.35; l.fillStyle = "#ffd04e"; l.beginPath(); l.arc(x, y, Max(1, r), 0, PI * 2); l.fill(); }
          for (int i = 0; i < 30; i++) { double a = i * 2.399 + f.seed, d = slam ? R0 + (4 + i * 7 % 14) * e : R0 * e * (0.3 + i * 13 % 17 / 17.0 * 0.9); l.globalAlpha = 1 - q; l.fillStyle = (slam ? EGL_DUST : EGL_FLASH)[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - Sin(q * PI) * (5 + i * 5 % 9)), i % 3 != 0 ? 3 : 4, i % 3 != 0 ? 2 : 3); }
          l.globalAlpha = 1;
        }
    }
}
