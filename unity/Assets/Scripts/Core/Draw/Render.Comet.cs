// render.js: Хвостатая звезда (C309): cometTail, cometStar, the motes that fly up to her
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
        // Хвостатая звезда: her tail on the ground, a soft fan of cold light, bent back a little the way she turns, with ribbons of
        // dust streaming out along it, brighter with each foe felled there; as she lashes it, the fans it has just left trail after it
        static void cometTail(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.comet; var k = s.comet; var h = s.hero; double cx = X(h.x), cy = Y(h.y) + 4, up = Min(1, (s.t - k.at) / 0.7), R = C.reach * PPU * up; bool lash = k.whip >= 0, full = lash || k.full > 0; double bend = -k.dir * (lash ? 0.5 : 0.16);
          double pow = (full ? 1 : 0.5 + 0.35 * k.n / C.need) * (s.t < k.rest ? 0.6 : 1) * up;
          void fan(double a, double w, double z, string c, double al) {   // (flat leaves one in another, not a gradient: they are wide, and a phone draws them in half the time)
            double L = R * z, tp = z < 0.9 ? 0.55 : 0; l.fillStyle = $"rgba({c},{al.toFixed(3)})"; l.beginPath(); l.moveTo(cx, cy);
            for (int i = 0; i <= 6; i++) { double q = i / 6.0, b = a - w * (1 - tp * q * q * q) + bend * (q * q - 0.4); l.lineTo(cx + Cos(b) * L * q, cy + Sin(b) * L * q); }
            for (int i = 1; i < 6; i++) { double b = a + w * (1 - tp) * (i / 3.0 - 1) + bend * 0.6, z1 = L * (1 + tp * 0.3 * Sin(i / 6.0 * PI)); l.lineTo(cx + Cos(b) * z1, cy + Sin(b) * z1); }
            for (int i = 6; i > 0; i--) { double q = i / 6.0, b = a + w * (1 - tp * q * q * q) + bend * (q * q - 0.4); l.lineTo(cx + Cos(b) * L * q, cy + Sin(b) * L * q); }
            l.closePath(); l.fill();
          }
          l.globalCompositeOperation = "lighter";
          if (lash) for (int j = 3; j >= 1; j--) { double q = Max(0, k.whip - j * 0.05) / C.whip; fan(k.a0 + k.dir * PI * 2 * q * q * (3 - 2 * q), C.half * 0.9, 0.95, "90,140,255", 0.11 * (1 - j / 4.0)); }
          fan(k.a, C.half, 1, "90,120,255", 0.1 * pow); fan(k.a, C.half * 0.8, 0.86, "100,150,255", 0.08 * pow); fan(k.a, C.half * 0.55, 0.68, "120,180,255", 0.08 * pow); fan(k.a, C.half * 0.3, 0.46, "150,205,255", 0.08 * pow);
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 90; i++) {   // the dust: strokes running out along the ribbons, thinning towards the end
            double v = 0.3 + 0.35 * hash(i, 2) + (full ? 0.5 : 0), q = (s.t * v + hash(i, 3)) % 1, rib = (i % 9) / 8.0 * 2 - 1, a0 = k.a + (rib * 0.88 + (hash(i, 1) - 0.5) * 0.16) * C.half, al = Min(1, q * 6) * (1 - q * 0.85) * (0.5 + 0.5 * pow); int n = i % 3 == 0 ? 6 : 3;
            for (int j = 0; j < n; j++) {
              double u = q - j * 0.011; if (u < 0.03) break;
              double a = a0 + bend * (u * u - 0.4), x = Round(cx + Cos(a) * R * u), y = Round(cy + Sin(a) * R * u);
              l.fillStyle = $"rgba({(i % 10 == 0 ? "255,230,150" : j == 0 ? "240,250,255" : i % 2 != 0 ? "160,212,255" : "128,160,255")},{(al * (1 - j / (double)n)).toFixed(3)})"; l.fillRect(x, y, j < 2 && i % 3 == 0 ? 2 : 1, j < 2 && i % 3 == 0 ? 2 : 1);
            }
          }
        }
        const double COMET_UP = 40;   // px from his feet to the star
        // …and the star herself over his head, sparks falling from her to the ground along the tail; six motes round her light up as
        // the foes are felled
        static void cometStar(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.omen.comet; var k = s.comet; var h = s.hero; double up = Min(1, (s.t - k.at) / 0.7), x = Round(X(h.x)), y = Round(Y(h.y) + 4 - COMET_UP * up + Sin(s.t * 2.2) * 1.5); bool full = k.whip >= 0 || k.full > 0;
          double g = full ? 1 : k.n / C.need;
          l.globalCompositeOperation = "lighter";
          glow(x, y, 14 + 8 * g, "rgba(90,140,255,A)", 0.4 + 0.2 * g);
          if (full) glow(x, y, 30, "rgba(255,214,120,A)", 0.24 + 0.1 * Sin(s.t * 40));
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 16; i++) {   // sparks from the star down to the head of the fan
            double q = (s.t * (0.9 + 0.5 * hash(i, 5)) + hash(i, 6)) % 1, a = k.a + (hash(i, 7) * 2 - 1) * C.half * 0.8, r = 6 + q * 44;
            l.fillStyle = $"rgba({(i % 4 == 0 ? "255,236,170" : i % 2 != 0 ? "200,232,255" : "130,180,255")},{((1 - q) * 0.95 * up).toFixed(3)})";
            l.fillRect(Round(x + Cos(a) * r), Round(y + 2 + (Y(h.y) + 4 - y) * q * q + Sin(a) * r), i % 3 != 0 ? 1 : 2, i % 3 != 0 ? 1 : 2);
          }
          var sp = SP["cometStar"][(int)(Floor(s.t * (full ? 16 : 6)) % 4)]; l.drawImage(sp.n, x - 10, y - 10);
          if (up == 1) for (int i = 0; i < 6; i++) {
            bool on = full || k.n >= (i + 1) * C.need / 6; double a = i / 6.0 * PI * 2 + s.t * 0.9, px = Round(x + Cos(a) * 14), py = Round(y + Sin(a) * 5 + 2);
            if (Sin(a) < 0 && Abs(px - x) < 8) continue;   // behind the star
            l.fillStyle = on ? "#fff0b0" : "rgba(60,80,150,0.8)"; l.fillRect(px, py, on ? 2 : 1, on ? 2 : 1);
          }
        }
        // a light goes up from the felled to the star
        static void cometMote(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, q = k * k * (3 - 2 * k), x1 = X(s.hero.x), y1 = Y(s.hero.y) + 4 - COMET_UP, x0 = X(f.x), y0 = Y(f.y);
          for (int j = 0; j < 5; j++) { double v = Max(0, q - j * 0.05), x = x0 + (x1 - x0) * v, y = y0 + (y1 - y0) * v - Sin(v * PI) * 14; l.fillStyle = $"rgba({(j != 0 ? "150,205,255" : "255,246,200")},{(1 - j * 0.2).toFixed(3)})"; l.fillRect(Round(x) - (j != 0 ? 0 : 1), Round(y) - (j != 0 ? 0 : 1), j != 0 ? 1 : 3, j != 0 ? 1 : 3); }
        }
    }
}
