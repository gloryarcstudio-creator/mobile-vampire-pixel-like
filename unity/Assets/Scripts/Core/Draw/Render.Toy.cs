// render.js: Заводная элита (C304): her key, dial, whirl and the burst of her spring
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
        // Заводная элита: the brass key in her back. `p`: how far it has turned (its bow is seen edge-on twice a turn), dir: the side it sticks out on
        static readonly string[] BRASS = { "#3a2208", "#b06c20", "#e0a038", "#ffd36a", "#fff2b8" };
        static void toyKey(double x, double y, double dir, double p)
        {
          int lit = Sin(p) > 0 ? 3 : 2; double hh = Round(11 * Abs(Cos(p))), bx = x + dir * 11, x0 = Min(x, bx);
          l.fillStyle = BRASS[0]; l.fillRect(x0 - 1, y - 2, 13, 5);
          l.fillStyle = BRASS[2]; l.fillRect(x0, y - 1, 11, 3); l.fillStyle = BRASS[4]; l.fillRect(x0, y - 1, 11, 1);
          if (hh < 4) {   // edge-on: a bar
            l.fillStyle = BRASS[0]; l.fillRect(bx - 3, y - hh - 2, 7, hh * 2 + 5);
            l.fillStyle = BRASS[lit]; l.fillRect(bx - 2, y - hh - 1, 5, hh * 2 + 3); l.fillStyle = BRASS[4]; l.fillRect(bx - 2, y - hh - 1, 2, hh * 2 + 3);
            return;
          }
          foreach (var o in new[] { -1, 1 }) {   // two rings, one above the shaft and one below
            double cy = y + o * Round(hh * 0.7), ry = Max(2, Round(hh * 0.55));
            pxEllipse(l, bx, cy, 7, ry + 1, BRASS[0]); pxEllipse(l, bx, cy, 6, ry, BRASS[lit]); pxEllipse(l, bx, cy, 2, Max(1, ry - 2), BRASS[0]);
            l.fillStyle = BRASS[4]; l.fillRect(bx - 3, cy - ry + 1, 4, 1);
          }
        }
        // her dial on the ground: a ring of notches; the hero's run round her lays a bright arc along it, from where he began to where
        // he is, and when the arc closes the spring breaks. With no arc yet, three sparks run round it: this way
        static void toyDial(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["toy"]; var h = s.hero; double d = Hypot(h.x - e.x, h.y - e.y), cx = X(e.x), cy = Y(e.y) + 7, R = (e.r + 11) * PPU, F = 0.66;
          if (cx < -R - 4 || cy < -R - 4 || cx > W + R + 4 || cy > H + R + 4) return;
          (double, double) at(double a) { double c1 = Cos(a), n1 = Sin(a), r1 = R / Hypot(c1, n1 / F); return (Round(cx + c1 * r1), Round(cy + n1 * r1)); }   // on the ray from her, so the arc ends towards him
          double A = Abs(e.toyA), q = Min(1, A / (Tr.turns * PI * 2)), vis = Max(0.25, Min(1, 1.6 - d / Tr.near));
          l.globalAlpha = 0.75 * vis;
          for (int i = 0; i < 24; i++) { var (x, y) = at(i / 24.0 * PI * 2); bool big = i % 6 == 0; l.fillStyle = BRASS[0]; l.fillRect(x - 2, y - 1, big ? 5 : 4, big ? 5 : 4); l.fillStyle = big ? BRASS[3] : BRASS[2]; l.fillRect(x - 1, y, big ? 3 : 2, big ? 3 : 2); }
          if (A > 0.02) {
            double n = Ceil(A / 0.07), sg = e.toyA > 0 ? 1 : -1; bool hot = q > 0.75 && Floor(s.t * 12) % 2 == 0; var c = hot ? "#ffffff" : q > 0.75 ? "#ff8a3c" : q > 0.5 ? "#ffb43c" : "#ffd84a";
            var (zx, zy) = at(e.toyB + sg * (Tr.turns * PI * 2 - A)); double z = q > 0.6 ? 1 + Floor(s.t * 8) % 2 : 1;   // the stop: how far he has to go yet
            l.globalAlpha = 1; l.fillStyle = "#2a0608"; l.fillRect(zx - 4 - z, zy - 7 - z, 8 + z * 2, 13 + z * 2); l.fillStyle = "#ff4a3a"; l.fillRect(zx - 3 - z, zy - 6 - z, 6 + z * 2, 11 + z * 2); l.fillStyle = "#ffd0c0"; l.fillRect(zx - 2, zy - 5, 2, 9);
            for (int i = 0; i <= n; i++) { var (x, y) = at(e.toyB - sg * A * i / n); l.fillStyle = BRASS[0]; l.fillRect(x - 3, y - 2, 6, 6); }
            for (int i = 0; i <= n; i++) { var (x, y) = at(e.toyB - sg * A * i / n); l.fillStyle = c; l.fillRect(x - 2, y - 1, 4, 4); if (i % 3 == 0) { l.fillStyle = "#fff6c8"; l.fillRect(x - 1, y - 1, 2, 1); } }
            var (hx, hy) = at(e.toyB);   // its head, towards the hero
            l.fillStyle = BRASS[0]; l.fillRect(hx - 4, hy - 3, 9, 9); l.fillStyle = "#ffffff"; l.fillRect(hx - 3, hy - 2, 7, 7); l.fillStyle = c; l.fillRect(hx - 1, hy, 3, 3);
          } else if (d < Tr.near * 1.5) {
            l.globalAlpha = vis;
            for (int j = 0; j < 3; j++) for (int i = 0; i < 4; i++) { var (x, y) = at(s.t * 1.9 + j / 3.0 * PI * 2 - i * 0.13); l.fillStyle = i != 0 ? BRASS[4 - i] : "#ffffff"; l.fillRect(x - 1, y, 4 - i, 4 - i); }
          }
          l.globalAlpha = 1;
        }
        // the whirl round her as she spins: three rings of streaks, wide at the top, and dust at her foot
        static void toyWhirl(Game s, double x, double top, double dw, double dh, bool front)
        {
          for (int j = 0; j < 4; j++) {
            double y = top + dh * (0.25 + j * 0.23), rx = dw * (0.78 - j * 0.12), ph = s.t * 19 + j * 1.7;
            for (int i = 0; i < 14; i++) {
              double an = front ? i / 14.0 * PI : PI + i / 14.0 * PI, k = ((an - ph) / (PI * 2) % 1 + 1) % 1;
              if (k > 0.55) continue;
              l.globalAlpha = 0.85 * (1 - k / 0.55); l.fillStyle = j % 2 != 0 ? "#ffd36a" : "#fff6d8";
              l.fillRect(Round(x + Cos(an) * rx) - 2, Round(y + Sin(an) * rx * 0.26), 4, 2);
            }
          }
          l.globalAlpha = 1;
        }
        // the spring breaks: the key flies up turning, cogs scatter, the spring itself springs out
        static void toyCog(double x, double y, double r, double a, string c)
        {
          l.fillStyle = BRASS[0]; for (int i = 0; i < 6; i++) { double b = a + i / 6.0 * PI * 2; l.fillRect(Round(x + Cos(b) * (r + 1)) - 1, Round(y + Sin(b) * (r + 1)) - 1, 3, 3); }
          pxEllipse(l, x, y, r, r, c); l.fillStyle = BRASS[0]; l.fillRect(x - 1, y - 1, 2, 2);
        }
        static void toyBurstFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double x = X(f.x), y = Y(f.y), t = f.t, gone = Min(1, (f.life - t) / 0.3); double fall(double v, double w) => Min(8, v * t + 190 * t * t * w);
          if (t < 0.3) { double k = t / 0.3; l.strokeStyle = "rgba(255,232,150," + (0.9 * (1 - k)).toFixed(3) + ")"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y + 4, 10 + 40 * k, (10 + 40 * k) * 0.62, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1; }
          l.globalAlpha = gone;
          for (int i = 0; i < 9; i++) {
            double a = hash(i, f.seed) * PI * 2, v = 26 + hash(i + 9, f.seed) * 44, up = -70 - hash(i + 20, f.seed) * 60, dy = fall(up, 1.1);
            toyCog(Round(x + Cos(a) * v * t), Round(y - 6 + Sin(a) * v * t * 0.6 + dy), 2 + i % 3, a + t * 9, BRASS[1 + i % 3]);
          }
          double sx = x + f.dir * 34 * t, sy = y - 10 + fall(-150, 1);   // the spring, stretched out and shaking
          for (int i = 0; i < 12; i++) { double w = 3 + Sin(t * 30) * 1.5; l.fillStyle = i % 3 == 0 ? "#fff6d8" : "#c8d0e0"; l.fillRect(Round(sx + Sin(i * 1.6) * 4) - 2, Round(sy - 14 + i * w), 4, 2); }
          toyKey(Round(x - f.dir * 44 * t), Round(y - 14 + fall(-190, 1)), f.dir, t * 22);
          l.globalAlpha = 1;
        }
    }
}
