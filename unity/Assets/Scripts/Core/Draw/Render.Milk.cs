// render.js: Крынка молока (C371): mlkPic, mlkPaint, mlkGround, mlkLip, mlkSunk, mlkOver, mlkDip, mlkWade, mlkAir, mlkFx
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
        // `mlkGround`: the river, milk between banks of kissel, lit as a soft low roll on either side; its picture is kept (`mlkPics`) and painted anew only while it
        // grows, turns to butter or dries. `mlkOver`: a piece of it once more; `mlkLip`: the kissel round the feet of whoever is stuck in it; `mlkDip`: who is afloat in the milk; `mlkWade`: the hero in it; `mlkAir`: the jug over
        // his shoulder, those it spits out, in the air
        static readonly byte[][] MLK_JAM = { new byte[] { 0x5e, 0x10, 0x28 }, new byte[] { 0x92, 0x1e, 0x3c }, new byte[] { 0xc4, 0x34, 0x54 }, new byte[] { 0xe6, 0x5c, 0x76 }, new byte[] { 0xff, 0x92, 0x9e }, new byte[] { 0xff, 0xd4, 0xd4 } };
        static readonly byte[][] MLK_WET = { new byte[] { 0x9c, 0xac, 0xd2 }, new byte[] { 0xce, 0xd8, 0xee }, new byte[] { 0xee, 0xf1, 0xf9 }, new byte[] { 0xff, 0xff, 0xff } };
        static readonly byte[][] MLK_FAT = { new byte[] { 0xb8, 0x78, 0x1c }, new byte[] { 0xf0, 0xbc, 0x3c }, new byte[] { 0xff, 0xdc, 0x62 }, new byte[] { 0xff, 0xf2, 0xa4 } };
        sealed class MlkPic { public MilkRiver k; public int n, w, h; public double x, y; public HtmlCanvas c; public Ctx2D g; public float[] D, up, S, age; public short[] at; public string sig; }
        static readonly List<MlkPic> mlkPics = new List<MlkPic>();
        static MlkPic mlkPic(MilkRiver k) {   // which point of it is the nearest to each pixel, and how far
          var C = CONFIG.props.milk; var P = k.P; double sq = C.squash; int R = (int)Ceil((C.w + C.bank) * PPU * 1.12) + 2, n = P.Count;
          var q = mlkPics.Find(o => o.k == k); if (q != null && q.n == n) return q;
          if (q == null) { q = new MlkPic { k = k, c = new HtmlCanvas(), sig = "" }; mlkPics.Add(q); if (mlkPics.Count > 4) mlkPics.RemoveAt(0); }
          double x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; foreach (var p in P) { x0 = Min(x0, p[0]); x1 = Max(x1, p[0]); y0 = Min(y0, p[1]); y1 = Max(y1, p[1]); }
          q.n = n; q.sig = ""; q.x = x0; q.y = y0; q.w = (int)Ceil((x1 - x0) * PPU) + R * 2 + 1; q.h = (int)Ceil((y1 - y0) * PPU) + R * 2 + 1; q.c.width = q.w; q.c.height = q.h; q.g = q.c.getContext("2d");
          int N = q.w * q.h, m = (n - 1) * 3 + 1; q.D = new float[N]; for (int o = 0; o < N; o++) q.D[o] = 1e9f; q.at = new short[N]; q.up = new float[N]; q.S = new float[m]; q.age = new float[m];
          for (int j = 0; j < m; j++) {
            int i = Math.Min(n - 1, j / 3); var a = P[i]; var b = P[Math.Min(n - 1, i + 1)]; double u = j / 3.0 - i, x = (a[0] + (b[0] - a[0]) * u - x0) * PPU + R, y = (a[1] + (b[1] - a[1]) * u - y0) * PPU + R; q.S[j] = (float)(a[2] + (b[2] - a[2]) * u); q.age[j] = (float)(a[3] + (b[3] - a[3]) * u);
            double ry = Ceil(R * sq);
            for (int v = (int)Max(0, Round(y) - ry), ve = (int)Min(q.h - 1, Round(y) + ry); v <= ve; v++) {
              double dy = (v - y) / sq, w = Sqrt(Max(0, R * R - dy * dy)); int ua = (int)Max(0, Round(x - w)), ub = (int)Min(q.w - 1, Round(x + w));
              for (int e = ua, o = v * q.w + ua; e <= ub; e++, o++) { double dx = e - x, d = dx * dx + dy * dy; if (d < q.D[o]) { q.D[o] = (float)d; q.at[o] = (short)j; q.up[o] = (float)-(dx * 0.42 + dy * 0.9); } }
            }
          }
          for (int o = 0; o < N; o++) if (q.D[o] < 1e8) { q.D[o] = (float)Sqrt(q.D[o]); q.up[o] = q.D[o] > 0.01 ? (float)((double)q.up[o] / q.D[o]) : 0; }
          return q;
        }
        static void mlkPaint(MilkRiver k, MlkPic q) {
          var C = CONFIG.props.milk; int m = q.S.Length; double W = C.w * PPU, B = C.bank * PPU, fat = k.st == "butter" ? k.t / 0.6 : k.st == "dry" && k.fat ? 9 : 0; bool grown = k.age - q.age[m - 1] >= C.grow;
          var sig = k.st + (grown ? "" : k.age.ToString("R")) + (k.st == "dry" || k.st == "butter" && fat < 1.3 ? "|" + k.t.ToString("R") : ""); if (sig == q.sig) return; q.sig = sig;
          var img = q.g.createImageData(q.w, q.h); var D = img.data; var gw = new float[m]; var gb = new float[m]; double Lk = Or(q.S[m - 1], 1);
          for (int j = 0; j < m; j++) {
            double g = Max(0, Min(1, (k.age - q.age[j]) / C.grow)); g = 1 - (1 - g) * (1 - g);
            if (k.st == "dry") g *= Max(0, Min(1, 1.35 - k.t / C.gone * 1.35 - (1 - q.S[j] / Lk) * 0.35 + 0.35 * (1 - k.t / C.gone)));
            gw[j] = (float)(W * g); gb[j] = (float)(B * g * (1 + 0.13 * Sin(q.S[j] * 0.23 + k.seed * 9) + 0.05 * Sin(q.S[j] * 0.37 + k.seed * 5)));
          }
          for (int o = 0, N = q.w * q.h; o < N; o++) {
            double d = q.D[o]; if (d > 1e8) continue;
            int j = q.at[o]; double w = gw[j], b = gb[j]; if (d >= w + b || w < 1) continue;
            double Li = q.up[o]; byte[] col;
            if (d >= w) {
              double u = (d - w) / b, v = 0.5 + (u * 2 - 1) * Li * 0.62 + (1 - Abs(u * 2 - 1)) * 0.16;
              bool shine = (Li > 0.2 ? u > 0.5 && u < 0.68 : Li < -0.2 && u > 0.24 && u < 0.4) && (q.S[j] + k.seed * 20) % 13 < 9;   // a wet streak along it
              col = d >= w + b - 1.1 ? MLK_JAM[0] : u < 0.1 ? MLK_JAM[1] : shine ? MLK_JAM[5] : MLK_JAM[v > 0.82 ? 4 : v > 0.52 ? 3 : v > 0.3 ? 2 : 1];
            } else {
              var F = fat > 0 && q.S[j] < fat * Lk * 1.05 ? MLK_FAT : MLK_WET; int x = o % q.w, y = (o - x) / q.w;
              col = Li > 0.2 && d > w - 3 ? F[0] : d > w - 1.6 ? F[1] : Li > -0.1 && d > w - 6 ? F[1] : F == MLK_FAT ? F[hash(x >> 2, y >> 1) > 0.7 ? 1 : hash(x >> 1, y >> 1) > 0.55 ? 3 : 2] : F[d > w * 0.55 ? 2 : 3];
            }
            D[o * 4] = col[0]; D[o * 4 + 1] = col[1]; D[o * 4 + 2] = col[2]; D[o * 4 + 3] = 255;
          }
          q.g.putImageData(img, 0, 0);
        }
        static void mlkGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.milk; double R = Ceil((C.w + C.bank) * PPU * 1.12) + 2;
          foreach (var k in s.mlks) {
            if (k.P.Count < 2) continue;
            var pic = mlkPic(k); mlkPaint(k, pic); l.drawImage(pic.c, Round(X(pic.x)) - R, Round(Y(pic.y)) - R);
            if (k.st == "dry") continue;
            double Lk = k.P[k.P.Count - 1][2], run = s.freezeT > 0 ? 0 : k.age * C.flow;
            void put(double S, double o, double w, string col) { var (px, py, ax, ay) = mlkAt(k, S); l.fillStyle = col; l.fillRect(Round(X(px + ay * o)), Round(Y(py - ax * o * C.squash)), w, 1); }
            double wide(double S) { int i = (int)Min(k.P.Count - 1, Ceil(S / C.gap)); return Min(1, (k.age - k.P[i][3]) / C.grow); }
            if (k.st == "butter") {   // a golden shine runs over it
              for (int i = 0, n = (int)Floor(Lk / 7); i < n; i++) { double S = (i + 0.5) * 7, tw = Sin(s.t * 9 + i * 2.4); if (tw > 0.2 && S < k.t / 0.6 * Lk) { var (bx, by, _, _) = mlkAt(k, S); double px = Round(X(bx) + (i * 37 % 17 - 8)), py = Round(Y(by) + (i * 29 % 13 - 6)); l.fillStyle = "#ffffff"; l.fillRect(px - 1, py, 3, 1); l.fillRect(px, py - 1, 1, 3); } }
              continue;
            }
            for (int i = 0, n = (int)Ceil(Lk / 19); i < n; i++) {   // ripples, bowed the way it runs
              double S = (i * 19 - run) % Lk; if (S < 0) S += Lk; if (wide(S) < 0.9) continue;
              for (int j = -4; j <= 4; j++) { double e = S - 5 + Abs(j) * 1.5; if (e > 0 && e < Lk) { put(e, j * 1.75, 3, "#8ea2d4"); put(e + 1.2, j * 1.75, 3, "#ccd7ee"); } }
            }
            for (int i = 0, n = (int)Ceil(Lk / 9); i < n; i++) {   // foam and swirls of pink off the banks, carried along
              double S = (i * 9 + (i * 53 % 11) * 0.7 - run * 1.12) % Lk; if (S < 0) S += Lk; if (wide(S) < 0.95) continue;
              double d = i % 2 != 0 ? 1 : -1, o = d * (3.5 + (i * 31 % 13) / 13.0 * 3.6); put(S, o, 3, i % 3 != 0 ? "#ffc4cf" : "#8fa2d0"); put(S + 1.8, o + d * 0.5, 2, i % 3 != 0 ? "#ffdfe4" : "#c2cfea");
            }
            var (mx, my, ux, uy) = mlkAt(k, 0); double x = X(mx), y = Y(my), kick = Max(0, 1 - (k.age - k.spat) / 0.25);   // it wells up at the mouth
            for (int i = 0; i < 12; i++) { double a = i / 12.0 * PI * 2 + s.t * 5, r = (4 + i % 3 * 3.2) * (1 + kick * 0.35); l.fillStyle = i % 3 == 0 ? "#ffffff" : i % 3 == 1 ? "#93a5d2" : "#ffc4cf"; l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * 0.75), 2, 1); }
            for (int i = 0; i < 5; i++) { double q = (s.t * 2.2 + i / 5.0) % 1, px = x + ux * (4 + q * (12 + kick * 10)) + uy * (i - 2) * 4, py = y + uy * (4 + q * (12 + kick * 10)) - ux * (i - 2) * 3.4 - Sin(q * PI) * (7 + kick * 9); l.fillStyle = i % 2 != 0 ? "#ffffff" : "#dbe4f6"; l.fillRect(Round(px), Round(py), 2, 2); }
          }
        }
        static void mlkLip(Game s, Foe a, double sx, double sy) {   // stuck: the kissel clings to his feet
          double w = Max(4, Round(a.r * PPU * 0.75)), u = Round(Sin(s.t * 7 + a.phase) * 1.2);
          pxEllipse(l, sx, sy + 1, w + 2, 2.6, "#921e3c"); pxEllipse(l, sx, sy, w + 1, 2, "#e65c76"); l.fillStyle = "#ffb0b8"; l.fillRect(sx - w + 1, sy - 1, 3, 1);
          l.fillStyle = "#c43454"; l.fillRect(sx - 3, sy - 3 - u, 2, 3 + u); l.fillRect(sx + 2, sy - 3 + u, 2, 3 - u);
        }
        static double mlkSunk(Foe a, double szh) => Round((szh * -0.16 + a.r * 0.6 * PPU) * Min(1, a.lasso.t / 0.15));   // its feet a third of its height under the milk
        static void mlkOver(MilkRiver k, Func<double, double> X, Func<double, double> Y, double x, double y, double w, double h) {   // the river once more, over what is under it: the x, y, w, h of the screen
          var C = CONFIG.props.milk; var q = mlkPic(k); double R = Ceil((C.w + C.bank) * PPU * 1.12) + 2, ox = Round(X(q.x)) - R, oy = Round(Y(q.y)) - R, x0 = Max(x, ox), y0 = Max(y, oy), x1 = Min(x + w, ox + q.w), y1 = Min(y + h, oy + q.h);
          if (x1 > x0 && y1 > y0) l.drawImage(q.c, x0 - ox, y0 - oy, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
        }
        static void mlkDip(Game s, Foe a, Func<double, double> X, Func<double, double> Y, double sx, double wl, double w, double S) {   // the milk over all of him below the line of it, and the ring he makes
          var k = s.mlks.Find(o => o.id == a.lasso.m); if (k == null) return;
          mlkOver(k, X, Y, sx - w - 8, wl, w * 2 + 16, S + 6); l.fillStyle = "#8fa2d0"; l.fillRect(sx - w + 2, wl, w * 2 - 4, 1);
          double q = (s.t * 2 + a.phase) % 1, d = Round(w + 1 + q * 4); l.globalAlpha = 1 - q; l.fillStyle = "#8fa2d0"; l.fillRect(sx - d, wl + 1, 2, 1); l.fillRect(sx + d - 2, wl + 1, 2, 1); l.globalAlpha = 1;
          if (Sin(s.t * 11 + a.phase * 3) > 0.3) { l.fillStyle = "#ffffff"; double e = a.id % 2 != 0 ? 1 : -1; l.fillRect(sx + e * (w - 1), wl - 4, 2, 2); l.fillRect(sx + e * (w + 2), wl - 2, 1, 1); }
        }
        static void mlkAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.props.milk; var h = s.hero;
          foreach (var e in s.enemies) {   // spat out, head over heels, milk flying off them
            var L = e.lasso; if (L == null || e.dead || L.ph != "mlkfly") continue;
            var es = SP[ENEMIES[e.type].sprite][0]; double kf = Min(1, L.t / L.air), x = X(e.x), y = Y(e.y) - lassoLift(e);
            for (int j = 8; j >= 1; j--) {
              double q = kf - j * 0.05; if (q <= 0) continue;
              double px = X(L.x0 + (L.x1 - L.x0) * q), py = Y(L.y0 + (L.y1 - L.y0) * q) - GOAT_PEAK * 4 * q * (1 - q); l.globalAlpha = 1 - j * 0.09;
              for (int m = -1; m <= 1; m++) { double z = j > 5 ? 1 : j > 2 ? 2 : 3; l.fillStyle = m != 0 ? "#dbe4f6" : "#ffffff"; l.fillRect(Round(px + m * (3 + (j * 7 + e.id) % 4)), Round(py + ((j * 5 + m * 3 + e.id) % 7) - 3 + j * 0.8), z, z); }
            }
            l.globalAlpha = 1;
            var im = Floor(L.t * 14) % 2 != 0 ? es.f : es.n; double ang = Floor(L.t * 16) * PI / 2 * (L.ux < 0 ? -1 : 1);
            l.save(); l.translate(Round(x), Round(y)); l.rotate(ang); l.drawImage(im, -Floor(es.w / 2.0), -Floor(es.h / 2.0)); l.restore();
          }
          var k = s.mlks.Find(o => o.st == "pour"); if (k == null || h.hp <= 0) return;
          double tx = X(k.x), ty = Y(k.y), hx = X(h.x), hy = Y(h.y) - heroUp(s), d = tx - hx > 2 ? 1 : tx - hx < -2 ? -1 : -Or(h.facing, 1), jx = Round(hx + d * 9), jy = Round(hy - 13), f = Floor(s.t * 9) % 4, x0 = jx + d * 11, y0 = jy + 5;
          for (int j = 0, n = (int)Max(8, Ceil(Hypot(tx - x0, ty - y0) / 1.5)); j <= n; j++) {   // the stream out of it
            double q = j / (double)n, x = x0 + (tx - x0) * q, y = y0 + (ty - y0) * q * q, w = 3 + (Floor(j / 2.0 - s.t * 30) % 3 == 0 ? 1 : 0); l.fillStyle = "#c4d0ea"; l.fillRect(Round(x) - 1, Round(y), w + 1, 2); l.fillStyle = "#ffffff"; l.fillRect(Round(x) - 1, Round(y), w - 1, 2);
          }
          for (int i = 0; i < 6; i++) { double q = (s.t * 3.4 + i / 6.0) % 1, a = i * 2.4 + k.seed * 6; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#dbe4f6"; l.fillRect(Round(tx + Cos(a) * q * 11), Round(ty + Sin(a) * q * 6 - Sin(q * PI) * 8), 2, 2); }
          spr("mlkjug", f == 3 ? 1 : f, jx, jy, d > 0);
          double left = 1 - k.L / k.len, bw = 16; l.fillStyle = "#0e1436"; l.fillRect(jx - bw / 2 - 1, jy - 16, bw + 2, 4); l.fillStyle = "#ffffff"; l.fillRect(jx - bw / 2, jy - 15, Round(bw * left), 2);   // how much is left in it
        }
        static void mlkWade(Game s, Func<double, double> X, Func<double, double> Y, double sx, double sy) {   // he stands in it to the ankles; white on his lip while he drinks
          var h = s.hero; var k = s.mlks.Find(o => (o.st == "pour" || o.st == "run") && mlkNear(o, h.x, h.y + CONFIG.bog.foot).d < CONFIG.props.milk.w - 1); if (k == null || h.fly != null) return;
          mlkOver(k, X, Y, sx - 16, sy, 32, 12); l.fillStyle = "#8fa2d0"; l.fillRect(sx - 7, sy, 14, 1);
          double q = s.t * 1.6 % 1, d = Round(10 + q * 5); l.globalAlpha = 1 - q; l.fillStyle = "#8fa2d0"; l.fillRect(sx - d, sy + 3, 3, 1); l.fillRect(sx + d - 3, sy + 3, 3, 1); l.fillRect(sx - d + 3, sy + 7, 3, 1); l.fillRect(sx + d - 6, sy + 7, 3, 1); l.globalAlpha = 1;
        }
        static void mlkFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double x = Round(X(f.x)), y = Round(Y(f.y)), k = f.t / f.life, e = 1 - (1 - k) * (1 - k); bool up = f.type == "mlkspit"; double R = up ? 15 : f.r * PPU * 0.8;
          if (f.type == "mlksip") {   // a drop for him, and a little strength
            double d = f.n % 2 != 0 ? 1 : -1, px = x + d * Round(9 + 3 * e), py = y - 6 - Round(16 * e); l.globalAlpha = Min(1, (1 - k) * 2.5);
            l.fillStyle = "#0e1436"; l.fillRect(px - 3, py - 1, 7, 5); l.fillRect(px - 2, py - 3, 5, 8); l.fillStyle = "#ffffff"; l.fillRect(px - 2, py, 5, 3); l.fillRect(px - 1, py - 2, 3, 6); l.fillStyle = "#c4d0ea"; l.fillRect(px + 1, py + 1, 1, 2);
            l.fillStyle = "#8af06a"; l.fillRect(px + 5, py - 1, 5, 1); l.fillRect(px + 7, py - 3, 1, 5); l.globalAlpha = 1; return;
          }
          l.globalAlpha = Min(1, (1 - k) * 2);
          if (!up) for (int i = 0; i < 26; i++) { double a = i / 26.0 * PI * 2; l.fillStyle = i % 3 != 0 ? "#ffffff" : "#a9b8de"; l.fillRect(Round(x + Cos(a) * R * e), Round(y + Sin(a) * R * e * 0.6), 2, 1); }
          for (int i = 0; i < 16; i++) {
            double a = i * 2.399 + f.seed, d = (0.3 + (i * 31 % 17) / 17.0 * 0.8) * R * e, z = Sin(Min(1, k * 1.1) * PI) * (up ? 14 + i * 13 % 16 : 8 + i * 13 % 9), r = i % 3 == 0 ? 3 : 2; l.fillStyle = "#8fa2d0"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.6 - z) + 1, r, r); l.fillStyle = "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.6 - z), r, r);
          }
          l.globalAlpha = 1;
        }
    }
}
