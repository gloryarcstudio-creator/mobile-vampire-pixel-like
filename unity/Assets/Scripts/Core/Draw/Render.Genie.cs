// render.js: Джинн (C352): jinPose, jinFrame, jinLift, jinTail, jinInside, jinMark, jinPalms, jinLamp, jinGround, jinAir, jinLights, jinHitFx, jinPuffFx, jinWishFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // He floats JIN_LIFT render pixels over the ground; the palms hang JIN_PALM over theirs, and close in JIN_SLAM s
        const double JIN_LIFT = 15, JIN_PALM = 21, JIN_SLAM = 0.13;
        static string jinPose(Foe a) => T(a.jin) ? "genie" : "genlamp";
        static double jinFrame(Game s, Foe a, bool ice)
        {
          if (!T(a.jin)) { double q = jinHop(s, a); return a.state == "jinshake" ? 2 : !ice && q >= 0.55 && q < 0.72 ? 1 : 0; }
          if (a.state == "jinclap") return a.stateT < JIN_SLAM ? 5 : 4;
          if (a.state == "jinrest" && a.stateT > ENEMIES[a.type].jinn.rest - 0.3) return 5;
          return ice ? 0 : Floor(s.t * 5 + a.phase) % 4;
        }
        static double jinLift(Game s, Foe a)
        {
          if (T(a.jin)) { var k = s.jins.Find(o => o.id == a.jinK); return Round(JIN_LIFT + (k != null ? 22 * Max(0, 1 - Hypot(a.x - k.x, a.y + CONFIG.bog.foot - k.y) / 40) : 0)); }   // higher right over his lamp
          double q = jinHop(s, a); return T(a.state) || q >= 0.55 ? 0 : Round(Sin(q / 0.55 * PI) * 9);
        }
        static void jinTail(Game s, double x0, double y0, double x1, double y1, double seed, double alpha)   // his tail of smoke, from the lamp's spout to his waist
        {
          double dx = x1 - x0, dy = y1 - y0, D = Or(Hypot(dx, dy), 1), n = Max(8, Min(30, Round(D / 5))); var P = new List<(double x, double y, double r)>();
          for (int i = 0; i <= n; i++) { double q = i / n, w = Sin(s.t * 3.2 - q * 7 + seed) * 5 * Sin(q * PI); P.Add((x0 + dx * q - dy / D * w, y0 + dy * q + dx / D * w - Sin(q * PI) * 6, 1.6 + 5 * q * q)); }
          l.globalAlpha = 0.9 * alpha; foreach (var (x, y, r) in P) pxEllipse(l, x, y, r + 1.4, r * 0.9 + 1.2, "#241040");
          foreach (var (x, y, r) in P) pxEllipse(l, x, y, r, r * 0.9, "#7a48c0");
          foreach (var (x, y, r) in P) if (r > 2) pxEllipse(l, x - r * 0.25, y - r * 0.3, r * 0.55, r * 0.4, "#ab82ea");
          l.globalAlpha = 1;
        }
        static void jinRise(Game s, Foe a, JinLamp k, double sx, double sy, Func<double, double> X, Func<double, double> Y)   // out of the spout: his turban first, then the rest of him
        {
          double q = Max(0, Min(1, 1 - a.stateT / ENEMIES[a.type].jinn.@out)), e = 1 - (1 - q) * (1 - q), x0 = Round(X(k.x)) + 13 * k.sd, y0 = Round(Y(k.y)) - 14, x = Round(x0 + (sx - x0) * e), y = Round(y0 + 25 + (sy - jinLift(s, a) - y0 - 25) * e);
          l.globalCompositeOperation = "lighter"; glow(x0, y0 - 10, 40, "rgba(150,90,240,A)", 0.5 * (1 - q)); l.globalCompositeOperation = "source-over";
          l.save(); l.beginPath(); l.rect(sx - 50, y0 - 90, 100, 92); l.clip();
          spr("genie", q < 0.7 ? 0 : 4, x, y, s.hero.x < a.x, a.flash > 0);
          l.restore();
          if (y + 22 < y0) jinTail(s, x0, y0, x - 3, y + 22, a.id, 1);
          for (int i = 0; i < 9; i++) { double p = (s.t * 1.7 + i / 9.0) % 1, r = (3 + 5 * p) * (1 - q * 0.6), dx = Sin(i * 2.4 + p * 3) * (3 + 15 * p) * (1 - q * 0.5); l.globalAlpha = 0.95 * (1 - p); pxEllipse(l, x0 + dx, y0 - p * 16, r + 1, r * 0.8 + 1, "#241040"); pxEllipse(l, x0 + dx, y0 - p * 16, r, r * 0.8, i % 3 != 0 ? "#7a48c0" : "#ab82ea"); }
          l.globalAlpha = 1;
        }
        static bool jinInside(Game s, JinLamp k, EnemyDefJinnClap C) { var h = s.hero; return h.fly == null && jinPalm(k.cx, k.cy, h.x, h.y + CONFIG.bog.foot, C.r, C.w + h.r * 0.4); }
        static void jinMark(Game s, JinLamp k, Func<double, double> X, Func<double, double> Y, bool air)   // the strip the palms will close over: pale while they follow him, red once they stand still, gold when they clap for him
        {
          var J = ENEMIES["genie"].jinn; bool own = k.st == "serve", set = own || k.ct <= J.clap.@lock; double Cr = own ? J.wish.r : J.clap.r, Cw = own ? J.wish.w : J.clap.w, warn = own ? J.wish.warn : J.clap.warn;
          double r = Cr * PPU, w = Cw * PPU, x = Round(X(k.cx) - r), y = Round(Y(k.cy) - w), x1 = Round(X(k.cx) + r), y1 = Round(Y(k.cy) + w), p = 1 - k.ct / warn;
          string col = own ? "#ffd45a" : set ? "#ff4a30" : "#ffe8c8";
          if (!air) { l.globalAlpha = own ? 0.16 : set ? 0.26 : 0.12; l.fillStyle = col; l.fillRect(x + 3, y, x1 - x - 6, y1 - y); l.fillRect(x, y + 3, 3, y1 - y - 6); l.fillRect(x1 - 3, y + 3, 3, y1 - y - 6); }
          if (!set) { l.setLineDash(new double[] { 6, 5 }); l.lineDashOffset = -s.t * 20; }
          l.beginPath(); l.moveTo(x + 4, y); l.lineTo(x1 - 4, y); l.lineTo(x1, y + 4); l.lineTo(x1, y1 - 4); l.lineTo(x1 - 4, y1); l.lineTo(x + 4, y1); l.lineTo(x, y1 - 4); l.lineTo(x, y + 4); l.lineTo(x + 4, y);
          if (!air) { l.globalAlpha = 0.55; l.strokeStyle = "#2a1030"; l.lineWidth = 4; l.stroke(); }   // a dark edge under it, so that it reads on the sand
          l.globalAlpha = air ? 0.55 : 1; l.strokeStyle = col; l.lineWidth = 2; l.stroke(); l.setLineDash(new double[0]);
          if (!own) { double cx = Round(X(k.cx)), b = Floor(s.t * 6) % 3; l.fillStyle = "#ffffff"; for (int o = -1; o <= 1; o += 2) for (int i = 0; i < 4; i++) l.fillRect(cx - 4 + i, Round(Y(k.cy) + o * (w + 5 + b + i)), 9 - i * 2, 1); }   // out this way
          if (own || set) { l.globalAlpha = (air ? 0.2 : 0.5) * p; l.fillStyle = col; double g = Round((x1 - x) / 2 * p); l.fillRect(x, y + 4, g, y1 - y - 8); l.fillRect(x1 - g, y + 4, g, y1 - y - 8); }   // closing from both sides
          l.globalAlpha = 1;
        }
        static void jinPalms(Game s, JinLamp k, Func<double, double> X, Func<double, double> Y)
        {
          var J = ENEMIES["genie"].jinn; bool own = k.st == "serve"; double r = (own ? J.wish.r : J.clap.r) * PPU, p = 1 - k.ct / (own ? J.wish.warn : J.clap.warn), x = Round(X(k.cx)), y = Round(Y(k.cy)) - JIN_PALM + Round(Sin(s.t * 5) * 2);
          double o = r + 16 + 34 * Max(0, 1 - p * 3) + 7 * p; if (k.ct < JIN_SLAM) { double q = 1 - k.ct / JIN_SLAM; o = 11 + (o - 11) * (1 - q * q); }
          double a = Min(1, p * 5);
          l.globalAlpha = 0.34 * a; for (int d = -1; d <= 1; d += 2) pxEllipse(l, x + d * o, Y(k.cy) + 2, 14, 5, "#160810"); l.globalAlpha = 1;
          spr("jinpalm", 0, x + o, y, false, false, a); spr("jinpalm", 0, x - o, y, true, false, a);
        }
        static void jinLamp(Game s, JinLamp k, Func<double, double> X, Func<double, double> Y)   // the lamp on the ground, a ring round it to step into
        {
          var J = ENEMIES["genie"].jinn; var h = s.hero; double x = Round(X(k.x)), y = Round(Y(k.y)), gone = k.st == "gone" ? Min(1, k.t / J.bye) : 0;
          if (x < -40 || y < -40 || x > W + 40 || y > H + 40 || k.st == "serve" || (k.st == "gone" && k.n > 0)) return;
          pxEllipse(l, x, y + 1, 14, 4, "rgba(12,8,18," + (0.4 * (1 - gone)).toFixed(2) + ")");
          if (!(gone > 0)) {
            double R = Round(J.grab * PPU), q = 0.5 + 0.5 * Sin(s.t * 5), near = Max(0, Min(1, 1.5 - Hypot(h.x - k.x, h.y + CONFIG.bog.foot - k.y) / 60));
            l.strokeStyle = "rgba(30,8,40,0.5)"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 1, R, R * 0.5, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,212,96," + (0.55 + 0.4 * q).toFixed(2) + ")"; l.setLineDash(new double[] { 4, 3 }); l.lineDashOffset = -s.t * 10; l.beginPath(); l.ellipse(x, y, R, R * 0.5, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[0]);
            if (k.rub > 0) { l.strokeStyle = "#fff6c8"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, R, R * 0.5, 0, -PI / 2, -PI / 2 + PI * 2 * Min(1, k.rub / J.rub)); l.stroke(); }
            l.globalCompositeOperation = "lighter"; glow(x, y - 8, 24, "rgba(255,190,80,A)", 0.2 + 0.25 * near + 0.08 * q); l.globalCompositeOperation = "source-over";
          }
          bool late = k.st == "lie" && J.lie - k.t < 4 && Floor(s.t * 7) % 2 == 0; double sh = k.rub > 0 ? (Floor(s.t * 34) % 2 != 0 ? 1 : -1) : 0;
          l.save(); l.beginPath(); l.rect(x - 24, y - 60, 48, 64); l.clip();
          if (gone > 0) spr("genlamp", k.rub > 0 ? 2 : 0, x + sh, y - 8 + Round(gone * 20), k.sd < 0, late, 1 - gone * 0.6); else spr("genlamp", k.rub > 0 ? 2 : 0, x + sh, y - 8, k.sd < 0, late);
          l.restore();
          if (k.st == "lie") for (int i = 0; i < 6; i++) { double q = (s.t * 0.5 + i / 6.0) % 1; l.globalAlpha = 0.7 * (1 - q); pxEllipse(l, x + 13 * k.sd + Sin(q * 6 + i) * 3, y - 16 - q * 24, 1.5 + 3 * q, 1.4 + 2.4 * q, i % 2 != 0 ? "#ab82ea" : "#7a48c0"); }   // he smokes in it
          if (gone > 0) for (int i = 0; i < 12; i++) { double a = i * 0.55 + k.id; l.globalAlpha = (1 - gone) * 0.9; l.fillStyle = i % 2 != 0 ? "#d8b67e" : "#9c7646"; l.fillRect(Round(x + Cos(a) * (8 + gone * 12)), Round(y - 1 + Sin(a) * 5 - Sin(gone * PI) * 7), 2, 2); }
          l.globalAlpha = 1;
        }
        static void jinGround(Game s, Func<double, double> X, Func<double, double> Y) { foreach (var k in s.jins) if (k.ct > 0) jinMark(s, k, X, Y, false); }
        static void jinAir(Game s, Func<double, double> X, Func<double, double> Y)   // over the crowd: the genie in the hero's service, the great palms
        {
          var J = ENEMIES["genie"].jinn;
          foreach (var k in s.jins) {
            if (k.st == "serve" || (k.st == "gone" && k.n > 0)) {
              double bye = k.st == "gone" ? Min(1, k.t / J.bye) : 0, x = Round(X(k.x)), y = Round(Y(k.y)) - 10 + Round(Sin(s.t * 3) * 2), gx = Round(X(k.gx)), gy = Round(Y(k.gy)) - 12 + Round(Sin(s.t * 2.6) * 2 - bye * bye * 60), a = 1 - bye * bye;
              l.globalCompositeOperation = "lighter"; glow(x, y, 20, "rgba(255,190,80,A)", 0.35 * a); glow(gx, gy, 44, "rgba(150,90,240,A)", 0.28 * a); l.globalCompositeOperation = "source-over";
              jinTail(s, x + 13 * k.sd, y - 7, gx - 3, gy + 22, k.id, a);
              spr("genlamp", 0, x, y, k.sd < 0, false, a);
              double f = bye > 0 || k.t < 0.75 ? 6 : T(k.w) ? (k.ct < JIN_SLAM ? 5 : 4) : Floor(s.t * 5) % 4;
              spr("genie", f, gx, gy, s.hero.x < k.gx, false, a);
              if (!(bye > 0)) for (int i = 0; i < J.wish.n; i++) {   // a star for every wish still his
                double px = gx - (J.wish.n - 1) * 5 + i * 10, py = gy - 33; bool on = i < J.wish.n - k.n; l.fillStyle = "#1c0a30"; l.fillRect(px - 4, py - 1, 9, 3); l.fillRect(px - 1, py - 4, 3, 9); l.fillStyle = on ? "#ffd45a" : "#5a4a70"; l.fillRect(px - 3, py, 7, 1); l.fillRect(px, py - 3, 1, 7); l.fillRect(px - 1, py - 1, 3, 3); if (on) { l.fillStyle = "#fffbe0"; l.fillRect(px, py, 1, 1); }
              }
            }
            if (k.ct <= 0) continue;
            jinMark(s, k, X, Y, true);
            jinPalms(s, k, X, Y);
            var h = s.hero;
            if (k.st == "out" && jinInside(s, k, J.clap) && Floor(s.t * 10) % 3 < 2) {   // he stands between them
              double x = Round(X(h.x)), y = Round(Y(h.y)) - 30; l.fillStyle = "#1a0808"; l.fillRect(x - 3, y - 1, 6, 14); l.fillStyle = "#ffffff"; l.fillRect(x - 2, y, 4, 7); l.fillStyle = "#ff5a3a"; l.fillRect(x - 1, y, 2, 7); l.fillStyle = "#ffffff"; l.fillRect(x - 2, y + 9, 4, 3);
            }
          }
        }
        static void jinLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {
          foreach (var k in s.jins) {
            if (k.st == "gone") continue;
            light(X(k.x), Y(k.y) - 8, 34, 0.8);
            if (k.st == "serve") light(X(k.gx), Y(k.gy) - 10, 46, 0.8);
            if (k.ct > 0) light(X(k.cx), Y(k.cy) - 12, 60, 0.7);
          }
        }
        static void jinHitFx(Fx f, Func<double, double> X, Func<double, double> Y)   // they have met: the palms rebound, the air flies out above and below, a star between them
        {
          double t = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), my = y - JIN_PALM, e = 1 - (1 - t) * (1 - t), w = 11 + (t > 0.35 ? (t - 0.35) * 46 : 0), a = Min(1, (1 - t) * 2); bool own = f.v == 1;
          l.strokeStyle = own ? "#ffd45a" : "#e2ccff"; l.lineWidth = 3; double g = own ? ENEMIES["genie"].jinn.wish.ring * PPU * e : f.r * PPU * (0.5 + 0.8 * e); l.globalAlpha = 0.9 * (1 - t); l.beginPath(); l.ellipse(x, y, g, g * 0.7, 0, 0, PI * 2); l.stroke();
          spr("jinpalm", 0, x + w, my, false, t < 0.12, a); spr("jinpalm", 0, x - w, my, true, t < 0.12, a);
          for (int i = 0; i < 22; i++) {   // sand and wind squeezed out
            double up = i % 2 != 0 ? -1 : 1, q = hash(i, f.seed), d = (16 + 40 * hash(i + 30, f.seed)) * e, c = 2 + Round(2 * (1 - t)); l.globalAlpha = 1 - t; l.fillStyle = i % 3 != 0 ? "#e8cf9a" : "#ffffff";
            l.fillRect(Round(x + (q - 0.5) * 26 * (1 + e)), Round((up < 0 ? my - 14 : y - 4) + up * d), 1 + i % 2, c + 2);
          }
          if (t < 0.45) {
            double r = 10 + 30 * t; l.globalAlpha = 1 - t / 0.45; l.globalCompositeOperation = "lighter"; glow(x, my, 40, own ? "rgba(255,220,120,A)" : "rgba(210,170,255,A)", 0.8 * (1 - t / 0.45)); l.globalCompositeOperation = "source-over"; l.fillStyle = "#ffffff";
            for (int i = 0; i < 16; i += 2) l.fillRect(Round(x + SAW_STAR[i] * r) - 1, Round(my + SAW_STAR[i + 1] * r) - 1, 3, 3);
          }
          l.globalAlpha = 1;
        }
        static void jinPuffFx(Fx f, Func<double, double> X, Func<double, double> Y)   // violet smoke; gold stars in it if the lamp has a new master
        {
          double t = f.t / f.life, x = X(f.x), y = Y(f.y) - 8;
          for (int i = 0; i < 14; i++) { double a = i / 14.0 * PI * 2 + f.x, d = (8 + 22 * hash(i, 5)) * Sqrt(t), r = 5 * (1 - t) + 1.5; l.globalAlpha = 0.85 * (1 - t); pxEllipse(l, x + Cos(a) * d, y + Sin(a) * d * 0.7 - 14 * t, r, r * 0.85, i % 3 != 0 ? "#7a48c0" : "#ab82ea"); }
          if (f.n > 0) { double g = ENEMIES["genie"].jinn.puff.r * PPU * Sqrt(t); l.globalAlpha = 0.9 * (1 - t); l.strokeStyle = "#ab82ea"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y + 6, g, g * 0.72, 0, 0, PI * 2); l.stroke(); }
          if (f.n > 0) for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2, d = 34 * Sqrt(t); l.globalAlpha = 1 - t; l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#fff8d0"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8) - 1, 3, 3); }
          l.globalAlpha = 1;
        }
        static void jinWishFx(Fx f, Func<double, double> X, Func<double, double> Y)   // a wish come true: 0 health, 1 riches
        {
          double t = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)); bool heal = f.v == 0;
          l.globalCompositeOperation = "lighter"; glow(x, y, 34, heal ? "rgba(120,255,170,A)" : "rgba(255,210,90,A)", 0.6 * (1 - t));
          for (int m = 0; m < 60; m += 3) { l.fillStyle = (heal ? "rgba(130,255,180," : "rgba(255,214,110,") + (0.26 * (1 - t) * (1 - m / 60.0)).toFixed(3) + ")"; l.fillRect(x - 12, y + 12 - m, 24, 3); }
          l.globalCompositeOperation = "source-over";
          for (int i = 0; i < 10; i++) {
            double q = Min(1, t * (1 + 0.5 * hash(i, 9))), px = Round(x + (hash(i, 3) - 0.5) * 34), py = Round(heal ? y + 14 - q * 40 : y - 40 + q * 54); l.globalAlpha = Min(1, 3 * (1 - q));
            if (heal) { l.fillStyle = "#0a3a20"; l.fillRect(px - 3, py - 1, 7, 3); l.fillRect(px - 1, py - 3, 3, 7); l.fillStyle = "#8affb0"; l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5); }
            else { l.fillStyle = "#6a3a08"; l.fillRect(px - 2, py - 2, 5, 5); l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#fff6c0"; l.fillRect(px - 1, py - 2, 3, 5); }
          }
          l.globalAlpha = 1;
        }
    }
}
