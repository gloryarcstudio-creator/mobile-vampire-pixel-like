// render.js: Элита на ходулях (C367): stlLies, stlTall, stlPole, stlPoles, stlTopple, stlGround, stlSigns, stlFx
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
        // Элита на ходулях (Sim.Stilt.cs). `stlTall`: how high they carry her; `stlPoles`: the two striped poles from where they stand to her feet; `stlTopple`: she and they on the way down;
        // `stlGround`: the ring where the raised one comes down, the beads round the one that stands (they go out as his time does), the way she will fall; `stlSigns`: over the crowd's heads,
        // chevrons from the hero at that one; `stlFx`: a step, a kick, the stilts dropped, the fall
        const double STL_Z = 54; const string STL_INK = "#2a1010"; static readonly string[] STL_RED = { "#d8342e", "#8e1a22" }, STL_CREAM = { "#fbeecb", "#c8a878" };
        static readonly (double at, double off, double turn, double len, bool foot)[] STL_BROKEN = { (0.02, -9, -0.3, 0.26, true), (0.34, -13, 0.55, 0.17, false), (0.05, 10, 0.2, 0.19, true), (0.27, 12, -0.7, 0.2, false) };
        static bool stlLies(Foe a) => a.trait == "stilt" && !T(a.stlSt) && a.dazeT > 0 && a.stlCd > CONFIG.elite.traits["stilt"].every;
        static double stlTall(Foe a, bool ice)
        {
          var Tr = CONFIG.elite.traits["stilt"]; double wide = Hypot(a.stlF[0].x - a.stlF[1].x, a.stlF[0].y - a.stlF[1].y), z = STL_Z - wide * 0.18;
          if (a.stlSt == "up") { double q = 1 - a.stlK / Tr.up; return Round(z * Min(1, q * 1.15) + Sin(q * PI * 4) * 2); }
          if (a.stlSt == "off") return Round(z * Max(0, a.stlK) / Tr.off);
          if (a.stlSt == "lift") return Round(z + Sin(PI * Min(1, 1 - a.stlK / Tr.lift)) * 5);
          return a.stlSt == "rest" ? Round(z - (ice ? 0 : 3 * Max(0, a.stlK / Tr.rest - 0.4))) : 0;
        }
        static void stlPole(double x0, double y0, double x1, double y1, bool foot, bool peg)   // from the ground up: ink, then red and cream turning round it, a shod foot, a peg under her heel
        {
          double dx = x1 - x0, dy = y1 - y0; int n = (int)Max(1, Ceil(Hypot(dx, dy) / 2)); double px(int i) => Round(x0 + dx * i / n); double py(int i) => Round(y0 + dy * i / n);
          l.fillStyle = STL_INK; for (int i = 0; i <= n; i++) l.fillRect(px(i) - 3, py(i) - 2, 6, 4);
          for (int i = 0; i <= n; i++) { var c = (i + 1) % 8 < 4 ? STL_RED : STL_CREAM; double x = px(i), y = py(i); l.fillStyle = c[0]; l.fillRect(x - 2, y - 1, 3, 2); l.fillStyle = c[1]; l.fillRect(x + 1, y - 1, 1, 2); }
          if (foot) { double x = Round(x0), y = Round(y0); l.fillStyle = STL_INK; l.fillRect(x - 6, y - 4, 12, 7); l.fillStyle = "#e8a834"; l.fillRect(x - 5, y - 3, 10, 5); l.fillStyle = "#fff0a8"; l.fillRect(x - 5, y - 3, 10, 1); l.fillStyle = "#9a5a1a"; l.fillRect(x - 5, y + 1, 10, 1); }
          if (!peg) return;
          l.fillStyle = STL_INK; l.fillRect(Round(x1) - 5, Round(y1) - 2, 10, 5); l.fillStyle = "#e8a834"; l.fillRect(Round(x1) - 4, Round(y1) - 1, 8, 3);
        }
        static void stlPoles(Game s, Foe a, Func<double, double> X, Func<double, double> Y, double sx, double by, bool ice)   // `by`: the soles of her feet
        {
          var Tr = CONFIG.elite.traits["stilt"]; double f = CONFIG.bog.foot * PPU, x0 = X(a.stlF[0].x), x1 = X(a.stlF[1].x);
          double foot(int i) => Y(a.stlF[i].y) + f - (a.stlSt == "lift" && i == a.stlI ? Sin(PI * Min(1, 1 - a.stlK / Tr.lift)) * 20 : 0);
          int left = x0 <= x1 ? 0 : 1, first = a.stlF[0].y <= a.stlF[1].y ? 0 : 1, jit = !ice && (a.dazeT > 0 || a.trapT > 0) && Floor(s.t * 24) % 2 != 0 ? 1 : 0;
          for (int j = 0; j < 2; j++) { int i = j == 0 ? first : 1 - first; stlPole(i == 0 ? x0 : x1, foot(i), sx + (i == left ? -6 : 6) + jit, by - 1, true, true); }
        }
        static void stlTopple(Game s, Foe a, Func<double, double> X, Func<double, double> Y, HtmlCanvas img, double dw, double dh, double sx, double sy)
        {
          var Tr = CONFIG.elite.traits["stilt"]; double q = Max(0, Min(1, 1 - a.stlK / Tr.sway)), th = q * q * PI / 2, L = Tr.len * 0.7 * PPU, f = CONFIG.bog.foot * PPU, m = a.stlUx >= 0 ? 1 : -1;
          double wob = Sin(q * 14) * (1 - q) * 4, bx = sx + a.stlUx * L * Sin(th) + wob, by = sy + a.stlUy * L * Sin(th) - (STL_Z - 6) * Cos(th);
          for (int i = 0; i < 2; i++) {   // the one he knocked out flies off, the other tips over; neither stretches
            var p = a.stlF[i];
            bool own = i == a.stlI; double tx = bx + (i != 0 ? 5 : -5), ty = by + dh * 0.35 * Cos(th), vx = X(p.x) - a.stlUx * (own ? 0 : 26 * Sin(q * PI)) - tx, vy = Y(p.y) + f - a.stlUy * (own ? 0 : 26 * Sin(q * PI)) - (own ? 0 : Sin(q * PI) * 14) - ty;
            double m1 = Min(1, (STL_Z + 8) / Or(Hypot(vx, vy), 1)); stlPole(tx + vx * m1, ty + vy * m1, tx, ty, true, true);
          }
          l.save(); l.translate(Round(bx), Round(by)); l.rotate(m * Round(th * 8) / 8); l.drawImage(img, -Floor(dw / 2), -Floor(dh / 2), dw, dh); l.restore();
        }
        static void stlGround(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var Tr = CONFIG.elite.traits["stilt"]; double f = CONFIG.bog.foot * PPU, F = 0.7;
          if (e.stlSt == "sway") {
            double q = Min(1, 1 - e.stlK / Tr.sway), x0 = X(e.x), y0 = Y(e.y) + f, L = Tr.len * PPU, w = Tr.half * PPU, nx = -e.stlUy, ny = e.stlUx;
            l.fillStyle = $"rgba(255,206,80,{(0.12 + 0.14 * q).toFixed(3)})"; l.beginPath(); l.moveTo(x0 + nx * w, y0 + ny * w * F); l.lineTo(x0 + nx * w + e.stlUx * L, y0 + ny * w * F + e.stlUy * L); l.lineTo(x0 - nx * w + e.stlUx * L, y0 - ny * w * F + e.stlUy * L); l.lineTo(x0 - nx * w, y0 - ny * w * F); l.closePath(); l.fill();
            for (int i = 0; i < 24; i++) for (int m = -1; m <= 1; m += 2) { double u = (i + s.t * 6 % 1) / 24; l.fillStyle = i % 2 != 0 ? "#ffe07a" : "#fff6c0"; l.fillRect(Round(x0 + nx * w * m + e.stlUx * L * u) - 1, Round(y0 + ny * w * F * m + e.stlUy * L * u) - 1, 3, 2); }
            return;
          }
          for (int i = 0; i < 2; i++) { var p = e.stlF[i]; bool up = e.stlSt == "lift" && i == e.stlI; pxEllipse(l, Round(X(p.x)), Round(Y(p.y) + f + 1), up ? 7 : 9, up ? 3 : 4, "rgba(10,6,20,0.45)"); }
          if (e.stlSt != "lift") return;
          var h = s.hero; double qk = Max(0, Min(1, e.stlK / Tr.lift)), x = Round(X(e.stlTx)), y = Round(Y(e.stlTy) + f), r = (Tr.r + h.r * 0.5) * PPU; bool hot = e.stlK < Tr.@lock && Floor(s.t * 16) % 2 != 0;
          pxEllipse(l, x, y, Round(r), Round(r * F), hot ? "rgba(255,70,50,0.42)" : "rgba(255,70,50,0.22)");
          lapRing(x, y, r, F, 16, 0, hot ? "#ffe0c0" : "#ff6a4a"); lapRing(x, y, r + 26 * qk, F, 16, s.t * 2, "#ff9a5a");
          var B = e.stlF[1 - (int)e.stlI]; double bx = Round(X(B.x)), by = Round(Y(B.y) + f), n = 14, on = Ceil(n * qk), R = (Tr.touch + h.r) * PPU + 3;
          pxEllipse(l, bx, by, Round(R), Round(R * F), "rgba(255,220,110,0.2)");
          for (int k = 0; k < n; k++) { double a = -PI / 2 + k / n * PI * 2; l.fillStyle = k < on ? "#ffe07a" : "#5a4a58"; l.fillRect(Round(bx + Cos(a) * R) - 1, Round(by + Sin(a) * R * F) - 1, 3, 2); }
        }
        static void stlSigns(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; var B = e.stlF[1 - (int)e.stlI]; double dx = B.x - h.x, dy = B.y - h.y, d = Or(Hypot(dx, dy), 1), ux = dx / d, uy = dy / d, f = CONFIG.bog.foot * PPU;
          if (e.stlSt != "lift" || d > 90 || T(h.fly) || h.hp <= 0) return;
          for (int i = 0; i < 3; i++) {
            double u = (i + s.t * 3 % 1) / 3, c = Min(d * PPU - 8, 44) * (1 - u) + 11, cx = X(B.x) - ux * c, cy = Y(B.y) + f - 3 - uy * c;
            if (c > d * PPU - 6) continue;
            l.globalAlpha = Min(1, Min(u * 4, (1 - u) * 4));
            for (int j = 0; j < 2; j++) { l.strokeStyle = j == 0 ? "#4a2a08" : i % 2 != 0 ? "#ffe060" : "#fff0a0"; l.lineWidth = j == 0 ? 7 : 3; l.beginPath(); l.moveTo(cx - ux * 6 - uy * 7, cy - uy * 6 + ux * 7); l.lineTo(cx, cy); l.lineTo(cx - ux * 6 + uy * 7, cy - uy * 6 - ux * 7); l.stroke(); }
          }
          l.lineWidth = 1; l.globalAlpha = 1;
        }
        static void stlFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y) + CONFIG.bog.foot * PPU, e = 1 - (1 - q) * (1 - q);
          if (f.type == "stlstomp") {
            double R = f.r * PPU;
            if (q < 0.2) { l.globalAlpha = 0.6; pxEllipse(l, Round(x), Round(y), Round(R * 0.8), Round(R * 0.5), "#fff0d0"); }
            l.globalAlpha = 1 - q; l.lineWidth = 2; l.strokeStyle = "#ffd8a0"; l.beginPath(); l.ellipse(Round(x), Round(y), 6 + (R - 2) * e, (6 + (R - 2) * e) * 0.7, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1;
            for (int i = 0; i < 10; i++) { double a = i * 2.39996 + f.seed, d = 6 + R * hash(i + f.seed, 3) * e; l.fillStyle = i % 3 != 0 ? "#a08868" : "#d8c8a8"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.7 - Sin(q * PI) * (6 + i % 4 * 5)) - 1, 3, 3); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "stlkick") {
            double cy = y - 6;
            if (q < 0.25) { l.globalAlpha = 0.9; pxEllipse(l, Round(x), Round(cy), 14, 11, "#fff6c8"); }
            for (int i = 0; i < 12; i++) { double a = (double)i / 12 * PI * 2 + 0.2, r0 = 8 + e * 26, len = (1 - q) * 12; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffd84a" : "#ffffff"; for (int j = 0; j < len; j += 3) l.fillRect(Round(x + Cos(a) * (r0 + j)) - 1, Round(cy + Sin(a) * (r0 + j) * 0.8) - 1, 3, 3); }
            for (int i = 0; i < 7; i++) { double a = Atan2(f.uy, f.ux) + (hash(i + f.seed, 5) - 0.5) * 1.6, d = (14 + 34 * hash(i + f.seed, 7)) * e; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? STL_RED[0] : STL_CREAM[0]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(cy + Sin(a) * d - Sin(q * PI) * 14) - 1, 4, 2); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "stldrop") {   // to either side they go
            l.globalAlpha = Min(1, (1 - q) * 2.5);
            for (int m = -1; m <= 1; m += 2) { double a = Pow(Min(1, q * 2.2), 2) * PI / 2; stlPole(x + m * 9, y, x + m * (9 + Sin(a) * STL_Z), y - Cos(a) * STL_Z, true, true); }
            l.globalAlpha = 1; return;
          }
          // stlfall: the thump along its whole length, dust to both sides, splinters; the stilts lie broken till it is over
          double L = f.r * PPU, nx = -f.uy, ny = f.ux, w = CONFIG.elite.traits["stilt"].half * PPU, k = Min(1, f.t / 0.5), ke = 1 - (1 - k) * (1 - k);
          l.globalAlpha = Min(1, (1 - q) * 3);
          foreach (var (at, off, turn, len, foot) in STL_BROKEN) {   // two of them, each in two pieces
            double px = x + f.ux * L * at + nx * off, py = y + f.uy * L * at + ny * off, c = Cos(turn), sn = Sin(turn); stlPole(px, py, px + (f.ux * c - f.uy * sn) * L * len, py + (f.ux * sn + f.uy * c) * L * len, foot, false);
          }
          if (k < 0.16) {
            l.globalAlpha = 0.5 * (1 - k / 0.16); l.fillStyle = "#fff4d0"; l.beginPath(); l.moveTo(x + nx * w, y + ny * w * 0.7); l.lineTo(x + nx * w + f.ux * L, y + ny * w * 0.7 + f.uy * L); l.lineTo(x - nx * w + f.ux * L, y - ny * w * 0.7 + f.uy * L); l.lineTo(x - nx * w, y - ny * w * 0.7); l.closePath(); l.fill();
          }
          if (k < 1) for (int i = 0; i < 26; i++) {
            double u = (i + hash(i, f.seed)) / 26, m = i % 2 != 0 ? 1 : -1, d = w * (0.3 + 1.1 * hash(i + f.seed, 11)) * ke, z = Sin(k * PI) * (8 + 14 * hash(i, 9)), g = Round((7 - 5 * k) * (0.6 + 0.6 * hash(i, 4)));
            l.globalAlpha = 0.85 * (1 - k);
            if (i % 3 != 0) pxEllipse(l, Round(x + f.ux * L * u + nx * d * m), Round(y + f.uy * L * u + ny * d * m - z * 0.4), g + 2, g, i % 2 != 0 ? "#d8c8a8" : "#a89478");
            else { l.fillStyle = i % 2 != 0 ? STL_RED[0] : STL_CREAM[0]; l.fillRect(Round(x + f.ux * L * u + nx * d * m * 1.3) - 2, Round(y + f.uy * L * u + ny * d * m * 1.3 - z * 1.6) - 1, 5, 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
