// render.js: Горшеня (C383): crkPose, crkGround, crkPot, crkAir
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
        static double crkPose(Game s, double fr) { var P = s.crk; return P != null ? fr + 6 * (P.k >= 1 ? 0 : 1 + Min(2, Floor(P.k * 3))) : -1; }   // what stands on his back
        static void crkGround(Game s, Func<double, double> X, Func<double, double> Y) {   // how far the burst will reach
          var P = s.crk; var h = s.hero; var K = CONFIG.hero.crock; if (!T(P.on) || h.fly != null) return;
          double x = X(h.x), y = Y(h.y), q = P.n / K.full, r = (K.ring + K.ringPer * P.n) * PPU, up = Min(1, P.t * 6); int n = 28;
          l.globalAlpha = 0.22 * up; pxEllipse(l, x, y + 13, 23, 9, "#1a0c10");
          for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + s.t * 0.5, u = Round(x + Cos(a) * r * up), v = Round(y + Sin(a) * r * up); l.globalAlpha = 0.5 + 0.4 * q; l.fillStyle = "#4e1a12"; l.fillRect(u - 1, v - 1, 5, 4); l.fillStyle = q >= 0.6 ? "#ffd45a" : "#ec9654"; l.fillRect(u, v, 3, 2); }
          l.globalAlpha = 1;
        }
        static void crkPot(Game s, double sx, double sy) {   // he under it, more cracked with every rap, and he looks where they rap
          var P = s.crk; var h = s.hero; var K = CONFIG.hero.crock; double z = P.t < 0.13 ? Round((1 - P.t / 0.13) * 34) : 0, ago = s.t - P.at, c = Min(4, Floor(P.n / K.full * 5)); bool hit = ago < 0.12 && P.n > 0 && !(z > 0);
          if (z > 0) spr(heroSprite(s), 5, sx, sy, h.facing < 0, false);
          double dx = hit ? -Round(Cos(P.ra) * 2 * (1 - ago / 0.12)) : 0, dy = hit && ago < 0.06 ? 1 : 0, eyes = z > 0 || ago < 0.09 && P.n > 0 || s.t % 1.7 < 0.1 ? 10 : (P.n > 0 && ago < 0.8 ? Cos(P.ra) < 0 : Floor(s.t * 1.3) % 2 == 1) ? 5 : 0;
          if (c > 2 && !(z > 0)) { l.globalCompositeOperation = "lighter"; glow(sx, sy - 2, 30, "rgba(255,170,70,A)", 0.35 + 0.2 * Sin(s.t * 18)); l.globalCompositeOperation = "source-over"; }
          spr("crkpot", c + eyes, sx + dx, sy - z + dy, false, false);
        }
        static void crkAir(Game s, Func<double, double> X, Func<double, double> Y) {   // the sherds, and the rest
          foreach (var C in s.crkBits) {
            double x = Round(X(C.x)), y = Round(Y(C.y)), c = Cos(C.a), q = Sin(C.a);
            l.globalAlpha = 0.25; pxEllipse(l, x, y + 9, 5, 2, "#1a0c10");
            for (int i = 1; i < 5; i++) { l.globalAlpha = 0.5 - i * 0.1; l.fillStyle = i < 3 ? "#ffc890" : "#cf6c34"; l.fillRect(Round(x - c * i * 6) - 1, Round(y - q * i * 6) - 1, 3, 3); }
            l.globalAlpha = 1; spr("crkbit", C.k * 16 + Floor(C.roll) % 16, x, y, false, false);
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "crkready") {   // the pot is fired
              double bx = X(s.hero.x) - 10 * s.hero.facing, by = Y(s.hero.y) - 4;
              l.globalCompositeOperation = "lighter"; glow(bx, by, 22, "rgba(255,190,90,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - q; for (int i = 0; i < 6; i++) { double a = i * 1.047, d = 8 + 12 * e, u = Round(bx + Cos(a) * d), v = Round(by + Sin(a) * d); l.fillStyle = i % 2 != 0 ? "#fff6d8" : "#ffd45a"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
              l.globalAlpha = 1;
            } else if (f.type == "crkdrop") {   // thud
              double k = Max(0, (q - 0.3) / 0.7); if (k <= 0) continue;
              for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, d = 18 + 14 * k; l.globalAlpha = 0.75 * (1 - k); pxEllipse(l, Round(x + Cos(a) * d), Round(y + 12 + Sin(a) * d * 0.45 - k * 3), 3 + 2 * k, 2 + k, i % 2 != 0 ? "#e8d8b8" : "#b8a488"); }
              l.globalAlpha = 1;
            } else if (f.type == "crkrap") {   // a star where they rap, chips fly
              int n = f.n > 1 ? 7 : 5; double z = f.n > 1 ? 9 : 6;
              if (q < 0.5) for (int i = 0; i < n; i++) { double a = f.a + (i - (n - 1) / 2.0) * 0.5, d = 3 + z * q * 2; l.fillStyle = q < 0.25 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d) - 1, 3, 3); }
              l.globalAlpha = 1 - q; for (int i = 0; i < 4; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 2.2, d = (7 + 9 * hash(i, f.seed + 3)) * e; l.fillStyle = i % 2 != 0 ? "#84301a" : "#ec9654"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - Sin(q * PI) * 6 + q * 6), 2, 2); }
              l.globalAlpha = 1;
            } else if (f.type == "crkshot") shotBits(f, X, Y);
            else if (f.type == "crkdust") {
              l.globalAlpha = 0.8 * (1 - q); for (int i = 0; i < 4; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 3, d = 9 * e * (0.5 + hash(i, f.seed + 1)); l.fillStyle = i % 2 != 0 ? "#ec9654" : "#84301a"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d) - 1, 3, 3); }
              l.globalAlpha = 1;
            } else if (f.type == "crkburst") {   // it flies to pieces
              double r = f.r * PPU, n = 10 + Floor(f.n * 0.6); bool gold = f.w > 0;
              l.globalCompositeOperation = "lighter"; glow(x, y, r * (0.5 + 0.5 * e), gold ? "rgba(255,200,90,A)" : "rgba(255,160,90,A)", 0.75 * (1 - q)); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 3; i++) { double o = i > 1 ? -7 : 0, w = i > 1 ? 2 : i > 0 ? 3 : 6, z = r * Min(1, e * 1.15) + o; if (z > 3) { l.globalAlpha = 1 - q; l.strokeStyle = i > 1 ? "#fff0cc" : i > 0 ? gold ? "#ffd45a" : "#ec9654" : "#5a1e12"; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, z, z, 0, 0, PI * 2); l.stroke(); } }
              for (int i = 0; i < n; i++) {
                double a = (i + hash(i, f.seed)) / n * PI * 2, d = r * e * (0.35 + 0.6 * hash(i, f.seed + 2)), z = Sin(Min(1, q * 1.2) * PI) * (10 + 18 * hash(i, f.seed + 5)); l.globalAlpha = Min(1, (1 - q) * 2.5);
                if (i % 2 != 0) spr("crkbit", i % 3 * 16 + Floor(q * 20 + i * 3) % 16, Round(x + Cos(a) * d), Round(y + Sin(a) * d - z), false, q < 0.08, Min(1, (1 - q) * 2.5));
                else { l.fillStyle = "#5a1e12"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d - z) - 1, 6, 5); l.fillStyle = i % 4 != 0 ? "#ec9654" : "#fff0cc"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - z), 4, 3); }
              }
              for (int i = 0; i < 9; i++) { double a = i * 0.698 + f.seed, d = 26 * e; l.globalAlpha = 0.7 * (1 - q); pxEllipse(l, Round(x + Cos(a) * d), Round(y + 8 + Sin(a) * d * 0.6 - q * 8), 5 + 4 * e, 4 + 3 * e, i % 2 != 0 ? "#e8c8a0" : "#c09874"); }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
