// render.js: Посуда к счастью (C336): chinaFoe, chinaAura, chinaGround, chinaFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Посуда к счастью. `chinaFoe`: one with a stack on its head, each piece dropping in by itself, all of it swaying more and more toward the end (`chinaStack`,
        // over the crowd: `chinaAir`); `chinaAura`: the hero's luck, clovers going round him; `chinaGround`: how far the ring would run, shards that lie there yet; `chinaFx`: one smashed, a whole set
        static readonly double[] DISH_H = { 3, 3, 5, 5, 10, 12, 10, 2 };   // how high each piece stands: sprites.js
        static readonly int[][] DISH_SET = { new[] { 0, 1, 0, 1, 0, 3 }, new[] { 2, 2, 2, 5 }, new[] { 7, 3, 7, 3, 7, 3 }, new[] { 0, 0, 1, 4 }, new[] { 6, 0, 7, 3 }, new[] { 1, 2, 7, 5 } };
        static readonly int[] DISH_ELITE = { 6, 1, 0, 4, 7, 3 };
        static void chinaFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          double x = X(e.x), y = Y(e.y); var C = CONFIG.omen.china;
          if (x < -30 || y < -50 || x > W + 30 || y > H + 60) return;
          var (_, k, under, name) = foeBody(e); var list = SP[name]; var sp = list[e.chinaA >= C.fall ? (int)(Floor(s.t * 5 + e.phase) % list.Count) : 0];
          double foot = Round(y + under), w = Round(sp.w * k), h = Round(sp.h * k); bool fl = s.hero.x < e.x, wt = e.flash > 0;
          shadow(x, foot - 1, Max(8, Round(sp.w * k * 0.7)));
          l.drawImage(fl ? (wt ? sp.wf : sp.f) : wt ? sp.wn : sp.n, 0, 0, sp.w, sp.h, Round(x - w / 2), foot - h, w, h);
        }
        static void chinaAir(Game s, Func<double, double> X, Func<double, double> Y) {   // the stacks themselves, over the whole crowd: they are what he is to look for
          foreach (var e in s.enemies) if (e.chinaT > 0 && !e.dead) chinaStack(s, e, X(e.x), Y(e.y));
        }
        static void chinaStack(Game s, Foe e, double x, double y) {
          if (x < -30 || y < -50 || x > W + 30 || y > H + 60) return;
          var C = CONFIG.omen.china; var (sp, k, under, name) = foeBody(e); var (ox, hy) = soloHead(name); bool on = e.chinaA >= C.fall, wt = e.flash > 0;
          double foot = Round(y + under), dir = s.hero.x < e.x ? -1 : 1, h = Round(sp.h * k), late = Max(0, 1 - e.chinaT / 2);
          var D = e.elite ? DISH_ELITE : DISH_SET[(int)e.chinaV]; double hx = x + dir * ox * k, sway = Sin(s.t * (3.2 + late * 5) + e.phase) * (0.5 + 1.3 * late);
          double b = foot - h + hy * k + 1;
          for (int i = 0; i < D.Length; i++) {   // from the lowest up
            int d = D[i]; double q = Min(1, (e.chinaA - i * 0.075) / 0.2);
            if (q <= 0) continue;
            double jog = on ? 0 : Round(Max(0, 1 - Abs(e.chinaA - i * 0.075 - 0.24) / 0.05));   // it gives a little as the next one lands
            spr("dish", d, Round(hx + sway * (i + 0.6) * 0.8 + (on ? Sin(s.t * 9 + i * 1.7) * 0.35 : 0)), Round(b - DISH_H[d] / 2 - (1 - q) * (1 - q) * 46 + jog), i % 2 == 1, wt);
            b -= DISH_H[d];
          }
          if (e.elite) spr("frogcrown", 0, hx + sway * D.Length * 0.8, b - 3);
          if (late > 0.2) for (int i = 0; i < 2; i++) { double q = (s.t * 1.6 + i / 2.0) % 1; l.globalAlpha = 1 - q; l.fillStyle = "#9fe0ff"; l.fillRect(Round(hx + (i != 0 ? 1 : -1) * (6 + q * 5)), Round(foot - h + hy * k + 3 - Sin(q * 3) * 5), 1, 2); l.globalAlpha = 1; }   // it is in a sweat
        }
        static void chinaAura(Game s, double sx, double sy) {
          var C = CONFIG.omen.china; double k = Min(1, s.chinaGlow / 1.2), n = Max(1, Ceil(s.chinaLuck / C.cap * 5));
          if (s.chinaGlow < 1.5 && Floor(s.t * 8) % 2 != 0) return;
          l.globalCompositeOperation = "lighter"; glow(sx, sy + 4, 15, "rgba(120,255,140,A)", (0.18 + 0.05 * Sin(s.t * 5)) * k); l.globalCompositeOperation = "source-over";
          for (int i = 0; i < n; i++) { double a = s.t * 2.6 + i / n * PI * 2; spr("clover", Floor(s.t * 4 + i) % 2, sx + Cos(a) * 15, sy + 5 + Sin(a) * 7 - 2 * Sin(s.t * 4 + i), Cos(a) < 0); }
        }
        static void chinaGround(Game s, Func<double, double> X, Func<double, double> Y) {
          double R = CONFIG.omen.china.ring;   // how far the ring would run: dots from one to the next, a ring under each
          if (s.china != null && !s.over) {
            var L = s.enemies.FindAll(e => e.chinaT > 0 && !e.dead && e.chinaA >= CONFIG.omen.china.fall);
            for (int i = 0; i < L.Count; i++) {
              var e = L[i]; double x = X(e.x), y = Y(e.y) + e.r * PPU * 0.7, a = 0.75 + 0.25 * Sin(s.t * 6 + i);
              l.globalAlpha = a; l.strokeStyle = "#cfe6ff"; l.lineWidth = 1.5; l.beginPath(); l.ellipse(x, y, e.r * PPU + 3, (e.r * PPU + 3) * 0.55, 0, 0, PI * 2); l.stroke();
              for (int j = i + 1; j < L.Count; j++) {
                var o = L[j]; double d = Hypot(o.x - e.x, o.y - e.y); if (d >= R) continue;
                double x1 = X(o.x), y1 = Y(o.y) + o.r * PPU * 0.7, n = Max(2, Round(d / 6));
                l.globalAlpha = 0.5; l.strokeStyle = "#8fc4ff"; l.lineWidth = 1; l.beginPath(); l.moveTo(x, y); l.lineTo(x1, y1); l.stroke();
                l.globalAlpha = 1; l.fillStyle = "#ffffff"; for (int m = 0; m < n; m++) { double q = (m + (s.t * 1.5) % 1) / n; l.fillRect(Round(x + (x1 - x) * q) - 1, Round(y + (y1 - y) * q) - 1, 2, 2); }
              }
              l.globalAlpha = 1;
            }
          }
          foreach (var f in s.fx) if (f.type == "chinabits") {
            double x = X(f.x), y = Y(f.y), al = Min(1, (f.life - f.t) / 1.2) * Min(1, Max(0, f.t - 0.35) / 0.1);
            if (al <= 0 || x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
            for (int i = 0; i < 9; i++) { double a = hash(i, f.seed) * PI * 2, d = 4 + 20 * hash(i, f.seed + 7); spr("chinabit", (i + f.seed) % 6, x + Cos(a) * d, y + 4 + Sin(a) * d * 0.65, i % 2 == 0, false, al); }
          }
        }
        static void chinaFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - k) * (1 - k);
          if (f.type == "chinawhole") {   // the whole set: clovers and gold all round
            l.globalCompositeOperation = "lighter"; glow(x, y, 26 + 40 * e, "rgba(150,255,150,A)", 0.7 * (1 - k)); l.globalCompositeOperation = "source-over";
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffe08a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 6, 12 + 46 * e, (12 + 46 * e) * 0.6, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + e, d = 10 + 40 * e; spr("clover", i % 2, x + Cos(a) * d, y - 10 * Sin(k * PI) + Sin(a) * d * 0.65, false, false, Min(1, (1 - k) * 2)); }
            return;
          }
          var C = CONFIG.omen.china; double R = f.r * PPU, foot = y + f.r0 * PPU * 0.5; bool live = f.n > 0;
          if (k < 0.25) { l.globalAlpha = 1 - k * 4; l.fillStyle = "#ffffff"; for (int i = 0; i < 8; i++) { double a = i / 8.0 * PI * 2 + 0.3, r0 = 4 + 30 * k, r1 = r0 + 7; for (double j = r0; j < r1; j += 1.5) l.fillRect(Round(x + Cos(a) * j), Round(y - 10 + Sin(a) * j * 0.8), 2, 2); } }
          l.globalAlpha = (live ? 0.9 : 0.4) * (1 - k); l.strokeStyle = "#2348b8"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, foot, R * e, R * e * C.squash, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = live ? "#ffffff" : "#9fb2dc"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, foot, R * e, R * e * C.squash, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
          for (int i = 0; i < 13; i++) {   // the shards, out and down
            double a = hash(i, 3 + f.k) * PI * 2, d = (6 + R * 0.95 * hash(i, 11)) * Min(1, k * 1.7), u = Min(1, k * 1.7), z = (1 - u) * 20 + Sin(u * PI) * (12 + 14 * hash(i, 5));
            spr("chinabit", (i + Floor(f.t * 16)) % 6, x + Cos(a) * d, foot + Sin(a) * d * C.squash - z, i % 2 == 0, false, Min(1, (1 - k) * 3));
          }
        }
    }
}
