// render.js: Волкодлак (C343): vlkPose, vlkFrame, vlkLift, vlkGround, vlkStump, vlkBody, vlkAir, vlkTurnFx, vlkPullFx, vlkCutFx, vlkDownFx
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
        // Which picture he is in, and which frame of it
        static string vlkPose(Foe a)
        {
          switch (a.state) {
            case "vlkstick": return "vlkstick";
            case "vlkflip": return "vlkflip";
            case "vlkcrouch": return "vlkcrouch";
            case "vlkspring": return "vlkleap";
            case "vlkup": return "vlkup";
            case "vlkback": return "vlkkneel";
            default: return T(a.vlk) ? "vlkwolf" : "volkodlak";
          }
        }
        static double vlkFrame(Foe a, bool ice, double t, double fr)
        {
          var K = ENEMIES[a.type].knife; string st = a.state;
          if (st == "vlkstick") return a.stateT > K.stick * 0.62 ? 0 : a.stateT > K.stick * 0.5 ? 1 : 2;
          if (st == "vlkflip") return Min(7, Floor((1 - a.stateT / K.flip) * 8));
          if (st == "vlkcrouch") return ice ? 0 : Floor(t * 9) % 2;
          if (st == "vlkup") return a.stateT < K.rise * 0.5 ? 1 : 0;
          if (T(st)) return 0;
          return ice ? 0 : T(a.vlk) ? Floor(t * 9 + a.phase) % 4 : fr;
        }
        static double vlkLift(Foe a)   // over the stump, or in the spring
        {
          var K = ENEMIES[a.type].knife;
          if (a.state == "vlkflip") return Round(Sin(PI * Max(0, Min(1, 1 - a.stateT / K.flip))) * 26);
          if (a.state == "vlkspring") return Round(Sin(PI * Max(0, Min(1, 1 - a.stateT * K.spring.speed / a.vlkL))) * 9);
          return 0;
        }
        // on the ground: the way the knife will fly, brighter with him near the stump; the prints a crouching wolf has its eyes on
        static void vlkGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var h = s.hero; double foot = CONFIG.bog.foot;
          foreach (var k in s.knives) {
            if (k.st != "in") continue;
            var e = k.lie > 0 ? null : s.enemies.Find(o => o.id == k.of && !o.dead); if (e == null && !(k.lie > 0)) continue;
            double ex = e != null ? e.x : k.bx, ey = (e != null ? e.y : k.by) + foot, dx = ex - k.x, dy = ey - k.y, D = Hypot(dx, dy), near = Max(0, Min(1, 1.5 - Hypot(h.x - k.x, h.y + foot - k.y) / 60));
            if (D < 16) continue;
            double ux = dx / D, uy = dy / D, run = s.t * 26 % 8;
            for (double q = 13 + run; q < D - 8; q += 8) {
              double x = X(k.x + ux * q), y = Y(k.y + uy * q); if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
              l.globalAlpha = 0.4 + 0.6 * near;
              l.fillStyle = "#1c0a10"; for (int i = -4; i <= 4; i++) l.fillRect(Round(x + ux * i), Round(y + uy * i) + 1, 2, 2);
              for (int i = -4; i <= 4; i++) { l.fillStyle = i > 1 ? "#fff0c0" : i > -2 ? "#ffb070" : "#ff6a4a"; l.fillRect(Round(x + ux * i), Round(y + uy * i), 2, 1); }
              l.fillStyle = "#fff0c0"; for (int o = -1; o <= 1; o += 2) l.fillRect(Round(x + ux * 2.4 - uy * o * 2.4), Round(y + uy * 2.4 + ux * o * 2.4), 1, 1);   // a barb each side: which way
            }
            l.globalAlpha = 1;
          }
          for (int j = 0; j < s.enemies.Count; j++) {
            var e = s.enemies[j];
            if (e.dead || e.state != "vlkcrouch" || s.freezeT > 0) continue;
            var P = ENEMIES[e.type].knife.spring; double p = Min(1, 1 - e.stateT / P.crouch), L = e.vlkL * Min(1, p * 1.4), fy = e.y + e.r;
            int i = 0;
            for (double q = 12; q < L; q += 7) {   // left, right: a pad and three claws
              double g = i++ % 2 != 0 ? 2.2 : -2.2, x = Round(X(e.x + e.cdx * q - e.cdy * g)), y = Round(Y(fy + e.cdy * q + e.cdx * g));
              if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
              l.fillStyle = "rgba(20,6,12,0.75)"; l.fillRect(x - 2, y, 5, 4);
              l.fillStyle = p > 0.6 ? "#ff5a3a" : "#ffa06a"; l.fillRect(x - 1, y, 3, 2);
              for (int o = -2; o <= 2; o += 2) l.fillRect(x + Round(e.cdx * 4 - e.cdy * o), y + Round(e.cdy * 3 + e.cdx * o * 0.7), 1, 1);
            }
          }
        }
        static readonly string[] VLK_BITS = { "#7a5630", "#4f8f3a", "#40261a" }, VLK_FUR = { "#241f32", "#625a70", "#b82a30" }, VLK_DUST = { "#8a7a6a", "#c8b8a0" }, VLK_TUFT = { "#241f32", "#625a70", "#978ea2", "#b82a30" };
        static void vlkStump(Game s, VlkKnife k, Func<double, double> X, Func<double, double> Y)   // the stump, and the knife in it with a ring round it to step into
        {
          var K = ENEMIES["volkodlak"].knife; double x = Round(X(k.x)), y = Round(Y(k.y)), gone = k.st == "gone" ? Min(1, k.t / K.fade) : 0, up = k.st == "grow" ? Min(1, k.t / 0.3) : 1, sink = Round((1 - up) * 20 + gone * 14);
          if (x < -30 || y < -40 || x > W + 30 || y > H + 30) return;
          pxEllipse(l, x, y + 1, 13, 4, "rgba(12,8,18," + (0.4 * (1 - gone)).toFixed(2) + ")");
          if (k.st == "in") {
            double R = Round(K.grab * PPU), q = 0.5 + 0.5 * Sin(s.t * 5);
            l.strokeStyle = "rgba(30,8,14,0.5)"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y + 1, R, R * 0.45, 0, 0, PI * 2); l.stroke();
            l.strokeStyle = "rgba(255,190,96," + (0.6 + 0.35 * q).toFixed(2) + ")"; l.setLineDash(new double[] { 4, 3 }); l.lineDashOffset = -s.t * 10; l.beginPath(); l.ellipse(x, y, R, R * 0.45, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[] {  });
          }
          l.save(); l.beginPath(); l.rect(x - 18, y - 50, 36, 56); l.clip();
          double sh = k.st == "grow" && up < 1 ? (Floor(s.t * 40) % 2 != 0 ? 1 : -1) : k.st == "in" && k.t < 0.22 ? (Floor(s.t * 45) % 2 != 0 ? 1 : 0) : 0;
          if (gone > 0) spr("vlkstump", 0, x + sh, y - 6 + sink, false, false, 1 - gone); else spr("vlkstump", 0, x + sh, y - 6 + sink, false, false);
          l.restore();
          if (up < 1 || gone > 0) for (int i = 0; i < 10; i++) { double q = gone > 0 ? gone : up, a = i * 0.63 + k.id; l.globalAlpha = (1 - q) * 0.9; l.fillStyle = VLK_BITS[i % 3]; l.fillRect(Round(x + Cos(a) * (8 + q * 14)), Round(y - 2 + Sin(a) * 5 - Sin(q * PI) * 9), 2, 2); }
          l.globalAlpha = 1;
          if (k.st != "in") return;
          double hum = k.t < 0.5 ? Round(Sin(k.t * 70) * 1.6 * (1 - k.t / 0.5)) : k.lie > 0 && k.lie < 0.7 ? (Floor(s.t * 36) % 2 != 0 ? 1 : 0) : 0;
          l.globalCompositeOperation = "lighter"; glow(x, y - 17, 15, "rgba(255,170,80,A)", 0.2 + 0.08 * Sin(s.t * 5)); l.globalCompositeOperation = "source-over";
          spr("vlkknife", 0, x + hum, y - 18);
          double g = (s.t * 0.8 + k.id * 0.3) % 1;
          if (g < 0.24) { double c = Round(Sin(g / 0.24 * PI) * 4); l.fillStyle = "#ffffff"; l.fillRect(x + hum - c, y - 19, c * 2 + 1, 1); l.fillRect(x + hum, y - 19 - c, 1, c * 2 + 1); }
        }
        static void vlkBody(Game s, VlkKnife k, Func<double, double> X, Func<double, double> Y)   // down, but not for good: breathing; over it how many times it can still get up
        {
          var K = ENEMIES["volkodlak"].knife; double x = Round(X(k.bx)), y = Round(Y(k.by)); bool wake = k.lie < 0.6;
          if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
          pxEllipse(l, x, y + 12, 17, 4, "rgba(12,8,18,0.38)");
          spr("vlklie", Floor(s.t * (wake ? 9 : 1.6)) % 2, x + (wake && Floor(s.t * 30) % 2 != 0 ? 1 : 0), y, k.flip);
          if (wake) { double ex = x + (k.flip ? -11 : 11); l.globalCompositeOperation = "lighter"; glow(ex, y + 8, 9, "rgba(255,190,60,A)", 0.6 * (1 - k.lie / 0.6)); l.globalCompositeOperation = "source-over"; l.fillStyle = "#ffd23a"; l.fillRect(ex, y + 8, 2, 1); }
          for (int i = 0; i < K.most; i++) { double px = x - K.most * 3 + 1 + i * 6, py = y - 8; l.fillStyle = "#1c0a12"; l.fillRect(px - 1, py - 1, 6, 5); l.fillStyle = i < K.most - k.falls + 1 ? "#ffb24a" : "#5a3a44"; l.fillRect(px, py, 1, 3); l.fillRect(px + 3, py, 1, 3); l.fillRect(px, py + 1, 4, 2); }   // little wolf's ears, one for each time
        }
        static readonly double[] VLK_OFF = { -2, 2, -1, 1, 0 }, VLK_LONG = { 0.7, 0.7, 0.9, 0.9, 1 };
        static readonly string[] VLK_STREAK = { "#ff7a4a", "#ff7a4a", "#ffd98a", "#ffd98a", "#ffffff" };
        static void vlkAir(Game s, Func<double, double> X, Func<double, double> Y)   // the knife on its way, a streak of light behind it
        {
          foreach (var k in s.knives) {
            if (k.st != "fly") continue;
            double dx = k.tx - k.kx, dy = k.ty - k.ky, D = Or(Hypot(dx, dy), 1), ux = dx / D, uy = dy / D, x = X(k.kx), y = Y(k.ky) - 4, L = Min(44, k.t * ENEMIES["volkodlak"].knife.fly * PPU);
            l.globalCompositeOperation = "lighter";
            for (int i = 0; i < L; i += 5) glow(x - ux * i, y - uy * i, 9 * (1 - i / 60.0), "rgba(255,180,90,A)", 0.4 * (1 - i / L));
            l.globalCompositeOperation = "source-over";
            for (int j = 0; j < 5; j++) { double o = VLK_OFF[j], w = VLK_LONG[j]; l.fillStyle = VLK_STREAK[j]; for (int i = 6; i < L * w; i++) { l.globalAlpha = 0.95 * (1 - i / (L * w)); l.fillRect(Round(x - ux * i - uy * o), Round(y - uy * i + ux * o), 1, 1); } }
            l.globalAlpha = 1;
            spr("vlkblade", (Round(Atan2(uy, ux) / (PI * 2) * 16) + 16) % 16, Round(x), Round(y));
          }
        }
        static void vlkTurnFx(Fx f, Func<double, double> X, Func<double, double> Y)   // fur (or, back again, dust) bursts off him
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y); bool wolf = f.n > 0;
          l.globalAlpha = 1 - k; l.strokeStyle = wolf ? "#ff8a4a" : "#c8b8a0"; l.lineWidth = wolf ? 2 : 1; l.beginPath(); l.ellipse(x, y + 12, 10 + 30 * k, (10 + 30 * k) * 0.45, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 16; i++) { double a = i * 0.79 + f.x, r = 6 + (14 + i % 5 * 4) * Sqrt(k), px = x + Cos(a) * r, py = y + Sin(a) * r * 0.7 + k * k * 16 - 6; l.fillStyle = wolf ? VLK_FUR[i % 3] : VLK_DUST[i % 2]; l.fillRect(Round(px), Round(py), 1 + i % 2, 2); }
          l.globalAlpha = 1;
        }
        static void vlkPullFx(Fx f, Func<double, double> X, Func<double, double> Y)   // his hand on it: a star of light over the stump
        {
          double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)) - 18, r = Round(26 * Sin(Min(1, k * 1.4) * PI)), hf = Floor(r / 2);
          l.globalCompositeOperation = "lighter"; glow(x, y, 34, "rgba(255,200,110,A)", 0.8 * (1 - k)); l.globalCompositeOperation = "source-over";
          l.globalAlpha = 1 - k; l.fillStyle = "#fff6d8"; l.fillRect(x - r, y, r * 2 + 1, 1); l.fillRect(x, y - r, 1, r * 2 + 1); l.fillStyle = "#ffffff"; l.fillRect(x - hf, y - 1, r + 1, 3); l.fillRect(x - 1, y - hf, 3, r + 1);
          l.globalAlpha = 1;
        }
        static void vlkCutFx(Fx f, Func<double, double> X, Func<double, double> Y)   // a bright slash along its way, longer the more it has struck
        {
          double k = f.t / f.life, x = X(f.x), y = Y(f.y) - 2, ca = Cos(f.a), sa = Sin(f.a), R = 12 + Min(6, f.n) * 1.5;
          l.globalAlpha = 1 - k;
          for (double i = -R; i <= R; i++) { double w = (1 - Abs(i) / R) * 3 * (1 - k * 0.6), px = x + ca * i, py = y + sa * i; l.fillStyle = "#ff8a4a"; l.fillRect(Round(px), Round(py - w), 1, Max(1, Round(w * 2))); l.fillStyle = "#fffbe8"; l.fillRect(Round(px), Round(py - w * 0.4), 1, Max(1, Round(w))); }
          for (int i = 0; i < 6; i++) { double a = f.a + (i - 2.5) * 0.5 + (i % 2 != 0 ? PI : 0), r = 5 + 20 * k; l.fillStyle = i % 2 != 0 ? "#ffd98a" : "#e2574a"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r + 14 * k * k), 2, 2); }
          l.globalAlpha = 1;
        }
        static void vlkDownFx(Fx f, Func<double, double> X, Func<double, double> Y)   // it has found him: a cross of light, a ring, tufts of fur
        {
          double k = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), r = f.r * PPU * Min(1, 0.3 + 1.6 * k), q = Max(0, 1 - k * 2.2), c = Round(38 * q);
          l.globalCompositeOperation = "lighter"; glow(x, y, 46, "rgba(255,170,90,A)", 0.8 * q); l.globalCompositeOperation = "source-over";
          l.globalAlpha = 1 - k; l.strokeStyle = "#ffd98a"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 4, r, r * 0.8, 0, 0, PI * 2); l.stroke();
          l.fillStyle = "#ffffff"; if (c > 0) { l.fillRect(x - c, y - 1, c * 2, 2); l.fillRect(x - 1, y - c, 2, c * 2); }
          for (int i = 0; i < 18; i++) { double a = i * 0.71 + f.x, d = 6 + (18 + i % 4 * 6) * Sqrt(k); l.fillStyle = VLK_TUFT[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y - 4 + Sin(a) * d * 0.7 + 22 * k * k - 10 * k), 2, 2); }
          l.globalAlpha = 1;
        }
        static void vlkLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)   // the knife in the stump, or on its way; the one who lies
        {
          foreach (var k in s.knives) {
            if (k.st == "in") light(X(k.x), Y(k.y) - 14, 34, 0.8); else if (k.st == "fly") light(X(k.kx), Y(k.ky) - 4, 40, 0.9); else light(X(k.x), Y(k.y) - 6, 20, 0.5);
            if (k.lie > 0) light(X(k.bx), Y(k.by) + 6, 24, 0.5);
          }
        }
    }
}
