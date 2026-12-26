// render.js: Присядем на дорожку (C345): departGround, departPole, departSeat, departBack, departLow, departFeet, departFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // Присядем на дорожку. `departGround`: the way he has come, trodden into the ground, and round his feet how many milestones stand on it; `departPole`: one
        // of them, shooting up, standing, falling over or sinking; `departSeat`: he sits on his bundle, a word unsaid over him; `departBack`: the bundle on his
        // shoulder; `departLow`: how far a foe has sat down (px), `departFeet`: its feet stuck out before it
        static readonly (double w, string c, double a)[] DEP_WAY = { (17, "#5a4028", 0.3), (13, "#d8b47c", 0.42) };
        static void departGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.depart; var C = CONFIG.omen.depart; var h = s.hero; int n = k.wx.Count;
          double al = k.st == "go" ? 1 : Min(1, s.depGlow / 1.2);
          if (al > 0 && n > 1 && (k.st == "go" || k.st == "rest")) {
            foreach (var (w, c, a) in DEP_WAY) {
              l.globalAlpha = a * al; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.moveTo(X(k.wx[0]), Y(k.wy[0]) + 11);
              for (int i = 1; i < n; i++) l.lineTo(X(k.wx[i]), Y(k.wy[i]) + 11);
              if (k.st == "go") l.lineTo(X(h.x), Y(h.y) + 11);
              l.stroke();
            }
            l.globalAlpha = 0.9 * al;
            for (int i = 1; i < n; i++) {   // two ruts, and pebbles by the way
              double x0 = X(k.wx[i - 1]), y0 = Y(k.wy[i - 1]) + 11, dx = X(k.wx[i]) - x0, dy = Y(k.wy[i]) + 11 - y0, d = Or(Hypot(dx, dy), 1);
              for (int j = 0; j < 3; j++) for (int o1 = -3; o1 <= 3; o1 += 6) { l.fillStyle = "#9a7448"; l.fillRect(Round(x0 + dx * j / 3 - dy / d * o1), Round(y0 + dy * j / 3 + dx / d * o1), 2, 1); }
              l.fillStyle = i % 2 != 0 ? "#fff0c8" : "#c8a878"; double o = i % 2 != 0 ? 8 : -8; l.fillRect(Round(x0 - dy / d * o), Round(y0 + dx / d * o), 2, 2);
            }
          }
          l.globalAlpha = 1;
          if (!(s.depGlow > 0) || h.fly != null) return;
          double x = X(h.x), y = Y(h.y) + 10, m = Round(s.depMight / C.might); bool late = s.depGlow < 1.5 && Floor(s.t * 8) % 2 == 0;
          for (int i = 0; i < C.posts; i++) {
            double a = -PI / 2 + (i + 0.08) / C.posts * PI * 2, b = a + 0.84 / C.posts * PI * 2; bool on = i < m && !late;
            l.strokeStyle = "#1c1828"; l.lineWidth = on ? 4 : 3; l.globalAlpha = on ? 0.9 : 0.4; l.beginPath(); l.ellipse(x, y, 18, 8.5, 0, a, b); l.stroke();
            l.strokeStyle = on ? (i % 2 != 0 ? "#ff7a5a" : "#ffffff") : "#8f94ac"; l.lineWidth = on ? 2 : 1; l.beginPath(); l.ellipse(x, y, 18, 8.5, 0, a, b); l.stroke();
          }
          l.globalAlpha = 1;
        }
        static void departPole(Game s, DepPost p, Func<double, double> X, Func<double, double> Y) {
          double x = Round(X(p.x)), y = Round(Y(p.y)) + 8; var C = CONFIG.omen.depart; var sz = SP["verst"][0];
          if (p.st == 1) {
            var F = SP["verstfall"][0];
            spr("verstfall", Min(2, Floor(p.t / 0.1)), x - 5 + F.w / 2.0, y - 34 + F.h / 2.0, false, null, Min(1, (C.gone - p.t) / 0.25));
            return;
          }
          double q = p.st != 0 ? Max(0, 1 - p.t / C.gone) : p.t < 0.16 ? p.t / 0.16 : 1 + 0.12 * Max(0, Sin((p.t - 0.16) * 22)) * Max(0, 1 - (p.t - 0.16) / 0.3);
          shadow(x, y, 14);
          l.save(); l.beginPath(); l.rect(x - 20, y - 70, 40, 71); l.clip();
          spr("verst", p.n - 1, x, y - sz.h / 2.0 + 1 + Round((1 - q) * sz.h), false, p.st == 0 && p.t < 0.08 ? "white" : null);
          l.restore();
          l.fillStyle = "#5a4630"; for (int i = 0; i < 5; i++) l.fillRect(x - 6 + i * 3, y - (i % 2), 2, 2);   // the earth round its foot
        }
        static void departSeat(Game s, double sx, double sy, double fr) {
          var k = s.depart; var h = s.hero; var C = CONFIG.omen.depart; double q = Min(1, k.t / 0.14);
          spr("depsack", 0, sx, sy + 7, h.facing < 0);
          l.save(); l.beginPath(); l.rect(sx - 30, sy - 40, 60, 42); l.clip();
          spr(heroSprite(s), fr, sx, sy - 4 + Round((1 - q) * 4), h.facing < 0, h.hurt > 0 ? "white" : null);
          l.restore();
          for (int o = -4; o <= 2; o += 6) { l.fillStyle = "#1c1420"; l.fillRect(sx + o - 1, sy + 6, 5, 7); l.fillStyle = "#7a5236"; l.fillRect(sx + o, sy + 8, 3, 2); l.fillStyle = "#4a3024"; l.fillRect(sx + o, sy + 10, 3, 2); }   // his boots before him
          spr("depbub", Min(3, Ceil(k.t / C.sit * 3)), sx + 13, sy - 24 + Round(Sin(s.t * 4)));
        }
        static void departBack(Game s, double sx, double sy, double fr) {
          var h = s.hero; int d = h.facing < 0 ? 1 : -1; var k = s.depart;
          spr("bindle", 0, sx + d * 9, sy - 6 + (h.moving ? fr % 2 : Round(Sin(s.t * 3) * 0.6)), d > 0, k.st == "ready" && k.t < 0.12 ? "white" : null);
          if (k.st != "ready" || !h.moving) return;
          double q = (s.t * 0.9) % 1; if (q < 0.4) { l.globalAlpha = 1 - q / 0.4; l.fillStyle = "#fff2c0"; double x = Round(sx + d * 13), y = sy - 9; l.fillRect(x - 2, y, 5, 1); l.fillRect(x, y - 2, 1, 5); l.globalAlpha = 1; }
        }
        static double departLow(Foe a, bool light, double sw, double sh) => Round((light ? 5 : sh * 0.24 * (a.elite ? (sw > 24 ? 1.5 : 2) * Or(a.grow, 1) : 1)) * Max(0, Min(1, a.depA / 0.16, a.depT / 0.2)));
        static void departFeet(Foe a, double sx, double sy, double sw, double sh) {
          double y = Round(sy + sh / 2) - 1, w = Max(2, Round(sw * 0.16));
          for (int o = -1; o <= 1; o += 2) { double x = Round(sx + o * sw * 0.22 - w / 2); l.fillStyle = "#17121f"; l.fillRect(x - 1, y - 2, w + 2, 4); l.fillStyle = "#8a7a86"; l.fillRect(x, y - 1, w, 2); }
        }
        static void departFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double k = f.t / f.life, e = 1 - (1 - k) * (1 - k), x = X(f.x), y = Y(f.y);
          if (f.type == "depshot") {   // it drops
            double up = Round(-10 * (1 - k * 2) * (k < 0.5 ? 1 : 0)); l.globalAlpha = 1 - k * 0.7; l.fillStyle = "#ffffff"; l.fillRect(Round(x) - 1, Round(y) + up, 2, 2);
            l.fillStyle = "#b8b0d0"; if (k > 0.5) for (int i = 0; i < 5; i++) l.fillRect(Round(x - 6 * e + i * 3 * e), Round(y + 2 - (i % 2) * 2), 1, 1);
            l.globalAlpha = 1; return;
          }
          if (f.type == "depsit") {   // the hush runs out from him over the ground
            double r = f.r * PPU * e;
            l.globalAlpha = 0.75 * (1 - k); l.strokeStyle = "#ffffff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 8, r, r * 0.8, 0, 0, PI * 2); l.stroke();
            l.globalAlpha = 0.4 * (1 - k); l.strokeStyle = "#b8a8e8"; l.lineWidth = 6; l.beginPath(); l.ellipse(x, y + 8, r * 0.92, r * 0.74, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1;
            return;
          }
          double R = f.r * PPU, fy = y + 8, Q = CONFIG.omen.depart.squash; bool fresh = f.k > 0;   // a milestone is up: earth flies, a ring as far as it throws them (one that rings along: the ring alone)
          if (fresh && k < 0.3) { l.globalCompositeOperation = "lighter"; glow(x, fy - 12, 30, "rgba(255,230,170,A)", 0.8 * (1 - k / 0.3)); l.globalCompositeOperation = "source-over"; }
          l.globalAlpha = 0.9 * (1 - k); l.strokeStyle = "#4a3420"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, fy, R * e, R * e * Q, 0, 0, PI * 2); l.stroke();
          l.strokeStyle = "#ffe6b0"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, fy, R * e, R * e * Q, 0, 0, PI * 2); l.stroke();
          int N = fresh ? 14 : 6;
          for (int i = 0; i < N; i++) {
            double a = (double)i / N * PI * 2 + f.n, d = (8 + R * 0.6 * hash(i, 5 + f.n)) * e, z = Sin(Min(1, k * 1.2) * PI) * (12 + 16 * hash(i, 9)), g = i % 3 != 0 ? 2 : 3;
            l.globalAlpha = Min(1, (1 - k) * 2.5); l.fillStyle = i % 2 != 0 ? "#6a4c30" : "#a8804c"; l.fillRect(Round(x + Cos(a) * d), Round(fy + Sin(a) * d * 0.7 - z), g, g);
          }
          l.globalAlpha = 1;
        }
    }
}
