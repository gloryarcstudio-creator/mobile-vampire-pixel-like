// render.js: Элита-рисовальщица (C385): BRS_L, brsGround, brsSheet, brsEnd, brsAir, brsDrops, brsRing, brsFx, brsSigns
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
        // Элита-рисовальщица (Sim.Brush.cs). `BRS_L`: a little man as the points the brush goes through, in the order of the rhyme; `brsGround`: the wet pictures and how long they are wet yet, the smears and
        // the footprints; `brsSheet`: she herself as a picture on a sheet of paper, paler where she is rubbed out; `brsAir`: the brush at work, or at her side; paint in the foes' eyes; `brsFx`: a picture smeared, one got up, she
        // flattened, rubbed, back again; `brsSigns`: over the hero how many he has smeared, over her how much of her is left to rub and for how long
        static readonly string[][] BRS_C = { new[] { "#6e1420", "#f0482e", "#ffb49a" }, new[] { "#6a4208", "#ffc428", "#fff2a0" }, new[] { "#122c6e", "#3a96f4", "#c4ecff" } };
        static readonly List<(double x, double y, bool f)> BRS_L = brsLines();
        static List<(double x, double y, bool f)> brsLines() {
          var L = new List<(double x, double y, bool f)>();
          void seg((double x, double y)[] P, bool f) { for (int i = 0; i < P.Length - 1; i++) { var (a, b) = P[i]; var (c, d) = P[i + 1]; double n = Max(1, Round(Max(Abs(c - a), Abs(d - b)) / 1.5)); for (int k = 0; k < n; k++) L.Add((Round(a + (c - a) * k / n), Round(b + (d - b) * k / n), f)); } var z = P[P.Length - 1]; L.Add((z.x, z.y, f)); }
          void oval(double y, double w, double h, int n) { var P = new (double x, double y)[n + 1]; for (int i = 0; i <= n; i++) { double a = -PI / 2 + i / (double)n * PI * 2; P[i] = (Round(Cos(a) * w), Round(y + Sin(a) * h)); } seg(P, false); }
          seg(new (double, double)[] { (-4, -16), (-4, -15) }, true); seg(new (double, double)[] { (4, -16), (4, -15) }, true); seg(new (double, double)[] { (0, -14), (0, -12), (-1, -11) }, true); seg(new (double, double)[] { (-5, -9), (-2, -7), (2, -7), (5, -9) }, true);   // dot, dot, comma, a crooked smile
          oval(-12, 10, 10, 18); oval(5, 5, 7, 12);
          seg(new (double, double)[] { (-5, 2), (-12, -3) }, false); seg(new (double, double)[] { (5, 2), (12, -3) }, false); seg(new (double, double)[] { (-2, 11), (-6, 18) }, false); seg(new (double, double)[] { (2, 11), (6, 18) }, false);
          return L;
        }
        static readonly (double o, string c)[] BRSPAPER = { (0, "#2a1018"), (1, "#e8b04a"), (2, "#fff0b0"), (3, "#9a5a20"), (4, "#f6ecd2") };
        static readonly (double o, double w, string c)[] BRSFLATR = { (0, 6, "#5a1a3e"), (0, 3, "#ff8ad0"), (-8, 2, "#ffffff"), (-14, 2, "#ffd24a"), (-20, 2, "#7accff") }, BRSUPR = { (0, 5, "#5a1a3e"), (0, 3, "#ff8ad0"), (-7, 2, "#ffffff") };
        static readonly (int dx, int dy)[] BRSEDGE = { (-1, 0), (1, 0), (0, -1), (0, 1) };
        static readonly (string c, int w)[] BRSARROW = { ("#2a1018", 2), ("#ffe060", 0) };
        static double brsFootY => CONFIG.bog.foot * PPU;
        static void brsGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["brush"];
          foreach (var f in s.fx) {
            if (f.type == "brsmark") {
              double q = f.t / f.life, x = X(f.x), y = Y(f.y) + brsFootY; var C = BRS_C[(int)f.k]; l.globalAlpha = 0.85 * Min(1, (1 - q) * 2);
              for (int i = 0; i < 9; i++) { double u = (i - 4) / 4.0, d = 15 * u, w = 7 * (1 - u * u * 0.7) * (0.7 + 0.5 * hash(i + f.seed, 3)), o = (hash(i + f.seed, 5) - 0.5) * 8; if (w > 1) pxEllipse(l, Round(x + f.tx * d - f.ty * o), Round(y + f.ty * d * 0.8 + f.tx * o * 0.8), Round(w), Round(w * 0.66), C[i % 3 != 0 ? 1 : 2]); }
              l.globalAlpha = 1;
            } else if (f.type == "brsfoot") { double x = Round(X(f.x)), y = Round(Y(f.y) + brsFootY); var C = BRS_C[(int)f.k]; l.globalAlpha = Min(1, (1 - f.t / f.life) * 1.6); l.fillStyle = C[0]; l.fillRect(x - 2, y - 1, 5, 4); l.fillStyle = C[1]; l.fillRect(x - 1, y - 1, 3, 3); l.globalAlpha = 1; }
          }
          foreach (var m in s.brsMen) {
            if (m.t <= 0) continue;
            double x = Round(X(m.x)), y = Round(Y(m.y) + brsFootY), n = Floor(BRS_L.Count * Max(0, Min(1, (m.t / K.line - 0.15) / 0.85))), left = Max(0, Min(1, (K.line + K.dry - m.t) / K.dry)); var C = BRS_C[(int)m.k]; bool late = left < 0.35; double sh = late ? Round(Sin(s.t * 40) * 1.4) : 0, up = late ? Round((0.35 - left) * 8) : 0;
            double R = K.w * PPU; l.globalAlpha = 0.24; l.fillStyle = C[1]; l.beginPath(); l.ellipse(x, y + 2, R + 3, (R + 3) * 0.9, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1;
            for (int i = 0; i < 20; i++) { if (i >= Ceil(left * 20)) break; double a = -PI / 2 - i / 20.0 * PI * 2, u = Round(x + Cos(a) * (R + 5)), v = Round(y + 2 + Sin(a) * (R + 5) * 0.9); l.fillStyle = BRS_C[0][0]; l.fillRect(u - 1, v - 1, 4, 4); l.fillStyle = late ? (Floor(s.t * 12) % 2 != 0 ? "#ffffff" : "#ff6a4a") : "#fff4dc"; l.fillRect(u, v, 2, 2); }
            l.fillStyle = C[0]; for (int i = 0; i < n; i++) if (!BRS_L[i].f) l.fillRect(x + BRS_L[i].x - 2 + sh, y + BRS_L[i].y - 2 - up, 5, 5);
            for (int i = 0; i < n; i++) { bool f = BRS_L[i].f; l.fillStyle = C[f ? 2 : 1]; l.fillRect(x + BRS_L[i].x - 1 + sh, y + BRS_L[i].y - 1 - up, f ? 2 : 3, f ? 2 : 3); }
            l.fillStyle = C[2]; for (int i = 0; i < n; i++) if (!BRS_L[i].f && (i * 7 + Floor(s.t * 6)) % 11 < 3 * left + 1) l.fillRect(x + BRS_L[i].x - 1 + sh, y + BRS_L[i].y - 1 - up, 2, 1);   // wet, it glistens
          }
          foreach (var e in s.enemies) if (e.brsSt == "flat" && !e.dead) brsSheet(s, e, X, Y);
        }
        static void brsSheet(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["brush"]; var sp = SP[Or(e.spr, ENEMIES[e.type].sprite)][0]; double x = Round(X(e.x)), y = Round(Y(e.y)), w = Round(sp.w * 1.2), h = Round(sp.h * 1.2), q = Min(1, (K.flat - e.brsK) / 0.25), hh = Max(2, Round((h + 12) * q)), ww = w + 14, x0 = x - Round(ww / 2), y0 = y - Round(hh / 2) + 2, k = e.brsR / K.cut;
          l.globalAlpha = 0.35; l.fillStyle = "#0a0614"; l.fillRect(x0 - 1, y0 + 3, ww + 4, hh + 1); l.globalAlpha = 1;
          foreach (var (o, c) in BRSPAPER) { l.fillStyle = c; if (ww > o * 2 && hh > o * 2) l.fillRect(x0 + o, y0 + o, ww - o * 2, hh - o * 2); }
          if (q < 1) return;
          double wob = Sin(s.t * 5) > 0.6 ? 1 : 0, ix = x - Round(w / 2), iy = y0 + 6;
          foreach (var (dx, dy) in BRSEDGE) l.drawImage(sp.wn, 0, 0, sp.w, sp.h, ix + dx, iy + dy + wob, w, h);
          l.drawImage(sp.n, 0, 0, sp.w, sp.h, ix, iy + wob, w, h);
          for (int j = 0; j < h; j += 3) for (int i = 0; i < w; i += 4) { double v = hash(i * 3 + j, e.id % 31); if (v < k * 0.95) { l.fillStyle = v < k * 0.6 ? "#f6ecd2" : BRS_C[(i + j) % 3][2]; l.fillRect(ix + i, iy + j, 4, 3); } }
        }
        static (double x, double y, bool f) brsEnd(BrsMan m) { double n = BRS_L.Count, i = Min(n - 1, Max(0, Floor(n * (m.t / CONFIG.elite.traits["brush"].line - 0.15) / 0.85))); return BRS_L[(int)i]; }
        static void brsAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["brush"];
          foreach (var e in s.enemies) {
            if (e.dead) continue;
            if (e.brsE > s.t && !T(e.under)) {   // paint in its eyes
              var name = Or(e.spr, ENEMIES[e.type].sprite); var sp = SP[name][0]; var (ox, eh) = soloHead(name); double dir = s.hero.x < e.x ? -1 : 1, x = Round(X(e.x) + dir * ox), y = Round(Y(e.y) - sp.h / 2.0 + eh + 5); var C = BRS_C[(int)e.brsC];
              l.fillStyle = C[0]; l.fillRect(x - 6, y - 2, 12, 5); l.fillRect(x - 3, y - 3, 6, 7); l.fillRect(x - 4, y + 2, 3, 5); l.fillRect(x + 2, y + 2, 3, 3); l.fillStyle = C[1]; l.fillRect(x - 5, y - 1, 10, 3); l.fillRect(x - 2, y - 2, 4, 5); l.fillRect(x - 3, y + 2, 1, 4); l.fillRect(x + 3, y + 2, 1, 2); l.fillStyle = C[2]; l.fillRect(x - 3, y - 1, 3, 1);
            }
            if (e.trait != "brush" || e.brsSt == "flat" || T(e.under)) continue;
            BrsMan m = null; bool any = false; foreach (var o in s.brsMen) if (o.of == e.id) { any = true; if (m == null && e.brsSt == "paint" && o.t < K.line) m = o; }
            double z = e.r * PPU, side = s.hero.x < e.x ? -1 : 1, hx = X(e.x) - side * (z + 2), hy = Y(e.y) - z * 0.4;
            if (m == null) { if (e.brsSt != "paint" || !any) spr("brsbrush", e.id % 3 * 2 + (side > 0 ? 0 : 1), hx, hy - 6 + Sin(s.t * 3) * 1.5, false); continue; }
            BrsMan pr = null; if (m.n > 0) foreach (var o in s.brsMen) if (o.of == e.id && o.n == m.n - 1) { pr = o; break; }
            var g = brsEnd(m); double x1 = X(m.x) + g.x, y1 = Y(m.y) + brsFootY + g.y, q = Max(0, Min(1, m.t / (K.line * 0.15))), x0 = pr != null ? X(pr.x) + 6 : hx, y0 = pr != null ? Y(pr.y) + brsFootY + 18 : hy, bx = x0 + (x1 - x0) * q, by = y0 + (y1 - y0) * q - Sin(q * PI) * 16;
            l.globalAlpha = 0.3; l.fillStyle = "#0a0614"; l.fillRect(Round(bx) - 3, Round(y1) + 1, 8, 3); l.globalAlpha = 1;
            l.globalCompositeOperation = "lighter"; glow(bx, by - 8, 20, "rgba(255,220,180,A)", 0.4); l.globalCompositeOperation = "source-over";
            spr("brsbrush", m.k * 2 + Floor(m.t * 9) % 2, bx, by - 11, false);
          }
          foreach (var f in s.fx) if (f.type.StartsWith("brs", StringComparison.Ordinal)) brsFx(s, f, X, Y);
        }
        static void brsDrops(double x, double y, double r, double e, double q, double n, double seed, double k) { for (int i = 0; i < n; i++) { double a = i * 2.39996 + seed, d = r * (0.4 + 0.7 * hash(i + seed, 4)) * e, z = Sin(Min(1, q * 1.15) * PI) * (8 + 18 * hash(i, 8)), g = i % 3 != 0 ? 3 : 5; var C = BRS_C[k < 0 ? i % 3 : (int)k]; l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = C[0]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8 - z) - 1, g + 2, g + 2); l.fillStyle = C[i % 2 + 1]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - z), g, g); } l.globalAlpha = 1; }
        static void brsOne(double x, double y, double r0, double e, double q, double o, double w, string c) { double r = r0 * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.stroke(); } }
        static void brsRing(double x, double y, double r0, double e, double q, (double o, double w, string c)[] L) { foreach (var (o, w, c) in L) brsOne(x, y, r0, e, q, o, w, c); l.globalAlpha = 1; l.lineWidth = 1; }
        static void brsFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + brsFootY;
          if (f.type == "brsblot") { var C = BRS_C[(int)f.k]; double R = f.r * PPU; brsOne(x, y, R, e, q, 0, 6, C[0]); brsOne(x, y, R, e, q, 0, 3, C[1]); brsOne(x, y, R, e, q, -6, 2, C[2]); l.globalAlpha = 1; l.lineWidth = 1; brsDrops(x, y, R, e, q, 12 + f.n * 5, f.seed, f.k); return; }
          if (f.type == "brsrun") { var C = BRS_C[(int)f.k]; double n = Floor(BRS_L.Count * f.r); l.globalAlpha = 1 - q; for (int i = 0; i < n; i++) { double d = q * q * 14 * hash(i, 6); l.fillStyle = C[1]; l.fillRect(Round(x + BRS_L[i].x) - 1, Round(y + BRS_L[i].y) - 1, 3, 3 + Round(d)); } l.globalAlpha = 1; return; }
          if (f.type == "brspop") { var C = BRS_C[(int)f.k]; brsOne(x, y, 26, e, q, 0, 5, C[0]); brsOne(x, y, 26, e, q, 0, 3, C[2]); l.globalAlpha = 1; l.lineWidth = 1; brsDrops(x, y, 24, e, q, 9, 3, f.k); return; }
          if (f.type == "brsflat") {
            l.globalCompositeOperation = "lighter"; glow(x, y - 6, f.r * PPU, "rgba(255,200,230,A)", 0.6 * (1 - q)); l.globalCompositeOperation = "source-over";
            brsRing(x, y, f.r * PPU, e, q, BRSFLATR); brsDrops(x, y, f.r * PPU, e, q, 26, f.seed, -1); return;
          }
          if (f.type == "brsrub") { brsDrops(x, y, 20, e, q, 7, f.seed, f.k); return; }
          if (f.type == "brsgone" || f.type == "brsup") { bool gone = f.type == "brsgone"; brsRing(x, y, gone ? 60 : 30, e, q, BRSUPR); brsDrops(x, y, gone ? 60 : 30, e, q, gone ? 24 : 10, 5, -1); }
        }
        static void brsSigns(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["brush"]; var h = s.hero;
          foreach (var e in s.enemies) {
            if (e.dead || !T(e.brsSt)) continue;
            if (e.brsSt == "paint") {   // three little heads over the hero
              double w0 = K.n * 11, x0 = Round(X(h.x) - w0 / 2), y0 = Round(Y(h.y) - 42), wet = 0; l.fillStyle = "#2a1018"; l.fillRect(x0 - 2, y0 - 2, w0 + 3, 13);
              foreach (var m in s.brsMen) if (m.of == e.id) wet++;
              if (h.hp > 0) for (int i = 0; i < K.n; i++) { bool on = i < e.brsW, lost = !on && i >= e.brsW + wet; double x = x0 + i * 11; var c = on ? BRS_C[i % 3][1] : lost ? "#5a4a52" : "#f6ecd2"; l.fillStyle = c; l.fillRect(x + 2, y0, 5, 1); l.fillRect(x + 1, y0 + 1, 7, 6); l.fillRect(x + 2, y0 + 7, 5, 1); if (on) l.fillRect(x, y0 + 5, 9, 4); else { l.fillStyle = "#2a1018"; l.fillRect(x + 3, y0 + 2, 1, 2); l.fillRect(x + 6, y0 + 2, 1, 2); l.fillRect(x + 3, y0 + 5, 4, 1); } }
            } else {
              var sp = SP[Or(e.spr, ENEMIES[e.type].sprite)][0]; double x = Round(X(e.x)), y = Round(Y(e.y) - sp.h * 0.6 - 16), k = Max(0, e.brsK / K.flat), r = Max(0, 1 - e.brsR / K.cut); if (r <= 0) continue;
              l.fillStyle = "#2a1018"; l.fillRect(x - 20, y - 2, 40, 10); l.fillStyle = "#6a3a52"; l.fillRect(x - 18, y, 36, 4); l.fillStyle = "#ff8ad0"; l.fillRect(x - 18, y, Max(1, Round(36 * r)), 4); l.fillStyle = "#ffffff"; l.fillRect(x - 18, y, Max(1, Round(36 * r)), 1); l.fillStyle = k < 0.25 && Floor(s.t * 10) % 2 != 0 ? "#ff5a4a" : "#ffe9a0"; l.fillRect(x - 18, y + 5, Max(1, Round(36 * k)), 2);
              double a = Round(Sin(s.t * 7) * 4), yy = Round(Y(e.y) + sp.h * 0.6 + 14);   // to and fro!
              for (int m = -1; m <= 1; m += 2) foreach (var (c, w) in BRSARROW) { l.fillStyle = c; for (int i = 0; i < 6; i++) l.fillRect(x + a + m * (8 + i * 2) - (m < 0 ? 2 : 0) - (w >> 1), yy - (5 - i) - (w >> 1), 2 + w, (5 - i) * 2 + 1 + w); l.fillRect(x + a + (m < 0 ? -9 : 0) - (w >> 1), yy - 1 - (w >> 1), 9 + w, 3 + w); }
            }
          }
        }
    }
}
