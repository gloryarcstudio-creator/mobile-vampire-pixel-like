// render.js: Чистый лист (C419): papery, papBig, papGround, papFoe, papAir, papFx, papLights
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
        // `papery`: a picture cut out of paper: ink where it was dark, a white margin round it, a crease down its middle (one of three papers; cached per image); `papGround`: streams under the boats, shadows, how far a pinwheel reaches; `papFoe`: a foe folded into a doll, turning in the wind;
        // `papAir`, over all of them: the planes, the cranes, the pinwheels, the doves, the boats, and the sheet over his head that folds, the three signs under it
        static readonly double[][][] PAP_PAPER = {
          new[] { new double[] { 255, 255, 255 }, new double[] { 226, 234, 252 }, new double[] { 180, 194, 228 } },
          new[] { new double[] { 248, 244, 228 }, new double[] { 228, 222, 198 }, new double[] { 188, 180, 152 } },
          new[] { new double[] { 255, 240, 242 }, new double[] { 255, 200, 208 }, new double[] { 240, 144, 160 } },
        };
        static readonly double[] PAP_EDGE = { 38, 48, 94 }, PAP_INK = { 58, 74, 138 };
        static readonly string[] PAP_RING = { "#ffffff", "#ffe070", "#a8dcff" };
        static readonly string[][] PAP_SCRAP = { new[] { "#ffffff", "#b4c2e4" }, new[] { "#f0ecd8", "#b0ac98" }, new[] { "#ffd4d8", "#e0607a" } };
        static readonly Dictionary<HtmlCanvas, HtmlCanvas[]> papCache = new Dictionary<HtmlCanvas, HtmlCanvas[]>();
        static double papHead(double a, int n) => ((Round(a / (PI * 2) * n) % n) + n) % n;
        static HtmlCanvas papery(HtmlCanvas img, int v) {
          if (!papCache.TryGetValue(img, out var m)) papCache[img] = m = new HtmlCanvas[3]; if (m[v] != null) return m[v];
          int iw = img.Width, ih = img.Height, w = iw + 4, h = ih + 4; var c = new HtmlCanvas(w, h); var g = c.getContext("2d"); var d = g.createImageData(w, h); var q = d.data; var A = new byte[w * h]; var P = PAP_PAPER[v];
          int on(int x, int y) => x >= 0 && y >= 0 && x < w && y < h ? A[y * w + x] : 0;
          for (int i = 0; i < iw * ih; i++) {
            uint p = img.px[i]; double al = p >> 24; if (al == 0) continue; int o = (i / iw + 2) * w + i % iw + 2;
            q[o * 4] = (byte)Round((p & 255) * 255 / al); q[o * 4 + 1] = (byte)Round((p >> 8 & 255) * 255 / al); q[o * 4 + 2] = (byte)Round((p >> 16 & 255) * 255 / al); q[o * 4 + 3] = (byte)al; A[o] = (byte)(al > 127 ? 1 : 0);
          }
          for (int i = 0; i < w * h; i++) if (A[i] == 0) { int x = i % w, y = i / w; for (int j = 0; j < 9 && A[i] == 0; j++) if (on(x - 1 + j % 3, y - 1 + j / 3) == 1) A[i] = 2; }   // the margin
          for (int i = 0; i < w * h; i++) if (A[i] == 0) { int x = i % w, y = i / w; if (on(x - 1, y) == 2 || on(x + 1, y) == 2 || on(x, y - 1) == 2 || on(x, y + 1) == 2) A[i] = 3; }   // and its edge
          for (int i = 0; i < w * h; i++) {
            int a = A[i], x = i % w; if (a == 0) continue; var C = P[0]; double k = 0;
            if (a == 3) C = PAP_EDGE; else if (a == 1) { double u = q[i * 4] * 0.34 + q[i * 4 + 1] * 0.5 + q[i * 4 + 2] * 0.16; if (u < 52) C = PAP_INK; else { C = P[u > 158 ? 0 : u > 97 ? 1 : 2]; k = 0.2; } }
            double s = a == 3 ? 1 : x > w / 2.0 ? 0.9 : 1; for (int j = 0; j < 3; j++) q[i * 4 + j] = (byte)Round((C[j] * (1 - k) + q[i * 4 + j] * k) * s); q[i * 4 + 3] = 255;
          }
          g.putImageData(d, 0, 0); return m[v] = c;
        }
        static void papBig(string name, double f, double x, double y, double k, bool flip) {   // a figure k times its size
          var S0 = SP[name][(int)f]; double w = Round(S0.w * k), h = Round(S0.h * k); l.drawImage(flip ? S0.f : S0.n, Round(x - w / 2), Round(y - h / 2), w, h);
        }
        static void papGround(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var wp in s.weapons) { var P = wp.pap; if (P == null) continue;
            foreach (var B in P.B) {   // a stream runs where it sails
              double ux = Cos(B.a), uy = Sin(B.a), n = Min(11, Floor(B.t * 22)), on = Min(1, (PAP.Boat.life - B.t) * 5);
              for (double i = n; i >= -1; i--) { double z = 17 - i, x = X(B.x - ux * i * 4.6), y = Y(B.y - uy * i * 4.6) + 6, wv = Sin(s.t * 9 + i * 1.3 + B.c) * 2; l.globalAlpha = on * (1 - i / 13) * 0.8; l.fillStyle = "#2a6ab4"; l.beginPath(); l.ellipse(x - uy * wv, y + ux * wv, z * 0.8, z * 0.6, 0, 0, PI * 2); l.fill(); }
              for (double i = n; i >= 0; i--) { double x = X(B.x - ux * i * 4.6), y = Y(B.y - uy * i * 4.6) + 6, o = (i % 2 != 0 ? 1 : -1) * (7 + (i * 5) % 4); l.globalAlpha = on * (1 - i / 13); l.fillStyle = i % 3 != 0 ? "#7cc8f0" : "#e4f8ff"; l.fillRect(Round(x - uy * o) - 2, Round(y + ux * o * 0.7), 5, 2); } l.globalAlpha = 1;
            }
            foreach (var F in P.F) {
              double x = X(F.x), y = Y(F.y), k = T(F.big) ? 2 : 1; if (F.k != 1) { shadow(x, y + 12, 20 * k); continue; }
              double R = F.r * PPU, on = Min(1, Min(F.t * 6, (PAP.Wheel.life - F.t) * 5)); int n = T(F.big) ? 30 : 18; shadow(x, y + 8, 12 * k); l.globalAlpha = 0.1 * on; l.fillStyle = "#ffffff"; l.beginPath(); l.ellipse(x, y, R, R, 0, 0, PI * 2); l.fill();
              for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + s.t * 5, r = R * (1 + 0.06 * Sin(i * 2.4)); l.globalAlpha = on * (i % 3 == 0 ? 0.85 : 0.4); l.fillStyle = PAP_RING[i % 3]; l.fillRect(Round(x + Cos(a) * r) - 2, Round(y + Sin(a) * r) - 1, i % 3 == 0 ? 4 : 3, 2); } l.globalAlpha = 1;
            }
          }
        }
        static void papFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          double x = X(e.x), y = Y(e.y); if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          var (sp, k, under, _) = foeBody(e); double foot = Round(y + under), on = Min(1, (s.t - e.papS) / 0.2), left = e.papT - s.t, w = Round((sp.w + 4) * k), h = Round((sp.h + 4) * k); bool back = e.x > s.hero.x, aboard = T(e.papB);
          double c = on < 1 ? Abs(1 - 2 * on) : left < 0.24 ? Abs(Cos(left * 26)) : aboard ? 1 : 0.62 + 0.38 * Cos(s.t * 3.4 + e.id * 1.7), lift = aboard ? 5 : Round(2 + 2 * Sin(s.t * 4.2 + e.id)), ww = Max(3, Round(w * c)), px = Round(x + (aboard ? 0 : Sin(s.t * 3.4 + e.id) * 2)), hf = (int)ww >> 1;
          if (!aboard) shadow(x, foot - 1, Max(6, Round(ww * 0.7))); var im = back ? sp.f : sp.n;
          if (e.flash > 0) l.drawImage(back ? sp.wf : sp.wn, 0, 0, sp.w, sp.h, px - hf, foot - h - lift, ww, h); else if (on < 0.5) l.drawImage(im, 0, 0, sp.w, sp.h, px - hf, foot - h, ww, h); else l.drawImage(papery(im, (int)e.papC), 0, 0, sp.w + 4, sp.h + 4, px - hf, foot - h - lift, ww, h);
          if (e.elite) spr("frogcrown", 0, x, foot - h - lift - 3);
        }
        static void papAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var wp in s.weapons) { var P = wp.pap; if (P == null) continue;
            foreach (var F in P.F) if (F.k == 1) {   // a pinwheel on its stick
              double x = X(F.x), y = Y(F.y), k = T(F.big) ? 1.9 : 1, on = Min(1, F.t * 7), end = Min(1, (PAP.Wheel.life - F.t) * 5), up = Round(23 * k * on * end), z = T(F.big) ? 3 : 2; l.fillStyle = "#4a2a14"; l.fillRect(Round(x) - z + 1, y + 8 - up, z * 2 - 1, up); l.fillStyle = "#c88a4a"; l.fillRect(Round(x) - z + 2, y + 8 - up, z - 1, up);
              papBig("papwheel", Floor(s.t * 26) % 4, x, y + 8 - up, k * Max(0.2, on * end), false); for (int i = 0; i < 4; i++) { double u = (s.t * 1.7 + i / 4.0) % 1, a = i * 1.9 + Floor(s.t * 1.7 + i / 4.0) * 2.3, r = (14 + 46 * u) * k; l.globalAlpha = (1 - u) * 0.7 * end; l.fillStyle = "#ffffff"; for (int j = 0; j < 5; j++) l.fillRect(Round(x + Cos(a + j * 0.11) * r), Round(y - 6 + Sin(a + j * 0.11) * r * 0.8), 2, 2); } l.globalAlpha = 1;
            }
            foreach (var B in P.B) { double x = X(B.x), y = Y(B.y), sink = Max(0, B.t - PAP.Boat.life + 0.16) * 30; spr("papboat", B.c, x, y - 2 + Round(Sin(s.t * 10 + B.c * 2) * 1.5 + sink), Cos(B.a) < 0, false); }
            foreach (var F in P.F) {
              double x = X(F.x), y = Y(F.y), k = T(F.big) ? 2 : 1; if (F.k == 1) continue;
              if (F.k == 0) { double ux = Cos(F.a), uy = Sin(F.a); for (int i = 1; i < 6; i++) { l.globalAlpha = 0.75 - i * 0.12; l.fillStyle = "#ffffff"; l.fillRect(Round(x - ux * (12 + i * 7) * k) - 1, Round(y - 8 - uy * (12 + i * 7) * k) - 1, 3 * k - (k > 1 ? 2 : 0), 2 * k - (k > 1 ? 1 : 0)); } l.globalAlpha = 1; papBig("papplane", papHead(F.a, 16), x, y - 8, k, false); }
              else { double a = F.a + F.side * Min(1, F.t / PAP.Crane.life) * PAP.Crane.turns * PI * 2; papBig("papcrane", Floor(F.t * 11) % 4, x, y - 10 + Round(Sin(F.t * 17) * 2), k * Min(1, 0.4 + F.t * 4), -Sin(a) * F.side < 0); }
            }
            foreach (var D in P.D) { double x = X(D.x), y = Y(D.y) - 8; l.fillStyle = "#ffffff"; for (int i = 1; i < 4; i++) { l.globalAlpha = 0.6 - i * 0.14; l.fillRect(Round(x - Cos(D.a) * (5 + i * 5)), Round(y - Sin(D.a) * (5 + i * 5)), 2, 2); } l.globalAlpha = 1; spr("papbird", papHead(D.a, 8), x, y, false, false, T(D.to) ? 1 : Max(0.2, 1 - D.t / PAP.Dove.idle)); }
            if (P.st != "fold" || h.fly != null || h.hp <= 0) continue;
            {
              double q = Min(1, P.t / PAP.fold), x = X(h.x), y = Y(h.y) - 46 - Round(Sin(s.t * 7) * 1.5), k = (T(P.big) ? 1.5 : 1) * Min(1, 0.35 + P.t * 7), pop = Max(0, 1 - Abs(q * 3 - Round(q * 3)) * 6) * 0.12; int f = papForm(P);
              if (T(P.big)) { glow(x, y, 34, "rgba(255,224,120,A)", 0.55 + 0.2 * Sin(s.t * 12)); l.fillStyle = "#ffe070"; for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2 + s.t * 2; l.fillRect(Round(x + Cos(a) * 27) - 1, Round(y + Sin(a) * 22) - 1, 2 + i % 2, 2 + i % 2); } }
              papBig("papsheet", q < 1 / 3.0 ? 0 : q < 2 / 3.0 ? 1 : 2 + f, x, y, k * (1 + pop), false);
              for (int i = 0; i < 3; i++) spr("papmark", i + (((int)P.set >> i & 1) != 0 ? 3 : 0), x - 15 + i * 15, y + 21 - (i == f && Floor(s.t * 8) % 2 != 0 ? 2 : 0), false, false);
            }
          }
        }
        static void papFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "papset") {   // all three: the signs run together
            double d = q < 0.45 ? 26 * (1 - q / 0.45) : 0, yy = y - 42 - 6 * e; if (q < 0.45) for (int i = 0; i < 3; i++) { double a = i * 2.094 - 1.57 + q * 6; spr("papmark", 3 + i, x + Cos(a) * d, yy + Sin(a) * d, false, false); }
            else { double u = (q - 0.45) / 0.55; l.fillStyle = "#ffe070"; l.globalAlpha = 1 - u; for (int i = 0; i < 16; i++) { double a = i / 16.0 * PI * 2, r = 8 + 26 * u; l.fillRect(Round(x + Cos(a) * r) - 1, Round(yy + Sin(a) * r) - 1, 3, 3); } l.globalAlpha = Min(1, (1 - u) * 2); papBig("papsheet", 0, x, yy, 0.5 + 0.9 * Min(1, u * 2), false); }
          } else {   // soaked: rings on the water, scraps of paper
            double R = f.r * PPU; l.globalAlpha = (1 - q) * 0.5; l.fillStyle = "#2a6ab4"; l.beginPath(); l.ellipse(x, y + 4, R * e, R * e * 0.8, 0, 0, PI * 2); l.fill(); for (int i = 0; i < 2; i++) { double r = R * Max(0.05, e - (i == 0 ? 0 : 0.3)); l.globalAlpha = 1 - q; l.strokeStyle = i == 0 ? "#e4f8ff" : "#7cc8f0"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.8, 0, 0, PI * 2); l.stroke(); } l.lineWidth = 1;
            var C = PAP_SCRAP[(int)f.k]; for (int i = 0; i < 12; i++) { double a = hash(i, f.k) * 6.283, d = R * (0.3 + 0.8 * hash(i, 3)) * e, up = Sin(q * PI) * 22 * hash(i, 5); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = i % 3 == 2 ? "#c8f0ff" : C[i % 2]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - up), 2 + i % 2, 2); }
          }
          l.globalAlpha = 1;
        }
        static void papLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light) {
          foreach (var wp in s.weapons) { var P = wp.pap; if (P == null) continue; if (P.st == "fold") light(X(s.hero.x), Y(s.hero.y) - 30, 44, 0.45); foreach (var F in P.F) light(X(F.x), Y(F.y) - 8, (F.k == 1 ? 62 : 44) * (T(F.big) ? 1.6 : 1), 0.6); foreach (var B in P.B) light(X(B.x), Y(B.y), 46, 0.6); foreach (var D in P.D) light(X(D.x), Y(D.y) - 8, 22, 0.5); }
        }
    }
}
