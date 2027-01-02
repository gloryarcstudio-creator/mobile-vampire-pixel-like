// render.js: испытание «Спящий великан» (C314): gullyBand, giantGround, giantLights, giantOver, rollDust, rollFoe, drawRiled, giantThudFx, giantZzFx
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Испытание «Спящий великан»: the ground over him leans. `gullyBand`: a stripe of the ground along the slope, `a`..`b` px to
        // the side of the gully's middle line, by rows of two pixels. `giantGround`: the slope's light and shade over the whole
        // field, the gully with its turf rims, arrowheads streaming down it, pebbles rolling on both sides. `giantOver`: which way
        // to step out of it. `rollFoe`: a foe head over heels, turned by eighths; `rollDust`: the dust it kicks up
        static double gullyWind(double q) => Round(Sin(q * 0.031) * 4 + Sin(q * 0.083 + 1.3) * 2);   // it winds a little, px aside at `q` px along
        static void gullyBand(double cx, double cy, double ux, double uy, double a, double b, string col)
        {
          l.fillStyle = col;
          if (Abs(uy) < 0.01) { double y0 = ux > 0 ? a : -b, h = Round(b - a); for (double x = 0; x < W; x += 2) l.fillRect(x, Round(cy + y0) + (ux > 0 ? 1 : -1) * gullyWind((x - Round(cx)) * ux), 2, h); return; }
          double w = Round((b - a) / Abs(uy)), o = (uy > 0 ? -b : a) / Abs(uy);
          for (double y = 0; y < H; y += 2) { double x = Round(cx + (y - cy) * ux / uy + o) - Sign(uy) * gullyWind((y - Round(cy)) / uy); if (x < W && x + w > 0) l.fillRect(x, y, w, 2); }
        }
        static CanvasGradient leanGrad; static double leanGradD = -1, leanGradW, leanGradH;
        static double giantDepth(Game s)   // how deep the gully has sunk, 0..1
        {
          var G = s.giant; var C = CONFIG.giant;
          return G.st == "warn" ? G.set ? 0.45 + 0.55 * Min(1, (G.t - C.warn + C.set) / 0.25) : 0.45 * Min(1, G.t / 0.6) : G.st == "lean" ? 1 : Max(0, 1 - Max(0, G.t - 0.5) / 1.3);
        }
        static double giantRow(Game s, Giant G) { var C = CONFIG.giant; return G.st == "warn" ? G.t * 26 : G.st == "lean" ? C.warn * 26 + G.t * 130 : C.warn * 26 + C.lean * 130; }   // how far the arrowheads have run
        static void giantGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var G = s.giant; var C = CONFIG.giant; double ux = Cos(G.a), uy = Sin(G.a), dp = giantDepth(s), HW = C.half * PPU, L = Abs(ux) * W / 2 + Abs(uy) * H / 2; int dir = (int)(Round(G.a / (PI / 4)) % 8);
          if (dp <= 0) return;
          double shake = G.st == "warn" && !s.over ? Round(Sin(s.t * 40) * 1) : 0, cx = X(G.x) + shake, cy = Y(G.y) + 8;
          double k = G.st == "lean" ? G.k : G.st == "warn" ? 0.35 * dp : 0;
          if (k > 0) {   // the high side catches the light, the low side falls into shade
            if (leanGrad == null || leanGradD != dir || leanGradW != W || leanGradH != H) {
              leanGrad = l.createLinearGradient(W / 2 - ux * L, H / 2 - uy * L, W / 2 + ux * L, H / 2 + uy * L); leanGradD = dir; leanGradW = W; leanGradH = H;
              leanGrad.addColorStop(0, "rgba(255,240,196,0.26)"); leanGrad.addColorStop(0.45, "rgba(255,240,196,0)"); leanGrad.addColorStop(0.55, "rgba(14,6,30,0)"); leanGrad.addColorStop(1, "rgba(14,6,30,0.5)");
            }
            l.globalAlpha = k; l.fillStyle = leanGrad; l.fillRect(0, 0, W, H); l.globalAlpha = 1;
          }
          // the gully: worn earth, darkest down the middle, a lit rim of turf on one side, a shaded one on the other
          gullyBand(cx, cy, ux, uy, -HW - 3, HW + 3, "rgba(20,10,16," + (0.2 * dp).toFixed(3) + ")");
          gullyBand(cx, cy, ux, uy, -HW, HW, "rgba(58,34,20," + (0.42 * dp).toFixed(3) + ")");
          gullyBand(cx, cy, ux, uy, -HW * 0.55, HW * 0.55, "rgba(24,12,14," + (0.3 * dp).toFixed(3) + ")");
          int up = -uy + ux * 0.4 > 0 ? 1 : -1;   // which side of it faces the light
          gullyBand(cx, cy, ux, uy, up > 0 ? HW - 2 : -HW, up > 0 ? HW : -HW + 2, "rgba(255,232,180," + (0.4 * dp).toFixed(3) + ")");
          gullyBand(cx, cy, ux, uy, up > 0 ? -HW : HW - 3, up > 0 ? -HW + 3 : HW, "rgba(10,4,12," + (0.5 * dp).toFixed(3) + ")");
          for (int i = -18; i < 18; i++) for (int sd = -1; sd <= 1; sd += 2) {   // clods and tufts along the rims
            double q = i * 22 + hash(i, sd + G.a) * 16, r = (HW + 1 + hash(i + 40, sd) * 4) * sd + gullyWind(q), x = Round(cx + ux * q - uy * r), y = Round(cy + uy * q + ux * r), z = 2 + Floor(hash(i, sd + 9) * 3);
            if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
            l.fillStyle = "rgba(30,16,12," + (0.8 * dp).toFixed(3) + ")"; l.fillRect(x - 1, y, z + 2, 3); l.fillStyle = "rgba(" + (i % 3 != 0 ? "122,86,52" : "150,132,74") + "," + dp.toFixed(3) + ")"; l.fillRect(x, y - 1, z, 2);
          }
          bool late = G.st == "warn" && G.set && Floor(s.t * 10) % 2 == 0; int hot = G.st == "lean" || late ? 8 : 0; const double step = 34; double run = giantRow(s, G) % step;
          l.globalAlpha = (G.st == "doze" ? 0.5 : G.st == "warn" && !G.set ? 0.55 + 0.25 * Sin(s.t * 9) : 0.9) * Min(1, dp * 2);
          for (int i = -11; i <= 11; i++) {
            double q = i * step + run, r = gullyWind(q), x = Round(cx + ux * q - uy * r), y = Round(cy + uy * q + ux * r);
            if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
            l.drawImage(SP["giantChev"][dir + hot].n, x - 8, y - 8);
          }
          l.globalAlpha = 1;
          if (G.st != "lean") return;
          for (int i = 0; i < 26; i++) {   // loose stones bounding down the slope
            double v = 0.8 + 0.7 * hash(i, 3), q = G.t * C.roll * PPU * v, w = W + 40, m = H + 40, x = (((hash(i, 1) * w + ux * q + X(0)) % w) + w) % w - 20, y = (((hash(i, 2) * m + uy * q + Y(0)) % m) + m) % m - 20, hop = Round(Abs(Sin(G.t * 9 * v + i)) * 4), z = i % 4 != 0 ? 2 : 3;
            l.globalAlpha = Min(1, G.k * 1.4) * 0.9; l.fillStyle = "rgba(12,6,16,0.5)"; l.fillRect(Round(x), Round(y) + 2, z + 1, 1);
            l.fillStyle = "#4a3a34"; l.fillRect(Round(x), Round(y) - hop, z, z); l.fillStyle = "#b8a88e"; l.fillRect(Round(x), Round(y) - hop, z - 1, 1);
          }
          l.globalAlpha = 1;
        }
        static void giantLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)   // the arrowheads are seen in the dark
        {
          var G = s.giant; double ux = Cos(G.a), uy = Sin(G.a), run = giantRow(s, G) % 34, dp = giantDepth(s);
          for (int i = -11; i <= 11; i += 1) { double q = i * 34 + run, x = X(G.x) + ux * q, y = Y(G.y) + 8 + uy * q; if (x > -20 && y > -20 && x < W + 20 && y < H + 20) light(x, y, 22, 0.55 * dp); }
        }
        static void giantOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var G = s.giant; var C = CONFIG.giant; var h = s.hero;
          if (G.st != "warn" || !G.set) return;
          double ux = Cos(G.a), uy = Sin(G.a), la = (h.x - G.x) * -uy + (h.y - G.y) * ux;
          if (Abs(la) > C.half + h.r) return;
          int dir = (int)Round(G.a / (PI / 4)); double off = Round(2 + 4 * ((s.t * 3) % 1));
          for (int sd = -1; sd <= 1; sd += 2) {   // out of it, this way or that
            double r = C.half * PPU + 12 + off - la * PPU * sd, x = Round(X(h.x) - uy * sd * r), y = Round(Y(h.y) + 4 + ux * sd * r);
            l.drawImage(SP["giantChev"][(dir + sd * 2 + 8) % 8].n, x - 8, y - 8);
          }
        }
        static void rollDust(Game s, double x, double y, double ph)
        {
          var G = s.giant; if (G == null) return;
          double ux = Cos(G.a), uy = Sin(G.a);
          for (int i = 0; i < 3; i++) { double q = (s.t * 3 + i / 3.0 + ph) % 1; l.fillStyle = "rgba(214,190,150," + (0.6 * (1 - q)).toFixed(3) + ")"; double z = 2 + Round(q * 2); l.fillRect(Round(x - ux * (6 + q * 12) + (i - 1) * 3), Round(y - uy * (5 + q * 9) - q * 5), z, z); }
        }
        static void rollFoe(Game s, Foe a, EnemyDef d, double sx, double sy, double szh, double fr, bool ice, bool flip)
        {
          var list = SP[d.sprite]; var fs = list[(int)(((fr % list.Count) + list.Count) % list.Count)]; bool wt = a.flash > 0, down = !(a.rollV > 0); var img = wt ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n;
          double ang = down ? (a.rollA < 0 ? -1 : 1) * PI / 2 : Round(a.rollA / PI * 4) * PI / 4, hop = down ? 0 : Round(Abs(Sin(a.rollA)) * 4 * Min(1, a.rollV / 30)), foot = Round(sy + szh / 2 - 1);
          pxEllipse(l, sx, foot, Round(Max(fs.w, fs.h) * 0.4), 2, "rgba(10,6,20,0.45)");
          if (!down && a.rollV > 20 && !ice) rollDust(s, sx, foot, a.phase);
          l.save(); l.translate(Round(sx), Round(sy - hop + (down ? szh / 2 - fs.w / 2.0 : 0))); l.rotate(ang); l.drawImage(img, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
          if (down && !ice) dazeStars(sx, Round(sy) - 5, s.t * 5 + a.phase, 1);
        }
        static readonly int[] RILED = { 0, 1, 1, 1, 1, 0, 3, 0, 3, 1, 4, 1, 0, 3, 1, 3, 1, 4, 3, 4, 3, 3, 4, 3 }, ZZ = { 0, 0, 1, 0, 2, 0, 3, 0, 2, 1, 1, 2, 0, 3, 1, 3, 2, 3, 3, 3 };
        static void drawRiled(Game s, Func<double, double> X, Func<double, double> Y)   // up again, and angry: a red cross vein pops over the head, steam puffs off it
        {
          foreach (var e in s.enemies) {
            if (!(e.rileT > 0) || e.dazeT > 0.1 || e.dead || e.under || e.rollV > 0) continue;
            double sx = Round(X(e.x)), sy = Y(e.y); if (sx < -10 || sy < -20 || sx > W + 10 || sy > H + 30) continue;
            var sp = SP[e.spr ?? ENEMIES[e.type].sprite]; double y = Round(sy - (sp != null ? sp[0].h : 12) / 2.0) - 5, big = Floor(s.t * 6 + e.id) % 3 == 0 ? 1 : 0, q = (s.t * 1.8 + e.id * 0.37) % 1, al = Min(1, e.rileT * 2);
            l.globalAlpha = al;
            l.fillStyle = "#4a0a14"; for (int i = 0; i < RILED.Length; i += 2) l.fillRect(sx + 1 + RILED[i], y - big + RILED[i + 1], 3, 2);
            l.fillStyle = big != 0 ? "#ff9a5a" : "#ff4a3a"; for (int i = 0; i < RILED.Length; i += 2) l.fillRect(sx + 2 + RILED[i], y - big + RILED[i + 1], 1, 1);
            l.globalAlpha = al * (0.7 * (1 - q)); l.fillStyle = "#f4ece0"; l.fillRect(sx - 4 - Round(q * 4), y + 3 - Round(q * 6), 2 + Round(q * 2), 2);
          }
          l.globalAlpha = 1;
        }
        static void giantThudFx(Fx f, Func<double, double> X, Func<double, double> Y)   // he settles: the ground jumps, dust all along the gully and a ring of it far out
        {
          double t = f.t / f.life, q = 1 - (1 - t) * (1 - t), x = X(f.x), y = Y(f.y) + 8;
          for (int j = 0; j < 2; j++) {
            double r = (30 + 150 * q) * (1 - j * 0.3); int n = 44 - j * 12;
            l.fillStyle = "rgba(" + (j != 0 ? "255,240,205" : "196,170,130") + "," + (0.75 * (1 - t)).toFixed(3) + ")";
            for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + j * 0.07; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.62 - Sin(PI * t) * 3), 3, 2); }
          }
          for (int i = 0; i < 30; i++) {
            double px = hash(i, 5) * W, py = hash(i, 6) * H, z = 3 + Round(3 * q), u = Round(Sin(PI * Min(1, t * 1.3)) * (4 + 6 * hash(i, 7)));
            l.fillStyle = "rgba(206,184,146," + (0.5 * (1 - t)).toFixed(3) + ")"; l.fillRect(Round(px), Round(py) - u, z, z - 1); l.fillStyle = "rgba(70,50,36," + (0.7 * (1 - t)).toFixed(3) + ")"; l.fillRect(Round(px) + 3, Round(py) - u * 2, 2, 2);
          }
        }
        static void giantZzFx(Fx f, Func<double, double> X, Func<double, double> Y)   // fast asleep again: three Zs rise out of the ground
        {
          for (int i = 0; i < 3; i++) {
            double q = (f.t - i * 0.4) / 1.4; if (q <= 0 || q >= 1) continue;
            double z = 2 + (i > 0 ? 1 : 0), x = Round(X(f.x) + 16 + i * 14 + Sin(q * 5 + i) * 3), y = Round(Y(f.y) - 6 - i * 10 - q * 26);
            for (int ox = 1; ox >= 0; ox--) { l.globalAlpha = Min(1, Min(q * 5, (1 - q) * 3)); l.fillStyle = ox == 1 ? "#1a1026" : "#dff0ff"; for (int b = 0; b < ZZ.Length; b += 2) l.fillRect(x + ZZ[b] * z + ox, y + ZZ[b + 1] * z + ox, z, z); }
          }
          l.globalAlpha = 1;
        }
    }
}
