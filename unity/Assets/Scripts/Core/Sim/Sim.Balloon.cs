// core.js: Надутая элита (C340): blnable, blnAir, blnStep, blnBlow, blnAim, blnFlat, blnAct, blnBang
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
        static bool blnable(EnemyDef d) => hurlerable(d) && !(T(d.rides) || T(d.rank) || T(d.stove) || T(d.lode) || T(d.lace) || T(d.whistle) || T(d.rink) || T(d.wrap) || T(d.hose) || T(d.mime) || T(d.gaggle) || T(d.plague) || T(d.knife) || T(d.jinn) || T(d.flax));   // Надутая элита: a walker with a skin to stretch
        // Надутая элита. e.blnK 0 … 1: how much air is in her (her size e.r, from e.blnR, and her slowness go by it). e.blnSt: "" as a rule; "ball" taut, waiting
        // for the hero's foot; "kick" flying along e.blnUx, e.blnUy; "aim" and "zip": nobody kicked her, she darts at him, e.blnLeg darts so far. e.blnT: s left
        // in that; e.blnAt when she was last struck; till e.blnFlat she lies flat and takes no air
        static void blnAir(Foe e, double k) { e.blnK = k; e.r = e.blnR * (1 + CONFIG.elite.traits["balloon"].swell * k); }
        static void blnStep(Game s, Foe e, TraitDef Tr, double dt) { if (e.blnK > 0 && !T(e.blnSt) && s.t - e.blnAt > Tr.dry) blnAir(e, Max(0, e.blnK - Tr.leak * dt)); }   // let be, she shrinks
        static void blnBlow(Game s, Foe e, double dmg)   // a blow blows her up
        {
          var Tr = CONFIG.elite.traits["balloon"]; double was = Floor(e.blnK * 4);
          if (s.t < e.blnFlat) return;
          blnAir(e, Min(1, e.blnK + Min(Tr.gulp, dmg / (e.maxHp * Tr.per)))); e.blnAt = s.t;
          double now = Floor(e.blnK * 4);
          if (e.blnK >= 1) { e.blnSt = "ball"; e.blnT = Tr.hold; e.state = null; e.spr = null; e.kbx = e.kby = 0; s.blnFull++; s.events.Add("blnfull"); }
          else if (now > was) s.events.Add("blnpuff" + (int)now);
        }
        static void blnAim(Game s, Foe e, TraitDef Tr)   // the air is on its way out: at him
        {
          var h = s.hero; double d = Or(Hypot(h.x - e.x, h.y - e.y), 1);
          e.blnSt = "aim"; e.blnT = Tr.aim; e.blnLeg++; e.blnUx = (h.x - e.x) / d; e.blnUy = (h.y - e.y) / d; e.blnBit = false;
          s.events.Add("blnhiss");
        }
        static void blnFlat(Game s, Foe e, double t) { blnAir(e, 0); e.blnSt = ""; e.blnT = 0; e.dazeT = Max(Or(e.dazeT, 0), t); e.blnFlat = s.t + t; }
        static void blnAct(Game s, Foe e, double dt)
        {
          var Tr = CONFIG.elite.traits["balloon"]; var h = s.hero; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.kbx = e.kby = 0; e.blnT -= dt;
          if (e.blnSt == "ball") {
            if (d < e.r + h.r + Tr.touch && (h.moving || h.dashT > 0) && !T(h.fly) && h.hp > 0 && !s.over) {   // a kick: the way he runs, and away from him
              double ux = dx / d + h.dirX, uy = dy / d + h.dirY, l = Hypot(ux, uy);
              e.blnUx = l > 0.2 ? ux / l : dx / d; e.blnUy = l > 0.2 ? uy / l : dy / d;
              e.blnSt = "kick"; e.blnT = Tr.fly; s.blnKicks++;
              addFx(s, new Fx { type = "blnkick", x = (e.x + h.x) / 2, y = (e.y + h.y) / 2, ux = e.blnUx, uy = e.blnUy, t = 0, life = 0.4 });
              s.events.Add("blnkick");
            } else if (e.blnT <= 0) { e.blnLeg = 0; blnAim(s, e, Tr); }
            return;
          }
          if (e.blnSt == "aim") { if (e.blnT <= 0) { e.blnSt = "zip"; e.blnT = Tr.leg; s.blnZips++; s.events.Add("blnzip"); } return; }
          bool zip = e.blnSt == "zip"; double v = zip ? Tr.zip * (0.4 + 0.6 * Max(0, e.blnT) / Tr.leg) : Tr.speed * (0.45 + 0.55 * Max(0, e.blnT) / Tr.fly);
          e.x += e.blnUx * v * dt; e.y += e.blnUy * v * dt;
          if (zip) {
            if (!e.blnBit && h.iframes <= 0 && !T(h.fly) && Hypot(e.x - h.x, e.y - h.y) < e.r + h.r) { e.blnBit = true; if (hurtHero(s, e.dmg * Tr.hurt, e.type)) s.blnBites++; }
            if (e.blnT > 0) return;
            blnAir(e, 1 - e.blnLeg / (Tr.legs + 1));
            if (e.blnLeg < Tr.legs) blnAim(s, e, Tr); else { blnFlat(s, e, Tr.tired); s.events.Add("blnflat"); }
            return;
          }
          var src = s.dmgSrc; double k0 = s.kills; var hit = new List<Foe>(); Foe boss = null;
          forEnemiesNear(s, e.x, e.y, e.r + 26, o => {
            if (o == e || o.blnN == s.blnKicks || Hypot(o.x - e.x, o.y - e.y) >= e.r + o.r + 2) return;
            if (o.boss) boss = o; else if (toyHits(o)) hit.Add(o);
          });
          s.dmgSrc = null;
          foreach (var o in hit) {
            double side = (o.x - e.x) * -e.blnUy + (o.y - e.y) * e.blnUx >= 0 ? 1 : -1, nx = e.blnUx * 0.6 - e.blnUy * side * 0.8, ny = e.blnUy * 0.6 + e.blnUx * side * 0.8;
            o.blnN = s.blnKicks; s.blnHits++;
            damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.foe), nx, ny, Tr.kb);
          }
          if (hit.Count > 0) s.events.Add("blnbowl" + (int)(s.blnHits % 2));
          if (boss != null) { s.blnBossed++; damageEnemy(s, boss, e.maxHp * Tr.boss, e.blnUx, e.blnUy, 0); }
          if (boss != null || e.blnT <= 0) {
            blnBang(s, e); blnFlat(s, e, Tr.daze); s.dmgSrc = null; s.pureHit = true;
            damageEnemy(s, e, e.maxHp * Tr.own, 0, 0, 0);
          }
          s.dmgSrc = src; s.blnKills += s.kills - k0;
        }
        static void blnBang(Game s, Foe e)   // she bursts
        {
          var Tr = CONFIG.elite.traits["balloon"]; var src = s.dmgSrc; var L = new List<Foe>();
          e.blnSt = ""; s.blnBangs++;
          addFx(s, new Fx { type = "blnbang", x = e.x, y = e.y, r = Tr.boom, seed = e.id % 97, t = 0, life = 0.7 });
          s.events.Add("blnbang");
          forEnemiesNear(s, e.x, e.y, Tr.boom + 14, o => { if (o != e && toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - e.x, o.y - e.y) < Tr.boom + o.r) L.Add(o); });
          s.dmgSrc = null;
          foreach (var o in L) {
            double dx = o.x - e.x, dy = o.y - e.y, d = Or(Hypot(dx, dy), 1);
            s.blnHits++; o.dazeT = Max(Or(o.dazeT, 0), Tr.reel);
            damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.bang), dx / d, dy / d, Tr.kb);
          }
          s.dmgSrc = src;
        }
    }
}
