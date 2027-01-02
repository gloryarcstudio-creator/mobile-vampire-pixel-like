// render.js: Ухват (C373): uhvWay, uhvGround, uhvPole, uhvPips, uhvStove, uhvFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // `uhvGround`: where he would fling them, a dashed ring that turns gold on a full fork, the wave before the ram; `uhvPole`: the fork or the peel itself, from his hands to its head, under those it
        // carries; `uhvPips`: how many it holds, how many more it could; `uhvStove`: Yaga's stove; `uhvFx`: blows, the fling, a landing, a shot stopped, the breath of fire, a loaf
        static double uhvWay(double a) => ((Round(a / PI * 16) % 32) + 32) % 32;
        static void uhvGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero;
          foreach (var w in s.weapons) {
            var F = w.uhv; var ws = w.st; if (F == null || F.st != "hold" || h.fly != null) continue;
            bool full = F.n >= Max(1, ws.count); var (ax, ay) = uhvAim(s, F, ws.fling * s.stats.area); double x = X(h.x + (T(ws.oven) ? Max(-UHV.aside, Min(UHV.aside, ax)) : ax)), y = Y(h.y + ay) + 5, r = ws.r * s.stats.area * PPU * (full ? 1 + 0.05 * Sin(s.t * 26) : 1), n = 14;
            for (int i = 0; i < n; i++) {   // dashes going round
              double a = i / n * PI * 2 + s.t * (full ? 2.4 : 0.8), b = a + PI / n * 0.9;
              foreach (var (c, lw, al) in full ? new (string, double, double)[] { ("#5a2c08", 4, 0.6), ("#ffd040", 2, 1) } : new (string, double, double)[] { ("#1e1228", 3, 0.35), ("#e6ecff", 1, 0.6) }) { l.globalAlpha = al * Min(1, F.t / 0.25); l.strokeStyle = c; l.lineWidth = lw; l.beginPath(); l.ellipse(x, y, r, r * 0.62, 0, a, b); l.stroke(); }
            }
            l.globalAlpha = 1;
            if (h.moving) for (int i = 0; i < 3; i++) {   // the air thrust aside before the ram
              double q = (s.t * 3.2 + i / 3.0) % 1, wide = 12 + (Min(F.n, UHV.cols) - 1) * 7 + q * 10, d = (F.L + UHV.pad + (Ceil(F.n / UHV.cols) - 1) * UHV.deep) * PPU + 4 - q * 16, c = Cos(F.a), u = Sin(F.a), hx = X(h.x), hy = Y(h.y) - 2;
              l.globalAlpha = 0.55 * (1 - q) * Min(1, F.t / 0.2); l.strokeStyle = i % 2 != 0 ? "#ffffff" : "#ffe6b0"; l.lineWidth = 2;
              for (int m = -1; m <= 1; m += 2) { l.beginPath(); l.moveTo(hx + c * (d + 5) - u * wide * 0.45 * m, hy + u * (d + 5) + c * wide * 0.45 * m); l.lineTo(hx + c * (d - 6) - u * wide * m, hy + u * (d - 6) + c * wide * m); l.stroke(); }
            }
            l.globalAlpha = 1;
          }
        }
        static void uhvPole(Game s, Weapon w, Func<double, double> X, Func<double, double> Y) {
          var h = s.hero; var F = w.uhv; int peel = T(w.st.oven) ? 1 : 0; bool back = F.st == "rest"; double k = back ? Max(0, 1 - F.t / 0.16) : 1, a = F.a, c = Cos(a), u = Sin(a), L = (back ? 8 + (F.L + 14 - 8) * k : F.L - (peel != 0 ? 9 : 7)) * PPU, up = F.st == "hold" ? 3 : 0;
          double x0 = X(h.x) + c * 4, y0 = Y(h.y) + 2 + u * 3, x1 = X(h.x) + c * L, y1 = Y(h.y) + 1 + u * L - up;
          l.globalAlpha = back ? k : 1;
          double n = Ceil(Hypot(x1 - x0, y1 - y0));
          for (int o = 0; o < 3; o++) {
            l.fillStyle = o == 0 ? "#1a0e08" : o == 1 ? "#a06a34" : "#e8c07c";
            for (int i = 0; i <= n; i++) l.fillRect(Round(x0 + (x1 - x0) * i / n) - (o != 0 ? 0 : 1), Round(y0 + (y1 - y0) * i / n) - (o == 2 ? 1 : o != 0 ? 0 : 2), o != 0 ? 2 : 4, o == 2 ? 1 : o != 0 ? 2 : 4);
          }
          spr("uhvfork", peel * 32 + uhvWay(a), Round(x1), Round(y1), false, F.st == "hold" && F.full > 0 && Floor(s.t * 16) % 2 == 0, back ? k : 1);
          l.globalAlpha = 1;
        }
        static void uhvPips(Game s, Func<double, double> X, Func<double, double> Y) {   // over his head: a pip for each place, filled ones gold
          var h = s.hero;
          foreach (var w in s.weapons) {
            var F = w.uhv; if (F == null || F.st != "hold" || h.fly != null) continue;
            double cap = Max(1, w.st.count), n = Min(cap, 10), x = Round(X(h.x) - n * 3), y = Round(Y(h.y) - 27), left = Max(0, 1 - F.t / (w.st.hold * s.stats.dur)); bool full = F.n >= cap;
            l.fillStyle = "rgba(12,8,20,0.75)"; l.fillRect(x - 2, y - 2, n * 6 + 3, 9);
            for (int i = 0; i < n; i++) { bool on = i < F.n; l.fillStyle = on ? full && Floor(s.t * 16) % 2 != 0 ? "#ffffff" : "#ffc83a" : "#4a4460"; l.fillRect(x + i * 6, y, 5, 3); if (on) { l.fillStyle = "#fff2b0"; l.fillRect(x + i * 6, y, 5, 1); } }
            l.fillStyle = "#8fd0ff"; l.fillRect(x, y + 4, Round((n * 6 - 1) * left), 1);
          }
        }
        static void uhvStove(Game s, UhvOven O, Func<double, double> X, Func<double, double> Y) {
          double t = O.t, up = Min(1, t / 0.2), down = Max(0, (t - UHV.gone + 0.35) / 0.35), rise = down > 0 ? 1 - down * down : up < 1 ? 1 - (1 - up) * (1 - up) : 1, x = Round(X(O.x)), foot = Round(Y(O.y)) + 9, gulp = O.st == 0 && T(O.n) ? Sin(t * 40) * 1.5 : 0;
          if (x < -50 || foot < -20 || x > W + 50 || foot > H + 90) return;
          double f = O.st == 0 ? 1 + Floor(t * 14) % 3 : O.st == 1 ? 4 + Floor(t * 16) % 2 : t < UHV.blow + 0.3 ? 6 + Floor(t * 18) % 2 : 8, sw = O.st == 1 ? 1 + 0.05 * Sin((t - UHV.shut) * 38) + (t - UHV.shut) * 0.12 : O.st == 2 ? 1 - 0.1 * Max(0, 1 - (t - UHV.blow) / 0.2) : 1; var im = SP["uhvoven"][(int)f];
          pxEllipse(l, x, foot - 1, Round(33 * rise), 9, "rgba(12,6,20,0.45)");
          double hh = Round(im.h * rise), ww = Round(im.w * sw), sy = Round(gulp);
          if (hh > 2) l.drawImage(im.n, 0, 0, im.w, hh, x - Floor(ww / 2), foot - hh + sy, ww, hh);
          if (rise < 1) for (int i = 0; i < 9; i++) { double q = hash(i, O.id % 89), d = (i - 4) * 8 + (q - 0.5) * 6; l.fillStyle = i % 2 != 0 ? "#6a5a50" : "#a8968a"; l.globalAlpha = 0.8; double z = 2 + Floor(q * 3); l.fillRect(Round(x + d), Round(foot - 2 - q * 7 * (1 - rise)), z, z); }   // earth it breaks through
          l.globalAlpha = 1;
          if (down <= 0) for (int i = 0; i < 5; i++) {   // smoke from the flue
            double q = (t * 1.1 + i / 5.0) % 1; if (q > t * 3) continue;
            l.globalAlpha = 0.5 * (1 - q); l.fillStyle = O.st == 2 ? "#e8dcd0" : "#8a8090"; double z = 3 + Round(q * 5); l.fillRect(Round(x + 13 + Sin(q * 5 + i) * 4 - z / 2), Round(foot - 74 - q * 26), z, z);
          }
          l.globalAlpha = 1;
          if (O.st < 2) { l.globalCompositeOperation = "lighter"; glow(x, foot - 18, 40, "rgba(255,130,40,A)", (0.3 + 0.1 * Sin(s.t * 21)) * rise * (T(O.st) ? 0.7 : 1)); l.globalCompositeOperation = "source-over"; }
        }
        static void uhvFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y) - 3;
          if (f.type == "uhvhit") {   // a dull knock: a short star the way he goes, splinters
            double r = 4 + 9 * e;
            l.globalAlpha = 1 - k; l.strokeStyle = "#ffffff"; l.lineWidth = 2;
            for (int m = -1; m <= 1; m++) { double a = f.a + m * 0.9, q = m != 0 ? 0.7 : 1; l.beginPath(); l.moveTo(x + Cos(a) * r * 0.4, y + Sin(a) * r * 0.4); l.lineTo(x + Cos(a) * r * q * 1.5, y + Sin(a) * r * q * 1.5); l.stroke(); }
            l.fillStyle = "#ffd890"; for (int i = 0; i < 4; i++) { double a = f.a + (hash(i, f.seed) - 0.5) * 2.4, d = 5 + 16 * e * (0.4 + 0.6 * hash(i, f.seed + 5)); l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - Sin(k * PI) * 4), 2, 2); }
          } else if (f.type == "uhvfling") {   // the heave
            foreach (var (col, lw) in f.full ? new (string, double)[] { ("#ff9a2a", 6), ("#fff0a0", 3) } : new (string, double)[] { ("#8a94b8", 4), ("#ffffff", 2) }) { l.globalAlpha = (1 - k) * 0.85; l.strokeStyle = col; l.lineWidth = lw; l.beginPath(); l.arc(x, y, 26 + 22 * e, f.a - 0.8, f.a + 0.8); l.stroke(); }
          } else if (f.type == "uhvland") {   // down on their heads: a ring of dust, clods
            double r = f.r * PPU;
            foreach (var (c, lw, al) in new (string, double, double)[] { (f.full ? "#ffb03a" : "#c8b89a", 4, 0.5), (f.full ? "#fff6c0" : "#ffffff", 2, 0.9) }) { l.globalAlpha = (1 - k) * al; l.strokeStyle = c; l.lineWidth = lw; l.beginPath(); l.ellipse(x, y, r * (0.25 + 0.75 * e), r * 0.62 * (0.25 + 0.75 * e), 0, 0, PI * 2); l.stroke(); }
            for (int i = 0; i < 9; i++) { double a = i / 9.0 * PI * 2 + f.seed, d = r * (0.2 + 0.75 * e) * (0.6 + 0.4 * hash(i, f.seed)), z = i % 3 != 0 ? 2 : 3; l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#6e5a48" : "#c8b08c"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.62 - Sin(k * PI) * (6 + 8 * hash(i, 3))), z, z); }
          } else if (f.type == "uhvblock") {   // a shot goes out on the shield
            l.globalAlpha = 1 - k; l.fillStyle = "#bfe0ff"; for (int i = 0; i < 6; i++) { double a = i * 1.05, d = 3 + 12 * e; l.fillRect(Round(x + Cos(a) * d), Round(y - 3 + Sin(a) * d), 2, 2); }
            l.fillStyle = "#ffffff"; if (k < 0.4) l.fillRect(Round(x) - 3, Round(y) - 5, 6, 6);
          } else if (f.type == "uhvblow") {   // the stove breathes out: a ring of fire, tongues, embers
            double r = f.r * PPU, c0 = Y(f.y) + 2;
            l.globalCompositeOperation = "lighter"; glow(x, c0, r * 1.3, "rgba(255,120,30,A)", 0.55 * (1 - k)); l.globalCompositeOperation = "source-over";
            for (int i = 0; i < 26; i++) {
              double a = i / 26.0 * PI * 2 + hash(i, f.seed) * 0.2, d = r * (0.15 + 0.85 * e) * (0.82 + 0.18 * hash(i, f.seed + 9)), z = Max(1, Round((1 - k) * (5 + 5 * hash(i, 7))));
              double px = Round(x + Cos(a) * d), py = Round(c0 + Sin(a) * d * 0.7);
              l.globalAlpha = Min(1, (1 - k) * 1.6); l.fillStyle = "#d0400c"; l.fillRect(px - z, py - z, z * 2, z * 2); l.fillStyle = "#ff8a1e"; l.fillRect(px - z + 1, py - z - 1, z * 2 - 2, z * 2 - 2); l.fillStyle = "#ffe27a"; if (z > 2) l.fillRect(px - 1, py - z, 3, z);
            }
            for (int i = 0; i < 14; i++) { double a = hash(i, f.seed + 3) * PI * 2, d = r * e * (0.5 + 0.7 * hash(i, f.seed + 4)); l.globalAlpha = 1 - k; l.fillStyle = i % 2 != 0 ? "#ffc84a" : "#ff6a1e"; l.fillRect(Round(x + Cos(a) * d), Round(c0 + Sin(a) * d * 0.7 - 22 * e * hash(i, 5)), 2, 2); }
          } else {   // a loaf, over to him
            var h = s.hero; double q = e, px = Round(x + (X(h.x) - x) * q), py = Round(y - 8 + (Y(h.y) - 6 - y + 8) * q - Sin(q * PI) * 26);
            l.globalAlpha = Min(1, (1 - k) * 4); pxEllipse(l, px, py, 7, 5, "#5a2c0c"); pxEllipse(l, px, py - 1, 6, 4, "#c8782a"); l.fillStyle = "#f0b860"; l.fillRect(px - 4, py - 4, 7, 2); l.fillStyle = "#ffe6a8"; l.fillRect(px - 3, py - 4, 3, 1); l.fillStyle = "#8a4a18"; l.fillRect(px - 1, py - 2, 1, 3); l.fillRect(px + 2, py - 2, 1, 3);
          }
          l.globalAlpha = 1;
        }
    }
}
