// render.js: Упала вилка (C381): gstTurn, gstLay, gstNear, gstDots, gstMark, gstGround, gstStand, gstDraw, gstArm, gstAir, gstFx
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using static Twilight.Core.Sim;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public static partial class Render
    {
        // `gstGround`: the shadow of what hangs, in a gold ring, the knife where it lies, the band the guest's hand will sweep, the honey-cake; `gstDraw`: the fork and the spoon
        // standing in the crowd; `gstAir`: what hangs and falls, the hands; `gstFx`: the ground broken, the ring of the spoon, the slit, crumbs
        static double gstTurn(double a) => Round(a / (PI / 48)) * PI / 48;
        static void gstLay(double x, double y, double a, double al) {   // the knife along `a`
          var K = SP["gstknife"][0];
          l.save(); l.globalAlpha = al; l.translate(Round(x), Round(y)); l.rotate(gstTurn(a)); l.drawImage(K.n, -Floor(K.w / 2.0), -Floor(K.h / 2.0)); l.restore();
        }
        static double gstNear(Game s, Func<double, double> X, Func<double, double> Y, double x0, double y0, double x1, double y1) {   // how much of it to show where it covers the hero
          double x = X(s.hero.x), y = Y(s.hero.y) - 6, d = Hypot(x - Max(x0, Min(x1, x)), y - Max(y0, Min(y1, y)));
          return 0.45 + 0.55 * Min(1, Max(0, d - 8) / 22);
        }
        static void gstDots(double x, double y, double r, double n, double turn, string col, double z) { for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + turn, px = Round(x + Cos(a) * r), py = Round(y + Sin(a) * r); l.fillStyle = "#2a1030"; l.fillRect(px - 1, py, z, z); l.fillStyle = col; l.fillRect(px - 1, py - 1, z, z); } }
        static void gstMark(Game s, Guest k, Func<double, double> X, Func<double, double> Y) {   // where it comes down
          var C = CONFIG.omen.guest; bool fall = k.st == "fall", fork = k.i == 0; double x = X(k.x), y = Y(k.y), q = fall ? 1 : Min(1, k.t / 0.3); bool on = fall || k.t >= C.ready, hot = fall || (k.still > 0 && on) || (k.t > C.hang - 1.6 && Floor(s.t * 8) % 2 == 0); string col = hot ? "#ff8a4a" : on ? "#ffd45a" : "#c8d4f0"; double z = on ? 3 : 2, p = fall ? k.t / C.fall : 0.35;
          if (k.i == 2) {
            var I = C.knife; double c = Cos(k.a), n = Sin(k.a), L = I.half * PPU, w = (I.w + 4) * PPU;
            l.globalAlpha = q * (0.2 + 0.25 * p); l.fillStyle = "#180a28"; l.beginPath(); l.moveTo(x - c * L - n * 9, y - n * L + c * 9); l.lineTo(x + c * L * 0.8 - n * 11, y + n * L * 0.8 + c * 11); l.lineTo(x + c * L, y + n * L); l.lineTo(x + c * L * 0.8 + n * 11, y + n * L * 0.8 - c * 11); l.lineTo(x - c * L + n * 9, y - n * L - c * 9); l.closePath(); l.fill();
            l.globalAlpha = q * (on ? 0.95 : 0.7);
            for (int i = 0; i <= 24; i++) { double u = (i / 24.0 * 2 - 1) * L; for (int m = -1; m <= 1; m += 2) { double px = Round(x + c * u - n * w * m), py = Round(y + n * u + c * w * m); l.fillStyle = "#2a1030"; l.fillRect(px - 1, py, z, z); l.fillStyle = (i + Floor(s.t * 10)) % 4 != 0 ? col : "#ffffff"; l.fillRect(px - 1, py - 1, z, z); } }
            l.globalAlpha = 1; return;
          }
          double r = gstR(C, k.i) * PPU, sw = fork ? 26 : 24;
          l.globalAlpha = q * 0.13; l.fillStyle = "#180a28"; l.beginPath(); l.arc(x, y, r, 0, PI * 2); l.fill();
          l.globalAlpha = q * (0.24 + 0.3 * p); l.beginPath();
          if (fork) { for (int i = 0; i < 4; i++) { double px = x + (i - 1.5) * 15.3; l.moveTo(px + 5, y); l.arc(px, y, 5, 0, PI * 2); } l.rect(x - sw, y - 12, sw * 2, 5); } else l.ellipse(x, y - 4, sw, 19, 0, 0, PI * 2);
          l.fill();
          l.globalAlpha = q * (on ? 0.95 : 0.7); gstDots(x, y, r - (hot ? Floor(s.t * 10) % 2 * 2 : 0), Round(r * 0.72), s.t * 0.7, col, z);
          l.globalAlpha = 1;
        }
        static void gstGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.guest; var C = CONFIG.omen.guest;
          if (k.st == "hang" || k.st == "fall") gstMark(s, k, X, Y);
          if (k.st == "lie" && k.i == 2) {
            double x = X(k.x), y = Y(k.y), c = Cos(k.a), n = Sin(k.a), L = C.knife.half * PPU; l.globalAlpha = 0.4; l.strokeStyle = "#180a28"; l.lineWidth = 16; l.beginPath(); l.moveTo(x - c * L, y - n * L + 4); l.lineTo(x + c * L * 0.92, y + n * L * 0.92 + 4); l.stroke(); l.globalAlpha = 1;
            gstLay(x, y, k.a, 1);
          }
          if (k.st == "come" || k.st == "sweep") {   // this strip of the table
            double q = k.st == "come" ? Min(1, k.t / 0.25) : 1, y = Y(k.by), w = C.hand.w * PPU, x0 = k.st == "sweep" ? X(k.hx) : k.dir > 0 ? 0 : W, x1 = k.dir > 0 ? W : 0, a = Min(x0, x1), b = Abs(x1 - x0);
            if (k.st == "come" || (x1 - x0) * k.dir > 0) {
              l.globalAlpha = q * 0.16; l.fillStyle = "#fff2d0"; l.fillRect(Round(a), Round(y - w), Round(b), Round(w * 2));
              for (int m = -1; m <= 1; m += 2) for (int i = 0; i < 40; i++) { double px = ((i * 9 + s.t * 40 * k.dir) % 360 + 360) % 360 - 20; if (px < a || px > a + b) continue; double py = Round(y + m * w); l.globalAlpha = q * 0.9; l.fillStyle = "#6a1020"; l.fillRect(Round(px), py + 1, 5, 2); l.fillStyle = "#ffffff"; l.fillRect(Round(px), py - 1, 5, 2); }
              double ang = k.dir > 0 ? 0 : PI;
              for (int i = 0; i < 12; i++) { double px = ((i % 4 * 90 + s.t * 120 * k.dir) % 360 + 360) % 360 - 30, py = y + (i / 4 - 1) * w * 0.62; if (px < a || px > a + b) continue; l.globalAlpha = q * 0.75; craneChevron(px, py, ang, 7, "#6a1020", 5); craneChevron(px, py, ang, 7, "#ffe9a0", 2); }
              l.globalAlpha = 1;
            }
          }
          if (k.cake != null) {
            var c = k.cake; double u = Min(1, c.t / C.cake.air), x = X(c.x0 + (c.x - c.x0) * u), y = Y(c.y0 + (c.y - c.y0) * u), z = u < 1 ? 60 * 4 * u * (1 - u) : 3 + Sin(s.t * 4) * 2;
            if (C.cake.t - c.t < 3 && Floor(s.t * 8) % 2 != 0) return;
            shadow(x, y, 16); if (u >= 1) { l.globalAlpha = 0.9; gstDots(x, y, 15 + Sin(s.t * 5), 12, s.t, "#ffb36a", 2); l.globalAlpha = 1; }
            spr("gstcake", Floor(s.t * 3) % 5 != 0 ? 0 : 1, x, y - 11 - z, false, false);
          }
        }
        static double gstHands(Guest k) => k.st == "lie" ? Max(0, 1 - (CONFIG.omen.guest.lie - k.t) / 0.45) : k.st == "lift" ? 1 : 0;
        // GST_TOP: from the top of the picture down to the ground
        static void gstStand(Game s, Guest k, double x, double y, double al) { var P = SP[k.i == 0 ? "gstfork" : "gstspoon"][0]; l.globalAlpha = al; l.drawImage(P.n, Round(x - P.w / 2.0), Round(y - (k.i == 0 ? 109 : 107))); l.globalAlpha = 1; }
        static void gstDraw(Game s, Guest k, Func<double, double> X, Func<double, double> Y) {
          bool fork = k.i == 0; double x = X(k.x) + (k.t < 0.4 ? Sin(k.t * 48) * 4 * (1 - k.t / 0.4) : 0), y = Y(k.y), al = s.hero.y + CONFIG.bog.foot < k.y ? gstNear(s, X, Y, x - 24, y - 104, x + 24, y - 6) : 1;
          shadow(x, y + 2, fork ? 58 : 48); gstStand(s, k, x, y, al);
          l.globalAlpha = al;
          for (int i = 0; i < (fork ? 4 : 7); i++) {   // earth thrown up about it
            double px = Round(fork ? x + (i - 1.5) * 15.3 : x + (i - 3) * 7), py = Round(y + (fork ? i % 2 : 3 - Abs(i - 3) * 1.4)), z = fork ? 4 : 3 + i % 2;
            l.fillStyle = "#2c1a14"; l.fillRect(px - z - 1, py - 1, z * 2 + 2, 3); l.fillRect(px - z + 1, py - 4, z * 2 - 2, 7); l.fillStyle = "#6e4a2c"; l.fillRect(px - z, py - 1, z * 2, 2); l.fillRect(px - z + 2, py - 3, z * 2 - 4, 4); l.fillStyle = "#b08450"; l.fillRect(px - z + 2, py - 3, z - 1, 1);
          }
          l.globalAlpha = 1;
        }
        static void gstArm(HtmlCanvas img, double x, double y, int slv, double mid, double al) {   // a hand with its upper left corner at x, y and the sleeve up from it; `mid`: where the middle of the cuff is
          l.globalAlpha = al; var S = SP["gstsleeve"][slv].n; x = Round(x); y = Round(y);
          for (double v = y - 24; v > -24; v -= 24) l.drawImage(S, x + mid - 29, v);
          l.drawImage(img, x, y); l.globalAlpha = 1;
        }
        static readonly string[] GST_CRUMBS = { "#ffe9c0", "#d8a868", "#ffffff", "#a8784a" }, GST_CAKE = { "#ffffff", "#ffc878", "#ff9ab8", "#b86a24" }, GST_EARTH = { "#e8d8b4", "#a87a48", "#ffffff" }, GST_DUST = { "#e8d8b4", "#a87a48", "#fff6da" }, GST_RINGS = { "#ffffff", "#ffd45a", "#ff8a5a" };
        static void gstAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var k = s.guest; var C = CONFIG.omen.guest; double x = X(k.x), y = Y(k.y); bool knife = k.i == 2;
          if (k.st == "hang" || k.st == "fall") {
            double u = k.st == "fall" ? k.t / C.fall : 0, up = k.st == "fall" ? (54 + 40 * Sin(Min(1, u * 2.4) * PI) * 0.4) * (1 - u * u) : 54 + 90 * Pow(1 - Min(1, k.t / 0.5), 2) + Sin(s.t * 3) * 3, sw = u != 0 ? 0 : Sin(s.t * 2.2) * 2.5;
            double al = (k.st == "fall" ? 0.7 + 0.3 * u : 0.62 * Min(1, k.t / 0.3)) * (knife ? 1 : gstNear(s, X, Y, x - 24, y - up - 104, x + 24, y - up));
            if (u > 0.3) { l.fillStyle = "#ffffff"; for (int i = 0; i < 6; i++) { l.globalAlpha = 0.5 * (u - 0.3); double o = knife ? (i - 2.5) * 30 : (i - 2.5) * 11; l.fillRect(Round(x + (knife ? Cos(k.a) * o : o)), Round(y - up - (knife ? 18 - Sin(k.a) * o : 116) - 30 - i % 3 * 9), 1, 30); } l.globalAlpha = 1; }
            if (knife) gstLay(x + sw, y - up, k.a, al); else gstStand(s, k, x + sw, y - up, al);
            foreach (var e in s.enemies) {   // they gape at it
              if (e.dead || e.under || e.id % 3 != 0 || !(e.gstU > s.t)) continue;
              double ex = Round(X(e.x)), ey = Round(Y(e.y - e.r) - 9 - Abs(Sin(s.t * 7 + e.phase)) * 3); l.fillStyle = "#2a1030"; l.fillRect(ex - 2, ey - 1, 4, 9); l.fillStyle = "#ffe27a"; l.fillRect(ex - 1, ey, 2, 4); l.fillRect(ex - 1, ey + 5, 2, 2);
            }
          }
          double hq = gstHands(k);
          if (hq > 0) {
            double top = knife ? 6 : k.i == 0 ? 98 : 96, u = k.st == "lift" ? Max(0, (k.t - 0.18) / (C.lift - 0.18)) : 0, rise = u * u * (H + 60), hy = y - top - 57 - (1 - hq) * (1 - hq) * (H * 0.8) - rise, al = gstNear(s, X, Y, x - 24, hy - 400, x + 24, y);
            if (k.st == "lift") {
              if (knife) gstLay(x, y - rise, k.a, al); else {
                foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "gst" && e.lasso.m == k.id) { var S = SP[ENEMIES[e.type].sprite]; int f = (int)(Floor(s.t * 10 + e.id) % 2); if (f < S.Count) l.drawImage(S[f].n, Round(X(e.x) - S[f].w / 2.0), Round(Y(e.y) - S[f].h / 2.0 - 6 - rise)); }
                gstStand(s, k, x, y - rise, al);
              }
            }
            gstArm(SP["gsthand"][k.st == "lift" ? 1 : 0].n, x - 27, hy, 0, 28, al);
          }
          bool gone = k.st == "rest" && k.n > 0 && k.n % 3 == 0 && k.t < 0.45;
          if (k.st == "sweep" || gone) {
            var P = SP["gstpalm"][(int)(Floor(s.t * 8) % 2)]; double px = X(k.hx) - (k.dir > 0 ? 62 : 14), py = Y(k.by) - 82 - (gone ? k.t * k.t / 0.2 * (H * 0.8 + 90) : 0) + Sin(k.t * 22) * 1.5, al = gstNear(s, X, Y, px + 10, py + 10, px + 66, py + 140);
            if (!gone) for (int i = 0; i < 16; i++) { double b = (s.t * 3 + i * 0.37) % 1, d = 6 + b * 40; l.globalAlpha = (1 - b) * 0.8; l.fillStyle = GST_CRUMBS[i % 4]; l.fillRect(Round(X(k.hx) + k.dir * d), Round(Y(k.by) + (i / 15.0 * 2 - 1) * 62 - Sin(b * PI) * 9), i % 3 != 0 ? 2 : 3, 2); }
            gstArm(k.dir > 0 ? P.n : P.f, px, py, 1, k.dir > 0 ? 33 : 43, al);
          }
        }
        static void gstFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y), R = f.r * PPU;
          if (f.type == "gstate") {
            for (int i = 0; i < 14; i++) { double a = i * 2.399 + f.seed, d = (6 + i * 7 % 18) * e; l.globalAlpha = 1 - q; l.fillStyle = GST_CAKE[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y - 14 + Sin(a) * d * 0.8 - 12 * e + 20 * q * q), i % 3 != 0 ? 2 : 3, 2); }
            l.globalAlpha = 1; return;
          }
          if (f.type == "gstknife") {   // a slit, a flash along it, earth off to both sides
            double c = Cos(f.a), n = Sin(f.a);
            if (q < 0.4) { l.globalAlpha = 1 - q / 0.4; l.strokeStyle = "#ffffff"; l.lineWidth = 4 - Floor(q * 8); l.beginPath(); l.moveTo(x - c * R * 1.15, y - n * R * 1.15); l.lineTo(x + c * R * 1.15, y + n * R * 1.15); l.stroke(); }
            for (int i = 0; i < 36; i++) { double o = ((i * 37 + f.seed) % 36 / 35 * 2 - 1) * R, m = i % 2 != 0 ? 1 : -1, d = (12 + i * 13 % 20) * e; l.globalAlpha = 1 - q; l.fillStyle = GST_EARTH[i % 3]; l.fillRect(Round(x + c * o - n * m * d), Round(y + n * o + c * m * d - Sin(q * PI) * 8), i % 3 != 0 ? 2 : 3, 2); }
            l.globalAlpha = 1; return;
          }
          bool spoon = f.type == "gstspoon";
          for (int j = 0; j < (spoon ? 3 : 1); j++) { double u = Min(1, e * 1.25 - j * 0.2); if (u <= 0) continue; l.globalAlpha = (1 - q) * (1 - j * 0.2); l.strokeStyle = GST_RINGS[j]; l.lineWidth = 3 - j * 0.5 - q; l.beginPath(); l.arc(x, y, Max(1, R * u), 0, PI * 2); l.stroke(); }
          if (!spoon) for (int i = 0; i < 4; i++) {   // the ground cracks from each tine
            double px = x + (i - 1.5) * 15.3; l.globalAlpha = 1 - q * q; l.strokeStyle = "#24101c"; l.lineWidth = 2;
            for (int j = 0; j < 3; j++) { double a = (j - 1) * 0.8 + (i < 2 ? PI : 0) + hash(i * 3 + j, 71 + f.seed) * 0.6, d = (10 + 12 * hash(i * 3 + j, 73 + f.seed)) * Min(1, e * 2); l.beginPath(); l.moveTo(px, y); l.lineTo(px + Cos(a) * d * 0.5, y + Sin(a) * d * 0.5 + 2); l.lineTo(px + Cos(a) * d, y + Sin(a) * d); l.stroke(); }
          }
          for (int i = 0; i < 26; i++) { double a = i * 2.399 + f.seed, d = R * (0.35 + i * 31 % 17 / 17.0 * 0.7) * e; l.globalAlpha = 1 - q; l.fillStyle = GST_DUST[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d - Sin(q * PI) * (8 + i * 13 % 14)), i % 3 != 0 ? 2 : 4, i % 3 != 0 ? 2 : 3); }
          l.globalAlpha = 1;
        }
    }
}
