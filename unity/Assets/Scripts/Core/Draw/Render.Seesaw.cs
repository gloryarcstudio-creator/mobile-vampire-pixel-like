// render.js: Подкидная доска (C342): sawTilt, sawDrop, sawLift, sawFoeLift, sawTumble, sawGround, drawSaw, sawAirDraw, sawFx, its lights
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
        // `SAW_MID` render pixels its middle lies over the rye, `SAW_PEAK` how high it throws. Its tilt: 1 with the right end up, −1 with the left; slammed,
        // it swings over in `SAW_SWING` s and shivers after
        const double SAW_MID = 14, SAW_PEAK = 116, SAW_SWING = 0.12;
        static double sawTilt(Seesaw k)
        {
          double to = -k.side, q = k.flips != 0 ? k.sl / SAW_SWING : 9;
          if (q < 1) return to * (2 * q * q - 1);
          double late = k.flips != 0 ? k.sl - SAW_SWING : k.t - CONFIG.seesaw.rise;
          return late < 0 ? to : to * (1 - Abs(Sin(late * 22)) * 0.2 * Exp(-late * 7));
        }
        static double sawDrop(Seesaw k) { double q = Min(1, k.t / CONFIG.seesaw.rise); return Round((1 - q * q) * 150); }   // still on its way down from the sky
        static double sawLift(Seesaw k, double dx)   // how high the plank is `dx` from its middle
        {
          double flat = k.st == "gone" ? Max(0, 1 - k.stT / 0.16) : 1;
          return SAW_MID * flat * (1 + sawTilt(k) * Max(-1, Min(1, dx / CONFIG.seesaw.half))) + sawDrop(k);
        }
        static double sawFoeLift(Game s, Foe a)   // a foe on it, or flying off it
        {
          if (a.sawFly != null) { var H = a.sawFly; double q = Min(1, H.t / H.air); return Round(SAW_MID * 1.4 * (1 - q) + SAW_PEAK * (0.45 + 0.4 * H.pow + 1.5 * (H.air / CONFIG.seesaw.air - 1)) * 4 * q * (1 - q)); }
          if (s.saw == null) return 0;
          return Round(sawLift(s.saw, a.x - s.saw.x) + Abs(Sin(s.t * 6 + a.phase)) * 1.5);
        }
        static void sawTumble(Game s, Foe a, EnemyDef d, double sx, double sy, double szh, bool ice, bool flip)   // head over heels in the air, a little bigger at the top
        {
          var H = a.sawFly; double q = Min(1, H.t / H.air); var fs = SP[d.sprite][0]; var img = ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n; double z = 1 + 0.3 * Sin(PI * q), y = Round(sy - sawFoeLift(s, a));
          if (q < 0.45) {   // the wind of it
            l.fillStyle = "#fff4d0";
            for (int i = -1; i <= 1; i++) { l.globalAlpha = 0.5 * (1 - q / 0.45); l.fillRect(Round(sx + i * 5), y + Round(szh * 0.6) + (i != 0 ? 4 : 0), 1, 12); }
            l.globalAlpha = 1;
          }
          l.save(); l.translate(Round(sx), y); l.rotate(Round(H.spin * q * 8) * PI / 4); l.scale(z, z); l.drawImage(img, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
        }
        static void sawGround(Game s, Func<double, double> X, Func<double, double> Y)   // its shadow, and the bent rye it lies in
        {
          var k = s.saw; var C = CONFIG.seesaw; double cx = X(k.x), cy = Y(k.y), al = k.st == "gone" ? Max(0, 1 - k.stT / C.fade) : 1, far = sawDrop(k) / 150, hw = C.half * PPU * (1 - far * 0.5);
          if (cx < -90 || cx > W + 90 || cy < -60 || cy > H + 60) return;
          l.fillStyle = "rgba(20,8,24," + (0.34 * al * (1 - far * 0.6)).toFixed(3) + ")";
          l.fillRect(Round(cx - hw), Round(cy - 6), Round(hw * 2), 15); l.fillRect(Round(cx - hw + 3), Round(cy - 8), Round(hw * 2 - 6), 19);
          if (k.st == "up" && k.t >= C.rise && k.sl >= C.still && !s.over) {   // where to tread: a ring under the high end, the brighter the more of them sit
            double x = Round(cx - k.side * C.half * PPU), a = k.on != 0 ? 0.55 + 0.35 * Sin(s.t * 8) : 0.3, R = C.step * PPU + (k.on != 0 ? Sin(s.t * 8) * 1.5 : 0);
            l.globalAlpha = a; l.strokeStyle = k.on != 0 ? "#ffe070" : "#e8d8b0"; l.lineWidth = 2; l.setLineDash(new double[] { 5, 4 }); l.lineDashOffset = -s.t * 14; l.beginPath(); l.ellipse(x, Round(cy), R, R * 0.8, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  }); l.globalAlpha = 1;
          }
        }
        static void drawSaw(Game s, Seesaw k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.seesaw; var P = SP["sawPlank"][0]; bool gone = k.st == "gone"; double cx = Round(X(k.x)), cy = Round(Y(k.y)), q = gone ? Min(1, k.stT / C.fade) : 0, al = gone ? Min(1, (1 - q) * 2) : 1, half = P.w / 2.0, up = sawDrop(k);
          if (cx < -80 || cx > W + 80 || cy < -60 - up || cy > H + 80) return;
          bool late = !gone && k.t > C.rise + C.life - 5 && Floor(s.t * 6) % 2 == 0; double split = gone ? Round(9 * Min(1, k.stT / 0.25)) : 0;
          l.globalAlpha = al * (late ? 0.65 : 1);
          if (!gone) spr("sawLog", 0, cx, cy - 6 - up, false, false, late ? 0.65 : 1);
          else for (int m = -1; m <= 1; m += 2) { l.save(); l.beginPath(); l.rect(m < 0 ? cx - 40 : cx + split, cy - 40, 40 - (m < 0 ? split : 0), 70); l.clip(); spr("sawLog", 0, cx + m * split, cy - 6, false, false, al); l.restore(); }
          l.globalAlpha = al * (late ? 0.65 : 1);
          for (int i = 0; i < P.w; i += 2) {
            double dx = (i + 1 - half) / PPU, m = i + 1 < half ? -1 : 1;
            l.drawImage(P.n, i, 0, 2, P.h, Round(cx - half) + i + m * split, cy - 9 - Round(sawLift(k, dx)), 2, P.h);
          }
          l.globalAlpha = 1;
        }
        static void sawAirDraw(Game s, Func<double, double> X, Func<double, double> Y)   // the arrow over its high end; the chest out of the split log
        {
          var k = s.saw; var C = CONFIG.seesaw; double cx = Round(X(k.x)), cy = Round(Y(k.y));
          if (k.st == "up" && k.t >= C.rise && k.sl >= C.still && !s.over) {
            double x = Round(cx - k.side * (C.half - 5) * PPU), n = k.on / C.seats, y = cy - 48 + Round(Sin(s.t * (5 + 4 * n)) * (2 + 3 * n)), a = k.on != 0 ? 1 : 0.55;
            if (k.on != 0) { l.globalCompositeOperation = "lighter"; glow(x, y, 14 + Round(10 * n), "rgba(255,200,70,A)", 0.35 + 0.35 * n); l.globalCompositeOperation = "source-over"; }
            spr("sawArrow", 0, x, y, false, k.on >= C.seats && Floor(s.t * 8) % 2 == 0, a);
          }
          if (k.prize != null) {   // the chest comes up in a shaft of light
            double q = Min(1, k.stT / C.show), e = 1 - (1 - q) * (1 - q), py = Round(cy - 5), top = Round(54 * e);
            l.globalCompositeOperation = "lighter";
            for (int j = 0; j < 3; j++) for (int m = 0; m < top; m += 3) { l.fillStyle = "rgba(255,210,110," + (0.2 * e * (1 - m / 54.0)).toFixed(3) + ")"; l.fillRect(cx - 4 - j * 4, py + 4 - m, 8 + j * 8, 3); }
            glow(cx, py, 22, "rgba(255,210,110,A)", 0.5 * e); l.globalCompositeOperation = "source-over";
            l.save(); l.beginPath(); l.rect(cx - 16, py - 30, 32, 38); l.clip(); spr("chest", 0, cx, py + (1 - e) * 15); l.restore();
          }
        }
        static readonly double[] SAW_STAR = { 1, 0, -1, 0, 0, 1, 0, -1, 0.7, 0.7, -0.7, 0.7, 0.7, -0.7, -0.7, -0.7 };
        static void sawFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double t = f.t / f.life, e = 1 - (1 - t) * (1 - t), cx = X(f.x), cy = Y(f.y);
          if (f.type == "sawslam") {   // dust out from under the end that came down, chips, two short strokes
            l.globalAlpha = 0.6 * (1 - t); l.strokeStyle = "#fff0c8"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 3, 8 + 26 * e, (8 + 26 * e) * 0.5, 0, 0, PI * 2); l.stroke();
            double n = 6 + Min(8, f.n);
            for (int i = 0; i < n; i++) { double a = PI * 2 * (i + hash(i, f.seed)) / n, d = (10 + 22 * hash(i + 9, f.seed)) * e, z = 2 + Round(3 * (1 - t)); l.globalAlpha = 0.75 * (1 - t); l.fillStyle = i % 3 != 0 ? "#d8b878" : "#a8804a"; l.fillRect(Round(cx + Cos(a) * d - z / 2), Round(cy + 3 + Sin(a) * d * 0.5 - 14 * Sin(PI * t) * hash(i + 3, f.seed)), z, z); }
            for (int i = 0; i < f.n * 2; i++) {   // straws off the other end, after those who flew
              double x = cx + f.dir * CONFIG.seesaw.half * 2 * PPU + (hash(i + 30, f.seed) - 0.5) * 40, v = 70 + 90 * hash(i + 40, f.seed), y = cy - v * t + 60 * t * t;
              l.globalAlpha = 1 - t; l.fillStyle = i % 2 != 0 ? "#ffe090" : "#e0a848"; l.fillRect(Round(x), Round(y), 1, 4);
            }
          } else if (f.type == "sawland") {   // clods and straw where one comes down; a white star if on somebody
            double R = CONFIG.seesaw.land * PPU;
            l.globalAlpha = 0.5 * (1 - t); pxEllipse(l, Round(cx), Round(cy), Round(R * (0.4 + 0.6 * e)), Round(R * 0.6 * (0.4 + 0.6 * e)), "#c8a468");
            l.globalAlpha = 0.9 * (1 - t); l.strokeStyle = "#fff0c8"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, R * (0.4 + 0.6 * e), R * 0.6 * (0.4 + 0.6 * e), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 7; i++) { double a = PI * 2 * (i + hash(i, f.seed)) / 7, d = R * 1.1 * e; l.globalAlpha = 1 - t; l.fillStyle = i % 2 != 0 ? "#f0c060" : "#6a4a2a"; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.6 - 9 * Sin(PI * t)), 2, 2); }
            if (f.n != 0 && t < 0.45) { double r = 5 + 9 * t; l.globalAlpha = 1 - t / 0.45; l.fillStyle = "#ffffff"; for (int i = 0; i < 16; i += 2) l.fillRect(Round(cx + SAW_STAR[i] * r), Round(cy - 6 + SAW_STAR[i + 1] * r), 2, 2); }
          } else {   // it comes apart: chips every way, gold among them if there is a chest in the log
            if (f.n != 0 && t < 0.5) { l.globalCompositeOperation = "lighter"; glow(cx, cy - 6, 40, "rgba(255,210,110,A)", 0.8 * (1 - t * 2)); l.globalCompositeOperation = "source-over"; }
            for (int i = 0; i < 20; i++) { double a = PI * 2 * hash(i, f.seed), v = 30 + 70 * hash(i + 20, f.seed), x = cx + Cos(a) * v * e, y = cy - 8 + Sin(a) * v * 0.5 * e - 34 * Sin(PI * Min(1, t * 1.3)) * hash(i + 40, f.seed); l.globalAlpha = Min(1, 2 * (1 - t)); l.fillStyle = f.n != 0 && i % 2 != 0 ? "#ffe070" : i % 3 != 0 ? "#b07636" : "#4a2812"; l.fillRect(Round(x), Round(y), 2 + i % 3, 2); }
          }
          l.globalAlpha = 1;
        }
        static void sawLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {
          var k = s.saw; double dx = k.side * CONFIG.seesaw.half * PPU; light(X(k.x), Y(k.y) - 14, 46, 0.55); if (k.st == "up") light(X(k.x) - dx, Y(k.y) - 26, 24 + 2 * k.on, 0.5 + 0.05 * k.on); if (k.prize != null) light(X(k.x), Y(k.y) - 8, 50, 0.9);
        }
    }
}
