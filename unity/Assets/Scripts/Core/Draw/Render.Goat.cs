// render.js: Коза-дереза (C347): goatPose, goatGround, goatAir, goatBells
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
        static double goatPose(Game s) {   // her frame while her horns are down (6–9), at the toss (10) and as she stamps, −1 as any hero
          var G = s.goat; if (G == null || s.hero.fly != null) return -1;
          if (s.t - G.at < 0.2) return 10;
          if (G.hoof > 0) return Floor(s.t * 17) % 4;
          return goatDown(s) ? 6 + Floor(s.t * 13) % 4 : -1;
        }
        static bool goatDown(Game s) => s.goat.run >= CONFIG.hero.goat.least && !(s.goat.rest > 0) && s.hero.moving;
        // the way before her while the horns are down, dust from under her hooves, the prints and cracks of her stamping
        static void goatGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var G = s.goat; var K = CONFIG.hero.goat; var h = s.hero; double x = X(h.x), y = Y(h.y) + 11;
          if (!s.over && h.fly == null && goatDown(s)) {
            double k = (G.run - K.least) / (K.most - K.least), g = Or(Hypot(G.ux, G.uy), 1), ux = G.ux / g, uy = G.uy / g, n = 3 + Floor(k * 4 + 1e-6);
            for (int i = 0; i < n; i++) {   // arrowheads on the ground the way the foe will fly, more of them the longer her run
              double q = (s.t * 2.6 + i / n) % 1, d = 24 + (i + (s.t * 5) % 1) * 11, a = Min(1, Min((n - i - (s.t * 5) % 1) / 1.5, (i + (s.t * 5) % 1) / 0.6)) * (0.5 + 0.3 * k);
              if (a <= 0) continue;
              for (int j = -5; j <= 5; j++) { double b = d - Math.Abs(j) * 1.1, u = x + ux * b - uy * j, v = y - 6 + (uy * b + ux * j) * 0.9; l.globalAlpha = a * 0.6; l.fillStyle = "#5a1030"; l.fillRect(Round(u) - 2, Round(v), 4, 4); l.globalAlpha = a; l.fillStyle = q < 0.25 ? "#ffffff" : k >= 1 ? "#ffe27a" : "#ff9ab8"; l.fillRect(Round(u) - 1, Round(v), 3, 2); }
            }
            for (int i = 0; i < 6; i++) { double q = (s.t * 2.4 + i / 6.0) % 1, z = hash(i, Floor(s.t * 2.4 + i / 6.0)); l.globalAlpha = 0.55 * (1 - q); pxEllipse(l, x - ux * (6 + q * 22) + (z - 0.5) * 8, y - uy * (6 + q * 22) * 0.9 - q * 7, 1.5 + q * 3.5, 1.2 + q * 2.6, i % 2 != 0 ? "#e8d8b8" : "#b8a488"); }
            l.globalAlpha = 1;
          }
          foreach (var f in s.fx) if (f.type == "goatstamp") {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), u = X(f.x), v = Y(f.y) + 9, r = f.r * PPU;
            l.globalAlpha = 1 - q * q;
            for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + hash(i, 9), d = 5; for (int j = 0; j < 8; j++) { l.fillStyle = j < 3 ? "#1c0c10" : "#3a1c18"; l.fillRect(Round(u + Cos(a) * d) - (j < 3 ? 1 : 0), Round(v + Sin(a) * d * 0.82), j < 3 ? 3 : 2, 2); a += (hash(i, j + 2) - 0.5) * 0.55; d += r * 0.1 * Min(1, e * 2); } }
            for (int i = 0; i < 14; i++) { double a = i * 2.39996, d = r * (0.25 + 0.65 * Sqrt((i + 0.5) / 14)), px = Round(u + Cos(a) * d), py = Round(v + Sin(a) * d * 0.82); if (d > r * e) continue; l.globalAlpha = 0.75 * (1 - q); l.fillStyle = "#2a1420"; l.fillRect(px - 3, py - 1, 2, 4); l.fillRect(px + 1, py - 1, 2, 4); l.fillStyle = "#ffd27a"; l.fillRect(px - 3, py - 2, 2, 1); l.fillRect(px + 1, py - 2, 2, 1); }   // cloven prints
            l.globalAlpha = 1;
          } else if (f.type == "goatland") {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), u = X(f.x), v = Y(f.y) + 6;
            for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2, d = (5 + f.r) * PPU * 0.9 * e; l.globalAlpha = 0.7 * (1 - q); pxEllipse(l, u + Cos(a) * d, v + Sin(a) * d * 0.7 - q * 4, 2 + 2.5 * e, 1.6 + 2 * e, i % 2 != 0 ? "#f0e2c4" : "#c4ae88"); }
            l.globalAlpha = 1;
          }
        }
        static readonly (double m, string c, double w)[] GOATRING = { (0, "#ffffff", 2), (-4, "#ff9ab8", 3), (-9, "#b0245e", 2) };
        // the tossed foe over the crowd, the blows
        static void goatAir(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) {
            var L = e.lasso;
            if (L == null || e.dead || L.ph != "butt" && L.ph != "mitfly" && L.ph != "kol") continue;
            var es = SP[ENEMIES[e.type].sprite][0]; double k = Min(1, L.t / L.air), x = X(e.x), y = Y(e.y) - lassoLift(e), w = es.w / 2.0;
            l.globalCompositeOperation = "lighter"; glow(x, y, w + 13, "rgba(255,196,120,A)", 0.6); l.globalCompositeOperation = "source-over";
            for (int j = 9; j >= 1; j--) {   // three streaks of air behind it
              double q = k - j * 0.045; if (q <= 0) continue;
              double px = X(L.x0 + (L.x1 - L.x0) * q), py = Y(L.y0 + (L.y1 - L.y0) * q) - GOAT_PEAK * 4 * q * (1 - q);
              l.globalAlpha = 0.95 - j * 0.09;
              for (int m = -1; m <= 1; m++) { double z = j > 5 ? 2 : j > 2 ? 3 : 4; l.fillStyle = m != 0 ? L.ph == "butt" ? "#ff9ab8" : L.ph == "kol" ? "#ffb43c" : "#ee5a5c" : "#fff2c0"; l.fillRect(Round(px - L.uy * m * w * 0.8) - 1, Round(py + L.ux * m * w * 0.8) - 1, z, z); }
            }
            l.globalAlpha = 1;
            var im = Floor(L.t * 14) % 2 != 0 ? es.f : es.n; double ang = Floor(L.t * 16) * PI / 2 * (L.ux < 0 ? -1 : 1);   // head over heels
            l.save(); l.translate(Round(x), Round(y)); l.rotate(ang); l.drawImage(im, -Floor(es.w / 2.0), -Floor(es.h / 2.0)); l.restore();
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q);
            if (f.type == "goatbutt") {   // a star where the horns struck, chips fly the way of the foe
              double x = X(f.x), y = Y(f.y) - 2, R = (T(f.n) ? 17 : 13) + 5 * f.k, a0 = Atan2(f.ny, f.nx);
              l.globalCompositeOperation = "lighter"; glow(x, y, R * 1.7, "rgba(255,190,110,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
              double m = Round(R * (q < 0.25 ? 1 : 1 - (q - 0.25) / 0.75));
              for (int i = 0; i < 8; i++) { double a = a0 + i * PI / 4, n = i % 2 != 0 ? m * 0.55 : i % 4 != 0 ? m * 0.8 : m; for (double j = 0; j < n; j += 1.5) { l.fillStyle = j < n * 0.4 ? "#ffffff" : j < n * 0.75 ? "#ffe27a" : "#ff7a4a"; double z = j < n * 0.4 ? 3 : 2; l.fillRect(Round(x + Cos(a) * j) - 1, Round(y + Sin(a) * j) - 1, z, z); } }
              l.globalAlpha = 1 - q;
              for (int i = 0; i < 9; i++) { double a = a0 + (hash(i, 6) - 0.5) * 1.5, d = (10 + 26 * hash(i, 2) + 14 * f.k) * e; l.fillStyle = i % 3 != 0 ? "#fff2c0" : "#ff9ab8"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d + q * q * 9), 2, 2); }
              l.globalAlpha = 1;
            } else if (f.type == "goatbowl") {   // knocked aside: a small star, two lines the way it went
              double x = X(f.x) + f.nx * 9 * e, y = Y(f.y) - 4 + f.ny * 9 * e, m = Round(7 * (1 - q));
              l.fillStyle = "#5a1030"; l.fillRect(Round(x) - m - 1, Round(y) - 1, m * 2 + 3, 3); l.fillRect(Round(x) - 1, Round(y) - m - 1, 3, m * 2 + 3);
              l.fillStyle = f.k % 2 != 0 ? "#ffe27a" : "#ffffff"; l.fillRect(Round(x) - m, Round(y), m * 2 + 1, 1); l.fillRect(Round(x), Round(y) - m, 1, m * 2 + 1); l.fillRect(Round(x) - 1, Round(y) - 1, 3, 3);
            } else if (f.type == "goatshot") shotBits(f, X, Y);
            else if (f.type == "goatstamp") {   // the ring runs out from her, clods fly up
              double x = X(f.x), y = Y(f.y) + 7, r = f.r * PPU;
              l.globalCompositeOperation = "lighter"; glow(x, y, 16 + r * e * 0.7, "rgba(255,140,170,A)", 0.5 * (1 - q)); l.globalCompositeOperation = "source-over";
              l.globalAlpha = 1 - q;
              foreach (var (m, c, w) in GOATRING) if (r * e + m > 2) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r * e + m, (r * e + m) * 0.82, 0, 0, PI * 2); l.stroke(); }
              for (int i = 0; i < 16; i++) { double a = i * 2.39996, d = r * (0.3 + 0.7 * hash(i, 3)) * e, u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.82 - Sin(Min(1, q * 1.3) * PI) * (8 + 12 * hash(i, 5))); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#2a1810"; l.fillRect(u - 1, v, 4, 3); l.fillStyle = i % 3 != 0 ? "#8a6040" : "#6a9a48"; l.fillRect(u, v - 1, 3, 2); }
              l.globalAlpha = 1;
            }
          }
        }
        // the bells over her head, one for each butt in a row
        static void goatBells(Game s, Func<double, double> X, Func<double, double> Y) {
          var G = s.goat; var K = CONFIG.hero.goat; var h = s.hero; if (G == null || h.fly != null) return;
          double x = Round(X(h.x)), y = Round(Y(h.y)) - 26, n = G.hoof > 0 ? K.row : G.row, left = K.lull - (s.t - G.at); bool down = goatDown(s);
          if (s.t < G.safe) {   // nobody can hurt her yet: sparks of the blow run round her
            double z = Min(1, (G.safe - s.t) / 0.25);
            for (int i = 0; i < 10; i++) for (int j = 0; j < 4; j++) { double a = i / 10.0 * PI * 2 + s.t * 7 - j * 0.12; l.globalAlpha = z * (1 - j * 0.23); l.fillStyle = j != 0 ? i % 2 != 0 ? "#ff7aa8" : "#ffe08a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * 19) - 1, Round(y + 27 + Sin(a) * 17) - 1, j != 0 ? 2 : 3, j != 0 ? 2 : 3); }
            l.globalAlpha = 1;
          }
          if (down && G.run >= K.most) { l.globalCompositeOperation = "lighter"; glow(x + (h.facing < 0 ? -12 : 12), y + 21, 13, "rgba(255,214,120,A)", 0.42 + 0.14 * Sin(s.t * 16)); l.globalCompositeOperation = "source-over"; }
          if (!T(n) && !down) return;
          if (T(n) && left < 2 && Floor(s.t * 8) % 2 != 0) return;   // it is about to be forgotten
          for (int i = 0; i < K.row; i++) {
            bool on = i < n; double u = x - 8 + i * 7, v = y + (on && (down || G.hoof > 0) ? Round(Sin(s.t * 22 + i * 2)) : 0);
            l.fillStyle = "#1c0c18"; l.fillRect(u - 1, v - 1, 5, 5); l.fillRect(u - 2, v + 1, 7, 4);
            l.fillStyle = on ? "#ffcf4e" : "#5a4a5e"; l.fillRect(u, v, 3, 2); l.fillRect(u - 1, v + 2, 5, 2);
            l.fillStyle = on ? "#fff6c8" : "#7e6c80"; l.fillRect(u, v, 1, 3); l.fillStyle = on ? "#b0245e" : "#2e2434"; l.fillRect(u + 1, v + 4, 1, 1);
          }
        }
    }
}
