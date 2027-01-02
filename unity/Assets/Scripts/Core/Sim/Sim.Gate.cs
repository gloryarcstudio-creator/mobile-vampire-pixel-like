// core.js: Ворота заставы (C324): gateShut, gateDown, gatePush, gateFoe, gateWay, gateStops, gateFall, gateSlam, gateChase, gateSystem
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
        // Ворота заставы (maps with `gate`): `s.gate` {n, x, y (the middle of the gateway on the ground), st: 'up', 'stand', 'fall', stT, gs: what
        // the portcullis does ('open', 'arm' it shudders, 'drop', 'shut', 'lift'), gt, side: which side of the wall the hero is on (-1
        // above it), into: he is in the gateway, runs, got: foes crushed, jolt: seconds since it struck, prize: the chest off the tower, seed}
        internal static bool gateShut(Gate k) => k.gs == "shut" || (k.gs == "lift" && k.gt < CONFIG.gate.lift * 0.6);
        internal static bool gateDown(Gate k) => k.st == "fall" && k.stT > CONFIG.gate.fall * 0.6;   // a heap by now: it stops nobody
        // keeps `o` (its feet `foot` below its middle, `pad` across) out of the wall, by the shortest way; true if it leant on it
        static bool gatePush(Game s, Body o, double foot, double pad, double dt)
        {
          var k = s.gate; var C = CONFIG.gate;
          if (gateDown(k)) return false;
          double dx = o.x - k.x, dy = o.y + foot - k.y, ax = Abs(dx), py = C.deep + pad - Abs(dy), px = C.half + pad - ax;
          if (py <= 0 || px <= 0) return false;
          double pin = gateShut(k) ? 1e9 : ax - C.open + pad;   // how far it is into the gatepost
          if (pin <= 0) return false;   // in the gateway
          double m = k.st == "up" ? 130 * dt : 1e9;   // coming up, the wall nudges them aside
          if (pin < py && pin < px) o.x -= (dx < 0 ? -1 : 1) * Min(pin, m);
          else if (px < py) o.x += (dx < 0 ? -1 : 1) * Min(px, m);
          else o.y += (dy < 0 ? -1 : 1) * Min(py, m);
          return true;
        }
        static void gateFoe(Game s, Foe e, EnemyDef def, double dt)
        {
          var k = s.gate; var C = CONFIG.gate;
          if (e.boss) {   // no wall holds a guardian: it comes down where he walks into it
            if (k.st == "stand" && Abs(e.x - k.x) < C.half + e.r * 0.6 && Abs(e.y + e.r * 0.6 - k.y) < C.deep + e.r * 0.6) { s.gateBreach++; gateFall(s, k); s.events.Add("gatebreach"); }
            return;
          }
          if (!gatePush(s, e, e.r * 0.6, e.r * 0.6, dt)) return;
          if (T(def.rank) && e.state == "rankrun") castleJam(s, e, def.rank);   // a stone tower on its line runs into it
          else if (T(def.charge) && e.state == "dash") { e.state = "rest"; e.stateT = def.charge.rest; e.dazeT = Max(Or(e.dazeT, 0), C.daze); addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = 5, t = 0, life = 0.4 }); s.events.Add("gatebonk"); }   // a boar at the charge too
        }
        // a walker whose way to the hero lies through the wall: for the gateway, or round one of its ends, whichever is shorter
        static (double, double) gateWay(Game s, Foe e, double vx, double vy)
        {
          var k = s.gate; var C = CONFIG.gate; var h = s.hero; double dy = e.y + e.r * 0.6 - k.y, hy = h.y + CONFIG.bog.foot - k.y;
          if (dy * hy >= 0 || vy * dy >= 0 || Abs(dy) > C.steer || k.st == "fall") return (vx, vy);
          double dx = e.x - k.x, hx = h.x - k.x, cx = dx + (hx - dx) * dy / (dy - hy), w = C.open - e.r * 0.6; bool shut = gateShut(k);
          if (Abs(cx) > C.half + e.r || (!shut && Abs(cx) < w && Abs(dx) < w)) return (vx, vy);   // clear of it already
          double @out = C.half + e.r + 3, gx = Max(-w, Min(w, dx));
          double a = e.gateT > 0 && !shut ? 0 : Hypot(gx - dx, dy) + Hypot(hx - gx, hy) + (shut ? C.bars : 0), b = Hypot(-@out - dx, dy) + Hypot(hx + @out, hy), c = Hypot(@out - dx, dy) + Hypot(hx - @out, hy);
          double ux = (a <= b && a <= c ? gx : b < c ? -@out : @out) - dx, ul = Or(Hypot(ux, dy), 1), v = Hypot(vx, vy);
          return (ux / ul * v, -dy / ul * v);
        }
        static bool gateStops(Game s, Hazard z)
        {   // a foe's shot against the wall (or the bars)
          var k = s.gate; var C = CONFIG.gate; double fy = z.y + CONFIG.bog.foot, ax = Abs(z.x - k.x);
          if (k.st != "stand" || Abs(fy - k.y) > C.deep + 1 || ax > C.half || (!gateShut(k) && ax < C.open - z.r)) return false;
          z.dead = true; s.gateShots++;
          addFx(s, new Fx { type = "gatechip", x = z.x, y = z.y, a = Atan2(-z.vy, -z.vx), t = 0, life = 0.35 });
          if (inSight(s, z.x, z.y) && !(s.t - s.gateSndT < 0.12)) { s.gateSndT = s.t; s.events.Add("gatechip"); }
          return true;
        }
        static void gateFall(Game s, Gate k)
        {   // it begins to crumble
          if (k.runs == 0) s.gateLost++;
          k.st = "fall"; k.stT = 0;
        }
        static bool gatePrey(Foe e) { var D = ENEMIES[e.type]; return smanPrey(e) && !T(D.@float) && !T(D.ghost) && !T(D.wobble); }
        static void gateSlam(Game s, Gate k)
        {
          var C = CONFIG.gate; var src = s.dmgSrc; var near = new List<Foe>(); double n = 0;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, k.x, k.y, C.boom + 8, e => { if (!e.boss && gatePrey(e)) near.Add(e); });
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, d = Or(Hypot(dx, dy), 1), sy = dy < 0 ? -1 : 1;
            if (Abs(dx) < C.open + e.r * 0.3 && Abs(dy) < C.reach) {
              n++; s.gateCrushed++;
              damageEnemy(s, e, e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, 0, sy, C.kb);
              if (e.dead) { if (!T(e.illusion)) s.gateKills++; continue; }
            } else if (d > C.boom + e.r * 0.5) continue;
            e.dazeT = Max(Or(e.dazeT, 0), C.daze * (e.elite ? 0.5 : 1)); e.kby += sy * C.kb * 0.5;
          }
          s.dmgSrc = src;
          k.gs = "shut"; k.gt = 0; k.jolt = 0; k.got += n; s.gateSlams++; s.gateBest = Max(s.gateBest, n);
          addFx(s, new Fx { type = "gateslam", x = k.x, y = k.y, r = C.boom, n = n, t = 0, life = 0.7 });
          s.events.Add(n != 0 ? "gateslam" : "gateshut");
          if (k.got >= C.need && !k.rich) {   // the garrison's chest comes off the tower, on his side
            k.rich = true; s.gateRich++;
            k.prize = new GatePrize { x = k.x + (s.hero.x < k.x ? -1 : 1) * (C.open + 9), y = k.y + k.side * 20 - CONFIG.bog.foot, t = 0 };
            s.events.Add("gatechest");
          }
        }
        static void gateChase(Game s, Gate k)
        {   // the dead garrison climbs out of the ground in rows on the side he came from, and runs for the gateway
          var C = CONFIG.gate; double n = Min(C.most, Floor(C.squad + C.perMin * s.t / 60));
          for (int i = 0; i < n; i++) {
            var e = spawnEnemy(s, "skeleton", k.x + (i % C.abreast - (C.abreast - 1) / 2) * C.gap, k.y - k.side * (C.from + Floor(i / C.abreast) * C.gap) - 3);
            e.riseT = e.riseMax = C.climb; e.gateN = k.n; e.gateT = C.chase;
          }
        }
        static void gateSystem(Game s, double dt)
        {
          var C = CONFIG.gate; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.gate == null && s.t >= s.gateT) {
            s.gateT = s.t + C.every;
            if (s.finale && !s.endless) return;
            double n = ++s.gateN; double u(double j) => bogHash(s.bogSeed, 5800 + n, j); double d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            double more = 0;   // walkers below him over walkers above him
            foreach (var e in s.enemies) if (!e.dead && !e.prop && Abs(e.x - h.x) < 90 && Abs(e.y - h.y) < 120) more += e.y > h.y ? 1 : -1;
            bool runs = h.moving && Abs(h.dirY) > 0.4; double way = (runs ? h.dirY : Or(more, u(1) - 0.5)) < 0 ? -1 : 1;
            if (!runs && more != 0) way = -way;
            double x = h.x + (u(3) - 0.5) * 2 * C.side;
            if (s.watch != null && Abs(s.watch.x - x) < C.half + 14 && Abs(s.watch.y - (h.y + foot + way * d)) < 26) way = -way;   // not over the watch fire
            s.gate = new Gate { n = n, x = x, y = h.y + foot + way * d, st = "up", stT = 0, gs = "open", gt = 0, side = -way, into = false, runs = 0, got = 0, rich = false, jolt = 9, prize = null, seed = u(0) };
            s.events.Add("gateup");
          }
          var k = s.gate;
          if (k == null) return;
          k.stT += dt; k.gt += dt; k.jolt += dt;
          if (k.prize != null && (k.prize.t += dt) >= C.show) { s.pickups.Add(new Pickup { kind = "chest", x = k.prize.x, y = k.prize.y }); k.prize = null; }
          if (k.st == "up") { if (k.stT >= C.rise) { k.st = "stand"; k.stT = 0; s.events.Add("gatestand"); } return; }
          if (k.st == "fall") {
            if (k.stT >= C.fall * 0.5 && k.stT - dt < C.fall * 0.5) {   // the stones come down on whoever hugs the wall
              var src = s.dmgSrc; var near = new List<Foe>(); s.dmgSrc = null;
              forEnemiesNear(s, k.x, k.y, C.half + C.near + 8, e => { if (smanPrey(e) && !e.boss && Abs(e.x - k.x) < C.half + C.near * 0.5 && Abs(e.y + e.r * 0.6 - k.y) < C.near + e.r * 0.6) near.Add(e); });
              foreach (var e in near) if (!e.dead) {
                s.gateStones++; damageEnemy(s, e, C.stone * enemyHpMul(s) * (e.elite ? 0.6 : 1), 0, e.y < k.y ? -1 : 1, C.kb);
                if (!e.dead) e.dazeT = Max(Or(e.dazeT, 0), C.stun * (e.elite ? 0.5 : 1));
              }
              s.dmgSrc = src; s.events.Add("gatefall");
            }
            if (k.stT >= C.fall && k.prize == null) s.gate = null;
            return;
          }
          double dx = h.x - k.x, dy = h.y + foot - k.y, side = dy < 0 ? -1 : 1; bool away = Hypot(dx, dy) > C.far;
          if (away || (k.stT >= C.life && (k.gs == "open" || k.gs == "shut"))) { gateFall(s, k); if (!away) s.events.Add("gatecrumble"); return; }
          if (Abs(dy) < C.deep + 2 && Abs(dx) < C.open) k.into = true;   // the hero in the gateway
          else if (Abs(dy) >= C.clear || Abs(dx) > C.open + 6) {
            if (k.into && side != k.side && k.gs == "open") { k.gs = "arm"; k.gt = 0; k.runs++; s.gateRuns++; k.side = side; gateChase(s, k); s.events.Add("gatearm"); }   // through it: the garrison is after him, the old chain gives
            k.into = false; k.side = side;
          }
          if (k.gs == "arm") {
            double n = 0;
            forEnemiesNear(s, k.x, k.y, C.open + 10, e => { if (gatePrey(e) && Abs(e.x - k.x) < C.open && Abs(e.y + e.r * 0.6 - k.y) < C.reach) n++; });
            if ((n >= (k.gt < C.wait ? C.full * 2 : k.gt < C.late ? C.full : 1) || k.gt >= C.hold) && !k.into) { k.gs = "drop"; k.gt = 0; }
          } else if (k.gs == "drop") { if (k.gt >= C.drop) gateSlam(s, k); }
          else if (k.gs == "shut") { if (k.gt >= C.shut) { k.gs = "lift"; k.gt = 0; s.events.Add("gatelift"); } }
          else if (k.gs == "lift" && k.gt >= C.lift) { k.gs = "open"; k.gt = 0; }
        }
    }
}
