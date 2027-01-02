// render.js: Золотой полоз (C328): snakeLinks, snakeBody, snakeHeadAt, snakeGround, snakeHeadDraw, snakeFore, snakeLight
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
        const double SNAKE_LINK = 3.4, SNAKE_COILS = 2.6;
        // his body from the tail to the head, each link x, y, how thick, its mark, in front of those in the ring; while he strangles, the coils lie one on another
        static List<(double x, double y, double r, int m, bool fore)> snakeLinks(Snake S, Func<double, double> X, Func<double, double> Y) {
          var L = new List<(double, double, double, int, bool)>(); bool tight = S.st == "squeeze" || S.st == "dive"; double ring = PI * 2 * S.R * PPU, full = ring + 16, dive = S.st == "dive" ? Min(1, S.t / SNAKE.dive) : 0;
          double rr = Max(5, S.rr * PPU * (1 - dive * 0.7)), cut = tight ? Min(full, SNAKE_COILS * PI * 2 * rr) * (1 - dive) : full, @out = S.d * PPU; int n = (int)Floor(cut / SNAKE_LINK);
          for (int i = n; i >= 1; i--) {
            double b = i * SNAKE_LINK, x, y, z = 0; bool fore;
            if (tight) { double a = S.a0 - S.dir * b / rr, c = (cut - b) / (PI * 2 * rr); z = c * 7 * (1 - dive); x = X(S.cx) + Cos(a) * (rr - c); y = Y(S.cy) + Sin(a) * (rr - c) + 5 + dive * 4; fore = Sin(a) > 0; }
            else { if (b > @out) continue; var (u, v) = snakeWay(S, S.d - b / PPU); x = X(u); y = Y(v) + 5; fore = S.st == "ring" && S.d - b / PPU > S.len && v > S.cy; }
            double back = b / full, wave = S.st == "squeeze" ? Max(0, 1 - Abs(back - (S.t * 1.7) % 1.3) * 14) : 0;   // what he swallowed runs down him
            L.Add((x, y - z, Max(0, Min(5, (back > 0.62 ? (1 - back) / 0.38 * 3.4 : 3.4) + (b < 14 ? -0.6 : 0) + wave * 1.6 - dive * 1.5)), i % 6 == 0 ? 2 : i % 6 == 3 ? 1 : 0, fore));
          }
          return L;
        }
        static void snakeBody(Game s, Weapon w, Snake S, Func<double, double> X, Func<double, double> Y, bool fore) {
          int king = WEAPONS[w.id].evolved ? 18 : 0; var L = snakeLinks(S, X, Y).FindAll(p => p.fore == fore && p.x > -10 && p.y > -10 && p.x < W + 10 && p.y < H + 10);
          foreach (var p in L) spr("snakeseg", Round(p.r), p.x, p.y);
          foreach (var p in L) spr("snakeseg", 6 + king + p.m * 6 + Round(p.r), p.x, p.y);
        }
        static (double x, double y, double a, bool fore) snakeHeadAt(Snake S, Func<double, double> X, Func<double, double> Y) {   // where, which way it looks, in front
          if (S.st == "go" || S.st == "ring") { var (u, v) = snakeWay(S, S.d); var (p, q) = snakeWay(S, Max(0, S.d - 2)); return (X(u), Y(v) + 4, Atan2(v - q, u - p), S.st == "go" || v > S.cy); }
          double dive = S.st == "dive" ? Min(1, S.t / SNAKE.dive) : 0, rr = Max(5, S.rr * PPU * (1 - dive * 0.7)), cut = Min(PI * 2 * S.R * PPU + 16, SNAKE_COILS * PI * 2 * rr) * (1 - dive), c = cut / (PI * 2 * rr);
          return (X(S.cx) + Cos(S.a0) * (rr - c), Y(S.cy) + Sin(S.a0) * (rr - c) + 4 - c * 7 * (1 - dive) + dive * 6, S.a0 + S.dir * (PI / 2 + 0.5), true);
        }
        static void snakeGround(Game s, Func<double, double> X, Func<double, double> Y) {   // his holes in the ground, the half of the ring that lies behind the crowd
          foreach (var w in s.weapons) if (w.snakes != null) foreach (var S in w.snakes) {
            bool king = WEAPONS[w.id].evolved; double k = S.st == "go" ? Min(1, S.t / 0.12) : S.st == "ring" ? Max(0, 1 - S.t / 0.7) : 0;
            if (k > 0) { pxEllipse(l, X(S.hx), Y(S.hy) + 8, Round(9 * k), Max(1, Round(4 * k)), "rgba(52,30,14,0.85)"); pxEllipse(l, X(S.hx), Y(S.hy) + 8, Round(6 * k), Max(1, Round(2.4 * k)), "#140a10"); }
            if (S.st == "dive") { double q = Min(1, S.t / SNAKE.dive), z = Sin(PI * Min(1, q * 1.3)); if (z > 0) pxEllipse(l, X(S.cx), Y(S.cy) + 8, Round(4 + 9 * z), Max(1, Round(2 + 4 * z)), "#1c1014"); }
            if (S.st != "go") {   // the ground he has marked off glows
              double q = S.st == "ring" ? Min(1, Max(0, S.d - S.len) / (PI * 2 * S.R)) : S.st == "dive" ? Max(0, 1 - S.t / 0.2) : 1, R = S.rr * PPU;
              l.fillStyle = king ? $"rgba(74,255,170,{(0.13 * q).toFixed(3)})" : $"rgba(255,206,84,{(0.13 * q).toFixed(3)})"; l.beginPath(); l.ellipse(X(S.cx), Y(S.cy) + 5, R, R, 0, 0, PI * 2); l.fill();
              if (king && S.st == "ring") for (int i = 0; i < 3; i++) { double z = (s.t * 0.9 + i / 3.0) % 1; l.globalAlpha = 0.5 * q * (1 - z); l.strokeStyle = "#ffe27a"; l.lineWidth = 1; l.beginPath(); l.ellipse(X(S.cx), Y(S.cy) + 5, R * z, R * z, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1; }   // his spell
            }
            snakeBody(s, w, S, X, Y, false);
            var (x, y, a, fore) = snakeHeadAt(S, X, Y);
            if (!fore) snakeHeadDraw(s, S, x, y, a, king);
          }
        }
        static void snakeHeadDraw(Game s, Snake S, double x, double y, double a, bool king) {
          double dive = S.st == "dive" ? S.t / SNAKE.dive : 0, open = S.st == "go" ? Floor(s.t * 9) % 2 : S.st == "squeeze" ? 1 : 0, f = ((Round(a / (PI * 2) * 16) % 16) + 16) % 16;
          if (dive > 0.75) return;
          if (open == 0 && Floor(s.t * 7) % 3 != 0) for (int i = 0; i < 5; i++) { double c = Cos(a), d = Sin(a), u = 11 + i; l.fillStyle = "#e8364a"; if (i < 3) l.fillRect(Round(x + c * u), Round(y + d * u), 1, 1); else for (int m = -1; m <= 1; m += 2) l.fillRect(Round(x + c * u - d * m * (i - 2)), Round(y + d * u + c * m * (i - 2)), 1, 1); }   // the forked tongue
          spr("snakehead", (king ? 32 : 0) + open * 16 + f, x, y);
        }
        static void snakeFore(Game s, Func<double, double> X, Func<double, double> Y) {   // the near half of the ring, the head, and what flies about
          foreach (var w in s.weapons) if (w.snakes != null) foreach (var S in w.snakes) {
            bool king = WEAPONS[w.id].evolved; var (x, y, a, fore) = snakeHeadAt(S, X, Y);
            snakeBody(s, w, S, X, Y, true);
            if (fore) snakeHeadDraw(s, S, x, y, a, king);
            if (S.st == "dive" || S.st == "go" && S.t < 0.35) {   // clods of earth
              double q = S.st == "dive" ? S.t / SNAKE.dive : S.t / 0.35, cx = X(S.st == "dive" ? S.cx : S.hx), cy = Y(S.st == "dive" ? S.cy : S.hy) + 8;
              for (int i = 0; i < 9; i++) { double v = i * 2.4 + S.id, d = 4 + q * (9 + hash(i, S.id) * 9); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = i % 3 != 0 ? "#6a4422" : "#9a6a34"; l.fillRect(Round(cx + Cos(v) * d), Round(cy + Sin(v) * d * 0.5 - Sin(PI * q) * (8 + hash(i, 3) * 8)), i % 2 + 1, i % 2 + 1); }
              l.globalAlpha = 1;
            }
          }
          foreach (var f in s.fx) {
            if (f.type == "snakesqueeze") {   // a jerk of the ring: short strokes run in from it
              double q = f.t / f.life, R = f.r * PPU + 14;
              l.globalAlpha = 1 - q; for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2 + f.n, d = R - q * 9; for (int j = 0; j < 4; j++) { l.fillStyle = j != 0 ? "#ffd65a" : "#ffffff"; l.fillRect(Round(X(f.x) + Cos(a) * (d + j)), Round(Y(f.y) + 3 + Sin(a) * (d + j)), 1, 1); } }
              l.globalAlpha = 1;
            } else if (f.type == "snakescales") {   // Змеиный царь: golden scales every way
              double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), R = f.r * PPU;
              l.globalCompositeOperation = "lighter"; glow(X(f.x), Y(f.y), 18 + R * e, "rgba(255,214,90,A)", 0.5 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4;
              for (int i = 0; i < 40; i++) { double a = i * 2.39996, d = R * e * (0.55 + 0.45 * hash(i, 7)), x = Round(X(f.x) + Cos(a) * d), y = Round(Y(f.y) + Sin(a) * d), z = Floor(q * 14 + i) % 3; l.fillStyle = "#8a5210"; l.fillRect(x - 1, y, 3, 2); l.fillStyle = z != 0 ? "#ffc83a" : "#fff2b0"; l.fillRect(x - (z == 1 ? 1 : 0), y - 1, z == 1 ? 3 : 2, 2); }
              l.globalAlpha = 1;
            }
          }
        }
        static void snakeLight(Game s, Weapon w, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) { foreach (var S in w.snakes) { if (S.st == "go") { var (x, y, _, _) = snakeHeadAt(S, X, Y); light(x, y, 34, 0.8); } else light(X(S.cx), Y(S.cy), S.rr * PPU + 26, 0.8 * (S.st == "dive" ? Max(0, 1 - S.t / SNAKE.dive) : 1)); } }
    }
}
