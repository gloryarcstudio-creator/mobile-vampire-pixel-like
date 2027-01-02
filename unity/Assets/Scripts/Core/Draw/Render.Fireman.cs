// render.js: Костяной пожарный (C415): hosFrame, hosFlip, hosLift, hosMouth, hosPath, hosTubes, hosBulge, hosGround, hosBarrel, hosJetDraw, hosAir, hosFx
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
        // `hosFrame`, `hosFlip`: which picture of him, which way (in flight the water drives him backwards); `hosLift`: how high he is drawn; `hosMouth`: where the water leaves the nozzle; `hosPath`: the hose's points on the screen, lying in
        // waves, or lashing about in flight; `hosTubes`: canvas along them, a red thread in it, its shade; `hosGround`: puddles, the hose on the ground; `hosBulge`: how it swells by the hero's foot; `hosBarrel`: the barrel; `hosAir`: the
        // water, the hose in flight, an arrow over the hose till somebody stands on it, what he thinks of it
        const double HOS_LIFT = 10;
        static double hosFrame(Foe a, double t)
        {
          if (!T(a.state)) return Floor(t * 5 + a.phase) % 4;
          if (a.state == "hosset") return 4 + Floor(t * 8) % 2;
          if (a.state == "hosrun") return 6 + Floor(t * 14) % 4;
          if (a.state == "hosfly") return 19 + Floor(t * 12) % 4;
          if (a.state == "hossit") return 23 + Floor(t * 4) % 2;
          if (a.state == "hospack") return 25 + Floor(t * 8) % 2;
          if (a.hosF > 0) return 18;
          if (a.hosB > 0) return 16 + Floor(t * 4) % 2;
          double c = Cos(a.hosA); return (Abs(c) > 0.55 ? 10 : Sin(a.hosA) > 0 ? 12 : 14) + Floor(t * 16) % 2;
        }
        static bool hosFlip(Game s, Foe a) => !T(a.state) ? s.hero.x < a.x : a.state == "hosfly" ? a.cdx > 0 : a.state == "hospack" ? a.hosX > a.x : a.cdx < 0;
        static double hosLift(Game s, Foe a, bool ice)
        {
          double z = a.elite ? 1.7 : 1, up = a.state == "hosfly" ? Min(1, a.stateT * 5) * (11 + (ice ? 0 : Sin(s.t * 13) * 4)) : 0;
          return Round(HOS_LIFT * z + up);
        }
        static (double, double) hosMouth(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          double z = e.elite ? 1.7 : 1, x = X(e.x), y = Y(e.y), c = Cos(e.hosA);
          if (e.state == "hosfly") return (x + (e.cdx > 0 ? -1 : 1) * 15 * z, y - hosLift(s, e, false) + 8 * z);
          return Abs(c) > 0.55 ? (x + (e.cdx < 0 ? -1 : 1) * 13 * z, y - 9 * z) : Sin(e.hosA) > 0 ? (x, y - 7 * z) : (x, y - 20 * z);
        }
        static List<(double, double)> hosPath(Game s, Foe e, Func<double, double> X, Func<double, double> Y)
        {
          double z = e.elite ? 1.7 : 1, m = hosFlip(s, e) ? -1 : 1, x0 = X(e.hosX) + 8, y0 = Y(e.hosY) + 1; bool fly = e.state == "hosfly", run = e.state == "hosrun"; var L = new List<(double, double)>();
          double x1 = X(e.x) - m * (fly ? 18 : run ? 18 : 10) * z, y1 = Y(e.y) + (fly ? -hosLift(s, e, false) + 12 * z : run ? 2 : 9 * z), d = Or(Hypot(x1 - x0, y1 - y0), 1), nx = -(y1 - y0) / d, ny = (x1 - x0) / d; int n = fly ? 26 : 20;
          for (int i = 0; i <= n; i++) {
            double q = i / (double)n, k = Sin(q * PI), w = fly ? k * (Sin(q * 11 - s.t * 26) * 13 + Sin(q * 5 + s.t * 17) * 9) : Min(1, k * 1.8) * Sin(q * 12.6) * 4.5 * (run ? 0.5 : 1), g = fly ? 0 : Sin(Min(1, q * 5) * PI / 2) * (1 - q) * 8;
            L.Add((x0 + (x1 - x0) * q + nx * w, y0 + (y1 - y0) * q + ny * w + g));
          }
          return L;
        }
        static void hosTubes(List<(double, double)> L, bool shade)
        {
          for (int p = shade ? 0 : 1; p < (shade ? 1 : 3); p++) {
            int k = 0;
            for (int i = 1; i < L.Count; i++) {
              var (x0, y0) = L[i - 1]; var (x1, y1) = L[i]; double n = Max(1, Round(Max(Abs(x1 - x0), Abs(y1 - y0)) / 2));
              for (int j = 0; j < n; j++, k++) {
                double x = Round(x0 + (x1 - x0) * j / n), y = Round(y0 + (y1 - y0) * j / n);
                if (p == 0) { l.fillRect(x - 2, y + 3, 5, 2); continue; }
                if (p == 1) { l.fillStyle = "#2a1c1e"; l.fillRect(x - 2, y - 2, 5, 5); } else { l.fillStyle = "#f6ecd0"; l.fillRect(x - 1, y - 1, 3, 2); l.fillStyle = k % 4 < 2 ? "#d8402e" : "#b8a078"; l.fillRect(x - 1, y + 1, 3, 1); }
              }
            }
          }
        }
        static void hosBulge(Game s, Foe e, List<(double, double)> L)   // it swells beside his foot, where there is more room
        {
          double q = e.hosQ + (e.hosQ > 0.55 ? -1 : 1) * (6 + e.hosB * 9) / ENEMIES[e.type].hose.len; int i = (int)Min(L.Count - 1, Round(q * (L.Count - 1))); double b = e.hosB, j = b > 0.55 ? Sin(s.t * 46) * b * 1.4 : 0, r = 3 + b * 10, x = Round(L[i].Item1 + j), y = Round(L[i].Item2 - r * 0.55);
          l.fillStyle = "rgba(20,10,14,0.35)"; l.fillRect(Round(x - r), Round(y + r * 0.8), Round(r * 2), 3);
          pxEllipse(l, x, y, r + 1.4, r * 0.86 + 1.4, "#2a1c1e"); pxEllipse(l, x, y, r, r * 0.86, b > 0.7 && Floor(s.t * 14) % 2 != 0 ? "#ffb89a" : "#dccba4"); pxEllipse(l, x - r * 0.14, y - r * 0.16, r * 0.76, r * 0.62, "#f6ecd0"); pxEllipse(l, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.22, "#ffffff");
          l.fillStyle = "#d8402e"; for (int a = -4; a <= 4; a++) l.fillRect(Round(x + a / 4.0 * r * 0.86), Round(y + r * 0.34 + (16 - a * a) / 16.0 * r * 0.24), Max(1, Round(r / 5)), 1 + (b > 0.5 ? 1 : 0));
          for (int n = 0; n < 2 + Floor(b * 8); n++) { double t = (s.t * 2.6 + n * 0.37) % 1, a = hash(n, 23) * 6.3; l.fillStyle = n % 2 != 0 ? "#ffffff" : "#9fdcf8"; l.fillRect(Round(x + Cos(a) * (r + t * 12)), Round(y + Sin(a) * (r + t * 9) * 0.8 + t * t * 9), 2, 2); }   // it leaks at the seams
        }
        static bool hosLaid(Foe e) => e.state == "hosrun" || e.state == "hosjet" || e.state == "hospack";
        static void hosGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var e in s.enemies) {
            if (e.dead || e.under || !T(ENEMIES[e.type].hose) || !T(e.state)) continue;
            var K = ENEMIES[e.type].hose; double x = X(e.x), y = Y(e.y) + 9, z = e.elite ? 1.5 : 1;
            if (e.state == "hosjet" && e.hosL > 10) {   // wet ground under the water
              double c = Cos(e.hosA), n = Sin(e.hosA); l.fillStyle = "rgba(40,70,110,0.4)"; for (double d = 10; d < e.hosL; d += 4) { double r = 3 + d / e.hosL * 6; l.fillRect(Round(X(e.x + c * d) - r), Round(Y(e.y + n * d) + 7 - r * 0.3), Round(r * 2), Round(r * 0.7)); }
            }
            if (e.state == "hossit") {   // sat in it
              double k = Min(1, Min((K.sit - e.stateT) * 5, e.stateT * 3)); pxEllipse(l, x, y, 20 * k * z, 7 * k * z, "#274a72"); pxEllipse(l, x - 1, y - 1, 17 * k * z, 5.4 * k * z, "#3f7cae");
              for (int i = 0; i < 3; i++) { double q = (s.t * 0.9 + i / 3.0) % 1; l.globalAlpha = 1 - q; l.strokeStyle = "#bfefff"; l.lineWidth = 1; l.beginPath(); l.ellipse(x, y - 1, (4 + q * 15) * k * z, (1.4 + q * 5) * k * z, 0, 0, PI * 2); l.stroke(); }
              l.globalAlpha = 1;
            }
            if (!hosLaid(e)) continue;
            var L = hosPath(s, e, X, Y); if (e.state == "hospack") { int from = (int)Min(L.Count - 2, Floor((1 - e.stateT / K.pack) * L.Count)); L = L.GetRange(from, L.Count - from); }
            l.fillStyle = "rgba(20,10,14,0.35)"; hosTubes(L, true); hosTubes(L, false);
          }
        }
        static void hosBarrel(Game s, Foe e, Func<double, double> X, Func<double, double> Y)   // the barrel: the pump goes by itself, and the faster the worse
        {
          double x = Round(X(e.hosX)) + 2, y = Round(Y(e.hosY)) + 9 - 15, b = e.state == "hosjet" && e.hosB > 0 ? e.hosB : 0; bool fly = e.state == "hosfly"; double j = fly || b > 0.4 ? Round(Sin(s.t * 50) * 1.3) : 0;
          shadow(x - 2, y + 15, 16);
          if (e.state == "hossit") { spr("hosbar", 2, x, y, false, false, Min(1, e.stateT * 2)); return; }
          double f = e.state == "hospack" ? 1 : Floor(s.t * (fly ? 15 : b > 0 ? 0 : 7)) % 2; spr("hosbar", f, x + j, y, false);
          if (b > 0 || fly) for (int i = 0; i < 4; i++) { double q = (s.t * 2.4 + i / 4.0) % 1, m = i % 2 != 0 ? 1 : -1; l.globalAlpha = 1 - q; l.fillStyle = i > 1 ? "#ffffff" : "#9fdcf8"; l.fillRect(Round(x - 2 + m * (6 + q * 10)), Round(y - 6 - Sin(q * 3) * 9), 2, 3); }
          l.globalAlpha = 1;
        }
        static readonly (double, double, string)[] HOS_LAYERS = { (1.5, 1, "#1e4a80"), (0, 1, "#4aa0d8"), (-0.6, 0.66, "#a6e4fa"), (-1, 0.3, "#ffffff") };
        static void hosJetDraw(Game s, Foe e, Func<double, double> X, Func<double, double> Y)   // four layers, each narrower than the one under it; foam where it ends
        {
          var (x0, y0) = hosMouth(s, e, X, Y); double c = Cos(e.hosA), n = Sin(e.hosA), x1 = X(e.x + c * e.hosL), y1 = Y(e.y + n * e.hosL) + 1, d = Hypot(x1 - x0, y1 - y0), N = Max(2, Round(d / 3)); var P = new List<(double x, double y, double r)>();
          for (int i = 0; i <= N; i++) { double q = i / N; P.Add((x0 + (x1 - x0) * q + Sin(i * 0.7 - s.t * 40) * q * 1.6, y0 + (y1 - y0) * q - Sin(q * PI) * Min(7, d * 0.06), 2.2 + q * 5.2 * Min(1, d / 90))); }
          foreach (var (o, w, col) in HOS_LAYERS) { l.fillStyle = col; foreach (var (x, y, r) in P) { double k = Max(0.6, r * w + (o > 0 ? o : 0)); l.fillRect(Round(x - k), Round(y - k * 0.8 + (w < 1 ? -r * 0.16 : 0)), Round(k * 2), Round(k * 1.6)); } }
          for (int i = 0; i < 9; i++) { double q = (s.t * 4.2 + i / 9.0) % 1; var p = P[(int)Min(N, Floor(q * N))]; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#dff6ff"; l.fillRect(Round(p.x + (hash(i, 7) - 0.5) * p.r), Round(p.y + (hash(i, 19) - 0.6) * p.r), 4, 2); }   // it runs
          for (int i = 0; i < 5; i++) { double a = i * 1.26 + s.t * 9, r = 4.5 + Sin(s.t * 31 + i * 2) * 1.5; pxEllipse(l, x1 + Cos(a) * 5, y1 + Sin(a) * 3.6, r, r * 0.8, i % 2 != 0 ? "#ffffff" : "#c4ecfc"); }   // foam
          for (int i = 0; i < 20; i++) { double q = (s.t * 3 + hash(i, 41)) % 1, a = hash(i, 13) * 6.3, r = 5 + q * 17; l.globalAlpha = 1 - q * 0.8; l.fillStyle = i % 3 != 0 ? "#ffffff" : "#8fd4f4"; l.fillRect(Round(x1 + Cos(a) * r), Round(y1 + Sin(a) * r * 0.7 - Sin(q * 3) * 8), i % 4 != 0 ? 2 : 3, 2); }
          l.globalAlpha = 1;
        }
        static readonly string[] HOS_Q = { ".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.." };
        static readonly (double, string)[] HOS_QC = { (1, "#2a1a24"), (0, "#ffe27a") };
        static readonly string[] HOS_DROPS = { "#ffffff", "#a6e4fa", "#4aa0d8" };
        static void hosAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          foreach (var e in s.enemies) {
            if (e.dead || e.under || !T(ENEMIES[e.type].hose) || !T(e.state)) continue;
            double x = X(e.x), y = Y(e.y), z = e.elite ? 1.7 : 1;
            if (e.state == "hosjet") {
              if (e.hosL > 6 && !(e.hosB > 0)) hosJetDraw(s, e, X, Y);
              if (e.hosB > 0.1) {   // and where has it gone?
                double u = Round(x + 12 * z), v = Round(y - 34 * z + Sin(s.t * 7) * 1.5); foreach (var (o, col) in HOS_QC) { l.fillStyle = col; for (int j = 0; j < HOS_Q.Length; j++) for (int i = 0; i < 5; i++) if (HOS_Q[j][i] == '#') l.fillRect(u + i * 2 - o, v + j * 2 - o, 2 + o * 2, 2 + o * 2); }
                for (int i = 0; i < 2; i++) { double q = (s.t * 1.3 + i / 2.0) % 1; var (a, b) = hosMouth(s, e, X, Y); l.fillStyle = "#9fdcf8"; l.fillRect(Round(a), Round(b + 2 + q * q * 16), 2, 3); }
              } else if (!(e.hosF > 0) && e.stateT > 0.5) {   // here, on this
                var L = hosPath(s, e, X, Y); var (a, b) = L[L.Count >> 1]; double v = Round(b - 15 + Sin(s.t * 8) * 3), u = Round(a); l.fillStyle = "#2a1a24"; l.fillRect(u - 3, v - 10, 7, 9); for (int i = 0; i < 7; i++) l.fillRect(u - 7 + i, v - 2 + i, 15 - i * 2, 2); l.fillStyle = "#ffe27a"; l.fillRect(u - 2, v - 9, 5, 8); for (int i = 0; i < 5; i++) l.fillRect(u - 5 + i, v - 1 + i, 11 - i * 2, 1); l.fillStyle = "#fff8d8"; l.fillRect(u - 2, v - 9, 2, 8);
              }
            } else if (e.state == "hosfly") {
              hosTubes(hosPath(s, e, X, Y), false);
              var (a, b) = hosMouth(s, e, X, Y); double A = e.hosA + PI, W = Cos(A) * (e.cdx > 0 ? -1 : 1) < 0.2 ? (e.cdx > 0 ? PI : 0) : A;   // it beats the way he does not fly
              for (int i = 0; i < 26; i++) { double q = (s.t * 4 + hash(i, 5)) % 1, t = W + (hash(i, 29) - 0.5) * 0.9 + Sin(s.t * 20) * 0.2, r = q * 42; l.globalAlpha = 1 - q * 0.7; l.fillStyle = HOS_DROPS[i % 3]; l.fillRect(Round(a + Cos(t) * r), Round(b + Sin(t) * r * 0.8 + q * q * 10), i % 2 != 0 ? 3 : 2, 2); }
              l.globalAlpha = 1;
            } else if (e.state == "hossit") {
              dazeStars(x, y - 20 * z, s.t * 5 + e.phase, e.elite ? 2 : 1);
              for (int i = 0; i < 3; i++) { double q = (s.t * 1.1 + i / 3.0) % 1; l.fillStyle = i != 0 ? "#9fdcf8" : "#ffffff"; l.fillRect(Round(x + (i - 1) * 8 * z), Round(y - 12 * z + q * q * 20), 2, 3); }
            }
          }
          foreach (var f in s.fx) if (f.type.StartsWith("hos", StringComparison.Ordinal)) hosFx(s, f, X, Y);
        }
        static void hosFx(Game s, Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, e = 1 - (1 - q) * (1 - q), x = X(f.x), y = Y(f.y);
          void drops(double n, double r, double up, double big) { for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + hash(i, 31), d = r * (0.45 + hash(i, 57) * 0.65) * e; l.globalAlpha = Min(1, (1 - q) * 2); l.fillStyle = HOS_DROPS[i % 3]; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.7 - Sin(q * PI) * up * (0.5 + hash(i, 11) * 0.7)), i % 2 != 0 ? big : 2, big); } l.globalAlpha = 1; }
          if (f.type == "hosbonk") { l.globalAlpha = 1 - q; for (int i = 0; i < 6; i++) { double a = i / 6.0 * PI * 2 + 0.4, r = 4 + e * 10; l.fillStyle = i % 2 != 0 ? "#ffe27a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y - 4 + Sin(a) * r) - 1, 3, 3); } l.globalAlpha = 1; drops(6, 16, 6, 2); return; }
          if (f.type == "hossteam") { for (int i = 0; i < 5; i++) { double r = 2 + e * 4 * (0.6 + hash(i, 3) * 0.6); l.globalAlpha = (1 - q) * 0.7; pxEllipse(l, x + (hash(i, 9) - 0.5) * 14, y - e * (10 + i * 3), r, r * 0.8, i % 2 != 0 ? "#e8eef4" : "#b8c4d0"); } l.globalAlpha = 1; return; }
          if (f.type == "hosleak") { drops(18, f.r * PPU, 8, 3); return; }
          if (f.type == "hossquirt") { drops(12, 18, 16, 3); return; }
          if (f.type == "hostear") { drops(22, 40, 18, 3); l.globalAlpha = 1 - q; l.strokeStyle = "#dff6ff"; l.lineWidth = 2; l.beginPath(); l.ellipse(x, y + 6, 6 + e * 34, 3 + e * 19, 0, 0, PI * 2); l.stroke(); l.globalAlpha = 1; return; }
          if (f.type == "hosoff") { l.globalAlpha = Min(1, (1 - q) * 2); spr("hosbar", 2, Round(x) + 2, Round(y) - 6, false, false, Min(1, (1 - q) * 2)); var L = new List<(double, double)>(); for (int i = 0; i <= 12; i++) { double k = i / 12.0; L.Add((x + (X(f.x1) - x) * k, y + 8 + (Y(f.y1) - y) * k + Sin(k * 14) * 4)); } hosTubes(L, false); l.globalAlpha = 1; return; }
          drops(26 + Min(14, f.n), 46, 30, 3);   // hosplop
        }
    }
}
