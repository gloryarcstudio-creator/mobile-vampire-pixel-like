// render.js: Элита-привратница (C322): doorChalk, doorGround, drawDoor, doorSigns, doorFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Элита-привратница. While she knocks the doors are lines of chalk, drawn from the sill up and over; then the paint comes and the
        // leaf swings open on a swirl of night (blue, where they go in) or of evening (red, where they come out)
        static readonly double[][] DOOR_CHALK = { new double[] { -13, 0 }, new double[] { -13, -30 }, new double[] { -9, -37 }, new double[] { 0, -43 }, new double[] { 9, -37 }, new double[] { 13, -30 }, new double[] { 13, 0 }, new double[] { 9, 0 }, new double[] { 9, -24 }, new double[] { 5, -30 }, new double[] { 0, -31 }, new double[] { -5, -30 }, new double[] { -9, -24 }, new double[] { -9, 0 }, new double[] { 9, 0 } };
        static readonly string[] DOOR_RGB = { "150,190,255", "255,170,90" };
        const double DOOR_W = 30;
        static void doorChalk(double x, double y, double q, int i, double jump) {   // `q`: how much of it is drawn
          double left = q * 250;
          l.fillStyle = $"rgba({(i != 0 ? "255,226,190" : "226,238,255")},0.95)";
          for (int n = 1; n < DOOR_CHALK.Length && left > 0; n++) {
            double x0 = DOOR_CHALK[n - 1][0], y0 = DOOR_CHALK[n - 1][1], x1 = DOOR_CHALK[n][0], y1 = DOOR_CHALK[n][1], d = Hypot(x1 - x0, y1 - y0);
            for (int k = 0; k < d && k < left; k += 1) {
              if ((n * 31 + k * 7) % 11 == 0) continue;   // chalk skips
              double px = Round(x + x0 + (x1 - x0) * k / d), py = Round(y + y0 + (y1 - y0) * k / d - jump); l.fillRect(px, py, 2, 2);
              if (k + 1 >= left || (n == DOOR_CHALK.Length - 1 && k + 1 >= d && q < 1)) { l.fillRect(px - 2, py, 6, 2); l.fillRect(px, py - 2, 2, 6); }   // where the chalk is now
            }
            left -= d;
          }
        }
        static (double, double) doorEnd(Doors k, int i) => i != 0 ? (k.bx, k.by) : (k.ax, k.ay);
        static void doorGround(Game s, Doors k, Func<double, double> X, Func<double, double> Y) {   // the light it throws before it, and the dotted ring: put your hand to it from here
          var Tr = CONFIG.elite.traits["door"];
          for (int i = 0; i < 2; i++) {
            var (wx, wy) = doorEnd(k, i); double x = Round(X(wx)), y = Round(Y(wy)), u = k.t - Tr.knock;
            if (x < -60 || y < -60 || x > W + 60 || y > H + 80) continue;
            if (u < 0) { pxEllipse(l, x, y + 1, 17, 4, $"rgba({DOOR_RGB[i]},{(0.12 + 0.2 * k.t / Tr.knock).toFixed(3)})"); continue; }
            double a = Min(1, u / 0.25) * (Tr.open - u < 0.8 ? 0.5 + 0.5 * Cos(u * 30) : 1);
            l.fillStyle = $"rgba({DOOR_RGB[i]},{(0.2 * a).toFixed(3)})";
            for (int j = 0; j < 16; j++) l.fillRect(x - 9 - Round(j * 0.55), y + 1 + j, 18 + Round(j * 0.55) * 2, 1);
            double r = (s.hero.r + Tr.touch) * PPU + 3;
            for (int n = 0; n < 18; n++) { double b = n / 18.0 * PI * 2 + s.t * 0.8, px = Round(x + Cos(b) * r), py = Round(y - 5 + Sin(b) * r * 0.7); l.fillStyle = "rgba(30,14,30,0.5)"; l.fillRect(px - 1, py + 1, 3, 1); l.fillStyle = $"rgba(255,244,190,{(0.75 * a).toFixed(3)})"; l.fillRect(px - 1, py, 3, 1); }
          }
        }
        static void drawDoor(Game s, Doors k, int i, Func<double, double> X, Func<double, double> Y) {
          var Tr = CONFIG.elite.traits["door"]; var (wx, wy) = doorEnd(k, i); double x = Round(X(wx)), y = Round(Y(wy)), u = k.t - Tr.knock;
          if (x < -40 || y < -20 || x > W + 40 || y > H + 60) return;
          if (u < 0) { double b = (k.t % (Tr.knock / 3)) / 0.1; doorChalk(x, y, k.t / (Tr.knock * 0.85), i, b < 1 ? Round(2 * Sin(b * PI)) : 0); return; }
          pxEllipse(l, x, y, 16, 3, "rgba(10,6,20,0.45)");
          double f = Min(3, Floor(u / 0.07)), pop = u < 0.12 ? 2 : 0;
          l.drawImage(SP["doorvoid"][(int)(i * 4 + Floor(s.t * 6) % 4)].n, x - DOOR_W / 2, y - 42 - pop);
          var im = SP["folkdoor"][(int)(i * 4 + f)]; l.drawImage(im.n, x - Floor(im.w / 2.0), y - 42 - pop);
          if (Tr.open - u < 0.8 && Floor(u * 12) % 2 != 0) { l.fillStyle = $"rgba({DOOR_RGB[i]},0.35)"; l.fillRect(x - 9, y - 26, 18, 25); }   // about to shut
        }
        static readonly string[] DOOR_PALM = { ".1.1.1..", ".1.1.1.1", ".1.1.1.1", ".1111111", "11111111", ".1111111", "..11111.", "..1111.." };
        static void doorSigns(Game s, Func<double, double> X, Func<double, double> Y) {   // over the night: a palm over each door that can be slammed; her knuckles as she knocks
          var Tr = CONFIG.elite.traits["door"];
          foreach (var k in s.doors) {
            if (k.t < Tr.knock + Tr.young) continue;
            for (int i = 0; i < 2; i++) {
              var (wx, wy) = doorEnd(k, i); double d = Hypot(wx - s.hero.x, wy - s.hero.y), x = Round(X(wx)), y = Round(Y(wy)) - 56 + (Sin(s.t * 9) > 0 ? 0 : 2);
              if (d > 95) continue;
              for (int j = 0; j < 8; j++) for (int n = 0; n < 8; n++) if (DOOR_PALM[j][n] == '1') { l.fillStyle = "rgba(24,10,26,0.9)"; l.fillRect(x - 5 + n, y - 1 + j, 3, 3); }
              for (int j = 0; j < 8; j++) for (int n = 0; n < 8; n++) if (DOOR_PALM[j][n] == '1') { l.fillStyle = j < 4 ? "#fff4d8" : "#ffd8a0"; l.fillRect(x - 4 + n, y + j, 1, 1); }
            }
          }
          foreach (var e in s.enemies) {
            if (!(e.dorK > 0) || e.dead) continue;
            double t = Tr.knock - e.dorK, q = (t % (Tr.knock / 3)) / (Tr.knock / 3), sd = s.hero.x < e.x ? -1 : 1, x = Round(X(e.x) + sd * (e.r * PPU + 5)), y = Round(Y(e.y) - 8);
            l.fillStyle = $"rgba(255,250,220,{(1 - q).toFixed(3)})";
            for (int i = -2; i <= 2; i++) for (int j = 0; j < 4; j++) { double r = 4 + q * 9 + j, a = i * 0.45; l.fillRect(Round(x + sd * Cos(a) * r), Round(y + Sin(a) * r), 2, 1); }
          }
        }
        static void doorFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          if (f.type != "doorknock" && f.type != "doorgo" && f.type != "doorfade" && f.type != "doorbang") return;
          double q = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)); int kk = (int)f.k;
          if (x < -90 || y < -90 || x > W + 90 || y > H + 120) return;
          if (f.type == "doorknock") {   // a rap on wood that is not there yet
            l.fillStyle = $"rgba(255,250,220,{(1 - q).toFixed(3)})";
            for (int i = 0; i < 8; i++) { double a = i * PI / 4 + 0.4, r = 5 + 8 * Sqrt(q) + f.k * 2; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 20 + Sin(a) * r) - 1, 2, 2); l.fillRect(Round(x + Cos(a) * (r + 3)) - 1, Round(y - 20 + Sin(a) * (r + 3)) - 1, 2, 2); }
          } else if (f.type == "doorgo") {   // in it goes, smaller and smaller; or out of nothing, larger and larger
            var fs = SP[f.sprite][0]; double k = kk != 0 ? 0.4 + 0.6 * q : 1 - 0.6 * q, w = Round(fs.w * k), h = Round(fs.h * k);
            l.globalAlpha = kk != 0 ? 0.3 + 0.7 * q : 1 - 0.8 * q; l.drawImage(kk != 0 ? fs.n : fs.wn, 0, 0, fs.w, fs.h, x - Floor(w / 2), y - 2 - h - Round((1 - k) * 8), w, h); l.globalAlpha = 1;
            l.fillStyle = $"rgba({DOOR_RGB[kk]},{(1 - q).toFixed(3)})";
            for (int i = 0; i < 8; i++) { double a = i * 0.785 + 0.2, r = kk != 0 ? 5 + 13 * q : 18 - 13 * q; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 16 + Sin(a) * r) - 1, 2, 2); }
          } else if (f.type == "doorfade") {   // rubbed off, from the top down
            l.globalAlpha = 1 - q;
            if (T(f.n)) { var im = SP["folkdoor"][(int)(kk * 4 + Max(0, 2 - Floor(q * 6)))]; double c = Round(im.h * q * 0.8); l.drawImage(im.n, 0, c, im.w, im.h - c, x - Floor(im.w / 2.0), y - 42 + c, im.w, im.h - c); } else doorChalk(x, y, 1, kk, 0);
            l.globalAlpha = 1; l.fillStyle = $"rgba(240,236,224,{(0.8 * (1 - q)).toFixed(3)})";
            for (int i = 0; i < 10; i++) l.fillRect(Round(x + (hash(i, 3) - 0.5) * 30), Round(y - 42 * (1 - q * 0.8) + hash(i, 5) * 8 + q * 14), 2, 1);
          } else {   // bang
            double R = f.r * PPU, u = 1 - (1 - q) * (1 - q), sh = q < 0.45 ? (Floor(q * 40) % 2 != 0 ? 2 : -2) : 0; var im = SP["folkdoor"][kk * 4];
            l.globalAlpha = q < 0.55 ? 1 : (1 - q) / 0.45; l.drawImage(im.n, x - Floor(im.w / 2.0) + sh, y - 42); l.globalAlpha = 1;
            l.strokeStyle = $"rgba(255,244,214,{(0.9 * (1 - q)).toFixed(3)})"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R * u, R * 0.7 * u, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            for (int i = 0; i < 16; i++) {
              double a = i / 16.0 * PI * 2 + hash(f.seed, i) * 0.3, r0 = R * (0.35 + 0.6 * u), r1 = r0 + 9 * (1 - q);
              l.fillStyle = i % 2 != 0 ? $"rgba(255,252,232,{(1 - q).toFixed(3)})" : $"rgba({DOOR_RGB[kk]},{(1 - q).toFixed(3)})";
              for (double r = r0; r < r1; r += 2) l.fillRect(Round(x + Cos(a) * r), Round(y - 4 + Sin(a) * r * 0.7), 2, 2);
            }
            for (int i = 0; i < 9; i++) { double v = hash(f.seed + 5, i), px = Round(x + (v - 0.5) * 60 * (0.3 + u)), py = Round(y + 3 - Sin(PI * Min(1, q * 1.3)) * (6 + 12 * hash(f.seed + 9, i))); l.fillStyle = $"rgba(206,190,160,{(0.8 * (1 - q)).toFixed(3)})"; l.fillRect(px, py, 3, 2); }
          }
        }
    }
}
