// render.js: Игрушечник (C338): clackToy, clackGround, clackFx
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
        // the peasant and the bear over his head: whose hammer is up strikes next; the five pegs in the lower bar light up as he runs; at a blow the toy swells for a moment
        static void clackToy(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = s.clack; if (C == null || s.hero.fly != null) return;
          double q = s.t - C.at, k = Min(1, C.run / CONFIG.hero.clack.most), x = Round(X(s.hero.x)), y = Round(Y(s.hero.y)); bool full = k >= 1, bear = C.side != 0;
          if (s.t < C.safe) {   // nobody can hurt him yet: sparks of the blow run round him
            double z = Min(1, (C.safe - s.t) / 0.25);
            for (int i = 0; i < 10; i++) for (int j = 0; j < 4; j++) { double a = i / 10.0 * PI * 2 + s.t * 7 - j * 0.12; l.globalAlpha = z * (1 - j * 0.23); l.fillStyle = j != 0 ? i % 2 != 0 ? "#ffb040" : "#ffe08a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * 19) - 1, Round(y + 1 + Sin(a) * 17) - 1, j != 0 ? 2 : 3, j != 0 ? 2 : 3); }
            l.globalAlpha = 1;
          }
          if (q < 0.36) {
            spr("clackbig", q < 0.05 ? 2 : bear ? 4 : 0, x, y - 37 + (q < 0.05 ? -3 : q < 0.12 ? 2 : 0), false, false, q > 0.24 ? Max(0, 1 - (q - 0.24) / 0.12) * 0.6 + 0.4 : 1);
            return;
          }
          double jog = full ? Round(Sin(s.t * 46)) : 0, ty = y - 30;
          if (full) { l.globalCompositeOperation = "lighter"; glow(x, ty, 24, "rgba(255,200,90,A)", 0.32 + 0.1 * Sin(s.t * 14)); l.globalCompositeOperation = "source-over"; }
          spr("clacktoy", bear ? 4 : 0, x + jog, ty, false, false, 0.5 + 0.5 * Min(1, k * 2.5));
          double n = Floor(k * 5 + 1e-6);
          for (int i = 0; i < 5; i++) { double px = x + jog - 11 + i * 5; l.fillStyle = "#2a1408"; l.fillRect(px - 1, ty + 9, 4, 4); l.fillStyle = i < n ? full ? "#fff2b0" : "#ffc83a" : "#7a5230"; l.fillRect(px, ty + 10, 2, 2); }
        }
        static void clackGround(Game s, Func<double, double> X, Func<double, double> Y) {   // the ground cracks under the peasant's blow, smokes under the bear's
          foreach (var f in s.fx) if (f.type == "clackblow") {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + 8, R = f.r * PPU;
            if (T(f.n)) { l.globalAlpha = 0.3 * (1 - q); l.fillStyle = "#e8d4b0"; l.beginPath(); l.ellipse(x, y, R * e, R * e * 0.82, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1; continue; }
            l.globalAlpha = 1 - q * q;   // cracks
            for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2 + hash(i, 3), d = 4; for (int j = 0; j < 7; j++) { double u = x + Cos(a) * d, v = y + Sin(a) * d * 0.82; l.fillStyle = j < 3 ? "#1c0c10" : "#3a1c18"; l.fillRect(Round(u) - (j < 3 ? 1 : 0), Round(v), j < 3 ? 3 : 2, 2); a += (hash(i, j + 5) - 0.5) * 0.5; d += R * 0.13 * Min(1, e * 2); } }
            l.globalAlpha = 1;
          }
        }
        static readonly (double m, string c, double w)[] CLACKMAN = { (0, "#ffe08a", 2), (-3, "#ff8a3a", 2) }, CLACKBEAR = { (0, "#ffffff", 2), (-5, "#e8c890", 2), (-10, "#b08850", 1) };
        static void clackFx(Game s, Func<double, double> X, Func<double, double> Y) {   // the shock, the shavings that fly
          foreach (var f in s.fx) if (f.type == "clackblow") {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + 6, R = f.r * PPU; bool bear = T(f.n);
            l.globalCompositeOperation = "lighter"; glow(x, y, 14 + R * e * 0.7, bear ? "rgba(255,232,190,A)" : "rgba(255,150,60,A)", (0.35 + 0.25 * f.k) * (1 - q)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - q;
            foreach (var (m, c, w) in bear ? CLACKBEAR : CLACKMAN) if (R * e + m > 2) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, R * e + m, (R * e + m) * 0.82, 0, 0, PI * 2); l.stroke(); }
            if (bear) for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + 0.2, d = R * e * 0.94, r = 2 + 3 * Sin(PI * Min(1, q * 1.4)) * (0.6 + 0.4 * hash(i, 8)); l.globalAlpha = 0.6 * (1 - q); pxEllipse(l, x + Cos(a) * d, y + Sin(a) * d * 0.82 - q * 6, r + 1, r, i % 2 != 0 ? "#f4e4c4" : "#cdb48a"); }
            else for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2 + 0.3, d = R * e; l.globalAlpha = 1 - q; for (int j = 0; j < (i % 2 != 0 ? 4 : 7); j++) { l.fillStyle = j < 2 ? "#ffffff" : j < 4 ? "#ffe08a" : "#ff8a3a"; l.fillRect(Round(x + Cos(a) * (d - j * 1.6)), Round(y + Sin(a) * (d - j * 1.6) * 0.82), 2, 2); } }
            l.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4;   // shavings
            for (int i = 0; i < 8 + Round(f.k * 8); i++) { double a = i * 2.39996, d = (8 + R * 0.7 * hash(i, 4)) * e, u = Round(x + Cos(a) * d), v = Round(y - 10 + Sin(a) * d * 0.7 - Sin(q * PI) * 14 * hash(i, 6) + q * 10), z = (Floor(q * 10) + i) % 3; l.fillStyle = "#8a5a24"; l.fillRect(u, v + 1, 3, 1); l.fillStyle = i % 2 != 0 ? "#fbe2a4" : "#e8b868"; l.fillRect(u + (z == 1 ? 1 : 0), v, z == 2 ? 1 : 3, 1); l.fillRect(u + (z != 0 ? 2 : 0), v - 1, 1, 1); }
            l.globalAlpha = 1;
          } else if (f.type == "clackshot") shotBits(f, X, Y);
        }
        static void shotBits(Fx f, Func<double, double> X, Func<double, double> Y) {   // a shot knocked to pieces: a flash, the bits fly on away from the hero
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y), d = Or(Hypot(f.tx, f.ty), 1), n = Round(9 * (1 - q * 2));
          if (n > 0) { l.fillStyle = "#ffe27a"; l.fillRect(Round(x) - n, Round(y) - 1, n * 2 + 2, 3); l.fillRect(Round(x) - 1, Round(y) - n, 3, n * 2 + 2); l.fillStyle = "#ffffff"; l.fillRect(Round(x) - n + 2, Round(y), Max(1, n * 2 - 2), 1); l.fillRect(Round(x) - 2, Round(y) - 2, 5, 5); }
          l.globalAlpha = Min(1, (1 - q) * 2);
          for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.tx, m = 13 * e; l.fillStyle = i % 2 != 0 ? "#ff7ab8" : "#fff0c4"; l.fillRect(Round(x + Cos(a) * m + f.tx / d * 14 * e), Round(y + Sin(a) * m + f.ty / d * 14 * e + q * q * 8), 2, 2); }
          l.globalAlpha = 1;
        }
    }
}
