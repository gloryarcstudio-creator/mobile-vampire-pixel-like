// core.js: Избушка на курьих ножках (C315): hutPush, hutHurt, hutNear, hutPlant, hutStride, hutWalk, hutLeave, hutPies, hutSystem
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
        // Избушка на курьих ножках (maps with `hut`): `s.hut` {n, x, y, a, st, stT, ux, uy, feet, leg, stepT, spin, kickT, kicked, kills, pies,
        // air}: st 'come' (it strides up), 'stand' (it turns its door, which looks along `a`, away from the hero), 'down', 'sit' (the door
        // open, pies flying: `air`), 'up', 'go'. `feet`: where each foot is planted (x, y) and, for `leg`, the one in the air, where it
        // is bound for (tx, ty). Placed by a hash of the run's seed
        internal static bool hutSolid(Hut k) => k.st != "come" && k.st != "go";
        static void hutPush(Game s, Body o, double foot, double pad, double dt)
        {
          var k = s.hut;
          if (!hutSolid(k)) return;
          double R = CONFIG.hut.r + pad, dx = o.x - k.x, dy = o.y + foot - k.y, d = Hypot(dx, dy);
          if (d >= R) return;
          double m = k.st == "stand" && k.stT < 0.6 ? Min(R - d, 130 * dt) : R - d, q = d < 0.01 ? 0 : 1 / d;   // just come to a stop, it nudges aside whoever is under it
          o.x += (q != 0 ? dx * q : 1) * m; o.y += dy * q * m;
        }
        static double hutHurt(Game s, Hut k, List<Foe> list, double dmg, double x, double y, double kb, double still)
        {
          var C = CONFIG.hut; var src = s.dmgSrc; double n = 0;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in list) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y - y, d = Or(Hypot(dx, dy), 1);
            n++; damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : kb);
            if (e.dead) { if (!T(e.illusion)) { s.hutKills++; k.kills++; } } else if (still != 0 && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), still * (e.elite ? 0.5 : 1));
          }
          s.dmgSrc = src;
          return n;
        }
        static List<Foe> hutNear(Game s, double x, double y, double r) { var near = new List<Foe>(); forEnemiesNear(s, x, y, r + 8, e => { if (smanPrey(e) && Hypot(e.x - x, e.y + e.r * 0.6 - y) < r + e.r * 0.5) near.Add(e); }); return near; }
        static void hutPlant(Hut k)
        {   // both feet under it, either side of the way the door looks (ox, oy: where each stood till now)
          var C = CONFIG.hut; double px = -Sin(k.a) * C.side, py = Cos(k.a) * C.side; var F = k.feet ?? new List<HutFoot> { new HutFoot { x = k.x - px, y = k.y - py }, new HutFoot { x = k.x + px, y = k.y + py } };
          k.feet = new List<HutFoot> { new HutFoot { x = k.x - px, y = k.y - py, ox = F[0].x, oy = F[0].y }, new HutFoot { x = k.x + px, y = k.y + py, ox = F[1].x, oy = F[1].y } };
        }
        static void hutStride(Hut k)
        {   // the foot in the air: where it will come down
          var C = CONFIG.hut; double L = C.pace * C.step * 1.5, sd = k.leg != 0 ? C.side : -C.side; var f = k.feet[(int)k.leg];
          f.tx = k.x + k.ux * L - k.uy * sd; f.ty = k.y + k.uy * L + k.ux * sd;
        }
        static void hutWalk(Game s, Hut k, double dt)
        {
          var C = CONFIG.hut;
          k.x += k.ux * C.pace * dt; k.y += k.uy * C.pace * dt; k.stepT += dt;
          if (k.stepT < C.step) return;
          var f = k.feet[(int)k.leg]; k.stepT -= C.step; f.x = f.tx; f.y = f.ty;
          s.hutTrod += hutHurt(s, k, hutNear(s, f.x, f.y, C.foot), C.stamp, f.x, f.y, 40, 0.4);
          addFx(s, new Fx { type = "hutstep", x = f.x, y = f.y, t = 0, life = 0.45 });
          s.events.Add("hutstep");
          k.leg = 1 - k.leg; hutStride(k);
        }
        static void hutLeave(Game s, Hut k)
        {   // off over the thickest of the crowd
          var C = CONFIG.hut; double best = -1, a = 0;
          for (int i = 0; i < 16; i++) {
            double b = i * PI / 8, x = Cos(b), y = Sin(b), n = 0;
            foreach (var e in s.enemies) { if (!smanPrey(e)) continue; double dx = e.x - k.x, dy = e.y - k.y, u = dx * x + dy * y; if (u > 0 && u < C.look && Abs(dy * x - dx * y) < C.lane) n++; }
            if (n > best) { best = n; a = b; }
          }
          k.st = "go"; k.stT = 0; k.ux = Cos(a); k.uy = Sin(a); k.stepT = 0; k.leg = 0; hutPlant(k); hutStride(k);
          s.hutBest = Max(s.hutBest, k.kicked); s.events.Add("hutgo");
        }
        public static double hutPies(Hut k) => Min(CONFIG.hut.pies[1], CONFIG.hut.pies[0] + Floor(k.kicked / CONFIG.hut.per));   // how many it has in the oven by now
        static void hutSystem(Game s, double dt)
        {
          var C = CONFIG.hut; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.hut == null && s.t >= s.hutT) {
            s.hutT = s.t + C.every;
            if (s.finale && !s.endless) return;
            double n = ++s.hutN; double u(double j) => bogHash(s.bogSeed, 5600 + n, j); double d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
            double a = h.moving ? Atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * PI * 2;
            if (s.dw != null) for (int i = 0; i < 6 && Hypot(h.x + Cos(a) * d - s.dw.x, h.y + Sin(a) * d - s.dw.y) < 60; i++) a += PI / 3;   // not where the dead tree stands
            double x = h.x + Cos(a) * (d + C.from), y = h.y + foot + Sin(a) * (d + C.from);
            var w = s.hut = new Hut { n = n, x = x, y = y, a = a, st = "come", stT = 0, ux = -Cos(a), uy = -Sin(a), feet = null, leg = 0, stepT = 0, spin = 0, kickT = 0, kicked = 0, kills = 0, pies = 0, air = new List<HutPie>(), seed = u(0) };
            hutPlant(w); hutStride(w);
            s.events.Add("hutup");
          }
          var k = s.hut;
          if (k == null) return;
          k.stT += dt; if (k.kickT > 0) k.kickT = Max(0, k.kickT - dt);
          foreach (var p in k.air) { p.t += dt; if (p.t >= C.fly) s.pickups.Add(new Pickup { kind = "pie", x = p.x, y = p.y }); }
          if (k.air.Count > 0) k.air = k.air.Where(p => p.t < C.fly).ToList();
          double away = Atan2(k.y - h.y - foot, k.x - h.x); double turn(double v) { double d = angDiff(away, k.a), m = Max(-v * dt, Min(v * dt, d)); k.a += m; return Abs(m); }
          if (k.st == "come") {
            turn(4); hutWalk(s, k, dt);
            if (k.stT >= C.from / C.pace) { k.st = "stand"; k.stT = 0; hutPlant(k); s.events.Add("hutstand"); }
          } else if (k.st == "stand") {
            k.spin += turn(C.turn);
            if (k.spin >= C.hop) {   // it shifts its feet, raking the ground with its claws
              k.spin -= C.hop; k.leg = 1 - k.leg; k.kickT = 0.34; hutPlant(k);
              double m = hutHurt(s, k, hutNear(s, k.x, k.y, C.kick), C.claw, k.x, k.y, C.kb, 0.3);
              k.kicked += m; s.hutKicks += m;
              addFx(s, new Fx { type = "hutkick", x = k.x, y = k.y, a = k.a, n = m, t = 0, life = 0.4 });
              s.events.Add(m != 0 ? "hutkick" : "huthop");
            }
            if (h.hp > 0 && k.stT > 0.6 && Hypot(h.x - k.x, h.y + foot - k.y) < C.near && Abs(angDiff(away + PI, k.a)) < C.face) { k.st = "down"; k.stT = 0; k.kickT = 0; hutPlant(k); s.events.Add("hutface"); }
            else if (k.stT >= C.stand) { s.hutLost++; hutLeave(s, k); }
          } else if (k.st == "down") {
            if (k.stT < C.down) return;
            k.st = "sit"; k.stT = 0; k.pies = hutPies(k); s.hutSat++;
            s.hutThumps += hutHurt(s, k, hutNear(s, k.x, k.y, C.boomR), C.boom, k.x, k.y, 60, C.daze);
            addFx(s, new Fx { type = "hutsit", x = k.x, y = k.y, r = C.boomR, t = 0, life = 0.8 });
            s.events.Add("hutsit");
          } else if (k.st == "sit") {
            double @out = Min(k.pies, Floor((k.stT - C.open) / C.gap) + 1), was = Min(k.pies, Floor((k.stT - dt - C.open) / C.gap) + 1);
            for (double i = Max(0, was); i < @out; i++) {   // one more pie, in an arc
              double u(double j) => bogHash(s.bogSeed, 5600 + k.n, 10 + i * 2 + j); double b = k.a + (u(0) - 0.5) * 1.5, d = C.r + 10 + u(1) * 22;
              k.air.Add(new HutPie { x0 = k.x + Cos(k.a) * 12, y0 = k.y + Sin(k.a) * 8 - foot - 4, x = k.x + Cos(b) * d, y = k.y - foot + Sin(b) * d, t = 0 });
              s.events.Add("hutpie");
            }
            if (k.stT >= C.sit) { k.st = "up"; k.stT = 0; s.events.Add("hutrise"); }
          } else if (k.st == "up") { if (k.stT >= C.up) hutLeave(s, k); }
          else {
            double d = angDiff(Atan2(k.uy, k.ux), k.a); k.a += Max(-4 * dt, Min(4 * dt, d));
            hutWalk(s, k, dt);
            if (Hypot(k.x - h.x, k.y - h.y) > C.gone && k.stT > 2 || k.stT > 12) s.hut = null;
          }
        }
    }
}
