// core.js: Элита на ходулях (C367): stlStep, stlOff, stlAim, stlLift, stlAct, stlStomp, stlFall, stlFelled, stlUnder, stlCrush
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
        // Элита на ходулях. e.stlSt: "" on foot; "up" climbing on; "lift" the stilt e.stlI is in the air, from e.stlX, e.stlY to e.stlTx, e.stlTy; "rest" both stand; "sway" one is out
        // from under her, she totters and will fall along e.stlUx, e.stlUy; "off" hopping down. e.stlK: s left in that; e.stlC: steps made; e.stlF: where the two stilts stand, she is
        // midway between them; e.stlCd: s till she climbs on again
        static void stlStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero;
          if (T(e.stlSt)) {   // scared, stolen or carried off: the stilts stay behind
            if (e.fearT > 0 || T(e.lost) || e.under || T(e.blink) || Hypot(e.x - (e.stlF[0].x + e.stlF[1].x) / 2, e.y - (e.stlF[0].y + e.stlF[1].y) / 2) > 12) stlOff(s, e, Tr);
            return;
          }
          if ((e.stlCd -= dt) > 0) return;
          double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), g = Tr.gap / 2;
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || s.over || d > Tr.far || !inSight(s, e)) { e.stlCd = Tr.retry; return; }
          e.stlF = new List<StlFoot> { new StlFoot { x = e.x - dy / d * g, y = e.y + dx / d * g }, new StlFoot { x = e.x + dy / d * g, y = e.y - dx / d * g } };
          e.stlSt = "up"; e.stlK = Tr.up; e.stlC = 0; e.stlI = 0; e.kbx = e.kby = 0; s.stlUps++;
          s.events.Add("stlup");
        }
        static void stlOff(Game s, Foe e, TraitDef Tr)   // the stilts fall away from her
        {
          addFx(s, new Fx { type = "stldrop", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.6 });
          e.stlSt = ""; e.stlCd = Tr.every;
        }
        static void stlAim(Game s, Foe e, TraitDef Tr)   // where the stilt in the air will come down: at the hero, as far as her legs let her
        {
          var h = s.hero; var B = e.stlF[1 - (int)e.stlI]; double d = Hypot(h.x - B.x, h.y - B.y); bool by = d < 2;   // with him right by the other one: beside it, on the side it came from
          double dx = by ? e.stlX - B.x : h.x - B.x, dy = by ? e.stlY - B.y : h.y - B.y, m = Or(Hypot(dx, dy), 1), l = Max(Tr.gap, Min(Tr.reach, d));
          e.stlTx = B.x + dx / m * l; e.stlTy = B.y + dy / m * l;
        }
        static void stlLift(Game s, Foe e, TraitDef Tr)
        {
          var A = e.stlF[(int)e.stlI];
          e.stlSt = "lift"; e.stlK = Tr.lift; e.stlX = A.x; e.stlY = A.y;
          stlAim(s, e, Tr);
          s.events.Add("stllift");
        }
        static void stlAct(Game s, Foe e, double dt)
        {
          var Tr = CONFIG.elite.traits["stilt"]; var h = s.hero; var A = e.stlF[(int)e.stlI]; var B = e.stlF[1 - (int)e.stlI];
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.kbx = e.kby = 0;
          if (e.stlSt == "sway") { if ((e.stlK -= dt) <= 0) stlFall(s, e, Tr); return; }
          if (e.stlSt == "lift" && (h.moving || h.dashT > 0) && !T(h.fly) && h.hp > 0 && !s.over && Hypot(h.x - B.x, h.y - B.y) < Tr.touch + h.r) {   // out from under her
            double m = stlUnder(s, e, Tr, -h.dirX, -h.dirY).Count > stlUnder(s, e, Tr, h.dirX, h.dirY).Count ? -1 : 1;   // ahead of him, or back over the crowd that ran after him
            e.stlSt = "sway"; e.stlK = Tr.sway; e.stlUx = h.dirX * m; e.stlUy = h.dirY * m; s.stlKicks++;
            addFx(s, new Fx { type = "stlkick", x = B.x, y = B.y, ux = h.dirX, uy = h.dirY, seed = e.id % 97, t = 0, life = 0.5 });
            s.events.Add("stlkick");
            return;
          }
          if (e.dazeT > 0 || e.trapT > 0) return;   // stunned: she stands as she is, on one leg if need be
          e.stlK -= dt;
          if (e.stlSt == "lift") {
            if (e.stlK > Tr.@lock) stlAim(s, e, Tr);
            double q = Min(1, 1 - e.stlK / Tr.lift), u = q * q * (3 - 2 * q);
            A.x = e.stlX + (e.stlTx - e.stlX) * u; A.y = e.stlY + (e.stlTy - e.stlY) * u;
          }
          e.x = (A.x + B.x) / 2; e.y = (A.y + B.y) / 2;
          if (e.stlK > 0) return;
          if (e.stlSt == "lift") { stlStomp(s, e, Tr, A); e.stlSt = "rest"; e.stlK = Tr.rest; e.stlI = 1 - e.stlI; e.stlC++; }
          else if (e.stlSt == "off") stlOff(s, e, Tr);
          else if (e.stlC >= Tr.steps || h.hp <= 0 || Hypot(e.x - h.x, e.y - h.y) > Tr.leave) { e.stlSt = "off"; e.stlK = Tr.off; s.events.Add("stloff"); }
          else stlLift(s, e, Tr);
        }
        static void stlStomp(Game s, Foe e, TraitDef Tr, StlFoot A)   // down comes the stilt
        {
          var h = s.hero; var src = s.dmgSrc; double k0 = s.kills; var L = new List<Foe>();
          s.stlSteps++;
          addFx(s, new Fx { type = "stlstomp", x = A.x, y = A.y, r = Tr.r, seed = s.stlSteps * 13 % 97, t = 0, life = 0.45 });
          if (inSight(s, e)) s.events.Add("stlstep" + (int)(s.stlSteps % 2));
          if (h.iframes <= 0 && !T(h.fly) && h.hp > 0 && Hypot(h.x - A.x, h.y - A.y) < Tr.r + h.r * 0.5) { if (hurtHero(s, e.dmg * Tr.hurt, e.type, A.x, A.y)) s.stlStomps++; }
          forEnemiesNear(s, A.x, A.y, Tr.r + 14, o => { if (o != e && toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - A.x, o.y - A.y) < Tr.r + o.r * 0.6) L.Add(o); });
          s.dmgSrc = null;
          foreach (var o in L) {
            double dx = o.x - A.x, dy = o.y - A.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, o, o.maxHp * Tr.foe, dx / d, dy / d, Tr.kb);
          }
          s.dmgSrc = src; s.stlKills += s.kills - k0;
        }
        static void stlFall(Game s, Foe e, TraitDef Tr)   // flat on the ground she goes, and on whoever is there
        {
          var src = s.dmgSrc;
          e.stlSt = "";
          stlCrush(s, e, Tr);
          e.x += e.stlUx * Tr.len * 0.7; e.y += e.stlUy * Tr.len * 0.7; e.kbx = e.kby = 0;
          e.dazeT = Max(Or(e.dazeT, 0), Tr.daze); e.stlCd = Tr.daze + Tr.every;
          s.dmgSrc = null; s.pureHit = true;
          damageEnemy(s, e, e.maxHp * Tr.own, 0, 0, 0);
          s.dmgSrc = src;
        }
        static void stlFelled(Game s, Foe e)   // felled on her stilts: away from him, if he hasn't kicked one out yet
        {
          var h = s.hero; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
          if (e.stlSt != "sway") { e.stlUx = dx / d; e.stlUy = dy / d; }
          e.stlSt = "";
          stlCrush(s, e, CONFIG.elite.traits["stilt"]);
        }
        static List<(Foe o, double m)> stlUnder(Game s, Foe e, TraitDef Tr, double ux, double uy)   // whoever she would come down on, and on which side of the line
        {
          var L = new List<(Foe o, double m)>(); double x = e.x, y = e.y;
          forEnemiesNear(s, x + ux * Tr.len / 2, y + uy * Tr.len / 2, Tr.len / 2 + Tr.half + 14, o => {
            if (o == e || !(toyHits(o) || (o.boss && !o.dead && !o.under)) || o.huskHp > 0) return;
            double dx = o.x - x, dy = o.y - y, a = dx * ux + dy * uy, b = dy * ux - dx * uy;
            if (a > -o.r && a < Tr.len + o.r && Abs(b) < Tr.half + o.r) L.Add((o, b >= 0 ? 1 : -1));
          });
          return L;
        }
        static void stlCrush(Game s, Foe e, TraitDef Tr)
        {
          double ux = e.stlUx, uy = e.stlUy, x = e.x, y = e.y, k0 = s.kills; var src = s.dmgSrc; var L = stlUnder(s, e, Tr, ux, uy);
          s.stlFalls++; s.stlHits += L.Count; s.stlBest = Max(s.stlBest, L.Count);
          addFx(s, new Fx { type = "stlfall", x = x, y = y, ux = ux, uy = uy, r = Tr.len, n = L.Count, seed = e.id % 97, t = 0, life = 1.6 });
          s.events.Add("stlfall");
          s.dmgSrc = null;
          foreach (var (o, m) in L) {
            if (o.dead) continue;
            if (o.boss) { s.stlBossed++; damageEnemy(s, o, e.maxHp * Tr.boss, ux, uy, 0); continue; }
            o.dazeT = Max(Or(o.dazeT, 0), Tr.reel);
            damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.crush), -uy * m, ux * m, Tr.kb);
          }
          s.dmgSrc = src; s.stlKills += s.kills - k0;
        }
    }
}
