// render.js: Тридцать три богатыря (C389): btrPt, btrLumps, btrFade, btrGround, btrActors, btrDraw, btrFx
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
        // Тридцать три богатыря (btrSystem in Sim.Knights.cs). `btrGround`: the pool the sea left, the way they will go, the water behind the wave; `btrActors`, `btrDraw`: the men, old Chernomor, the wave and those who ride it, in the
        // crowd; `btrFx`: the splash, foam where a man was, sparks off a shield, drops, the surf that breaks at last
        static (double, double, double) btrPt(BtrSquad D, int j, int m) { var W = CONFIG.props.knights.wave; double w = W.w + W.more * D.n, sd = m > 1 ? (j / (double)(m - 1) * 2 - 1) * w : 0, f = D.r - 0.0035 * sd * sd, ux = Cos(D.a), uy = Sin(D.a); return (D.wx + ux * f - uy * sd, D.wy + uy * f + ux * sd, sd); }
        static int btrLumps(BtrSquad D) { var W = CONFIG.props.knights.wave; return (int)Max(5, Round((W.w + W.more * D.n) * 2 / 10)); }
        static double btrFade(BtrSquad D) { var C = CONFIG.props.knights; double t = C.wave.len / C.wave.v; return D.t <= t ? 1 : Max(0, 1 - (D.t - t) / C.gone); }
        static readonly (double, string)[] BTR_POOL = { (34, "#12549c"), (31, "#2288cc"), (22, "#5cc4ec") }, BTR_RIM = { (60, "#ffffff"), (48, "#5cc4ec") };
        static readonly (double, double, double, double)[] BTR_GHOST = { (-1, -25, 2, 5), (-3, -20, 7, 7), (-5, -13, 11, 12), (-4, -1, 4, 12), (1, -1, 4, 12) };
        static readonly string[] BTR_SEAS = { "#ffffff", "#b4f0fc", "#5cc4ec", "#2288cc" };
        static void btrGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.btr; var C = CONFIG.props.knights; double foot = CONFIG.bog.foot;
          if (D.st == "wave") {
            int m = btrLumps(D); double al = btrFade(D), ux = Cos(D.a), uy = Sin(D.a);
            for (int j = 0; j < m; j++) {
              var (x, y, _) = btrPt(D, j, m);
              for (int b = 7; b >= 0; b--) {
                if (b * 8 > D.r) continue; double z = 13 - b, H = Max(3, Round(z * (1.2 + 0.6 * Abs(ux)))), wob = Sin(s.t * 9 + j * 1.7 + b) * 2;
                l.globalAlpha = al * (0.62 - b * 0.07); l.fillStyle = b > 4 ? "#12549c" : b > 1 ? "#2288cc" : "#5cc4ec"; l.fillRect(Round(X(x - ux * b * 8) - z + wob), Round(Y(y + foot - uy * b * 8) - H / 2 + j * 5 % 4), z * 2, H);
                if ((j + b) % 3 == 0) { l.fillStyle = "#e4fbff"; l.fillRect(Round(X(x - ux * b * 8) + wob * 2), Round(Y(y + foot - uy * b * 8)), 4, 1); }
              }
            }
            l.globalAlpha = 1; return;
          }
          if (D.st == "march" && D.t < 2.2) {
            l.globalAlpha = Min(1, (2.2 - D.t) * 1.4); double q = Min(1, D.t / 0.35), x = X(D.x), y = Y(D.y + foot);
            foreach (var (r, col) in BTR_POOL) { l.fillStyle = col; double R = r * q; for (int i = -6; i <= 6; i++) { double w = Sqrt(Max(0, 1 - i * i / 42.0)) * R + Sin(s.t * 6 + i * 1.9) * 1.5; if (w > 1) l.fillRect(Round(x - w), Round(y + i * R / 15) - 1, Round(w * 2), Ceil(R / 15)); } }
            l.globalAlpha = 1;
          }
          if (D.st == "end") {   // where the wave will go
            double q = Min(1, D.t / C.end), ux = Cos(D.aim), uy = Sin(D.aim); var h = s.hero;
            for (int i = 0; i < 6; i++) {
              double f = 30 + i * 15, on = q * 7 - i; if (on <= 0) continue; double x = X(h.x + ux * f), y = Y(h.y + foot + uy * f); l.globalAlpha = Min(0.85, on);
              for (int o = 1; o >= 0; o--) { l.fillStyle = o != 0 ? "#0c1c54" : "#b4f0fc"; for (int j = 0; j < 7; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(x - ux * j * 1.3 - uy * sd * j * 1.5) - 1, Round(y - uy * j * 1.3 + ux * sd * j * 1.5) - 1 + o, 3, 2); }
            }
            l.globalAlpha = 1;
          }
        }
        static readonly List<Foe> btrPool = new List<Foe>();
        static Foe btrActor(int i, double x, double y) { while (btrPool.Count <= i) btrPool.Add(new Foe()); var a = btrPool[i]; a.btrK = null; a.btrD = false; a.btrC = false; a.x = x; a.y = y; return a; }
        static void btrActors(Game s, List<Foe> actors)
        {
          var D = s.btr; int n = 0;
          if (D.st == "wave") { int m = btrLumps(D); for (int j = 0; j < m; j++) { var (x, y, sd) = btrPt(D, j, m); var a = btrActor(n++, x, y); a.btrC = true; a.btrJ = j; a.btrM = m; a.btrSd = sd; actors.Add(a); } return; }
          foreach (var k in D.L) { var a = btrActor(n++, k.x, k.y); a.btrK = k; actors.Add(a); }
          { var a = btrActor(n, D.cx, D.cy); a.btrD = true; actors.Add(a); }
        }
        static void btrMan(int f, double fx, double px, double py, double H) { var im = SP["btrman"][f]; l.drawImage(fx > 0 ? im.n : im.f, 0, 0, im.w, H, px - (fx > 0 ? 19 : 26), py - 36, im.w, H); }
        static void btrDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var D = s.btr; double foot = CONFIG.bog.foot, x = Round(X(a.x)), y = Round(Y(a.y + foot)); var h = s.hero;
          if (a.btrC) {
            double ux = Cos(D.a), fx = Abs(ux) > 0.45 ? (ux > 0 ? 1 : -1) : a.btrSd * (Sin(D.a) > 0 ? -1 : 1) >= 0 ? 1 : -1, bob = Round(Sin(s.t * 11 + a.btrJ * 0.9) * 2); var im = SP["btrcrest"][(int)(Floor(s.t * 10 + a.btrJ * 1.6) % 4)];
            l.globalAlpha = btrFade(D);
            if (btrFade(D) > 0.6) for (int row = 1; row >= 0; row--) if (Abs(a.btrJ - (a.btrM - 1) / 2.0) * 2 + row * a.btrM <= D.n) btrMan(7, fx, x + (row != 0 ? -3 : 7) * fx, y - 7 - row * 6 + bob, 23);
            l.drawImage(fx > 0 ? im.n : im.f, x - 22, y - 30 + bob); l.globalAlpha = 1; return;
          }
          if (a.btrD) { int g = D.st == "end" || D.@out > 0 ? 5 : T(D.cmv) ? (int)(Floor(D.crun / 7) % 4) : 4; var im = SP["btrdad"][g]; double fx = h.x < a.x ? -1 : 1; shadow(x, y, 14); l.drawImage(fx > 0 ? im.n : im.f, x - (fx > 0 ? 20 : 23), y - 42); return; }
          var k = a.btrK; double up = k.up > 0 ? k.up / 0.35 : 0; int step = (int)(Floor(s.t * 8) % 4), f = up != 0 || (D.st == "end" && k.k <= 0) ? 7 : k.k > 0 ? 5 : k.g > 0 ? 6 : T(k.mv) ? step : 4;
          shadow(x, y, 13);
          if (up != 0) { double d = Round(up * 30); btrMan(7, k.fx, x, y + d, 38 - d); l.fillStyle = "#e4fbff"; for (int i = 0; i < 5; i++) l.fillRect(x - 8 + i * 4, y - 1 - (i * 3 + Floor(s.t * 20)) % 5, 3, 2); return; }
          double back = f == 6 ? -k.fx : 0; btrMan(f, k.fx, x + back, y, 40);
          if (k.g > 0 && k.g < 0.2) { l.globalAlpha = 0.5; l.fillStyle = "#ffffff"; l.fillRect(x + (k.fx > 0 ? 4 : -9), y - 18, 5, 9); l.globalAlpha = 1; }
          if ((Floor(s.t * 14) + k.i * 5) % 97 < 2) { l.fillStyle = "#ffffff"; l.fillRect(x - 2, y - 29, 5, 1); l.fillRect(x, y - 31, 1, 5); }   // a gleam runs along the ranks
        }
        static void btrFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = Round(X(f.x)), y = Round(Y(f.y)), foot = CONFIG.bog.foot * PPU; var SEA = BTR_SEAS;
          if (f.type == "btrsplash") {
            l.globalAlpha = 1 - q * q; for (int i = 0; i < 44; i++) { double a = i / 44.0 * PI * 2 + (i % 3) * 0.1, d = (16 + i * 13 % 34) * e, z = Sin(Min(1, q * 1.05) * PI) * (22 + i * 17 % 30), w = i % 4 != 0 ? 3 : 5; l.fillStyle = SEA[i % 4]; l.fillRect(Round(x + Cos(a) * d), Round(y + foot + Sin(a) * d * 0.55 - z), w, w); }
            foreach (var (r, col) in BTR_RIM) { l.fillStyle = col; for (int i = 0; i < 36; i++) { double a = i / 36.0 * PI * 2; l.fillRect(Round(x + Cos(a) * r * e) - 1, Round(y + foot + Sin(a) * r * e * 0.55), 4, 2); } }
          } else if (f.type == "btrfoam") {
            int n = f.big ? 30 : 18, H = f.big ? 34 : 26; l.globalAlpha = 1 - q * q * q; for (int i = 0; i < n; i++) { double w = i % 3 != 0 ? 3 : 5, z = (i * 11 % H) * (1 - q * 1.1); l.fillStyle = SEA[(int)((i + f.k) % 3)]; l.fillRect(Round(x - 8 + i * 7 % 17 + Sin(i * 2.4) * 9 * e), Round(y + foot - Max(0, z) - 2), w, w - 1); }
            if (q < 0.22) { l.fillStyle = "#ffffff"; foreach (var (a, b, w, h) in BTR_GHOST) l.fillRect(x + a, y + b, w, h); }   // his white shape for a moment
          } else if (f.type == "btrsurf") {
            double ux = Cos(f.a), uy = Sin(f.a); l.globalAlpha = 1 - q; for (int i = 0; i < 60; i++) { double sd = (i / 59.0 * 2 - 1) * f.r, g = (i * 7 % 13) * 1.6 * e - 0.0035 * sd * sd, z = Sin(Min(1, q * 1.2) * PI) * (6 + i * 5 % 16); l.fillStyle = SEA[i % 3]; l.fillRect(Round(X(f.x + ux * g - uy * sd)), Round(Y(f.y + uy * g + ux * sd) + foot - z), i % 3 != 0 ? 4 : 6, 3); }
          } else if (f.type == "btrblock") {
            l.globalAlpha = 1 - q; for (int i = 0; i < 9; i++) { double a = i * 2.399, r = (3 + i % 3 * 4) * (0.4 + e); l.fillStyle = i % 2 != 0 ? "#ffe890" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r) - 1, 3, 3); }
          } else {   // btrstab, btrwash
            bool w = f.type == "btrwash"; int n = w ? 8 : 4; l.globalAlpha = 1 - q; for (int i = 0; i < n; i++) { double a = i / (double)n * PI * 2 + f.k, r = (w ? 11 : 7) * (0.3 + e); l.fillStyle = w ? SEA[i % 3] : i % 2 != 0 ? "#ffd45a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r - (w ? 8 * e : 0)) - 1, w ? 4 : 3, w ? 4 : 2); }
          }
          l.globalAlpha = 1;
        }
    }
}
