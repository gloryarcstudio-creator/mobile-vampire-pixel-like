// render.js: Каменная тура (C316): castleFrame, castleLift, castleLane, her heap of blocks and the crack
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
        // Каменная тура (ENEMIES.castle.rank): 0 standing or hopping, 1 taking aim, 2 sliding (leaning back, but upright on her way up
        // or down the screen), 3 stuck askew; how high the hop carries her; and the squares she is about to slide over, two abreast as
        // wide as the slide hits: they light up one after another away from her, redden as she is about to go, and go out behind her
        static double castleFrame(Foe a, bool ice) => a.state == "rankset" ? (ice ? 0 : 1) : a.state == "rankrun" ? (T(a.cdx) ? 2 : 1) : a.state == "rankjam" ? 3 : 0;
        static double castleLift(Foe a, EnemyDefRank K) => a.ckA > 0 ? Round(Sin(PI * (1 - a.ckA / K.air)) * 7) : 0;
        static void castleLane(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES[e.type].rank; bool run = e.state == "rankrun", jam = e.state == "rankjam"; double q = e.r + s.hero.r;
          if ((!run && !jam && e.state != "rankset") || !(e.lineL > 0)) return;
          double fade = jam ? 1 - (K.jam - e.stateT) / 0.45 : 1;
          if (fade <= 0) return;
          double k = e.state == "rankset" ? 1 - e.stateT / K.tell : 1, n = Ceil((e.lineL + e.r) / q), gone = (e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy;
          bool hot = run || (!jam && k > 0.6 && Floor(s.t * 16) % 2 == 0);
          for (int i = 0; i < n; i++) {
            double lit = Min(1, (k * 1.7 - i / n) * 5);
            if (lit <= 0) break;
            double left = run || jam ? Max(0, Min(1, ((i + 1) * q - gone) / q + 0.6)) : 1;   // behind her they go out
            double al = lit * fade * (run || jam ? 0.25 + 0.75 * left : 1);
            for (int side = -1; side <= 0; side++) {
              double u0 = i * q, v0 = side * q, x0 = T(e.cdx) ? e.lineX + e.cdx * u0 : e.lineX + v0, y0 = T(e.cdx) ? e.lineY + v0 : e.lineY + e.cdy * u0;
              double x1 = T(e.cdx) ? x0 + e.cdx * q : x0 + q, y1 = T(e.cdx) ? y0 + q : y0 + e.cdy * q;
              double px = Round(Min(X(x0), X(x1))), py = Round(Min(Y(y0), Y(y1))) + 10, w = Round(Max(X(x0), X(x1))) - px, hh = Round(Max(Y(y0), Y(y1))) + 10 - py;
              bool pale = (i + side) % 2 == 0;
              l.globalAlpha = al * (pale ? 0.5 : 0.42);
              l.fillStyle = pale ? (hot ? "#ffb49a" : "#ece2c4") : (hot ? "#6a1c24" : "#2b2430");
              l.fillRect(px, py, w, hh);
              l.globalAlpha = al * 0.35; l.fillStyle = pale ? "#ffffff" : "#120a1c";   // a bevel, so that each reads as a slab
              l.fillRect(px, py, w, 1); l.fillRect(px, py, 1, hh);
            }
          }
          l.globalAlpha = 1;
        }
        static void castleSlits(Game s, Foe a, EnemyDefRank K, double sx, double py, bool flip)   // her slits blaze as she takes aim; stuck, little stars wheel over her crown
        {
          if (a.state == "rankset" || a.state == "rankrun") {
            double k = a.state == "rankrun" ? 1 : 1 - a.stateT / K.tell;
            l.globalCompositeOperation = "lighter";
            foreach (var o in new double[] { -3, 3 }) glow(sx + o, py - 2, 5 + 4 * k, "rgba(255,170,60,A)", (0.3 + 0.4 * k) * (0.85 + 0.15 * Sin(s.t * 22)));
            l.globalCompositeOperation = "source-over";
          } else if (a.state == "rankjam") dazeStars(sx + (flip ? -9 : 9), py - 21, s.t * 5 + a.phase, 1);
        }
        static void castleHeap(DeathMark m, double sx, double sy, double sc)   // a heap of marble blocks, one with a merlon still on it
        {
          pxEllipse(l, sx, sy + 1, 10 * sc, 2.8 * sc, "rgba(30,24,34,0.45)", m.seed);
          for (int i = 0; i < 8; i++) {
            double q = hash(i, Floor(m.seed * 999)), w = (3 + i % 3) * sc, bx = Round(sx + ((i + 0.5) / 8 - 0.5) * 20 * sc), by = Round(sy - (1 - Abs(i - 3.5) / 3.5) * 5 * sc + q * 3);
            l.fillStyle = "#2b2430"; l.fillRect(bx - 1, by - 1, w + 2, 3 * sc + 2);
            l.fillStyle = i % 3 == 0 ? "#8f8078" : "#c2b498"; l.fillRect(bx, by, w, 3 * sc);
            l.fillStyle = "#ece2c4"; l.fillRect(bx, by, w - 1, sc);
          }
        }
        static void castleCrackFx(Fx f, Func<double, double> X, Func<double, double> Y)   // two stone towers (or one and a guardian) have run into each other: a white burst, and splinters of marble
        {
          double k = f.t / f.life, cx = Round(X(f.x)), cy = Round(Y(f.y)) - 4, r = 4 + 20 * Sqrt(k);
          if (k < 0.3) { l.globalCompositeOperation = "lighter"; glow(cx, cy, 26, "rgba(255,240,200,A)", 1 - k / 0.3); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = 1 - k * k;
          for (int i = 0; i < 14; i++) {
            double an = i * 2.4 + 0.3, q = r * (0.6 + (i * 7 % 5) * 0.14), up = Sin(PI * k) * (4 + i % 4 * 3), z = k < 0.6 ? 3 - i % 2 : 2;
            l.fillStyle = i % 3 == 0 ? "#ece2c4" : i % 3 == 1 ? "#c2b498" : "#8f8078"; l.fillRect(Round(cx + Cos(an) * q), Round(cy + Sin(an) * q * 0.7 - up), z, z);
          }
          l.globalAlpha = 1;
        }
    }
}
