// core.js: Шальной ковёр (C298): rideFit, rideSeat, ridePick, rideBoard, rideSystem, carpetAct, rideDrop, rideDown, rugSystem, rugLand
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
        // Шальной ковёр (ENEMIES.carpet.rides). The carpet: `state` null (hovers round the hero, `rideCd` s to its next go), "seek"
        // (slides to the foe `pick`), "load", "fly", "land" (the place `landX`, `landY` is set) or "off" (they hop down). A foe it has
        // taken: `ride` (the carpet's id), `rideP` "up" (hopping on), "on", "off" (hopping down) or "fall" (it was shot down under
        // them), `rideT` s left of that, its seat `rideI` of `rideN`, and `rideX`, `rideY` where it will stand. All that while it
        // is `under`: out of reach and of the crowd
        static double rideKin(EnemyDefRides K, string type) => type switch { "sandling" => K.kin.sandling, "skeleton" => K.kin.skeleton, "scorpion" => K.kin.scorpion, "boar" => K.kin.boar, "troll" => K.kin.troll, _ => 0 };
        static bool rideFit(Foe o, EnemyDefRides K) => rideKin(K, o.type) > 0 && !o.dead && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.elite && !o.sleep && !T(o.illusion) && !o.under && o.blink == null && !T(o.state) && !T(o.ride) && o.hurl == null && o.lasso == null && o.bub == null && !o.net && !(o.pile > 0) && o.thrall == null && o.lost == null
          && !(o.fearT > 0) && !(o.riseT > 0) && !(o.dazeT > 0) && !(o.trapT > 0);
        static double rideSeat(Foe o) => (o.rideI - (o.rideN - 1) / 2) * (o.rideN == 2 ? 11 : 8.5);
        // the knot of walkers it goes for: the most seats filled, those behind the hero's back first, then the nearest to it
        static Foe ridePick(Game s, Foe e, EnemyDefRides K)
        {
          var h = s.hero;
          Foe best = null; double bs = double.NegativeInfinity;
          foreach (var o in s.enemies) {
            if (!rideFit(o, K)) continue;
            double ox = o.x - h.x, oy = o.y - h.y, od = Hypot(ox, oy);
            if (od < K.see[0] || od > K.see[1]) continue;
            double n = 0;
            forEnemiesNear(s, o.x, o.y, K.gather - 4, q => { if (rideFit(q, K)) n += rideKin(K, q.type); });
            if (n < K.least) continue;
            double v = Min(n, K.seats) * 60 - Hypot(o.x - e.x, o.y - e.y) * 0.4 - (h.moving ? (ox * h.dirX + oy * h.dirY) / od * 30 : 0);
            if (v > bs) { bs = v; best = o; }
          }
          return best;
        }
        // those at hand hop on, the heaviest first, then the nearest, while there are seats
        static bool rideBoard(Game s, Foe e, EnemyDefRides K)
        {
          var by = s.enemies.Where(o => rideFit(o, K) && Hypot(o.x - e.x, o.y - e.y) <= K.gather).OrderBy(o => -rideKin(K, o.type)).ThenBy(o => Hypot(o.x - e.x, o.y - e.y));
          double left = K.seats;
          var got = new List<Foe>();
          foreach (var o in by) { double w = rideKin(K, o.type); if (w > left) continue; left -= w; got.Add(o); }
          if (got.Count == 0) return false;
          var own = got.OrderBy(o => o.x).ToList();   // each to the seat on its own side
          for (int i = 0; i < own.Count; i++) { var o = own[i]; o.ride = e.id; o.rideI = i; o.rideN = own.Count; o.rideP = "up"; o.rideT = K.load; o.rideX = o.x; o.rideY = o.y; o.under = true; o.kbx = o.kby = 0; }
          e.state = "load"; e.stateT = K.load; s.rugLoads++; s.events.Add("rugload");
          return true;
        }
        static void rideFree(Foe o) { o.ride = 0; o.rideP = null; o.under = false; }
        internal static void rideSystem(Game s, double dt)
        {
          var K = ENEMIES["carpet"].rides; bool ice = s.freezeT > 0;
          for (int n = s.enemies.Count, i = 0; i < n; i++) {
            var o = s.enemies[i];
            if (!T(o.ride) || o.dead) continue;
            if (o.rideP == "up" || o.rideP == "on") {
              var c = s.enemies.Find(q => q.id == o.ride && !q.dead);
              if (c == null || !T(c.state) || c.hurl != null || c.lasso != null || c.bub != null || c.net || c.pile > 0) { rideFree(o); s.rugShed++; continue; }   // it let them go
              if (ice) continue;
              double tx = c.x + rideSeat(o), ty = c.y + 0.5;
              if (o.rideP == "on") { o.x = tx; o.y = ty; continue; }
              double u = Min(1, dt / Max(o.rideT, dt));
              o.x += (tx - o.x) * u; o.y += (ty - o.y) * u;
              if ((o.rideT -= dt) <= 0) o.rideP = "on";
              continue;
            }
            if (ice) continue;
            double k = Min(1, dt / Max(o.rideT, dt));
            o.x += (o.rideX - o.x) * k; o.y += (o.rideY - o.y) * k;
            if ((o.rideT -= dt) > 0) continue;
            bool fell = o.rideP == "fall";
            rideFree(o);
            if (!fell) continue;
            var src = s.dmgSrc;
            s.dmgSrc = null; s.rugFell++;
            addFx(s, new Fx { type = "puff", x = o.x, y = o.y + o.r * 0.6, r = o.r * 1.6, t = 0, life = 0.45 });
            damageEnemy(s, o, o.maxHp * K.fall, 0, 0, 0);
            if (o.dead) s.rugFellKills++; else o.dazeT = Max(Or(o.dazeT, 0), K.daze);
            s.dmgSrc = src;
            s.events.Add("rugthud");
          }
        }
        static (double, double) carpetAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double slow)
        {
          var h = s.hero; var K = ENEMIES[e.type].rides;
          if (double.IsNaN(e.rideCd)) e.rideCd = K.first;
          if (e.state == "seek") {
            var P = s.enemies.Find(o => o.id == e.pick);
            if (P == null || !rideFit(P, K) || (e.stateT -= dt) <= 0) { e.state = null; e.rideCd = K.retry; return (0, 0); }
            double px = P.x - e.x, py = P.y - e.y, pd = Or(Hypot(px, py), 1);
            if (pd < K.near) { if (!rideBoard(s, e, K)) { e.state = null; e.rideCd = K.retry; } return (0, 0); }
            e.cdx = px / pd; e.cdy = py / pd;
            return (e.cdx * K.slip * slow, e.cdy * K.slip * slow);
          }
          if (e.state == "load") {
            if (slow > 0 && (e.stateT -= dt) <= 0) { e.state = "fly"; e.stateT = K.@long; e.cdx = dx / d; e.cdy = dy / d; s.rugFlights++; s.events.Add("rugup"); }
            return (0, 0);
          }
          if (e.state == "fly") {
            if (slow > 0) e.stateT -= dt;
            double a = h.moving ? K.ahead : K.beside, tx = h.x + (h.moving ? h.dirX : e.cdx) * a - e.x, ty = h.y + (h.moving ? h.dirY : e.cdy) * a - e.y, L = Or(Hypot(tx, ty), 1), near = K.fly * K.@lock;
            if (L <= near || e.stateT <= 0) {   // from here on the place stays where it is
              double w = Min(1, near / L);
              e.landX = e.x + tx * w; e.landY = e.y + ty * w; e.state = "land"; e.stateT = K.@lock;
              s.events.Add("ruglock");
              return (0, 0);
            }
            return (tx / L * K.fly * slow, ty / L * K.fly * slow);
          }
          if (e.state == "land") {
            if (!(slow > 0)) return (0, 0);   // dazed: it hangs where it is
            double k = 1 / Max(e.stateT, dt);
            if ((e.stateT -= dt) <= 0) rideDrop(s, e, K);
            return ((e.landX - e.x) * k, (e.landY - e.y) * k);
          }
          if (e.state == "off") {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.rideCd = K.every * (0.85 + s.rng() * 0.3); }
            return (0, 0);
          }
          if (slow > 0 && (e.rideCd -= dt) <= 0) {
            var P = h.hp > 0 && !s.over ? ridePick(s, e, K) : null;
            if (P != null) { e.state = "seek"; e.pick = P.id; e.stateT = K.give; return (0, 0); }
            e.rideCd = K.retry;
          }
          // idle: round the hero at `keep`, never at him
          double q = d < K.keep * 0.85 ? -1 : d > K.keep * 1.2 ? 1 : 0, sd = (e.id % 2 != 0 ? 0.6 : -0.6) * (q != 0 ? 0.5 : 1);
          e.cdx = dx / d * q - dy / d * sd; e.cdy = dy / d * q + dx / d * sd;
          return (e.cdx * spd, e.cdy * spd);
        }
        // down: they hop off, spread out before it
        static void rideDrop(Game s, Foe e, EnemyDefRides K)
        {
          int n = 0;
          foreach (var o in s.enemies) {
            if (o.dead || o.ride != e.id || (o.rideP != "up" && o.rideP != "on")) continue;
            o.rideP = "off"; o.rideT = K.hop; o.rideX = e.x + rideSeat(o) * 1.5; o.rideY = e.y + (o.rideI % 2 != 0 ? 9 : 5); n++;
          }
          e.state = "off"; e.stateT = K.hop; s.rugDrops++; s.rugBrought += n;
          addFx(s, new Fx { type = "rugland", x = e.x, y = e.y, t = 0, life = 0.45 });
          s.events.Add("rugland");
        }
        // felled: in the air with riders on, they fall, and it comes down tame (true: it is not gone, so it leaves no body)
        static bool rideDown(Game s, Foe e)
        {
          var K = ENEMIES[e.type].rides; var own = s.enemies.FindAll(o => !o.dead && o.ride == e.id && (o.rideP == "up" || o.rideP == "on"));
          if (own.Count == 0) return false;
          if (e.state != "fly" && e.state != "land") { foreach (var o in own) { rideFree(o); s.rugShed++; } return false; }
          foreach (var o in own) { o.rideP = "fall"; o.rideT = K.drop; o.rideX = e.x + rideSeat(o) * 2.6; o.rideY = e.y + (o.rideN == 1 ? 20 : o.rideI % 2 != 0 ? 19 : 5); }
          s.rugShot++;
          s.rugs.Add(new Rug { n = ++s.rugN, x = e.x, y = e.y + CONFIG.bog.foot, t = 0, flip = e.cdx < 0 });
          s.events.Add("rugfall");
          return true;
        }
        // the tame ones on the ground, and the hero's flight on one: `h.fly` is { rug, v, t0, air }, like the flight off a geyser, but he steers
        internal static void rugSystem(Game s, double dt)
        {
          var R = ENEMIES["carpet"].rides.rug; var h = s.hero; double foot = CONFIG.bog.foot;
          if (h.fly != null && h.fly.rug) {
            if (!(h.dashT > 0)) rugLand(s, R);
            else if (h.moving) {
              double a = Atan2(h.dashY, h.dashX), w = Atan2(h.dirY, h.dirX) - a;
              if (w > PI) w -= PI * 2; else if (w < -PI) w += PI * 2;
              double b = a + Max(-R.steer * dt, Min(R.steer * dt, w));
              h.dashX = Cos(b); h.dashY = Sin(b);
            }
          }
          foreach (var r in s.rugs) {
            r.t += dt;
            if (r.t < ENEMIES["carpet"].rides.drop || h.fly != null || h.dashT > 0 || h.hp <= 0 || s.over || (s.sail != null && s.sail.ride && !T(s.sail.end)) || Hypot(h.x - r.x, (h.y + foot - r.y) / 0.7) >= R.take) continue;
            double dx = h.moving ? h.dirX : Or(h.facing, 1), dy = h.moving ? h.dirY : 0, l = Or(Hypot(dx, dy), 1);
            dx /= l; dy /= l;
            h.dashX = dx; h.dashY = dy; h.dashT = R.air; h.fly = new HeroFly { rug = true, v = R.v, t0 = s.t, air = R.air };
            h.iframes = Max(h.iframes, R.air + 0.1); h.snareT = 0; h.pullT = 0;
            if (Abs(dx) > 0.1) h.facing = dx > 0 ? 1 : -1;
            r.t = 1e9; s.rugRides++;
            s.events.Add("rugride");
          }
          if (s.rugs.Exists(r => r.t >= R.life)) {
            foreach (var r in s.rugs) if (r.t >= R.life && r.t < 1e9) addFx(s, new Fx { type = "rugfade", x = r.x, y = r.y, flip = r.flip, t = 0, life = 0.7 });
            s.rugs = s.rugs.FindAll(r => r.t < R.life);
          }
        }
        static void rugLand(Game s, EnemyDefRidesRug R)
        {
          var h = s.hero; double foot = CONFIG.bog.foot; var src = s.dmgSrc;
          h.fly = null;
          s.dmgSrc = null;
          forEnemiesNear(s, h.x, h.y + foot, R.land + 10, e => {
            if (e.dead || e.prop || e.sleep || e.under || e.blink != null || e.riseT > 0) return;
            double ex = e.x - h.x, ey = e.y - h.y, q = Hypot(ex, ey);
            if (q >= R.land + e.r * 0.5) return;
            damageEnemy(s, e, R.dmg, q > 0.5 ? ex / q : 1, q > 0.5 ? ey / q : 0, e.boss ? 0 : R.kb);
            s.rugLandHits++;
          });
          s.dmgSrc = src;
          addFx(s, new Fx { type = "rugfade", x = h.x, y = h.y + foot, flip = h.dashX < 0, t = 0, life = 0.7 });
          addFx(s, new Fx { type = "rugland", x = h.x, y = h.y, t = 0, life = 0.45 });
          s.events.Add("rugend");
        }
    }
}
