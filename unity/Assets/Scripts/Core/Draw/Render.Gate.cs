// render.js: Ворота заставы (C324): gateUp, gateBars, gateGround, drawGate, gateAir, gateTall, its light, its effects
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
        // where things are in the wall's picture, px (sprites.js: GATE), and its stones' colours (GATEST)
        const int GATE_CX = 103, GATE_WALL = 98, GATE_OPEN = 25, GATE_TOWER = 41;
        static readonly string[] GATEST = { "#211c29", "#453f4b", "#6e6770", "#9a9190", "#c4b9a8", "#e6dcc2" };
        static double gateSee = 0;   // how far the fort's wall is seen through, the hero behind it (0..1, eased)
        // Ворота заставы: how much of the wall stands out of the ground (0..1), how far up the portcullis is
        static double gateUp(Gate k)
        {
          var C = CONFIG.gate;
          if (k.st == "up") { double q = Min(1, k.stT / C.rise); return 1 - (1 - q) * (1 - q); }
          if (k.st == "fall") { double q = Max(0, Min(1, (k.stT - C.fall * 0.35) / (C.fall * 0.6))); return 1 - q * q; }
          return 1;
        }
        static double gateBars(Gate k)
        {
          var C = CONFIG.gate;
          if (k.gs == "drop") { double q = Min(1, k.gt / C.drop); return 1 - q * q; }
          if (k.gs == "lift") { double n = Min(1, k.gt / C.lift) * 5, i = Floor(n); return (i + Min(1, (n - i) * 2.2)) / 5; }   // by jerks, a turn of the winch each
          return k.gs == "shut" ? 0 : 1;
        }
        // on the ground: the wall's shade, the dark of the gateway; the way through it while it is open, and what lies under the bars once they shake
        static void gateGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.gate; var C = CONFIG.gate; double q = gateUp(k), cx = Round(X(k.x)), @base = Round(Y(k.y + C.deep)), back = Round(Y(k.y - C.deep));
          if (cx < -130 || cx > W + 130 || @base < -40 || @base > H + 110 || q <= 0) return;
          l.fillStyle = "rgba(14,8,24,0.32)";
          l.fillRect(cx - GATE_WALL, @base - 2, GATE_WALL - GATE_OPEN, Round(7 * q)); l.fillRect(cx + GATE_OPEN, @base - 2, GATE_WALL - GATE_OPEN + 3, Round(7 * q));
          l.fillRect(cx - GATE_OPEN, back, GATE_OPEN * 2, Round((@base - back) * q)); l.fillRect(cx - GATE_OPEN, back, GATE_OPEN * 2, Round((@base - back) * 0.4 * q));
          if (k.st != "stand" || s.over) return;
          if (k.gs == "open") {   // arrowheads marching through, from his side
            double w = -k.side;
            for (int j = 0; j < 5; j++) {
              double u = (j + (s.t * 1.6) % 1) / 5, y = Round(Y(k.y - w * 36 + w * 72 * u)), a = Min(1, Min(u * 5, (1 - u) * 5)) * (0.75 + 0.25 * Sin(s.t * 5));
              for (int o = 1; o >= 0; o--) {
                l.globalAlpha = a * (o != 0 ? 0.6 : 1); l.fillStyle = o != 0 ? "#2a1608" : k.runs != 0 ? "#ffd27a" : "#ffe9a0";
                for (int i = 0; i < 7; i++) for (int e = -1; e <= 1; e += 2) l.fillRect(cx + e * i * 2 - 1, y - w * i + o, 2, 3);
              }
            }
          } else if (k.gs == "arm" || k.gs == "drop") {   // whoever is in here will be under it
            double x = Round(C.open * PPU), y0 = Round(Y(k.y - C.reach)), y1 = Round(Y(k.y + C.reach)), on = Floor(s.t * 10) % 2;
            l.globalAlpha = 0.16 + 0.1 * on; l.fillStyle = "#ffb03a"; l.fillRect(cx - x, y0, x * 2, y1 - y0);
            l.globalAlpha = 0.7 + 0.3 * on; l.fillStyle = "#ffe9a0";
            for (int ey = 0; ey <= 1; ey++) for (int ex = -1; ex <= 1; ex += 2) {
              double px = cx + ex * x, py = ey != 0 ? y1 : y0;
              l.fillRect(ex < 0 ? px : px - 9, py - (ey != 0 ? 2 : 0), 9, 2); l.fillRect(ex < 0 ? px : px - 2, ey != 0 ? py - 7 : py, 2, 7);
            }
          }
          l.globalAlpha = 1;
        }
        static void drawGate(Game s, Gate k, Func<double, double> X, Func<double, double> Y, double fdt)
        {
          var C = CONFIG.gate; var h = s.hero; double q = gateUp(k), sx = Round(X(k.x)), @base = Round(Y(k.y + C.deep)), ax = Abs(h.x - k.x), dy = h.y + CONFIG.bog.foot - k.y;
          gateSee += ((dy < 2 && dy > (ax < C.open + 12 ? -40 : -26) && ax < C.half + 6 && !(ax < C.open - 4 && dy > -14) ? 1 : 0) - gateSee) * Min(1, fdt * 8);
          if (sx < -130 || sx > W + 130 || @base < -10 || @base > H + 110 || q <= 0) return;
          double shake = k.st != "stand" ? Round(Sin(s.t * 47) * 1.4) : k.jolt < 0.22 ? Round(Sin(s.t * 70)) : 0, x0 = sx + shake - GATE_CX, vis = Round(76 * q), sink = 76 - vis, see = 1 - 0.45 * gateSee;
          // the garrison's chest up on the tower, the portcullis in its slot, and the wall over them
          l.globalAlpha = see;
          if (!k.rich && q >= 1) spr("chest", 0, sx + shake, @base - 71, false, false, see);
          var im = SP["grate"][0]; double tip = @base - 6 - Round(gateBars(k) * 26), jig = k.gs == "arm" ? Round(Sin(s.t * 60)) : 0, cut = Max(0, @base - 54 - (tip - im.h)), rows = Min(im.h, im.h - (tip + sink - @base)) - cut;
          l.globalAlpha = see;
          if (rows > 0) l.drawImage(im.n, 0, cut, im.w, rows, sx + shake + jig - Round(im.w / 2.0), tip - im.h + sink + cut, im.w, rows);
          var wall = SP["gatewall"][k.st == "fall" || (k.st == "stand" && k.stT > C.life - 5) ? 1 : 0];
          l.drawImage(wall.n, 0, 0, wall.w, vis, x0, @base - vis, wall.w, vis);
          if (q >= 1) for (int e = -1; e <= 1; e += 2) spr("gatefire", (Floor(s.t * 9) + (e > 0 ? 2 : 0)) % 4, sx + shake + e * 36, @base - 80, e > 0, false, see);
          l.globalAlpha = 1;
          if (k.gs == "arm") for (int i = 0; i < 6; i++) { double u = (s.t * 2.3 + i * 0.37) % 1; l.globalAlpha = 0.8 * (1 - u); l.fillStyle = i % 2 != 0 ? "#c4b9a8" : "#8a8088"; l.fillRect(sx - 22 + i * 9 - (i % 2) * 3, Round(@base - 34 + u * 26), 2, 2); }   // grit out of the slot
          if (k.st != "stand") for (int i = 0; i < 14; i++) {   // the dust it comes up in, or goes down in
            double u = (s.t * 1.5 + i * 0.618) % 1, x = sx - GATE_WALL + (i + 0.5) / 14 * GATE_WALL * 2;
            l.globalAlpha = 0.6 * (1 - u) * Min(1, (1 - q) * 6 + 0.25); pxEllipse(l, Round(x + Sin(i * 7) * 6), Round(@base + 2 - u * 16), Round(5 + u * 6), Round(3 + u * 4), i % 2 != 0 ? "#a89a8c" : "#8a7e78");
          }
          if (k.st == "fall") for (int i = 0; i < 18; i++) {   // and its stones
            double t0 = 0.1 + 0.4 * hash(i, 3), u = (k.stT - t0) / 0.45; if (u < 0 || u > 1) continue;
            double x = sx + (hash(i, 7) - 0.5) * 2 * GATE_WALL, d = hash(i, 9) < 0.5 ? -1 : 1, y = @base - 30 - 20 * hash(i, 11) + (34 + 20 * hash(i, 11)) * u * u, z = 2 + Floor(hash(i, 13) * 3);
            l.globalAlpha = 1; l.fillStyle = GATEST[1]; l.fillRect(Round(x + d * u * 16) - 1, Round(y) - 1, z + 2, z + 2); l.fillStyle = GATEST[3 + i % 2]; l.fillRect(Round(x + d * u * 16), Round(y), z, z);
          }
          l.globalAlpha = 1;
        }
        // in the air: the glow of its torches, the chest on its way down
        static void gateAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.gate; var C = CONFIG.gate; double x = Round(X(k.x)), @base = Round(Y(k.y + C.deep));
          if (gateUp(k) >= 1) { l.globalCompositeOperation = "lighter"; for (int e = -1; e <= 1; e += 2) glow(x + e * 36, @base - 84, 17, "rgba(255,150,60,A)", (0.34 + 0.06 * Sin(s.t * 11 + e)) * (1 - 0.45 * gateSee)); l.globalCompositeOperation = "source-over"; }
          if (k.prize == null) return;
          double u = Min(1, k.prize.t / C.show), gx = X(k.x + (k.prize.x - k.x) * u), g = Y(k.prize.y + CONFIG.bog.foot), y = @base - 71 + (g - 6 - @base + 71) * u * u - Sin(u * PI) * 22;
          shadow(gx, g, Round(8 + 6 * u)); spr("chest", 0, gx, y);
        }
        static bool gateTall(double x, double y, double sx, double sy) => Abs(x - sx) < GATE_WALL + 6 && y > sy - 2 && y < sy + (Abs(x - sx) < GATE_TOWER ? 66 : 36);   // the hero behind it
        static void gateLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {   // the torches on its tower
          var k = s.gate; double q = gateUp(k), x = X(k.x), y = Y(k.y + CONFIG.gate.deep);
          light(x, y - 24, 62 * q, 0.5 * q); if (q >= 1) for (int e = -1; e <= 1; e += 2) light(x + e * 36, y - 74, 54, 0.8);
        }
        static void gateSlamFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // the bars strike home: a flash along the ground, dust rolling out both ways, sparks if it caught somebody
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), e = 1 - (1 - k) * (1 - k), w = CONFIG.gate.open * PPU;
          if (k < 0.2) { l.globalAlpha = 1 - k * 4; l.fillStyle = "#fff6d8"; l.fillRect(Round(cx - w), Round(cy - 1), Round(w * 2), 3); }
          for (int i = 0; i < 16; i++) { double d = i % 2 != 0 ? 1 : -1, u = 0.4 + 0.6 * hash(i, 21); l.globalAlpha = 0.6 * (1 - k); pxEllipse(l, Round(cx + (i / 15.0 - 0.5) * 2 * w * (1 + 0.25 * e)), Round(cy + d * (5 + 20 * e * u)), Round(3 + 5 * e * u), Round(2 + 3 * e * u), i % 3 != 0 ? "#b0a294" : "#8a7e78"); }
          if (f.n > 0) for (int i = 0; i < 6 + Min(10, f.n * 2); i++) { double a = hash(i, 31) * PI * 2, v = 10 + 26 * hash(i, 33); l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#ffe08a" : "#ffffff"; l.fillRect(Round(cx + Cos(a) * v * e * 1.3), Round(cy - 8 + Sin(a) * v * e - Sin(k * PI) * 8), 2, 2); }
          l.globalAlpha = 1;
        }
        static void gateChipFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // a shot broken on its stones
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
          for (int i = 0; i < 5; i++) { double a = f.a + (i - 2) * 0.5, v = 5 + 9 * hash(i, 41); l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#fff0c0" : "#c4b9a8"; l.fillRect(Round(cx + Cos(a) * v * k), Round(cy + Sin(a) * v * k + 9 * k * k), 2, 2); }
          l.globalAlpha = 1;
        }
    }
}
