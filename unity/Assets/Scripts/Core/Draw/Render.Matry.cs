// render.js: Элита-матрёшка (C313): matryBody, matryCracks, drawHusk, huskGround, drawHusked, matryBurstFx, matryOpenFx, matryFadeFx
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // sprites.js: her three shells, the row each parts at, the colours of their splinters and petals
        static readonly double[][] MATRY_SIZE = { new double[] { 38, 56 }, new double[] { 32, 46 }, new double[] { 26, 37 } }; static readonly double[] MATRY_SEAM = { 27, 22, 18 };
        static readonly string[][] MATRY_CHIP = {   // wood, dress 2, shawl 2, dark wood, dress 3, shawl 3
          new[] { "#e0b078", "#ce2430", "#f0b020", "#a8703c", "#f0504a", "#ffd95a" }, new[] { "#e0b078", "#3658c8", "#24a062", "#a8703c", "#6a92f0", "#6cd48a" }, new[] { "#e0b078", "#443454", "#7c34a8", "#a8703c", "#6a5478", "#b06ad8" } };
        static readonly string[][] MATRY_BLOOM = { new[] { "#ffe9a8", "#ff8aa0" }, new[] { "#c8501a", "#ffd84a" }, new[] { "#ffc83a", "#ff5a2a" } };
        // Элита-матрёшка. A shell is one picture cut at its seam (MATRY_SEAM): the lid above, the bottom below. While she wears it, it
        // leans from side to side as she hops (four bands, each shifted a pixel more), the lid jumps a little as she lands or is struck
        // and her eyes glint in the gap, and it cracks as it wears out
        static void matryBody(HtmlCanvas img, int lv, double x, double top, double lean, double gap)
        {
          double w = MATRY_SIZE[lv][0], h = MATRY_SIZE[lv][1], S = MATRY_SEAM[lv], x0 = Round(x - w / 2); const int n = 4;
          if (gap > 0) {   // the dark inside, and who looks out of it
            double m = Round(w * 0.27), o = Round(lean * 2);
            l.fillStyle = "#160a12"; l.fillRect(Round(x) - m + o, top + S - gap - 1, m * 2, gap + 3);
            if (gap > 1) { l.fillStyle = "#ffe04a"; l.fillRect(Round(x) - 5 + o, top + S - gap + 1, 3, Min(2, gap - 1)); l.fillRect(Round(x) + 2 + o, top + S - gap + 1, 3, Min(2, gap - 1)); }
          }
          if (!T(lean)) { if (gap > 0) { l.drawImage(img, 0, S, w, h - S, x0, top + S, w, h - S); l.drawImage(img, 0, 0, w, S, x0, top - gap, w, S); } else l.drawImage(img, x0, top); return; }
          for (int i = 0; i < n; i++) {
            double a = i < 2 ? Round(S * i / 2) : S + Round((h - S) * (i - 2) / 2), b = i < 1 ? Round(S / 2) : i < 2 ? S : i < 3 ? S + Round((h - S) / 2) : h;
            l.drawImage(img, 0, a, w, b - a, x0 + Round(lean * (n - 1 - i)), top + a - (i < 2 ? gap : 0), w, b - a);
          }
        }
        static void matryCracks(int lv, double x, double top, double f, double seed)   // `f`: how much of the shell is left
        {
          double w = MATRY_SIZE[lv][0], h = MATRY_SIZE[lv][1], S = MATRY_SEAM[lv]; int n = f > 0.75 ? 0 : f > 0.5 ? 1 : f > 0.25 ? 2 : 4;
          l.fillStyle = "#1c0a10";
          for (int i = 0; i < n; i++) {
            double px = Round(x + (hash(seed, i) - 0.5) * w * 0.5), py = top + S + 3 + Floor(hash(seed + 5, i) * (h - S) * 0.35);
            int d = hash(seed + 9, i) < 0.5 ? -1 : 1;
            for (int j = 0; j < 4; j++) { int v = j % 2 != 0 ? d : -d; l.fillRect(px, py, 1, 3); if (j < 3) l.fillRect(Min(px, px + v), py + 2, 2, 1); px += v; py += 2; }
          }
        }
        // the lid lying beside the bottom: in the first third of a second it flies off her and comes down there
        static void drawHusk(Game s, Husk k, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["matry"]; int lv = (int)k.lv; var im = SP["matry"][lv]; double w = MATRY_SIZE[lv][0], h = MATRY_SIZE[lv][1], S = MATRY_SEAM[lv], x = Round(X(k.x)), y = Round(Y(k.y)) + 8;
          if (x < -40 || y < -40 || x > W + 40 || y > H + 60) return;
          double left = Tr.lie - k.t, q = Min(1, k.t / 0.34), shy = k.who > 0 && !(s.freezeT > 0) ? Floor(s.t * 22) % 2 : 0;
          if (left < 2 && T(Floor(s.t * 9) % 2)) l.globalAlpha = 0.45;
          double bx = x - Round(w * 0.3 * q) + shy, by = y - (h - S), rx = Round(w * 0.3), lx = x + Round(w * 0.42 * q), ly = Round(y + 3 * q - (h - S) * (1 - q) - Sin(PI * q) * 26) - S;
          pxEllipse(l, bx, y - 1, Round(w * 0.36), 3, "rgba(10,6,20,0.45)"); if (q >= 1) pxEllipse(l, lx, y + 3, Round(w * 0.34), 3, "rgba(10,6,20,0.45)");
          l.drawImage(im.n, 0, S, w, h - S, Round(bx - w / 2), by, w, h - S);
          pxEllipse(l, bx, by + 1, rx, 3, "#d8a468"); pxEllipse(l, bx, by + 1, rx - 1, 2, "#24101a");   // the open rim
          double g = Floor(s.t * 5 + k.id) % 4;   // what glitters inside
          foreach (var (i, ox, c) in new (int, double, string)[] { (0, -4, "#8af06c"), (1, 1, "#93d2ff"), (2, 5, "#ffe48a") }) { l.fillStyle = c; l.fillRect(bx + ox - 1, by - 2 - (i == g ? 1 : 0), 2, 3); if (i == g) { l.fillStyle = "#ffffff"; l.fillRect(bx + ox - 1, by - 3, 1, 1); } }
          l.drawImage(im.n, 0, 0, w, S, Round(lx - w / 2) + (q >= 1 ? shy : 0), ly, w, S);
          l.globalAlpha = 1;
        }
        static void huskGround(Game s, Husk k, Func<double, double> X, Func<double, double> Y)   // a dotted ring round the halves: step in here
        {
          var Tr = CONFIG.elite.traits["matry"];
          if (k.t < Tr.young || k.t > Tr.lie) return;
          double x = Round(X(k.x)), y = Round(Y(k.y)) + 6, r = (s.hero.r + Tr.tread) * PPU + 3, a = 0.45 + 0.25 * Sin(s.t * 6 + k.id); const int n = 18;
          for (int i = 0; i < n; i++) { double b = (double)i / n * PI * 2 + s.t * 0.8; l.fillStyle = "rgba(40,20,10," + (a * 0.6).toFixed(3) + ")"; double px = Round(x + Cos(b) * r), py = Round(y + Sin(b) * r * 0.62); l.fillRect(px - 1, py + 1, 3, 1); l.fillStyle = "rgba(255,224,140," + (a).toFixed(3) + ")"; l.fillRect(px - 1, py, 3, 1); }
        }
        // a foe sitting in one of her shells: the bottom up to its chest, the lid on its head, its face in between
        static double drawHusked(Game s, Foe a, EnemyDef d, double sx, double sy, double lift, double szh, double fr, bool ice, bool flip)
        {
          int lv = (int)a.huskL; var im = SP["matry"][lv]; double w = MATRY_SIZE[lv][0], h = MATRY_SIZE[lv][1], S = MATRY_SEAM[lv]; var list = SP[d.sprite]; var fs = list[(int)(((fr % list.Count) + list.Count) % list.Count)];
          bool wt = a.flash > 0; double age = s.t - a.huskAt, hop = ice || a.dazeT > 0 || a.trapT > 0 ? 0 : Abs(Sin(s.t * 7 + a.phase)), up = Round(hop * 4) + lift;
          var shell = wt ? im.wn : ice ? icy(im.n) : im.n;
          double foot = Round(sy + szh / 2 + 2), y = foot - up, rim = y - (h - S), gap = Round(Max(6, Min(9, fs.h * 0.31))) + (hop < 0.25 && !ice ? 2 : 0) + Round(Max(0, 1 - age / 0.3) * 16), ft = rim - gap - Round(fs.h * 0.1), sway = ice ? 0 : Round(Cos(s.t * 7 + a.phase) * 1.2);
          pxEllipse(l, sx, foot - 1, Round(w * 0.34), 3, "rgba(10,6,20,0.45)");
          double rx = Round(w * 0.3);
          pxEllipse(l, sx, rim + 1, rx, 3, "#24101a");
          l.save(); l.beginPath(); l.rect(sx - 40, ft - 20, 80, rim + 3 - ft + 20); l.clip();
          l.drawImage(wt ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n, Round(sx - fs.w / 2.0) + sway, ft);
          l.restore();
          l.drawImage(shell, 0, S, w, h - S, Round(sx - w / 2), rim, w, h - S);
          if (!wt && !ice) matryCracks(lv, sx, rim - S, a.huskHp / a.huskMax, a.id % 89);
          l.drawImage(shell, 0, 0, w, S, Round(sx - w / 2) + sway, rim - gap - S, w, S);
          return rim - gap - S;
        }
        static void matryBurstFx(Fx f, Func<double, double> X, Func<double, double> Y)   // splinters fly out as far as they strike
        {
          double t = f.t / f.life, q = 1 - (1 - t) * (1 - t), x = X(f.x), y = Y(f.y), R = f.r * PPU, n = 30 - f.lv * 5;
          if (t < 0.45) { l.strokeStyle = "rgba(255,232,176," + (0.9 * (1 - t / 0.45)).toFixed(3) + ")"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R * Min(1, t / 0.3), R * 0.7 * Min(1, t / 0.3), 0, 0, PI * 2); l.stroke(); l.lineWidth = 1; }
          for (int i = 0; i < n; i++) {
            double a = (i + hash(f.seed, i) * 0.8) / n * PI * 2, r = R * (0.45 + 0.65 * hash(f.seed + 3, i)) * q, z = Sin(PI * Min(1, t * 1.25)) * (6 + 12 * hash(f.seed + 7, i)), px = Round(x + Cos(a) * r), py = Round(y + Sin(a) * r * 0.75 - 4 * (1 - q) - z), turn = Floor(t * 16 + i) % 4, m = i % 3 != 0 ? 5 : 8;
            if (t > 0.75 && T((i + Floor(t * 40)) % 2)) continue;
            l.fillStyle = "#1a0a10"; if (turn == 0) l.fillRect(px - m / 2 - 1, py - 1, m + 2, 4); else if (turn == 2) l.fillRect(px - 1, py - m / 2 - 1, 4, m + 2); else l.fillRect(px - 2, py - 2, 5, 5);
            l.fillStyle = MATRY_CHIP[(int)f.lv][i % 6]; if (turn == 0) l.fillRect(px - m / 2, py, m, 2); else if (turn == 2) l.fillRect(px, py - m / 2, 2, m); else { l.fillRect(px - 1, py - 1, 2, 2); l.fillRect(px, py, 2, 2); }
          }
        }
        static void matryOpenFx(Fx f, Func<double, double> X, Func<double, double> Y)   // the pop of a shell coming apart: rays, and a few painted petals
        {
          double t = f.t / f.life, x = X(f.x), y = Y(f.y) - 6, q = 1 - (1 - t) * (1 - t); var C = MATRY_BLOOM[(int)f.lv];
          for (int i = 0; i < 12; i++) {
            double a = i / 12.0 * PI * 2 + f.seed, r0 = 14 + 22 * q, r1 = r0 + 8 * (1 - t);
            l.fillStyle = "rgba(255,244,204," + (1 - t).toFixed(3) + ")";
            for (double rr = r0; rr < r1; rr += 2) l.fillRect(Round(x + Cos(a) * rr), Round(y + Sin(a) * rr * 0.8), 2, 2);
            double b = a + 0.26, r = 10 + 30 * q, px = Round(x + Cos(b) * r), py = Round(y + Sin(b) * r * 0.7 + 14 * t * t);
            l.globalAlpha = Min(1, 2 - 2 * t); l.fillStyle = i % 3 != 0 ? C[1] : C[0]; l.fillRect(px - 1, py, 3, 2); l.fillRect(px, py - 1, 2, 3); l.globalAlpha = 1;
          }
        }
        static void matryFadeFx(Fx f, Func<double, double> X, Func<double, double> Y)   // …or one that lay too long, falling to dust
        {
          int lv = (int)f.lv; double w = MATRY_SIZE[lv][0], h = MATRY_SIZE[lv][1], S = MATRY_SEAM[lv], q = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)) + 8, c = Round((h - S) * q); var im = SP["matry"][lv];
          l.globalAlpha = 1 - q; l.drawImage(im.n, 0, S, w, h - S - c, Round(x - Round(w * 0.3) - w / 2), y - (h - S) + c, w, h - S - c); l.drawImage(im.n, 0, 0, w, S - Round(S * q), Round(x + Round(w * 0.42) - w / 2), y + 3 - S + Round(S * q), w, S - Round(S * q)); l.globalAlpha = 1;
        }
    }
}
