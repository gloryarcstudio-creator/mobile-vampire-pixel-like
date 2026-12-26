// core.js: событие «Подкидная доска» (C342): sawFit, sawSeatX, sawSeatY, sawPlace, sawSystem, sawSlam, sawThump, sawSit, sawAir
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
        // Подкидная доска (maps with `seesaw`): a plank over a log, one end down. Common walkers, casters among them, come and sit on the low
        // end; the hero (or an elite, or a guardian) treading on the high one slams it down, and off they fly, onto the heads of the rest. Then its
        // ends change places. Placed by a hash of the run's seed (no s.rng), clear of the samovar and the rick
        internal static bool sawFit(Foe e) => thrallFree(e) && edible(e) && !T(e.state) && !lapBusy(e) && !T(e.ride) && !T(e.den) && !e.calm && !T(e.plg) && !T(e.gan) && !(e.downT > 0) && !(e.swapT > 0) && !(e.chinaT > 0) && !(e.fernT > 0) && hurlerable(ENEMIES[e.type]);
        static double sawSeatX(Seesaw k, int i) => k.x + k.side * (CONFIG.seesaw.half - 4 - i / 2 * CONFIG.seesaw.pitch);
        static double sawSeatY(Seesaw k, int i) => k.y + (i % 2 != 0 ? 0.5 : -0.5) * CONFIG.seesaw.row;
        static Seesaw sawPlace(Game s, double n)
        {
          var C = CONFIG.seesaw; var h = s.hero; Func<double, double> u = j => bogHash(s.bogSeed, 6000 + n, j); double way = h.moving && Abs(h.dirY) > 0.4 ? Sign(h.dirY) : u(1) < 0.5 ? -1 : 1;
          double x = 0, y = 0;
          for (int i = 0; i < 6; i++) {   // ahead of him first, then behind, till the spot is clear
            x = h.x + (u(10 + i) * 2 - 1) * C.aside; y = h.y + CONFIG.bog.foot + (i % 2 != 0 ? -way : way) * (C.dist[0] + u(20 + i) * (C.dist[1] - C.dist[0]));
            if (!(s.samovar != null && Hypot(s.samovar.x - x, s.samovar.y - y) < 60) && !(s.rick != null && Hypot(s.rick.x - x, s.rick.y - y) < 60)) break;
          }
          var seat = new List<double>(); for (int i = 0; i < C.seats; i++) seat.Add(0);
          return new Seesaw { n = n, x = x, y = y, t = 0, st = "up", stT = 0, side = x >= h.x ? 1 : -1, sl = 9, pow = 1, seat = seat, on = 0, was = 0, thrown = 0, kills = 0, flips = 0, prize = null, bait = new SawBait { x = x, y = y, lureR = 0, pull = 1, stop = C.sit * 0.6, lured = 0, saw = true, brawl = true }, seed = u(0) };
        }
        static void sawSystem(Game s, double dt)
        {
          var C = CONFIG.seesaw; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.saw == null && s.t >= s.sawT) {
            s.sawT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            s.saw = sawPlace(s, ++s.sawN);
            s.events.Add("sawup");
          }
          var k = s.saw;
          if (k == null) return;
          k.t += dt; k.stT += dt; k.sl += dt;
          if (k.st == "gone") {
            if (k.prize != null && k.stT >= C.show) { s.pickups.Add(new Pickup { kind = k.prize, x = k.x, y = k.y - foot, v = C.coin }); k.prize = null; }   // up out of the log
            if (k.stT >= C.fade) s.saw = null;
            return;
          }
          if (k.t < C.rise) return;
          k.on = 0;
          for (int i = 0; i < C.seats; i++) {   // whoever fell or was carried off leaves his seat free
            double id = k.seat[i]; var e = id != 0 ? s.enemies.Find(m => m.id == id) : null;
            if (e != null && !e.dead && e.sawI == i + 1 && s.t - e.sawAt < 0.06) { k.on++; continue; }
            if (e != null && e.sawI == i + 1) e.sawI = 0;
            k.seat[i] = 0;
          }
          bool over = k.sl > C.air * 1.2 + 0.1;   // all have come down
          if (over && k.thrown >= C.need) {
            k.st = "gone"; k.stT = 0; k.prize = "chest"; s.sawRich++;
            addFx(s, new Fx { type = "sawend", x = k.x, y = k.y, n = 1, seed = k.seed, t = 0, life = 1.2 });
            s.events.Add("sawrich");
            return;
          }
          if (over && k.t >= C.rise + C.life) {
            k.st = "gone"; k.stT = 0; s.sawLost++;
            addFx(s, new Fx { type = "sawend", x = k.x, y = k.y, n = 0, seed = k.seed, t = 0, life = 1.2 });
            s.events.Add("sawgone");
            return;
          }
          if (k.sl < C.still) return;
          double lx = k.x + k.side * (C.half - 4), hx = k.x - k.side * C.half;
          forEnemiesNear(s, lx, k.y, C.sit + 14, e => {
            if (k.on >= C.seats || e.sawNo > s.t || !sawFit(e) || Hypot(e.x - lx, e.y + e.r * 0.6 - k.y) > C.sit + e.r) return;
            int i = k.seat.IndexOf(0);
            k.seat[i] = e.id; e.sawI = i + 1; e.sawW = 0; e.sawAt = s.t; k.on++;
            s.events.Add("sawsit" + (int)Min(3, Floor((k.on - 1) / 2)));
          });
          Func<double, double, double, bool> tread = (x, y, pad) => Abs(x - hx) < C.step + pad && Abs(y - k.y) < C.step + pad;
          if (h.fly == null && h.hp > 0 && !s.over && tread(h.x, h.y + foot, 0)) { sawSlam(s, k, h.dashT > 0 ? C.dash : 1, hx); sawThump(s, hx, k.y); return; }
          bool big = false;
          forEnemiesNear(s, hx, k.y, C.step + 30, e => { if ((e.elite || e.boss) && smanPrey(e) && !T(e.blink) && tread(e.x, e.y + e.r * 0.6, e.r * 0.4)) big = true; });
          if (big) sawSlam(s, k, C.heavy, hx);
        }
        static void sawSlam(Game s, Seesaw k, double pow, double hx)   // the high end goes down, whoever sits on the other goes up
        {
          var C = CONFIG.seesaw;
          double n = 0;
          for (int i = 0; i < C.seats; i++) {
            double id = k.seat[i], key = (k.flips * 16 + i) * 4; var e = id != 0 ? s.enemies.Find(m => m.id == id) : null; Func<double, double> u = j => bogHash(s.bogSeed, 6100 + k.n, key + j);
            k.seat[i] = 0;
            if (e == null || e.dead || e.sawI != i + 1) continue;
            n++; e.sawI = 0; e.under = true; e.kbx = e.kby = 0; e.slowT = 0;
            e.sawFly = new SawFly { t = 0, air = C.air * (1 + 0.2 * u(0)), x0 = e.x, y0 = e.y, x1 = k.x + k.side * (C.half + C.far[0] + u(1) * (C.far[1] - C.far[0])), y1 = k.y + (u(2) - 0.5) * C.wide - e.r * 0.6, pow = pow, spin = (u(3) < 0.5 ? -1 : 1) * (2 + Floor(u(3) * 97) % 2) };
          }
          addFx(s, new Fx { type = "sawslam", x = hx, y = k.y, n = n, dir = k.side, seed = bogHash(s.bogSeed, 6100 + k.n, 900 + k.flips), t = 0, life = 0.5 });
          k.side = -k.side; k.sl = 0; k.pow = pow; k.was = n; k.on = 0; k.flips++; k.thrown += n; s.sawFlips++; s.sawThrown += n; s.sawBest = Max(s.sawBest, n);
          s.events.Add(n != 0 ? "sawthrow" + (int)Min(2, Floor((n - 1) / 3)) : "sawtap");
        }
        static void sawThump(Game s, double x, double y)   // under his feet the ground jumps: the crowd at his end reels back
        {
          var C = CONFIG.seesaw; var h = s.hero;
          h.iframes = Max(h.iframes, C.safe);
          forEnemiesNear(s, x, y, C.thump + 10, e => {
            if (!smanPrey(e) || e.boss || e.sawI > 0) return;
            double dx = e.x - x, dy = e.y + e.r * 0.6 - y, d = Or(Hypot(dx, dy), 1);
            if (d > C.thump + e.r * 0.5) return;
            double m = C.push * (e.elite ? 0.5 : 1); e.kbx += dx / d * m; e.kby += dy / d * m; e.dazeT = Max(Or(e.dazeT, 0), C.stun * (e.elite ? 0.5 : 1));
          });
        }
        static void sawSit(Game s, Foe e, double dt)   // on the plank: no steps, no bites, no spells
        {
          var C = CONFIG.seesaw; var k = s.saw;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.kbx = e.kby = 0; e.sawAt = s.t;
          int i = (int)e.sawI - 1;
          if (k == null || k.st != "up" || k.seat[i] != e.id) { e.sawI = 0; return; }
          if (s.freezeT > 0) return;
          double q = Min(1, dt * 11);   // (hops up to its place)
          e.x += (sawSeatX(k, i) - e.x) * q; e.y += (sawSeatY(k, i) - e.r * 0.6 - e.y) * q;
          if ((e.sawW += dt) < C.bored) return;
          k.seat[i] = 0; e.sawI = 0; e.sawNo = s.t + C.shy; s.sawBored++;   // tired of waiting
          s.events.Add("sawbored");
        }
        static void sawAir(Game s, Foe e, double dt)   // over the rye, out of reach, and down on somebody's head
        {
          var C = CONFIG.seesaw; var H = e.sawFly;
          if (e.flash > 0) e.flash -= dt;
          H.t += dt;
          double q = Min(1, H.t / H.air);
          e.x = H.x0 + (H.x1 - H.x0) * q; e.y = H.y0 + (H.y1 - H.y0) * q;
          if (q < 1) return;
          e.sawFly = null; e.under = false; e.sawNo = s.t + C.shy; e.dazeT = C.daze;
          var src = s.dmgSrc; double k0 = s.kills, fy = e.y + e.r * 0.6; var L = new List<Foe>(); s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, e.x, e.y, C.land + 24, m => { if (m != e && smanPrey(m) && !(m.sawI > 0) && Hypot(m.x - e.x, m.y + m.r * 0.6 - fy) < C.land + m.r * 0.5) L.Add(m); });
          foreach (var m in L) {
            if (m.dead) continue;
            double dx = m.x - e.x, dy = m.y - e.y, d = Or(Hypot(dx, dy), 1);
            s.sawHits++; s.pureHit = true;
            damageEnemy(s, m, m.maxHp * (m.boss ? C.boss : m.elite ? C.elite : C.under) * H.pow, dx / d, dy / d, m.boss ? 0 : 60);
            if (!m.dead && !m.boss && !m.elite) m.dazeT = Max(Or(m.dazeT, 0), C.daze * 0.5);
          }
          s.pureHit = true; damageEnemy(s, e, e.maxHp * C.foe * H.pow, 0, 0, 0);
          s.dmgSrc = src; s.sawKills += s.kills - k0; if (s.saw != null) s.saw.kills += s.kills - k0;
          addFx(s, new Fx { type = "sawland", x = e.x, y = fy, n = L.Count, seed = (H.x1 * 0.137 + H.y1 * 0.071) % 1, t = 0, life = 0.45 });
          s.events.Add("sawland" + (int)(e.id % 3));
        }
    }
}
