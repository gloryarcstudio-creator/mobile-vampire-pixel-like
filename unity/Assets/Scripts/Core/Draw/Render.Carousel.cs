// render.js: событие «Карусель на льду» (C378): krsUp, krsGone, krsRing, krsGround, krsBar, krsActors, krsDraw, krsAir, krsFx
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
        // Карусель на льду (Sim.Carousel.cs). `krsUp`: how much of it is out of the ice; `krsGround`: the ice it stands in, scored round and round, the sledge's track, where it will fly; `krsActors`: the post, the pole in
        // seven lengths, the sledge in two halves, each at its own depth in the crowd (kept and used again); `krsDraw`: one of them; `krsAir`: over the crowd: arrows round the post, a light for each turn, bread rings on their way; `krsFx`: snow and stars from a blow, the drift
        const double KRS_H = 17; static readonly string[] KRS_RIB = { "#e8343c", "#ffc83a", "#3a78e0", "#ffffff", "#e8343c", "#46b45a" };
        static double krsUp(Krs k) { var C = CONFIG.carousel; double q = k.st == "gone" ? Max(0, 1 - k.stT / C.gone) : Min(1, k.t / C.rise); return q * (2 - q); }
        static bool krsGone(Krs k) => k.st == "fly" || k.st == "gone" && k.laps >= CONFIG.carousel.laps;   // the sledge has flown
        static void krsRing(double x, double y, double R, int n, double spin, double w) { for (int i = 0; i < n; i++) { double a = (double)i / n * PI * 2 + spin; l.fillRect(Round(x + Cos(a) * R), Round(y + Sin(a) * R * CONFIG.carousel.squash), w, 1); } }
        static void krsGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.krs; var C = CONFIG.carousel; double q = krsUp(k), x = Round(X(k.x)), y = Round(Y(k.y)), R = (C.arm + C.rope[1] + 9) * PPU * q;
          l.globalAlpha = 0.34 * q; pxEllipse(l, x, y, R, R * C.squash, "#dff2ff", k.seed * 6); pxEllipse(l, x, y, R * 0.93, R * 0.93 * C.squash, "#8fc0e6", k.seed * 6 + 1);
          l.globalAlpha = 0.5 * q; l.fillStyle = "#f4fbff";
          for (int i = 0; i < 7; i++) { double r = R * (0.3 + i * 0.1), a0 = hash(i, k.n) * 6.28; int n = 16 + i * 5; for (int j = 0; j < n; j++) { double a = a0 + (double)j / n * (2.2 + hash(i, 9)); l.fillRect(Round(x + Cos(a) * r), Round(y + Sin(a) * r * C.squash), 2, 1); } }   // scored by many a winter
          double v = Abs(k.v), dir = k.w < 0 ? -1 : 1;
          if (!krsGone(k) && v > 0.5) for (int i = 0; i < 46; i++) {   // the runners' track, the snow they throw up
            double u = i / 46.0, a = k.a - dir * u * Min(2.6, v * 0.8), al = (1 - u) * Min(1, v / 2);
            for (int o = -6; o <= 6; o += 12) { double r = (k.R + o) * PPU; l.globalAlpha = 0.85 * al; l.fillStyle = "#ffffff"; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + Sin(a) * r * C.squash), 3, 1); }
          }
          if (k.st == "loose") {   // where it is going to fly
            var (gx, gy, ux, uy, _) = Sim.krsLane(s, k, k.go, dir);
            for (int i = 0; i < 9; i++) { double u = (i + s.t * 5 % 1) / 9, d = 14 + u * C.run * 0.85, cx = X(gx + ux * d), cy = Y(gy + uy * d); l.globalAlpha = Min(Min(1, u * 5), (1 - u) * 3) * 0.9; l.fillStyle = Floor(s.t * 10) % 2 != 0 ? "#ff5a3a" : "#c81e28";
              for (int j = 0; j < 8; j++) for (int sd = -1; sd <= 1; sd += 2) l.fillRect(Round(cx - ux * j * 1.4 - uy * sd * j * 1.5) - 1, Round(cy - uy * j * 1.4 + ux * sd * j * 1.5) - 1, 3, 3); }
          }
          l.globalAlpha = 1;
        }
        static void krsBar(double x0, double y0, double x1, double y1, string c, double w) { double n = Max(1, Ceil(Max(Abs(x1 - x0), Abs(y1 - y0)))); l.fillStyle = c; for (int i = 0; i <= n; i++) l.fillRect(Round(x0 + (x1 - x0) * i / n - w / 2), Round(y0 + (y1 - y0) * i / n - w / 2), w, w); }
        static readonly List<Foe> krsPool = new List<Foe>();
        static void krsAct(List<Foe> actors, Krs k, int part, double x, double y)
        {
          while (krsPool.Count <= part) krsPool.Add(new Foe());
          var a = krsPool[part]; a.krsS = k; a.krsK = part; a.x = x; a.y = y; actors.Add(a);
        }
        static void krsActors(Game s, List<Foe> actors)
        {
          var k = s.krs; var C = CONFIG.carousel; double foot = CONFIG.bog.foot;
          krsAct(actors, k, 0, k.x, k.y - foot);
          for (int i = 0; i < 7; i++) { double u = i < 3 ? -C.grip * (i + 0.5) / 3 : C.arm * (i - 2.5) / 4; krsAct(actors, k, i + 1, k.x + Cos(k.pa) * u, k.y + Sin(k.pa) * u * C.squash - foot); }
          if (!krsGone(k) || k.st == "fly") { var (x, y) = Sim.krsSled(k); krsAct(actors, k, 8, x, y - foot - 5); if (T(k.ride)) krsAct(actors, k, 9, x, y - foot + 7); }   // the riders between its two halves
        }
        static void krsDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var k = a.krsS; var C = CONFIG.carousel; double q = krsUp(k), x = Round(X(k.x)), y = Round(Y(k.y)), ca = Cos(k.pa) * PPU, sa = Sin(k.pa) * PPU * C.squash;
          if (a.krsK == 0) {   // the post, coming up out of the ice, or going down into it
            var im = SP["krsPost"][0]; double sh = q < 1 ? Round((1 - q) * 52) : 0, wob = q < 1 ? Floor(s.t * 30) % 2 : 0;
            l.save(); l.beginPath(); l.rect(x - 30, y - 80, 60, 89); l.clip(); l.drawImage(im.n, x - 20 + wob, y - 57 + sh);
            double sv = Min(1, Abs(k.st == "stand" ? k.v : k.pw) / C.full), sdir = k.v < 0 ? 1 : -1;
            for (int i = 0; i < 6; i++) {   // ribbons from the hub of the sun, streaming as it goes round
              double b = k.pa + i * PI / 3, px = x, py = y - 36 + sh;
              for (int j = 0; j < 9; j++) { double an = b + sdir * j * 0.16 * sv, rr = 4 + j * (0.8 + 1.7 * sv), nx = x + Cos(an) * rr, ny = y - 36 + sh + Sin(an) * rr * 0.6 + j * (2 - 1.7 * sv) + Sin(s.t * 5 + j + i) * 0.7; krsBar(px, py, nx, ny, KRS_RIB[i], 2); px = nx; py = ny; }
            }
            l.restore(); return;
          }
          if (q < 0.7) return;
          l.globalAlpha = Min(1, (q - 0.7) / 0.25);
          if (a.krsK < 8) {   // the pole
            int i = a.krsK - 1; double u0 = i < 3 ? -C.grip * i / 3 : C.arm * (i - 3) / 4, u1 = i < 3 ? -C.grip * (i + 1) / 3 : C.arm * (i - 2) / 4, x0 = X(k.x) + ca * u0, y0 = Y(k.y) + sa * u0 - KRS_H, x1 = X(k.x) + ca * u1, y1 = Y(k.y) + sa * u1 - KRS_H;
            bool cloth = i == 2 || i == 4;   // wound with red cloth where the hands go
            krsBar(x0, y0, x1, y1, "#1c0c14", 6); krsBar(x0, y0, x1, y1, cloth ? "#a81c2c" : "#6a3e1c", 4); krsBar(x0, y0 - 1, x1, y1 - 1, cloth ? "#f0584a" : "#b87c42", 2);
            l.globalAlpha = 1; return;
          }
          var (wx, wy) = Sim.krsSled(k); bool fly = k.st == "fly"; double dir = k.w < 0 ? -1 : 1, v = fly ? 1 : Min(1, Abs(k.v) / C.full), ux = fly ? k.ux : -Sin(k.a) * dir, uy = fly ? k.uy / C.squash : Cos(k.a) * dir;
          int f = (((int)Round(Atan2(uy, ux) / (PI / 8)) % 16) + 16) % 16; double hop = fly ? Round(Abs(Sin(k.stT * 13)) * 5 * (1 - k.stT / C.fly)) : v > 0.5 ? Floor(s.t * 22) % 2 : 0, sx = Round(X(wx)), sy = Round(Y(wy));
          if (a.krsK == 9) { l.drawImage(SP["krsSled"][f + 16].n, sx - 21, sy - 27 - hop); l.globalAlpha = 1; return; }
          pxEllipse(l, sx, sy + 1, 17, 9, "rgba(30,50,90,0.3)");
          if (!fly) { bool on = k.st != "loose"; double ex = X(k.x) + (on ? ca * C.arm : 0), ey = Y(k.y) + (on ? sa * C.arm : 5) - KRS_H; for (int o = -1; o <= 1; o += 2) { double tx = sx + ux * PPU * o * 5 - Cos(k.a) * 9, ty = sy + uy * PPU * o * 5 * C.squash - Sin(k.a) * 9 * C.squash - 6; for (int i = 0; i <= 12; i++) { double p = i / 12.0, sag = Sin(p * PI) * 6 * (1 - v); l.fillStyle = i % 2 != 0 ? "#e8c890" : "#7a5228"; l.fillRect(Round(ex + (tx - ex) * p), Round(ey + (ty - ey) * p + sag), 2, 2); } } }   // the rope, off the pole's end or wound round the post
          l.drawImage(SP["krsSled"][f].n, sx - 21, sy - 27 - hop);
          if (v > 0.35) for (int i = 0; i < 14; i++) { double p = (s.t * 3.2 + hash(i, 5)) % 1, sd = (hash(i, 7) - 0.5) * 16; l.globalAlpha = (1 - p) * v; l.fillStyle = i % 3 != 0 ? "#ffffff" : "#cfe8fa"; double z = i % 4 != 0 ? 2 : 3; l.fillRect(Round(sx - ux * (14 + p * 26) - uy * sd), Round(sy - uy * C.squash * (14 + p * 26) + ux * sd * 0.7 - Sin(p * PI) * 11), z, z); }   // snow from under the runners
          l.globalAlpha = 1;
        }
        static void krsAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var k = s.krs; var C = CONFIG.carousel; double x = X(k.x), y = Y(k.y), q = krsUp(k);
          if (k.st == "stand" && s.t - k.touch > 0.6 && !s.over) for (int dir = -1; dir <= 1; dir += 2) for (int i = 0; i < 4; i++) {   // run round, this way or that
            double u = (i + s.t * 1.5 % 1) / 4, a = PI / 2 + dir * (0.35 + u * 2.4), r = 20 * PPU, cx = x + Cos(a) * r, cy = y + Sin(a) * r * C.squash, vx = -Sin(a) * dir, vy = Cos(a) * dir * C.squash, m = Hypot(vx, vy); vx /= m; vy /= m;
            for (int pass = 0; pass < 2; pass++) { bool top = pass != 0; l.globalAlpha = Min(Min(1, u * 4), (1 - u) * 4) * (top ? 1 : 0.7); l.fillStyle = top ? "#ffd84a" : "#3a1c10"; for (int j = 0; j < 6; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(cx - vx * j * 1.2 - vy * sd * j * 1.4) - (top ? 1 : 2), Round(cy - vy * j * 1.2 + vx * sd * j * 1.4) - (top ? 1 : 0), top ? 3 : 5, top ? 2 : 3); }
          }
          if (q > 0.9 && k.st != "gone") for (int i = 0; i < C.laps; i++) {   // a light for each turn, over the sun
            double a = -PI / 2 + (i - (C.laps - 1) / 2) * 0.42; bool lit = i < k.laps, hot = k.st == "loose" && Floor(s.t * 12 + i) % 2 != 0; double now = i == k.laps ? (Abs(k.turn) / (PI * 2)) % 1 : 0, bx = Round(x + Cos(a) * 25), by = Round(y - 47 + Sin(a) * 19);
            l.globalAlpha = 1; l.fillStyle = "#1c0c14"; l.fillRect(bx - 4, by - 3, 8, 7); l.fillRect(bx - 3, by - 4, 6, 9); l.fillStyle = lit ? hot ? "#ffffff" : "#ffc83a" : "#5a5a78"; l.fillRect(bx - 3, by - 3, 6, 7); if (!lit && now > 0) { double n = Round(now * 7); l.fillStyle = "#e8943a"; l.fillRect(bx - 3, by + 4 - n, 6, n); } if (lit) { l.fillStyle = "#fff6b8"; l.fillRect(bx - 2, by - 2, 2, 2); }
          }
          foreach (var p in k.air) { double u = p.t / C.toss, bx = X(p.x0 + (p.x - p.x0) * u), by = Y(p.y0 + (p.y - p.y0) * u) - Sin(u * PI) * 30 - 6; l.globalAlpha = 1; shadow(Round(bx), Round(Y(p.y0 + (p.y - p.y0) * u)), 7); spr("bagel", 0, bx, by, Floor(u * 6) % 2 == 0); }
          l.globalAlpha = 1;
        }
        static readonly string[] KRS_BIT = { "#cc2c34", "#ffcc44", "#855028", "#2850b4" };
        static void krsFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "krshit") {   // a star and a puff of snow
            for (int i = 0; i < 9; i++) { double a = i * 0.7 + f.n, d = e * (12 + i % 3 * 5) + 4; l.globalAlpha = 1 - q; l.fillStyle = i % 3 != 0 ? "#ffffff" : "#bcdcf4"; double z = i % 2 != 0 ? 3 : 2; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.7 - Sin(q * PI) * 6), z, z); }
            if (q < 0.5) { l.globalAlpha = 1; l.fillStyle = q < 0.2 ? "#ffffff" : "#ffe06a"; double r = Round(4 + e * 8); for (int w = 0; w < 4; w++) { double dx = w == 0 ? 1 : w == 1 ? -1 : 0, dy = w == 2 ? 1 : w == 3 ? -1 : 0; for (int i = 2; i < r; i++) l.fillRect(Round(x + dx * i) - 1, Round(y - 4 + dy * i) - 1, i < r * 0.6 ? 3 : 2, i < r * 0.6 ? 3 : 2); } }
            l.globalAlpha = 1; return;
          }
          double R = f.r * PPU;   // krsburst: boards, runners and snow
          for (int i = 0; i < 3; i++) { l.globalAlpha = (1 - q) * 0.7; double r = R * (0.4 + e * (0.5 + i * 0.12)); l.fillStyle = "#ffffff"; krsRing(x, y, r, 60, i, 3); }
          for (int i = 0; i < 70; i++) { double a = i * 2.4 + f.seed, d = R * (0.15 + 0.95 * hash(i, 3)) * e, z = Sin(Min(1, q * 1.15) * PI) * (10 + 26 * hash(i, 8)), g = Round((6 - 4 * q) * (0.5 + 0.8 * hash(i, 5))); l.globalAlpha = Min(1, (1 - q) * 1.8); pxEllipse(l, Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.72 - z), g + 1, g, i % 3 != 0 ? "#ffffff" : "#c4e0f6"); }
          for (int i = 0; i < 12; i++) { double a = i * 0.55 + f.seed * 3, d = (12 + 30 * hash(i, 4)) * e, z = Sin(Min(1, q * 1.3) * PI) * (18 + 16 * hash(i, 6)), t = a + q * 9; l.globalAlpha = Min(1, (1 - q) * 2.4); krsBar(x + Cos(a) * d - Cos(t) * 5, y + Sin(a) * d * 0.72 - z - Sin(t) * 4, x + Cos(a) * d + Cos(t) * 5, y + Sin(a) * d * 0.72 - z + Sin(t) * 4, KRS_BIT[i % 4], 3); }
          l.globalAlpha = 1;
        }
    }
}
