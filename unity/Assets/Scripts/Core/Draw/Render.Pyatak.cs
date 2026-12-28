// render.js: Неразменный пятак (C366): pytSpin, pytDots, pytGround, pytTrail, pytAir, pytHand, pytFx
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
        static double pytSpin(double t, bool big) => (big ? 0 : 8) + ((int)Floor(t) & 7);
        static void pytDots(double x, double y, double r, double q, bool hot)
        {
          for (int i = (int)Ceil(q * 24); i < 24; i++) { double a = -PI / 2 + i / 24.0 * PI * 2, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.62); l.fillStyle = "#2a0c04"; l.fillRect(u - 2, v - 1, 5, 4); l.fillStyle = hot ? "#ff5a4a" : i % 3 != 0 ? "#e88a3a" : "#ffe08a"; l.fillRect(u - 1, v, 3, 2); }
        }
        // the ring its glitter calls from, and round the one who holds it (or the coin on the ground) dots that go out one by one
        static void pytGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.pyt; var K = CONFIG.hero.pyatak; double x = X(P.x), y = Y(P.y) + 9;
          if (P.st == "hold") {
            double R = K.call * s.stats.area * PPU, q = P.t / K.hold;
            l.globalCompositeOperation = "lighter"; glow(x, y, 40, "rgba(255,170,80,A)", 0.4 + 0.08 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 2; j++) { double k = (s.t * 0.6 + j / 2.0) % 1, r = R * (1 - k * 0.8); l.globalAlpha = 0.65 * Sin(k * PI); l.fillStyle = j != 0 ? "#ffc070" : "#ffe8b0"; for (int i = 0; i < 44; i++) { double a = i / 44.0 * PI * 2 + j * 0.07; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.62), 2, 1); } }
            l.globalAlpha = 1;
            pytDots(x, y, 25, q, q > 0.7 && Floor(s.t * 10) % 2 == 0);
          } else if (P.st == "lie") {
            l.globalCompositeOperation = "lighter"; glow(x, y - 3, 26, "rgba(255,170,80,A)", 0.45 + 0.1 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over";
            pytDots(x, y, 17, P.t / K.lie, false);
          }
        }
        static void pytTrail(PytCoin P, Func<double, double> X, Func<double, double> Y, Func<double, double> h, int n)   // n beads of copper light along the flight it is on
        {
          for (int j = n; j > 0; j--) {
            double k = P.t / P.air - j * 0.055; if (k < 0) continue;
            double x = X(P.x0 + (P.x1 - P.x0) * k), y = Y(P.y0 + (P.y1 - P.y0) * k) - h(k), z = j < n / 3.0 ? 5 : j < n * 0.7 ? 3 : 2; l.globalAlpha = 0.85 * (1 - j / (n + 1.0)); l.fillStyle = j % 3 != 0 ? "#e88a3a" : "#fff0c8"; l.fillRect(Round(x - z / 2), Round(y - z / 2), z, z);
          }
          l.globalAlpha = 1;
        }
        static readonly int[] PYTTILT = { 0, 0, 0, 1, 0, 0, 7, 0 };
        // the coin in its flights with a copper trail, over the head of the one who admires it, the scuffle round him, greed over those who have seen it
        static void pytAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var P = s.pyt; var K = CONFIG.hero.pyatak; double x = X(P.x), y = Y(P.y);
          if (P.st == "hold") {
            var e = s.enemies.Find(o => o.id == P.e && !o.dead); bool late = K.hold - P.t < 1; double R = K.call * s.stats.area, top = e != null ? SP[ENEMIES[e.type].sprite][0].h / 2.0 : 12, up = y - top - 11 - Abs(Sin(P.t * 5)) * 4 - (P.t < 0.2 ? 0 : 1), sh = late ? Round(Sin(P.t * 50)) : 0;
            foreach (var o in s.enemies) {   // greed: a wish over the head
              if (o.dead || o.boss || o.elite || o.prop || T(o.state) || o == e || Hypot(o.x - P.x, o.y - P.y) > R) continue;
              double u = Round(X(o.x)), h = SP[ENEMIES[o.type].sprite][0].h / 2.0, v = Round(Y(o.y) - h - 5 - Abs(Sin(s.t * 7 + o.id)) * 3); if (u < -8 || u > W + 8) continue;
              l.fillStyle = "#2a0c04"; l.fillRect(u - 2, v - 2, 5, 5); l.fillStyle = "#e88a3a"; l.fillRect(u - 1, v - 2, 3, 5); l.fillRect(u - 2, v - 1, 5, 3); l.fillStyle = "#ffe8b0"; l.fillRect(u - 1, v - 1, 1, 2);
            }
            double n = Min(6, P.lure.lured);
            if (n > 1) for (int i = 0; i < 5 + n; i++) {   // the scuffle
              double q = (s.t * 1.9 + i * 0.37) % 1, j = Floor(s.t * 1.9 + i * 0.37), a = hash(i, j) * PI * 2, r = 9 + 11 * hash(i + 7, j), u = x + Cos(a) * r, v = y + 5 + Sin(a) * r * 0.6 - q * 9;
              l.globalAlpha = 0.75 * (1 - q); pxEllipse(l, u, v, 3 + 4 * q, 2.4 + 3 * q, i % 3 != 0 ? "#e8d8c0" : "#c8b09a");
              if (i < 3 && q < 0.45) { l.globalAlpha = 1; double m = Round(u), w = Round(v - 4); l.fillStyle = i != 0 ? "#ffe08a" : "#ffffff"; l.fillRect(m - 3, w, 7, 1); l.fillRect(m, w - 3, 1, 7); l.fillRect(m - 1, w - 1, 3, 3); }
            }
            l.globalAlpha = 1;
            l.globalCompositeOperation = "lighter"; glow(x, up, 24, "rgba(255,180,90,A)", 0.6); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + s.t * 1.5, r1 = 15 + 3 * Sin(s.t * 8 + i * 2.1); l.fillStyle = i % 2 != 0 ? "#ffc070" : "#fff0c8"; for (double r = 12; r < r1; r += 2) l.fillRect(Round(x + Cos(a) * r), Round(up + Sin(a) * r), 2, 2); }
            spr("pyt", P.t < 0.35 ? pytSpin(P.t * 40, true) : PYTTILT[(int)Floor(P.t * 6) & 7], x + sh, up, false, late && Floor(P.t * 12) % 3 == 0);
            return;
          }
          if (P.st == "lie") { double r = P.t < 0.4 ? Sin(P.t / 0.4 * PI) * 4 : 0; pxEllipse(l, x, y + 10, 7, 2.5, "rgba(24,4,12,0.45)"); spr("pyt", pytSpin(s.t * 6, true), x, y + 1 - r - Abs(Sin(s.t * 3)) * 3, false); return; }
          double kk = Min(1, P.t / P.air), d = Hypot(P.x1 - P.x0, P.y1 - P.y0), hi = P.st == "hop" ? 16 + d * 0.22 : P.st == "roll" ? 0 : 10 + d * 0.12, h0 = P.st == "fly" ? 4 : P.st == "roll" ? -4 : 12; bool roll = P.st == "roll";
          double z(double q) => h0 + 4 * hi * q * (1 - q) + (roll ? Abs(Sin(q * 9)) * 7 * (1 - q) : 0);
          pxEllipse(l, x, y + 10, 5, 2, "rgba(24,4,12,0.4)");
          pytTrail(P, X, Y, z, P.st == "home" ? 5 : 13);
          l.globalCompositeOperation = "lighter"; glow(x, y - z(kk), 18, "rgba(255,170,80,A)", P.st == "home" ? 0.3 : 0.65); l.globalCompositeOperation = "source-over";
          spr("pyt", pytSpin(P.t * 34, true), x, y - z(kk), P.x1 < P.x0);
        }
        // the coin he tosses in his palm while it can buy off a wound
        static void pytHand(Game s, double sx, double sy)
        {
          if (s.pyt != null || s.pytT > 0) return;
          var h = s.hero; double dir = h.facing < 0 ? -1 : 1, q = s.t * 1.15 % 1, up = q < 0.7 ? 4 * 17 * (q / 0.7) * (1 - q / 0.7) : 0, x = sx + dir * 11, y = sy + 1 - up;
          l.globalCompositeOperation = "lighter"; glow(x, y, 11, "rgba(255,170,80,A)", 0.5); l.globalCompositeOperation = "source-over";
          spr("pyt", q < 0.7 ? pytSpin(q * 34, false) : 8, x, y, dir < 0);
          if (q > 0.3 && q < 0.42) { double u = Round(x + 3), v = Round(y - 3); l.fillStyle = "#ffffff"; l.fillRect(u - 3, v, 7, 1); l.fillRect(u, v - 3, 1, 7); }
        }
        // the ransom, the holder felled, the heads it rings on, the change
        static void pytFx(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "pytpay") {   // the blow stops at a ring of copper light
              l.globalAlpha = 1 - q; l.globalCompositeOperation = "lighter"; glow(x, y, 34 * (1 - q) + 10, "rgba(255,180,90,A)", 0.8); l.globalCompositeOperation = "source-over";
              for (int i = 0; i < 2; i++) { double m = i == 0 ? -3 : 0; l.strokeStyle = i == 0 ? "#b8541e" : "#fff0c8"; l.lineWidth = i == 0 ? 3 : 2; l.beginPath(); l.ellipse(x, y + 1, Max(1, 14 + 22 * e + m), Max(1, 17 + 20 * e + m), 0, 0, PI * 2); l.stroke(); }
              for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + 0.2, r = 16 + 30 * e; l.fillStyle = i % 2 != 0 ? "#e88a3a" : "#ffe08a"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r) - 1, 3, 3); }
            } else if (f.type == "pytfree") {
              l.globalAlpha = 1 - q; for (int i = 0; i < 16; i++) { double a = i / 16.0 * PI * 2, r = 8 + 26 * e; l.fillStyle = i % 2 != 0 ? "#ffc070" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 6 + Sin(a) * r * 0.8) - 1, 3, 3); }
            } else if (f.type == "pythit") {   // it rings on the skull: a star, arcs of sound
              l.globalAlpha = 1 - q * q; double n = 4 + Round(5 * (1 - q)), u = Round(x), v = Round(y - 3), N = Min(6, f.n);
              if (q < 0.6) { l.fillStyle = "#fff0c8"; l.fillRect(u - n, v - 1, n * 2 + 1, 2); l.fillRect(u - 1, v - n, 2, n * 2 + 1); l.fillStyle = "#ffffff"; l.fillRect(u - 2, v - 2, 5, 5); }
              l.strokeStyle = "#ffc070"; l.lineWidth = 2; for (int m = 0; m < 2; m++) for (int g = -1; g <= 1; g += 2) { l.beginPath(); l.arc(x, v, 9 + m * 5 + 6 * e, g < 0 ? PI - 0.5 : -0.5, g < 0 ? PI + 0.5 : 0.5); l.stroke(); }
              for (int i = 0; i < 3 + N; i++) { double a = -PI / 2 + (i - (2 + N) / 2) * 0.42, r = 6 + 20 * e; l.fillStyle = i % 2 != 0 ? "#e88a3a" : "#ffe08a"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(v + Sin(a) * r + 12 * q * q) - 1, 3, 3); }
            } else if (f.type == "pytback") {   // into his palm; with the change, a shower of small gold
              bool n = f.n > 0; l.globalAlpha = 1 - q; l.globalCompositeOperation = "lighter"; glow(x, y, (n ? 30 : 14) * (1 - q) + 8, "rgba(255,190,90,A)", n ? 0.75 : 0.4); l.globalCompositeOperation = "source-over";
              if (n) for (int i = 0; i < 8 + f.n * 2; i++) { double a = -PI / 2 + (hash(i, 11) - 0.5) * 2.6, r = (14 + 22 * hash(i, 12)) * e, u = Round(x + Cos(a) * r), v = Round(y + 2 + Sin(a) * r + 26 * q * q); l.fillStyle = "#4a2408"; l.fillRect(u - 2, v - 2, 5, 5); l.fillStyle = i % 2 != 0 ? "#ffd65a" : "#ffb03a"; l.fillRect(u - 1, v - 2, 3, 5); l.fillRect(u - 2, v - 1, 5, 3); l.fillStyle = "#fff6c8"; l.fillRect(u - 1, v - 1, 1, 2); }
            }
            l.globalAlpha = 1;
          }
        }
    }
}
