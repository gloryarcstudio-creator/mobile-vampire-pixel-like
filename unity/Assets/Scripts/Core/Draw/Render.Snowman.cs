// render.js: Снеговик (C297): smanGround, drawSman, drawSmanBalls, its effects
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
        // Снеговик: the furrow the ball has rolled in the snow, its shadow; lying, a ring of frost that says come up to it; left
        // alone big enough, a ring of dots closing round it till it stands up; the puddle he leaves
        // (SMAN as in sprites.js: the sprite's height, the radii of his three balls, how high their centres are)
        static readonly double[] SMAN_H = { 38, 52, 68 };
        static readonly double[][] SMAN_R = { new double[] { 8, 6, 5 }, new[] { 11, 8.4, 6.6 }, new[] { 15, 11, 8.6 } }, SMAN_UP = { new double[] { 8, 18, 26 }, new double[] { 11, 25, 36 }, new double[] { 15, 34, 49 } };
        static double smanPx(double q) => smanK(CONFIG.snowman.r, q) * PPU;
        static int smanSize(double q) => q >= 1 ? 2 : q >= 0.5 ? 1 : 0;
        static void smanGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.sman; var C = CONFIG.snowman; double cx = X(k.x), cy = Y(k.y), r = smanPx(k.q);
          if (k.tr.Count > 2) {   // one strip, its tail narrowing as the snow fills it in; pressed blue-grey, its rims heaped white
            int n = k.tr.Count; var L = new List<double[]>(); var R = new List<double[]>();
            for (int i = 0; i < n; i++) {
              SmanTrack o = k.tr[i], p = k.tr[Math.Max(0, i - 1)], q = k.tr[Math.Min(n - 1, i + 1)]; double dx = q.x - p.x, dy = q.y - p.y, d = Or(Hypot(dx, dy), 1);
              double w = o.r * PPU * Min(1, Max(0, 1 - (s.t - o.t) / 5) * 2.5), x = X(o.x), y = Y(o.y), ox = -dy / d * w * 0.8, oy = dx / d * w * 0.4;
              L.Add(new[] { x + ox, y + oy }); R.Add(new[] { x - ox, y - oy });
            }
            l.globalAlpha = 0.38; l.fillStyle = "#56699c"; l.beginPath(); l.moveTo(L[0][0], L[0][1]);
            for (int i = 1; i < n; i++) l.lineTo(L[i][0], L[i][1]);
            for (int i = n - 1; i >= 0; i--) l.lineTo(R[i][0], R[i][1]);
            l.closePath(); l.fill();
            l.globalAlpha = 0.6; l.strokeStyle = "#ffffff"; l.lineWidth = 1;
            foreach (var E in new[] { L, R }) { l.beginPath(); l.moveTo(E[0][0], E[0][1]); for (int i = 1; i < n; i++) l.lineTo(E[i][0], E[i][1]); l.stroke(); }
          }
          double fd = k.st == "gone" || k.st == "lost" ? Max(0, 1 - k.stT / C.fade) : Min(1, k.t / C.rise);
          l.globalAlpha = 0.4 * fd; pxEllipse(l, Round(cx + 2), Round(cy), r * 1.12, r * 0.42, "#101830");
          if (k.st == "gone") { l.globalAlpha = 0.6 * Sin(Min(1, k.stT / C.fade) * PI); pxEllipse(l, Round(cx), Round(cy + 1), r * 1.5, r * 0.6, "#4a78b8"); pxEllipse(l, Round(cx - 2), Round(cy), r * 1.1, r * 0.38, "#9ccaf0"); }
          if (k.st == "ball" && !k.push && k.t > C.rise) {
            bool wait = k.q >= C.least, late = k.idle > C.life - 6 && Floor(s.t * 6) % 2 == 0; double R = r + 9 + (wait ? 0 : Sin(s.t * 4) * 1.5), n = 36, on = wait ? Round(n * Min(1, k.idle / C.leave)) : n;
            for (int i = 0; i < n; i++) {
              if (!wait && i % 3 == 2) continue;
              double a = i / n * PI * 2 - PI / 2 + (wait ? 0 : s.t * 0.6);
              l.globalAlpha = i < on ? (late ? 0.35 : 0.95) : 0.3; l.fillStyle = i < on ? wait ? "#fff2b0" : "#1f6ea8" : "#3a4a78";
              l.fillRect(Round(cx + Cos(a) * R), Round(cy - r * 0.2 + Sin(a) * R * 0.62), 2, 2);
            }
          }
          l.globalAlpha = 1;
        }
        // …the ball itself; standing up, the second and the third ball hop out of it one after the other in a whirl of snow; the
        // snowman, his arm back and forward as he throws; near his end he drips and settles
        static void drawSman(Game s, Sman k, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.snowman; double sx = Round(X(k.x)), sy = Round(Y(k.y)), r = smanPx(k.q);
          if (sx < -60 || sy < -30 || sx > W + 60 || sy > H + 90) return;
          if (k.st == "ball" || k.st == "lost") {
            double up = Min(1, k.t / C.rise), sunk = k.st == "lost" ? k.stT / C.fade : 1 - up;
            l.save(); l.beginPath(); l.rect(sx - 40, sy - 60, 80, 62); l.clip();
            snowball(sx, sy - r + 1 + sunk * sunk * r * 2.2, r, k.roll, k.ux, k.uy * 0.7);
            l.restore();
            if (k.push) for (int i = 0; i < 5; i++) { double q = (s.t * 2.6 + i / 5.0) % 1; l.globalAlpha = 0.9 * (1 - q); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#c8d6ee"; l.fillRect(Round(sx - k.ux * r * 0.7 - k.uy * (i - 2) * r * 0.35 - k.ux * q * 9), Round(sy - 1 - k.uy * r * 0.4 + k.ux * (i - 2) * r * 0.2 - Sin(q * PI) * 7), 2, 2); }   // snow flung up behind it
            l.globalAlpha = 1;
            return;
          }
          int z = smanSize(k.q); double GH = SMAN_H[z]; double[] Gr = SMAN_R[z], Gup = SMAN_UP[z]; string name = z == 0 ? "snowmanS" : z == 1 ? "snowmanM" : "snowmanL";
          if (k.st == "up") {
            double q = k.stT / C.up; double hop(double a) { double p = Max(0, Min(1, (q - a) / 0.3)); return p <= 0 ? 0 : p < 1 ? p + 0.35 * Sin(p * PI) : 1; }
            for (int i = 2; i >= 0; i--) { double p = i > 0 ? hop(i == 2 ? 0.42 : 0.12) : 1; if (p > 0) snowball(sx, sy - Gup[0] - (Gup[i] - Gup[0]) * p + 1, Gr[i] * (i > 0 ? Min(1, 0.4 + p * 0.6) : 1), i > 0 ? double.NaN : k.roll, k.ux, k.uy); }
            for (int i = 0; i < 26; i++) {   // the whirl
              double p = (s.t * 1.3 + i / 26.0) % 1, a = i * 2.4 + s.t * 9, R = r * (1.7 - 0.7 * p);
              l.globalAlpha = 0.95 * Min(1, q * 4) * Sin(p * PI); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#9cc4f0"; l.fillRect(Round(sx + Cos(a) * R), Round(sy + Sin(a) * R * 0.35 - p * (Gup[2] + 14)), i % 4 != 0 ? 2 : 3, 2);
            }
            l.globalAlpha = 1;
            return;
          }
          bool gone = k.st == "gone"; double dur = smanK(C.dur, k.q), left = gone ? 0 : dur - k.stT, melt = gone ? 1 : Max(0, 1 - left / 3), sink = Round(gone ? 5 + k.stT / C.fade * GH : melt * 5);
          bool thrown = !gone && !(k.wind > 0) && k.cd > smanK(C.gap, k.q) - C.windup - 0.2 && k.stT > 0.4; int f = k.wind > 0 ? 2 : thrown ? 3 : gone || (s.t + k.seed * 4) % 2.6 < 0.16 ? 1 : 0; double sway = k.wind > 0 || thrown ? 0 : Round(Sin(s.t * 2.2 + k.seed * 6) * 0.8);
          l.save(); l.beginPath(); l.rect(sx - 50, sy - 90, 100, 92); l.clip();
          spr(name, f, sx + sway + (k.face < 0 ? -1 : 1), sy - GH / 2 + 2 + sink, k.face < 0);
          l.restore();
          if (z == 2 && !gone) { l.globalCompositeOperation = "lighter"; glow(sx + sway - k.face * 21, sy - 31 + sink, 15, "rgba(255,190,90,A)", 0.42 + 0.06 * Sin(s.t * 7)); l.globalCompositeOperation = "source-over"; }
          if (melt > 0) for (int i = 0; i < 6; i++) { double q = (s.t * 1.2 + i / 6.0) % 1; l.globalAlpha = 0.9 * (1 - q) * (gone ? Max(0, 1 - k.stT / C.fade) : melt); l.fillStyle = "#3a78c8"; l.fillRect(Round(sx + (hash(i, 3) - 0.5) * r * 2), Round(sy - Gup[2] * (1 - i / 7.0) + q * q * 22), 1, 3); }
          l.globalAlpha = 1;
        }
        // …his snowballs on their way, each with flakes behind it
        static void drawSmanBalls(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.snowman;
          foreach (var b in s.smanBalls) {
            double ax(double w) => X(b.x0 + (b.x - b.x0) * w); double ay(double w) => Y(b.y0 + (b.y - b.y0) * w) - b.up * PPU * (1 - w) - 6 * w - Sin(w * PI) * 16;
            double p = Min(1, b.t / C.fly), r = 2.6 + 2 * b.q;
            for (int i = 1; i < 6; i++) { double q = p - i * 0.05; if (q < 0) break; double x = ax(q), y = ay(q); l.globalAlpha = 0.8 - i * 0.13; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#a6c4ee"; l.fillRect(Round(x + (hash(i, 5) - 0.5) * 4), Round(y + (hash(i, 8) - 0.5) * 4), 2, 2); }
            l.globalAlpha = 1; snowball(ax(p), ay(p), r);
          }
        }
        static void smanFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life;
          if (f.type == "smanhit") {   // Снеговик: a snowball bursts: a ring of snow running out to its reach, flakes thrown up and falling back
            double cx = X(f.x), cy = Y(f.y) - 4, R = f.r * PPU * Min(1, 0.35 + k * 1.3), t = f.t;
            l.globalAlpha = 0.75 * (1 - k); l.fillStyle = "#ffffff"; l.beginPath(); l.ellipse(cx, cy, R * 0.7, R * 0.5, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#4a6cb0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy + 3, R, R * 0.62, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + f.seed * 6, v = (30 + 34 * hash(i, 4)) * f.r / 14, x = Round(cx + Cos(a) * v * t), y = Round(cy + Sin(a) * v * 0.6 * t - 46 * t + 150 * t * t), z = i % 3 != 0 ? 2 : 3; l.globalAlpha = Min(1, 2 * (1 - k)); l.fillStyle = "#3f4a72"; l.fillRect(x - 1, y + 1, z + 1, z); l.fillStyle = i % 4 != 0 ? "#ffffff" : "#b9d4f6"; l.fillRect(x, y, z, z); }
            l.globalAlpha = 1;
          } else if (f.type == "smangrow") {   // …the ball a quarter bigger: a white ring springs off it
            double r = f.r * PPU; var K = s.sman; double cx = K != null ? X(K.x) : X(f.x), cy = (K != null ? Y(K.y) : Y(f.y)) - r * 0.8;
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, r + 2 + 12 * k, r + 2 + 12 * k, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#6fb4f0"; l.lineWidth = 1; l.beginPath(); l.ellipse(cx, cy, r + 4 + 14 * k, r + 4 + 14 * k, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 1;
          } else if (f.type == "smanup") {   // …he stands: the whirl bursts outward
            double cx = X(f.x), cy = Y(f.y), r = f.r * PPU, t = f.t;
            l.globalAlpha = 0.8 * Max(0, 1 - k * 2.2); pxEllipse(l, Round(cx), Round(cy - r * 1.8), r * (1.2 + k), r * (2 + k), "#ffffff");
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, r * (1.2 + 2.2 * k), r * (0.5 + 1.1 * k), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 28; i++) { double a = i * 2.4 + f.seed * 6, v = 30 + 60 * hash(i, 6), x = Round(cx + Cos(a) * (r * 0.8 + v * t)), y = Round(cy - r * 3.4 * hash(i, 2) + Sin(a) * v * 0.4 * t - 30 * t + 120 * t * t); l.globalAlpha = Min(1, 2 * (1 - k)); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#8fb8ee"; l.fillRect(x, y, i % 4 != 0 ? 2 : 3, 2); }
            l.globalAlpha = 1;
          }
        }
    }
}
