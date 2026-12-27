// core.js: Клубок-путеводник (C348): clewFair, clewAngle, clewSystem, clewDread, clewWay, clewRoll, clewWind, clewFall, clewMiss, clewCatch, clewBack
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
        // Клубок-путеводник: s.clew, the ball that is out (ClewRun in State.cs). s.clewOn: s he is still on the thread
        static bool clewFair(Foe e) => swordFair(e) && !e.prop && !T(e.illusion) && e.state != "hide" && e.state != "sky";
        static double clewAngle(double a) { double T = PI * 2; a = (a + PI) % T; return (a < 0 ? a + T : a) - PI; }
        static void clewSystem(Game s, double dt)
        {
          var K = CONFIG.hero.clew; var h = s.hero; var C = s.clew; double lv = Max(1, s.stats.clew);
          if (s.clewOn > 0) s.clewOn = Max(0, s.clewOn - dt);
          if (s.clewT > 0 && (s.clewT -= dt) <= 0) { s.clewT = 0; s.events.Add("clewready"); }
          if (C == null) {
            if (s.clewT > 0 || h.hp <= 0 || s.over || h.fly != null || (s.shaft != null && T(s.shaft.ride))) return;
            double n = 0;
            forEnemiesNear(s, h.x, h.y, K.near + 20, e => { if (clewFair(e) && Hypot(e.x - h.x, e.y - h.y) < K.near) n++; });
            if (n < K.need && !s.hazards.Exists(z => clewDread(s, K, z))) return;
            double a = clewWay(s, K);
            s.clewT = K.every + K.everyPer * (lv - 1); s.clewOn = K.hold;
            s.clew = new ClewRun { id = ++s.clewN, st = "roll", t = 0, x = h.x, y = h.y, a = a, to = a, ask = K.ask, run = 0, goal = K.len + K.lenPer * (lv - 1), pts = new List<ClewPoint> { new ClewPoint { x = h.x, y = h.y } }, i = 0, n = 0, mend = 0, k = 0, r = K.r, dmg = 0, hit = new List<double>() };
            s.events.Add("clewroll");
            return;
          }
          C.t += dt;
          if (C.st == "back") { clewBack(s, K, C, dt); return; }
          if (C.st == "roll") clewRoll(s, K, C, lv, dt);
          clewWind(s, K, C, lv);
          if (C.st != "lie") return;
          if (C.i >= C.pts.Count) clewCatch(s, K, C, lv);
          else if (C.t > K.wait) { s.clewLost++; addFx(s, new Fx { type = "clewgone", x = C.x, y = C.y, t = 0, life = 0.5 }); s.events.Add("clewgone"); s.clew = null; }
        }
        static bool clewDread(Game s, CfgHeroClew K, Hazard z)   // a shot that will be upon him in a moment
        {
          if (!flyingShot(z)) return false;
          var h = s.hero; double x = h.x - z.x, y = h.y - z.y, v = Hypot(z.vx, z.vy), a = (x * z.vx + y * z.vy) / v;
          return a > 0 && a < v * K.dread + h.r + z.r && Abs(x * z.vy - y * z.vx) / v < h.r + z.r + 1;
        }
        static double clewWay(Game s, CfgHeroClew K)   // which way out: where the fewest stand, his own way if it is all the same
        {
          var h = s.hero; var L = new List<(double x, double y, double w)>(); double hl = Or(Hypot(h.dirX, h.dirY), 1);
          forEnemiesNear(s, h.x, h.y, K.far, e => { double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y); if (d > 1 && d < K.far && clewFair(e)) L.Add((x / d, y / d, (e.boss ? 4 : 1) * (1 - d / K.far))); });
          double best = 0, bq = 1e9;
          for (int i = 0; i < 16; i++) {
            double a = i * PI / 8, ux = Cos(a), uy = Sin(a);
            double q = h.moving ? -K.keep * (ux * h.dirX + uy * h.dirY) / hl : 0;
            foreach (var o in L) { double c = o.x * ux + o.y * uy; q += o.w * ((c > 0.5 ? (c - 0.5) * 2 : 0) + c * K.away); }
            if (q < bq - 1e-9) { bq = q; best = a; }
          }
          return clewAngle(best);
        }
        static readonly double[] CLEWTURN = { 0, 0.5, -0.5, 1, -1 };
        static void clewRoll(Game s, CfgHeroClew K, ClewRun C, double lv, double dt)
        {
          double step = K.v * dt, k0 = s.kills; var src = s.dmgSrc; var L = new List<Foe>();
          if ((C.ask -= step) <= 0) {   // a look ahead
            double bq = 1e9, a0 = C.a; C.ask += K.ask;
            foreach (double q in CLEWTURN) {
              double x = C.x + Cos(a0 + q) * K.look, y = C.y + Sin(a0 + q) * K.look, n = Abs(q) * 0.25;
              forEnemiesNear(s, x, y, K.see, e => { double d = Hypot(e.x - x, e.y - y); if (d < K.see && clewFair(e)) n += (e.boss ? 4 : 1) * (1 - d / K.see); });
              if (n < bq - 1e-9) { bq = n; C.to = clewAngle(a0 + q); }
            }
          }
          C.a = clewAngle(C.a + Max(-K.turn * dt, Min(K.turn * dt, clewAngle(C.to - C.a))));
          double ux = Cos(C.a), uy = Sin(C.a);
          C.x += ux * step; C.y += uy * step; C.run += step;
          if (C.run >= C.pts.Count * K.gap) C.pts.Add(new ClewPoint { x = C.x, y = C.y });
          forEnemiesNear(s, C.x, C.y, K.r + 24, e => { if (clewFair(e) && Hypot(e.x - C.x, e.y - C.y) < K.r + e.r && !C.hit.Contains(e.id)) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {   // out of the way
            double m = ux * (e.y - C.y) - uy * (e.x - C.x) < 0 ? -1 : 1;
            C.hit.Add(e.id); s.clewBump++;
            if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
            damageEnemy(s, e, (K.bump + K.bumpPer * (lv - 1)) * (1 + K.up * s.t / 60), -uy * m, ux * m, K.kb);
          }
          s.dmgSrc = src; s.clewKills += s.kills - k0;
          if (L.Count > 0) s.events.Add("clewbump");
          if (C.run >= C.goal) { C.st = "lie"; C.t = 0; C.pts.Add(new ClewPoint { x = C.x, y = C.y }); s.events.Add("clewlie"); }
        }
        static void clewWind(Game s, CfgHeroClew K, ClewRun C, double lv)   // he is on the thread: it winds itself up in his hand
        {
          var h = s.hero; int n = C.pts.Count; bool on(ClewPoint p) => Hypot(p.x - h.x, p.y - h.y) < K.on;
          if (h.fly != null || h.hp <= 0 || (s.shaft != null && T(s.shaft.ride))) return;
          int j = (int)C.i; while (j < n && !on(C.pts[j])) j++;
          if (j >= n) return;
          int j0 = j; while (j < n && on(C.pts[j])) j++;
          double got = j - j0, hp0 = h.hp;
          C.i = j; C.n += got; s.clewWound += got; s.clewOn = K.hold; if (C.st == "lie") C.t = 0;
          h.hp = Min(h.maxHp, h.hp + got * (K.heal + K.healPer * (lv - 1)) * K.gap / C.goal); C.mend += h.hp - hp0; s.clewMend += h.hp - hp0;
          s.events.Add("clewwind" + ((int)C.n >> 1) % 4);
          forEnemiesNear(s, h.x, h.y, h.r + K.trip + 20, e => { if (Hypot(e.x - h.x, e.y - h.y) < h.r + K.trip + e.r && beadFit(e) && !(e.dazeT > 0)) { clewFall(s, K, e); s.clewTrips++; } });
        }
        static void clewFall(Game s, CfgHeroClew K, Foe e)   // the thread catches it by the feet
        {
          e.dazeT = Max(Or(e.dazeT, 0), e.elite ? K.down / 2 : K.down);
          if (!e.elite) e.downT = e.downL = K.down;
          if (e.state == "cast") { e.state = null; e.actCd = ENEMIES[e.type].ranged.every / 2; }
          addFx(s, new Fx { type = "clewtrip", x = e.x, y = e.y, seed = e.id % 7, t = 0, life = 0.4 });
          if (s.t - s.clewSnd > 0.09) { s.clewSnd = s.t; s.events.Add("clewtrip" + (int)(s.clewTrips % 2)); }
        }
        static void clewMiss(Game s, double fx, double fy)
        {
          var h = s.hero; var K = CONFIG.hero.clew; double x = double.IsNaN(fx) ? 0 : fx - h.x, y = double.IsNaN(fx) ? 0 : fy - h.y, d = Or(Hypot(x, y), 1);
          h.iframes = Max(h.iframes, K.spare); s.clewSpared++;
          addFx(s, new Fx { type = "clewmiss", x = h.x, y = h.y, nx = x / d, ny = y / d, t = 0, life = 0.35 });
          s.events.Add("clewmiss");
        }
        static void clewCatch(Game s, CfgHeroClew K, ClewRun C, double lv)   // all of it in his hand: off it rolls, back over them
        {
          var h = s.hero; double q = Min(1, C.n * K.gap / C.goal);
          C.st = "back"; C.t = 0; C.k = C.pts.Count - 1; C.hit = new List<double>();
          C.r = (K.big[0] + (K.big[1] - K.big[0]) * q) * s.stats.area; C.dmg = (K.dmg + K.dmgPer * (lv - 1)) * (K.least + (1 - K.least) * q) * (1 + K.up * s.t / 60);
          s.clewFull++;
          addFx(s, new Fx { type = "clewcatch", x = C.x, y = C.y, t = 0, life = 0.5 });
          if (C.mend >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(C.mend), heal = true, t = 0, life = 0.7 });
          s.events.Add("clewcatch");
        }
        static void clewBack(Game s, CfgHeroClew K, ClewRun C, double dt)
        {
          var src = s.dmgSrc; double k0 = s.kills; var L = new List<Foe>();
          C.k = Max(0, C.k - K.back * dt / K.gap);
          int j = (int)Floor(C.k); var p = C.pts[j]; var o = C.pts[Math.Min(C.pts.Count - 1, j + 1)]; double q = C.k - j, x = p.x + (o.x - p.x) * q, y = p.y + (o.y - p.y) * q, d = Hypot(x - C.x, y - C.y);
          if (d > 0.01) C.a = Atan2(y - C.y, x - C.x);
          C.x = x; C.y = y;
          double ux = Cos(C.a), uy = Sin(C.a);
          forEnemiesNear(s, x, y, C.r + 24, e => { if (clewFair(e) && Hypot(e.x - x, e.y - y) < C.r + e.r && !C.hit.Contains(e.id)) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            double m = ux * (e.y - y) - uy * (e.x - x) < 0 ? -1 : 1;
            C.hit.Add(e.id); s.clewHit++;
            if (beadFit(e)) clewFall(s, K, e);
            damageEnemy(s, e, C.dmg, (ux - uy * m) * 0.7071, (uy + ux * m) * 0.7071, K.shove);
          }
          s.dmgSrc = src; s.clewKills += s.kills - k0; s.clewBest = Max(s.clewBest, C.hit.Count);
          if (L.Count > 0) s.events.Add("clewhit" + C.hit.Count % 3);
          if (C.k <= 0) { addFx(s, new Fx { type = "clewgone", x = x, y = y, t = 0, life = 0.5 }); s.events.Add("clewend"); s.clew = null; }
        }
    }
}
