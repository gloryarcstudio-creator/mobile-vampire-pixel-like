// render.js: испытание «Кто кого перетянет» (C395): kntGround, kntFoe, kntLine, kntAir, kntMuddy, kntClods, kntFx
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
        // «Кто кого перетянет» (Sim.Tug.cs). `kntGround`: the puddle, and two chalk lines: the rag over his, and he has won, over theirs, and he is in the mud; `kntFoe`: one of the gang at the rope: it leans back, draws in, heaves, sits down, hops
        // for joy, flies into the puddle, is up to the waist in it; `kntAir`: over the crowd, the rope with the rag on its middle, what they shout, arrowheads at his feet: whither to run now; `kntFx`: mud flying, dust
        static readonly string[] KNT_ROPE = { "#2a1608", "#f2d8a0", "#d6ac6a", "#a0723a", "#d6ac6a" }, KNT_CLOD = { "#24140c", "#94683a", "#c89c62", "#6e4826" };
        static readonly double[][] KNT_BLOT = { new double[] { -5, -9, 4, 0 }, new double[] { 2, -12, 3, 1 }, new double[] { -1, -3, 5, 2 }, new double[] { 4, -5, 3, 3 }, new double[] { -6, 2, 4, 4 }, new double[] { 2, 3, 4, 5 } };
        static readonly (double r, double w, string c, double k)[] KNTPLOPR = { (24, 3, "#c89c62", 0.7), (17, 2, "#f0d8a8", 0.7) }, KNTFLOPR = { (42, 5, "#4a2c18", 0.75), (42, 3, "#c89c62", 0.75), (28, 2, "#f0d8a8", 0.75) };
        static void kntGround(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.knt; var R = s.knt;
          foreach (var f in s.fx) if (f.type == "kntdry") spr("kntmud", f.t < f.life * 0.5 ? 1 : 0, X(f.x), Y(f.y), false);
          if (R == null) return;
          double x = X(R.x), y = Y(R.y), u = C.half - C.pool - C.edge;
          if (R.st == "rest" || R.st == "cue" || R.st == "heave" || R.st == "sit") for (int k = 0; k < 2; k++) {
            double a = k == 0 ? R.a : R.b, vx = Cos(a), vy = Sin(a); string c = k == 0 ? "150,220,255" : "255,140,120";
            for (int i = -8; i <= 8; i++) { l.fillStyle = "rgba(" + c + "," + (i % 2 != 0 ? "0.35" : "0.75") + ")"; l.fillRect(Round(x + (vx * u - vy * i * 1.1) * PPU) - 1, Round(y + (vy * u + vx * i * 1.1) * PPU) - 1, 3, 2); }
          }
          spr("kntmud", R.st == "call" && R.t < 0.12 ? 0 : R.st == "call" && R.t < 0.26 ? 1 : 2 + (int)Floor(s.t * 2.5) % 2, x, y, false);
        }
        static void kntFoe(Game s, Foe a, double sx, double sy, double szh, bool ice) {
          var R = s.knt; var C = CONFIG.knt; var L = a.lasso; if (R == null) return;
          bool flip = T(L.k) ? L.i % 2 == 1 : R.x < a.x; var (fs, im) = vltPic(a, ice, flip); double foot = Round(sy + szh / 2 - 1), sd = R.x < a.x ? 1 : -1, t = ice ? 0 : s.t, lean = 0.2 + Sin(t * 5 + L.i) * 0.04, up = 0, back = 0;
          if (L.k == 3) {   // in he goes
            double q = Max(0, Min(1, L.t / L.air)); lean = L.t < 0 ? -0.3 : -Round(q * 12) / 12 * PI * 1.5; up = Sin(q * PI) * 20;
          } else if (L.k == 4) {   // up to the waist
            l.drawImage(im, Round(sx - fs.w / 2.0), Round(foot - fs.h * 0.62 + Sin(t * 7 + L.i * 2)));
            double w = Round(fs.w * 0.5) + 2; pxEllipse(l, Round(sx), foot + 3, w + 2, Round(fs.h * 0.26) + 2, KNT_CLOD[0]); pxEllipse(l, Round(sx), foot + 3, w, Round(fs.h * 0.26), KNT_CLOD[3]); l.fillStyle = KNT_CLOD[2]; l.fillRect(Round(sx) - 5, foot + 1, 5, 1); l.fillRect(Round(sx) + 3, foot + 3, 3, 1);
            return;
          } else if (R.st == "cue") { lean = 0.2 - 0.42 * Min(1, R.t / (C.cue * 0.8)); back = -2; }
          else if (R.st == "heave") { lean = 0.5 + 0.06 * Sin(t * 40 + L.i); back = 2; }
          else if (R.st == "sit") { double q = Min(1, R.t / 0.18), z = Max(0, (R.t - C.sit + 0.25) / 0.25); lean = (0.5 + 0.9 * q) * (1 - z) + 0.2 * z; up = Sin(q * PI) * 6; back = 3 * (1 - z); }
          else if (R.st == "lost") { lean = 0.1 * Sin(t * 13 + L.i); up = Abs(Sin(t * 11 + L.i * 1.3)) * 8; }
          pxEllipse(l, Round(sx), foot, Round(fs.w * 0.42), 2, "rgba(10,6,20,0.45)");
          l.save(); l.translate(Round(sx + sd * back), Round(foot - up)); l.rotate(sd * lean); l.drawImage(im, -Floor(fs.w / 2.0), -fs.h + 2); l.restore();
          if (!ice && (R.st == "heave" || R.st == "rest" && R.t < 0.2)) { l.fillStyle = "rgba(236,222,196,0.8)"; for (int i = 0; i < 3; i++) l.fillRect(Round(sx - sd * (4 + i * 4)), foot - (Floor(s.t * 20) + i) % 3 * 2, 3, 2); }   // their heels plough the ground
          if (!ice && R.st == "sit" && !T(L.k)) dazeStars(Round(sx + sd * fs.h * 0.4), foot - 11, s.t * 5 + L.i, 1);
        }
        static void kntLine(List<(double x, double y)> P, double drop) {   // the rope along these points: its edge, then its twist
          for (int pass = 0; pass < 2; pass++) {
            int n = 0;
            for (int i = 1; i < P.Count; i++) {
              double x0 = P[i - 1].x, y0 = P[i - 1].y, x1 = P[i].x, y1 = P[i].y, m = Max(1, Round(Hypot(x1 - x0, y1 - y0) / 2));
              for (int j = 0; j < m; j++, n++) { double x = Round(x0 + (x1 - x0) * j / m), y = Round(y0 + (y1 - y0) * j / m - drop); if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue; if (pass > 0) { l.fillStyle = KNT_ROPE[1 + n % 4]; l.fillRect(x - 1, y - 1, 3, 3); } else { l.fillStyle = KNT_ROPE[0]; l.fillRect(x - 2, y - 2, 5, 5); } }
            }
          }
        }
        static void kntAir(Game s, Func<double, double> X, Func<double, double> Y) {
          var C = CONFIG.knt; var R = s.knt; var h = s.hero; double hx = X(h.x), hy = Y(h.y), ca = Cos(R.a), sa = Sin(R.a); var G = new List<Foe>(); foreach (var e in s.enemies) if (kntOwn(s, e) && !e.dead && e.lasso.m == R.id) G.Add(e);
          G.Sort((p, q) => p.lasso.i.CompareTo(q.lasso.i));
          if (R.st == "lie" || G.Count == 0) return;
          bool call = R.st == "call"; var far = new List<(double x, double y)>();
          foreach (var e in G) { var (x, y) = call ? kntAt(R, e.lasso.i) : (e.x, e.y); far.Add((X(x) + (R.x < x ? -3 : 3), Y(y) + (R.st == "sit" ? 4 : 0))); }
          var z = far[far.Count - 1]; double cb = Cos(R.b), sb = Sin(R.b); (double x, double y) t0 = (z.x + cb * 9, z.y + sb * 7 + 4), t1 = (z.x + cb * 15, z.y + sb * 11 + 7);
          if (R.st == "won") { double x = X(R.x), y = Y(R.y); kntLine(new List<(double x, double y)> { (hx - ca * 2, hy - 2), (hx - ca * 12, hy + 6 - sa * 8), (x + ca * 12, y + sa * 9) }, 0); return; }
          if (R.st == "lost") { var Q = new List<(double x, double y)> { (X(R.x) + cb * 14, Y(R.y) + sb * 10) }; Q.AddRange(far); Q.Add(t0); Q.Add(t1); kntLine(Q, 0); return; }
          double d = Hypot(h.x - R.x, h.y - R.y), sag = 1 + Min(18, Max(0, R.A - d) * 1.6), shake = R.st == "heave" ? 1.6 : R.st == "cue" ? 0.7 : 0, ax = hx - ca * 4, ay = hy - 1; var P = new List<(double x, double y)> { (hx + ca * 15, hy + sa * 11 + 7), (hx + ca * 8, hy + sa * 6 + 3) }; var F = far[0];
          for (int i = 0; i <= 14; i++) { double u = i / 14.0; P.Add((ax + (F.x - ax) * u, ay + (F.y - ay) * u + 4 * u * (1 - u) * sag + Sin(s.t * 70 + u * 11) * shake * Sin(u * PI))); }
          double drop = call ? Pow(1 - Min(1, R.t / 0.35), 2) * 130 : 0; var N = P[9];
          for (int i = 1; i < far.Count; i++) P.Add(far[i]); P.Add(t0); P.Add(t1);
          kntLine(P, drop);
          spr("kntrib", (int)Floor(s.t * (R.st == "heave" ? 16 : 7)) % 4, Round(N.x), Round(N.y - drop) + 5, false);
          if (call) return;
          bool cue = R.st == "cue" || R.st == "heave" && R.t < C.late; int go = R.st == "sit" ? 2 : R.st == "rest" ? 1 : 0;   // whither to run now: to the puddle as they draw it in, else away from it
          if (cue || go > 0) for (int i = 0; i < 3; i++) {
            double sg = cue ? -1 : 1, q = (i + s.t * (go == 1 ? 1.6 : 3) % 1) / 3, ux = ca * sg, uy = sa * sg, r = 13 + q * 30, x = hx + ux * r, y = hy + uy * r + 5, al = Min(Min(1, q * 5), (1 - q) * 3) * (go == 1 ? 0.6 : 1);
            for (int pass = 0; pass < 2; pass++) { l.fillStyle = pass > 0 ? $"rgba({(cue ? "255,226,90" : go == 2 ? "130,255,130" : "210,240,255")},{(0.95 * al).toFixed(3)})" : $"rgba(30,16,10,{(0.55 * al).toFixed(3)})"; for (int j = 0; j < 6; j++) for (int sd = j > 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(x - ux * j * 1.4 - uy * sd * j * 1.6) - 1, Round(y - uy * j * 1.4 + ux * sd * j * 1.6) - (pass > 0 ? 1 : 0), 3, 3); }
          }
          int w = R.st == "cue" ? (R.t < C.cue * 0.3 ? 0 : R.t < C.cue * 0.62 ? 1 : 2) : R.st == "heave" || R.st == "rest" && R.t < 0.15 && T(R.n) && T(R.d) ? 3 : R.st == "sit" && R.t < 0.9 ? 4 : -1; var m = far[far.Count >> 1];
          if (w >= 0) { double sw = SP["kntword"][w].w, jx = w == 3 ? Round(Sin(s.t * 55) * 1.5) : 0; spr("kntword", w, Round(Max(sw / 2 + 3, Min(W - sw / 2 - 3, m.x))) + jx, Round(Max(94, Min(H - 30, m.y - 30))), false); }
        }
        static void kntMuddy(Game s, Func<double, double> X, Func<double, double> Y) {   // blots on him, dripping
          var h = s.hero; double q = Min(1, (s.kntMud - s.t) / 0.4), x = Round(X(h.x)), y = Round(Y(h.y)); l.globalAlpha = q;
          foreach (var B in KNT_BLOT) { double u = B[0], v = B[1], w = B[2], k = B[3]; l.fillStyle = KNT_CLOD[0]; l.fillRect(x + u - 1, y + v - 1, w + 2, 5); l.fillStyle = KNT_CLOD[k % 2 != 0 ? 3 : 1]; l.fillRect(x + u, y + v, w, 3); double d = (s.t * 1.7 + k * 0.37) % 1; l.fillRect(x + u + 1, y + v + 3 + Round(d * 7), 1, 2); }
          l.globalAlpha = 1;
        }
        static void kntClods(double x, double y, double r, double q, int n, double seed, double up) { double e = 1 - (1 - q) * (1 - q); for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + hash(seed, i), d = r * (0.45 + 0.6 * hash(seed + i, 4)) * e, z = Sin(Min(1, q * 1.1) * PI) * up * (0.5 + hash(i, 8)), g = i % 3 != 0 ? 3 : 5; l.globalAlpha = Min(1, (1 - q) * 2.6); l.fillStyle = KNT_CLOD[0]; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y + Sin(a) * d * 0.8 - z) - 1, g + 2, g + 2); l.fillStyle = KNT_CLOD[1 + i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.8 - z), g, g); } l.globalAlpha = 1; }
        static void kntRings(double x, double y, double e, double q, (double r, double w, string c, double k)[] L) { foreach (var (r0, w, c, k) in L) { double r = r0 * e; if (r > 2) { l.globalAlpha = 1 - q; l.strokeStyle = c; l.lineWidth = w; l.beginPath(); l.ellipse(x, y, r, r * k, 0, 0, PI * 2); l.stroke(); } } l.globalAlpha = 1; l.lineWidth = 1; }
        static void kntFx(Fx f, Func<double, double> X, Func<double, double> Y) {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          if (f.type == "kntplop") { kntRings(x, y, e, q, KNTPLOPR); kntClods(x, y, 24, q, 12, f.seed, 34); return; }
          if (f.type == "kntwave") { double r = f.r * PPU; kntRings(x, y, e, q, new[] { (r, 8.0, "#4a2c18", 1.0), (r, 4.0, "#c89c62", 1.0), (r * 0.82, 3.0, "#f0d8a8", 1.0), (r * 0.6, 2.0, "#94683a", 1.0) }); kntClods(x, y, r, q, 34, f.n, 44); return; }
          if (f.type == "kntflop") { kntRings(x, y, e, q, KNTFLOPR); kntClods(x, y, 38, q, 24, 7, 46); return; }
          if (f.type != "kntsit") return;
          for (int i = 0; i < f.n; i++) { double d = i * CONFIG.knt.gap * PPU, u = x + Cos(f.a) * d, v = y + Sin(f.a) * d + 8; for (int j = 0; j < 4; j++) { double g = Round(6 * (1 - q)); l.globalAlpha = 0.7 * (1 - q); if (g > 0) pxEllipse(l, Round(u + (j - 1.5) * 9 * e), Round(v - e * 5 * (1 + j % 2)), g, g, j % 2 != 0 ? "#e8dcc4" : "#c8b894"); } } l.globalAlpha = 1;
        }
    }
}
