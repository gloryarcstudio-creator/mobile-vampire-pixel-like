// render.js: Мухобойка (C416): muhWait, muhZ, muhShade, muhGround, muhSeatZ, muhStick, muhAir, muhHero, muhFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // `muhZ`: how high the swatter hangs; `muhShade`: a shape like its head, row by row; `muhGround`: its shadow, and the rim of it once it doesn't move any more; `muhSeatZ`: how high the head is that the fly sits on;
        // `muhAir`, over the crowd and the night: the fly, its whirls, the swatter on its long handle; `muhFx`: the slap, a pancake, one popping up, the pieces; `muhHero`: he himself flat
        static double muhWait(MuhFly P) { var C = CONFIG.props.swatter; return P.bait ? C.self : C.sit; }
        static double muhZ(MuhFly P)
        {
          var C = CONFIG.props.swatter; double up = 92 + Sin(P.age * 3.1) * 3 + Max(0, 1 - P.age / 0.5) * 130;
          if (P.st == "sit") { double w = muhWait(P), left = w - P.t; return left > 0.1 ? up + 18 * Min(1, P.t / (w - 0.1)) : (up + 18) * Max(0, left / 0.1); }
          if (P.st == "down") { double q = Max(0, Min(1, (P.t - 0.14) / (C.down - 0.14))); return up * q * q * (3 - 2 * q); }
          return up;
        }
        static void muhShade(double x, double y, double rx, double ry, string col, double a, bool rim)   // rim: only its edge
        {
          int n = (int)Round(ry); l.globalAlpha = a; l.fillStyle = col;
          for (int j = -n; j <= n; j++) {
            double w = Round(rx * Pow(Max(0, 1 - Pow(Abs((double)j) / (ry + 0.5), 3.4)), 1 / 3.4)); if (w < 1) continue;
            if (!rim || Abs(j) > n - 2) l.fillRect(Round(x) - w, Round(y) + j, w * 2, 1); else { l.fillRect(Round(x) - w, Round(y) + j, 2, 1); l.fillRect(Round(x) + w - 2, Round(y) + j, 2, 1); }
          }
          l.globalAlpha = 1;
        }
        static readonly int[] MUH_C = { 1, 0, -1, 0 }, MUH_G = { 0, 1, 0, -1 };
        static void muhGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.muh; var C = CONFIG.props.swatter; if (P.st == "aim" || P.st == "gone" || P.st == "down" && P.t < 0.14) return;
          double R = C.r * PPU * (P.big ? C.wide : 1), x = X(P.wx), y = Y(P.wy) + 8, w = muhWait(P), k = P.st == "sit" ? Min(1, P.t / w) : 0; bool held = P.st == "sit" && P.t >= w - C.@lock;
          double q = P.st == "sit" ? 0.62 + 0.38 * k : P.st == "go" ? 0.5 + 0.12 * Min(1, P.t / C.go) : 0.46, a = (P.st == "sit" ? 0.24 + 0.26 * k : 0.15) * Min(1, P.age / 0.5);
          muhShade(x, y, R * q, R * q * 0.72, "#0e0816", a, false);
          if (P.st != "sit") return;
          if (!P.bait) { muhShade(x, y, R * q, R * q * 0.72, "#ffd23e", 0.35 + 0.4 * k, true); return; }
          bool on = Floor(P.t * 14) % 2 != 0; muhShade(x, y, R * q, R * q * 0.72, held ? on ? "#ff5a4a" : "#fff0c8" : "#ffb04a", held ? 0.95 : 0.55, true);
          if (held) for (int i = 0; i < 4; i++) {   // out of here!
            int c = MUH_C[i], g = MUH_G[i]; double d = C.own * PPU + 4 + (P.t * 60) % 9; l.globalAlpha = 0.95;
            for (int j = 0; j < 5; j++) for (int m = -1; m <= 1; m += 2) { double px = x + c * (d - j * 1.5) + (c != 0 ? 0 : m * j * 2), py = y + (g * (d - j * 1.5) + (g != 0 ? 0 : m * j * 2)) * 0.8; l.fillStyle = "#3a0c14"; l.fillRect(Round(px) - 1, Round(py), 4, 3); l.fillStyle = on ? "#ffe06a" : "#ff7a4a"; l.fillRect(Round(px), Round(py), 2, 2); }
            l.globalAlpha = 1;
          }
        }
        static double muhSeatZ(Game s, MuhFly P)
        {
          if (P.bait) return 24; var e = P.on > 0 ? s.enemies.Find(o => o.id == P.on && !o.dead) : null; if (e == null) return 12;
          return Round(SP[T(e.spr) ? e.spr : ENEMIES[e.type].sprite][0].h / 2.0) + 5;
        }
        static void muhStick(double x, double y, int n, double a) { for (int i = n - 1; i >= 0; i--) { var im = SP["muhhand"][i != 0 ? 0 : 1]; l.globalAlpha = a * Min(1, (n - i) / 3.0); l.drawImage(im.n, Round(x + i * 20) - 3, Round(y - i * 20) - 23); } l.globalAlpha = 1; }   // away up into the sky
        static void muhAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.muh; var C = CONFIG.props.swatter; var h = s.hero; double z = Round(muhZ(P)), x = Round(X(P.wx)), y = Round(Y(P.wy)) + 8; bool flat = P.st == "down" && P.t < 0.14 || P.st == "sit" && z < 12;
          double fx = X(P.x), fy = Y(P.y), fz = 38 + Sin(P.a * 5) * 4, f = Floor(s.t * 24) % 2; int face = -Sin(P.a) >= 0 ? 1 : -1;
          if (P.st == "aim" || P.st == "gone") {   // it takes aim at itself
            double ax = Round(X(P.sx)), ay = Round(Y(P.sy)) + 4, k = P.st == "aim" ? P.t / C.aim : 1, up = k > 0.9 ? (k - 0.9) * 10 : 0, sh = k > 0.45 && k < 0.9 ? Round(Sin(P.t * 46) * 1.4) : 0;
            if (P.st == "aim") { var im = SP["muhswat"][4]; double rise = Min(1, k * 5), yy = ay - 30 - Round((1 - rise) * 60) + Round(up * 14); pxEllipse(l, ax, ay + 2, 18, 5, "rgba(14,8,22,0.4)"); muhStick(ax + 12 + sh, yy + 4, 5, 1); l.drawImage(im.n, ax - ((int)im.w >> 1) + sh, yy - ((int)im.h >> 1)); fx = ax + 2 + sh; fy = yy; fz = 22; f = P.t < 0.25 ? f : k > 0.85 ? 4 : 2 + Floor(s.t * 7) % 2; face = -1; }
            else { double q = P.t / C.gone; fx = ax + 2 + q * 60 + Sin(P.t * 22) * 5; fy = ay - 30; fz = 22 + q * q * 190; f = P.t < 0.34 ? 5 + Floor(s.t * 14) % 2 : f; face = 1; }
          } else {
            int big = P.big ? 2 : 0; var im = SP["muhswat"][big + (flat ? 1 : 0)]; double a = P.st == "fly" || P.st == "go" ? 0.92 : 1, half = im.w / 2.0;
            muhStick(x + half * 0.7, y - z - (flat ? im.h * 0.3 : im.h * 0.16), 7, a); l.globalAlpha = a; l.drawImage(im.n, x - ((int)im.w >> 1), y - z - ((int)im.h >> 1)); l.globalAlpha = 1;
            if (P.st == "sit" && muhWait(P) - P.t < 0.1) { l.globalAlpha = 0.5; l.fillStyle = "#fff6dc"; for (int i = 0; i < 9; i++) { double px = x + (i - 4) * half * 0.22; l.fillRect(Round(px), y - z - 64 + (i * 7) % 12, 1, 46); } l.globalAlpha = 1; }   // it comes down
            if (P.st == "go") { double u = Min(1, P.t / C.go), zz = muhSeatZ(s, P); fz = 38 + (zz - 38) * u + Sin(u * PI) * 12; face = P.sx >= P.fx ? 1 : -1; }
            else if (P.st == "sit") { double left = muhWait(P) - P.t; fz = muhSeatZ(s, P); if (left < 0.12) { double q = 1 - Max(0, left) / 0.12; fx += q * 16; fz += q * 14; } else f = left < 0.3 ? 4 : 2 + Floor(s.t * 7) % 2; face = P.bait ? h.facing < 0 ? -1 : 1 : face; }
            else if (P.st == "down") { double q = Min(1, P.t / 0.2); fx += 16 + q * 12; fz = 26 + Sin(q * PI) * 10; if (T(P.last)) f = 5 + Floor(s.t * 14) % 2; face = -1; }
            else for (int i = 1; i < 8; i++) {   // the whirls it has just flown
              double aa = P.a - i * 0.13, w = C.orbit[0] + (C.orbit[1] - C.orbit[0]) * (0.5 + 0.5 * Sin(aa * 2.3 + P.id)); if (P.t < i * 0.042) break;
              l.globalAlpha = 0.6 * (1 - i / 8.0); l.fillStyle = "#eafff0"; l.fillRect(Round(X(h.x + Cos(aa) * w)), Round(Y(h.y + Sin(aa * 1.3) * w * 0.55) - 38 - Sin(aa * 5) * 4), 2, 2);
            }
            l.globalAlpha = 0.3; l.fillStyle = "#0a0612"; l.fillRect(Round(fx) - 6, Round(fy) + 9, 12, 2); l.globalAlpha = 1;
          }
          var fi = SP["muhfly"][(int)f]; l.drawImage(face < 0 ? fi.f : fi.n, Round(fx - fi.w / 2.0), Round(fy - fz - fi.h / 2.0));
        }
        static void muhHero(Game s, double sx, double sy)   // flat as a pancake, he wriggles on
        {
          var C = CONFIG.props.swatter; var im = SP[heroSprite(s)][0]; double el = C.squash - s.muhFlat, u = Max(0, 1 - s.muhFlat / 0.25), ky = u > 0 ? 0.32 + 0.68 * Min(1, u * 1.5) * (1 + 0.2 * Sin(u * PI * 2.4)) : 0.32 + 0.04 * Sin(el * 20), w = Round(im.w * (1 + 0.5 * (1 - ky))), hh = Max(4, Round(im.h * ky)), foot = Round(sy + im.h / 2.0);
          pxEllipse(l, sx, foot - 2, Round(w * 0.45), 4, "rgba(14,8,22,0.5)"); l.drawImage(s.hero.facing < 0 ? im.f : im.n, 0, 0, im.w, im.h, Round(sx - w / 2), foot - hh, w, hh);
          for (int i = 0; i < 4; i++) { double a = s.t * 5 + i * PI / 2; l.fillStyle = i % 2 != 0 ? "#ffe06a" : "#fff6dc"; l.fillRect(Round(sx + Cos(a) * 13) - 1, Round(foot - hh - 7 + Sin(a) * 4), 3, 3); }
        }
        static readonly double[] MUH_BC = { -1, 1, 0.2 }, MUH_BU = { 64, 50, 92 };
        static void muhFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) + 8;
          if (f.type == "muhslap") {
            double R = f.r * PPU; for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2 + f.k, d = R * (0.92 + 0.34 * k * (1 + (i * 5) % 7 / 7.0)), c = Max(1, Round((6 - (i % 3)) * (1 - k))); l.globalAlpha = 0.8 * (1 - k); l.fillStyle = i % 3 != 0 ? "#e8dcc4" : "#b8a68c"; l.fillRect(Round(x + Cos(a) * d - c / 2), Round(y + Sin(a) * d * 0.72 - c / 2 - k * 7), c, c); }
            var im = SP["muhword"][T(f.n) ? f.r > CONFIG.props.swatter.r + 1 ? 1 : 0 : 2]; double q = Min(1, k / 0.16), b = q < 1 ? 0.5 + 0.7 * q : 1.2 - 0.2 * Min(1, (k - 0.16) / 0.12), w = Round(im.w * b), hh = Round(im.h * b); l.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1;
            l.drawImage(im.n, 0, 0, im.w, im.h, Round(x - R * 0.5 - w / 2), Max(2, Round(y - R * 0.72 - 20 - k * 8 - hh / 2)), w, hh); l.globalAlpha = 1;
          } else if (f.type == "muhcake") {   // gone: a dent, and crosses for eyes
            l.globalAlpha = 0.75 * (1 - k); pxEllipse(l, x, y, 10 + k * 3, 4, "#d8ccb8"); l.fillStyle = "#3a2430"; for (int g = -4; g <= 3; g += 7) for (int i = 0; i < 3; i++) { l.fillRect(Round(x + g + i), Round(y - 1 + i), 1, 1); l.fillRect(Round(x + g + 2 - i), Round(y - 1 + i), 1, 1); } l.globalAlpha = 1;
          } else if (f.type == "muhstar") {
            for (int i = 0; i < 3; i++) { double a = i * 2.1 + f.k, d = 6 + k * 15, px = Round(x + Cos(a) * d), py = Round(y - 8 - Sin(k * PI) * 10 + Sin(a) * d * 0.5); l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#fff6c8" : "#ffd23e"; l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5); } l.globalAlpha = 1;
          } else if (f.type == "muhpop") {
            l.globalAlpha = 1 - k; l.fillStyle = "#fffbe8"; for (int i = 0; i < 7; i++) { double a = PI + (i + 0.5) / 7 * PI, d = 8 + k * 12; for (int j = 0; j < 3; j++) l.fillRect(Round(x + Cos(a) * (d + j * 2)), Round(y - 4 + Sin(a) * (d + j * 2)), 2, 2); } l.globalAlpha = 1;
          } else if (f.type == "muhbreak") {
            for (int i = 0; i < 3; i++) { var im = SP["muhswat"][5 + i]; double c = MUH_BC[i], up = MUH_BU[i], px = x + c * 46 * k, py = y - 34 - up * k * (1 - k) * 2.4 + k * k * 34; l.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; l.drawImage(Floor(k * 9 + i) % 2 != 0 ? im.f : im.n, Round(px - im.w / 2.0), Round(py - im.h / 2.0)); }
            for (int i = 0; i < 12; i++) { double a = i * 0.52, d = 8 + k * 40; l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#f2b84a" : "#93501c"; l.fillRect(Round(x + Cos(a) * d), Round(y - 32 + Sin(a) * d * 0.7 + k * k * 30), 3, 1 + i % 2); } l.globalAlpha = 1;
          }
        }
    }
}
