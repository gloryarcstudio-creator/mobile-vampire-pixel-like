// core.js lines 2246–2611: map events: the fairy ring, the watchtower, the millstone, the sail, the wisps, the funnel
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
        internal static void fairySystem(Game s, double dt)
        {
          var C = CONFIG.fairy; var h = s.hero;
          if (!T(s.fairy) && s.t >= s.fairyT) {
            s.fairyT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.fairyGrown; Func<double, double> u = j => bogHash(s.bogSeed, 900 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.fairy = new Fairy { x = h.x + Cos(a) * d, y = h.y + CONFIG.bog.foot + Sin(a) * d * 0.8, t = 0, charge = 0, lit = 0, seed = u(3), end = null, endT = 0 };
            s.events.Add("fairyup");
          }
          var f = s.fairy;
          if (!T(f)) return;
          f.t += dt;
          if (T(f.end)) { if ((f.endT += dt) >= C.wither) s.fairy = null; return; }
          if (f.t >= C.life) { f.end = "gone"; s.events.Add("fairygone"); return; }
          var qx = (h.x - f.x) / C.r; var qy = (h.y + CONFIG.bog.foot - f.y) / (C.r * C.flat);
          if (qx * qx + qy * qy >= 1) return;
          f.charge += dt;
          double lit = Min(C.n, Floor(f.charge / C.need * C.n));
          if (lit > f.lit) { f.lit = lit; s.events.Add("fairylit"); }   // one more mushroom lights up
          if (f.charge < C.need) return;
          f.end = "done"; s.fairyDone++;
          s.events.Add("fairydone");
          addFx(s, new Fx { type = "fairyburst", x = f.x, y = f.y, r = C.burst, seed = f.seed, t = 0, life = 0.9 });
          var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, f.x, f.y, C.burst, e => {
            if (e.boss || e.prop || e.sleep || e.dead) return;
            var dx = e.x - f.x; var dy = e.y - f.y; var d = Or(Hypot(dx, dy), 1);
            if (d < C.burst) damageEnemy(s, e, C.dmg, dx / d, dy / d, C.kb);
          });
          s.dmgSrc = src;
          var hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + C.heal);
          if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
          s.pickups.Add(new Pickup { kind = "chest", x = f.x, y = f.y - CONFIG.bog.foot });
        }

        // Сторожевой костёр (maps with `watch`): the outpost's old watch fire flares up near the hero, and the dead are drawn to it
        // (a lure like a rune's, see runeLures). Each foe at the fire tramples it; the hero by it is warmed. Kept burning `hold` s
        // it flares up: the foes round it are burnt and thrown back and a chest is left; trampled out it is gone. Placed by a hash
        // of the run's seed, not s.rng, so the dice of the rest of the run do not shift
        internal static void watchSystem(Game s, double dt)
        {
          var C = CONFIG.watch; var h = s.hero;
          if (!T(s.watch) && s.t >= s.watchT) {
            s.watchT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.watchN; Func<double, double> u = j => bogHash(s.bogSeed, 1700 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.watch = new Watch { x = h.x + Cos(a) * d, y = h.y + CONFIG.bog.foot + Sin(a) * d * 0.8, hp = C.hp, t = 0, n = 0, end = null, endT = 0, seed = u(3), hit = 0 };
            s.events.Add("watchup");
          }
          var f = s.watch;
          if (!T(f)) return;
          if (T(f.end)) { if ((f.endT += dt) >= C.fade) s.watch = null; return; }
          f.t += dt;
          double nAt = 0;   // the dead at the fire, stamping on it
          forEnemiesNear(s, f.x, f.y, C.r + C.touch + 20, e => {
            if (e.dead || e.prop || e.sleep || e.under || e.boss) return;
            if (Hypot(e.x - f.x, e.y + e.r * 0.5 - f.y) < C.r + e.r + C.touch) nAt++;
          });
          f.n = nAt;
          if (T(nAt)) { f.hp -= C.bite * nAt * dt; if ((f.hit -= dt) <= 0) { f.hit = 0.45; s.events.Add("watchbite"); } }
          if (f.hp <= 0) {   // trampled out
            f.hp = 0; f.end = "out"; s.watchLost++;
            addFx(s, new Fx { type = "watchout", x = f.x, y = f.y, seed = f.seed, t = 0, life = 1.2 });
            s.events.Add("watchout");
            return;
          }
          if (h.hp > 0 && h.hp < h.maxHp && Hypot(h.x - f.x, (h.y + CONFIG.bog.foot - f.y) / 0.8) < C.warm) {   // warmed by it
            double gain = Min(h.maxHp - h.hp, C.heal * dt);
            h.hp += gain; s.watchWarm += gain;
          }
          if (f.t < C.hold) return;
          f.end = "held"; s.watchHeld++;   // it held: the signal fire flares up
          s.events.Add("watchheld");
          addFx(s, new Fx { type = "watchflare", x = f.x, y = f.y, r = C.burst, seed = f.seed, t = 0, life = 1 });
          var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          var hit = new List<Foe>();
          forEnemiesNear(s, f.x, f.y, C.burst, e => { if (!e.prop && !e.sleep && !e.dead && !e.under && Hypot(e.x - f.x, e.y - f.y) < C.burst) hit.Add(e); });
          for (var (l_e, i_e) = (hit, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            var dx = e.x - f.x; var dy = e.y - f.y; var dd = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / dd, dy / dd, e.boss ? 0 : C.kb);
            s.watchBurnt++;
            if (e.dead) { if (!e.boss && !e.elite) s.watchKills++; }
            else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
          }
          s.dmgSrc = src;
          s.pickups.Add(new Pickup { kind = "chest", x = f.x + 10, y = f.y - CONFIG.bog.foot + 2 });
        }

        // Шлем латника (CONFIG.helm): a felled knight's helmet that rolls aside, the ember in it alive
        static bool helmFall(Game s, Foe e)
        {
          var C = CONFIG.helm;
          if (e.helmed || e.boss || e.elite || e.restless || e.swallowed || s.helms.Count >= C.max || (s.finale && !s.endless) || s.rng() >= C.chance) return false;
          double a = Atan2(e.y - s.hero.y, e.x - s.hero.x) + (s.rng() - 0.5) * 2, y = e.y + e.r * 0.6;   // more or less away from the hero
          s.helms.Add(new Helm { st = "lie", type = e.type, x = e.x, y = y, px = e.x, py = y, vx = Cos(a) * C.roll, vy = Sin(a) * C.roll * 0.7, t = 0, rot = 0, run = 0, n = 0, hits = new List<double>(), hp = e.maxHp, xp = e.xp, seed = (e.id * 13) % 97 });
          s.helmN++; s.events.Add("helmfall");
          return true;
        }
        // a walker a helmet can strike: nobody in the air or out of reach, nor one on the hero's side
        static bool helmTarget(Foe e) => !e.prop && trapWalker(e, ENEMIES[e.type]) && e.thrall == null && !e.calm;
        // off it goes along (ux, uy) at v, turned to the nearest walker close to that way; the knight stays down
        static void helmKick(Game s, Helm m, double ux, double uy, double v)
        {
          var C = CONFIG.helm;
          double bx = ux, by = uy, bd = C.aim;
          forEnemiesNear(s, m.x, m.y, C.aim, e => {
            if (!helmTarget(e)) return true;
            double dx = e.x - m.x, dy = e.y + e.r * 0.5 - m.y, d = Or(Hypot(dx, dy), 0.01);
            if (d < bd && (dx * ux + dy * uy) / d > C.cone) { bd = d; bx = dx / d; by = dy / d; }
            return true;
          });
          m.st = "fly"; m.t = 0; m.vx = bx * v; m.vy = by * v; m.n = 0; m.hits = new List<double>();
          dropGem(s, m.px, m.py, m.xp * C.xp);
          addFx(s, new Fx { type = "helmkick", x = m.x, y = m.y, dx = bx, dy = by, t = 0, life = 0.3 });
          s.helmKicks++; s.events.Add("helmkick");
        }
        internal static void helmSystem(Game s, double dt)
        {
          var C = CONFIG.helm; var h = s.hero; double hx = h.x, hy = h.y + CONFIG.bog.foot; var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          bool gone = false;
          for (int i = 0, n = s.helms.Count; i < n; i++) {   // (one felled by a helmet may add another)
            var m = s.helms[i];
            m.t += dt;
            double v = Hypot(m.vx, m.vy);
            if (v > 0) {
              m.x += m.vx * dt; m.y += m.vy * dt; m.run += v * dt; m.rot += v * dt / C.r * (m.vx < 0 ? -1 : 1);
              double f = Exp(-(m.st == "fly" ? C.drag : C.settle) * dt); m.vx *= f; m.vy *= f; v *= f;
              if (v < (m.st == "fly" ? C.min : 4)) { m.vx = m.vy = 0; v = 0; }
            }
            if (m.st == "lie") {
              double dx = m.x - hx, dy = m.y - hy, d = Hypot(dx, dy);
              if (d > C.far) { m.st = "gone"; gone = true; }
              else if (m.t > C.wait && h.moving && h.hp > 0 && !s.over && d < C.r + h.r) {   // the hero runs into it: mostly the way he runs, a little the way it lies
                double ux = h.dirX + (d > 0.01 ? dx / d : 0) * 0.5, uy = h.dirY + (d > 0.01 ? dy / d : 0) * 0.5, u = Or(Hypot(ux, uy), 1);
                helmKick(s, m, ux / u, uy / u, C.speed * (h.dashT > 0 ? C.dash : 1));
              } else if (m.t >= C.gather) {   // the plates have crept together: he stands again
                var e = spawnEnemy(s, m.type, m.x, m.y - ENEMIES[m.type].r * 0.6);
                e.hp = e.maxHp * C.back; e.xp = m.xp * C.xp; e.helmed = true; e.riseT = e.riseMax = C.rise;
                addFx(s, new Fx { type = "helmrise", x = m.x, y = m.y, t = 0, life = 0.7, seed = m.seed });
                s.helmRises++; s.events.Add("helmrise");
                m.st = "gone"; gone = true;
              }
            } else if (m.st == "fly") {
              if (v > 0) forEnemiesNear(s, m.x, m.y, C.wide + 10, e => {
                if (!(v > 0) || !helmTarget(e) || m.hits.Contains(e.id)) return true;
                double ex = e.x - m.x, ey = e.y + e.r * 0.5 - m.y;
                if (Hypot(ex, ey) >= C.wide + e.r * 0.8) return true;
                m.hits.Add(e.id); m.n++; s.helmHits++;
                double side = ex * m.vy - ey * m.vx >= 0 ? 1 : -1, nx = -m.vy / v * side * 0.6 + m.vx / v * 0.8, ny = m.vx / v * side * 0.6 + m.vy / v * 0.8;
                damageEnemy(s, e, m.hp * C.dmg, nx, ny, e.boss ? 0 : C.kb);
                if (e.dead) s.helmKills++;
                double k = e.boss ? C.stop : C.keep;
                m.vx *= k; m.vy *= k; v *= k;
                addFx(s, new Fx { type = "helmhit", x = (m.x + e.x) / 2, y = (m.y + e.y) / 2, t = 0, life = 0.22, n = m.n });
                s.events.Add("helmhit");
                return true;
              });
              if (v > 0) for (int j = 0; j < n; j++) {   // another helmet lying in the way goes on with it
                var o = s.helms[j];
                if (o == m || o.st != "lie" || o.t <= C.wait) continue;
                double dx = o.x - m.x, dy = o.y - m.y, d = Or(Hypot(dx, dy), 0.01);
                if (d >= C.r * 2.4) continue;
                double ux = m.vx / v + dx / d * 0.5, uy = m.vy / v + dy / d * 0.5, u = Or(Hypot(ux, uy), 1);
                helmKick(s, o, ux / u, uy / u, v * C.pass); s.helmChains++;
                m.vx *= 0.7; m.vy *= 0.7; v *= 0.7;
              }
              if (m.n > s.helmBest) s.helmBest = m.n;
              if (!(v > 0)) {
                m.st = "rest"; m.t = 0;
                if (m.n > 2) addFx(s, new Fx { type = "helmcount", x = m.x, y = m.y, n = m.n, t = 0, life = 1.1 });
              }
            } else if (m.t >= C.fade) { m.st = "gone"; gone = true; }
          }
          s.dmgSrc = src;
          if (gone) s.helms.RemoveAll(m => m.st == "gone");
        }

        // Жернов (maps with `mill`): an old millstone comes to rest on its edge near the hero. m.x, m.y is where it stands on the
        // ground (level with the hero's feet). The hero walking (or dashing) into it pushes it off; it rolls, slowing, and crushes
        // the walkers it runs into while it is fast. Placed by a hash of the run's seed (no s.rng)
        internal static void millSystem(Game s, double dt)
        {
          var C = CONFIG.mill; var h = s.hero; var foot = CONFIG.bog.foot;
          if (!T(s.mill) && s.t >= s.millT) {
            s.millT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.millN; Func<double, double> u = j => bogHash(s.bogSeed, 2100 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2; var d0 = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.mill = new Mill { x = h.x + Cos(a) * d0, y = h.y + foot + Sin(a) * d0 * 0.8, vx = 0, vy = 0, rot = 0, t = 0, hit = new List<double>(), pushes = 0, kills = 0, run = 0, dust = 0, seed = u(3) };
            addFx(s, new Fx { type = "millland", x = s.mill.x, y = s.mill.y, t = 0, life = 0.5 });
            s.events.Add("millup");
          }
          var m = s.mill;
          if (!T(m)) return;
          m.t += dt;
          var hx = h.x; var hy = h.y + foot;
          if (m.t >= C.life || Hypot(m.x - hx, m.y - hy) > C.far) {   // it cracks apart (or is left far behind)
            if (m.t >= C.life) { addFx(s, new Fx { type = "millbreak", x = m.x, y = m.y, seed = m.seed, t = 0, life = 0.9 }); s.events.Add("millbreak"); }
            s.millBest = Max(s.millBest, m.kills); s.mill = null;
            return;
          }
          // the hero against it: he stands at its edge; walking into it pushes it off, unless it is already running away from him
          var R = C.r + h.r; var dx = m.x - hx; var dy = m.y - hy; double d = Hypot(dx, dy);
          if (d < R && h.hp > 0 && !s.over) {
            var nx = d > 0.01 ? dx / d : 1; var ny = d > 0.01 ? dy / d : 0;
            h.x = m.x - nx * R; h.y = m.y - ny * R - foot;
            if (m.vx * nx + m.vy * ny < C.kick * 0.5) {
              var k = C.kick * (h.dashT > 0 ? C.dash : 1);
              m.vx = nx * k; m.vy = ny * k; m.hit = new List<double>(); m.pushes++; s.millPushes++;
              addFx(s, new Fx { type = "puff", x = m.x - nx * C.r, y = m.y, r = h.dashT > 0 ? 7 : 5, t = 0, life = 0.4 });
              s.events.Add(h.dashT > 0 ? "millkickbig" : "millkick");
            }
          }
          double v = Hypot(m.vx, m.vy);
          if (v > 0) {   // it rolls on, slowing; dust kicked up behind it
            m.x += m.vx * dt; m.y += m.vy * dt; m.run += v * dt;
            m.rot += v * dt / C.r * (m.vx < 0 ? -1 : 1);
            var f = Exp(-C.drag * dt); m.vx *= f; m.vy *= f;
            if ((m.dust += v * dt) > 9) { m.dust = 0; addFx(s, new Fx { type = "puff", x = m.x - m.vx / v * C.r * 0.8, y = m.y + 1, r = 2 + v / 60, t = 0, life = 0.4 }); }
            v = Hypot(m.vx, m.vy);
            if (v < C.min) { m.vx = m.vy = 0; v = 0; }
          }
          // walkers: crushed while it is fast; else they go round it. Bats and spirits fly over
          var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, m.x, m.y, C.r + 6, e => {
            if (e.dead || e.prop || e.sleep || e.under || T(e.blink) || e.riseT > 0) return;
            var D = ENEMIES[e.type];
            if (D.@float || D.wobble || D.ghost || e.state == "sky") return;
            var ex = e.x - m.x; var ey = e.y + e.r * 0.5 - m.y; var ed = Or(Hypot(ex, ey), 0.01); var rr = C.r + e.r * 0.8;
            if (ed >= rr) return;
            if (v >= C.crush && !m.hit.Contains(e.id)) {
              m.hit.Add(e.id);
              var side = ex * m.vy - ey * m.vx >= 0 ? 1 : -1; var nx = (-m.vy / v) * side * 0.8 + m.vx / v * 0.6; var ny = (m.vx / v) * side * 0.8 + m.vy / v * 0.6;
              damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, nx, ny, e.boss ? 0 : C.kb);
              var k = e.boss ? 0 : e.elite ? C.eslow : C.slow;
              m.vx *= k; m.vy *= k; v *= k;
              if (e.boss || e.elite) s.millHits++;
              if (e.dead && !T(e.illusion)) { m.kills++; s.millKills++; }
              addFx(s, new Fx { type = "millcrush", x = e.x, y = e.y + e.r * 0.5, t = 0, life = 0.35 });
              s.events.Add(e.boss || e.elite ? "millthud" : "millcrush");
              if (v < C.min) { m.vx = m.vy = 0; v = 0; }
            } else if (!e.dead) { e.x = m.x + ex / ed * rr; e.y = m.y + ey / ed * rr - e.r * 0.5; }   // round it, not through it
          });
          s.dmgSrc = src;
        }

        // Маятник (maps with `pendulum`): a great blade on a chain swings along a line across the hero's way. p.x, p.y: the
        // middle of its swing on the ground (level with the feet), p.ux, p.uy: the line's way. Hung at one end, it swings from
        // there: the blade at p + u·amp·cos θ, θ = 2π·(t − warn)/period; each pass (end to end) it cuts a foe or the hero once.
        // Placed by a hash of the run's seed (no s.rng)
        internal static void pendSystem(Game s, double dt)
        {
          var C = CONFIG.pendulum; var h = s.hero; var foot = CONFIG.bog.foot;
          if (!T(s.pend) && s.t >= s.pendT) {
            s.pendT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.pendN; Func<double, double> u = j => bogHash(s.bogSeed, 3700 + n * 7, j);
            var way = h.moving ? Atan2(h.dirY, h.dirX) : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            var a = way + PI / 2 + (u(3) - 0.5) * 2 * C.turn;
            s.pend = new Pendulum { x = h.x + Cos(way) * d, y = h.y + foot + Sin(way) * d, ux = Cos(a), uy = Sin(a), t = 0, pass = -1, hit = new List<double>(), heroPass = -1, cuts = 0, kills = 0, seed = u(4) };
            s.events.Add("pendup");
          }
          var p = s.pend;
          if (!T(p)) return;
          p.t += dt;
          if (p.t >= C.warn + C.life + C.rise || Hypot(p.x - h.x, p.y - h.y - foot) > C.far) {
            s.pendBest = Max(s.pendBest, p.kills); s.pend = null;
            return;
          }
          if (p.t < C.warn || p.t >= C.warn + C.life) return;   // coming down, or rising away: it does no harm
          double th = 2 * PI * (p.t - C.warn) / C.period; double pass = Floor(th / PI); double sn = -Sin(th);
          if (pass != p.pass) {   // at an end: a new pass, the whoosh as it sets off
            p.pass = pass; p.hit = new List<double>();
            if (Hypot(p.x - h.x, p.y - h.y - foot) < 150) s.events.Add("pendswing");
          }
          if (Abs(sn) < C.fast) return;   // slow near the ends: it only nudges
          double bx = p.x + p.ux * C.amp * Cos(th); double by = p.y + p.uy * C.amp * Cos(th); double mx = p.ux * Sign(sn); double my = p.uy * Sign(sn);
          var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, bx, by, C.r + 8, e => {
            if (e.dead || e.prop || e.sleep || e.under || T(e.blink) || e.riseT > 0 || p.hit.Contains(e.id)) return;
            if (Hypot(e.x - bx, e.y + e.r * 0.5 - by) >= C.r + e.r * 0.8) return;
            p.hit.Add(e.id); s.pendCuts++;
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, mx, my, e.boss ? 0 : C.kb);
            if (e.boss || e.elite) s.pendHits++;
            if (e.dead && !T(e.illusion)) { p.kills++; s.pendKills++; }
            addFx(s, new Fx { type = "pendcut", x = e.x, y = e.y, dx = mx, dy = my, t = 0, life = 0.3 });
            s.events.Add(e.boss || e.elite ? "pendthud" : "pendcut");
          });
          s.dmgSrc = src;
          if (p.heroPass != pass && h.hp > 0 && !s.over && h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - bx, h.y + foot - by) < C.r + h.r) {
            p.heroPass = pass;
            if (hurtHero(s, C.hurt, "pendulum", bx - mx * 20, by - foot - my * 20)) {
              s.pendHurt++;
              addFx(s, new Fx { type = "pendcut", x = h.x, y = h.y, dx = mx, dy = my, t = 0, life = 0.3 });
              s.events.Add("pendhurt");
            }
          }
        }

        // Обережная борозда (maps with `plough`): a ghost plough stands in the rye near the hero; taking its handles, he drags it
        // behind him and its share cuts a furrow. Where the share crosses its own furrow, the ring it closed flares and burns the
        // foes inside. Placed by a hash of the run's seed (no s.rng), so a run that never takes one plays out exactly as before
        internal static void ploughSystem(Game s, double dt)
        {
          var C = CONFIG.plough; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.plough == null && s.t >= s.ploughT) {
            s.ploughT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.ploughN; Func<double, double> u = j => bogHash(s.bogSeed, 3700 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.6 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.plough = new Plough { n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, a = u(3) < 0.5 ? 0 : PI, t = 0, held = false, ht = 0,
              pts = new List<FurrowPt>(), rings = 0, kills = 0, end = null, endT = 0, seed = u(4) };
            s.events.Add("ploughup");
          }
          var p = s.plough;
          if (p == null) return;
          if (p.end != null) { if ((p.endT += dt) >= C.fade) s.plough = null; return; }
          p.t += dt;
          if (!p.held) {
            if (h.hp > 0 && !s.over && h.fly == null && Hypot(h.x - p.x, (h.y + foot - p.y) / 0.8) < C.take) {   // he takes its handles
              p.held = true; p.ht = 0; s.ploughTaken++;
              p.pts.Add(new FurrowPt { x = p.x, y = p.y });
              addFx(s, new Fx { type = "puff", x = p.x, y = p.y, r = 6, t = 0, life = 0.45 });
              s.events.Add("ploughtake");
            } else if (p.t >= C.wait) { p.end = "gone"; s.ploughGone++; s.events.Add("ploughgone"); }
            return;
          }
          p.ht += dt;
          double fx = h.x, fy = h.y + foot, dx = fx - p.x, dy = fy - p.y, dd = Hypot(dx, dy);
          if (dd > C.back) { p.x = fx - dx / dd * C.back; p.y = fy - dy / dd * C.back; }   // dragged on its traces
          if (dd > 0.5) p.a = Atan2(dy, dx);
          ploughCut(s, p);
          if (p.ht >= C.dur || h.hp <= 0) {   // the plough falls to dust; the furrow fades
            p.end = "dust"; p.held = false;
            addFx(s, new Fx { type = "ploughdust", x = p.x, y = p.y, a = p.a, t = 0, life = 0.9 });
            s.events.Add("ploughend");
          }
        }
        // Долгая тень (maps with `longshade`): the sun sinks to the rim of the field and the hero's shadow stretches away east
        // over the rye; walkers that set foot on it are held fast. Its bearing comes from a hash of the run's seed (no s.rng)
        public static ShadeLn shadeLine(Game s)   // the shadow now: from the hero's feet, its unit bearing, length and widths (null while there is none)
        {
          var C = CONFIG.longshade; var v = s.lshade; var h = s.hero;
          if (v == null) return null;
          double k = Min(1, Min(v.t / C.grow, v.end ? Max(0, 1 - v.endT / C.fade) : 1)), a = v.a0 + v.dir * C.turn * v.t;
          double L = (C.len[0] + (C.len[1] - C.len[0]) * Min(1, v.t / C.dur)) * k;
          return new ShadeLn { x = h.x, y = h.y + CONFIG.bog.foot, ux = Cos(a), uy = Sin(a), L = L, k = k, w0 = C.w[0], w1 = C.w[1] };
        }
        public static bool onShade(ShadeLn S, double x, double y, double pad)   // feet at (x, y) on the shadow S (pad: half the walker's footing)
        {
          double vx = x - S.x, vy = y - S.y, along = vx * S.ux + vy * S.uy;
          if (along < 0 || along > S.L) return false;
          double half = (S.w0 + (S.w1 - S.w0) * along / Or(S.L, 1)) / 2 + pad;
          return Abs(vx * S.uy - vy * S.ux) < half;
        }
        // Скирда (maps with `rick`): a hay rick stands up out of the rye near the hero. Walkers wading through its hay are slowed;
        // the hero's blows (it lies in the grid beside the lanterns) or a burning foe wading in set it alight, and while it burns
        // it sets alight every foe round it and flings burning tufts at those further off. Placed by a hash of the run's seed
        internal static bool rickIn(Foe k, double x, double y, double pad)
        {
          var C = CONFIG.rick;
          return Hypot(x - k.x, (y - k.y) / C.squash) < C.r + pad;
        }
        internal static bool rickSlows(Game s, Foe e, EnemyDef def)
        {   // a walker wading through the loose hay of a rick not yet alight
          var k = s.rick;
          return !k.lit && !T(k.end) && k.t >= CONFIG.rick.rise && !e.boss && !T(def.@float) && !T(def.ghost) && !T(def.wobble) && rickIn(k, e.x, e.y + e.r * 0.6, e.r * 0.6);
        }
        internal static bool rickCatch(Game s, Foe o, Foe k)
        {   // a foe catches fire from the rick
          var C = CONFIG.rick;
          if (o.dead || o.prop || o.under || o.sleep || o.boss) return false;
          if (!(o.burnT > 0)) { o.burnT = 0; o.burnAcc = 0; o.burnDmg = 0; o.burnSrc = null; }
          o.burnT = Max(o.burnT, C.@catch); o.burnDmg = Max(o.burnDmg, C.fire * enemyHpMul(s));
          if (o.rickN != k.n) { o.rickN = k.n; k.@set++; s.rickSet++; }
          return true;
        }
        internal static void rickLight(Game s, Foe k, string how)
        {
          var C = CONFIG.rick;
          k.lit = true; k.litT = 0; k.tick = C.tick; k.emberT = C.ember * 0.5;
          s.rickLit++; if (how == "foe") s.rickByFoe++;
          addFx(s, new Fx { type = "ricklit", x = k.x, y = k.y, t = 0, life = 0.6 });
          s.events.Add("ricklit");
        }
        internal static void rickHit(Game s, Foe k)
        {   // a weapon's blow on the rick (damageEnemy): straw flies; the `hits`-th sets it alight
          var C = CONFIG.rick;
          if (k.lit || T(k.end) || k.t < C.rise || s.t - k.restAt < C.rest) return;
          k.restAt = s.t; k.hits++;
          addFx(s, new Fx { type = "rickhit", x = k.x, y = k.y, seed = (k.seed + k.hits * 0.29) % 1, t = 0, life = 0.4 });
          if (k.hits >= C.hits) rickLight(s, k, "hit"); else s.events.Add("rickhit");
        }
        internal static void rickSystem(Game s, double dt)
        {
          var C = CONFIG.rick; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.rick == null && s.t >= s.rickT) {
            s.rickT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.rickN; double u(double j) => bogHash(s.bogSeed, 4100 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.rick = new Foe { id = s.nextId++, prop = true, rick = true, n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, r = C.r, t = 0, hits = 0, restAt = -1e9,
              lit = false, litT = 0, tick = 0, emberT = 0, embers = new List<Ember>(), flung = 0, @set = 0, end = null, endT = 0, dead = false, hid = true, seed = u(3) };
            addFx(s, new Fx { type = "rickup", x = s.rick.x, y = s.rick.y, seed = s.rick.seed, t = 0, life = C.rise + 0.4 });
            s.events.Add("rickup");
          }
          var k = s.rick;
          if (k == null) return;
          k.t += dt; k.hid = k.t < C.rise * 0.5 || T(k.end);   // not in the grid till it stands half up
          foreach (var m in k.embers) m.t += dt;
          while (k.embers.Count > 0 && k.embers[0].t >= C.fly) {   // a burning tuft falls: all round where it lands catch fire
            var m = k.embers[0]; k.embers.RemoveAt(0);
            forEnemiesNear(s, m.tx, m.ty, C.land, o => { if (Hypot(o.x - m.tx, o.y - m.ty) < C.land + Or(o.r, 0)) rickCatch(s, o, k); });
            addFx(s, new Fx { type = "rickland", x = m.tx, y = m.ty, t = 0, life = 0.4 });
          }
          if (T(k.end)) { if ((k.endT += dt) >= C.fade && k.embers.Count == 0) s.rick = null; return; }
          if (!k.lit) {
            if (k.t >= C.life) { k.end = "gone"; k.dead = true; s.rickGone++; addFx(s, new Fx { type = "rickgone", x = k.x, y = k.y, seed = k.seed, t = 0, life = C.fade }); s.events.Add("rickgone"); return; }
            if (k.t < C.rise) return;
            var lit = false;   // a foe alight wading into the hay
            forEnemiesNear(s, k.x, k.y, C.r + 8, e => { if (!lit && !e.prop && !e.dead && e.burnT > 0 && rickIn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) lit = true; });
            if (lit) rickLight(s, k, "foe");
            return;
          }
          k.litT += dt;
          if (k.litT >= C.burn) {   // it falls in
            k.end = "out"; k.dead = true; s.rickBest = Max(s.rickBest, k.@set);
            addFx(s, new Fx { type = "rickout", x = k.x, y = k.y, seed = k.seed, t = 0, life = C.fade });
            s.events.Add("rickout");
            return;
          }
          if ((k.tick += dt) >= C.tick) {   // the flames take all round it
            k.tick -= C.tick;
            forEnemiesNear(s, k.x, k.y, C.R + 6, o => { if (!o.prop && rickIn(k, o.x, o.y + o.r * 0.6, C.R - C.r + o.r * 0.6)) rickCatch(s, o, k); });
          }
          if ((k.emberT -= dt) <= 0) {   // a burning tuft flies off to a foe further out, not yet alight
            k.emberT += C.ember;
            var far = new List<Foe>();
            forEnemiesNear(s, k.x, k.y, C.emberR, o => { if (!o.prop && !o.dead && !o.under && !o.sleep && !o.boss && !(o.burnT > 0) && !rickIn(k, o.x, o.y + o.r * 0.6, C.R - C.r + o.r * 0.6) && Hypot(o.x - k.x, o.y - k.y) < C.emberR) far.Add(o); });
            if (far.Count > 0) {
              var o = far[(int)Floor(bogHash(s.bogSeed, 4200 + k.n * 131 + k.flung, 0) * far.Count)];
              k.flung++; s.rickEmbers++;
              k.embers.Add(new Ember { x = k.x, y = k.y - 10, tx = o.x, ty = o.y, t = 0 });
            }
          }
        }
        // Драконье яйцо (maps with `drake`): an egg in a nest near the hero. He picks it up and warms it, the faster the more fires
        // burn about him; it hatches, and the little dragon flies with him a while, breathing blue fire where the crowd is thickest
        // and drinking up the burning ground. Placed by a hash of the run's seed (no s.rng), so a run that never picks one up plays
        // out as before
        // the open pools of lava within `r` of a spot, as [x, y] (none but on Пепельная пустошь). They lie where the renderer lays its
        // ground patches: at most one to a cell of 120 px, by the same hash (its `hash(x, y)` is bogHash with 0 for the third key);
        // those with q under 0.3 are crusted over
        internal static List<double[]> lavaPools(Game s, double x, double y, double r)
        {
          var pools = new List<double[]>(); double C = 120 / CONFIG.pixelsPerUnit;
          if (MAPS[s.mapId].look.patch != "lavaPool") return pools;
          for (double cx = Floor((x - r) / C); cx <= Floor((x + r) / C); cx++) for (double cy = Floor((y - r) / C); cy <= Floor((y + r) / C); cy++) {
            double q = bogHash(cx * 3 + 1, cy * 5 + 2, 0);
            if (q < 0.3 || q >= 0.55) continue;
            double px = (cx + bogHash(cx, cy + 7, 0)) * C, py = (cy + bogHash(cx + 3, cy, 0)) * C;
            if (Hypot(px - x, (py - y) / CONFIG.drake.squash) < r) pools.Add(new[] { px, py });
          }
          return pools;
        }
        internal static double drakeFires(Game s)
        {   // how many fires are near enough to warm the egg
          var C = CONFIG.drake; var h = s.hero; double fy = h.y + CONFIG.bog.foot;
          double n = lavaPools(s, h.x, fy, C.pool + C.near).Count;
          foreach (var z in s.hazards) if (z.kind == "ember" && !z.dead && Hypot(z.x - h.x, z.y - h.y) < z.r + C.near) n++;
          if (s.rift != null && s.rift.open && riftDist(s.rift.pts, h.x, fy) < CONFIG.rift.w + C.near) n++;
          foreach (var v in s.geysers) { var P = geyserPhase(v); if (P != null && P.blow && Hypot(v.x - h.x, v.y - fy) < CONFIG.geyser.r + C.near) n++; }
          if (s.anv != null && s.anv.st != "gone" && Hypot(s.anv.x - h.x, s.anv.y - fy) < CONFIG.anvil.body + C.near) n++;   // white-hot iron warms it too
          return n;
        }
        internal static double drakeShell(Game s, double dmg)
        {   // fire that burns the hero while he holds the egg: half of the heat goes into the shell
          var k = s.drake;
          if (k == null || k.st != "held") return dmg;
          k.heat += CONFIG.drake.gulp; s.drakeGulps++;
          return dmg * CONFIG.drake.cool;
        }
        static bool drakeIn(Drake k, double a, Foe e)
        {   // does the breath, blown toward `a`, reach this foe?
          var C = CONFIG.drake; double r = e.r * 0.6, dx = e.x - k.x, dy = e.y + r - k.y, on = dx * Cos(a) + dy * Sin(a);
          return on > -6 && on < C.len + r && Abs(dy * Cos(a) - dx * Sin(a)) < 5 + Max(0, on) * C.flare + r;
        }
        static bool drakePrey(Foe e) => !(e.prop || e.dead || e.under || e.sleep || e.thrall != null || e.calm);
        static double drakeAim(Game s, Drake k)
        {   // the way where the breath reaches most foes (an elite counts for three, a guardian for six); NaN: nobody
          var C = CONFIG.drake; var near = new List<Foe>();
          forEnemiesNear(s, k.x, k.y, C.len + 14, e => { if (drakePrey(e)) near.Add(e); });
          double best = 0, at = double.NaN;
          if (near.Count > 0) for (int i = 0; i < 16; i++) {
            double a = i * PI / 8;
            double n = 0;
            foreach (var e in near) if (drakeIn(k, a, e)) n += e.boss ? 6 : T(e.elite) ? 3 : 1;
            if (n > best) { best = n; at = a; }
          }
          return at;
        }
        static void drakeBurn(Game s, Drake k, double dmg, Func<Foe, bool> pick, double kb)
        {   // the hatching burst or a lick of its breath: every foe `pick` takes in is struck
          var C = CONFIG.drake; var src = s.dmgSrc; s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, k.x, k.y, C.len + 14, e => {
            if (!drakePrey(e) || !pick(e)) return;
            double dx = e.x - k.x, dy = e.y - k.y, d = Or(Hypot(dx, dy), 1), hit = dmg * enemyHpMul(s) * (e.boss ? C.boss : T(e.elite) ? C.elite : 1);
            if (e.drakeN != k.n) { e.drakeN = k.n; k.hits++; s.drakeHits++; }
            damageEnemy(s, e, hit, dx / d, dy / d, e.boss ? 0 : kb);
            if (e.dead) { if (!T(e.illusion)) { k.kills++; s.drakeKills++; } }
            else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = hit * 0.5; e.burnSrc = null; e.burnAcc = 0; }
          });
          s.softHit = false; s.dmgSrc = src;
        }
        internal static void drakeSystem(Game s, double dt)
        {
          var C = CONFIG.drake; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.drake == null) {
            s.drakeT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            var n = ++s.drakeN; double u(double j) => bogHash(s.bogSeed, 4900 + n, j);
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.drake = new Drake { n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, t = 0, st = "egg", stT = 0, heat = 0, fires = 0, part = 0, face = 1, aim = 0, a = 0, blow = 0, cd = 0, tick = 0, sip = 0, hits = 0, kills = 0, seed = u(0) };
            s.events.Add("drakeup");
          }
          var k = s.drake;
          k.t += dt; k.stT += dt;
          if (k.st == "gone" || k.st == "lost") { if (k.stT >= C.fade) s.drake = null; return; }
          if (k.st == "egg") {
            if (k.t >= C.rise && h.hp > 0 && !s.over && h.fly == null && Hypot(h.x - k.x, (h.y + foot - k.y) / C.squash) < C.take) { k.st = "held"; k.stT = 0; s.drakeTaken++; s.events.Add("draketake"); }
            else if (k.t >= C.life) { k.st = "lost"; k.stT = 0; s.drakeLost++; s.events.Add("drakecold"); }
            return;
          }
          if (k.st == "held") {
            k.fires = Min(C.most, drakeFires(s));
            if (k.fires > 0) s.drakeWarm += dt;
            k.heat += (C.@base + C.warm * k.fires) * dt;
            double part = Min(3, Floor(k.heat / C.need * 4));
            if (k.heat >= C.need) {   // it leaps out of his hands
              k.st = "hatch"; k.stT = 0; k.part = 3; k.face = Or(h.facing, 1); k.x = h.x + k.face * C.side; k.y = h.y + foot; s.events.Add("drakewake");
            } else if (part > k.part) { k.part = part; s.events.Add("drakecrack"); addFx(s, new Fx { type = "drakechip", x = h.x, y = h.y, seed = (k.seed + part * 0.31) % 1, t = 0, life = 0.5 }); }
            return;
          }
          if (k.st == "hatch") {
            if (k.stT < C.hatch) return;
            k.st = "fly"; k.stT = 0; k.cd = 1.1; k.sip = 0.8; s.drakeHatched++;
            drakeBurn(s, k, C.burstDmg, e => Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) < C.burst + e.r * 0.6, C.kb);
            addFx(s, new Fx { type = "drakehatch", x = k.x, y = k.y, r = C.burst, seed = k.seed, t = 0, life = 0.9 });
            s.events.Add("drakehatch");
            return;
          }
          // it flies behind his shoulder, and before him on the side where it breathes
          bool on = k.blow > 0; double tx = on ? h.x + Cos(k.aim) * C.side : h.x - Or(h.facing, 1) * C.side, ty = h.y + foot + (on ? Sin(k.aim) * C.side * C.squash : 0), g = Min(1, 6 * dt);
          k.x += (tx - k.x) * g; k.y += (ty - k.y) * g;
          if (!on) k.face = Or(h.facing, 1);
          if ((k.sip -= dt) <= 0) {   // burning ground near him: it drinks up the fire
            Hazard at = null; double bd = C.sip;
            foreach (var z in s.hazards) if (z.kind == "ember" && !z.dead) { double d = Hypot(z.x - h.x, z.y - h.y) - z.r; if (d < bd) { bd = d; at = z; } }
            if (at != null) {
              at.dead = true; k.sip = C.sipGap; k.cd -= C.quick; s.drakeSips++;
              addFx(s, new Fx { type = "drakesip", x = at.x, y = at.y, seed = (at.x * 0.37 + at.y * 0.61) % 1, t = 0, life = 0.45 });
              s.events.Add("drakesip");
            }
          }
          if (on) {
            k.a = k.aim + Sin((1 - k.blow / C.blow) * PI * 2) * C.sway;
            if ((k.tick -= dt) <= 0) { k.tick += C.tick; drakeBurn(s, k, C.dmg, e => drakeIn(k, k.a, e), 30); }
            if ((k.blow -= dt) <= 0) { k.blow = 0; k.cd = C.gap; }
          } else if (k.stT >= C.dur) {
            s.drakeBest = Max(s.drakeBest, k.kills); k.st = "gone"; k.stT = 0;
            s.pickups.Add(new Pickup { kind = "coin", x = k.x, y = k.y - foot, v = C.gold });
            s.events.Add("drakebye");
          } else if ((k.cd -= dt) <= 0) {
            double a = drakeAim(s, k);
            if (double.IsNaN(a)) k.cd = 0.3;
            else { k.aim = k.a = a; k.blow = C.blow; k.tick = 0.1; k.face = Cos(a) < -0.01 ? -1 : 1; s.drakeBlows++; s.events.Add("drakefire"); }
          }
        }
        // Самовар (maps with `samovar`): the mowers' samovar stands in the rye near the hero, pine cones spilled round it. A cone he
        // runs over flies into its pipe; all of them in, it boils and jets of steam go round it, scalding the foes they pass; then
        // he may drink its tea. Placed by a hash of the run's seed (no s.rng), so a run that never goes near one plays out as before
        static bool samJet(Samovar k, double x, double y, double pad)
        {   // is this spot in a jet of steam? (in the plane of the ground, `squash` as deep as wide)
          var C = CONFIG.samovar; double dx = x - k.x, dy = (y - k.y) / C.squash;
          for (int i = 0; i < C.jets; i++) {
            double a = k.a + i * PI * 2 / C.jets, on = dx * Cos(a) + dy * Sin(a), off = Abs(dy * Cos(a) - dx * Sin(a));
            if (on > 0 && on < C.len + pad && off < C.w * (0.35 + 0.65 * Min(1, on / C.len)) + pad) return true;
          }
          return false;
        }
        static void samSet(Game s, Samovar k, string st, string ev) { k.st = st; k.stT = 0; s.events.Add(ev); }
        internal static void samovarSystem(Game s, double dt)
        {
          var C = CONFIG.samovar; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.samovar == null && s.t >= s.samT) {
            s.samT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            var n = ++s.samN; double u(double j) => bogHash(s.bogSeed, 4700 + n, j);
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8;
            var cones = new List<SamCone>();
            for (int i = 0; i < C.cones; i++) {
              double b = (i + 0.6 * u(10 + i)) / C.cones * PI * 2 + u(3) * 6, r = C.ring[0] + u(20 + i) * (C.ring[1] - C.ring[0]);
              cones.Add(new SamCone { x = x + Cos(b) * r, y = y + Sin(b) * r * C.squash, ft = -1, hx = 0, hy = 0 });   // `ft`: s in the air, −1 while it lies; from where the hero threw it
            }
            s.samovar = new Samovar { n = n, x = x, y = y, t = 0, st = "cold", stT = 0, cones = cones, fed = 0, a = u(4) * PI * 2, tick = 0, hits = 0, kills = 0, seed = u(0) };
            s.events.Add("samup");
          }
          var k = s.samovar;
          if (k == null) return;
          k.t += dt; k.stT += dt;
          if (k.st == "gone") { if (k.stT >= C.fade) s.samovar = null; return; }
          if (k.st == "cold") {
            foreach (var c in k.cones) {
              if (c.ft < 0) {
                if (k.t < C.rise || h.hp <= 0 || s.over || h.fly != null || Hypot(h.x - c.x, (h.y + foot - c.y) / C.squash) >= C.take) continue;
                c.ft = 0; c.hx = h.x; c.hy = h.y; s.samCones++; s.events.Add("samcone");   // he scoops it up and throws it
              } else if (c.ft < C.fly && (c.ft += dt) >= C.fly) {   // into the pipe
                k.fed++;
                addFx(s, new Fx { type = "samfuel", x = k.x, y = k.y, seed = (k.seed + k.fed * 0.31) % 1, t = 0, life = 0.6 });
                s.events.Add("samfuel");
              }
            }
            if (k.fed >= C.cones) samSet(s, k, "whistle", "samwhistle");
            else if (k.t >= C.life && !k.cones.Exists(c => c.ft >= 0 && c.ft < C.fly)) { s.samCold++; samSet(s, k, "gone", "samcold"); }
            return;
          }
          if (k.st == "whistle") { if (k.stT >= C.whistle) { k.tick = 0; s.samBoils++; samSet(s, k, "boil", "samboil"); } return; }
          if (k.st == "boil") {
            k.a += C.spin * dt;
            foreach (var z in s.hazards) if (flyingShot(z) && samJet(k, z.x, z.y + foot, Or(z.r, 0))) {   // a shot that flies into the steam
              z.dead = true; s.samShots++; s.events.Add("blowoff"); addFx(s, new Fx { type = "blown", x = z.x, y = z.y, vx = z.x - k.x, vy = z.y + foot - k.y, t = 0, life = 0.3 });
            }
            if ((k.tick -= dt) <= 0) {
              k.tick += C.tick;
              var src = s.dmgSrc; double dmg = C.dmg * enemyHpMul(s); s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
              forEnemiesNear(s, k.x, k.y, C.len + 12, e => {
                if (e.prop || e.dead || e.under || e.sleep || e.thrall != null || e.calm || !samJet(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) return;
                double dx = e.x - k.x, dy = e.y - k.y, d = Or(Hypot(dx, dy), 1);
                if (e.steamN != k.n) { e.steamN = k.n; k.hits++; s.samHits++; }
                damageEnemy(s, e, dmg * (e.boss ? C.boss : T(e.elite) ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
                if (e.dead && !T(e.illusion)) { k.kills++; s.samKills++; }
              });
              s.softHit = false; s.dmgSrc = src;
            }
            if (k.stT >= C.boil) { s.samBest = Max(s.samBest, k.kills); samSet(s, k, "tea", "samtea"); }
            return;
          }
          if (h.hp > 0 && !s.over && h.fly == null && Hypot(h.x - k.x, (h.y + foot - k.y) / C.squash) < C.cup) {   // he drinks
            double hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + C.heal); s.briskT = C.brisk; s.samTeas++;
            if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
            addFx(s, new Fx { type = "samcup", x = h.x, y = h.y, t = 0, life = 0.9 });
            samSet(s, k, "gone", "samcup");
          } else if (k.stT >= C.tea) samSet(s, k, "gone", "samcool");
        }
        // Росянка (maps with `sundew`): a giant sundew unfolds near the hero and every beat snaps at whoever is nearest to it, foe
        // or hero. Fed in time it blooms and gives the hero twice what it ate; not fed it withers. Placed by a hash of the run's seed
        static double dewDist(Sundew k, double x, double y) => Hypot(x - k.x, (y - k.y) / CONFIG.sundew.squash);
        static bool dewable(Foe e) => !e.prop && !e.boss && !T(ENEMIES[e.type].ghost) && (e.elite ? !e.dead && !e.sleep && !T(e.under) && !T(e.illusion) && !(e.riseT > 0) && !T(e.blink) && e.bub == null : edible(e));
        static Foe dewPrey(Game s, Sundew k, out bool me)
        {   // whom it leans to: the nearest within reach, a foe or the hero (`me`; never while he is in the air on a geyser's steam)
          var C = CONFIG.sundew; var h = s.hero;
          Foe best = null; double bd = C.reach;
          forEnemiesNear(s, k.x, k.y, C.reach, e => {
            if (!dewable(e)) return;
            double d = dewDist(k, e.x, e.y + e.r * 0.6);
            if (d < bd) { bd = d; best = e; }
          });
          me = !T(h.fly) && dewDist(k, h.x, h.y + CONFIG.bog.foot) < bd;
          return me ? null : best;
        }
        // it gives back what it ate: in bloom it comes flying to the hero, `spill` × its worth, and he mends; withering it drops it
        static void dewSpill(Game s, Sundew k)
        {
          var C = CONFIG.sundew; var h = s.hero; bool up = k.end == "bloom"; double n = up ? C.gems : Min(6, k.ate), v = k.xp * (up ? C.spill : 1) / Max(1, n);
          if (v > 0) for (int i = 0; i < n; i++) {
            double a = i / n * PI * 2 + k.seed * 6, r = up ? 12 + (i % 3) * 5 : 7 + (i % 2) * 4; var g = dropGem(s, k.x + Cos(a) * r, k.y + Sin(a) * r * C.squash, v);
            if (up) { g.mag = true; g.age = -0.15 - (i % 4) * 0.08; }   // out first, then home to him
          }
          if (v > 0) s.dewXp += v * n;
          if (up) {
            var hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + C.heal); s.dewBlooms++;
            if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
          } else s.dewWithers++;
          s.events.Add(up ? "dewbloom" : "dewgone");
        }
        internal static void sundewSystem(Game s, double dt)
        {
          var C = CONFIG.sundew; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.sundew == null && s.t >= s.sundewT) {
            s.sundewT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            var n = ++s.dewN; double u(double j) => bogHash(s.bogSeed, 4500 + n, j);
            double x = 0, y = 0;
            for (int j = 0; j < 8; j++) {   // on firm ground
              double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(j * 2 + 1) - 0.5) * (1.4 + j * 0.6) : u(j * 2 + 1) * PI * 2, d = C.dist[0] + u(j * 2 + 2) * (C.dist[1] - C.dist[0]);
              x = h.x + Cos(a) * d; y = h.y + foot + Sin(a) * d * 0.9;
              if (!T(bogAt(s, x, y)) && !T(bogAt(s, x - 12, y)) && !T(bogAt(s, x + 12, y))) break;
            }
            s.sundew = new Sundew { n = n, x = x, y = y, t = 0, cd = C.gap, ate = 0, xp = 0, onHero = 0, prey = 0, snapAt = -1e9, tx = 0, ty = 0, endT = 0, seed = u(0) };
            s.events.Add("dewup");
          }
          var k = s.sundew;
          if (k == null) return;
          k.t += dt;
          if (T(k.end)) {
            var was = k.endT; k.endT += dt;
            if (k.end == "bloom" && was < C.swell && k.endT >= C.swell) dewSpill(s, k);   // the flower opens
            if (k.endT >= (k.end == "bloom" ? C.bloom : C.wither)) s.sundew = null;
            return;
          }
          if (k.t < C.rise) return;
          if (k.t >= C.life) { k.end = "wither"; k.prey = 0; dewSpill(s, k); return; }
          k.cd -= dt;
          if (k.cd >= C.wind) { k.prey = 0; k.onHero = 0; return; }
          var prey = dewPrey(s, k, out bool me);
          k.prey = me ? -1 : prey != null ? prey.id : 0;   // whom it leans to: −1 the hero, else the foe's id
          k.onHero = me ? k.onHero + dt : 0;
          if (!me && prey == null) { k.cd = Max(k.cd, C.look); return; }
          if (k.cd > 0 || (me && (k.onHero < C.wind || h.iframes > 0 || h.dashT > 0))) return;
          k.cd = C.gap; k.snapAt = s.t; k.onHero = 0;
          k.tx = me ? h.x : prey.x; k.ty = me ? h.y : prey.y; k.meal = null;
          if (me) { if (hurtHero(s, C.hurt, "sundew", k.x, k.y)) s.dewHits++; s.events.Add("dewbite"); return; }
          if (prey.elite) {   // a mouthful of an elite
            s.dewBites++; k.xp += prey.xp * C.bite;
            var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
            damageEnemy(s, prey, prey.maxHp * C.bite, 0, 0, 0);
            s.dmgSrc = src;
          } else {   // gone whole: it counts as felled, its crystals stay in the flower
            prey.dead = true; k.meal = T(prey.spr) ? prey.spr : ENEMIES[prey.type].sprite; k.flip = h.x < prey.x;
            k.xp += prey.xp; s.kills++; s.killsBy[prey.type] = Or(s.killsBy[prey.type], 0) + 1; s.dewEaten++;
          }
          k.ate++;
          s.events.Add("dewsnap");
          if (k.ate >= C.need) { k.end = "bloom"; k.prey = 0; s.events.Add("dewfed"); }
        }
        // Сухостой (maps with `deadwood`): a dead tree comes out of the mist near the hero. The hero's blows (it lies in the grid
        // beside the lanterns) fell it: it creaks, then comes down on all under its trunk, and the trunk lies there as a row of
        // logs (s.mounds with `trunk`) walkers must go round. Placed by a hash of the run's seed
        internal static void dwDir(Game s, Foe k, double nx, double ny)
        {   // the way it falls: of the sixteen ways round, the one with the most foes under the trunk, never one that would come down
            // on the hero where he stands; on a tie the nearest to away from the blow (or from the hero)
          var h = s.hero; var C = CONFIG.deadwood; var step = PI / 8;
          var a0 = Round((Hypot(nx, ny) > 0.1 ? Atan2(ny, nx) : Atan2(k.y - h.y - CONFIG.bog.foot, k.x - h.x)) / step) * step;
          double best = -1, ba = a0;
          for (int i = 0; i < 16; i++) {
            var a = a0 + (i % 2 != 0 ? -1 : 1) * Ceil(i / 2.0) * step;   // 0, −1, +1, −2, +2 … sixteenths from away
            k.ux = Cos(a); k.uy = Sin(a);
            if (dwOn(k, h.x, h.y + CONFIG.bog.foot, h.r + 4)) continue;
            double n = 0;
            forEnemiesNear(s, k.x + k.ux * C.len / 2, k.y + k.uy * C.len / 2, C.len / 2 + C.wide, e => { if (!e.prop && !e.dead && !e.under && dwOn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) n++; });
            if (n > best) { best = n; ba = a; }
          }
          k.ux = Cos(ba); k.uy = Sin(ba);
        }
        internal static bool dwOn(Foe k, double x, double y, double pad)
        {   // whether a point lies under the fallen trunk (within `wide` + pad of it, from its foot to its crown)
          var C = CONFIG.deadwood; double dx = x - k.x, dy = y - k.y, t = dx * k.ux + dy * k.uy;
          return t >= 0 && t <= C.len && Abs(dx * k.uy - dy * k.ux) < C.wide + pad;
        }
        internal static void dwHit(Game s, Foe k, double nx, double ny)
        {   // a weapon's blow on the tree (damageEnemy): chips fly; the `hits`-th fells it
          var C = CONFIG.deadwood;
          if (k.st != "stand" || k.t < C.rise || s.t - k.restAt < C.rest) return;
          k.restAt = s.t; k.hits++; s.dwHits++;
          addFx(s, new Fx { type = "dwhit", x = k.x, y = k.y, seed = (k.seed + k.hits * 0.29) % 1, t = 0, life = 0.4 });
          if (k.hits < C.hits) { s.events.Add("dwhit"); return; }
          dwDir(s, k, nx, ny);
          k.st = "creak"; k.stT = 0; k.hid = true; s.dwFelled++;
          s.events.Add("dwcreak");
        }
        internal static void dwFall(Game s, Foe k)
        {   // the trunk comes down: foes under it are struck and thrown aside, the hero under it hurt; it lies as logs
          var C = CONFIG.deadwood; var h = s.hero; var mul = enemyHpMul(s); var src = s.dmgSrc;
          s.dmgSrc = null;
          forEnemiesNear(s, k.x + k.ux * C.len / 2, k.y + k.uy * C.len / 2, C.len / 2 + C.wide, e => {
            if (e.prop || e.dead || e.under || !dwOn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) return;
            var side = (e.x - k.x) * k.uy - (e.y - k.y) * k.ux >= 0 ? 1 : -1;
            k.crushed++; s.dwCrushed++;
            damageEnemy(s, e, C.dmg * mul * (e.boss ? C.boss : 1), k.uy * side, -k.ux * side, C.kb);
            if (e.dead) { k.kills++; s.dwKills++; }
          });
          s.dmgSrc = src;
          if (!(h.dashT > 0) && h.iframes <= 0 && dwOn(k, h.x, h.y + CONFIG.bog.foot, h.r * 0.5)) { hurtHero(s, C.hero, "deadwood", k.x, k.y); s.dwHero++; }
          s.dwBest = Max(s.dwBest, k.kills);
          var q = CONFIG.cavein.squash; var seg = 1.6 * C.lr / Sqrt(k.ux * k.ux + (k.uy / q) * (k.uy / q)); var cnt = Ceil((C.len - 2 * C.lr) / seg) + 1;
          for (int i = 0; i < cnt; i++) {
            var t = C.lr + (C.len - 2 * C.lr) * i / (cnt - 1);
            s.mounds.Add(new Mound { x = k.x + k.ux * t, y = k.y + k.uy * t, r = C.lr, t = 0, life = C.log, seed = k.seed, trunk = k.n });
          }
          addFx(s, new Fx { type = "dwfall", x = k.x, y = k.y, dx = k.ux, dy = k.uy, seed = k.seed, t = 0, life = 0.7 });
          s.events.Add("dwfall");
        }
        internal static void dwSystem(Game s, double dt)
        {
          var C = CONFIG.deadwood; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.dw == null && s.t >= s.dwT) {
            s.dwT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.dwN; double u(double j) => bogHash(s.bogSeed, 4300 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.dw = new Foe { id = s.nextId++, prop = true, deadwood = true, n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, r = C.r, t = 0, st = "stand", stT = 0,
              hits = 0, restAt = -1e9, ux = 0, uy = 0, crushed = 0, kills = 0, dead = false, hid = true, seed = u(3) };
            addFx(s, new Fx { type = "dwup", x = s.dw.x, y = s.dw.y, seed = s.dw.seed, t = 0, life = C.rise + 0.4 });
            s.events.Add("dwup");
          }
          var k = s.dw;
          if (k == null) return;
          k.t += dt; k.stT += dt;
          if (k.st == "stand") {
            k.hid = k.t < C.rise * 0.5;   // not in the grid till it is half out of the mist
            if (k.t >= C.life) { k.st = "gone"; k.stT = 0; k.hid = true; k.dead = true; s.dwGone++; s.events.Add("dwgone"); }
          } else if (k.st == "creak") { if (k.stT >= C.creak) { k.st = "drop"; k.stT = 0; } }
          else if (k.st == "drop") { if (k.stT >= C.drop) { k.st = "log"; k.stT = 0; k.dead = true; dwFall(s, k); } }
          else if (k.stT >= (k.st == "log" ? C.log : C.fade)) s.dw = null;   // the logs crumble away; one that sank back is gone
        }
        internal static void longshadeSystem(Game s, double dt)
        {
          var C = CONFIG.longshade; var h = s.hero;
          if (s.lshade == null && s.t >= s.lshadeT) {
            s.lshadeT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.lshadeN; Func<double, double> u = j => bogHash(s.bogSeed, 3900 + n, j);
            s.lshade = new LShade { n = n, a0 = (u(0) * 2 - 1) * C.bear, dir = u(1) < 0.5 ? 1 : -1, t = 0, held = 0, end = false, endT = 0 };
            s.events.Add("lshadeup");
          }
          var v = s.lshade;
          if (v == null) return;
          v.t += dt;
          if (v.end) { if ((v.endT += dt) >= C.fade) s.lshade = null; }
          else if (v.t >= C.dur || h.hp <= 0) {   // the sun is down: the shadow fades into the dusk
            v.end = true; s.lshadeBest = Max(s.lshadeBest, v.held);
            s.events.Add("lshadeend");
          }
          var S = shadeLine(s);
          if (S == null || S.L < 2 || h.fly != null || !(h.hp > 0)) return;
          double x0 = Min(S.x, S.x + S.ux * S.L) - 12, x1 = Max(S.x, S.x + S.ux * S.L) + 12, y0 = Min(S.y, S.y + S.uy * S.L) - 12, y1 = Max(S.y, S.y + S.uy * S.L) + 12;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.prop || e.sleep || T(e.illusion) || e.under || e.hurl != null || e.lasso != null || e.bub != null || e.net || e.pile > 0 || e.riseT > 0) continue;
            var def = ENEMIES[e.type]; double fy = e.y + e.r * 0.6;
            if (T(def.@float) || T(def.wobble) || T(def.ghost) || T(def.dive) || e.x < x0 || e.x > x1 || fy < y0 || fy > y1) continue;   // bats, gnats and spirits have no feet on the ground
            if (!onShade(S, e.x, fy, e.r * 0.4)) continue;
            if (e.boss) { e.slowT = Max(Or(e.slowT, 0), 0.2); e.slowBy = "dusk"; continue; }   // a guardian only wades through it
            e.lshadeT = C.hold;
            if (!Eq(e.lshadeN, v.n)) {
              e.lshadeN = v.n; v.held++; s.lshadeHeld++;
              if (s.t - s.lshadeSndT >= C.gap && Abs(e.x - h.x) < s.view.w / 2 + 10 && Abs(e.y - h.y) < s.view.h / 2 + 10) {
                s.lshadeSndT = s.t; s.events.Add("lshadehold");
                addFx(s, new Fx { type = "shadehold", x = e.x, y = fy, t = 0, life = 0.5 });
              }
            }
          }
        }
        // the share has gone `step` on: a new stretch of furrow; where it crosses an older one (the latest first), a ring is closed
        internal static void ploughCut(Game s, Plough p)
        {
          var C = CONFIG.plough; var pts = p.pts; var a = pts[pts.Count - 1]; double x = p.x, y = p.y;
          if (Hypot(x - a.x, y - a.y) < C.step) return;
          for (int i = pts.Count - 3; i >= 0; i--) {
            var b = pts[i]; var c = pts[i + 1];
            double ex = x - a.x, ey = y - a.y, fx = c.x - b.x, fy = c.y - b.y, den = ex * fy - ey * fx;
            if (Abs(den) < 1e-9) continue;
            double t = ((b.x - a.x) * fy - (b.y - a.y) * fx) / den, v = ((b.x - a.x) * ey - (b.y - a.y) * ex) / den;
            if (t <= 0 || t > 1 || v < 0 || v > 1) continue;
            var P = new FurrowPt { x = a.x + ex * t, y = a.y + ey * t };
            var ring = new List<FurrowPt> { P }; ring.AddRange(pts.GetRange(i + 1, pts.Count - i - 1));
            double area = 0;
            for (int j = 0; j < ring.Count; j++) { var q = ring[j]; var r = ring[(j + 1) % ring.Count]; area += q.x * r.y - r.x * q.y; }
            if (Abs(area) / 2 >= C.area) { ploughRing(s, p, ring); pts.RemoveRange(i + 1, pts.Count - i - 1); pts.Add(P); }   // the ring burns out of the furrow
            break;   // a small loop (a wiggle) is left be, and so is any older crossing behind it
          }
          pts.Add(new FurrowPt { x = x, y = y });
        }
        // the ring flares: every foe whose feet stand inside it is burnt
        internal static void ploughRing(Game s, Plough p, List<FurrowPt> ring)
        {
          var C = CONFIG.plough;
          double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          foreach (var q in ring) { x0 = Min(x0, q.x); x1 = Max(x1, q.x); y0 = Min(y0, q.y); y1 = Max(y1, q.y); }
          var hit = new List<Foe>(); double cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          forEnemiesNear(s, cx, cy, Hypot(x1 - x0, y1 - y0) / 2 + 16, e => {
            if (e.dead || e.prop || e.riseT > 0 || e.under) return;
            double fx = e.x, fy = e.y + e.r * 0.6;
            bool inside = false;
            for (int j = 0, k = ring.Count - 1; j < ring.Count; k = j++) {
              var A = ring[j]; var B = ring[k];
              if ((A.y > fy) != (B.y > fy) && fx < (B.x - A.x) * (fy - A.y) / (B.y - A.y) + A.x) inside = !inside;
            }
            if (inside) hit.Add(e);
          });
          p.rings++; s.ploughRings++;
          var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          double kills = 0;
          foreach (var e in hit) {
            damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, -1, 0);
            s.ploughHits++;
            if (e.dead) kills++;
          }
          s.dmgSrc = src;
          for (int j = 0; j < hit.Count && j < C.sparks; j++) addFx(s, new Fx { type = "furrowhit", x = hit[j].x, y = hit[j].y, t = 0, life = 0.6 });
          p.kills += kills; s.ploughKills += kills; s.ploughBest = Max(s.ploughBest, kills);
          addFx(s, new Fx { type = "furrowring", pts = ring.ConvertAll(q => new FurrowPt { x = q.x, y = q.y }), n = hit.Count, t = 0, life = 0.9 });
          s.events.Add(hit.Count >= 8 ? "ploughringbig" : "ploughring");
        }

        // Песчаная ладья (maps with `sail`): the wind beaches a sand yacht near the hero; stepping aboard, it carries him fast on
        // its own course, turning toward the stick, and its bow rams the foes in its way. Then the sail tears. Placed by a hash of
        // the run's seed (no s.rng), so a run that never boards one plays out exactly as before
        internal static void sailSystem(Game s, double dt)
        {
          var C = CONFIG.sail; var h = s.hero; var foot = CONFIG.bog.foot;
          if (!T(s.sail) && s.t >= s.sailT) {
            s.sailT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.sailN; Func<double, double> u = j => bogHash(s.bogSeed, 1900 + n, j);
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.6 : u(1) * PI * 2; var d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            s.sail = new Sail { x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * 0.8, a = u(3) < 0.5 ? 0 : PI, t = 0, ride = false, rt = 0, rams = 0, kills = 0, end = null, endT = 0, seed = u(4) };
            s.events.Add("sailup");
          }
          var b = s.sail;
          if (!T(b)) return;
          if (T(b.end)) { if ((b.endT += dt) >= C.fade) s.sail = null; return; }
          b.t += dt;
          if (!b.ride) {
            if (h.hp > 0 && !s.over && h.fly == null && Hypot(h.x - b.x, (h.y + foot - b.y) / 0.8) < C.board) {   // aboard: she sets off the way he was going
              b.ride = true; b.rt = 0; s.sailRides++;
              if (h.moving) b.a = Atan2(h.dirY, h.dirX);
              h.x = b.x; h.y = b.y - foot; h.dashT = 0; h.snareT = 0; h.vx = h.vy = 0;
              addFx(s, new Fx { type = "puff", x = b.x, y = b.y, r = 10, sand = true, t = 0, life = 0.5 });
              s.events.Add("sailboard");
            } else if (b.t >= C.wait) { b.end = "gone"; s.sailGone++; s.events.Add("sailgone"); }
            return;
          }
          b.x = h.x; b.y = h.y + foot;
          var was = b.rt;
          b.rt += dt;
          if (Floor(b.rt / C.spray) != Floor(was / C.spray))   // sand thrown up behind the runners
            addFx(s, new Fx { type = "puff", x = h.x - Cos(b.a) * 12, y = h.y + foot + 2 - Sin(b.a) * 8, r = 3 + 2 * Min(1, b.rt / C.hoist), sand = true, t = 0, life = 0.45 });
          if (b.rt >= C.hoist * 0.4) sailRam(s, b);
          if (b.rt >= C.ride || h.hp <= 0) {   // the sail tears and she falls to planks; he lands on his feet
            b.end = "wreck"; b.ride = false;
            s.sailBest = Max(s.sailBest, b.rams);
            addFx(s, new Fx { type = "sailwreck", x = h.x, y = h.y + foot, a = b.a, seed = b.seed, t = 0, life = 1.1 });
            s.events.Add("sailend");
          }
        }
        // aboard: the course turns toward the stick (no stick: straight on) and she runs at full sail once it fills
        internal static void sailMove(Game s, Hero h, double ix, double iy, double dt)
        {
          var C = CONFIG.sail; var b = s.sail; double il = Hypot(ix, iy);
          if (il > 0.2) {
            double d = Atan2(Sin(Atan2(iy, ix) - b.a), Cos(Atan2(iy, ix) - b.a)); var m = C.turn * dt;
            b.a += Max(-m, Min(m, d));
          }
          var v = C.speed * (0.35 + 0.65 * Min(1, b.rt / C.hoist));
          h.x += Cos(b.a) * v * dt; h.y += Sin(b.a) * v * dt;
        }
        // the bow: every foe close ahead is struck and thrown off to the side it stood on, a little forward
        internal static void sailRam(Game s, Sail b)
        {
          var C = CONFIG.sail; var h = s.hero; double ca = Cos(b.a); double sa = Sin(b.a); var fx = h.x + ca * C.front; var fy = h.y + sa * C.front;
          var hit = new List<Foe>();
          forEnemiesNear(s, fx, fy, C.reach + 12, e => {
            if (e.dead || e.prop || e.sleep || e.under || T(e.blink) || e.ramT > s.t) return;
            if (Hypot(e.x - fx, e.y - fy) < C.reach + e.r) hit.Add(e);
          });
          if (!T(hit.Count)) return;
          var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_e, i_e) = (hit, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            e.ramT = s.t + C.again;
            var side = (e.y - h.y) * ca - (e.x - h.x) * sa >= 0 ? 1 : -1; var nx = ca * 0.55 - sa * side * 0.85; var ny = sa * 0.55 + ca * side * 0.85;
            damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : C.kb);
            b.rams++; s.sailRams++;
            if (e.dead) { b.kills++; s.sailKills++; }
            addFx(s, new Fx { type = "ram", x = e.x, y = e.y, nx = nx, ny = ny, t = 0, life = 0.35 });
          }
          s.dmgSrc = src;
          s.events.Add(hit.Count > 2 ? "rambig" : "ram");
        }

        // Болотные огни (maps with `wisps`): a pale light kindles near the hero; reaching it catches it (a coin) and it flits on,
        // most often into the mire. The n-th light sets the whole path alight: the flame starts at the hero and runs back over
        // the way he came, burning whatever followed him along it. Placed by a hash of the run's seed, not s.rng, so a run that never
        // catches one plays out exactly as before
        internal static WispsPt wispSpot(Game s, Wisps w, double k)
        {   // where light k kindles: `dist` on from the last one, along its course; the mire first
          var C = CONFIG.wisps; var h = s.hero; Func<double, double> u = j => bogHash(s.bogSeed, 1300 + w.n * 16 + k, j);
          var from = T(k) ? w.pts[(int)k - 1] : new WispsPt { x = h.x, y = h.y + CONFIG.bog.foot };
          double @base = k > 1 ? Atan2(w.pts[(int)k - 1].y - w.pts[(int)k - 2].y, w.pts[(int)k - 1].x - w.pts[(int)k - 2].x)
            : k == 1 ? Atan2(w.pts[0].y - (h.y + CONFIG.bog.foot), w.pts[0].x - h.x)
            : h.moving ? Atan2(h.dirY, h.dirX) : u(0) * PI * 2;
          WispsPt spot = null;
          for (int i = 0; i < C.tries; i++) {
            var a = @base + (u(1 + i * 2) - 0.5) * 2 * C.turn; var d = C.dist[0] + u(2 + i * 2) * (C.dist[1] - C.dist[0]);
            spot = new WispsPt { x = from.x + Cos(a) * d, y = from.y + Sin(a) * d * 0.8 };
            if (T(bogAt(s, spot.x, spot.y))) break;
          }
          return spot;
        }
        internal static void wispSystem(Game s, double dt)
        {
          var C = CONFIG.wisps; var h = s.hero;
          if (!T(s.wisps) && s.t >= s.wispT) {
            s.wispT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var nw = new Wisps { n = ++s.wispN, pts = new List<WispsPt>(), k = 0, t = 0, fly = 0, end = null, endT = 0, flare = null, seed = bogHash(s.bogSeed, 1299, s.wispN) };
            nw.pts.Add(wispSpot(s, nw, 0));
            s.wisps = nw;
            s.events.Add("wispup");
          }
          var w = s.wisps;
          if (!T(w)) return;
          if (T(w.flare)) {   // the gas along the path burns: the flame's front runs from the first light to the last
            var F = C.flare; var fl = w.flare; var d0 = fl.d;
            fl.d += F.speed * dt;
            if (fl.d - fl.len < F.glow * F.speed) {
              var src = s.dmgSrc; var dmg = F.dmg + F.perMin * s.t / 60;
              s.dmgSrc = null;   // not a weapon: stays out of the damage report
              for (double d = d0; d < Min(fl.d, fl.len) + 0.01; d += 4) {
                var wp = wispAlong(fl.pts, Min(d, fl.len));
                forEnemiesNear(s, wp.x, wp.y, F.w + 8, e => {
                  if (e.dead || e.prop || e.sleep || e.under || fl.hit.Contains(e.id)) return;
                  if (Hypot(e.x - wp.x, e.y + e.r * 0.6 - wp.y) > F.w + e.r * 0.5) return;
                  fl.hit.Add(e.id); s.wispBurnt++;
                  s.softHit = true;
                  damageEnemy(s, e, dmg * (e.boss ? F.boss : e.elite ? F.elite : 1), 0, 0, 0);
                  s.softHit = false;
                  if (e.dead) { if (!e.boss && !e.elite) s.wispKills++; }
                  else if (!(e.burnT > 0)) { e.burnT = F.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
                });
              }
              s.dmgSrc = src;
              return;
            }
            s.wisps = null;
            return;
          }
          w.t += dt;
          if (T(w.end)) { if ((w.endT += dt) >= C.fade) s.wisps = null; return; }
          if (w.fly > 0) { w.fly = Max(0, w.fly - dt); return; }   // still flitting to its new spot
          var p = w.pts[(int)w.k];
          if (Hypot(h.x - p.x, (h.y + CONFIG.bog.foot - p.y) / 0.8) < C.r && h.hp > 0) {   // caught
            s.wispCaught++;
            s.pickups.Add(new Pickup { kind = "coin", x = p.x, y = p.y - CONFIG.bog.foot, v = C.gold + C.goldStep * w.k });
            addFx(s, new Fx { type = "wispcatch", x = p.x, y = p.y - C.hover, seed = w.seed + w.k, t = 0, life = 0.6 });
            if (w.k + 1 >= C.n) {   // the last one: the path goes up in flame, a chest is left where it burnt out
              s.wispChains++;
              s.events.Add("wispdone");
              var pts = new List<WispsPt>(w.pts); pts.Reverse();   // it catches at the last light, by the hero, and runs back the way he came
              w.flare = new WispFlare { d = 0, len = wispLen(pts), pts = pts, hit = new HashSet<double>() };
              s.pickups.Add(new Pickup { kind = "chest", x = p.x, y = p.y - CONFIG.bog.foot });
              return;
            }
            s.events.Add("wispcatch");
            w.k++; w.t = 0; w.fly = C.fly;
            w.pts.Add(wispSpot(s, w, w.k));
            return;
          }
          if (w.t >= C.wait) { w.end = "gone"; s.wispOut++; s.events.Add("wispgone"); }
        }
        internal static double wispLen(List<WispsPt> pts)
        {
          double L = 0;
          for (int i = 1; i < pts.Count; i++) L += Hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          return L;
        }
        internal static WispsPt wispAlong(List<WispsPt> pts, double d)
        {   // the point `d` along the path through pts
          for (int i = 1; i < pts.Count; i++) {
            double L = Hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
            if (d <= L || i == pts.Count - 1) { double q = T(L) ? Min(1, d / L) : 0; return new WispsPt { x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * q, y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * q }; }
            d -= L;
          }
          return new WispsPt { x = pts[0].x, y = pts[0].y };
        }

        // Воронка (maps with `funnel`): the sand sings, then a funnel opens near the hero and drags walkers to its middle,
        // where common foes go under whole, elites are bitten and the hero burns. Not during the Dusk Lord's finale.
        internal static void funnelSystem(Game s, double dt)
        {
          var C = CONFIG.funnel; var h = s.hero;
          if (!T(s.funnel) && s.bkh == null && s.t >= s.funnelT) {   // (never while a barkhan stands)
            s.funnelT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var a = h.moving ? Atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 1.2 : s.rng() * PI * 2;
            var d = C.dist[0] + s.rng() * (C.dist[1] - C.dist[0]);
            s.funnel = new Funnel { x = h.x + Cos(a) * d, y = h.y + CONFIG.bog.foot + Sin(a) * d, t = 0, seed = s.rng(), ev = 0 };
            s.events.Add("funnelup");
          }
          var f = s.funnel;
          if (!T(f)) return;
          var was = f.t; var Tr = (f.t += dt) - C.warn;   // T: how long it has been open
          if (was < C.warn && Tr >= 0) s.events.Add("funnel");
          if (Tr >= C.dur) {   // filled in: the sand lies still again
            s.funnel = null; s.funnels++; s.funnelEv = f.ev; s.funnelKills += f.ev; s.funnelBest = Max(s.funnelBest, f.ev);
            s.events.Add("funnelshut");
            return;
          }
          if (Tr < 0) return;
          double k = Min(1, Tr / C.ramp, (C.dur - Tr) / C.fade); Func<double, double, double> drag = (d, v) => v * k * (C.edge + (1 - C.edge) * (1 - d / C.r));
          if (h.dashT <= 0) {   // a dash skims over it
            var dx = f.x - h.x; var dy = f.y - h.y - CONFIG.bog.foot; double d = Hypot(dx, dy);
            if (d < C.r && d > 0.5) { double m = Min(drag(d, C.pull) * dt, d); h.x += dx / d * m; h.y += dy / d * m; }
            if (d < C.core && k > 0.5 && h.iframes <= 0) { hurtHero(s, C.hurt, "funnel"); s.funnelHits++; s.events.Add("funnelburn"); }
          }
          forEnemiesNear(s, f.x, f.y, C.r, e => {
            var def = ENEMIES[e.type];
            if (e.boss || e.prop || e.sleep || def.@float || def.ghost || T(def.song) || (def.wobble && !def.whirl)) return;   // (stone heads stay)
            var dx = f.x - e.x; var dy = f.y - e.y - e.r * 0.6; double d = Hypot(dx, dy);
            if (d >= C.r) return;
            if (d > 0.5) { double m = Min(drag(d, C.foe) * dt, d); e.x += dx / d * m; e.y += dy / d * m; }
            if (d >= C.core || k < 0.5) return;
            if (!e.elite) { e.swallowed = true; f.ev++; killEnemy(s, e); s.events.Add("swallow"); return; }
            if ((e.funT = (Or(e.funT, 0)) - dt) > 0) return;
            e.funT = C.tick;
            var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
            damageEnemy(s, e, C.bite, 0, 0, 0);
            s.dmgSrc = src;
            if (e.dead) { f.ev++; s.events.Add("swallow"); }
          });
        }

        // Рудоед: the nearest gem within reach that the hero is not already pulling in; looked for again every 0.3 s
    }
}
