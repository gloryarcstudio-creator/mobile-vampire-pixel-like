// render.js: Цвет папоротника (C317): fernLeaf, fernGround, fernFoe, fernHand, fernEyes, fernPot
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
        static readonly int[] FERN_SIDES = { -1, 1 };
        static void fernLeaf(double x, double y, double f, bool flip, double al) {   // a frond by its root
          var S = SP["fernfrond"][(int)f];
          if (al < 1) l.globalAlpha = al;
          l.drawImage(flip ? S.f : S.n, Round(x) - (flip ? S.w - 7 : 6), Round(y) - 23);
          if (al < 1) l.globalAlpha = 1;
        }
        // on the ground: sprigs in his footprints, the darkness that follows him, and where in it the ferns catch
        static void fernGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.fern; var F = s.fern;
          foreach (var f in s.fx) if (f.type == "fernsprig") {
            double k = f.t / f.life, u = k < 0.2 ? Floor(k / 0.2 * 4) : k > 0.8 ? Floor((1 - k) / 0.2 * 4) : 4;
            l.save(); l.beginPath(); l.rect(X(f.x) - 30, Y(f.y) - 30, 60, 31); l.clip(); fernLeaf(X(f.x), Y(f.y) + 7, u, f.flip, k > 0.8 ? (1 - k) / 0.2 : 0.9); l.restore();
          }
          if (F == null || s.over) return;
          double cx = X(s.hero.x), cy = Y(s.hero.y), a0 = Atan2(-F.dy, -F.dx), W = C.wide * PPU, up = Min(1, Min(F.t / 0.4, (C.t - F.t) / 0.4 + 0.15)), bad = Min(1, F.back / C.grace);
          for (int i = -3; i <= 3; i++) for (int j = 0; j < 2; j++) {   // the dark at his back
            double b = a0 + i * 0.4, d = W * (0.72 + j * 0.5) + Sin(s.t * 1.7 + i * 2 + j) * 3;
            glow(cx + Cos(b) * d, cy + Sin(b) * d, 34 - Abs(i) * 3, bad > 0 ? "rgba(70,4,20,A)" : "rgba(12,8,34,A)", (0.4 - Abs(i) * 0.05) * up);
          }
          const int n = 27;
          for (int i = 0; i < n; i++) {   // little shoots along the line the ferns reach to
            double q = (i + 0.5) / n * 2 - 1, b = a0 + q * PI / 2, d = W + Sin(s.t * 3 + i * 1.7) * 1.5, x = Round(cx + Cos(b) * d), y = Round(cy + Sin(b) * d), z = 3 + (i * 5 % 3), al = up * (1 - Abs(q) * 0.35);
            l.fillStyle = $"rgba(8,26,20,{(0.6 * al).toFixed(3)})"; l.fillRect(x - 1, y - z - 1, 3, z + 2);
            l.fillStyle = bad > 0 ? $"rgba(255,{(150 - 100 * bad).toFixed(0)},80,{al.toFixed(3)})" : $"rgba(150,236,110,{(0.95 * al).toFixed(3)})"; l.fillRect(x, y - z, 1, z); l.fillRect(x + (i % 2 != 0 ? 1 : -1), y - z, 1, 1);
          }
          foreach (int m in FERN_SIDES) for (int i = 0; i < 9; i++) {   // and his shoulders' line: before it, behind it
            double d = 13 + i * (W - 13) / 9, al = up * (0.75 - i * 0.06);
            l.fillStyle = bad > 0 ? $"rgba(255,90,70,{al.toFixed(3)})" : $"rgba(255,214,120,{al.toFixed(3)})"; l.fillRect(Round(cx - F.dy * m * d), Round(cy + F.dx * m * d), i % 3 != 0 ? 1 : 2, i % 3 != 0 ? 1 : 2);
          }
        }
        // the ferns round a foe, those behind it or those before it; the flower opening on its head; how they wilt if he looks back
        static void fernFoe(Game s, Foe a, double x, double y, SpriteImg sz, bool front) {
          bool held = a.fernT > 0; double w = held ? 0 : (s.t - a.fernW) / 0.5, D = a.fernD, u = held ? Min(1, (D - a.fernT) / 0.3) : 1 - w, half = Max(5, sz.w * 0.42), foot = y + sz.h / 2.0 + 1;
          double f = Min(5, Floor(u * 5.99)), al = held ? 1 : 1 - w * w, sway = held ? Round(Sin(s.t * 9 + a.phase * 6)) : 0;
          if (front) {
            fernLeaf(x - half - 2, foot + 2, f, false, al); fernLeaf(x + half + 2, foot + 2, f, true, al);
            if (sz.w > 26) { fernLeaf(x - half * 0.3, foot + 4, Max(0, f - 1), false, al); fernLeaf(x + half * 0.3, foot + 4, Max(0, f - 1), true, al); }
            double q = held ? 1 - a.fernT / Min(0.42, D) : -1;
            if (q > 0) {   // a bud, and it opens
              double by = y - sz.h / 2.0 - 1;
              l.globalCompositeOperation = "lighter"; glow(x, by, 10 + 16 * q, "rgba(255,110,40,A)", 0.3 + 0.5 * q); l.globalCompositeOperation = "source-over";
              spr("fernbloom", Min(2, Floor(q * 3)), x + sway, by - 2);
            }
          } else { fernLeaf(x - half * 0.55 + sway, foot - 4, f, true, al); fernLeaf(x + half * 0.55 + sway, foot - 4, f, false, al); }
        }
        static void fernHand(Game s, double sx, double sy, double fr) {   // the flower in his raised hand, cinders rising off it
          var F = s.fern; var C = CONFIG.props.fern; double bad = Min(1, F.back / C.grace); bool late = F.t > C.t - 2 && Sin(s.t * 22) < -0.2; double x = sx + (s.hero.facing < 0 ? -9 : 9) + (bad > 0 ? Round(Sin(s.t * 50)) : 0), y = sy - 9 - (fr % 2);
          l.globalCompositeOperation = "lighter"; glow(x, y - 4, (24 + Sin(s.t * 13) * 2) * (1 - bad * 0.5), bad > 0 ? "rgba(200,40,60,A)" : "rgba(255,130,50,A)", late ? 0.3 : 0.6); l.globalCompositeOperation = "source-over";
          spr("fernflower", Floor(s.t * 10) % 4, x, y, false, null, late ? 0.6 : 1 - bad * 0.5);
          for (int i = 0; i < 5; i++) { double q = (s.t * 0.9 + i / 5.0) % 1; l.fillStyle = q < 0.4 ? "#ffe88a" : q < 0.7 ? "#ff8a3a" : "#a02a3a"; l.fillRect(Round(x + Sin(q * 7 + i * 2.1) * (2 + q * 5) - F.dx * q * 12), Round(y - 6 - q * 20 - F.dy * q * 8), q < 0.3 ? 2 : 1, q < 0.3 ? 2 : 1); }
        }
        static void fernEyes(Game s, Func<double, double> X, Func<double, double> Y) {   // eyes in the dark behind him: look back, and they are nearer
          var F = s.fern; var C = CONFIG.props.fern; double a0 = Atan2(-F.dy, -F.dx), bad = Min(1, F.back / C.grace), up = Min(1, Min(F.t / 0.6, (C.t - F.t) / 0.4));
          if (up <= 0) return;
          for (int i = 0; i < 7; i++) {
            double c = s.t * 0.55 + i * 0.37, n = Floor(c), q = c - n; int open = q < 0.12 || q > 0.88 ? 0 : (q > 0.46 && q < 0.5) ? 0 : q < 0.18 || q > 0.82 ? 1 : 2;
            if (open == 0) continue;
            double b = a0 + (i - 3) * 0.4 + (hash(i, n) - 0.5) * 0.4, d = (C.wide + 6 + hash(i * 3, n + 7) * 20) * PPU * (1 - bad * 0.35), x = Round(X(s.hero.x) + Cos(b) * d), y = Round(Y(s.hero.y) + Sin(b) * d); int g = 3 + i % 2, h = open == 2 ? 2 + (bad > 0 ? 1 : 0) : 1;
            glow(x, y + 1, 17, bad > 0 ? "rgba(40,2,14,A)" : "rgba(6,3,18,A)", 0.55 * up); glow(x, y + 1, 11, "rgba(6,3,18,A)", 0.55 * up);
            l.globalAlpha = up; l.fillStyle = bad > 0 ? "#ff4a5a" : i % 3 != 0 ? "#d8c4ff" : "#a8ffce";
            foreach (int m in FERN_SIDES) { l.fillRect(x + m * g - 1, y, 3, h); if (open == 2) l.fillRect(x + m * g - (m < 0 ? 1 : 0), y - 1, 2, 1); }   // slanted, the outer corner lower
            l.fillStyle = "#0a0418"; if (open == 2) foreach (int m in FERN_SIDES) l.fillRect(x + m * g, y, 1, h);
            l.globalAlpha = 1;
          }
        }
        static void fernPot(Game s, FernPot p, Func<double, double> X, Func<double, double> Y) {   // the earth cracks open, light comes out of it, and the pot after it
          var C = CONFIG.props.fern; double x = X(p.x), y = Y(p.y), k = Min(1, p.t / C.dig), @out = Max(0, (p.t - C.dig - 0.8) / 0.4); var S = SP["fernpot"][p.t % 0.5 < 0.12 ? 1 : 0]; double up = 1 - @out;
          double rise = Max(0, (k - 0.3) / 0.7), hgt = Round(S.h * Min(1, 1 - (1 - rise) * (1 - rise)) * up), W = (8 + 8 * k) * up;
          l.fillStyle = "rgba(20,10,8,0.85)"; l.beginPath(); l.ellipse(x, y, W + 2, (W + 2) * 0.42, 0, 0, PI * 2); l.fill();
          l.strokeStyle = "rgba(24,14,10,0.7)"; l.lineWidth = 1;
          for (int i = 0; i < 9; i++) { double b = i / 9.0 * PI * 2 + 0.3, R = W + (6 + 9 * hash(i, 41)) * k * up; l.beginPath(); l.moveTo(x + Cos(b) * W, y + Sin(b) * W * 0.42); l.lineTo(x + Cos(b + 0.12) * R, y + Sin(b + 0.12) * R * 0.45); l.stroke(); }
          l.globalCompositeOperation = "lighter"; glow(x, y - 6, (p.big ? 44 : 30) * k, "rgba(255,190,70,A)", 0.65 * up);
          for (int i = 0; i < 7; i++) { double b = (i - 3) * 0.24 + Sin(s.t * 2 + i) * 0.05, L = (p.big ? 46 : 30) * k * up * (0.7 + 0.3 * hash(i, 3)); l.strokeStyle = $"rgba(255,214,110,{(0.4 * up).toFixed(3)})"; l.lineWidth = 2; l.beginPath(); l.moveTo(x + Sin(b) * 6, y - 2); l.lineTo(x + Sin(b) * L, y - Cos(b) * L); l.stroke(); }
          l.globalCompositeOperation = "source-over";
          if (hgt > 0) l.drawImage(S.n, 0, 0, S.w, hgt, Round(x - S.w / 2.0 + (k < 1 ? Sin(s.t * 45) : 0)), Round(y + 3 - hgt), S.w, hgt);
          l.fillStyle = "#4a3222"; for (int i = 0; i < 8; i++) { double b = i / 8.0 * PI * 2; l.fillRect(Round(x + Cos(b) * (W + 1)) - 1, Round(y + Max(0, Sin(b)) * W * 0.42), 3, 2); }
          if (k < 1) for (int i = 0; i < 8; i++) { double q = (p.t * 2.2 + i / 8.0) % 1, b = i * 2.4; l.fillStyle = i % 2 != 0 ? "#6e4c30" : "#4a3222"; l.fillRect(Round(x + Cos(b) * (4 + q * 18)), Round(y - Sin(q * PI) * 14 + Sin(b) * 4), 2, 2); }
        }
        // the flashes: it lights up in his hand; it goes out; a flower of fire opens on a foe and its petals fly
        static void fernFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life;
          if (f.type == "fernlit") {
            double cx = X(f.x), cy = Y(f.y);
            l.globalCompositeOperation = "lighter"; glow(cx, cy - 6, 20 + 46 * k, "rgba(255,130,50,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 16; i++) { double a = i / 16.0 * PI * 2, d = 8 + 34 * Sqrt(k), x = cx + Cos(a) * d, y = cy + 4 + Sin(a) * d * 0.7; l.fillStyle = i % 2 != 0 ? $"rgba(186,242,126,{(1 - k).toFixed(3)})" : $"rgba(255,178,58,{(1 - k).toFixed(3)})"; l.fillRect(Round(x), Round(y), 2, 2); l.fillRect(Round(x), Round(y) - 2, 1, 2); }
          } else if (f.type == "fernout") {
            double cx = X(f.x), cy = Y(f.y) - 10;
            for (int i = 0; i < 9; i++) { double a = hash(i, 71) * 6.28, d = 4 + 16 * k * (0.5 + hash(i, 72)); l.fillStyle = $"rgba({(i % 2 != 0 ? "70,60,84" : "110,98,120")},{(0.55 * (1 - k)).toFixed(3)})"; double w = Round(3 + 4 * k); l.fillRect(Round(cx + Cos(a) * d - w / 2), Round(cy - 22 * k + Sin(a) * d * 0.6 - w / 2), w, w); }
            for (int i = 0; i < 7; i++) { l.fillStyle = i % 2 != 0 ? $"rgba(150,40,60,{(1 - k).toFixed(3)})" : $"rgba(90,30,50,{(1 - k).toFixed(3)})"; l.fillRect(Round(cx + (i - 3) * 4 + Sin(k * 8 + i) * 3), Round(cy + 18 * k + hash(i, 73) * 6), 2, 1); }
          } else {
            double cx = X(f.x), cy = Y(f.y) - 4, Q = CONFIG.props.fern.squash, R1 = f.r * PPU, q = Min(1, k / 0.5), e = 1 - (1 - q) * (1 - q);
            l.globalCompositeOperation = "lighter"; glow(cx, cy, R1 * (0.7 + 0.3 * e), "rgba(220,70,20,A)", 0.42 * (1 - k)); l.globalCompositeOperation = "source-over";
            if (q < 1) { l.strokeStyle = $"rgba(255,190,90,{(0.8 * (1 - q)).toFixed(3)})"; l.lineWidth = 2; l.beginPath(); l.ellipse(cx, cy + 6, R1 * (0.35 + 0.65 * e), R1 * (0.35 + 0.65 * e) * Q, 0, 0, PI * 2); l.stroke(); }
            if (k < 0.62) spr("fernbloom", Min(5, 2 + Floor(k * 9)), cx, cy - 2, f.n % 2 == 1, null, k < 0.4 ? 1 : 1 - (k - 0.4) / 0.25);
            for (int i = 0; i < 9; i++) {
              double a = i / 9.0 * PI * 2 + f.n, d = R1 * (0.3 + 0.95 * e), z = Sin(Min(1, k * 1.2) * PI) * 9, x = Round(cx + Cos(a) * d), y = Round(cy + Sin(a) * d * Q - z);
              l.globalAlpha = Min(1, (1 - k) * 1.8); l.fillStyle = "#8a1236"; l.fillRect(x - 1, y - 1, 4, 3); l.fillStyle = i % 2 != 0 ? "#ff6a2a" : "#ffb23a"; l.fillRect(x, y - 1, 2, 2); l.globalAlpha = 1;
            }
          }
        }
    }
}
