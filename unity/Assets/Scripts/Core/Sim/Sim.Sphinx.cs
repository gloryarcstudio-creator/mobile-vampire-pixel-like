// core.js: событие «Каменный сфинкс» (C369): sphPrey, sphIn, sphSlab, sphPush, sphWorth, sphRiddle, sphSystem, sphAnswer, sphGaze, sphPaw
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
        // Каменный сфинкс (maps with `sphinx`): a stone sphinx comes up out of the sand and asks riddles about the foes he has met in this run; he answers with
        // his feet, on one of three slabs (`s.sph`, see State.cs). `e.sphT`: till when a foe is stone. Placed and asked by a hash of the run's seed (no s.rng)
        static readonly string[] SPH_ASK = { "most", "least", "tough", "quick", "bite" };   // whom he has felled the most of, the least of; who has the most health, runs the fastest, bites the hardest
        static bool sphPrey(Foe e) => smanPrey(e) && !T(e.blink) && !T(e.illusion);
        internal static bool sphIn(double x0, double y0, double x, double y, double R) => Hypot(x - x0, (y - y0) / CONFIG.sphinx.squash) < R;
        internal static (double x, double y) sphSlab(Sphinx k, double i) { var C = CONFIG.sphinx; return (k.x + C.slab[(int)i][0], k.y + C.back + C.slab[(int)i][1]); }
        static void sphPush(Game s, Body o, double foot, double pad)
        {   // solid while it stands
          var k = s.sph; var C = CONFIG.sphinx;
          if (k.st == "gone" || k.t < C.rise * 0.5) return;
          double R = C.body + pad, dx = o.x - k.x, dy = (o.y + foot - k.y) / C.squash, d = Hypot(dx, dy);
          if (d >= R) return;
          if (d < 1e-3) { o.x = k.x + R; return; }
          o.x = k.x + dx * R / d; o.y = k.y - foot + dy * R / d * C.squash;
        }
        static double sphWorth(Game s, string q, string type) { var d = ENEMIES[type]; return q == "tough" ? d.hp : q == "quick" ? d.speed : q == "bite" ? d.dmg : Or(s.killsBy[type], 0); }
        static void sphRiddle(Game s, Sphinx k)
        {   // the next riddle: three kinds he has met, one of them plainly the answer
          var C = CONFIG.sphinx; var all = new List<string>(); foreach (var t in MAPS[s.mapId].roster) if (Array.IndexOf(C.skip, t) < 0) all.Add(t);
          var met = all.FindAll(t => s.killsBy[t] > 0); var pool = met.Count >= 3 ? met : all; Func<double, double> u = j => bogHash(s.bogSeed, 8200 + k.n * 8 + k.got, j);
          var near = new Dictionary<string, int>(); forEnemiesNear(s, k.x, k.y + C.back * 0.6, C.see, e => { if (sphPrey(e) && !e.boss && !e.elite) near[e.type] = (near.TryGetValue(e.type, out var c) ? c : 0) + 1; });
          for (int i = 0; i < 60; i++) {
            var q = i < 58 ? SPH_ASK[(int)Floor(u(i * 4) * SPH_ASK.Length)] : "tough"; var opts = new List<string>();
            if (k.had.Contains(q) && i < 48) continue;
            for (int j = 0; j < 3; j++) { int a = (int)Floor(u(i * 4 + j + 1) * pool.Count); while (opts.Contains(pool[a])) a = (a + 1) % pool.Count; opts.Add(pool[a]); }
            var w = new double[3]; for (int j = 0; j < 3; j++) { double v = sphWorth(s, q, opts[j]); w[j] = q == "least" ? -v : v; }
            double best = Max(w[0], Max(w[1], w[2])), next = double.NegativeInfinity; int right = Array.IndexOf(w, best);
            for (int j = 0; j < 3; j++) if (j != right) next = Max(next, w[j]);
            double m = q == "most" || q == "least" ? C.count : C.clear;
            if (i < 59 && (best == next || (q == "least" ? -next < -best * m : best < next * m) || (near.TryGetValue(opts[right], out var n) ? n : 0) < (i < 26 ? C.about : i < 40 ? 1 : 0))) continue;
            k.q = q; k.opts = opts; k.right = right; break;
          }
          k.had.Add(k.q); k.pick = -1; k.fill = 0; k.st = "ask"; k.stT = 0;
          var h = s.hero; double fy = h.y + CONFIG.bog.foot;
          k.off = -1; for (int i = 0; i < 3; i++) { var p = sphSlab(k, i); if (sphIn(p.x, p.y, h.x, fy, C.r)) k.off = i; }
          s.sphAsked++;
          s.events.Add("sphask");
        }
        static void sphSystem(Game s, double dt)
        {
          var C = CONFIG.sphinx; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.sph == null) {
            if (s.t < s.sphT) return;
            s.sphT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            double n = ++s.sphN; Func<double, double> u = j => bogHash(s.bogSeed, 8100 + n, j); double way = h.moving ? Atan2(-Abs(h.dirY), h.dirX) : -PI / 2;
            double x = 0, y = 0;
            for (int i = 0; i < 7; i++) {   // up the screen from him, the way he goes, off the barkhan
              double a = way + (u(10 + i * 2) - 0.5) * (0.5 + i * 0.4), d = C.dist[0] + u(11 + i * 2) * (C.dist[1] - C.dist[0]);
              x = h.x + Cos(a) * d; y = h.y + foot - Abs(Sin(a)) * d - C.back;
              if (!(s.bkh != null && Hypot(s.bkh.x - x, s.bkh.y - y - C.back) < 78)) break;
            }
            s.sph = new Sphinx { n = n, x = x, y = y, t = 0, st = "up", stT = 0, q = "tough", opts = new List<string>(), right = 0, pick = -1, had = new List<string>(), on = -1, fill = 0, off = -1, got = 0, at = 0, struck = false, px = x, py = y, prize = false, seed = u(0) };
            s.events.Add("sphup");
          }
          var k = s.sph; bool free = h.hp > 0 && !s.over && h.fly == null && mortarFree(s);
          k.t += dt; k.stT += dt;
          if (k.st != "gone" && k.t >= k.at) {   // before it nobody hurries
            k.at = k.t + C.tick;
            forEnemiesNear(s, k.x, k.y + C.back * 0.6, C.ring + 10, e => { if (sphPrey(e) && !e.boss && sphIn(k.x, k.y + C.back * 0.6, e.x, e.y + e.r * 0.6, C.ring)) { e.slowT = Max(Or(e.slowT, 0), C.slow); e.slowBy = "sand"; } });
          }
          if (k.st == "up") { if (k.stT >= C.rise) sphRiddle(s, k); return; }
          if (k.st == "ask") {
            double on = -1;
            if (free) for (int i = 0; i < 3; i++) { var p = sphSlab(k, i); if (sphIn(p.x, p.y, h.x, h.y + foot, C.r)) on = i; }
            if (k.off >= 0 && on != k.off) k.off = -1;
            if (on >= 0 && on != k.off && k.stT >= C.grace) {
              if (on != k.on) { k.on = on; k.fill = 0; s.events.Add("sphstep"); }
              k.fill += dt;
              if (k.fill >= C.hold) { sphAnswer(s, k); return; }
            } else { k.on = -1; k.fill = 0; }
            if (k.stT >= C.think) { k.st = "gone"; k.stT = 0; s.sphBored++; s.events.Add("sphbored"); }
            return;
          }
          if (k.st == "yes") {
            if (!k.struck && k.stT >= C.look) { k.struck = true; sphGaze(s, k); }
            if (k.stT < C.nod) return;
            if (k.got < C.riddles) { sphRiddle(s, k); return; }
            k.st = "bow"; k.stT = 0; k.prize = true; s.sphWhole++;
            s.events.Add("sphbow");
            return;
          }
          if (k.st == "no") {
            if (!k.struck && k.stT >= C.paw.warn) { k.struck = true; sphPaw(s, k); }
            if (k.stT >= C.paw.warn + C.paw.stay) { k.st = "gone"; k.stT = 0; s.events.Add("sphgone"); }
            return;
          }
          if (k.st == "bow") {
            if (k.prize && k.stT >= C.show) { var p = sphSlab(k, 1); k.prize = false; s.pickups.Add(new Pickup { kind = "chest", x = p.x, y = p.y - foot, v = C.coin }); s.events.Add("sphgift"); }
            if (k.stT >= C.bow) { k.st = "gone"; k.stT = 0; s.events.Add("sphgone"); }
            return;
          }
          if (k.stT >= C.gone) s.sph = null;
        }
        static void sphAnswer(Game s, Sphinx k)
        {
          var C = CONFIG.sphinx; var h = s.hero;
          k.pick = k.on; k.on = -1; k.fill = 0; k.stT = 0; k.struck = false;
          if (k.pick == k.right) { k.st = "yes"; k.got++; s.sphRight++; h.iframes = Max(h.iframes, C.look + C.safe); s.events.Add("sphyes" + JsNum.ToString(k.got - 1)); }
          else { k.st = "no"; s.sphWrong++; k.px = h.x; k.py = h.y + CONFIG.bog.foot; s.events.Add("sphno"); }
        }
        static void sphGaze(Game s, Sphinx k)
        {   // the kind named crumbles to sand, the rest of the crowd stands as stone
          var C = CONFIG.sphinx; var src = s.dmgSrc; var L = new List<Foe>(); double n = 0;
          forEnemiesNear(s, k.x, k.y + C.back * 0.6, C.see + 14, e => { if (sphPrey(e) && !e.boss && Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y - C.back * 0.6) < C.see) L.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in L) {
            if (e.dead) continue;
            if (e.type == k.opts[(int)k.right]) {
              s.pureHit = true;
              damageEnemy(s, e, e.maxHp * (e.elite ? C.elite : 1.2), 0, 0, 0);
              if (e.dead) { n++; if (n <= 40) addFx(s, new Fx { type = "sphsand", x = e.x, y = e.y + e.r * 0.6, r = e.r, seed = bogHash(e.id, 8300, k.n), t = 0, life = 1 }); continue; }
            }
            double m = e.elite ? 0.5 : 1; e.dazeT = Max(Or(e.dazeT, 0), C.stone * m); if (!e.elite) e.sphT = s.t + C.stone;
            s.sphStone++;
          }
          s.dmgSrc = src; s.sphSand += n; s.sphBest = Max(s.sphBest, n);
          addFx(s, new Fx { type = "sphgaze", x = k.x, y = k.y, r = C.see, v = n, seed = k.seed, t = 0, life = 0.7 });
          s.events.Add(n > 0 ? "sphcrumble" : "sphgaze");
        }
        static void sphPaw(Game s, Sphinx k)
        {   // it did not like that
          var C = CONFIG.sphinx; var P = C.paw; var h = s.hero; var src = s.dmgSrc;
          addFx(s, new Fx { type = "sphslam", x = k.px, y = k.py, r = P.r, seed = k.seed, t = 0, life = 0.8 });
          s.events.Add("sphslam");
          if (h.hp > 0 && h.fly == null && mortarFree(s) && sphIn(k.px, k.py, h.x, h.y + CONFIG.bog.foot, P.r) && hurtHero(s, P.dmg + P.perMin * s.t / 60, "sphinx", k.px, k.py)) s.sphOuch++;
          s.dmgSrc = null;
          forEnemiesNear(s, k.px, k.py, P.r + 14, e => {
            double dx = e.x - k.px, dy = e.y + e.r * 0.6 - k.py, d = Or(Hypot(dx, dy), 1);
            if (!sphPrey(e) || e.boss || !sphIn(k.px, k.py, e.x, e.y + e.r * 0.6, P.r)) return;
            s.pureHit = true;
            damageEnemy(s, e, e.maxHp * P.foe * (e.elite ? 0.25 : 1), dx / d, dy / d, P.kb);
          });
          s.dmgSrc = src;
        }
    }
}
