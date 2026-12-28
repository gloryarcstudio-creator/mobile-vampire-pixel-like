// render.js: событие «Царевна-лягушка» (C360): swnDash, swnRing, swnShow, swnLakeDraw, swanAt, swanWay, swnGround, drawSwn, drawSwnArrow, swnAir, swnFx, its lights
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
        // Царевна-лягушка: her lakes, the shadows of the swans, the pool her pad floats on, the rings round what he has to reach next
        static void swnDash(double x, double y, double R, double k, int n) { for (int i = 0; i < n; i++) { double a = (i + k) / n * PI * 2; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * CONFIG.swans.squash), 3, 1); } }
        static void swnRing(double x, double y, double r, double a) { l.globalAlpha = a; l.strokeStyle = "#d8f2ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, r, r * CONFIG.swans.squash, 0, 0, PI * 2); l.stroke(); }
        static double swnShow(Swn k) { var C = CONFIG.swans; return k.st == "gone" ? Max(0, 1 - k.stT / C.gone) : Min(1, k.t / C.rise); }   // how much of her pad is there
        static void swnLakeDraw(Game s, SwnLake k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.swans; double q = swnFull(k), R = C.lake.r * PPU * q, x = Round(X(k.x)), y = Round(Y(k.y)), sq = C.squash, sd = k.seed * 6;
          if (R < 3 || x < -R - 9 || x > W + R + 9 || y < -R - 9 || y > H + R + 9) return;
          l.globalAlpha = 0.7; pxEllipse(l, x, y + 1, R * 1.1, R * 1.1 * sq, "#101c1c", sd);
          l.globalAlpha = 0.94; pxEllipse(l, x, y, R, R * sq, "#1a4a8a", sd);
          pxEllipse(l, x, y, R * 0.88, R * 0.88 * sq, "#2468b4", sd);
          l.globalAlpha = 0.8; pxEllipse(l, x - R * 0.1, y - R * 0.08, R * 0.62, R * 0.62 * sq, "#3c8cd4", sd + 1);
          pxEllipse(l, x - R * 0.2, y - R * 0.14, R * 0.3, R * 0.3 * sq, "#7cc4f0", sd + 2);
          for (int i = 0; i < 3; i++) { double p = (s.t * 0.45 + i / 3.0 + k.seed) % 1; swnRing(x + Cos(i * 2.4 + sd) * R * 0.35, y + Sin(i * 2.4 + sd) * R * 0.35 * sq, 2 + p * R * 0.42, 0.55 * (1 - p)); }
          l.fillStyle = "#eaf8ff";
          for (int i = 0; i < 9; i++) {   // the moon in it, broken up
            double a = i * 2.4 + sd, d = R * (0.2 + 0.7 * hash(i, 71)), on = Sin(s.t * 3 + i * 1.9);
            if (on > -0.2) { l.globalAlpha = 0.35 + 0.5 * Max(0, on); l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * sq), i % 3 != 0 ? 3 : 5, 1); }
          }
          if (q > 0.7) for (int i = 0; i < 3; i++) { double a = sd + 0.8 + i * 2.2; spr("lily", i == 1 ? 1 : 0, x + Cos(a) * R * 0.8, y + Sin(a) * R * 0.8 * sq + Sin(s.t * 2 + i) * 0.6, false, false, (q - 0.7) / 0.3); }
          l.globalAlpha = 1;
        }
        // a swan of the flock w: where it is over the ground, how high, how plain to see
        static (double x, double y, double z, double a) swanAt(SwnFlock w, int i)
        {
          var F = CONFIG.swans.flock; double n = Ceil(i / 2.0), m = i % 2 != 0 ? -1 : 1, d = w.t * F.speed - n * 9, c = m * n * 7 * Min(1, Max(0, d) / 30), end = Max(0, d - F.len + 45) / 45;
          return (w.x + w.ux * d - w.uy * c, w.y + w.uy * d + w.ux * c, 9 + 9 * Min(1, Max(0, d) / 26) + end * end * 26, d < 4 ? 0 : 1 - Min(1, end));
        }
        static double swanWay(SwnFlock w) => ((Round(Atan2(w.uy, w.ux) / (PI / 8)) % 16) + 16) % 16;
        static void swnGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.swn; var C = CONFIG.swans;
          foreach (var o in s.swnLakes) swnLakeDraw(s, o, X, Y);
          foreach (var w in s.swnFlocks) for (int i = 0; i < C.flock.n; i++) {
            var b = swanAt(w, i); if (b.a <= 0) continue;
            bool wet = swnWade(s, b.x, b.y);
            spr("swanshade", swanWay(w) * 2 + ((int)Floor(s.t * 11 + i * 1.7) & 1), X(b.x), Y(b.y), false, false, (wet ? 0.55 : 0.4) * b.a);
            if (wet) { l.globalAlpha = 0.8 * b.a; l.fillStyle = "#ffffff"; for (int j = 0; j < 4; j++) l.fillRect(Round(X(b.x - w.ux * j * 3 + w.uy * (j % 2 != 0 ? 3 : -3))), Round(Y(b.y - w.uy * j * 3 - w.ux * (j % 2 != 0 ? 3 : -3))), 2, 1); l.globalAlpha = 1; }   // a wake on the water
          }
          if (k == null) return;
          double x = Round(X(k.x)), y = Round(Y(k.y)), q = swnShow(k), e = q * (2 - q);
          l.globalAlpha = 0.85 * e; pxEllipse(l, x, y + 2, 34 * e, 17 * e, "#0e2230", k.seed * 6); l.globalAlpha = 0.8 * e; pxEllipse(l, x, y + 2, 31 * e, 15 * e, "#1c4a5c", k.seed * 6);   // the pool it floats on
          for (int i = 0; i < 2; i++) { double p = (s.t * 0.5 + i / 2.0) % 1; swnRing(x, y + 2, (24 + p * 11) * e, 0.5 * (1 - p) * e); }
          if (q > 0.35) spr("swnpad", k.st == "dance" || k.st == "bow" || k.st == "turn" ? 1 : 0, x + 2, y + 1 + Round(Sin(s.t * 2) * 0.8 + (1 - e) * 4), false, false, Min(1, (q - 0.35) * 2.5));
          l.globalAlpha = 1;
          if (k.st != "sit" || s.over) return;
          if (!k.down) {   // where the arrow will come down
            double p = Max(0, Min(1, (k.t - C.shot) / C.fly));
            if (p > 0) { l.globalAlpha = 0.35 * p; pxEllipse(l, Round(X(k.ax)), Round(Y(k.ay)), 3 + 4 * p, 2 + 2 * p, "#0a0608"); l.globalAlpha = 1; }
          }
          bool late = k.t > C.rise + C.life - 6 && Floor(s.t * 6) % 2 == 0; double gx = X(k.has ? k.x : k.ax), gy = Y(k.has ? k.y : k.ay), R = (k.has ? C.near : C.take) * PPU + Sin(s.t * 4) * 1.5;
          if (k.has || k.down) {
            double a0 = late ? 0.3 : 0.9;
            l.globalAlpha = a0; l.fillStyle = k.has ? "#8af0a0" : "#ffd86a"; swnDash(gx, gy, R, s.t * 1.2, k.has ? 26 : 18);
            l.globalAlpha = a0 * 0.14; l.beginPath(); l.ellipse(gx, gy, R, R * C.squash, 0, 0, PI * 2); l.fill();
          }
          l.globalAlpha = 1;
        }
        // …she herself among the crowd: the frog, then the tsarevna
        static void drawSwn(Game s, Swn k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.swans; double x = Round(X(k.x)), y = Round(Y(k.y));
          void maid(double f) { double b = f > 9 ? 0 : Round(Abs(Sin(k.stT * PI / C.beat * 2)) * -1.4); spr("swnmaid", f, x, y - 21 + b, false, k.st == "turn" && k.stT < 0.5 && Floor(s.t * 16) % 2 != 0 ? "gild" : null); }
          if (k.st == "sit") {
            double q = Min(1, k.t / C.rise), up = q < 0.4 ? 0 : (q - 0.4) / 0.6, f = k.has ? (Floor(s.t * 5) % 2 != 0 ? 1 : 0) : (s.t + k.seed * 3) % 2.6 < 0.35 ? 1 : (s.t + k.seed * 3) % 3.4 > 3.25 ? 2 : 0;
            if (up <= 0) return;
            spr("swnfrog", up < 1 ? 3 : f, x, y - 13 - Sin(up * PI) * 14 - (k.has ? Abs(Sin(s.t * 7)) * 3 : 0), false, up < 0.3);
            return;
          }
          if (k.st == "turn") { double q = k.stT / C.turn; if (q < 0.3) spr("swnfrog", 3, x, y - 13 - q * 60, false, q > 0.12); else maid(10 + Floor(k.stT * 11) % 2); return; }
          if (k.st == "dance") {
            if (k.@lock) maid(k.side < 0 ? 4 : 6); else if (k.step > 0 && k.bt < 0.4) maid(k.last < 0 ? 5 : 7); else maid(Floor(k.stT / C.beat * 4) % 4);
            return;
          }
          if (k.st == "bow") { maid(k.stT < 0.35 ? (k.last < 0 ? 5 : 7) : k.stT < 0.55 || k.stT > C.bow - 0.25 ? 8 : 9); return; }
          double u = k.stT / C.gone;   // a frog again, she dives off her pad
          if (k.step > 0 && u < 0.3) { maid(10 + Floor(k.stT * 14) % 2); return; }
          double d = k.step > 0 ? (u - 0.3) / 0.7 : u;
          if (d < 0.75) spr("swnfrog", 3, x + d * 26, y - 13 - Sin(Min(1, d * 1.35) * PI) * 24 + d * 12, false, k.step > 0 && d < 0.15);
        }
        static void drawSwnArrow(Game s, Swn k, Func<double, double> X, Func<double, double> Y)
        {   // stuck in the ground, still shivering
          var C = CONFIG.swans; double u = k.t - C.shot - C.fly, x = Round(X(k.ax)), y = Round(Y(k.ay)); bool late = k.t > C.rise + C.life - 6 && Floor(s.t * 6) % 2 == 0;
          l.globalAlpha = 0.4; pxEllipse(l, x + 2, y, 7, 2, "#0a0608");
          spr("swnarrow", 0, x - 3 + (u < 0.5 ? Round(Sin(u * 70) * (1 - u * 2) * 1.6) : 0), y - 12, false, u < 0.06, late ? 0.5 : 1);
          if ((s.t * 0.8 + k.seed) % 1 < 0.16) { l.fillStyle = "#ffffff"; l.fillRect(x - 8, y - 24, 5, 1); l.fillRect(x - 6, y - 26, 1, 5); }
        }
        // …over the crowd: the arrow in flight and in his hands, what she is asking for, the swans
        static void swnAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.swn; var C = CONFIG.swans; var h = s.hero;
          foreach (var w in s.swnFlocks) for (int i = (int)C.flock.n - 1; i >= 0; i--) {
            var b = swanAt(w, i); if (b.a <= 0) continue;
            spr("swan", swanWay(w) * 4 + Floor(s.t * 11 + i * 1.7) % 4, X(b.x), Y(b.y) - b.z, false, false, b.a);
          }
          if (k == null || s.over) return;
          double x = Round(X(k.x)), y = Round(Y(k.y));
          if (k.st == "sit") {
            double p = (k.t - C.shot) / C.fly;
            if (!k.down && p > 0) {   // it whistles in
              double ax = X(k.px + (k.ax - k.px) * p), ay = Y(k.py + (k.ay - k.py) * p), ux = k.ax - k.px, d = ux < 0 ? -1 : 1;
              l.strokeStyle = "rgba(255,255,255,0.35)"; l.lineWidth = 1; l.beginPath(); l.moveTo(ax - d * 8, ay - 20); l.lineTo(ax - d * 34, ay - 58); l.stroke();
              spr("swnarrow", 1, ax, ay - 12, d < 0);
            }
            if (k.has) spr("swnarrow", 2, X(h.x), Y(h.y) - 27 + Round(Sin(s.t * 9)), h.facing < 0);
            else if (k.t > C.rise) spr("swnwant", 0, x + 20, y - 40 + Round(Sin(s.t * 3) * 1.5), false, false, k.t < C.rise + 0.3 ? 0.6 : 1);
          }
          if (k.st == "dance") {   // which sleeve it will be: the lake to the left, the swans to the right
            double now = k.@lock ? k.side : h.moving && Abs(h.dirX) > C.lean ? Sign(h.dirX) : 0, q = Min(1, k.stT / 0.3);
            double x0 = Max(56, Min(W - 56, x)), y0 = Max(92, Min(H - 70, y - 56));   // she may be out of sight: the signs stay on the screen, on her side
            for (int m = -1; m <= 1; m += 2) {
              bool on = now == m, gone = k.@lock && !on; double u = on ? (k.@lock ? -3 : -1) : 0, cx = x0 + m * 33, cy = y0 + u;
              spr("swnsign", (m < 0 ? 0 : 2) + (on ? 1 : 0), cx, cy, false, k.@lock && on && k.bt > C.beat - 0.08, (gone ? 0.35 : on ? 1 : 0.8) * q);
              l.fillStyle = on ? "#fff2c0" : "rgba(200,214,255,0.55)";   // an arrow head beside it, pointing the way to run
              double ax = cx + m * (16 + (on ? 0 : Round(Abs(Sin(s.t * 5)) * 2)));
              if (!gone) for (int j = 0; j < 4; j++) l.fillRect(ax + m * j, cy - 3 + j, 1, 7 - j * 2);
            }
          }
        }
        static void swnLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)   // her crown, her dress, the moonlit water, the white birds
        {
          var k = s.swn; var C = CONFIG.swans;
          if (k != null) { bool m = k.st == "turn" || k.st == "dance" || k.st == "bow"; light(X(k.x), Y(k.y) - 18, m ? 66 : 38, (m ? 0.85 : 0.6) * swnShow(k)); if (k.st == "sit" && k.down && !k.has) light(X(k.ax), Y(k.ay) - 8, 24, 0.6); }
          foreach (var o in s.swnLakes) light(X(o.x), Y(o.y), C.lake.r * PPU + 6, 0.45 * swnFull(o));
          foreach (var w in s.swnFlocks) { var b = swanAt(w, 0); light(X(b.x), Y(b.y) - b.z, 40, 0.6 * b.a); }
        }
        static void swnFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "swnhit") {   // feathers, or a splash
            bool wet = T(f.v);
            for (int i = 0; i < 6; i++) {
              double a = i / 6.0 * PI * 2 + f.seed * 6, d = 3 + e * (wet ? 13 : 9), up = Sin(q * PI) * (wet ? 12 : 7);
              l.fillStyle = wet ? (i % 2 != 0 ? "#8ad0ff" : "#ffffff") : (i % 2 != 0 ? "#ffffff" : "#c4cde8"); l.globalAlpha = 1 - q;
              l.fillRect(Round(x + Cos(a) * d), Round(y - 5 + Sin(a) * d * 0.6 - up), wet ? 2 : 3, wet ? 2 : 1);
            }
            l.globalAlpha = 1; return;
          }
          if (f.type == "swnpour") {   // water out of her sleeve, in an arc to where the lake will be
            double x0 = x - 30, y0 = y - 24, x1 = X(f.x1), y1 = Y(f.y1), lead = Min(1, q * 1.7), tail = Max(0, q * 1.9 - 0.9), hi = 26 + Abs(x1 - x0) * 0.12;
            for (int i = 0; i <= 26; i++) {
              double p = tail + (lead - tail) * i / 26, w = i % 3 == 0 ? 4 : 3; if (p > 1) break;
              l.fillStyle = i % 4 == 0 ? "#ffffff" : i % 2 != 0 ? "#3c8cd4" : "#8ad0ff";
              l.fillRect(Round(x0 + (x1 - x0) * p + Sin(i * 2.1 + f.seed * 6) * 2), Round(y0 + (y1 - y0) * p - Sin(p * PI) * hi), w, w);
            }
            if (q > 0.55) { double u = (q - 0.55) / 0.45; for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2; l.fillStyle = $"rgba(200,236,255,{(1 - u).toFixed(3)})"; l.fillRect(Round(x1 + Cos(a) * (4 + u * 26)), Round(y1 + Sin(a) * (3 + u * 18) - Sin(u * PI) * 12), 2, 2); } }
            return;
          }
          double R = f.r * PPU;   // the frog's skin bursts: a ring runs out, green scraps and gold sparks fly
          if (q < 0.25) { double u = q / 0.25; pxEllipse(l, Round(x), Round(y - 14), 10 + u * 22, 14 + u * 20, $"rgba(255,250,200,{(0.8 * (1 - u)).toFixed(3)})"); }
          l.fillStyle = $"rgba(150,255,170,{(0.9 * (1 - q)).toFixed(3)})"; swnDash(x, y, R * (0.15 + 0.85 * e), 0, 56);
          l.fillStyle = $"rgba(255,232,140,{(0.7 * (1 - q)).toFixed(3)})"; swnDash(x, y, R * (0.1 + 0.75 * e), 0.5, 40);
          for (int i = 0; i < 18; i++) {
            double a = i / 18.0 * PI * 2 + f.seed * 6, d = (12 + (i * 7 % 5) * 7) * e, up = Sin(Min(1, q * 1.2) * PI) * (16 + i * 5 % 17), z = i % 3 != 0 ? 2 : 3;
            l.globalAlpha = Min(1, (1 - q) * 2.5); l.fillStyle = i % 3 == 0 ? "#38993a" : i % 3 == 1 ? "#ffe58a" : "#b6f08a"; l.fillRect(Round(x + Cos(a) * d), Round(y - 12 + Sin(a) * d * 0.6 - up), z, z);
          }
          l.globalAlpha = 1;
        }
    }
}
