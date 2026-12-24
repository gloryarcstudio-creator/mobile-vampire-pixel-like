// render.js: Потешные огни (C308): salDir, saluteGround, drawRocket, saluteBack, saluteSky, saluteShot, drawFirebird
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
        // Потешные огни. A rocket's colours: main, pale, deep; its burst's shape goes by its number too
        static readonly string[][] SAL_COL = { new[] { "255,96,76", "255,214,170", "196,44,52" }, new[] { "96,168,255", "226,244,255", "52,95,210" }, new[] { "255,200,60", "255,246,196", "204,138,28" }, new[] { "120,236,130", "240,255,214", "38,154,88" }, new[] { "196,132,255", "248,232,255", "134,64,204" }, new[] { "255,130,184", "255,232,242", "208,58,132" }, new[] { "255,150,44", "255,242,190", "226,90,22" } };
        static readonly int[] SAL_N = { 30, 28, 24, 35, 36, 34, 40 };
        static double salVx, salVy;
        // where spark i of burst k flies: inside the unit circle
        static void salDir(int k, int i) {
          int n = SAL_N[k];
          double x, y;
          if (k == 1) { double a = i / 20.0 * PI * 2, r = i < 20 ? 1 : 0.38; x = Cos(i < 20 ? a : i * 0.7854) * r; y = Sin(i < 20 ? a : i * 0.7854) * r; }   // a ring and a heart in it
          else if (k == 2) { double a = i / (double)n * PI * 2 + hash(i, 3) * 0.3, r = 0.55 + 0.45 * hash(i, 9); x = Cos(a) * r; y = Sin(a) * r; }   // a willow
          else if (k == 3) {   // a five-pointed star
            double q = i / (double)n * 10, j = Floor(q), f = q - j, a0 = j * PI / 5 - PI / 2, a1 = a0 + PI / 5, r0 = j % 2 != 0 ? 0.42 : 1, r1 = j % 2 != 0 ? 1 : 0.42;
            x = Cos(a0) * r0 * (1 - f) + Cos(a1) * r1 * f; y = Sin(a0) * r0 * (1 - f) + Sin(a1) * r1 * f;
          } else if (k == 4) { bool o = i < 22; double a = i / (o ? 22.0 : 14.0) * PI * 2, r = o ? 1 : 0.5; x = Cos(a) * r; y = Sin(a) * r; }   // two rings
          else if (k == 5) { double a = i / (double)n * PI * 2, sn = Sin(a); x = sn * sn * sn; y = -(13 * Cos(a) - 5 * Cos(2 * a) - 2 * Cos(3 * a) - Cos(4 * a)) / 17; }   // a heart
          else if (k == 6) { double a = i / 10.0 * PI * 2, r = 0.34 + 0.22 * (i / 10); x = Cos(a) * r; y = Sin(a) * r; }   // a crown of ten rays
          else { double a = i * 2.39996, r = Sqrt((i + 0.5) / n); x = Cos(a) * r; y = Sin(a) * r; }   // a full ball
          salVx = x; salVy = y;
        }
        // on the ground: the cord from rocket to rocket (the last one's runs to his hands), what has burnt of it, the scorched holes, the
        // rings where sparks will come down
        static void saluteGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.salute; var h = s.hero;
          void cord(double x0, double y0, double x1, double y1, double d0, double at, bool odd) {
            double dx = x1 - x0, dy = y1 - y0, L = Hypot(dx, dy); int n = (int)Max(1, Floor(L / 2));
            for (int j = 0; j < n; j++) {
              double q = j / (double)n, w = Sin(q * PI) * (odd ? 3 : -3), x = Round(x0 + dx * q - dy / Or(L, 1) * w), y = Round(y0 + dy * q + dx / Or(L, 1) * w);
              if (d0 + L / PPU * q < at) { if (j % 2 == 0) { l.fillStyle = "rgba(26,20,20,0.5)"; l.fillRect(x, y, 2, 1); } continue; }
              l.fillStyle = "rgba(10,6,16,0.4)"; l.fillRect(x, y + 1, 2, 1);
              l.fillStyle = j % 3 == 0 ? "#8a6236" : "#e2c48a"; l.fillRect(x, y, 2, 1);
            }
          }
          foreach (var row in s.salRows) {
            var P = row.pts; double at = row.lit ? row.at : -1;
            for (int i = 1; i < P.Count; i++) cord(X(P[i - 1].x) + 2, Y(P[i - 1].y), X(P[i].x) - 2, Y(P[i].y), P[i - 1].d, at, i % 2 != 0);
            if (!row.lit && s.salute != null && h.fly == null) { var p = P[P.Count - 1]; cord(X(p.x) + 2, Y(p.y), X(h.x), Y(h.y) + 4, 0, -1, P.Count % 2 != 0); }
            foreach (var p in P) {
              if (p.t < 0) continue;
              double x = Round(X(p.x)), y = Round(Y(p.y));
              l.fillStyle = "rgba(20,14,16,0.55)"; l.fillRect(x - 3, y - 1, 6, 3); l.fillRect(x - 2, y - 2, 4, 5);
              var c = SAL_COL[(int)(p.k % 7)]; double w = Min(1, p.t / C.rise), R = C.r * PPU, cx = X(p.bx), cy = Y(p.by), e = p.t < C.rise + C.fall ? 1 : Max(0, 1 - (p.t - C.rise - C.fall) / 0.4);
              if (cx < -R || cy < -R || cx > W + R || cy > H + R || e <= 0) continue;
              l.fillStyle = $"rgba({c[0]},{(0.5 * w * e).toFixed(3)})";
              for (int i = 0; i < 28; i++) { double a = i / 28.0 * PI * 2 + s.t * 0.8; l.fillRect(Round(cx + Cos(a) * R), Round(cy + Sin(a) * R * C.squash), i % 2 != 0 ? 1 : 2, 1); }
              if (p.t >= C.rise) {   // its light on the ground
                double u = (p.t - C.rise) / C.fall;
                l.globalCompositeOperation = "lighter"; glow(cx, cy, R * 1.25, $"rgba({c[0]},A)", 0.34 * Max(0, 1 - u * 0.75) * e); l.globalCompositeOperation = "source-over";
              }
            }
          }
        }
        // one that stands yet: it drops into the ground as he sets it
        static void drawRocket(Game s, SalRocket p, Func<double, double> X, Func<double, double> Y) {
          double x = X(p.x), y = Y(p.y), q = Min(1, (s.t - p.at) / 0.16); var img = SP["rocket"][(int)(p.k % 7)];
          if (x < -20 || y < -10 || x > W + 20 || y > H + 40) return;
          shadow(x, y + 1, 7);
          l.drawImage(img.n, Round(x - img.w / 2.0), Round(y - img.h + 2 - (1 - q) * 9));
        }
        // the rockets he still holds stick out over his back
        static void saluteBack(Game s, double sx, double sy) {
          var S = s.salute; var h = s.hero; double n = Min(3, S.left), k0 = CONFIG.props.salute.n - S.left % CONFIG.props.salute.n;
          for (int i = 0; i < n; i++) {
            var c = SAL_COL[(int)((k0 + i) % 7)]; double x = Round(sx - Or(h.facing, 1) * (5 + i * 3)), y = Round(sy - 14 + i * 2 + (i % 2));
            l.fillStyle = "#1a0e18"; l.fillRect(x - 2, y - 3, 5, 12);
            l.fillStyle = $"rgb({c[0]})"; l.fillRect(x - 1, y - 1, 3, 9); l.fillRect(x, y - 2, 1, 1);
            l.fillStyle = $"rgb({c[1]})"; l.fillRect(x - 1, y + 1, 3, 1); l.fillRect(x - 1, y - 1, 1, 2);
          }
        }
        // over the night and the crowd: the fire on the cord, rockets on their way up, the bursts, those who stare, the Firebird
        static void saluteSky(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) {   // little coloured stars over each head turned up
            if (!(e.gazeT > 0) || e.dead || e.under) continue;
            double x = X(e.x), y = Y(e.y);
            if (x < -10 || y < -10 || x > W + 10 || y > H + 30) continue;
            var sp = SP[ENEMIES[e.type].sprite]; double hgt = sp != null ? sp[0].h : 20; var c = SAL_COL[(int)(Floor(s.t * 3 + e.phase * 3) % 7)]; double tw = Floor(s.t * 8 + e.phase * 5) % 4, px = Round(x + (tw % 2 != 0 ? 3 : -3)), py = Round(y - hgt / 2 - 4);
            l.fillStyle = $"rgba({c[0]},0.9)"; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3);
            if (tw < 2) { l.fillStyle = $"rgb({c[1]})"; l.fillRect(px, py, 1, 1); }
          }
          l.globalCompositeOperation = "lighter";
          foreach (var row in s.salRows) {
            var P = row.pts;
            if (row.lit && row.at < P[P.Count - 1].d) {   // the fire runs along the cord
              int i = 1; while (i < P.Count - 1 && P[i].d < row.at) i++;
              var a = P[i - 1]; var b = P[i]; double q = Max(0, Min(1, (row.at - a.d) / Max(0.001, b.d - a.d))), x = X(a.x + (b.x - a.x) * q), y = Y(a.y + (b.y - a.y) * q);
              glow(x, y, 12, "rgba(255,190,90,A)", 0.8);
              for (int j = 0; j < 9; j++) { double g = (s.t * 5 + j / 9.0) % 1, an = hash(j, Floor(s.t * 5 + j / 9.0)) * 6.28; l.fillStyle = j % 2 != 0 ? $"rgba(255,226,150,{(1 - g).toFixed(3)})" : $"rgba(255,140,50,{(1 - g).toFixed(3)})"; l.fillRect(Round(x + Cos(an) * g * 9), Round(y + Sin(an) * g * 6 - g * 5), j % 3 != 0 ? 1 : 2, 1); }
            }
            foreach (var p in P) if (p.t >= 0) saluteShot(s, p, X, Y);
          }
          l.globalCompositeOperation = "source-over";
          foreach (var row in s.salRows) if (row.bird != null) drawFirebird(s, row.bird, X, Y);
        }
        static void saluteShot(Game s, SalRocket p, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.salute; int k = (int)(p.k % 7); var c = SAL_COL[k]; double x0 = X(p.x), y0 = Y(p.y) - 8, cx = X(p.bx), gy = Y(p.by), cy = gy - C.high * PPU, R = C.r * PPU;
          if (cx < -R - 30 || cx > W + R + 30 || gy < -R || cy > H + R) return;
          if (p.t < C.rise) {
            double w = p.t / C.rise, vx = 0, vy = 0;
            void on(double q) { double e = 1 - (1 - q) * (1 - q); vx = x0 + (cx - x0) * q + Sin(q * 9 + k) * 1.5; vy = y0 + (cy - y0) * e; }
            for (int j = 14; j >= 1; j--) { double q = w - j * 0.035; if (q < 0) continue; on(q); double al = (1 - j / 15.0) * 0.9; l.fillStyle = j < 4 ? $"rgba(255,240,190,{al.toFixed(3)})" : j % 2 != 0 ? $"rgba(255,170,70,{al.toFixed(3)})" : $"rgba({c[0]},{al.toFixed(3)})"; l.fillRect(Round(vx + (hash(j, k) - 0.5) * j * 0.5), Round(vy + j * 0.4), j < 6 ? 2 : 1, 2); }
            on(w); double x = Round(vx), y = Round(vy);
            glow(x, y + 5, 11, "rgba(255,200,110,A)", 0.8);
            l.globalCompositeOperation = "source-over";
            var img = SP["rocket"][k]; double lean = Round(Max(-0.6, Min(0.6, (cx - x0) / 90)) / (PI / 32)) * (PI / 32);
            l.save(); l.translate(x, y); l.rotate(lean); l.drawImage(img.n, -Floor(img.w / 2.0), -7); l.restore();
            l.globalCompositeOperation = "lighter";
            return;
          }
          double qq = p.t - C.rise, u = qq / C.fall; int n = SAL_N[k], @long = k == 2 || k == 6 ? 6 : 4;
          if (u < 0.45) glow(cx, cy, R * (0.4 + 0.7 * u), $"rgba({c[u < 0.12 ? 1 : 0]},A)", 0.75 * (1 - u / 0.45));
          if (u > 1.7) return;
          l.globalCompositeOperation = "source-over";   // (added up they would all turn white)
          for (int i = 0; i < n; i++) {
            salDir(k, i);
            double ux = salVx, uy = salVy;
            if (u >= 1) {   // it lies where it fell, twinkling, and goes out
              double g = (u - 1) / 0.7 * (0.7 + 0.6 * hash(i, 5)); if (g >= 1 || Floor(s.t * 14 + i) % 3 == 0) continue;
              l.fillStyle = $"rgba({c[i % 3 != 0 ? 0 : 1]},{(1 - g).toFixed(3)})"; l.fillRect(Round(cx + ux * R), Round(gy + uy * R * C.squash), 1 + (i % 2), 1); continue;
            }
            for (int j = @long; j >= 0; j--) {
              double v = u - j * 0.045; if (v < 0) continue;
              double o = 1 - v, e = 1 - o * o * o * o, sq = 0.95 + (C.squash - 0.95) * v, x = cx + ux * R * e, y = cy + uy * R * sq * e + C.high * PPU * Pow(v, 2.6), al = (1 - j / (double)(@long + 1)) * (u > 0.8 ? 0.85 : 1);
              l.fillStyle = $"rgba({c[u < 0.16 ? 1 : j == 0 ? (Floor(s.t * 18 + i * 3) % 4 == 0 ? 1 : 0) : j < 3 ? 0 : 2]},{al.toFixed(3)})";
              l.fillRect(Round(x), Round(y), j < 2 && u < 0.75 ? 2 : 1, j < 2 ? 2 : 1);
            }
          }
          l.globalCompositeOperation = "lighter";
        }
        static void drawFirebird(Game s, SalBird B, Func<double, double> X, Func<double, double> Y) {
          var F = CONFIG.props.salute.bird; double @out = B.end > 0 ? 1 - B.end / F.away : B.i < 0 ? 1 : 0, x = X(B.x), gy = Y(B.y), y = gy - F.high * PPU - @out * @out * 70 - Sin(B.t * 5) * 2, al = Min(1, B.t / 0.25) * (1 - Max(0, @out - 0.4) / 0.6);
          if (x < -70 || x > W + 70 || y < -70 || gy > H + 130 || al <= 0) return;
          var img = SP["firebird"][(int)(Floor(B.t * 9) % 4)]; double tilt = Round(Max(-0.6, Min(0.6, B.dy * 0.5)) * (B.flip ? -1 : 1) / (PI / 32)) * (PI / 32);
          if (@out == 0) shadow(x, gy + 4, 26);
          l.globalCompositeOperation = "lighter";
          glow(x, gy, F.r * PPU * 1.3, "rgba(255,150,50,A)", 0.4 * al * (1 - @out));
          glow(x, y, 46, "rgba(255,190,80,A)", 0.55 * al);
          for (int i = 0; i < 34; i++) {   // her feathers shed sparks that rain on the row
            double g = (B.t * 1.5 + i / 34.0) % 1, a = g * 0.66; if (a > B.t) continue;
            double bx = x - B.dx * F.speed * PPU * a * (@out != 0 ? 0.3 : 1) + (hash(i, 2) - 0.5) * 40, by = y - B.dy * F.speed * PPU * a * (@out != 0 ? 0.3 : 1) + (hash(i, 7) - 0.5) * 18 + g * g * F.high * PPU;
            l.fillStyle = i % 3 == 0 ? $"rgba(255,246,200,{(al * (1 - g)).toFixed(3)})" : i % 3 == 1 ? $"rgba(255,176,60,{(al * (1 - g)).toFixed(3)})" : $"rgba(255,96,40,{(al * (1 - g)).toFixed(3)})";
            l.fillRect(Round(bx), Round(by), i % 2 != 0 ? 2 : 1, 2);
          }
          l.globalCompositeOperation = "source-over";
          l.globalAlpha = al;
          l.save(); l.translate(Round(x), Round(y)); l.rotate(tilt); l.drawImage(B.flip ? img.f : img.n, -Floor(img.w / 2.0), -Floor(img.h / 2.0)); l.restore();
          l.globalAlpha = 1;
        }
    }
}
