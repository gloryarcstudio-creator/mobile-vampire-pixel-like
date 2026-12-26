// render.js: Гуси (C307): their poses, loose feathers, what flies round them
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
        // Гуси (ENEMIES.goose.gaggle): their pose and frame in the file, at the run after him, in flight and shaking themselves; a loose
        // feather; what flies round them: hissing at the run, sweat as they begin to lose their nerve, feathers left behind in flight
        static string goosePose(Foe a) => (a.spr ?? "goose") + (!T(a.gan) ? "" : a.state == "chase" ? "Rush" : a.state == "flee" ? "Flap" : a.state == "rest" ? "Rest" : "");
        static double gooseFrame(Foe a, bool ice, double t, double fr) => ice ? 0 : a.state == "chase" || a.state == "flee" || a.state == "rest" ? Floor(t * (a.state == "rest" ? 9 : 12) + a.phase) % 2 : fr % 4;
        static void featherAt(double x, double y, double sway, double alpha)
        {
          l.globalAlpha = alpha;
          if (Abs(sway) < 0.35) { l.fillStyle = "#8c98ac"; l.fillRect(x - 2, y + 1, 4, 1); l.fillStyle = "#ffffff"; l.fillRect(x - 2, y, 5, 1); }
          else for (int i = -2; i <= 2; i++) { l.fillStyle = i == -2 ? "#8c98ac" : "#ffffff"; l.fillRect(x + i, y - Round(i * 0.5 * Sign(sway)), 1, i % 2 != 0 ? 2 : 1); }
          l.globalAlpha = 1;
        }
        static void gooseSigns(Game s, Foe a, double sx, double py, SpriteImg sz, bool flip)
        {
          double t = s.t, dir = flip ? -1 : 1; var G = s.gaggles.Find(g => g.id == a.gan);
          if (a.state == "chase") {   // dust kicked up behind it, and its hiss
            double fy = Round(py + sz.h / 2.0) - 1;
            for (int i = 0; i < 3; i++) {
              double q = (t * 3.2 + i / 3.0 + a.phase) % 1;
              l.globalAlpha = 0.7 * (1 - q); l.fillStyle = i % 2 != 0 ? "#e8d49a" : "#c8ac6c";
              l.fillRect(Round(sx - a.cdx * (4 + q * 16)), Round(fy - a.cdy * (q * 14) - q * 4), 2, 2);
            }
            l.globalAlpha = 1;
            if (Floor(t * 9 + a.phase) % 3 != 0) {
              double x = Round(sx + dir * (sz.w / 2.0 + 1)), y = Round(py + 2);
              l.fillStyle = "#ffffff";
              foreach (var (o, m) in GOOSE_HISS) l.fillRect(dir > 0 ? x + m : x - m - 3, y + o, 3, 1);
            }
          } else if (a.state == "flee") {   // feathers whirl in its wake
            for (int i = 0; i < 3; i++) {
              double q = (t * 1.5 + i / 3.0 + a.phase * 0.37) % 1, w = Sin(q * 9 + i * 2 + a.phase);
              featherAt(Round(sx - a.cdx * (8 + q * 34) + w * 4), Round(py - a.cdy * (8 + q * 34) - 6 + q * 14), w, q < 0.75 ? 1 : (1 - q) * 4);
            }
          }
          if (G != null && G.nerve > 0 && a.state != "flee" && a.state != "rest") {
            double q = (t * 2.4 + a.phase) % 1, x = Round(sx - dir * 2 - dir * q * 5), y = Round(py - sz.h / 2.0 - 1 - Sin(PI * q) * 4);
            l.fillStyle = "#3c86d8"; l.fillRect(x, y, 2, 2); l.fillStyle = "#c8ecff"; l.fillRect(x, y - 1, 1, 2);
          }
        }
        static readonly (double, double)[] GOOSE_HISS = { (-3, 0), (0, 2), (3, 0) };
        static void gooseFx(Fx f, Func<double, double> X, Func<double, double> Y)
          {   // Гуси: feathers fly: thrown up, then they sway down
            double k = f.t / f.life;
            for (int i = 0; i < f.n; i++) {
              double a = hash(i, f.seed) * 6.28, R = (3 + hash(i, f.seed + 1) * 11) * PPU * (1 - (1 - k) * (1 - k)), z = 10 + Sin(PI * Min(1, k * 1.6 + 0.1)) * (8 + hash(i, f.seed + 2) * 12) - k * 8, w = Sin(k * 9 + i * 1.7);
              featherAt(Round(X(f.x) + Cos(a) * R + w * 3), Round(Y(f.y) + Sin(a) * R * 0.5 - z + 8), w, k < 0.7 ? 1 : (1 - k) / 0.3);
            }
          }
    }
}
