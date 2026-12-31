// core.js: Решето (C391): rshIn, rshAim, rshSwing, rshLoot, rshScoop, rshTake, rshSeek, rshShake, rshToss, rshLand, rshWonder, rshWonders, rshAct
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
        // Решето: w.rsh, the sieves at work (see State.cs). Those in one are held in `e.lasso`: ph 'rsh' {m its id, u, v where in it}; tossed, 'rshfly'.
        // w.rshG, his swings: a which way he ran, q how far he has turned since, e the farthest of it, d which way: a turn back by `turn` rad is one, running in a circle is none
        // `see`: with no foe so near it waits; `far`: it hangs no farther from him (over a guardian it may), `trail`: when he runs on it is drawn after him, so far behind; `glide`: how fast it moves on to the next knot; `lip`: those so near its edge are tipped in too, `sweep`: so near at his own swing, `yank`: × the blow of it; `fly` s it is on its way; `first` s to its first shake, `gap` s
        // between two at least; `sway` how far it goes aside, `tumble`: how fast they roll about in it; `guard`, `big`: what a guardian and an elite count for in choosing the spot, `near`: one so near him counts half
        // as much again, `knot`: for less than so much it waits, `wait` s at most; `boss`, `elite`: × the shake for them; `reach`: so far they are tossed, `spread` apart, `air` s; `splash` of the toss, `r` round,
        // `slam`: at a guardian; `dust`: at his own swing flour flies so far beyond it into the eyes of plain foes, for `blind` s; `clean`: `least` or more fallen through and nobody left, the next one comes so soon
        internal sealed class RshK { public readonly double see = 105, far = 56, trail = 32, glide = 62, lip = 8, sweep = 24, yank = 1.5, fly = 0.36, first = 0.35, gap = 0.15, turn = 0.95, sway = 8, tumble = 9, guard = 7, big = 2, near = 40, knot = 3.5, wait = 1.2, boss = 4, elite = 1.8, reach = 105, spread = 12, air = 0.45, splash = 0.6, r = 11, slam = 4, daze = 0.8, dust = 26, blind = 0.8, clean = 0.7, least = 5, won = 0.75, star = 26; }
        internal static readonly RshK RSH = new RshK();
        internal static List<Foe> rshIn(Game s, RshSieve P) => s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "rsh" && e.lasso.m == P.id);
        static double[] rshAim(Game s, double r, List<RshSieve> all, double min) {   // the spot where it takes the most: [x, y, the guardian under it]
          var h = s.hero; var L = new List<(Foe e, double v, double d)>(); double best = 0; double[] at = null;
          forEnemiesNear(s, h.x, h.y, RSH.see + r, e => {
            if (!grdFair(e) || e.prop || e.lasso != null || !inSight(s, e) || all.Exists(P => P.st == "fly" && Hypot(P.x - e.x, P.y - e.y) < P.r)) return;
            double d = Hypot(e.x - h.x, e.y - h.y); if (e.boss || e.elite || mitFit(e)) L.Add((e, (e.boss ? RSH.guard : e.elite ? RSH.big : 1) * (d < RSH.near ? 1.5 : 1), d));
          });
          int step = Math.Max(1, (int)Ceil(L.Count / 24.0));
          for (int i = 0; i < L.Count; i++) {
            var (o, _, d) = L[i]; if (i % step != 0 && !o.boss) continue;
            double q = d > RSH.far && !o.boss ? RSH.far / d : 1, x = h.x + (o.x - h.x) * q, y = h.y + (o.y - h.y) * q, n = 0; Foe b = null;
            foreach (var (e, v, _) in L) if (Hypot(e.x - x, e.y - y) < r * 0.92) { n += v; if (e.boss) b = e; }
            if (n > best) { best = n; at = b != null ? new double[] { b.x, b.y, b.id } : new double[] { x, y, 0 }; }
          }
          return best < min ? null : at;
        }
        static bool rshSwing(Weapon w, Hero h) {   // has he just jerked back the other way
          double a = Atan2(h.dirY, h.dirX); var G = w.rshG ??= new RshSwing { a = a, q = 0, e = 0, d = 0 };
          if (!h.moving) return false;
          double g = (a - G.a) % (PI * 2); if (g > PI) g -= PI * 2; else if (g < -PI) g += PI * 2;
          G.a = a; if (Abs(g) > 2.2) { G.q = G.e = G.d = 0; return true; }   // right about
          G.q += g; if (G.d > 0 && G.q > G.e || G.d < 0 && G.q < G.e) G.e = G.q;
          double v = G.q - G.e; if (G.d <= 0 && v >= RSH.turn || G.d >= 0 && v <= -RSH.turn) { G.d = v > 0 ? 1 : -1; G.e = G.q; return true; }
          return false;
        }
        static void rshLoot(Game s, double k0, int n0) {   // what the fallen leave flies to him
          s.rshKills += s.kills - k0;
          for (int i = n0; i < s.gems.Count; i++) { var g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.rshGems++; } }
        }
        static double rshScoop(Game s, WNums ws, RshSieve P, bool first, double lip) {   // it scoops up those under it, as many as there is room for; how many there were, an elite or a guardian too
          var near = new List<(double d, Foe e)>(); double n = 0, room = ws.cap - rshIn(s, P).Count;
          forEnemiesNear(s, P.x, P.y, P.r + lip + 8, e => { double d = Hypot(e.x - P.x, e.y - P.y); if (grdFair(e) && !e.prop && e.lasso == null && d < P.r + (e.boss || e.elite ? e.r * 0.6 : lip)) near.Add((d, e)); });
          for (int i = 1; i < near.Count; i++) { var a = near[i]; int j = i; while (j > 0 && (near[j - 1].d > a.d || near[j - 1].d == a.d && near[j - 1].e.id > a.e.id)) { near[j] = near[j - 1]; j--; } near[j] = a; }
          foreach (var (_, e) in near) {
            if (e.boss || e.elite) { n++; continue; }
            if (room <= 0 || !mitFit(e)) { if (first) e.dazeT = Max(Or(e.dazeT, 0), RSH.daze * 0.5); continue; }
            e.lasso = new Lasso { ph = "rsh", m = P.id, t = 0, u = e.x - P.x - P.ox, v = e.y - P.y, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; room--; n++; P.n++; s.rshTook++;
          }
          return n;
        }
        static void rshTake(Game s, Weapon w, WNums ws, RshSieve P) {   // it has come down
          double n = rshScoop(s, ws, P, true, RSH.lip); P.st = T(n) ? "hold" : "gone"; P.t = 0; P.gap = RSH.first; rshSeek(s, ws, P);
          addFx(s, new Fx { type = "rshland", x = P.x, y = P.y, r = P.r, seed = P.id % 97, t = 0, life = 0.4 }); s.events.Add(T(n) ? "rshland" : "rshmiss");
        }
        static void rshSeek(Game s, WNums ws, RshSieve P) {   // with room left it looks for the next knot, or for a guardian
          if (T(P.to)) return;
          var at = rshIn(s, P).Count < ws.cap ? rshAim(s, P.r, NOSIEVE, 0) : null; P.go = at != null ? 1 : 0;
          if (at != null) { P.gx = at[0]; P.gy = at[1]; P.to = at[2]; }
        }
        static readonly List<RshSieve> NOSIEVE = new List<RshSieve>();
        static void rshShake(Game s, Weapon w, WNums ws, RshSieve P, bool own) {
          double D = ws.dmg * (own ? RSH.yank : 1); P.sh++; if (own) { P.own++; s.rshOwn++; } P.side = -P.side; P.at = s.t; P.gap = Max(own ? Min(P.gap, ws.beat) : ws.beat, RSH.gap); s.rshShakes++;
          double fell = 0;
          foreach (var e in rshIn(s, P)) {
            damageEnemy(s, e, D, 0, 0, 0); s.rshHits++;
            if (!e.dead && e.hp <= e.maxHp * ws.mesh) damageEnemy(s, e, e.hp * 2 + 5, 0, 0, 0);   // through the mesh
            if (!e.dead) continue;
            fell++; P.@out++; s.rshOut++; addFx(s, new Fx { type = "rshfall", x = e.x, y = e.y + e.r * 0.6, r = e.r, seed = e.id % 97, gold = T(ws.wonder), t = 0, life = 1.6 });
            if (T(ws.wonder) && s.rshOut % ws.wonder == 0) rshWonder(s, w, ws, P);
          }
          var near = new List<Foe>(); forEnemiesNear(s, P.x, P.y, P.r + 24, e => { if ((e.boss || e.elite) && grdFair(e) && e.lasso == null && Hypot(e.x - P.x, e.y - P.y) < P.r + e.r * 0.6) near.Add(e); });
          foreach (var e in near) if (!e.dead) { s.rshHits++; damageEnemy(s, e, D * (e.boss ? RSH.boss : RSH.elite), P.side, 0, 0); }
          rshScoop(s, ws, P, false, own ? RSH.sweep : RSH.lip);   // and with each swing some more, with his own from farther off
          if (own) forEnemiesNear(s, P.x, P.y, P.r + RSH.dust + 14, e => { if (Hypot(e.x - P.x, e.y - P.y) < P.r + RSH.dust && !(e.rshB > s.t) && mitFit(e)) { s.rshBlind++; e.rshB = s.t + RSH.blind; e.dazeT = Max(Or(e.dazeT, 0), RSH.blind); } });   // his own swing: flour in the eyes of those around, they see nothing and bite nobody
          rshSeek(s, ws, P);
          addFx(s, new Fx { type = "rshdust", x = P.x, y = P.y, r = P.r, a = P.side, own = own, seed = (P.id * 7 + P.sh) % 97, t = 0, life = 0.45 });
          s.events.Add(own ? "rshown" + Min(4, P.own - 1) : "rshake" + P.sh % 2); if (T(fell)) s.events.Add("rshfall" + Min(2, fell - 1));
        }
        static void rshToss(Game s, Weapon w, WNums ws, RshSieve P) {   // heave-ho: those too big for the mesh go flying
          var h = s.hero; var on = rshIn(s, P); var L = new List<Foe>(); double area = s.stats.area, bx = P.x - h.x, by = P.y - h.y, best = 0; double d = Or(Hypot(bx, by), 1); bx = P.x + bx / d * 40; by = P.y + by / d * 40;
          Foe boss = null; double bd = RSH.reach * area; foreach (var e in s.enemies) if (e.boss && !e.dead && grdFair(e)) { double q = Hypot(e.x - P.x, e.y - P.y); if (q < bd) { bd = q; boss = e; } }
          if (boss != null) { bx = boss.x; by = boss.y; }
          else {
            forEnemiesNear(s, P.x, P.y, RSH.reach * area, e => { if (grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - h.x, e.y - h.y) > 26) L.Add(e); });
            int step = Math.Max(1, (int)Ceil(L.Count / 20.0));
            for (int i = 0; i < L.Count; i += step) { double n = 0; foreach (var o in L) if (Hypot(o.x - L[i].x, o.y - L[i].y) < RSH.spread + RSH.r) n += o.elite ? 2 : 1; if (n > best) { best = n; bx = L[i].x; by = L[i].y; } }
          }
          for (int i = 0; i < on.Count; i++) {
            var e = on[i]; double a = i * 2.4, q = on.Count > 1 ? RSH.spread * Sqrt((i + 0.5) / on.Count) : 0, x1 = bx + Cos(a) * q, y1 = by + Sin(a) * q, l = Or(Hypot(x1 - e.x, y1 - e.y), 1);
            e.lasso = new Lasso { ph = "rshfly", src = w.id, t = 0, air = RSH.air + i % 5 * 0.03, x0 = e.x, y0 = e.y, x1 = x1, y1 = y1, ux = (x1 - e.x) / l, uy = (y1 - e.y) / l, dmg = ws.cast, r = RSH.r * area, hit = new List<double>() }; e.under = true;
          }
          s.rshTossed += on.Count;
          if (on.Count > 0) s.events.Add("rshtoss"); else if (P.n >= RSH.least) { s.rshClean++; w.cd = Min(w.cd, RSH.clean); s.events.Add("rshclean"); } else s.events.Add("rshend");   // sifted clean: the next one at once
          addFx(s, new Fx { type = "rshup", x = P.x + P.ox, y = P.y, r = P.r, a = on.Count > 0 ? 0 : 1, gold = T(ws.wonder), t = 0, life = 0.4 });
          s.rshBest = Max(s.rshBest, P.@out); P.st = "gone";
        }
        static void rshLand(Game s, Foe o, Lasso L) {   // one of them comes down
          double k = Min(1, L.t / L.air); o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
          if (k < 1) return;
          var near = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills; int n0 = s.gems.Count;
          o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), RSH.daze);
          forEnemiesNear(s, o.x, o.y, L.r + 14, e => { if (e != o && grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - o.x, e.y - o.y) < L.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = L.src; damageEnemy(s, o, L.dmg, L.ux, L.uy, 20); s.rshHits++;
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - o.x, dy = e.y - o.y, d = Or(Hypot(dx, dy), 1); s.rshHits++;
            damageEnemy(s, e, L.dmg * RSH.splash * (e.boss ? RSH.slam : 1), dx / d, dy / d, e.boss ? 0 : 60);
          }
          s.dmgSrc = src; rshLoot(s, k0, n0);
          addFx(s, new Fx { type = "rshthud", x = o.x, y = o.y + o.r * 0.6, r = L.r, seed = o.id % 97, t = 0, life = 0.35 }); s.events.Add("rshthud" + o.id % 2);
        }
        static void rshWonder(Game s, Weapon w, WNums ws, RshSieve P) {   // a wonder out of the sieve: a star, a pie, a golden fish, by turns
          var h = s.hero; double k = s.rshWon++ % 3; var V = new RshWon { k = k, x0 = P.x, y0 = P.y, x1 = P.x, y1 = P.y, t = 0, dmg = 0, r = 0, heal = 0, src = w.id }; Foe to = null; double bv = -1;
          if (!T(k)) {
            forEnemiesNear(s, h.x, h.y, 120, e => { if (!grdFair(e) || e.prop || e.lasso != null || !inSight(s, e)) return; double v = e.hp * (e.boss ? 100 : e.elite ? 10 : 1); if (v > bv) { bv = v; to = e; } });
            if (to != null) { V.x1 = to.x; V.y1 = to.y; } V.dmg = ws.cast * 1.5; V.r = RSH.star * s.stats.area;
          } else if (k == 1) V.heal = ws.snack;
          s.rshW.Add(V); s.events.Add("rshwon" + k);
        }
        static void rshWonders(Game s, double dt) {
          var h = s.hero; double k0 = s.kills; int n0 = s.gems.Count; var src = s.dmgSrc;
          foreach (var V in s.rshW) {
            V.t += dt; if (V.t < RSH.won) continue;
            if (!T(V.k)) {
              var near = new List<Foe>(); forEnemiesNear(s, V.x1, V.y1, V.r + 14, e => { if (grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - V.x1, e.y - V.y1) < V.r + e.r * 0.5) near.Add(e); });
              s.dmgSrc = V.src; foreach (var e in near) if (!e.dead) { double dx = e.x - V.x1, dy = e.y - V.y1, d = Or(Hypot(dx, dy), 1); s.rshHits++; damageEnemy(s, e, V.dmg * (e.boss ? RSH.slam : 1), dx / d, dy / d, e.boss ? 0 : 80); }
              s.dmgSrc = src; addFx(s, new Fx { type = "rshstar", x = V.x1, y = V.y1, r = V.r, seed = s.rshWon % 97, t = 0, life = 0.5 }); s.events.Add("rshstar");
            } else if (h.hp > 0) {
              if (V.k == 1) { if (h.hp < h.maxHp && chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + V.heal); s.rshFed += h.hp - was; } s.events.Add("rshpie"); }
              else { foreach (var g in s.gems) if (!g.mag && Hypot(g.x - h.x, g.y - h.y) < 190) { g.mag = true; g.age = 0; s.rshGems++; } s.events.Add("rshfish"); }
              addFx(s, new Fx { type = "rshgift", x = h.x, y = h.y, k = V.k, t = 0, life = 0.6 });
            }
          }
          rshLoot(s, k0, n0); s.rshW = s.rshW.FindAll(V => V.t < RSH.won);
        }
        static void rshAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; double area = s.stats.area, k0 = s.kills; int n0 = s.gems.Count; var all = w.rsh ??= new List<RshSieve>();
          if (h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.hp <= 0) { foreach (var P in all) foreach (var e in rshIn(s, P)) { e.lasso = null; e.dazeT = Max(Or(e.dazeT, 0), RSH.daze); } w.rsh = new List<RshSieve>(); w.rshG = null; return; }
          w.cd -= dt;
          if (w.cd <= 0) {
            double n = 0; bool some = nearestTo(s, h.x, h.y, RSH.see, null, true) != null;
            if (some) for (int i = 0; i < Max(1, ws.count); i++) {
              var at = rshAim(s, ws.r * area, all, w.rshT > RSH.wait ? 0 : RSH.knot); if (at == null) break; n++;
              all.Add(new RshSieve { id = ++s.rshSeq, st = "fly", t = 0, x = at[0], y = at[1], x0 = h.x, y0 = h.y, ox = 0, r = ws.r * area, to = at[2], go = 0, gx = 0, gy = 0, n = 0, @out = 0, sh = 0, own = 0, gap = 0, side = h.dirX < 0 ? 1 : -1, at = -9, src = w.id });
            }
            if (T(n)) { w.cd = ws.cd * s.stats.cd; w.rshT = 0; s.rshN += n; s.events.Add("rshgo"); } else { w.cd = 0.1; w.rshT = some ? Or(w.rshT, 0) + 0.1 : 0; }
          }
          bool hold = all.Exists(P => P.st == "hold"), swing = hold ? rshSwing(w, h) : false; if (!hold) w.rshG = null;
          foreach (var P in all) {
            P.t += dt;
            if (P.st == "fly") { if (P.t >= RSH.fly) rshTake(s, w, ws, P); continue; }
            if (T(P.to)) { var b = s.enemies.Find(e => e.id == P.to && !e.dead); if (b != null) { double q = Min(1, 6 * dt); P.x += (b.x - P.x) * q; P.y += (b.y - P.y) * q; } else P.to = 0; }
            else {
              if (T(P.go)) { double gx = P.gx - P.x, gy = P.gy - P.y, gd = Hypot(gx, gy), gq = gd > 0.01 ? Min(1, RSH.glide * dt / gd) : 0; P.x += gx * gq; P.y += gy * gq; }   // it glides to where more of them are
              double dx = h.x - P.x, dy = h.y - P.y, d = Hypot(dx, dy), far = T(P.go) ? RSH.far : RSH.trail; if (d > far) { double q = (d - far) / d * Min(1, 6 * dt); P.x += dx * q; P.y += dy * q; }   // …and trails after him
            }
            if (swing && P.own < ws.wag && s.t - P.at >= RSH.gap) rshShake(s, w, ws, P, true); else if ((P.gap -= dt) <= 0) rshShake(s, w, ws, P, false);
            P.ox += ((s.t - P.at < 0.1 ? P.side * RSH.sway : 0) - P.ox) * Min(1, 20 * dt);
            foreach (var e in rshIn(s, P)) {   // they roll about in it
              var L = e.lasso; double a = bogHash(P.id, e.id, P.sh) * PI * 2, d = Max(0, P.r - e.r - 3) * Sqrt(bogHash(P.id + 7, e.id, P.sh)), q = Min(1, RSH.tumble * dt);
              if (T(P.sh)) { L.u += (Cos(a) * d - L.u) * q; L.v += (Sin(a) * d - L.v) * q; }
              e.x = P.x + P.ox + L.u; e.y = P.y + L.v; e.kbx = e.kby = 0;
            }
            if (P.t >= ws.hold * s.stats.dur) rshToss(s, w, ws, P);
          }
          if (all.Exists(P => P.st == "gone")) w.rsh = all.FindAll(P => P.st != "gone");
          rshLoot(s, k0, n0);
        }
    }
}
