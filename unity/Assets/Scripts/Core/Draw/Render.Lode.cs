// render.js: Железняк (C370): lodPiece, lodLane, lodGround, lodAir, lodeFrame, lodeOver, lodSparkFx, lodPickFx, lodVainFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // On the floor: the iron that lies about and the lanes it will fly along; in the air the iron itself; on him what he wears
        const double LODE_LIFT = 10;
        static readonly (int x, int y)[] LODE_AT = { (-10, 1), (10, 3), (-3, 9), (6, 11), (1, 0), (-13, -7), (13, -7), (-8, 12), (0, 14) };   // where the pieces cling to his shell, pixels from its middle
        static void lodPiece(double kind, double x, double y, double a, double z = 1, double alpha = 1, double ring = 0)   // one old thing, turned in eighths; `ring`: how bright the edge that says it can be picked up
        {
          var list = SP["lodscrap"]; var im = list[(int)kind % list.Count];
          l.save(); l.globalAlpha = alpha; l.translate(Round(x), Round(y)); l.rotate(Round(a / PI * 4) * PI / 4); if (z != 1) l.scale(z, z);
          if (ring != 0) { l.globalAlpha = alpha * ring; l.drawImage(outlined(im.n), -Floor(im.w / 2.0) - 1, -Floor(im.h / 2.0) - 1); l.globalAlpha = alpha; }
          l.drawImage(im.n, -Floor(im.w / 2.0), -Floor(im.h / 2.0)); l.restore();
        }
        static void lodLane(Game s, double x0, double y0, double x1, double y1, double q, double W0)   // the strip a piece will sweep, `q` of the wait gone: arrowheads run along it the way it flies
        {
          double L = Or(Hypot(x1 - x0, y1 - y0), 1), on = Min(1, q * 5), w = Round(W0 * PPU); bool hot = q > 0.7 && Floor(s.t * 14) % 2 == 0;
          l.save(); l.translate(Round(x0), Round(y0)); l.rotate(Atan2(y1 - y0, x1 - x0));
          l.globalAlpha = on; l.fillStyle = "rgba(255,60,40," + (0.12 + 0.16 * q + (hot ? 0.1 : 0)).toFixed(3) + ")"; l.fillRect(0, -w, Round(L * on), w * 2);
          l.fillStyle = hot ? "#ffd0a0" : "#ff6a48"; for (int i = 0; i < L * on; i += 8) { l.fillRect(i, -w, 5, 1); l.fillRect(i, w - 1, 5, 1); }
          for (double i = (s.t * (40 + 60 * q)) % 22; i < L * on - 3; i += 22) { l.globalAlpha = on * 0.9 * Min(1, Min(i / 14, (L - i) / 14)); l.fillStyle = "#ffb088"; for (int j = 0; j < 5; j++) { l.fillRect(Round(i) - j, -j - 1, 2, 1); l.fillRect(Round(i) - j, j, 2, 1); } }
          l.restore(); l.globalAlpha = 1;
        }
        static void lodGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["lode"].lode;
          foreach (var p in s.lods) {
            double x = X(p.x), y = Y(p.y);
            if (p.st == "call" || p.st == "aim") {
              var e = s.enemies.Find(o => o.id == p.own); if (e == null) continue;
              double ex = X(e.x), ey = Y(e.y + CONFIG.bog.foot);
              if (p.st == "call") lodLane(s, x, y, ex, ey, Min(1, p.t / K.hum), K.w); else lodLane(s, ex, ey, X(p.x1), Y(p.y1), Min(1, p.t / K.flip), K.w);
            }
            if (p.st == "lie" || p.st == "gone") {
              double al = p.st == "gone" ? Max(0, 1 - p.t / 0.6) : 1;
              l.globalAlpha = al; shadow(x, y + 5, 15); lodPiece(p.k, x, y - (al == 1 ? 1 + Sin(s.t * 3 + p.id) : 0), Floor(p.id * 2.4) * PI / 4, 1, al, 0.65 + 0.35 * Sin(s.t * 5 + p.id));
              double g = (s.t * 0.7 + p.id * 0.31) % 1; if (al == 1 && g < 0.16) { double z = Round(Sin(g / 0.16 * PI) * 3); l.fillStyle = "#ffffff"; l.fillRect(Round(x) - 3 - z, Round(y) - 4, z * 2 + 1, 1); l.fillRect(Round(x) - 3, Round(y) - 4 - z, 1, z * 2 + 1); }   // a glint: it can be picked up
              l.globalAlpha = 1;
            }
          }
        }
        static void lodAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var K = ENEMIES["lode"].lode;
          foreach (var p in s.lods) {
            double x = X(p.x), y = Y(p.y);
            if (p.st == "call") {   // it stirs, and lifts off the floor toward him
              double q = Min(1, p.t / K.hum), up = Round(q * q * 9), jx = Floor(s.t * 30 + p.id) % 2 != 0 ? 1 : -1;
              pxEllipse(l, x, y + 5, 7 - q * 2, 2, "rgba(12,8,30,0.4)");
              if (p.n < 0 && p.t < 0.4) {   // dug out of the floor
                double u = p.t / 0.4; l.save(); l.beginPath(); l.rect(Round(x) - 14, Round(y) - 24, 28, 30); l.clip(); lodPiece(p.k, x + jx * 0.6, y + (1 - u) * 16, p.a, 1); l.restore();
                l.fillStyle = "#6a6080"; for (int i = 0; i < 6; i++) { double a = i * 1.05 + p.id; l.fillRect(Round(x + Cos(a) * (4 + u * 9)), Round(y + 5 - Sin(u * PI) * (4 + i % 3 * 3)), 2, 2); }
              } else lodPiece(p.k, x + jx * (0.4 + q), y - up, p.a + (q > 0.5 ? (Floor(s.t * 18 + p.id) % 2 != 0 ? 0.8 : 0) : 0), 1);
            } else if (p.st == "in" || p.st == "out") {
              bool into = p.st == "in"; double q = into ? Min(1, p.t / K.fly) : Min(1, p.t / K.@out), v = into ? q : 1 - q; var e = into ? s.enemies.Find(o => o.id == p.own) : null;
              double tx = e != null ? X(e.x) - X(p.x0) : X(p.x1) - X(p.x0), ty = e != null ? Y(e.y + CONFIG.bog.foot) - Y(p.y0) : Y(p.y1) - Y(p.y0), L = Or(Hypot(tx, ty), 1), up = into ? 9 : 9 * (1 - q) * 1.2 + Sin(q * PI) * 5;
              for (int i = 5; i > 0; i--) { l.globalAlpha = 0.34 * (1 - i / 6.0) * Min(1, v * 2 + 0.2); l.fillStyle = i % 2 != 0 ? "#e4ecf8" : "#8fa0c8"; double w = 7 - i; l.fillRect(Round(x - tx / L * i * 7 * v - w / 2), Round(y - up - ty / L * i * 7 * v - w / 2), w, w); }
              l.globalAlpha = 1; pxEllipse(l, x, y + 5, 6, 2, "rgba(12,8,30,0.35)");
              lodPiece(p.k, x, y - up, p.a, 1.1);
            }
          }
        }
        static double lodeFrame(Game s, Foe a, bool ice, double fr) => a.state == "lodcall" || a.state == "lodin" ? 4 + (ice ? 0 : Floor(s.t * 16) % 2) : a.state == "lodflip" ? (a.stateT > ENEMIES[a.type].lode.flip * 0.8 ? 4 : 6) : a.state == "lodbare" ? 7 + (ice ? 0 : Floor(s.t * 3) % 2) : fr % 4;
        static void lodeOver(Game s, Foe a, double sx, double cy, bool ice, double k)   // what he wears, and his field; sx, cy: the middle of his shell, `k` how big he is
        {
          var K = ENEMIES[a.type].lode; var L = s.lods.FindAll(p => p.own == a.id && (p.st == "worn" || p.st == "aim")); bool flip = a.state == "lodflip"; double q = flip ? 1 - a.stateT / K.flip : 0, tip = cy - 34 * k;
          void rings(bool inward)   // drawn in on his jaws, or out of them, the poles turned about
          {
            for (int i = 0; i < 3; i++) { double u = (s.t * 1.7 + i / 3.0) % 1, R = (inward ? 1 - u : u) * 46 * k + 6; l.globalAlpha = 0.75 * Sin(u * PI); l.strokeStyle = i % 2 != 0 == inward ? "#ff7a68" : "#7ab0ff"; l.lineWidth = 1; l.beginPath(); l.ellipse(sx, tip + 6, R, R * 0.55, 0, 0, PI * 2); l.stroke(); }
          }
          if ((a.state == "lodcall" || a.state == "lodin") && !ice) rings(true);
          if (flip && !ice) rings(false);
          l.globalAlpha = 1;
          if (!ice && T(a.state) && a.state != "lodworn" && a.state != "lodbare") for (int i = 0; i < 9; i++) {   // sparks across the gap between the tips
            double u = i / 8.0, y = tip - Sin(u * PI) * 9 * k + ((Floor(s.t * 24) * 7 + i * 5) % 5 - 2); l.fillStyle = i % 2 != 0 ? "#ffffff" : u < 0.5 != flip ? "#ffa088" : "#a0ccff"; l.fillRect(Round(sx + (u - 0.5) * 16 * k), Round(y), 2, 2);
          }
          for (int i = 0; i < L.Count; i++) {
            var p = L[i]; var (ox, oy) = LODE_AT[i % LODE_AT.Length]; double w = ice ? 0 : s.t * (3 + q * 14) + (double)i / L.Count * PI * 2, u = Min(1, q * 1.6);
            lodPiece(p.k, sx + (ox * (1 - u) + Cos(w) * 22 * u) * k, cy + (oy * (1 - u) + (Sin(w) * 10 - 4) * u) * k, p.id * 1.3 + (flip && !ice ? w * u : 0), k > 1 ? 1.25 : 1);
          }
          if (a.state == "lodbare" && !ice) dazeStars(sx, cy - 20 * k, s.t * 5 + a.phase, k > 1 ? 2 : 1);
        }
        static void lodSparkFx(Fx f, Func<double, double> X, Func<double, double> Y)   // iron on something hard
        {
          double k = f.t / f.life, cx = X(f.x), cy = Y(f.y);
          for (int i = 0; i < 7; i++) { double a = f.a + (hash(i, 31) - 0.5) * 2.2, v = (6 + 16 * hash(i, 33)) * (1 - (1 - k) * (1 - k)); l.globalAlpha = 1 - k; l.fillStyle = i % 3 != 0 ? "#ffd060" : "#ffffff"; l.fillRect(Round(cx + Cos(a) * v), Round(cy + Sin(a) * v + k * k * 6), k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1); }
          l.globalAlpha = 1;
        }
        static void lodPickFx(Fx f, Func<double, double> X, Func<double, double> Y)   // the piece he has picked up, on its way up
        {
          double k = f.t / f.life; lodPiece(f.v, X(f.x), Y(f.y) - 26 * (1 - (1 - k) * (1 - k)), f.a, 1 - 0.4 * k, Min(1, (1 - k) * 2));
        }
        static void lodVainFx(Fx f, Func<double, double> X, Func<double, double> Y)   // no iron came: a question mark over him
        {
          double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)) - 50 - Round(Min(1, k * 6) * 8);
          l.globalAlpha = Min(1, (1 - k) * 4); pxEllipse(l, x, y, 9, 9, "#241a3a"); pxEllipse(l, x, y, 8, 8, "#f4ecff"); l.fillStyle = "#241a3a"; l.fillRect(x - 2, y + 7, 4, 4); l.fillStyle = "#f4ecff"; l.fillRect(x - 1, y + 7, 2, 3);
          l.fillStyle = "#5a3aa0"; foreach (var (a, b, w, h) in new[] { (-3, -5, 6, 2), (2, -4, 2, 4), (0, -1, 2, 3), (0, 3, 2, 2), (-4, -4, 2, 2) }) l.fillRect(x + a, y + b, w, h);
          l.globalAlpha = 1;
        }
    }
}
