// core.js: событие «Карусель на льду» (C378): krsWrap, krsPrey, krsSled, krsPush, krsPlace, krsLean, krsStrike, krsSweep, krsLane, krsLap, krsRiders, krsSystem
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
        // Карусель на льду (maps with `carousel`): a post in the ice, a long pole across it, a sledge on a rope at the far end. He runs round pushing the pole, the sledge flies round and strikes whoever it meets; after
        // `laps` turns the rope slips off the pole and winds round the post: the sledge comes in and in through the crowd, then flies off. The fields of `s.krs`: see State.cs. Placed by a hash of the run's seed (no s.rng)
        static double krsWrap(double d) => d - PI * 2 * Round(d / (PI * 2));
        static bool krsPrey(Foe e) => smanPrey(e) && !T(e.blink) && !T(e.illusion) && e.lasso == null && e.hurl == null;
        internal static (double, double) krsSled(Krs k)   // where the sledge is
        {
          var C = CONFIG.carousel;
          if (k.st == "fly") return (k.sx + k.ux * k.d, k.sy + k.uy * k.d);
          return (k.x + Cos(k.a) * k.R, k.y + Sin(k.a) * k.R * C.squash);
        }
        static void krsPush(Game s, Body o, double foot, double pad)   // the post is solid
        {
          var k = s.krs; var C = CONFIG.carousel;
          if (k.st == "gone" || k.t < C.rise * 0.5) return;
          double R = C.body + pad, dx = o.x - k.x, dy = (o.y + foot - k.y) / C.squash, d = Hypot(dx, dy);
          if (d >= R) return;
          if (d < 1e-3) { o.x = k.x + R; return; }
          o.x = k.x + dx * R / d; o.y = k.y - foot + dy * R / d * C.squash;
        }
        static Krs krsPlace(Game s, double n)
        {
          var C = CONFIG.carousel; var h = s.hero; Func<double, double> u = j => bogHash(s.bogSeed, 9100 + n, j); double way = h.moving ? Atan2(h.dirY, h.dirX) : u(1) * PI * 2;
          double x = 0, y = 0;
          for (int i = 0; i < 7; i++) {   // ahead of him first, wider and wider to the sides, till the spot is clear
            double a = way + (u(10 + i) - 0.5) * (1 + i * 0.9), d = C.dist[0] + u(20 + i) * (C.dist[1] - C.dist[0]);
            x = h.x + Cos(a) * d; y = h.y + CONFIG.bog.foot + Sin(a) * d;
            if (!(s.spring != null && Hypot(s.spring.x - x, s.spring.y - y) < 60) && !(s.sman != null && Hypot(s.sman.x - x, s.sman.y - y) < 40)) break;
          }
          return new Krs { n = n, x = x, y = y, t = 0, st = "up", stT = 0, a = Atan2((y - h.y) / C.squash, x - h.x), w = 0, v = 0, R = C.arm + C.rope[0], pa = 0, pw = 0, a0 = 0, R0 = 0, turn = 0, laps = 0, touch = -9, till = 1e9, got = 0, ride = 0, go = 0, sx = x, sy = y, ux = 1, uy = 0, d = 0, air = new List<KrsRing>(), prize = false, seed = u(0) };
        }
        static bool krsLean(Game s, Krs k, double dt)   // he leans on the pole, on whichever half he has run up against: it gives way before him
        {
          var C = CONFIG.carousel; var h = s.hero; double x = h.x - k.x, y = (h.y + CONFIG.bog.foot - k.y) / C.squash, r = Hypot(x, y);
          if (r > Max(C.arm, C.grip) + 3 || r < 1) return false;
          double at = Atan2(y, x), need = Asin(Min(1, C.pad / Max(r, C.pad)));
          for (int half = 0; half < 2; half++) {
            if (r > (half != 0 ? C.grip : C.arm) + 3) continue;
            double d = krsWrap(at - k.a - half * PI);
            if (Abs(d) >= need) continue;
            double da = d - (d >= 0 ? need : -need);
            k.a += da; k.turn += da;
            k.w = Max(-C.max, Min(C.max, k.w + da / dt));
            return true;
          }
          return false;
        }
        static void krsStrike(Game s, Krs k, Foe e, double nx, double ny, int part)   // the sledge, or the pole (part 0), has met this one
        {
          var C = CONFIG.carousel; bool big = e.boss || T(e.elite); double m = part == 0 ? C.knock : e.boss ? (part == 2 ? C.smashBoss : C.boss) : T(e.elite) ? (part == 2 ? C.smashOwn : C.own) : part == 2 ? C.smash : part == 3 ? C.blow : C.hit;
          e.krsAt = s.t + C.again;
          if (part != 0) { if (e.krsGot != k.n) { e.krsGot = k.n; k.got++; } s.krsHits++; addFx(s, new Fx { type = "krshit", x = e.x, y = e.y, r = e.r, n = k.got % 8, t = 0, life = 0.4 }); }
          damageEnemy(s, e, Max(part != 0 && !big ? C.dmg * enemyHpMul(s) : 1, e.maxHp * m), nx, ny, big ? 0 : part != 0 ? C.kb : C.push);
        }
        static void krsSweep(Game s, Krs k)   // whoever stands in the way of it as it goes round
        {
          var C = CONFIG.carousel; double q = Min(1, Abs(k.v) / C.full), dir = k.v < 0 ? -1 : 1;
          if (q < C.least) return;
          var L = new List<Foe>(); forEnemiesNear(s, k.x, k.y, k.R + 18, e => { if (krsPrey(e) && !(e.krsAt > s.t)) L.Add(e); });
          double k0 = s.kills; var src = s.dmgSrc; int hit = 0; s.dmgSrc = null;
          foreach (var e in L) {
            double x = e.x - k.x, y = (e.y + e.r * 0.6 - k.y) / C.squash, r = Or(Hypot(x, y), 1), d = krsWrap(Atan2(y, x) - k.a), al = r * Cos(d), ac = r * Sin(d);
            bool sled = Abs(al - k.R) < C.wide + e.r * 0.5 && Abs(ac) < C.len + e.r * 0.5, pole = !sled && k.st == "stand" && al < C.arm && al > -C.grip && r > C.body + 4 && Abs(ac) < 4 + e.r * 0.5;
            if (!sled && !pole) continue;
            if (sled && k.ride < C.seats && !e.boss && !T(e.elite) && lassoable(e, C.big) && goatFair(e)) {   // scooped up
              e.lasso = new Lasso { ph = "krs", t = 0, m = k.n, i = k.ride++ }; e.under = true; e.kbx = e.kby = 0; e.krsGot = k.n; k.got++; s.krsRid++;
              s.events.Add("krsride"); continue;
            }
            double tx = -y / r * dir, ty = x / r * dir, nx = x / r * 0.6 + tx * 0.8, ny = y / r * 0.6 + ty * 0.8;
            krsStrike(s, k, e, nx, ny, sled ? 1 : 0);
            if (sled) hit++;
            if (e.boss && !e.dead) { k.w *= C.stop; k.v *= C.stop; }
          }
          s.dmgSrc = src; s.krsKills += s.kills - k0;
          if (hit > 0) s.events.Add("krshit");
        }
        internal static (double, double, double, double, int) krsLane(Game s, Krs k, double a, double dir)   // the sledge let go at `a`: whence, whither, how many stand in its way
        {
          var C = CONFIG.carousel; double x = k.x + Cos(a) * C.wind, y = k.y + Sin(a) * C.wind * C.squash, ux = -Sin(a) * dir, uy = Cos(a) * dir * C.squash, l = Hypot(ux, uy); ux /= l; uy /= l;
          int n = 0; foreach (var e in s.enemies) { if (!krsPrey(e)) continue; double dx = e.x - x, dy = e.y - y, q = dx * ux + dy * uy; if (q > 0 && q < C.run && Abs(dx * uy - dy * ux) < C.lane + 4) n++; }
          return (x, y, ux, uy, n);
        }
        static void krsLap(Game s, Krs k)   // once more round
        {
          var C = CONFIG.carousel; var h = s.hero; double dir = k.turn < 0 ? -1 : 1, a = Atan2((h.y + CONFIG.bog.foot - k.y) / C.squash, h.x - k.x) + dir * 1.6; var (x, y) = krsSled(k);
          k.laps++; s.krsLaps++;
          k.air.Add(new KrsRing { x0 = x, y0 = y, x = k.x + Cos(a) * C.snack, y = k.y + Sin(a) * C.snack * C.squash, t = 0 });
          s.events.Add("krslap" + (int)Min(4, k.laps - 1));
          if (k.laps < C.laps) return;
          k.st = "loose"; k.stT = 0; k.pw = k.w; k.a0 = k.a; k.R0 = k.R; k.w = dir * C.free;
          int best = -1; for (int i = 1; i <= 16; i++) { double b = k.a + dir * (C.coils * PI * 2 + i * PI / 8); int n = krsLane(s, k, b, dir).Item5; if (n > best) { best = n; k.go = b; } }
          s.events.Add("krsloose");
        }
        static void krsRiders(Game s, Krs k, bool end)   // those in it go where it goes; at the end they are out of it
        {
          var C = CONFIG.carousel; var (x, y) = krsSled(k); double dir = k.w < 0 ? -1 : 1; bool fly = k.st == "fly"; double tx = fly ? k.ux : -Sin(k.a) * dir, ty = fly ? k.uy : Cos(k.a) * dir * C.squash;
          foreach (var e in s.enemies) {
            if (e.lasso == null || e.lasso.ph != "krs" || e.dead) continue;
            if (end) { e.lasso = null; e.under = false; e.dazeT = Max(Or(e.dazeT, 0), C.daze); continue; }
            double j = 1 - e.lasso.i; e.lasso.t = k.t; e.x = x + tx * j * 6; e.y = y + ty * j * 6 - e.r * 0.6 + 1;
          }
        }
        static void krsSystem(Game s, double dt)
        {
          var C = CONFIG.carousel; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.krs == null) {
            if (s.t < s.krsT) return;
            s.krsT = s.t + C.every;
            if (s.finale && !s.endless) return;
            s.krs = krsPlace(s, ++s.krsN);
            s.events.Add("krsup");
          }
          var k = s.krs;
          k.t += dt; k.stT += dt;
          foreach (var p in k.air) { p.t += dt; if (p.t >= C.toss) { bool eat = chMod(s, "potions", 1, (a, v) => a * v) > 0; s.pickups.Add(eat ? new Pickup { kind = "bagel", x = p.x, y = p.y - foot } : new Pickup { kind = "coin", x = p.x, y = p.y - foot, v = 3 }); } }   // «Без зелий» holds here too
          k.air = k.air.FindAll(p => p.t < C.toss);
          if (k.st == "up") { if (k.stT >= C.rise) { k.st = "stand"; k.stT = 0; k.till = s.t + C.life; } k.pa = k.a; return; }
          if (k.st == "gone") { if (k.stT >= C.gone && k.air.Count == 0) s.krs = null; return; }
          if (k.st == "fly") {
            double q = Min(1, k.stT / C.fly), d = C.run * q * (2 - q), k0 = s.kills; var L = new List<Foe>(); var src = s.dmgSrc; k.d = d; var (x, y) = krsSled(k); krsRiders(s, k, false);
            forEnemiesNear(s, x, y, C.lane + 18, e => { if (krsPrey(e) && !(e.krsAt > s.t) && Hypot(e.x - x, e.y + e.r * 0.6 - y) < C.lane + e.r * 0.6) L.Add(e); });
            s.dmgSrc = null;
            foreach (var e in L) { double sd = (e.x - k.sx) * -k.uy + (e.y - k.sy) * k.ux < 0 ? -1 : 1; krsStrike(s, k, e, k.ux * 0.6 - k.uy * sd * 0.8, k.uy * 0.6 + k.ux * sd * 0.8, 2); }
            if (L.Count > 0) s.events.Add("krshit");
            if (q >= 1) {   // to pieces in a drift
              krsRiders(s, k, true); var N = new List<Foe>();
              forEnemiesNear(s, x, y, C.burst + 14, e => { if (krsPrey(e) && Hypot(e.x - x, e.y + e.r * 0.6 - y) < C.burst) N.Add(e); });
              foreach (var e in N) { double dx = e.x - x, dy = e.y - y, r = Or(Hypot(dx, dy), 1); krsStrike(s, k, e, dx / r, dy / r, 3); }
              addFx(s, new Fx { type = "krsburst", x = x, y = y, r = C.burst, seed = k.seed, t = 0, life = 0.9 });
              s.events.Add("krsburst");
              k.st = "gone"; k.stT = 0; s.krsDone++; s.krsBest = Max(s.krsBest, k.got); k.prize = k.got >= C.need;
              s.pickups.Add(k.prize ? new Pickup { kind = "chest", x = k.x, y = k.y + 12 - foot, v = C.coin } : new Pickup { kind = "coin", x = k.x, y = k.y + 12 - foot, v = C.coin });
              if (k.prize) s.events.Add("krsgift");
            }
            s.dmgSrc = src; s.krsKills += s.kills - k0;
            return;
          }
          double a0 = k.w * dt; k.a += a0; k.turn += a0;
          if (k.st == "loose") {   // off the pole, the rope winds round the post: in and in, faster and faster, then away, where they are thickest
            double dir = k.w < 0 ? -1 : 1; k.v = k.w; k.pa += k.pw * dt; k.pw *= Exp(-C.drag * dt); s.krsTmp = s.t + C.hold;
            k.R = k.R0 + (C.wind - k.R0) * Min(1, (k.a - k.a0) * dir / (C.coils * PI * 2)); k.w = dir * Min(C.spin, C.free * k.R0 / k.R);
            krsRiders(s, k, false); krsSweep(s, k);
            if ((k.a - k.go) * dir >= 0) { var (x, y, ux, uy, _) = krsLane(s, k, k.go, dir); k.a = k.go; k.sx = x; k.sy = y; k.ux = ux; k.uy = uy; k.d = 0; k.st = "fly"; k.stT = 0; s.events.Add("krsfly"); }
            return;
          }
          bool free = h.hp > 0 && !s.over && !T(h.fly) && mortarFree(s);
          if (free && krsLean(s, k, dt)) {
            if (s.t - k.touch > 1) s.events.Add("krsgrip");
            if (k.touch < 0) s.krsPushed++;
            k.touch = s.t; k.till = Max(k.till, s.t + C.leave); s.krsTmp = s.t + C.hold;
          } else k.w *= Exp(-C.drag * dt);
          k.v += (k.w - k.v) * Min(1, dt * C.ease);
          k.R += (C.arm + C.rope[0] + (C.rope[1] - C.rope[0]) * Min(1, Abs(k.v) / C.full) - k.R) * Min(1, dt * 5);
          k.pa = k.a; krsRiders(s, k, false); krsSweep(s, k);
          if (Abs(k.turn) >= PI * 2 * (k.laps + 1)) krsLap(s, k);
          else if (s.t >= k.till) { krsRiders(s, k, true); k.st = "gone"; k.stT = 0; s.krsLost++; s.krsBest = Max(s.krsBest, k.got); s.events.Add("krsgone"); }
        }
    }
}
