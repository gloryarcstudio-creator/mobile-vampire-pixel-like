// render.js: Избушка на курьих ножках (C315): hutPose, hutFoot, hutGround, hutLeg, drawHut, hutAir, its pies, its effects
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
        // Избушка на курьих ножках. How high its floor hangs over the ground (px), how far it leans; where each foot is on the screen:
        // planted, in the air on its way, or swung out to rake the crowd (the feet's two lines drawn closer than they are)
        const double HUT_UP = 30, HUT_LOW = 3, HUT_BONE = 19, HUT_SWING = 0.34, HUT_PLANT = 0.25;
        struct HutPose { public double z, dx, q, kick, sat; public bool walk; }
        static double hutTurn(double a) => ((Round(a / (PI / 12)) % 24) + 24) % 24;
        static HutPose hutPose(Game s, Hut k)
        {
          var C = CONFIG.hut; bool walk = k.st == "come" || k.st == "go"; double q = walk ? Min(1, k.stepT / C.step) : 0;
          if (walk) return new HutPose { z = HUT_UP - 1 + 4 * Sin(q * PI), dx = (k.leg != 0 ? -1 : 1) * 2 * Sin(q * PI) * Abs(k.uy), walk = true, q = q, kick = -1 };
          if (k.st == "down") { double d = Min(1, k.stT / C.down); return new HutPose { z = d < 0.35 ? HUT_UP + 7 * Sin(d / 0.35 * PI / 2) : HUT_UP + 7 - (HUT_UP + 7 - HUT_LOW) * Pow((d - 0.35) / 0.65, 2), dx = 0, q = Min(1, k.stT / HUT_PLANT), kick = -1 }; }
          if (k.st == "sit") return new HutPose { z = HUT_LOW + (k.stT < 0.35 ? 4 * Abs(Sin(k.stT / 0.35 * PI)) * (1 - k.stT / 0.35) : 0), dx = 0, q = 1, sat = 1, kick = -1 };
          if (k.st == "up") { double d = k.stT / C.up; return new HutPose { z = HUT_LOW + (HUT_UP - HUT_LOW) * Pow(Min(1, d), 0.7), dx = d < 0.7 ? Sin(d * 40) * 1.2 : 0, q = 1, sat = 1 - Min(1, d * 1.6), kick = -1 }; }
          double kick = k.kickT > 0 ? 1 - k.kickT / HUT_SWING : -1;
          return new HutPose { z = HUT_UP + Sin(s.t * 2.6) * 1.2 + (kick >= 0 ? 4 * Sin(kick * PI) : 0), dx = kick >= 0 ? (k.leg != 0 ? -2 : 2) * Sin(kick * PI) * -Sin(k.a) : 0, q = kick >= 0 ? kick : Min(1, k.stT / HUT_PLANT), kick = kick };
        }
        static (double x, double y, double up) hutFoot(Hut k, int i, HutPose P, Func<double, double> X, Func<double, double> Y)
        {   // on the ground, and how far off it
          var C = CONFIG.hut; int sd = i != 0 ? 1 : -1; var f = k.feet[i]; double cx = Cos(k.a), cy = Sin(k.a);
          if (P.walk) {
            double la = k.ux * sd * C.side * PPU * 0.5;
            if (k.leg != i) return (X(f.x), Y(f.y) - la, 0);
            double e = P.q * P.q * (3 - 2 * P.q); return (X(f.x + (f.tx - f.x) * e), Y(f.y + (f.ty - f.y) * e) - la, 12 * Sin(P.q * PI));
          }
          double q = P.q, lat = cx * sd * C.side * PPU * 0.5, x = X(f.ox + (f.x - f.ox) * q), y = Y(f.oy + (f.y - f.oy) * q) - lat;
          double rx = x, ry = y, up = 5 * Sin(q * PI);
          if (P.kick >= 0 && k.leg == i) { double w = Sin(P.kick * PI); rx = x - cy * sd * 20 * w; ry = y + cx * sd * 12 * w; up = 9 * w; }
          if (P.sat != 0) { rx += (-cy * sd * 9 + cx * 5) * P.sat; ry += (cx * sd * 5 + cy * 4) * P.sat; }
          return (rx, ry, up);
        }
        static void pxBone(double x0, double y0, double x1, double y1, int w, string col)
        {
          double n = Max(1, Ceil(Max(Abs(x1 - x0), Abs(y1 - y0)))); int o = w >> 1;
          l.fillStyle = col;
          for (int i = 0; i <= n; i++) l.fillRect(Round(x0 + (x1 - x0) * i / n) - o, Round(y0 + (y1 - y0) * i / n) - o, w, w);
        }
        // its shadow, a warm patch before the door and a gold trail from the hero round to it, brighter the nearer he is to getting there
        static void hutGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.hut; var C = CONFIG.hut; var h = s.hero; var P = hutPose(s, k); double cx = X(k.x), cy = Y(k.y), thin = 1 - P.z / 60;
          pxEllipse(l, Round(cx), Round(cy + 2), Round(27 * thin + 3), Round(13 * thin + 2), "rgba(14,8,24,0.36)");
          for (int i = 0; i < 2; i++) { var f = hutFoot(k, i, P, X, Y); pxEllipse(l, Round(f.x), Round(f.y + 1), Round(7 - f.up * 0.2), 3, "rgba(14,8,24,0.32)"); }
          if (k.st != "stand" || k.stT < 0.4 || s.over) return;
          bool late = k.stT > C.stand - 6 && Floor(s.t * 6) % 2 == 0;
          double at = Atan2(h.y + CONFIG.bog.foot - k.y, h.x - k.x), d = angDiff(at, k.a), R = (C.r + 15) * PPU, on = Min(1, (k.stT - 0.4) / 0.3) * (late ? 0.35 : 1), close = Max(0, 1 - (Abs(d) - C.face) / (PI - C.face));
          double r0 = C.r * PPU - 4, r1 = C.near * PPU * 0.86;
          l.globalCompositeOperation = "lighter";
          for (int j = 0; j < 4; j++) {   // the patch before the door, in four steps
            double a = r0 + (r1 - r0) * j / 4, b = r0 + (r1 - r0) * (j + 1) / 4;
            l.globalAlpha = on * (0.4 - j * 0.08) * (0.85 + 0.15 * Sin(s.t * 5 - j)); l.fillStyle = "#ffb83a"; l.beginPath(); l.arc(cx, cy, b, k.a - C.face, k.a + C.face); l.arc(cx, cy, a, k.a + C.face, k.a - C.face, true); l.closePath(); l.fill();
          }
          l.globalCompositeOperation = "source-over"; l.globalAlpha = on * 0.95; l.fillStyle = "#ffe9a0";
          for (int e = -1; e <= 1; e += 2) for (int j = 0; j <= 7; j++) { double r = r0 + (r1 - r0) * j / 7, b = k.a + e * C.face; l.fillRect(Round(cx + Cos(b) * r), Round(cy + Sin(b) * r), 2, 1); }
          if (Abs(d) <= C.face) return;
          double side = d > 0 ? 1 : -1, left = Abs(d) - C.face, n = Floor(left * R / 15);   // d: from the hero round to the door
          for (int j = 0; j < n; j++) {   // arrowheads marching to it
            double u = (j + (s.t * 2.2) % 1) * 15 / R; if (u > left || u < 0.12) continue;
            double b = at - side * u, x = Round(cx + Cos(b) * R), y = Round(cy + Sin(b) * R), tx = Sin(b) * side, ty = -Cos(b) * side;
            for (int o = 1; o >= 0; o--) {
              l.globalAlpha = on * (0.6 + 0.4 * close) * (o != 0 ? 0.55 : 1) * Min(1, (left - u) * 5); l.fillStyle = o != 0 ? "#3a1c08" : close > 0.55 ? "#fff2b0" : "#ffc24a";
              for (int e = -1; e <= 1; e += 2) for (int i = e < 0 ? 0 : 1; i < 4; i++) l.fillRect(Round(x - tx * 1.7 * i - ty * 1.7 * i * e) + o - 1, Round(y - ty * 1.7 * i + tx * 1.7 * i * e) + o - 1, 2, 2);
            }
          }
          l.globalAlpha = 1;
        }
        // the legs: down to the hock and on to the claws, in feather breeches
        static readonly (int r, string c)[] HUT_DOWN = { (5, "#2a120c"), (4, "#c8a888"), (3, "#f4e2c4") };
        static void hutLeg(Hut k, int i, HutPose P, Func<double, double> X, Func<double, double> Y, double ox, double oy)
        {
          int sd = i != 0 ? 1 : -1; var f = hutFoot(k, i, P, X, Y); double ca = Cos(k.a), sa = Sin(k.a), hx = ox - sa * sd * 9, hy = oy + ca * sd * 9 * 0.54 + 1, fx = f.x, fy = f.y - f.up;
          double dx = fx - hx, dy = fy - hy, d = Or(Hypot(dx, dy), 1), b = Sqrt(Max(0, HUT_BONE * HUT_BONE - d * d / 4)), wx = -ca * 0.8 - sa * sd * 0.5, wy = -sa * 0.45 + ca * sd * 0.2, bl = Or(Hypot(wx, wy), 1);
          double kx = hx + dx / 2 + wx / bl * b, ky = hy + dy / 2 + wy / bl * b * 0.8 - (P.sat != 0 ? 5 * P.sat : 0);
          (double x, double y) toe(double r, double L) => (fx + Cos(k.a + r) * L, fy + Sin(k.a + r) * L * 0.6 + 2); var toes = new[] { toe(-0.6, 9), toe(0, 10), toe(0.6, 9), toe(PI, 5) };
          for (int w = 5; w >= 3; w -= 2) { string c = w == 5 ? "#2a120c" : "#d8862a"; foreach (var (x, y) in toes) pxBone(fx, fy, x, y, w == 5 ? 4 : 2, c); pxBone(kx, ky, fx, fy, w, c); }
          l.fillStyle = "#fff2c8"; for (int j = 0; j < 3; j++) l.fillRect(Round(toes[j].x) - 1, Round(toes[j].y) - 1, 2, 1);   // claws
          pxBone(kx - 1, ky, fx - 1, fy, 1, "#ffd05a");
          for (int j = 1; j < 4; j++) { l.fillStyle = "#a85a1a"; l.fillRect(Round(kx + (fx - kx) * j / 4) - 1, Round(ky + (fy - ky) * j / 4), 3, 1); }
          foreach (var (r, c) in HUT_DOWN) for (int j = 0; j <= 4; j++) { double q = j / 4.0; pxEllipse(l, Round(hx + (kx - hx) * q) - (r == 3 ? 1 : 0), Round(hy + (ky - hy) * q) - (r == 3 ? 1 : 0), Max(1, r + 1 - q * 2.4), Max(1, r + 1 - q * 2.4), c); }
          l.fillStyle = "#ffffff"; for (int j = 0; j < 3; j++) l.fillRect(Round(hx + (kx - hx) * j / 3) - 3 + j, Round(hy + (ky - hy) * j / 3) + (j % 2), 2, 1);
        }
        static void drawHut(Game s, Hut k, Func<double, double> X, Func<double, double> Y)
        {
          double sx = Round(X(k.x)), sy = Round(Y(k.y));
          if (sx < -90 || sy < -60 || sx > W + 90 || sy > H + 120) return;
          var P = hutPose(s, k); double ox = sx + Round(P.dx), oy = sy - Round(P.z); bool open = k.st == "sit" && k.stT > 0.18; int back = Cos(k.a) > 0 ? 0 : 1;
          hutLeg(k, back, P, X, Y, ox, oy); hutLeg(k, 1 - back, P, X, Y, ox, oy);
          spr("hut", hutTurn(k.a) + (open ? 24 : 0), ox, oy - 16, false, false);
          if (open && Sin(k.a) > -0.3) { l.globalCompositeOperation = "lighter"; glow(ox + Cos(k.a) * 20, oy - 4 + Sin(k.a) * 10, 26, "rgba(255,170,70,A)", 0.4 + 0.1 * Sin(s.t * 8)); l.globalCompositeOperation = "source-over"; }
        }
        // in the air about it: smoke out of the chimney, puffs with every hop; its pies on their way
        static void hutAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.hut; var C = CONFIG.hut; var P = hutPose(s, k); int hot = k.st == "sit" ? 1 : 0; double n = 5 + hot * 4, ca = Cos(k.a), sa = Sin(k.a), tx = X(k.x) + P.dx - sa * 9 - ca * 6, ty = Y(k.y) - P.z + (ca * 9 - sa * 6) * 0.54 - 41;
          for (int i = 0; i < n; i++) {
            double q = (s.t * (0.55 + hot * 0.25) + i / n) % 1, z = 1.5 + q * (3.5 + hot * 1.5), wx = k.st == "come" || k.st == "go" ? -k.ux * 16 * q : 0;
            l.globalAlpha = (0.55 + hot * 0.15) * (1 - q) * Min(1, q * 6); pxEllipse(l, Round(tx + wx + Sin(q * 5 + i * 2 + k.seed * 6) * 3 * q + q * 5), Round(ty - q * 24), Round(z), Round(z * 0.9), i % 2 != 0 ? "#d8ccd4" : "#a89aa8");
          }
          l.globalAlpha = 1;
          for (int i = 0; i < k.air.Count; i++) {
            var p = k.air[i]; double q = Min(1, p.t / C.fly), x = X(p.x0 + (p.x - p.x0) * q), g = Y(p.y0 + (p.y - p.y0) * q), up = Sin(q * PI) * 30;
            shadow(x, g + 8, 7);
            for (int j = 1; j < 4; j++) { double u = Max(0, q - j * 0.07); l.globalAlpha = 0.5 - j * 0.12; pxEllipse(l, Round(X(p.x0 + (p.x - p.x0) * u)), Round(Y(p.y0 + (p.y - p.y0) * u) - Sin(u * PI) * 30), 4 - j, 3 - j * 0.5, "#fff0d0"); }
            l.globalAlpha = 1; spr("pie", 0, x, g - up + Round(Sin(p.t * 30 + i)), i % 2 == 0);
          }
        }
        static bool hutTall(Hut k, double x, double y, double sx, double sy) => Abs(x - sx) < 24 && y > sy + 4 && y < sy + (k.st == "sit" ? 62 : 82);   // the hero behind it
        static void drawPie(Game s, Pickup p, double px, double py)
        {   // a pie on the grass: hot from the oven, steaming
          glow(px, py, 15, "rgba(255,190,90,A)", 0.4 + Sin(s.t * 5 + p.x) * 0.12);
          l.fillStyle = "#ffffff"; for (int i = 0; i < 3; i++) { double q = (s.t * 0.9 + i / 3.0 + p.y * 0.1) % 1; l.globalAlpha = 0.8 * (1 - q); l.fillRect(Round(px - 3 + i * 3 + Sin(q * 6 + i) * 1.4), Round(py - 6 - q * 9), 1, 2); }
          l.globalAlpha = 1; shadow(px, py + 6, 8); spr("pie", 0, px, py + Round(Abs(Sin(s.t * 3 + p.x)) * -2));
        }
        static void hutLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {   // its windows and its oven
          var k = s.hut; var P = hutPose(s, k); double ca = Cos(k.a), sa = Sin(k.a), x = X(k.x), y = Y(k.y) - P.z;
          light(x, y - 14, 40, 0.55); light(x + ca * 20, y - 6 + sa * 11, k.st == "sit" ? 58 : 26, k.st == "sit" ? 0.95 : 0.7); foreach (var p in k.air) light(X(p.x), Y(p.y), 12, 0.5);
        }
        static void hutStepFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // its foot comes down: a ring, clods and dust
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = CONFIG.hut.foot * PPU * (1 - (1 - k) * (1 - k));
          l.globalAlpha = 0.8 * (1 - k); l.strokeStyle = "#ffe2a8"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * 0.6, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2 + f.x, v = 0.6 + 0.4 * hash(i, 5); l.globalAlpha = 0.85 * (1 - k); pxEllipse(l, Round(cx + Cos(a) * R * v), Round(cy + Sin(a) * R * 0.6 * v - Sin(k * PI) * 7 * v), i % 3 != 0 ? 2 : 1, i % 3 != 0 ? 2 : 1, i % 2 != 0 ? "#c8a878" : "#7a5a3c"); }
          l.globalAlpha = 1;
        }
        static readonly (int w, string c, double o)[] HUT_RAKE = { (6, "#4a1c0c", 0.5), (4, "#ffc25a", 1), (2, "#ffffff", 1) };
        static void hutKickFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // …it rakes round itself with its claws: two sets of three strokes flying round (behind the hut out of sight), clods off them
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), R = CONFIG.hut.kick * PPU, sp = Min(1, k * 1.9), al = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
          for (int e = 0; e < 2; e++) for (int j = 0; j < 3; j++) {
            double r = R * (0.62 + j * 0.17), a1 = f.a + e * PI + sp * 2.7 - j * 0.12, len = (1.5 - j * 0.2) * Min(1, k * 4) * (1 - k * 0.5), n = Ceil(r * len / 1.5);
            foreach (var (w, c, o) in HUT_RAKE) { l.fillStyle = c; for (int i = 0; i <= n; i++) { double q = i / n, b = a1 - len * q, x = Round(cx + Cos(b) * r), y = Round(cy + Sin(b) * r); int z = (int)Max(1, Round(w * (1 - q))); if (y < cy - 6 && Abs(x - cx) < 32) continue; l.globalAlpha = al * o * (1 - q * 0.8); l.fillRect(x - (z >> 1), y - (z >> 1), z, z); } }
          }
          for (int i = 0; i < 12; i++) { double a = f.a + i * 2.4, u = R * (0.5 + 0.7 * k) * (0.7 + 0.3 * hash(i, 3)); l.globalAlpha = al * 0.9; l.fillStyle = i % 2 != 0 ? "#6a4a2c" : "#5c9a46"; l.fillRect(Round(cx + Cos(a) * u), Round(cy + Sin(a) * u - Sin(k * PI) * 14 * hash(i, 9)), 2, 2); }
          l.globalAlpha = 1;
        }
        static void hutSitFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {   // …it sits down with a thump: rings, dust, shingles jumping
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
          for (int j = 0; j < 3; j++) { double q = Min(1, k * 1.5 - j * 0.16); if (q <= 0 || q >= 1) continue; double r = f.r * PPU * (1 - Pow(1 - q, 2)); l.globalAlpha = 0.95 * (1 - q); l.strokeStyle = j % 2 != 0 ? "#fff2c8" : "#ffb84a"; l.lineWidth = j != 0 ? 1 : 3; l.beginPath(); l.ellipse(cx, cy, r, r, 0, 0, PI * 2); l.stroke(); }
          for (int i = 0; i < 26; i++) { double a = i / 26.0 * PI * 2, u = 26 + 52 * (1 - Pow(1 - k, 2)) * (0.6 + 0.4 * hash(i, 4)); l.globalAlpha = 0.75 * (1 - k); pxEllipse(l, Round(cx + Cos(a) * u), Round(cy + Sin(a) * u * 0.62 - k * 5), Round(5 * (1 - k * 0.6)), Round(4 * (1 - k * 0.6)), i % 2 != 0 ? "#d8c0a0" : "#a08468"); }
          for (int i = 0; i < 8; i++) { double v = 20 + 26 * hash(i, 7), a = -PI / 2 + (i / 7.0 - 0.5) * 2.2, t = f.t; l.globalAlpha = Min(1, 2.4 * (1 - k)); l.fillStyle = i % 2 != 0 ? "#dc7c48" : "#8a3330"; l.fillRect(Round(cx + Cos(a) * v * t * 2), Round(cy - 36 + Sin(a) * v * t * 2 + 120 * t * t), 3, 2); }
          l.globalAlpha = 1;
        }
    }
}
