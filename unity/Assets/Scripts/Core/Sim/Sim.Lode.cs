// core.js: Железняк (C370): lodAct, lodCall, lodIdle, lodFlip, lodDrop, lodShed, lodSystem, lodStrike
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
        // A beetle grown round a vein of lodestone. States: 'lodcall' (humming, the lanes on the floor), 'lodin' (the iron on its way), 'lodworn' (he walks in it),
        // 'lodflip' (the poles turned about, lanes outward), 'lodbare' (spent); `lodCd` s till he may hum again, `lodN` pieces on him, `lodHad`: he has cast
        // his iron, so next time it must come from the floor. The iron itself is s.lods (LodIron in State.cs)
        const int LOD_KINDS = 6;
        static bool lodStill(Foe e) => T(e.state) && T(ENEMIES[e.type].lode) && e.state != "lodworn";   // humming or spent he stands like a rock
        static (double, double) lodAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double slow)
        {
          var K = ENEMIES[e.type].lode; var h = s.hero;
          if (e.lodCd > 0) e.lodCd -= dt;
          if (!T(e.state)) {
            if (e.lodCd <= 0 && T(slow) && d < K.near && h.hp > 0 && inSight(s, e) && !s.enemies.Exists(o => o != e && !o.dead && (o.state == "lodcall" || o.state == "lodin" || o.state == "lodflip"))) { lodCall(s, e, K); return (0, 0); }
            return (vx, vy);
          }
          if (!T(slow)) return (0, 0);
          e.stateT -= dt;
          if (e.state == "lodworn") {
            if (e.stateT > 0) return (vx * K.pace, vy * K.pace);
            lodFlip(s, e, K);
            return (0, 0);
          }
          e.kbx = e.kby = 0;
          if (e.stateT > 0) return (0, 0);
          if (e.state == "lodcall") {
            double n = 0;
            foreach (var p in s.lods) if (p.own == e.id && p.st == "call") { p.st = "in"; p.t = 0; p.x0 = p.x; p.y0 = p.y; p.dmg = e.dmg * K.hurt; p.n = 0; n++; }
            if (n > 0) { e.state = "lodin"; e.stateT = K.fly + 0.06; s.events.Add("lodfly"); } else lodIdle(s, e, K);
          } else if (e.state == "lodin") {
            if (e.lodN > 0) { e.state = "lodworn"; e.stateT = K.wear; } else lodIdle(s, e, K);
          } else if (e.state == "lodflip") {
            foreach (var p in s.lods) if (p.own == e.id && p.st == "aim") { p.st = "out"; p.t = 0; p.x0 = e.x; p.y0 = e.y + CONFIG.bog.foot; p.dmg = e.dmg * K.hurt; p.n = 0; }
            e.state = "lodbare"; e.stateT = K.spent; e.lodN = 0; e.lodHad = true; s.lodCasts++;
            s.events.Add("lodcast");
          } else { e.state = null; e.lodCd = K.every; }
          return (0, 0);
        }
        static void lodCall(Game s, Foe e, EnemyDefLode K)
        {
          var h = s.hero; double foot = CONFIG.bog.foot, ex = e.x, ey = e.y + foot;
          e.state = "lodcall"; e.stateT = K.hum; s.lodCalls++;
          double m = 0;
          foreach (var p in s.lods) if (p.own == e.id && p.st == "lie") { if (Hypot(p.x - ex, p.y - ey) < K.far) { p.st = "call"; p.t = 0; m++; } else { p.st = "gone"; p.t = 0; } }
          if (m == 0 && !e.lodHad) {   // the first time, or after he hummed in vain: out from under the floor
            double n = K.n + (e.elite ? 2 : 0), a0 = Atan2(h.y + foot - ey, h.x - ex), d0 = Hypot(h.x - ex, h.y + foot - ey);
            for (int i = 0; i < n; i++) {
              double a = a0 + i / n * PI * 2 + (i > 0 ? (s.rng() - 0.5) * 0.5 : 0), q = i > 0 ? K.ring[0] + s.rng() * (K.ring[1] - K.ring[0]) : d0 + K.behind[0] + s.rng() * (K.behind[1] - K.behind[0]);
              double id = ++s.lodSeq;
              s.lods.Add(new LodIron { id = id, own = e.id, k = (s.lodSeq + e.id) % LOD_KINDS, st = "call", t = 0, x = ex + Cos(a) * q, y = ey + Sin(a) * q, x0 = 0, y0 = 0, x1 = 0, y1 = 0, a = s.rng() * 6.28, dmg = 0, n = -1 });
            }
          }
          e.lodHad = false;
          s.events.Add("lodhum");
        }
        static void lodIdle(Game s, Foe e, EnemyDefLode K)   // nothing came
        {
          e.state = "lodbare"; e.stateT = K.vain; s.lodVain++;
          addFx(s, new Fx { type = "lodvain", x = e.x, y = e.y, t = 0, life = 1.4 });
          s.events.Add("lodvain");
        }
        static void lodFlip(Game s, Foe e, EnemyDefLode K)   // the poles about: a lane for each piece, the first one at the hero
        {
          var h = s.hero; double foot = CONFIG.bog.foot, ex = e.x, ey = e.y + foot, a0 = Atan2(h.y + foot - ey, h.x - ex); var L = s.lods.FindAll(p => p.own == e.id && p.st == "worn");
          e.kbx = e.kby = 0; e.state = "lodflip"; e.stateT = K.flip;
          for (int i = 0; i < L.Count; i++) {
            var p = L[i];
            double a = a0 + (double)i / L.Count * PI * 2 + (i > 0 ? (s.rng() - 0.5) * 0.4 : 0), q = K.reach[0] + s.rng() * (K.reach[1] - K.reach[0]);
            p.st = "aim"; p.t = 0; p.x1 = ex + Cos(a) * q; p.y1 = ey + Sin(a) * q;
          }
          s.events.Add("lodflip");
        }
        static void lodDrop(Game s, Foe e)   // he lets go of it where he stands
        {
          double n = 0;
          foreach (var p in s.lods) if (p.own == e.id && (p.st == "worn" || p.st == "aim" || p.st == "call" || p.st == "in")) { if (p.st == "worn" || p.st == "aim") { p.x = e.x + Cos(p.a) * 13; p.y = e.y + CONFIG.bog.foot + Sin(p.a) * 9; } p.st = "lie"; p.t = 0; n++; }
          e.lodN = 0; if (n > 0) e.lodHad = true;
        }
        static void lodShed(Game s, Foe e)   // felled: what he wore falls round him as coins, the rest lies till it rusts away
        {
          double C = ENEMIES[e.type].lode.coin, n = 0;
          foreach (var p in s.lods) if (p.own == e.id) {
            if (p.st == "worn" || p.st == "aim") { s.pickups.Add(new Pickup { kind = "coin", x = e.x + Cos(p.a) * 13, y = e.y + Sin(p.a) * 9, v = C }); p.x = e.x + Cos(p.a) * 13; p.y = e.y + CONFIG.bog.foot + Sin(p.a) * 9; p.st = "gone"; p.t = 0; n++; } else if (p.st != "out" && p.st != "gone") { p.st = "lie"; p.t = 0; }
          }
          e.lodN = 0; s.lodShed += n;
          if (n > 0) s.events.Add("lodshed");
        }
        static void lodSystem(Game s, double dt)
        {
          var K = ENEMIES["lode"].lode; var h = s.hero; double foot = CONFIG.bog.foot;
          bool gone = false;
          foreach (var p in s.lods) {
            var e = s.enemies.Find(o => o.id == p.own && !o.dead);
            p.t += dt;
            if (e == null && p.st != "lie" && p.st != "out" && p.st != "gone") { p.st = "lie"; p.t = 0; }   // swallowed or carried off, he leaves it behind
            if (p.st == "in") {
              double q = Min(1, p.t / K.fly), u = q * q, x = p.x0 + (e.x - p.x0) * u, y = p.y0 + (e.y + foot - p.y0) * u;
              p.a += dt * 16;
              lodStrike(s, p, x, y, e, K);
              if (q >= 1) { p.st = "worn"; p.t = 0; if (!e.dead) { e.lodN++; s.events.Add("lodstick"); addFx(s, new Fx { type = "lodspark", x = e.x, y = e.y, a = Atan2(p.y0 - y, p.x0 - x), t = 0, life = 0.3 }); } }
            } else if (p.st == "out") {
              double q = Min(1, p.t / K.@out), u = 1 - (1 - q) * (1 - q);
              p.a += dt * 16;
              lodStrike(s, p, p.x0 + (p.x1 - p.x0) * u, p.y0 + (p.y1 - p.y0) * u, e, K);
              if (q >= 1) { p.st = "lie"; p.t = 0; s.events.Add("lodclink"); addFx(s, new Fx { type = "puff", x = p.x, y = p.y, r = 4, t = 0, life = 0.35 }); }
            } else if (p.st == "worn" || p.st == "aim") { p.x = e.x; p.y = e.y + foot; } else if (p.st == "gone") { if (p.t >= 0.6) gone = true; } else {
              if (p.st == "lie" && e == null && p.t > K.rust) { p.st = "gone"; p.t = 0; }   // no master: it rusts away
              if ((p.st == "lie" || p.t > 0.35) && p.st != "gone" && h.fly == null && h.hp > 0 && Hypot(h.x - p.x, h.y + foot - p.y) < K.grab) {   // the hero has it
                p.st = "got"; gone = true; s.lodPicked++;
                s.pickups.Add(new Pickup { kind = "coin", x = p.x, y = p.y - foot, v = K.coin });
                addFx(s, new Fx { type = "lodpick", x = p.x, y = p.y, v = p.k, a = p.a, t = 0, life = 0.5 });
                s.events.Add(e != null && !s.lods.Exists(o => o.own == p.own && o.st != "got" && o.st != "gone") ? "lodclean" : "lodpick");
              }
            }
          }
          if (gone) s.lods = s.lods.FindAll(p => p.st != "got" && !(p.st == "gone" && p.t >= 0.6));
        }
        static void lodStrike(Game s, LodIron p, double x, double y, Foe e, EnemyDefLode K)   // from where it was to x, y: whoever is in the way
        {
          var h = s.hero; double ax = p.x, ay = p.y, lx = x - ax, ly = y - ay, l2 = Or(lx * lx + ly * ly, 1e-6), l = Sqrt(l2); var near = new List<Foe>(); var src = s.dmgSrc;
          double off(double qx, double qy) { double q = Max(0, Min(1, ((qx - ax) * lx + (qy - ay) * ly) / l2)); return Hypot(qx - ax - lx * q, qy - ay - ly * q); }
          p.x = x; p.y = y;
          if (h.iframes <= 0 && !(h.dashT > 0) && h.fly == null && h.hp > 0 && off(h.x, h.y + CONFIG.bog.foot) < K.w + 2) {
            s.lodHits++; hurtHero(s, p.dmg, "lode", p.x0, p.y0 - CONFIG.bog.foot);
            s.events.Add("lodhit");
          }
          forEnemiesNear(s, (ax + x) / 2, (ay + y) / 2, l / 2 + K.w + 16, o => { if (o != e && smanPrey(o) && !T(ENEMIES[o.type].thief) && !(s.t - o.lodAt < 0.3) && off(o.x, o.y + o.r * 0.6) < K.w + o.r * 0.5) near.Add(o); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var o in near) {
            if (o.dead) continue;
            double sd = (o.x - ax) * -ly + (o.y - ay) * lx >= 0 ? 1 : -1, nx = lx / l * 0.7 - ly / l * sd * 0.7, ny = ly / l * 0.7 + lx / l * sd * 0.7, k0 = s.kills;
            o.lodAt = s.t; p.n++; s.lodStruck++; s.lodBest = Max(s.lodBest, p.n);
            damageEnemy(s, o, o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.elite : K.foe * enemyHpMul(s) + o.maxHp * K.part, nx, ny, o.boss ? 0 : K.kb);
            if (s.kills > k0) s.lodKills++;
            addFx(s, new Fx { type = "lodspark", x = o.x, y = o.y, a = Atan2(-ly, -lx), t = 0, life = 0.3 });
            if (inSight(s, o)) s.events.Add("lodbonk");
          }
          s.dmgSrc = src;
        }
    }
}
