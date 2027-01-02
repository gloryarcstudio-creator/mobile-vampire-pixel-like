// render.js: Китоврас (C365): pavPose, pavGround, pavAir, pavReady
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        static double pavPose(Game s) {   // his frame at the gallop on his road (6–9), rearing up at its end (10) and as the hooves come down (11), −1 as any hero
          var R = s.pave?.road; if (R == null || s.hero.fly != null) return -1;
          if (R.ph == "run") return R.at > CONFIG.hero.pave.len - 13 ? 10 : 6 + Floor(s.t * 14) % 4;
          return R.ph == "blow" && R.t < 0.26 ? 11 : -1;
        }
        const int PLANKS = 16;
        static double pavDir(PaveRoad R, double k) => ((Round((Atan2(R.uy, R.ux) + PI / 2) / (PI / 24)) + k) % 24 + 24) % 24;
        static double pavGrain(PaveRoad R, int i) => Floor(hash(i, R.n % 64) * 3) * 24;
        // the planks dropping into place one after another, the golden horseshoe where he has to strike
        static void pavGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var R = s.pave.road; var K = CONFIG.hero.pave; if (R == null) return;
          double gap = K.len / PLANKS, dir = pavDir(R, 0); double ax(double d) => X(R.x + R.ux * d); double ay(double d) => Y(R.y + R.uy * d) + 9;
          for (int pass = 0; pass < 2; pass++) for (int j = 0; j < PLANKS; j++) {
            int i = R.uy > 0 ? j : PLANKS - 1 - j; double d = (i + 0.5) * gap, x = ax(d), y = ay(d);   // the farther ones first
            double a = 1, z = 0, flash = 0;
            if (R.ph == "run") { double q = R.t - d / K.v; if (q < 0) continue; if (q < 0.12) { a = q / 0.12; z = (1 - a) * 16; } else if (q < 0.34) flash = 1 - (q - 0.12) / 0.22; }
            else if (R.ph == "fade") a = Min(1, 1.6 - R.t / 0.6 * 1.6 - (double)i / PLANKS * 0.6);
            else if (R.t * K.wave > K.len - d) continue;   // the wave has tossed it up
            if (a <= 0) continue;
            if (pass == 0) { if (z == 0) { l.globalAlpha = 0.34 * a; l.save(); l.translate(Round(x), Round(y) + 3); l.fillStyle = "#120a14"; l.rotate(dir * PI / 24); l.fillRect(-25, -5, 50, 10); l.restore(); l.globalAlpha = 1; } }
            else { spr("pavplank", dir + pavGrain(R, i), x, y - z, false, false, a); if (flash > 0) spr("pavplank", dir + pavGrain(R, i), x, y, false, true, flash * 0.35); }
          }
          if (R.ph == "run" && !s.over) {   // …and the light runs along it to the horseshoe at its end
            for (int m = -1; m <= 1; m += 2) for (int i = 0; i < 5; i++) {
              double d = R.at + ((i / 5.0 + s.t * 0.9) % 1) * (K.len - R.at); if (d > R.laid) continue;
              double x = ax(d), y = ay(d), u = x - R.uy * m * K.w * PPU * 0.86, v = y + R.ux * m * K.w * PPU * 0.86; l.fillStyle = "#7a3c0c"; l.fillRect(Round(u) - 2, Round(v) - 2, 4, 4); l.fillStyle = i % 2 != 0 ? "#fff6c8" : "#ffcf4e"; l.fillRect(Round(u) - 1, Round(v) - 1, 2, 2);
            }
            if (R.laid >= K.len) { double x = ax(K.len - 7), y = ay(K.len - 7), b = Floor(s.t * 8) % 2; l.globalCompositeOperation = "lighter"; glow(x, y, 24, "rgba(255,206,100,A)", 0.4 + b * 0.2); l.globalCompositeOperation = "source-over"; spr("pavshoe", b, x, y); }
          }
        }
        // the wave running back, the planks it tosses up, the blow itself
        static void pavAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var R = s.pave.road; var K = CONFIG.hero.pave;
          if (R != null && R.ph == "blow") {
            double gap = K.len / PLANKS, dir = pavDir(R, 0), b = R.t * K.wave;
            for (int i = PLANKS - 1; i >= 0; i--) {
              double d = (i + 0.5) * gap, q = (b - (K.len - d)) / K.wave / (0.4 + 0.12 * hash(i, 3)); if (q < 0 || q >= 1) continue;
              double m = i % 2 != 0 ? 1 : -1, z = 4 * q * (1 - q) * (16 + 12 * hash(i, 5)), o = m * q * (10 + 16 * hash(i, 7)), x = X(R.x + R.ux * d) - R.uy * o, y = Y(R.y + R.uy * d) + 9 + R.ux * o - z;
              spr("pavplank", (dir + m * Floor(q * 7) + 24) % 24 + pavGrain(R, i), x, y, false, false, Min(1, (1 - q) * 2.6));
            }
            if (b < K.len + K.tail) {   // the front of the wave: a bow of light over a roll of dust
              double cx = X(R.x + R.ux * (K.len - b)), cy = Y(R.y + R.uy * (K.len - b)) + 7, w = K.side * s.stats.area * PPU, end = Min(1, (K.len + K.tail - b) / 30);
              l.globalCompositeOperation = "lighter"; glow(cx, cy, w * 0.9, "rgba(255,190,90,A)", 0.5 * end); l.globalCompositeOperation = "source-over";
              for (int j = -9; j <= 9; j++) { double v = j / 9.0 * w, c = v * v / w * 0.42, x = cx + R.ux * c - R.uy * v, y = cy + R.uy * c + R.ux * v; l.globalAlpha = 0.75 * end; pxEllipse(l, x + R.ux * 9, y + R.uy * 9 - 3 * hash(j + 9, Floor(s.t * 20)), 5, 4, j % 2 != 0 ? "#e8d4a8" : "#c4a878"); }
              l.globalAlpha = end;
              foreach (var (k, z, col) in PAVBOW) { l.fillStyle = col; for (double v = -w; v <= w; v += 2) { double c = v * v / w * 0.42 + k; l.fillRect(Round(cx + R.ux * c - R.uy * v - z / 2), Round(cy + R.uy * c + R.ux * v - z / 2), z, z); } }
              l.globalAlpha = 1;
            }
          }
          foreach (var f in s.fx) if (f.type == "pavshot") shotBits(f, X, Y); else if (f.type == "pavhoof") {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y) + 11, r = f.r * PPU, u = x + f.nx * 9, v = y + f.ny * 9;
            l.globalCompositeOperation = "lighter"; glow(u, v, 18 + r * e * 0.8, "rgba(255,200,110,A)", 0.75 * (1 - q)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - q;
            foreach (var (m, c, w) in PAVRING) if (r * e + m > 2) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r * e + m, (r * e + m) * 0.86, 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 14; i++) { double a = i * 2.39996, d = r * (0.25 + 0.75 * hash(i, 4)) * e, z = Sin(Min(1, q * 1.2) * PI) * (7 + 14 * hash(i, 6)); l.fillStyle = "#2a1410"; l.fillRect(Round(x + Cos(a) * d) - 2, Round(y + Sin(a) * d * 0.86 - z) - 2, 5, 4); l.fillStyle = i % 3 != 0 ? "#d6a45c" : "#ffe48a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.86 - z) - 1, 3, 2); }
            l.globalAlpha = 1;
            if (q < 0.4) { double n = Round(15 * (1 - q / 0.4)); l.fillStyle = "#ffffff"; l.fillRect(Round(u) - n, Round(v) - 1, n * 2 + 1, 3); l.fillRect(Round(u) - 1, Round(v) - n, 3, n * 2 + 1); }
          }
        }
        static readonly (double k, double z, string col)[] PAVBOW = { (4, 5, "#c0561a"), (2, 4, "#ffcf4e"), (0, 2, "#ffffff") };
        static readonly (double m, string c, double w)[] PAVRING = { (-5, "#a83c14", 4), (0, "#ffe48a", 3) };
        static void pavReady(Game s, double sx, double sy) {   // sparks from under his hooves once he can have another road
          var P = s.pave; var K = CONFIG.hero.pave; var h = s.hero; if (P == null || P.road != null || h.fly != null || s.t - P.from < K.every) return;
          double k = Min(1, P.run / K.least), dx = -h.facing;
          for (int i = 0; i < 5; i++) {
            double q = (s.t * (1.6 + k) + i / 5.0) % 1, o = hash(i, Floor(s.t * (1.6 + k) + i / 5.0)), x = Round(sx + (i % 2 != 0 ? 7 : -8) * h.facing + dx * q * (4 + 12 * k) + (o - 0.5) * 5), y = Round(sy + 13 - Sin(q * PI) * (4 + 6 * o));
            l.globalAlpha = 1 - q * 0.7; l.fillStyle = "#8a3c0c"; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = i % 2 != 0 ? "#ffcf4e" : "#fff6c8"; l.fillRect(x, y, q < 0.6 ? 2 : 1, q < 0.6 ? 2 : 1);
          }
          l.globalAlpha = 1;
        }
    }
}
