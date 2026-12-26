// core.js: Лоскутница (C302): quiltSystem, quiltSpot, quiltLand, quiltHold, quiltScrap
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Лоскутница: s.quilts, each {id, x, y the middle of where it is to lie, x0, y0 where she threw it from, t since then, n how
        // many it covered, seed}. A foe under one carries its id (e.quiltN) and is held till it comes apart
        static bool quiltFit(Foe o) => thrallFree(o) && !o.boss && !T(o.ride) && !(o.feastT > 0) && !(o.combT > 0) && !(o.frogT > 0) && !(o.irisT > 0) && !(o.gildT > 0) && !(o.yawnT > 0) && !(o.napT > 0) && (!T(o.state) || o.state == "latch");
        static void quiltSystem(Game s, double dt)
        {
          var Q = CONFIG.hero.quilt; var h = s.hero; double end = Q.fly + Q.lie;
          foreach (var q in s.quilts) {
            double t0 = q.t;
            q.t += dt;
            if (t0 < Q.fly && q.t >= Q.fly) quiltLand(s, q);
            if (t0 < end && q.t >= end) s.events.Add("quiltoff");
          }
          s.quilts.RemoveAll(q => q.t >= end + Q.off);
          s.quiltT -= dt;
          if (!(s.stats.quilt > 0) || s.scraps < Q.need || s.quiltT > 0 || h.hp <= 0) return;
          var p = quiltSpot(s);
          if (p == null) { s.quiltT = 0.2; return; }
          s.quiltT = Q.gap; s.scraps -= Q.need;
          s.quiltN++;
          s.quilts.Add(new Quilt { id = s.quiltN, x = p.Value.x, y = p.Value.y, x0 = h.x, y0 = h.y, t = 0, n = 0, seed = s.quiltN * 5 % 83 });
          s.events.Add("quilt");
        }
        // the middle of the foes a quilt would cover, laid where it covers the most; null: too few anywhere
        static (double x, double y)? quiltSpot(Game s)
        {
          var Q = CONFIG.hero.quilt; var h = s.hero; double far = Hypot(Q.hw, Q.hh);
          bool got = false; double bx = 0, by = 0, top = Q.min - 1, bd = 1e9;
          forEnemiesNear(s, h.x, h.y, Q.range, e => {
            if (!quiltFit(e) || !inSight(s, e)) return true;
            double n = 0, x = 0, y = 0;
            forEnemiesNear(s, e.x, e.y, far, o => { if (quiltFit(o) && Abs(o.x - e.x) < Q.hw && Abs(o.y - e.y) < Q.hh) { n++; x += o.x; y += o.y; } return true; });
            double d = Hypot(e.x - h.x, e.y - h.y);
            if (n > top || (n == top && d < bd && got)) { got = true; bx = x / n; by = y / n; top = n; bd = d; }
            return true;
          });
          if (!got) return null;
          double dx = h.x - bx, dy = h.y - by, d = Or(Hypot(dx, dy), 1), k = Min(Q.lead, d) / d;   // they walk on at her while it flies
          return (bx + dx * k, by + dy * k);
        }
        static void quiltLand(Game s, Quilt q)
        {
          var Q = CONFIG.hero.quilt;
          forEnemiesNear(s, q.x, q.y, Hypot(Q.hw, Q.hh), e => {
            if (!quiltFit(e) || Abs(e.x - q.x) >= Q.hw || Abs(e.y - q.y) >= Q.hh) return true;
            e.quiltN = q.id; e.state = null; e.kbx = e.kby = 0; q.n++;
            return true;
          });
          s.quiltCovered += q.n; s.quiltBest = Max(s.quiltBest, q.n);
          s.events.Add("quiltland");
        }
        // one under a quilt: no steps, no bites, no spells, though a blow still shoves it a little. False: it is free again
        static bool quiltHold(Game s, Foe e, double dt)
        {
          var Q = CONFIG.hero.quilt; var q = s.quilts.Find(o => o.id == e.quiltN);
          if (q == null || q.t >= Q.fly + Q.lie * (e.elite ? Q.elite : 1) || Abs(e.x - q.x) > Q.hw + 4 || Abs(e.y - q.y) > Q.hh + 4) { e.quiltN = 0; return false; }
          e.x += e.kbx * dt * 0.3; e.y += e.kby * dt * 0.3; e.kbx *= 0.86; e.kby *= 0.86;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          return true;
        }
        static void quiltScrap(Game s, Foe e) {   // a scrap of cloth flies to her
          s.scraps = Min(s.scraps + 1, CONFIG.hero.quilt.need * 2); s.quiltScraps++;
          if (e.quiltN > 0) s.quiltFelled++;
          addFx(s, new Fx { type = "scrap", x = e.x, y = e.y, t = 0, life = 0.5, seed = s.quiltScraps % 97 });
          s.events.Add("scrap");
        }
    }
}
