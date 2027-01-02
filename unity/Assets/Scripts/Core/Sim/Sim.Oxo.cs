// core.js: Крестики-нолики (C400): oxoX, oxoY, oxoCell, oxoHurt, oxoSlash, oxoBurn, oxoRow, oxoCross, oxoWin, oxoStroke, oxoPlan, oxoNought, oxoGrip, oxoOver, oxoFall, oxoAct
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Крестики-нолики: w.oxo, the boards (see State.cs); w.oxoR, games won running; the constants are explained at OXO in core.js
        internal sealed class OxoK { public readonly double see = 112, draw = 0.32, first = 0.08, ahead = 1, idle = 1.8, @in = 0.09, edge = 1.75, away = 0.9, kb = 85, burn = 0.7, step = 0.5, hot = 2.2, wit = 0.72, wide = 20, run = 0.24, again = 0.2, side = 150, daze = 0.9, dust = 1.2, more = 0.12, most = 5, boss = 2.2, elite = 1.4, tie = 0.6, soon = 0.6, fade = 0.6, bigR = 175, bigW = 17; }
        internal static readonly OxoK OXO = new OxoK();
        internal static readonly int[][] OXO_ROWS = { new[] { 0, 1, 2 }, new[] { 3, 4, 5 }, new[] { 6, 7, 8 }, new[] { 0, 3, 6 }, new[] { 1, 4, 7 }, new[] { 2, 5, 8 }, new[] { 0, 4, 8 }, new[] { 2, 4, 6 } };
        internal static double oxoX(OxoBoard B, int i) => B.x + (i % 3 - 1) * B.c;
        internal static double oxoY(OxoBoard B, int i) => B.y + (i / 3 - 1) * B.c;
        static int oxoCell(OxoBoard B, double x, double y, double m) {   // which cell is that, at least `m` of a cell deep in it; -1 none
          double u = (x - B.x) / B.c + 1.5, v = (y - B.y) / B.c + 1.5, i = Floor(u), j = Floor(v);
          return i < 0 || j < 0 || i > 2 || j > 2 || u - i < m || u - i > 1 - m || v - j < m || v - j > 1 - m ? -1 : (int)(j * 3 + i);
        }
        static void oxoHurt(Game s, Weapon w, Foe e, double dmg, double ux, double uy, double kb) {
          damageEnemy(s, e, dmg * (e.boss ? OXO.boss : e.elite ? OXO.elite : 1), ux, uy, e.boss ? 0 : e.elite ? kb * 0.35 : kb); s.oxoHits++;
        }
        static void oxoSlash(Game s, Weapon w, OxoBoard B, int i, double dmg) {   // everybody in that cell is struck, and thrown off him
          var h = s.hero; double x = oxoX(B, i), y = oxoY(B, i), R = B.c / 2;
          forEnemiesNear(s, x, y, R * 1.5 + 14, e => {
            double fy = e.y + e.r * 0.6; if (!grdFair(e) || Abs(e.x - x) > R + e.r * 0.4 || Abs(fy - y) > R + e.r * 0.4) return;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1); oxoHurt(s, w, e, dmg, dx / d, dy / d, OXO.kb); e.oxoH = s.t + OXO.step;
          });
        }
        static void oxoBurn(Game s, Weapon w, WNums ws, OxoBoard B) {   // a new cross burns for a while: whoever treads on it is struck, once in `step` s; a new nought holds whoever steps in
          forEnemiesNear(s, B.x, B.y, B.c * 2.2 + 14, e => {
            if (!grdFair(e)) return; int i = oxoCell(B, e.x, e.y + e.r * 0.6, 0); if (i < 0 || !T(B.m[i])) return;
            if (B.m[i] == 2) { oxoGrip(s, e, B.at[i] + ws.grip); return; }
            if (e.oxoH > s.t || s.t > B.at[i] + OXO.hot) return;
            e.oxoH = s.t + OXO.step; B.g[i] = s.t; s.oxoTrod++; oxoHurt(s, w, e, ws.dmg * OXO.burn, 0, 0, 0); s.events.Add("oxoburn");
          });
        }
        static List<(int[] L, int free)> oxoRow(OxoBoard B, double v, int n) {   // the rows with `n` of the marks `v` and nothing of the other's: each as [row, its first free cell]
          double o = 3 - v; var R = new List<(int[], int)>();
          foreach (var L in OXO_ROWS) { int k = 0, free = -1; bool bad = false; foreach (int i in L) { if (B.m[i] == v) k++; else if (B.m[i] == o) bad = true; else if (free < 0) free = i; } if (k == n && !bad) R.Add((L, free)); }
          return R;
        }
        static int oxoCount(OxoBoard B, double v) { int n = 0; foreach (double q in B.m) if (q == v) n++; return n; }
        static void oxoCross(Game s, Weapon w, WNums ws, OxoBoard B, int i, bool by) {
          B.m[i] = 1; B.at[i] = s.t; s.oxoX++; if (by) s.oxoFell++;
          s.events.Add("oxox" + Math.Min(4, oxoCount(B, 1) - 1)); oxoSlash(s, w, B, i, ws.dmg);
          var R = oxoRow(B, 1, 3); if (R.Count > 0) oxoWin(s, w, ws, B, R); else if (B.aim < 0 || T(B.m[(int)B.aim])) oxoPlan(s, ws, B, ws.think);
        }
        static void oxoWin(Game s, Weapon w, WNums ws, OxoBoard B, List<(int[] L, int free)> R) {
          var h = s.hero; double k = 1 + OXO.more * Min(OXO.most, Or(w.oxoR, 0)), n = Max(1, ws.count), wide = OXO.wide * s.stats.area, at = 0.12;
          w.oxoR = Or(w.oxoR, 0) + 1; s.oxoWins++; if (R.Count > 1) s.oxoTwice++; s.oxoBest = Max(s.oxoBest, w.oxoR);
          B.st = "won"; B.t = 0; B.L = new List<OxoStroke>(); B.n = w.oxoR;
          addFx(s, new Fx { type = "oxodust", x = B.x, y = B.y, r = B.c * 1.5, seed = B.id % 97, t = 0, life = 0.8 });   // the slate is wiped: chalk in the eyes of all who stand on it
          forEnemiesNear(s, B.x, B.y, B.c * 2.2 + 14, e => { if (e.boss || !grdFair(e) || Max(Abs(e.x - B.x), Abs(e.y + e.r * 0.6 - B.y)) > B.c * 1.5 + e.r * 0.5) return; e.dazeT = Max(Or(e.dazeT, 0), OXO.dust * (e.elite ? 0.5 : 1)); s.oxoDust++; });
          for (int q = 0; q < n; q++) foreach (var (L, _) in R) {
            double a = Atan2(oxoY(B, L[2]) - oxoY(B, L[0]), oxoX(B, L[2]) - oxoX(B, L[0])); if (Cos(a) * h.dirX + Sin(a) * h.dirY > 0) a += PI;   // it runs towards those behind him
            B.L.Add(new OxoStroke { x = oxoX(B, L[1]), y = oxoY(B, L[1]), a = a + (q % 2 != 0 ? PI : 0), r = ws.reach * s.stats.area, w = wide, d = ws.line * k * (q != 0 ? 0.6 : 1), from = at, q = 0, big = 0 }); at += OXO.again;
          }
          if (T(ws.huge)) for (int q = 0; q < 2; q++) { B.L.Add(new OxoStroke { x = B.x, y = B.y, a = q != 0 ? PI * 0.29 : PI * 0.71, r = OXO.bigR * s.stats.area, w = OXO.bigW * s.stats.area, d = ws.line * k * ws.huge, from = at, q = 0, big = 1 }); at += OXO.again; }
          w.cd = ws.cd * s.stats.cd * OXO.soon; s.events.Add(R.Count > 1 ? "oxotwo" : "oxowin");
        }
        static void oxoStroke(Game s, Weapon w, OxoBoard B, OxoStroke P) {   // the stroke runs from one end to the other, and strikes those its tip meets
          double q0 = P.q, ux = Cos(P.a), uy = Sin(P.a); P.q = Min(1, (B.t - P.from) / OXO.run); if (!T(q0)) s.events.Add(T(P.big) ? "oxobig" : "oxoline");
          double lo = (q0 * 2 - 1) * P.r - 10, hi = (P.q * 2 - 1) * P.r;
          for (int i = 0; i < s.enemies.Count; i++) {
            var e = s.enemies[i]; if (!grdFair(e) || P.hit.Contains(e.id)) continue;
            double dx = e.x - P.x, dy = e.y + e.r * 0.6 - P.y, u = dx * ux + dy * uy, v = dx * -uy + dy * ux; if (u < lo || u > hi || Abs(v) > P.w + e.r * 0.5) continue;
            double d = v < 0 ? -1 : 1; P.hit.Add(e.id); s.oxoLined++; addFx(s, new Fx { type = "oxomark", x = e.x, y = e.y, r = e.r, k = P.big, seed = e.id % 97, t = 0, life = 0.55 }); oxoHurt(s, w, e, P.d, -uy * d * 0.9 + ux * 0.4, ux * d * 0.9 + uy * 0.4, OXO.side); if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), OXO.daze * (e.elite ? 0.5 : 1));
          }
        }
        static void oxoPlan(Game s, WNums ws, OxoBoard B, double dt) {   // the rival hops to the cell he has a mind to
          var free = new List<int>(); for (int i = 0; i < 9; i++) if (!T(B.m[i])) free.Add(i);
          if (B.aim >= 0) B.was = B.aim; B.hop = B.t; B.next = B.t + dt; B.aim = -1; if (free.Count == 0) return;
          if (!T(ws.blind) && s.rng() < OXO.wit) { var W = oxoRow(B, 1, 2); var O = oxoRow(B, 2, 2); B.aim = W.Count > 0 ? W[(int)Floor(s.rng() * W.Count)].free : O.Count > 0 ? O[0].free : -1; }   // in his way first, then a row of his own
          if (B.aim < 0) B.aim = free[(int)Floor(s.rng() * free.Count)];
        }
        static void oxoNought(Game s, Weapon w, WNums ws, OxoBoard B) {   // the rival's move
          int i = (int)B.aim; if (i < 0 || T(B.m[i])) { oxoPlan(s, ws, B, ws.think * 0.7); return; }   // that cell has just been taken: he thinks again
          B.m[i] = 2; B.at[i] = s.t; s.oxoO++; s.events.Add((B.id + i) % 2 != 0 ? "oxoo1" : "oxoo0");
          var R = oxoRow(B, 2, 3);
          if (R.Count > 0) { var L = R[0].L; B.L = new List<OxoStroke> { new OxoStroke { x = oxoX(B, L[1]), y = oxoY(B, L[1]), a = Atan2(oxoY(B, L[2]) - oxoY(B, L[0]), oxoX(B, L[2]) - oxoX(B, L[0])), r = B.c * 1.4, w = 0, d = 0, from = 0, q = 1, big = 0 } }; oxoOver(s, w, ws, B, "lost"); return; }
          if (oxoCount(B, 1) > oxoCount(B, 2)) oxoPlan(s, ws, B, ws.think); else { B.aim = -1; B.was = i; B.next = B.t + OXO.idle; }
        }
        static void oxoGrip(Game s, Foe e, double t) {   // it stands there till then
          if (t <= s.t || e.boss || e.elite || !edible(e)) return; if (!(e.oxoT > s.t)) s.oxoHeld++; e.oxoT = Max(Or(e.oxoT, 0), t);
        }
        static void oxoOver(Game s, Weapon w, WNums ws, OxoBoard B, string how) {   // nobody's, or the rival's
          B.st = how; B.t = 0; w.oxoR = 0; w.cd = ws.cd * s.stats.cd; s.oxoTies++; if (how == "lost") s.oxoLost++;
          if (how == "tie") for (int i = 0; i < 9; i++) if (B.m[i] == 1) oxoSlash(s, w, B, i, ws.dmg * OXO.tie);
          s.events.Add("oxo" + how);
        }
        static void oxoFall(Weapon w, Foe e) {   // somebody has fallen: in an empty cell?
          if (!(w.st.fell > 0) || w.oxo == null) return;
          foreach (var B in w.oxo) if (B.st == "play") { int i = oxoCell(B, e.x, e.y + e.r * 0.6, 0); if (i >= 0 && !T(B.m[i])) B.f[i]++; }
        }
        static double oxoLast(OxoBoard B) => OXO.fade + (B.st == "won" ? B.L.Count * OXO.again + OXO.run : 0);
        static void oxoAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var all = w.oxo ??= new List<OxoBoard>(); double fy = h.y + CONFIG.bog.foot, k0 = s.kills;
          if (!all.Exists(B => B.st == "play")) {
            w.cd -= dt;
            if (w.cd <= 0) {
              if (h.fly != null || h.hp <= 0 || s.shaft != null && T(s.shaft.ride) || nearestTo(s, h.x, h.y, OXO.see, null, true) == null) w.cd = 0.15;
              else { double c = ws.cell * s.stats.area; all.Add(new OxoBoard { id = ++s.oxoSeq, st = "play", t = 0, x = h.x + (h.moving ? h.dirX * c * OXO.ahead : 0), y = fy + (h.moving ? h.dirY * c * OXO.ahead : 0), c = c, next = OXO.draw + OXO.idle, aim = -1, was = -1, hop = 0, @out = 0, n = 0, src = w.id }); s.oxoN++; s.events.Add("oxogo"); }
            }
          }
          foreach (var B in all) {
            B.t += dt;
            if (B.st == "won") foreach (var P in B.L) if (B.t >= P.from && P.q < 1) oxoStroke(s, w, B, P);
            if (B.st != "play" || B.t < OXO.first) continue;
            oxoBurn(s, w, ws, B);
            if (h.fly == null) { int i = oxoCell(B, h.x, fy, OXO.@in); if (i >= 0 && !T(B.m[i])) oxoCross(s, w, ws, B, i, false); }
            if (ws.fell > 0) for (int i = 0; i < 9 && B.st == "play"; i++) if (!T(B.m[i]) && B.f[i] >= ws.fell) oxoCross(s, w, ws, B, i, true);
            if (B.st == "play" && B.t >= B.next) oxoNought(s, w, ws, B);
            if (B.st != "play") continue;
            B.@out = Max(Abs(h.x - B.x), Abs(fy - B.y)) > B.c * OXO.edge ? B.@out + dt : 0;
            if (B.@out >= OXO.away || B.t >= ws.life * s.stats.dur || oxoCount(B, 0) == 0) oxoOver(s, w, ws, B, "tie");
          }
          if (all.Exists(B => B.st != "play" && B.t > oxoLast(B))) w.oxo = all.FindAll(B => B.st == "play" || B.t <= oxoLast(B));
          s.oxoKills += s.kills - k0;
        }
    }
}
