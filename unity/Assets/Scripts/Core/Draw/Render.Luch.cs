// render.js: Лучина (C319): shadeCut, drawShade, luchHeld, luchGround, drawLuch, luchLight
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
        // Лучина. A foe's outline for its shadow, SHADE_N strips from the feet to the crown: how far each reaches to the left and to
        // the right, as a share of half its picture
        const int SHADE_N = 12, SHADE_FEET = 7;
        static readonly Dictionary<string, (double l, double r)[]> shadeCuts = new Dictionary<string, (double l, double r)[]>();
        static (double l, double r)[] shadeCut(string name) {
          if (shadeCuts.TryGetValue(name, out var had)) return had;
          var p = SP[name][0]; var rows = new List<(double a, double b, bool on)>();
          int top = -1, low = 0; double most = 1;
          for (int y = 0; y < p.h; y++) {
            int a = p.w, b = -1;
            for (int x = 0; x < p.w; x++) if (p.Solid(y * p.w + x)) { a = Math.Min(a, x); b = x; }
            rows.Add((a - p.w / 2.0, b + 1 - p.w / 2.0, b >= 0));
            if (b >= 0) { if (top < 0) top = y; low = y; most = Max(most, Max(p.w / 2.0 - a, b + 1 - p.w / 2.0)); }
          }
          var cut = new (double l, double r)[SHADE_N + 1];
          for (int k = 0; k <= SHADE_N; k++) {
            double a = 0, b = 0;
            for (int y = (int)Max(top, Floor(low - (k + 1.0) / (SHADE_N + 1) * (low + 1 - top)) + 1); y <= Floor(low - (double)k / (SHADE_N + 1) * (low + 1 - top)); y++) if (rows[y].on) { a = Min(a, rows[y].a); b = Max(b, rows[y].b); }
            cut[k] = (a / most, b / most);
          }
          return shadeCuts[name] = cut;
        }
        // one shadow: `grow` 0…1 how far it has shot out, `snap` 1…0 since it bit, `run` it is loose and runs. The body is the foe's
        // own outline, drawn out and widening; two clawed arms come out of it, reach forward and close on the beat, and a face burns in it
        static void drawShade(Game s, LuchShade c, int n, Func<double, double> X, Func<double, double> Y, double a, double grow, double snap, bool run) {   // `n`: its number among them
          double ux = c.ux, uy = c.uy, x0 = X(c.x), y0 = Y(c.y) + SHADE_FEET, len = c.len * PPU * grow, half = (c.r + 3) * PPU;
          if (len < 2 || Max(Abs(x0 + ux * len / 2 - W / 2.0) - W / 2.0, Abs(y0 + uy * len / 2 - H / 2.0) - H / 2.0) > len / 2 + half * 3) return;
          var cut = shadeCut(ENEMIES[c.type].sprite); double seed = n * 1.9 + c.r * 1.7;
          (double x, double y) at(double q, double v) {
            double w = half * Min(3.2, 1 + Min(1, q) * c.len * grow / c.d) * v + Sin(q * 5 - s.t * (run ? 16 : 7) + seed) * q * half * (run ? 0.3 : 0.16);   // LUCH.pad and LUCH.wide in Sim.Luch.cs
            return (x0 + ux * len * q - uy * w, y0 + uy * len * q + ux * w);
          }
          void to(bool first, double q, double v) { var (x, y) = at(q, v); if (first) l.moveTo(x, y); else l.lineTo(x, y); }
          double shut = Max(snap, 0.18 + 0.18 * Sin(s.t * 6 + seed));   // 1: the claws are closed
          l.fillStyle = $"rgba(20,8,42,{(0.64 * a).toFixed(3)})";
          l.beginPath();
          for (int k = 0; k <= SHADE_N; k++) to(k == 0, (double)k / SHADE_N, cut[k].l);
          for (int k = SHADE_N; k >= 0; k--) to(false, (double)k / SHADE_N, cut[k].r);
          l.closePath();
          for (int sd = -1; sd <= 1; sd += 2) {   // wound the same way as the body, or they would cut holes in it
            double v(double q) => sd * q * (1 - 0.45 * shut); double r = 0.1 * snap;
            var arm = new[] { (0.42, sd * 0.3), (0.5, sd * 0.75), (0.7, v(1.14)), (0.88 + r, v(1.26)), (0.82 + r, v(1.05)), (1.03 + r, v(1.02)), (0.84 + r, v(0.86)), (1.05 + r, v(0.7)), (0.76 + r, v(0.7)), (0.6, sd * 0.42) };
            if (sd > 0) Array.Reverse(arm);
            for (int i = 0; i < arm.Length; i++) to(i == 0, arm[i].Item1, arm[i].Item2);
            l.closePath();
          }
          l.fill();
          if (grow < 0.6) return;
          var (fx, fy) = at(0.52, (cut[6].l + cut[6].r) / 2);   // the face, always upright, half way along, where it is seen
          spr("shadeface", snap > 0.45 ? 2 : shut > 0.24 ? 0 : 1, fx, fy, ux > 0, false, a);
        }
        static (double x, double y) luchHeld(Game s, Weapon w) { var h = s.hero; double up = w.luch != null ? Min(1, w.luch.t / 0.12) : 0; return ((h.facing < 0 ? -1 : 1) * (WEAPONS[w.id].evolved ? 15 : 11), -9 - Round(up * 7) + Round(Sin(s.t * 2.6))); }   // aloft while it burns
        static void luchGround(Game s, Func<double, double> X, Func<double, double> Y) {   // the light on the ground, and the shadows it throws
          var h = s.hero;
          foreach (var w in s.weapons) {
            var D = WEAPONS[w.id];
            if (D.kind != "luchina") continue;
            var F = w.luch; bool evo = D.evolved; var B = w.st;
            if (F != null) {
              double left = B.beat * B.bites - F.t, k = Min(1, Min(F.t / 0.1, left / 0.1 + 0.3)), R = (B.reach + 24) * s.stats.area * PPU;
              glow(X(h.x), Y(h.y) + 4, R, evo ? "rgba(150,84,255,A)" : "rgba(255,186,84,A)", k * ((evo ? 0.24 : 0.34) + 0.05 * Sin(s.t * 31) + 0.03 * Sin(s.t * 47)));
              double grow = 1 - Pow(1 - Min(1, F.t / 0.16), 2), snap = F.k > 0 ? Max(0, 1 - (F.t - B.beat * F.k) / 0.17) : 0;
              for (int i = 0; i < F.L.Count; i++) drawShade(s, F.L[i], i, X, Y, k, grow, snap, false);
            }
            if (w.shades != null) for (int i = 0; i < w.shades.Count; i++) { var c = w.shades[i]; drawShade(s, c, i, X, Y, Min(1, (B.walk - c.t) / 0.25), 1, 0.5 + 0.5 * Sin(c.t * 22), true); }
          }
        }
        static void drawLuch(Game s, Func<double, double> X, Func<double, double> Y) {   // the splinter in his hand; over the crowd, the claws that close on whoever is bitten
          foreach (var f in s.fx) if (f.type == "luchbite") {
            double q = f.t / f.life, shut = Min(1, q / 0.35), a = Min(1, (1 - q) / 0.4), x = X(f.x), y = Y(f.y) + SHADE_FEET, R = f.r * PPU + 4;
            if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
            l.globalAlpha = a;
            for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i < 3; i++) {   // three fangs a side out of the ground
              double bx = x + sd * R * (1 - i * 0.3), by = y + 2 - i * 1 + ((int)(i + f.k) & 1), hh = (5 + i * 2.5) * shut;
              for (int j = 0; j < hh; j++) { l.fillStyle = j > hh - 3 ? "#d8b0ff" : "#1a0a38"; int ww = (int)Max(1, Round(3 * (1 - j / hh))); l.fillRect(Round(bx - sd * j * 0.55) - (ww >> 1), Round(by - j), ww, 1); }
            }
            l.globalAlpha = 1;
          }
          var h = s.hero;
          foreach (var w in s.weapons) {
            var D = WEAPONS[w.id];
            if (D.kind != "luchina") continue;
            var (ox, oy) = luchHeld(s, w); double x = Round(X(h.x)) + ox, y = Round(Y(h.y)) + oy - heroUp(s); var F = w.luch; bool on = F != null, evo = D.evolved; string col = evo ? "196,120,255" : "255,170,70";
            if (on) {
              double burst = Max(0, 1 - F.t / 0.2);
              glow(x, y - 6, 15 + Round(burst * 14), $"rgba({col},A)", 0.5 + 0.4 * burst);
            }
            spr("luchina", (evo ? 6 : 0) + (on ? 1 + Floor(s.t * 11) % 5 : 0), x, y, h.facing < 0);
            int m = on ? 5 : 2;
            for (int i = 0; i < m; i++) {   // sparks fly up off it; a thread of smoke when it only smoulders
              double q = (s.t * (on ? 1.7 : 0.6) + (double)i / m) % 1, sx = Round(x + Sin(q * 6 + i * 2.1) * (on ? 5 : 2)), sy = Round(y - 5 - q * (on ? 22 : 13));
              l.fillStyle = on ? $"rgba({(i % 2 != 0 ? "255,240,190" : col)},{(1 - q).toFixed(3)})" : $"rgba(190,184,204,{(0.45 * (1 - q)).toFixed(3)})";
              l.fillRect(sx, sy, 1, on ? 1 : 2);
            }
          }
        }
        static void luchLight(Game s, Weapon w, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          var h = s.hero; var F = w.luch; var (ox, oy) = luchHeld(s, w);
          if (F != null) light(X(h.x), Y(h.y), (w.st.reach + 30) * s.stats.area * PPU, Min(1, F.t / 0.1) * 0.85); else light(X(h.x) + ox, Y(h.y) + oy - 4, 20, 0.6);
          if (w.shades != null) foreach (var c in w.shades) light(X(c.x + c.ux * c.len * 0.52), Y(c.y + c.uy * c.len * 0.52) + SHADE_FEET, 34, 0.7 * Min(1, (w.st.walk - c.t) / 0.25));   // the faces burn
        }
    }
}
