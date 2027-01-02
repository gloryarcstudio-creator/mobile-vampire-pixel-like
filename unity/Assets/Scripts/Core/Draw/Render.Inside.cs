// render.js: Рубаха наизнанку (C418): seamy, rubGround, rubWorn, rubHero, rubFoe, rubAir, rubDust, rubFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public static partial class Render
    {
        // `seamy`: a picture turned inside out: light where it was dark, a checked lining, a seam along its edge (of its rows from y0 to y1, in one of three cloths; cached per image); `rubGround`: how far he will shake the dust, wider with every cuff;
        // `rubHero`: the shirt over his head, then on him, seams and tag out; `rubFoe`: a foe inside out, running back first; `rubAir`: fists over those who can't wait; `rubFx`
        static readonly Dictionary<HtmlCanvas, HtmlCanvas[]> seamCache = new Dictionary<HtmlCanvas, HtmlCanvas[]>();
        static readonly byte[][][] RUB_LINING = {
          new[] { new byte[] { 58, 90, 154 }, new byte[] { 106, 152, 216 }, new byte[] { 168, 208, 244 }, new byte[] { 228, 244, 255 } },
          new[] { new byte[] { 154, 52, 92 }, new byte[] { 224, 116, 148 }, new byte[] { 250, 182, 196 }, new byte[] { 255, 236, 236 } },
          new[] { new byte[] { 44, 112, 84 }, new byte[] { 96, 176, 116 }, new byte[] { 176, 224, 150 }, new byte[] { 240, 250, 214 } },
        };
        static readonly byte[][] RUB_SEWN = { new byte[] { 208, 40, 72 }, new byte[] { 255, 250, 240 }, new byte[] { 200, 60, 40 } };
        static readonly string[] RUB_DUST = { "#f4ecd8", "#d8c8a8", "#ffffff" }, RUB_LINT = { "#e4f4ff", "#d02848", "#a8d0f4" };
        static HtmlCanvas seamy(HtmlCanvas img, int v, double y0, double y1)
        {
          if (!seamCache.TryGetValue(img, out var m)) seamCache[img] = m = new HtmlCanvas[6]; int key = v + (y0 > 0 ? 3 : 0); if (m[key] != null) return m[key];
          int w = img.Width, h = img.Height; var c = new HtmlCanvas(w, h); var g = c.getContext("2d"); var d = g.createImageData(w, h); var q = d.data; var A = new byte[w * h]; var P = RUB_LINING[v]; var N = RUB_SEWN[v];
          int on(int x, int y) => x >= 0 && y >= 0 && x < w && y < h ? A[y * w + x] : 0;
          for (int i = 0; i < w * h; i++) A[i] = (byte)(img.px[i] >> 24 != 0 ? 1 : 0);
          for (int i = 0; i < w * h; i++) if (A[i] != 0) { int x = i % w, y = (i - x) / w; if (on(x - 1, y) == 0 || on(x + 1, y) == 0 || on(x, y - 1) == 0 || on(x, y + 1) == 0) A[i] = 2; }   // its outline
          for (int i = 0; i < w * h; i++) {
            uint p = img.px[i]; double al = p >> 24; if (al == 0) continue;
            double r = (p & 255) * 255 / al, gr = (p >> 8 & 255) * 255 / al, b = (p >> 16 & 255) * 255 / al; q[i * 4] = (byte)Round(r); q[i * 4 + 1] = (byte)Round(gr); q[i * 4 + 2] = (byte)Round(b); q[i * 4 + 3] = (byte)al;
            int x = i % w, y = (i - x) / w; if (A[i] != 1 || y < y0 || y >= y1) continue;
            int s = 3 - (int)Floor(Min(0.999, Pow((r * 0.34 + gr * 0.5 + b * 0.16) / 255, 0.7)) * 4); byte[] C;
            if (on(x - 1, y) == 2 || on(x + 1, y) == 2 || on(x, y - 1) == 2 || on(x, y + 1) == 2) { if ((x + y * 2) % 3 < 2) C = N; else C = P[System.Math.Max(1, s)]; }
            else { if (s < 1 && (x + y) % 2 != 0) s = 1; if (s > 1 && (x % 4 == 1 ? y % 4 != 1 : y % 4 == 1)) s--; C = P[s]; }
            for (int j = 0; j < 3; j++) q[i * 4 + j] = C[j];
          }
          g.putImageData(d, 0, 0); return m[key] = c;
        }
        static void rubGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.rub; var h = s.hero; var C = CONFIG.omen.inside.crack; if (k.st != "on" || h.hp <= 0) return;
          double x = X(h.x), y = Y(h.y), up = Max(0, 1 - (s.t - k.pt) * 5), r = (Min(C.most, C.r + C.per * k.n) + up * 3) * PPU, a0 = s.t * 0.4; const int n = 40; l.globalAlpha = 0.07 + 0.06 * up; l.fillStyle = "#a8d0f4"; l.beginPath(); l.ellipse(x, y, r, r, 0, 0, PI * 2); l.fill(); if (k.n < CONFIG.omen.inside.due) { l.globalAlpha = 1; for (int i = 0; i < CONFIG.omen.inside.due; i++) { l.fillStyle = "#1a2450"; l.fillRect(Round(x) - 19 + i * 8, Round(y) + 22, 6, 6); l.fillStyle = i < k.n ? "#8af0a0" : "#d02848"; l.fillRect(Round(x) - 18 + i * 8, Round(y) + 23, 4, 4); } }   // the cuffs he is due
          for (int i = 0; i < n; i++) { double a = a0 + i / (double)n * PI * 2; l.globalAlpha = 0.5 + 0.4 * up; l.fillStyle = i % 2 != 0 ? "#e4f4ff" : "#d02848"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r) - 1, 3, 2); } l.globalAlpha = 1;
        }
        static bool rubWorn(Game s) => s.rub.st == "on" && !(CONFIG.omen.inside.on - s.rub.t < 0.8 && Floor(s.t * 12) % 2 != 0);   // it blinks before it is right again
        static void rubHero(Game s, double sx, double sy, double fr) {
          var k = s.rub; var C = CONFIG.omen.inside; var h = s.hero; bool f = h.facing < 0; var sp = SP[heroSprite(s)][(int)fr]; var im = f ? sp.f : sp.n; double x = Round(sx - sp.w / 2.0), y = Round(sy - sp.h / 2.0);
          if (k.st == "turn") { double q = k.t / C.turn; l.drawImage(im, x, y); spr("rubbag", q > 0.75 ? 2 : Floor(k.t * 9) % 2, sx + Round(Sin(s.t * 46)), sy - 5 + (q > 0.75 ? 2 : 0), false, false); return; }
          bool on = rubWorn(s); if (on) spr("rubtag", Floor(s.t * 7) % 2, sx + (f ? 7 : -7), sy - 3, f, false);
          l.drawImage(on ? seamy(im, 0, Round(sp.h * 0.46), Round(sp.h * 0.8)) : im, x, y);
        }
        static void rubFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          double x = X(e.x), y = Y(e.y); if (x < -30 || y < -40 || x > W + 30 || y > H + 40) return;
          var (sp, k, under, _) = foeBody(e); bool back = e.rubX > 0; double foot = Round(y + under), t = s.t * 16 + e.id, hop = Round(Abs(Sin(t)) * 2), w = Round(sp.w * k), h = Round(sp.h * k), on = Min(1, e.rubT / 0.16), ww = Max(2, Round(w * Abs(1 - 2 * on))), px = Round(x + Sin(t) * 0.6);
          shadow(x, foot - 1, Max(8, Round(w * 0.7)));   // it turns over, then runs back first: its face is where it comes from
          var im = back ? sp.f : sp.n; l.drawImage(e.flash > 0 ? (back ? sp.wf : sp.wn) : on < 0.5 ? im : seamy(im, (int)(e.id % 3), 0, 999), 0, 0, sp.w, sp.h, px - ((int)ww >> 1), foot - h - hop, ww, h);
          if (on >= 1) spr("rubtag", Floor(s.t * 9 + e.id) % 2, px + (back ? 1 : -1) * w * 0.34, foot - hop - h * 0.62, !back, false);
          if (e.elite) spr("frogcrown", 0, x, foot - h - hop - 3);
          for (int i = 0; i < 2; i++) { double q = (s.t * 4 + i * 0.5 + e.phase * 0.1) % 1; l.globalAlpha = 0.6 * (1 - q); l.fillStyle = "#e8e0d0"; l.fillRect(Round(x - e.rubX * q * 12 + (i != 0 ? 3 : -3)), Round(foot - 1 - q * 4), 2, 2); } l.globalAlpha = 1;
        }
        static void rubAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.rub; var h = s.hero; if (k.st != "on" || h.hp <= 0) return; int n = 0;
          foreach (var e in s.enemies) {
            if (e.dead || n > 7 || e.elite || !rubFit(e)) continue; double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy); if (d > 50 || d < 18) continue; n++;
            var name = Or(e.spr, ENEMIES[e.type].sprite); double u = Sin(s.t * 13 + e.id * 1.7); spr("rubfist", 0, X(e.x) + (dx > 0 ? 3 : -3) + Round(u), Y(e.y) - SP[name][0].h * 0.5 - 5 - Round(Abs(u) * 3), dx < 0, false);
          }
        }
        static void rubDust(double x, double y, double q, int n, double R, string[] L, double sq) {   // `n` puffs of dust out to R
          double e = 1 - (1 - q) * (1 - q); for (int i = 0; i < n; i++) { double a = i * 2.399, d = R * e * (0.55 + 0.45 * hash(i, n)); int w = (int)Max(1, Round((i % 3 + 2) * (1 - q * 0.6))); l.globalAlpha = Min(1, (1 - q) * 1.6) * 0.85; l.fillStyle = L[i % L.Length]; l.fillRect(Round(x + Cos(a) * d) - (w >> 1), Round(y + Sin(a) * d * sq - 4 * q) - (w >> 1), w, w); } l.globalAlpha = 1;
        }
        static void rubFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q); bool own = f.type == "rubcuff" || f.type == "rubown" || f.type == "rubshake"; double x = X(own ? s.hero.x : f.x), y = Y(own ? s.hero.y : f.y);   // his own go where he goes
          if (f.type == "rubcuff") {   // a fist, and the dust flies out of the shirt
            double ux = Cos(f.a), uy = Sin(f.a), d = q < 0.35 ? 20 - 34 * q : 8; l.globalAlpha = q < 0.35 ? 1 : 1 - q; if (q < 0.7) spr("rubfist", q < 0.35 ? 0 : 1, x + ux * d, y + uy * d * 0.8 - 2, ux > 0, false);
            if (q > 0.3) rubDust(x - ux * 4, y - uy * 4, (q - 0.3) / 0.7, 7, 17, RUB_DUST, 0.8); double px = Round(x - 7 + f.k % 5 * 3.5), py = Round(y - 16 - 12 * e); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#0c3a20"; l.fillRect(px - 3, py - 1, 7, 3); l.fillRect(px - 1, py - 3, 3, 7); l.fillStyle = "#8af0a0"; l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5);
          } else if (f.type == "rubturn") {   // threads
            for (int i = 0; i < 8; i++) { double a = i * 0.785 + q * 3, d = 6 + 12 * e; l.globalAlpha = 1 - q; l.fillStyle = RUB_LINT[i % 3]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8) - 1, 3, i % 2 != 0 ? 1 : 2); }
          } else if (f.type == "rubbash") { l.globalAlpha = Min(1, (1 - q) * 2); spr("rubfist", 1, x, y - 4 - 3 * e, f.k % 2 > 0, false); rubDust(x, y, q, 4, 13, RUB_DUST, 0.7);
          } else if (f.type == "rubsnap") {   // right side out, with a crack
            l.globalAlpha = 1 - q; l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, 4 + 14 * e, 3 + 10 * e, 0, 0, PI * 2); l.stroke(); for (int i = 0; i < 6; i++) { double a = i * 1.047 + 0.3, d = 8 + 16 * e; l.fillStyle = RUB_LINT[i % 3]; for (int j = 0; j < 3; j++) l.fillRect(Round(x + Cos(a) * (d + j * 3)) - 1, Round(y + Sin(a) * (d + j * 3) * 0.8) - 1, 2, 2); }
          } else if (f.type == "rubown") {   // too few cuffs: the shirt gives him the rest itself
            double n = Min(4, f.k + 1), u = q * n, i = Min(n - 1, Floor(u)), v = u - i, m = i % 2 != 0 ? 1 : -1, d = 30 - 22 * Sin(Min(1, v * 1.6) * PI * 0.5); l.globalAlpha = Min(1, (1 - q) * 5); spr("rubrag", m > 0 ? (v > 0.5 ? 4 : 5) : v > 0.5 ? 0 : 7, x + m * d, y - 6 - 8 * (1 - v), false, false);
            if (v > 0.55) spr("rubfist", 1, x + m * 5, y - 4 + i * 3 % 7, m > 0, false); rubDust(x, y - 2, v, 6, 18, RUB_DUST, 0.8);
          } else if (f.type == "rubshake") {   // he whirls the shirt round himself
            double R = f.r * PPU, a = -PI / 2 + q * PI * 3.2, g = Min(1, q * 2.2), d = Max(16, R * 0.62 * g); l.globalAlpha = (1 - q) * 0.9;
            for (int p = 0; p < 2; p++) { double o = p > 0 ? 5 : 0, z = p > 0 ? 5 : 2; l.strokeStyle = p > 0 ? "#a8d0f4" : "#ffffff"; l.lineWidth = Max(1, z * (1 - q)); l.beginPath(); l.ellipse(x, y, Max(1, R * e - o), Max(1, R * e - o), 0, 0, PI * 2); l.stroke(); }
            rubDust(x, y, q, 34, R, RUB_DUST, 1); for (int i = 6; i > 0; i--) { double b = a - i * 0.16; l.globalAlpha = Max(0, (1 - q) * (0.6 - i * 0.08)); l.fillStyle = i % 2 != 0 ? "#e4f4ff" : "#a8d0f4"; for (int j = 0; j < 4; j++) l.fillRect(Round(x + Cos(b) * (d - 12 + j * 8)) - 2, Round(y + Sin(b) * (d - 12 + j * 8)) - 2, 4, 4); }
            l.globalAlpha = Min(1, (1 - q) * 4); spr("rubrag", (Round(a / (PI / 4)) % 8 + 8) % 8, x + Cos(a) * d, y + Sin(a) * d, false, false);
          }
          l.globalAlpha = 1;
        }
    }
}
