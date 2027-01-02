// render.js: Сковорода (C409): panDots, panRound, panSteam, panWide, panGround, panFaces, panAir, panFx, panLights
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
        // `panGround`: the ring where the pancake comes down, those that lie, shadows; `panAir`, over all of them: the one in the air, the thrown ones, the lumps, the pan in his hand; `panFaces`: a pancake over each blind foe's eyes
        static readonly string[] PAN_GOLD = { "#fff0bc", "#ffd04a", "#ff9a2c" }, PAN_GREEN = { "#ffffff", "#c8ff8a", "#7ee04a" }, PAN_CRUMB = { "#e8b050", "#a4561a", "#fff0bc", "#6e3210" };
        static void panDots(double x, double y, double r, int n, double turn, double z, string c) {   // a dotted ring
          l.fillStyle = c; for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + turn; l.fillRect(Round(x + Cos(a) * r - z / 2), Round(y + Sin(a) * r - z / 2), z, z); }
        }
        static void panRound(string name, int f, double x, double y, double d, double al) {   // a round one, `d` across
          var S0 = SP[name][f]; d = Round(d); if (d < 2 || al <= 0) return; l.globalAlpha = Min(1, al); l.drawImage(S0.n, Round(x - d / 2), Round(y - d / 2), d, d); l.globalAlpha = 1;
        }
        static void panSteam(double x, double y, double w, int n, double t, double al) {
          for (int i = 0; i < n; i++) { double u = (t * 0.9 + i * 0.37) % 1, v = hash(i, 5) * 2 - 1; l.globalAlpha = al * 0.7 * (1 - u) * Min(1, u * 5); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#fff0d8"; double z = 2 + Floor(u * 3); l.fillRect(Round(x + v * w + Sin(u * 7 + i) * 3), Round(y - u * 20), z, z); } l.globalAlpha = 1;
        }
        static double panWide(double r, double sun) => r * PPU * 2 * (T(sun) ? 1.12 : 1);
        static void panOval(double x, double y, double rx, double ry) { l.beginPath(); l.ellipse(x, y, rx, ry, 0, 0, PI * 2); }
        static void panGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double F = CONFIG.bog.foot;
          foreach (var w in s.weapons) { var P = w.pan; if (P == null) continue;
            foreach (var D in P.D) { double q = D.t / PAN.lie; panRound(T(D.sun) ? "pansun" : "pandisc", 0, X(D.x), Y(D.y), panWide(D.r, D.sun) * (1 + 0.1 * Max(0, 1 - q * 7)), Min(1, (1 - q) * 1.8)); }
            foreach (var Q in P.S) { double q = Q.t / Q.T, r = Q.r * PPU * (T(Q.sun) ? 0.35 + 0.65 * q : 0.5 + 0.5 * q); l.globalAlpha = 0.16 + 0.24 * q; l.fillStyle = "#160a06"; panOval(X(Q.x), Y(Q.y), r, r); l.fill(); if (T(Q.sun)) { l.globalAlpha = 0.9; panDots(X(Q.x), Y(Q.y), Q.r * PPU, 40, s.t * 0.8, 3, PAN_GOLD[1]); } l.globalAlpha = 1; }
            foreach (var L in P.L) { double q = L.t / L.T; shadow(X(L.x0 + (L.x - L.x0) * q), Y(L.y0 + (L.y - L.y0) * q) + 8, 22 * (T(L.small) ? 0.7 : 1)); }
            if (P.st != "up") continue;
            {
              double q = Min(1, P.t / PAN.up), x = X(P.x), y = Y(P.y) + F * PPU, r = PAN.@catch * PPU, u = 0.5 + 0.5 * Sin(s.t * 16); bool on = Hypot(h.x - P.x, h.y - P.y) <= PAN.@catch; var C = on ? PAN_GREEN : PAN_GOLD;
              glow(x, y, r * 1.7, on ? "rgba(170,255,110,A)" : "rgba(255,190,70,A)", 0.3 + 0.2 * u); l.globalAlpha = 0.3 + 0.35 * q; l.fillStyle = "#1c0e08"; panOval(x, y, 6 + 9 * q, 4 + 5 * q); l.fill();
              l.globalAlpha = 0.95; l.lineWidth = 2; for (int i = 0; i < 2; i++) { l.strokeStyle = i == 0 ? "#4a2008" : C[1]; panOval(x, y + (i == 0 ? 2 : 0), r, r); l.stroke(); } l.lineWidth = 1; panDots(x, y, r * (1 + 1.5 * (1 - q)), 16, s.t * 2, 3, C[0]);   // it closes in: now
              if (!on) { double dx = x - X(h.x), dy = y - Y(h.y) - F * PPU, d = Or(Hypot(dx, dy), 1); for (int i = 0; i < 3; i++) { double e = 16 + i * 9 + (s.t * 30) % 9; if (e > d - r) break; l.globalAlpha = 0.85 * (1 - i * 0.2); double px = Round(X(h.x) + dx / d * e), py = Round(Y(h.y) + F * PPU + dy / d * e); l.fillStyle = "#4a2008"; l.fillRect(px - 3, py - 3, 7, 7); l.fillStyle = PAN_GOLD[1]; l.fillRect(px - 2, py - 2, 5, 5); } }
              l.globalAlpha = 1;
            }
          }
        }
        static void panFaces(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) {
            if (e.dead || T(e.under) || !(e.panT > s.t)) continue; var name = Or(e.spr, ENEMIES[e.type].sprite); double hh = SP[name][0].h * (T(e.elite) ? eliteScale(name) : 1), x = X(e.x), y = Y(e.y) - hh * 0.5 + 5 + Round(Sin(s.t * 9 + e.id)), left = e.panT - s.t;
            spr("panface", Floor(s.t * 6 + e.id) % 2, x, left < 0.25 ? y + (0.25 - left) * 50 : y, e.id % 2 == 0, false, Min(1, left * 5)); if (e.id % 2 == 0) panSteam(x, y - 6, 5, 2, s.t + e.id * 0.31, 0.8);
          }
        }
        static void panAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double F = CONFIG.bog.foot;
          if (T(s.panSeq)) panFaces(s, X, Y);
          foreach (var w in s.weapons) { var P = w.pan; if (P == null) continue;
            foreach (var D in P.D) { bool sun = T(D.sun); double k = 1 - D.t / (sun ? 0.34 : 0.2); if (k > 0) { panRound(sun ? "pansun" : "pandisc", 0, X(D.x), Y(D.y), panWide(D.r, D.sun) * (1 + 0.1 * k), k * 1.6); } double q = D.t / PAN.lie, R = D.r * PPU; l.globalAlpha = (1 - q) * 0.9; panDots(X(D.x), Y(D.y), R * (1 + 0.35 * q), sun ? 48 : 22, D.x, sun ? 5 : 3, PAN_GOLD[sun ? 1 : 0]); l.globalAlpha = 1; panSteam(X(D.x), Y(D.y), R * 0.7, sun ? 12 : 5, D.t * 1.4 + 0.2, 1 - q); }
            foreach (var L in P.L) { double q = L.t / L.T, x = X(L.x0 + (L.x - L.x0) * q), y = Y(L.y0 + (L.y - L.y0) * q) - 4 * q * (1 - q) * 22, k = (T(L.small) ? 0.72 : 1) * L.r / PAN.lump, sq = q < 0.15 ? 1 - (0.15 - q) * 1.6 : 1; var S0 = SP["panlump"][(int)((Floor(s.t * 14) + L.id) % 4)]; l.drawImage(S0.n, Round(x - S0.w * k / 2), Round(y - S0.h * k * sq / 2 + S0.h * k * (1 - sq) / 2), Round(S0.w * k), Round(S0.h * k * sq)); }
            foreach (var Q in P.S) {
              double q = Q.t / Q.T, d = panWide(Q.r, Q.sun); int full = (int)Q.full; if (T(Q.sun)) { double e = q * q, yy = Y(Q.y) - (1 - e) * H * 0.75; glow(X(Q.x), yy, d * 0.75, "rgba(255,190,60,A)", 0.7); panRound("pansun", 0, X(Q.x), yy, d * (0.6 + 0.4 * e), 1); continue; }
              double x = X(Q.x0 + (Q.x - Q.x0) * q), y = Y(Q.y0 + (Q.y - Q.y0) * q) - 4 * q * (1 - q) * 34 - 14 * (1 - q); for (int i = 3; i > 0; i--) { double v = Max(0, q - i * 0.06); panRound("pandisc", full, X(Q.x0 + (Q.x - Q.x0) * v), Y(Q.y0 + (Q.y - Q.y0) * v) - 4 * v * (1 - v) * 34 - 14 * (1 - v), d * (0.3 + 0.75 * v), 0.14); } glow(x, y, d * 0.6, "rgba(255,170,60,A)", 0.5); panRound("pandisc", full, x, y, d * (0.3 + 0.75 * q), 1);
            }
            if (h.fly != null || h.hp <= 0) continue;
            if (P.st == "up") { double q = Min(1, P.t / PAN.up), x = X(P.x0 + (P.x - P.x0) * q), y = Y(P.y0 + (P.y - P.y0) * q) + F * PPU * q - 10 * (1 - q) - 4 * q * (1 - q) * 74; glow(x, y, 22, "rgba(255,220,130,A)", 0.4); spr("panspin", Floor(P.t * 15 + P.sp * 8), x, y, false, false); }
            if (P.st == "rest" || s.over) continue;
            {
              int f = P.st == "fry" || P.st == "gap" && P.left > 0 ? 1 : 0; double lift = P.st == "up" ? Max(0, 1 - P.t * 5) * 7 : P.st == "gap" ? Max(0, 1 - P.t * 7) * -4 : 0, sz = P.st == "fry" ? Round(Sin(s.t * 50)) : 0, d = h.facing < 0 ? -1 : 1, x = X(h.x) + d * 17, y = Y(h.y) + 2 - lift;
              spr("panhand", f, x + sz, y, d > 0, false); if (P.st == "fry") { panSteam(x + d * 6, y - 5, 8, 6, s.t * 1.6, 1); for (int i = 0; i < 4; i++) { double u = (s.t * 4 + i / 4.0) % 1; l.globalAlpha = 1 - u; l.fillStyle = PAN_GOLD[i % 3]; l.fillRect(Round(x + d * 6 + (i - 1.5) * 5), Round(y - 4 - u * 9), 2, 2); } l.globalAlpha = 1; }
            }
          }
        }
        static void panFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y), foot = CONFIG.bog.foot * PPU;
          if (f.type == "pancrumb") {   // crumbs of a lump
            double R = f.r * PPU; l.globalAlpha = (1 - q) * 0.8; panDots(x, y + 5, R * (0.5 + 0.6 * e), 14, f.seed, 3, "#f6d27e"); for (int i = 0; i < 12; i++) { double a = hash(i, f.seed) * 6.283, d = R * (0.3 + 0.9 * hash(i, f.seed + 3)) * e, z = 2 + i % 3; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = PAN_CRUMB[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - 16 * Sin(q * PI) * hash(i, 9)), z, z); }
          } else if (f.type == "panflop") {   // it has flopped down: a puddle of batter where the ring was
            double r = PAN.@catch * PPU; l.globalAlpha = Min(0.9, (1 - q) * 2); l.fillStyle = "#ecd8a0"; panOval(x, y + foot, r * 0.6 * e + 3, r * 0.4 * e + 2); l.fill(); for (int i = 0; i < 9; i++) { double a = i * 0.7, d = r * (0.5 + 0.6 * e); l.fillStyle = i % 2 != 0 ? "#f8ecc4" : "#d8bc7c"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + foot + Sin(a) * d * 0.7) - 1, 4, 3); } l.fillStyle = "#ff6a4a"; for (int i = -4; i <= 4; i++) for (int j = 0; j < 2; j++) { int k = j == 0 ? i : -i; l.fillRect(Round(x + i * 2) - 1, Round(y + foot - 20 - 6 * e + k * 2) - 1, 3, 3); }
          } else {   // caught: rays off the pan, how many in a row
            int n = f.full ? 14 : 8; for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + 0.2, d0 = 12 + 16 * e, d1 = d0 + (f.full ? 14 : 8) * (1 - q); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = PAN_GOLD[i % 3]; for (double d = d0; d < d1; d += 3) l.fillRect(Round(x + Cos(a) * d) - 1, Round(y - 2 + Sin(a) * d) - 1, 3, 3); }
            l.globalAlpha = Min(1, (1 - q) * 3); double yy = Round(y - 30 - 8 * e); for (int o = 1; o >= 0; o--) { l.fillStyle = o == 1 ? "#3a1408" : "#ffd04a"; for (int i = 0; i < 5; i++) { int a = PAN_TX[i], b = PAN_TY[i]; l.fillRect(Round(x) - 13 + a - o, yy + 2 + b - o, 2 + o * 2, 2 + o * 2); } } digits(x + 3, yy, f.n, f.full ? "#ffffff" : "#ffd04a", 2);
          }
          l.globalAlpha = 1;
        }
        static readonly int[] PAN_TX = { 0, 2, 4, 4, 0 }, PAN_TY = { 0, 2, 4, 0, 4 };
        static void panLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          foreach (var w in s.weapons) { var P = w.pan; if (P == null) continue; if (P.st != "rest") light(X(s.hero.x), Y(s.hero.y), 44, 0.4); if (P.st == "up") light(X(P.x), Y(P.y) + 8, 46, 0.7); foreach (var Q in P.S) light(X(Q.x0 + (Q.x - Q.x0) * Q.t / Q.T), Y(Q.y0 + (Q.y - Q.y0) * Q.t / Q.T), T(Q.sun) ? Q.r * PPU * 1.3 : 50, 0.7); foreach (var D in P.D) light(X(D.x), Y(D.y), D.r * PPU * 1.3, 0.8 * (1 - D.t / PAN.lie)); }
        }
    }
}
