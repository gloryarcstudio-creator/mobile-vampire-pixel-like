// render.js: испытание «Чехарда» (C368): vltIn, vltPic, vltHigh, vltTier, vltGround, vltMarks, vltBent, vltAir, vltFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in render.js
namespace Twilight.Core
{
    public static partial class Render
    {
        // «Чехарда» (Sim.Vault.cs). `vltGround`: chalk under each of them and where the leapers will come down, red if he stands there; the shadows of those in the air. `vltMarks`: over the crowd
        // and the night, the edge of that and a ring shrinking in it; arrowheads before the row the way it goes, red once it can turn no more. `vltBent`: a foe bent double, squeezed as another goes over its back. `vltAir`: over the crowd, those in the leap,
        // tumbling, in the heap. `vltFx`: dust, the slap when one lands on him, the heap coming down
        const double VLT_UP = 26;
        static List<Foe> vltIn(Game s, double k) => s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "vlt" && e.lasso.k >= k);
        static (SpriteImg fs, HtmlCanvas im) vltPic(Foe a, bool ice, bool flip) { var fs = SP[ENEMIES[a.type].sprite][0]; return (fs, a.flash > 0 ? (flip ? fs.wf : fs.wn) : ice ? icy(flip ? fs.f : fs.n) : flip ? fs.f : fs.n); }
        static double vltHigh(Lasso L) { double q = Max(0, Min(1, L.t / L.air)); return 4 * q * (1 - q) * (L.k == 2 ? VLT_UP : 20) + (L.k == 3 ? q * vltTier(L.i) : L.k == 4 ? vltTier(L.i) : 0); }
        static double vltTier(double i) => i < 3 ? 0 : i < 5 ? 9 : i < 6 ? 17 : i < 8 ? 3 : 24;   // how high it lies in the heap
        static void vltGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.vault; var R = s.vlt; var h = s.hero; double r = Round(C.reach * PPU * 0.62);
          foreach (var e in vltIn(s, 0)) if (e.lasso.k == 0 && R.st != "laugh") pxEllipse(l, Round(X(e.x)), Round(Y(e.y)) + 6, r, Round(r * 0.6), "rgba(255,240,190,0.17)");   // the way they have come: chalk under each of them
          foreach (var e in vltIn(s, 2)) {
            var L = e.lasso; double up = vltHigh(L), w = Max(3, Round(e.r * PPU * (0.9 - up * 0.012)));
            if (L.k == 2) {
              double x = Round(X(L.x1)), y = Round(Y(L.y1)) + 6; bool hot = Hypot(L.x1 - h.x, L.y1 - h.y) < C.reach + 6;
              pxEllipse(l, x, y, r, Round(r * 0.6), hot ? "rgba(255,80,40,0.34)" : "rgba(255,240,190,0.22)");
            }
            pxEllipse(l, Round(X(e.x)), Round(Y(e.y)) + Round(e.r * PPU * 0.6), w, Max(2, Round(w * 0.4)), "rgba(10,6,20,0.45)");
          }
        }
        static void vltMarks(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var C = CONFIG.vault; var R = s.vlt; var h = s.hero; double r = Round(C.reach * PPU * 0.62);
          if (R.st == "hop" && !R.miss || R.st == "line" && R.t > C.line * 0.5) {
            double vx = R.st == "line" ? h.x - R.hx : R.ux, vy = R.st == "line" ? h.y - R.hy : R.uy, v = Or(Hypot(vx, vy), 1), ux = vx / v, uy = vy / v;
            for (int i = 0; i < 4; i++) {
              double q = (i + s.t * 3 % 1) / 4, d = (14 + q * 52), x = X(R.hx + ux * d), y = Y(R.hy + uy * d) + 6, al = Min(Min(1, q * 5), (1 - q) * 3);
              for (int pass = 0; pass < 2; pass++) {
                l.fillStyle = pass != 0 ? $"rgba({(R.@lock ? "255,122,60" : "255,232,150")},{(0.95 * al).toFixed(3)})" : $"rgba(40,20,10,{(0.5 * al).toFixed(3)})";
                for (int j = 0; j < 6; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(x - ux * j * 1.3 - uy * sd * j * 1.5) - 1, Round(y - uy * j * 1.3 + ux * sd * j * 1.5) - (pass != 0 ? 1 : 0), 3, 2);
              }
            }
          }
          foreach (var e in vltIn(s, 2)) if (e.lasso.k == 2) {
            var L = e.lasso; double x = Round(X(L.x1)), y = Round(Y(L.y1)) + 6, q = Min(1, L.t / L.air); bool hot = Hypot(L.x1 - h.x, L.y1 - h.y) < C.reach + 6;
            for (int z = 0; z < 2; z++) {   // its edge, and a ring that shrinks to nothing as the leaper comes down
              double R0 = z == 0 ? r : r * (1 - q); int n = z == 0 ? 22 : 10;
              l.fillStyle = z == 0 ? hot ? "#ff6a3a" : "#fff0c0" : hot ? "#ffd25a" : "#ffe08a"; for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2; l.fillRect(Round(x + Cos(a) * R0) - 1, Round(y + Sin(a) * R0 * 0.6), 3, 1); }
            }
          }
        }
        static void vltBent(Game s, Foe a, double sx, double sy, double szh, bool ice, bool flip)
        {
          var R = s.vlt; var (fs, im) = vltPic(a, ice, flip); double foot = Round(sy + szh / 2 - 1); bool glad = R != null && R.st == "laugh";
          double dip = 0;
          if (!ice && !glad) foreach (var e in vltIn(s, 2)) if (e.lasso.k == 2) dip = Max(dip, 1 - Hypot(e.x - a.x, e.y - a.y) / 13);
          double ky = glad ? 1 + 0.12 * Sin(s.t * 26 + a.phase) : 0.74 - 0.18 * dip, kx = glad ? 1 : 1.1 + 0.1 * dip, up = glad ? Abs(Sin(s.t * 11 + a.phase)) * 7 : 0;
          pxEllipse(l, sx, foot, Round(fs.w * 0.42), 2, "rgba(10,6,20,0.45)");
          l.save(); l.translate(Round(sx), Round(foot - up)); if (!glad && fs.h > fs.w) l.rotate(flip ? -0.5 : 0.5); l.scale(kx, ky); l.drawImage(im, -Floor(fs.w / 2.0), -fs.h + 1); l.restore();   // one on two legs leans forward
          if (dip > 0.35) { l.fillStyle = "#fff2c0"; for (int sd = -1; sd <= 1; sd += 2) for (int i = 0; i < 2; i++) l.fillRect(Round(sx + sd * (fs.w * 0.62 + i * 3)), Round(foot - fs.h * ky * 0.8 + i * 2), 2, 1); }
          if (glad) { l.fillStyle = "#fff2c0"; double q = s.t * 5 + a.phase, y = Round(foot - fs.h - up - 3); for (int sd = -1; sd <= 1; sd += 2) l.fillRect(Round(sx + sd * (6 + Sin(q) * 1.5)), y, 1, 3); }
        }
        static void vltAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          vltMarks(s, X, Y);
          bool ice = s.freezeT > 0; var L = vltIn(s, 2);
          L.Sort((p, q) => { int c = (p.lasso.k > 2 ? 1 : 0).CompareTo(q.lasso.k > 2 ? 1 : 0); if (c == 0) c = vltTier(p.lasso.i).CompareTo(vltTier(q.lasso.i)); if (c == 0) c = p.y.CompareTo(q.y); return c != 0 ? c : p.id.CompareTo(q.id); });
          foreach (var e in L) {
            var P = e.lasso; double q = Max(0, Min(1, P.t / P.air)), up = vltHigh(P); bool flip = P.k == 2 ? P.x1 < P.x0 : P.i % 2 == 0; var (fs, im) = vltPic(e, ice, flip); double x = X(e.x), foot = Y(e.y) + e.r * PPU * 0.6;
            if (P.k == 2) {
              l.fillStyle = "#fff2c0";
              for (int j = 1; j < 7; j++) {   // the wind of it
                double u = q - j * 0.05; if (u <= 0) break;
                l.globalAlpha = 0.7 - j * 0.09; double px = X(P.x0 + (P.x1 - P.x0) * u), py = Y(P.y0 + (P.y1 - P.y0) * u) - 4 * u * (1 - u) * VLT_UP;
                for (int m = -1; m <= 1; m += 2) l.fillRect(Round(px + m * fs.w * 0.3), Round(py), 2, 2);
              }
              l.globalAlpha = 1;
              double lean = (P.x1 - P.x0) / Or(Hypot(P.x1 - P.x0, P.y1 - P.y0), 1), st = 1 + 0.14 * Cos(q * PI * 2);
              l.save(); l.translate(Round(x), Round(foot - up - fs.h / 2.0)); l.rotate(Round((q - 0.35) * lean * 1.1 * 8) / 8); l.scale(2 - st, st); l.drawImage(im, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
              continue;
            }
            double sd = P.i % 2 != 0 ? 1 : -1, kick = P.k == 4 && !ice ? Sin(s.t * 21 + e.phase * 3) * 0.13 : 0, turn = PI / 2 * sd, ang = P.k == 3 ? Round((turn + (1 - q) * PI * 2 * sd) / PI * 8) * PI / 8 : turn + kick;
            if (P.k == 3 && P.t < 0) { l.drawImage(im, Round(x - fs.w / 2.0), Round(foot - fs.h)); continue; }
            l.save(); l.translate(Round(x), Round(foot - up - fs.w / 2.0)); l.rotate(ang); l.drawImage(im, -Floor(fs.w / 2.0), -Floor(fs.h / 2.0)); l.restore();
          }
          var R = s.vlt;
          if (R != null && R.st == "heap" && !ice) dazeStars(Round(X(R.hx)), Round(Y(R.hy) - 14 - vltTier(Max(0, R.L.Count - 1)) * (R.L.Count > 6 ? 0.6 : 1)), s.t * 5, 2);
        }
        static void vltFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "vltdust") {
            for (int i = 0; i < 6; i++) { double a = (i + 0.5) / 6 * PI * 2 + f.n, z = q < 0.4 ? 3 : 2; l.fillStyle = $"rgba(228,214,186,{(0.65 * (1 - q)).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * (4 + e * 8)) - 1, Round(y + Sin(a) * (2 + e * 3) - q * 4) - 1, z, z); }
            return;
          }
          if (f.type == "vltouch") {   // a slap: rays and stars
            for (int i = 0; i < 10; i++) { double a = i / 10.0 * PI * 2 + 0.2, d = 8 + e * 16; l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 240 : 120)},{(i % 2 != 0 ? 170 : 70)},{(1 - q).toFixed(3)})"; for (int j = 0; j < 4; j++) l.fillRect(Round(x + Cos(a) * (d + j * 2)) - 1, Round(y + Sin(a) * (d + j * 2)) - 1, 2, 2); }
            return;
          }
          for (int i = 0; i < 22; i++) {   // the heap comes down: a ring of dust runs out, clods and stars fly up
            double a = i / 22.0 * PI * 2 + i % 3 * 0.1, d = 12 + e * (26 + i * 7 % 9), z = Round(5 * (1 - q)) + 2;
            l.fillStyle = $"rgba({(i % 2 != 0 ? "236,222,196" : "196,176,146")},{(0.8 * (1 - q)).toFixed(3)})"; l.fillRect(Round(x + Cos(a) * d - z / 2), Round(y + 6 + Sin(a) * d * 0.55 - q * 6 - z / 2), z, z);
          }
          for (int i = 0; i < 4 + f.n; i++) {
            double a = -PI / 2 + (i - (3 + f.n) / 2) * 0.3, d = e * (34 + i * 5 % 11), px = Round(x + Cos(a) * d), py = Round(y - 8 + Sin(a) * d + q * q * 26);
            l.fillStyle = $"rgba(255,{(i % 2 != 0 ? 216 : 246)},{(i % 2 != 0 ? 90 : 190)},{Min(1, (1 - q) * 2).toFixed(3)})"; l.fillRect(px - 2, py, 5, 1); l.fillRect(px, py - 2, 1, 5); l.fillRect(px - 1, py - 1, 3, 3);
          }
        }
    }
}
