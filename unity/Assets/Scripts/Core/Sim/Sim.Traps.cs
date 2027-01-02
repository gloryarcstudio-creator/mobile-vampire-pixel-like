// core.js: Волчий капкан (C224): trapWalker, trapSystem; «Забытые капканы» (C225)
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
            !e.dead && !e.prop && !e.sleep && !e.under && !T(e.illusion) && e.blink == null && e.bub == null && !e.net && !(e.pile > 0) && !(e.riseT > 0) && !T(d.@float) && !T(d.wobble) && !T(d.ghost) && !T(d.dive) && d.egg == null;

        internal static void trapSystem(Game s, double dt)
        {
          var C = CONFIG.hero.trap; var S = CONFIG.snares; var h = s.hero; double lv = s.stats.trap, fy = h.y + CONFIG.bog.foot;
          if (lv > 0 && h.moving && h.fly == null && s.t >= s.trapAt) {
            double x = h.x - h.dirX * C.back, y = fy - h.dirY * C.back;
            bool near = false;
            foreach (var k in s.traps) if (k.armed && !k.wild && Hypot(k.x - x, k.y - y) < C.gap) { near = true; break; }
            if (near) s.trapAt = s.t + 0.25;   // one lies here already: a little further on
            else {
              s.trapAt = s.t + C.every + C.everyPer * (lv - 1);
              s.traps.Add(new Trap { x = x, y = y, t = 0, armed = true, foe = double.NaN, shut = 0, open = 0, bites = 0, dmg = C.dmg + C.dmgPer * (lv - 1), hold = C.hold + C.holdPer * (lv - 1), seed = s.rng() });
              s.trapsSet++; s.events.Add("trapset");
              var armed = s.traps.FindAll(k => k.armed && !k.wild);
              if (armed.Count > C.max) armed[0].dead = true;   // the oldest is gone
            }
          }
          bool wild = snaresOn(s); double R0 = Hypot(s.view.w, s.view.h) / 2 + S.edge, R1 = R0 + S.ring;
          if (wild) {   // «Забытые капканы»: one more old trap out of sight while too few lie round about
            int n = 0;
            foreach (var k in s.traps) if (k.wild && k.armed && !k.dead) n++;
            if (n < S.n) {
              double a = s.rng() * Math.PI * 2, r = Sqrt(R0 * R0 + s.rng() * (R1 * R1 - R0 * R0)), x = h.x + Cos(a) * r, y = fy + Sin(a) * r;
              bool close = false;
              foreach (var k in s.traps) if (!k.dead && Hypot(k.x - x, k.y - y) < S.gap) { close = true; break; }
              if (!close) {
                s.traps.Add(new Trap { x = x, y = y, t = 0, armed = true, wild = true, foe = double.NaN, shut = 0, open = 0, bites = 0, dmg = S.foeDmg, hold = S.foeHold, seed = s.rng() });
                s.snaresLaid++;
              }
            }
          }
          bool gone = false;
          foreach (var k in s.traps) {
            if (k.dead) { gone = true; continue; }
            k.t += dt;
            if (k.wild) {
              double dx = k.x - h.x, dy = k.y - fy;
              if (dx * dx + dy * dy > (R1 + S.drop) * (R1 + S.drop)) { k.dead = true; gone = true; continue; }   // left far behind
              if (!s.snareSeen && Math.Abs(dx) < s.view.w / 2 - 8 && Math.Abs(k.y - h.y) < s.view.h / 2 - 8) { s.snareSeen = true; s.events.Add("snaresee"); }
              if (k.armed && h.fly == null && !(h.dashT > 0) && Hypot(dx, dy) < S.r + h.r * 0.5) {   // the hero has stepped on it: held fast, hurt
                k.armed = false; k.shut = s.t; k.hero = true; k.x = h.x; k.y = fy; s.snaresHero++;   // the jaws shut on his leg
                h.snareT = Max(Or(h.snareT, 0), S.hold); h.pullT = 0;
                if (h.iframes <= 0) hurtHero(s, S.dmg, "snares", k.x, k.y);
                addFx(s, new Fx { type = "trapsnap", x = k.x, y = k.y, t = 0, life = 0.35, seed = k.seed });
                s.events.Add("snarehero");
                continue;
              }
            }
            if (k.armed) {
              if (!k.wild && k.t >= C.life) { k.dead = true; gone = true; s.trapsRusted++; continue; }
              Foe hit = null; double best = 1e9;
              forEnemiesNear(s, k.x, k.y, C.r + 12, e => {
                if (!trapWalker(e, ENEMIES[e.type])) return;
                var d = Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y);
                if (d < (k.wild ? S.r : C.r) + e.r * 0.6 && d < best) { best = d; hit = e; }
              });
              if (hit == null) continue;
              k.armed = false; k.shut = s.t; k.foe = hit.id; k.x = hit.x; k.y = hit.y + hit.r * 0.6;   // the jaws shut on its feet (a big one slipped out at once before)
              if (k.wild) s.snaresFoes++; else s.trapsSprung++;
              var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
              damageEnemy(s, hit, k.dmg, 0, 0, 0);
              s.dmgSrc = src;
              if (k.wild) s.snareKills += s.kills - k0; else s.trapKills += s.kills - k0;
              if (!hit.boss && !hit.dead && k.hold > 0) { hit.trapT = Max(Or(hit.trapT, 0), k.hold); k.held = true; if (!k.wild) s.trapsHeld++; }   // then held fast
              addFx(s, new Fx { type = "trapsnap", x = k.x, y = k.y, t = 0, life = 0.35, seed = k.seed });
              s.events.Add("trapsnap");
            } else if (!T(k.open)) {   // shut on its catch: opens once it is free, fallen or out of its jaws (the hero: once he is loose)
              if (k.hero) { if (!(h.snareT > 0)) k.open = s.t; continue; }
              Foe e = null;
              foreach (var o in s.enemies) if (o.id == k.foe) { e = o; break; }
              if (e == null || e.dead || !(e.trapT > 0) || Hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) > C.slip) { k.open = s.t; if (e != null && !e.dead) e.trapT = 0; }
            } else if (k.wild) { if (s.t - k.open >= S.open) { k.dead = true; gone = true; } }   // an old one is spent: it lies shut a moment and is gone
            else if (s.t - k.open >= C.open) {   // open again: set once more while it has bites left, else gone
              if (++k.bites < C.bites) { k.armed = true; k.foe = double.NaN; k.shut = 0; k.open = 0; k.held = false; k.t = Min(k.t, C.life - C.reset); }
              else { k.dead = true; gone = true; }
            }
          }
          if (gone) s.traps = s.traps.FindAll(k => !k.dead);
        }
    }
}
