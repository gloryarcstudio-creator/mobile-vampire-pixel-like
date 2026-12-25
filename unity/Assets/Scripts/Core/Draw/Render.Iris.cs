// render.js: Радуга (C327): irisArc, irisSpan, irisGround, irisAir, irisFrog, irisAura, irisFx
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
        // the seven colours, the outer one first (dark, body, light): IRIS in sprites.js
        static readonly string[][] IRIS = { new[] { "#7a1024", "#e8364a", "#ff9a90" }, new[] { "#7e3408", "#f27a24", "#ffc078" }, new[] { "#7a5a08", "#f2c42c", "#fff0a0" }, new[] { "#125a24", "#3cc04c", "#b0f59a" }, new[] { "#0c5a6a", "#34b8d8", "#b4f4ff" }, new[] { "#1c2a7e", "#4a6cec", "#b0c8ff" }, new[] { "#4a1a72", "#a452dc", "#e6b8ff" } };
        const double IRIS_BAND = 2.6;
        struct IrisBow { public double x0, y0, x1, y1, cx, hw, H, m; }
        static IrisBow irisArc(Iris k, Func<double, double> X, Func<double, double> Y) { double x0 = X(k.ax), y0 = Y(k.ay), x1 = X(k.bx), y1 = Y(k.by), hw = Max(12, Abs(x1 - x0) / 2); return new IrisBow { x0 = x0, y0 = y0, x1 = x1, y1 = y1, cx = (x0 + x1) / 2, hw = hw, H = 34 + hw * 0.62, m = x1 < x0 ? -1 : 1 }; }
        static (double, double) irisSpan(Iris k) {   // from where to where it stands: it grows out of the foot that drinks, and goes the same way
          var C = CONFIG.omen.iris;
          return k.st == "rise" ? (0, 1 - Pow(1 - k.t / C.rise, 2)) : k.st == "fade" && k.t > C.ride ? (Min(1, (k.t - C.ride) / C.fade), 1) : (0, 1);
        }
        static void irisGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.iris; var C = CONFIG.omen.iris;
          if (k.st == "rest") return;
          var A = irisArc(k, X, Y); var (q0, q1) = irisSpan(k); double sq = C.squash; bool live = k.st == "drink";
          if (q0 < 0.05) {   // the pool under the foot that drinks, whirling in
            double R = C.r * PPU * (k.st == "rise" ? k.t / C.rise : k.st == "fade" ? Max(0, 1 - k.t / C.ride) : 1);
            l.fillStyle = "rgba(20,34,92,0.4)"; l.beginPath(); l.ellipse(A.x0, A.y0, R, R * sq, 0, 0, PI * 2); l.fill();
            for (int i = 0; i < 7; i++) {
              double a = s.t * (live ? 4.4 : 2) + i * 0.9, r = R * (0.32 + i * 0.1);
              l.strokeStyle = IRIS[i][1]; l.globalAlpha = 0.75; l.lineWidth = 1.5; l.beginPath(); l.ellipse(A.x0, A.y0, r, r * sq, 0, a, a + 2.1); l.stroke();
            }
            l.globalAlpha = 1;
            if (live) for (int i = 0; i < 9; i++) { double q = (s.t * 0.9 + i / 9.0) % 1, a = i * 2.4 + q * 2.4, r = R * C.draw * (1 - q); l.globalAlpha = Min(1, q * 3) * 0.9; l.fillStyle = IRIS[i % 7][2]; l.fillRect(Round(A.x0 + Cos(a) * r), Round(A.y0 + Sin(a) * r * sq), 2, 1); }
            l.globalAlpha = 1;
          }
          if (q1 > 0.97 && q0 < 1) {   // …and under the one that pours, rings running out
            for (int i = 0; i < 3; i++) { double q = (s.t * 0.8 + i / 3.0) % 1, r = 8 + q * 26; l.globalAlpha = (1 - q) * 0.7 * (1 - q0); l.strokeStyle = IRIS[(i * 2 + 2) % 7][2]; l.lineWidth = 1.5; l.beginPath(); l.ellipse(A.x1, A.y1, r, r * sq, 0, 0, PI * 2); l.stroke(); }
            l.globalAlpha = 1;
          }
          if (!k.passed && k.st != "fade") {   // the way under it: coloured lights on the ground from foot to foot
            const int n = 15;
            for (int i = 1; i < n; i++) { double q = i / (double)n; if (q > q1) break; bool on = Floor(s.t * 9) % n == i; double x = Round(A.x0 + (A.x1 - A.x0) * q), y = Round(A.y0 + (A.y1 - A.y0) * q); l.globalAlpha = on ? 1 : 0.6; l.fillStyle = "rgba(12,8,30,0.5)"; l.fillRect(x - 2, y + 1, 5, 1); l.fillStyle = on ? "#ffffff" : IRIS[i % 7][2]; l.fillRect(x - 1, y - 1, 3, 2); l.fillRect(x, y - 2, 1, 1); }
            l.globalAlpha = 1;
          }
        }
        static void irisAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.iris; var C = CONFIG.omen.iris;
          if (k.st == "rest") return;
          var A = irisArc(k, X, Y); var (q0, q1) = irisSpan(k);
          double @base(double x) { double q = (x - A.x0) / Or(A.x1 - A.x0, 1); return A.y0 + (A.y1 - A.y0) * Max(0, Min(1, q)); }
          double top(double x, int b) { double hw = A.hw + 9 - b * IRIS_BAND, t = (x - A.cx) / hw; return Abs(t) >= 1 ? 1e9 : @base(x) - (A.H + 9 - b * IRIS_BAND) * Sqrt(1 - t * t); }
          double lo = Round(Max(-2, A.cx - A.hw - 9)), hi = Round(Min(W + 2, A.cx + A.hw + 9));
          double hx = X(s.hero.x), hy = Y(s.hero.y) - 2;
          double thin(double x, double y) => Min(1, 0.28 + 0.72 * Max(0, (Hypot(x - hx, y - hy) - 12) / 12));   // thin where it stands before the hero
          for (int b = 0; b < 7; b++) {
            l.fillStyle = IRIS[b][1];
            for (double x = lo; x < hi; x += 2) {
              double q = Max(0, Min(1, (A.m > 0 ? x + 1 - (A.cx - A.hw) : A.cx + A.hw - x - 1) / (A.hw * 2)));
              if (q < q0 || q > q1) continue;
              double y = Round(top(x + 1, b)), y2 = Round(Min(@base(x + 1), top(x + 1, b + 1)));
              if (y2 > y) { l.globalAlpha = 0.62 * thin(x + 1, (y + y2) / 2); l.fillRect(x, y, 2, y2 - y); }
            }
          }
          l.globalAlpha = 1;
          for (int i = 0; i < 6; i++) {   // light running along it
            double q = (s.t * 0.7 + i / 6.0) % 1; if (q < q0 || q > q1) continue;
            double a = q * PI, x = A.cx - A.m * Cos(a) * (A.hw + 1), y = @base(x) - Sin(a) * (A.H + 1) + (i % 3 - 1) * 5; l.fillStyle = "#ffffff"; l.globalAlpha = 0.8; l.fillRect(Round(x), Round(y), 2, 1); l.fillRect(Round(x), Round(y) - 1, 1, 3);
          }
          l.globalAlpha = 1;
          foreach (var e in s.enemies) if (e.irisT > 0 && e.irisN == k.id && !e.dead) {   // up as they were, down as frogs
            double q = Min(1, e.irisT / C.ride), a = q * PI, x = A.cx - A.m * Cos(a) * A.hw, y = @base(x) - Sin(a) * A.H, c = e.irisK % 7;
            if (q < 0.5) spr(T(e.spr) ? e.spr : ENEMIES[e.type].sprite, 0, x, y, Floor(e.irisT * 14) % 2 == 0, null, thin(x, y));
            else spr("frog", c * 4 + 2 + Floor(e.irisT * 12) % 2, x, y, A.m < 0, null, thin(x, y));
            if (e.elite) spr("frogcrown", 0, x, y - 10);
            if (Abs(q - 0.5) < 0.09) { l.globalCompositeOperation = "lighter"; glow(x, y, 16, "rgba(255,255,255,A)", 0.7 * (1 - Abs(q - 0.5) / 0.09)); l.globalCompositeOperation = "source-over"; }
          }
          if (q1 > 0.97) for (int i = 0; i < 8; i++) { double q = (s.t * 1.7 + i / 8.0) % 1, x = A.x1 + (hash(i, 5) - 0.5) * 22; l.globalAlpha = 0.8 * (1 - q0); l.fillStyle = IRIS[i % 7][2]; l.fillRect(Round(x), Round(A.y1 - 42 * (1 - q)), 1, 3); }   // water falling off its end
          l.globalAlpha = 1;
        }
        static void irisFrog(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.iris; bool air = e.frogH > C.hop / 2, late = e.frogT < 1 && Floor(s.t * 12) % 2 == 0; double u = air ? (e.frogH - C.hop / 2) / (C.hop / 2) : 0, up = air ? Sin(u * PI) * 11 : 0, x = X(e.x), y = Y(e.y) + 4;
          if (x < -20 || y < -30 || x > W + 20 || y > H + 20) return;
          int fr = air ? (u < 0.5 ? 2 : 3) : Sin(s.t * 6 + e.id) > 0.5 ? 1 : 0;
          shadow(x, y + 6, 13 - up * 0.4);
          spr("frog", e.frogC * 4 + fr, x, y - 1 - up, air && e.frogX < 0, e.flash > 0 || late ? "white" : null);
          if (e.elite) spr("frogcrown", 0, x + (air ? (e.frogX < 0 ? -4 : 4) : 0), y - 9 - up);
        }
        static void irisAura(Game s, double sx, double sy) {   // he has run under it: seven lights going round him
          double k = Min(1, s.irisMight / 1.2);
          l.globalCompositeOperation = "lighter"; glow(sx, sy + 2, 16, "rgba(220,200,255,A)", (0.24 + 0.06 * Sin(s.t * 5)) * k); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 7; i++) for (int j = 0; j < 4; j++) { double a = s.t * 4.2 + i / 7.0 * PI * 2 - j * 0.14, x = Round(sx + Cos(a) * 13), y = Round(sy + 5 + Sin(a) * 6 - i % 2 * 2); l.globalAlpha = k * (1 - j * 0.25); l.fillStyle = IRIS[i][j != 0 ? 1 : 2]; l.fillRect(x, y, j != 0 ? 1 : 2, j != 0 ? 1 : 2); }
          l.globalAlpha = 1;
        }
        static void irisFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y);
          if (f.type == "irispass") {
            double e = 1 - (1 - k) * (1 - k);
            l.globalCompositeOperation = "lighter"; glow(x, y - 4, 20 + 30 * e, "rgba(230,220,255,A)", 0.7 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 7; i++) { double R = 12 + 30 * e - i * 2; if (R <= 0) continue; l.globalAlpha = 1 - k; l.strokeStyle = IRIS[i][1]; l.lineWidth = 1.5; l.beginPath(); l.ellipse(x, y + 6, R, R * 0.6, 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2, v = 10 + 26 * e; l.fillStyle = IRIS[i % 7][2]; l.fillRect(Round(x + Cos(a) * v), Round(y - 14 * e + Sin(a) * v * 0.6), 2, 2); }
            l.globalAlpha = 1;
            return;
          }
          var C = IRIS[(int)f.n];
          if (f.type == "irisback") for (int i = 0; i < 6; i++) { double a = i * 1.05, d = 3 + k * 9, r = 4 * (1 - k); l.globalAlpha = 0.85 * (1 - k); l.fillStyle = i % 2 != 0 ? "#ffffff" : C[2]; l.fillRect(Round(x + Cos(a) * d - r / 2), Round(y - 3 + Sin(a) * d * 0.7 - r / 2), Ceil(r), Ceil(r)); }
          else {   // a splash where it falls
            l.globalAlpha = 1 - k; l.strokeStyle = C[2]; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 8, 3 + 9 * k, (3 + 9 * k) * 0.5, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { double a = -PI / 2 + (i - 2.5) * 0.45; l.fillStyle = C[i % 2 + 1]; l.fillRect(Round(x + Cos(a) * 14 * k), Round(y + 7 + Sin(a) * 16 * k + 22 * k * k), 1, 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
