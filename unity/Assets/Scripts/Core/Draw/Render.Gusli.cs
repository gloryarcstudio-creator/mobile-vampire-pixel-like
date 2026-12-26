// render.js: Гусли-самогуды (C310): gusliAt, gusliGround, jigSigns, drawGusli, gusliSmoke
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
        // Гусли-самогуды: where the psaltery floats, behind his shoulder
        static double gusliX(Game s, Func<double, double> X) => Round(X(s.hero.x) - (s.hero.facing < 0 ? -1 : 1) * 21);
        static double gusliY(Game s, Func<double, double> Y) => Round(Y(s.hero.y) - 17 + Sin(s.t * 2.2) * 2);
        static void gusliGround(Game s, Func<double, double> X, Func<double, double> Y) {   // each beat goes out over the ground as a ring of dashes
          var h = s.hero;
          foreach (var w in s.weapons) {
            var N = w.tune;
            if (N == null || N.k < 1 && N.t > 0.3) continue;
            bool g = WEAPONS[w.id].evolved; var B = WEAPONS[w.id].@base; double q = Min(1, Max(0, 1 - N.t / B.beat)), r = 12 + (B.range * s.stats.area * PPU - 12) * (1 - (1 - q) * (1 - q)), a = (1 - q) * 0.75; const int n = 44;
            if (a <= 0.02) continue;
            string c0 = $"rgba(255,248,214,{a.toFixed(3)})", c1 = (g ? "rgba(255,150,120," : "rgba(255,206,96,") + a.toFixed(3) + ")";
            for (int i = 0; i < n; i++) {
              if (i % 4 == 3) continue;
              double an = i / (double)n * PI * 2 + N.k * 0.4 + N.dir * q * 0.5;
              l.fillStyle = i % 4 == 1 ? c0 : c1;
              l.fillRect(Round(X(h.x) + Cos(an) * r) - 1, Round(Y(h.y) + 6 + Sin(an) * r), i % 4 == 1 ? 2 : 3, 1);
            }
          }
        }
        // every dancer waves a kerchief, now on this side, now on that, and comes down in a puff of dust; a ribbon runs from hand to
        // hand round the ring
        static readonly string[][] KERCH_COL = { new[] { "#e8384c", "#ff9a94", "#8a1a2c" }, new[] { "#fff2d8", "#ffffff", "#e8384c" }, new[] { "#f0a830", "#ffe48a", "#a8501a" } };
        struct JigSign { public Foe e; public double x, y, z, hw, hh, a, g; }
        static void jigSigns(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; var L = new List<JigSign>();
          foreach (var e in s.enemies) if (e.jigT > 0 && e.solo != e.jigN && !e.dead && !e.under) {
            var S = SP[ENEMIES[e.type].sprite];
            double hw = S != null ? S[0].w / 2.0 : 8, hh = S != null ? S[0].h / 2.0 : 9, z = Sin(PI * Min(1, e.jigA / e.jigD)) * 7;
            L.Add(new JigSign { e = e, x = X(e.x), y = Y(e.y), z = z, hw = hw, hh = hh, a = Atan2(e.y - h.y, e.x - h.x), g = e.jigN });
          }
          if (L.Count == 0) return;
          L = L.OrderBy(p => p.g).ThenBy(p => p.a).ThenBy(p => p.e.id).ToList();
          for (int i = 0; i < L.Count; i++) {
            var p = L[i];
            int j = i + 1;
            if (j >= L.Count || L[j].g != p.g) { j = i; while (j > 0 && L[j - 1].g == p.g) j--; if (i - j < 2) continue; }   // the last one gives a hand to the first
            var q = L[j]; double x0 = p.x, y0 = p.y - p.z + 1, x1 = q.x, y1 = q.y - q.z + 1, d = Hypot(x1 - x0, y1 - y0), n = Ceil(d / 2.2);
            if (d > 62 || d < 9) continue;
            for (int k = 2; k < n - 1; k++) {
              double u = k / n, x = Round(x0 + (x1 - x0) * u), y = Round(y0 + (y1 - y0) * u + Sin(PI * u) * (3 + 2 * Sin(s.t * 9 + i)));
              l.fillStyle = "rgba(60,8,20,0.55)"; l.fillRect(x, y + 1, 2, 1);
              l.fillStyle = k / 2 % 3 == 2 ? "#fff2d8" : "#e8384c"; l.fillRect(x, y, 2, 1);
            }
          }
          foreach (var p in L) {
            var e = p.e; double x = p.x, y = p.y, z = p.z, hw = p.hw, hh = p.hh;
            if (x < -12 || y < -12 || x > W + 12 || y > H + 24) continue;
            double sd = e.jigK % 2 != 0 ? 1 : -1, fl = Floor(s.t * 14 + e.phase) % 2, kx = Round(x + sd * (hw * 0.62 + 4)), ky = Round(y - hh * 0.6 - z * 1.3 - 3); var c = KERCH_COL[(int)(e.id % 3)];
            l.fillStyle = "#1c1008"; l.fillRect(kx - 3, ky - 1 + fl, 7, 5); l.fillRect(kx - 2, ky - 2 + (1 - fl), 5, 6);
            l.fillStyle = c[0]; l.fillRect(kx - 2, ky + fl, 5, 3); l.fillRect(kx - 1, ky - 1 + (1 - fl) * 2, 3, 3);
            l.fillStyle = c[1]; l.fillRect(kx - sd, ky, 2, 1); l.fillStyle = c[2]; l.fillRect(kx + sd * 2, ky + 2, 1, 1);
            double d = (e.jigA - e.jigD) / 0.16;
            if (d >= 0 && d < 1) {
              l.fillStyle = $"rgba(222,206,170,{(0.8 * (1 - d)).toFixed(3)})";
              for (int o = -1; o <= 1; o += 2) { double px = Round(x + o * (hw * 0.5 + d * 7)), py = Round(y + hh - 1 - d * 2); l.fillRect(px - 1, py, 4, 1); l.fillRect(px, py - 1, 2, 1); }
            }
          }
        }
        static readonly string[] NOTE_COL = { "#ffe48a", "#fff6d8", "#ffb060", "#9ce8ff" };
        static void drawGusli(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var w in s.weapons) {
            if (WEAPONS[w.id].kind != "gusli") continue;
            bool g = WEAPONS[w.id].evolved; var N = w.tune; double x = gusliX(s, X), y0 = gusliY(s, Y), beat = N != null && N.k > 0 ? Max(0, 1 - (WEAPONS[w.id].@base.beat - N.t) / 0.14) : 0, y = y0 - Round(beat * 2);
            if (N != null) glow(x, y, 20, g ? "rgba(255,130,110,A)" : "rgba(255,206,110,A)", 0.3 + 0.25 * beat);
            spr("gusli", (g ? 3 : 0) + (N != null ? 1 + Floor(s.t * 16) % 2 : 0), x, y, s.hero.facing < 0);
            if (N != null) for (int i = 0; i < 4; i++) {   // notes fly up off the strings
              double q = (s.t * 0.8 + i / 4.0) % 1, nx = Round(x + Sin(q * 5 + i * 1.7) * 7 + (i - 1.5) * 4), ny = Round(y - 8 - q * 22);
              l.globalAlpha = Min(1, (1 - q) * 1.6);
              l.fillStyle = "#1c1008"; l.fillRect(nx - 1, ny - 1, 4, 3); l.fillRect(nx + 1, ny - 6, 3 + i % 2, 6);
              l.fillStyle = NOTE_COL[i]; l.fillRect(nx - 1, ny, 3, 1); l.fillRect(nx, ny - 1, 2, 1); l.fillRect(nx + 2, ny - 5, 1, 5); if (i % 2 != 0) l.fillRect(nx + 3, ny - 5, 1, 2);
              l.globalAlpha = 1;
            }
          }
        }
        static readonly (double o, double f, string col)[] SMOKE_COL = { (1, 1, "88,78,116"), (0, 0.92, "164,154,190"), (-1, 0.6, "226,220,238") };   // a puff: its shadow, its body, the light on it
        static void gusliPuff(double px, double py, double pr, double a) { foreach (var (o, f, col) in SMOKE_COL) pxEllipse(l, px + o * pr * 0.12, py + o * pr * 0.16, pr * f * 1.15, pr * f * 0.85, $"rgba({col},{a.toFixed(3)})"); }
        static void gusliSmoke(Game s, Func<double, double> X, Func<double, double> Y) {   // Дым коромыслом: a low cloud, and over it the smoke bent like a yoke, its ends hanging
          foreach (var w in s.weapons) if (w.smokes != null) foreach (var c in w.smokes) {
            double g = Min(1, c.t / 0.45), a = g * Min(1, (c.life - c.t) / 0.7), x = X(c.x), y = Y(c.y), R = c.r * PPU * (0.6 + 0.4 * g);
            if (a <= 0) continue;
            double sd0 = c.id % 50;
            for (int i = 0; i < 26; i++) {   // the cloud over the ground, thicker towards the rim
              double an = i * 2.4 + s.t * 0.2, r = R * Sqrt((i + 1.5) / 28) * 0.92;
              pxEllipse(l, x + Cos(an) * r, y + 5 + Sin(an) * r + Sin(s.t * 1.3 + i) * 2, 20 + hash(i, sd0) * 9, 10 + hash(i, sd0 + 9) * 5, $"rgba({(i % 2 != 0 ? "142,132,170" : "186,178,208")},{(0.2 * a).toFixed(3)})");
            }
            for (int i = 0; i <= 18; i++) {
              double q = i / 18.0, an = PI * (1 + q), sw = Sin(s.t * 1.8 + i * 1.1);
              gusliPuff(x + Cos(an) * R * 0.86 + (hash(i, sd0 + 3) - 0.5) * 5, y - 4 + Sin(an) * 60 * g + sw * 2 + (hash(i, sd0 + 5) - 0.5) * 6, 7 + 4 * Sin(PI * q) + hash(i, sd0 + 7) * 3 + sw * 0.6, 0.3 * a);
            }
            for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i < 4; i++) gusliPuff(x + sd * (R * 0.86 + Sin(s.t * 2 + i) * 2), y - 2 + i * 6, 7.5 - i, 0.3 * a);   // the ends hang down like pails on it
          }
        }
    }
}
