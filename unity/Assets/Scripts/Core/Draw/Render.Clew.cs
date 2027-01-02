// render.js: Клубок-путеводник (C348): clewAt, clewThread, clewGround, drawClew, clewAura, clewHand, clewFx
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
        static readonly string[] CLEWTWIST = { "#7c0e28", "#c41e36", "#f0504a", "#ff8a78" }; static readonly double[] CLEWSIZE = { 5, 8, 12, 16, 20 };
        static (double x, double y) clewAt(ClewPoint p, int j) => (p.x + Sin(j * 2.1) * 0.9, p.y + Cos(j * 1.7) * 0.9);
        static void clewWalk(List<(double x, double y)> P, Action<double, double, int> fn)   // pixel by pixel along the points
        {
          int n = 0;
          for (int j = 1; j < P.Count; j++) { var (ax, ay) = P[j - 1]; var (bx, by) = P[j]; double m = Max(Abs(bx - ax), Abs(by - ay)); for (int q = 0; q < m; q++) fn(Round(ax + (bx - ax) * q / m), Round(ay + (by - ay) * q / m), n++); }
        }
        // the red thread on the ground from its i-th point on, lights running along it to the ball
        static void clewThread(Game s, ClewRun C, int i0, Func<double, double> X, Func<double, double> Y, double x0, double y0)
        {
          var P = new List<(double x, double y)>(); if (!double.IsNaN(x0)) P.Add((Round(x0), Round(y0)));
          for (int j = i0; j < C.pts.Count; j++) { var (x, y) = clewAt(C.pts[j], j); P.Add((Round(X(x)), Round(Y(y) + 8))); }
          if (C.st == "roll") P.Add((Round(X(C.x)), Round(Y(C.y) + 8)));
          l.fillStyle = "#2a0410"; clewWalk(P, (x, y, _) => l.fillRect(x - 1, y - 1, 4, 4));
          clewWalk(P, (x, y, k) => { l.fillStyle = CLEWTWIST[(k >> 1) & 3]; l.fillRect(x, y, 2, 2); if (k % 9 == 4) l.fillRect(x + (k % 2 != 0 ? 2 : -1), y - 1, 1, 1); });
          if (C.st == "back") return;
          double o = Floor(s.t * 70) % 34; var L = new List<(double x, double y)>();
          clewWalk(P, (x, y, k) => { if (k % 34 == o) L.Add((x, y)); if (k % 34 >= o - 4 && k % 34 <= o) { l.fillStyle = k % 34 == o ? "#ffffff" : "#ffe07a"; l.fillRect(x, y, 2, 2); } });
          l.globalCompositeOperation = "lighter"; foreach (var (x, y) in L) glow(x + 1, y + 1, 8, "rgba(255,190,90,A)", 0.6); l.globalCompositeOperation = "source-over";
        }
        // that, and the ring round where the ball waits
        static void clewGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = s.clew; var h = s.hero; if (C == null) return;
          if (C.st == "back") { int j = (int)Ceil(C.k); l.globalAlpha = Max(0, 1 - C.t * 0.8); clewThread(s, C, j, X, Y, X(C.x), Y(C.y) + 8); l.globalAlpha = 1; return; }
          var p = C.i < C.pts.Count ? C.pts[(int)C.i] : null; bool near = p != null && s.clewOn > 0 && Hypot(p.x - h.x, p.y - h.y) < 26; double dir = h.facing < 0 ? -1 : 1;
          if (C.st == "lie") { double k = s.t * 1.2 % 1, x = X(C.x), y = Y(C.y) + 8; l.globalAlpha = 0.75 * (1 - k); l.fillStyle = "#ffd65a"; for (int i = 0; i < 28; i++) { double a = i / 28.0 * PI * 2; l.fillRect(Round(x + Cos(a) * (9 + k * 15)), Round(y + Sin(a) * (5 + k * 9)), 2, 1); } l.globalAlpha = 1; }
          if (C.st == "lie" && C.t > CONFIG.hero.clew.wait - 1) l.globalAlpha = 0.35 + 0.65 * Max(0, CONFIG.hero.clew.wait - C.t);
          clewThread(s, C, (int)C.i, X, Y, near ? X(h.x) + dir * 9 : double.NaN, Y(h.y) + 2);
          l.globalAlpha = 1;
        }
        static void drawClew(Game s, ClewRun C, Func<double, double> X, Func<double, double> Y)   // the ball
        {
          double x = Round(X(C.x)), R = C.r * PPU; int k = R < 10 ? 1 : R < 14 ? 2 : R < 18 ? 3 : 4; double r = CLEWSIZE[k]; bool left = Cos(C.a) < 0; double run = C.st == "back" ? (C.pts.Count - C.k) * CONFIG.hero.clew.gap : C.run;
          double hop = C.st == "lie" ? Abs(Sin(s.t * 4)) * 4 : Abs(Sin(run / 13)) * 3, y = Round(Y(C.y) + 9);
          if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
          int turn = (int)Floor(run * PPU / r * 1.27 * (left ? -1 : 1));
          pxEllipse(l, x, y, r * 0.9, r * 0.4, "rgba(24,4,12,0.45)");
          if (C.st != "lie") for (int i = 3; i >= 1; i--) spr("clew", k * 8 + ((turn - i) & 7), x - Cos(C.a) * i * r * 0.45, y - r + 2 - hop - Sin(C.a) * i * r * 0.45, false, false, 0.34 - i * 0.08);
          spr("clew", k * 8 + (turn & 7), x, y - r + 2 - hop, false);
          if (C.st == "lie") { l.globalCompositeOperation = "lighter"; glow(x, y - r - hop, 20, "rgba(255,120,90,A)", 0.35 + 0.2 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over"; }
        }
        static void clewAura(Game s, double sx, double sy, bool back)   // the loops of wool round him while he is on the thread
        {
          double q = Min(1, s.clewOn / CONFIG.hero.clew.hold); if (!(q > 0)) return;
          l.globalAlpha = q;
          for (int j = 0; j < 3; j++) for (int i = 0; i < 22; i++) {
            double a = s.t * (9 - j) + j * 2.1 + i * 0.16, y = Sin(a), x = Round(sx + Cos(a) * (15 - j * 1.5)), v = Round(sy + 11 - j * 10 + y * 5 - i * 0.12);
            if (y < 0 != back) continue;
            l.fillStyle = "#2a0410"; l.fillRect(x - 1, v - 1, 3, 4); l.fillStyle = i > 18 ? "#fff0d0" : i % 3 != 0 ? "#f0504a" : "#c41e36"; l.fillRect(x, v, 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void clewHand(Game s, double sx, double sy)   // what he has wound up so far, or the ball at his heels, ready to go
        {
          var C = s.clew; double dir = s.hero.facing < 0 ? -1 : 1;
          if (C != null && C.st != "back" && C.n > 2 && s.clewOn > 0) { int k = C.n * CONFIG.hero.clew.gap > C.goal * 0.5 ? 1 : 0; spr("clew", k * 8 + ((int)Floor(s.t * 16 * dir) & 7), sx + dir * (11 + k * 2), sy + 1, false); return; }
          if (C != null || s.clewT > 0) return;
          bool go = s.hero.moving; double x = sx - dir * 14, y = sy + 9 - (go ? Abs(Sin(s.t * 9)) * 3 : 0);   // at his heels, like a pup
          pxEllipse(l, Round(x), Round(sy + 14), 5, 2, "rgba(24,4,12,0.4)");
          spr("clew", go ? (int)Floor(s.t * 14 * dir) & 7 : 0, x, y, false);
        }
        static void clewFx(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var f in s.fx) {
            double q = f.t / f.life, x = X(f.x), y = Y(f.y);
            if (f.type == "clewtrip") {   // a loop round its feet, pulled tight
              double r = 13 - 7 * Min(1, q * 2.4); l.globalAlpha = Min(1, (1 - q) * 2);
              for (int i = 0; i < 20; i++) { double a = i / 20.0 * PI * 2 + f.seed; l.fillStyle = "#2a0410"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + 9 + Sin(a) * r * 0.45) - 1, 3, 3); }
              for (int i = 0; i < 20; i++) { double a = i / 20.0 * PI * 2 + f.seed; l.fillStyle = i % 3 != 0 ? "#f0504a" : "#ffb09a"; l.fillRect(Round(x + Cos(a) * r), Round(y + 9 + Sin(a) * r * 0.45), 2, 1); }
              for (int i = 0; i < 5; i++) { double a = -0.5 - i * 0.53, d = 6 + 15 * (1 - (1 - q) * (1 - q)); l.fillStyle = i % 2 != 0 ? "#ffe07a" : "#f0504a"; l.fillRect(Round(x + Cos(a) * d), Round(y + 6 + Sin(a) * d * 0.8), 2, 2); }
            } else if (f.type == "clewmiss") {   // the blow slides off a whirl of thread
              double n = Atan2(f.ny, f.nx); l.globalAlpha = 1 - q * q;
              for (int i = -8; i <= 8; i++) { double a = n + i * 0.1 * (1 + q * 0.5), d = 17 + q * 9 - Math.Abs(i) * 0.3; l.fillStyle = Math.Abs(i) < 3 ? "#ffffff" : Math.Abs(i) < 6 ? "#ffb09a" : "#f0504a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d) - 1, 3, 3); }
              for (int i = 0; i < 4; i++) { double a = n + (i - 1.5) * 0.7, d = 19 + q * 16; l.fillStyle = "#ffe07a"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); }
            } else if (f.type == "clewcatch") {   // the whole of it wound up: a burst of wool and gold
              double d = 6 + 30 * (1 - (1 - q) * (1 - q)); l.globalAlpha = 1 - q; l.globalCompositeOperation = "lighter"; glow(x, y, 34 * (1 - q) + 8, "rgba(255,140,100,A)", 0.8); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 18; i++) { double a = i * 0.349 + 0.2, r = d * (i % 2 != 0 ? 1 : 0.7); l.fillStyle = i % 3 == 0 ? "#ffe07a" : i % 3 == 1 ? "#f0504a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.8), i % 3 != 0 ? 2 : 3, 2); }
            } else if (f.type == "clewgone") {   // unwound to the last turn: curls of thread
              l.globalAlpha = 1 - q;
              for (int i = 0; i < 9; i++) { double a = i * 0.7 + 0.3, r = 3 + 17 * (1 - (1 - q) * (1 - q)), u = Round(x + Cos(a) * r), v = Round(y + 5 + Sin(a) * r * 0.6 - Sin(q * PI) * 6); l.fillStyle = "#7c0e28"; l.fillRect(u - 1, v + 1, 4, 1); l.fillStyle = i % 2 != 0 ? "#f0504a" : "#c41e36"; l.fillRect(u, v, 3, 1); l.fillRect(u + (i % 2 != 0 ? 2 : 0), v - 1, 1, 1); }
            }
            l.globalAlpha = 1;
          }
        }
    }
}
