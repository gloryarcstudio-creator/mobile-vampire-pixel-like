// core.js: Печь-погорелица (C334): stoveAct, stoveDraw, stoveEat, stoveToss, stoveCoal, stoveSpill, stoveBurst, stoveSystem
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Печь-погорелица (ENEMIES.stove.stove): she plods after the hero, `e.face` the way her door looks, opens it (`stovetell`), draws in all that
        // is before her (`stovepull`), shuts it and bakes (`stovebake`), then tosses out the loaves (`stovegive`) or, hungry, spits coals
        // (`stovecoal`); fed up to the chimney she chokes (`stovefull`) and bursts
        static (double, double) stoveAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].stove; var h = s.hero; double to = Atan2(dy, dx);
          void turn(double v) { double a = angDiff(to, e.face); e.face += Max(-v * dt, Min(v * dt, a)); }
          if (!T(e.state)) {
            turn(K.look);
            if ((e.stoveCd -= dt) <= 0 && s.t >= s.stoveT && d < K.near && d > K.least && h.hp > 0 && inSight(s, e) && Abs(angDiff(to, e.face)) < 0.5 && !s.enemies.Any(o => o != e && !o.dead && (o.state == "stovetell" || o.state == "stovepull"))) {
              e.state = "stovetell"; e.stateT = K.tell; s.events.Add("stoveopen");
              return (0, 0);
            }
            return (Cos(e.face) * spd, Sin(e.face) * spd);
          }
          e.stateT -= dt;
          if (e.state == "stovetell") {
            turn(K.look);
            if (e.stateT <= 0) { e.state = "stovepull"; e.stateT = K.draw; e.fedN = 0; s.stoveBreaths++; s.events.Add("stovedraw"); }
          } else if (e.state == "stovepull") {
            turn(K.turn); stoveDraw(s, e, K, dt);
            if (e.state == "stovepull" && e.stateT <= 0) stoveShut(s, e, K);
          } else if (e.state == "stovebake") {
            if (e.stateT > 0) return (0, 0);
            e.stoveI = 0;
            if (e.fedN > 0) { e.state = "stovegive"; e.stoveN = Min(K.loaves, Ceil(e.fedN / K.per)); e.stateT = e.stoveN * K.toss + 0.4; }
            else { e.state = "stovecoal"; e.stoveN = K.coal.n; e.stateT = e.stoveN * K.coal.gap + 0.4; s.stoveHungry++; }
          } else if (e.state == "stovegive" || e.state == "stovecoal") {
            bool give = e.state == "stovegive"; double gap = give ? K.toss : K.coal.gap;
            turn(K.look);
            while (e.stoveI < e.stoveN && e.stateT <= (e.stoveN - 1 - e.stoveI) * gap + 0.4) {
              if (give) stoveToss(s, e, K, e.face + (stoveU(s, e, 0) - 0.5) * 1.5, e.fedXp / (e.stoveN - e.stoveI)); else stoveCoal(s, e, K);
              e.stoveI++;
            }
            if (e.stateT <= 0) { e.state = null; e.fedN = 0; e.stoveCd = K.every; s.stoveT = s.t + K.gap; }
          } else if (e.state == "stovefull" && e.stateT <= 0) stoveBurst(s, e, K);
          return (0, 0);
        }
        static double stoveU(Game s, Foe e, double j) => bogHash(s.bogSeed, 6100 + e.id, e.stoveI * 7 + e.fed * 31 + j);
        static void stoveShut(Game s, Foe e, EnemyDefStove K) { e.state = "stovebake"; e.stateT = K.bake; s.events.Add("stoveshut"); }
        static bool stoveSees(Foe e, EnemyDefStove K, double x, double y, double pad)   // before her open door?
        {
          double rx = x - e.x, ry = y - e.y, r = Hypot(rx, ry);
          return r < K.len + pad && (r < e.r + pad || Abs(angDiff(Atan2(ry, rx), e.face)) < K.half + pad / r);
        }
        static void stoveDraw(Game s, Foe e, EnemyDefStove K, double dt)   // the draught: whatever is before her is on its way into the fire
        {
          var h = s.hero; double mx = e.x + Cos(e.face) * K.mouth, my = e.y + Sin(e.face) * K.mouth, w = Max(0, Min((K.draw - e.stateT) / K.ramp, Min(1, e.stateT / 0.25))); var near = new List<Foe>();
          forEnemiesNear(s, e.x, e.y, K.len + 10, o => { if (o != e && edible(o) && o.hurl == null && o.lasso == null && o.thrall == null && !T(ENEMIES[o.type].stove) && stoveSees(e, K, o.x, o.y, o.r * 0.5)) near.Add(o); });
          foreach (var o in near) {
            if (o.dead) continue;
            double v = K.foe[0] + (K.foe[1] - K.foe[0]) * (1 - Min(1, Hypot(o.x - e.x, o.y - e.y) / K.len)), gx = mx - o.x, gy = my - o.y, g = Or(Hypot(gx, gy), 1), m = Min(g, v * w * dt);
            o.x += gx / g * m; o.y += gy / g * m;
            if (g - m < K.grab + o.r * 0.5) { stoveEat(s, e, K, o); if (e.state != "stovepull") return; }
          }
          if (h.hp <= 0 || h.fly != null || h.dashT > 0 || inMortar(s) || s.swap != null || (s.shaft != null && T(s.shaft.ride)) || !stoveSees(e, K, h.x, h.y, 0)) return;
          double hv = K.pull[0] + (K.pull[1] - K.pull[0]) * (1 - Min(1, Hypot(h.x - e.x, h.y - e.y) / K.len)), qx = mx - h.x, qy = my - h.y, q = Or(Hypot(qx, qy), 1), n = Min(q, hv * w * dt);
          h.x += qx / q * n; h.y += qy / q * n;
          if (q - n < K.grab + h.r && h.iframes <= 0) {   // too close: she burns her tongue on him
            if (hurtHero(s, e.dmg * K.bite, e.type, e.x, e.y)) { s.stoveBites++; s.events.Add("stovebite"); }
            s.stoveSpit = new GatePrize { x = Cos(e.face), y = Sin(e.face), t = K.spit };
            stoveShut(s, e, K);
          }
        }
        static void stoveEat(Game s, Foe e, EnemyDefStove K, Foe o)
        {
          var src = s.dmgSrc; double was = e.fed;
          e.fed += o.r >= K.big ? 2 : 1; e.fedN += e.fed - was; e.fedXp += o.xp * K.back; s.stoveEaten++;
          o.baked = true; o.swallowed = true; o.burst = true;   // no crystal, no blast: it all goes into the dough
          addFx(s, new Fx { type = "stovegulp", x = o.x, y = o.y, tx = e.x + Cos(e.face) * 8, ty = e.y + 2.5 + Sin(e.face) * 4.5, sprite = Or(o.spr, ENEMIES[o.type].sprite), flip = s.hero.x < o.x, t = 0, life = 0.24 });
          s.events.Add("stovegulp" + JsNum.ToString(Min(3, Floor(e.fed / K.need * 4))));
          s.dmgSrc = null; killEnemy(s, o); s.dmgSrc = src;
          if (e.fed >= K.need) { e.state = "stovefull"; e.stateT = K.choke; s.events.Add("stovefull"); }
        }
        static void stoveToss(Game s, Foe e, EnemyDefStove K, double a, double v)   // a loaf, hot from the oven, and the crystals baked into it
        {
          double d = K.land[0] + stoveU(s, e, 1) * (K.land[1] - K.land[0]);
          e.fedXp = Max(0, e.fedXp - v); s.stoveBaked++;
          s.stoveAir.Add(new StoveBit { k = "loaf", x0 = e.x + Cos(e.face) * 8, y0 = e.y - 5, x = e.x + Cos(a) * d, y = e.y + Sin(a) * d, t = 0, life = K.fly, v = v, dmg = 0 });
          s.events.Add("stoveloaf");
        }
        static void stoveCoal(Game s, Foe e, EnemyDefStove K)   // nothing to eat: a hot coal at him, the first where he stands, the rest about him
        {
          var C = K.coal; var h = s.hero; double a = stoveU(s, e, 2) * PI * 2, d = T(e.stoveI) ? C.wide * (0.5 + 0.5 * stoveU(s, e, 3)) : 0;
          s.stoveCoals++;
          s.stoveAir.Add(new StoveBit { k = "coal", x0 = e.x + Cos(e.face) * 8, y0 = e.y - 5, x = h.x + Cos(a) * d, y = h.y + Sin(a) * d, t = 0, life = C.fly, v = 0, dmg = C.dmg * (e.dmg / ENEMIES[e.type].dmg) });
          s.events.Add("stovespit");
        }
        static void stoveSpill(Game s, Foe e)   // felled, or burst: loaves for all that is still in her, or a feast
        {
          var K = ENEMIES[e.type].stove; double n = e.feast ? K.feast : Or(Min(K.loaves, Ceil(e.fedXp > 0 ? e.fedN / K.per : 0)), e.fedXp > 0 ? 1 : 0);
          for (e.stoveI = 0; e.stoveI < n; e.stoveI++) stoveToss(s, e, K, e.face + e.stoveI / n * PI * 2, e.fedXp / (n - e.stoveI));
        }
        static void stoveBurst(Game s, Foe e, EnemyDefStove K)   // brick from brick
        {
          var h = s.hero; var src = s.dmgSrc; var near = new List<Foe>();
          s.stoveFull++; s.dmgSrc = null;
          forEnemiesNear(s, e.x, e.y, K.boomR + 10, o => { if (o != e && !T(o.illusion) && smanPrey(o) && Hypot(o.x - e.x, o.y - e.y) < K.boomR + o.r * 0.5) near.Add(o); });
          foreach (var o in near) {
            if (o.dead) continue;
            double ox = o.x - e.x, oy = o.y - e.y, ol = Or(Hypot(ox, oy), 1), k0 = s.kills;
            s.stoveStruck++; damageEnemy(s, o, K.boom * enemyHpMul(s) * (o.boss ? 0.3 : o.elite ? 0.6 : 1), ox / ol, oy / ol, o.boss ? 0 : K.boomKb);
            if (s.kills > k0) s.stoveKills++;
          }
          if (h.hp > 0 && h.iframes <= 0 && h.fly == null && !(h.dashT > 0) && Hypot(h.x - e.x, h.y - e.y) < K.boomR) { if (hurtHero(s, e.dmg * K.hurt, e.type, e.x, e.y)) s.stoveBurns++; }
          addFx(s, new Fx { type = "stoveburst", x = e.x, y = e.y, r = K.boomR, n = near.Count, t = 0, life = 0.9 });
          s.events.Add("stoveburst");
          if (e.elite) { stoveSpill(s, e); e.fed = 0; e.fedN = 0; e.state = null; e.stoveCd = K.every; s.stoveT = s.t + K.gap; e.hp -= e.maxHp * K.whole; e.flash = 0.12; if (e.hp > 0) { s.dmgSrc = src; return; } }
          e.feast = !e.elite; e.hp = 0; killEnemy(s, e);
          s.dmgSrc = src;
        }
        static void stoveSystem(Game s, double dt)
        {
          var h = s.hero; var K = ENEMIES["stove"].stove; var C = K.coal;
          if (s.stoveSpit != null) {   // out he flies
            var p = s.stoveSpit; double m = Min(dt, p.t) / K.spit * K.far;
            if (h.fly == null) { h.x += p.x * m; h.y += p.y * m; }
            if ((p.t -= dt) <= 0) s.stoveSpit = null;
          }
          for (int i = 0; i < s.stoveAir.Count; i++) {
            var p = s.stoveAir[i];
            if ((p.t += dt) < p.life) continue;
            if (p.k == "loaf") { s.pickups.Add(new Pickup { kind = "loaf", x = p.x, y = p.y }); if (p.v > 0) dropGem(s, p.x + 7, p.y + 2, p.v); s.events.Add("loafland"); continue; }
            var src = s.dmgSrc; var near = new List<Foe>();
            if (h.hp > 0 && h.iframes <= 0 && h.fly == null && !(h.dashT > 0) && Hypot(h.x - p.x, h.y - p.y) < C.r + h.r * 0.6) { if (hurtHero(s, p.dmg, "stove", p.x, p.y)) s.stoveBurns++; }
            forEnemiesNear(s, p.x, p.y, C.r + 10, o => { if (!T(o.illusion) && !T(ENEMIES[o.type].stove) && smanPrey(o) && Hypot(o.x - p.x, o.y - p.y) < C.r + o.r * 0.5) near.Add(o); });
            s.dmgSrc = null;
            foreach (var o in near) if (!o.dead) damageEnemy(s, o, C.foe * enemyHpMul(s) * (o.boss ? 0.3 : 1), 0, 0, 0);
            s.dmgSrc = src;
            addFx(s, new Fx { type = "stovecinder", x = p.x, y = p.y, r = C.r, t = 0, life = 0.5 });
            s.events.Add("coalhit");
          }
          s.stoveAir = s.stoveAir.Where(p => p.t < p.life).ToList();
        }
    }
}
