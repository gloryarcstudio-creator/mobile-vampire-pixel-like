// render.js: Колобок (C374): kolPose, kolSong, kolGround, kolTrail, kolAir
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
        const double KOL_R = 32;
        static double kolPose(Game s, double fr) {   // he rolls (6–13), sings (14, 15), +16 with a bite out of him below half his health
          var P = s.kol; var h = s.hero; double bit = h.hp < h.maxHp * 0.5 ? 16 : 0; if (P == null) return -1;
          if (P.R != null) return bit + 6 + Floor(P.R.t * 27) % 8;
          if (P.n > 0 && s.t - P.at < 0.24 && s.t > P.at) return bit + (s.t - P.at < 0.16 ? 14 : 15);
          return bit > 0 ? bit + fr : -1;
        }
        static (double x, double y) kolSpot(int i, double sx, double sy) { double a = -PI / 2 + (i - 2.5) * 0.38; return (Round(sx + Cos(a) * (KOL_R + 3)), Round(sy - 2 + Sin(a) * KOL_R)); }
        // over him those he has got away from, small heads in a bow, the rest dim
        static void kolSong(Game s, double sx, double sy) {
          var P = s.kol; var K = CONFIG.hero.kolob; if (P == null || P.R != null || s.hero.fly != null || s.t - P.from < K.every - 0.3) return;
          bool full = P.n >= K.need;
          for (int i = 0; i < K.need; i++) {
            var (x, y) = kolSpot(i, sx, sy); bool on = i < P.n; double q = i == P.n - 1 ? Min(1, (s.t - P.at) / 0.3) : 1, up = on ? Round((1 - q) * -5 + (full ? Sin(s.t * 22 + i) * 1.5 : 0)) : 0;
            if (on && q < 1) { l.globalCompositeOperation = "lighter"; glow(x, y, 14, "rgba(255,220,120,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over"; }
            spr("kolface", on ? i : 6 + i, x, y + up, false, on && q < 0.2, on ? 1 : 0.5);
          }
        }
        static void kolGround(Game s, Func<double, double> X, Func<double, double> Y) {   // the track of a roll
          var h = s.hero; var R = s.kol.R; if (R == null || h.fly != null) return;
          double ux = Cos(R.a), uy = Sin(R.a), x = X(h.x), y = Y(h.y) + 9;
          for (int i = 7; i >= 1; i--) { l.globalAlpha = 0.5 * (1 - i / 8.0) * Min(1, R.t * 8); pxEllipse(l, x - ux * i * 8, y - uy * i * 8, 9 - i * 0.6, 4 - i * 0.2, i % 2 != 0 ? "#ffcf7a" : "#f0a040"); }
          l.globalAlpha = 1;
        }
        static void kolTrail(Game s, double sx, double sy, Hero h) {   // where he was a moment ago, and the wind of it
          var R = s.kol?.R; if (R == null || h.fly != null) return;
          double ux = Cos(R.a), uy = Sin(R.a), bit = h.hp < h.maxHp * 0.5 ? 16 : 0;
          l.globalCompositeOperation = "lighter"; glow(sx, sy, 24, "rgba(255,190,90,A)", 0.45); l.globalCompositeOperation = "source-over";
          for (int i = 3; i >= 1; i--) spr(heroSprite(s), bit + 6 + (Floor(R.t * 27) + 8 - i) % 8, Round(sx - ux * i * 11), Round(sy - uy * i * 11), h.facing < 0, false, 0.42 - i * 0.1);
          for (int i = 0; i < 6; i++) {
            double q = (s.t * 5 + i / 6.0) % 1, v = (i % 3 - 1) * 10 + (i > 2 ? 3 : -3), d = 15 + q * 28, x = sx - ux * d - uy * v, y = sy - uy * d + ux * v, n = Round(9 * (1 - q)); l.globalAlpha = 0.85 * (1 - q); l.fillStyle = i % 2 != 0 ? "#fff6d8" : "#ffd27a";
            for (int j = 0; j < n; j += 2) l.fillRect(Round(x - ux * j), Round(y - uy * j), 2, 2);
          }
          l.globalAlpha = 1;
        }
        // a line of the song on its way to him, blows, a shot broken, the start and the end of a roll, a strike
        static readonly (double o, double w, string c)[] KOLRING = { (0, 5, "#a83c14"), (0, 3, "#ffcf4e"), (-9, 2, "#fff6c8") };
        static void kolAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double hx = X(h.x), hy = Y(h.y);
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "kolslip") {   // «…и от тебя ушёл!»
              double k = q * q, u = x + (hx - x) * k, v = y + (hy - 24 - y) * k - Sin(q * PI) * 12;
              l.globalCompositeOperation = "lighter"; glow(u, v, 11, "rgba(255,214,110,A)", 0.7); l.globalCompositeOperation = "source-over"; spr("bynnote", Floor(f.x + f.y) % 3 == 0 ? 1 : 0, Round(u), Round(v), false, q < 0.2);
            } else if (f.type == "kolhit") {   // a crack like a skittle's, crumbs fly
              double r = (f.n == 2 ? 22 : f.n > 0 ? 17 : 11) * (0.5 + 0.5 * e); int n = f.n > 0 ? 8 : 6;
              l.globalCompositeOperation = "lighter"; glow(x, y, r * 1.5, "rgba(255,200,110,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
              if (q < 0.45) for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + f.k, z = r * (1 - q * 1.6); for (double d = 2; d < z; d += 2) { l.fillStyle = d < z * 0.5 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); } }
              l.globalAlpha = 1 - q;
              for (int i = 0; i < 5; i++) { double a = f.k * 1.3 + i * 1.257, d = r * 1.5 * e; l.fillStyle = "#6b2e12"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d + q * q * 10) - 1, 4, 4); l.fillStyle = i % 2 != 0 ? "#ffc664" : "#fff4d4"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d + q * q * 10), 2, 2); }
              l.globalAlpha = 1;
            } else if (f.type == "kolshot") shotBits(f, X, Y);
            else if (f.type == "kolgo") {   // the last line of the song: the heads fly apart, he is off
              l.globalCompositeOperation = "lighter"; glow(x, y, 20 + 26 * e, "rgba(255,206,100,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - q; l.strokeStyle = "#a8501a"; l.lineWidth = 4; l.beginPath(); l.ellipse(x, y + 6, 8 + 30 * e, 5 + 21 * e, 0, 0, PI * 2); l.stroke(); l.strokeStyle = "#ffe48a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 6, 8 + 30 * e, 5 + 21 * e, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
              for (int i = 0; i < 6; i++) { var (u, v) = kolSpot(i, x, y); spr("kolface", i, Round(u + (u - x) * e * 0.9), Round(v + (v - y) * e * 0.9 + q * q * 14), false, q < 0.06, Min(1, (1 - q) * 2)); }
            } else if (f.type == "kolend") {   // he pulls up in a cloud of flour
              for (int i = 0; i < 11; i++) { double a = i * 2.4, d = (6 + 15 * hash(i, 4)) * e; l.globalAlpha = 0.8 * (1 - q); pxEllipse(l, x + Cos(a) * d + f.nx * 14 * e, y + 9 + Sin(a) * d * 0.6 + f.ny * 10 * e - q * 5, 2.5 + 2.5 * e, 2 + 2 * e, i % 2 != 0 ? "#fff6e4" : "#e8d0a4"); }
              l.globalAlpha = 1;
            } else if (f.type == "kolstrike") {   // a dozen in one go: golden rings, crumbs and notes
              l.globalCompositeOperation = "lighter"; glow(x, y, 60, "rgba(255,210,110,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
              foreach (var (o, w, c) in KOLRING) { double r = 54 * e + o; if (r > 3) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.74, 0, 0, PI * 2); l.stroke(); } }
              for (int i = 0; i < 16; i++) { double a = i * 2.39996, d = 58 * e * (0.4 + 0.6 * hash(i, 5)), z = Sin(Min(1, q * 1.15) * PI) * (12 + 16 * hash(i, 8)); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#6b2e12"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.74 - z) - 1, 5, 5); l.fillStyle = i % 3 != 0 ? "#ffc664" : "#fff4d4"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.74 - z), 3, 3); }
              l.globalAlpha = 1;
              for (int i = 0; i < 4; i++) spr("bynnote", i % 3, Round(x + (i - 1.5) * 15 + Sin(s.t * 6 + i) * 3), Round(y - 14 - 26 * e - i % 2 * 7), false, q < 0.12, Min(1, (1 - q) * 2));
            }
          }
        }
    }
}
