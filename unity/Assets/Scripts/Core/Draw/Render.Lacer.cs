// render.js: Кружевница (C379): lacerFrame, lacLift, lacEnds, lacGround, lacLine, lacAir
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
        // On the floor the threads' shadows and the rings where her puppets come down; over the crowd the threads themselves
        static readonly double[] LAC_LIT = { 0.3, 0.6, 0.95 };
        const double LAC_UP = 15;   // how high the jerk lifts them, pixels
        static double lacerFrame(Game s, Foe a, bool ice, double fr) => a.state == "laccast" ? 4 + (ice ? 0 : Floor(s.t * 14) % 2) : a.state == "lactangle" ? 7 + (ice ? 0 : Floor(s.t * 6) % 2) : a.state == "lacplay" ? (a.lacP == "jerk" ? 6 : 9 + fr % 4) : fr % 4;
        static double lacLift(Lasso L) { var K = ENEMIES["lacer"].lace; double u = Min(1, L.t / (L.k != 0 ? K.leap : 0.22)); return L.k != 0 ? Round(LAC_UP * (1 - u) + Sin(u * PI) * 9) : Round(LAC_UP * (1 - (1 - u) * (1 - u)) + (u == 1 ? Sin(L.t * 26) * 1.4 : 0)); }
        static (double, double, double, double) lacEnds(Game s, LaceThread p, Func<double, double> X, Func<double, double> Y)   // where a thread hangs: her hand, his head
        {
          var e = s.enemies.Find(q => q.id == p.own && !q.dead); var o = s.enemies.Find(q => q.id == p.who && !q.dead); double k = e != null && e.elite ? 1.5 : 1, sd = Abs(p.x1 - p.x0) > 22 ? (p.x1 < p.x0 ? -1 : 1) : p.id % 2 != 0 ? 1 : -1;
          bool jerk = e != null && e.state == "lacplay" && e.lacP == "jerk"; double h = o != null ? SP[ENEMIES[o.type].sprite][0].h / 2.0 + 5 : 14;
          return (X(p.x0) + sd * (jerk ? 20 : 16) * k, Y(p.y0) - (jerk ? 27 : 15) * k, X(p.x1), Y(o != null ? o.y : p.y1 - 3) - h - (o != null && o.lasso != null && o.lasso.ph == "lac" ? lacLift(o.lasso) : 0));
        }
        static void lacGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["lacer"].lace;
          foreach (var p in s.lacs) if (p.st == "on") {
            double x0 = X(p.x0), y0 = Y(p.y0), dx = X(p.x1) - x0, dy = Y(p.y1) - y0, n = Or(Ceil(Max(Abs(dx), Abs(dy)) / 2), 1);
            l.fillStyle = "rgba(12,6,24,0.3)"; for (int i = 0; i <= n; i++) if (i % 4 < 3) l.fillRect(Round(x0 + dx * i / n) - 1, Round(y0 + dy * i / n), 2, 2);
          }
          foreach (var o in s.enemies) {
            var L = o.lasso; if (L == null || L.ph != "lac" || o.dead) continue;
            double q = L.k != 0 ? 1 : Min(1, L.t / K.lift), x = Round(X(L.x1)), y = Round(Y(L.y1 + o.r * 0.6)), rx = Round(K.r * PPU), ry = Round(rx * 0.7); bool hot = (L.k > 0 || q > 0.75) && Floor(s.t * 14) % 2 == 0;
            pxEllipse(l, x, y, rx, ry, "rgba(255,60,40," + (0.15 + 0.1 * q + (hot ? 0.1 : 0)).toFixed(3) + ")"); if (q > 0.1) pxEllipse(l, x, y, Round(rx * q), Round(ry * q), "rgba(255,70,50,0.2)");
            l.fillStyle = hot ? "#ffd0a0" : "#ff6a48"; for (int i = 0; i < 28; i++) if ((i + Floor(s.t * 8)) % 4 < 3) { double a = i / 28.0 * PI * 2; l.fillRect(Round(x + Cos(a) * rx) - 1, Round(y + Sin(a) * ry), 2, 1); }
          }
        }
        static void lacLine(double x0, double y0, double x1, double y1, double sag, double u0, double u1, double wig, string c0, string c1, bool fat)   // a twisted thread from u0 to u1 of the way, hanging by `sag`, shivering by `wig`
        {
          double n = Or(Ceil(Max(Abs(x1 - x0), Abs(y1 - y0))), 1), i0 = Ceil(n * u0), i1 = Floor(n * u1);
          for (double i = i0; i <= i1; i++) {
            double u = i / n, x = Round(x0 + (x1 - x0) * u), y = Round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u) + (wig != 0 ? Sin(u * 26 + wig * 9) * wig * 4 : 0));
            l.fillStyle = "rgba(24,10,40,0.45)"; l.fillRect(x, y + (fat ? 2 : 1), 1, 1); l.fillStyle = i % 4 < 2 ? c0 : c1; l.fillRect(x, y, 1, fat ? 2 : 1);
          }
        }
        static void lacAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["lacer"].lace; var h = s.hero; double hy = h.y + CONFIG.bog.foot; var bob = SP["lacbob"];
          foreach (var p in s.lacs) {
            var (x0, y0, x1, y1) = lacEnds(s, p, X, Y);
            if (p.st == "fly") {
              double q = Min(1, p.t / K.fly), x = Round(x0 + (x1 - x0) * q), y = Round(y0 + (y1 - y0) * q - Sin(q * PI) * 10);
              lacLine(x0, y0, x, y, -4, 0, 1, 0, "#ffffff", "#d8c8ec", false); l.drawImage(bob[(int)(Floor(p.t * 24) % 2)].n, x - 4, y - 5);
            } else if (p.st == "on") {
              var o = s.enemies.Find(q => q.id == p.who); bool taut = o != null && o.lasso != null; double sag = taut ? 0 : 5, lx = p.x1 - p.x0, ly = p.y1 - p.y0, l2 = Or(lx * lx + ly * ly, 1), u = Max(0, Min(1, ((h.x - p.x0) * lx + (hy - p.y0) * ly) / l2)), d = Hypot(h.x - p.x0 - lx * u, hy - p.y0 - ly * u);
              lacLine(x0, y0, x1, y1, sag, 0, 1, taut ? 0.12 * Sin(s.t * 40) : 0, "#ffffff", "#cdb8e6", false);
              if (d < 46 && u > K.cut[0] && u < K.cut[1] && h.fly == null) lacLine(x0, y0, x1, y1, sag, Max(K.cut[0], u - 0.16), Min(K.cut[1], u + 0.16), 0, Floor(s.t * 10) % 2 != 0 ? "#fff6c0" : "#ffd040", "#ff9a50", true);   // here he can run through it
              double kx = Round(x1), ky = Round(y1), w = o != null ? Min(6, Round(o.r)) : 4;   // a knot over his head, two ends down to his shoulders
              for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i <= 10; i++) { l.fillStyle = i % 4 < 2 ? "#ffffff" : "#cdb8e6"; l.fillRect(kx + sd * Round(w * i / 10), ky + i, 1, 1); }
              l.fillStyle = "#f4c860"; l.fillRect(kx - 1, ky - 1, 3, 3); l.fillStyle = "#ffffff"; l.fillRect(kx, ky - 1, 1, 1);
            } else {
              double k = Min(1, p.t / Sim.LAC_FADE); bool cut = p.st == "cut"; double u = cut ? p.u : 1;
              l.globalAlpha = Min(1, (1 - k) * 2);
              lacLine(x0, y0, x1, y1, 5 + k * 10, 0, u * (1 - k), k, "#ffffff", "#cdb8e6", false);
              if (cut) {
                lacLine(x0, y0, x1, y1 + k * 14, 5 + k * 12, 1 - (1 - u) * (1 - k), 1, k, "#ffffff", "#cdb8e6", false);
                double cx = x0 + (x1 - x0) * u, cy = y0 + (y1 - y0) * u + 20 * u * (1 - u);
                if (k < 0.55) for (int i = 0; i < 8; i++) { double a = i * 0.785 + 0.3, r = 4 + k * 26; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffd040"; l.fillRect(Round(cx + Cos(a) * r) - 1, Round(cy + Sin(a) * r * 0.8), i % 2 != 0 ? 2 : 3, 2); }
              }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
