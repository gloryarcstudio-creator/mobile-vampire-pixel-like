// render.js: событие «Качели» (C414): kchUp, kchGo, kchGround, kchRopes, kchDraw, kchHero, kchFoe, kchAir, kchFx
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
        // Качели (Sim.Swing.cs). `kchGround`: the trodden grass, the ring that calls him, the rays; `kchDraw`: the far trestle with the beam and the far ropes, the plank, the near ropes and trestle (three actors, so that he swings between them); `kchHero`, `kchFoe`: who
        // stands on the plank leans with it; `kchAir`: which way to lean now, how high it goes yet, the word for the last flight; `kchFx`: dust, the wave of a landing, leaves shaken off the trees
        const double KCH_PIV = 58, KCH_D = 7;   // px: how high the beam is, half the way from one trestle to the other
        static readonly string[] KCH_LEAF = { "#ffd23c", "#ff8a2a", "#7cc850", "#e84a2a" }, KCH_BIT = { "#4c9a34", "#8a6a3c", "#7cc850", "#5a4022" };
        static readonly (double k, double w, string c)[][] KCH_RING = {
          new[] { (1.0, 3.0, "#a89468") },
          new[] { (1.0, 6.0, "#5a7a3a"), (1.0, 3.0, "#c8f08a"), (0.6, 2.0, "#e8ffc8") },
          new[] { (1.0, 10.0, "#b06a10"), (1.0, 6.0, "#ffc832"), (0.96, 2.0, "#fffbe0"), (0.7, 4.0, "#ffb02e"), (0.4, 3.0, "#ffe27a") } };
        static readonly (double w, string c)[] KCH_ROPE = { (3, "#4a3018"), (1, "#e8c88a") };
        static double kchUp(KchSwing S) => S.st == "up" ? Min(1, S.t / CONFIG.swing.rise) : S.st == "gone" ? Min(1, Max(0, 1 - S.t / CONFIG.swing.gone) * 2) : 1;
        static double kchGo(KchSwing S) => S.st == "sun" ? 1 : S.st == "ride" ? Abs(Cos(S.ph)) * Min(1, S.A) : 0;   // how fast it flies
        static void kchGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var S = s.kch; var C = CONFIG.swing; double x = Round(X(S.x)), y = Round(Y(S.y)), u = kchUp(S);
          l.globalAlpha = 0.3 * u; pxEllipse(l, x, y, 34, 9, "#6a4a28"); l.globalAlpha = 0.35 * u; pxEllipse(l, x, y, 20, 5, "#3c2a18"); l.globalAlpha = 1;
          if (S.st == "wait") { double p = (s.t * 0.8) % 1, r = (C.near + 9 * p) * PPU; l.globalAlpha = 1 - p; l.fillStyle = "#ffe27a"; for (int i = 0; i < 20; i++) { double b = (double)i / 20 * PI * 2 + s.t * 0.5; l.fillRect(Round(x + Cos(b) * r) - 1, Round(y + Sin(b) * r * 0.8) - 1, 3, 3); } l.globalAlpha = 1; }
          if (S.st == "sun") {   // rays go round behind it
            double py = y - KCH_PIV, q = Min(1, S.t / 0.25); for (int i = 0; i < 14; i++) { double b = (double)i / 14 * PI * 2 + s.t * 1.6, c = Cos(b), d = Sin(b); l.globalAlpha = q * (i % 2 != 0 ? 0.55 : 0.8); l.fillStyle = i % 2 != 0 ? "#ffb02e" : "#ffe27a"; for (int j = 0; j < 7; j++) { int g = 5 - (j >> 1); l.fillRect(Round(x + c * (22 + j * 7)) - (g >> 1), Round(py + d * (22 + j * 7)) - (g >> 1), g, g); } } l.globalAlpha = 1;
          }
        }
        static void kchRopes(KchSwing S, double x, double py, double oy)
        {
          double ca = Cos(S.a), sa = Sin(S.a);
          for (int e = -16; e <= 16; e += 32) { double u = x + e * ca + 48 * sa, v = py + oy - e * sa + 48 * ca; foreach (var (w, c) in KCH_ROPE) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.moveTo(x, py + oy); l.lineTo(u, v); l.stroke(); } }
          l.lineWidth = 1;
        }
        static void kchDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var S = a.kchS; double u = kchUp(S); bool up = S.st == "up"; double x = Round(X(S.x)), y = Round(Y(S.y)) - (up ? Round((1 - u) * (1 - u) * 46) : 0), py = y - KCH_PIV, f = Floor(s.t * 5) % 2; if (u <= 0) return;
          l.globalAlpha = up ? Min(1, u * 2.5) : u;
          if (a.kchP == 0) {
            spr("kchframe", f, x, y - KCH_D - 37, true);
            l.fillStyle = "#3a2412"; l.fillRect(x - 4, py - KCH_D - 2, 8, KCH_D * 2 + 4); l.fillStyle = "#b07a44"; l.fillRect(x - 3, py - KCH_D - 1, 6, KCH_D * 2 + 2); l.fillStyle = "#e0b070"; l.fillRect(x - 2, py - KCH_D - 1, 2, KCH_D * 2 + 2);
            kchRopes(S, x, py, -4);
          } else if (a.kchP == 1) {
            var K = SP["kchplank"][0]; double go = kchGo(S); if (go > 0.3) for (int i = 3; i > 0; i--) { l.save(); l.translate(x, py); l.rotate(-(S.a - S.dir * i * 0.13 * go)); l.globalAlpha = 0.34 - i * 0.08; l.drawImage(K.n, -(K.w >> 1), 54 - (K.h >> 1)); l.restore(); }   // where it was a moment ago
            l.globalAlpha = up ? Min(1, u * 2.5) : u; l.save(); l.translate(x, py); l.rotate(-S.a); l.drawImage(K.n, -(K.w >> 1), 54 - (K.h >> 1)); l.restore();
          } else { kchRopes(S, x, py, 4); var h = s.hero; bool near = Sim.kchOn(s) || Abs(h.x - S.x) < 24 && h.y < S.y && S.y - h.y < 40; l.globalAlpha = (up ? Min(1, u * 2.5) : u) * (near ? 0.8 : 1); spr("kchframe", 2 + f, x, y + KCH_D - 37, false); spr("kchbar", 0, x, py + KCH_D, false); }
          l.globalAlpha = 1;
        }
        static void kchHero(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var S = s.kch; var h = s.hero; double x = Round(X(S.x)), py = Round(Y(S.y)) - KCH_PIV; bool fly = S.st == "fly"; var im = SP[heroSprite(s)][fly ? 3 : S.st == "sun" || S.A > 0.9 ? 1 : 0]; bool left = (fly || S.st == "sun" ? S.dir : h.facing) < 0; var pic = h.hurt > 0 ? left ? im.wf : im.wn : left ? im.f : im.n;
          l.save();
          if (fly) { double u = Min(1, S.t / CONFIG.swing.air); l.translate(Round(X(h.x)), Round(Y(h.y) - S.z * PPU)); l.rotate(S.sun ? S.dir * Round(u * 12) / 12 * PI * 2 : S.dir * (0.5 - u) * 0.6); l.drawImage(pic, -(im.w >> 1), -(im.h >> 1)); l.restore(); return; }
          double ln = S.st == "sun" ? 0 : S.dir * 0.26 * (Min(1, S.on * 8) - Min(1, S.off * 8));
          l.translate(x, py); l.rotate(-S.a); l.translate(0, 51); l.rotate(ln); l.drawImage(pic, -(im.w >> 1), -im.h + 3); l.restore();
        }
        static void kchFoe(Game s, Foe a, double sx, double sy, double szh, bool ice)
        {
          var S = s.kch; var L = a.lasso; if (S == null) return;
          bool left = a.face < 0; var (fs, im) = vltPic(a, ice, left); double foot = Round(sy + szh / 2 - 1);
          l.save();
          if (L.k == 1) { l.translate(Round(sx), Round(foot - 5 - L.h * PPU)); l.rotate(-S.a); l.drawImage(im, -Floor(fs.w / 2.0), -fs.h + 2); }
          else { double p = Min(1, L.t / CONFIG.swing.toss); pxEllipse(l, Round(sx), foot, Max(3, Round(fs.w * 0.3)), 2, "rgba(10,6,20,0.45)"); l.translate(Round(sx), Round(foot - 5 - L.h * PPU - fs.h / 2.0)); l.rotate(Round(p * 12) / 12 * PI * 2 * (L.x1 > L.x0 ? 1 : -1)); l.drawImage(im, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); }
          l.restore();
        }
        static void kchAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var S = s.kch; var C = CONFIG.swing; var h = s.hero;
          foreach (var f in s.fx) if (f.type == "kchland" || f.type == "kchleaves") kchFx(f, X, Y);
          if (s.t < s.kchReel && h.hp > 0) for (int i = 0; i < 3; i++) { double b = s.t * 7 + i * 2.1, u = Round(X(h.x) + Cos(b) * 9), v = Round(Y(h.y) - 15 + Sin(b) * 3); l.fillStyle = "#7a4a10"; l.fillRect(u - 2, v - 1, 5, 3); l.fillRect(u - 1, v - 2, 3, 5); l.fillStyle = "#ffe27a"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }   // stars round his head
          if (S == null || !Sim.kchOn(s)) return;
          double x = Round(X(S.x)), y = Round(Y(S.y)), py = y - KCH_PIV;
          if (S.st == "ride") {
            bool ok = S.on > 0 && S.off < S.on; double p = (s.t * 2.2) % 1;   // lean that way
            for (int i = 0; i < 2; i++) { double q = (p + i * 0.5) % 1; spr("kcharrow", ok ? 1 : 0, x + S.dir * Round(50 + q * 20), py + 14, S.dir < 0, false, Min(1, Min(q * 4, (1 - q) * 3))); }
            for (int i = 0; i < C.need; i++) {   // how high it goes yet
              double b = (i - (C.need - 1) / 2) * 0.3, u = Round(x + Sin(b) * 46), v = Round(py + 14 - Cos(b) * 46); bool on = i < S.q; double z = S.top ? Round(Abs(Sin(s.t * 9 + i)) * 2) : on && i == S.q - 1 && S.kt < 0.25 ? 2 : 0; l.fillStyle = "#2a1408"; l.fillRect(u - 4 - z, v - 3 - z, 8 + z * 2, 6 + z * 2); l.fillRect(u - 3 - z, v - 4 - z, 6 + z * 2, 8 + z * 2); l.fillStyle = on ? S.top && Floor(s.t * 10) % 2 != 0 ? "#ffffff" : "#ffc832" : "#6a5a48"; l.fillRect(u - 3 - z, v - 2 - z, 6 + z * 2, 4 + z * 2); l.fillRect(u - 2 - z, v - 3 - z, 4 + z * 2, 6 + z * 2); if (on) { l.fillStyle = "#fff6c8"; l.fillRect(u - 2, v - 2, 2, 2); }
            }
          }
          int wd = -1; double t = S.kt; if (S.st == "sun") { wd = 4; t = S.t; } else if (S.st == "fly") { wd = 3; t = S.t; } else if (S.k > 1 && S.kt < 0.7) wd = 2; else if (S.k == 1 && S.kt < 0.55) wd = S.q > 3 ? 1 : 0;
          if (wd < 0) return; var k = SP["kchword"][wd]; double qq = Min(1, t / 0.1), wy = wd == 4 ? py - 80 : wd == 3 ? Round(Y(h.y) - S.z * PPU) - 22 : py - 46, wx = wd == 3 ? X(h.x) : x;
          spr("kchword", wd, Round(Max(k.w / 2.0 + 3, Min(W - k.w / 2.0 - 3, wx))) + (wd == 2 ? Round(Sin(s.t * 50)) : 0), Round(Max(k.h / 2.0 + 26, wy + 6 - qq * 6)), false);
        }
        static void kchFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "kchland") {
            double r = f.r * PPU; int fk = (int)f.k;
            foreach (var (k, w, c) in KCH_RING[fk]) if (r * k * e > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r * k * e, r * k * e * 0.9, 0, 0, PI * 2); l.stroke(); } l.lineWidth = 1;
            if (fk == 2) for (int i = 0; i < 16; i++) { double b = (double)i / 16 * PI * 2, d = r * (0.25 + 0.7 * e); l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ff9a2a"; for (int j = 0; j < 4; j++) { int g = 5 - j; l.fillRect(Round(x + Cos(b) * (d + j * 5)) - 2, Round(y + Sin(b) * (d + j * 5) * 0.9) - 2, g, g); } }   // the sun itself
            int n = fk == 2 ? 36 : fk == 1 ? 24 : 8; for (int i = 0; i < n; i++) { double b = i * 2.39996, d = r * (0.4 + 0.6 * hash(i, 3)) * e, z = Sin(Min(1, q * 1.1) * PI) * (6 + 18 * hash(i, 5)) * (fk != 0 ? 1 : 0.5); int g = i % 3 != 0 ? 3 : 2; l.globalAlpha = Min(1, (1 - q) * 2.4); l.fillStyle = KCH_BIT[i % 4]; l.fillRect(Round(x + Cos(b) * d), Round(y + Sin(b) * d * 0.9 - z), g, g); }
            l.globalAlpha = 1; return;
          }
          for (int i = 0; i < 34; i++) {   // leaves off the trees
            double a = hash(f.seed * 97, i), d = hash(i, 11), u = Round(x + (a - 0.5) * 210 + Sin(q * 9 + i) * 7), v = Round(y - 150 + d * 60 + q * (120 + 60 * a)); l.globalAlpha = Min(1, Min(q * 8, (1 - q) * 3)); l.fillStyle = "#4a2c14"; if (Floor(q * 12 + i) % 2 != 0) { l.fillRect(u - 3, v - 1, 7, 3); l.fillRect(u - 2, v - 2, 5, 5); l.fillStyle = KCH_LEAF[i % 4]; l.fillRect(u - 2, v, 5, 1); l.fillRect(u - 1, v - 1, 3, 3); } else { l.fillRect(u - 1, v - 3, 3, 7); l.fillRect(u - 2, v - 2, 5, 5); l.fillStyle = KCH_LEAF[i % 4]; l.fillRect(u, v - 2, 1, 5); l.fillRect(u - 1, v - 1, 3, 3); }
          }
          l.globalAlpha = 1;
        }
    }
}
