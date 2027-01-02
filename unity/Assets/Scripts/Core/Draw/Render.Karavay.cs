// render.js: событие «Каравай» (C405): krvUp, krvAct, krvDots, krvGround, krvFoe, krvAir, krvPicN, krvLoaf, krvFx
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
        // Каравай (Sim.Karavay.cs). `krvGround`: the cloth, the ring trodden in the rye, where he is to be for the line that is sung, whom to run to at the end; `krvFoe`: one in the round: it steps sideways, leaps, squats and kicks with the rest, flies out head over heels, has a
        // wreath on; `krvAir`: the garland from hand to hand, the line over the loaf, how long it has yet, the notes of those sung; `krvFx`: the round strikes, crumbs, slices, dust
        static readonly string[] KRV_LEAF = { "#1c3a12", "#4c9a34", "#7cc850" }, KRV_FLOWER = { "#ff5040", "#ffd83c", "#6a9aff", "#ffffff" }, KRV_CRUMB = { "#ffe8a8", "#eaa23c", "#cf7e26", "#fff6dc" }, KRV_RING = { "#ffd83c", "#ff8a5a", "#ffb02e", "#8ad0ff" };
        static double krvUp(KrvRound R) => R.st == "up" ? Min(1, R.t / CONFIG.karavay.rise) : R.st == "gone" ? Max(0, 1 - R.t / CONFIG.karavay.gone) : 1;
        static (int, double) krvAct(KrvRound R)   // (which of the four they do now, how far into it); -1: none
        {
          var C = CONFIG.karavay; double q = (R.t - C.cue) / C.act; return R.st == "song" && R.ok && q > 0 && q < 1 ? ((int)R.order[(int)R.i], q) : (-1, 0);
        }
        static void krvDots(double x, double y, double r, int n, double a, string c, int z) { l.fillStyle = c; for (int i = 0; i < n; i++) { double b = a + (double)i / n * PI * 2; l.fillRect(Round(x + Cos(b) * r) - (z >> 1), Round(y + Sin(b) * r) - (z >> 1), z, z); } }
        static void krvGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var R = s.krv; var C = CONFIG.karavay; var h = s.hero; double foot = CONFIG.bog.foot, x = Round(X(R.x)), y = Round(Y(R.y + foot)), up = krvUp(R); bool song = R.st == "call" || R.st == "song" || R.st == "pick";
          if (song) {   // the rye is trodden where they dance
            double r = Sim.krvR(R) * PPU; l.globalAlpha = (R.st == "call" ? Min(1, R.t / C.call) : 1) * 0.3; l.strokeStyle = "#f0d890"; l.lineWidth = 9; l.beginPath(); l.ellipse(x, y, r, r, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1; l.globalAlpha = 1;
          }
          if (R.st == "wait") { double p = (s.t * 0.7) % 1; l.globalAlpha = 1 - p; krvDots(x, y, (C.near + 6 * p) * PPU, 20, s.t * 0.6, "#ffe27a", 3); l.globalAlpha = 1; }
          if (!R.eaten && up > 0) { l.globalAlpha = up; spr("krvtowel", 0, x, y - 2, false); l.globalAlpha = 1; }
          if (R.st == "song" && R.t < C.cue) {
            int k = (int)R.order[(int)R.i]; double d = Hypot(h.x - R.x, h.y - R.y); bool ok = Sim.krvTune(s, R, d); string c = ok ? "#8aff6a" : "#ffe27a"; double hx = Round(X(h.x)), hy = Round(Y(h.y + foot)), w = s.t * 2;
            if (k > 1) {   // where to stand
              double a = k == 2 ? C.edge * PPU : 0, b = (k == 2 ? C.R - C.keep : C.hub) * PPU; l.globalAlpha = 0.2; l.fillStyle = c; l.beginPath(); l.ellipse(x, y, b, b, 0, 0, PI * 2); if (a != 0) l.ellipse(x, y, a, a, 0, 0, PI * 2, true); l.fill(); l.globalAlpha = 0.9; krvDots(x, y, b, k == 2 ? 36 : 14, w * 0.3, c, 2); if (a != 0) krvDots(x, y, a, 22, -w * 0.3, c, 2); l.globalAlpha = 1;
            }
            for (int i = 0; i < 8; i++) {   // arrowheads: out, in, on and on; feet on the spot
              double b = (double)i / 8 * PI * 2, p = (s.t * 1.6) % 1; if (k == 1) { if (i < 1) { l.fillStyle = c; l.globalAlpha = 0.9; krvDots(hx, hy, 13 - 3 * Abs(Sin(s.t * 6)), 12, 0, c, 2); l.globalAlpha = 1; } continue; }
              if (k > 1 && ok) break;
              double dir = k == 0 ? b + PI / 2 : k == 2 ? b : b + PI, r = k == 0 ? 20 : k == 2 ? 14 + p * 12 : 28 - p * 12, ox = k == 0 ? hx : k == 2 ? hx : x, oy = k == 0 ? hy : k == 2 ? hy : y, rr = k == 3 ? r + 10 : r, px = ox + Cos(b + (k == 0 ? w : 0)) * rr, py = oy + Sin(b + (k == 0 ? w : 0)) * rr, dd = k == 0 ? dir + w : dir;
              if (i % 2 != 0 && k != 0) continue; l.globalAlpha = k == 0 ? 0.9 : Sin(p * PI); for (int j = 0; j < 4; j++) for (int m = -j; m <= j; m++) { l.fillStyle = c; l.fillRect(Round(px - Cos(dd) * j * 1.5 - Sin(dd) * m * 1.2), Round(py - Sin(dd) * j * 1.5 + Cos(dd) * m * 1.2), 2, 2); } l.globalAlpha = 1;
            }
          }
          if (R.st == "pick") { double p = Abs(Sin(s.t * 6)); l.globalAlpha = 0.35 + 0.4 * p; krvDots(x, y, (Sim.krvR(R) - 7 - 3 * p) * PPU, 40, s.t, "#ffd83c", 3); l.globalAlpha = 1; }
        }
        static void krvFoe(Game s, Foe a, double sx, double sy, double szh, bool ice)
        {
          var R = s.krv; var C = CONFIG.karavay; var L = a.lasso; if (R == null) return;
          double t = ice ? 0 : s.t; var (k, q) = krvAct(R); bool flip = L.k == 3 ? L.x1 > L.x0 : R.x < a.x; var (fs, im) = vltPic(a, ice, flip); double foot = Round(sy + szh / 2 - 1); double up = Abs(Sin(t * 6 + L.i * PI / 2)) * 3, lean = Sin(t * 6 + L.i * PI / 2) * 0.09, low = 0;
          if (L.k == 3) { double p = Min(1, L.t / L.air); up = Sin(p * PI) * 26; lean = Round(p * 12) / 12 * PI * 2 * (L.x1 > L.x0 ? 1 : -1); }
          else if (k == 0) { up = Sin(Min(1, q / (C.at[0] / C.act)) * PI) * 30; lean = 0; }
          else if (k == 1) { low = Round(fs.h * 0.3); up = Abs(Sin(t * 16 + L.i * PI / 2)) * 4; lean = Sin(t * 16 + L.i * PI / 2) * 0.25; }
          else if (R.st == "song" && !R.ok && R.t > C.cue) { lean = Sin(t * 22 + L.i * 2) * 0.22; up = 0; }   // they stumble
          else if (R.st == "pick") { up = Abs(Sin(t * 9 + L.i * 0.9)) * 6; lean = 0; }
          pxEllipse(l, Round(sx), foot, Max(3, Round(fs.w * 0.42 - up * 0.12)), 2, "rgba(10,6,20,0.45)");
          double half = Floor(fs.w / 2.0), top = L.k == 3 ? -Floor(fs.h / 2.0) : -fs.h;
          l.save(); if (low != 0) { l.beginPath(); l.rect(Round(sx) - 40, foot - 70, 80, 70); l.clip(); } l.translate(Round(sx), Round(foot - up + low + (L.k == 3 ? -fs.h / 2.0 : 0))); l.rotate(lean); l.drawImage(im, -half, top + 2);
          var W0 = SP["krvwreath"][(int)L.i % 2]; l.drawImage(W0.n, -Floor(W0.w / 2.0), top - 1); l.restore();
          if (k == 1) { l.fillStyle = "#5a2c14"; double u = Sin(t * 16 + L.i * PI / 2) > 0 ? 1 : -1, b = Atan2(a.y - R.y, a.x - R.x); for (int i = 0; i < 4; i++) l.fillRect(Round(sx + Cos(b + u * 0.3) * (5 + i * 3)) - 1, Round(foot - 3 + Sin(b + u * 0.3) * (5 + i * 3)) - 1, i == 3 ? 4 : 3, i == 3 ? 4 : 2); }   // a boot flies out
        }
        static void krvAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var R = s.krv; var C = CONFIG.karavay; double foot = CONFIG.bog.foot, x = Round(X(R.x)), y = Round(Y(R.y + foot)); bool song = R.st == "call" || R.st == "song" || R.st == "pick";
          if (!song) { if (R.st == "wait" || R.st == "up") { l.globalAlpha = krvUp(R); double b = Round(Sin(s.t * 4) * 2); spr("krvnote", 0, x - 12, y - 42 + b, false); spr("krvnote", 0, x + 12, y - 45 - b, false); l.globalAlpha = 1; } return; }
          var G = s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "krv" && e.lasso.m == R.n && e.lasso.k == 0); G.Sort((p, q2) => p.lasso.i.CompareTo(q2.lasso.i)); var (k, q) = krvAct(R); double lift = k == 0 ? Sin(Min(1, q / (C.at[0] / C.act)) * PI) * 30 : k == 1 ? -4 : 0;
          if (G.Count > 2) for (int j = 0; j < G.Count; j++) {   // the garland
            var a = G[j]; var b = G[(j + 1) % G.Count]; double x0 = X(a.x), y0 = Y(a.y) - lift + 1, x1 = X(b.x), y1 = Y(b.y) - lift + 1, d = Hypot(x1 - x0, y1 - y0); int n = (int)Max(2, Round(d / 3)); if (d > 120) continue;
            for (int i = 2; i < n - 1; i++) { double u = (double)i / n, px = Round(x0 + (x1 - x0) * u), py = Round(y0 + (y1 - y0) * u + Sin(u * PI) * 5); if (px < -4 || py < -4 || px > W + 4 || py > H + 4) continue; l.fillStyle = KRV_LEAF[0]; l.fillRect(px - 2, py - 1, 4, 4); l.fillStyle = KRV_LEAF[1 + i % 2]; l.fillRect(px - 1, py, 3, 2); if (i % 3 == 0) { l.fillStyle = KRV_FLOWER[(i / 3 + j) % 4]; l.fillRect(px - 1, py - 1, 3, 3); } }
          }
          if (R.st == "call") return;
          int word = R.st == "pick" ? 4 : R.t < C.cue ? (int)R.order[(int)R.i] : R.ok ? 5 : 6; var K = SP["krvword"][word]; double top = y - 60, kw = K.w, kh = K.h, wy = Round(Max(kh / 2 + 4, top - kh / 2 - (R.st == "pick" ? Abs(Sin(s.t * 6)) * 4 : 0))), wx = Round(Max(kw / 2 + 2, Min(W - kw / 2 - 2, x)));
          var h = s.hero; bool veil = Abs(X(h.x) - wx) < kw / 2 + 6 && Abs(Y(h.y) - wy) < kh / 2 + 14; l.globalAlpha = veil ? 0.45 : 1; spr("krvword", word, wx, wy, false); l.globalAlpha = 1;   // he is not to be lost behind it
          int w = (int)kw - 6, kh2 = (int)kh >> 1; double f = R.st == "pick" ? 1 - R.t / C.pick : word < 4 ? 1 - R.t / C.cue : -1; if (f >= 0) { l.fillStyle = "#2a1408"; l.fillRect(wx - (w >> 1) - 1, wy - kh2 - 5, w + 2, 4); l.fillStyle = f < 0.28 ? "#ff5a3a" : "#ffd83c"; l.fillRect(wx - (w >> 1), wy - kh2 - 4, Round(w * f), 2); }
          for (int i = 0; i < 4; i++) { int b = i >= R.tune.Count ? 2 : R.tune[i] != 0 ? 0 : 1; spr("krvnote", b, wx - 18 + i * 12, wy - kh2 - 13 - (b == 0 ? Abs(Sin(s.t * 5 + i)) * 2 : 0), false); }
        }
        static int krvPicN(KrvRound R)   // which picture of the loaf
        {
          var C = CONFIG.karavay; if (R.st != "song") return 0;
          int k = (int)R.order[(int)R.i]; double q = R.t < C.cue ? Min(1, R.t / 0.3) : Max(0, 1 - Max(0, R.t - C.cue - C.act * 0.6) / (C.act * 0.4)); return q < 0.2 ? 0 : 1 + k * 3 + (int)Min(2, Floor(q * 2.99));
        }
        static void krvLoaf(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var R = a.krvS; double up = krvUp(R), x = Round(X(a.x)), y = Round(Y(R.y + CONFIG.bog.foot)); int f = krvPicN(R); var K = SP["krvloaf"][f]; if (R.eaten || up <= 0) return;
          double b = R.st == "song" || R.st == "pick" ? Round(Abs(Sin(s.t * 6)) * 2) : 0, sink = Round((1 - up) * 30);
          if (sink != 0) { l.save(); l.beginPath(); l.rect(x - 40, y - 60, 80, 63); l.clip(); } else pxEllipse(l, x, y + 1, 14 + (f > 6 && f < 10 ? 12 : 0), 3, "rgba(40,16,8,0.4)");
          var h = s.hero; bool hid = h.y < R.y && R.y - h.y < 24 && Abs(h.x - R.x) < 14; l.globalAlpha = hid ? 0.6 : 1; l.drawImage(K.n, x - ((int)K.w >> 1), y - K.h + 3 - b + sink); l.globalAlpha = 1; if (sink != 0) l.restore();   // he is seen through it
          if (R.st != "up" && R.st != "gone") for (int i = 0; i < 3; i++) { double q = (s.t * 0.5 + i / 3.0) % 1; l.globalAlpha = Sin(q * PI) * 0.5; l.fillStyle = "#fff6e4"; l.fillRect(Round(x - 8 + i * 8 + Sin(s.t * 3 + i * 2) * 2), Round(y - 26 - q * 16), 2, 4); l.globalAlpha = 1; }   // it is still hot
        }
        static void krvFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y + CONFIG.bog.foot); void ring(double r, double w, string c, double a) { if (r > 2) { l.globalAlpha = a; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1; l.lineWidth = 1; } }
          if (f.type == "krvhit") {
            var C = CONFIG.karavay; int n = (int)f.n; double r = f.r * PPU, w = C.reach[n] * PPU, v = n == 3 ? r + w * (1 - e) : r + w * e, a = 1 - q;
            ring(v, 8, "#5a2c14", a * 0.5); ring(v, 5, KRV_RING[n], a); ring(v, 2, "#fffbe0", a); if (n != 3) ring(r + w * e * 0.5, 2, "#ffe8a8", a * 0.8);
            for (int i = 0; i < 28; i++) { double b = i * 2.39996 + f.seed * 6, d = v + (hash(i, 3) - 0.5) * 16, z = Sin(Min(1, q * 1.2) * PI) * (n == 0 ? 22 : 10) * hash(i, 5), g = Max(1, Round(4 * (1 - q))); l.globalAlpha = Min(1, a * 2); l.fillStyle = i % 3 != 0 ? KRV_FLOWER[i % 4] : "#e8d09a"; l.fillRect(Round(x + Cos(b) * d), Round(y + Sin(b) * d - z), g, g); } l.globalAlpha = 1; return;
          }
          if (f.type == "krvcrumb") {
            for (int i = 0; i < f.n * 2; i++) { double a = i * 2.39996 + f.seed, d = (6 + 16 * hash(f.seed, i)) * e, z = Sin(Min(1, q * 1.1) * PI) * (8 + 14 * hash(i, 4)), g = Max(1, Round((i % 3 != 0 ? 3 : 5) * (1 - q * 0.6))); l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = "#4a2008"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y - 8 + Sin(a) * d * 0.8 - z) - 1, g + 2, g + 2); l.fillStyle = KRV_CRUMB[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y - 8 + Sin(a) * d * 0.8 - z), g, g); } l.globalAlpha = 1; return;
          }
          if (f.type == "krvburst") {   // the loaf is cut: a slice for every line in tune
            ring(70 * e, 6, "#eaa23c", 1 - q); ring(70 * e, 2, "#fff6dc", 1 - q); ring(40 * e, 3, "#ffe8a8", 1 - q);
            for (int i = 0; i < 12; i++) { double b = i / 12.0 * PI * 2 + f.seed, d = 16 + 40 * e; l.globalAlpha = (1 - q) * 0.8; l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ffb02e"; for (int j = 0; j < 4; j++) l.fillRect(Round(x + Cos(b) * (d + j * 3)), Round(y - 10 + Sin(b) * (d + j * 3)), 2, 2); } l.globalAlpha = 1;
            for (int i = 0; i < f.n; i++) { double b = (i + 0.5) / f.n * PI * 2 + f.seed, d = 22 * e; l.globalAlpha = Min(1, (1 - q) * 4); spr("krvslice", 0, Round(x + Cos(b) * d), Round(y - 14 - Sin(Min(1, q * 1.2) * PI) * 26 + Sin(b) * d * 0.5), i % 2 == 1); } l.globalAlpha = 1; return;
          }
          if (f.type == "krvdust") for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + f.seed, g = Round(5 * (1 - q)); l.globalAlpha = 0.7 * (1 - q); if (g > 0) pxEllipse(l, Round(x + Cos(a) * 12 * e), Round(y + Sin(a) * 6 * e), g, g, i % 2 != 0 ? "#e8dcb4" : "#c8b07a"); } l.globalAlpha = 1;
        }
    }
}
