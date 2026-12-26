// core.js: Просыпанная соль (C318): saltFit, inPile, saltSpot, saltNear, saltStep, pileTake, saltFall, pileHold, pileSystem, pileStep, pileBeat, pileEnd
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
        // Просыпанная соль (CONFIG.omen.salt). s.salt: the pinch; s.piles: the free-for-alls (see State.cs); a foe in one carries its number (e.pile)
        static bool saltFit(Foe o) => lassoable(o, CONFIG.omen.salt.big) && fernFit(o) && !(o.fernT > 0) && !o.calm;
        static bool pileRival(Foe e) => (e.elite || e.boss) && !(e.dead || e.prop || e.sleep || e.under || e.riseT > 0 || e.state == "hide" || e.state == "sky");   // too big to be drawn in: they beat it up
        static double inPile(Pile P, double x, double y) => Hypot(x - P.x, (y - P.y) / CONFIG.omen.salt.squash);
        static bool saltSpot(Game s, Salt k) {   // the thickest knot behind his left shoulder: true if it is worth a pinch
          var C = CONFIG.omen.salt; var h = s.hero; double l = Or(Hypot(h.dirX, h.dirY), 1), dx = h.dirX / l, dy = h.dirY / l, ca = Cos(C.turn), sa = Sin(C.turn), bx = dy * sa - dx * ca, by = -dx * sa - dy * ca, lim = Cos(C.side); var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.reach, e => {
            double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y);
            if (d < C.reach && x * bx + y * by > d * lim && inSight(s, e) && saltFit(e)) L.Add(e);
          });
          double best = C.need - 1;
          for (int i = 0; i < L.Count; i += (L.Count + 29) / 30) {
            double n = 0;
            if (Abs(L[i].x - h.x) > s.view.w / 2 - C.edge || Abs(L[i].y - h.y) > s.view.h / 2 - C.edge) continue;   // he should see the brawl he starts
            foreach (var o in L) if (Hypot(o.x - L[i].x, (o.y - L[i].y) / C.squash) < C.r) n++;
            if (n > best) { best = n; k.x = L[i].x; k.y = L[i].y; k.to = L[i].id; }
          }
          return best >= C.need;
        }
        static List<Foe> saltNear(Game s, double x, double y, double r) {
          var L = new List<Foe>();
          forEnemiesNear(s, x, y, r + 10, e => { if (saltFit(e) && Hypot(e.x - x, (e.y - y) / CONFIG.omen.salt.squash) < r) L.Add(e); });
          return L;
        }
        internal static void saltStep(Game s, double dt) {
          var C = CONFIG.omen.salt; var k = s.salt; var h = s.hero;
          if (s.piles.Count > 0) pileSystem(s, dt);
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at || k.t < 0.1 || s.piles.Count > 0 || saluteAway(s)) return;
            k.t = 0;
            if (saltSpot(s, k)) { k.st = "up"; s.events.Add("saltup"); }
          } else if (k.st == "up") {   // the spot goes with the foe in the middle till he throws
            foreach (var e in s.enemies) if (e.id == k.to && !e.dead) { k.x = e.x; k.y = e.y; break; }
            if (k.t < C.wind) return;
            var L = saltNear(s, k.x, k.y, C.r * 1.4);
            if (L.Count > 0) { double x = 0, y = 0; foreach (var e in L) { x += e.x; y += e.y; } k.x = x / L.Count; k.y = y / L.Count; }
            k.st = "fly"; k.t = 0; k.x0 = h.x; k.y0 = h.y; s.saltN++; s.events.Add("salttoss");
          } else if (k.t >= C.fly) { k.st = "rest"; k.t = 0; saltFall(s, k); }
        }
        static void pileTake(Game s, Pile P, Foe e) {
          e.pile = P.id; e.pileT = s.t; e.kbx = e.kby = 0; P.n++; P.all++; s.pileIn++;
        }
        static void saltFall(Game s, Salt k) {   // it comes down: whoever it falls on is ready for a fight
          var C = CONFIG.omen.salt; var L = saltNear(s, k.x, k.y, C.r);
          addFx(s, new Fx { type = "saltfall", x = k.x, y = k.y, r = C.r, n = L.Count, t = 0, life = 2.4 });
          s.events.Add("saltfall");
          if (L.Count < 2) { s.saltMiss++; k.at = s.t + C.again; return; }
          k.at = s.t + C.every; s.pileN++; s.saltTook += L.Count;
          var P = new Pile { id = ++s.pileSeq, x = k.x, y = k.y, st = "spat", t = 0, life = C.life, n = 0, all = 0, r = 0, vx = 0, vy = 0, boot = 0, roll = 0, beat = 0, low = 0, hits = 0, dead = false };
          foreach (var e in L) if (P.n < C.most) pileTake(s, P, e);
          s.piles.Add(P);
        }
        // in the free-for-all it does nothing else: pileSystem moves it
        static void pileHold(Game s, Foe e, double dt) {
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (e.dazeT > 0) e.dazeT -= dt;
          e.kbx = e.kby = 0;
          if (!s.piles.Exists(P => P.id == e.pile)) e.pile = 0;
        }
        static void pileSystem(Game s, double dt) {
          if (s.freezeT > 0) return;   // Ледяная печать: the whole heap of them stands frozen
          foreach (var P in s.piles) {
            if (P.dead) continue;
            var own = new List<Foe>();
            foreach (var e in s.enemies) if (e.pile == P.id && !e.dead) own.Add(e);
            pileStep(s, P, own, dt);
          }
          if (s.piles.Exists(P => P.dead)) s.piles = s.piles.FindAll(P => !P.dead);
        }
        static void pileStep(Game s, Pile P, List<Foe> own, double dt) {
          var C = CONFIG.omen.salt; var h = s.hero;
          P.t += dt; P.n = own.Count;
          if (P.n > 1) P.low = 0;
          else if (P.st == "spat") { s.salt.at = Min(s.salt.at, s.t + C.again); pileEnd(s, P, own); return; }   // felled before they came to blows
          else if ((P.low += dt) > C.wait) { pileEnd(s, P, own); return; }   // the dust hangs a while: others are on their way
          if (P.st == "spat") {
            if (P.t < C.spat) return;
            P.st = "mill"; P.t = 0; P.r = C.r0; P.beat = C.beat;
            foreach (var e in own) e.pileT = s.t;
            s.events.Add("pilestart");
            pileHush(s, P);
          }
          if (P.t >= P.life || Hypot(P.x - h.x, P.y - h.y) > C.lost) { pileEnd(s, P, own); return; }
          bool free = s.t >= P.roll;
          double hd = Hypot(h.x - P.x, h.y - P.y), bx = 0, by = 0, bd = C.hunt; Foe big = null;
          if (free && hd <= C.hunt) forEnemiesNear(s, P.x, P.y, C.hunt, e => { if (!pileRival(e)) return; double d = Hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; big = e; } });
          if (big != null && bd > P.r * 0.4) { bx = (big.x - P.x) / bd; by = (big.y - P.y) / bd; }
          bool after = free && big == null && hd > C.near;   // it keeps up with him and picks up all who are at his heels
          if (after) { bx = (h.x - P.x) / hd; by = (h.y - P.y) / hd; }
          bd = C.seek;
          if (free && big == null && !after && P.n < C.most) forEnemiesNear(s, P.x, P.y, C.seek, e => { if (e.pile > 0 || !saltFit(e)) return; double d = Hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; bx = (e.x - P.x) / Or(d, 1); by = (e.y - P.y) / Or(d, 1); } });
          double v = big != null || after ? C.rush : free ? C.speed : 0, k = Min(1, (free ? 4 : 1.6) * dt);   // after whoever is nearest, or where he has kicked it
          P.vx += (bx * v - P.vx) * k; P.vy += (by * v - P.vy) * k;
          P.x += P.vx * dt; P.y += P.vy * dt;
          P.r += (C.r0 + C.grow * Sqrt(P.n) - P.r) * Min(1, dt * 6);
          if (s.t >= P.boot && h.fly == null && inPile(P, h.x, h.y) < P.r + C.boot) {   // the hero's boot
            double dx = P.x - h.x, dy = P.y - h.y;
            if (h.moving) { dx = h.dirX; dy = h.dirY; }
            double l = Or(Hypot(dx, dy), 1);
            P.vx = dx / l * C.push; P.vy = dy / l * C.push; P.boot = s.t + C.rest; P.roll = s.t + C.roll; P.life = Min(C.cap, P.life + C.kick);
            s.pileKicks++; s.events.Add("pilekick");
            addFx(s, new Fx { type = "pilekick", x = h.x + dx / l * 6, y = h.y + CONFIG.bog.foot + dy / l * 6, dx = dx / l, dy = dy / l, t = 0, life = 0.3 });
          }
          double got = 0;
          if (P.n < C.most) forEnemiesNear(s, P.x, P.y, P.r + 12, e => {
            if (P.n >= C.most || e.pile > 0 || !saltFit(e) || inPile(P, e.x, e.y) > P.r + e.r * 0.6) return;
            pileTake(s, P, e); own.Add(e); got++;
          });
          if (got > 0) {
            P.life = Min(C.cap, P.life + C.more * got);
            if (s.t - s.pileSnd >= 0.12) { s.pileSnd = s.t; s.events.Add("pilemore"); }
          }
          s.pileBest = Max(s.pileBest, P.all);
          int n = own.Count; double m = Min(1, dt * 9);
          for (int i = 0; i < n; i++) {   // round and round each other
            var e = own[i]; double q = Sqrt((i + 0.5) / n) * 0.75 * P.r, a = i * 2.39996 + P.t * 2.6;
            e.x += P.vx * dt; e.y += P.vy * dt;
            e.x += (P.x + Cos(a) * q - e.x) * m; e.y += (P.y + Sin(a) * q * C.squash - e.y) * m;
          }
          if ((P.beat -= dt) <= 0) { P.beat += C.beat; if (own.Count > 1) { P.hits++; pileBeat(s, P, own); } }
        }
        static void pileHush(Game s, Pile P) {   // everybody turns to look: spells half cast and shots in the air come to nothing
          var C = CONFIG.omen.salt;
          for (int i = 0; i < s.hazards.Count; i++) { var z = s.hazards[i]; if (!flyingShot(z) || !(Hypot(z.x - P.x, z.y - P.y) < C.call)) continue;
            z.dead = true; s.pileShots++;
            addFx(s, new Fx { type = "chalkshot", x = z.x, y = z.y, t = 0, life = 0.4 });
          }
          foreach (var e in s.enemies) if (!e.dead && e.state == "cast" && ENEMIES[e.type].ranged != null && Hypot(e.x - P.x, e.y - P.y) < C.call) { e.state = null; e.actCd = ENEMIES[e.type].ranged.every; }
        }
        static void pileBeat(Game s, Pile P, List<Foe> own) {   // everyone gets it from everyone
          var C = CONFIG.omen.salt; var src = s.dmgSrc; var soft = s.softHit; double dmg = C.dmg * (1 + C.each * (Min(C.count, own.Count) - 1)) * enemyHpMul(s); int m = s.fx.Count;
          double sum = 0;
          s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
          foreach (var e in own) { if (e.dead) continue; double hp0 = e.hp; damageEnemy(s, e, dmg, 0, 0, 0); sum += Max(0, hp0 - Max(0, e.hp)); }
          { var keep = new List<Fx>(); for (int i = 0; i < s.fx.Count; i++) if (i < m || s.fx[i].type != "num") keep.Add(s.fx[i]); s.fx = keep; }   // one number for the lot of them
          var hit = new List<Foe>();
          forEnemiesNear(s, P.x, P.y, P.r + 20, e => { if (pileRival(e) && inPile(P, e.x, e.y) < P.r + e.r) hit.Add(e); });
          foreach (var e in hit) {
            double hp0 = e.hp;
            damageEnemy(s, e, dmg * own.Count * C.fist, 0, 0, 0);
            s.pileBig += Max(0, hp0 - Max(0, e.hp)); if (e.dead) s.pileFelled++;
          }
          s.dmgSrc = src; s.softHit = soft;
          s.pileDmg += sum;
          if (sum >= 1) addFx(s, new Fx { type = "num", x = P.x + (P.hits % 3 - 1) * 5, y = P.y - P.r - 17, v = Round(sum), t = 0, life = 0.5 });
          s.events.Add("pilehit" + (int)(P.hits % 3));
        }
        static void pileEnd(Game s, Pile P, List<Foe> own) {   // out of breath: they fly apart and lie where they fall
          var C = CONFIG.omen.salt;
          P.dead = true; s.pileBest = Max(s.pileBest, P.all);
          foreach (var e in own) {
            double dx = e.x - P.x, dy = e.y - P.y, l = Or(Hypot(dx, dy), 1);
            e.pile = 0; e.kbx = dx / l * C.kb; e.kby = dy / l * C.kb; e.kbSrc = null; e.kbHit = 0; e.bowl = 0;
            e.dazeT = Max(Or(e.dazeT, 0), C.daze);
          }
          if (P.st == "spat") return;
          addFx(s, new Fx { type = "pileend", x = P.x, y = P.y, r = P.r, n = P.all, t = 0, life = 0.7 });
          s.events.Add(P.all >= C.huge ? "pileendbig" : "pileend");
        }
    }
}
