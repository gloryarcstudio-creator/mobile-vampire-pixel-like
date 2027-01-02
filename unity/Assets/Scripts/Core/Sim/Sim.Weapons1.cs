// core.js lines 4416–4942: weapons: wolves, bees, the gust, the flail, the kite, the dusk well, the vine, nearestTo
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

        // ---------- weapons ----------

        // Дух-волк: each wolf picks an enemy within `range` of the hero, the ones closest to the hero first (no two on one prey),
        // runs it down and bites every `cd` seconds; the evolved pack's bites also tear at whoever stands close.
        // Прыжок: a wolf whose prey is `min`..`max` away springs onto it over `t` s (it homes on the prey in the air) and
        // the landing hits everyone within `r` for `dmg` × a bite; then it waits `cd` s (Песочные часы shorten it)
        internal sealed class WolfLeapK { public readonly double min = 18; public readonly double max = 60; public readonly double t = 0.26; public readonly double cd = 2.2; public readonly double r = 13; public readonly double dmg = 1.5; public readonly double kb = 70; }
        internal sealed class WolfK { public readonly WolfLeapK leap = new WolfLeapK(); }
        internal static readonly WolfK WOLF = new WolfK();
        internal static void familiarAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var n = ws.count; var leash = ws.range;
          w.pets = (w.pets ?? new List<WeaponPet>());
          while (w.pets.Count < n) w.pets.Add(new WeaponPet { x = h.x - h.facing * 8, y = h.y + 4, cd = 0.25 * w.pets.Count, tgt = 0, face = h.facing, bite = 0, run = false });
          if (w.pets.Count > n) w.pets.RemoveRange((int)n, w.pets.Count - (int)n);
          var taken = new HashSet<double>();
          for (int i = 0; i < n; i++) {
            var p = w.pets[i];
            if (p.cd > 0) p.cd -= dt;
            if (p.bite > 0) p.bite -= dt;
            if (p.lcd > 0) p.lcd -= dt;
            if (T(p.leap)) { leapStep(s, p, ws, dt); if (T(p.leap)) { taken.Add(p.leap.id); continue; } }
            if (Hypot(p.x - h.x, p.y - h.y) > leash * 3) { p.x = h.x - h.facing * 8; p.y = h.y + 4; p.tgt = 0; }   // lost: back at heel
            var t = T(p.tgt) ? s.enemies.Find(e => e.id == p.tgt && !e.dead && !e.under && !e.sleep) : null;
            if (T(t) && (taken.Contains(t.id) || Hypot(t.x - h.x, t.y - h.y) > leash * 1.3)) t = null;
            if (!T(t)) {
              double bd = 1e9;
              for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.under || e.sleep || taken.Contains(e.id) || e.riseT > 0) continue;
                double dh = Hypot(e.x - h.x, e.y - h.y);
                if (dh > leash) continue;
                var dd = dh + Hypot(e.x - p.x, e.y - p.y) * 0.35;   // guard the hero first, then what is close at paw
                if (dd < bd) { bd = dd; t = e; }
              }
              p.tgt = T(t) ? t.id : 0;
            }
            double gx = double.NaN; double gy = double.NaN; var spd = ws.speed;
            if (T(t)) { taken.Add(t.id); gx = t.x; gy = t.y; }
            else {   // nothing to hunt: trot at the hero's side
              var a = (i / n) * PI * 2 + s.t * 0.5;
              gx = h.x - h.facing * 10 + Cos(a) * 7; gy = h.y + 5 + Sin(a) * 4;
            }
            var dx = gx - p.x; var dy = gy - p.y; var d = Or(Hypot(dx, dy), 1); var reach = T(t) ? t.r + 3 : 1.5;
            var L = WOLF.leap;
            if (T(t) && !(p.lcd > 0) && d >= L.min && d <= L.max) {   // spring onto the prey
              p.leap = new WeaponPetLeap { id = t.id, k = 0, x0 = p.x, y0 = p.y, tx = t.x, ty = t.y };
              p.face = dx > 0 ? 1 : -1; p.run = true;
              s.events.Add("leap");
              continue;
            }
            p.run = d > reach;
            if (p.run) {
              double m = Min(d - reach * 0.6, spd * dt);
              p.x += dx / d * m; p.y += dy / d * m;
              if (Abs(dx) > 0.5) p.face = dx > 0 ? 1 : -1;
            }
            if (T(t) && d <= reach + 1.5 && p.cd <= 0) {
              p.cd = ws.cd * st.cd; p.bite = 0.16;
              var dmg = ws.dmg * (1 + st.petMight);   // Хозяйка стаи: wolves bite harder
              damageEnemy(s, t, dmg, dx / d, dy / d, 55);
              if (T(ws.cleave)) forEnemiesNear(s, t.x, t.y, ws.cleave * st.area, e => {
                if (e == t) return;
                var q = Or(Hypot(e.x - t.x, e.y - t.y), 1);
                damageEnemy(s, e, dmg * 0.6, (e.x - t.x) / q, (e.y - t.y) / q, 30);
              });
              s.events.Add("bite");
            }
          }
        }

        // Пчелиный рой: the bees hover round the hero on a loose ring, each on its own wobble. One whose cooldown is up darts
        // at the foe nearest to it within `range` of the hero (two never on one), stings it and flies back to the ring; the
        // evolved hive's sting leaps on to `hop` more foes within `hopR` first. A bee left far behind is back at once.
        // No rng: the wobble and the order come from the bee's index and the clock
        internal sealed class BeesK { public readonly double follow = 9; public readonly double reach = 2.5; public readonly double kb = 18; public readonly double lost = 3; public readonly double rise = 6; }
        internal static readonly BeesK BEES = new BeesK();
        internal static (double, double) beePos(Game s, WNums ws, double i, double n)
        {   // where bee i hangs on the ring now
          var h = s.hero; var a = (i / n) * PI * 2 + s.t * 1.3; var R = ws.ring * (1 + 0.22 * Sin(s.t * 2.3 + i * 1.7));
          return (h.x + Cos(a) * R, h.y - BEES.rise + Sin(a) * R * 0.6 + Sin(s.t * 3.1 + i * 2.3) * 2);
        }
        internal static void beesAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var n = ws.count; var range = ws.range * st.area;
          w.motes = (w.motes ?? new List<WeaponMote>());
          while (w.motes.Count < n) { var (x, y) = beePos(s, ws, w.motes.Count, n); w.motes.Add(new WeaponMote { x = x, y = y, st = "ring", cd = 0.2 + 0.25 * w.motes.Count, tgt = 0, hops = 0, hit = new List<double>(), face = 1 }); }
          if (w.motes.Count > n) w.motes.RemoveRange((int)n, w.motes.Count - (int)n);
          var taken = new HashSet<double>();
          for (var (l_m, i_m) = (w.motes, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (m.st == "go" && T(m.tgt)) taken.Add(m.tgt); }
          for (int i = 0; i < n; i++) {
            var m = w.motes[i];
            if (Hypot(m.x - h.x, m.y - h.y) > range * BEES.lost) { (m.x, m.y) = beePos(s, ws, i, n); m.st = "ring"; m.tgt = 0; }
            if (m.st == "ring") {
              var (gx, gy) = beePos(s, ws, i, n); double k = Min(1, BEES.follow * dt);
              m.x += (gx - m.x) * k; m.y += (gy - m.y) * k;
              if ((m.cd -= dt) > 0) continue;
              Foe t = null; double bd = 1e9;
              for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.under || e.sleep || e.riseT > 0 || taken.Contains(e.id)) continue;
                if (Hypot(e.x - h.x, e.y - h.y) > range) continue;
                double d = Hypot(e.x - m.x, e.y - m.y);
                if (d < bd) { bd = d; t = e; }
              }
              if (!T(t)) { m.cd = 0.1; continue; }
              m.st = "go"; m.tgt = t.id; m.hops = (Or(ws.hop, 0)) + (Or(st.beeHop, 0)); m.hit = new List<double>(); taken.Add(t.id);
              s.events.Add("beego");
            }
            if (m.st == "go") {
              var t = s.enemies.Find(e => e.id == m.tgt && !e.dead && !e.under);
              if (!T(t)) { m.st = "back"; m.tgt = 0; continue; }
              var dx = t.x - m.x; var dy = t.y - m.y; var d = Or(Hypot(dx, dy), 1); var step = ws.speed * dt;
              if (Abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
              if (d > t.r + BEES.reach + step) { m.x += dx / d * step; m.y += dy / d * step; continue; }
              m.x = t.x - dx / d * (t.r + 1); m.y = t.y - dy / d * (t.r + 1);
              damageEnemy(s, t, ws.dmg, dx / d, dy / d, BEES.kb);
              m.hit.Add(t.id); s.beeStings++;
              addFx(s, new Fx { type = "bsting", x = m.x, y = m.y, t = 0, life = 0.25, evo = !!T(ws.alarm) });
              s.events.Add("bsting");
              Foe next = null;
              if (m.hops > 0) {   // the evolved sting leaps on to the nearest foe it has not struck yet
                double nd = 1e9;
                for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                  if (e.dead || e.under || e.sleep || e.riseT > 0 || m.hit.Contains(e.id) || taken.Contains(e.id)) continue;
                  double q = Hypot(e.x - t.x, e.y - t.y);
                  if (q <= ws.hopR * st.area && q < nd) { nd = q; next = e; }
                }
              }
              if (T(next)) { m.hops--; m.tgt = next.id; taken.Add(next.id); s.beeHops++; }
              else { m.st = "back"; m.tgt = 0; }
              continue;
            }
            if (m.st == "back") {
              var (gx, gy) = beePos(s, ws, i, n); var dx = gx - m.x; var dy = gy - m.y; var d = Or(Hypot(dx, dy), 1); var step = ws.speed * dt;
              if (Abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
              if (d > step + 1) { m.x += dx / d * step; m.y += dy / d * step; }
              else { m.x = gx; m.y = gy; m.st = "ring"; m.cd = ws.cd * st.cd; }
            }
          }
        }

        // a wolf in mid-leap: it flies on an arc towards its prey (following it if it moves) and lands with a blow
        internal static void leapStep(Game s, WeaponPet p, WNums ws, double dt)
        {
          var L = WOLF.leap; var J = p.leap; var st = s.stats;
          var t = s.enemies.Find(e => e.id == J.id && !e.dead);
          if (T(t)) { J.tx = t.x; J.ty = t.y; }   // a prey that died mid-leap: land where it was
          J.k = Min(1, J.k + dt / L.t);
          var k = J.k; var q = 1 - (1 - k) * (1 - k);   // fast off the ground, settling at the end
          p.x = J.x0 + (J.tx - J.x0) * q; p.y = J.y0 + (J.ty - J.y0) * q;
          p.hop = Sin(PI * k) * 10;
          if (Abs(J.tx - J.x0) > 0.5) p.face = J.tx > J.x0 ? 1 : -1;
          if (k < 1) return;
          p.leap = null; p.hop = 0; p.run = false; p.bite = 0.16;
          p.lcd = L.cd * st.cd; p.cd = Min(p.cd, ws.cd * st.cd * 0.5);
          if (T(t)) p.tgt = t.id;
          var dmg = ws.dmg * (1 + st.petMight) * L.dmg; var R = L.r * st.area;
          forEnemiesNear(s, p.x, p.y, R, e => {
            if (e.sleep || e.under) return;
            var dx = e.x - p.x; var dy = e.y - p.y; var d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg, dx / d, dy / d, L.kb);
          });
          addFx(s, new Fx { type = "pounce", x = p.x, y = p.y, r = R, moon = !!T(ws.cleave), t = 0, life = 0.34 });
          s.events.Add("pounce");
        }

        // Aimed weapons pick from the foes the player can see (the view, and a sliver past its edge where a foe is half in).
        // They aimed at the whole circle round the view: on a narrow phone screen that reaches far past its sides, so a bolt
        // flew off at nothing to be seen while a foe came on in plain sight, and the crowd was shot down before it showed up
        internal const double AIM_EDGE = 8;
        internal static bool inSight(Game s, double x, double y) => Abs(x - s.hero.x) <= s.view.w / 2 + AIM_EDGE && Abs(y - s.hero.y) <= s.view.h / 2 + AIM_EDGE;
        internal static bool inSight(Game s, Foe e)
        {
          return Abs(e.x - s.hero.x) <= s.view.w / 2 + AIM_EDGE && Abs(e.y - s.hero.y) <= s.view.h / 2 + AIM_EDGE;
        }
        internal static List<Foe> nearestEnemies(Game s, double n)
        {
          var h = s.hero; var list = new List<(double d, Foe e)>();
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.under || e.sleep || e.thrall != null || e.calm || kntOwn(s, e) || krvOwn(s, e) || !inSight(s, e)) continue;   // a worm under the ash, a false lantern asleep, one under the pipe's spell (it fights for the hero)
            list.Add((Hypot(e.x - h.x, e.y - h.y), e));
          }
          StableSort(list, (a, b) => Cmp(a.d - b.d));
          var res = new List<Foe>();
          for (int i = 0; i < list.Count && i < n; i++) res.Add(list[i].e);
          return res;
        }

        // Перламутровая раковина: the shot that would wound the hero glances off (with the shell's chance) and flies straight
        // back at whoever shot it (the foe nearest to where it was shot from), or back the way it came; no wound. Returns whether it did
        internal static bool shellTurn(Game s, Hazard z)
        {
          var S = CONFIG.hero.shell; var lv = s.stats.shell;
          if (s.rng() >= S.chance + S.chancePer * lv) return false;
          s.shellTurned++;
          pearlBack(s, z, (S.dmg + S.dmgPer * lv) * s.stats.might);
          return true;
        }
        // a foe's shot turned back as a pearl: straight at the nearest foe to where it came from (no homing: it went to the
        // nearest foe to the hero, a slime, rather than the shooter), else back the way it came. `src`: the weapon credited
        internal static void pearlBack(Game s, Hazard z, double dmg, string src = null)
        {
          var S = CONFIG.hero.shell;
          z.dead = true;
          var t = nearestTo(s, z.x - z.vx * z.t, z.y - z.vy * z.t, S.seek); var a = T(t) ? Atan2(t.y - z.y, t.x - z.x) : Atan2(-z.vy, -z.vx);
          s.projectiles.Add(new Shot { kind = "gale", pearl = true, x = z.x, y = z.y, vx = Cos(a) * S.speed, vy = Sin(a) * S.speed, dmg = dmg, pierce = 1, r = 3, life = 1.2, hit = new HashSet<double>(), kb = 40, src = src });
          addFx(s, new Fx { type = "glance", x = z.x, y = z.y, a = a, t = 0, life = 0.35 });
          s.events.Add("glance");
        }
        // Ветряной оберег: a foe's shot in flight (a plain one: arrows, fire, quills, orbs; not a ground patch or a rolling snowball)
        internal static bool flyingShot(Hazard z) => !z.dead && !T(z.kind) && (T(z.vx) || T(z.vy));
        // Туманная вуаль: how fast a foe's shot flies on this step: slowed inside r + rPer × level (× area, + its own r) of the hero
        internal static double veilK(Game s, Hazard z)
        {
          if (!(T(z.vx) || T(z.vy))) return 1;
          var C = CONFIG.hero.veil; var L = s.stats.veil; var R = (C.r + C.rPer * L) * s.stats.area + z.r; var dx = z.x - s.hero.x; var dy = z.y - s.hero.y;
          if (dx * dx + dy * dy >= R * R) return 1;
          if (!z.veiled) { z.veiled = true; s.veilShots++; s.events.Add("veil"); }
          return 1 - (C.slow + C.slowPer * L);
        }
        internal const double GUST_FADE = 0.12;   // s the ring lingers at its full size after it has run out (no new blows then)

        internal static void gustAct(Game s, Weapon w, WNums ws, double dt)
        {   // a ring of wind runs out from the hero: blows the foes' shots away, strikes and pushes each foe once
          var h = s.hero; var g = w.gust;
          w.cd -= dt;
          if (T(g)) {
            g.t += dt;
            if (g.t >= ws.dur + GUST_FADE) { w.gust = null; return; }
            if (g.t > ws.dur) return;
            var rr = g.R * Min(1, g.t / ws.dur);
            forEnemiesNear(s, h.x, h.y, rr, e => {
              if (g.hit.Contains(e.id)) return;
              g.hit.Add(e.id);
              var d = Or(Hypot(e.x - h.x, e.y - h.y), 1);
              damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, ws.kb);
            });
            if (s.stats.gustGather > 0) for (var (l_gm, i_gm) = (s.gems, 0); i_gm < l_gm.Count; i_gm++) { var gm = l_gm[i_gm];   // Мельник: the wind carries the crystals it passes over to him
              if (gm.mag) continue;
              var dx = gm.x - h.x; var dy = gm.y - h.y;
              if (dx * dx + dy * dy < rr * rr) { gm.mag = true; gm.age = 0; s.gathered++; }
            }
            for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
              if (!flyingShot(z)) continue;
              var dx = z.x - h.x; var dy = z.y - h.y; var rz = rr + z.r;
              if (dx * dx + dy * dy > rz * rz) continue;
              z.dead = true; s.blown++; s.events.Add("blowoff");
              addFx(s, new Fx { type = "blown", x = z.x, y = z.y, vx = dx, vy = dy, t = 0, life = 0.3 });
              var back = (Or(ws.reflect, 0)) + (Or(s.stats.gustBack, 0));
              if (back > 0) {   // Око бури (and Мельник's own wind): the shot flies back, at the nearest foe
                var t = nearestTo(s, z.x, z.y, 140); var a = T(t) ? Atan2(t.y - z.y, t.x - z.x) : Atan2(dy, dx);
                s.projectiles.Add(new Shot { kind = "gale", x = z.x, y = z.y, vx = Cos(a) * 210, vy = Sin(a) * 210, dmg = back, pierce = 1, r = 3, life = 1.2, hit = new HashSet<double>(), kb = 40, homing = 1, seek = 0 });
              }
            }
            return;
          }
          if (w.cd > 0) return;
          var R = ws.r * s.stats.area;
          if (!T(nearestTo(s, h.x, h.y, R)) && !s.hazards.Exists(z => flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < R * 1.6)) { w.cd = 0.1; return; }
          w.cd = ws.cd * s.stats.cd;
          w.gust = new WeaponGust { t = 0, R = R, hit = new HashSet<double>() };
          s.events.Add("gust");
        }

        // Цепной кистень: each ball flies on its chain like a real flail. Seen from the hero, a drive (`drive` a second) keeps it
        // running round him at spin × len; the chain is slack inside its length and stops it there (the ball's pull outward is
        // taken up, `give` of it bounced back in). The hero's own steps drag it, and the ball keeps the speed it has, so when he
        // starts, stops, turns or dashes it swings out and whips round. A strike hurts by the ball's speed over the ground
        // against its speed round a still hero (`lo` to `hi` of the damage and the push); a foe is struck again no sooner than
        // `rehit` s. Balls after the first are drawn (`share`) toward their even part of the circle. `lift`: how high it flies
        // over the ground (for the look). `wrath`: Цепь возмездия's rage after a wound, for `t` s. Кочевница (st.flailRun):
        // what speed adds to the blow counts (1 + flailRun) times, and the cap rises by `run` a step of it
        internal sealed class FlailWrathK { public readonly double t = 3; public readonly double spin = 1.5; public readonly double len = 1.25; public readonly double dmg = 1.5; }
        internal sealed class FlailK { public readonly double drive = 6; public readonly double give = 0.2; public readonly double lo = 0.6; public readonly double hi = 1.6; public readonly double run = 0.6; public readonly double rehit = 0.45; public readonly double share = 0.8; public readonly double lift = 3; public readonly FlailWrathK wrath = new FlailWrathK(); }
        internal static readonly FlailK FLAIL = new FlailK();
        internal static void flailAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var W = FLAIL.wrath; double n = Max(1, ws.count);
          if (T(ws.wrath)) {   // Цепь возмездия: a fresh wound sets the balls raging
            var hurt = h.hurt > 0;
            if (hurt && !w.wasHurt) { w.rage = W.t; s.events.Add("flailrage"); }
            w.wasHurt = hurt;
            if (w.rage > 0) w.rage = Max(0, w.rage - dt);
          }
          var rage = w.rage > 0; var L = (ws.len + st.flailLen) * st.area * (rage ? W.len : 1); var om = ws.spin / st.cd * (rage ? W.spin : 1); var vt = om * L;
          if (double.IsNaN(w.hx) || Hypot(h.x - w.hx, h.y - w.hy) > 30) { w.balls = null; w.hx = h.x; w.hy = h.y; }   // a jump: afresh
          var hvx = (h.x - w.hx) / dt; var hvy = (h.y - w.hy) / dt;
          if (!T(w.balls)) w.balls = new List<WeaponBall>();
          if (!T(w.hit)) w.hit = new Dictionary<double, double>();
          var a0 = T(w.balls.Count) ? Atan2(w.balls[0].y - h.y, w.balls[0].x - h.x) : 0;
          while (w.balls.Count < n) {   // a new ball comes in on its share of the circle
            var a = a0 + w.balls.Count / n * PI * 2;
            w.balls.Add(new WeaponBall { x = h.x + Cos(a) * L, y = h.y + Sin(a) * L, vx = hvx - Sin(a) * vt, vy = hvy + Cos(a) * vt, f = 1 });
          }
          if (w.balls.Count > n) w.balls.RemoveRange((int)n, w.balls.Count - (int)n);
          double hits = 0;
          for (int i = 0; i < n; i++) {
            var b = w.balls[i];
            var dx = b.x - h.x; var dy = b.y - h.y; var d = Or(Hypot(dx, dy), 1);
            var tx = -dy / d; var ty = dx / d;   // the way round
            var want = vt;
            if (i > 0) {   // keep to its share of the circle behind the first ball
              var e = a0 + i / n * PI * 2 - Atan2(dy, dx);
              e = Atan2(Sin(e), Cos(e));
              want *= 1 + FLAIL.share * Max(-0.5, Min(0.5, e));
            }
            var rvx = b.vx - hvx; var rvy = b.vy - hvy; var rt = rvx * tx + rvy * ty; double k = Min(1, FLAIL.drive * dt);
            b.vx += tx * (want - rt) * k; b.vy += ty * (want - rt) * k;
            b.x += b.vx * dt; b.y += b.vy * dt;
            dx = b.x - h.x; dy = b.y - h.y; d = Or(Hypot(dx, dy), 1);
            if (d > L) {   // the chain goes taut
              var ux = dx / d; var uy = dy / d; var @out = (b.vx - hvx) * ux + (b.vy - hvy) * uy;
              b.x = h.x + ux * L; b.y = h.y + uy * L;
              if (@out > 0) { b.vx -= ux * @out * (1 + FLAIL.give); b.vy -= uy * @out * (1 + FLAIL.give); }
            }
            double sp = Hypot(b.vx, b.vy); var raw = sp / (Or(vt, 1)); var run = st.flailRun; var f = b.f = Max(FLAIL.lo, Min(FLAIL.hi + FLAIL.run * run, raw > 1 ? 1 + (raw - 1) * (1 + run) : raw)); var kx = T(sp) ? b.vx / sp : 0; var ky = T(sp) ? b.vy / sp : 0;
            forEnemiesNear(s, b.x, b.y, ws.r * st.area, e => {
              if ((w.hit.TryGetValue(e.id, out var hv) ? hv : 0) > s.t) return;
              w.hit[e.id] = s.t + FLAIL.rehit;
              var ex = e.x - h.x; var ey = e.y - h.y; var ed = Or(Hypot(ex, ey), 1); var px = kx + ex / ed * 0.6; var py = ky + ey / ed * 0.6; var pd = Or(Hypot(px, py), 1);
              damageEnemy(s, e, ws.dmg * f * (rage ? W.dmg : 1), px / pd, py / pd, ws.kb * f);
              hits++;
              if (f >= 1.2 && !(b.fxT > s.t)) { b.fxT = s.t + 0.12; addFx(s, new Fx { type = "flailhit", x = b.x, y = b.y, vx = kx, vy = ky, bigN = f, rage = rage, t = 0, life = 0.3 }); }
            });
          }
          if (T(hits)) { s.flailHits += hits; s.events.Add(rage ? "flailhitr" : "flailhit"); }
          w.turn = (Or(w.turn, 0)) + om * dt;
          if (w.turn >= PI * 2) { w.turn -= PI * 2; s.events.Add("flailswish"); }
          if (s.t >= (Or(w.hitClean, 0))) { for (var (l_id, i_id) = (new List<double>(w.hit.Keys), 0); i_id < l_id.Count; i_id++) { var id = l_id[i_id]; if (w.hit[id] <= s.t) w.hit.Remove(id); } w.hitClean = s.t + 2; }
          w.hx = h.x; w.hy = h.y;
        }

        // Воздушный змей: each kite flies on its string as in a steady wind. Its base heading turns at `turn` a second toward the
        // nearest foe within `reach` × the string, and the kite goes out to `over` past that foe (no nearer than `near` of the
        // string, no further than all of it); with nobody near, it trails behind the running hero at `trail` of the string, and
        // over a standing hero the wind carries it round at `still` rad/s. Kites after the first fly fanned `fan` apart, and each
        // sways `sway` either side at `swayF` rad/s, so the string sweeps across the crowd. The kite drifts toward its place at
        // `follow` a second and never flies further out than its string. A foe within `line` of the string (from `from` of the
        // way out, past the hand and the hero's own feet, to the kite) or within `r` of the kite is cut: `dmg`, pushed `kb`
        // straight away from the hero, and not cut again by that weapon for `rehit` s (× the cooldown stat). `fear` (Драконий
        // змей): the cut foe takes fright for that long, as from Страшная личина (dreadable, then rests `CONFIG.hero.dread.rest`)
        internal sealed class KiteK { public readonly double follow = 3; public readonly double turn = 3; public readonly double still = 0.9; public readonly double sway = 0.9; public readonly double swayF = 2; public readonly double fan = 0.75; public readonly double reach = 1.35; public readonly double over = 12; public readonly double near = 0.45; public readonly double trail = 0.8; public readonly double r = 7; public readonly double line = 3.5; public readonly double from = 0.15; public readonly double lift = 6; public readonly double fxGap = 0.08; }
        internal static readonly KiteK KITE = new KiteK();
        internal static void kiteAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; double n = Max(1, ws.count); var L = ws.len * st.area * (1 + (Or(st.kiteLen, 0)));   // Летунья: longer strings
          if (!T(w.hit)) w.hit = new Dictionary<double, double>();
          if (double.IsNaN(w.ang)) w.ang = Atan2(-h.dirY, -h.dirX);
          if (!(w.far >= 0)) w.far = L * KITE.trail;
          var tgt = nearestTo(s, h.x, h.y, L * KITE.reach);
          double want = double.NaN; var far = L * KITE.trail;
          if (T(tgt)) { want = Atan2(tgt.y - h.y, tgt.x - h.x); far = Max(L * KITE.near, Min(L, Hypot(tgt.x - h.x, tgt.y - h.y) + KITE.over)); }
          else if (h.moving) want = Atan2(-h.dirY, -h.dirX);   // towed: out the way he came
          if (!double.IsNaN(want)) {
            var e = want - w.ang;
            e = Atan2(Sin(e), Cos(e));
            w.ang += e * Min(1, KITE.turn * dt);
          } else w.ang += KITE.still * dt;   // standing alone: the wind takes it round
          w.far += (far - w.far) * Min(1, KITE.follow * dt);
          double R = Min(L, w.far);
          (double, double) place(double i)
          {
            var a = w.ang + (i - (n - 1) / 2) * KITE.fan + Sin(s.t * KITE.swayF + i * 1.7) * KITE.sway;
            return (h.x + Cos(a) * R, h.y + Sin(a) * R);
          };
          if (!T(w.kites) || double.IsNaN(w.hx) || Hypot(h.x - w.hx, h.y - w.hy) > 30) {   // new, or the hero jumped: up in its place
            w.kites = new List<WeaponKite>();
          }
          while (w.kites.Count < n) { var (x, y) = place(w.kites.Count); w.kites.Add(new WeaponKite { x = x, y = y, fxT = 0 }); }
          if (w.kites.Count > n) w.kites.RemoveRange((int)n, w.kites.Count - (int)n);
          double cuts = 0;
          for (int i = 0; i < n; i++) {
            var k = w.kites[i]; var (px, py) = place(i); double f = Min(1, KITE.follow * dt);
            k.x += (px - k.x) * f; k.y += (py - k.y) * f;
            var dx = k.x - h.x; var dy = k.y - h.y; var d = Or(Hypot(dx, dy), 1);
            if (d > L) { k.x = h.x + dx / d * L; k.y = h.y + dy / d * L; dx = k.x - h.x; dy = k.y - h.y; d = L; }
            var ux = dx / d; var uy = dy / d; var a0 = d * KITE.from;
            forEnemiesNear(s, h.x + dx * 0.6, h.y + dy * 0.6, d * 0.42 + KITE.r, e => {
              if (e.dead || (w.hit.TryGetValue(e.id, out var hv) ? hv : 0) > s.t) return;
              var ex = e.x - h.x; var ey = e.y - h.y; var along = ex * ux + ey * uy; double across = Abs(ex * uy - ey * ux);
              var onKite = Hypot(e.x - k.x, e.y - k.y) < KITE.r + e.r; var onLine = along > a0 && along < d && across < KITE.line + e.r;
              if (!onKite && !onLine) return;
              w.hit[e.id] = s.t + ws.rehit * st.cd;
              var ed = Or(Hypot(ex, ey), 1);
              damageEnemy(s, e, ws.dmg, ex / ed, ey / ed, ws.kb);
              cuts++;
              if (st.kiteSlow > 0 && !e.dead && !e.boss && !e.prop) { e.slowT = Max(Or(e.slowT, 0), st.kiteSlow); e.slowBy = "kite"; s.kiteSlowed++; }   // Летунья: the cut one is slowed
              if (T(ws.fear) && !e.dead && !(e.fearT > 0) && !((Or(e.dreadAt, 0)) > s.t) && dreadable(e, ENEMIES[e.type])) {
                e.fearT = ws.fear; e.dreadAt = s.t + ws.fear + CONFIG.hero.dread.rest; s.kiteFrights++;
                addFx(s, new Fx { type = "fright", x = e.x, y = e.y, r = e.r, foe = e.id, t = 0, life = 0.5 });
                if (!(s.t - s.frightCue < 0.25)) { s.frightCue = s.t; s.events.Add("fright"); }
              }
              if (!(k.fxT > s.t)) {   // a spark where it bit: on the kite, or the point of the string over the foe
                k.fxT = s.t + KITE.fxGap;
                var cx = onKite ? k.x : h.x + ux * Min(d, Max(a0, along)); var cy = onKite ? k.y : h.y + uy * Min(d, Max(a0, along));
                addFx(s, new Fx { type = "kitecut", x = cx, y = cy, vx = -uy, vy = ux, dragon = !!T(ws.fear), t = 0, life = 0.28 });
              }
            });
          }
          if (T(cuts)) { s.kiteCuts += cuts; s.events.Add("kitecut"); }
          if (s.t >= (Or(w.hitClean, 0))) { for (var (l_id, i_id) = (new List<double>(w.hit.Keys), 0); i_id < l_id.Count; i_id++) { var id = l_id[i_id]; if (w.hit[id] <= s.t) w.hit.Remove(id); } w.hitClean = s.t + 2; }
          w.hx = h.x; w.hy = h.y;
        }

        // Сумеречный омут: `open` s to open fully; at the rim it drags `edge` of its pull, an elite `elite` of it; the burst throws
        // the foes out `kb`; `picks`: at most this many foes are weighed as the spot to open on
        internal sealed class WellK { public readonly double open = 0.25; public readonly double edge = 0.45; public readonly double elite = 0.5; public readonly double kb = 50; public readonly double picks = 24; public readonly double healMax = 3; }
        internal static readonly WellK WELL = new WellK();   // `healMax`: the most Перевозчица mends a burst
        // where a pool opens: on a foe on screen within `range` of the hero with the most others within reach of it (the nearer
        // of two alike), not on a pool already open (`avoid`)
        internal static Foe wellSpot(Game s, double R, double range, List<WeaponWell> avoid)
        {
          var h = s.hero; var cand = new List<Foe>();
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.under || e.sleep || e.prop || !inSight(s, e)) continue;
            var dx = e.x - h.x; var dy = e.y - h.y;
            if (dx * dx + dy * dy > range * range || avoid.Exists(p => Hypot(p.x - e.x, p.y - e.y) < R * 1.2)) continue;
            cand.Add(e);
          }
          double step = Max(1, Ceil(cand.Count / WELL.picks));
          Foe best = null; double bn = -1; double bd = 0;
          for (int i = 0; i < cand.Count; i += (int)step) {
            var e = cand[i]; double d = Hypot(e.x - h.x, e.y - h.y);
            double n = 0;
            forEnemiesNear(s, e.x, e.y, R * 0.8, o => { if (!o.prop && !o.sleep) n++; });
            if (n > bn || (n == bn && d < bd)) { best = e; bn = n; bd = d; }
          }
          return best;
        }
        internal static void wellAct(Game s, Weapon w, WNums ws, double dt)
        {
          var st = s.stats;
          if (!T(w.wells)) w.wells = new List<WeaponWell>();
          for (int i = w.wells.Count - 1; i >= 0; i--) {
            var p = w.wells[i]; var k = Min(1, (p.t += dt) / WELL.open);
            if (p.t >= p.life) {   // it closes: a burst on everyone in it
              double caught = 0;
              forEnemiesNear(s, p.x, p.y, p.R, e => {
                var dx = e.x - p.x; var dy = e.y - p.y; var d = Or(Hypot(dx, dy), 1);
                damageEnemy(s, e, ws.burst, dx / d, dy / d, WELL.kb);
                if (e.prop) return;
                caught++;
                if (st.wellSlow > 0 && !e.dead) { e.slowT = Max(Or(e.slowT, 0), st.wellSlow); e.slowBy = "dusk"; }   // Перевозчица: wet through, they wade
              });
              if (st.wellHeal > 0 && T(caught)) {   // Перевозчица: the dark water gives back a little
                var h = s.hero; var hp0 = h.hp;
                h.hp = Min(h.maxHp, h.hp + Min(WELL.healMax, caught * st.wellHeal));
                if (h.hp > hp0) { s.wellHealed += h.hp - hp0; if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 }); }
              }
              if (T(ws.gems)) for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; if (!g.mag && Hypot(g.x - p.x, g.y - p.y) < p.R * 1.2) { g.mag = true; g.age = 0; s.abyssGems++; } }   // Бездна
              addFx(s, new Fx { type = "wellburst", x = p.x, y = p.y, r = p.R, t = 0, life = 0.45, deep = !!T(ws.gems), seed = Floor(s.rng() * 1e6) });
              s.events.Add("wellburst");
              w.wells.RemoveAt(i);
              continue;
            }
            forEnemiesNear(s, p.x, p.y, p.R, e => {   // the pull
              if (e.prop || e.sleep || e.boss || T(ENEMIES[e.type].song)) return;
              var dx = p.x - e.x; var dy = p.y - e.y; double d = Hypot(dx, dy);
              if (d < 1.5) return;
              var v = ws.pull * k * (WELL.edge + (1 - WELL.edge) * Max(0, 1 - d / p.R)) * (e.elite ? WELL.elite : 1);
              double m = Min(v * dt, d - 1);
              e.x += dx / d * m; e.y += dy / d * m;
            });
            if ((p.tick -= dt) <= 0) {   // the sting, a scorch like the holy flame's: it adds to the number over the foe
              p.tick += ws.tick;
              s.softHit = true;
              forEnemiesNear(s, p.x, p.y, p.R, e => damageEnemy(s, e, ws.dmg, 0, 0, 0));
              s.softHit = false;
            }
          }
          if ((w.cd -= dt) > 0) return;
          var R = ws.r * st.area; var n0 = w.wells.Count;
          for (int i = 0; i < ws.count; i++) {
            var e = wellSpot(s, R, ws.range, w.wells);
            if (!T(e)) break;
            w.wells.Add(new WeaponWell { x = e.x, y = e.y, R = R, t = 0, life = ws.life * st.dur, tick = ws.tick, spin = T(i % 2) ? -1 : 1 });
          }
          if (w.wells.Count == n0) { w.cd = 0.2; return; }
          w.cd = ws.cd * st.cd;
          s.wellsOpened += w.wells.Count - n0;
          s.events.Add("wellopen");
        }

        // Жадная лоза: each shoot {id, k, tick, sips, rest, fall, x, y} holds one foe by its id. `k` grows 0 → 1 as it reaches
        // out, then it drinks every tick; let go, it withers back (`fall`) and grows again after `rest`. The hero heals from a
        // cup that refills at `cap` a second, so many shoots drink harder but heal no faster than that
        internal sealed class VineK { public readonly double hold = 0.3; public readonly double fall = 0.3; public readonly double num = 2; public readonly double first = 0.1; public readonly double[] hand = new double[] { 3, -2 }; }
        internal static readonly VineK VINE = new VineK();
        internal static bool vineOk(Foe e)
        {
          return !e.dead && !e.prop && !e.sleep && !e.under && !T(e.blink) && !(e.riseT > 0);
        }
        internal static Foe vinePick(Game s, double x, double y, double R, HashSet<double> held)
        {
          Foe best = null; var bd = Infinity;
          foreach (var free in new[] { true, false }) {   // a free foe first; a big one may take a second shoot when nobody else is near
            forEnemiesNear(s, x, y, R, e => {
              if (!vineOk(e) || free && held.Contains(e.id)) return;
              var d = Hypot(e.x - x, e.y - y) - (e.marked ? 1e3 : 0);   // Знак ловчего's quarry first
              if (d < bd) { bd = d; best = e; }
            });
            if (T(best)) return best;
          }
          return null;
        }
        internal static void vineAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var R = ws.range * st.area; var snap = ws.snap * st.area;
          var hx = h.x + h.facing * VINE.hand[0]; var hy = h.y + VINE.hand[1];
          if (!T(w.vines)) w.vines = new List<WeaponVine>();
          while (w.vines.Count < ws.count) w.vines.Add(new WeaponVine { id = 0, k = 0, tick = 0, sips = 0, rest = w.vines.Count * 0.15, fall = 0, x = hx, y = hy });
          var cap = ws.cap * (1 + st.vineSip); var jump = Or(ws.jump, st.vineJump);   // Травница: drinks more, leaps on
          w.cup = Min(cap, (Nz(w.cup, cap)) + cap * dt);
          var held = new HashSet<double>();
          for (var (l_v, i_v) = (w.vines, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v]; if (T(v.id)) held.Add(v.id); }
          double sips = 0; double heal = 0;
          for (var (l_v, i_v) = (w.vines, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v];
            if (v.fall > 0) v.fall = Max(0, v.fall - dt);
            var e = T(v.id) ? s.enemies.Find(o => o.id == v.id) : null;
            if (T(v.id) && (!T(e) || !vineOk(e) || Hypot(e.x - hx, e.y - hy) > snap)) {   // it lets go: its foe fell, hid or tore free
              var fell = !T(e) || e.dead;
              held.Remove(v.id);
              if (T(e)) { v.x = e.x; v.y = e.y; }
              v.id = 0; v.fall = VINE.fall; v.fk = v.k; v.sips = 0; v.k = 0;
              v.rest = fell && T(jump) ? 0 : ws.rest;
              if (!fell) s.events.Add("vinesnap");
              e = null;
            }
            if (!T(v.id)) {
              if ((v.rest -= dt) > 0) continue;
              e = vinePick(s, hx, hy, R, held);
              if (!T(e)) { v.rest = 0.2; continue; }
              v.id = e.id; v.k = v.fall > 0 && T(jump) ? 0.5 : 0; v.tick = VINE.first; v.sips = 0; v.at = s.t;
              held.Add(e.id); s.vineLatches++;
              s.events.Add("vinelatch");
            }
            v.x = e.x; v.y = e.y;
            if (v.k < 1) { v.k = Min(1, v.k + dt / ws.grow); continue; }
            if (!e.boss) { e.slowT = Max(Or(e.slowT, 0), VINE.hold); e.slowBy = "vine"; }
            if ((v.tick -= dt) > 0) continue;
            v.tick += ws.tick * st.cd;
            var ramp = T(ws.ramp) ? Min(ws.rampMax, 1 + ws.ramp * v.sips) : 1;
            v.sips++; v.sipT = s.t; sips++;
            var gain = h.hp > 0 ? Max(0, Min(ws.sip * (1 + st.vineSip), w.cup, h.maxHp - h.hp)) : 0;   // a fallen hero drinks nothing back (it held off his death)
            if (gain > 0) { h.hp += gain; w.cup -= gain; heal += gain; }
            s.softHit = true; damageEnemy(s, e, ws.dmg * ramp, 0, 0, 0); s.softHit = false;   // a sip: a scorch, its number adds up over the foe
          }
          if (!T(sips)) return;
          s.vineSips += sips; s.vineHealed += heal;
          s.events.Add("vinesip");
          if ((w.healed = (Or(w.healed, 0)) + heal) >= VINE.num) {   // the health it gave back floats up over the hero now and then
            addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Floor(w.healed), heal = true, t = 0, life = 0.7 });
            w.healed -= Floor(w.healed);
          }
        }

        internal static Foe nearestTo(Game s, double x, double y, double r, HashSet<double> skip = null, bool seen = false)
        {
          Foe best = null; var bd = r;
          forEnemiesNear(s, x, y, r, e => {
            if (e.prop || e.sleep || e.thrall != null || e.calm || kntOwn(s, e) || krvOwn(s, e) || (T(skip) && skip.Contains(e.id)) || (T(seen) && !inSight(s, e))) return;
            double d = Hypot(e.x - x, e.y - y);
            if (d < bd) { bd = d; best = e; }
          });
          return best;
        }

    }
}
