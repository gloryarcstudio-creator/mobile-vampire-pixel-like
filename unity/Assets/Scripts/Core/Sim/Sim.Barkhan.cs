// core.js: Бархан (C306): bkhAng, bkhSeg, bkhSlows, bkhStrike, bkhPour, bkhSystem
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
        // Бархан (maps with `barkhan`): a crescent dune heaves up near the hero. Where he runs along its crest the sand gives way and
        // slides down the steep side into the hollow, burying the foes there; the whole crest down, the dune sings, and if it has
        // buried six a chest comes out of the sand. Placed by a hash of the run's seed
        static readonly double[] BKH_OPEN = { 0.5, 0.25, 0.75, 0, 1 };   // which way the hollow opens, in half turns: down, down right, down left, right, left
        internal static double bkhAng(Bkh k, double i) { var C = CONFIG.barkhan; return k.a + PI + ((i + 0.5) / C.n - 0.5) * C.span; }   // where the middle of piece i lies, seen from the middle of the dune
        static double bkhSeg(Bkh k, double x, double y)
        {   // the piece of crest under this point, or -1
          var C = CONFIG.barkhan; double dx = x - k.x, dy = y - k.y;
          if (Abs(Hypot(dx, dy) - C.r) > C.near) return -1;
          double a = Atan2(dy, dx) - k.a - PI;
          while (a > PI) a -= PI * 2;
          while (a < -PI) a += PI * 2;
          double i = Floor((a / C.span + 0.5) * C.n);
          return i >= 0 && i < C.n ? i : -1;
        }
        static bool bkhPrey(Foe e)
        {   // sand takes whoever walks; fliers and spirits are over it
          var def = ENEMIES[e.type];
          return smanPrey(e) && !T(def.@float) && !T(def.ghost) && !(T(def.wobble) && !T(def.whirl));
        }
        static bool bkhSlows(Game s, Foe e, EnemyDef def)
        {
          var k = s.bkh;
          return k.st == "up" && k.t >= CONFIG.barkhan.rise && !e.boss && !T(def.@float) && !T(def.ghost) && !(T(def.wobble) && !T(def.whirl)) && Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) < CONFIG.barkhan.r;
        }
        static void bkhStrike(Game s, Bkh k, Foe e, double dmg, double nx, double ny, double kb, double still)
        {
          var C = CONFIG.barkhan;
          s.bkhHits++; if (k.st == "up" && e.bkhN != k.n && !T(e.illusion)) { e.bkhN = k.n; k.got++; s.bkhGot++; }
          damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : kb);
          if (e.dead) { if (!T(e.illusion)) { s.bkhKills++; k.kills++; } return; }
          if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), still * (e.elite ? 0.5 : 1));
        }
        static void bkhPour(Game s, Bkh k, BkhPour z, double dt)
        {   // a slide on its way down: whoever stands in its lane as the front goes by
          var C = CONFIG.barkhan; var hit = new List<Foe>(); double a = bkhAng(k, z.i), ux = Cos(a), uy = Sin(a), lane = C.r * C.span / C.n / 2;
          z.t += dt;
          double lo = C.r * (1 - Min(1, z.t / C.run));
          forEnemiesNear(s, k.x, k.y, C.r + C.back + 6, e => {
            if (!bkhPrey(e)) return;
            double dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, u = dx * ux + dy * uy;
            if (z.hit.Contains(e.id)) {   // already in it: carried along
              if (!e.boss && z.t < C.run && u > 6) { double m = C.r / C.run * C.carry * (e.elite ? 0.5 : 1) * dt; e.x -= ux * m; e.y -= uy * m; }
              return;
            }
            if (u < lo - e.r * 0.5 || u > C.r + C.back || Abs(dy * ux - dx * uy) > Max(C.lane, lane * u / C.r) + e.r * 0.5) return;
            hit.Add(e);
          });
          foreach (var g in s.gems) {   // loose crystals ride before it
            if (g.mag || T(g.gone)) continue;
            double dx = g.x - k.x, dy = g.y - k.y, u = dx * ux + dy * uy;
            if (u <= Max(lo, 4) || u > C.r + 4 || Abs(dy * ux - dx * uy) > Max(C.lane, lane * u / C.r)) continue;
            double m = u - Max(lo, 4); g.x -= ux * m; g.y -= uy * m;
          }
          var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in hit) {
            if (e.dead) continue;
            z.hit.Add(e.id);
            bkhStrike(s, k, e, C.dmg, -ux, -uy, C.kb, C.bury);
            if (!e.dead && !e.boss) e.bkhT = s.t + C.bury * (e.elite ? 0.5 : 1);   // (drawn to the waist in sand)
            s.events.Add("bkhhit");
          }
          s.dmgSrc = src;
        }
        static void bkhSystem(Game s, double dt)
        {
          var C = CONFIG.barkhan; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.bkh == null && !T(s.funnel) && s.t >= s.bkhT) {
            s.bkhT = s.t + C.every;
            if (s.finale && !s.endless) return;
            double n = ++s.bkhN; double u(double j) => bogHash(s.bogSeed, 5400 + n, j);
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), o = Floor(u(3) * BKH_OPEN.Length);
            s.bkh = new Bkh { n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d, o = o, a = BKH_OPEN[(int)o] * PI, t = 0, st = "up", stT = 0, down = new List<double>(), pour = new List<BkhPour>(), got = 0, kills = 0, prize = null, seed = u(0) };
            s.events.Add("bkhup");
          }
          var k = s.bkh;
          if (k == null) return;
          k.t += dt; k.stT += dt;
          if (k.st == "gone") {
            if (k.prize != null && k.stT >= C.show) { s.pickups.Add(new Pickup { kind = k.prize, x = k.x, y = k.y - foot, v = C.coin }); k.prize = null; }   // up out of the sand
            if (k.stT >= C.fade) s.bkh = null;
            return;
          }
          if (k.t < C.rise) return;
          double i = h.fly != null || inMortar(s) || h.hp <= 0 ? -1 : bkhSeg(k, h.x, h.y + foot);
          if (i >= 0 && !k.down.Contains(i)) {   // the crest gives way under him
            k.down.Add(i); k.pour.Add(new BkhPour { i = i, t = 0, hit = new List<double>() }); s.bkhCuts++;
            s.events.Add("bkhslide" + JsNum.ToString(Min(4, Floor((k.down.Count - 1) * 5 / C.n))));
          }
          foreach (var z in k.pour) bkhPour(s, k, z, dt);
          k.pour.RemoveAll(z => !(z.t < C.run + 0.25));   // (a moment longer, for the sand to settle)
          if (k.down.Count >= C.n && k.pour.Count == 0) {   // all of it down: the dune sings
            var src = s.dmgSrc; var near = new List<Foe>(); bool rich = k.got >= C.need; s.dmgSrc = null; k.st = "gone"; k.stT = 0;
            forEnemiesNear(s, k.x, k.y, C.sing, e => { if (smanPrey(e) && Hypot(e.x - k.x, e.y - k.y) < C.sing) near.Add(e); });
            foreach (var e in near) if (!e.dead) { double dx = e.x - k.x, dy = e.y - k.y, d = Or(Hypot(dx, dy), 1); bkhStrike(s, k, e, C.boom, dx / d, dy / d, C.kb, C.awe); }
            s.dmgSrc = src;
            k.prize = rich ? "chest" : "coin";
            addFx(s, new Fx { type = "bkhsong", x = k.x, y = k.y, r = C.sing, seed = k.seed, t = 0, life = 1.4 });
            s.bkhWhole++; if (rich) s.bkhRich++; s.bkhBest = Max(s.bkhBest, k.kills);
            s.events.Add(rich ? "bkhsong" : "bkhsing");
          } else if (k.t >= C.rise + C.life && k.pour.Count == 0) {   // the wind takes it
            s.bkhLost++; s.bkhBest = Max(s.bkhBest, k.kills); k.st = "gone"; k.stT = 0;
            s.events.Add("bkhgone");
          }
        }
    }
}
