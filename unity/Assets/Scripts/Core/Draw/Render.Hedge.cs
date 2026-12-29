// render.js: испытание «Живая изгородь» (C377): hdgDry, hdgTall, hdgActors, hdgLit, hdgDraw, hdgGround, hdgSigns, hdgFx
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
        // «Живая изгородь» (Sim.Hedge.cs). `hdgTall`: how high a hedge stands, 0 to 1; `hdgActors`: its lengths and corners, each an actor among the crowd (they are kept and used again: there are some three
        // hundred to a frame); `hdgDraw`: one of them; `hdgGround`: trodden sand in the ways, the light in the openings; `hdgSigns`: over the crowd and the night, gold chevrons out of them; the thorns;
        // `hdgFx`: thorns round a foe, torn leaves, the maze closing on him
        static readonly string[][] HDG_LEAF = { new[] { "#0b2218", "#17452c", "#28743c", "#54a846", "#b2e070" }, new[] { "#12263a", "#22505e", "#38807e", "#a8cce0", "#f6fcff" }, new[] { "#120a0c", "#32201e", "#57362c", "#8e4c30", "#ffa04e" }, new[] { "#0e1c16", "#273f26", "#47662e", "#7c923a", "#c4d066" },
          new[] { "#220e18", "#561e2a", "#8c3230", "#c85c34", "#f6ac5c" }, new[] { "#130d28", "#2e245a", "#4e3c90", "#7e68cc", "#ccbcff" }, new[] { "#10281e", "#265038", "#42825a", "#78b67a", "#d2eca8" }, new[] { "#0c2416", "#1c4c28", "#347c34", "#74ac3a", "#dce46c" }, new[] { "#1c120c", "#46301f", "#70502e", "#a07a46", "#d2b072" } };
        static int hdgLook(Game s) => s.mapId switch { "pass" => 1, "ash" => 2, "marsh" => 3, "ruins" => 4, "mines" => 5, "dunes" => 6, "field" => 7, _ => 0 };
        static bool hdgDry(Hedge M) => M.st == "shut" ? M.t > 0.25 : M.st == "snap" && M.t > CONFIG.hedge.snap + CONFIG.hedge.hold;
        static double hdgTall(Hedge M, bool edge, double i, double j, bool gap)   // i, j: where on the lattice; gap: it has just grown across an opening
        {
          var C = CONFIG.hedge;
          if (M.st == "up") { double far = Max(Abs(i - C.cols / 2) / C.cols, Abs(j - C.rows / 2) / C.rows); return Max(0, Min(1, (M.t - (edge ? 0 : 0.12 + (0.5 - far) * 0.7)) / 0.4)); }
          if (M.st == "snap") { double t = M.t - C.snap - C.hold; return gap && M.t < 0.25 ? M.t / 0.25 : t > 0 ? Max(0, 1 - t / C.wilt) : 1; }
          return M.t < 0.25 ? 1 : Max(0, 1 - (M.t - 0.25) / (C.wilt - 0.25));
        }
        static readonly List<Foe> hdgPool = new List<Foe>(); static int hdgUsed;
        static double[] hdgKnot = new double[0];
        static void hdgAct(List<Foe> actors, double g, double k, bool flat, bool ball, bool lamp, double x, double y)
        {
          if (hdgUsed == hdgPool.Count) hdgPool.Add(new Foe());
          var a = hdgPool[hdgUsed++]; a.hdgS = g; a.hdgK = k; a.hdgFlat = flat; a.hdgBall = ball; a.hdgLamp = lamp; a.x = x; a.y = y; actors.Add(a);
        }
        static bool hdgOpen(Hedge M, int i, int j, int d) { if (M.st == "snap") foreach (var x in M.ex) if (x.i == i && x.j == j && x.d == d) return true; return false; }
        static void hdgActors(Game s, List<Foe> actors)
        {
          var M = s.hdg; var C = CONFIG.hedge; double foot = CONFIG.bog.foot; int cols = (int)C.cols, rows = (int)C.rows, W1 = cols + 1; hdgUsed = 0;
          if (hdgKnot.Length != W1 * (rows + 1)) hdgKnot = new double[W1 * (rows + 1)]; else Array.Clear(hdgKnot, 0, hdgKnot.Length);
          var knot = hdgKnot;
          for (int j = 0; j <= rows; j++) for (int i = 0; i < cols; i++) if (M.H[j * cols + i] == 1) {
            bool edge = j == 0 || j == rows; double g = hdgTall(M, edge, i + 0.5, j, edge && hdgOpen(M, i, j != 0 ? j - 1 : 0, j != 0 ? 2 : 0));
            knot[j * W1 + i] = Max(knot[j * W1 + i], g); knot[j * W1 + i + 1] = Max(knot[j * W1 + i + 1], g);
            if (g > 0) for (int k = 0; k < 4; k++) hdgAct(actors, g, i * 3 + j * 5 + k, true, false, false, M.x0 + (i + (k + 0.5) / 4) * C.cell, M.y0 + j * C.cell - foot);
          }
          for (int j = 0; j < rows; j++) for (int i = 0; i <= cols; i++) if (M.V[j * W1 + i] == 1) {
            bool edge = i == 0 || i == cols; double g = hdgTall(M, edge, i, j + 0.5, edge && hdgOpen(M, i != 0 ? i - 1 : 0, j, i != 0 ? 1 : 3));
            knot[j * W1 + i] = Max(knot[j * W1 + i], g); knot[(j + 1) * W1 + i] = Max(knot[(j + 1) * W1 + i], g);
            if (g > 0) for (int k = 0; k < 4; k++) hdgAct(actors, g, i * 5 + j * 3 + k, false, false, false, M.x0 + i * C.cell, M.y0 + (j + (k + 0.5) / 4) * C.cell - foot);
          }
          for (int j = 0; j <= rows; j++) for (int i = 0; i <= cols; i++) if (knot[j * W1 + i] > 0) hdgAct(actors, knot[j * W1 + i], i * 7 + j * 3, false, true, M.st == "up" && hdgLit(M, i, j), M.x0 + i * C.cell, M.y0 + j * C.cell - foot + 0.5);
        }
        static bool hdgLit(Hedge M, int i, int j)   // beside a way out
        {
          foreach (var x in M.ex) if (x.d % 2 == 0 ? (i == x.i || i == x.i + 1) && j == (x.d != 0 ? x.j + 1 : x.j) : (j == x.j || j == x.j + 1) && i == (x.d == 1 ? x.i + 1 : x.i)) return true;
          return false;
        }
        static void hdgDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.hdg; var C = CONFIG.hedge; double g = a.hdgS, k = a.hdgK; bool dry = hdgDry(M); int look = dry ? 8 : hdgLook(s); double foot = Round(Y(a.y + CONFIG.bog.foot)) + 8;
          double stir = M.st == "up" && M.t > C.stay - C.warn ? (M.t - C.stay + C.warn) / C.warn : M.st == "snap" && M.t < C.snap + 0.25 || M.st == "shut" && M.t < 0.25 ? 1.4 : 0;
          double x = Round(X(a.x) + (stir > 0 ? Sin(s.t * 34 + k * 1.9) * stir * 1.3 : 0)); var im = SP[a.hdgBall ? "hdgBall" : a.hdgFlat ? "hdgBush" : "hdgTop"][a.hdgBall ? look : look * 3 + (int)(k % 3)];
          if (x < -20 || x > W + 20 || foot < -4 || foot > H + 40) return;
          if (a.hdgBall) pxEllipse(l, x, foot - 1, 12, 3, "rgba(10,6,20,0.35)"); else { l.fillStyle = "rgba(10,6,20,0.35)"; if (a.hdgFlat) l.fillRect(x - 7, foot - 1, 15, 3); else l.fillRect(x - 10, foot - 14, 20, 14); }   // plain strips: there are two hundred of them
          if (g * (2 - g) < 0.97) { l.save(); l.translate(x, foot); l.scale(1, Max(0.05, g * (2 - g)) + 0.0007); l.drawImage(im.n, -(im.w / 2), -im.h); l.restore(); return; }
          l.drawImage(im.n, x - im.w / 2, foot - im.h);
          int red = M.st == "snap" ? (int)Min(2, Floor((M.t - C.snap) * 9)) : stir > 0 && M.st == "up" ? (stir > 0.6 ? 1 : 0) : M.st == "shut" && !dry ? 2 : -1;   // the roses open once the thorns have struck
          if (red >= 0 && !dry && (a.hdgBall ? k % 2 == 0 : k % 4 == 1)) l.drawImage(SP["hdgRose"][red].n, x - 4 + (k % 3 - 1) * 2, foot - im.h + (a.hdgBall ? 6 : 5) + k % 4);
          if (a.hdgLamp) l.drawImage(SP["hdgLamp"][Floor(s.t * 7 + k) % 5 != 0 ? 0 : 1].n, x - 6, foot - im.h - 12 + Round(Sin(s.t * 2.4 + k) * 0.8));
        }
        static void hdgGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.hdg; var C = CONFIG.hedge; double g = hdgTall(M, true, 0, 0, false), x0 = Round(X(M.x0)), y0 = Round(Y(M.y0)), w = Round(C.cols * C.cell * PPU), hh = Round(C.rows * C.cell * PPU);
          l.fillStyle = $"rgba(226,206,160,{(0.13 * g).toFixed(3)})"; l.fillRect(x0, y0, w, hh);
          l.fillStyle = $"rgba(236,220,180,{(0.3 * g).toFixed(3)})";
          for (int i = 0; i < 260; i++) { double x = x0 + (i * 73 + M.id * 31) % w, y = y0 + (i * 137 + (i % 7) * 41) % hh; if (x > -3 && y > -3 && x < W && y < H) l.fillRect(x, y, i % 3 != 0 ? 2 : 3, 1); }   // gravel
          if (M.st != "up") return;
          foreach (var o in M.ex) { var (gx, gy) = Sim.hdgGate(M, o); double r = 15 + Sin(s.t * 4) * 1.5; pxEllipse(l, Round(X(gx)), Round(Y(gy)), Round(r * PPU), Round(r * PPU * 0.7), $"rgba(255,216,110,{(0.2 * g).toFixed(3)})"); }
        }
        static void hdgThorn(double x, double y, double dx, double dy, int n, double k)   // out of the hedge, both ways
        {
          double len = Round((9 + n % 3 * 4) * k); if (x < -10 || y < -10 || x > W + 10 || y > H + 10) return;
          for (int i = 0; i < len; i++) { int z = i < len * 0.5 ? 3 : i < len - 2 ? 2 : 1; l.fillStyle = i < len * 0.35 ? "#7a2a2a" : i < len - 2 ? "#e8d8b0" : "#fffaf0"; l.fillRect(Round(x + dx * i) - (z >> 1), Round(y + dy * i) - (z >> 1), z, z); }
        }
        static void hdgSigns(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.hdg; var C = CONFIG.hedge; int cols = (int)C.cols, rows = (int)C.rows;
          if (M.st == "up" && M.t > C.@out) foreach (var o in M.ex) {
            var (gx, gy) = Sim.hdgGate(M, o); var w = Sim.HDG_WAY[(int)o.d]; double ux = w[0], uy = w[1]; bool hot = M.t > C.stay - C.warn;
            for (int i = 0; i < 3; i++) {
              double q = (i + s.t * 1.8 % 1) / 3, d = -14 + q * 34, x = X(gx + ux * d), y = Y(gy + uy * d), al = Min(Min(1, q * 5), (1 - q) * 3);
              for (int pass = 0; pass < 2; pass++) {
                l.fillStyle = pass != 0 ? $"rgba({(hot && Floor(s.t * 8) % 2 != 0 ? "255,140,80" : "255,226,130")},{al.toFixed(3)})" : $"rgba(40,20,10,{(0.6 * al).toFixed(3)})";
                for (int j = 0; j < 6; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(x - ux * j * 1.3 - uy * sd * j * 1.5) - 1, Round(y - uy * j * 1.3 + ux * sd * j * 1.5) - (pass != 0 ? 1 : 0), 3, 2);
              }
            }
          }
          double k = M.st == "snap" ? Max(0, 1 - Abs(M.t - C.snap - 0.08) / 0.24) : M.st == "shut" ? Max(0, 1 - M.t / 0.35) : 0;
          if (k <= 0) return;
          for (int j = 0; j <= rows; j++) for (int i = 0; i < cols; i++) if (M.H[j * cols + i] == 1) for (int q = 0; q < 4; q++) {
            double x = X(M.x0 + (i + (q + 0.5) / 4) * C.cell), y = Y(M.y0 + j * C.cell); if (j > 0) hdgThorn(x, y - 12, (q % 2 - 0.5) * 0.5, -1, i + q, k); if (j < rows) hdgThorn(x + 3, y + 4, (0.5 - q % 2) * 0.5, 1, i + q + 1, k);
          }
          for (int j = 0; j < rows; j++) for (int i = 0; i <= cols; i++) if (M.V[j * (cols + 1) + i] == 1) for (int q = 0; q < 4; q++) {
            double x = X(M.x0 + i * C.cell), y = Y(M.y0 + (j + (q + 0.5) / 4) * C.cell) - 8; if (i > 0) hdgThorn(x - 7, y, -1, (q % 2 - 0.5) * 0.5, j + q, k); if (i < cols) hdgThorn(x + 7, y, 1, (0.5 - q % 2) * 0.5, j + q + 1, k);
          }
        }
        static void hdgFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q); var c = HDG_LEAF[hdgLook(s)];
          if (f.type == "hdgtorn") {   // twigs and leaves fly
            for (int i = 0; i < 26; i++) { double a = i * 2.4 + f.n, d = (10 + i * 7 % 26) * e, u = ((i / 26.0) - 0.5) * CONFIG.hedge.cell * PPU, px = Round(x + (T(f.flat) ? u : 0) + Cos(a) * d), py = Round(y - 10 + (T(f.flat) ? 0 : u) + Sin(a) * d * 0.6 - 22 * q * (1 - q) * 2 + q * q * 14); l.globalAlpha = Min(1, (1 - q) * 2.2); l.fillStyle = c[1 + i % 4]; l.fillRect(px, py, i % 3 != 0 ? 3 : 5, 2); l.fillRect(px + 1, py - 1, 2, 4); }
            l.globalAlpha = 1; return;
          }
          bool big = f.type == "hdgouch"; int n = big ? 14 : 7; double r0 = big ? 26 : f.r * PPU + 9, r1 = big ? 9 : f.r * PPU * 0.5, k = q < 0.25 ? q / 0.25 : 1, al = q < 0.6 ? 1 : (1 - q) / 0.4;
          for (int i = 0; i < n; i++) {   // thorns from all round, into it
            double a = (double)i / n * PI * 2 + (big ? 0.2 : f.n), ca = Cos(a), sa = Sin(a) * 0.75, d = r0 + (r1 - r0) * k;
            l.globalAlpha = al;
            for (int j = 0; j < 9; j++) { int z = j > 5 ? 3 : j > 1 ? 2 : 1; l.fillStyle = j < 2 ? "#fffaf0" : j < 6 ? "#e8d8b0" : "#6a3a2a"; l.fillRect(Round(x + ca * (d + j * 1.6)) - (z >> 1), Round(y - 5 + sa * (d + j * 1.6)) - (z >> 1), z, z); }
          }
          for (int i = 0; i < (big ? 10 : 5); i++) { double a = i * 1.9 + Or(f.n, 0), d = e * (big ? 30 : 16) + 3; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#e0304a" : "#ff8a96"; l.fillRect(Round(x + Cos(a) * d) - 1, Round(y - 8 + Sin(a) * d * 0.7 + q * q * 12) - 1, 3, 2); }   // petals
          l.globalAlpha = 1;
        }
    }
}
