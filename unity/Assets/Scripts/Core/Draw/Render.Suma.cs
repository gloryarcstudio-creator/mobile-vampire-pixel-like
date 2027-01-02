// render.js: Двое из сумы (C380): dvoOut, dvoGround, dvoActors, dvoDraw, dvoLift, dvoAir, dvoFx
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006
namespace Twilight.Core
{
    public static partial class Render
    {
        // Двое из сумы (dvoSystem in Sim.Suma.cs). `dvoGround`: the empty sack where it lay, the line between the two, chevrons running along it the way a ball flies; `dvoActors`, `dvoDraw`: the lads, in the crowd;
        // `dvoAir`: the balls, head over heels over the crowd, their shadows, the rings where the last blow will come down; `dvoFx`: stars off a cudgel, the burst
        static double dvoOut(DvoPair D) => D.st == "up" ? Min(1, D.t / CONFIG.props.suma.up) : D.st == "gone" ? Max(0, 1 - D.t / CONFIG.props.suma.gone) : 1;
        static void dvoGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.dvo; double foot = CONFIG.bog.foot, q = dvoOut(D); DvoLad A = D.L[0], B = D.L[1];
          if (D.st == "up" || (D.st == "play" && D.t < 1.4)) { l.globalAlpha = D.st == "up" ? 1 : Min(1, (1.4 - D.t) * 2.5); spr("suma", 2, X(D.x), Y(D.y + foot) - 4); l.globalAlpha = 1; }
          if (D.st != "play") return;
          var ball = s.enemies.Find(e => !e.dead && e.lasso != null && e.lasso.ph == "dvo"); int dir = ball != null && T(ball.lasso.i) ? -1 : 1;
          double x0 = X(A.x), y0 = Y(A.y + foot), x1 = X(B.x), y1 = Y(B.y + foot), n = Max(2, Round(Hypot(x1 - x0, y1 - y0) / 9)), ln = Or(Hypot(x1 - x0, y1 - y0), 1), ux = (x1 - x0) / ln * dir, uy = (y1 - y0) / ln * dir;
          for (int i = 0; i < n; i++) {
            double u = (i + s.t * 3 % 1) / n; if (dir < 0) u = 1 - u; double x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, al = Min(1, u * 6, (1 - u) * 6) * q;
            for (int o = 1; o >= 0; o--) {
              l.globalAlpha = al * (o != 0 ? 0.35 : 0.75); l.fillStyle = o != 0 ? "#3a1c10" : "#ffcc4a";
              for (int j = 0; j < 4; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(x - ux * j * 1.1 - uy * sd * j) - 1, Round(y - uy * j * 1.1 + ux * sd * j) + o, 2, 2);
            }
          }
          foreach (var P in D.L) { l.globalAlpha = 0.6 * q; l.fillStyle = "#ffcc4a"; for (int i = 0; i < 18; i++) { double a = i / 18.0 * PI * 2 + s.t * 1.5; if (i % 3 != 0) l.fillRect(Round(X(P.x) + Cos(a) * 12), Round(Y(P.y + foot) + Sin(a) * 6), 2, 1); } }
          l.globalAlpha = 1;
        }
        static readonly Foe[] dvoPool = { new Foe(), new Foe() };
        static void dvoActors(Game s, List<Foe> actors) { for (int i = 0; i < 2; i++) { var P = s.dvo.L[i]; var a = dvoPool[i]; a.dvoL = P; a.dvoK = i; a.x = P.x; a.y = P.y; actors.Add(a); } }
        static void dvoDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.dvo; var C = CONFIG.props.suma; var P = a.dvoL; int i = a.dvoK; var h = s.hero; double q = dvoOut(D), x = Round(X(P.x)), y = Round(Y(P.y + CONFIG.bog.foot)), up = q < 1 ? Round(Sin(q * PI) * 24) : 0;
          double u = 1 - P.k / C.swing; bool due = s.enemies.Exists(e => !e.dead && e.lasso != null && e.lasso.ph == "dvo" && e.lasso.i != i && e.lasso.q >= 0 && e.lasso.q < 1e8 && e.lasso.q > e.lasso.air - 0.12), run = T(P.mv) || T(P.w);
          int f = q < 1 ? 1 : P.k > 0 ? (u < 0.2 ? 5 : u < 0.62 ? 6 : 7) : D.st == "end" || due ? 5 : run ? (int)(Floor(P.run / 8) % 4) : 4;
          double fx = P.k > 0 || due || D.st == "end" || !run || Abs(h.dirX) < 0.3 ? P.fx : h.dirX > 0 ? 1 : -1, shake = D.st == "end" && P.k <= 0 ? Floor(s.t * 30) % 2 : 0; var im = SP["dvolad"][f + i * 8];
          shadow(x, y, q < 1 ? 10 : 18);
          if (fx > 0) l.drawImage(im.n, x - 28 + shake, y - 41 - up); else l.drawImage(im.f, x - 31 + shake, y - 41 - up);
          if (P.k > 0 && u > 0.12 && u < 0.75) {   // the swoosh of the cudgel
            double e = (u - 0.12) / 0.63;
            for (int j = 0; j < 16; j++) { double v = j / 15.0, b = -2.5 + v * 2.7 * Min(1, e * 1.7), r = 19 + j % 2; l.globalAlpha = (1 - e) * (0.25 + v * 0.75); l.fillStyle = v > 0.6 ? "#ffffff" : "#ffe9a0"; double z = 1 + Round(v * 2); l.fillRect(Round(x + fx * (3 + Cos(b) * r)), Round(y - 16 + Sin(b) * r * 0.85), z, z); }
            l.globalAlpha = 1;
          }
        }
        static double dvoLift(Lasso L) { if (L.ph == "dvofly") { double u = Min(1, L.t / L.air); return Round(9 * (1 - u) + 34 * 4 * u * (1 - u)); } double k = L.q < 0 || L.q > 1e8 ? 0 : Min(1, L.q / L.air); return Round(9 + 11 * 4 * k * (1 - k)); }
        static readonly string[] DVO_HOT = { "#ff5a2a", "#ffb03a", "#fff0a0" }, DVO_WARM = { "#e89a2a", "#ffd45a", "#ffffff" }, DVO_COLD = { "#b8c4e0", "#e4ebfa", "#ffffff" };
        static void dvoAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var E = CONFIG.props.suma.end;
          foreach (var e in s.enemies) {
            var L = e.lasso; if (L == null || e.dead || (L.ph != "dvo" && L.ph != "dvofly")) continue;
            bool last = L.ph == "dvofly", go = last || (L.q >= 0 && L.q < 1e8); double k = last ? Min(1, L.t / L.air) : go ? Min(1, L.q / L.air) : 0, x = X(e.x), y = Y(e.y) - dvoLift(L); var es = SP[ENEMIES[e.type].sprite][0];
            if (last) { l.globalAlpha = 0.75; l.fillStyle = Floor(s.t * 12) % 2 != 0 ? "#ffe06a" : "#ffffff"; double R = E.r * PPU * (1.25 - k * 0.3); for (int i = 0; i < 30; i++) { double a = i / 30.0 * PI * 2 + s.t * 2; if (i % 3 != 0) l.fillRect(Round(X(L.x1) + Cos(a) * R), Round(Y(L.y1 + e.r * 0.6) + Sin(a) * R * 0.62), 3, 2); } l.globalAlpha = 1; }
            shadow(Round(x), Round(Y(e.y + e.r * 0.6)), 12);
            if (go) for (int j = 9; j >= 1; j--) {   // a hot streak behind him, the hotter the longer he has been in play
              double v = k - j * 0.055; if (v <= 0) continue;
              double px = X(L.x0 + (e.x - L.x0) * v / Or(k, 1)), lift = last ? 9 * (1 - v) + 34 * 4 * v * (1 - v) : 9 + 11 * 4 * v * (1 - v), py = Y(L.y0 + (e.y - L.y0) * v / Or(k, 1)) - lift, z = j > 6 ? 3 : j > 3 ? 5 : 7; var hot = last || L.c > 5 ? DVO_HOT : L.c > 2 ? DVO_WARM : DVO_COLD;
              l.globalAlpha = 0.9 - j * 0.085; l.fillStyle = hot[j > 6 ? 0 : j > 3 ? 1 : 2]; l.fillRect(Round(px - z / 2), Round(py - z / 2), z, z);
            }
            l.globalAlpha = 1;
            double turn = go ? Floor((last ? L.t : L.q) * 18) * PI / 2 * (X(last ? L.x1 : e.x) < X(L.x0) ? -1 : 1) : 0;
            l.save(); l.translate(Round(x), Round(y)); l.rotate(turn); l.drawImage(outlined(es.n), -Floor(es.w / 2.0) - 1, -Floor(es.h / 2.0) - 1); l.drawImage(es.n, -Floor(es.w / 2.0), -Floor(es.h / 2.0)); l.restore();
          }
        }
        static readonly (double r, string col)[] DVO_RINGS = { (1, "#ffffff"), (0.8, "#ffd45a"), (0.6, "#ff8a3a") };
        static void dvoFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = Round(X(f.x)), y = Round(Y(f.y));
          if (f.type == "dvoburst") {
            double R = f.r * PPU; l.globalAlpha = 1 - q;
            foreach (var (r1, col) in DVO_RINGS) { l.fillStyle = col; for (int i = 0; i < 40; i++) { double a = i / 40.0 * PI * 2; l.fillRect(Round(x + Cos(a) * R * r1 * e) - 1, Round(y + Sin(a) * R * r1 * e * 0.62), 3, 2); } }
            for (int i = 0; i < 20; i++) { double a = i * 2.399 + f.seed, d = (0.3 + (i * 31 % 17) / 17.0 * 0.8) * R * e, z = Sin(Min(1, q * 1.1) * PI) * (10 + i * 13 % 14), w = i % 3 != 0 ? 3 : 4; l.fillStyle = i % 3 != 0 ? "#e8d8b4" : "#fff6da"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.62 - z), w, w); }
            l.globalAlpha = 1; return;
          }
          bool big = f.type == "dvobat"; int n = big ? 8 : 6; double r = (big ? 16 + Min(5, f.n) * 2 : 9) * e, yy = y - (big ? 9 : 5);
          l.globalAlpha = 1 - q * q;
          for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + (big ? 0 : f.k * 0.7); l.fillStyle = i % 2 != 0 ? "#ffffff" : big && f.n > 5 ? "#ff7a3a" : "#ffe06a"; for (int j = 0; j < 3; j++) l.fillRect(Round(x + Cos(a) * (r + 2 - j * 2)) - 1, Round(yy + Sin(a) * (r + 2 - j * 2) * 0.8) - 1, 3 - (j > 1 ? 1 : 0), 3 - (j > 1 ? 1 : 0)); }
          if (q < 0.35) { l.fillStyle = "#ffffff"; double w = big ? 7 : 4; l.fillRect(x - w, yy - 1, w * 2, 2); l.fillRect(x - 1, yy - w, 2, w * 2); }
          l.globalAlpha = 1;
        }
    }
}
