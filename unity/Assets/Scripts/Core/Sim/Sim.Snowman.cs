// core.js: Снеговик (C297): smanK, smanStops, smanCatch, smanGrow, smanAim, smanStrike, smanRoll, smanSystem, smanWall, smanFly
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
        // Снеговик (maps with `snowman`): a ball of snow the hero rolls before him till it is big enough, then leaves: it stands up as
        // a snowman and pelts the foes, casters first. Placed by a hash of the run's seed
        public static double smanK(double[] pair, double q) => pair[0] + (pair[1] - pair[0]) * q;
        static bool smanSolid(Sman k) => k.st == "ball" || k.st == "up" || k.st == "man";
        internal static bool smanStops(Game s, Hazard z) { var k = s.sman; return smanSolid(k) && Hypot(z.x - k.x, z.y + CONFIG.bog.foot - k.y) < smanK(CONFIG.snowman.r, k.q) + z.r * 0.5; }
        internal static bool smanCatch(Game s, Hazard z)   // a yeti's ball runs into it: it sticks to the ball, on the snowman it breaks up
        {
          var C = CONFIG.snowman; var k = s.sman;
          if (!smanSolid(k) || Hypot(z.x - k.x, z.y + CONFIG.bog.foot - k.y) >= smanK(C.r, k.q) + z.r) return false;
          z.dead = true; s.smanYeti++;
          addFx(s, new Fx { type = "smanhit", x = k.x, y = k.y, r = smanK(C.r, k.q) + 6, seed = k.seed, t = 0, life = 0.5 });
          s.events.Add("smanstick");
          if (k.st == "ball") { k.idle = 0; smanGrow(s, k, C.yeti); }
          return true;
        }
        static void smanGrow(Game s, Sman k, double dq)
        {
          double a = Floor(k.q * 4);
          k.q = Min(1, k.q + dq);
          double b = Floor(k.q * 4);
          if (b > a) { addFx(s, new Fx { type = "smangrow", x = k.x, y = k.y, r = smanK(CONFIG.snowman.r, k.q), t = 0, life = 0.45 }); if (b < 4) s.events.Add("smangrow" + (int)b); }
        }
        static bool smanPrey(Foe e) => !(e.prop || e.dead || e.under || e.sleep || e.thrall != null || e.calm || e.riseT > 0);
        static Foe smanAim(Game s, Sman k)   // a caster with a spell in his hand, else any foe that shoots, else the one nearest the hero
        {
          var h = s.hero; Foe best = null; double bw = -1, bd = 0;
          double reach = smanK(CONFIG.snowman.reach, k.q);
          forEnemiesNear(s, k.x, k.y, reach, e => {
            if (!smanPrey(e) || Hypot(e.x - k.x, e.y - k.y) > reach) return;
            var R = ENEMIES[e.type].ranged; double w = R != null ? e.state == "cast" ? 2 : 1 : 0, d = Hypot(e.x - h.x, e.y - h.y);
            if (w > bw || w == bw && d < bd) { best = e; bw = w; bd = d; }
          });
          return best;
        }
        static bool smanStrike(Game s, Foe e, double dmg, double nx, double ny, double kb)
        {
          var C = CONFIG.snowman; var D = ENEMIES[e.type]; bool cast = e.state == "cast" && D.ranged != null && !T(D.ranged.arrow);
          damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : kb);
          if (cast && e.state != "cast") s.smanSpoilt++;
          if (e.dead) return !T(e.illusion);
          if (!e.boss) { e.slowT = Max(Or(e.slowT, 0), C.chill); e.slowBy = "ice"; }
          return false;
        }
        static void smanRoll(Game s, Sman k, double dt)   // the hero against the ball: walking he rolls it before him, it swings round to his way
        {
          var C = CONFIG.snowman; var h = s.hero; double foot = CONFIG.bog.foot, R = smanK(C.r, k.q) + h.r, dx = k.x - h.x, dy = k.y - h.y - foot, d = Hypot(dx, dy);
          k.push = false;
          if (!(h.hp > 0) || s.over || h.fly != null || inMortar(s) || d >= R + 1) return;
          bool dash = h.dashT > 0; double ux = dash ? h.dashX : h.dirX, uy = dash ? h.dashY : h.dirY; bool go = (dash || h.moving) && dx * ux + dy * uy > -0.3 * d;
          if (!go && d >= R) return;
          double a = d > 0.01 ? Atan2(dy, dx) : 0;
          if (go) {
            double da = Atan2(uy, ux) - a;
            if (da > PI) da -= PI * 2; else if (da < -PI) da += PI * 2;
            double st = C.steer * dt; a += Max(-st, Min(st, da));
          }
          double nx = h.x + Cos(a) * R, ny = h.y + foot + Sin(a) * R, mx = nx - k.x, my = ny - k.y, run = Hypot(mx, my);
          k.x = nx; k.y = ny;
          if (!go || run < 1e-6) return;
          k.push = true; k.idle = 0; k.ux = mx / run; k.uy = my / run; k.roll += run / smanK(C.r, k.q); k.run += run; s.smanRolled += run;
          if (k.run - k.mark >= 4) { k.mark = k.run; k.tr.Add(new SmanTrack { x = k.x, y = k.y, r = smanK(C.r, k.q), t = s.t }); if (k.tr.Count > 70) k.tr.RemoveAt(0); }
          if (s.t >= k.sndT) { k.sndT = s.t + 0.24; s.events.Add("smanroll"); }
          smanGrow(s, k, run / C.full * (bankAt(s, k.x, k.y) != null ? C.bank : 1) * (T(s.wind) ? C.gale : 1));
          double m = run / dt;   // walkers in its way are shoved aside
          if (m < 15) return;
          var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, k.x, k.y, R, e => {
            if (!smanPrey(e) || e.blink != null || s.t < Or(e.smanAt, 0)) return;
            var D = ENEMIES[e.type]; if (D.@float || D.ghost || D.wobble) return;
            double ex = e.x - k.x, ey = e.y + e.r * 0.5 - k.y, ed = Or(Hypot(ex, ey), 0.01);
            if (ed >= smanK(C.r, k.q) + e.r) return;
            e.smanAt = s.t + C.again; s.smanNudge++;
            double side = ex * k.uy - ey * k.ux >= 0 ? 1 : -1, px = k.uy * side * 0.8 + k.ux * 0.6, py = -k.ux * side * 0.8 + k.uy * 0.6;
            if (smanStrike(s, e, C.nudge, px, py, C.shove)) { k.kills++; s.smanKills++; }
            addFx(s, new Fx { type = "smanhit", x = e.x, y = e.y + e.r * 0.5, r = 7, seed = 0.3, t = 0, life = 0.35 });
            s.events.Add("smanbump");
          });
          s.dmgSrc = src;
        }
        internal static void smanSystem(Game s, double dt)
        {
          var C = CONFIG.snowman; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.smanBalls.Count > 0) smanFly(s, dt);
          if (s.sman == null && s.t >= s.smanT) {
            s.smanT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            var n = ++s.smanN; double u(double j) => bogHash(s.bogSeed, 5100 + n, j);
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.sman = new Sman { n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, t = 0, st = "ball", stT = 0, q = 0, roll = u(3) * 6, ux = 1, uy = 0, push = false, idle = 0, run = 0, mark = 0, sndT = 0, tr = new List<SmanTrack>(), face = 1, cd = 0, wind = 0, at = 0, hits = 0, kills = 0, drip = 0, seed = u(0) };
            s.events.Add("smanfound");
          }
          var k = s.sman;
          if (k == null) return;
          k.t += dt; k.stT += dt;
          while (k.tr.Count > 0 && s.t - k.tr[0].t > 5) k.tr.RemoveAt(0);
          if (k.st == "gone" || k.st == "lost") { if (k.stT >= C.fade) s.sman = null; return; }
          var v = s.spring; bool hot = v != null && springWarm(v) > 0 && springIn(v, k.x, k.y);   // Горячий источник: it melts
          if (hot && s.t >= k.drip) { k.drip = s.t + 0.3; addFx(s, new Fx { type = "puff", x = k.x, y = k.y - 6, r = 4, t = 0, life = 0.6 }); }
          if (k.st == "ball") {
            if (k.t < C.rise) return;
            k.idle += dt;
            smanRoll(s, k, dt);
            if (hot) k.q = Max(0, k.q - C.melt * dt);
            if (k.q >= 1 || k.q >= C.least && k.idle >= C.leave) {
              k.st = "up"; k.stT = 0; k.push = false; k.face = h.x < k.x ? -1 : 1; s.smanUp++; if (k.q >= 1) s.smanBig++;
              s.events.Add("smanup");
            } else if (k.idle >= C.life) { k.st = "lost"; k.stT = 0; s.smanLost++; s.events.Add("smanlost"); }
            return;
          }
          smanWall(s, k);
          if (k.st == "up") {
            if (k.stT < C.up) return;
            k.st = "man"; k.stT = 0; k.cd = 0.25;
            addFx(s, new Fx { type = "smanup", x = k.x, y = k.y, r = smanK(C.r, k.q), seed = k.seed, t = 0, life = 0.7 });
            s.events.Add("smanstand");
            return;
          }
          if (hot) k.stT += dt * (C.thaw - 1);
          if (k.wind > 0) {
            var e = s.enemies.Find(o => o.id == k.at && !o.dead);
            if (e != null) k.face = e.x < k.x ? -1 : 1;
            if ((k.wind -= dt) <= 0) {
              k.wind = 0; k.cd = smanK(C.gap, k.q) - C.windup;
              if (e != null) {
                s.smanThrows++;
                s.smanBalls.Add(new SmanBall { x0 = k.x + k.face * (6 + 7 * k.q), y0 = k.y, up = 9 + 13 * k.q, x = e.x, y = e.y + e.r * 0.5, at = e.id, q = k.q, n = k.n, t = 0 });
                s.events.Add("smanthrow");
              }
            }
          } else if (k.stT >= smanK(C.dur, k.q)) {
            s.smanBest = Max(s.smanBest, k.kills); k.st = "gone"; k.stT = 0;
            s.pickups.Add(new Pickup { kind = "coin", x = k.x, y = k.y - foot, v = Round(smanK(C.gold, k.q)) });
            s.events.Add("smanbye");
          } else if ((k.cd -= dt) <= 0) {
            var e = smanAim(s, k);
            if (e == null) k.cd = 0.2; else { k.at = e.id; k.wind = C.windup; k.face = e.x < k.x ? -1 : 1; }
          }
        }
        static void smanWall(Game s, Sman k)   // walkers go round him
        {
          double r = smanK(CONFIG.snowman.r, k.q);
          forEnemiesNear(s, k.x, k.y, r + 8, e => {
            if (e.dead || e.boss || e.prop || e.sleep || e.under || e.blink != null || e.riseT > 0) return;
            var D = ENEMIES[e.type]; if (D.@float || D.wobble || D.ghost || e.state == "sky") return;
            double ex = e.x - k.x, ey = e.y + e.r * 0.5 - k.y, ed = Or(Hypot(ex, ey), 0.01), rr = r + e.r * 0.7;
            if (ed < rr) { e.x = k.x + ex / ed * rr; e.y = k.y + ey / ed * rr - e.r * 0.5; }
          });
        }
        static void smanFly(Game s, double dt)   // his snowballs, each after its foe
        {
          var C = CONFIG.snowman; var src = s.dmgSrc;
          foreach (var b in s.smanBalls) {
            b.t += dt;
            var e = s.enemies.Find(o => o.id == b.at && !o.dead);
            if (e != null) { b.x = e.x; b.y = e.y + e.r * 0.5; }
            if (b.t < C.fly) continue;
            b.dead = true;
            double r = smanK(C.splash, b.q); var hit = new List<Foe>();
            forEnemiesNear(s, b.x, b.y, r + 10, o => { if (smanPrey(o) && Hypot(o.x - b.x, o.y + o.r * 0.5 - b.y) < r + o.r * 0.5) hit.Add(o); });
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            foreach (var o in hit) {
              if (o.dead) continue;
              double dx = o.x - b.x0, dy = o.y - b.y0, d = Or(Hypot(dx, dy), 1); var k = s.sman != null && s.sman.n == b.n ? s.sman : null;
              s.smanHits++; if (k != null) k.hits++;
              if (smanStrike(s, o, smanK(C.dmg, b.q), dx / d, dy / d, C.kb)) { s.smanKills++; if (k != null) k.kills++; }
            }
            s.dmgSrc = src;
            addFx(s, new Fx { type = "smanhit", x = b.x, y = b.y, r = r, seed = b.t + b.x * 0.01, t = 0, life = 0.4 });
            s.events.Add("smanhit");
          }
          s.smanBalls = s.smanBalls.FindAll(b => !b.dead);
        }
    }
}
