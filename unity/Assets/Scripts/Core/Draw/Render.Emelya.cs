// render.js: Емелина печь (C407): emlRow, emlLift, emlTop, emlGround, emlActors, emlDraw, emlRed, emlAir, emlFx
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
        // Емелина печь (emlSystem in Sim.Emelya.cs). `emlLift`: how high he lies on it; `emlGround`: dust behind the logs, the glow before its mouth; `emlActors`, `emlDraw`: the stove under him, the quilt over his legs, the pails, the sledge; `emlAir`, over the
        // night: smoke and sparks out of the chimney, the axe, the pike and what it wills; `emlFx`
        static int emlRow(double a) => ((int)(Round(a / (PI / 8)) % 16) + 16) % 16;
        static double emlLift(Game s)
        {
          var P = s.eml; var C = CONFIG.props.emelya; if (P == null || s.over) return 0; const double top = 20;
          if (P.st == "end") return P.t < 0.3 ? Round(top * (1 - P.t / 0.3) + Sin(P.t / 0.3 * PI) * 12) : 0;
          if (P.st == "rise") { double q = Min(1, P.t / C.up); return Round(top * q * q * (3 - 2 * q) + Sin(q * PI) * 5); }
          return top + (P.v > 0.3 ? Round(Sin(s.t * 21) * (0.6 + P.heat * 0.5)) : 0);
        }
        static (double x, double y) emlTop(Game s, double v, double z, Func<double, double> X, Func<double, double> Y)   // where the spot `v` ahead on the stove, `z` up, is on the screen
        {
          var P = s.eml; bool on = P.st != "end"; double x = on ? s.hero.x : P.x, y = on ? s.hero.y : P.y; return (X(x) + Cos(P.a) * v * 1.3, Y(y) + 10 + Sin(P.a) * v * 0.708 - z * 1.09);
        }
        static void emlGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.eml; var h = s.hero; double x = Round(X(P.st == "end" ? P.x : h.x)), y = Round(Y(P.st == "end" ? P.y : h.y)) + 10, ux = Cos(P.a), uy = Sin(P.a);
          double k = P.st == "rise" ? Min(1, P.t / CONFIG.props.emelya.up) : P.st == "end" ? Max(0, 1 - Max(0, P.t - 0.5) / 0.4) : 1;
          l.globalAlpha = 0.4 * k; l.fillStyle = "#0a0612"; for (int j = -10; j <= 10; j++) { double w = Round(Sqrt(1 - j * j / 121.0) * 27 * k); l.fillRect(x - w, y + j, w * 2, 1); } l.globalAlpha = 1;
          if (P.st == "ride") {
            for (int g = -1; g <= 1; g += 2) for (int i = 1; i < 9; i++) { double d = 14 + i * 7 - s.t * 90 % 7; l.globalAlpha = 0.32 * (1 - i / 9.0) * P.v; l.fillStyle = "#1c1020"; l.fillRect(Round(x - ux * d * 1.5 - uy * g * 14) - 2, Round(y - uy * d * 1.1 + ux * g * 9), 4, 2); }   // the ruts
            for (int i = 0; i < 8; i++) { double q = (s.t * 2.2 + i / 8.0) % 1, g = (i * 37 % 11) / 5.0 - 1; int w = 2 + (int)Round(q * 4); l.globalAlpha = 0.5 * (1 - q) * P.v; l.fillStyle = i % 2 != 0 ? "#e8dcc4" : "#b8a68c"; l.fillRect(Round(x - ux * (18 + q * 22) - uy * g * 15) - (w >> 1), Round(y - uy * (14 + q * 16) + ux * g * 10 - q * 7), w, w); }
            l.globalAlpha = 1; if (uy > -0.35) glow(Round(x + ux * 24), Round(y + uy * 16 - 4), 20 + P.heat * 16, "rgba(255,150,50,A)", 0.3 + P.heat * 0.4 + Sin(s.t * 17) * 0.05);
          }
        }
        static readonly Foe emlStoveA = new Foe { emlK = "stove" }, emlQuiltA = new Foe { emlK = "quilt" }, emlSledA = new Foe { emlK = "sled" };
        static readonly Foe[] emlPailA = { new Foe { emlK = "pail" }, new Foe { emlK = "pail" } };
        static void emlActors(Game s, List<Foe> actors)
        {
          var P = s.eml; var h = s.hero; bool on = P.st != "end"; void put(Foe a, double x, double y) { a.x = x; a.y = y; actors.Add(a); }
          put(emlStoveA, on ? h.x : P.x, on ? h.y - 0.02 : P.y); if (P.st == "ride" && !s.over) put(emlQuiltA, h.x, h.y + 0.02);
          if (P.B != null) for (int i = 0; i < P.B.Count; i++) { var a = emlPailA[i]; a.emlB = P.B[i]; put(a, P.B[i].x, P.B[i].y); }
          if (P.sled != null) put(emlSledA, P.sled.x, P.sled.y);
        }
        static void emlDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.eml; var C = CONFIG.props.emelya; double x = Round(X(a.x)), y = Round(Y(a.y));
          if (a.emlK == "quilt") { l.drawImage(SP["emlquilt"][0].n, x - 12, y - emlLift(s) + 5); return; }
          if (a.emlK == "pail") {
            var b = a.emlB; int f = (int)Floor(s.t * 13 + b.g) & 3, up = f % 2 != 0 ? 2 : 0; var p = SP["emlpail"][f]; shadow(x, y + 9, 12); l.drawImage(Cos(P.a) < 0 ? p.f : p.n, x - 10, y - 14 - up);
            for (int i = 0; i < 4; i++) { double q = (s.t * 2.6 + i / 4.0 + b.g * 0.3) % 1, d = i * 2.4 + b.g; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#bff2ff" : "#58b8ec"; l.fillRect(Round(x + Cos(d) * q * 10), Round(y - 9 - Sin(q * PI) * 9 + q * 8), 2, 2); } l.globalAlpha = 1; return;
          }
          if (a.emlK == "sled") {
            var D = P.sled; var p = SP["emlsled"][emlRow(Atan2(D.uy, D.ux))]; shadow(x, y + 9, 26); l.drawImage(p.n, x - 23, y - 16 - (Floor(s.t * 15) % 2));
            for (int i = 0; i < 12; i++) { double q = (s.t * 3 + i / 12.0) % 1, g = (i * 29 % 13) / 6.0 - 1; double w = 2 + Round(q * 3); l.globalAlpha = 0.8 * (1 - q); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#bcd8f4"; l.fillRect(Round(x - D.ux * (14 + q * 26) - D.uy * g * 11), Round(y + 9 - D.uy * (10 + q * 18) + D.ux * g * 7 - Sin(q * PI) * 8), w, w); } l.globalAlpha = 1; return;
          }
          var im = SP["emlstove"][emlRow(P.a) * 4 + (P.st == "ride" ? (int)Floor(Or(P.way, 0)) & 3 : 0)]; double by = y + 10 - 46, dy = 0, sq0 = 0;
          if (P.st == "rise") { double q = Min(1, P.t / C.up); dy = Round((1 - q * q * (3 - 2 * q)) * 46); }
          else if (P.st == "end") { sq0 = P.t < 0.12 ? P.t / 0.12 * 5 : P.t < 0.3 ? 5 - (P.t - 0.12) / 0.18 * 7 : P.t < 0.4 ? -2 + (P.t - 0.3) * 20 : 0; dy = P.t > 0.5 ? Round((P.t - 0.5) / (C.gone - 0.5) * 50) : 0; }
          else dy = P.v > 0.3 ? -Round(Abs(Sin(s.t * 10.5)) * (0.5 + P.heat)) : 0;
          l.save(); if (dy > 0) { l.beginPath(); l.rect(x - 30, by - 24, 60, 24 + 62); l.clip(); } int sq = (int)Round(sq0); l.drawImage(im.n, x - 28 - (sq >> 1), by + dy + sq, im.w + sq, im.h - sq);
          if (P.heat > 0.15 && P.st == "ride") { l.globalCompositeOperation = "lighter"; l.globalAlpha = Min(0.5, P.heat * 0.42) * (0.8 + Sin(s.t * 13) * 0.2); l.drawImage(emlRed(emlRow(P.a) * 4), x - 28, by + dy); l.globalAlpha = 1; l.globalCompositeOperation = "source-over"; }
          l.restore();
        }
        static readonly Dictionary<int, HtmlCanvas> emlHotC = new Dictionary<int, HtmlCanvas>();
        static HtmlCanvas emlRed(int f)   // red-hot: its picture in one colour
        {
          if (emlHotC.TryGetValue(f, out var c)) return c;
          var im = SP["emlstove"][f]; c = new HtmlCanvas(); c.width = (int)im.w; c.height = (int)im.h; var g = c.getContext("2d"); g.drawImage(im.n, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#e0501c"; g.fillRect(0, 0, im.w, im.h); emlHotC[f] = c; return c;
        }
        static readonly string[] EML_SPARK = { "#ffe06a", "#ff9a2a", "#f0541a" }, EML_FLAME = { "#f0641a", "#ffb02e", "#fff2a8" }, EML_DROP = { "#e8fcff", "#8cdcff", "#3a98dc" }, EML_SOOT = { "#2a2230", "#4a4050", "#6c6070", "#1a141e" };
        static void emlAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.eml; var h = s.hero; var (cx, cy) = emlTop(s, -10.2, 29, X, Y); double ux = Cos(P.a), uy = Sin(P.a); bool on = P.st == "ride";
          if (on || P.st == "end" && P.t < 0.5) {
            for (int i = 0; i < 9; i++) { double q = (s.t * 1.05 + i / 9.0) % 1; int w = 3 + (int)Round(q * 8); l.globalAlpha = 0.62 * (1 - q) * Min(1, q * 8); l.fillStyle = i % 2 != 0 ? "#f2eef6" : "#c4bece"; double px = Round(cx - ux * q * 34 * P.v + Sin(i * 2.1 + s.t * 2) * q * 5), py = Round(cy - q * 26 - uy * q * 20 * P.v); l.fillRect(px - (w >> 1), py - (w >> 1) + 1, w, w - 2); l.fillRect(px - (w >> 1) + 1, py - (w >> 1), w - 2, w); }
            if (P.heat > 0.25) for (int i = 0; i < 10; i++) { double q = (s.t * 2.1 + i / 10.0) % 1; if (i / 10.0 > P.heat) continue; l.globalAlpha = 1 - q; l.fillStyle = EML_SPARK[i % 3]; l.fillRect(Round(cx - ux * q * 26 * P.v + Sin(i * 1.7) * (3 + q * 7)), Round(cy - q * 22 - uy * q * 14), 2, 2); }
            l.globalAlpha = 1;
            if (P.heat > 0.55) for (int i = 0; i < 3; i++) { double z = 5 + Round(3 * Sin(s.t * 23 + i * 2.2)); l.fillStyle = EML_FLAME[i]; l.fillRect(Round(cx) - 3 + i, Round(cy) - z + i * 2, 6 - i * 2, z); }
          }
          if (P.axe != null) { var A = P.axe; double x = Round(X(A.x)), y = Round(Y(A.y)) - 12; var im = SP["emlaxe"][(int)Floor(A.t * 22) & 7]; l.globalAlpha = 0.35; l.fillStyle = "#0a0612"; l.fillRect(x - 6, y + 20, 12, 3); l.globalAlpha = 0.55; l.fillStyle = "#e8f0ff"; for (int i = 0; i < 10; i++) { double a = A.t * 17 - i * 0.16; l.globalAlpha = 0.5 * (1 - i / 10.0); l.fillRect(Round(x + Cos(a) * 15) - 1, Round(y + Sin(a) * 15) - 1, 3, 3); } l.globalAlpha = 1; l.drawImage(im.n, x - 15, y - 15); }
          if (P.st == "end" && P.t < 0.85) { var im = SP["emlword"][3]; double k = Min(1, P.t / 0.1); l.globalAlpha = P.t > 0.65 ? Max(0, (0.85 - P.t) * 5) : k; l.drawImage(im.n, Round(X(P.x) - im.w / 2.0), Max(im.h + 2, Round(Y(P.y) - 34 - (1 - k) * 6)) - im.h); l.globalAlpha = 1; }
          double v0 = s.t - P.wt; if (P.st == "end" || P.wk < 0 || v0 > 1.35) return; double hx = X(h.x), hy = Y(h.y) - emlLift(s);
          if (v0 < 0.85) {   // the pike leaps over him
            double q = v0 / 0.85; int g = P.w % 2 != 0 ? 1 : -1; double x = hx + g * (q - 0.5) * 78, y = hy - 8 - Sin(q * PI) * 34; var im = SP["emlpike"][q < 0.36 ? 0 : q < 0.64 ? 1 : 2]; l.drawImage(g < 0 ? im.f : im.n, Round(x - 20), Round(y - 17));
            for (int i = 0; i < 10; i++) { double u = Max(0, q - 0.03 - i * 0.028), v = q - u; l.globalAlpha = Max(0, 0.9 - v * 2.6); l.fillStyle = i % 2 != 0 ? "#e4fbff" : "#62c0f0"; l.fillRect(Round(hx + g * (u - 0.5) * 78 - g * 8 + Sin(i * 5) * 4), Round(hy - 8 - Sin(u * PI) * 34 + v * v * 160 + i % 3 * 2), 2, 3); } l.globalAlpha = 1;
          }
          if (v0 > 0.12) { var im = SP["emlword"][(int)P.wk]; double k = Min(1, (v0 - 0.12) / 0.12), y = Max(im.h + 2, Round(hy - 30 - (1 - k) * 6)); l.globalAlpha = v0 > 1.1 ? Max(0, (1.35 - v0) * 4) : k; l.drawImage(im.n, Round(hx - im.w / 2.0), y - im.h); l.globalAlpha = 1; }
        }
        static void emlFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = Round(X(f.x)), y = Round(Y(f.y)), foot = CONFIG.bog.foot * PPU;
          if (f.type == "emlflat") {   // squashed: stars of dust to both sides
            for (int i = 0; i < 9; i++) { double a = i * 2.399 + f.k, r = (5 + i * 5 % 13) * e + 3; int w = i % 3 != 0 ? 2 : 3; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#fff6dc" : "#d8b888"; l.fillRect(Round(x + Cos(a) * r * 1.3), Round(y + foot + Sin(a) * r * 0.55 - Sin(q * PI) * 4), w, w); }
            if (q < 0.35) { l.globalAlpha = 1 - q * 2.6; l.fillStyle = "#ffffff"; for (int i = 0; i < 8; i++) { double a = i * PI / 4; for (int j = 4; j < 11; j += 2) l.fillRect(Round(x + Cos(a) * j) - 1, Round(y + Sin(a) * j * 0.8) - 1, 2, 2); } }
          } else if (f.type == "emlsplash") {
            l.globalAlpha = 1 - q * q; for (int i = 0; i < 12; i++) { double a = i * 2.399 + f.k, r = (4 + i * 7 % 12) * e; l.fillStyle = EML_DROP[i % 3]; l.fillRect(Round(x + Cos(a) * r), Round(y + foot - 4 + Sin(a) * r * 0.6 - Sin(q * PI) * 9), 2, i % 2 != 0 ? 3 : 2); }
            l.globalAlpha = 0.6 * (1 - q); l.fillStyle = "#58b8ec"; double w = Round(6 + e * 7); l.fillRect(x - w, y + foot, w * 2, 2); l.fillRect(x - w + 3, y + foot - 1, w * 2 - 6, 4);
          } else if (f.type == "emllogs") {   // firewood for the stove
            double x1 = X(f.x1), y1 = Y(f.y1); for (int i = 0; i < 3; i++) { double u = Max(0, Min(1, q * 1.3 - i * 0.14)); if (u <= 0 || u >= 1) continue; var im = SP["emllog"][(i + (int)Floor(q * 9)) & 1]; l.drawImage(im.n, Round(x + (x1 - x) * u + (i - 1) * 6 * Sin(u * PI)) - 6, Round(y - 6 + (y1 - y) * u - Sin(u * PI) * (16 + i * 5)) - 4); }
            if (q < 0.3) { l.globalAlpha = 1 - q * 3; l.fillStyle = "#ffffff"; for (int j = -9; j < 10; j++) l.fillRect(x + j, y - 4 + Round(j * 0.7), 2, 2); }
          } else if (f.type == "emlpuff" || f.type == "emlsnow") {
            bool pf = f.type == "emlpuff"; int n = pf ? 9 : 22, R = pf ? 11 : 24; l.globalAlpha = 1 - q; for (int i = 0; i < n; i++) { double a = i * 2.399, r = (0.4 + i * 7 % 10 / 16.0) * R * e, w = 4 - Round(q * 2); l.fillStyle = pf ? i % 2 != 0 ? "#e4f8ff" : "#9cc8e4" : i % 4 != 0 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(x + Cos(a) * r), Round(y + foot - 4 + Sin(a) * r * 0.65 - Sin(q * PI) * 9), w, w); }
          } else if (f.type == "emlsoot") {   // the sneeze
            double R = f.r * PPU; for (int i = 0; i < 46; i++) { double a = i * 2.399, k = Sqrt((i + 0.5) / 46), r = R * k * (0.25 + 0.75 * e); int w = (int)Round((7 + i % 4 * 3) * (1 - q * 0.6)); l.globalAlpha = 0.78 * (1 - q) * (1 - q * 0.3); l.fillStyle = EML_SOOT[i % 4]; double px = Round(x + Cos(a) * r), py = Round(y + foot + Sin(a) * r * 0.7 - q * 14); l.fillRect(px - (w >> 1), py - (w >> 1) + 1, w, w - 2); l.fillRect(px - (w >> 1) + 1, py - (w >> 1), w - 2, w); }
            if (q < 0.5) { l.globalAlpha = 1 - q * 2; for (int i = 0; i < 26; i++) { double a = i / 26.0 * PI * 2, r = R * e; l.fillStyle = i % 2 != 0 ? "#ffd06a" : "#ff8a2a"; l.fillRect(Round(x + Cos(a) * r), Round(y + foot + Sin(a) * r * 0.7), 3, 3); } }
          }
          l.globalAlpha = 1;
        }
    }
}
