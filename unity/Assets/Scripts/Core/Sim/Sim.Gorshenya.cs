// core.js: Горшеня (C383): crkBusy, crkSystem, crkNear, crkHide, crkRap, crkHold, crkBurst, crkFly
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
        // Горшеня: s.crk, the pot he makes as he walks and hides under (Crock in State.cs); s.crkBits, its sherds. A foe has e.crkP: the time he was under it when it came up to the clay, e.crkAt: s.t of its last rap,
        // e.crkL: the last sherd that struck it
        static bool crkBusy(Game s) { var h = s.hero; return h.hp <= 0 || s.over || slmSafe(s) || h.fly != null || h.pullT > 0 || h.tumT > 0 || s.swap != null || s.chmIn != null || (s.sail != null && T(s.sail.ride) && !T(s.sail.end)) || (s.shaft != null && T(s.shaft.ride)) || emlOn(s); }
        static void crkSystem(Game s, double dt) {
          var K = CONFIG.hero.crock; var h = s.hero; var P = s.crk ??= new Crock { k = 1 - K.first / K.every, need = K.every, st = Floor(3 - 3 * K.first / K.every), on = 0, id = 0, t = 0, n = 0, at = -9, ra = 0, least = 0, wx = 0, wy = 0, hurt = 0, from = -9, safe = -9, go = -9 };
          bool wound = h.hurt > P.hurt + 1e-9;
          P.hurt = h.hurt;
          if (s.crkBits.Count > 0) crkFly(s, K, dt);
          if (T(P.on)) { crkHold(s, K, P, dt); return; }
          if (P.k < 1) {   // the wheel turns as he walks
            P.k = Min(1, P.k + dt * (h.moving ? 1 : K.idle) / P.need);
            double st = P.k >= 1 ? 3 : Floor(P.k * 3); if (st > P.st) { P.st = st; s.events.Add("crkmade" + (st - 1)); if (st > 2) addFx(s, new Fx { type = "crkready", x = h.x, y = h.y, t = 0, life = 0.6 }); }
            return;
          }
          if (crkBusy(s) || h.dashT > 0) return;
          if (wound) crkHide(s, K, P, K.scared);
          else if (s.stillT >= K.stop && crkNear(s, K)) crkHide(s, K, P, K.least);
        }
        static bool crkNear(Game s, CfgHeroCrock K) {   // is there anybody to hide from
          var h = s.hero; int n = 0;
          forEnemiesNear(s, h.x, h.y, h.r + K.near + 34, e => { if (goatFair(e) && Hypot(e.x - h.x, e.y - h.y) - e.r - h.r < K.near) n++; });
          if (n > 0) return true;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < K.near + h.r) return true;
          return false;
        }
        static void crkHide(Game s, CfgHeroCrock K, Crock P, double least) {   // down it comes over him
          var h = s.hero;
          P.on = 1; P.id++; P.t = 0; P.n = 0; P.at = -9; P.least = least; P.wx = P.wy = 0; P.safe = s.t + K.guard; h.iframes = Max(h.iframes, K.guard); h.snareT = 0; h.vx = h.vy = 0;
          if (T(s.latchN)) shakeTicks(s, true);
          s.crkN++; if (least > K.least) s.crkScare++;
          addFx(s, new Fx { type = "crkdrop", x = h.x, y = h.y, t = 0, life = 0.4 });
          s.events.Add("crkdrop");
        }
        static void crkRap(Game s, CfgHeroCrock K, Crock P, double n, double x, double y) {   // a rap on the clay
          var h = s.hero;
          P.n = Min(K.full, P.n + n); P.at = s.t; P.ra = Atan2(y - h.y, x - h.x); s.crkRaps++;
          addFx(s, new Fx { type = "crkrap", x = h.x + Cos(P.ra) * K.r, y = h.y + Sin(P.ra) * K.r * 0.6, a = P.ra, n = n, seed = s.crkRaps % 97, t = 0, life = 0.35 });
          s.events.Add("crkrap" + Min(5, Floor(P.n / K.full * 6)));
        }
        static void crkHold(Game s, CfgHeroCrock K, Crock P, double dt) {
          var h = s.hero;
          P.t += dt; P.safe = s.t + K.guard; h.iframes = Max(h.iframes, K.guard); h.vx = h.vy = 0;
          forEnemiesNear(s, h.x, h.y, K.r + K.reach + 34, e => {
            if (!goatFair(e) || e.lasso != null) return;
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1), R = K.r + e.r * 0.7;
            if (d < R && !e.boss && (lassoKind(ENEMIES[e.type]) || T(ENEMIES[e.type].ghost))) { double p = Min(R - d, 260 * dt); e.x += x / d * p; e.y += y / d * p; }   // round it, not through it
            if (d > K.r + e.r + K.reach || e.luchT > 0 || e.dazeT > 0 || e.fearT > 0 || s.freezeT > 0) return;
            if (e.crkP != P.id) { e.crkP = P.id; e.crkAt = s.t - K.bang * (e.id * 0.618 % 1); }
            if (s.t - e.crkAt >= K.bang) { e.crkAt = s.t; crkRap(s, K, P, e.boss ? K.boss : e.elite ? K.elite : 1, e.x, e.y); }
          });
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < K.r + z.r + 2) { z.dead = true; s.crkShots++; addFx(s, new Fx { type = "crkshot", x = z.x, y = z.y, tx = z.x - h.x, ty = z.y - h.y, t = 0, life = 0.45 }); crkRap(s, K, P, K.shot, z.x, z.y); }
          if (P.n >= K.full || P.t >= K.t || h.dashT > 0 || crkBusy(s) || P.t >= P.least && Hypot(P.wx, P.wy) > 0.2) crkBurst(s, K, P);
        }
        static void crkBurst(Game s, CfgHeroCrock K, Crock P) {
          var h = s.hero; var src = s.dmgSrc; double k0 = s.kills, n = P.n, dmg = (K.dmg + K.per * n) * (1 + K.grow * s.t / 60), r = K.ring + K.ringPer * n; var L = new List<Foe>(); bool full = n >= K.full, own = !(h.dashT > 0) && Hypot(P.wx, P.wy) <= 0.2;
          P.on = 0; P.k = 0; P.st = 0; P.need = K.every * (n >= K.few ? 1 : K.quick + (1 - K.quick) * n / K.few); P.from = s.t; P.safe = s.t + K.guard; P.go = s.t + K.run; h.iframes = Max(h.iframes, K.guard);
          s.crkBest = Max(s.crkBest, n); if (full) s.crkFull++;
          forEnemiesNear(s, h.x, h.y, r + 34, e => { if (goatFair(e) && Hypot(e.x - h.x, e.y - h.y) < r + e.r) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            s.crkHits++; if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
            damageEnemy(s, e, dmg * (e.boss ? K.boss2 : e.elite ? K.big : 1), x / d, y / d, K.kb);
          }
          s.dmgSrc = src; s.crkKills += s.kills - k0;
          foreach (var g in s.gems) if (!g.mag && Hypot(g.x - h.x, g.y - h.y) < K.pull) { g.mag = true; g.age = 0; }
          double m = K.sherds + Floor(K.more * n), a = h.dashT > 0 ? Atan2(h.dashY, h.dashX) : Atan2(P.wy, P.wx);
          for (int i = 0; i < m; i++) s.crkBits.Add(new CrkBit { x = h.x, y = h.y, a = own ? (i + 0.5) / m * PI * 2 : a + ((i + 0.5) / m * 2 - 1) * K.cone, d = 0, dmg = dmg * K.share, leg = ++s.crkLeg, n = 0, k = i % 3, roll = i * 5 % 16 });
          addFx(s, new Fx { type = "crkburst", x = h.x, y = h.y, n = n, r = r, w = full ? 1 : 0, seed = P.id % 97, t = 0, life = 0.55 });
          s.events.Add("crkburst" + (full ? 2 : n * 2 >= K.full ? 1 : 0));
        }
        static void crkFly(Game s, CfgHeroCrock K, double dt) {   // the sherds
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;
          foreach (var C in s.crkBits) {
            double v = K.v * (1.15 - 0.6 * C.d / K.fly), c = Cos(C.a), q = Sin(C.a); var near = new List<Foe>();
            C.x += c * v * dt; C.y += q * v * dt; C.d += v * dt; C.roll += 14 * dt;
            forEnemiesNear(s, C.x, C.y, 40, e => { if (e.crkL != C.leg && goatFair(e) && Hypot(e.x - C.x, e.y - C.y) < 4 + e.r) near.Add(e); });
            foreach (var e in near) {
              if (e.dead || e.under || C.n >= K.through) continue;
              e.crkL = C.leg; C.n++; s.crkCuts++; s.events.Add("crkcut" + s.crkCuts % 2);
              damageEnemy(s, e, C.dmg * (e.boss ? K.boss2 : e.elite ? K.big : 1), c, q, 40);
            }
            if (C.n >= K.through || C.d >= K.fly) { C.d = K.fly; addFx(s, new Fx { type = "crkdust", x = C.x, y = C.y, a = C.a, seed = C.leg % 97, t = 0, life = 0.3 }); }
          }
          s.dmgSrc = src; s.crkKills += s.kills - k0;
          if (s.crkBits.Exists(C => C.d >= K.fly)) s.crkBits = s.crkBits.FindAll(C => C.d < K.fly);
        }
    }
}
