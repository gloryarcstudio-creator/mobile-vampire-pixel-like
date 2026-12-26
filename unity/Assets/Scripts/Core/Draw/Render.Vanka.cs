// render.js: Ванька-встанька (C312): vankaPic, vankaPose, vankaGround, drawVanka, vankaSlapFx, vankaPushFx, vankaThumpFx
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
        // Ванька-встанька: out he hops head over heels, sways from side to side (the picture for the way and the lean nearest to his),
        // whirls round when the hero dashed into him, and at the end springs up and thumps down. Under him on the side he leans to runs
        // a row of dashes, as far off as his head will reach: gold at a small lean, red at a full one
        static double vankaPic(double way, double lean) { double n = Min(4, Round(lean * 4)); return n > 0 ? 1 + ((Round(way / (PI / 4)) % 8 + 8) % 8) * 4 + n - 1 : 0; }
        static (double f, double z, double k) vankaPose(Vanka v) {   // the picture, how high he is off the ground, how far along from where he hopped
          var C = CONFIG.hero.vanka;
          if (v.st == "hop") { double k = Min(1, v.t / C.rise); return (vankaPic(k * PI * 4 * (v.ux < 0 ? -1 : 1), 1), 34 * 4 * k * (1 - k), k); }
          if (v.st == "bow") { double k = v.t / C.fall; return k < 1 ? (vankaPic(k * PI * 4, 0.5), 30 * 4 * k * (1 - k), 1) : (vankaPic(PI / 2, 0.55 * Sin(Min(1, (v.t - C.fall) / (C.off0 - C.fall)) * PI)), 0, 1); }
          if (v.spin > 0) return (vankaPic(Atan2(v.uy, v.ux) + (v.n + v.ph) * PI * 2, 0.75), 0, 1);
          return (vankaPic(Atan2(v.uy, v.ux), v.a * Sin(PI * v.ph)), 0, 1);
        }
        static void vankaGround(Game s, Vanka v, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.hero.vanka; var (_, z, k) = vankaPose(v); double x = X(v.x0 + (v.x - v.x0) * k), y = Y(v.y0 + (v.y - v.y0) * k) + 4, r = Round(14 - z * 0.16);
          if (x < -90 || y < -90 || x > W + 90 || y > H + 90) return;
          pxEllipse(l, x, y, r, Round(r * 0.42), "rgba(8,4,16,0.4)");
          if (v.st != "sway") return;
          bool all = v.spin > 0; double R = (C.reach + C.far * v.a) * s.stats.area * PPU, a0 = Atan2(v.uy, v.ux), q = Sin(PI * Min(1, v.ph)), n = Max(6, Round(R * (all ? 0.9 : 0.38)));
          l.fillStyle = v.a > 0.7 ? $"rgba(255,96,72,{(0.18 + 0.6 * q).toFixed(3)})" : $"rgba(255,214,110,{(0.18 + 0.6 * q).toFixed(3)})";
          for (int i = 0; i <= n; i++) {
            if (i % 3 == 2) continue;
            double an = all ? i / n * PI * 2 + s.t * 5 : a0 + (i / n * 2 - 1) * 1.36;
            l.fillRect(Round(x + Cos(an) * R) - 1, Round(y + Sin(an) * R), 2, 1);
          }
        }
        static void drawVanka(Game s, Vanka v, Func<double, double> X, Func<double, double> Y) {
          var (f, z, k) = vankaPose(v); double x = Round(X(v.x0 + (v.x - v.x0) * k)), y = Round(Y(v.y0 + (v.y - v.y0) * k) + 4 - z);
          if (x < -40 || y < -30 || x > W + 40 || y > H + 50) return;
          spr("vanka", f, x, y - 16);
        }
        // …his head sweeps over that side: a crescent of air, thicker the further he leans, and where it struck somebody stars fly
        static void vankaSlapFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, R = f.r * PPU, x = X(f.x), y = Y(f.y) + 2, a0 = Atan2(f.uy, f.ux), w = 2 + Round(4 * f.a), half = f.all ? PI : 1.36, n = Round(R * half * 1.1), al = 0.85 * (1 - k);
          string c0 = $"rgba(255,255,255,{al.toFixed(3)})", c1 = $"rgba(255,{(f.a > 0.7 ? 150 : 222)},{(f.a > 0.7 ? 96 : 140)},{(al * 0.7).toFixed(3)})";
          for (int i = 0; i <= n; i++) {
            double u = i / n * 2 - 1, an = a0 + u * half, th = f.all ? w * 0.6 : w * (1 - u * u), r = R * (0.82 + 0.18 * k);
            if (th < 0.6) continue;
            for (int j = 0; j < th; j++) { l.fillStyle = j < th * 0.4 ? c0 : c1; l.fillRect(Round(x + Cos(an) * (r - j * 1.4)), Round(y + Sin(an) * (r - j * 1.4)), 2, 2); }
          }
          if (f.n > 0) for (int i = 0; i < 4 + 2 * Min(4, f.n); i++) {
            double an = f.all ? hash(i, f.seed) * 6.283 : a0 + (hash(i, f.seed) * 2 - 1) * 1.1, r = R * (0.5 + 0.75 * Sqrt(k) * (0.6 + 0.4 * hash(i, f.seed + 5))), px = Round(x + Cos(an) * r), py = Round(y + Sin(an) * r - 14 * k * (1 - k) * 4);
            l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 236 : 180)},{(i % 2 != 0 ? 150 : 80)},{(1 - k).toFixed(3)})"; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
          }
        }
        static void vankaPushFx(Fx f, Func<double, double> X, Func<double, double> Y) {   // a shove: three strokes at his side
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) - 6;
          l.fillStyle = $"rgba(255,250,232,{(0.9 * (1 - k)).toFixed(3)})";
          for (int o = -1; o <= 1; o++) { double px = x - f.ux * (3 + 9 * k) - f.uy * o * (4 + 3 * k), py = y - f.uy * (3 + 9 * k) + f.ux * o * (4 + 3 * k); l.fillRect(Round(px), Round(py), 2, 2); l.fillRect(Round(px - f.ux * 3), Round(py - f.uy * 3), 1, 1); }
        }
        static void vankaThumpFx(Fx f, Func<double, double> X, Func<double, double> Y) {   // he comes down: two rings run out, bits of turf fly
          double k = f.t / f.life, q = 1 - (1 - k) * (1 - k), R = f.r * PPU, x = X(f.x), y = Y(f.y) + 3;
          for (int j = 0; j < 2; j++) {
            double d = j == 0 ? 0 : 0.22, r = R * (q - d) / (1 - d); if (r <= 2) continue;
            double n = Round(r * 3.2); l.fillStyle = $"rgba({(j == 0 ? "255,236,170" : "255,130,88")},{(0.9 * (1 - k)).toFixed(3)})";
            for (int i = 0; i < n; i++) { double an = i / n * PI * 2; l.fillRect(Round(x + Cos(an) * r), Round(y + Sin(an) * r), 2, 2); }
          }
          for (int i = 0; i < 18; i++) {
            double an = i / 18.0 * PI * 2 + f.seed, r = R * q * (0.45 + 0.5 * hash(i, f.seed)), h = 60 * k * (1 - k) * (0.4 + 0.6 * hash(i, f.seed + 3));
            l.fillStyle = $"rgba({(i % 3 != 0 ? "214,190,146" : "255,248,224")},{(1 - k).toFixed(3)})"; l.fillRect(Round(x + Cos(an) * r) - 1, Round(y + Sin(an) * r - h), i % 2 != 0 ? 2 : 3, 2);
          }
        }
    }
}
