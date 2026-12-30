// render.js: Платок для жмурок (C384): zhmArm, zhmFoe, zhmGround, zhmHushed, zhmAir, zhmHandy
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
        // Платок для жмурок (zhmSystem). `zhmFoe`: he who is «it», spun round, then groping his way with his arms out, over him how many he has caught and how long the game goes on; `zhmGround`: how far they come from, and
        // where he heard the last clap; `zhmHushed`: they hold their breath; `zhmAir`: the kerchief in the air, the claps, whom he catches, the end; `zhmHandy`: the kerchief at the hero's side when he can throw it
        static readonly (double w, string c)[] ZHMSLEEVE = { (5, "#2a1420"), (3, "#e8505a") }, ZHMSOUND = { (4, "#4e0a1c"), (2, "#ffe9a0") }, ZHMGOTR = { (5, "#4e0a1c"), (3, "#ff8a7a") };
        static readonly (double r, string c)[] ZHMHEARD = { (9, "#4e0a1c"), (8, "#ffd45a"), (4, "#fff4dc") };
        static readonly (double o, double w, string c)[] ZHMWINR = { (0, 5, "#96182e"), (0, 3, "#ffc84a"), (-8, 2, "#fff4dc") };
        static readonly string[] ZHMBITS = { "#f86a54", "#fff4dc", "#ffc84a" };
        static Foe zhmHeld(Game s) => s.enemies.Find(o => !o.dead && o.lasso != null && o.lasso.ph == "zhm");
        static void zhmArm(double x0, double y0, double x1, double y1) {   // a sleeve, dark round it
          double n = Max(2, Round(Hypot(x1 - x0, y1 - y0) / 2));
          foreach (var (w, c) in ZHMSLEEVE) { l.fillStyle = c; for (int i = 0; i <= n; i++) l.fillRect(Round(x0 + (x1 - x0) * i / n - w / 2), Round(y0 + (y1 - y0) * i / n - w / 2), w, w); }
        }
        static void zhmFoe(Game s, Foe e, Func<double, double> X, Func<double, double> Y) {
          var K = CONFIG.hero.zhmur; var P = s.zhm; double x = Round(X(e.x)), y = Round(Y(e.y)); var name = Or(e.spr, ENEMIES[e.type].sprite); var sp0 = SP[name][0]; var (ox, hy) = soloHead(name); double z = sp0.w < 24 ? 1.35 : sp0.w < 30 ? 1.15 : 1, w0 = Round(sp0.w * z), h0 = Round(sp0.h * z), lv = Max(1, s.stats.zhmur) - 1;
          if (P == null || x < -50 || y < -50 || x > W + 50 || y > H + 50) return;
          bool spin = P.st == "spin", go = P.st == "go"; double c = Cos(P.a), q = Sin(P.a), turn = Floor(P.t * 14) % 4; bool flip = spin ? turn > 1 : go ? c < 0 : s.hero.x < e.x; double dir = flip ? -1 : 1; bool walk = go && Abs(P.v) > 6;
          double bob = walk ? Round(Abs(Sin(P.t * 11)) * 2) : 0, lean = spin ? turn % 2 : walk ? Round(Sin(P.t * 5.5)) : 0; bool back = go && q < -0.35; double foot = y + Round(sp0.h / 2.0) - bob, top = foot - h0, ey = top + Round((hy + 4) * z) + 1, R = (e.r + K.arm + K.armPer * lv) * PPU * 0.82, hug = Max(0, P.hug / 0.16);
          shadow(x, y + sp0.h / 2.0 - 1, w0 * 0.8);
          void arms() { if (go) for (int i = -1; i < 2; i += 2) {
            double g = P.a + i * (0.62 - 0.5 * hug) + Sin(P.t * 7 + i) * 0.16 * (1 - hug), u = R * (1 - 0.35 * hug) * (0.94 + 0.06 * Sin(P.t * 9 + i * 2)), hx = Round(x + Cos(g) * u), hh = Round(y - bob + Sin(g) * u * 0.72);
            zhmArm(x + Cos(g) * 5, y - bob + 1 + Sin(g) * 3, hx, hh); spr("zhmhand", hug > 0.3 ? 2 : Floor(P.t * 6 + i) % 4 == 0 ? 1 : 0, hx + dir * 2, hh, Cos(g) < 0);
          } }
          if (back) arms();
          var list = SP[name]; var sp = list[walk || spin ? (int)(Floor(P.t * 9) % Min(2, list.Count)) : 0]; l.drawImage(flip ? sp.f : sp.n, 0, 0, sp.w, sp.h, Round(x + lean - w0 / 2), foot - h0, w0, h0);
          if (P.st != "fly") spr("zhmband", (w0 < 19 ? 0 : w0 < 28 ? 4 : 8) + Floor(P.t * 9) % 4, x + lean + dir * (Round(ox * z) - 5), ey, flip);
          if (!back) arms();
          if (spin) for (int i = 0; i < 3; i++) { double a = P.t * 11 + i * 2.09, u = Round(x + Cos(a) * 15), v = Round(top - 3 + Sin(a) * 5); l.fillStyle = "#4e0a1c"; l.fillRect(u - 2, v - 1, 5, 3); l.fillRect(u - 1, v - 2, 3, 5); l.fillStyle = i != 0 ? "#ffd45a" : "#ffffff"; l.fillRect(u - 1, v, 3, 1); l.fillRect(u, v - 1, 1, 3); }
          if (go) {   // caught so far, and the time left
            double n = K.win, w = n * 5, x0 = Round(x - w / 2), by = top - 15, k = Max(0, 1 - P.t / (K.time + K.timePer * lv)); bool full = P.n >= n;
            l.fillStyle = "#2a0c18"; l.fillRect(x0 - 2, by - 2, w + 3, 10);
            for (int i = 0; i < n; i++) { bool on = i < P.n; l.fillStyle = full ? (Floor(s.t * 8 + i) % 2 != 0 ? "#fff6c8" : "#ffc84a") : on ? "#ff8a5c" : "#5c2a38"; l.fillRect(x0 + i * 5, by, 4, 3); if (on && !full) { l.fillStyle = "#ffd8b0"; l.fillRect(x0 + i * 5, by, 2, 1); } }
            l.fillStyle = k < 0.25 && Floor(s.t * 10) % 2 != 0 ? "#ff5a4a" : "#ffe9c0"; l.fillRect(x0, by + 5, Max(1, Round((w - 1) * k)), 2);
          }
        }
        static void zhmGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.zhm; var K = CONFIG.hero.zhmur; var e = zhmHeld(s); if (e == null || P.st == "fly") return;
          double lv = Max(1, s.stats.zhmur) - 1, x = X(e.x), y = Y(e.y) + 6, up = P.st == "spin" ? P.t / K.spin : 1, R = (K.call + K.callPer * lv) * PPU * up, n = 44;
          for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + s.t * 0.12, u = Round(x + Cos(a) * R), v = Round(y + Sin(a) * R); l.globalAlpha = 0.5; l.fillStyle = "#4e0a1c"; l.fillRect(u - 1, v - 1, 5, 4); l.fillStyle = i % 2 != 0 ? "#ff8a7a" : "#fff4dc"; l.fillRect(u, v, 3, 2); }
          if (P.st == "go") {   // to where he heard it
            double cx = X(P.cx), cy = Y(P.cy) + 7, d = Hypot(cx - x, cy - y), m = Floor(d / 11), o = (s.t * 2.4) % 1;
            for (int i = 1; i < m; i++) { double k = (i + o - 1) / m; if (k < 0.12) continue; double u = Round(x + (cx - x) * k), v = Round(y + (cy - y) * k); l.globalAlpha = 0.75; l.fillStyle = "#4e0a1c"; l.fillRect(u - 1, v - 1, 4, 4); l.fillStyle = "#ffd45a"; l.fillRect(u, v, 2, 2); }
            foreach (var (r, c) in ZHMHEARD) { l.globalAlpha = 0.8; l.strokeStyle = c; l.lineWidth = r == 9 ? 4 : 2; l.beginPath(); l.ellipse(cx, cy, r, r * 0.66, 0, 0, PI * 2); l.stroke(); }
          }
          l.globalAlpha = 1;
        }
        static void zhmHushed(Game s, Func<double, double> X, Func<double, double> Y) {
          foreach (var e in s.enemies) {
            if (e.dead || T(e.under) || !(e.zhmH > s.t)) continue;
            double x = Round(X(e.x)), y = Round(Y(e.y - e.r) - 11); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
            if (e.zhmR > s.t) {   // on the run there
              double v = Sin(s.t * 16 + e.phase); l.fillStyle = "#f0e2c0"; l.globalAlpha = 0.7; l.fillRect(x - 3, Round(Y(e.y) + 9), 3, 2); l.fillRect(x + 2 + Round(v), Round(Y(e.y) + 8), 2, 2); l.globalAlpha = 1;
            } else if (e.id % 3 == 0) {   // «тсс…»
              double n = 1 + Floor(s.t * 3 + e.phase) % 3; l.fillStyle = "#2a1420"; l.fillRect(x - 6, y - 2, 13, 6); l.fillRect(x - 5, y - 3, 11, 8); l.fillRect(x - 1, y + 5, 3, 2); l.fillStyle = "#ffffff"; l.fillRect(x - 5, y - 1, 11, 4); l.fillRect(x - 4, y - 2, 9, 6);
              l.fillStyle = "#96182e"; for (int i = 0; i < n; i++) l.fillRect(x - 4 + i * 4, y, 2, 2);
            }
          }
        }
        static void zhmAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var P = s.zhm; var K = CONFIG.hero.zhmur; var o = P != null ? zhmHeld(s) : null;
          if (o != null && P.st == "fly") {
            (double, double) at(double m) => (X(P.x0 + (o.x - P.x0) * m), Y(P.y0 + (o.y - o.r - P.y0) * m) - Sin(m * PI) * 26); double k = Min(1, P.t / K.air); var (x, y) = at(k);
            for (int i = 1; i < 7; i++) { double u = k - i * 0.05; if (u < 0) break; var (a, b) = at(u); l.globalAlpha = 0.8 - i * 0.11; l.fillStyle = i % 2 != 0 ? "#ffd45a" : "#f86a54"; l.fillRect(Round(a), Round(b), 3, 3); } l.globalAlpha = 1;
            spr("zhmrag", (int)Floor(P.t * 20) & 7, Round(x), Round(y));
          }
          foreach (var f in s.fx) {
            double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
            if (f.type == "zhmclap") {   // «Хлоп!»: two palms, rays, and the sound on its way to him
              if (q < 0.45) { double g = q < 0.12 ? 0 : 3, hx = Round(x + s.hero.facing * 11), hy = Round(y - 3); spr("zhmhand", 0, hx - 4 - g, hy, false); spr("zhmhand", 0, hx + 4 + g, hy, true); for (int i = 0; i < 5; i++) { double b = -PI / 2 + (i - 2) * 0.55, d = 9 + q * 22; l.fillStyle = "#4e0a1c"; l.fillRect(Round(hx + Cos(b) * d) - 2, Round(hy + Sin(b) * d) - 2, 4, 4); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffd45a"; l.fillRect(Round(hx + Cos(b) * d) - 1, Round(hy + Sin(b) * d) - 1, 2, 2); } }
              double x1 = X(f.x1), y1 = Y(f.y1), a = Atan2(y1 - y, x1 - x), L = Hypot(x1 - x, y1 - y);
              for (int i = 0; i < 3; i++) { double d = 14 + (L - 22) * Min(1, q * 1.25) - i * 7; if (d < 12 || d > L) continue; l.globalAlpha = (1 - q) * (1 - i * 0.25); foreach (var (w, c) in ZHMSOUND) { l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.arc(x + Cos(a) * (d - 9), y + Sin(a) * (d - 9), 9, a - 0.75, a + 0.75); l.stroke(); } }
              l.globalAlpha = 1;
            } else if (f.type == "zhmcatch") {   // «Поймал!»
              double r = (f.n > 1 ? 24 : f.n > 0 ? 18 : 12) * (0.4 + 0.6 * e); int n = f.n > 0 ? 10 : 7;
              l.globalCompositeOperation = "lighter"; glow(x, y, r * 1.6, "rgba(255,150,110,A)", 0.7 * (1 - q)); l.globalCompositeOperation = "source-over";
              if (q < 0.5) for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + f.k, z = r * (1 - q * 1.4); for (double d = 3; d < z; d += 2) { l.fillStyle = d < z * 0.5 ? "#ffffff" : "#ff9a6a"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d), 2, 2); } }
              l.globalAlpha = 1 - q; for (int i = 0; i < 5; i++) { double a = f.k * 1.3 + i * 1.257, d = r * 1.5 * e; l.fillStyle = "#4e0a1c"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d + q * q * 10) - 1, 5, 5); l.fillStyle = i % 2 != 0 ? "#fff4dc" : "#f86a54"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d + q * q * 10), 3, 3); }
              l.globalAlpha = 1;
            } else if (f.type == "zhmshot") shotBits(f, X, Y);
            else if (f.type == "zhmgot") {   // he has caught the hero
              foreach (var (w, c) in ZHMGOTR) { double r = 10 + 22 * e; l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y + 3, r, r * 0.76, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = Min(1, (1 - q) * 2); double by = Round(y - 24 - 8 * e); l.fillStyle = "#2a0c18"; l.fillRect(Round(x) - 3, by - 2, 7, 15); l.fillStyle = "#ffd45a"; l.fillRect(Round(x) - 1, by, 3, 7); l.fillRect(Round(x) - 1, by + 9, 3, 2); l.globalAlpha = 1;
            } else if (f.type == "zhmend") {   // the kerchief flies home; a game won
              var h = s.hero; double k = q * q * (3 - 2 * q), u = x + (X(h.x) - x) * k, v = y + (Y(h.y) - 6 - y) * k - Sin(k * PI) * 22, hx = X(h.x), hy = Y(h.y); bool gold = f.w > 0;
              if (gold) {
                l.globalCompositeOperation = "lighter"; glow(hx, hy, 58, "rgba(255,206,120,A)", 0.8 * (1 - q)); l.globalCompositeOperation = "source-over";
                foreach (var (m, w, c) in ZHMWINR) { double r = 52 * e + m; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(hx, hy + 4, r, r * 0.76, 0, 0, PI * 2); l.stroke(); } }
                for (int i = 0; i < 18; i++) { double a = i * 2.39996, d = 54 * e * (0.4 + 0.6 * hash(i, 5)), z = Sin(Min(1, q * 1.1) * PI) * (12 + 20 * hash(i, 8)), cx = Round(hx + Cos(a) * d), cy = Round(hy + Sin(a) * d * 0.76 - z); l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = "#4e0a1c"; l.fillRect(cx - 1, cy - 1, 5, 4 + i % 2); l.fillStyle = ZHMBITS[i % 3]; l.fillRect(cx, cy, 3, 2 + i % 2); }
                l.globalAlpha = 1;
              }
              spr("zhmrag", (int)Floor(q * 18) & 7, Round(u), Round(v), false, false, Min(1, (1 - q) * 4));
            }
          }
        }
        static void zhmHandy(Game s, double sx, double sy) {
          if (s.zhm != null || s.zhmT > 0) return;
          double dir = s.hero.facing < 0 ? -1 : 1, x = Round(sx - dir * 11), y = Round(sy + 1 + Sin(s.t * 3) * 1.5);
          l.globalCompositeOperation = "lighter"; glow(x, y, 13, "rgba(255,130,100,A)", 0.4 + 0.12 * Sin(s.t * 6)); l.globalCompositeOperation = "source-over"; spr("zhmband", (int)Floor(s.t * 6) & 3, x, y, dir < 0);
        }
    }
}
