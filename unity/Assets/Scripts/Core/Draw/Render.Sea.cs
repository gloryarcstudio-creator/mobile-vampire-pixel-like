// render.js: Море в бутылке (C402): seaBow, seaFoam, seaLift, seaGround, seaCrest, seaFigure, seaHandy, seaAir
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
        // Море в бутылке (seaSystem). `seaGround`: wet sand where a wave has been, arrows where the next one will go, the wave itself, a puddle under each figure; `seaCrest`: the foam on its crest, before those it carries; `seaLift`: how
        // high it bears them; `seaFigure`: the costume of a figure over the foe; `seaHandy`: the bottle at his side when it is full again; `seaAir`: the bottle as it pours, how many waves there have been, how long the figures will stand, splashes
        static class SEAC { public const string ink = "#0c1c4c", deep = "#1a56c0", mid = "#2a86e8", lit = "#6ad0ff", pale = "#c4f2ff", foam = "#ffffff", sand = "#2c5c9c"; }
        static readonly string[] SEADROP = { SEAC.foam, SEAC.lit, SEAC.mid };
        static double seaBow(SeaGame P, CfgHeroSea K, double b) => P.f + K.curve * (b / P.w) * (b / P.w);   // how far the crest is, so far aside
        static double seaFoam(double b, double t) => Sin(b * 0.55 + t * 5) * 0.9 + Sin(b * 0.21 - t * 7) * 1.1;
        static double seaLift(Game s, Foe e) {
          var P = s.sea; if (P.st != "wave" || e.seaC != P.id * 4 + P.i || e.boss) return 0;
          var K = CONFIG.hero.sea; double a = (e.x - P.x) * P.ux + (e.y - P.y) * P.uy, b = (e.y - P.y) * P.ux - (e.x - P.x) * P.uy, d = seaBow(P, K, b) - a; return d > -e.r - 2 && d < K.thick + 8 ? Round(6 + Sin(s.t * 12 + e.id) * 2) : 0;
        }
        static void seaGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.hero.sea; var P = s.sea; var h = s.hero;
          foreach (var f in s.fx) if (f.type == "seawet") {   // wet sand, its far edge a line of foam that sinks away
            double q = f.t / f.life, c = Cos(f.a), n = Sin(f.a), far = Min(K.len, f.t * K.v - K.back), al = Min(1, (1 - q) * 1.6) * 0.34, x0 = Round(X(f.x)), y0 = Round(Y(f.y)), R = Ceil((K.len + f.r) * PPU / 4) * 4;
            l.fillStyle = SEAC.sand; l.globalAlpha = al;
            for (int j = (int)Max(-R, Ceil((-4 - y0) / 4) * 4); j <= Min(R, H - y0); j += 4) for (int i = (int)Max(-R, Ceil((-4 - x0) / 4) * 4); i <= Min(R, W - x0); i += 4) {
              double u = i / PPU, v = j / PPU, a = u * c + v * n, b = v * c - u * n, w = b / f.r; if (w > 1 || w < -1 || a < 4 - K.back * (1 - w * w) || a > far + K.curve * w * w) continue;
              if ((((i >> 2) * 5 + (j >> 2) * 3) & 7) < 7 - q * 7) l.fillRect(x0 + i, y0 + j, 4, 4);
            }
            if (far >= K.len) { l.globalAlpha = Max(0, 1 - q * 1.15) * 0.9; for (double b = -f.r; b <= f.r; b += 2.4) { double a = far + K.curve * (b / f.r) * (b / f.r) + seaFoam(b, 1) - q * 9, x = Round(x0 + (a * c - b * n) * PPU), y = Round(y0 + (a * n + b * c) * PPU); l.fillStyle = hash(Round(b * 3), f.n) > 0.4 + q * 0.5 ? SEAC.foam : SEAC.pale; if (hash(Round(b * 5), 3) > q * 0.9) l.fillRect(x - 1, y - 1, 4, 3); } }
          }
          l.globalAlpha = 1; if (P == null || s.over) return;
          if (P.st == "pour" || P.st == "wave" && P.i < 3 && P.t > K.beat - 0.3) {   // where the next will go: the way he runs
            double x = X(h.x), y = Y(h.y) + 8, k = P.st == "pour" ? Min(1, P.t / 0.15) : Min(1, (P.t - K.beat + 0.3) / 0.15);
            for (int o = 2; o >= 0; o -= 2) { l.fillStyle = o > 0 ? SEAC.ink : SEAC.pale; for (int i = 0; i < 3; i++) for (int j = -7; j <= 7; j++) { double a = 22 + i * 13 + s.t * 40 % 13 - Abs(j) * 1.1, b = j * 2; l.globalAlpha = k * (o > 0 ? 0.6 : 0.95) * (1 - i * 0.22); l.fillRect(Round(x + h.dirX * a - h.dirY * b) - 1 - (o >> 1), Round(y + h.dirY * a + h.dirX * b) - 1 - (o >> 1), 3 + o, 3 + o); } }
            l.globalAlpha = 1;
          }
          if (P.st == "still") {   // puddles
            foreach (var e in s.enemies) if (!e.dead && e.seaF > s.t) {
              double x = Round(X(e.x)), y = Round(Y(e.y + CONFIG.bog.foot)); int r = (int)Round((e.r + 4 + e.seaW * 2) * PPU * 0.8); if (x < -40 || y < -30 || x > W + 40 || y > H + 30) continue;
              for (int j = -r; j <= r; j += 2) { double w = Round(Sqrt(r * r - j * j)); if (j % 4 != 0) continue; l.globalAlpha = 0.5; l.fillStyle = SEAC.deep; l.fillRect(x - w, y + (j >> 1) - 1, w * 2, 3); l.globalAlpha = 0.95; l.fillStyle = SEAC.pale; l.fillRect(x - w, y + (j >> 1), 2, 1); l.fillRect(x + w - 2, y + (j >> 1), 2, 1); }
            }
            l.globalAlpha = 1; return;
          }
          if (P.st != "wave") return;
          {
            double x0 = Round(X(P.x)), y0 = Round(Y(P.y)), R = Ceil((P.w + K.len + K.curve) * PPU / 3) * 3, up = Min(1, P.t / 0.22), tm = s.t, deep = 44 * up;
            for (int j = (int)Max(-R, Ceil((-3 - y0) / 3) * 3); j <= Min(R, H - y0); j += 3) for (int i = (int)Max(-R, Ceil((-3 - x0) / 3) * 3); i <= Min(R, W - x0); i += 3) {
              double u = (i + 1) / PPU, v = (j + 1) / PPU, b = v * P.ux - u * P.uy; if (b > P.w || b < -P.w) continue;
              double w = b / P.w, d = seaBow(P, K, b) + seaFoam(b, tm) - (u * P.ux + v * P.uy), D = deep * Sqrt(Max(0, 1 - w * w * w * w)); if (d < -3 || d > D) continue;
              double q = d / D, th = BAYER[((j / 3) & 3) * 4 + ((i / 3) & 3)] / 16, g = Sin(b * 0.32 + Sin(d * 0.25 + tm * 3) * 1.6 + d * 0.5);
              if (d < 0) { l.globalAlpha = 0.45; l.fillStyle = SEAC.ink; } else if (q > 0.45 && th > (1 - q) * 1.7) continue; else { l.globalAlpha = 0.95; l.fillStyle = d < 3.4 ? SEAC.foam : d < 6.5 ? SEAC.pale : g > 0.86 ? SEAC.lit : d < 13 ? SEAC.lit : d < 22 + th * 8 ? SEAC.mid : SEAC.deep; }
              l.fillRect(x0 + i, y0 + j, 3, 3);
            }
          }
          l.globalAlpha = 1;
        }
        static void seaCrest(Game s, Func<double, double> X, Func<double, double> Y) {   // a low wall of water with foam on it, in front of whoever it carries
          var P = s.sea; var K = CONFIG.hero.sea; if (P.st != "wave") return;
          double up = Min(1, P.t / 0.22), x0 = X(P.x), y0 = Y(P.y); int n = (int)Round(P.w * PPU / 2);
          (double x, double y) at(double b) { double a = seaBow(P, K, b) + seaFoam(b, s.t); return (Round(x0 + (a * P.ux - b * P.uy) * PPU), Round(y0 + (a * P.uy + b * P.ux) * PPU)); }
          for (int k = 0; k < 2; k++) for (int i = -n; i <= n; i++) {
            double b = i / (double)n * P.w; var (x, y) = at(b); int z = (int)Round(up * (8 + 2 * Sin(b * 0.4 + s.t * 9)) * Sqrt(Max(0, 1 - b * b / P.w / P.w))); if (x < -6 || y < -12 || x > W + 6 || y > H + 12 || z < 2) continue;
            if (k == 0) { l.fillStyle = SEAC.ink; l.fillRect(x - 1, y - z - 1, 4, z + 3); continue; }
            l.fillStyle = SEAC.mid; l.fillRect(x, y - z, 2, z + 1); l.fillStyle = SEAC.lit; l.fillRect(x, y - z, 2, Max(1, z >> 1)); l.fillStyle = SEAC.foam; l.fillRect(x, y - z, 2, hash(i, Floor(s.t * 10)) > 0.5 ? 4 : 2); if (hash(i, 7) > 0.72) l.fillRect(x, y - 2, 2, 2);
          }
          for (int i = 0; i < 16; i++) {   // spray off it
            double q = (s.t * 2.4 + hash(i, 11)) % 1, b = (hash(i, 5) * 2 - 1) * P.w * 0.95; var (x, y) = at(b); double u = Round(x + P.ux * q * 16), v = Round(y + P.uy * q * 16 - 8 - Sin(q * PI) * 13), z = q < 0.6 ? 3 : 2; l.fillStyle = SEAC.ink; l.fillRect(u - 1, v - 1, z + 2, z + 2); l.fillStyle = i % 3 != 0 ? SEAC.foam : SEAC.lit; l.fillRect(u, v, z, z);
          }
        }
        static void seaFigure(Game s, Foe e, double x, double y, SpriteImg sz) {   // drawn right over the foe
          int k = (int)(e.id % 5); double left = e.seaF - s.t; var P = s.sea; double z = Max(0.8, Min(2, Max(sz.w / 22.0, sz.h / 24.0))), jit = left < 0.7 ? Round(Sin(s.t * 60 + e.id) * 1.5) : 0, pop = P != null && P.t < 0.16 ? 1 + (0.16 - P.t) * 3 : 1; var img = SP["seafig"][k]; double w = Round(img.w * z * pop), h = Round(img.h * z / pop);
          l.drawImage(img.n, 0, 0, img.w, img.h, Round(x + jit - w / 2), Round(y - h / 2 - 2 * z), w, h);
        }
        static void seaHandy(Game s, double sx, double sy) {
          if (s.sea != null || s.seaT > 0) return;
          double dir = s.hero.facing < 0 ? -1 : 1, x = Round(sx - dir * 14), y = Round(sy - 2 + Sin(s.t * 3) * 2);
          l.globalCompositeOperation = "lighter"; glow(x, y, 14, "rgba(90,190,255,A)", 0.35 + 0.12 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over"; spr("seabottle", (int)Floor(s.t * 4) & 3, x, y);
        }
        static void seaAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.sea; var K = CONFIG.hero.sea; var h = s.hero; double x0 = Round(X(h.x)), y0 = Round(Y(h.y));
          if (P != null && !s.over) {
            seaCrest(s, X, Y);
            double top = y0 - 34;
            if (P.st != "still") {   // the bottle pours behind him
              double d = h.dirX < 0 ? 1 : -1, t = P.st == "pour" ? Min(1, P.t / K.pour) : 1, by = top - 8 - Round(Sin(t * PI / 2) * 6), bx = x0 - d * 2;
              if (t > 0.45) for (int i = 0; i < 12; i++) { double q = (s.t * 3 + i / 12.0) % 1, x = Round(bx + d * (10 + q * 11)), y = Round(by + 6 + q * q * 44), z = 4 - Round(q * 2); l.fillStyle = SEAC.ink; l.fillRect(x - 1, y - 1, z + 2, z + 3); l.fillStyle = i % 3 != 0 ? SEAC.mid : SEAC.pale; l.fillRect(x, y, z, z + 1); }
              spr("seabottle", t < 0.45 ? (int)Floor(s.t * 12) & 3 : 4 + ((int)Floor(s.t * 9) & 1), bx, by, d < 0);
              for (int i = 0; i < 3; i++) {   // one, two, three
                bool on = P.st == "wave" && i < P.i; double now = on && i == P.i - 1 ? Round(Max(0, 1 - P.t / 0.3) * 4) : 0, x = x0 - 15 + i * 11, y = top + 12 - now; l.fillStyle = SEAC.ink; l.fillRect(x - 1, y - 1, 10, 8);
                l.fillStyle = on ? SEAC.mid : "#3a4a6c"; l.fillRect(x, y + 3, 8, 3); l.fillRect(x + 1, y + 1, 4, 2); l.fillRect(x + 4, y, 3, 1); if (on) { l.fillStyle = SEAC.foam; l.fillRect(x + 4, y, 3, 1); l.fillRect(x + 6, y + 1, 2, 1); l.fillStyle = SEAC.pale; l.fillRect(x + 1, y + 2, 3, 1); l.fillRect(x, y + 4, 2, 1); }
              }
            } else {   // how long they will stand yet
              double k = Max(0, 1 - P.t / P.hold), w = 30, x = x0 - 15, y = top + 6; l.fillStyle = SEAC.ink; l.fillRect(x - 2, y - 2, w + 4, 7); l.fillStyle = "#3a4a6c"; l.fillRect(x, y, w, 3); l.fillStyle = k < 0.25 && T(Floor(s.t * 10) % 2) ? "#ff5a4a" : SEAC.lit; l.fillRect(x, y, Max(1, Round(w * k)), 3); l.fillStyle = SEAC.foam; l.fillRect(x, y, Max(1, Round(w * k)), 1);
            }
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
            if (f.type == "seasplash") {
              for (int i = 0; i < 7; i++) { double a = -PI * (i + 0.5) / 7, m = (10 + 8 * hash(i, f.seed)) * e, u = Round(x + Cos(a) * m), v = Round(y + Sin(a) * m * 1.2 + q * q * 16), z = q < 0.5 ? 3 : 2; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = SEAC.ink; l.fillRect(u - 1, v - 1, z + 2, z + 2); l.fillStyle = i % 2 != 0 ? SEAC.foam : SEAC.lit; l.fillRect(u, v, z, z); }
            } else if (f.type == "seafix") {   // «Замри!»
              double r = 10 + 12 * e; l.globalAlpha = (1 - q) * 0.95; for (int i = 0; i < 20; i++) { double a = i * 0.314; l.fillStyle = i % 2 != 0 ? SEAC.foam : SEAC.lit; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * 0.85) - 1, 3, 3); }
            } else if (f.type == "seapop") {   // it bursts
              double R = f.r * PPU * Min(1, e * 1.1), g = Max(0, 1 - q * 3);
              if (q < 0.75) { double n = Max(12, Round(R * 1.1)); for (int o = 1; o >= 0; o--) { l.globalAlpha = (1 - q / 0.75) * (o > 0 ? 0.6 : 1); l.fillStyle = o > 0 ? SEAC.ink : SEAC.foam; for (int i = 0; i < n; i++) { double a = i / n * PI * 2, m = R + Sin(a * 7 + f.seed) * 2; l.fillRect(Round(x + Cos(a) * m) - 1 - o, Round(y + Sin(a) * m * 0.86) - 1 - o, 3 + o * 2, 3 + o * 2); } } }
              if (g > 0) { l.globalAlpha = g; l.fillStyle = SEAC.foam; for (int i = 0; i < 8; i++) { double a = i * 0.785 + 0.2, m = (i % 2 != 0 ? 9 : 15) * (1.3 - g * 0.5); for (double k = 3; k < m; k += 2) l.fillRect(Round(x + Cos(a) * k) - 1, Round(y + Sin(a) * k) - 1, 3, 3); } }
              l.globalAlpha = Min(1, (1 - q) * 2.5); for (int i = 0; i < 9 + f.n * 2; i++) { double a = -PI / 2 + (hash(i, f.seed) - 0.5) * 4.4, m = (14 + 22 * hash(i, f.seed + 3)) * e, u = Round(x + Cos(a) * m), v = Round(y + Sin(a) * m + q * q * 26), z = i % 3 != 0 ? 3 : 4; l.fillStyle = SEAC.ink; l.fillRect(u - 1, v - 1, z + 2, z + 2); l.fillStyle = SEADROP[i % 3]; l.fillRect(u, v, z, z); }
              for (int i = 0; i < 2; i++) { double a = -PI / 2 + (i != 0 ? 0.7 : -0.6) + (hash(f.seed, i) - 0.5), m = 26 * e; spr("seashell", (int)Floor(q * 10 + i) & 3, Round(x + Cos(a) * m), Round(y - 4 + Sin(a) * m + q * q * 30), false, null, Min(1, (1 - q) * 2.5)); }
            } else if (f.type == "seathaw") {
              for (int i = 0; i < 6; i++) { double u = Round(x - 10 + i * 4), v = Round(y - 12 + hash(i, f.seed) * 8 + q * q * 24); l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? SEAC.lit : SEAC.mid; l.fillRect(u, v, 2, 4); }
            } else if (f.type == "seaheal") {
              for (int i = 0; i < Min(5, 1 + f.n); i++) { double u = Round(x0 - 10 + i * 9 - Min(4, f.n) * 2), v = Round(y0 - 16 - e * 18 - i % 2 * 5); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#0c3c1c"; l.fillRect(u - 1, v - 3, 5, 9); l.fillRect(u - 3, v - 1, 9, 5); l.fillStyle = "#8affa0"; l.fillRect(u, v - 2, 3, 7); l.fillRect(u - 2, v, 7, 3); }
            } else if (f.type == "seaall") {   // every one of them: shells all round him
              for (int i = 0; i < 12; i++) { double a = i * 0.5236 + q * 1.4, m = 14 + 34 * e; spr("seashell", (i + (int)Floor(q * 12)) & 3, Round(x0 + Cos(a) * m), Round(y0 + Sin(a) * m * 0.86), false, null, Min(1, (1 - q) * 2.5)); }
            }
            l.globalAlpha = 1;
          }
        }
    }
}
