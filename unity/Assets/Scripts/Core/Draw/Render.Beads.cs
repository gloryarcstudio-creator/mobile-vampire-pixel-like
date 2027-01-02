// render.js: Стеклянные бусы (C321): beadGround, beadGlints, beadFx, downFoe
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Стеклянные бусы: the beads on the ground, under the crowd; the last `blink` s they blink
        static void beadGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.hero.beads;
          foreach (var b in s.beads) {
            double x = Round(X(b.x)), y = Round(Y(b.y)), v = Hypot(b.vx, b.vy), left = C.life - b.t; int c = (int)b.c;
            if (x < -8 || y < -8 || x > W + 8 || y > H + 8 || (left < C.blink && Floor(left * 9) % 2 != 0)) continue;
            double hop = Round(Abs(Sin(b.t * 9)) * 7 * Max(0, 1 - b.t / 0.7));   // the first few bounces
            l.fillStyle = "rgba(8,6,22,0.4)"; l.fillRect(x - 3, y + 3, 7, 2);
            if (v > 25) { double k = Min(11, v * 0.09); l.fillStyle = $"rgba({BEAD_RGB[c]},0.4)"; for (int i = 1; i <= 3; i++) l.fillRect(Round(x - b.vx / v * k * i / 3) - 1, Round(y - hop - b.vy / v * k * i / 3) - 1, 3, 3); }
            spr("bead", c * 4 + Floor(b.d / 3.5) % 4, x, y - 1 - hop);
          }
        }
        static readonly string[] BEAD_RGB = { "255,96,96", "255,190,80", "96,236,130", "90,226,244", "116,158,255", "204,120,255" };
        static void beadGlints(Game s, Func<double, double> X, Func<double, double> Y) {   // over the night: each of them catches the light by turns
          foreach (var b in s.beads) {
            double q = (s.t * 0.9 + b.id * 0.37) % 1; if (q > 0.22 || b.t > CONFIG.hero.beads.life - CONFIG.hero.beads.blink) continue;
            double x = Round(X(b.x)) - 1, y = Round(Y(b.y)) - 3; int n = q > 0.06 && q < 0.16 ? 2 : 1;
            l.fillStyle = "rgba(255,255,255,0.95)"; l.fillRect(x - n, y, n * 2 + 1, 1); l.fillRect(x, y - n, 1, n * 2 + 1);
          }
        }
        static void beadFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          if (f.type != "beadsnap" && f.type != "beadget" && f.type != "beadcrack" && f.type != "beadset" && f.type != "beadslip") return;
          double q = f.t / f.life; var h = s.hero;
          double x = X(f.x), y = Y(f.y);
          if (f.type == "beadsnap") {   // the string whips apart, both ends curling up
            l.fillStyle = $"rgba(255,246,220,{(1 - q).toFixed(3)})";
            for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i < 12; i++) { double k = i / 11.0, a = k * 3 + q * 4, r = 3 + k * 9 + q * 8; l.fillRect(Round(x + sd * (4 + Sin(a) * r * 0.5 + r * 0.6)), Round(y - 4 - Cos(a) * 5 - q * 14 * k), 1, 1 + (i % 2)); }
            for (int i = 0; i < 12; i++) { double a = i * 0.524 + f.seed, d = 6 + 26 * Sqrt(q); l.fillStyle = $"rgba({BEAD_RGB[i % 6]},{(1 - q).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * d), Round(y - 2 + Sin(a) * d * 0.8), 2, 2); }
          } else if (f.type == "beadget") {   // it jumps back to his neck
            double e = q * q; int c = (int)f.k; x += (X(h.x) - x) * e; y += (Y(h.y) - 3 - heroUp(s) - y) * e - Sin(q * PI) * 11;
            spr("bead", c * 4 + Floor(q * 8) % 4, x, y);
            l.fillStyle = $"rgba({BEAD_RGB[c]},0.5)"; l.fillRect(Round(x) - 1, Round(y) + 5, 2, 2);
          } else if (f.type == "beadcrack") {
            for (int i = 0; i < 8; i++) { double a = i * 0.785 + 0.3, d = 3 + 12 * Sqrt(q); l.fillStyle = $"rgba({(i % 3 != 0 ? BEAD_RGB[(int)f.k] : "255,255,255")},{(1 - q).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * d), Round(y - 2 + Sin(a) * d * 0.7 - Sin(q * PI) * 5), i % 2 != 0 ? 1 : 2, i % 2 != 0 ? 2 : 1); }
          } else if (f.type == "beadset") {   // strung again: they run round his neck and close
            x = X(h.x); y = Y(h.y) - 2 - heroUp(s);
            double r = 17 - 12 * Min(1, q / 0.7);
            if (q > 0.65) glow(x, y, 16, "rgba(255,240,200,A)", 0.7 * (1 - (q - 0.65) / 0.35));
            for (int i = 0; i < 12; i++) { double a = i * 0.524 + q * 7; l.fillStyle = $"rgba({BEAD_RGB[i % 6]},{Min(1, (1 - q) * 3).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * 0.45) - 1, r > 9 ? 3 : 2, r > 9 ? 3 : 2); }
          } else {   // a heel gone from under it: the skid, and dust
            string a = (1 - q).toFixed(3);
            l.fillStyle = $"rgba(255,255,255,{a})";
            for (int i = 0; i < 6; i++) { double k = i / 5.0 * 11 * (0.4 + q); l.fillRect(Round(x - f.ux * k + (i % 2) * 2 - 1), Round(y + 7 - f.uy * k - i * q * 1.5), 2, 1); }
            l.fillStyle = $"rgba(214,200,170,{a})";
            for (int sd = -1; sd <= 1; sd += 2) l.fillRect(Round(x + sd * (5 + 9 * q)) - 1, Round(y + 8 - 4 * q), 3, 2);
          }
        }
        // …and whoever trod on one: his feet fly up, he lies on his back, kicking, and rocks up again. He falls away from the hero
        static void downFoe(Game s, Foe a, EnemyDef d, double sx, double sy, double szh, double fr, bool ice, bool flip) {
          var list = SP[d.sprite]; var fs = list[(int)(((fr % list.Count) + list.Count) % list.Count)]; bool wt = a.flash > 0; var img = wt ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n;
          double turn = fs.w > fs.h ? PI : PI / 2;   // whoever is longer than tall ends up legs in the air
          double el = a.downL - a.downT, sd = flip ? 1 : -1, fall = Min(1, el / 0.24), rise = Min(1, a.downT / 0.2), lay = Min(1 - (1 - fall) * (1 - fall), rise), hop = Sin(fall * PI) * 10 + (fall < 1 ? 0 : Max(0, Sin((el - 0.24) / 0.16 * PI)) * 3 * (el < 0.4 ? 1 : 0));
          double kick = !ice && fall == 1 && rise == 1 ? Sin(s.t * 19 + a.phase) * 0.17 : 0, ang = Round((sd * lay * turn + kick) / PI * 16) * PI / 16, foot = Round(sy + szh / 2 - 1);
          pxEllipse(l, sx, foot, Round(Max(fs.w, fs.h) * (0.3 + 0.14 * lay)), 2, "rgba(10,6,20,0.45)");
          l.save(); l.translate(Round(sx), Round(sy - hop + (turn > 2 ? fs.h * 0.14 : szh / 2 - fs.w / 2.0) * lay)); l.rotate(ang); l.drawImage(img, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
          if (fall == 1 && !ice) dazeStars(Round(sx + sd * lay * (turn > 2 ? 0 : fs.h * 0.42)), Round(foot - (turn > 2 ? fs.h : fs.w * lay + fs.h * (1 - lay)) - 1), s.t * 5 + a.phase, 1);
        }
    }
}
