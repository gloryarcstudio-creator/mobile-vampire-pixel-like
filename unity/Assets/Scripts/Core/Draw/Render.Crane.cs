// render.js: Журавлиный клин (C354): craneDir, craneFlap, craneChevron, craneGround, craneAir, craneFx
using System;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // `craneGround`: the birds' shadows, a golden ring round the leader's with the way it goes, the road they are about to clear and the wind over it;
        // `craneAir`: the birds themselves, over the crowd; `craneFx`: feathers
        static double craneDir(double a) => ((Round(a / (PI / 8)) % 16) + 16) % 16;
        static double craneFlap(Game s, Crane k, int i) => Floor(s.t * (k.st == "fly" ? 9 : k.st == "road" ? 16 : 13) + 60 - Ceil(i / 2.0) * 0.8) % 6;   // those behind beat a little later
        static void craneChevron(double x, double y, double a, double r, string c, double w) {
          double q = Cos(a), u = Sin(a); (double, double) at(double f, double m) => (x + f * q - m * u, y + (f * u + m * q) * 0.8);
          l.strokeStyle = c; l.lineWidth = w; l.beginPath(); var (x0, y0) = at(-r * 0.7, -r); l.moveTo(x0, y0); var (x1, y1) = at(0, 0); l.lineTo(x1, y1); var (x2, y2) = at(-r * 0.7, r); l.lineTo(x2, y2); l.stroke();
        }
        static void craneGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.crane; var C = CONFIG.omen.crane;
          if (k.st == "rest") return;
          double a = Atan2(k.uy, k.ux);
          if (k.st == "fly") {
            double q = Min(1, k.t / 0.4), x = Round(X(k.x)), y = Round(Y(k.y)), r = C.pass.reach * PPU, p = 0.5 + 0.5 * Sin(s.t * 6);
            for (int i = 0; i < 6; i++) {   // the way it goes, running on ahead
              double d = r + 12 + ((i + s.t * 2.2) % 6) * 20, e = (d - r) / 132;
              l.globalAlpha = q * Min(1, Min(e * 6, (1 - e) * 2)); craneChevron(x + k.ux * d, y + k.uy * d, a, 8, "#5a3c10", 5); craneChevron(x + k.ux * d, y + k.uy * d, a, 8, "#ffe08a", 2);
            }
            l.globalAlpha = q; pxEllipse(l, x, y, r, r * 0.8, $"rgba(255,206,90,{(0.26 + 0.1 * p).toFixed(3)})");
            l.strokeStyle = "#5a3c10"; l.lineWidth = 4; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = p > 0.5 ? "#fff2c0" : "#ffd45a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.stroke();
          } else if (k.st == "form") {   // the road it will clear
            double x = X(k.birds[0].x), y = Y(k.birds[0].y), q = Min(1, k.t / 0.25);
            for (int i = 0; i < 5; i++) { l.globalAlpha = q * (1 - i / 5.5) * (0.55 + 0.45 * Sin(s.t * 14 - i * 1.3)); double d = 26 + i * 26, w = 12 + i * 3; craneChevron(x + Cos(a) * d, y + Sin(a) * d, a, w, "#24406a", 5); craneChevron(x + Cos(a) * d, y + Sin(a) * d, a, w, "#e8f4ff", 3); }
          } else if (k.st == "road") {   // wind along both sides of the wedge, dust under it
            double q = Min(1, k.t / 0.15) * Min(1, (C.road.t - k.t) / 0.4), L = Ceil((C.n - 1) / 2);
            for (int m = -1; m <= 1; m += 2) for (int j = 0; j < 3; j++) {
              int M = m; (double, double) at(double g, double w) => (X(k.x - k.ux * g - k.uy * M * w), Y(k.y - k.uy * g + k.ux * M * w)); double o = j * 5 + C.road.w * 0.6;
              l.globalAlpha = q * (0.75 - j * 0.2); l.strokeStyle = j != 0 ? "#a8c8ec" : "#ffffff"; l.lineWidth = j != 0 ? 1 : 2;
              l.beginPath(); var (x0, y0) = at(-6 - j * 3, o * 0.4); l.moveTo(x0, y0); var (x1, y1) = at(L * C.gap, L * C.side + o); l.lineTo(x1, y1); var (x2, y2) = at(L * C.gap + 40 + 14 * Sin(s.t * 20 + j * 2), L * C.side + o + 6); l.lineTo(x2, y2); l.stroke();
            }
            for (int i = 0; i < 26; i++) {
              double g = 6 + hash(i, 81) * 90, w = (hash(i, 83) * 2 - 1) * Min(1, g / 45) * L * C.side, b = (s.t * 3 + hash(i, 87)) % 1;
              l.globalAlpha = q * (1 - b) * 0.8; l.fillStyle = i % 3 != 0 ? "#e8dcc0" : "#ffffff"; l.fillRect(Round(X(k.x - k.ux * (g + b * 14) - k.uy * w)), Round(Y(k.y - k.uy * (g + b * 14) + k.ux * w) - b * 9), i % 3 != 0 ? 2 : 3, 2);
            }
          }
          for (int i = 0; i < k.birds.Count; i++) { var b = k.birds[i]; double w = craneFlap(s, k, i), z = w == 3 ? 2 : w == 2 || w == 4 ? 1 : 0; spr("craneshade", craneDir(b.a) * 3 + z, X(b.x) + 1, Y(b.y), false, false, k.st == "fly" ? 0.34 : 0.42); }
          l.globalAlpha = 1;
        }
        static void craneAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.crane;
          if (k.st == "rest") return;
          var o = Enumerable.Range(0, k.birds.Count).OrderBy(i => k.birds[i].y).ToArray();
          var W1 = CONFIG.omen.crane.wheel; double q = k.st == "wheel" ? Min(1, Max(0, k.t / W1.join - 0.7) / 0.3) : 0;
          if (q > 0) {   // the wind they leave behind them
            double x = X(s.hero.x), y = Y(s.hero.y + CONFIG.bog.foot) - W1.low * PPU, r = W1.r * PPU;
            for (int i = 0; i < k.birds.Count; i++) for (int j = 0; j < 4; j++) {
              double a = k.a - k.dir * (i / (double)k.birds.Count * PI * 2 + 0.24 + j * 0.13), b = a - k.dir * 0.1, o1 = j % 2 != 0 ? 3 : -3;
              l.globalAlpha = q * (0.7 - j * 0.16); l.strokeStyle = j % 2 != 0 ? "#a8ccf4" : "#ffffff"; l.lineWidth = j < 2 ? 2 : 1;
              l.beginPath(); l.ellipse(x, y, r + o1, (r + o1) * W1.squash, 0, Min(a, b), Max(a, b)); l.stroke();
            }
          }
          l.globalAlpha = 1;
          foreach (var i in o) { var b = k.birds[i]; spr("crane", craneDir(b.a) * 6 + craneFlap(s, k, i), X(b.x), Y(b.y) - b.z * PPU); }
        }
        static void craneFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y);
          if (f.type == "crncatch") {   // gold runs out from him, feathers go up
            double R0 = CONFIG.omen.crane.pass.reach * PPU, r = R0 * (1 + 1.1 * e);
            l.globalCompositeOperation = "lighter"; if (k < 0.5) glow(x, y - 8, 60, "rgba(255,220,130,A)", 0.8 * (1 - k * 2)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffe08a"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "#ffffff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y, r * 0.9, r * 0.72, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2, d = 10 + 34 * e * (0.6 + 0.4 * hash(i, 91)); l.fillStyle = i % 3 != 0 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - Sin(k * PI) * 20), i % 2 != 0 ? 3 : 2, 2); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "crnshot") {   // swept out of the air
            l.globalAlpha = 1 - k; l.fillStyle = "#ffffff"; if (k < 0.35) { l.fillRect(Round(x) - 5, Round(y), 11, 1); l.fillRect(Round(x), Round(y) - 5, 1, 11); }
            for (int i = 0; i < 5; i++) { double a = f.a + (i - 2) * 0.35, d = 5 + 20 * e; l.fillStyle = i % 2 != 0 ? "#c8a8ff" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); }
            l.globalAlpha = 1; return;
          }
          if (k < 0.45) {   // a wing across it
            double r = 11 + 8 * k; l.globalAlpha = 1 - k / 0.45;
            for (int i = 0; i < 2; i++) { l.strokeStyle = i == 0 ? "#6f9cd8" : "#ffffff"; l.lineWidth = i == 0 ? 5 : 2; l.beginPath(); l.arc(x - Cos(f.a) * 7, y - 6 - Sin(f.a) * 7, r + i, f.a - 0.9, f.a + 0.9); l.stroke(); }
          }
          for (int i = 0; i < 4; i++) {   // feathers, rocking down
            double a = f.a + (hash(i, 93 + f.seed) - 0.5) * 2.4, d = (6 + 14 * hash(i, 95 + f.seed)) * e; l.globalAlpha = Min(1, (1 - k) * 2.5); l.fillStyle = i == 3 ? "#2a2c40" : "#ffffff";
            l.fillRect(Round(x + Cos(a) * d + Sin(k * 9 + i) * 2), Round(y - 8 + Sin(a) * d - 8 * e + 16 * k * k), i % 2 != 0 ? 3 : 2, 1);
          }
          l.globalAlpha = 1;
        }
    }
}
