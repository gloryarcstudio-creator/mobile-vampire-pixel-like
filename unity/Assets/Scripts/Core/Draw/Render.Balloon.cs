// render.js: Надутая элита (C340): blnGround, blnArrows, blnBody, blnSkin, blnFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Надутая элита (blnAct in Sim.Balloon.cs). `blnGround`: the shadow she casts, beads that tell how long she will stay taut, the red lane of a dart;
        // `blnSkin`: the shine on her, the knot and the string; `blnFx`: the kick, the bang, scraps of rubber
        static void blnGround(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var Tr = CONFIG.elite.traits["balloon"]; double x = X(e.x), y = Y(e.y) + Round(e.r * PPU * 0.8), R = e.r * PPU;
          pxEllipse(l, x, y, R * 0.8, R * 0.3, "rgba(12,8,30,0.45)");
          if (e.blnSt == "aim") {
            double q = 1 - e.blnT / Tr.aim, L = (Tr.zip * Tr.leg * 0.7 + e.r) * PPU, w = R, cx = X(e.x), cy = Y(e.y);
            l.save(); l.translate(Round(cx), Round(cy)); l.rotate(Atan2(e.blnUy, e.blnUx));
            l.globalAlpha = 0.16 + 0.16 * (Floor(s.t * 16) % 2); l.fillStyle = "#ff3a3a"; l.fillRect(0, -w, L, w * 2);
            l.globalAlpha = 0.4; l.fillRect(0, -w, L * q, w * 2); l.globalAlpha = 0.95; l.fillStyle = "#ff8a7a"; l.fillRect(0, -w, L, 1); l.fillRect(0, w - 1, L, 1);
            l.restore(); l.globalAlpha = 1;
            return;
          }
          if (e.blnSt != "ball") return;
          int n = 20; double left = Ceil(n * e.blnT / Tr.hold); bool hot = e.blnT < 1.2 && Floor(s.t * 10) % 2 != 0;   // twenty beads go out one by one
          for (int i = 0; i < n; i++) { double a = -PI / 2 + (double)i / n * PI * 2; l.fillStyle = i < left ? hot ? "#ff5a4a" : "#ffd84a" : "#4a3050"; l.fillRect(Round(x + Cos(a) * R * 1.35) - 1, Round(y - R * 0.3 + Sin(a) * R * 0.95) - 1, 3, 3); }
        }
        static void blnArrows(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {   // chevrons over the crowd's heads: gold where a kick would send her, red where she is about to dart
          var Tr = CONFIG.elite.traits["balloon"]; var h = s.hero; double R = e.r * PPU, dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1); bool red = e.blnSt == "aim";
          double ux = e.blnUx, uy = e.blnUy, L = Tr.zip * Tr.leg * 0.6;
          if (!red) {
            if (d > 95 || T(h.fly)) return;
            double run = h.moving && d < 40 ? 1 : 0, px = dx / d + h.dirX * run, py = dy / d + h.dirY * run, m = Hypot(px, py);
            ux = m > 0.2 ? px / m : dx / d; uy = m > 0.2 ? py / m : dy / d; L = Tr.speed * Tr.fly * 0.725;
          }
          for (int i = 0; i < 4; i++) {
            double u = (i + (s.t * (red ? 4 : 2)) % 1) / 4, c = R * (red ? 0.6 : 1.6) + u * L * PPU * (red ? 1 : 0.8), cx = X(e.x) + ux * c, cy = Y(e.y) + uy * c;
            l.globalAlpha = Min(1, Min(u * 5, (1 - u) * 3)) * (red || d < 50 ? 1 : 0.6);
            for (int j = 0; j < 2; j++) {
              l.strokeStyle = j == 0 ? (red ? "#3a0610" : "#4a2a08") : red ? "#ff5a4a" : i % 2 != 0 ? "#ffe060" : "#fff0a0"; l.lineWidth = j == 0 ? 8 : 4; l.beginPath();
              l.moveTo(Round(cx - ux * 10 - uy * 12), Round(cy - uy * 10 + ux * 12)); l.lineTo(Round(cx), Round(cy)); l.lineTo(Round(cx - ux * 10 + uy * 12), Round(cy - uy * 10 - ux * 12)); l.stroke();
            }
          }
          l.lineWidth = 1; l.globalAlpha = 1;
        }
        static void blnBody(HtmlCanvas img, double x, double y, double w, double h, double k) {   // row by row: the middle of her swells by `k` of its width, head and feet stay
          int n = (int)img.height;
          for (int i = 0; i < n; i++) {
            double ww = Round(w * (1 + k * Sin((i + 0.5) / n * PI))), y0 = Round(i * h / n), y1 = Round((i + 1) * h / n);
            if (y1 > y0) l.drawImage(img, 0, i, img.width, 1, x + Round((w - ww) / 2), y + y0, ww, y1 - y0);
          }
        }
        static void blnSkin(Game s, Foe a, double sx, double top, double dw, double dh, double D) {   // the fuller, the rounder and the glossier: pink rubber over her, `D` across when taut
          double k = a.blnK; bool on = a.blnSt == "ball"; double b = on ? 0.5 + 0.5 * Sin(s.t * (a.blnT < 1.2 ? 26 : 9)) : 0, rx = Round((dw + (D - dw) * k) / 2 + 1 + b * 2), ry = Round(dh / 2 + 1 + b), cy = Round(top + dh / 2);
          if (k < 0.2) return;
          l.globalAlpha = 0.34 * k; pxEllipse(l, sx, cy, rx, ry, "#ff7ac0");
          l.globalAlpha = 0.9 * k; l.strokeStyle = on && b > 0.5 ? "#ffe0f2" : "#ff6ab4"; l.lineWidth = on ? 3 : 2; l.beginPath(); l.ellipse(sx, cy, rx, ry, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
          l.fillStyle = "#ffffff";   // a glint, upper left
          double gx = Round(sx - rx * 0.56), gy = Round(cy - ry * 0.6), z = Round(3 + 4 * k);
          l.fillRect(gx, gy, z, 3); l.fillRect(gx - 3, gy + 3, 3, z); l.fillRect(gx + z + 3, gy, 3, 2);
          l.globalAlpha = 1;
          if (!on) return;
          double kx = Round(sx), ky = cy + ry + 1; l.fillStyle = "#ff4a9a"; l.fillRect(kx - 1, ky, 3, 2); l.fillRect(kx - 3, ky + 2, 7, 3);   // the knot and the string
          l.fillStyle = "#ffe0f0"; for (int i = 0; i < 12; i++) l.fillRect(Round(kx + Sin(i * 0.8 + s.t * 6) * 3), ky + 5 + i, 2, 1);
        }
        static readonly (double m, string c, double w)[] BLN_RINGS = { (0, "#ffffff", 3), (-5, "#ff8ac8", 2), (-10, "#ff4a9a", 1) };
        static readonly string[] BLN_SCRAP = { "#ff4a9a", "#ff8ac8", "#ffd0e8" };
        static void blnFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "blnkick") {
            l.globalAlpha = 1 - q; for (int i = 0; i < 9; i++) { double a = Atan2(f.uy, f.ux) + (i - 4) * 0.34, d = 6 + e * (26 - Math.Abs(i - 4) * 3); for (int j = 0; j < 4; j++) { l.fillStyle = j < 2 ? "#ffffff" : "#ffd040"; l.fillRect(Round(x + Cos(a) * (d - j * 2)) - 1, Round(y + Sin(a) * (d - j * 2)) - 1, 3, 3); } } l.globalAlpha = 1;
            return;
          }
          double R = f.r * PPU;
          if (q < 0.14) { l.globalAlpha = 0.9; pxEllipse(l, x, y, R * 0.42, R * 0.38, "#ffffff"); l.globalAlpha = 1; }
          l.globalAlpha = 1 - q;
          foreach (var (m, c, w) in BLN_RINGS) if (R * e + m > 2) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, R * e + m, (R * e + m) * 0.85, 0, 0, PI * 2); l.stroke(); }
          l.lineWidth = 1;
          for (int i = 0; i < 18; i++) {   // scraps of rubber fly and flutter down
            double a = i * 2.39996 + f.seed, d = (12 + R * 0.95 * hash(i + f.seed, 4)) * e, u = Round(x + Cos(a) * d), v = Round(y + Sin(a) * d * 0.85 + q * q * 14), z = 2 + i % 3;
            l.globalAlpha = q < 0.6 ? 1 : (1 - q) / 0.4; l.fillStyle = BLN_SCRAP[i % 3]; l.fillRect(u - 1, v, z + 1, 2); l.fillRect(u, v - 1, 2, z);
          }
          l.globalAlpha = 1;
        }
    }
}
