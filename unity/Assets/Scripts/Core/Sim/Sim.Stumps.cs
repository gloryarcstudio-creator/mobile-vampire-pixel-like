// core.js: испытание «Займи пенёк» (C413): pnkOn, pnkU, pnkR, pnkArms, pnkBusy, pnkDancers, pnkCall, pnkSet, pnkPut, pnkStart, pnkHall, pnkMeek, pnkFree, pnkGone, pnkEnd, pnkSystem, pnkStep, pnkSit, pnkLose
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
        // «Займи пенёк»: s.pnk (StumpGame in State.cs): "form" the stumps come up and the dancers run to their places, "play", "rush" the music has stopped, "won" he sits, "king" he has won the last round, "lost". A dancer is held in e.lasso, ph "pnk": m the game's id, k 0 dances, 1 runs to its place, 2 sits, i which, w when it comes to its wits
        static readonly int[] PNK_TUNE = { 0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 5, 3, 4, 2, 1, 1 };
        static bool pnkOn(Game s) => chMod(s, "pnk", 0, Max) > 0;
        static double pnkU(Game s, StumpGame R, double j) => bogHash(s.bogSeed, 9100 + R.id, R.r * 64 + j);
        internal static double pnkR(StumpGame R) => CONFIG.pnk.R[(int)R.r] + CONFIG.pnk.@out;   // how far from the middle they go round
        static double pnkArms(Game s) => s.pnkCrown > s.t ? CONFIG.pnk.might : 1;
        static bool pnkBusy(Game s) => crkBusy(s) || uzdBusy(s) || uzdOn(s) || !mortarFree(s) || s.hdg != null || s.knt != null || s.wrm != null || krvIn(s);
        static List<Foe> pnkDancers(Game s, StumpGame R)   // those of them still alive, in their order
        {
          var by = new Dictionary<double, Foe>();
          foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "pnk" && e.lasso.m == R.id) by[e.id] = e;
          R.L = R.L.FindAll(id => by.ContainsKey(id));
          return R.L.ConvertAll(id => by[id]);
        }
        static void pnkCall(Game s, StumpGame R)   // a place is free in the round: the nearest of the watchers jumps in
        {
          var C = CONFIG.pnk; double n = C.N[(int)R.r] - 1 + C.more + 1; var F = new List<Foe>();
          if (R.L.Count >= n) return;
          foreach (var e in s.enemies) if (vltFit(e) && !(e.pnkNo > s.t) && Hypot(e.x - R.x, e.y - R.y) < C.hall) F.Add(e);
          double far(Foe e) => Hypot(e.x - R.x, e.y - R.y);
          F.Sort((p, q) => { double a = far(p), b = far(q); return a != b ? a.CompareTo(b) : p.id.CompareTo(q.id); });
          int m = (int)Min(F.Count, n - R.L.Count);
          for (int i = 0; i < m; i++) { var e = F[i]; e.lasso = new Lasso { ph = "pnk", m = R.id, k = 1, i = R.L.Count, w = 0, t = 0, x0 = e.x, y0 = e.y, x1 = 0, y1 = 0, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; e.pnkT = 0; R.L.Add(e.id); }
        }
        static void pnkSet(Game s, StumpGame R)   // the stumps of this round
        {
          var C = CONFIG.pnk; double n = C.N[(int)R.r]; R.b = pnkU(s, R, 0) * PI * 2;
          R.st = "form"; R.t = 0; R.i = -1; R.sit = -1; R.sg = pnkU(s, R, 1) < 0.5 ? -1 : 1; R.T = C.tune[0] + pnkU(s, R, 2) * (C.tune[1] - C.tune[0]);
          R.S = new List<Stump>(); for (int i = 0; i < n; i++) R.S.Add(new Stump { x = 0, y = 0, by = 0 });
          pnkPut(R);
        }
        static void pnkPut(StumpGame R) { double r = CONFIG.pnk.R[(int)R.r], n = R.S.Count; for (int i = 0; i < R.S.Count; i++) { double a = R.b + i / n * PI * 2; R.S[i].x = R.x + Cos(a) * r; R.S[i].y = R.y + Sin(a) * r; } }
        static bool pnkStart(Game s)
        {
          var C = CONFIG.pnk; var h = s.hero; int n = 0;
          foreach (var e in s.enemies) if (vltFit(e) && Hypot(e.x - h.x, e.y - h.y) < C.call) n++;
          if (n < C.least || closingOn(s) && Hypot(h.x - s.closeX, h.y - s.closeY) > closeRing(s.t + 20).r - C.R[0] - C.@out) return false;
          for (int i = 0; i < 8; i++) if (bogAt(s, h.x + Cos(i * PI / 4) * C.R[0], h.y + Sin(i * PI / 4) * C.R[0]) != null) return false;
          var R = s.pnk = new StumpGame { id = ++s.pnkId, st = "form", t = 0, x = h.x, y = h.y, r = 0, a = bogHash(s.bogSeed, 9100 + s.pnkId, 7) * PI * 2, b = 0, sg = 1, T = 0, S = new List<Stump>(), L = new List<double>(), i = -1, sit = -1, gone = false };
          pnkSet(s, R); pnkCall(s, R); s.pnkN++; s.events.Add("pnkcall");
          return true;
        }
        static void pnkHall(Game s, StumpGame R)   // the others make a ring and watch
        {
          var C = CONFIG.pnk;
          foreach (var e in s.enemies) {
            if (!vltFit(e) || e.pnkNo > s.t) continue;
            double d = Hypot(e.x - R.x, e.y - R.y); if (d > C.hall) continue;
            double r = C.stands[0] + bogHash(s.bogSeed, 9099, e.id % 997) * C.stands[1]; if (d > r + 10) continue;
            e.pnkT = s.t + 0.12; e.pnkOut = d < r - 2; e.luchT = Max(Or(e.luchT, 0), e.pnkOut ? 0 : 0.12); if (e.state == "cast") { e.state = null; e.actCd = 0.5; }
            if (!double.IsNaN(e.actCd)) e.actCd = Max(e.actCd, 0.3);   // nor does anybody charge or cast
          }
        }
        static bool pnkMeek(Game s, Foe e) => e.pnkT > s.t;   // at the show nobody bites
        static void pnkFree(Game s, List<Foe> L, double no) { foreach (var e in L) if (e.lasso != null && e.lasso.ph == "pnk") { e.lasso = null; e.pnkNo = s.t + no; } }
        static void pnkGone(Game s, StumpGame R) { foreach (var p in R.S) addFx(s, new Fx { type = "pnkpuff", x = p.x, y = p.y, seed = R.id * 7 % 97, t = 0, life = 0.5 }); }   // down into the ground they go
        static void pnkEnd(Game s) { pnkGone(s, s.pnk); s.pnk = null; s.pnkT = s.t + CONFIG.pnk.rest; }
        static void pnkSystem(Game s, double dt)
        {
          var C = CONFIG.pnk; var h = s.hero; var R = s.pnk;
          if (s.pnkKt > 0) { s.pnkKt -= dt; if (s.pnkKt > C.kickCd - C.kick && !(h.dashT > 0)) { h.x += s.pnkKx * dt; h.y += s.pnkKy * dt; } }
          if (R == null) {
            if (s.t < s.pnkT || !pnkOn(s) || pnkBusy(s) || kntAwe(s, CONFIG.knt.awe)) return;
            if (!pnkStart(s)) s.pnkT = s.t + C.again;
            return;
          }
          R.t += dt;
          var L = pnkDancers(s, R); bool on = R.st == "form" || R.st == "play" || R.st == "rush"; double d = Hypot(h.x - R.x, h.y - R.y);
          if (R.st == "king") { if (R.t >= C.show) pnkEnd(s); return; }
          if (on && (pnkBusy(s) || kntAwe(s, CONFIG.knt.scare))) { s.pnkOff++; pnkFree(s, L, 0); pnkEnd(s); return; }
          pnkHall(s, R);
          if (on && d > C.leave) { R.gone = true; pnkLose(s, R, L); return; }
          if (R.st == "lost") {
            foreach (var e in L) pnkStep(s, R, e, dt);
            if (R.t < C.jeer) return;
            foreach (var e in s.enemies) if (!e.dead && (e.pnkT > s.t || e.lasso != null && e.lasso.ph == "pnk")) { e.pnkRage = s.t + C.rage[0]; e.pnkT = 0; e.luchT = 0; }
            pnkFree(s, L, 0); s.events.Add("pnkrage"); pnkEnd(s); return;
          }
          if (R.st == "won") {
            foreach (var e in L) pnkStep(s, R, e, dt);
            if (R.t >= C.breath) { pnkGone(s, R); R.r++; foreach (var e in L) { e.lasso.k = 1; e.lasso.w = 0; } int k = (int)(C.N[(int)R.r] + C.more); if (R.L.Count > k) R.L = R.L.GetRange(0, k); pnkFree(s, L.FindAll(e => !R.L.Contains(e.id)), 0); pnkSet(s, R); pnkCall(s, R); s.events.Add("pnkform"); }
            return;
          }
          if (R.st != "rush") pnkCall(s, R);
          double q = 1 + C.quick * R.r;
          if (R.st == "play") { double g = R.t < R.T / 2 ? R.sg : -R.sg; if (R.t >= R.T / 2 && R.t - dt < R.T / 2) s.events.Add("pnkturn"); R.a += g * C.pace * q / pnkR(R) * dt; R.b -= g * C.stir * q / C.R[(int)R.r] * dt; pnkPut(R); }   // and the other way
          foreach (var e in L) pnkStep(s, R, e, dt);
          if (R.st == "form") { if (R.t >= C.form) { R.st = "play"; R.t = 0; s.events.Add("pnkplay"); } return; }
          if (R.st == "play") {
            double i = Floor(R.t * q / 0.2); if (i != R.i && R.t < R.T) { R.i = i; s.events.Add((R.T - R.t < C.sour ? "pnksour" : "pnknote") + PNK_TUNE[(int)i % 16]); }
            if (!(s.pnkKt > 0) && !T(h.fly)) foreach (var p in R.S) {   // too soon!
              double x = h.x - p.x, y = h.y - p.y, l = Or(Hypot(x, y), 1); if (l > C.near) continue;
              s.pnkKt = C.kickCd; s.pnkKx = x / l * C.buck; s.pnkKy = y / l * C.buck; p.bk = s.t; s.pnkEarly++; s.events.Add("pnkearly"); hurtHero(s, C.early, "pnk", p.x, p.y); break;
            }
            if (R.t >= R.T) { R.st = "rush"; R.t = 0; foreach (var e in L) { e.lasso.k = 0; e.lasso.w = C.wits[0] + pnkU(s, R, 10 + e.lasso.i) * C.wits[1]; } s.events.Add("pnkstop"); }
            return;
          }
          int j = h.hp > 0 && !T(h.fly) ? R.S.FindIndex(p => !T(p.by) && Hypot(h.x - p.x, h.y - p.y) < C.sit) : -1;
          if (j >= 0) pnkSit(s, R, L, j);
          else if (R.t >= C.rush || R.S.TrueForAll(p => T(p.by))) pnkLose(s, R, L);
        }
        static void pnkStep(Game s, StumpGame R, Foe e, double dt)   // a dancer goes its way
        {
          var C = CONFIG.pnk; var P = e.lasso; double n = R.L.Count; P.i = R.L.IndexOf(e.id); P.t += dt;
          double x, y, v = C.dash;
          if (P.k == 2) { var p = R.S[(int)P.w]; x = p.x; y = p.y - 4; }
          else if (R.st == "rush" && R.t >= P.w) {
            int b = -1; double m0 = 1e9; for (int i = 0; i < R.S.Count; i++) { var p = R.S[i]; double l0 = Hypot(p.x - e.x, p.y - e.y); if (!T(p.by) && l0 < m0) { m0 = l0; b = i; } }
            if (b < 0) return;
            x = R.S[b].x; y = R.S[b].y; if (m0 < 5) { R.S[b].by = e.id; P.k = 2; P.w = b; P.t = 0; s.events.Add("pnksat"); return; }
          } else if (R.st == "form" || R.st == "play") { double b = R.a + P.i / n * PI * 2, r = pnkR(R); x = R.x + Cos(b) * r; y = R.y + Sin(b) * r; v = P.k == 1 ? C.dash * 1.3 : C.dash; }
          else return;
          double X = x - e.x, Y = y - e.y, l = Hypot(X, Y), m = Min(l, v * dt); if (l > 0.01) { e.x += X / l * m; e.y += Y / l * m; } if (P.k == 1 && l < 3) P.k = 0;
          if (Abs(X) > 0.05) e.face = X < 0 ? -1 : 1;
        }
        static void pnkSit(Game s, StumpGame R, List<Foe> L, int j)   // he sits!
        {
          var C = CONFIG.pnk; var h = s.hero; bool last = R.r == C.N.Length - 1; var p = R.S[j]; var N = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, w = C.wave[(int)R.r];
          s.pnkLate += R.t; p.by = -1; h.x = p.x; h.y = p.y - 6; R.sit = j; R.st = last ? "king" : "won"; R.t = 0; s.pnkRounds++; h.iframes = Max(h.iframes, C.safe);
          var @out = new List<Foe>();   // the rest sit down where there is room; whoever has none is the odd one out
          foreach (var e in L) { if (e.lasso.k == 2) continue; int b = -1; double m = 1e9; for (int i = 0; i < R.S.Count; i++) { var o = R.S[i]; double l = Hypot(o.x - e.x, o.y - e.y); if (!T(o.by) && l < m) { m = l; b = i; } } if (b < 0) @out.Add(e); else { R.S[b].by = e.id; e.lasso.k = 2; e.lasso.w = b; e.lasso.t = 0; } }
          if (last) { pnkFree(s, L, 0); s.pnkWon++; s.pnkRow++; s.pnkBest = Max(s.pnkBest, s.pnkRow); s.pnkCrown = s.t + C.crown; addGold(s, C.gold * Min(C.row, s.pnkRow)); } else pnkFree(s, @out, 2);
          addFx(s, new Fx { type = "pnkwave", x = p.x, y = p.y, r = w, seed = R.id % 97, n = R.r, t = 0, life = 0.6 }); s.events.Add(last ? "pnkking" : "pnksit" + (int)R.r);
          forEnemiesNear(s, p.x, p.y, w + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && e.lasso == null && Hypot(e.x - p.x, e.y - p.y) < w + e.r) N.Add(e); });
          s.dmgSrc = null;
          foreach (var e in N) { double x = e.x - p.x, y = e.y - p.y, l = Or(Hypot(x, y), 1); bool o = @out.Contains(e); s.pnkHit++; e.pnkT = 0; e.pnkNo = s.t + 0.6; s.pureHit = true; damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * C.crush) * (o ? 2 : 1) * (e.boss ? C.big : e.elite ? C.tough : 1), x / l, y / l, e.boss ? 0 : C.kb * (e.elite ? 0.4 : o ? 1.4 : 1)); }
          s.dmgSrc = src; s.pnkKills += s.kills - k0;
          double v = h.hp > 0 ? Max(0, Min(h.maxHp - h.hp, C.mend[(int)R.r])) : 0; h.hp += v; s.pnkMend += v;
        }
        static void pnkLose(Game s, StumpGame R, List<Foe> L)   // he is the odd one out
        {
          var C = CONFIG.pnk; var h = s.hero;
          R.st = "lost"; R.t = 0; s.pnkRow = 0; if (R.gone) s.pnkLeft++; else s.pnkLost++;
          addFx(s, new Fx { type = "pnkout", x = h.x, y = h.y, t = 0, life = 1 }); s.events.Add("pnklose");
          hurtHero(s, C.hurt + C.perMin2 * s.t / 60, "pnk", R.x, R.y);
        }
    }
}
