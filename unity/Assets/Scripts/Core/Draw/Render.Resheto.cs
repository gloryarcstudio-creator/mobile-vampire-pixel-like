// render.js: Решето (C391): rshPick, rshUp, rshPic, rshSieve, rshWing, rshWonFly, rshFx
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
        // `rshUp`: how high over the ground it is; `rshPic`: one half of it, a side lower than the other by `tilt` px; `rshSieve`: the sieve with those in it; `rshWing`: arrows on both sides of him while he has swings
        // left; `rshWonFly`: a wonder on its way; `rshFx`: flour, a thud, a star, the sieve flying off
        static readonly double[] RSH_R = { 46, 56, 66, 78, 92 };
        const double RSH_F = 0.62;
        static double rshH(double R) => 10 + Round(R * 0.08);
        static int rshPick(double R) { int b = 0; for (int i = 1; i < RSH_R.Length; i++) if (Abs(RSH_R[i] - R) < Abs(RSH_R[b] - R)) b = i; return b; }
        static double rshUp(Game s, RshSieve P) {
          if (P.st == "fly") { double z = Min(1, P.t / RSH.fly); return Round((1 - z * z) * 22 + 34 * 4 * z * (1 - z)); }
          double k = Min(1, P.t / 0.22), q = (s.t - P.at) / 0.2; return Round((T(P.to) ? 24 : 15) * k + (q >= 0 && q < 1 ? Sin(q * PI) * 7 : 0));
        }
        static void rshPic(SpriteImg im, double x, double y, double tilt) {
          if (!T(tilt)) { l.drawImage(im.n, x, y); return; }
          const double Z = 8; for (double i = 0; i < im.w; i += Z) l.drawImage(im.n, i, 0, Min(Z, im.w - i), im.h, x + i, y + Round(((i + Z / 2) / im.w * 2 - 1) * tilt), Min(Z, im.w - i), im.h);
        }
        static void rshSieve(Game s, Weapon w, RshSieve P, Func<double, double> X, Func<double, double> Y) {
          int f = rshPick(P.r * PPU), gold = T(w.st.wonder) ? 5 : 0; double R = RSH_R[f], h = rshH(R), F = CONFIG.bog.foot * PPU, up = rshUp(s, P), gx = P.x + P.ox, gy = P.y;
          if (P.st == "fly") { double k = Min(1, P.t / RSH.fly); gx = P.x0 + (P.x - P.x0) * k; gy = P.y0 + (P.y - P.y0) * k; }
          double x = Round(X(gx)), y = Round(Y(gy) + F); if (x < -R - 20 || y < -R - 20 || x > W + R + 20 || y > H + R + 40) return;
          double cx = R + 3, cy = Round(R * RSH_F) + h + 3, q = (s.t - P.at) / 0.24, tilt = P.st == "fly" ? Round(Sin(P.t * 18) * 3) : q >= 0 && q < 1 ? Round(P.side * 5 * (1 - q)) : 0;
          bool fly = P.st == "fly", hold = P.st == "hold";
          l.globalAlpha = fly ? 0.2 : 0.4; pxEllipse(l, x, y, R * (fly ? 0.8 : 0.96), R * RSH_F * (fly ? 0.8 : 0.96), "#0c0614"); l.globalAlpha = 1;
          if (hold) for (int i = 0; i < 9; i++) {   // flour through the mesh all the while
            double v = Floor(s.t * 2.6 + i / 9.0), k = (s.t * 2.6 + i / 9.0) % 1, a = hash(i, v + P.id) * PI * 2, d = R * 0.85 * Sqrt(hash(i + 9, v + P.id));
            l.globalAlpha = 0.85 * (1 - k * 0.5); l.fillStyle = gold != 0 ? "#ffe88a" : "#fff6dc"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * RSH_F - up * (1 - k)), 1, 2);
          }
          l.globalAlpha = 1; rshPic(SP["rshback"][gold + f], x - cx, y - up - cy, tilt);
          if (hold) {
            var L = rshIn(s, P); for (int i = 1; i < L.Count; i++) { var a = L[i]; int j = i; while (j > 0 && (L[j - 1].lasso.v > a.lasso.v || L[j - 1].lasso.v == a.lasso.v && L[j - 1].id > a.id)) { L[j] = L[j - 1]; j--; } L[j] = a; }
            foreach (var e in L) {   // tossed about in it
              var list = SP[e.spr ?? ENEMIES[e.type].sprite]; double fr = Floor(s.t * 9 + Or(e.phase, 0)); var fs = list[(int)(((fr % list.Count) + list.Count) % Math.Min(2, list.Count))]; bool flip = P.side < 0; double hop = q >= 0 && q < 1.2 ? Round(Sin(Min(1, q / 1.2) * PI) * (8 + 8 * hash(e.id, P.sh))) : 0;
              var img = e.flash > 0 ? flip ? fs.wf : fs.wn : flip ? fs.f : fs.n; double sx = x + e.lasso.u * PPU, sy = y - up + e.lasso.v * PPU * RSH_F + Round((e.lasso.u * PPU / R) * tilt);
              if (!T(hop)) { l.globalAlpha = 0.35; pxEllipse(l, sx, sy, fs.w * 0.36, 2, "#0c0614"); l.globalAlpha = 1; }
              l.drawImage(img, Round(sx - fs.w / 2.0), Round(sy - fs.h + 3 - hop));
            }
          }
          rshPic(SP["rshfront"][gold + f], x - cx, y - up - cy, tilt);
          if (hold && w.st.wag > P.own && !s.over) {   // his swings, still to come: lights along the near edge
            double n = w.st.wag - P.own; for (int i = 0; i < n; i++) { double a = PI / 2 - (i - (n - 1) / 2) * 0.24, px = Round(x + Cos(a) * R), py = Round(y - up - h + Sin(a) * R * RSH_F) + 1; l.fillStyle = "#3a1408"; l.fillRect(px - 3, py - 3, 7, 7); l.fillStyle = Floor(s.t * 7 + i) % n == 0 ? "#ffffff" : "#ffd040"; l.fillRect(px - 2, py - 2, 5, 5); l.fillStyle = "#ff8a20"; l.fillRect(px - 1, py, 3, 2); }
          }
          if (gold != 0 && hold) for (int i = 0; i < 4; i++) { double v = Floor(s.t * 4 + i / 4.0), k = (s.t * 4 + i / 4.0) % 1, a = hash(i, v) * PI * 2, px = Round(x + Cos(a) * R), py = Round(y - up - h / 2 + Sin(a) * R * RSH_F - k * 6), z = k < 0.3 || k > 0.7 ? 1 : 2; l.fillStyle = "#fff6b8"; l.fillRect(px - z, py, z * 2 + 1, 1); l.fillRect(px, py - z, 1, z * 2 + 1); }
        }
        static void rshWing(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; if (!s.weapons.Exists(w => w.rsh != null && w.rsh.Exists(P => P.st == "hold" && P.own < w.st.wag))) return;
          double x = Round(X(h.x)), y = Round(Y(h.y)) + 2, on = Floor(s.t * 5) % 2;
          for (int m = -1; m <= 1; m += 2) for (int i = 0; i < 2; i++) {
            bool lit = on == (m > 0 ? 1 : 0); double px = x + m * (17 + i * 6 + (lit ? 3 : 0)); l.globalAlpha = lit ? 1 : 0.5;
            for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? "#3a1408" : "#ffd040"; for (int j = -4; j <= 4; j++) l.fillRect(px + m * (4 - Abs(j)) - (m < 0 ? 1 : 0), y + j + o, 3, 1); }
          }
          l.globalAlpha = 1;
        }
        static void rshWonFly(Game s, RshWon V, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; double k = Min(1, V.t / RSH.won), x0 = X(V.x0), y0 = Y(V.y0) - 20, x, y;
          if (!T(V.k)) { double x1 = X(V.x1), y1 = Y(V.y1); if (k < 0.45) { double q = k / 0.45; x = x0 + (x1 - x0) * 0.3 * q; y = y0 - 90 * (1 - (1 - q) * (1 - q)); } else { double q = (k - 0.45) / 0.55; q = q * q; x = x0 + (x1 - x0) * (0.3 + 0.7 * q); y = y0 - 90 + (y1 - y0 + 90) * q; } double r = V.r * PPU * Min(1, k * 2); l.globalAlpha = 0.25 + 0.2 * k; pxEllipse(l, x1, y1 + 8, r, r * RSH_F, "#ffd040"); l.globalAlpha = 1; }
          else { x = x0 + (X(h.x) - x0) * k; y = y0 + (Y(h.y) - 14 - y0) * k - 46 * 4 * k * (1 - k); }
          for (int i = 1; i < 7; i++) { double a = i * 2.4 + s.t * 9; l.globalAlpha = 0.8 - i * 0.1; l.fillStyle = i % 2 != 0 ? "#fff6b8" : "#ffb02c"; double z = 4 - Floor(i / 2.0); l.fillRect(Round(x + Cos(a) * i * 2 - (x - x0) * i * 0.03), Round(y + Sin(a) * i * 1.6 + i * 2), z, z); }
          l.globalAlpha = 1; spr("rshwon", V.k, x, y, V.k == 2 && X(h.x) < x0);
        }
        static void rshFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), F = CONFIG.bog.foot * PPU, x = X(f.x), y = Y(f.y);
          if (f.type == "rshfall") {   // one through the mesh: a stream of flour, then a heap of it
            if (k < 0.2) { double q = k / 0.2; for (int i = 0; i < 12; i++) { l.fillStyle = i % 2 == 0 ? f.gold ? "#ffe88a" : "#fff6dc" : f.gold ? "#f0b030" : "#d8c49a"; l.fillRect(Round(x + (hash(i, f.seed) - 0.5) * 16 * (1 - q * 0.4)), Round(y - 16 * (1 - q) - hash(i + 3, f.seed) * 14 * (1 - q)), 2, 3); } }
            l.globalAlpha = Min(1, (1 - k) * 2.5); if (k > 0.08) spr("rshheap", f.gold ? 1 : 0, x, y - 3);
          } else if (f.type == "rshland" || f.type == "rshdust") {
            bool land = f.type == "rshland"; double R = f.r * PPU; int n = land ? 16 : f.own ? 18 : 10;
            for (int i = 0; i < n; i++) { double a = land ? i / (double)n * PI * 2 : (hash(i, f.seed) - 0.5) * 2.2 + (f.a > 0 ? 0 : PI), d = R * (0.95 + 0.35 * e * hash(i, f.seed + 5)), z = Max(1, Round((f.own ? 5 : 4) * (1 - k))); l.globalAlpha = (1 - k) * 0.9; l.fillStyle = i % 3 != 0 ? "#fff6dc" : "#d8c49a"; l.fillRect(Round(x + Cos(a) * d), Round(y + F + Sin(a) * d * RSH_F - 14 * (land ? 0 : 1) - 8 * e), z, z); }
            if (f.own) { double d = R + RSH.dust * PPU * e; for (int i = 0; i < 26; i++) { double a = i * 0.2417 + f.seed, z = i % 3 != 0 ? 3 : 4, j = d * (0.9 + 0.12 * hash(i, f.seed)); l.globalAlpha = (1 - k) * 0.6; l.fillStyle = i % 2 != 0 ? "#fff6dc" : "#e8d8b4"; l.fillRect(Round(x + Cos(a) * j), Round(y + F + Sin(a) * j * RSH_F) - 2, z, z - 1); } }   // the cloud of it round about
            if (f.own) for (int i = 0; i < 3; i++) { l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = "#fff6dc"; l.lineWidth = 2; l.beginPath(); l.ellipse(x - f.a * (6 + i * 5 + 6 * e), y + F - 18, R, R * RSH_F, 0, f.a > 0 ? PI * 0.8 : -PI * 0.2, f.a > 0 ? PI * 1.2 : PI * 0.2); l.stroke(); }
          } else if (f.type == "rshup") {   // away it goes
            int i = rshPick(f.r * PPU) + (f.gold ? 5 : 0); double R = RSH_R[i % 5], h = rshH(R), py = Round(y + F - 15 - 54 * k * k - R * RSH_F - h - 3 - (T(f.a) ? 0 : Sin(Min(1, k * 2.5) * PI) * 14)), t = Round(Sin(k * 9) * 4); l.globalAlpha = 1 - k * k;
            rshPic(SP["rshback"][i], Round(x) - R - 3, py, t); rshPic(SP["rshfront"][i], Round(x) - R - 3, py, t);
          } else if (f.type == "rshthud") {
            double r = f.r * PPU; l.globalAlpha = (1 - k) * 0.9; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, r * (0.5 + 0.7 * e), r * (0.3 + 0.4 * e), 0, 0, PI * 2); l.stroke();
            for (int i = 0; i < 6; i++) { double a = i * 1.05 + f.seed, d = r * (0.4 + 0.9 * e); l.fillStyle = i % 2 != 0 ? "#fff6dc" : "#ffd890"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.5 - Sin(k * PI) * 7), 2, 2); }
          } else if (f.type == "rshstar") {
            double r = f.r * PPU; l.globalAlpha = (1 - k) * 0.55; pxEllipse(l, x, y + 8, r * (0.4 + 0.6 * e), r * RSH_F * (0.4 + 0.6 * e), "#fff2a0"); l.globalAlpha = 1 - k;
            for (int i = 0; i < 14; i++) { double a = i * 0.449 + f.seed, d = r * (0.3 + 0.9 * e), z = i % 3 != 0 ? 3 : 5, px = Round(x + Cos(a) * d), py = Round(y + 4 + Sin(a) * d * RSH_F - Sin(k * PI) * 12); l.fillStyle = i % 2 != 0 ? "#ffd040" : "#ffffff"; l.fillRect(px - z, py, z * 2 + 1, 1); l.fillRect(px, py - z, 1, z * 2 + 1); }
          } else {   // a gift reached him
            for (int i = 0; i < 6; i++) { double q = (k * 1.4 + i / 6.0) % 1, px = Round(x - 14 + i * 6), py = Round(y + 12 - q * 26); l.globalAlpha = (1 - q) * (1 - k); l.fillStyle = f.k == 1 ? "#7cf08a" : "#8ad8ff"; l.fillRect(px, py - 1, 1, 3); l.fillRect(px - 1, py, 3, 1); }
          }
          l.globalAlpha = 1;
        }
    }
}
