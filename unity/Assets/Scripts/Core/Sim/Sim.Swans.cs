// core.js: событие «Царевна-лягушка» (C360): swnIn, swnFull, swnWade, swnSpot, swnSystem, swnTurn, swnPour, swnSoak, swnLoose, swnFly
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
        // Царевна-лягушка (maps with `swans`), after the folk tale: a frog in a crown waits for the arrow that has come down not far off. Brought to
        // her, it turns her into the tsarevna, and she dances: out of her left sleeve a lake pours, out of the right one swans fly, and which it is
        // the hero settles by the way he runs. Placed by a hash of the run's seed (no s.rng)
        internal static bool swnIn(double x0, double y0, double x, double y, double R) => Hypot(x - x0, (y - y0) / CONFIG.swans.squash) < R;
        static bool swnPrey(Foe e) => smanPrey(e) && !T(e.blink) && !T(e.illusion);
        internal static double swnFull(SwnLake k)
        {   // how much of its size a lake has now
          var L = CONFIG.swans.lake; double q = Max(0, Min(1, (k.t - L.pour) / L.grow));
          return q * (2 - q) * Max(0, Min(1, (L.pour + L.life - k.t) / L.dry));
        }
        internal static bool swnWade(Game s, double x, double y)
        {
          foreach (var k in s.swnLakes) { double q = swnFull(k); if (q > 0.2 && swnIn(k.x, k.y, x, y, CONFIG.swans.lake.r * q)) return true; }
          return false;
        }
        static (double x, double y) swnSpot(Game s, double a0, double[] dist, double n, double j0)
        {   // `dist` from the hero about that way, on firm ground, off the sundew
          var h = s.hero; Func<double, double> u = j => bogHash(s.bogSeed, 7600 + n, j);
          double x = 0, y = 0;
          for (int i = 0; i < 7; i++) {
            double a = a0 + (u(j0 + i * 2) - 0.5) * (0.8 + i * 0.7), d = dist[0] + u(j0 + i * 2 + 1) * (dist[1] - dist[0]);
            x = h.x + Cos(a) * d; y = h.y + CONFIG.bog.foot + Sin(a) * d;
            if (bogAt(s, x, y) == null && !(s.sundew != null && Hypot(s.sundew.x - x, s.sundew.y - y) < 44)) break;
          }
          return (x, y);
        }
        static void swnSystem(Game s, double dt)
        {
          var C = CONFIG.swans; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.swnLakes.Count > 0) swnSoak(s, dt);
          if (s.swnFlocks.Count > 0) swnFly(s, dt);
          if (s.swn == null) {
            if (s.t < s.swnT) return;
            s.swnT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            double n = ++s.swnN, way = h.moving ? Atan2(h.dirY, h.dirX) : bogHash(s.bogSeed, 7600 + n, 1) * PI * 2, side = bogHash(s.bogSeed, 7600 + n, 2) < 0.5 ? -1 : 1;
            var p = swnSpot(s, way, C.dist, n, 10); var q = swnSpot(s, way + side * (C.aside[0] + bogHash(s.bogSeed, 7600 + n, 3) * (C.aside[1] - C.aside[0])), C.lie, n, 40);
            s.swn = new Swn { n = n, x = p.x, y = p.y, ax = q.x, ay = q.y, px = q.x - side * 150, py = q.y - 170, t = 0, st = "sit", stT = 0, down = false, has = false, bt = 0, step = 0, side = 0, last = 1, @lock = false, hits = 0, prize = null, seed = bogHash(s.bogSeed, 7600 + n, 0) };
            s.events.Add("swnup");
          }
          var k = s.swn; bool free = h.hp > 0 && !s.over && h.fly == null;
          k.t += dt; k.stT += dt;
          if (k.st == "sit") {
            if (k.t >= C.shot && k.t - dt < C.shot) s.events.Add("swnshot");
            if (!k.down && k.t >= C.shot + C.fly) { k.down = true; s.events.Add("swnstick"); }
            if (k.down && !k.has && free && mortarFree(s) && swnIn(k.ax, k.ay, h.x, h.y + foot, C.take)) { k.has = true; s.swnTaken++; s.events.Add("swntake"); }
            if (k.has && free && k.t >= C.rise && swnIn(k.x, k.y, h.x, h.y + foot, C.near)) swnTurn(s, k);
            else if (k.t >= C.rise + C.life) { k.st = "gone"; k.stT = 0; k.has = false; s.swnLost++; s.events.Add("swnlost"); }
            return;
          }
          if (k.st == "turn") { if (k.stT >= C.turn) { k.st = "dance"; k.stT = 0; s.events.Add("swnbar0"); } return; }
          if (k.st == "dance") {
            k.bt += dt;
            if (!k.@lock && k.bt >= C.beat - C.tell) {   // which sleeve: the way he runs, or the other than the last
              k.@lock = true;
              k.side = h.moving && Abs(h.dirX) > C.lean ? Sign(h.dirX) : -k.last;
              s.events.Add(k.side < 0 ? "swnliftl" : "swnliftr");
            }
            if (k.bt < C.beat) return;
            if (k.side < 0) swnPour(s, k); else swnLoose(s, k);
            k.bt = 0; k.@lock = false; k.last = k.side; k.step++;
            if (k.step < C.waves) { s.events.Add("swnbar" + JsNum.ToString(k.step % 4)); return; }   // the pipe plays on, bar after bar
            k.st = "bow"; k.stT = 0; k.prize = "yes";
            s.events.Add("swnbow");
            return;
          }
          if (k.st == "bow") {
            if (k.prize != null && k.stT >= C.show) {   // her gift
              bool rich = k.hits >= C.need; string kind = chMod(s, "potions", 1, (a, v) => a * v) > 0 ? "potion" : "coin";   // «Без зелий» holds here too
              k.prize = null; if (rich) s.swnGifts++;
              s.pickups.Add(new Pickup { kind = kind, x = k.x - (rich ? 11 : 0), y = k.y + C.front - foot, v = C.coin });
              if (rich) s.pickups.Add(new Pickup { kind = "chest", x = k.x + 11, y = k.y + C.front - foot, v = C.coin });
              s.events.Add(rich ? "swngift" : "swnsip");
            }
            if (k.stT >= C.bow) { k.st = "gone"; k.stT = 0; s.events.Add("swngone"); }
            return;
          }
          if (k.stT >= C.gone) s.swn = null;
        }
        static void swnTurn(Game s, Swn k)
        {   // the arrow is hers: the frog's skin falls, the crowd reels back
          var C = CONFIG.swans; var h = s.hero;
          k.st = "turn"; k.stT = 0; k.has = false; s.swnDone++;
          h.iframes = Max(h.iframes, C.safe);
          forEnemiesNear(s, k.x, k.y, C.ring + 14, e => {
            double dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, d = Or(Hypot(dx, dy), 1), m = e.elite ? 0.5 : 1;
            if (!swnPrey(e) || e.boss || !swnIn(k.x, k.y, e.x, e.y + e.r * 0.6, C.ring)) return;
            e.kbx += dx / d * C.push * m; e.kby += dy / d * C.push * m; e.dazeT = Max(Or(e.dazeT, 0), C.stun * m);
          });
          addFx(s, new Fx { type = "swnskin", x = k.x, y = k.y, r = C.ring, seed = k.seed, t = 0, life = 0.9 });
          s.events.Add("swnturn");
        }
        static void swnPour(Game s, Swn k)
        {   // the left sleeve: a lake where the dry crowd is thickest
          var C = CONFIG.swans; var L = C.lake; var h = s.hero;
          double best = 0; Foe at = null;
          foreach (var e in s.enemies) {
            double fy = e.y + e.r * 0.6;
            if (!swnPrey(e) || Abs(e.x - k.x) > C.scan[0] || Abs(fy - k.y) > C.scan[1]) continue;
            bool wet = false; foreach (var o in s.swnLakes) if (swnIn(o.x, o.y, e.x, fy, L.r)) { wet = true; break; }
            if (wet) continue;
            double n = 0;
            forEnemiesNear(s, e.x, fy, L.r, o => { if (swnPrey(o) && swnIn(e.x, fy, o.x, o.y + o.r * 0.6, L.r)) n++; });
            if (n > best) { best = n; at = e; }
          }
          double x = at != null ? at.x : k.x + (h.x - k.x) * 0.5 - 30, y = at != null ? at.y + at.r * 0.6 : k.y + (h.y - k.y) * 0.5;
          if (s.swnLakes.Count >= L.most) { var o = s.swnLakes[0]; o.t = Max(o.t, L.pour + L.life - L.dry); }   // the oldest dries up
          s.swnL++;
          s.swnLakes.Add(new SwnLake { x = x, y = y, t = 0, seed = bogHash(s.bogSeed, 7700 + k.n, k.step), at = 0 });
          addFx(s, new Fx { type = "swnpour", x = k.x, y = k.y, x1 = x, y1 = y, seed = bogHash(s.bogSeed, 7700 + k.n, 50 + k.step), t = 0, life = 0.6 });
          s.events.Add("swnlake");
        }
        static void swnSoak(Game s, double dt)
        {   // the lakes lie, whoever walks in wades
          var L = CONFIG.swans.lake;
          foreach (var k in s.swnLakes) {
            k.t += dt;
            double R = L.r * swnFull(k);
            if (R < 6 || k.t < k.at) continue;
            k.at = k.t + L.tick;
            forEnemiesNear(s, k.x, k.y, R + 10, e => {
              var D = ENEMIES[e.type];
              if (!swnPrey(e) || e.boss || T(D.@float) || T(D.wobble) || T(D.dive) || T(D.ghost) || !swnIn(k.x, k.y, e.x, e.y + e.r * 0.6, R)) return;
              if (!(e.slowT > 0 && e.slowBy == "lake")) s.swnSoaked++;
              e.slowT = Max(Or(e.slowT, 0), L.slow); e.slowBy = "lake";
            });
          }
          double end = L.pour + L.life; bool dry = false;
          foreach (var k in s.swnLakes) if (k.t >= end) { dry = true; break; }
          if (dry) s.swnLakes = s.swnLakes.FindAll(k => k.t < end);
        }
        static void swnLoose(Game s, Swn k)
        {   // the right sleeve: a flock, the way the most foes stand (one in the water counts double)
          var C = CONFIG.swans; var F = C.flock; var h = s.hero; var L = new List<(double x, double y, double r, double n)>();
          forEnemiesNear(s, k.x, k.y, F.len, e => { if (swnPrey(e)) L.Add((e.x - k.x, e.y + e.r * 0.6 - k.y, e.r, swnWade(s, e.x, e.y + e.r * 0.6) ? 2 : 1)); });
          double best = 0, ba = Atan2(h.dirY, h.dirX);
          for (int i = 0; i < 24; i++) {
            double a = i / 24.0 * PI * 2, ux = Cos(a), uy = Sin(a);
            double n = 0;
            foreach (var e in L) { double q = e.x * ux + e.y * uy; if (q > 6 && q < F.len && Abs(e.x * uy - e.y * ux) < F.wide + e.r * 0.5) n += e.n; }
            if (n > best) { best = n; ba = a; }
          }
          s.swnR++;
          s.swnFlocks.Add(new SwnFlock { x = k.x, y = k.y, ux = Cos(ba), uy = Sin(ba), t = 0, n = k.n, hit = new List<double>() });
          s.events.Add("swnfly");
        }
        static void swnFly(Game s, double dt)
        {   // the swans on their way: each foe under them is struck once a flock
          var C = CONFIG.swans; var F = C.flock; var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var w in s.swnFlocks) {
            w.t += dt;
            double D = w.t * F.speed, x = w.x + w.ux * D, y = w.y + w.uy * D; var L = new List<Foe>();
            forEnemiesNear(s, x, y, F.wide + 14, e => { if (swnPrey(e) && !w.hit.Contains(e.id)) L.Add(e); });
            foreach (var e in L) {
              double dx = e.x - w.x, dy = e.y + e.r * 0.6 - w.y, q = dx * w.ux + dy * w.uy, c = dx * w.uy - dy * w.ux;
              if (e.dead || Abs(q - D) > 10 + e.r * 0.5 || Abs(c) > F.wide + e.r * 0.5) continue;
              bool wet = swnWade(s, e.x, e.y + e.r * 0.6); double m = (wet ? F.wet : 1) * F.dmg, sg = c > 0 ? 1 : -1;
              w.hit.Add(e.id); s.swnHits++; if (wet) s.swnWet++;
              if (s.swn != null && s.swn.n == w.n) { s.swn.hits++; s.swnBest = Max(s.swnBest, s.swn.hits); }
              if (w.hit.Count <= 12) addFx(s, new Fx { type = "swnhit", x = e.x, y = e.y, v = wet ? 1 : 0, seed = bogHash(e.id, 7800, w.n), t = 0, life = 0.45 });
              s.pureHit = true;
              damageEnemy(s, e, e.boss ? e.maxHp * F.boss : e.elite ? e.maxHp * m * F.elite : Max(F.min * enemyHpMul(s), e.maxHp * m), w.uy * sg, -w.ux * sg, e.boss ? 0 : F.kb);
              if (w.hit.Count == 1) s.events.Add(wet ? "swnhit1" : "swnhit0");
            }
            foreach (var z in s.hazards) {   // their wings beat down the shots in their way
              if (!flyingShot(z)) continue;
              double dx = z.x - w.x, dy = z.y + 6 - w.y;
              if (Abs(dx * w.ux + dy * w.uy - D) > 14 || Abs(dx * w.uy - dy * w.ux) > F.wide + 8) continue;
              z.dead = true; s.swnShots++;
              addFx(s, new Fx { type = "swnhit", x = z.x, y = z.y, v = 0, seed = bogHash(s.swnShots, 7801, w.n), t = 0, life = 0.45 });
              s.events.Add("swnhit0");
            }
          }
          s.dmgSrc = src; s.swnKills += s.kills - k0;
          bool far = false; foreach (var w in s.swnFlocks) if (w.t * F.speed >= F.len) { far = true; break; }
          if (far) s.swnFlocks = s.swnFlocks.FindAll(w => w.t * F.speed < F.len);
        }
    }
}
