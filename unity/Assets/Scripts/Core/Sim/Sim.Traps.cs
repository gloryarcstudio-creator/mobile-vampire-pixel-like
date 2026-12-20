// core.js: Волчий капкан (C224): trapWalker, trapSystem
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
        // Волчий капкан: a trap is set behind the running hero now and then; a walker stepping on an armed one springs it, is
        // wounded (not through a weapon: stays out of the damage report) and held fast (enemySystem: no steps while e.trapT
        // lasts; a guardian only wounded). A sprung trap stays shut on its foe and opens once the foe is free, fallen or knocked out
        static bool trapWalker(Foe e, EnemyDef d) =>
            !e.dead && !e.prop && !e.sleep && !e.under && !T(e.illusion) && e.blink == null && !(e.riseT > 0) && !T(d.@float) && !T(d.wobble) && !T(d.ghost) && !T(d.dive) && d.egg == null;

        internal static void trapSystem(Game s, double dt)
        {
          var C = CONFIG.hero.trap; var h = s.hero; double lv = s.stats.trap, fy = h.y + CONFIG.bog.foot;
          if (lv > 0 && h.moving && h.fly == null && s.t >= s.trapAt) {
            double x = h.x - h.dirX * C.back, y = fy - h.dirY * C.back;
            bool near = false;
            foreach (var k in s.traps) if (k.armed && Hypot(k.x - x, k.y - y) < C.gap) { near = true; break; }
            if (near) s.trapAt = s.t + 0.25;   // one lies here already: a little further on
            else {
              s.trapAt = s.t + C.every + C.everyPer * (lv - 1);
              s.traps.Add(new Trap { x = x, y = y, t = 0, armed = true, foe = double.NaN, shut = 0, open = 0, bites = 0, dmg = C.dmg + C.dmgPer * (lv - 1), hold = C.hold + C.holdPer * (lv - 1), seed = s.rng() });
              s.trapsSet++; s.events.Add("trapset");
              var armed = s.traps.FindAll(k => k.armed);
              if (armed.Count > C.max) armed[0].dead = true;   // the oldest is gone
            }
          }
          bool gone = false;
          foreach (var k in s.traps) {
            if (k.dead) { gone = true; continue; }
            k.t += dt;
            if (k.armed) {
              if (k.t >= C.life) { k.dead = true; gone = true; s.trapsRusted++; continue; }
              Foe hit = null; double best = 1e9;
              forEnemiesNear(s, k.x, k.y, C.r + 12, e => {
                if (!trapWalker(e, ENEMIES[e.type])) return;
                var d = Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y);
                if (d < C.r + e.r * 0.6 && d < best) { best = d; hit = e; }
              });
              if (hit == null) continue;
              k.armed = false; k.shut = s.t; k.foe = hit.id; s.trapsSprung++;
              var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
              damageEnemy(s, hit, k.dmg, 0, 0, 0);
              s.dmgSrc = src; s.trapKills += s.kills - k0;
              if (!hit.boss && !hit.dead) { hit.trapT = Max(Or(hit.trapT, 0), k.hold); k.held = true; s.trapsHeld++; }   // then held fast
              addFx(s, new Fx { type = "trapsnap", x = k.x, y = k.y, t = 0, life = 0.35, seed = k.seed });
              s.events.Add("trapsnap");
            } else if (!T(k.open)) {   // shut on its foe: opens once the foe is free, fallen or out of its jaws
              Foe e = null;
              foreach (var o in s.enemies) if (o.id == k.foe) { e = o; break; }
              if (e == null || e.dead || !(e.trapT > 0) || Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) > C.slip) { k.open = s.t; if (e != null && !e.dead) e.trapT = 0; }
            } else if (s.t - k.open >= C.open) {   // open again: set once more while it has bites left, else gone
              if (++k.bites < C.bites) { k.armed = true; k.foe = double.NaN; k.shut = 0; k.open = 0; k.held = false; k.t = Min(k.t, C.life - C.reset); }
              else { k.dead = true; gone = true; }
            }
          }
          if (gone) s.traps = s.traps.FindAll(k => !k.dead);
        }
    }
}
