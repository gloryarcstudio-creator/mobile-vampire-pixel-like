// render.js: событие «Вагонетки» (C396): trlUp, trlSeen, trlGround, trlActors, trlDraw, trlAir, trlFx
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
        // Вагонетки (Sim.Trolley.cs). `trlUp`: how much of the track is out of the floor; `trlSeen`: are the live rails alight; `trlGround`: the track, the way the next train will take; `trlActors`: the lever, the carts, each at its depth in the crowd (kept and used again); `trlDraw`: one of them;
        // `trlAir`: over the crowd: the beam of the lamp, an arrow over the lever, dust; `trlFx`: blows, a heap smashed, the ore that is spilt
        static double trlUp(Trolley M) => M.st == "up" ? Min(1, M.stT / CONFIG.trolley.rise) : M.st == "gone" ? Max(0, 1 - M.stT / CONFIG.trolley.gone) : 1;
        static bool trlSeen(Trolley M) => M.st == "warn" || M.st == "go";
        static void trlTile(int n, double x, double y, double al) { if (y > H || y < -40) return; l.globalAlpha = al; l.drawImage(SP["trlRail"][n].n, x - 15, y); }
        static void trlGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.trl; var C = CONFIG.trolley; double q = trlUp(M), px = Round(X(M.x)), py = Round(Y(M.y)), R = Round(q * (C.to + 8) * PPU), wide = Round(C.wide * PPU); bool hot = trlSeen(M), up = M.uy < 0, jig = hot && Floor(s.t * 30) % 2 != 0;
          l.save(); l.beginPath(); l.rect(px - wide - 30, py - R, wide * 2 + 60, R * 2); l.clip();
          for (int i = 0; i < 9; i++) trlTile(hot ? 3 : 0, px, up ? py + i * 40 : py - i * 40 - 40, i > 7 ? 0.5 : 1);
          for (int z = 0; z < 2; z++) {
            bool live = z == 1; double sd = live ? M.side : -M.side; var im = SP["trlRail"][(live ? 3 : 0) + (up ? 2 : 1)]; for (int i = 0; i < 8; i++) trlTile(live ? 3 : 0, px + sd * wide, up ? py - 109 - i * 40 - 40 : py + 109 + i * 40, live ? i > 6 ? 0.5 : 1 : i > 6 ? 0.35 : 0.7);
            l.globalAlpha = live ? 1 : 0.7; l.drawImage(sd > 0 ? im.n : im.f, sd > 0 ? px - 15 : px - 90, up ? py - 109 : py);
          }
          if (M.st != "gone" && q >= 1 && M.k < C.trains) for (int i = 0; i < 12; i++) {   // that way it goes: arrow heads run along between the live rails
            double u = (i + s.t * (hot ? 2.4 : 0.9) % 1) / 12, f = u * 150 + 4; var (gx, gy) = Sim.trlAt(M, f, M.side); var (g2, _) = Sim.trlAt(M, f + 3, M.side); double dx = (g2 - gx) / 3, L = Hypot(dx, 1), ux = dx / L, uz = M.uy / L, cx = X(gx), cy = Y(gy);
            l.globalAlpha = Min(Min(1, u * 8), (1 - u) * 4) * (hot ? 1 : 0.8);
            for (int p = 0; p < 2; p++) { bool top = p != 0; l.fillStyle = top ? hot ? "#ff4a34" : "#ffd458" : "#2a0c08"; for (int j = 0; j < 6; j++) for (int e = j != 0 ? -1 : 1; e <= 1; e += 2) l.fillRect(Round(cx - ux * j * 1.1 - uz * j * e) - (top ? 1 : 2), Round(cy - uz * j * 1.1 + ux * j * e) - (top ? 1 : 2), top ? 3 : 5, top ? 3 : 5); }
          }
          l.restore();
          if (q < 1) for (int i = 0; i < 26; i++) {   // earth thrown up where it is coming out
            int e = i % 2 != 0 ? 1 : -1, sd = i % 4 > 1 ? 1 : -1; double b = (s.t * 2.6 + hash(i, 3)) % 1, y = py + e * R, x = px + (e * M.uy > 0 ? sd * Min(1, R / 109) * wide : 0) + (hash(i, 5) - 0.5) * 34; if (R < 4) break;
            l.globalAlpha = (1 - b) * 0.9; l.fillStyle = i % 3 != 0 ? "#8a7a9a" : "#d8cce4"; l.fillRect(Round(x), Round(y - Sin(b * PI) * 14), 3, 3);
          }
          if (jig || M.st == "go") for (int i = 0; i < 30; i++) {   // the floor trembles: pebbles hop between the rails
            double f = (hash(i, 7) * 2 - 0.8) * 130; var (gx, gy) = Sim.trlAt(M, f, M.side); double b = Abs(Sin(s.t * (17 + i % 5) + i * 1.7)); l.globalAlpha = 0.95; l.fillStyle = i % 2 != 0 ? "#c8bcd8" : "#8a7e9c"; l.fillRect(Round(X(gx) + (hash(i, 9) - 0.5) * 30), Round(Y(gy) - b * 6), 2, 2);
          }
          l.globalAlpha = 1;
        }
        static readonly List<Foe> trlPool = new List<Foe>();
        static void trlAct(List<Foe> actors, Trolley M, int slot, int part, double f, double x, double y)
        {
          while (trlPool.Count <= slot) trlPool.Add(new Foe());
          var a = trlPool[slot]; a.trlS = M; a.trlK = part; a.trlF = f; a.x = x; a.y = y; actors.Add(a);
        }
        static void trlActors(Game s, List<Foe> actors)
        {
          var M = s.trl; var C = CONFIG.trolley; double foot = CONFIG.bog.foot; trlAct(actors, M, 0, -1, 0, M.x + C.lever, M.y - foot);
          if (M.st == "go") for (int i = 0; i < M.len; i++) { double f = M.head - i * C.gap; if (f < -C.from || f > C.to) continue; var (x, y) = Sim.trlAt(M, f, M.side); trlAct(actors, M, i + 1, i, f, x, y - foot + 0.05); }
          if (M.tip != null) { var (x, y) = Sim.trlAt(M, M.tip.f, M.side); trlAct(actors, M, 10, 9, M.tip.f, x, y - foot + 0.05); }
        }
        static void trlDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var M = a.trlS; var C = CONFIG.trolley; double q = trlUp(M), x = Round(X(a.x)), y = Round(Y(a.y + CONFIG.bog.foot)); int up = M.uy < 0 ? 5 : 0;
          if (a.trlK < 0) {   // the lever
            double sh = Round((1 - q) * 42), t = s.t - M.flip; bool hot = !trlSeen(M) || Floor(s.t * 8) % 2 != 0; int kk = t < 0.22 && Floor(t * 30) % 2 != 0 ? 1 : 0;
            if (q < 1) { l.save(); l.beginPath(); l.rect(x - 20, y - 60, 40, 62); l.clip(); } else shadow(x, y, 24);
            l.drawImage(SP["trlLever"][(M.side > 0 ? 1 : 0) + (M.k < C.trains && hot ? 2 : 0)].n, x - 15 + kk, y - 37 + sh); if (q < 1) l.restore(); return;
          }
          bool loose = a.trlK == 9, over = loose && M.tip.q > 0; double g = loose && M.st == "gone" ? q : loose ? 1 : Min(Min(1, (C.to - a.trlF) / 24), (a.trlF + C.from) / 16); int kind = loose ? 1 : a.trlK != 0 ? 1 + a.trlK % 2 : 0;
          l.globalAlpha = Max(0, g);
          if (over) {   // it goes over on its side, away from the hero's half
            double t = M.tip.q, d = -M.side, jump = Round(Sin(t * PI) * 5); var imt = SP["trlCart"][30 + (up != 0 ? 4 : 0) + (int)Min(3, Floor(t * 4))]; shadow(x + d * 8, y, 34); l.drawImage(d > 0 ? imt.n : imt.f, d > 0 ? x - 14 : x - 32, y - 30 - jump); l.globalAlpha = 1; return;
          }
          double e = a.trlF > 0 && a.trlF < C.bend ? a.trlF / C.bend : 0, sl = C.wide * 6 * e * (1 - e) / C.bend; int k = (int)Min(4, Round(Atan(sl) / 0.21)); var im = SP["trlCart"][kind * 10 + up + k]; bool run = !loose || M.tip.f < C.stop; double hop = run && hash(Floor(s.t * 18), a.trlK + 3) > 0.6 ? 1 : 0;
          shadow(x, y, 28); l.drawImage(M.side > 0 ? im.n : im.f, x - 23, y - 30 - hop);
          bool hard = loose && run; int n = hard ? 16 : k > 1 ? 9 : 3; if (run) for (int i = 0; i < n; i++) {   // sparks from under the wheels
            double b = (s.t * 5 + hash(i, a.trlK + 11)) % 1; int w = i % 2 != 0 ? 1 : -1; l.globalAlpha = (1 - b) * Max(0, g); l.fillStyle = b < 0.3 ? "#ffffff" : i % 3 != 0 ? "#ffd458" : "#ff8a3a"; l.fillRect(Round(x + w * (9 + b * 13 * hash(i, 5))), Round(y - M.uy * b * (hard ? 26 : 17) - Sin(b * PI) * 7), b < 0.5 ? 3 : 2, 2);
          }
          l.globalAlpha = 1;
        }
        static void trlAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.trl; var C = CONFIG.trolley;
          if (M.st == "go" && M.head > -C.from && M.head < C.to) {   // the beam of the lamp before it
            var (x, y) = Sim.trlAt(M, M.head, M.side); var (x2, y2) = Sim.trlAt(M, M.head + 5, M.side); double L = Hypot(x2 - x, y2 - y), ux = (x2 - x) / L, uy = (y2 - y) / L; l.fillStyle = "#ffe9a0";
            double n = Round(88 * Abs(uy)), g = Abs(uy), sg = Sign(uy); for (int i = 0; i < n; i++) { double d = 16 + i / g, w = 4 + (d - 16) * 0.2; l.globalAlpha = 0.26 * (1 - i / n); l.fillRect(Round(X(x) + ux * d - w), Round(Y(y) - 6 + uy * 16 + sg * i), Round(w * 2), 1); }
          }
          if (!T(s.trlFlips) && (M.st == "calm" || M.st == "warn") && !s.over) {   // touch it!
            double ax = Round(X(M.x + C.lever)), ay = Round(Y(M.y)) - 48 + Round(Sin(s.t * 6) * 3); for (int p = 0; p < 2; p++) { bool top = p != 0; l.fillStyle = top ? "#ffd458" : "#140a10"; int o = top ? 0 : 1; l.fillRect(ax - 2 - o, ay - 9 - o, 5 + o * 2, 9 + o); for (int i = 0; i < 6; i++) l.fillRect(ax - 6 + i - o, ay + i - (top ? 0 : 1), 13 - i * 2 + o * 2, top ? 1 : 3); }
          }
          l.globalAlpha = 1;
        }
        static void trlFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "trlhit") {   // a bump: a star, a few stars more flying off
            if (q < 0.5) { double r = 15 * Min(1, 0.4 + q * 3); l.globalAlpha = 1; for (int p = 0; p < 2; p++) for (int i = 0; i < 8; i++) { double a = i * PI / 4 + f.n, m = (i % 2 != 0 ? 0.5 : 1) * r * (p != 0 ? 0.6 : 1); for (int j = 0; j < m; j++) { double z = Max(1, Round((1 - j / m) * (p != 0 ? 3 : 5))); l.fillStyle = p != 0 ? "#ffffff" : "#ffb02c"; l.fillRect(Round(x + Cos(a) * j - z / 2), Round(y - 10 + Sin(a) * j - z / 2), z, z); } } }
            for (int i = 0; i < 5; i++) { double a = i * 1.26 + f.n * 0.7, d = 6 + e * 22; l.globalAlpha = 1 - q; l.fillStyle = i % 2 != 0 ? "#ffffff" : "#ffd458"; double bx = Round(x + Cos(a) * d), by = Round(y - 10 + Sin(a) * d * 0.7 - Sin(q * PI) * 8); l.fillRect(bx - 1, by, 3, 1); l.fillRect(bx, by - 1, 1, 3); }
            l.globalAlpha = 1; return;
          }
          bool ore = f.type == "trlspill"; double nn = ore ? 14 + Min(20, f.n * 2) : 22, R = ore ? 34 : 38;
          for (int i = 0; i < 12; i++) { double a = i * 0.524, d = R * (0.3 + 0.7 * e) * (0.8 + 0.4 * hash(i, 2)), z = Round((ore ? 6 : 8) * (1 - q * 0.6)); l.globalAlpha = (1 - q) * 0.6; l.fillStyle = i % 2 != 0 ? "#b8acc8" : "#8a7e9c"; l.fillRect(Round(x + (ore ? f.a * 10 : 0) + Cos(a) * d - z / 2), Round(y + Sin(a) * d * 0.55 - z / 2 - e * 6), z, z); }   // dust
          for (int i = 0; i < nn; i++) {   // lumps
            double a = ore ? (hash(i, 3) - 0.5) * 2.4 + (f.a > 0 ? 0 : PI) : hash(i, 3) * 6.28, d = (12 + 42 * hash(i, 5)) * e, z = Abs(Sin(Min(1, q * 1.3) * PI * 1.6)) * (1 - q) * (16 + 20 * hash(i, 8)); int w = 3 + i % 3; l.globalAlpha = Min(1, (1 - q) * 3);
            double bx = Round(x + Cos(a) * d), by = Round(y + Sin(a) * d * 0.6 - z); l.fillStyle = "#140a10"; l.fillRect(bx - 1, by - 1, w + 2, w + 2); l.fillStyle = ore && i % 3 != 0 ? i % 3 == 1 ? "#f0b02c" : "#54d0f4" : "#8c869c"; l.fillRect(bx, by, w, w); l.fillStyle = "#ffffff"; l.fillRect(bx, by, 2, 1);
          }
          l.globalAlpha = 1;
        }
    }
}
