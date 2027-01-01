// core.js: испытание «Кто кого перетянет» (C395): kntOn, kntGang, kntAt, kntNeed, kntCall, kntSystem, kntSit, kntWin, kntSlide, kntLose, kntEnd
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
        // Испытание «Кто кого перетянет»: `s.knt` {id, st, t s in that, x, y the puddle, a which way he is from it, b which way they are, A how far from it his end of the rope lets him go (theirs: 2 × half − A), L the ids of those on it, the first one
        // nearest the puddle, n heaves so far, m how many came, d what this heave is worth}. st: 'call' the rope falls and they run to it, 'rest' they catch their breath, 'cue' they draw it in, 'heave', 'sit' they have sat down, 'won' they slide into
        // the puddle, 'lie' they are in it, 'lost' he is, and they laugh. Each is held in `e.lasso` like one in a noose, so nothing else moves it, though a blow finds it: ph 'knt', m the bout's id, k what it does (0 at the rope, 1 runs to it, 3 slides in,
        // 4 lies in it), t s in that (below 0: not yet), air how long it takes, x0, y0, x1, y1 from where to where, i its place
        internal static bool kntOwn(Game s, Foe e) => s.knt != null && e.lasso != null && e.lasso.ph == "knt";   // one at the rope: no weapon picks them out
        static bool kntOn(Game s) => chMod(s, "knt", 0, Max) > 0;
        static bool kntAwe(Game s, double r) { foreach (var e in s.enemies) if (e.boss && !e.dead && !e.sleep && Hypot(e.x - s.hero.x, e.y - s.hero.y) < r) return true; return false; }   // a guardian about: nobody has a mind for games
        static List<Foe> kntGang(Game s, KntBout R)   // those of them still alive, in their order
        {
          var by = new Dictionary<double, Foe>();
          foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "knt" && e.lasso.m == R.id) by[e.id] = e;
          R.L.RemoveAll(id => !by.ContainsKey(id));
          var L = new List<Foe>(); foreach (var id in R.L) L.Add(by[id]);
          return L;
        }
        internal static (double, double) kntAt(KntBout R, double i)   // where the i-th of them stands
        {
          var C = CONFIG.knt; double d = 2 * C.half - R.A + i * C.gap, z = i % 2 != 0 ? 3 : -3;
          return (R.x + Cos(R.b) * d - Sin(R.b) * z, R.y + Sin(R.b) * d + Cos(R.b) * z);
        }
        static double kntNeed(KntBout R) => Min(CONFIG.knt.loose, (R.A - CONFIG.knt.pool) * CONFIG.knt.near);   // how slack it must hang for them to sit down: less when he is all but in it
        static bool kntCall(Game s)
        {
          var C = CONFIG.knt; var h = s.hero; var all = new List<Foe>();
          foreach (var e in s.enemies) if (vltFit(e) && Hypot(e.x - h.x, e.y - h.y) < C.far && inSight(s, e)) all.Add(e);
          if (all.Count < C.n) return false;
          double best = -1, b = 0;
          for (int q = 0; q < 16; q++) {   // toward the thickest of them, rather down or up the screen than across it
            double a = q / 16.0 * PI * 2, wx = Cos(a), wy = Sin(a), v = 0;
            foreach (var e in all) { double x = e.x - h.x, y = e.y - h.y; if (x * wx + y * wy > 0.7 * Hypot(x, y)) v++; }
            v = (v + 1) * (0.6 + (wy > 0 ? 0.4 : 0.25) * Abs(wy)); if (v > best + 1e-9) { best = v; b = a; }
          }
          double ux = Cos(b), uy = Sin(b), D = 2 * C.half + C.gap * 2; double far(Foe e) => Hypot(e.x - h.x - ux * D, e.y - h.y - uy * D); double at(Foe e) => (e.x - h.x) * ux + (e.y - h.y) * uy;
          all.Sort((p, q) => { int c = far(p).CompareTo(far(q)); return c != 0 ? c : p.id.CompareTo(q.id); });
          int most = (int)Min(C.most, Floor(C.n + C.perMin * s.t / 60)); var L = all.Count > most ? all.GetRange(0, most) : all;
          L.Sort((p, q) => { int c = at(p).CompareTo(at(q)); return c != 0 ? c : p.id.CompareTo(q.id); });
          s.knt = new KntBout { id = ++s.kntId, st = "call", t = 0, x = h.x + ux * C.half, y = h.y + uy * C.half, a = b + PI, b = b, A = C.half, L = L.ConvertAll(e => e.id), n = 0, m = L.Count, d = 0 };
          for (int i = 0; i < L.Count; i++) { var e = L[i]; e.lasso = new Lasso { ph = "knt", m = s.knt.id, k = 1, t = 0, air = C.call, x0 = e.x, y0 = e.y, x1 = 0, y1 = 0, i = i, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; }
          s.kntN++; s.events.Add("kntcall");
          return true;
        }
        static void kntSystem(Game s, double dt)
        {
          var C = CONFIG.knt; var h = s.hero; var R = s.knt;
          if (R == null) {
            if (s.t < s.kntT || !kntOn(s) || crkBusy(s) || uzdBusy(s) || uzdOn(s) || !mortarFree(s) || s.hdg != null || krvIn(s) || kntAwe(s, C.awe)) return;
            if (!kntCall(s)) s.kntT = s.t + C.again;
            return;
          }
          var L = kntGang(s, R);
          R.t += dt;
          if (R.st == "won" || R.st == "lie") { kntSlide(s, R, L, dt); return; }
          if (R.st == "lost") { if (R.t >= C.laugh) kntEnd(s, L, 0); return; }
          double dx = h.x - R.x, dy = h.y - R.y, d = Hypot(dx, dy);
          if (L.Count < 2 || crkBusy(s) || !mortarFree(s) || d > R.A + C.snap || kntAwe(s, C.scare)) { s.kntFew++; kntEnd(s, L, 0); return; }
          if (d < 0.5) { dx = Cos(R.a); dy = Sin(R.a); d = 1; }
          R.a = Atan2(dy, dx);
          double w = R.a + PI - R.b; w -= Round(w / (PI * 2)) * PI * 2;   // they shift round after him
          R.b += Max(-C.turn * dt, Min(C.turn * dt, w));
          double ex = d - R.A, pull = CONFIG.hero.speed * s.stats.speed * C.pull * dt;   // ex: how far beyond his end of it he would be; below 0: it hangs slack
          if (R.st == "call") { if (R.t >= C.call) { R.st = "rest"; R.t = 0; s.events.Add("kntgo"); } }
          else if (R.st == "rest") {
            if (ex > 0) R.A += Min(ex, pull); else if (-ex > C.ease) R.A -= Min(-ex - C.ease, C.reel * dt);
            if (R.t >= C.breath) { R.st = "cue"; R.t = 0; s.events.Add("kntcue"); }
          } else if (R.st == "cue") {
            if (ex > 0) R.A += Min(ex, pull);
            if (R.t >= C.cue) {
              if (-ex >= kntNeed(R)) kntSit(s, R);
              else { R.st = "heave"; R.t = 0; R.d = (C.heft + C.per * L.Count) * (1 + C.grow * R.n); R.n++; s.kntHeaves++; s.events.Add("kntheave" + (int)Min(3, R.n - 1)); }
            }
          } else if (R.st == "heave") {
            if (R.t <= C.late && -ex >= kntNeed(R)) kntSit(s, R);
            else {
              R.A -= R.d * dt / C.heave * (ex > 0 ? 1 - C.brace : 1);
              if (R.t >= C.heave) { R.st = "rest"; R.t = 0; }
            }
          } else {   // they sit
            if (ex > 0) R.A += Min(ex, pull * C.free);
            if (R.t >= C.sit) { R.st = "rest"; R.t = 0; s.events.Add("kntup"); }
          }
          if (d > R.A) { h.x = R.x + dx / d * R.A; h.y = R.y + dy / d * R.A; }
          else if (d < C.pool) { h.x = R.x + dx / d * C.pool; h.y = R.y + dy / d * C.pool; }   // he does not walk into the mud by himself
          for (int i = 0; i < L.Count; i++) {
            var e = L[i]; var P = e.lasso; var (x, y) = kntAt(R, i); P.i = i; P.t += dt;
            if (P.k == 1) { double q = Min(1, P.t / P.air); e.x = P.x0 + (x - P.x0) * q; e.y = P.y0 + (y - P.y0) * q; if (q >= 1) { P.k = 0; P.t = 0; } }
            else { double q = Min(1, dt * 12); e.x += (x - e.x) * q; e.y += (y - e.y) * q; }
          }
          if (R.st == "call") return;
          if (2 * C.half - R.A <= C.pool + C.edge) kntWin(s, R, L);
          else if (R.A <= C.pool + C.edge) kntLose(s, R);
        }
        static void kntSit(Game s, KntBout R)   // they heave at a slack rope
        {
          R.st = "sit"; R.t = 0; R.n++; s.kntSat++;
          addFx(s, new Fx { type = "kntsit", x = R.x + Cos(R.b) * (2 * CONFIG.knt.half - R.A), y = R.y + Sin(R.b) * (2 * CONFIG.knt.half - R.A), a = R.b, n = R.L.Count, t = 0, life = 0.5 });
          s.events.Add("kntsit");
        }
        static void kntWin(Game s, KntBout R, List<Foe> L)   // the first of them is at the edge, and in they go, one pulling the next
        {
          var C = CONFIG.knt;
          R.st = "won"; R.t = 0; s.kntWon++;
          for (int i = 0; i < L.Count; i++) { var e = L[i]; var P = e.lasso; double a = i * 2.4 + R.b, r = i > 0 ? 4 + i * 1.6 : 0; P.k = 3; P.t = -i * C.lag; P.air = C.slip; P.x0 = e.x; P.y0 = e.y; P.x1 = R.x + Cos(a) * r; P.y1 = R.y + Sin(a) * r * 0.6; }
          s.events.Add("kntwin");
        }
        static void kntSlide(Game s, KntBout R, List<Foe> L, double dt)
        {
          var C = CONFIG.knt;
          if (L.Count == 0) { kntEnd(s, L, 0); return; }
          if (R.st == "lie") { if (R.t >= C.lie) kntEnd(s, L, C.daze); return; }
          foreach (var e in L) {
            var P = e.lasso; P.t += dt; if (P.k != 3 || P.t < 0) continue;
            double q = Min(1, P.t / P.air); e.x = P.x0 + (P.x1 - P.x0) * q; e.y = P.y0 + (P.y1 - P.y0) * q;
            if (q < 1) continue;
            P.k = 4; P.t = 0; addFx(s, new Fx { type = "kntplop", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.5 }); s.events.Add("kntplop" + (int)(P.i % 4));
          }
          foreach (var e in L) if (e.lasso.k == 3) return;
          var src = s.dmgSrc; double k0 = s.kills; R.st = "lie"; R.t = 0; s.kntDown += L.Count;
          addFx(s, new Fx { type = "kntwave", x = R.x, y = R.y, r = C.wave, n = L.Count, t = 0, life = 0.7 }); s.events.Add("kntwave");
          s.dmgSrc = null;
          foreach (var e in L) damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * C.crush), 0, 0, 0);
          var N = new List<Foe>(); forEnemiesNear(s, R.x, R.y, C.wave + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && e.lasso == null && Hypot(e.x - R.x, e.y - R.y) < C.wave + e.r) N.Add(e); });
          foreach (var e in N) { double x = e.x - R.x, y = e.y - R.y, d = Or(Hypot(x, y), 1), kb = e.boss ? 0 : C.kb * (e.elite ? 0.4 : 1); s.kntWave++; damageEnemy(s, e, e.maxHp * C.spray * (e.boss ? 0.1 : e.elite ? 0.3 : 1), x / d, y / d, kb); }
          s.dmgSrc = src; s.kntKills += s.kills - k0;
          foreach (var g in s.gems) if (!g.mag && Hypot(g.x - R.x, g.y - R.y) < C.sweep) { g.mag = true; g.age = 0; s.kntGems++; }   // and washes the crystals to him
        }
        static void kntLose(Game s, KntBout R)   // he is in it
        {
          var C = CONFIG.knt; var h = s.hero;
          R.st = "lost"; R.t = 0; s.kntLost++; s.kntMud = s.t + C.mudT;
          addFx(s, new Fx { type = "kntflop", x = h.x, y = h.y, t = 0, life = 0.7 });
          hurtHero(s, C.hurt + C.perMin2 * s.t / 60, "knt", R.x, R.y);
          s.events.Add("kntflop");
        }
        static void kntEnd(Game s, List<Foe> L, double daze)   // the rope is gone
        {
          foreach (var e in L) { if (e.dead) continue; e.lasso = null; e.kbx = e.kby = 0; if (daze > 0) e.dazeT = Max(Or(e.dazeT, 0), daze); }
          addFx(s, new Fx { type = "kntdry", x = s.knt.x, y = s.knt.y, t = 0, life = 0.4 });
          s.knt = null; s.kntT = s.t + CONFIG.knt.rest;
          s.events.Add("kntoff");
        }
    }
}
