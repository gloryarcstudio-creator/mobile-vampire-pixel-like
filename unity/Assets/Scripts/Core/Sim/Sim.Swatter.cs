// core.js: Мухобойка (C416): muhFair, muhOn, muhTake, muhSeat, muhHit, muhMeek, muhSlap, muhPop, muhSystem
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
        // ---------- Мухобойка: where the fly sits down, there it hits ----------
        // `s.muh` (see MuhFly in State.cs); e.muhT s flat; s.muhFlat s the hero is flat
        static bool muhFair(Foe e) => craneFair(e) && e.hurl == null && e.lasso == null;
        public static bool muhOn(Game s) => s.muh != null && s.muh.st != "aim" && s.muh.st != "gone";
        static void muhTake(Game s) {
          var C = CONFIG.props.swatter; var h = s.hero; var P = s.muh; s.muhN++;
          if (muhOn(s)) { P.left = C.t; P.told = false; s.events.Add("muhmore"); return; }
          s.muh = new MuhFly { id = s.muhN, st = "fly", t = 0, left = C.t, x = h.x, y = h.y, fx = h.x, fy = h.y, a = Atan2(h.dirY, h.dirX), on = -1, bait = false, sx = h.x, sy = h.y, wx = h.x + 20, wy = h.y - 20, age = 0, big = false, n = 0, last = 0, told = false };
          s.events.Add("muhtake");
        }
        static Foe muhSeat(Game s, CfgPropsSwatter C) {   // whose head it likes best: on the way he goes, where they stand thickest
          var h = s.hero; var L = new List<Foe>(); Foe b = null; double bs = 0;
          forEnemiesNear(s, h.x, h.y, C.reach + 14, e => { if (muhFair(e) && Hypot(e.x - h.x, e.y - h.y) <= C.reach) L.Add(e); });
          foreach (var e in L) {
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), al = (dx * h.dirX + dy * h.dirY) / d, q = e.boss ? C.boss : e.elite ? C.elite : 0;
            foreach (var o in L) if (Hypot(o.x - e.x, o.y - e.y) <= C.r) q++;
            if (al < C.cone) q *= 0.25;
            if (b == null || q > bs || (q == bs && e.id < b.id)) { b = e; bs = q; }
          }
          return b;
        }
        static void muhHit(Game s, Foe e, double q, double nx, double ny) {   // not a weapon's blow
          var C = CONFIG.props.swatter; var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
          damageEnemy(s, e, (C.dmg * enemyHpMul(s) + e.maxHp * (e.boss ? C.hard[1] : e.elite ? C.hard[0] : C.share)) * q, nx, ny, 0);
          s.dmgSrc = src; s.muhKills += s.kills - k0;
        }
        internal static bool muhMeek(Game s, Foe e) => s.muh != null && s.muh.bait && (s.muh.st == "go" || s.muh.st == "sit") && !e.boss && !e.elite;   // there is a fly on his head: they stare
        static void muhSlap(Game s, MuhFly P, CfgPropsSwatter C) {   // splat!
          var h = s.hero; double q = P.bait ? C.more : 1, R = C.r * (P.bait ? C.wide : 1); var L = new List<Foe>(); int n = 0; bool big = false;
          forEnemiesNear(s, P.sx, P.sy, R + 14, e => { if (muhFair(e) && Hypot(e.x - P.sx, e.y - P.sy) < R + e.r * 0.5) L.Add(e); });
          P.n++; s.muhSlaps++; if (P.bait) s.muhBait++;
          foreach (var e in L) {
            if (e.dead) continue; double dx = e.x - P.sx, dy = e.y - P.sy, d = Or(Hypot(dx, dy), 1); n++; if (e.boss) big = true;
            muhHit(s, e, q, dx / d, dy / d);
            if (!e.dead && kasFit(e)) { if (!(e.sklF > s.t)) e.sklA = s.t; e.sklF = Max(Or(e.sklF, 0), s.t + C.flat); e.dazeT = Max(Or(e.dazeT, 0), C.flat); e.muhT = C.flat; }   // as flat as under the rolling pin
            else if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.flat * 0.3);
            if (!e.dead) addFx(s, new Fx { type = "muhstar", x = e.x, y = e.y, k = e.id % 5, t = 0, life = 0.45 });
            else addFx(s, new Fx { type = "muhcake", x = e.x, y = e.y, k = e.id % 5, t = 0, life = 0.8 });
          }
          bool own = h.hp > 0 && !s.over && h.fly == null && !(h.dashT > 0) && h.iframes < 0.45 && Hypot(h.x - P.sx, h.y - P.sy) < C.own;
          if (own) { double was = h.hp; hurtHero(s, h.maxHp * C.hurt, "swatter", P.sx, P.sy); s.muhLost += Max(0, was - h.hp); s.muhOwn++; s.muhFlat = C.squash; h.iframes = Max(h.iframes, C.squash); s.events.Add("muhown"); }
          P.last = n; s.muhHits += n; if (P.bait) s.muhBaitHits += n; if (n == 0 && !own) s.muhEmpty++;
          s.muhBest = Max(s.muhBest, n);
          addFx(s, new Fx { type = "muhslap", x = P.sx, y = P.sy, r = R, n = n, k = P.n, t = 0, life = 0.5 }); s.events.Add(n > 0 ? P.bait ? "muhbig" : "muhslap" + (int)(P.n % 3) : own ? "muhslap0" : "muhmiss"); if (n >= 4) s.events.Add("muhrow" + (int)Min(7, Floor(n / 2.0) - 2));
          if (big) s.events.Add("muhboss");
        }
        static void muhPop(Game s, Foe e, CfgPropsSwatter C) {   // back into shape, and those beside it get a shove
          var L = new List<Foe>(); e.muhT = 0; if (e.dead) return; s.muhPops++;
          forEnemiesNear(s, e.x, e.y, C.pop + 14, o => { if (o != e && muhFair(o) && !o.boss && !(o.muhT > 0) && Hypot(o.x - e.x, o.y - e.y) < C.pop) L.Add(o); });
          foreach (var o in L) { double dx = o.x - e.x, dy = o.y - e.y, d = Or(Hypot(dx, dy), 1); o.kbx += dx / d * C.kb * (o.elite ? 0.3 : 1); o.kby += dy / d * C.kb * (o.elite ? 0.3 : 1); }
          addFx(s, new Fx { type = "muhpop", x = e.x, y = e.y, k = e.id % 5, t = 0, life = 0.3 }); s.events.Add("muhpop");
        }
        static void muhSystem(Game s, double dt) {
          var C = CONFIG.props.swatter; var h = s.hero; var P = s.muh; bool fl = P.st == "fly"; double wq = Min(1, (P.st == "sit" ? 16 : 6) * dt); P.t += dt; P.left -= dt; P.age += dt;
          P.wx += ((fl ? P.x : P.sx) - P.wx) * wq; P.wy += ((fl ? P.y : P.sy) - P.wy) * wq;
          if (P.st == "gone") { if (P.t >= C.gone) s.muh = null; return; }
          if (P.st == "aim") {   // it has sat down on the swatter itself, which keeps beside him
            double q = Min(1, 5 * dt), side = P.sx < h.x ? -1 : 1; P.sx += (h.x + side * 30 - P.sx) * q; P.sy += (h.y - 6 - P.sy) * q;
            if (P.t < C.aim) return;
            P.st = "gone"; P.t = 0; addFx(s, new Fx { type = "muhbreak", x = P.sx, y = P.sy, t = 0, life = 0.9 }); s.events.Add("muhbreak");
            for (int i = 0; i < C.coins; i++) { double a = i * 1.7 + P.id, r = 8 + i % 3 * 5; s.pickups.Add(new Pickup { kind = "coin", x = P.sx + Cos(a) * r, y = P.sy + Sin(a) * r, v = 2 }); } s.muhGold += C.coins * 2;
            return;
          }
          if (!P.told && P.left <= C.warn) { P.told = true; s.events.Add("muhwarn"); }
          if (P.st == "fly") {
            if (Floor(P.a * 0.8) != Floor((P.a - dt * 3.1) * 0.8)) s.events.Add("muhbuzz" + (int)((Floor(P.a * 0.8) % 3 + 3) % 3));
            P.a += dt * 3.1; double w = C.orbit[0] + (C.orbit[1] - C.orbit[0]) * (0.5 + 0.5 * Sin(P.a * 2.3 + P.id)), q = Min(1, 7 * dt), tx = h.x + Cos(P.a) * w, ty = h.y + Sin(P.a * 1.3) * w * 0.55; P.x += (tx - P.x) * q; P.y += (ty - P.y) * q;
            if (P.left <= 0) { P.st = "aim"; P.t = 0; P.sx = h.x + (h.dirX < 0 ? -1 : 1) * 26; P.sy = h.y; s.events.Add("muhaim"); return; }
            if (P.t < C.buzz || h.hp <= 0 || s.over) return;
            bool me = s.stillT >= C.still && h.fly == null && !(h.dashT > 0); var e = me ? null : muhSeat(s, C); if (!me && e == null) return;
            P.st = "go"; P.t = 0; P.fx = P.x; P.fy = P.y; P.on = me ? 0 : e.id; P.bait = P.big = me; s.events.Add(me ? "muhme" : "muhgo"); return;
          }
          if (P.st == "down") { if (P.t >= C.down) { if (P.last != 0) s.events.Add("muhhe"); P.st = "fly"; P.t = 0; P.big = false; P.a = Atan2(P.y - h.y, P.x - h.x); } return; }
          // 'go' and 'sit': the shadow keeps to the head it has chosen, until it is too late
          double wait = P.bait ? C.self : C.sit, lu = C.lure[P.bait ? 1 : 0], pu = C.pull[P.bait ? 1 : 0] * dt; var Z = new List<Foe>(); forEnemiesNear(s, P.sx, P.sy, lu + 14, e => { if (muhFair(e) && kasFit(e) && !(e.sklF > s.t) && !(e.dazeT > 0)) Z.Add(e); });
          foreach (var e in Z) { double dx = P.sx - e.x, dy = P.sy - e.y, d = Hypot(dx, dy); if (d > (P.bait ? 15 : 7) && d < lu) { e.x += dx / d * pu; e.y += dy / d * pu; } }   // everybody wants to swat it
          bool held = P.st == "sit" && P.t >= wait - C.@lock;
          if (P.on > 0 && !held) {
            var e = s.enemies.Find(o => o.id == P.on && !o.dead);
            if (e == null) { double d = lu; forEnemiesNear(s, P.sx, P.sy, lu + 14, o => { double q = Hypot(o.x - P.sx, o.y - P.sy); if (muhFair(o) && (q < d || (q == d && e != null && o.id < e.id))) { d = q; e = o; } }); }   // it has fallen: over to the next
            if (e != null) { double q = Min(1, 14 * dt); P.on = e.id; P.sx += (e.x - P.sx) * q; P.sy += (e.y - P.sy) * q; } else P.on = -1;
          }
          if (P.on == 0 && !held) { P.sx = h.x; P.sy = h.y; }
          if (P.st == "go") { double u = Min(1, P.t / C.go), v = u * u * (3 - 2 * u); P.x = P.fx + (P.sx - P.fx) * v; P.y = P.fy + (P.sy - P.fy) * v; if (P.t >= C.go) { P.st = "sit"; P.t = 0; s.events.Add(P.bait ? "muhsat" : "muhsit"); } return; }
          P.x = P.sx; P.y = P.sy; if (P.t >= wait - 0.16 && P.t - dt < wait - 0.16) s.events.Add("muhfall");
          if (P.t >= wait) { muhSlap(s, P, C); P.st = "down"; P.t = 0; P.on = -1; P.bait = false; }
        }
    }
}
