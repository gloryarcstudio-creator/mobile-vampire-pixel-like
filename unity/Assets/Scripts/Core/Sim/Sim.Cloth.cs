// core.js: Скатерть-самобранка (C326): clothTake, clothGrow, feastFit, clothCall, feastHold, feastFree, clothRoll, clothShake, clothSystem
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
        // ---------- Скатерть-самобранка: a table that lays itself behind him, guests, and a knot ----------
        // s.cloth: the one that lies; on a foe e.feastT 1 on its way, 2 seated, 3 full, 4 rolled up; e.feastI its place, e.feastN the cloth (see State.cs)
        static readonly int[] CLOTH_SIDES = { -1, 1 };
        internal static void clothTake(Game s) {
          var h = s.hero; var k = s.cloth;
          s.clothN++;
          if (k != null && (k.st == "roll" || k.st == "tie")) { k.more = true; return; }   // it will lie down again once these are out
          if (k != null) {
            foreach (var S in k.seats) if (S.e == 0) { S.left = 1; S.ate = false; S.t0 = s.t; }
            k.t = 0; s.events.Add("clothmore");
            return;
          }
          double a = Atan2(h.dirY, h.dirX), x = h.x - h.dirX * 4, y = h.y + CONFIG.bog.foot - h.dirY * 4;
          s.cloth = new Cloth { id = ++s.clothSeq, st = "lay", t = 0, x = x, y = y, a = a, L = 0, pts = new List<ClothPt> { new ClothPt { x = x, y = y, a = a } }, seats = new List<ClothSeat>(), at = 0, bx = x, by = y, ba = a, got = 0, fed = 0, more = false };
          s.events.Add("cloth");
        }
        static void clothGrow(Game s, Cloth k, double m) {   // m more of it off the roll, the way it faces
          var C = CONFIG.props.cloth; double L0 = k.L;
          k.x += Cos(k.a) * m; k.y += Sin(k.a) * m; k.L += m;
          var P = k.pts;
          if (k.L >= P.Count * C.step) P.Add(new ClothPt { x = k.x, y = k.y, a = k.a });
          double n = Floor((k.L - 6) / C.seat);
          if (n > Floor((L0 - 6) / C.seat) && k.L > 6) {   // the next two places, a dish on each
            foreach (int m2 in CLOTH_SIDES) {
              double nx = -Sin(k.a) * m2, ny = Cos(k.a) * m2; int j = k.seats.Count;
              k.seats.Add(new ClothSeat { x = k.x + nx * C.off, y = k.y + ny * C.off, tx = k.x + nx * 4.5, ty = k.y + ny * 4.5, d = k.L, dish = (j * 3 + k.id * 2) % 8, left = 1, e = 0, ate = false, t0 = s.t });
            }
            s.events.Add("clothdish" + (int)(n % 3));
          }
        }
        static bool feastFit(Foe o) => gazeFit(o) && !(o.gazeT > 0) && !(o.jigT > 0) && !(o.fernT > 0) && !T(o.den) && !(o.huskTo > 0) && !o.calm && !T(ENEMIES[o.type].thief);   // whom it can call to the table
        static void clothCall(Game s, Cloth k) {   // the free places look for guests
          var C = CONFIG.props.cloth; var on = new HashSet<double>();
          foreach (var e in s.enemies) if (e.feastT > 0 && e.feastN == k.id && !e.dead) on.Add(e.id);
          foreach (var S in k.seats) if (S.e != 0 && !on.Contains(S.e)) S.e = 0;   // it was felled at the table: the place is free, and what is left on the dish
          for (int i = 0; i < k.seats.Count; i++) {
            var S = k.seats[i];
            if (S.e != 0 || S.left <= 0) continue;
            Foe b = null; double bd = C.call;
            forEnemiesNear(s, S.x, S.y, C.call, e => { if (e.boss || e.feastT > 0 || !feastFit(e)) return; double d = Hypot(e.x - S.x, e.y - S.y); if (d < bd) { bd = d; b = e; } });
            if (b == null) continue;
            S.e = b.id; b.feastT = 1; b.feastI = i; b.feastN = k.id; b.state = null;
          }
        }
        static void feastHold(Game s, Foe e, double dt) {   // off to its place, or at it: no bites, no spells
          var k = s.cloth; var C = CONFIG.props.cloth;
          if (k == null || k.id != e.feastN) { feastFree(e); return; }
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (e.feastT == 4) { e.x = k.bx; e.y = k.by - e.r; e.kbx = e.kby = 0; return; }   // in the roll
          var S = k.seats[(int)e.feastI]; double tx = S.x, ty = S.y - e.r * 0.8, dx = tx - e.x, dy = ty - e.y, d = Hypot(dx, dy), m = Max(C.rush, e.speed * C.run) * dt;
          e.kbx *= 0.5; e.kby *= 0.5;
          if (d > m) { e.x += dx / d * m + e.kbx * dt; e.y += dy / d * m + e.kby * dt; return; }
          e.x = tx; e.y = ty;
          if (e.feastT == 1) { e.feastT = 2; s.clothSat++; if (s.t - s.clothSnd > 0.08) { s.clothSnd = s.t; s.events.Add("clothsit"); } }
          if (e.feastT == 2) {
            double l0 = S.left; S.left = Max(0, S.left - dt / C.eat * (e.elite ? 2 : 1));
            if (Floor(S.left * 3) < Floor(l0 * 3 - 1e-9)) s.events.Add("clothmunch" + (int)(e.id % 3));
            if (S.left <= 0) { e.feastT = 3; k.fed++; s.clothFed++; s.clothBest = Max(s.clothBest, k.fed); }
          }
        }
        static void feastFree(Foe e) { e.feastT = 0; if (e.under) e.under = false; }
        static void clothRoll(Game s, Cloth k, double dt) {   // from its first end to its last, and the guests in it
          var C = CONFIG.props.cloth; int i0 = (int)Min(k.pts.Count - 1, Floor(k.at / C.step));
          k.at = Min(k.L, k.at + C.roll * Min(1, 0.25 + k.t * 1.6) * dt);
          int i = (int)Min(k.pts.Count - 1, Floor(k.at / C.step)); var P = k.pts[i];
          k.bx = P.x; k.by = P.y; k.ba = P.a;
          for (int j = i0; j <= i; j++) {
            var q = k.pts[j];
            forEnemiesNear(s, q.x, q.y, C.sweep + 8, e => {
              if (e.boss || e.prop || e.feastT == 4 || Hypot(e.x - q.x, e.y + e.r * 0.8 - q.y) >= C.sweep) return;
              bool guest = e.feastT > 0 && e.feastN == k.id;
              if (!guest && !feastFit(e)) return;
              if (e.elite) { if (guest) { feastFree(e); e.dazeT = Max(Or(e.dazeT, 0), 0.8); } return; }   // too much for the cloth
              if (k.got >= C.most) { if (guest) feastFree(e); return; }
              e.feastT = 4; e.feastN = k.id; e.under = true; e.state = null; e.kbx = e.kby = 0; k.got++; s.clothRolled++;
              if (k.got % 2 != 0) s.events.Add("clothgrab" + (int)(k.got % 3));
            });
          }
          if (k.at >= k.L) {   // whoever has not reached the table by now goes hungry
            foreach (var e in s.enemies) if (e.feastT > 0 && e.feastT < 4) feastFree(e);
            k.st = "tie"; k.t = 0; s.events.Add("clothtie");
          }
        }
        static void clothShake(Game s, Cloth k) {   // the knot comes undone and they all fly out
          var C = CONFIG.props.cloth; double x = k.bx, y = k.by, dmg = (C.dmg + C.each * k.got) * enemyHpMul(s); var src = s.dmgSrc; var near = new List<Foe>();
          int i = 0;
          foreach (var e in s.enemies) if (e.feastT == 4) {
            double a = i * 2.39996 + k.id, q = 5 + 1.9 * Sqrt(i) * 2; i++;
            e.feastT = 0; e.under = false; e.x = x + Cos(a) * q; e.y = y + Sin(a) * q * C.squash - e.r * 0.8;
            if (!e.dead) near.Add(e);
          }
          forEnemiesNear(s, x, y, C.r + 12, e => { if (!e.dead && !e.under && !near.Contains(e) && swordFair(e) && Hypot(e.x - x, (e.y + e.r * 0.8 - y) / C.squash) < C.r) near.Add(e); });
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y + e.r * 0.8 - y, l = Or(Hypot(dx, dy), 1), K0 = s.kills;
            if (!e.boss && !e.prop) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            s.clothStruck++; damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / l, dy / l, e.boss || e.prop ? 0 : C.kb);
            if (s.kills > K0) s.clothKills++;
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "clothshake", x = x, y = y, r = C.r, n = Min(30, k.got), big = k.fed >= C.need, t = 0, life = 0.9 });
          s.events.Add("clothshake");
          double n = Min(C.coins, Floor(k.fed / C.per));
          for (int j = 0; j < n; j++) {
            double a = j / n * PI * 2 + 0.4, v = C.gold[0] + Floor(s.rng() * (C.gold[1] - C.gold[0] + 1));
            s.pickups.Add(new Pickup { kind = "coin", x = x + Cos(a) * 16, y = y - CONFIG.bog.foot + Sin(a) * 10, v = v }); s.clothGold += v;
          }
          if (k.fed >= C.need) { s.pickups.Add(new Pickup { kind = "chest", x = x, y = y - CONFIG.bog.foot }); s.clothChests++; s.events.Add("clothprize"); }
          s.cloth = null;
          if (k.more) { s.clothN--; clothTake(s); }
        }
        internal static void clothSystem(Game s, double dt) {
          var C = CONFIG.props.cloth; var h = s.hero; var k = s.cloth; double foot = CONFIG.bog.foot;
          if (k.st == "lay") {
            bool away = saluteAway(s); double gx = h.x - k.x, gy = h.y + foot - k.y, d = Hypot(gx, gy);
            k.t += dt;
            if (k.t >= C.lay && k.L < C.least) clothGrow(s, k, C.self * dt);   // he stood still: it lays itself
            else if (!away && k.L < C.len && d > C.rope) { k.a = Atan2(gy, gx); clothGrow(s, k, Min(Min(d - C.rope, C.len - k.L), C.step)); }
            k.bx = k.x; k.by = k.y; k.ba = k.a;
            if (k.L >= C.len || (k.t >= C.lay && k.L >= C.least)) { k.st = "feast"; k.t = 0; s.events.Add("clothlaid"); }
          } else k.t += dt;
          if (k.st == "lay" || k.st == "feast") {
            if (Floor(s.t * 6) != Floor((s.t - dt) * 6)) clothCall(s, k);
            if (h.hp < h.maxHp && h.hp > 0 && !saluteAway(s) && chMod(s, "potions", 1, (a, v) => a * v) > 0) foreach (var S in k.seats) {   // «Без зелий» holds here too
              if (S.e != 0 || S.left <= 0 || Hypot(h.x - S.tx, h.y + foot - S.ty) >= C.reach) continue;
              S.left = 0; S.ate = true; h.hp = Min(h.maxHp, h.hp + C.bite); s.clothAte++;
              addFx(s, new Fx { type = "clothbite", x = S.tx, y = S.ty, n = S.dish, t = 0, life = 0.5 }); s.events.Add("clothbite");
              break;
            }
            if (k.st == "feast") {
              bool bare = k.seats.TrueForAll(S => S.left <= 0);
              if (bare || k.t >= C.t) { if (bare) s.clothBare++; k.st = "roll"; k.t = bare ? -0.5 : 0; s.events.Add("clothroll"); }   // (a moment for the last to doze off)
            }
          } else if (k.st == "roll") { if (k.t > 0) clothRoll(s, k, dt); }
          else if (k.t >= C.tie) clothShake(s, k);
        }
    }
}
