// core.js: испытание «Горячая картошка» (C359): spudOn, spudFit, spudHits, spudSystem, spudNear, spudToss, spudCatch, spudTake, spudFall, spudBurst, spudEat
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
        // Испытание «Горячая картошка»: `s.spud` {st, t s in that, left s till it bursts, x, y where it is, x0, y0, x1, y1 the throw, who: the id of the foe that
        // has it (0: none), to: the id of the foe it flies to (0: the hero), given: s.t when he last gave it, n how many hands it has been through}. st: 'fly' out of
        // the dark to him, 'hands' he juggles it, 'toss' from hand to hand, 'foe' a foe has it, 'lob' a foe has thrown it at him (to x1, y1), 'lie' on the ground.
        // `s.spudBits`: its pieces {x, y, x0, y0, t}
        internal static bool spudOn(Game s) => chMod(s, "spud", 0, Max) > 0;
        internal static bool spudFit(Foe e) => lassoable(e, 99) && !(e.pitT > 0);   // who can take it: a plain foe with its hands free
        static bool spudHits(Foe e) => !e.dead && !e.prop && !e.sleep && !e.under && !T(e.illusion) && !T(e.blink) && !(e.riseT > 0);   // whom it scalds
        static Foe spudFoe(Game s, double id) { if (id != 0) foreach (var e in s.enemies) if (e.id == id && !e.dead) return e; return null; }
        static void spudSystem(Game s, double dt)
        {
          var C = CONFIG.spud; var h = s.hero; var P = s.spud;
          if (s.spudBits.Count > 0) spudEat(s, dt);
          if (P == null) {
            if (!spudOn(s) || s.t < s.spudT || h.hp <= 0 || s.over || T(h.fly) || !mortarFree(s) || s.swap != null) return;
            double a = s.rng() * PI * 2, x = h.x + Cos(a) * C.from, y = h.y + Sin(a) * C.from;
            s.spud = new Spud { st = "fly", t = 0, left = C.fuse, x = x, y = y, x0 = x, y0 = y, x1 = h.x, y1 = h.y, who = 0, to = 0, given = -1e9, n = 0 };
            s.spdN++; s.events.Add("spdfly");
            return;
          }
          P.t += dt;
          if (P.st == "fly" || P.st == "toss" || P.st == "lob") {
            var o1 = spudFoe(s, P.to); double q = Min(1, P.t / (P.st == "fly" ? C.fall : P.st == "lob" ? C.air : C.toss));
            if (P.st != "fly") P.left -= dt;
            if (P.st == "fly") { P.x1 = h.x; P.y1 = h.y; } else if (o1 != null) { P.x1 = o1.x; P.y1 = o1.y; }
            P.x = P.x0 + (P.x1 - P.x0) * q; P.y = P.y0 + (P.y1 - P.y0) * q;
            if (q < 1) return;
            if (P.st == "fly") spudCatch(s, P);
            else if (P.st == "lob") {
              if (Hypot(h.x - P.x, h.y - P.y) < C.grab && !T(h.fly) && mortarFree(s) && s.swap == null && h.hp > 0) { s.spdBack++; spudCatch(s, P); }
              else { s.spdMiss++; P.st = "lie"; P.t = 0; s.events.Add("spdmiss"); }
            } else if (o1 != null && spudFit(o1)) spudTake(s, P, o1); else spudFall(s, P);
            return;
          }
          double was = P.left; P.left -= dt;
          if (P.left <= 0) { spudBurst(s, P); return; }
          if (P.left < C.late && Floor(P.left / 0.25) != Floor(was / 0.25) && (P.left < C.late / 2 || Floor(was / 0.25) % 2 == 0)) s.events.Add("spdtick");
          if (P.st == "hands") {
            P.x = h.x; P.y = h.y; s.spdHeld += dt;
            if (Floor(P.t / 0.5) > Floor((P.t - dt) / 0.5)) s.events.Add("spdjug" + (int)(Floor(P.t / 0.5) % 3));
            if (P.t < C.young || T(h.fly)) return;
            Foe to = null; double bd = 1e9;
            forEnemiesNear(s, h.x, h.y, 40, e2 => { double d2 = Hypot(e2.x - h.x, e2.y - h.y) - e2.r - h.r; if (d2 < C.touch && d2 < bd && spudFit(e2)) { bd = d2; to = e2; } });
            if (to == null) return;
            s.spdGiven++; P.given = s.t; spudToss(s, P, to); recalcStats(s);
            s.events.Add("spdgive");
            return;
          }
          if (P.st == "lie") {   // whoever treads on it
            var o2 = spudNear(s, P.x, P.y, C.pick, null, 1e9);
            if (o2 != null) spudTake(s, P, o2);
            return;
          }
          var e = spudFoe(s, P.who);
          if (e == null || !spudHits(e)) { spudFall(s, P); return; }
          P.x = e.x; P.y = e.y;
          double d = Hypot(h.x - e.x, h.y - e.y);
          if (e.dazeT > 0 || e.trapT > 0 || P.t < C.hold) return;
          if (d < C.lob) {
            if (s.t - P.given < C.safe || T(h.fly) || !mortarFree(s) || s.swap != null || h.hp <= 0) return;
            double v = h.moving ? CONFIG.hero.speed * s.stats.speed * C.lead : 0;
            spudToss(s, P, null); P.st = "lob"; P.x1 = h.x + h.dirX * v; P.y1 = h.y + h.dirY * v; s.spdLobs++;
            s.events.Add("spdback");
            return;
          }
          P.t = 0;
          var o = spudNear(s, e.x, e.y, C.reach, e, d - C.near2);
          if (o != null) { s.spdHops++; spudToss(s, P, o); s.events.Add("spdhop" + (int)(s.spdHops % 3)); }
        }
        static Foe spudNear(Game s, double x, double y, double r, Foe not, double far)   // the foe within r of here that stands nearest to the hero, no farther from him than `far`
        {
          var h = s.hero; Foe best = null; double bd = far;
          forEnemiesNear(s, x, y, r, o => {
            if (o == not || !spudFit(o) || Hypot(o.x - x, o.y - y) > r) return;
            double d = Hypot(o.x - h.x, o.y - h.y);
            if (d < bd || (d == bd && best != null && o.id < best.id)) { bd = d; best = o; }
          });
          return best;
        }
        static void spudToss(Game s, Spud P, Foe to)
        {
          P.st = "toss"; P.t = 0; P.who = 0; P.to = to != null ? to.id : 0; P.x0 = P.x; P.y0 = P.y; P.x1 = to != null ? to.x : s.hero.x; P.y1 = to != null ? to.y : s.hero.y; P.n++;
        }
        static void spudCatch(Game s, Spud P)   // into his hands
        {
          var C = CONFIG.spud; bool first = !T(P.n);
          P.st = "hands"; P.t = 0; P.x = s.hero.x; P.y = s.hero.y; P.left = Max(P.left, C.min);
          recalcStats(s);
          s.events.Add(first ? "spdcatch" : "spdagain");
        }
        static void spudTake(Game s, Spud P, Foe e)   // into a foe's
        {
          var C = CONFIG.spud; var src = s.dmgSrc; double k0 = s.kills;
          P.st = "foe"; P.t = 0; P.who = e.id; P.x = e.x; P.y = e.y;
          e.dazeT = Max(Or(e.dazeT, 0), C.shake);
          addFx(s, new Fx { type = "spdsear", x = e.x, y = e.y - e.r, t = 0, life = 0.4 });
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, Max(C.low, e.maxHp * C.sear), 0, 0, 0); s.pureHit = false;
          s.dmgSrc = src; s.spdKills += s.kills - k0;
        }
        static void spudFall(Game s, Spud P)   // the one who had it, or was to have it, is gone
        {
          var C = CONFIG.spud; var o = spudNear(s, P.x, P.y, C.reach, null, 1e9);
          if (o != null) { s.spdHops++; spudToss(s, P, o); s.events.Add("spdhop" + (int)(s.spdHops % 3)); }
          else { P.st = "lie"; P.t = 0; P.who = 0; }
        }
        static void spudBurst(Game s, Spud P)
        {
          var C = CONFIG.spud; var h = s.hero; bool mine = P.st == "hands"; var src = s.dmgSrc; double k0 = s.kills, d = Hypot(h.x - P.x, h.y - P.y); var L = new List<Foe>();
          s.spud = null; s.spudT = s.t + C.every;
          if (mine) recalcStats(s);
          forEnemiesNear(s, P.x, P.y, C.r + 24, e => { if (spudHits(e) && Hypot(e.x - P.x, e.y - P.y) < C.r + e.r * 0.5) L.Add(e); });
          L.Sort((p, q) => p.id.CompareTo(q.id));
          addFx(s, new Fx { type = "spdboom", x = P.x, y = P.y, r = C.r, n = s.spdN, k = mine ? 1 : 0, t = 0, life = 0.7 });
          s.events.Add(mine ? "spdouch" : "spdboom");
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead) continue;
            double dx = e.x - P.x, dy = e.y - P.y, v = Or(Hypot(dx, dy), 1); bool big = e.boss || e.elite;
            if (!big) e.dazeT = Max(Or(e.dazeT, 0), C.dizzy);
            damageEnemy(s, e, big ? C.dmg * enemyHpMul(s) : Max(C.dmg * enemyHpMul(s), e.maxHp * C.blast), dx / v, dy / v, big ? 0 : C.kb);
          }
          s.dmgSrc = src; s.spdFoes += L.Count; s.spdBest = Max(s.spdBest, L.Count); s.spdKills += s.kills - k0;
          double hurt = C.hurt + C.perMin * s.t / 60;
          if (mine) { s.spdOuch++; hurtHero(s, hurt, "spud", P.x, P.y); return; }
          if (d < C.close && !T(h.fly)) { s.spdNear++; hurtHero(s, hurt * C.part, "spud", P.x, P.y); }
          double a0 = s.rng() * PI * 2;
          for (int i = 0; i < C.bits; i++) {
            double a = a0 + i * PI * 2 / C.bits, w = 13 + 5 * s.rng();
            s.spudBits.Add(new SpudBit { x = P.x + Cos(a) * w, y = P.y + Sin(a) * w * 0.8, x0 = P.x, y0 = P.y, t = 0 });
          }
        }
        static void spudEat(Game s, double dt)   // the pieces lie and cool, he eats them as he goes by
        {
          var C = CONFIG.spud; var h = s.hero;
          foreach (var b in s.spudBits) {
            b.t += dt;
            if (b.t < 0.35 || h.hp <= 0 || T(h.fly) || Hypot(b.x - h.x, b.y - h.y) > C.eat) continue;
            double hp0 = h.hp;
            h.hp = Min(h.maxHp, h.hp + C.heal); s.spdEaten++; b.t = 1e9;
            addFx(s, new Fx { type = "spdeat", x = b.x, y = b.y, t = 0, life = 0.4 });
            if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
            s.events.Add("spdeat");
          }
          s.spudBits.RemoveAll(b => b.t >= C.life);
        }
    }
}
