// render.js: Гусляр (C311): soloOn, soloBeat, soloGround, soloHead, soloSign, soloBob, soloKickFx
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
        // Гусляр's soloist: the circle its boots reach, a warm patch of ground with a ring of dashes going round
        static bool soloOn(Foe e) => e.jigT > 0 && e.solo == e.jigN && !e.dead && !e.under;
        static double soloBeat(Foe e) => Min(1.15, e.jigA / (e.jigD / 0.7));   // how far through its beat it is (JIG.air in core.js)
        static void soloGround(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) if (soloOn(e)) {
            var S = SP[ENEMIES[e.type].sprite]; double x = X(e.x), y = Round(Y(e.y) + (S != null ? S[0].h / 2.0 : 9) - 3), r = CONFIG.hero.solo.r * s.stats.area * PPU, k = Min(1, soloBeat(e)), a = 0.5 + 0.3 * (1 - k);
            if (x < -r || y < -r || x > W + r || y > H + r) continue;
            pxEllipse(l, x, y, r, r, "rgba(255,190,90,0.10)"); pxEllipse(l, x, y, r * 0.62, r * 0.62, "rgba(255,214,130,0.10)");
            for (int i = 0; i < 30; i++) {
              if (i % 3 == 2) continue;
              double an = i / 30.0 * PI * 2 + s.t * 1.4;
              l.fillStyle = i % 3 != 0 ? $"rgba(232,56,76,{a.toFixed(3)})" : $"rgba(255,232,160,{a.toFixed(3)})"; l.fillRect(Round(x + Cos(an) * r) - 1, Round(y + Sin(an) * r), 3, 1);
            }
          }
        }
        // …it squats and throws out one leg and then the other, two to a beat: wide blue trousers over its feet, red boots with their
        // toes up, a cap with a flower over one ear (an elite keeps its crown)
        static readonly Dictionary<string, (double x, double y)> soloHeads = new Dictionary<string, (double x, double y)>();
        static (double x, double y) soloHead(string name) {   // where its head is: how far down the picture and how far from the middle
          if (soloHeads.TryGetValue(name, out var v)) return v;
          var p = SP[name][0]; int y = 0, n = 0; double x0 = 0;
          for (; y < p.h - 3; y++) { int c = 0; for (int x = 0; x < p.w; x++) if (p.Solid(y * p.w + x)) c++; if (c >= 3) break; }
          for (int j = y; j < y + 3; j++) for (int x = 0; x < p.w; x++) if (p.Solid(j * p.w + x)) { x0 += x; n++; }
          return soloHeads[name] = (Round(x0 / Max(1, n) - p.w / 2.0 + 0.5), y);
        }
        static readonly (double x, double y, double w, double h, string c)[] SOLO_CAP = { (0, 0, 7, 1, "#3c62b8"), (-1, 1, 9, 2, "#26438c"), (0, 3, 8, 1, "#141c44") };
        static void soloLeg(double x0, double y0, double x1, double y1, bool q) {   // from the hip to the heel; `q`: the toe up
          double m = Max(1, Ceil(Hypot(x1 - x0, y1 - y0))), o = x1 >= x0 ? 1 : -1, bx = Round(x1), yy = Round(y1);
          for (int d = 1; d >= 0; d--) for (int i = 0; i <= m; i++) { l.fillStyle = d != 0 ? "#120c1e" : "#4a5cac"; l.fillRect(Round(x0 + (x1 - x0) * i / m) - d, Round(y0 + (y1 - y0) * i / m) - d, 3 + d * 2, 3 + d * 2); }
          l.fillStyle = "#120c1e"; l.fillRect(bx - (o > 0 ? 2 : 5), yy - (q ? 4 : 2), 9, q ? 9 : 7);
          l.fillStyle = "#c42236"; l.fillRect(bx - 1, yy - 1, 4, 4); l.fillRect(o > 0 ? bx - 1 : bx - 4, yy + 1, 7, 3); if (q) l.fillRect(o > 0 ? bx + 4 : bx - 4, yy - 3, 2, 5);
          l.fillStyle = "#ff7a6e"; l.fillRect(o > 0 ? bx : bx + 1, yy, 1, 3); l.fillStyle = "#ffd54a"; l.fillRect(bx - 1, yy - 1, 4, 1);
        }
        static void soloSign(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var S = SP[ENEMIES[e.type].sprite]; double z = e.elite ? (S != null && S[0].w > 24 ? 1.5 : 2) * Or(e.grow, 1) : 1, hw = (S != null ? S[0].w / 2.0 : 8) * z, hh = (S != null ? S[0].h / 2.0 : 9) * z, up = (z - 1) * 6;
          double ph = soloBeat(e) * 2, n = Floor(ph) % 2, ext = Sin(PI * (ph % 1)), sd = (e.jigK % 2 != 0 ? 1 : -1) * (n != 0 ? -1 : 1), x = Round(X(e.x)), by = Round(Y(e.y) + hh - up), top = Round(Y(e.y) - hh - up) + soloBob(e);
          if (x < -30 || by < -20 || x > W + 30 || by > H + 50) return;
          double rx = Round(Min(9, hw * 0.45) + 1);
          soloLeg(x + sd * (rx - 4), by - 3, x + sd * (rx + 1 + ext * 11), by - 1 - ext * 7, ext > 0.4);
          for (int d = 1; d >= 0; d--) for (int i = -4 - d; i <= 3 + d; i++) {
            double w = Round((rx + d) * Sqrt(1 - (i / (4.8 + d)) * (i / (4.8 + d))));
            l.fillStyle = d != 0 ? "#120c1e" : i < -2 ? "#7488d6" : i < 1 ? "#4a5cac" : "#2c3876"; l.fillRect(x - w, by - 1 + i, w * 2, 1);
          }
          soloLeg(x - sd * 2, by, x - sd * (rx - 2), by + 2, false);
          l.fillStyle = "#e8384c"; l.fillRect(x - rx + 2, by - 5, rx * 2 - 4, 1); l.fillStyle = "#ffd54a"; l.fillRect(x - 1, by - 5, 2, 1);   // a sash
          if (e.elite) return;
          var hd = soloHead(ENEMIES[e.type].sprite); double cx = x - 3 + (e.jigK % 2 != 0 ? hd.x : -hd.x), cy = top + hd.y - 2, fx = cx + (sd > 0 ? -2 : 7);
          l.fillStyle = "#0c0a1c"; l.fillRect(cx - 2, cy - 1, 11, 6);
          foreach (var c in SOLO_CAP) { l.fillStyle = c.c; l.fillRect(cx + c.x, cy + c.y, c.w, c.h); }
          l.fillStyle = "#0c0a1c"; l.fillRect(fx - 1, cy - 2, 5, 5); l.fillStyle = "#ff5a6a"; l.fillRect(fx, cy - 1, 3, 3); l.fillStyle = "#ffe48a"; l.fillRect(fx + 1, cy, 1, 1);
        }
        static double soloBob(Foe e) => 5 - Round(Abs(Sin(PI * soloBeat(e) * 2)) * 5);
        static void soloKickFx(Fx f, Func<double, double> X, Func<double, double> Y) {   // dust and sparks fly out where it kicked
          double k = f.t / f.life, q = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y), R = f.r * PPU; int n = f.last ? 22 : 14;
          string c0 = $"rgba(226,206,164,{(0.85 * (1 - k)).toFixed(3)})", c1 = f.last ? $"rgba(255,228,138,{(1 - k).toFixed(3)})" : $"rgba(255,248,226,{(0.9 * (1 - k)).toFixed(3)})";
          for (int i = 0; i < n; i++) {
            double a = i / (double)n * PI * 2 + f.sd * (0.3 + q * 0.9), r = R * (0.3 + 0.7 * q), px = Round(x + Cos(a) * r), py = Round(y + Sin(a) * r), z = i % 3 == 0 ? 3 : 2;
            l.fillStyle = i % 2 != 0 ? c0 : c1;
            l.fillRect(px - 1, py, z + (k < 0.5 ? 1 : 0), z - 1);
            if (i % 2 == 0) { double r1 = r - 5 - 5 * (1 - k); l.fillRect(Round(x + Cos(a - f.sd * 0.09) * r1), Round(y + Sin(a - f.sd * 0.09) * r1), 2, 1); }
          }
        }
    }
}
