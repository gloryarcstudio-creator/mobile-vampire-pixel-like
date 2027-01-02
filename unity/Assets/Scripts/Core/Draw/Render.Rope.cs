// render.js: Элита со скакалкой (C376): skpWound, skpRope, skpDraw, skpEnds, skpCurve, skpGround, skpAir, skpSigns, skpCoil, skpFx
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
        // Элита со скакалкой (Sim.Rope.cs). `skpRope`: the rope from hand to hand as points {x, y on the screen, z height, up: drawn over the crowd}; `skpDraw`: the plait along them;
        // `skpGround`: the line it whips, warmer as it comes, its shadow gliding to that line, the part of it behind or on the ground; `skpAir`: the part overhead, the handles; `skpSigns`: over
        // the crowd, chevrons across the line while it is up, and how often he has run under; `skpCoil`: wound round somebody; `skpFx`: a beat, one run under, the rope dropped, the ends lashing out
        const string SKP_INK = "#3a1408"; const double SKP_R = 46;
        static readonly string[][] SKP_COL = { new[] { "#f2c04e", "#fff0b0" }, new[] { "#f2c04e", "#c8862a" }, new[] { "#e0402e", "#ff8a6a" }, new[] { "#e0402e", "#9a1e22" } };
        static readonly (string c, double w)[][] SKPSIGN = { new[] { ("#4a2a08", 7.0), ("#fff0a0", 3.0) }, new[] { ("#4a2a08", 7.0), ("#ffe060", 3.0) } };
        static readonly (double o, double w, string c)[] SKPJUMP = { (0, 5, "#7a4208"), (0, 3, "#ffd24a"), (-6, 2, "#fff8d8") }, SKPLASH = { (0, 6, "#7a2a10"), (0, 3, "#ffd24a"), (-8, 2, "#ffffff") };
        struct SkpPt { public double x, y, z; public bool up; }
        static bool skpWound(Foe a) => a.trait == "rope" && !T(a.skpSt) && a.dazeT > 0 && a.skpCd > CONFIG.elite.traits["rope"].every;
        static SkpPt[] skpRope(double x0, double y0, double x1, double y1, double q, double R, double fall = 0) {
          const int n = 52; var L = new SkpPt[n + 1]; double dx = x1 - x0, dy = y1 - y0, d = Or(Hypot(dx, dy), 1), nx = -dy / d, ny = dx / d, a = q * PI * 2, c = Cos(a), sn = Sin(a);
          for (int i = 0; i <= n; i++) {
            double t = i / (double)n, b = Pow(Sin(PI * t), 0.7), side = R * sn * b * (1 - fall), z = Max(0, (17 - R * c * b) * (1 - fall));
            L[i] = new SkpPt { x = x0 + dx * t + nx * side, y = y0 + dy * t + ny * side * 0.75, z = z, up = z > 12 && ny * side > -8 };
          }
          return L;
        }
        static void skpDraw(SkpPt[] L, int want) {   // want: 1 overhead, 0 on the ground or behind, -1 all of it
          for (int pass = 0; pass < 2; pass++) for (int i = 0; i < L.Length - 1; i++) {
            var p = L[i]; var r = L[i + 1]; if (want >= 0 && p.up != (want == 1)) continue;
            double vx = r.x - p.x, vy = r.y - r.z - p.y + p.z, m = Max(1, Ceil(Max(Abs(vx), Abs(vy)) / 2));
            for (int k = 0; k < m; k++) {
              double x = Round(p.x + vx * k / m), y = Round(p.y - p.z + vy * k / m);
              if (pass == 0) { l.fillStyle = SKP_INK; l.fillRect(x - 2, y - 2, 5, 5); } else { var c = SKP_COL[i % 4]; l.fillStyle = c[0]; l.fillRect(x - 1, y - 1, 3, 3); l.fillStyle = c[1]; l.fillRect(x - 1, y - (i % 2), 2, 1); }
            }
          }
        }
        static (double x0, double y0, double x1, double y1) skpEnds(Foe e, Func<double, double> X, Func<double, double> Y) { var K = CONFIG.elite.traits["rope"]; double k = K.half - 5, f = CONFIG.bog.foot * PPU; return (X(e.skpX - e.skpUx * k), Y(e.skpY - e.skpUy * k) + f, X(e.skpX + e.skpUx * k), Y(e.skpY + e.skpUy * k) + f); }
        static SkpPt[] skpCurve(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["rope"]; var E = skpEnds(e, X, Y);
          if (e.skpSt == "call") { Foe o = null; foreach (var b in s.enemies) if (b.id == e.skpId) { o = b; break; } double q = 1 - e.skpK / K.call; if (o != null) { E.x1 = X(o.x); E.y1 = Y(o.y) + CONFIG.bog.foot * PPU; } return skpRope(E.x0, E.y0, E.x1, E.y1, 0.5 * q * q, 10 + (SKP_R - 10) * q); }
          return skpRope(E.x0, E.y0, E.x1, E.y1, e.skpQ, SKP_R);
        }
        static void skpGround(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["rope"]; if (e.skpSt == "knot") return;
          var (x0, y0, x1, y1) = skpEnds(e, X, Y); double dx = x1 - x0, dy = y1 - y0, d = Or(Hypot(dx, dy), 1), ux = dx / d, uy = dy / d, w = (K.w + s.hero.r * 0.5) * PPU; var L = skpCurve(s, e, X, Y);
          double near = e.skpSt == "turn" ? Max(0, (e.skpQ - 0.45) / 0.55) : 0; bool hot = near > 0.72 && Floor(s.t * 18) % 2 != 0;
          l.fillStyle = $"rgba(255,{(hot ? 120 : 84)},50,{(0.08 + 0.3 * near).toFixed(3)})"; l.beginPath(); l.moveTo(x0 - uy * w, y0 + ux * w * 0.8); l.lineTo(x1 - uy * w, y1 + ux * w * 0.8); l.lineTo(x1 + uy * w, y1 - ux * w * 0.8); l.lineTo(x0 + uy * w, y0 - ux * w * 0.8); l.closePath(); l.fill();
          double n = Floor(d / 7); for (int i = 0; i <= n; i++) for (int m = -1; m <= 1; m += 2) { double u = i * 7 + 2; l.fillStyle = hot ? "#fff0c8" : near > 0.4 ? "#ff8a4a" : "#d8b878"; l.fillRect(Round(x0 + ux * u - uy * w * m) - 1, Round(y0 + uy * u + ux * w * m * 0.8) - 1, 3, 2); }
          l.globalAlpha = 0.34; l.fillStyle = "#0a0614"; foreach (var p in L) l.fillRect(Round(p.x) - 2, Round(p.y), 5, 3); l.globalAlpha = 1;
          skpDraw(L, 0);
        }
        static void skpAir(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          if (e.skpSt == "knot") return;
          var L = skpCurve(s, e, X, Y); skpDraw(L, 1);
          for (int j = 0; j < 2; j++) {   // turned handles
            var p = L[j == 0 ? 0 : L.Length - 1]; var r = L[j == 0 ? 3 : L.Length - 4];
            double vx = p.x - r.x, vy = p.y - p.z - r.y + r.z, d = Or(Hypot(vx, vy), 1);
            for (int k = 0; k < 9; k++) { double x = Round(p.x + vx / d * k), y = Round(p.y - p.z + vy / d * k); l.fillStyle = SKP_INK; l.fillRect(x - 3, y - 3, 6, 6); }
            for (int k = 0; k < 9; k++) { double x = Round(p.x + vx / d * k), y = Round(p.y - p.z + vy / d * k); l.fillStyle = k % 4 == 3 ? "#ffe07a" : "#c83a2a"; l.fillRect(x - 2, y - 2, 4, 4); }
          }
        }
        static void skpSigns(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.elite.traits["rope"]; var h = s.hero; double x = h.x - e.skpX, y = h.y - e.skpY, a = x * e.skpUx + y * e.skpUy, d = y * e.skpUx - x * e.skpUy, f = CONFIG.bog.foot * PPU;
          if (e.skpSt == "knot" || h.hp <= 0) return;
          if (e.skpSt == "turn" && !T(h.fly) && Abs(a) < K.half - 4 && e.skpAt != e.skpB && (1 - e.skpQ) * e.skpT > 0.3) {   // now!
            double m = -(e.skpSd != 0 ? e.skpSd : d >= 0 ? 1 : -1), nx = -e.skpUy * m, ny = e.skpUx * m, bx = X(e.skpX + e.skpUx * a), by = Y(e.skpY + e.skpUy * a) + f;
            for (int i = 0; i < 3; i++) {
              double u = (i + s.t * 3 % 1) / 3, c = -24 + u * 52, cx = bx + nx * c, cy = by + ny * c * 0.9; l.globalAlpha = Min(1, Min(u * 4, (1 - u) * 4));
              foreach (var (col, w) in SKPSIGN[i % 2]) { l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.moveTo(cx - nx * 6 - ny * 7, cy - ny * 6 + nx * 7); l.lineTo(cx, cy); l.lineTo(cx - nx * 6 + ny * 7, cy - ny * 6 - nx * 7); l.stroke(); }
            }
            l.lineWidth = 1; l.globalAlpha = 1;
          }
          double W0 = K.need * 11, px0 = Round(X(h.x) - W0 / 2), py0 = Round(Y(h.y) - 42);
          l.fillStyle = "#2a1408"; l.fillRect(px0 - 2, py0 - 2, W0 + 3, 12);
          for (int i = 0; i < K.need; i++) { bool on = i < e.skpC; double px = px0 + i * 11; l.fillStyle = on ? "#ffd24a" : "#6a4a3a"; l.fillRect(px + 2, py0, 6, 2); l.fillRect(px + 1, py0 + 1, 2, 7); l.fillRect(px + 7, py0 + 1, 2, 7); if (on) { l.fillStyle = "#ffffff"; l.fillRect(px + 4, py0 + 4, 2, 4); l.fillStyle = "#ff6a4a"; l.fillRect(px, py0 + 7, 3, 2); l.fillRect(px + 7, py0 + 7, 3, 2); } }
        }
        static void skpBound(Game s, Foe a, double sx, double top, double dh) {   // wound up in it, she and her mate
          var K = CONFIG.elite.traits["rope"];
          if (skpWound(a)) skpCoil(sx, top, dh, a.r * PPU, 1);
          else if (a.skpSt == "knot") skpCoil(sx, top, dh, a.r * PPU, 1 - a.skpK / K.knot);
          else if (a.lasso != null && a.lasso.ph == "skp") { Foe o = null; foreach (var b in s.enemies) if (b.id == a.lasso.m) { o = b; break; } if (o != null && o.skpSt == "knot") skpCoil(sx, top, dh, a.r * PPU, 1 - o.skpK / K.knot); }
        }
        static void skpCoil(double x, double top, double h, double w, double q) {   // q: how many of the turns are on already
          for (int i = 0; i < 4; i++) {
            if (q * 4 < i + 0.2) break;
            double y = Round(top + h * (0.36 + i * 0.16)), r = Max(7, Round(w * (i == 1 || i == 2 ? 1 : 0.85)));
            for (int pass = 0; pass < 2; pass++) for (double k = -r; k <= r; k += 2) {
              double yy = y + Round(3 * Sqrt(Max(0, 1 - Pow(k / r, 2))) + k * 0.1);
              if (pass == 0) { l.fillStyle = SKP_INK; l.fillRect(Round(x + k) - 1, yy - 2, 4, 6); } else { var c = SKP_COL[Abs(Round(k / 2) + i * 2) % 8 < 4 ? 0 : 2]; l.fillStyle = c[0]; l.fillRect(Round(x + k), yy - 1, 2, 3); l.fillStyle = c[1]; l.fillRect(Round(x + k), yy - 1, 2, 1); }
            }
          }
        }
        static void skpFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y) + CONFIG.bog.foot * PPU, e = 1 - (1 - q) * (1 - q);
          if (f.type == "skpwhip") {
            double L = (f.r - 6) * PPU;
            if (q < 0.25) { l.globalAlpha = 0.85; for (double i = -L; i <= L; i += 4) { l.fillStyle = "#fff4d0"; l.fillRect(Round(x + f.ux * i) - 2, Round(y + f.uy * i) - 1, 5, 3); } }
            for (int i = 0; i < 24; i++) { double u = (i + 0.5) / 12 - 1, m = i % 2 != 0 ? 1 : 0.35, d = (6 + 22 * hash(i + f.seed, 3)) * e * m, z = Sin(q * PI) * (4 + 12 * hash(i, 7)), g = Round((6 - 4 * q) * (0.6 + 0.6 * hash(i, 5))); l.globalAlpha = 0.8 * (1 - q); pxEllipse(l, Round(x + f.ux * L * u - f.uy * d), Round(y + f.uy * L * u + f.ux * d * 0.8 - z), g + 1, g, i % 3 != 0 ? "#d8c8a8" : "#a89478"); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "skpjump") {
            double hx = X(s.hero.x), hy = Y(s.hero.y) + 6;
            foreach (var (o, w, c) in SKPJUMP) { double r = (16 + f.n * 6) * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(hx, hy, r, r * 0.72, 0, 0, PI * 2); l.stroke(); } }
            for (int i = 0; i < 6 + f.n * 4; i++) { double a = i * 2.39996, d = (14 + 12 * hash(i, 4)) * (0.4 + e), z = Sin(Min(1, q * 1.1) * PI) * (12 + 14 * hash(i, 8)); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#4a2a08"; l.fillRect(Round(hx + Cos(a) * d) - 2, Round(hy + Sin(a) * d * 0.7 - z) - 2, 5, 5); l.fillStyle = i % 3 != 0 ? "#ffd24a" : i % 2 != 0 ? "#ff6a4a" : "#ffffff"; l.fillRect(Round(hx + Cos(a) * d) - 1, Round(hy + Sin(a) * d * 0.7 - z) - 1, 3, 3); }
            l.lineWidth = 1; l.globalAlpha = 1; return;
          }
          if (f.type == "skpdrop") {
            double L = f.r * PPU; l.globalAlpha = Min(1, (1 - q) * 2); skpDraw(skpRope(x - f.ux * L, y - f.uy * L, x + f.ux * L, y + f.uy * L, f.q + q * 0.2, SKP_R, Pow(Min(1, q * 2.2), 2)), -1); l.globalAlpha = 1; return;
          }
          double R = f.r * PPU, a0 = q * 7 + f.seed;   // skplash: both ends whirl out, dust and a flash
          l.globalCompositeOperation = "lighter"; glow(x, y - 8, R, "rgba(255,214,120,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
          foreach (var (o, w, c) in SKPLASH) { double r = R * e + o; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.stroke(); } }
          l.lineWidth = 1; l.globalAlpha = Min(1, (1 - q) * 2.4);
          for (int j = 0; j < 2; j++) { double m = j == 0 ? 0 : PI; var L = new SkpPt[27]; for (int i = 0; i <= 26; i++) { double u = i / 26.0, r = 8 + (R * Min(1, e * 1.3) - 8) * u, a = a0 + m - u * 1.9; L[i] = new SkpPt { x = x + Cos(a) * r, y = y + Sin(a) * r * 0.8, z = 10 * (1 - u), up = true }; } skpDraw(L, -1); }
          for (int i = 0; i < 20; i++) { double a = i * 2.39996, d = R * (0.4 + 0.7 * hash(i + f.seed, 5)) * e, g = Round((7 - 5 * q) * (0.6 + 0.6 * hash(i, 4))); l.globalAlpha = 0.8 * (1 - q); pxEllipse(l, Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - Sin(q * PI) * 9), g + 1, g, i % 2 != 0 ? "#d8c8a8" : "#a89478"); }
          l.globalAlpha = 1;
        }
    }
}
