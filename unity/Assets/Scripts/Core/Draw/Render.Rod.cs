// render.js: Удочка (C411): rodTight, rodWater, rodGround, rodCurve, rodChev, rodAir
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
        // `rodGround`: the pool round the float, and the wake of whoever is on the hook; `rodAir`: the rod, bent as the fish pulls, the line (white, then gold, the nearer he is to pulling it out), the float, arrows away from the fish, its tail, a splash where it comes down, his string of fish, the soup
        const string RODINK = "#150d1c";
        static double rodTight(Game s) => s.rod != null && s.rod.st == "bite" ? Min(1, s.rod.p / CONFIG.hero.rod.pull) : 0;
        static void rodWater(double x, double y, double r, double t, double al) {   // a pool, its waves going outwards
          l.globalAlpha = 0.5 * al; l.fillStyle = "#16507e"; l.beginPath(); l.ellipse(x, y, r, r * 0.72, 0, 0, PI * 2); l.fill(); l.globalAlpha = 0.45 * al; l.fillStyle = "#2f86b8"; l.beginPath(); l.ellipse(x, y - 1, r * 0.8, r * 0.55, 0, 0, PI * 2); l.fill();
          for (int i = 0; i < 2; i++) { double q = (t * 0.9 + i * 0.5) % 1; l.globalAlpha = (1 - q) * 0.9 * al; l.strokeStyle = i != 0 ? "#8fd4f4" : "#d8f4ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, r * (0.15 + q * 0.85), r * 0.72 * (0.15 + q * 0.85), 0, 0, PI * 2); l.stroke(); }
          l.globalAlpha = al; for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2 + t * 0.35, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.72); l.fillStyle = RODINK; l.fillRect(u - 1, v - 1, 4, 3); l.fillStyle = i % 2 != 0 ? "#d8f4ff" : "#8fd4f4"; l.fillRect(u, v, 2, 1); } l.globalAlpha = 1;
        }
        static void rodGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.rod; var K = CONFIG.hero.rod; var h = s.hero; if (P == null || s.over) return;
          if (P.st == "wait") rodWater(X(P.x), Y(P.y) + 3, K.pond * PPU * Min(1, 0.3 + P.t * 4), s.t, 1);
          if (P.st != "bite") return;
          foreach (var e in rodHung(s)) {
            for (int i = 4; i > 0; i--) { double a = P.a - P.sg * (e.lasso.i * K.lag + i * 0.17), x = X(h.x + Cos(a) * P.R), y = Y(h.y + Sin(a) * P.R) + 5, r = (e.r + 4) * PPU * (1 - i * 0.13) * 0.8; if (P.t < i * 0.1) continue; l.globalAlpha = 0.5 - i * 0.09; l.fillStyle = "#2f86b8"; l.beginPath(); l.ellipse(x, y, r, r * 0.6, 0, 0, PI * 2); l.fill(); }
            l.globalAlpha = 1; rodWater(X(e.x), Y(e.y) + 5, (e.r + 5) * PPU, s.t * 2 + e.lasso.i * 0.3, 1);
          }
        }
        static void rodCurve(double x0, double y0, double cx, double cy, double x1, double y1, double w, string c, bool ink) {
          double n = Max(6, Ceil((Hypot(cx - x0, cy - y0) + Hypot(x1 - cx, y1 - cy)) / 1.2)); (double, double) at(double q) => (Round((1 - q) * (1 - q) * x0 + 2 * q * (1 - q) * cx + q * q * x1), Round((1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * cy + q * q * y1));
          if (ink) { l.fillStyle = RODINK; for (int i = 0; i <= n; i++) { var (a, b) = at(i / n); l.fillRect(a - 1, b - 1, w + 2, w + 2); } } l.fillStyle = c; for (int i = 0; i <= n; i++) { var (a, b) = at(i / n); l.fillRect(a, b, w, w); }
        }
        static void rodChev(double x, double y, double ux, double uy, string c) {   // one of the three arrows
          for (int j = 0; j < 2; j++) { int w = j == 0 ? 5 : 3; l.fillStyle = j == 0 ? RODINK : c; for (int i = -6; i <= 6; i++) { double b = 4 - Abs(i) * 0.9; l.fillRect(Round(x + ux * b - uy * i) - (w >> 1), Round(y + uy * b + ux * i) - (w >> 1), w, w); } }
        }
        static double rodHalf(Foe e) { var S = SP[Or(e.spr, ENEMIES[e.type].sprite)]; return S != null ? S[0].h / 2.0 : 8; }
        static void rodAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.rod; var K = CONFIG.hero.rod; var h = s.hero; double hx = X(h.x), hy = Y(h.y);
          if (P != null && !s.over && P.st != "yank") {
            bool fly = P.st == "fly", bite = P.st == "bite"; var L = bite ? rodHung(s) : new List<Foe>(); double q = Min(1, P.t / K.fly), gx = fly ? X(P.x0 + (P.x - P.x0) * q) : X(P.x), gy = (fly ? Y(P.y0 + (P.y - P.y0) * q) - Sin(q * PI) * 34 : Y(P.y) + 2), d = Or(Hypot(gx - hx, gy - hy), 1), ux = (gx - hx) / d, uy = (gy - hy) / d, TT = rodTight(s);
            double k = fly ? Max(0, 1 - q * 2.5) : 0, tx = hx + ux * (13 - k * 24) + (bite ? ux * (4 + TT * 5) : 0), ty = hy - 25 + uy * 7 + (bite ? 3 + TT * 8 + Sin(s.t * 40) * 0.8 : 0), bx = hx + ux * 3, by = hy - 5;
            double sag = bite ? 4 * (1 - TT) : fly ? 0 : 12; var c = bite ? (TT > 0.66 ? "#ffd84c" : TT > 0.33 ? "#fff09a" : "#ffffff") : "#e6f2f8";
            rodCurve(tx, ty, (tx + gx) / 2, (ty + gy) / 2 + sag, L.Count > 0 ? X(L[0].x) : gx, L.Count > 0 ? Y(L[0].y) - 3 : gy - 2, 1, c, bite);
            for (int i = 1; i < L.Count; i++) rodCurve(tx, ty, (tx + X(L[i].x)) / 2, (ty + Y(L[i].y)) / 2 + sag, X(L[i].x), Y(L[i].y) - 3, 1, c, true);
            rodCurve(bx, by, bx + (hx - bx) * 0.3 + ux * 4, hy - 20, tx, ty, 2, "#a8642a", true); l.fillStyle = "#ffb060"; l.fillRect(Round(bx), Round(by) - 3, 2, 2);
            if (!bite) spr("rodfloat", fly ? 0 : P.t > K.nib * 0.45 && P.t < K.nib ? 2 + Floor(s.t * 16) % 2 : Floor(s.t * 5) % 2, gx, gy - 4, false, false);
            if (bite) {
              foreach (var e in L) spr("rodtail", Floor(s.t * 14 + e.lasso.i) % 2, X(e.x), Y(e.y) + rodHalf(e) + 2, false, false);
              for (int i = 0; i < 3; i++) { bool on = TT * 3 > i + 0.05, nx = !on && TT * 3 > i - 1 && Floor(s.t * 9) % 2 != 0; double m = 26 + i * 10 + Sin(s.t * 9) * 1.5; rodChev(hx - Cos(P.a) * m, hy - 4 - Sin(P.a) * m, -Cos(P.a), -Sin(P.a), on ? "#ffd84c" : nx ? "#ffffff" : "#8fd4f4"); }
              if (P.t < 0.75 && L.Count > 0) { var D = SP["rodword"][0]; double z = P.t < 0.1 ? 0.6 + P.t * 4 : 1, w = Round(D.w * z), hh = Round(D.h * z); var e = L[0]; double x = Max(D.w / 2.0 + 2, Min(W - D.w / 2.0 - 2, X(e.x))), y = Max(D.h / 2.0 + 2, Y(e.y) - 26 - Abs(Sin(P.t * 18)) * 3); l.globalAlpha = Min(1, (0.75 - P.t) * 6); l.drawImage(D.n, 0, 0, D.w, D.h, Round(x - w / 2), Round(y - hh / 2), w, hh); l.globalAlpha = 1; }
            }
          } else if (P != null && !s.over) {   // out they come
            double ux = P.ux, uy = P.uy, tx = hx + ux * 12, ty = hy - 22 + uy * 8;
            foreach (var e in rodHung(s)) { double y = Y(e.y) - lassoLift(e); rodCurve(tx, ty, (tx + X(e.x)) / 2, Min(ty, y) - 8, X(e.x), y - 3, 1, "#fff7c8", false); spr("rodtail", Floor(s.t * 20 + e.lasso.i) % 2, X(e.x), y + rodHalf(e) + 2, false, false);
              for (int i = 0; i < 4; i++) { double g = (s.t * 3 + i * 0.25) % 1; l.globalAlpha = 1 - g; l.fillStyle = i % 2 != 0 ? "#d8f4ff" : "#5cb4e4"; l.fillRect(Round(X(e.x) + (hash(i, e.id % 31) - 0.5) * 16), Round(y + 6 + g * 18), 2, 2); } l.globalAlpha = 1; }
            rodCurve(hx + ux * 3, hy - 5, hx, hy - 20, tx, ty, 2, "#a8642a", true);
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, k = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "rodland") {   // smack, like a fish on the bank
              double r = f.r * PPU * Min(1, 0.3 + k * 0.7); l.globalAlpha = (1 - q) * 0.45; l.fillStyle = "#5cb4e4"; l.beginPath(); l.ellipse(x, y + 3, r, r * 0.78, 0, 0, PI * 2); l.fill();
              l.globalAlpha = 1 - q; for (int j = 0; j < 2; j++) { l.strokeStyle = j == 0 ? RODINK : f.n > 7 ? "#ffd84c" : "#d8f4ff"; l.lineWidth = j == 0 ? 5 : 3; l.beginPath(); l.ellipse(x, y + 3, r, r * 0.78, 0, 0, PI * 2); l.stroke(); }
              for (int i = 0; i < 14; i++) { double a = i * 0.449 + f.seed, m = (12 + 26 * hash(i, f.seed)) * k, u = Round(x + Cos(a) * m), v = Round(y + Sin(a) * m * 0.7 - Sin(Min(1, q * 1.2) * PI) * (14 + 16 * hash(i + 9, f.seed))), z = q < 0.5 ? 3 : 2; l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = RODINK; l.fillRect(u - 1, v - 1, z + 2, z + 2); l.fillStyle = i % 3 != 0 ? "#8fd4f4" : "#ffffff"; l.fillRect(u, v, z, z); }
              l.globalAlpha = 1;
            } else if (f.type == "rodslip") {   // off the hook
              l.globalAlpha = 1 - q; rodCurve(x, y, x + 9 * Sin(q * 12), y - 14 * k, x + 4, y - 26 * k, 1, "#ffffff", true); for (int i = 0; i < 8; i++) { double a = i * 0.785, m = 5 + 15 * k; l.fillStyle = i % 2 != 0 ? "#8fd4f4" : "#ffffff"; l.fillRect(Round(x + Cos(a) * m), Round(y + Sin(a) * m * 0.7 - Sin(q * PI) * 8), 2, 2); } l.globalAlpha = 1;
            } else if (f.type == "rodsoup") {   // «Уха!»: its steam all round
              double r = f.r * PPU * k; for (int i = 0; i < 20; i++) { double b = i / 20.0 * PI * 2 + 0.2, m = r * (0.75 + 0.25 * hash(i, 5)), z = Round(5 + 5 * Sin(q * PI) * (0.6 + 0.4 * hash(i, 8))); l.globalAlpha = (1 - q) * 0.75; l.fillStyle = i % 2 != 0 ? "#fff6e0" : "#ffe2a8"; l.beginPath(); l.ellipse(hx + Cos(b) * m, hy + Sin(b) * m * 0.78, z, z * 0.8, 0, 0, PI * 2); l.fill(); }
              var D = SP["rodword"][1]; double up = Min(1, q * 6), a = Min(1, (1 - q) * 4); spr("rodpot", Floor(s.t * 7) % 2, hx, hy - 30 - up * 6, false, false, a); l.globalAlpha = a; l.drawImage(D.n, Round(Max(2, Min(W - D.w - 2, hx - D.w / 2.0))), Round(Max(2, hy - 72 - up * 4 - Abs(Sin(q * 16)) * 2))); l.globalAlpha = 1;
            }
          }
          if (!s.over && s.stats.rod > 0 && s.rodCan > 0 && (P != null && P.st != "fly" || s.rodT > CONFIG.hero.rod.every * 0.75)) {   // his string of fish
            double n = CONFIG.hero.rod.can, y = hy - 44; l.fillStyle = RODINK; l.fillRect(Round(hx - n * 5) - 1, y - 4, n * 10 + 2, 3); l.fillStyle = "#d8b070"; l.fillRect(Round(hx - n * 5), y - 3, n * 10, 1);
            for (int i = 0; i < n; i++) { double x = Round(hx - (n - 1) * 5 + i * 10); if (i < s.rodCan) { double o = Round(Sin(s.t * 6 + i)); l.fillStyle = RODINK; l.fillRect(x - 3, y - 3, 6, 9); l.fillRect(x - 4, y + 5 + o, 8, 4); l.fillStyle = "#8fd4f4"; l.fillRect(x - 2, y - 2, 4, 7); l.fillStyle = "#ffffff"; l.fillRect(x - 2, y - 1, 1, 5); l.fillStyle = "#f0642a"; l.fillRect(x - 3, y + 6 + o, 2, 2); l.fillRect(x + 1, y + 6 + o, 2, 2); l.fillRect(x - 1, y + 5, 2, 2); } else { l.fillStyle = RODINK; l.fillRect(x - 1, y - 2, 3, 4); l.fillStyle = "#9aa4b8"; l.fillRect(x, y - 1, 1, 2); } }
          }
        }
    }
}
