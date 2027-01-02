// core.js: Мумия-размотайка (C406): mumStill, mumMeek, mumOpen, mumPace, mumDrop, mumAct, mumTied, mumSwad, mumTrip, mumCoil, mumBare, mumSystem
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
        // A mummy whose bandage is on the hero's leg. States: 'mumaim' (twirls the loose end), 'mumfly' (it is in the air, to `mumX`, `mumY` on the ground), 'mumreel' (reels it in), 'mumtied' (it is on his leg), 'mumglee' (has wound him up,
        // hops), 'mumbare' (a skeleton in drawers, running), 'mumdress' (winds on the spare one); `mumCd` s till she may throw again, `mumN` turns paid out, `mumU` part of the next, `mumLen` the bandage's length, `mumGo` s she spins on by
        // herself, `mumPaid` has given the hero his due. One bandage at a time is on the hero: s.mumOn her id, s.mumTaut is it taut, s.mumSw how far he is wound up (0..1), s.mumHold s he yet stands in it. Tripped by it: `mumTr`; laughing: `mumHa`
        const double MUM_OFF = 0.7;   // s in which a loose bandage slides off him
        static bool mumStill(Foe e) => e.state == "mumaim" || e.state == "mumfly" || e.state == "mumreel" || e.state == "mumtied" || e.state == "mumglee" || e.state == "mumdress";
        static bool mumMeek(Game s, Foe e) => e.state == "mumbare" || e.state == "mumdress" || (e.state == "mumtied" && s.mumTaut);   // she bites nobody now
        static bool mumOpen(Game s) { var h = s.hero; return h.hp > 0 && !s.over && h.fly == null && s.swap == null && s.chmIn == null && !(s.shaft != null && T(s.shaft.ride)) && !(s.sail != null && T(s.sail.ride) && !T(s.sail.end)) && !uzdOn(s) && !emlOn(s) && !(h.pullT > 0); }   // his leg is where a bandage can reach it
        static double mumPace(Game s) { var K = ENEMIES["mummy"].wrap; return (T(s.mumOn) && s.mumTaut ? K.slow : 1) * (1 - K.weigh * s.mumSw); }
        static void mumDrop(Game s, Foe e) { if (s.mumOn == e.id) { s.mumOn = 0; s.mumTaut = false; s.events.Add("mumloose"); } }
        static (double, double) mumAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double slow)
        {
          var K = ENEMIES[e.type].wrap; var h = s.hero; double foot = CONFIG.bog.foot;
          if (e.mumCd > 0) e.mumCd -= dt;
          if (!T(e.state)) {
            if (e.mumCd <= 0 && slow == 1 && d > K.reach[0] && d < K.reach[1] && !T(s.mumOn) && !(s.mumHold > 0) && mumOpen(s) && inSight(s, e) && !s.enemies.Exists(o => !o.dead && (o.state == "mumaim" || o.state == "mumfly"))) {
              e.state = "mumaim"; e.stateT = K.aim; e.cdx = dx < 0 ? -1 : 1; s.mumThrows++; s.events.Add("mumaim"); return (0, 0);
            }
            return (vx, vy);
          }
          if (e.state == "mumbare") {   // covers itself and runs, this way and that
            if ((e.stateT -= dt) <= 0) { e.state = "mumdress"; e.stateT = K.dress; s.events.Add("mumdress"); return (0, 0); }
            if (e.stateT > K.bare - K.shy) { e.cdx = Sin(e.stateT * 16) > 0 ? 1 : -1; return (0, 0); }   // looks about: has anyone seen?
            double z = Sin(s.t * 5 + e.id) * 0.6, x = -dx / d, y = -dy / d; e.cdx = x - y * z < 0 ? -1 : 1;
            return ((x - y * z) * K.flee * slow, (y + x * z) * K.flee * slow);
          }
          if (e.state == "mumtied") return mumTied(s, e, K, dt, dx, dy, d, slow);
          e.kbx = e.kby = 0; e.stateT -= dt;
          if (e.stateT > 0) return (0, 0);
          if (e.state == "mumaim") {
            double v = h.moving ? CONFIG.hero.speed * s.stats.speed * K.fly * K.lead : 0, x = dx + h.dirX * v, y = dy + foot + h.dirY * v, l = Or(Hypot(x, y), 1), q = Min(1, (K.reach[1] + 20) / l);
            e.state = "mumfly"; e.stateT = K.fly; e.mumX = e.x + x * q; e.mumY = e.y + y * q; e.cdx = x < 0 ? -1 : 1; s.events.Add("mumthrow");
          } else if (e.state == "mumfly") {
            if (!T(s.mumOn) && mumOpen(s) && !(h.dashT > 0) && Hypot(h.x - e.mumX, h.y + foot - e.mumY) < K.@catch) {
              e.state = "mumtied"; e.stateT = 0; e.mumLen = d + K.slack; s.mumOn = e.id; s.mumTaut = false; s.mumTies++; s.events.Add("mumtie");
              addFx(s, new Fx { type = "mumsnap", x = h.x, y = h.y + foot, t = 0, life = 0.35 });
            } else { e.state = "mumreel"; e.stateT = K.reel; e.mumCd = K.again; s.mumMiss++; s.events.Add("mummiss"); addFx(s, new Fx { type = "puff", x = e.mumX, y = e.mumY, r = 4, t = 0, life = 0.3 }); }
          } else {   // reeled in, hopped enough, dressed again
            if (e.state == "mumdress") { e.mumN = e.mumU = 0; e.mumCd = K.every; }
            e.state = null;
          }
          return (0, 0);
        }
        static (double, double) mumTied(Game s, Foe e, EnemyDefWrap K, double dt, double dx, double dy, double d, double slow)
        {
          var h = s.hero; double run = h.moving || h.dashT > 0 ? (h.dirX * dx + h.dirY * dy) / d : 0;   // 1 running straight from her, -1 straight at her
          if (s.mumOn != e.id || !mumOpen(s) || d > K.far) { mumDrop(s, e); e.state = "mumreel"; e.stateT = K.reel; e.mumCd = K.every; return (0, 0); }
          double ex = d - e.mumLen; bool away = run > 0.2;
          if (ex > 0 || (s.mumTaut && e.mumGo > 0)) {   // taut: round and round she goes, and after him like a reel on its thread
            if (!s.mumTaut) { s.mumTaut = true; e.mumGo = 0.3; s.events.Add("mumtaut"); }
            if (away) { e.mumGo = 0.3; if (e.mumLen > K.tow) e.mumLen = Max(K.tow, e.mumLen - K.close * dt); } else e.mumGo -= dt;
            double pull = Max(0, Min(d - e.mumLen, K.haul * dt));
            e.kbx = e.kby = 0; e.cdx = dx < 0 ? -1 : 1; e.x += dx / d * pull; e.y += dy / d * pull; e.mumU += pull / K.step;
            mumTrip(s, e, K, d);
            while (e.mumU >= 1 && e.state == "mumtied") { e.mumU -= 1; mumCoil(s, e, K); }
            return (0, 0);
          }
          s.mumTaut = false; if (e.mumLen > d + K.slack) e.mumLen = Max(d + K.slack, e.mumLen - 60 * dt);   // she gathers in the slack
          if (away || slow == 0) { e.cdx = dx < 0 ? -1 : 1; return (0, 0); }   // digs her heels in
          double q = s.mumSw > 0 ? Floor(s.mumSw * 4) : -1; s.mumSw = Min(1, s.mumSw + dt / K.swath * (d < K.orbit * 2 ? 1 : 0.45));   // round him, round him, a bar of the lullaby a quarter
          if (s.mumSw < 1 && Floor(s.mumSw * 4) > q) s.events.Add("mumwind" + (int)Floor(s.mumSw * 4));
          if (s.mumSw >= 1) { mumSwad(s, e, K); return (0, 0); }
          double w = T(e.id % 2) ? 1 : -1, r = Max(-1, Min(1, (d - K.orbit) / 14)), t = Sqrt(1 - r * r * 0.9) * w, mx = dx / d * r - dy / d * t, my = dy / d * r + dx / d * t, m = Or(Hypot(mx, my), 1);
          e.cdx = mx < 0 ? -1 : 1;
          return (mx / m * K.dance * slow, my / m * K.dance * slow);
        }
        static void mumSwad(Game s, Foe e, EnemyDefWrap K)   // swaddled like a babe
        {
          var h = s.hero;
          s.mumSw = 1; s.mumOn = 0; s.mumTaut = false; s.mumHold = K.hold; h.snareT = Max(Or(h.snareT, 0), K.hold); s.mumWound++;
          e.state = "mumglee"; e.stateT = K.hold; e.mumCd = K.every; s.events.Add("mumswad");
          hurtHero(s, e.dmg * K.wound, "mummy", e.x, e.y);
        }
        static void mumTrip(Game s, Foe e, EnemyDefWrap K, double d)   // the taut bandage is at shin height
        {
          var h = s.hero; double ux = (h.x - e.x) / d, uy = (h.y - e.y) / d; var L = new List<Foe>();
          forEnemiesNear(s, e.x + ux * d / 2, e.y + uy * d / 2, d / 2 + 8, o => {
            if (o.id == e.id || !jstPrey(o) || o.boss || o.elite || ENEMIES[o.type].@float || o.mumTr > s.t || o.dazeT > 0) return;
            double u = (o.x - e.x) * ux + (o.y - e.y) * uy, v = Abs((o.y - e.y) * ux - (o.x - e.x) * uy);
            if (u > 12 && u < d - 8 && v < 2 + o.r * 0.5) L.Add(o);
          });
          foreach (var o in L) {
            o.mumTr = s.t + K.trip + K.rest; o.dazeT = Max(Or(o.dazeT, 0), K.trip); s.mumTrips++;
            if (beadFit(o)) o.downT = o.downL = K.trip;
            s.events.Add("mumtrip");
          }
        }
        static void mumCoil(Game s, Foe e, EnemyDefWrap K)   // a turn of hers, and the crowd feels it
        {
          var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, R = K.top + (e.elite ? 5 : 0);
          e.mumN++; s.mumCoils++; s.events.Add("mumcoil" + (int)Min(6, e.mumN - 1));
          addFx(s, new Fx { type = "mumcoil", x = e.x, y = e.y, r = R, n = e.mumN, t = 0, life = 0.3 });
          forEnemiesNear(s, e.x, e.y, R + 14, o => { if (o.id != e.id && jstPrey(o) && Hypot(o.x - e.x, o.y - e.y) < R + o.r) L.Add(o); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var o in L) {
            double x = o.x - e.x, y = o.y - e.y, l = Or(Hypot(x, y), 1);
            s.mumHits++; damageEnemy(s, o, o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.own : Max(K.dmg * enemyHpMul(s), o.maxHp * K.share), x / l, y / l, K.kb);
          }
          s.dmgSrc = src; s.mumKills += s.kills - k0;
          if (e.mumN >= K.coils) mumBare(s, e, K);
        }
        static void mumBare(Game s, Foe e, EnemyDefWrap K)   // down to the drawers
        {
          var h = s.hero; double v = h.hp > 0 && !e.mumPaid ? Max(0, Min(h.maxHp - h.hp, K.heal)) : 0, n = 0;
          s.mumOn = 0; s.mumTaut = false; s.mumBared++; e.state = "mumbare"; e.stateT = K.bare; e.kbx = e.kby = 0;
          addFx(s, new Fx { type = "mumgift", x = e.x, y = e.y, t = 0, life = 0.6 });
          if (!e.mumPaid) {
            h.hp += v; s.mumMend += v;
            if (v > 0) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Max(1, Round(v)), heal = true, t = 0, life = 0.8 });
            for (int i = 0; i < K.gems; i++) { double a = (i + 0.5) / K.gems * PI * 2; dropGem(s, e.x + Cos(a) * 9, e.y + 4 + Sin(a) * 6, Max(1, Round(CONFIG.xpForLevel(s.level) * K.xp))); }
            e.mumPaid = true;
          }
          forEnemiesNear(s, e.x, e.y, K.laugh + 14, o => {
            if (o.id == e.id || !toyHits(o) || (o.dazeT > 0 && !(o.downT > 0)) || Hypot(o.x - e.x, o.y - e.y) > K.laugh) return;
            o.dazeT = Max(Or(o.dazeT, 0), K.giggle); o.mumHa = s.t + K.giggle; n++;
          });
          s.mumLaughs += n; s.events.Add("mumbare"); if (n > 0) s.events.Add("mumlaugh");
        }
        static void mumSystem(Game s, double dt)
        {
          var h = s.hero; var K = ENEMIES["mummy"].wrap;
          if (T(s.mumOn) && !s.enemies.Exists(o => o.id == s.mumOn && !o.dead && o.state == "mumtied")) { s.mumOn = 0; s.mumTaut = false; s.events.Add("mumloose"); }
          if (s.mumHold > 0) {
            if ((s.mumHold -= dt) <= 0 || !(h.snareT > 0) || h.hp <= 0) { s.mumHold = 0; s.mumSw = 0; if (h.hp > 0) { s.events.Add("mumtear"); addFx(s, new Fx { type = "mumtear", x = h.x, y = h.y, t = 0, life = 0.6 }); } }
          } else if (!T(s.mumOn)) s.mumSw = Max(0, s.mumSw - dt / MUM_OFF);
          else if (s.mumTaut || h.dashT > 0) s.mumSw = Max(0, s.mumSw - dt / (h.dashT > 0 ? K.shake * 0.25 : K.shake));   // the run unwinds him, a dash at once
        }
    }
}
