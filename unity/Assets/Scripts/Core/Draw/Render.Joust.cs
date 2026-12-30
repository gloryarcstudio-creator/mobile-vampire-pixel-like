// render.js: событие «Призрачный турнир» (C387): jstUp, jstBob, jstLift, jstAim, jstGait, jstSteed, jstLance, jstMark, jstGround, jstActors, jstDraw, jstMount, jstAir, jstFx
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
        // Призрачный турнир (Sim.Joust.cs). `jstUp`: how much of the barrier is out of the ground; `jstLift`: how many pixels up the saddle holds him; `jstAim`: 0 the lance upright, 1 couched; `jstGait`: which frame; `jstSteed`: a horse whose hooves stand
        // at (x, y); `jstLance`; `jstGround`: the sand of the two lanes, where to gallop or to wait; `jstActors`: barrier, flags, horses, each at its depth in the crowd (kept and used again); `jstDraw`: one of them; `jstAir`: over the crowd: the score, arrows; `jstFx`: dust, splinters
        static double jstUp(Joust M) { var C = CONFIG.joust; double q = M.st == "win" ? Max(0, 1 - M.stT / 0.7) : M.st == "gone" ? M.won >= C.score ? 0 : Max(0, 1 - M.stT / C.gone) : Min(1, M.t / C.rise); return q * (2 - q); }
        static double jstBob(double t) => Round(Sin(Floor(t * 12) % 6 / 6 * PI * 2 + 0.6) * 2);   // as the horse's frames go
        static double jstLift(Game s) { if (!Sim.jstOn(s) || s.over) return 0; var M = s.jst; double q = T(M.won + M.lost) ? 1 : Min(1, M.st == "set" ? M.stT / 0.28 : 1); return Round(29 * q + Sin(q * PI) * 9) + (s.hero.moving ? jstBob(s.t) : 0); }
        static double jstAim(Game s, Joust M) => M.st == "set" ? Min(1, M.stT / 0.5) : M.st == "run" ? M.met ? Max(0, 1 - (s.t - M.hop) / 0.6) : 1 : 0;
        static int jstGait(double t, bool run) => run ? (int)(Floor(t * 12) % 6) : 6 + (int)(Floor(t * 1.6) % 2);
        static void jstSteed(int side, double x, double y, double dir, double t, bool run, double al)
        {
          var im = SP["jstHorse"][jstGait(t, run) + side * 8]; double x0 = Round(x) - (dir < 0 ? 40 : 25), y0 = Round(y) - 52;
          if (run) for (int i = 2; i > 0; i--) { l.globalAlpha = al * (0.3 - i * 0.09); l.drawImage(dir < 0 ? im.f : im.n, x0 - dir * i * 9, y0); }   // it leaves a pale trail of itself
          l.globalAlpha = al; l.drawImage(dir < 0 ? im.f : im.n, x0, y0);
          for (int i = 0; i < 7; i++) {   // cold fire at the hooves
            double q = (t * 2.2 + hash(i, 3)) % 1, u = (hash(i, 5) - 0.5) * 44 - (run ? dir * q * 22 : 0); l.globalAlpha = al * (1 - q) * 0.85; l.fillStyle = side != 0 ? i % 2 != 0 ? "#ff6a4a" : "#ffb07a" : i % 2 != 0 ? "#8af0ff" : "#e6fcff";
            double z = q < 0.4 ? 3 : 2; l.fillRect(Round(x + u), Round(y - 1 - q * (run ? 9 : 15)), z, z);
          }
          l.globalAlpha = 1;
        }
        static readonly string[][] JST_POLE = { new[] { "#ffffff", "#3a78f0" }, new[] { "#cc2438", "#40304e" } };
        static void jstLance(double x, double y, double k, double dir, int side, double al, bool broken)   // from the hand (x, y)
        {
          double an = -1.36 + 1.3 * k, ux = Cos(an) * dir, uy = Sin(an); int n = broken ? 16 : 46; var c = JST_POLE[side];
          l.globalAlpha = al; l.fillStyle = "#1c0c14"; for (int i = -12; i <= n; i++) l.fillRect(Round(x + ux * i) - 2, Round(y + uy * i) - 2, 5, 5);
          for (int i = -11; i < n; i++) { bool m = i > 40; l.fillStyle = m ? "#fff2a0" : c[(i + 20) / 5 % 2]; l.fillRect(Round(x + ux * i) - 1, Round(y + uy * i) - 1, m ? 2 : 3, m ? 2 : 3); }
          for (int i = 3; i < 8; i++) { int r = 8 - i; l.fillStyle = i < 5 ? "#ffc83a" : "#d8921e"; for (int j = -r; j <= r; j++) l.fillRect(Round(x + ux * i - uy * j), Round(y + uy * i + ux * j), 2, 2); }   // the guard before his hand
          l.globalAlpha = 1;
        }
        static void jstMark(double x, double y, double r, double t)   // here! a ring closing in on the spot
        {
          const double S = 0.42; for (int p = 0; p < 2; p++) { double R = r * (p != 0 ? 1 : 1.75 - 0.75 * (t * 1.3 % 1)); l.globalAlpha = p != 0 ? 1 : t * 1.3 % 1; for (int i = 0; i < 34; i++) { double a = (i + (p != 0 ? t * 5 % 1 : 0)) / 34 * PI * 2; l.fillStyle = i % 2 != 0 ? "#ffd84a" : "#ffffff"; l.fillRect(Round(x + Cos(a) * R) - 1, Round(y + Sin(a) * R * S) - 1, 3, 2); } }
          l.globalAlpha = 1;
        }
        static void jstGround(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.jst; var C = CONFIG.joust; double q = jstUp(M), y = Round(Y(M.y)), L = Round(C.lane * PPU), x0 = Round(X(M.x - C.half)) - 24, w = Round(C.half * 2 * PPU) + 48;
          for (int i = 0; i < w; i += 4) {   // sand strewn for the horses, ragged at the edges
            double e = Min(Min(1, i / 26.0), (w - i) / 26) * q, a = Round((L + 13 + (hash(i, M.n) - 0.5) * 6) * e), b = Round((L + 11 + (hash(i, 7) - 0.5) * 6) * e); if (a < 2) continue;
            l.globalAlpha = 0.5; l.fillStyle = "#d8bc84"; l.fillRect(x0 + i, y - a, 4, a + b); l.globalAlpha = 0.45; l.fillStyle = "#8a6c44"; l.fillRect(x0 + i, y - a, 4, 1); l.fillRect(x0 + i, y + b - 1, 4, 1);
            if (e > 0.9 && hash(i, 11) > 0.45) { double v = hash(i, 13), z = v > 0.5 ? L : -L; l.globalAlpha = 0.55; l.fillStyle = "#6e5232"; l.fillRect(x0 + i, y + z + Round((v * 4 % 1 - 0.5) * 14), 3, 2); }   // hoofprints
          }
          l.globalAlpha = 1;
          if (M.st == "call") { var (px, py) = Sim.jstPost(M); jstMark(X(px), Y(py) - 2, 24, s.t); }
          if (M.st == "turn" && M.on) jstMark(X(M.x + M.kd * C.half), y + L, 20, s.t);
          if (M.on && (M.st == "set" || M.st == "run" && !M.met)) for (int i = 0; i < 7; i++) {   // that way!
            double u = (i + s.t * 2.6 % 1) / 7, cx = X(M.x + M.kd * C.half * 0.9 - M.kd * u * C.half * 1.75), d = -M.kd; l.globalAlpha = Min(Min(1, u * 5), (1 - u) * 5) * 0.95;
            for (int p = 0; p < 2; p++) { bool top = p != 0; l.fillStyle = top ? "#ffd84a" : "#5a3210"; for (int j = 0; j < 7; j++) for (int sd = j != 0 ? -1 : 1; sd <= 1; sd += 2) l.fillRect(Round(cx - d * j * 1.3) - (top ? 1 : 2), Round(y + L + sd * j * 1.1) - (top ? 1 : 1), top ? 3 : 5, top ? 2 : 4); }
          }
          l.globalAlpha = 1;
        }
        static readonly List<Foe> jstPool = new List<Foe>();
        static void jstAct(List<Foe> actors, Joust M, int slot, int part, double x, double y)
        {
          while (jstPool.Count <= slot) jstPool.Add(new Foe());
          var a = jstPool[slot]; a.jstS = M; a.jstK = part; a.x = x; a.y = y; actors.Add(a);
        }
        static void jstActors(Game s, List<Foe> actors)
        {
          var M = s.jst; var C = CONFIG.joust; double foot = CONFIG.bog.foot; bool won = M.won >= C.score;
          if (jstUp(M) > 0) { jstAct(actors, M, 0, 0, M.x, M.y - foot); for (int d = -1; d <= 1; d += 2) jstAct(actors, M, d < 0 ? 1 : 2, d == M.side ? 1 : 2, M.x + d * (C.half + 7), M.y - foot + 0.1); }
          jstAct(actors, M, 3, 3, M.hx, M.hy - foot + 0.02);
          if (!won || M.st == "win" && M.stT < 1.6) jstAct(actors, M, 4, 4, M.kx, M.y - C.lane - foot);
        }
        static void jstDraw(Game s, Foe a, Func<double, double> X, Func<double, double> Y)
        {
          var M = a.jstS; var C = CONFIG.joust; double q = jstUp(M), x = Round(X(a.x)), y = Round(Y(a.y + CONFIG.bog.foot));
          if (a.jstK < 3) {
            double sh = Round((1 - q) * (a.jstK != 0 ? 58 : 26)), wob = q < 1 && M.st == "up" ? Floor(s.t * 30) % 2 : 0;
            l.save(); l.beginPath(); l.rect(x - 150, y - 80, 300, 83); l.clip();
            if (a.jstK != 0) l.drawImage(SP["jstFlag"][(a.jstK - 1) * 4 + (int)(Floor(s.t * 7) % 4)].n, x - 7 + wob, y - 56 + sh);
            else { for (int i = 0; i < 8; i++) l.drawImage(SP["jstRail"][(i < 4) == (M.side < 0) ? 0 : 1].n, x - 136 + i * 34 + wob, y - 22 + sh); l.drawImage(SP["jstRail"][2].n, x - 7 + wob, y - 22 + sh); }
            l.restore(); return;
          }
          double fade = M.st == "up" ? Min(1, M.stT / 0.8) : M.st == "gone" ? Max(0, 1 - M.stT / C.gone) : 1;
          if (a.jstK == 3) {   // his
            if (M.on && !s.over) { jstMount(s, X, Y, M.till - s.t < 2 && Floor(s.t * 9) % 2 != 0 ? 0.55 : 1); return; }
            bool off = M.st == "gone" && M.won + M.lost > 0; double hxx = off ? x + M.hd * M.stT * 170 : x; shadow(hxx, y, Round(40 * fade)); jstSteed(0, hxx, y - Round((1 - fade) * 10), M.hd, s.t, off, 0.96 * fade); return;   // its work done, it gallops away
          }
          bool run = M.st == "run" && M.kv > 0; double k = jstAim(s, M), al = 0.96 * fade;   // the knight
          if (M.st == "win") {   // out of the saddle he goes; his horse gallops on and melts away
            double u = Min(1, M.stT / 0.7), d = -M.kd, xx = x + d * u * 40, yw = y - 28 * (1 - u) - Sin(u * PI) * 26 - 8, g = Max(0, 1 - Max(0, M.stT - 0.9) / 0.7); var imw = SP["jstRider"][2];
            jstSteed(1, x + M.kd * M.stT * 150, y, M.kd, s.t, true, Max(0, 1 - M.stT / 0.8));
            l.globalAlpha = g; l.save(); l.translate(Round(xx), Round(yw)); l.rotate(d * Round(Min(1, u * 1.15) * 6) * PI / 4); l.drawImage(M.kd < 0 ? imw.f : imw.n, -20, -20); l.restore();
            for (int i = 0; i < 12; i++) { double p = (s.t * 1.1 + i / 12.0) % 1; l.globalAlpha = (1 - p) * (u < 1 ? 0 : 1) * Min(1, g * 2); l.fillStyle = i % 2 != 0 ? "#d6cdf0" : "#ff8a7a"; l.fillRect(Round(xx - 16 + i * 3 + Sin(p * 5 + i) * 3), Round(yw + 6 - p * 34), 2, 3); }
            l.globalAlpha = 1; return;
          }
          shadow(x, y, Round(40 * fade)); double yy = y - Round((1 - fade) * 10), bob = run ? jstBob(s.t) : 0; bool hit = M.last == 1 && s.t - M.hop < 0.8 && M.st != "set"; int pose = hit ? 2 : k > 0.5 ? 1 : 0; var im = SP["jstRider"][pose];
          if (!hit && pose == 0) jstLance(x + M.kd * 7, yy - 34 - bob, k, M.kd, 1, al, M.last == -1 && s.t - M.hop < 1);
          jstSteed(1, x, yy, M.kd, s.t, run, al);
          l.globalAlpha = al; l.drawImage(M.kd < 0 ? im.f : im.n, x - (M.kd < 0 ? 21 : 18), yy - 64 - bob); l.globalAlpha = 1;
          if (!hit && pose == 1) jstLance(x + M.kd * 6, yy - 38 - bob, k, M.kd, 1, al, M.last == -1 && s.t - M.hop < 1);
        }
        static void jstMount(Game s, Func<double, double> X, Func<double, double> Y, double al)   // the horse under him, over his legs; the lance in his hand
        {
          var M = s.jst; var h = s.hero; double x = X(h.x), y = Round(Y(h.y + CONFIG.bog.foot)), d = h.facing < 0 ? -1 : 1, up = jstLift(s), k = jstAim(s, M);
          shadow(x, y, 40); jstSteed(0, x, y, d, s.t, h.moving, al);
          if (up > 14) jstLance(Round(x) + d * 7, y + 1 - up, k, d, 0, al, M.last == 1 && s.t - M.hop < 1 && M.st != "set");
        }
        static void jstAir(Game s, Func<double, double> X, Func<double, double> Y)
        {
          var M = s.jst; var C = CONFIG.joust; double q = jstUp(M), x = Round(X(M.x)), y = Round(Y(M.y));
          if (q > 0.9 && M.st != "gone") for (int i = 0; i < C.score * 2; i++) {   // little shields over the middle: the passes of each
            bool his = i < C.score; double j = his ? C.score - 1 - i : i - C.score; bool on = j < (his ? M.won : M.lost), hot = on && s.t - M.hop < 0.9 && j == (his ? M.won : M.lost) - 1 && Floor(s.t * 12) % 2 != 0; double bx = x + (his ? -1 : 1) * (8 + j * 12) - 4, by = y - 38 - (hot ? 3 : 0);
            l.fillStyle = "#1c0c14"; l.fillRect(bx - 1, by - 1, 10, 8); l.fillRect(bx, by + 7, 8, 2); l.fillRect(bx + 2, by + 9, 4, 1);
            l.fillStyle = on ? hot ? "#ffffff" : his ? "#3a8aff" : "#ff3a4a" : "#6e6484"; l.fillRect(bx, by, 8, 6); l.fillRect(bx + 1, by + 6, 6, 1); l.fillRect(bx + 2, by + 7, 4, 1); if (on) { l.fillStyle = "#fff2a0"; l.fillRect(bx + 3, by + 1, 2, 5); l.fillRect(bx + 1, by + 2, 6, 2); }
          }
          double tx, ty;
          if (M.st == "call") (tx, ty) = Sim.jstPost(M); else if (M.st == "turn" && M.on && (s.hero.x - M.x) * M.kd < C.half * 0.6) { tx = M.x + M.kd * C.half; ty = M.y + C.lane; } else return;
          if (s.over) return;
          double ax = Round(X(tx)), ay = Round(Y(ty)) - (M.st == "call" ? 66 : 26) + Round(Sin(s.t * 6) * 3);
          for (int p = 0; p < 2; p++) { bool top = p != 0; l.fillStyle = top ? "#ffd84a" : "#1c0c14"; int o = top ? 0 : 1; l.fillRect(ax - 2 - o, ay - 9 - o, 5 + o * 2, 9 + o); for (int i = 0; i < 6; i++) l.fillRect(ax - 6 + i - o, ay + i - (top ? 0 : 1), 13 - i * 2 + o * 2, top ? 1 : 3); }
        }
        static void jstFx(Fx f, Func<double, double> X, Func<double, double> Y)
        {
          double q = f.t / f.life, x = X(f.x), y = Y(f.y), e = 1 - (1 - q) * (1 - q);
          if (f.type == "jsttrod") { for (int i = 0; i < 7; i++) { double a = i * 0.9 + f.n, d = 3 + e * (9 + i % 3 * 4), z = i % 2 != 0 ? 4 : 3; l.globalAlpha = (1 - q) * 0.9; l.fillStyle = i % 3 != 0 ? "#e2cda0" : "#ffffff"; l.fillRect(Round(x + Cos(a) * d), Round(y + Sin(a) * d * 0.6 - Sin(q * PI) * 5), z, z); } l.globalAlpha = 1; return; }
          bool mine = f.type == "jstclash"; double R = f.r * PPU; int n = mine ? 26 : 14;
          if (mine) for (int i = 0; i < 3; i++) { double r = R * (0.25 + e * (0.75 - i * 0.16)); l.globalAlpha = (1 - q) * (0.9 - i * 0.2); l.fillStyle = i != 0 ? "#ffe9a8" : "#ffffff"; for (int j = 0; j < 56; j++) { double a = j / 56.0 * PI * 2; l.fillRect(Round(x + Cos(a) * r) - 1, Round(y + 14 * PPU + Sin(a) * r * 0.6) - 1, 3, 2); } }   // the crowd is thrown back
          double y1 = mine ? y - 22 : y - 18;
          if (q < 0.45) { l.globalAlpha = 1; double r = (mine ? 26 : 16) * Min(1, 0.35 + q * 3); for (int p = 0; p < 2; p++) for (int i = 0; i < 8; i++) { double a = i * PI / 4 + f.seed * 6, m = (i % 2 != 0 ? 0.55 : 1) * r * (p != 0 ? 0.62 : 1); for (int j = 0; j < m; j++) { double z = Max(1, Round((1 - j / m) * (p != 0 ? 4 : 6))); l.fillStyle = p != 0 ? "#ffffff" : mine ? "#ffc83a" : "#ff4a4a"; l.fillRect(Round(x + Cos(a) * j - z / 2), Round(y1 + Sin(a) * j - z / 2), z, z); } } }
          for (int i = 0; i < n; i++) {   // splinters of the lance
            double a = hash(i, 3) * 6.28 + f.seed, d = (10 + 44 * hash(i, 5)) * e, z = Sin(Min(1, q * 1.2) * PI) * (14 + 24 * hash(i, 8)), t = a * 2 + q * 11, px = x + f.a * -12 * e + Cos(a) * d, py = y1 + Sin(a) * d * 0.6 - z + e * 26;
            l.globalAlpha = Min(1, (1 - q) * 2.2); krsBar(px - Cos(t) * 4, py - Sin(t) * 3, px + Cos(t) * 4, py + Sin(t) * 3, i % 4 == 3 ? "#ffc83a" : i % 2 != 0 ? "#ffffff" : mine ? "#3a78f0" : "#cc2438", 2);
          }
          l.globalAlpha = 1;
        }
    }
}
