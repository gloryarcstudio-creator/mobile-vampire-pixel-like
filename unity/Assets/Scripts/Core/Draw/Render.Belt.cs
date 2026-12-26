// render.js: испытание «Дырявый пояс» (C305): the fallen weapon, its mark, the gapers and the swing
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
        // Испытание «Дырявый пояс»: the weapon that fell, drawn by its own icon. `beltPic`: the icon at a tilt, a pale line round
        // it if `line`; `beltGround`: the mark under it: a dent, clods, a ring at arm's reach that runs out with the time left,
        // ripples out to where it draws the foes from; `drawBelt`: it stands in the ground, quivering at first, a glint on it,
        // a pillar of light over it; `beltOver` (over the crowd): the weapon loose at his hip, in the air, or its outline
        // through those who hide it, and question marks over the gapers
        static readonly string[] BELT_ASK = { "111", "..1", ".11", "...", ".1." };
        static void beltPic(string id, double x, double y, double rot, double k, double al, bool line)
        {
          var sp = SP[WEAPONS[id].icon][0]; var edge = line ? outlined(sp.n, false) : null;
          l.save(); l.globalAlpha = al; l.translate(Round(x), Round(y)); if (rot != 0) l.rotate(rot); if (k != 1) l.scale(k, k);
          if (edge != null) l.drawImage(edge, -Round(sp.w / 2) - 1, -Round(sp.h / 2) - 1);
          l.drawImage(sp.n, -Round(sp.w / 2), -Round(sp.h / 2)); l.restore(); l.globalAlpha = 1;
        }
        static void beltGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var b = s.belt; var C = CONFIG.belt; double x = Round(X(b.x)), y = Round(Y(b.y)) + 9;
          if (b.st == "fall") {   // its shadow runs ahead to where it will stick
            double k = b.t / C.fall, sx = X(b.x0 + (b.x - b.x0) * k), sy = Y(b.y0 + (b.y - b.y0) * k) + 10;
            l.globalAlpha = 0.45; pxEllipse(l, Round(sx), Round(sy), 4 + Round(3 * k), 2, "#120a1c");
            l.globalAlpha = 0.5 * k; l.fillStyle = "#ffd54a"; for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + s.t * 3; l.fillRect(Round(x + Cos(a) * 12), Round(y + Sin(a) * 7), 2, 1); }
            l.globalAlpha = 1; return;
          }
          if (b.st != "lie") return;
          double wait = s.weapons.Count > 0 ? C.wait : C.alone, left = Max(0, 1 - b.t / wait), R = Round(C.reach * PPU), sq = 0.62, n = 40; bool late = b.t > wait - 4 && Floor(s.t * 6) % 2 == 0;
          for (int j = 0; j < 2; j++) {   // ripples: the crowd hears of it
            double q = ((s.t * 0.45 + j * 0.5) % 1), r = R + (C.lure * PPU - R) * q, m = Round(22 + 26 * q);
            if (b.t < C.gape) break;
            l.fillStyle = "#ffc890"; l.globalAlpha = 0.4 * (1 - q) * Min(1, q * 6);
            for (int i = 0; i < m; i++) { double a = i / m * PI * 2 + j * 0.06; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * sq), 2, 1); }
          }
          l.globalAlpha = 0.28; pxEllipse(l, x, y, R - 2, Round((R - 2) * sq), "#5a3410");
          for (int i = 0; i < n; i++) {   // the ring at arm's reach: gold for the time left
            bool on = i < n * left; double a = -PI / 2 + i / n * PI * 2, px = Round(x + Cos(a) * R), py = Round(y + Sin(a) * R * sq);
            l.globalAlpha = on ? 0.95 : 0.35; l.fillStyle = "#120a1c"; l.fillRect(px - 1, py, 5, 3); l.fillStyle = on ? (late ? "#ff7a4a" : "#ffd54a") : "#8a6a4a"; l.fillRect(px, py, 3, 1);
          }
          l.globalAlpha = 0.8; pxEllipse(l, x, y, 8, 3, "#1c1008"); l.globalAlpha = 1;
          for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + 0.4; l.fillStyle = i % 2 != 0 ? "#7a5230" : "#4e3018"; l.fillRect(Round(x + Cos(a) * 9) - 1, Round(y + Sin(a) * 4), 3, 2); }
        }
        static void drawBelt(Game s, Belt b, Func<double, double> X, Func<double, double> Y)
        {
          double x = Round(X(b.x)), y = Round(Y(b.y)), q = Max(0, 1 - b.t / 0.45), sh = q > 0 ? Sin(b.t * 60) * 0.3 * q : 0, beam = 0.16 + 0.07 * Sin(s.t * 4);
          l.globalCompositeOperation = "lighter";
          foreach (var (w, h, a) in new[] { (10.0, 34.0, 0.5), (6.0, 46.0, 0.8), (2.0, 58.0, 1.0) }) for (int i = 0; i < h; i += 2) { l.fillStyle = "rgba(255,214,120," + (beam * a * (1 - i / h)).toFixed(3) + ")"; l.fillRect(x - w / 2, y + 6 - i, w, 2); }
          l.globalCompositeOperation = "source-over";
          beltPic(b.w.id, x, y - 1, sh, 1, 1, true);
          l.fillStyle = "#3a2210"; l.fillRect(x - 6, y + 7, 12, 3); l.fillStyle = "#6a4424"; l.fillRect(x - 5, y + 7, 4, 1); l.fillRect(x + 1, y + 8, 4, 1);   // the earth it stands in
          double g = (s.t * 0.8) % 1;   // the glint slides up it
          if (g < 0.4) { double gx = x - 5 + Round(g / 0.4 * 9), gy = y + 5 - Round(g / 0.4 * 10), z = g > 0.12 && g < 0.28 ? 3 : 1; l.fillStyle = "#ffffff"; l.fillRect(gx - z, gy, z * 2 + 1, 1); l.fillRect(gx, gy - z, 1, z * 2 + 1); }
        }
        static void beltOver(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var b = s.belt; var C = CONFIG.belt; var h = s.hero;
          if (b.st == "slip") {
            var id = s.weapons[(int)b.i].id; double q = Min(1, b.t / C.slip), side = h.facing > 0 ? -1 : 1, x = X(h.x) + side * 8, y = Y(h.y) + 1 + 5 * q;
            l.fillStyle = "#120a1c"; l.fillRect(Round(x) - side * 2 - 1, Round(y) - 10, 3, 6); l.fillStyle = "#a06a3a"; l.fillRect(Round(x) - side * 2, Round(y) - 10, 1, 5);   // the strap it hangs by
            beltPic(id, x, y, side * (0.3 + 0.7 * q) + Sin(s.t * 15) * 0.22 * (0.4 + q), 0.75 + 0.25 * q, 1, true);
            double g = b.t * 3.2 % 1;   // threads and studs jump off it
            for (int i = 0; i < 3; i++) { l.fillStyle = i != 0 ? "#ffd54a" : "#c08a54"; l.globalAlpha = 1 - g; l.fillRect(Round(x + side * (2 + i * 3) * g * 2), Round(y - 8 - 7 * g + 16 * g * g + i), 2, 1); }
            l.globalAlpha = 1; return;
          }
          if (b.st == "fall" || b.st == "home") {
            bool back = b.st == "home"; double k = Min(1, b.t / (back ? C.home : C.fall));
            for (int i = 3; i >= 0; i--) {   // three ghosts trail it
              double q = Max(0, k - i * 0.07), e = back ? q * q : q, tx = back ? h.x : b.x, ty = back ? h.y : b.y;
              double x = X(b.x0 + (tx - b.x0) * e), y = Y(b.y0 + (ty - b.y0) * e) - Sin(q * PI) * (back ? 30 : 42);
              beltPic(b.w.id, x, y, q * (back ? 12.566 : 9.425), 1, i != 0 ? 0.32 - i * 0.08 : 1, i == 0);
            }
            return;
          }
          beltPic(b.w.id, X(b.x), Y(b.y) - 1, 0, 1, 0.45, true);   // seen through those who crowd round it
          double n = 0;
          foreach (var e in s.enemies) {   // they wonder what it is
            if (n >= 7 || e.dead || e.boss || e.prop || e.sleep || e.under) continue;
            double dx = e.x - b.x, dy = e.y - b.y, d2 = dx * dx + dy * dy, near = C.stop + 12;
            if (d2 > near * near || b.t < C.gape + 0.3) continue;
            double p = s.t * 1.3 + e.id * 0.37, on = p % 1;
            n++;
            if (on > 0.62) continue;
            double x = Round(X(e.x)) - 3, y = Round(Y(e.y)) - 22 - Round(Sin(Min(1, on * 5) * 1.5708) * 4);
            l.fillStyle = "#120a1c"; l.fillRect(x - 1, y - 1, 8, 12);
            l.fillStyle = "#ffe9a0"; for (int r = 0; r < 5; r++) for (int c = 0; c < 3; c++) if (BELT_ASK[r][c] == '1') l.fillRect(x + c * 2, y + r * 2, 2, 2);
          }
        }
        // the rested weapon is quick in his hand: gold sparks circle him and rise, fewer as it wears off
        static void beltEager(Game s, Func<double, double> X, Func<double, double> Y)
        {
          double q = 0; foreach (var w in s.weapons) q = Max(q, Or(w.eagerT, 0));
          if (!(q > 0) || s.over) return;
          double x = X(s.hero.x), y = Y(s.hero.y) + 8, n = 3 + Ceil(q);
          for (int i = 0; i < n; i++) {
            double p = (s.t * 1.1 + i / n) % 1, a = i * 2.4 + s.t * 4, r = 13 - 4 * p;
            l.globalAlpha = Min(1, q) * (1 - p); l.fillStyle = i % 3 != 0 ? "#ffd54a" : "#fff6d0";
            l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.45 - 26 * p), i % 3 != 0 ? 1 : 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void beltFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          if (f.type == "beltland") {   // «Дырявый пояс»: it sticks in the ground: a ring of dust, clods thrown up
            double k = f.t / f.life, x = X(f.x), y = Y(f.y) + 9, r = 6 + 20 * Sqrt(k);
            l.globalAlpha = 0.7 * (1 - k); l.fillStyle = "#c8a878";
            for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * 0.5), i % 3 != 0 ? 2 : 3, 2); }
            l.globalAlpha = 1 - k * k; l.fillStyle = "#6a4424";
            for (int i = 0; i < 7; i++) { double a = i / 7.0 * PI * 2 + 0.5, v = 10 + i % 3 * 5; l.fillRect(Round(x + Cos(a) * v * k * 1.6), Round(y + Sin(a) * v * k * 0.7 - (20 + i % 2 * 10) * k * (1 - k) * 2), 2, 2); }
            l.globalAlpha = 1;
          } else {   // snatched up: a gold swing right round, the weapon held up over the hero
            double k = f.t / f.life, x = X(f.x), y = Y(f.y) + 4, R = CONFIG.belt.r * PPU, go = Min(1, k / 0.45), a = 1 - k, h0 = -PI / 2 + go * PI * 2, n = 120;
            l.globalCompositeOperation = "lighter";
            for (int i = 0; i < n; i++) {   // the blade's wake, brightest at its head
              double q = i / n, g = h0 - q * Min(PI * 1.7, go * PI * 2), fade = (1 - q) * a;
              if (fade < 0.04) continue;
              foreach (var (r, wd, al, c) in new[] { (R * 0.64, 9.0, 0.1, "255,170,70"), (R * 0.79, 8.0, 0.2, "255,214,120"), (R * 0.93, 4.0, 0.7, "255,246,208") }) { l.fillStyle = "rgba(" + c + "," + (al * fade).toFixed(3) + ")"; l.fillRect(Round(x + Cos(g) * r - wd / 2), Round(y + Sin(g) * r * 0.72 - wd / 2), wd, wd); }
            }
            l.globalCompositeOperation = "source-over";
            l.globalAlpha = a * 0.8; l.strokeStyle = "#ffd54a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y, R * (0.4 + 0.6 * go), R * (0.4 + 0.6 * go) * 0.72, 0, 0, PI * 2); l.stroke(); l.lineWidth = 1; l.globalAlpha = 1;
            double z = k < 0.2 ? 1 + 5 * k : 2 - Min(1, (k - 0.2) * 1.2);
            beltPic(f.id, X(s.hero.x), Y(s.hero.y) - 24 - 8 * Min(1, k * 3), 0, z, k > 0.75 ? (1 - k) * 4 : 1, true);
          }
        }
    }
}
