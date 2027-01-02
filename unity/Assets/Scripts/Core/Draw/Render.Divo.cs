// render.js: Птичница (C410): divPose, divGround, divGoose, divThread, divAir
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
        // `divPose`: her hands up as they fly off; `divGround`: the ring round the last of the string that she has to step into; `divGoose`: the goose itself; `divAir`: the golden threads from one to the next, an arrow over the last, «Га-га-га!», feathers of gold
        const string DIVINK = "#150d1c";
        static double divLate(Game s, DivGoose P) => P.n > 0 && P.st == "go" && s.t - P.since > CONFIG.hero.divo.hold - 4 ? (s.t - P.since - CONFIG.hero.divo.hold + 4) / 4 : 0;   // 0 … 1: they are about to come off
        static bool divRipe(Game s, DivGoose P) => P.st == "go" && P.n >= CONFIG.hero.divo.need && s.t - P.since > CONFIG.hero.divo.least;
        static double divPose(Game s, double gait) { var P = s.div; return P != null && s.divN > 0 && (P.st == "shake" || P.st == "rest" && P.t < 0.5 && s.t < P.go) ? 6 + Floor(s.t * 10) % 2 : gait; }
        static double divY(Func<double, double> Y, Foe e) => Y(e.y) - lassoLift(e);
        static void divGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.div; var K = CONFIG.hero.divo; if (s.over || !divRipe(s, P)) return;
          var L = divRow(s); if (L.Count == 0) return; var e = L[L.Count - 1];
          double x = X(e.x), y = Y(e.y) + 4, r = (s.hero.r + e.r + K.@catch) * PPU * (1 + Sin(s.t * 6) * 0.04), late = divLate(s, P), n = 16; var c = late > 0 && Floor(s.t * (6 + late * 8)) % 2 != 0 ? "#ff5a3c" : "#ffd84c";
          l.fillStyle = "#ffb41c"; l.globalAlpha = 0.16; l.beginPath(); l.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); l.fill(); l.globalAlpha = 1;
          for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + s.t * 0.9, u = Round(x + Cos(a) * r), v = Round(y + Sin(a) * r * 0.8); l.fillStyle = DIVINK; l.fillRect(u - 2, v - 2, 5, 5); l.fillStyle = i % 2 != 0 ? c : "#fff09a"; l.fillRect(u - 1, v - 1, 3, 3); }
        }
        static void divGoose(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.div; var K = CONFIG.hero.divo; double x = X(P.gx), y = Y(P.gy); var w = divAt(P, K.back - 7); double dx = (P.mv ? w.x : s.hero.x) - P.gx, hop = P.st == "shake" ? Round(Abs(Sin(P.t * 22)) * 3) : 0; bool flip = dx < -0.5;
          double f = P.st == "shake" ? 6 + Floor(s.t * 14) % 2 : P.mv ? Floor(s.t * 11) % 4 : P.st == "rest" && P.t > 0.3 ? 8 + Floor(s.t * 5) % 2 : 4 + (Floor(s.t * 1.7) % 4 == 3 ? 1 : 0);
          shadow(x, y + 9, 8); l.globalCompositeOperation = "lighter"; l.globalAlpha = P.st == "rest" ? 0.12 : 0.26 + Sin(s.t * 4) * 0.05; var g = l.createRadialGradient(x, y, 2, x, y, 24); g.addColorStop(0, "#ffb41c"); g.addColorStop(1, "rgba(255,160,20,0)"); l.fillStyle = g; l.fillRect(x - 24, y - 24, 48, 48);
          l.globalCompositeOperation = "source-over"; l.globalAlpha = 1; spr("divgoose", f, x, y - 2 - hop, flip, false);
          for (int i = 0; i < 2; i++) { double q = (s.t * 0.9 + i * 0.5) % 1, k = Floor(s.t * 0.9 + i * 0.5), u = Round(x + (hash(k, i + 3) - 0.5) * 22), v = Round(y - 4 - q * 14 + (hash(k, i + 9) - 0.5) * 10); l.globalAlpha = Sin(q * PI); l.fillStyle = "#fff09a"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); l.globalAlpha = 1; }   // it gleams
        }
        static void divThread(double x0, double y0, double x1, double y1, string c0, string c1, double t) {   // from hand to hand, with a bead of light running along
          double n = Max(4, Ceil(Hypot(x1 - x0, y1 - y0) / 1.5)); (double, double) at(double k) => (Round(x0 + (x1 - x0) * k), Round(y0 + (y1 - y0) * k + Sin(k * PI) * 3));
          l.fillStyle = DIVINK; for (int i = 0; i <= n; i++) { var (a, b) = at(i / n); l.fillRect(a - 1, b - 1, 4, 4); } l.fillStyle = c0; for (int i = 0; i <= n; i++) { var (a, b) = at(i / n); l.fillRect(a, b, 2, 2); }
          { var (a, b) = at(t % 1); l.fillStyle = c1; l.fillRect(a - 1, b - 1, 4, 4); }
        }
        static void divAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.div; var h = s.hero; var L = P.n > 0 && !s.over ? divRow(s) : new List<Foe>(); double late = divLate(s, P); bool red = late > 0 && Floor(s.t * (6 + late * 8)) % 2 != 0, ripe = divRipe(s, P);
          double px = X(P.gx), py = Y(P.gy) + 1;
          for (int i = 0; i < L.Count; i++) { var e = L[i]; double x = X(e.x), y = divY(Y, e) + 2, a = Min(1, e.lasso.t * 5); if (a >= 1 || i > 0) divThread(px, py, px + (x - px) * a, py + (y - py) * a, red ? "#ff5a3c" : "#ffb41c", "#fff7c8", s.t * 2.2 - i * 0.3); px = x; py = y; }
          if (L.Count > 0 && ripe) {   // here is the tail!
            var e = L[L.Count - 1]; var S = SP[Or(e.spr, ENEMIES[e.type].sprite)]; double x = Round(X(e.x)), y = Round(divY(Y, e) - (S != null ? S[0].h / 2.0 : 9) - 9 - Abs(Sin(s.t * 6)) * 4); var c = red ? "#ff5a3c" : "#ffd84c";
            l.fillStyle = DIVINK; l.fillRect(x - 3, y - 9, 7, 7); for (int i = 0; i < 7; i++) l.fillRect(x - 6 + i, y - 3 + i, 13 - i * 2, 2); l.fillStyle = c; l.fillRect(x - 2, y - 8, 5, 6); for (int i = 0; i < 5; i++) l.fillRect(x - 4 + i, y - 2 + i, 9 - i * 2, 1); l.fillStyle = "#fff7c8"; l.fillRect(x - 2, y - 8, 1, 6);
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, k = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "divstick") {   // stuck fast
              for (int i = 0; i < 6; i++) { double a = i * 1.047 + 0.4, m = 4 + 12 * k, u = Round(x + Cos(a) * m), v = Round(y - 2 + Sin(a) * m * 0.9), z = q < 0.5 ? 2 : 1; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = DIVINK; l.fillRect(u - z - 1, v - 1, z * 2 + 3, 3); l.fillRect(u - 1, v - z - 1, 3, z * 2 + 3); l.fillStyle = i % 2 != 0 ? "#fff7c8" : "#ffc42c"; l.fillRect(u - z, v, z * 2 + 1, 1); l.fillRect(u, v - z, 1, z * 2 + 1); }
              l.globalAlpha = 1;
            } else if (f.type == "divring") {   // the ring is closed: «Га-га-га!»
              var D = SP["divword"][0]; double gx = X(P.gx), gy = Y(P.gy), r = 10 + 46 * k; l.globalAlpha = (1 - q) * 0.9; for (int j = 0; j < 2; j++) { l.strokeStyle = j == 0 ? DIVINK : "#ffd84c"; l.lineWidth = j == 0 ? 6 : 3; l.beginPath(); l.ellipse(gx, gy, r, r * 0.82, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = Min(1, (1 - q) * 4); double z = q < 0.12 ? 0.6 + q * 3.4 : 1, w = Round(D.w * z), hh = Round(D.h * z), tx = Max(D.w / 2.0 + 2, Min(W - D.w / 2.0 - 2, gx + 14)), ty = Max(D.h / 2.0 + 2, Min(gy - 26, Y(h.y) - 34) + Round(Sin(q * 40) * 1.2)); l.drawImage(D.n, 0, 0, D.w, D.h, Round(tx - w / 2), Round(ty - hh / 2), w, hh); l.globalAlpha = 1;
            } else if (f.type == "divpop") {   // off flies one of them
              double r = f.r * PPU * Min(1, 0.35 + k * 0.65), g = Max(0, 1 - q * 3);
              l.globalAlpha = (1 - q) * 0.9; for (int j = 0; j < 2; j++) { l.strokeStyle = j == 0 ? DIVINK : q < 0.3 ? "#ffffff" : "#ffb41c"; l.lineWidth = j == 0 ? 5 : 3; l.beginPath(); l.ellipse(x, y, r, r * 0.84, 0, 0, PI * 2); l.stroke(); }
              if (g > 0) { l.globalAlpha = g * 0.7; l.fillStyle = "#ffe680"; l.beginPath(); l.ellipse(x, y, r * 0.8, r * 0.68, 0, 0, PI * 2); l.fill(); }
              for (int i = 0; i < 4; i++) { double a = f.seed + i * 1.571 + 0.5, m = (16 + 14 * hash(i, f.seed)) * k, u = x + Cos(a) * m + Sin(q * 9 + i) * 2, v = y - 4 + Sin(a) * m * 0.8 - Sin(q * PI) * 10 + q * q * 12; spr("divplume", (Floor(q * 7) + i) % 4, u, v, false, false, Min(1, (1 - q) * 2.5)); }
              l.globalAlpha = 1;
            }
          }
        }
    }
}
