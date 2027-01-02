// render.js: испытание «Займи пенёк» (C413): pnkOrg, pnkGround, pnkAir, pnkFx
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
        // «Займи пенёк» (Sim.Stumps.cs). `pnkGround`: the trodden ring, the stumps, the barrel organ at the far side; `pnkAir`: paper caps on the dancers, clapping hands over those who watch, notes, the word, the crown on his head; `pnkFx`
        static readonly string[] PNK_CAP = { "#ff5a6a", "#4a9cff", "#ffd23a", "#5ad06a" }, PNK_CHIP = { "#ffe2a0", "#e8bc70", "#ff5a6a", "#4a9cff" };
        static readonly (double k, double w, string c)[] PNK_RING = { (1, 9, "#8a5c10"), (1, 5, "#ffd23a"), (0.92, 2, "#fffbe0"), (0.6, 4, "#e8a83a") };
        static readonly double[] PNK_DASH = { 3, 4 }, PNK_NODASH = new double[0];
        static (double x, double y) pnkOrg(StumpGame R) => (R.x, R.y - CONFIG.pnk.R[0] - CONFIG.pnk.@out - 16);   // where the organ stands
        static void pnkGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.pnk; var R = s.pnk; double x = X(R.x), y = Y(R.y), on = R.st == "form" ? Min(1, R.t / 0.5) : 1, r = pnkR(R) * PPU * (0.6 + 0.4 * on); bool live = R.st == "play" || R.st == "form";
          l.globalAlpha = R.st == "king" || R.st == "lost" ? 0.5 : 1; l.strokeStyle = "rgba(60,36,18,0.34)"; l.lineWidth = 13; l.beginPath(); l.ellipse(x, y + 6, r, r, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;   // trodden flat
          double n = Round(r * 0.42); for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + (live ? R.a * 0.5 : 0), d = r + (i % 2 != 0 ? 6 : -6); l.fillStyle = i % 3 != 0 ? "rgba(255,240,200,0.55)" : "rgba(255,210,90,0.8)"; l.fillRect(Round(x + Cos(a) * d), Round(y + 6 + Sin(a) * d), 2, 2); }
          l.globalAlpha = 1;
          var (ox, oy) = pnkOrg(R); double t = R.st == "play" ? Floor(R.t * (1 + C.quick * R.r) * 10) % 4 : 0; l.fillStyle = "rgba(0,0,0,0.25)"; l.fillRect(Round(X(ox)) - 15, Round(Y(oy)) + 15, 30, 4); spr("pnkorgan", t, Round(X(ox)), Round(Y(oy) + (R.st == "play" ? t % 2 : 0)), false);
          var Q = new List<int>(); for (int i = 0; i < R.S.Count; i++) Q.Add(i); Q.Sort((a, b) => R.S[a].y != R.S[b].y ? R.S[a].y.CompareTo(R.S[b].y) : a.CompareTo(b));
          foreach (var i in Q) {
            var p = R.S[i]; double u = Round(X(p.x)), v = Round(Y(p.y)); bool kick = R.st == "play" && s.t - p.bk < 0.35; double f = R.st == "form" && R.t < 0.35 ? 5 : T(p.by) ? 4 : R.st == "rush" ? 2 : kick ? 3 : Floor(s.t * 5 + i) % 2, hop = R.st == "rush" && !T(p.by) ? Abs(Sin(R.t * 16 + i)) * 4 : R.st == "form" && R.t < 0.6 ? Sin(Min(1, R.t / 0.6) * PI) * 7 : 0;
            l.fillStyle = "rgba(0,0,0,0.28)"; l.fillRect(u - 12, v + 7, 24, 5); l.fillRect(u - 9, v + 12, 18, 2);
            if (R.st == "play") { l.globalAlpha = kick ? 0.9 : 0.45; l.strokeStyle = kick ? "#ff4a3a" : "#ffb0a0"; l.setLineDash(PNK_DASH); l.beginPath(); l.arc(u, v, C.near * PPU, 0, PI * 2); l.stroke(); l.setLineDash(PNK_NODASH); l.globalAlpha = 1; }   // not so near!
            if (R.st == "rush" && !T(p.by)) { double k = (R.t * 2.4) % 1; l.globalAlpha = 1 - k * 0.6; l.strokeStyle = "#fff27a"; l.lineWidth = 2; l.beginPath(); l.arc(u, v, 12 + k * 13, 0, PI * 2); l.stroke(); l.lineWidth = 1; l.globalAlpha = 1; }
            spr("pnkstump", f, u + (kick ? Round(Sin(s.t * 60)) : 0), v - Round(hop) + (f == 5 ? 4 : 0), false);
          }
        }
        static void pnkAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.pnk; var R = s.pnk; var h = s.hero; double x = Round(X(h.x)), y = Round(Y(h.y));
          foreach (var f in s.fx) if (f.type.StartsWith("pnk", StringComparison.Ordinal)) pnkFx(f, X, Y);
          if (s.pnkCrown > s.t && h.hp > 0) { double k = s.pnkCrown - s.t; if (k > 1.5 || Floor(k * 8) % 2 != 0) spr("pnkcrown", Floor(s.t * 3) % 3 != 0 ? 0 : 1, x, y - 17 - (C.crown - k < 0.4 ? Round((0.4 - C.crown + k) * 60) : 0), false); }
          if (R == null) return;
          bool beat = Floor(R.t * (1 + C.quick * R.r) / 0.2) % 2 != 0;
          foreach (var e in s.enemies) {
            if (e.dead || e.under) continue; bool own = e.lasso != null && e.lasso.ph == "pnk"; if (!own && (!(e.pnkT > s.t) || e.pnkOut)) continue;
            var (_, eh, _) = gspSize(e); double u = Round(X(e.x)), v = Round(Y(e.y) - eh / 2 - (own ? lassoLift(e) : 0));
            if (own) { var c = PNK_CAP[(int)e.id % 4]; for (int i = 0; i < 6; i++) { l.fillStyle = "#1c1430"; l.fillRect(u - (i >> 1) - 1, v - 7 + i, (i >> 1) * 2 + 3, 1); } for (int i = 0; i < 6; i++) { l.fillStyle = i == 2 || i == 4 ? "#ffffff" : c; l.fillRect(u - (i >> 1), v - 7 + i, (i >> 1) * 2 + 1, 1); } l.fillStyle = "#fff27a"; l.fillRect(u - 1, v - 9, 3, 2); }   // a paper cap
            else if (R.st == "play" || R.st == "king" || R.st == "won") { double g = beat ? 0 : 4; l.fillStyle = "#2a1830"; l.fillRect(u - g - 5, v - 9, 5, 7); l.fillRect(u + g, v - 9, 5, 7); l.fillRect(u - g, v - 7, 1, 3); l.fillRect(u + g - 1, v - 7, 1, 3); l.fillStyle = "#ffd9b0"; l.fillRect(u - g - 4, v - 7, 3, 4); l.fillRect(u + g + 1, v - 7, 3, 4); l.fillRect(u - g - 4, v - 8, 1, 1); l.fillRect(u - g - 2, v - 8, 1, 1); l.fillRect(u + g + 1, v - 8, 1, 1); l.fillRect(u + g + 3, v - 8, 1, 1); l.fillRect(u - g - 1, v - 6, 1, 1); l.fillRect(u + g, v - 6, 1, 1); l.fillStyle = "#e08a5a"; l.fillRect(u - g - 4, v - 4, 3, 1); l.fillRect(u + g + 1, v - 4, 3, 1); if (beat) { l.fillStyle = "#fff27a"; l.fillRect(u, v - 13, 1, 3); l.fillRect(u - 6, v - 12, 1, 2); l.fillRect(u + 5, v - 12, 1, 2); } }   // clap, clap
            else if (R.st == "lost") { l.fillStyle = Floor(s.t * 9 + e.id) % 2 != 0 ? "#ffffff" : "#a8b8f0"; l.fillRect(u + 5, v - 5, 1, 3); l.fillRect(u + 7, v - 7, 1, 3); l.fillRect(u + 9, v - 5, 1, 3); }
          }
          var (ox, oy) = pnkOrg(R); double a = Round(X(ox)), b = Round(Y(oy) - 20);
          if (R.st == "play") { bool sour = R.T - R.t < C.sour; for (int i = 0; i < 5; i++) { double k = (R.t * 0.7 + i * 0.37) % 1; if (R.t * 0.7 + i * 0.37 < 1 && k < i * 0.37) continue; spr("pnknote", (sour ? 2 : 0) + i % 2, Round(a + Sin(k * 5 + i * 2) * (8 + 26 * k) + (sour ? Sin(s.t * 40 + i) * 2 : 0)), Round(b - k * 34), false, false, Min(1, Min(k * 6, (1 - k) * 3))); } }
          int w = -1; double t = R.t; bool at = false; if (R.st == "play" && t < 0.9) { w = 0; at = true; } else if (R.st == "play" && s.pnkKt > 0.1) { w = 1; t = C.kickCd - s.pnkKt; } else if (R.st == "rush") w = 2; else if (R.st == "won" && t < 0.9) w = 3; else if (R.st == "lost") w = 4; else if (R.st == "king") w = 5;
          if (w >= 0) { double u = Min(1, t / 0.12), px = at ? a : x, py = at ? b - 8 : y - 24; var k = SP["pnkword"][w]; spr("pnkword", w, Round(Max(k.w / 2.0 + 3, Min(W - k.w / 2.0 - 3, px))) + (w == 1 || w == 2 ? Round(Sin(s.t * 50)) : 0), Round(py - u * 10), false); }
        }
        static void pnkFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "pnkwave") {   // the seat is his: chips and notes fly
            double r = f.r * PPU; foreach (var (k, w, c) in PNK_RING) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r * k * e, r * k * e, 0, 0, PI * 2); l.stroke(); } l.lineWidth = 1;
            for (int i = 0; i < 30; i++) { double a = i * 2.39996, d = r * (0.35 + 0.65 * hash(f.seed, i)) * e, z = Sin(Min(1, q * 1.1) * PI) * (8 + 22 * hash(i, 4)), u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d - z); l.globalAlpha = Min(1, (1 - q) * 2.4); if (i % 5 == 0) spr("pnknote", i % 2, u, v, false, false, Min(1, (1 - q) * 2.4)); else { l.fillStyle = "#4a2410"; l.fillRect(u - 1, v - 1, 5, 4); l.fillStyle = PNK_CHIP[i % 4]; l.fillRect(u, v, 3, 2); } } l.globalAlpha = 1; return;
          }
          if (f.type == "pnkpuff") { for (int i = 0; i < 10; i++) { double a = i * 0.63 + f.seed, r = Max(1, Round((i % 2 != 0 ? 7 : 5) * (1 - q))), u = Round(x + Cos(a) * (6 + 14 * e)), v = Round(y + 6 + Sin(a) * (3 + 7 * e) - e * 8); l.globalAlpha = 0.75 * (1 - q); l.fillStyle = i % 3 != 0 ? "#c8b090" : "#8a6a48"; l.fillRect(u - ((int)r >> 1), v - ((int)r >> 1), r, r); } l.globalAlpha = 1; return; }
          if (f.type == "pnkout") { for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2, d = 12 + 24 * e; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#a8b8f0" : "#6a7ad0"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 3, 3); } l.globalAlpha = 1; }
        }
    }
}
