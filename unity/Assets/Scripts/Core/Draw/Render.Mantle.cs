// render.js: Элита в мантии (C349): mntCloth, mntDrape, mntCollar, mntGround, mntOver, mntFx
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
        // Элита в мантии (Sim.Mantle.cs). `mntCloth`: the cloth along its points, velvet in a gold cord and ermine, `w0` … `w1` px to each side, the cord bright over `lit` of its
        // length; `mntDrape`, `mntCollar`: what of it hangs behind its wearer and lies round the neck; `mntGround`: the train, the red lane where it will go; `mntOver`: what must
        // be seen over the crowd's heads: the lane's chevrons, a golden footprint over the place to step on; `mntFx`: pulled from under them, a slip, it falls with her
        struct MntPiece { public double x, y, a, len, w, u0, ex, ey; }
        static void mntCloth(List<MantlePoint> P, Func<double, double> X, Func<double, double> Y, double foot, double w0, double w1, double lit) {
          int n = P.Count - 1; var L = new List<MntPiece>();
          double u0 = 0;
          for (int i = 0; i < n; i++) {
            double x = X(P[i].x), y = Y(P[i].y) + foot, dx = X(P[i + 1].x) - x, dy = Y(P[i + 1].y) + foot - y, len = JsMath.Hypot(dx, dy);
            if (len > 0.5) L.Add(new MntPiece { x = Round(x), y = Round(y), a = Atan2(dy, dx), len = len, w = Round(w0 + (w1 - w0) * (i + 1) / n), u0 = u0, ex = Round(x + dx), ey = Round(y + dy) });
            u0 += len;
          }
          foreach (var (m, c) in new[] { (3, "rgba(24,8,24,0.5)"), (2, "#f6efe2"), (-2, "#b4163a") }) foreach (var g in L) {
            l.save(); l.translate(g.x, g.y); l.rotate(g.a); l.fillStyle = c; l.fillRect(0, -g.w - m, g.len, (g.w + m) * 2); l.restore();
            pxEllipse(l, g.ex, g.ey, g.w + m, g.w + m, c);
          }
          foreach (var g in L) {
            l.save(); l.translate(g.x, g.y); l.rotate(g.a);
            l.fillStyle = "#7c0c2a"; l.fillRect(0, -Round(g.w * 0.4), g.len, 2); l.fillRect(0, Round(g.w * 0.5), g.len, 1);   // folds
            l.fillStyle = "#e24a68"; l.fillRect(0, -Round(g.w * 0.4) + 2, g.len, 1); l.fillRect(0, Round(g.w * 0.1), g.len, 1);
            l.fillStyle = "#1c1424"; for (double u = 10 - g.u0 % 10; u < g.len; u += 10) { l.fillRect(Round(u) - 3, -g.w - 1, 3, 2); l.fillRect(Round(u) - 8, g.w - 1, 3, 2); }   // the ermine's black tails
            double on = Max(0, Min(g.len, lit * u0 - g.u0));
            l.fillStyle = "#8a5a1c"; l.fillRect(0, -g.w + 2, g.len, 1); l.fillRect(0, g.w - 3, g.len, 1);
            l.fillStyle = "#ffd84a"; if (on > 0) { l.fillRect(0, -g.w + 2, on, 2); l.fillRect(0, g.w - 4, on, 2); }
            l.restore();
          }
        }
        static void mntDrape(double sx, double top, double dw, double dh, double sway) {
          int y0 = (int)Round(top + dh * 0.4), y1 = (int)Round(top + dh);
          for (int y = y0; y < y1; y += 2) {
            double q = (double)(y - y0) / (y1 - y0), w = Round(dw * (0.34 + 0.24 * q)), x = Round(sx + sway * q * 3);
            l.fillStyle = "#f6efe2"; l.fillRect(x - w - 2, y, w * 2 + 4, 2); l.fillStyle = "#b4163a"; l.fillRect(x - w, y, w * 2, 2);
            if (y % 6 < 2) { l.fillStyle = "#1c1424"; l.fillRect(x - w - 2, y, 1, 2); l.fillRect(x + w + 1, y, 1, 2); }
          }
        }
        static void mntCollar(double sx, double top, double dw, double dh) {
          double y = Round(top + dh * 0.44), x = Round(sx); int w = (int)Round(dw * 0.33) + 1;
          l.fillStyle = "#2a1424"; l.fillRect(x - w - 1, y - 1, w * 2 + 2, 6); l.fillStyle = "#f6efe2"; l.fillRect(x - w, y - 1, w * 2, 3); l.fillRect(x - w + 2, y + 2, w * 2 - 4, 2);
          l.fillStyle = "#1c1424"; for (int i = -w + 2; i < w - 1; i += 4) l.fillRect(x + i, y + ((i & 4) != 0 ? 0 : 1), 1, 2);
          l.fillStyle = "#ffd84a"; l.fillRect(x - 1, y + 1, 3, 3); l.fillStyle = "#fff6c0"; l.fillRect(x - 1, y + 1, 1, 1);
        }
        static void mntGround(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var Tr = CONFIG.elite.traits["mantle"]; double w = Tr.half * PPU, foot = Round(e.r * PPU * 0.8); var st = e.mntSt;
          if (st == "wind") {
            double q = 1 - e.mntK / Tr.wind, L = Tr.len * PPU;
            l.save(); l.translate(Round(X(e.x)), Round(Y(e.y)) + foot); l.rotate(Atan2(e.mntUy, e.mntUx));
            l.globalAlpha = 0.16 + 0.14 * (Floor(s.t * 16) % 2); l.fillStyle = "#ff3a3a"; l.fillRect(0, -w, L, w * 2);
            l.globalAlpha = 0.4; l.fillRect(0, -w, L * q, w * 2); l.globalAlpha = 0.95; l.fillStyle = "#ff8a7a"; l.fillRect(0, -w, L, 1); l.fillRect(0, w - 1, L, 1); l.fillRect(L - 1, -w, 1, w * 2);
            l.restore(); l.globalAlpha = 1;
          }
          mntCloth(e.mntP, X, Y, foot, st == "roll" || st == "lie" ? w : w * 0.55, w, st == "lie" ? Max(0, e.mntK / Tr.lie) : st == "roll" ? 1 : 0);
          if (st == "roll") {   // the bolt it runs out of, smaller and smaller
            var p = e.mntP[e.mntP.Count - 1]; double R = 4 + 7 * Max(0, e.mntK / Tr.roll);
            l.save(); l.translate(Round(X(p.x)), Round(Y(p.y)) + foot); l.rotate(Atan2(e.mntUy, e.mntUx));
            l.fillStyle = "#2a0a1c"; l.fillRect(-R - 1, -w - 3, R * 2 + 2, w * 2 + 6); l.fillStyle = "#d02a4e"; l.fillRect(-R, -w - 2, R * 2, w * 2 + 4); l.fillStyle = "#ff8a9c"; l.fillRect(-R * 0.4, -w - 2, 2, w * 2 + 4); l.fillStyle = "#f6efe2"; l.fillRect(-R, -w - 2, R * 2, 3); l.fillRect(-R, w - 1, R * 2, 3);
            l.restore();
          }
        }
        static readonly string[] MNT_FOOT = { ".111.", "11111", "11111", "1111.", ".111.", ".....", ".111.", ".111." };
        static void mntOver(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var Tr = CONFIG.elite.traits["mantle"]; var h = s.hero; double foot = Round(e.r * PPU * 0.8);
          if (e.mntSt == "wind") {
            for (int i = 0; i < 5; i++) {
              double u = (i + s.t * 4 % 1) / 5, c = (e.r + u * (Tr.len - e.r)) * PPU, ux = e.mntUx, uy = e.mntUy, x0 = X(e.x) + ux * c, y0 = Y(e.y) + foot + uy * c;
              l.globalAlpha = Min(1, Min(u * 5, (1 - u) * 3));
              foreach (var (col, w) in new[] { ("#3a0610", 8), ("#ff5a4a", 4) }) {
                l.strokeStyle = col; l.lineWidth = w; l.beginPath();
                l.moveTo(Round(x0 - ux * 10 - uy * 12), Round(y0 - uy * 10 + ux * 12)); l.lineTo(Round(x0), Round(y0)); l.lineTo(Round(x0 - ux * 10 + uy * 12), Round(y0 - uy * 10 - ux * 12)); l.stroke();
              }
            }
            l.lineWidth = 1; l.globalAlpha = 1;
            return;
          }
          if (e.mntSt != "lie" || h.fly != null || h.hp <= 0) return;
          var p = Sim.mntSpot(e.mntP, h.x, h.y, 1); bool hot = e.mntK < 0.9 && Floor(s.t * 12) % 2 != 0;
          if (p.d > 120 || e.mntIn) return;   // (he stands on it as it is: off first)
          var hem = e.mntP[e.mntP.Count - 1]; double v = JsMath.Hypot(hem.x - p.x, hem.y - p.y) > 24 ? 20 : -20;   // a little further on, or he would stand behind it
          double x = Round(X(p.x + e.mntUx * v)), y = Round(Y(p.y + e.mntUy * v)) + foot - 26 - Round(Abs(Sin(s.t * 6)) * 7);
          foreach (var (c, m) in new[] { ("#3a1a08", 1), (hot ? "#ff7a4a" : "#ffe060", 0) }) {   // a pair of footprints, and a tick under them that says: here
            l.fillStyle = c;
            for (int k = 0; k < 2; k++) for (int j = 0; j < 8; j++) for (int i = 0; i < 5; i++) if (MNT_FOOT[j][k != 0 ? 4 - i : i] == '1') l.fillRect(x + (k != 0 ? 2 : -12) + i * 2 - m, y - 8 + j * 2 + (k != 0 ? 0 : 3) - m, 2 + m * 2, 2 + m * 2);
            for (int i = 0; i < 4; i++) l.fillRect(x - 4 + i - m, y + 14 + i - m, 8 - i * 2 + m * 2, 1 + m * 2);
          }
        }
        static readonly string[] MNT_SCRAPS = { "#d02a4e", "#f6efe2", "#ffd84a", "#8c1030" };
        static void mntFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "mntslip") {   // heels over head: two arcs, a puff, a scrap of gold cord
            l.globalAlpha = 1 - q; l.strokeStyle = "#fff4d8"; l.lineWidth = 2;
            for (int i = 0; i < 2; i++) { double a = -PI / 2 + (i != 0 ? 0.5 : -0.5) + (f.ux < 0 ? -1 : 1) * e * 1.6; l.beginPath(); l.arc(Round(x), Round(y), 9 + i * 5 + e * 4, a, a + 1.1); l.stroke(); }
            l.lineWidth = 1;
            for (int i = 0; i < 5; i++) { double a = i * 1.3 + f.seed, d = 5 + e * 13; l.fillStyle = i % 2 != 0 ? "#e8d8c0" : "#ffd84a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + 8 + Sin(a) * d * 0.4 - Sin(q * PI) * 5) - 1, 3, 2); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "mntdrop") {   // it settles over the place where she fell, and sinks away
            double R = 12 + e * 14; l.globalAlpha = Min(1, (1 - q) * 2);
            pxEllipse(l, Round(x), Round(y) + 6, R + 2, R * 0.5 + 2, "#f6efe2"); pxEllipse(l, Round(x), Round(y) + 6, R - 1, R * 0.5 - 1, "#b4163a");
            l.fillStyle = "#7c0c2a"; for (int i = 0; i < 5; i++) l.fillRect(Round(x - R * 0.6 + i * R * 0.28), Round(y + 3 + (i % 2) * 4), 5, 1);
            l.globalAlpha = 1; return;
          }
          double x1 = X(f.x1), y1 = Y(f.y1);   // mntpull: the jerk runs along the cloth to her neck, scraps and gold threads fly
          if (q < 0.18) { l.globalAlpha = 0.9; pxEllipse(l, Round(x), Round(y), 16, 11, "#ffffff"); l.globalAlpha = 1; }
          for (int i = 0; i < 8; i++) { double u = Min(1, q * 3) - i * 0.07; if (u < 0 || u > 1) continue; l.globalAlpha = 1 - (double)i / 9; double X1 = x + (x1 - x) * u, Y1 = y + (y1 - y) * u + Sin(u * PI) * -14; l.fillStyle = i % 2 != 0 ? "#ffd84a" : "#ffffff"; l.fillRect(Round(X1) - 3, Round(Y1) - 3, 6, 6); }
          for (int i = 0; i < 16; i++) {
            bool own = i % 2 != 0; double a = i * 2.39996 + f.seed, d = (8 + 40 * hash(i + f.seed, 7)) * e, cx = own ? x1 : x, cy = own ? y1 : y, z = 2 + i % 3;
            l.globalAlpha = q < 0.5 ? 1 : (1 - q) * 2; l.fillStyle = MNT_SCRAPS[i % 4];
            l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.8 - Sin(q * PI) * 12), z + 1, z);
          }
          l.globalAlpha = 1;
        }
    }
}
