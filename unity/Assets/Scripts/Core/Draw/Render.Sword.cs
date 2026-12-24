// render.js: Меч-кладенец (C299): swordFrame, swordAt, swordWake, drawSword, swordLane, its effects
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
        // Меч-кладенец: the blade lies along its angle, the hand by his chest; behind him when it points up the screen, else over
        // him and those before him. $"W.len" picks the frame (its lit runes go with it)
        static double swordFrame(Sword W) => Max(0, Min(8, Round((W.len - 38) / 5.75)));
        static void swordAt(SpriteImg img, double px, double py, double a) { l.save(); l.translate(Round(px), Round(py)); l.rotate(Round(a / (PI / 48)) * (PI / 48)); l.drawImage(img.n, -8, -Floor(img.h / 2)); l.restore(); }
        static bool swordSweeping(Game s, Sword W) => W.st == "hold" && (W.w >= 0 || s.t - W.last < 0.14);
        // the bright wake of a sweep: wedges of a ring, paler the older they are
        static void swordWake(Game s, Sword W, double px, double py) {
          double dir = W.da < 0 ? -1 : 1, gone = W.w >= 0 ? 0 : (s.t - W.last) / 0.14, run = W.w >= 0 ? Abs(W.a - W.a0) : Abs(W.da), span = Min(run, Abs(W.da) > 4 ? 2.4 : 1.5) * (1 - gone), R = W.len * PPU, r = R * 0.34, end = W.w >= 0 ? W.a : W.a0 + W.da; int N = 6;
          for (int k = 0; k < N; k++) {
            double b0 = end - dir * span * k / N, b1 = end - dir * span * (k + 1) / N, al = (1 - (k + 0.5) / N) * (1 - gone);
            foreach (var (q0, q1, col, m) in new[] { (0.0, 1.0, "120,240,226", 0.34), (0.8, 1.0, "236,255,252", 0.5) }) {
              double a0 = r + (R - r) * Max(q0, k / (double)N * 0.6), a1 = r + (R - r) * q1;
              l.fillStyle = $"rgba({col},{(al * m).toFixed(3)})"; l.beginPath();
              for (int i = 0; i <= 4; i++) { double b = b0 + (b1 - b0) * i / 4; if (i != 0) l.lineTo(px + Cos(b) * a1, py + Sin(b) * a1); else l.moveTo(px + Cos(b) * a1, py + Sin(b) * a1); }
              for (int i = 4; i >= 0; i--) { double b = b0 + (b1 - b0) * i / 4; l.lineTo(px + Cos(b) * a0, py + Sin(b) * a0); }
              l.closePath(); l.fill();
            }
          }
        }
        static void drawSword(Game s, Sword W, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.sword; var h = s.hero; var img = SP["kladenets"][(int)swordFrame(W)];
          if (W.st == "fly") {
            double cx = X(W.x), cy = Y(W.y) - 4, half = img.w / 2.0, dir = W.side;
            for (int k = 3; k >= 0; k--) {   // whirling, its ghosts behind it
              l.globalAlpha = k != 0 ? 0.34 - k * 0.09 : 1;
              l.save(); l.translate(Round(cx - W.dx * k * 5), Round(cy - W.dy * k * 5)); l.rotate(W.a - dir * k * 0.5); l.drawImage(img.n, -Floor(half), -Floor(img.h / 2)); l.restore();
            }
            l.globalAlpha = 1;
            return;
          }
          if (W.st == "stuck") {   // it stands in the ground, quivers, and sinks into it
            double cx = Round(X(W.x)), gy = Round(Y(W.y)) + 8, q = Max(0, W.t / C.stuck - 0.35) / 0.65, dn = 14 + Round(q * q * (img.w - 6)), sway = Sin(W.t * 34) * 0.12 * Max(0, 1 - W.t / 0.4);
            shadow(cx, gy, 14);
            l.save(); l.beginPath(); l.rect(cx - 60, gy - img.w - 20, 120, img.w + 20); l.clip();
            l.translate(cx, gy + dn); l.rotate(-PI / 2 + sway); l.scale(-1, 1); l.drawImage(img.n, -img.w, -Floor(img.h / 2)); l.restore();
            l.fillStyle = "rgba(20,14,10,0.55)"; l.fillRect(cx - 6, gy - 1, 12, 2); l.fillStyle = "rgba(255,255,255,0.18)"; l.fillRect(cx - 7, gy - 2, 4, 1); l.fillRect(cx + 3, gy - 2, 4, 1);
            return;
          }
          double px = X(h.x) + Cos(W.a) * 4, py = Y(h.y) + 1 + Sin(W.a) * 3;
          if (W.st == "up") {   // drawn over his head, the blade runs out of the hilt
            double q = Min(1, W.t / C.up), e = 1 - (1 - q) * (1 - q), hy = Y(h.y) - 4 - 6 * e;
            l.globalCompositeOperation = "lighter"; glow(px, hy - 20 * e, 26, "rgba(120,240,226,A)", 0.7 * (1 - q * 0.6)); l.globalCompositeOperation = "source-over";
            l.save(); l.translate(Round(px), Round(hy)); l.rotate(-PI / 2); l.scale(0.25 + 0.75 * e, 1); l.drawImage(img.n, -8, -Floor(img.h / 2)); l.restore();
            return;
          }
          if (swordSweeping(s, W)) swordWake(s, W, px, py);
          swordAt(img, px, py, W.a);
          if (s.t - W.last > 0.2 && s.t % 1.3 < 0.12) {   // a glint runs along it as it rests
            double q = (s.t % 1.3) / 0.12, d = 12 + (img.w - 20) * q; l.fillStyle = "#ffffff"; l.fillRect(Round(px + Cos(W.a) * d) - 1, Round(py + Sin(W.a) * d) - 1, 3, 2);
          }
        }
        // the way it will fly at the end: a pale lane ahead of him, chevrons running along it
        static void swordLane(Game s, Sword W, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.sword; var h = s.hero; double left = C.t - W.t;
          if (W.st != "hold" || left > C.warn || h.fly != null) return;
          double k = Min(1, (C.warn - left) / 0.25), ln = Or(Hypot(h.dirX, h.dirY), 1), ux = h.dirX / ln, uy = h.dirY / ln, x0 = X(h.x), y0 = Y(h.y) + 6, D = C.far * PPU, w = W.len * C.wide * PPU;
          (double, double) at(double d, double o) => (x0 + ux * d - uy * o, y0 + uy * d + ux * o);
          l.fillStyle = $"rgba(120,240,226,{(0.1 * k).toFixed(3)})"; l.beginPath(); { int i = 0; foreach (var (d, o) in new[] { (14, -w), (D, -w), (D, w), (14, w) }) { var (x, y) = at(d, o); if (i++ != 0) l.lineTo(x, y); else l.moveTo(x, y); } } l.closePath(); l.fill();
          foreach (var (o, col) in new[] { (1, $"rgba(12,44,52,{(0.4 * k).toFixed(3)})"), (0, $"rgba(190,255,246,{(0.75 * k).toFixed(3)})") }) {
            l.fillStyle = col;
            for (int d = 14; d <= D; d += 2) foreach (var sd in new[] { -w, w }) { if (Floor(d / 8.0) % 2 != 0) continue; var (x, y) = at(d, sd); l.fillRect(Round(x), Round(y) + o, 2, 1); }
            for (int i = 0; i < 6; i++) { double d = 20 + ((i * 48 + s.t * 120) % 288) / 288 * (D - 30); for (int j = 0; j <= 7; j++) foreach (var sd in new[] { -1, 1 }) { var (x, y) = at(d - j, sd * j); l.fillRect(Round(x), Round(y) + o, 2, 1); } }
          }
        }
        static void swordFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
              if (f.type == "swordcut") {   // Меч-кладенец: a shot cut in two: the halves part, sparks
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y), nx = -Sin(f.a), ny = Cos(f.a), d = 2 + 10 * Sqrt(k), al = 1 - k;
            foreach (var sd in new[] { -1, 1 }) { double x = Round(cx + nx * d * sd), y = Round(cy + ny * d * sd); l.fillStyle = $"rgba(255,120,150,{al.toFixed(3)})"; l.fillRect(x - 2, y - 1, 4, 3); l.fillStyle = $"rgba(255,240,244,{al.toFixed(3)})"; l.fillRect(x - 1, y - 1, 2, 1); }
            l.fillStyle = $"rgba(230,255,252,{al.toFixed(3)})";
            for (int i = 0; i < 7; i++) { double a = i / 7.0 * PI * 2 + hash(i, 5), r = 3 + (10 + 8 * hash(i, 8)) * Sqrt(k); l.fillRect(Round(cx + Cos(a) * r), Round(cy + Sin(a) * r), i % 2 != 0 ? 1 : 2, 1); }
              } else if (f.type == "swordstick") {   // …it drives into the ground: clods, a low ring of dust
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 8, R = 6 + 24 * Sqrt(k), al = 1 - k;
            l.strokeStyle = $"rgba(214,240,232,{(0.6 * al).toFixed(3)})"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy, R, R * 0.45, 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, v = 30 + 40 * hash(i, 3), z = Max(0, (46 + 50 * hash(i, 6)) * f.t - 230 * f.t * f.t); l.fillStyle = i % 3 != 0 ? $"rgba(70,52,38,{al.toFixed(3)})" : $"rgba(150,240,228,{al.toFixed(3)})"; l.fillRect(Round(cx + Cos(a) * v * f.t), Round(cy + Sin(a) * v * f.t * 0.45 - z), 2, 2); }
              } else {   // …and is gone: motes of its light rise from the place
            double k = f.t / f.life, cx = X(f.x), cy = Y(f.y) + 6;
            for (int i = 0; i < 14; i++) { double z = (10 + 34 * hash(i, 2)) * k, al = Max(0, 1 - k * (1 + 0.5 * hash(i, 7))); l.fillStyle = i % 2 != 0 ? $"rgba(120,240,226,{al.toFixed(3)})" : $"rgba(236,255,252,{al.toFixed(3)})"; l.fillRect(Round(cx + (hash(i, 4) - 0.5) * 16 + Sin(k * 7 + i) * 2), Round(cy - z), i % 3 != 0 ? 1 : 2, i % 3 != 0 ? 2 : 1); }
          }
        }
    }
}
