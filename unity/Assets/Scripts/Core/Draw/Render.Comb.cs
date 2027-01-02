// render.js: Гребень Яги (C339): combCount, combSpot, combTreeAt, combTree, combGround, combLying, combFore, combReady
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
        static readonly double[] COMB_ROW = { 0.85, -0.85, 0.1 }; static readonly int[] COMB_KIND = { 0, 1, 0, 2, 0, 1 };
        static double combCount(double hl) => Max(9, Round(hl / 3.1));
        static (double x, double y, int k, double m) combSpot(int i, double n, double id, double x, double y, double ux, double uy, double hl, double dp, double side)   // where the i-th tree stands, which kind, which way it falls
        {
          double u = (i / (n - 1) * 2 - 1) * 0.92, a = u * hl, b = dp * Sqrt(1 - u * u) * COMB_ROW[i % 3] * (0.75 + 0.25 * hash(i + id * 5, 3));
          return (x - uy * a + ux * b, y + ux * a + uy * b, COMB_KIND[(int)((i + id) % 6)], side != 0 ? side : b < 0 ? -1 : 1);
        }
        static void combTreeAt(double px, double py, int f, double lean, double dx, double dy, double alpha)   // its foot at px, py, tilted by `lean` rad towards dx, dy
        {
          var im = SP["combtree"][f];
          l.globalAlpha = alpha;
          if (lean <= 0) l.drawImage(im.n, Round(px - im.w / 2.0), Round(py - im.h + 3));
          else { double n = Sin(lean), vx = dx * n, vy = dy * n * 0.8 - Cos(lean); l.save(); l.translate(Round(px), Round(py)); l.rotate(Atan2(vx, -vy)); l.scale(1, Max(0.3, Hypot(vx, vy))); l.drawImage(im.n, -Floor(im.w / 2.0), -im.h + 3); l.restore(); }
          l.globalAlpha = 1;
        }
        static void combTree(Game s, CombWood C, double at, Func<double, double> X, Func<double, double> Y)
        {
          var K = CONFIG.hero.comb; int i = (int)at; double n = combCount(C.hl); var (x, y, k, m) = combSpot(i, n, C.id, C.x, C.y, C.ux, C.uy, C.hl, C.dp, C.side); var h = s.hero; double px = X(x), py = Y(y) + 9;
          int f = 3; double lean = 0, jig = 0;
          if (C.st == "stand") {
            double q = (C.t - Abs(i / (n - 1) - 0.5) * 0.3) / 0.26; if (q <= 0) return;
            f = q < 0.3 ? 0 : q < 0.65 ? 1 : q < 1.1 ? 2 : 3;
            if (C.t > C.dur - K.warn) { double z = (C.t - C.dur + K.warn) / K.warn; jig = Round(Sin(s.t * 50 + i * 2) * z); }
          } else { double q = Min(1, C.t / K.blow); lean = 0.02 + 1.48 * q * q * q; }
          pxEllipse(l, px, py, f < 1 ? 5 : 11, f < 1 ? 2 : 4, "rgba(6,16,20,0.4)");
          bool near = y > h.y - 1 && y - h.y < 24 && Abs(x - h.x) < 13;   // he stays in sight behind them
          combTreeAt(px + jig, py, k * 4 + f, lean, C.ux * m, C.uy * m, near ? 0.42 : 1);
          if (f == 0 || (f == 1 && C.t < 0.5)) for (int j = 0; j < 5; j++) { double q = Min(1, C.t / 0.5), a = j * 1.3 + i; l.fillStyle = j % 2 != 0 ? "#5a3a24" : "#8a6440"; l.fillRect(Round(px + Cos(a) * (4 + q * 12)), Round(py - Sin(q * PI) * (9 + j * 2)), 2, 2); }   // clods fly
        }
        static void combWood(double x, double y, double ux, double uy, double hl, double dp, double id, double k, double alpha, Func<double, double> X, Func<double, double> Y)   // brushwood underfoot
        {
          double cx = X(x), cy = Y(y) + 8, R = hl * PPU * k, D = dp * PPU * k;
          l.globalAlpha = 0.62 * alpha; l.fillStyle = "#082430"; l.beginPath(); l.ellipse(cx, cy, R, D, Atan2(ux, -uy), 0, PI * 2); l.fill();
          l.globalAlpha = alpha;
          double n = Round((R + D) / 5);
          for (int i = 0; i < n; i++) {   // its edge: bright young shoots
            double a = i / n * PI * 2, p = Cos(a) * R, q = Sin(a) * D, u = Round(cx - uy * p + ux * q), v = Round(cy + ux * p + uy * q);
            l.fillStyle = "#1c8080"; l.fillRect(u - 2, v - 1, 5, 2); l.fillStyle = "#46cca4"; l.fillRect(u - 1, v - 3, 1, 2); l.fillRect(u + 1, v - 4 + i % 2, 1, 3); if (i % 4 == 0) { l.fillStyle = "#d0ffdc"; l.fillRect(u + 1, v - 4, 1, 1); }
          }
          for (int i = 0; i < 46; i++) {   // ferns, brambles, a toadstool here and there
            double r = Sqrt((i + 0.5) / 46) * 0.97, a = i * 2.39996 + id, p = Cos(a) * r * R, q = Sin(a) * r * D, u = Round(cx - uy * p + ux * q), v = Round(cy + ux * p + uy * q);
            if (i % 9 == 4) { l.fillStyle = "#f4ead8"; l.fillRect(u, v - 1, 1, 2); l.fillStyle = "#e8402c"; l.fillRect(u - 1, v - 3, 3, 2); l.fillStyle = "#ffffff"; l.fillRect(u, v - 3, 1, 1); continue; }
            l.fillStyle = i % 3 != 0 ? "#1c8080" : "#0f4458"; l.fillRect(u - 2, v - 2, 1, 2); l.fillRect(u + 2, v - 2, 1, 2); l.fillRect(u, v - 4, 1, 4); l.fillRect(u - 1, v - 1, 3, 1); l.fillStyle = "#46cca4"; l.fillRect(u, v - 4, 1, 1); l.fillRect(u + 2, v - 3, 1, 1);
          }
          l.globalAlpha = 1;
        }
        static void combGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = s.comb; var K = CONFIG.hero.comb;
          foreach (var f in s.fx) if (f.type == "combfell") combWood(f.x, f.y, f.ux, f.uy, f.r, f.r0, f.seed, 1, Max(0, 1 - f.t / f.life), X, Y);
          if (C != null && C.st != "fly") combWood(C.x, C.y, C.ux, C.uy, C.hl, C.dp, C.id, C.st == "stand" ? Min(1, C.t / K.grow) : 1, 1, X, Y);
          foreach (var f in s.fx) if (f.type == "combfell" && f.t >= 0.25) combLying(f, X, Y);
        }
        static void combLying(Fx f, Func<double, double> X, Func<double, double> Y)   // the trees lie where they fell, over the crowd at first, then under it, and are gone
        {
          double q = f.t / f.life, n = combCount(f.r), a = q < 0.4 ? 1 : (1 - q) / 0.6;
          for (int i = 0; i < n; i++) { var (x, y, k, m) = combSpot(i, n, f.seed, f.x, f.y, f.ux, f.uy, f.r, f.r0, f.dir); combTreeAt(X(x), Y(y) + 9, k * 4 + 3, 1.5, f.ux * m, f.uy * m, a); }
        }
        static readonly string[] COMB_JUICE = { "#ff5a4a", "#ffe07a", "#8af07c", "#ffb0a0" }, COMB_CHIP = { "#46cca4", "#ffe678", "#9a6444" };
        static void combFore(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var f in s.fx) if (f.type == "combfell" && f.t < 0.25) combLying(f, X, Y);
          var C = s.comb; var K = CONFIG.hero.comb;
          if (C != null && C.st == "fly") { double k = Min(1, C.t / K.fly), x = X(C.x0 + (C.x - C.x0) * k), y = Y(C.y0 + (C.y - C.y0) * k) - Sin(k * PI) * 18; for (int i = 2; i >= 0; i--) spr("combfly", Floor(k * 14) + 8 - i, x - C.ux * i * 4, y - C.uy * i * 4, false, false, 1 - i * 0.35); }
          if (C != null) foreach (var e in s.enemies) if (e.combT > 0) {   // twigs hold it by the feet
            double x = Round(X(e.x)), y = Round(Y(e.y) + Min(10, e.r * PPU)), r = Round(e.r * PPU * 0.8), w = Round(Sin(s.t * 6 + e.id));
            l.fillStyle = "#0c2a22"; l.fillRect(x - r, y - 1, r * 2 + 1, 3); l.fillStyle = "#8a5a34"; l.fillRect(x - r + 1, y, r * 2 - 1, 1);
            l.fillStyle = "#46cca4"; for (int i = -1; i <= 1; i++) { l.fillRect(x + i * Round(r * 0.8) + w, y - 3 - (i != 0 ? 0 : 1), 2, 2); l.fillRect(x + i * Round(r * 0.8), y - 2, 1, 2); }
          }
          if (C != null && C.st != "fly") foreach (var b in C.bs) {   // strawberries, over the crowd: they must be seen
            bool ripe = C.t > K.grow || C.st == "fall"; double k = C.st == "fall" ? 1 - C.t / K.fall : 1, x = X(b.x), y = Y(b.y) + 4, g = 0.5 + 0.5 * Sin(s.t * 5 + b.x);
            if (ripe) { l.globalCompositeOperation = "lighter"; glow(x, y, 17, "rgba(255,90,80,A)", 0.6 * k * (0.6 + 0.4 * g)); l.globalCompositeOperation = "source-over"; }
            spr("combberry", ripe ? 1 + ((int)Floor(s.t * 3 + b.x) & 1) : 0, x, y - (ripe ? Round(g * 2) : 0), false, false, k);
            if (ripe && k == 1 && g > 0.7) { double u = Round(x) + 6, v = Round(y) - 7; l.fillStyle = "#fff6d8"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
          }
          foreach (var f in s.fx) if (f.type == "combeat") {   // eaten: hearts of juice
            double q = f.t / f.life, x = X(f.x), y = Y(f.y); l.globalAlpha = 1 - q * q; for (int i = 0; i < 8; i++) { double a = i * 0.785 + f.seed, d = 3 + 15 * (1 - (1 - q) * (1 - q)); l.fillStyle = COMB_JUICE[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - q * 10), 2, 2); } l.globalAlpha = 1;
          } else if (f.type == "combshot") {   // stuck in a trunk: chips and needles fly
            double q = f.t / f.life, x = X(f.x), y = Y(f.y), n = Round(5 * (1 - q * 3)); if (n > 0) { l.fillStyle = "#ffffff"; l.fillRect(Round(x) - n, Round(y), n * 2 + 1, 1); l.fillRect(Round(x), Round(y) - n, 1, n * 2 + 1); }
            l.globalAlpha = Min(1, (1 - q) * 2); for (int i = 0; i < 7; i++) { double a = i * 0.9 + f.seed, d = 4 + 12 * (1 - (1 - q) * (1 - q)); l.fillStyle = COMB_CHIP[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d + q * q * 12), 2, 2); } l.globalAlpha = 1;
          } else if (f.type == "combfell" && f.t < 0.55) {   // dust along the crowns, leaves
            double q = f.t / 0.55, n = combCount(f.r); l.globalAlpha = 0.6 * (1 - q);
            for (int i = 0; i < n; i++) { var (x, y, _, m) = combSpot(i, n, f.seed, f.x, f.y, f.ux, f.uy, f.r, f.r0, f.dir); double u = X(x) + f.ux * m * 34, v = Y(y) + 9 + f.uy * m * 28; pxEllipse(l, u, v - q * 5, 6 + q * 9, 4 + q * 5, "#d8c8a0"); }
            l.globalAlpha = 1 - q; for (int i = 0; i < 26; i++) { var (x, y, k, m) = combSpot((int)(i % n), n, f.seed, f.x, f.y, f.ux, f.uy, f.r, f.r0, f.dir); double d = 14 + 26 * hash(i, 5), a = i * 2.4; l.fillStyle = k == 1 ? "#ffe678" : i % 2 != 0 ? "#46cca4" : "#1c8080"; l.fillRect(Round(X(x) + f.ux * m * d + Cos(a) * q * 16), Round(Y(y) + 6 + f.uy * m * d + Sin(a) * q * 10 - Sin(q * PI) * 14 * hash(i, 9)), 2, 2); }
            l.globalAlpha = 1;
          }
        }
        static void combReady(Game s, double sx, double sy)   // the comb in his hand, ready to be thrown: a glint runs along it
        {
          double dir = s.hero.facing < 0 ? -1 : 1, x = sx + dir * 12, y = sy + Round(Sin(s.t * 3)), q = s.t * 0.6 % 1;
          spr("combfly", dir > 0 ? 7 : 1, x, y, false);
          if (q < 0.25) { l.fillStyle = "#fffbe0"; l.fillRect(Round(x - 6 + q * 48), Round(y - 3 - q * 8 * dir), 2, 2); }
        }
    }
}
