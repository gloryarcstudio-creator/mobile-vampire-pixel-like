// render.js: Мумия-размотайка (C406): mumFrame, mumFlip, mumHand, mumPath, mumStrip, mumGround, mumAir, mumFx, mumBind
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
        // `mumHand`: where the bandage leaves her; `mumPath`: its points on the screen, sagging to the ground when loose, straight and trembling when taut; `mumStrip`: linen along them, or its shade on the sand; `mumGround`: that shade and the
        // ring a turn of hers sweeps; `mumAir`: the bandage, its turns paid out (a row of pips at his foot), drops off the shy one; `mumBind`: what is wound on the hero
        const double MUM_LIFT = 9;
        static double mumFrame(Game s, Foe a, bool ice)
        {
          var K = ENEMIES["mummy"].wrap; double t = ice ? 0 : s.t;
          if (!T(a.state)) return Floor(t * 3.6 + a.phase) % 4;
          if (a.state == "mumaim") return 4 + Floor(t * 9) % 2;
          if (a.state == "mumfly" || a.state == "mumreel") return 6;
          if (a.state == "mumtied") return s.mumTaut ? 7 + (a.mumN < K.coils * 0.4 ? 0 : a.mumN < K.coils * 0.8 ? 4 : 8) + Floor(t * 15) % 4 : Floor(t * 10) % 4;
          if (a.state == "mumglee") return 19 + Floor(t * 6) % 2;
          if (a.state == "mumbare") return 21 + (a.stateT > K.bare - K.shy ? 1 : Floor(t * 12) % 4);
          return 25 + Floor(t * 9) % 2;
        }
        static bool mumFlip(Game s, Foe a) => T(a.state) ? !(a.state == "mumtied" && s.mumTaut) && a.cdx < 0 : s.hero.x < a.x;
        static (double, double) mumHand(Game s, Foe e, Func<double, double> X, Func<double, double> Y) { double z = e.elite ? 1.7 : 1, m = e.cdx < 0 ? -1 : 1; bool top = e.state == "mumtied" && s.mumTaut; return (X(e.x) + (top ? 0 : m * 11 * z), Y(e.y) - (top ? 6 : 11) * z); }
        static List<(double, double)> mumPath(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; var K = ENEMIES["mummy"].wrap; double foot = CONFIG.bog.foot; var (x0, y0) = mumHand(s, e, X, Y); var L = new List<(double, double)>();
          if (e.state == "mumtied") {
            double x1 = X(h.x), y1 = Y(h.y + foot) - 2, d = Or(Hypot(x1 - x0, y1 - y0), 1), n = Max(2, Ceil(d / 6)), nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
            for (int i = 0; i <= n; i++) {
              double q = i / n, w = s.mumTaut ? Sin(q * 20 - s.t * 60) * 1.3 * Sin(q * PI) : Sin(q * 9 + s.t * 5) * 4 * Sin(q * PI), g = s.mumTaut ? 0 : Sin(Min(1, q * 1.6) * PI / 2) * Sin(q * PI) * 11;
              L.Add((x0 + (x1 - x0) * q + nx * w, y0 + (y1 - y0) * q + ny * w + g));
            }
            return L;
          }
          {
            double u = e.state == "mumfly" ? 1 - e.stateT / K.fly : e.stateT / K.reel, x1 = X(e.mumX), y1 = Y(e.mumY) - 2; const int n = 12;   // flung out, or drawn in along the sand
            for (int i = 0; i <= n; i++) { double q = i / (double)n * Max(0.05, u), z = e.state == "mumfly" ? Sin(q * PI) * 20 + (i == n ? 2 : 0) : 0; L.Add((x0 + (x1 - x0) * q + Sin(i * 1.3 + s.t * 22) * 2.4 * q, y0 + (y1 - y0) * q - z + Cos(i * 1.1 + s.t * 18) * 1.6 * q)); }
          }
          return L;
        }
        static void mumStrip(List<(double, double)> L, bool shade)
        {
          for (int p = 0; p < (shade ? 1 : 3); p++) {
            int k = 0;
            for (int i = 1; i < L.Count; i++) {
              var (x0, y0) = L[i - 1]; var (x1, y1) = L[i]; double n = Max(1, Round(Max(Abs(x1 - x0), Abs(y1 - y0)) / 2));
              for (int j = 0; j < n; j++, k++) {
                double x = Round(x0 + (x1 - x0) * j / n), y = Round(y0 + (y1 - y0) * j / n);
                if (shade) { l.fillRect(x - 1, y + 8, 3, 2); continue; }
                if (p == 0) { l.fillStyle = "#3c2c34"; l.fillRect(x - 2, y - 2, 5, 6); } else if (p == 1) { l.fillStyle = k % 5 == 0 ? "#b49c76" : "#fff8e2"; l.fillRect(x - 1, y - 1, 3, 3); } else { l.fillStyle = k % 5 == 0 ? "#8a7454" : "#d8c8a2"; l.fillRect(x - 1, y + 2, 3, 1); }
              }
            }
          }
        }
        static bool mumLine(Foe e) => !e.dead && !e.under && e.lasso == null && (e.state == "mumtied" || e.state == "mumfly" || e.state == "mumreel");
        static void mumGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var e in s.enemies) {
            if (!T(ENEMIES[e.type].wrap)) continue;
            if (mumLine(e)) { l.fillStyle = "rgba(50,24,30,0.3)"; mumStrip(mumPath(s, e, X, Y), true); }
            if (!e.dead && e.state == "mumtied" && s.mumTaut) {   // as far as her elbows reach
              double R = (ENEMIES["mummy"].wrap.top + (e.elite ? 5 : 0)) * PPU, x = X(e.x), y = Y(e.y) + 8;
              for (int i = 0; i < 26; i++) { double a = i / 26.0 * PI * 2 + s.t * 7, k = (i % 13) / 13.0; l.globalAlpha = 0.25 + 0.6 * k; l.fillStyle = i % 3 != 0 ? "#fff3d0" : "#8a5f3a"; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * 0.72) - 1, k > 0.6 ? 4 : 3, 2); }
              for (int i = 0; i < 12; i++) { double q = (s.t * 2.6 + hash(i, 61)) % 1, a = hash(i, 17) * 6.3 + q * 2; l.globalAlpha = (1 - q) * 0.8; l.fillStyle = i % 2 != 0 ? "#e8cc92" : "#9c7646"; l.fillRect(Round(x + Cos(a) * (8 + q * 26)), Round(y + 2 + Sin(a) * (4 + q * 14) - Sin(q * 3) * 6), 2, 2); }
              l.globalAlpha = 1;
            }
          }
        }
        static void mumAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; var K = ENEMIES["mummy"].wrap;
          if (s.mumSw > 0 && !s.over) mumBind(s, Round(X(h.x)), Round(Y(h.y)));
          foreach (var e in s.enemies) {
            if (e.dead || e.under) continue;
            if (e.mumHa > s.t) wepHaha(s, X(e.x), Y(e.y) - 14, e.id % 71, 1, 14);
            if (!T(ENEMIES[e.type].wrap)) continue;
            if (mumLine(e)) mumStrip(mumPath(s, e, X, Y), false);
            double x = X(e.x), y = Y(e.y) - MUM_LIFT;
            if (e.state == "mumtied") {
              double u = Round(X(h.x)), v = Round(Y(h.y)) + 19, w = K.coils * 4 + 1, w2 = Floor(w / 2);   // how many turns are off her already
              l.fillStyle = "#2a1a24"; l.fillRect(u - w2 - 1, v - 1, w + 1, 6);
              for (int i = 0; i < K.coils; i++) { l.fillStyle = i < e.mumN ? "#ffe27a" : i == e.mumN && s.mumTaut && Floor(s.t * 10) % 2 != 0 ? "#fff8e2" : "#6a5560"; l.fillRect(u - w2 + i * 4, v, 3, 4); }
              if (!s.mumTaut && Floor(s.t * 5) % 2 != 0) {   // run that way
                double d = Or(Hypot(h.x - e.x, h.y - e.y), 1), ax = (h.x - e.x) / d, ay = (h.y - e.y) / d;
                for (int j = 0; j < 2; j++) for (int i = -3; i <= 3; i++) { double q = 24 + j * 6 - Math.Abs(i) * 1.5; l.fillStyle = "#2a1a24"; l.fillRect(Round(X(h.x) + ax * q - ay * i * 1.8) - 2, Round(Y(h.y) + ay * q + ax * i * 1.8) - 2, 5, 5); }
                for (int j = 0; j < 2; j++) for (int i = -3; i <= 3; i++) { double q = 24 + j * 6 - Math.Abs(i) * 1.5; l.fillStyle = "#ffe27a"; l.fillRect(Round(X(h.x) + ax * q - ay * i * 1.8) - 1, Round(Y(h.y) + ay * q + ax * i * 1.8) - 1, 3, 3); }
              }
            } else if (e.state == "mumbare") for (int i = 0; i < 4; i++) { double q = (s.t * 2.2 + i / 4.0) % 1, m = i % 2 != 0 ? 1 : -1; l.globalAlpha = 1 - q; l.fillStyle = i > 1 ? "#bfe8ff" : "#ffffff"; l.fillRect(Round(x + m * (7 + q * 9)), Round(y - 14 - Sin(q * 3) * 7), 2, 3); l.globalAlpha = 1; }   // in a cold sweat
          }
          foreach (var f in s.fx) if (f.type.StartsWith("mum", StringComparison.Ordinal)) mumFx(s, f, X, Y);
        }
        static void mumFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y); var h = s.hero;
          if (f.type == "mumsnap") { for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, r = 16 - 11 * e; l.globalAlpha = Min(1, (1 - q) * 3); l.fillStyle = i % 2 != 0 ? "#fff8e2" : "#cdbb94"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 2 + Sin(a) * r * 0.6) - 1, 3, 3); } l.globalAlpha = 1; return; }
          if (f.type == "mumcoil") {   // linen whips round
            double R = f.r * PPU; l.globalAlpha = (1 - q) * 0.95;
            for (int j = 0; j < 2; j++) for (int i = 0; i < 16; i++) { double a = f.n * 1.9 + j * PI + e * 3.4 + i * 0.1, r = R * (0.45 + 0.6 * e), t = i / 16.0; l.fillStyle = t > 0.6 ? "#ffffff" : "#eadcb8"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 4 + Sin(a) * r * 0.72) - 1, 2 + Round(t * 3), 2 + Round(t * 2)); }
            l.globalAlpha = 1; return;
          }
          void scraps(int n, double r, double up) { for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + hash(i, 31), d = r * (0.5 + hash(i, 57) * 0.6) * e, t = Sin(s.t * 18 + i * 2); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#4a3840"; l.fillRect(Round(x + Cos(a) * d) - 3, Round(y - up + Sin(a) * d * 0.8 + q * q * 12) - 1, 7, t > 0 ? 4 : 3); l.fillStyle = i % 3 != 0 ? "#fff8e2" : "#cdbb94"; l.fillRect(Round(x + Cos(a) * d) - 2, Round(y - up + Sin(a) * d * 0.8 + q * q * 12), 5, t > 0 ? 2 : 1); } l.globalAlpha = 1; }
          if (f.type == "mumtear") { scraps(14, 30, 4); return; }
          scraps(10, 24, 10);   // mumgift: the whole bandage, rolled up, is his
          double k = Min(1, q * 1.15), u = k * k * (3 - 2 * k); spr("mumroll", 0, Round(x + (X(h.x) - x) * u), Round(y - 10 + (Y(h.y) - 6 - y + 10) * u - Sin(u * PI) * 34), false);
        }
        static readonly double[] MUM_W = { 5, 6, 6, 5, 4 };
        static void mumBind(Game s, double sx, double sy)
        {
          if (s.mumHold > 0) { double w = Round(Sin(s.t * 34) * 1.2); spr("mumswad", 1, sx + w, sy + 6, false); return; }
          double n = Ceil(s.mumSw * 5);
          for (int i = 0; i < n; i++) {
            double y = sy + 8 - i * 3, w = MUM_W[i], part = i == n - 1 ? s.mumSw * 5 - i : 1, m = Round((w * 2 + 1) * part);
            l.fillStyle = "#4a3840"; l.fillRect(sx - w - 1, y - 1, m + 2, 5); for (int j = 0; j < m; j++) { double b = Round(Sin(j / (w * 2) * PI)); l.fillStyle = j % 6 == 5 ? "#cdbb94" : "#fff8e2"; l.fillRect(sx - w + j, y + b - (i % 2 != 0 ? 0 : 1) + 1, 1, 2); l.fillStyle = "#b49c76"; l.fillRect(sx - w + j, y + b - (i % 2 != 0 ? 0 : 1) + 3, 1, 1); }
          }
        }
    }
}
