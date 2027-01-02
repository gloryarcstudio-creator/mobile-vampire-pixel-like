// core.js: Костяной пожарный (C415): hosStill, hosDrop, hosAct, hosSpot, hosJet, hosWater, hosLeak, hosTear, hosRide, hosPlop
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
        // A fireman and his hose. States: 'hosset' (sets the barrel down and primes the pump), 'hosrun' (runs from it, paying the hose out), 'hosjet' (water), 'hospack' (winds the hose up), 'hosfly' (rides the torn-out hose), 'hossit' (in a
        // puddle). The barrel stands at `hosX`, `hosY`, the water goes the way `hosA`, its strength `hosP`, `hosL` far by now; the hero stands on the hose `hosQ` of the way from the barrel, swollen `hosB`; `hosW`, `hosZ`: where he makes for in
        // flight, `hosG` s till he looks for another knot, `hosI` the number of the flight, `hosBy` in which a foe was last struck, `hosAt` till when not again
        static bool hosStill(Foe e) => T(ENEMIES[e.type].hose) && T(e.state);
        static void hosDrop(Game s, Foe e) { if (!T(e.state)) return; if (e.state != "hossit") { s.events.Add("hosoff"); addFx(s, new Fx { type = "hosoff", x = e.hosX, y = e.hosY, x1 = e.x, y1 = e.y, t = 0, life = 0.6 }); } e.hosP = e.hosB = e.hosL = 0; }
        static (double, double) hosAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double slow)
        {
          var K = ENEMIES[e.type].hose; var h = s.hero;
          if (e.hosCd > 0) e.hosCd -= dt;
          if (!T(e.state)) {
            if (e.hosCd <= 0 && slow == 1 && d > K.near[0] && d < K.near[1] && h.hp > 0 && !s.over && inSight(s, e) && !s.enemies.Exists(o => !o.dead && T(ENEMIES[o.type].hose) && T(o.state) && o.state != "hossit")) {
              e.state = "hosset"; e.stateT = K.set; e.cdx = dx < 0 ? -1 : 1; e.hosX = e.x + e.cdx * 9; e.hosY = e.y + 1; e.hosP = e.hosB = e.hosL = e.hosN = e.hosF = 0; s.hosSets++; s.events.Add("hosset");
              return (0, 0);
            }
            return (vx, vy);
          }
          if (e.state == "hosfly") return hosRide(s, e, K, dt);
          e.kbx = e.kby = 0;
          if (e.state == "hosjet") return hosJet(s, e, K, dt, dx, dy, d, slow);
          e.stateT -= dt;
          if (e.state == "hosrun") {
            double x = e.x - e.hosX, y = e.y - e.hosY;
            if (x * x + y * y >= K.len * K.len || e.stateT <= 0) { e.state = "hosjet"; e.stateT = K.water; e.hosA = Atan2(dy, dx); e.cdx = dx < 0 ? -1 : 1; s.events.Add("hosjet"); return (0, 0); }
            return (Cos(e.hosA) * K.run * slow, Sin(e.hosA) * K.run * slow);
          }
          if (e.stateT > 0) return (0, 0);
          if (e.state == "hosset") {   // off he runs, to the side where he stays in sight
            double best = 1e9;
            foreach (double m in new double[] { 1, -1 }) {
              double x = -dy / d * m + dx / d * K.lean, y = dx / d * m + dy / d * K.lean; double l = Hypot(x, y), a = Atan2(y, x); x = x / l * K.len - dx; y = y / l * K.len - dy;
              double c = Max(Abs(x) / s.view.w, Abs(y) / s.view.h) + (e.id % 2 == (m > 0 ? 0 : 1) ? 0.02 : 0);
              if (c < best) { best = c; e.hosA = a; }
            }
            e.state = "hosrun"; e.stateT = K.len / K.run * 1.6; e.cdx = Cos(e.hosA) < 0 ? -1 : 1; s.events.Add("hosrun");
          } else { e.state = null; e.hosCd = K.every; }   // wound up, or got up
          return (0, 0);
        }
        static (double, double) hosSpot(Game s, Foe e)   // where on the hose the hero's foot is: (way from the barrel, 0..1, how far off it)
        {
          var h = s.hero; double x = e.x - e.hosX, y = e.y - e.hosY, L = Or(x * x + y * y, 1), q = Max(0.15, Min(0.9, ((h.x - e.hosX) * x + (h.y - e.hosY) * y) / L));
          return (q, Hypot(h.x - e.hosX - x * q, h.y - e.hosY - y * q));
        }
        static (double, double) hosJet(Game s, Foe e, EnemyDefHose K, double dt, double dx, double dy, double d, double slow)
        {
          var h = s.hero; var (q, off) = hosSpot(s, e); bool on = off < K.foot && mumOpen(s) && !(h.dashT > 0);
          if (e.hosF > 0) e.hosF -= dt;
          if (d > K.far || h.hp <= 0 || s.over) { e.state = "hospack"; e.stateT = K.pack; e.hosP = e.hosB = e.hosL = 0; s.events.Add("hospack"); return (0, 0); }
          if (on) {
            if (!(e.hosB > 0)) { s.hosStands++; s.events.Add("hosstep"); e.hosK = 0; }
            double k = Floor(e.hosB * 4); e.hosQ = q; e.hosP = Max(0, e.hosP - dt / K.fail); e.hosB = Min(1, e.hosB + dt / K.swell);
            if (Floor(e.hosB * 4) > k && e.hosB < 1) s.events.Add("hosswell" + (int)Floor(e.hosB * 4));
            if ((e.hosK -= dt) <= 0) { e.hosK = K.leak.every; hosLeak(s, e, K); }
            if (e.hosB >= 1) { s.hosFull++; hosTear(s, e, K); }
            return (0, 0);
          }
          if (e.hosB > 0) {
            if (e.hosB >= K.least) { hosTear(s, e, K); return (0, 0); }
            e.hosB = 0; e.hosF = 0.6; s.hosSquirts++; s.events.Add("hossquirt"); addFx(s, new Fx { type = "hossquirt", x = e.x, y = e.y, t = 0, life = 0.5 });
          }
          if ((e.stateT -= dt) <= 0) { e.state = "hospack"; e.stateT = K.pack; e.hosP = e.hosL = 0; s.hosIdle++; s.events.Add("hospack"); return (0, 0); }
          if (slow == 0) return (0, 0);
          double da = Atan2(dy, dx) - e.hosA, w = Atan2(Sin(da), Cos(da));
          e.hosA += Max(-K.turn * dt, Min(K.turn * dt, w)); e.cdx = Cos(e.hosA) < 0 ? -1 : 1;
          e.hosP = Min(1, e.hosP + dt / K.build); e.hosL = Min(K.reach * e.hosP, e.hosL + 260 * dt);
          hosWater(s, e, K, dt);
          return (0, 0);
        }
        static void hosWater(Game s, Foe e, EnemyDefHose K, double dt)   // all that the water meets
        {
          var h = s.hero; double c = Cos(e.hosA), n = Sin(e.hosA), R = e.hosL, hx = h.x - e.x, hy = h.y - e.y, u = hx * c + hy * n; var L = new List<Foe>();
          if (e.hosH > 0) e.hosH -= dt;
          if (u > 5 && u < R + h.r && Abs(hy * c - hx * n) < K.w + h.r * 0.5 && mumOpen(s) && !(h.dashT > 0)) {
            double k = (K.push[0] + (K.push[1] - K.push[0]) * u / K.reach) * e.hosP * dt; h.x += c * k; h.y += n * k; s.hosShove += k;
            if (e.hosH <= 0 && h.iframes <= 0) { e.hosH = K.beat; s.hosStings++; hurtHero(s, e.dmg * K.sting, e.type, e.x, e.y); s.events.Add("hossting"); }
          }
          bool beat = (e.hosK -= dt) <= 0; if (beat) { e.hosK = K.beat; s.events.Add("hoswater"); }
          forEnemiesNear(s, e.x + c * R / 2, e.y + n * R / 2, R / 2 + 14, o => {
            if (o.id == e.id || o.boss || !jstPrey(o) || T(ENEMIES[o.type].hose)) return;
            double x = o.x - e.x, y = o.y - e.y, v = x * c + y * n; if (v > 5 && v < R + o.r && Abs(y * c - x * n) < K.w + o.r * 0.7) L.Add(o);
          });
          var src = s.dmgSrc; s.dmgSrc = null;
          foreach (var o in L) {
            double k = K.crowd * (o.elite ? 0.4 : 1) * (1 - 0.5 * Hypot(o.x - e.x, o.y - e.y) / K.reach) * dt; o.x += c * k; o.y += n * k;
            if (o.burnT > 0) { o.burnT = 0; s.hosQuench++; s.events.Add("hoshiss"); addFx(s, new Fx { type = "hossteam", x = o.x, y = o.y, t = 0, life = 0.6 }); }
            if (beat) { s.hosWet++; damageEnemy(s, o, K.soak * enemyHpMul(s), c, n, 0); }
          }
          s.dmgSrc = src;
          foreach (var z in s.hazards) if (z.kind == "ember" && !z.dead) {
            double x = z.x - e.x, y = z.y - e.y, v = x * c + y * n; if (v > 0 && v < R + z.r && Abs(y * c - x * n) < K.w + z.r * 0.6) { z.dead = true; s.hosQuench++; s.events.Add("hoshiss"); addFx(s, new Fx { type = "hossteam", x = z.x, y = z.y, t = 0, life = 0.6 }); }
          }
        }
        static void hosLeak(Game s, Foe e, EnemyDefHose K)   // it spurts from every seam under his foot
        {
          var h = s.hero; var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, K.leak.r + 12, o => { if (o.id != e.id && jstPrey(o) && !o.boss && Hypot(o.x - h.x, o.y - h.y) < K.leak.r + o.r) L.Add(o); });
          foreach (var o in L) { double x = o.x - h.x, y = o.y - h.y, l = Or(Hypot(x, y), 1), m = o.elite ? 0.5 : 1; o.kbx += x / l * K.leak.kb * m; o.kby += y / l * K.leak.kb * m; s.hosLeaks++; }
          s.events.Add("hosleak"); addFx(s, new Fx { type = "hosleak", x = h.x, y = h.y, r = K.leak.r, t = 0, life = 0.35 });
        }
        static void hosTear(Game s, Foe e, EnemyDefHose K)   // and away he goes
        {
          e.state = "hosfly"; e.stateT = K.fly[0] + (K.fly[1] - K.fly[0]) * e.hosB; e.hosP = 1; e.hosL = 0; e.hosN = 0; e.hosG = 0; s.hosFlights++; e.hosI = s.hosFlights; s.events.Add("hostear");
          double x = e.x - e.hosX, y = e.y - e.hosY; e.hosA = Atan2(y, x); e.hosW = e.x; e.hosZ = e.y;
          addFx(s, new Fx { type = "hostear", x = e.x, y = e.y, t = 0, life = 0.5 });
        }
        static (double, double) hosRide(Game s, Foe e, EnemyDefHose K, double dt)
        {
          e.kbx = e.kby = 0; e.hosB = Max(0, e.hosB - dt * 2);
          if ((e.hosG -= dt) <= 0) {   // where are there most of them he has not just struck?
            var P = new List<Foe>(); double top = 0; e.hosG = 0.16;
            forEnemiesNear(s, e.hosX, e.hosY, K.leash + 10, o => { if (o.id != e.id && jstPrey(o) && !(o.hosAt > s.t) && Hypot(o.x - e.hosX, o.y - e.hosY) < K.leash + 6) P.Add(o); });
            foreach (var o in P) { double n = 0; foreach (var p in P) if (Abs(p.x - o.x) < 20 && Abs(p.y - o.y) < 20) n++; double v = (n + 1) / (30 + Hypot(o.x - e.x, o.y - e.y)); if (v > top) { top = v; e.hosW = o.x; e.hosZ = o.y; } }
            if (P.Count == 0) { double b = e.hosA + 2.2; e.hosW = e.hosX + Cos(b) * 50; e.hosZ = e.hosY + Sin(b) * 50; }
          }
          if (Floor(e.stateT * 2.5) != Floor((e.stateT - dt) * 2.5)) s.events.Add("hoswhiz");
          double a = Atan2(e.hosZ - e.y, e.hosW - e.x) - e.hosA, w = Atan2(Sin(a), Cos(a)), t = e.stateT;
          e.hosA += Max(-11 * dt, Min(11 * dt, w)) + Sin(t * 17) * 4 * dt;
          double x = e.x + Cos(e.hosA) * K.v * dt, y = e.y + Sin(e.hosA) * K.v * dt; double bx = x - e.hosX, by = y - e.hosY, l = Hypot(bx, by);
          if (l > K.leash) { x = e.hosX + bx / l * K.leash; y = e.hosY + by / l * K.leash; e.hosA += 9 * dt; }   // as far as the hose lets him
          e.x = x; e.y = y; e.cdx = Cos(e.hosA) < 0 ? -1 : 1;
          var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          forEnemiesNear(s, e.x, e.y, K.hit + 16, o => { if (o.id != e.id && jstPrey(o) && !(o.hosAt > s.t) && Hypot(o.x - e.x, o.y - e.y) < K.hit + o.r) L.Add(o); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var o in L) {
            double m = (Cos(e.hosA) * (o.y - e.y) - Sin(e.hosA) * (o.x - e.x)) < 0 ? -1 : 1, c = Cos(e.hosA + m * 0.9), n = Sin(e.hosA + m * 0.9);
            if (!(o.hosAt > 0 && o.hosBy == e.hosI)) e.hosN++; o.hosBy = e.hosI; o.hosAt = s.t + K.again; s.hosHits++; s.events.Add("hosbonk" + (int)((e.hosN + 7) % 8));
            addFx(s, new Fx { type = "hosbonk", x = o.x, y = o.y, t = 0, life = 0.25 });
            damageEnemy(s, o, o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.own : Max(K.dmg * enemyHpMul(s), o.maxHp * K.share), c, n, K.kb);
          }
          s.dmgSrc = src; s.hosKills += s.kills - k0; s.hosBest = Max(s.hosBest, e.hosN);
          if ((e.stateT -= dt) <= 0) hosPlop(s, e, K);
          return (0, 0);
        }
        static void hosPlop(Game s, Foe e, EnemyDefHose K)   // out of water
        {
          var h = s.hero; double v = h.hp > 0 && !e.hosPaid ? Max(0, Min(h.maxHp - h.hp, K.heal)) : 0;
          e.state = "hossit"; e.stateT = K.sit; e.hosP = e.hosB = 0; s.events.Add("hosplop"); addFx(s, new Fx { type = "hosplop", x = e.x, y = e.y, n = e.hosN, t = 0, life = 0.9 });
          if (e.hosPaid) return;
          h.hp += v; s.hosMend += v; e.hosPaid = true;
          if (v > 0) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Max(1, Round(v)), heal = true, t = 0, life = 0.8 });
          for (int i = 0; i < K.gems; i++) { double a = (i + 0.5) / K.gems * PI * 2; dropGem(s, e.x + Cos(a) * 9, e.y + 4 + Sin(a) * 6, Max(1, Round(CONFIG.xpForLevel(s.level) * K.xp))); }
        }
    }
}
