// render.js: Полудница (C361): noonBob, noonShow, noonTurn, noonFrame, noonSun, noonDisc, flxGround, flxGrow, flxSlice, drawFlx, flxAir, flxWedge, flxBlade, flxFx, flxLights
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
        // Полудница (ENEMIES.noon.flax): her round of noon on the ground with the sun going round its rim, the sign that is next, the slice her sickle
        // will strike over; she herself while she is no foe; the sickle going round him; `noonFrame`, `NOON_LIFT`: she as a foe
        const double NOON_LIFT = 22; const string NOON_PALE = "#fff2b4";
        static double noonBob(Game s, double q) => Round(Sin(s.t * 2.4 + q) * 1.6);
        static double noonShow(Flax k) { var F = ENEMIES["noon"].flax; return k.st == "come" ? 0.25 * Min(1, k.t / 0.4) : k.st == "ask" ? 0.25 + 0.75 * Min(1, k.t / 0.5) : k.st == "reap" ? 1 : Max(0, 1 - k.t / F.bye); }
        static double noonTurn(Flax k) { var R = ENEMIES["noon"].flax.reap; return Max(0, Min(1, (k.t - R.up) / R.t)) * PI * 2; }   // how far round the sickle has gone
        static double noonFrame(Game s, Foe a, bool ice)
        {
          var W = ENEMIES[a.type].flax.wrath;
          if (a.state == "flxup") return a.stateT < 0.1 ? 13 : 12;
          if (a.state == "flxrest") return a.stateT > W.rest - 0.3 ? 13 : 14;
          if (a.state == "flxgo") return 14;
          return 10 + (ice ? 0 : Floor(s.t * 6 + a.phase) % 2);
        }
        static void noonSun(double x, double y, double r, bool red)   // the sun that goes round the rim
        {
          l.globalCompositeOperation = "lighter"; glow(x, y, r * 3, red ? "rgba(255,90,40,A)" : "rgba(255,210,90,A)", 0.55); l.globalCompositeOperation = "source-over";
          l.fillStyle = red ? "#ff7a3a" : "#ffc83a"; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2; l.fillRect(Round(x + Cos(a) * (r + 2.4)) - 1, Round(y + Sin(a) * (r + 2.4)) - 1, 2, 2); }
          pxEllipse(l, x, y, r, r, red ? "#ff5a2a" : "#ffd84a"); pxEllipse(l, x - 1, y - 1, r * 0.55, r * 0.55, "#fffbe0");
        }
        static void noonDisc(Game s, Flax k, Func<double, double> X, Func<double, double> Y)
        {
          var F = ENEMIES["noon"].flax; double q = noonShow(k), x = X(k.x), y = Y(k.y + CONFIG.bog.foot), r = F.r * PPU * (0.6 + 0.4 * q), sq = FLX_SQ; bool ask = k.st == "ask"; double p = ask ? k.t / F.ask : 0; bool late = ask && F.ask - k.t < 3 && Floor(s.t * 6) % 2 == 0;
          l.globalAlpha = 0.17 * q; l.fillStyle = NOON_PALE; l.beginPath(); l.ellipse(x, y, r, r * sq, 0, 0, PI * 2); l.fill();
          l.globalAlpha = 0.1 * q; l.beginPath(); l.ellipse(x, y, r * 0.66, r * 0.66 * sq, 0, 0, PI * 2); l.fill();
          l.globalAlpha = 0.07 * q; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + s.t * 0.25; l.beginPath(); l.moveTo(x, y); l.lineTo(x + Cos(a - 0.12) * r, y + Sin(a - 0.12) * r * sq); l.lineTo(x + Cos(a + 0.12) * r, y + Sin(a + 0.12) * r * sq); l.closePath(); l.fill(); }   // rays
          int n = 144; for (int i = 0; i < n; i++) {   // the rim, going out behind the sun
            double a = -PI / 2 + i / (double)n * PI * 2; bool gone = i / (double)n < p, big = i % 12 == 0; if (gone && i % 3 != 0) continue;
            l.globalAlpha = q * (gone ? 0.35 : 0.9); l.fillStyle = gone ? "#8a7a5a" : late ? "#ff6a3a" : big ? "#ffffff" : "#ffe08a"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * sq) - (big ? 1 : 0), big ? 3 : 2, big ? 3 : 2);
          }
          l.globalAlpha = 1;
          if (ask) { double a = -PI / 2 + p * PI * 2; noonSun(Round(x + Cos(a) * r), Round(y + Sin(a) * r * sq), 5, late); }
        }
        static void flxGround(Game s, Func<double, double> X, Func<double, double> Y)   // under the crystals: her noon, the flax he has told of
        {
          var k = s.flax; var h = s.hero; var F = ENEMIES["noon"].flax;
          if (k != null) noonDisc(s, k, X, Y);
          foreach (var f in s.fx) if (f.type == "flxgrow") flxGrow(f, X, Y);
          if (k == null || k.st != "ask") return;
          double x = X(k.mx), y = Y(k.my), r = F.grab * PPU, q = Min(1, k.mt / 0.2), hx = X(h.x), hy = Y(h.y + CONFIG.bog.foot), D = Or(Hypot(x - hx, y - hy), 1);
          l.fillStyle = "#a8c8ff"; for (double d = 18 + s.t * 24 % 8; d < D - r; d += 8) { l.globalAlpha = 0.85; l.fillRect(Round(hx + (x - hx) * d / D) - 1, Round(hy + (y - hy) * d / D), 2, 2); }   // the way to it
          l.globalAlpha = 0.24 * q; l.fillStyle = "#6a94f0"; l.beginPath(); l.ellipse(x, y, r, r * FLX_SQ, 0, 0, PI * 2); l.fill();
          l.globalAlpha = 0.95 * q; l.strokeStyle = "#dcebff"; l.lineWidth = 2; double g = r * (1 + 0.5 * (1 - q)) + Sin(s.t * 6); l.beginPath(); l.ellipse(x, y, g, g * FLX_SQ, 0, 0, PI * 2); l.stroke();
          l.globalAlpha = 1;
        }
        static void flxGrow(Fx f, Func<double, double> X, Func<double, double> Y)   // blue flax shoots up from the middle outwards, stands, withers
        {
          double x = X(f.x), y = Y(f.y), R = f.r * PPU, left = f.life - f.t, a0 = Min(1, left / 0.5);
          l.globalAlpha = 0.2 * a0; l.fillStyle = "#3c8a4a"; double g = R * Min(1, f.t / 0.25); l.beginPath(); l.ellipse(x, y, g, g * FLX_SQ, 0, 0, PI * 2); l.fill();
          for (int i = 0; i < 24; i++) {
            double a = i * 2.4 + f.seed, d = Sqrt((i + 0.5) / 24), t = f.t - d * 0.22; if (t < 0) continue;
            spr("flxbush", t < 0.05 ? 0 : t < 0.1 ? 1 : 2 + ((int)Floor(f.t * 4 + i * 0.7) & 1), x + Cos(a) * d * R, y + Sin(a) * d * R * FLX_SQ - 9, i % 2 == 0, false, a0);
          }
          l.globalAlpha = 1;
        }
        static void flxSlice(Game s, Foe e, Func<double, double> X, Func<double, double> Y)   // where the sickle will come down: it fills as the time runs out
        {
          var W = ENEMIES[e.type].flax.wrath; double x = X(e.x), y = Y(e.y) + 6, r = W.r * PPU, a = Atan2(e.cdy, e.cdx), p = Max(0, Min(1, 1 - e.stateT / W.warn));
          void slice(double k) { l.beginPath(); l.moveTo(x, y); for (int i = 0; i <= 16; i++) { double b = a - W.arc + i / 16.0 * W.arc * 2; l.lineTo(x + Cos(b) * r * k, y + Sin(b) * r * k); } l.closePath(); }
          l.fillStyle = "#ff4a30"; l.globalAlpha = 0.2; slice(1); l.fill(); l.globalAlpha = 0.26; slice(p); l.fill();
          l.globalAlpha = 0.9; l.strokeStyle = p > 0.75 ? "#ffffff" : "#ff8a6a"; l.lineWidth = 1; slice(1); l.stroke(); l.globalAlpha = 1;
        }
        static void drawFlx(Game s, Flax k, Func<double, double> X, Func<double, double> Y)   // she herself, no foe
        {
          var h = s.hero; var F = ENEMIES["noon"].flax; double q = noonShow(k); bool reap = k.st == "reap", on = reap && k.t > F.reap.up; double a = k.a + noonTurn(k);
          double x = Round(on ? X(h.x + Cos(a) * 24) : X(k.x)), y = Round(on ? Y(h.y + Sin(a) * 17) : Y(k.y)), up = k.st == "bye" ? k.t * 26 : 0;
          double f = k.st == "come" ? Floor(s.t * 5) % 4 : reap ? (on ? 7 + Floor(k.t * 14) % 2 : 6) : k.st == "bye" ? 9 : T(k.k) && k.mt < 0.3 ? 9 : 4 + Floor(s.t * 1.5) % 2;
          l.globalAlpha = 0.45 * Min(1, q * 2); shadow(x, y + 10, 18); l.globalAlpha = 1;
          l.globalCompositeOperation = "lighter"; glow(x, y - 36, 30, "rgba(255,220,120,A)", 0.4 * q); l.globalCompositeOperation = "source-over";
          double m = k.st == "come" ? 0.35 + 0.55 * Min(1, k.t) + 0.1 * Sin(s.t * 22) : k.st == "bye" ? 1 - k.t / F.bye : 1;
          spr("noon", f == 9 && k.st == "ask" ? 4 : f, x, y - NOON_LIFT + noonBob(s, k.id) - up, on ? false : h.x < k.x, k.st == "ask" && k.k > 0 && k.mt < 0.1 ? "gild" : null, Max(0, Min(1, m)));
        }
        static void flxAir(Game s, Func<double, double> X, Func<double, double> Y)   // over the crowd: how much is told, the sign, the great sickle
        {
          var k = s.flax; var F = ENEMIES["noon"].flax; var h = s.hero;
          if (k == null || s.over) return;
          if (k.st == "ask") {
            double x0 = Round(X(k.x)), y0 = Round(Y(k.y)) - 74 + noonBob(s, k.id);
            for (int i = 0; i < F.n; i++) {   // seven flowers over her: blue for each sign told
              double px = x0 + (i - (F.n - 1) / 2) * 8, py = Round(y0 + Abs(i - (F.n - 1) / 2) * 1.6); bool on = i < k.k;
              l.fillStyle = "#10142a"; l.fillRect(px - 3, py - 3, 7, 7);
              if (on) { l.fillStyle = "#6a9cff"; l.fillRect(px - 2, py - 1, 5, 3); l.fillRect(px - 1, py - 2, 3, 5); l.fillStyle = "#fff6c0"; l.fillRect(px, py, 1, 1); }
              else { l.fillStyle = i == k.k && Floor(s.t * 5) % 2 != 0 ? "#dcebff" : "#4a5478"; l.fillRect(px - 1, py - 1, 3, 3); }
            }
            double q = Min(1, k.mt / 0.2), sx = X(k.mx), sy = Y(k.my) - 20 - 10 * (1 - q) + Round(Sin(s.t * 4) * 2);
            l.globalAlpha = 0.3 * q; l.fillStyle = "#bcd4ff"; l.fillRect(Round(sx) - 5, Round(sy), 11, Round(Y(k.my) - sy)); l.globalAlpha = 1;   // a beam it stands on
            spr("flxsign", k.k, sx, sy, false, k.mt < 0.07, q);
            return;
          }
          if (k.st != "reap") return;
          double R = F.reap.r * PPU, x = X(h.x), y = Y(h.y + CONFIG.bog.foot), turn = noonTurn(k), a = k.a + turn;
          if (k.t < F.reap.up) { double q = k.t / F.reap.up; l.globalAlpha = 0.7 * q; l.strokeStyle = "#ffe08a"; l.lineWidth = 1; l.setLineDash(new double[] { 6, 5 }); l.lineDashOffset = -s.t * 40; l.beginPath(); l.ellipse(x, y, R * q, R * q, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[0]); l.globalAlpha = 1; return; }
          for (int i = 5; i > 0; i--) { l.globalAlpha = 0.13; l.fillStyle = i < 3 ? "#ffffff" : "#ffe08a"; flxWedge(x, y, a - Min(turn, i * 0.36), a, R * 0.3, R); }   // the light it leaves behind
          l.globalAlpha = 1; flxBlade(x, y, a, R * 0.3, R, "#ffffff", "#c89a3a");
        }
        static void flxWedge(double x, double y, double a0, double a1, double r0, double r1)   // a piece of a ring, from the bearing a0 to a1
        {
          l.beginPath(); for (int i = 0; i <= 10; i++) { double b = a0 + (a1 - a0) * i / 10; if (i != 0) l.lineTo(x + Cos(b) * r1, y + Sin(b) * r1); else l.moveTo(x + Cos(b) * r1, y + Sin(b) * r1); }
          for (int i = 10; i >= 0; i--) { double b = a0 + (a1 - a0) * i / 10; l.lineTo(x + Cos(b) * r0, y + Sin(b) * r0); }
          l.closePath(); l.fill();
        }
        static void flxBlade(double x, double y, double a, double r0, double r1, string c, string c2)   // a sickle's crescent from r0 to r1 along the bearing a, its belly behind
        {
          (double, double) P(double u, double w) => (x + Cos(a) * u - Sin(a) * w, y + Sin(a) * u + Cos(a) * w); double L = r1 - r0;
          for (int k = 1; k >= 0; k--) {
            l.fillStyle = k != 0 ? c2 : c; l.beginPath();
            for (int i = 0; i <= 12; i++) { double t = i / 12.0; var (vx, vy) = P(r0 - k * 2 + (L + k * 4) * t, L * 0.26 * Sin(t * PI) + k * 2 - L * 0.1); if (i != 0) l.lineTo(vx, vy); else l.moveTo(vx, vy); }
            for (int i = 12; i >= 0; i--) { double t = i / 12.0; var (vx, vy) = P(r0 - k * 2 + (L + k * 4) * t, L * 0.1 * Sin(t * PI) - k * 2 - L * 0.1); l.lineTo(vx, vy); }
            l.closePath(); l.fill();
          }
        }
        static void flxFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double t = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - t) * (1 - t);
          if (f.type == "flxcut") {   // mown: a white stroke, straws fly
            double L = 9 * (1 - t) + 3; l.globalAlpha = 1 - t; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.moveTo(x - Cos(f.a) * L, y - Sin(f.a) * L); l.lineTo(x + Cos(f.a) * L, y + Sin(f.a) * L); l.stroke();
            l.fillStyle = "#ffd45a"; for (int i = 0; i < 5; i++) { double b = f.a + (i - 2) * 0.5; l.fillRect(Round(x + Cos(b) * 16 * e), Round(y + Sin(b) * 16 * e - 8 * Sin(t * PI)), 3, 1); }
          } else if (f.type == "flxslash") {   // the stroke itself
            var W = ENEMIES["noon"].flax.wrath; double R = f.r * PPU, y1 = y + 6, k = Min(1, t * 2.4);
            double b = f.a - W.arc + k * W.arc * 2; for (int i = 5; i > 0; i--) { l.globalAlpha = 0.24 * (1 - t); l.fillStyle = i < 3 ? "#ffffff" : "#ff7a4a"; flxWedge(x, y1, b - Min(k * W.arc * 2, i * 0.4), b, R * 0.35, R); }
            l.globalAlpha = 1 - t; flxBlade(x, y1, b, R * 0.35, R, "#ffffff", "#c0301c");
          } else if (f.type == "flxwrath") {   // the noon goes red and breaks
            double r = 30 + 90 * e; l.globalAlpha = 0.3 * (1 - t); l.fillStyle = "#ff5a2a"; l.beginPath(); l.ellipse(x, y + 8, r, r * FLX_SQ, 0, 0, PI * 2); l.fill();
            l.globalAlpha = 1 - t; l.strokeStyle = "#ffb03a"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y + 8, r, r * FLX_SQ, 0, 0, PI * 2); l.stroke();
            l.fillStyle = "#fff0a0"; for (int i = 0; i < 14; i++) { double a = i * 2.4, d = 20 + 70 * e; l.fillRect(Round(x + Cos(a) * d), Round(y - 20 + Sin(a) * d * 0.8), 2, 4); }
          } else if (f.type == "flxshirt") {   // the shirt comes down on him
            double q = Min(1, t * 1.6), sy = y - 60 + 52 * q; if (q < 1) spr("flxsign", 6, x, sy, false, false, 1);
            else { double k = (t - 0.625) / 0.375, r = 10 + 26 * k; l.globalAlpha = 1 - k; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.72, 0, 0, PI * 2); l.stroke(); l.fillStyle = "#ffd0c8"; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + 0.3; l.fillRect(Round(x + Cos(a) * r), Round(y - 4 + Sin(a) * r * 0.8), 2, 2); } }
          } else {   // 'shirthit': threads fly; torn through (`n`), rags too
            bool torn = T(f.n); int m = torn ? 14 : 7; for (int i = 0; i < m; i++) { double a = i * 2.4 + 0.4, d = (torn ? 24 : 15) * e; l.globalAlpha = 1 - t; l.fillStyle = i % 4 != 0 ? "#ffffff" : "#ff6a5a"; l.fillRect(Round(x + Cos(a) * d), Round(y - 4 + Sin(a) * d * 0.8 + 12 * t * t), i % 3 != 0 ? 3 : 2, torn && i % 3 == 0 ? 3 : 1); }
          }
          l.globalAlpha = 1;
        }
        static void flxLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {
          var k = s.flax; var F = ENEMIES["noon"].flax; if (k == null) return;
          double q = noonShow(k), r = F.r * PPU; light(X(k.x), Y(k.y) + 4, r * 1.15, 0.95 * q); light(X(k.x), Y(k.y) - 26, 40, 0.8 * q);
          if (k.st == "ask") light(X(k.mx), Y(k.my) - 10, 34, 0.8);
        }
    }
}
