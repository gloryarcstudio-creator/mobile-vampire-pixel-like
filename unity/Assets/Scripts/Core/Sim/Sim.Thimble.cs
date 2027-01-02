// core.js: Элита-напёрсточница (C358): thbable, thbFit, thbStep, thbSpan, thbSystem, thbCover, thbNext, thbSeat, thbFree, thbOut, thbEnd, thbPick, thbAim, thbHop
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
        static bool thbable(EnemyDef d) => hurlerable(d) && !(T(d.rides) || T(d.rank) || T(d.stove) || T(d.lode) || T(d.lace) || T(d.whistle) || T(d.rink) || T(d.wrap) || T(d.hose) || T(d.mime) || T(d.gaggle) || T(d.plague) || T(d.knife) || T(d.jinn) || T(d.flax));   // Элита-напёрсточница: a walker that fits under a thimble
        // Элита-напёрсточница. A game of hers, in s.thbs. st: "drop" the thimbles come down over them; "mix" they trade places; "ask" the hero may pick; "hop" he has picked hers, and they bound
        // through the crowd. cups[i] stands in the place i of the row, or is on its way from it. While the game is on e.thbId is its number and e.under says that she sits under a thimble;
        // the foes under the other two are held in e.lasso (ph "thb", m: the game's id)
        static bool thbFit(Foe o) => toyHits(o) && !(o.huskHp > 0) && lassoable(o, 99);   // whom a thimble may take
        static void thbStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero;
          if (e.thbId > 0) { foreach (var g in s.thbs) if (g.id == e.thbId) return; e.thbId = 0; e.under = false; e.thbCd = Tr.every; }
          if ((e.thbCd -= dt) > 0) return;
          double d = Hypot(h.x - e.x, h.y - e.y);
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || h.fly != null || s.over || d > Tr.far || !inSight(s, e)) { e.thbCd = Tr.retry; return; }
          var G = new ThbGame { id = s.nextId++, of = e.id, st = "drop", t = 0, x = e.x, y = e.y, k = 0, a = 0, b = 0, last = -1, hit = new List<double>(), gone = false, cups = new List<ThbCup>() };
          for (int i = 0; i < 3; i++) G.cups.Add(new ThbCup { x = e.x + (i - 1) * Tr.gap, y = e.y, who = 0, her = i == 1, n = 0, t = 0, x0 = 0, y0 = 0, x1 = 0, y1 = 0 });
          s.thbs.Add(G); e.thbId = G.id; e.kbx = e.kby = 0; s.thbGames++;
          s.events.Add("thbset");
        }
        internal static double thbSpan(TraitDef Tr, double k) => Tr.swap[0] + (Tr.swap[1] - Tr.swap[0]) * k / (Tr.n - 1);   // how long the trade number k takes
        static void thbRow(ThbGame G, TraitDef Tr) { for (int i = 0; i < 3; i++) { G.cups[i].x = G.x + (i - 1) * Tr.gap; G.cups[i].y = G.y; } }
        static void thbSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["thimble"];
          foreach (var G in s.thbs.ToArray()) {
            Foe e = null; foreach (var o in s.enemies) if (o.id == G.of && !o.dead) { e = o; break; }
            G.t += dt;
            if (G.st == "hop") { thbHop(s, G, Tr, dt); continue; }
            if (e == null || e.thbId != G.id) { thbEnd(s, G, e, "gone"); continue; }
            if (G.st == "drop") {
              G.x = e.x; G.y = e.y; thbRow(G, Tr);
              if (lapBusy(e)) { thbEnd(s, G, e, "gone"); continue; }   // stunned or scared off: they roll away
              if (G.t >= Tr.drop) thbCover(s, G, e, Tr);
              continue;
            }
            var h = s.hero; double dx = h.x - G.x, dy = h.y - G.y, d = Or(Hypot(dx, dy), 1), go = Max(0, Min(Tr.trail * dt, d - Tr.keep));
            G.x += dx / d * go; G.y += dy / d * go;
            thbRow(G, Tr);
            if (G.st == "mix") {
              double L = thbSpan(Tr, G.k), q = Min(1, G.t / L), u = q * q * (3 - 2 * q), w = (G.b - G.a) * Tr.gap, o = Sin(q * PI) * Tr.bow * (G.b - G.a > 1 ? 1.5 : 1); var A = G.cups[(int)G.a]; var B = G.cups[(int)G.b];
              A.x += w * u; A.y += o; B.x -= w * u; B.y -= o;
              if (q >= 1) {
                G.cups[(int)G.a] = B; G.cups[(int)G.b] = A; G.k++;
                if (G.k < Tr.n) thbNext(s, G); else { G.st = "ask"; s.events.Add("thbask"); }
                G.t = 0;
              }
            }
            thbSeat(s, G, e, Tr, dt);
            if (G.st != "ask" || G.t < Tr.young) continue;
            int p = h.fly != null || h.hp <= 0 ? -1 : G.cups.FindIndex(c => Hypot(c.x - h.x, (c.y - h.y) / 0.8) < Tr.R + Tr.touch);
            if (p >= 0) thbPick(s, G, e, Tr, G.cups[p]);
            else if (G.t >= Tr.wait || h.hp <= 0 || s.over || d > Tr.far * 2) {   // nobody has: out she comes, rested
              s.thbLate++; e.hp = Min(e.maxHp, e.hp + e.maxHp * Tr.mend);
              thbEnd(s, G, e, "late");
            } else if (G.t > Tr.wait - Tr.hint && Floor(G.t / 0.5) > Floor((G.t - dt) / 0.5)) s.events.Add("thbtick");
          }
          s.thbs.RemoveAll(G => G.gone);
        }
        static void thbCover(Game s, ThbGame G, Foe e, TraitDef Tr)   // down they come: she under the middle one, the others over whoever stands there
        {
          for (int i = 0; i < 3; i++) {
            var c = G.cups[i];
            if (i == 1) { c.who = e.id; continue; }
            Foe o = null; double bd = Tr.call;
            forEnemiesNear(s, c.x, c.y, Tr.call + 14, q => { double d = Hypot(q.x - c.x, q.y - c.y); if (q != e && d < bd && thbFit(q)) { bd = d; o = q; } });
            if (o == null) continue;
            c.who = o.id; o.lasso = new Lasso { ph = "thb", t = 0, x0 = o.x, y0 = o.y, m = G.id, hit = new List<double>() }; o.under = true; o.kbx = o.kby = 0; o.slowT = 0;
          }
          e.under = true; e.kbx = e.kby = 0; e.slowT = 0;
          G.st = "mix"; G.t = 0; thbNext(s, G);
          thbSeat(s, G, e, Tr, 0);
          s.events.Add("thbdrop");
        }
        static void thbNext(Game s, ThbGame G)   // which two now: never the same pair twice running
        {
          double p = G.last < 0 ? Floor(s.rng() * 3) : (G.last + 1 + Floor(s.rng() * 2)) % 3;
          G.last = p; G.a = p == 1 ? 1 : 0; G.b = p == 0 ? 1 : 2;   // 0: left and middle, 1: middle and right, 2: the outer two
          s.events.Add("thbmix" + (int)(G.k % 4));
        }
        static void thbSeat(Game s, ThbGame G, Foe e, TraitDef Tr, double dt)   // whoever is under a thimble goes with it, whoever stands in its way is shoved aside
        {
          foreach (var c in G.cups) {
            if (c.her) { e.x = c.x; e.y = c.y; }
            else if (c.who > 0) { Foe o = null; foreach (var q in s.enemies) if (q.id == c.who) { o = q; break; } if (o != null && !o.dead && o.lasso != null) { o.x = c.x; o.y = c.y; } }
            forEnemiesNear(s, c.x, c.y, Tr.R + 16, o => {
              if (!toyHits(o) || o.lasso != null) return;
              double dx = o.x - c.x, dy = o.y - c.y, d = Or(Hypot(dx, dy), 1), R = Tr.R + o.r * 0.7;
              if (d < R) { double v = Min(R - d, 150 * dt); o.x += dx / d * v; o.y += dy / d * v; }
            });
          }
        }
        static void thbFree(Foe o) { o.lasso = null; o.under = false; }
        static void thbOut(Game s, ThbGame G, Foe e, TraitDef Tr, bool rage)   // all of them out from under the thimbles; the foes in a `rage` or dizzy
        {
          if (e != null) { e.thbId = 0; e.under = false; e.thbCd = Tr.every; e.kbx = e.kby = 0; }
          foreach (var c in G.cups) {
            Foe o = null; if (c.who > 0 && !c.her) foreach (var q in s.enemies) if (q.id == c.who && !q.dead) { o = q; break; }
            c.who = 0;
            if (o == null || o.lasso == null || o.lasso.ph != "thb") continue;
            thbFree(o);
            if (rage) { o.surgeT = Tr.rage; o.surge = Max(1, Min(Tr.fast, CONFIG.hero.speed * 1.7 / o.speed)); } else o.dazeT = Max(Or(o.dazeT, 0), Tr.dizzy);
          }
        }
        static void thbEnd(Game s, ThbGame G, Foe e, string how)   // the game is over, the thimbles fly up and away
        {
          var Tr = CONFIG.elite.traits["thimble"];
          thbOut(s, G, e, Tr, how != "gone"); G.gone = true;
          for (int i = 0; i < 3; i++) addFx(s, new Fx { type = "thbfly", x = G.cups[i].x, y = G.cups[i].y, k = i, n = G.st == "drop" ? Min(1, G.t / Tr.drop) : 1, seed = (G.id * 5 + i * 31) % 97, t = 0, life = 0.6 });
          if (how == "late") addFx(s, new Fx { type = "thblate", x = e.x, y = e.y, r = e.r, t = 0, life = 0.9 });
          if (how != "miss") s.events.Add(how == "late" ? "thblate" : "thbgone");
        }
        static void thbPick(Game s, ThbGame G, Foe e, TraitDef Tr, ThbCup c)   // his hand on a thimble
        {
          var h = s.hero; var src = s.dmgSrc; double k0 = s.kills;
          if (!c.her) {   // a fist on a spring
            double dx = h.x - c.x, dy = h.y - c.y, d = Or(Hypot(dx, dy), 1);
            s.thbMiss++;
            addFx(s, new Fx { type = "thbpunch", x = c.x, y = c.y, ux = dx / d, uy = dy / d, t = 0, life = 0.7 });
            thbEnd(s, G, e, "miss"); s.events.Add("thbmiss");
            if (h.iframes <= 0) hurtHero(s, e.dmg * Tr.hurt, e.type, c.x, c.y);
            return;
          }
          s.thbWins++;
          addFx(s, new Fx { type = "thbwin", x = c.x, y = c.y, r = e.r, seed = G.id % 97, t = 0, life = 0.8 });
          s.events.Add("thbwin");
          thbOut(s, G, e, Tr, false);
          G.st = "hop"; G.t = 0;
          for (int i = 0; i < Tr.coins; i++) { double a = (i + 0.5) / Tr.coins * PI * 2 + G.id; s.pickups.Add(new Pickup { kind = "coin", x = c.x + Cos(a) * 16, y = c.y + Sin(a) * 11, v = Tr.gold }); }
          foreach (var q in G.cups) { q.n = Tr.hops; q.her = false; q.x1 = q.x; q.y1 = q.y; }
          foreach (var q in G.cups) thbAim(s, G, Tr, q);
          e.dazeT = Max(Or(e.dazeT, 0), Tr.daze);
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * Tr.own, 0, 0, 0);
          s.dmgSrc = src; s.thbKills += s.kills - k0;
        }
        static void thbAim(Game s, ThbGame G, TraitDef Tr, ThbCup c)   // where to next: the thickest of the crowd in reach that no other thimble is bound for
        {
          var L = new List<Foe>(); Foe best = null; double bn = 0;
          forEnemiesNear(s, c.x, c.y, Tr.leap + 10, o => { if (toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - c.x, o.y - c.y) < Tr.leap) L.Add(o); });
          L.Sort((p, q) => p.id.CompareTo(q.id));
          foreach (var o in L) {
            bool taken = false; foreach (var q in G.cups) if (q != c && q.n > 0 && q.t >= 0 && Hypot(q.x1 - o.x, q.y1 - o.y) < Tr.r) taken = true;
            if (taken) continue;
            double n = 0; foreach (var q in L) if (Hypot(q.x - o.x, q.y - o.y) < Tr.r) n += G.hit.Contains(q.id) ? 0.35 : 1;
            if (n > bn + 1e-9) { bn = n; best = o; }
          }
          c.x0 = c.x; c.y0 = c.y; c.t = 0;
          if (best != null) { c.x1 = best.x; c.y1 = best.y; }
          else { c.x1 = c.x + (c.x < s.hero.x ? -14 : 14); c.y1 = c.y; c.n = 1; }   // nobody about: one last bound to the side
        }
        static void thbHop(Game s, ThbGame G, TraitDef Tr, double dt)
        {
          var src = s.dmgSrc; double k0 = s.kills;
          foreach (var c in G.cups) {
            if (c.n <= 0) continue;
            c.t += dt;
            double q = Min(1, c.t / Tr.hop);
            c.x = c.x0 + (c.x1 - c.x0) * q; c.y = c.y0 + (c.y1 - c.y0) * q;
            if (q < 1) continue;
            var L = new List<Foe>();
            forEnemiesNear(s, c.x, c.y, Tr.r + 16, o => { if (toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - c.x, o.y - c.y) < Tr.r + o.r * 0.5) L.Add(o); });
            L.Sort((p, q2) => p.id.CompareTo(q2.id));
            s.thbHops++; s.dmgSrc = null;
            addFx(s, new Fx { type = "thbland", x = c.x, y = c.y, r = Tr.r, n = L.Count, seed = s.thbHops * 13 % 97, t = 0, life = 0.45 });
            s.events.Add(L.Count > 0 ? "thbhit" + (int)(s.thbHops % 3) : "thbhop");
            foreach (var o in L) {
              if (o.dead) continue;
              double dx = o.x - c.x, dy = o.y - c.y, d = Or(Hypot(dx, dy), 1);
              s.thbHits++; if (!G.hit.Contains(o.id)) G.hit.Add(o.id);
              o.dazeT = Max(Or(o.dazeT, 0), Tr.dizzy);
              damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.foe), dx / d, dy / d, Tr.kb);
            }
            s.dmgSrc = src;
            if (--c.n > 0) thbAim(s, G, Tr, c);
            else addFx(s, new Fx { type = "thbfly", x = c.x, y = c.y, k = 1, n = 1, seed = s.thbHops * 13 % 97, t = 0, life = 0.6 });
          }
          s.thbKills += s.kills - k0; s.thbBest = Max(s.thbBest, G.hit.Count);
          bool on = false; foreach (var c in G.cups) if (c.n > 0) on = true;
          if (!on) G.gone = true;
        }
    }
}
