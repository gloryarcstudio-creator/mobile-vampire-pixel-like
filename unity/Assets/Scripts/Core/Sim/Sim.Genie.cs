// core.js: Джинн (C352): jinPalm, jinHop, jinAct, jinAim, jinClap, jinLeft, jinMaster, jinSystem, jinServe, jinPick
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
        // A brass lamp hops after the hero, a genie pours out of it, keeps between him and it, and brings two giant palms together where he will be.
        // Whoever rubs the lamp, the genie out or felled, is his master: three wishes, each what he needs most.
        // States: 'jinshake' (still a lamp, `jin` 0), then out of it (`jin` 1) 'jinout', 'jinclap', 'jinrest'
        internal static bool jinPalm(double cx, double cy, double x, double y, double r, double w) => Abs(x - cx) <= r && Abs(y - cy) <= w;   // between the palms
        internal static double jinHop(Game s, Foe e) => (s.t / ENEMIES["genie"].jinn.hop + e.phase) % 1;   // the lamp's hop: off the ground under 0.55
        static (double, double) jinAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double spd, double slow)
        {
          var J = ENEMIES[e.type].jinn; var h = s.hero; double foot = CONFIG.bog.foot;
          if (e.jinCd > 0) e.jinCd -= dt;
          if (!T(e.jin)) {
            if (e.state == "jinshake") {
              e.kbx = e.kby = 0;
              if (T(slow) && (e.stateT -= dt) <= 0) {
                e.jin = 1; e.jinK = ++s.jinN; e.spr = null; e.state = "jinout"; e.stateT = J.@out; e.speed *= J.fly / ENEMIES[e.type].speed; s.jinOuts++;
                s.jins.Add(new JinLamp { id = e.jinK, of = e.id, x = e.x, y = e.y + foot, st = "out", t = 0, rub = 0, ct = 0, cx = 0, cy = 0, n = 0, wt = 0, w = "", sd = h.x < e.x ? -1 : 1, gx = e.x, gy = e.y });
                s.events.Add("jinout");
              }
              return (0, 0);
            }
            if (e.jinCd <= 0 && T(slow) && d < J.near && h.hp > 0 && inSight(s, e) && vlkFree(s, e.x, e.y + foot)) { e.state = "jinshake"; e.stateT = J.shake; e.cdx = dx / d; s.events.Add("jinshake"); return (0, 0); }
            double hop = jinHop(s, e) < 0.55 ? 1.8 : 0;   // in hops
            return (vx * hop, vy * hop);
          }
          var k = s.jins.Find(o => o.id == e.jinK); if (k == null) return (vx, vy);
          e.cdx = dx / d;
          if (e.state == "jinout") { if ((e.stateT -= dt) <= 0) { e.state = null; e.jinCd = J.begin; } return (0, 0); }
          if (e.state == "jinclap") {
            if (T(slow)) e.stateT -= dt;
            k.ct = Max(1e-3, e.stateT);
            if (e.stateT > J.clap.@lock) { var (x, y) = jinAim(s, J); double m = Min(1, J.clap.follow * dt); k.cx += (x - k.cx) * m; k.cy += (y - k.cy) * m; }
            if (e.stateT <= 0) { jinClap(s, k, e); e.state = "jinrest"; e.stateT = J.rest; }
            return (0, 0);
          }
          if (e.state == "jinrest") { if ((e.stateT -= dt) <= 0) { e.state = null; e.jinCd = J.every * (0.85 + s.rng() * 0.3); } return (0, 0); }
          if (e.jinCd <= 0 && T(slow) && d < J.reach && h.hp > 0 && h.fly == null && !s.over && inSight(s, e)) {
            var (x, y) = jinAim(s, J); e.state = "jinclap"; e.stateT = J.clap.warn; k.ct = J.clap.warn; k.cx = x; k.cy = y;
            s.events.Add("jinup");
            return (0, 0);
          }
          // between the hero and the lamp, as far as his tail lets him
          double tx = k.x - h.x, ty = k.y - foot - h.y, L = Or(Hypot(tx, ty), 1);
          tx = h.x + tx / L * J.keep - k.x; ty = h.y + ty / L * J.keep - k.y + foot;
          double D = Or(Hypot(tx, ty), 1), q = Min(1, J.tail / D), gx = k.x + tx * q - e.x, gy = k.y - foot + ty * q - e.y, g = Or(Hypot(gx, gy), 1), v = Min(spd, g * 3);
          return (gx / g * v, gy / g * v);
        }
        static (double, double) jinAim(Game s, EnemyDefJinn J)   // where the hero will be, on the ground
        {
          var h = s.hero; double v = h.moving ? CONFIG.hero.speed * Or(s.stats.speed, 1) * J.clap.lead : 0;
          return (h.x + h.dirX * v, h.y + CONFIG.bog.foot + h.dirY * v);
        }
        // the palms come together: `e` is the genie who claps (J.clap); null: for the hero (J.wish), and those round about are thrown back
        static void jinClap(Game s, JinLamp k, Foe e)
        {
          var J = ENEMIES["genie"].jinn; var c = J.clap; var w = J.wish; var h = s.hero; bool own = e == null;
          double r = own ? w.r : c.r, W = own ? w.w : c.w, cut = own ? w.cut : c.cut, part = own ? w.part : c.part, elite = own ? w.elite : c.elite, boss = own ? w.boss : c.boss, kb = own ? w.kb : c.kb, stun = own ? w.stun : c.stun;
          double x = k.cx, y = k.cy, k0 = s.kills, R = own ? w.ring : r; var L = new List<Foe>(); var src = s.dmgSrc;
          k.ct = 0; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, x, y, R + 16, o => { if (o.id != k.of && smanPrey(o) && !T(o.blink)) L.Add(o); });
          double n = 0;
          foreach (var o in L) {
            if (o.dead) continue;
            double fy = o.y + o.r * 0.6, ox = o.x - x, oy = fy - y, l = Or(Hypot(ox, oy), 1), m = o.elite ? 0.5 : 1;
            if (jinPalm(x, y, o.x, fy, r + o.r * 0.4, W + o.r * 0.4)) {
              n++;
              damageEnemy(s, o, o.boss ? o.maxHp * boss : o.elite ? o.maxHp * elite : cut * enemyHpMul(s) + o.maxHp * part, ox / l * 0.3, oy >= 0 ? 1 : -1, o.boss ? 0 : kb);
              if (!o.dead && !o.boss) o.dazeT = Max(Or(o.dazeT, 0), stun * m);
            } else if (own && !o.boss && l < w.ring) { o.kbx += ox / l * w.push * m; o.kby += oy / l * w.push * m; o.dazeT = Max(Or(o.dazeT, 0), stun * 0.5 * m); }
          }
          s.dmgSrc = src; s.jinKills += s.kills - k0;
          if (own) { s.jinSmites++; s.jinSmote += n; s.jinBest = Max(s.jinBest, n); }
          else {
            s.jinClaps++; s.jinFoes += n;
            if (h.hp > 0 && !s.over && h.fly == null && h.iframes <= 0 && jinPalm(x, y, h.x, h.y + CONFIG.bog.foot, r, W + h.r * 0.4)) { s.jinHit++; hurtHero(s, e.dmg * c.hurt, e.type); }
          }
          addFx(s, new Fx { type = "jinhit", x = x, y = y, r = r, n = n, v = own ? 1 : 0, seed = (k.id * 7 + s.jinClaps + s.jinSmites) % 97, t = 0, life = 0.5 });
          s.events.Add(own ? "jinsmite" : "jinclap");
        }
        // out of killEnemy: what is left of him is the lamp (a rubbed one goes on in the hero's service)
        static void jinLeft(Game s, Foe e)
        {
          if (!T(e.jin)) { e.jinHis = true; e.jinK = ++s.jinN; s.jins.Add(new JinLamp { id = e.jinK, of = e.id, x = e.x, y = e.y + CONFIG.bog.foot, st = "lie", t = 0, rub = 0, ct = 0, cx = 0, cy = 0, n = 0, wt = 0, w = "", sd = s.hero.x < e.x ? -1 : 1, gx = e.x, gy = e.y }); s.events.Add("jinfall"); return; }
          var k = s.jins.Find(q => q.id == e.jinK);
          if (k != null && k.st == "out") { k.st = "lie"; k.t = 0; k.ct = 0; addFx(s, new Fx { type = "jinpuff", x = e.x, y = e.y, n = 0, t = 0, life = 0.6 }); s.events.Add("jinfall"); }
        }
        static void jinMaster(Game s, JinLamp k, Foe e, EnemyDefJinn J)   // «Слушаю и повинуюсь!»
        {
          var h = s.hero; var P = J.puff;
          k.st = "serve"; k.t = 0; k.ct = 0; k.wt = J.wish.first; k.n = 0; k.w = ""; k.sd = k.x < h.x ? -1 : 1; k.gx = e != null ? e.x : k.x; k.gy = e != null ? e.y : k.y - CONFIG.bog.foot - 8; s.jinRubs++;
          if (e != null) { e.under = false; e.hp = 0; e.jinHis = true; killEnemy(s, e); }   // no foe any more (`jinHis`: he does not fall to pieces)
          h.iframes = Max(h.iframes, J.safe); s.jinSafe = s.t + J.safe;
          forEnemiesNear(s, h.x, h.y, P.r + 14, o => {
            if (!smanPrey(o) || o.boss || T(o.blink)) return;
            double ox = o.x - h.x, oy = o.y - h.y, l = Or(Hypot(ox, oy), 1), m = o.elite ? 0.5 : 1; if (l > P.r + o.r) return;
            o.kbx += ox / l * P.push * m; o.kby += oy / l * P.push * m; o.dazeT = Max(Or(o.dazeT, 0), P.stun * m);
          });
          addFx(s, new Fx { type = "jinpuff", x = k.x, y = k.y, n = 1, t = 0, life = 0.6 });
          s.events.Add("jinserve");
        }
        static void jinSystem(Game s, double dt)
        {
          var J = ENEMIES["genie"].jinn; var W = J.wish; var h = s.hero; double foot = CONFIG.bog.foot;
          for (int i = 0; i < s.jins.Count; i++) {
            var k = s.jins[i];
            k.t += dt;
            if (k.st == "gone") continue;
            if (k.st == "serve") { jinServe(s, k, W, dt); continue; }
            var e = k.st == "out" ? s.enemies.Find(o => o.id == k.of && !o.dead) : null; double D = Hypot(h.x - k.x, h.y + foot - k.y);
            if (k.st == "out" && (e == null || D > J.far)) {   // left behind: he is a lamp again, and hops after the hero
              k.st = "gone"; k.t = 0; k.ct = 0;
              if (e != null) { e.jin = 0; e.jinK = 0; e.state = null; e.jinCd = J.first; e.spr = "genlamp"; e.speed /= J.fly / ENEMIES["genie"].speed; e.x = k.x; e.y = k.y - foot; }
              continue;
            }
            if (k.st == "lie" && k.t > J.lie) { k.st = "gone"; k.t = 0; s.jinLost++; s.events.Add("jingone"); continue; }
            if (D < J.grab && h.hp > 0 && !s.over && h.fly == null) {
              if (k.rub <= 0) s.events.Add("jinrub");
              if ((k.rub += dt) >= J.rub) jinMaster(s, k, e, J);
            } else k.rub = Max(0, k.rub - dt * 2);
          }
          s.jins.RemoveAll(k => k.st == "gone" && k.t > J.bye);
        }
        static void jinServe(Game s, JinLamp k, EnemyDefJinnWish W, double dt)
        {
          var h = s.hero; double foot = CONFIG.bog.foot, m = Min(1, 6 * dt), m2 = Min(1, 4 * dt);
          k.x += (h.x + k.sd * 13 - k.x) * m; k.y += (h.y + foot + 1 - k.y) * m;   // the lamp floats at his side, the genie over it
          k.gx += (h.x + k.sd * 24 - k.gx) * m2; k.gy += (h.y - 20 - k.gy) * m2;
          if (h.hp <= 0 || s.over) return;
          if (T(k.w)) k.ct = Max(1e-3, k.wt - dt);
          if ((k.wt -= dt) > 0) return;
          if (T(k.w)) { jinClap(s, k, null); k.w = ""; k.n++; k.wt = W.every; return; }
          if (k.n >= W.n) { k.st = "gone"; k.t = 0; s.events.Add("jinbye"); addFx(s, new Fx { type = "jinpuff", x = k.x, y = k.y, n = 0, t = 0, life = 0.6 }); return; }
          if (h.hp < h.maxHp * W.low && chMod(s, "potions", 1, (a, v) => a * v) > 0) {   // «Здоровья!»
            double hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + h.maxHp * W.heal); s.jinHealed += h.hp - hp0; s.jinHeals++;
            addFx(s, new Fx { type = "jinwish", x = h.x, y = h.y, v = 0, t = 0, life = 0.9 });
            s.events.Add("jinheal");
          } else if (jinPick(s, k, W)) { k.w = "clap"; k.wt = k.ct = W.warn; s.events.Add("jinup"); return; }   // «Прочь!»
          else {   // «Богатства!»
            s.jinGifts++;
            for (int i = 0; i < W.gems; i++) { double a = i / W.gems * PI * 2 + k.id; dropGem(s, h.x + Cos(a) * 24, h.y + Sin(a) * 17, W.gem); }
            for (int i = 0; i < W.coins; i++) { double a = (i + 0.5) / W.coins * PI * 2 + k.id; s.pickups.Add(new Pickup { kind = "coin", x = h.x + Cos(a) * 17, y = h.y + Sin(a) * 12, v = W.gold[0] + Floor(s.rng() * (W.gold[1] - W.gold[0] + 1)) }); }
            addFx(s, new Fx { type = "jinwish", x = h.x, y = h.y, v = 1, t = 0, life = 0.9 });
            s.events.Add("jingold");
          }
          k.n++; k.wt = W.every;
        }
        static bool jinPick(Game s, JinLamp k, EnemyDefJinnWish W)   // where the crowd is thickest
        {
          var h = s.hero; double best = W.crowd - 1; Foe at = null;
          foreach (var e in s.enemies) {
            double fy = e.y + e.r * 0.6;
            if (!smanPrey(e) || T(e.blink) || Hypot(e.x - h.x, fy - h.y) > W.reach) continue;
            double n = 0;
            forEnemiesNear(s, e.x, fy, W.r + 8, o => { if (smanPrey(o) && !T(o.blink) && jinPalm(e.x, fy, o.x, o.y + o.r * 0.6, W.r, W.w)) n++; });
            if (n > best) { best = n; at = e; }
          }
          if (at == null) return false;
          k.cx = at.x; k.cy = at.y + at.r * 0.6;
          return true;
        }
    }
}
