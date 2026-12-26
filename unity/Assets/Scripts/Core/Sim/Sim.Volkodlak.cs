// core.js: Волкодлак (C343): vlkAct, vlkWolf, vlkMan, vlkFree, vlkGone, vlkDrop, vlkFall, vlkRise, vlkSystem, vlkFly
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
        // The man sticks a knife into a stump, goes over it head first and is a wolf. While the knife is in, the felled wolf gets up again;
        // the hero treads on the stump and the knife flies at its master through whoever stands between.
        // States: 'vlkstick', 'vlkflip', then as a wolf 'vlkcrouch', 'vlkspring', 'vlkrest', 'vlkup' and 'vlkback' (a man once more)
        static (double, double) vlkAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double slow)
        {
          var K = ENEMIES[e.type].knife; var h = s.hero; var P = K.spring;
          if (e.vlkCd > 0) e.vlkCd -= dt;
          if (!T(e.state)) {
            if (e.vlkCd > 0 || !T(slow) || h.hp <= 0 || !inSight(s, e)) return (vx, vy);
            if (!T(e.vlk)) {
              if (d > K.near || d < K.off * 2) return (vx, vy);
              double x = e.x + dx / d * K.off, y = e.y + dy / d * K.off + CONFIG.bog.foot;   // the ground between his feet and the hero's
              if (!vlkFree(s, x, y)) { e.vlkCd = 0.4; return (vx, vy); }
              e.state = "vlkstick"; e.stateT = K.stick; e.cdx = dx / d; e.cdy = dy / d; e.vlkK = ++s.knifeN;
              s.knives.Add(new VlkKnife { id = e.vlkK, of = e.id, x = x, y = y, st = "grow", t = 0, age = 0, falls = 0, lie = 0, bx = 0, by = 0, flip = false, kx = x, ky = y, tx = x, ty = y, n = 0 });
              s.events.Add("vlkstump");
              return (0, 0);
            }
            if (d < P.near) {   // down it goes, its eyes on where he will be
              double hs = h.moving ? CONFIG.hero.speed * Or(s.stats.speed, 1) : 0, t = P.crouch * 0.5 + P.lead;
              double ax = dx + h.dirX * hs * t, ay = dy + h.dirY * hs * t, al = Or(Hypot(ax, ay), 1);
              e.state = "vlkcrouch"; e.stateT = P.crouch; e.cdx = ax / al; e.cdy = ay / al; e.vlkL = Min(P.far, al + P.over);
              s.events.Add("vlkcrouch");
              return (0, 0);
            }
            return (vx, vy);
          }
          if (e.state == "vlkstick") {
            if (!T(slow)) return (0, 0);
            var k = s.knives.Find(q => q.id == e.vlkK); double t0 = e.stateT;
            e.stateT -= dt; e.kbx = e.kby = 0;
            if (k != null && t0 > K.stick * (1 - K.at) && e.stateT <= K.stick * (1 - K.at)) { k.st = "in"; k.t = 0; s.events.Add("vlkstab"); }
            if (e.stateT <= 0) { e.state = "vlkflip"; e.stateT = K.flip; e.under = true; s.events.Add("vlkflip"); }
            return (0, 0);
          }
          if (e.state == "vlkflip") {   // head over heels, right over the knife
            double m = Min(dt, Max(0, e.stateT));
            e.x += e.cdx * K.off * 2 / K.flip * m; e.y += e.cdy * K.off * 2 / K.flip * m; e.kbx = e.kby = 0;
            if ((e.stateT -= dt) <= 0) {
              e.state = null; e.under = false; s.vlkTurns++;
              vlkWolf(e, K); e.hp = e.maxHp;
              addFx(s, new Fx { type = "vlkturn", x = e.x, y = e.y, n = 1, t = 0, life = 0.6 });
              s.events.Add("vlkhowl");
            }
            return (0, 0);
          }
          if (e.state == "vlkcrouch") {
            if (T(slow) && (e.stateT -= dt) <= 0) { e.state = "vlkspring"; e.stateT = e.vlkL / P.speed; s.vlkLeaps++; s.events.Add("vlkspring"); }
            return (0, 0);
          }
          if (e.state == "vlkspring") {
            if ((e.stateT -= dt) <= 0) { e.state = "vlkrest"; e.stateT = P.rest; addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 4, t = 0, life = 0.35 }); }
            return (e.cdx * P.speed * slow, e.cdy * P.speed * slow);
          }
          if ((e.stateT -= dt) <= 0) { var st = e.state; e.state = null; if (st == "vlkrest") e.vlkCd = P.every * (0.85 + s.rng() * 0.3); }   // out of breath, getting up, or himself again
          return (0, 0);
        }
        static void vlkWolf(Foe e, EnemyDefKnife K)
        {
          var def = ENEMIES[e.type];
          e.vlk = 1; e.maxHp *= K.fur; e.hp *= K.fur; e.speed *= K.run / def.speed; e.dmg *= K.bite; e.r = K.r; e.spr = "vlkwolf"; e.vlkCd = K.spring.first;
        }
        static void vlkMan(Game s, Foe e, EnemyDefKnife K)   // the spell has run out
        {
          var def = ENEMIES[e.type];
          e.vlk = 0; e.vlkK = 0; e.maxHp /= K.fur; e.hp /= K.fur; e.speed /= K.run / def.speed; e.dmg /= K.bite; e.r = def.r; e.spr = null; e.vlkCd = K.again;
          e.state = "vlkback"; e.stateT = K.back; s.vlkLapsed++;
          addFx(s, new Fx { type = "vlkturn", x = e.x, y = e.y, n = 0, t = 0, life = 0.6 });
          s.events.Add("vlkman");
        }
        static bool vlkFree(Game s, double x, double y)   // room for a stump
        {
          if (bogAt(s, x, y) != null || (s.hut != null && Hypot(s.hut.x - x, s.hut.y - y) < 44)) return false;
          if ((s.altar != null && Hypot(s.altar.x - x, s.altar.y - y) < 24) || (s.trader != null && Hypot(s.trader.x - x, s.trader.y - y) < 24) || (s.captive != null && Hypot(s.captive.x - x, s.captive.y - y) < 24)) return false;
          return !s.mounds.Exists(m => Hypot(m.x - x, m.y - y) < 24);
        }
        static void vlkGone(Game s, VlkKnife k) { if (k.st == "gone") return; k.st = "gone"; k.t = 0; k.lie = 0; s.events.Add("vlkgone"); }
        static void vlkDrop(Game s, Foe e) { var k = s.knives.Find(q => q.id == e.vlkK); e.vlkK = 0; if (k != null && k.st != "fly") vlkGone(s, k); }
        // out of killEnemy: does it only lie down?
        static bool vlkFall(Game s, Foe e)
        {
          var K = ENEMIES[e.type].knife; var k = s.knives.Find(q => q.id == e.vlkK);
          if (k == null || k.st == "fly") return false;
          if (!T(e.vlk) || k.st != "in" || k.falls >= K.most) { if (T(e.vlk)) s.vlkSpent++; vlkGone(s, k); return false; }
          k.falls++; k.lie = K.lie; k.bx = e.x; k.by = e.y; k.flip = e.cdx < 0;
          e.dead = true; s.vlkFalls++;
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = e.r * 1.2, t = 0, life = 0.4 });
          s.events.Add("vlkfall");
          return true;
        }
        static Foe vlkRise(Game s, VlkKnife k, EnemyDefKnife K)   // up on its feet where it lay
        {
          var e = spawnEnemy(s, "volkodlak", k.bx, k.by);
          s.vlkSeen--; k.lie = 0; k.of = e.id; e.vlkK = k.id;
          vlkWolf(e, K); e.hp = e.maxHp * K.up; e.state = "vlkup"; e.stateT = K.rise; e.cdx = k.flip ? -1 : 1; e.cdy = 0;
          return e;
        }
        static void vlkSystem(Game s, double dt)
        {
          var K = ENEMIES["volkodlak"].knife; var h = s.hero;
          for (int i = 0; i < s.knives.Count; i++) {
            var k = s.knives[i];
            k.t += dt;
            if (k.st == "fly") { vlkFly(s, k, K, dt); continue; }
            if (k.st != "in") continue;
            k.age += dt;
            var e = k.lie > 0 ? null : s.enemies.Find(o => o.id == k.of && !o.dead);
            if (e == null && !(k.lie > 0)) { vlkGone(s, k); continue; }   // gone some other way
            if (h.hp > 0 && !s.over && h.fly == null && Hypot(h.x - k.x, h.y + CONFIG.bog.foot - k.y) < K.grab) {   // his hand on the knife
              k.st = "fly"; k.t = 0; k.kx = k.x; k.ky = k.y - CONFIG.bog.foot; k.tx = e != null ? e.x : k.bx; k.ty = e != null ? e.y : k.by; s.vlkPulls++;
              addFx(s, new Fx { type = "vlkpull", x = k.x, y = k.y, t = 0, life = 0.5 });
              s.events.Add("vlkpull");
              continue;
            }
            if (k.lie > 0) { if ((k.lie -= dt) <= 0) { vlkRise(s, k, K); s.events.Add("vlkrise"); } }
            else if (T(e.vlk) && !T(e.state) && (k.age > K.dur || Hypot(h.x - k.x, h.y - k.y) > K.far)) { vlkMan(s, e, K); vlkGone(s, k); }
          }
          s.knives.RemoveAll(k => k.st == "gone" && k.t > K.fade);
        }
        // the knife on its way: straight at its master, through whoever stands between
        static void vlkFly(Game s, VlkKnife k, EnemyDefKnife K, double dt)
        {
          var e = s.enemies.Find(o => o.id == k.of && !o.dead);
          if (e != null) { k.tx = e.x; k.ty = e.y; }
          double dx = k.tx - k.kx, dy = k.ty - k.ky, d = Hypot(dx, dy), m = Min(d, K.fly * dt), ux = d > 0 ? dx / d : 1, uy = d > 0 ? dy / d : 0; var src = s.dmgSrc; var near = new List<Foe>();
          k.kx += ux * m; k.ky += uy * m;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          bool end = m >= d - 1e-6; double R = end ? K.boom : K.wide;   // home: the blow goes round among those that ran with it
          forEnemiesNear(s, k.kx, k.ky, R + 14, o => { if (o != e && o.vlkHit != k.id && smanPrey(o) && !ENEMIES[o.type].thief && Hypot(o.x - k.kx, o.y - k.ky) < R + o.r * 0.5) near.Add(o); });
          foreach (var o in near) {
            if (o.dead) continue;
            double ox = o.x - k.kx, oy = o.y - k.ky, sd = ox * -uy + oy * ux >= 0 ? 1 : -1, nx = end ? ox : ux * 0.4 - uy * sd, ny = end ? oy : uy * 0.4 + ux * sd, nl = Or(Hypot(nx, ny), 1), k0 = s.kills;
            o.vlkHit = k.id; k.n++; s.vlkCuts++; s.vlkBest = Max(s.vlkBest, k.n);
            damageEnemy(s, o, o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.elite : K.cut * enemyHpMul(s) + o.maxHp * K.part, nx / nl, ny / nl, o.boss ? 0 : K.kb);
            if (s.kills > k0) s.vlkKills++;
            addFx(s, new Fx { type = "vlkcut", x = o.x, y = o.y, a = end ? Atan2(oy, ox) : Atan2(uy, ux), n = k.n, t = 0, life = 0.35 });
            if (inSight(s, o)) s.events.Add("vlkcut" + (int)Min(4, k.n - 1));   // each a note higher
          }
          s.dmgSrc = src;
          if (!end) return;
          if (e == null && k.lie > 0) e = vlkRise(s, k, K);   // it lay where it had fallen
          if (e != null) {
            for (int i = 0; i < K.gems; i++) { double a = (double)i / K.gems * PI * 2 + e.phase; dropGem(s, e.x + Cos(a) * 11, e.y + Sin(a) * 8, K.gem); }
            e.under = false; e.hp = 0; killEnemy(s, e);
          }
          addFx(s, new Fx { type = "vlkdown", x = k.tx, y = k.ty, r = K.boom, n = k.n, t = 0, life = 0.7 });
          s.events.Add("vlkdown");
          k.st = "gone"; k.t = 0; k.lie = 0;
        }
    }
}
