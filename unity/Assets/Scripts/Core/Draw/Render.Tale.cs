// render.js: Сказочница (C320): taleHands, taleNow, drawTale, taleFx, taleLight
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Сказочница: the beast of shadow her hands have thrown, over the crowd. `ease`: how far it has come out of her hands, 0…1;
        // `a`: how solid it is; `hit` 0…: s since it last bit, beat its wings or hopped
        static (double x, double y) taleHands(Game s, Func<double, double> X, Func<double, double> Y) { var h = s.hero; return (X(h.x) + (h.facing < 0 ? -7 : 7), Y(h.y) - 5 - heroUp(s)); }
        static (double ease, double a, double hit, double beat, double beats) taleNow(Game s) {
          var C = CONFIG.hero.tale; var B = s.tale;
          double beat = B.k == "wolf" ? C.wolf.beat : B.k == "owl" ? C.owl.beat : C.hare.beat, beats = B.k == "wolf" ? C.wolf.beats : B.k == "owl" ? C.owl.beats : C.hare.beats;
          double end = C.lead + beat * (beats - 1), q = Min(1, B.t / C.lead);
          return (1 - (1 - q) * (1 - q), Min(1, B.t / 0.12) * Min(1, Max(0, (end + C.@out - B.t) / C.@out)), T(B.n) ? B.t - C.lead - beat * (B.n - 1) : 9, beat, beats);
        }
        static void drawTale(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var f in s.fx) taleFx(s, f, X, Y);
          var B = s.tale;
          if (B == null) return;
          var (ease, a, hit, beat, beats) = taleNow(s); var (hx, hy) = taleHands(s, X, Y); string k = B.k;
          if (k == "wolf") {
            double dx = Cos(B.a), dy = Sin(B.a), lunge = 7 * Max(0, 1 - Abs(hit - 0.06) / 0.1) - 5 * Max(0, Min(1, (hit - beat + 0.16) / 0.16)); bool left = dx < 0;
            double x = hx + (X(B.x) - hx) * ease + dx * lunge, y = hy + (Y(B.y) - 4 - hy) * ease + dy * lunge + Sin(s.t * 5) * 1.5, nx = x + (left ? 20 : -20), ny = y + 8;
            double mx = (hx + nx) / 2 + (left ? 8 : -8), my = Min(hy, ny) - 12 - Abs(ny - hy) * 0.1; const int n = 16;   // the arm that is its neck, thicker the further from the fire
            var P = new (double x, double y)[n + 1]; var Q = new (double x, double y)[n + 1];
            for (int i = 0; i <= n; i++) {
              double q = (double)i / n, u = 1 - q, bx = u * u * hx + 2 * u * q * mx + q * q * nx, by = u * u * hy + 2 * u * q * my + q * q * ny, tx = 2 * u * (mx - hx) + 2 * q * (nx - mx), ty = 2 * u * (my - hy) + 2 * q * (ny - my), tl = Or(Hypot(tx, ty), 1), w = 2 + 10 * q * ease + Sin(q * 9 - s.t * 9) * q;
              P[i] = (bx - ty / tl * w, by + tx / tl * w); Q[i] = (bx + ty / tl * w, by - tx / tl * w);
            }
            l.fillStyle = $"rgba(23,10,48,{(0.8 * a).toFixed(3)})"; l.beginPath();
            for (int i = 0; i <= n; i++) if (i > 0) l.lineTo(P[i].x, P[i].y); else l.moveTo(P[i].x, P[i].y);
            for (int i = n; i >= 0; i--) l.lineTo(Q[i].x, Q[i].y);
            l.closePath(); l.fill();
            spr("talewolf", hit < 0.13 ? 2 : hit < 0.2 || B.t < 0.12 ? 1 : 0, x, y, left, false, 0.92 * a);
            return;
          }
          if (k == "owl") {
            double x = X(B.x), y = Y(B.y) - 12 - 32 * ease - heroUp(s);
            spr("taleowl", hit < 0.12 ? 2 : hit < 0.2 ? 1 : B.n >= beats ? 1 : 0, x, y + (hit < 0.12 ? 3 : 0), false, false, 0.78 * a);
            return;
          }
          {
            double q = Min(1, Max(0, hit / beat)); bool go = B.n > 0 && B.n <= CONFIG.hero.tale.hare.run; double up = go ? Sin(q * PI) * 15 : B.n % 2 != 0 ? Sin(Min(1, q * 2) * PI) * 4 : 0;
            double x = hx + (X(B.x) - hx) * (T(B.n) ? 1 : ease), y = Y(B.y);
            l.globalAlpha = a; shadow(x, y + 5, Round(13 - up * 0.3)); l.globalAlpha = 1;
            if (B.n < beats) spr("talehare", go ? (q < 0.15 || q > 0.85 ? 1 : 2) : B.n % 2 != 0 ? 3 : 0, x, y - 17 - up, Cos(B.a) < 0 != (!go && B.n % 4 > 1), false, 0.92 * a);
          }
        }
        static void taleFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          if (f.type != "talebite" && f.type != "taleflap" && f.type != "talebonk") return;
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), r = f.r * PPU, a = (1 - q) * (1 - q);
          if (f.type == "talebite") {   // the jaws' marks, and shreds of shadow flying out
            for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i < 6; i++) {
              double bx = x + (i - 2.5) * r * 0.28, len = (1 - Abs(i - 2.5) / 4) * r * 0.45 * Min(1, q * 5);
              l.fillStyle = $"rgba(244,226,255,{(0.85 * a).toFixed(3)})"; l.fillRect(Round(bx), Round(sd < 0 ? y - len - 2 : y + 2), 2, Round(len));
            }
            for (int i = 0; i < 9; i++) { double an = i * 0.7 + f.x, d = r * (0.4 + 0.75 * q); l.fillStyle = i % 3 != 0 ? $"rgba(60,28,120,{a.toFixed(3)})" : $"rgba(185,140,244,{a.toFixed(3)})"; l.fillRect(Round(x + Cos(an) * d), Round(y + Sin(an) * d * 0.8), 3, 3); }
          } else if (f.type == "taleflap") {   // a gust from the wings: broken rings of feathers going out
            double R = r * (0.35 + 0.65 * Sqrt(q)); const int n = 30;
            for (int i = 0; i < n; i++) {
              double an = (double)i / n * PI * 2 + f.x * 0.1; int j = i % 3; double d = R - j * 7;
              l.fillStyle = $"rgba({(j == 1 ? "244,226,255" : "150,104,228")},{(0.8 * a).toFixed(3)})";
              for (int k = 0; k < 7; k++) l.fillRect(Round(x + Cos(an + k * 0.022) * d), Round(y + Sin(an + k * 0.022) * d), 2, 2);
            }
            if (f.last) glow(x, y - 20, r, "rgba(185,140,244,A)", 0.35 * a);
          } else {   // the hare is not there any more: a puff of dark, and stars out of the heads knocked together
            for (int i = 0; i < 8; i++) { double an = i * PI / 4, d = 6 + 20 * Sqrt(q); pxEllipse(l, x + Cos(an) * d, y - 10 + Sin(an) * d * 0.7, Round(7 * (1 - q)) + 1, Round(6 * (1 - q)) + 1, $"rgba(38,18,74,{(0.8 * a).toFixed(3)})"); }
            if (T(f.n)) for (int i = 0; i < 10; i++) { double an = i * 0.628 + 0.3, d = r * (0.3 + 0.7 * Sqrt(q)), sx = Round(x + Cos(an) * d), sy = Round(y - 8 + Sin(an) * d * 0.7); l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 244 : 212)},{(i % 2 != 0 ? 190 : 90)},{(1 - q).toFixed(3)})"; l.fillRect(sx - 2, sy, 5, 1); l.fillRect(sx, sy - 2, 1, 5); }
          }
        }
        static void taleLight(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {   // the fire shines through its eye
          var B = s.tale; var (ease, a, _, _, _) = taleNow(s); var (hx, hy) = taleHands(s, X, Y); double x = X(B.x), y = Y(B.y);
          light(hx + (x - hx) * ease, B.k == "owl" ? y - 44 : hy + (y - 12 - hy) * ease, B.k == "owl" ? 62 : 46, 0.75 * a);
        }
    }
}
