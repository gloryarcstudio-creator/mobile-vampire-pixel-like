// render.js: Небесная кузня (C351): anvPose, anvHeat, anvOut, anvRing, anvGround, drawAnv, anvAir, anvTemper, anvFx, its lights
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
        // The hammer hangs `ANV_HOV` render pixels up, swings back while its shadow stands still, falls in `ANV_FALL` s and lies `ANV_REST` s where it struck.
        // `ANV_BAR`: how high over the ground the iron lies on the anvil
        const double ANV_HOV = 112, ANV_FALL = 0.13, ANV_REST = 0.16, ANV_BAR = 41;
        static (double up, double f, double a) anvPose(Anvil k)   // how high, how far swung back (0–6), how plain to see
        {
          var C = CONFIG.anvil; bool thanks = k.st == "thanks"; double hov = thanks ? ANV_HOV * 0.55 : ANV_HOV, warn = thanks ? C.quick * 0.4 : C.warn, left = (thanks ? C.quick : C.beat) - k.bt;
          double up = hov + Sin(k.t * 2.4) * 3, f = 2, a = 0.92;
          if (k.@lock && left < ANV_FALL) { double q = 1 - left / ANV_FALL; up = (hov + 16) * (1 - q * q); f = 6 * (1 - q); a = 1; }
          else if (k.@lock) { double q = 1 - (left - ANV_FALL) / (warn - ANV_FALL); up += 16 * q; f = 2 + 4 * q; }
          else if (k.at < ANV_REST) { up = 0; f = 0; a = 1; }
          else if (k.at < ANV_REST + 0.3) { double q = (k.at - ANV_REST) / 0.3; up *= q * (2 - q); f = 2 * q; }
          double early = Max(0, 1 - k.t / 1.1);
          up += early * early * 200; a *= 1 - early;
          if (k.st == "gone") { double q = Min(1, k.stT / C.fade); up += q * q * 220; a *= 1 - q; }
          return (Round(up), Max(0, Min(6, Round(f))), a);
        }
        static double anvHeat(Anvil k) => Max(0, Min(1, 1 - (k.t - CONFIG.anvil.rise) / CONFIG.anvil.hot));   // 1 white-hot, 0 cold
        static double anvOut(Anvil k) { var C = CONFIG.anvil; double q = k.st == "gone" ? 1 - Min(1, k.stT / C.fade) : Min(1, k.t / C.rise); return q * (2 - q); }   // how far out of the ash
        static void anvRing(Game s, Anvil k, Func<double, double> X, Func<double, double> Y, bool air)
        {   // where it will come down: a pale ring runs after him; as it stands still, a second closes on it, red, or gold on the anvil
          var C = CONFIG.anvil; double cx = Round(X(k.hx)), cy = Round(Y(k.hy)), r = C.r * PPU; bool on = anvIn(k.x, k.y, k.hx, k.hy, C.near); string col = on ? "#ffd45a" : k.@lock ? "#ff4a30" : "#ffe8c8"; double p = k.@lock ? 1 - (C.beat - k.bt) / C.warn : 0;
          l.lineWidth = 2; l.strokeStyle = col; l.globalAlpha = air ? 0.55 : k.@lock ? 0.95 : on ? 0.8 : 0.45;
          if (!k.@lock) { l.setLineDash(new double[] { 6, 5 }); l.lineDashOffset = -s.t * 20; }
          l.beginPath(); l.ellipse(cx, cy, r, r * C.squash, 0, 0, PI * 2); l.stroke(); l.setLineDash(new double[0]);
          if (k.@lock) { double z = r * (1 + 0.9 * (1 - p)); l.globalAlpha = (air ? 0.4 : 0.7) * (0.4 + 0.6 * p); l.beginPath(); l.ellipse(cx, cy, z, z * C.squash, 0, 0, PI * 2); l.stroke(); }
          l.globalAlpha = 1;
        }
        static void anvGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.anv; var C = CONFIG.anvil; double cx = Round(X(k.x)), cy = Round(Y(k.y)), o = anvOut(k), r = C.r * PPU;
          if (k.st != "gone") {   // the hammer's shadow, darker the nearer it is
            var (up, _, a) = anvPose(k); double q = 1 - Min(1, up / (ANV_HOV + 60)), z = r * (0.62 + 0.38 * q);
            l.globalAlpha = (0.2 + 0.32 * q) * a; pxEllipse(l, X(k.hx), Y(k.hy), z, z * C.squash, "#160810"); l.globalAlpha = 1;
            if (k.st == "up" && k.t >= C.rise && !s.over) anvRing(s, k, X, Y, false);
          }
          if (cx < -80 || cx > W + 80 || cy < -60 || cy > H + 60) return;
          l.globalAlpha = 0.4 * o; pxEllipse(l, cx, cy + 1, 25, 10, "#120810"); l.globalAlpha = 1;
          double h = anvHeat(k);
          if (k.st == "up") { l.globalCompositeOperation = "lighter"; glow(cx, cy, 48, "rgba(255,120,40,A)", o * (0.1 + 0.22 * h + 0.03 * Sin(s.t * 9))); l.globalCompositeOperation = "source-over"; }
          if (k.t < C.rise + 0.5) { l.fillStyle = "#6a5a5e"; for (int i = 0; i < 14; i++) { double a = PI * 2 * (i + hash(i, k.seed)) / 14, d = 14 + 26 * hash(i + 20, k.seed) * k.t / C.rise; l.globalAlpha = Max(0, 0.8 - k.t / (C.rise + 0.5) * 0.8); l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * 0.5 - 8 * Sin(Min(1, k.t / C.rise) * PI)), 3, 3); } l.globalAlpha = 1; }   // the ash it throws up
        }
        static void drawAnv(Game s, Anvil k, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.anvil; double cx = Round(X(k.x)), gy = Round(Y(k.y)) + 4, o = anvOut(k), sink = Round((1 - o) * 52); bool hot = k.good && k.at < 0.08; double shake = k.t < C.rise || k.st == "gone" ? Round(Sin(k.t * 60)) : hot ? 1 : 0;
          if (cx < -80 || cx > W + 80 || gy < -10 || gy > H + 90) return;
          l.save(); l.beginPath(); l.rect(cx - 40, gy - 90, 80, 90); l.clip();
          spr("anvAnvil", 0, cx + shake, gy - 25 + sink, false, hot);
          if (k.st != "thanks" && !(k.st == "gone" && k.step >= C.need)) {
            double h = anvHeat(k); bool late = k.st == "up" && C.rise + C.hot - k.t < 5 && Floor(s.t * 6) % 2 == 0; int c = k.st == "gone" ? 3 : h > 0.7 ? 0 : h > 0.4 ? 1 : h > 0.17 || late ? 2 : 3; double y = gy - ANV_BAR + sink;
            if (c < 3) { l.globalCompositeOperation = "lighter"; glow(cx + 6, y, 18 + (hot ? 16 : 0), c != 0 ? "rgba(255,90,20,A)" : "rgba(255,130,40,A)", hot ? 0.8 : 0.42 - 0.08 * c); l.globalCompositeOperation = "source-over"; }
            spr("anvBar", Min(3, k.step) * 4 + c, cx + 6 + shake, y, false, hot);
            if (c < 3) for (int i = 0; i < 5; i++) { double q = (s.t * (0.7 + 0.3 * hash(i, 3)) + hash(i, k.seed)) % 1; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffb648" : "#ffe89a"; l.fillRect(Round(cx + 6 + (hash(i + 5, k.seed) - 0.5) * 24 + Sin(q * 5 + i) * 3), Round(y - 4 - q * 22), 1, 1); }   // sparks off it
            l.globalAlpha = 1;
          }
          l.restore();
        }
        static void anvAir(Game s, Func<double, double> X, Func<double, double> Y)   // the hammer in its fist of cloud, the key on its way into the chest
        {
          var k = s.anv; var C = CONFIG.anvil; var h = s.hero; double cx = Round(X(k.x)), cy = Round(Y(k.y));
          if (k.prize != null) {
            double q = Min(1, k.stT / C.show), e = 1 - (1 - q) * (1 - q), py = Round(cy + C.front * PPU - 5), top = Round(54 * e);
            l.globalCompositeOperation = "lighter";
            for (int j = 0; j < 3; j++) for (int m = 0; m < top; m += 3) { l.fillStyle = "rgba(255,210,110," + (0.2 * e * (1 - m / 54.0)).toFixed(3) + ")"; l.fillRect(cx - 4 - j * 4, py + 4 - m, 8 + j * 8, 3); }
            glow(cx, py, 22, "rgba(255,210,110,A)", 0.5 * e); l.globalCompositeOperation = "source-over";
            l.save(); l.beginPath(); l.rect(cx - 16, py - 30, 32, 38); l.clip(); spr("chest", 0, cx, py + (1 - e) * 15); l.restore();
            double y0 = cy + 4 - ANV_BAR, w = (q - 0.45) / 0.55, ky = q < 0.45 ? y0 - 24 * Sin(q / 0.45 * PI / 2) : y0 - 24 + (py - 6 - y0 + 24) * (w * w);   // up it flies, turning gold, and down into the lock
            l.globalCompositeOperation = "lighter"; glow(cx + 6 * (1 - q), Round(ky), 20, "rgba(255,220,120,A)", 0.8); l.globalCompositeOperation = "source-over";
            spr("anvKey", 0, cx + 6 * (1 - q), ky, false, q < 0.12);
          }
          if (k.st == "up" && k.@lock && !s.over) {
            anvRing(s, k, X, Y, true);
            if (h.fly == null && anvIn(k.hx, k.hy, h.x, h.y + CONFIG.bog.foot, C.r + h.r * 0.4) && Floor(s.t * 10) % 3 < 2) {   // he stands under it
              double hx = Round(X(h.x)), hy = Round(Y(h.y)) - 30; l.fillStyle = "#1a0808"; l.fillRect(hx - 3, hy - 1, 6, 14); l.fillStyle = "#ffffff"; l.fillRect(hx - 2, hy, 4, 7); l.fillStyle = "#ff5a3a"; l.fillRect(hx - 1, hy, 2, 7); l.fillStyle = "#ffffff"; l.fillRect(hx - 2, hy + 9, 4, 3);
            }
          }
          var (up, f, a) = anvPose(k); double x = Round(X(k.hx)), y = Round(Y(k.hy)) + 4 - up;
          if (a <= 0 || x < -110 || x > W + 60 || y < -30 || y > H + 130) return;
          for (int i = 0; i < 6; i++) {   // the cloud its arm comes out of, drifting
            double u = i / 5.0, px = x + 88 + 20 * u + Sin(s.t * 1.3 + i * 1.7) * 4, py = y - 72 - 16 * i, r = 13 + 3 * i;
            l.globalAlpha = a * (0.75 - 0.6 * u); pxEllipse(l, px, py, r, r * 0.7, i % 2 != 0 ? "#3c3044" : "#54465c"); l.globalAlpha *= 0.6; pxEllipse(l, px - r * 0.2, py - r * 0.25, r * 0.6, r * 0.32, "#7c6c84");
          }
          spr("anvHammer", f, x + 28, y - 44, false, false, a);
          if (k.@lock || k.st == "thanks") { double b = f * 8 * PI / 180; l.globalCompositeOperation = "lighter"; glow(Round(x + 64 - 64 * Cos(b)), Round(y - 22 - 64 * Sin(b)), 34, "rgba(255,170,60,A)", 0.4 * a); l.globalCompositeOperation = "source-over"; }   // its runes flare up before the blow
        }
        static void anvTemper(Game s, double fr, double sx, double sy, bool flip)   // tempered: a glowing edge about him, scales of hot iron flaking off
        {
          var list = SP[heroSprite(s)]; var sp = list[(int)(fr % list.Count)]; double k = Min(1, (s.anvTmp - s.t) / 1.2) * (0.75 + 0.25 * Sin(s.t * 9));
          l.globalCompositeOperation = "lighter"; glow(sx, sy, 17, "rgba(255,120,30,A)", 0.36 * k); l.globalCompositeOperation = "source-over";
          l.globalAlpha = 0.95 * k; l.drawImage(outlined(flip ? sp.f : sp.n), Round(sx - sp.w / 2.0) - 1, Round(sy - sp.h / 2.0) - 1);
          for (int i = 0; i < 6; i++) { double q = (s.t * 0.9 + hash(i, 5)) % 1, x = sx + (hash(i, 7) - 0.5) * 20; l.globalAlpha = (1 - q) * k; l.fillStyle = i % 3 != 0 ? "#ffb648" : "#fff0b0"; l.fillRect(Round(x + Sin(q * 6 + i) * 2), Round(sy + 10 - q * 26), 1, 1 + i % 2); }
          l.globalAlpha = 1;
        }
        static void anvLights(Game s, Func<double, double> X, Func<double, double> Y, Action<double, double, double, double> light)
        {
          var k = s.anv; var P = anvPose(k); if (k.st != "gone") light(X(k.x) + 6, Y(k.y) - 36, 40 + 26 * anvHeat(k), 0.5 + 0.4 * anvHeat(k)); light(X(k.hx), Y(k.hy) - P.up - 18, 44, 0.75 * P.a); if (k.prize != null) light(X(k.x), Y(k.y) + 20, 50, 0.9);
        }
        static void nailHero(Game s, double sx, double sy)   // driven into the ash up to his waist; stars go round, and before he pops out he wriggles loose
        {
          var C = CONFIG.anvil.nail; var P = s.nail; var im = SP[heroSprite(s)][0]; double foot = Round(sy + im.h / 2.0) - 3, left = C.t - P.t, q = left < 0.3 ? 1 - left / 0.3 : 0,
            sink = Round(im.h * 0.46 * Min(1, P.t / 0.05) - q * q * im.h * 0.14), x = Round(sx), bx = x + (q > 0 ? Round(Sin(P.t * 60) * 1.4) : 0), top = foot - im.h + 3 + sink;
          pxEllipse(l, x, foot, 15, 6, "#140b10");
          l.save(); l.beginPath(); l.rect(x - 40, foot - 90, 80, 92); l.clip(); l.drawImage(s.hero.facing < 0 ? im.f : im.n, Round(bx - im.w / 2.0), top); l.restore();
          for (int i = 0; i < 11; i++) { double a = PI * i / 10, w = 3 + (i * 7) % 3; l.fillStyle = i % 3 == 0 ? "#8a7878" : i % 2 != 0 ? "#4a3c42" : "#63535a"; l.fillRect(Round(x + Cos(a) * 14 - w / 2), Round(foot + Sin(a) * 5 - w / 2 - (q > 0 ? Abs(Sin(P.t * 45 + i)) * 2 : 0)), w, w - 1); }   // clods heaped before him
          for (int i = 0; i < 4; i++) { double a = s.t * 6 + i * PI / 2; l.fillStyle = i % 2 != 0 ? "#ffe06a" : "#fff6dc"; l.fillRect(Round(bx + Cos(a) * 12) - 1, Round(top - 2 + Sin(a) * 4), 3, 3); }
        }
        static void nailHole(Fx f, Func<double, double> X, Func<double, double> Y)   // the hole he leaves, filling up with ash
        {
          double t = f.t / f.life, x = Round(X(f.x)), y = Round(Y(f.y)), z = 1 - t * t; l.globalAlpha = Min(1, 3 * (1 - t));
          pxEllipse(l, x, y, 13 * z + 2, 5 * z + 1, "#140b10"); for (int i = 0; i < 9; i++) { double a = PI * 2 * (i + hash(i, f.seed)) / 9, w = 2 + i % 3; l.fillStyle = i % 3 != 0 ? "#63535a" : "#8a7878"; l.fillRect(Round(x + Cos(a) * (15 * z + 2) - w / 2), Round(y + Sin(a) * (6 * z + 1) - w / 2), w, w - 1); }
          l.globalAlpha = 1;
        }
        static void nailPop(Fx f, Func<double, double> X, Func<double, double> Y)   // out he comes: clods and a ring of ash
        {
          if (f.t >= 0.5) return;
          double t = f.t / 0.5, e = 1 - (1 - t) * (1 - t), x = X(f.x), y = Y(f.y), R = CONFIG.anvil.nail.r * PPU;
          l.globalAlpha = 0.7 * (1 - t); l.strokeStyle = "#d8c8b8"; l.lineWidth = 3; l.beginPath(); l.ellipse(x, y, R * e, R * e * 0.7, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 14; i++) { double a = PI * 2 * (i + hash(i, f.seed)) / 14, d = (14 + 30 * hash(i + 20, f.seed)) * e, w = 2 + Round(3 * (1 - t) * hash(i + 40, f.seed)); l.globalAlpha = Min(1, 2 * (1 - t)); l.fillStyle = i % 3 == 0 ? "#ffb060" : i % 2 != 0 ? "#4a3c42" : "#8a7878"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.6 - (18 + 26 * hash(i + 60, f.seed)) * Sin(PI * t)), w, w); }
          l.globalAlpha = 1;
        }
        static void anvFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.anvil; double t = f.t / f.life, e = 1 - (1 - t) * (1 - t), cx = X(f.x), cy = Y(f.y), R = C.r * PPU;
          l.globalAlpha = 0.8 * (1 - t); l.strokeStyle = "#1a0c10"; l.lineWidth = 2;   // the ground cracks under it
          for (int i = 0; i < 7; i++) { double a = PI * 2 * (i + 0.7 * hash(i, f.seed)) / 7, d = R * (0.7 + 0.5 * hash(i + 9, f.seed)), b = a + (hash(i + 18, f.seed) - 0.5) * 0.7; l.beginPath(); l.moveTo(cx + Cos(a) * 6, cy + Sin(a) * 4); l.lineTo(cx + Cos(b) * d * 0.5, cy + Sin(b) * d * 0.5 * C.squash); l.lineTo(cx + Cos(a) * d, cy + Sin(a) * d * C.squash); l.stroke(); }
          double z = R * (0.5 + 0.8 * e); l.globalAlpha = 0.8 * (1 - t); l.strokeStyle = f.v == 2 ? "#ffd45a" : "#d8c8b8"; l.lineWidth = 3; l.beginPath(); l.ellipse(cx, cy, z, z * C.squash, 0, 0, PI * 2); l.stroke();
          for (int i = 0; i < 16; i++) {   // clods, and embers among them
            double a = PI * 2 * (i + hash(i, f.seed)) / 16, d = R * (0.5 + 0.9 * hash(i + 30, f.seed)) * e, w = 2 + Round(3 * (1 - t) * hash(i + 40, f.seed));
            l.globalAlpha = Min(1, 2 * (1 - t)); l.fillStyle = i % 3 == 0 ? "#ff9a3a" : i % 2 != 0 ? "#5a484c" : "#8a7878"; l.fillRect(Round(cx + Cos(a) * d), Round(cy + Sin(a) * d * C.squash - 26 * Sin(PI * t) * hash(i + 50, f.seed)), w, w);
          }
          if (f.n != 0 && t < 0.4) { double r = 8 + 26 * t; l.globalAlpha = 1 - t / 0.4; l.fillStyle = "#ffffff"; for (int i = 0; i < 16; i += 2) l.fillRect(Round(cx + SAW_STAR[i] * r) - 1, Round(cy - 6 + SAW_STAR[i + 1] * r * 0.8) - 1, 3, 3); }
          if (f.v == 1) {   // the clang of the anvil: two gold waves over the field, a fountain of sparks
            double ax = X(f.ax), ay = Y(f.ay), G = C.ring * PPU;
            for (int j = 0; j < 2; j++) { double q = (t - (j != 0 ? 0.18 : 0)) / 0.62; if (q <= 0 || q >= 1) continue; double g = G * (1 - (1 - q) * (1 - q)); l.globalAlpha = 0.9 * (1 - q); l.strokeStyle = j != 0 ? "#ffb040" : "#ffe48a"; l.lineWidth = j != 0 ? 2 : 4; l.beginPath(); l.ellipse(ax, ay, g, g * C.squash, 0, 0, PI * 2); l.stroke(); }
            if (t < 0.35) { l.globalCompositeOperation = "lighter"; glow(ax, ay - 34, 60, "rgba(255,210,120,A)", 0.9 * (1 - t / 0.35)); l.globalCompositeOperation = "source-over"; }
            for (int i = 0; i < 34; i++) {
              double a = PI * 2 * hash(i, f.seed + 1), v = 24 + 74 * hash(i + 60, f.seed), hgt = 26 + 52 * hash(i + 90, f.seed), q = Min(1, t * (1 + 0.5 * hash(i + 120, f.seed))), sx = ax + Cos(a) * v * q, sy = ay - 34 * (1 - q) + Sin(a) * v * C.squash * q - hgt * 4 * q * (1 - q);
              l.globalAlpha = 1 - q * q; l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? "#ffd45a" : "#ff8a2a"; l.fillRect(Round(sx), Round(sy), i % 4 != 0 ? 2 : 3, i % 4 != 0 ? 2 : 3); l.globalAlpha *= 0.5; l.fillRect(Round(sx - Cos(a) * 4), Round(sy + (q < 0.5 ? 4 : -4)), 2, 2);
            }
          }
          l.globalAlpha = 1;
        }
    }
}
