// core.js: Каменное домино (C346): dominoFair, dominoRoom, dominoIn, dominoAct, dominoLay, dominoDrop, dominoBox, dominoCrowd, dominoStep, dominoStand, dominoHit, dominoBoom, dominoSlip, dominoTips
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
        // Каменное домино: w.doms, the rows about now (see State.cs); w.tips, those about to be knocked over. `wait` s a whole row stands till `crowd` have run in among it (fewer the
        // longer it stands); `wall`, `soft`, `up`, `shot`: how near a slab lets a foe and a shot, s till it is up; `big`, `pin`: an elite or a guardian takes the whole slab, and is slowed;
        // `lag`: how far behind him a slab rises; `need`, `close`, `room`: a ring takes so many slabs, he must come so near the first one, and it must hold so much ground; `curl`, `more`:
        // a row that is being brought round (since the last slab he has come less than `curl` of a `gap` farther from the first) gets up to `more` slabs over; `still` s on the spot, or
        // `old` s in all: it falls as it is; `see`: with no foe so near none is laid; `turn` s they take to turn; `drop` s from upright to the ground; `lie`, `sink` s on the ground;
        // `rise` s to get up; `daze` s (`stun` in a ring) those struck stand; `fling`: how hard the heave throws them; `tip`: s till the next falls, `fan` of them, within `reach`
        internal sealed class DominoK { public readonly double wait = 2, crowd = 6, wall = 7.5, big = 2, pin = 1, soft = 0.6, up = 0.15, shot = 8, lag = 13, need = 6, close = 20, room = 420, curl = 0.4, more = 7, still = 0.35, old = 9, see = 130, turn = 0.22, drop = 0.16, lie = 0.45, sink = 0.35, rise = 0.28, daze = 0.6, stun = 0.9, fling = 150, tip = 0.1, reach = 14; public readonly int fan = 2; }
        internal static readonly DominoK DOMINO = new DominoK();
        static bool dominoFair(Foe o) => swordFair(o) && o.state != "hide" && o.state != "sky";
        static double dominoRoom(List<DomSlab> L) {   // the ground a ring of slabs holds
          double a = 0;
          for (int i = 0; i < L.Count; i++) { DomSlab p = L[i], q = L[(i + 1) % L.Count]; a += p.x * q.y - q.x * p.y; }
          return Abs(a) / 2;
        }
        static bool dominoIn(List<DomSlab> L, double x, double y) {   // is that spot within the ring?
          bool c = false;
          for (int i = 0, j = L.Count - 1; i < L.Count; j = i++) if ((L[i].y > y) != (L[j].y > y) && x < (L[j].x - L[i].x) * (y - L[i].y) / (L[j].y - L[i].y) + L[i].x) c = !c;
          return c;
        }
        internal static void dominoAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var D = w.doms ??= new List<DomRow>(); bool off = h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.tumT > 0; double k0 = s.kills;
          foreach (var K in D) dominoStep(s, w, ws, K, dt);
          if (D.Exists(K => K.st == "gone")) w.doms = D.FindAll(K => K.st != "gone");
          if (w.tips != null && w.tips.Count > 0) dominoTips(s, w, ws, dt);
          s.domKills += s.kills - k0;
          var R = w.doms.Find(K => K.st == "lay");
          if (R == null) {
            if ((w.cd -= dt) > 0) return;
            if (off || h.hp <= 0 || !h.moving) return;
            var near = nearestEnemies(s, 1).FirstOrDefault();
            if (near == null || Hypot(near.x - h.x, near.y - h.y) > DOMINO.see) { w.cd = 0.2; return; }
            double l = Or(Hypot(h.dirX, h.dirY), 1);
            R = new DomRow { st = "lay", t = 0, ring = 0, back = 0, far = 0, n = 0, look = 0, L = new List<DomSlab>() };
            w.doms.Add(R);
            dominoLay(s, R, h.x - h.dirX / l * DOMINO.lag, h.y - h.dirY / l * DOMINO.lag, h.dirX / l, h.dirY / l);
            return;
          }
          if (off) return;
          var L = R.L; double gap = ws.gap;
          var P = L[L.Count - 1]; double dx = h.x - P.x, dy = h.y - P.y, d = Hypot(dx, dy);
          while (d >= gap + DOMINO.lag) {
            dominoLay(s, R, P.x + dx / d * gap, P.y + dy / d * gap, dx / d, dy / d);
            P = L[L.Count - 1]; dx = h.x - P.x; dy = h.y - P.y; d = Hypot(dx, dy);
            double far = Hypot(h.x - L[0].x, h.y - L[0].y);
            if (L.Count >= ws.count && (far - R.far > gap * DOMINO.curl || L.Count >= ws.count + DOMINO.more)) { dominoDrop(s, w, ws, R); return; }
            R.far = far;
          }
          if (L.Count >= DOMINO.need && Hypot(h.x - L[0].x, h.y - L[0].y) < DOMINO.close && dominoRoom(L) > DOMINO.room) {   // round he has come
            double x = 0, y = 0;
            foreach (var p in L) { x += p.x / L.Count; y += p.y / L.Count; }
            foreach (var p in L) { double ax = x - p.x, ay = y - p.y, l = Or(Hypot(ax, ay), 1); p.ux = ax / l; p.uy = ay / l; p.d = Min(ws.len * s.stats.area * ws.ring, Max(ws.len * s.stats.area, l)); }
            R.ring = 1; R.st = "turn"; R.t = 0; s.domRings++; w.cd = ws.cd * s.stats.cd;
            forEnemiesNear(s, x, y, 80, e => { if (dominoFair(e) && !e.boss && !e.prop && dominoIn(L, e.x, e.y)) e.luchT = Max(Or(e.luchT, 0), DOMINO.stun); });   // caught: they stand and stare
            addFx(s, new Fx { type = "domring", x = x, y = y, r = Sqrt(dominoRoom(L) / PI), t = 0, life = 0.6 }); s.events.Add("domring");
            return;
          }
          if (s.stillT > DOMINO.still || R.t > DOMINO.old) { if (L.Count < ws.count) s.domShort++; dominoDrop(s, w, ws, R); }
        }
        static void dominoLay(Game s, DomRow R, double x, double y, double ux, double uy) {
          R.L.Add(new DomSlab { x = x, y = y, ux = ux, uy = uy, ox = ux, oy = uy, t = 0, f = -1, hit = 0, d = 0, hurt = -9 });
          s.domLaid++; s.events.Add("domup" + (R.L.Count - 1) % 4);
        }
        static void dominoDrop(Game s, Weapon w, WNums ws, DomRow R) {   // back the way he came, each on to the one before it
          var L = R.L; int n = L.Count;
          for (int i = n - 1; i >= 0; i--) {
            var p = L[i];
            if (i > 0) { var q = L[i - 1]; double dx = q.x - p.x, dy = q.y - p.y, l = Or(Hypot(dx, dy), 1); p.ux = dx / l; p.uy = dy / l; }
            else if (n > 1) { p.ux = L[1].ux; p.uy = L[1].uy; } else { p.ux = -p.ux; p.uy = -p.uy; }
            p.d = ws.len * s.stats.area;
          }
          R.st = "wait"; R.t = 0; R.look = 0; w.cd = ws.cd * s.stats.cd;
        }
        static bool dominoBox(DomSlab p, double wide, double x, double y, double r) {   // is it before this slab, where it would come down?
          double dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy;
          return a > -4 - r * 0.5 && a < p.d + r && Abs(dy * p.ux - dx * p.uy) < wide + r * 0.6;
        }
        static double dominoCrowd(Game s, WNums ws, DomRow R) {   // how many stand where the row will fall (a guardian for all)
          var L = R.L; int at = L.Count / 2; double wide = (ws.wide + ws.puff) * s.stats.area, far = Max(Hypot(L[0].x - L[at].x, L[0].y - L[at].y), Hypot(L[L.Count - 1].x - L[at].x, L[L.Count - 1].y - L[at].y)), n = 0;
          forEnemiesNear(s, L[at].x, L[at].y, far + ws.gap * 2 + L[0].d + 14, e => { if (dominoFair(e) && !e.prop && L.Exists(p => dominoBox(p, wide, e.x, e.y, Or(e.r, 0)))) n += e.boss ? DOMINO.crowd : e.elite ? 2 : 1; });
          return n;
        }
        static void dominoStep(Game s, Weapon w, WNums ws, DomRow R, double dt) {
          var L = R.L; int n = L.Count;
          R.t += dt;
          foreach (var p in L) p.t += dt;
          if (R.st == "lay" || R.st == "wait" || R.st == "turn") dominoStand(s, L);
          if (R.st == "wait") {   // till the chase has run in among them
            if ((R.look -= dt) > 0 && R.t < DOMINO.wait) return;
            R.look = 0.1;
            if (R.t < DOMINO.wait && dominoCrowd(s, ws, R) < Max(1, DOMINO.crowd * (1 - R.t / DOMINO.wait))) return;
            R.st = "fall"; R.t = 0; s.events.Add("domgo");
            return;
          }
          if (R.st == "turn") { if (R.t >= DOMINO.turn) { R.st = "fall"; R.t = 0; } return; }
          if (R.st == "rise") {
            if (R.t < DOMINO.rise) return;
            foreach (var p in L) { p.ux = -p.ux; p.uy = -p.uy; p.f = -1; p.hit = 0; }
            R.st = "fall"; R.t = 0; R.back = 1; s.events.Add("domback");
            return;
          }
          if (R.st == "fall") {
            for (int i = 0; i < n; i++) {
              var p = L[i]; double at = (T(R.back) ? i : n - 1 - i) * ws.beat;
              if (R.t < at) continue;
              p.f = R.t - at;
              if (!T(p.hit) && p.f >= DOMINO.drop) { p.hit = 1; dominoHit(s, w, ws, R, p, i); }
            }
            if (R.t < (n - 1) * ws.beat + DOMINO.drop) return;
            R.t = 0; if (T(R.ring) && !T(R.back)) { dominoBoom(s, ws, R); s.domRound += R.n; }
            if (T(ws.both) && !T(R.back)) { R.st = "lie"; return; }
            R.st = "lie"; R.back = 2; s.domRows++; s.domBest = Max(s.domBest, R.n);
            return;
          }
          if (R.st == "lie") {
            if (R.back < 2) { if (R.t >= DOMINO.lie * 0.4) { R.st = "rise"; R.t = 0; } }
            else if (R.t >= DOMINO.lie + DOMINO.sink) R.st = "gone";
          }
        }
        static void dominoStand(Game s, List<DomSlab> L) {   // a standing slab is in the way of foes and of their shots; those too big or in the air do not mind it
          foreach (var p in L) {
            if (p.t < DOMINO.up) continue;
            forEnemiesNear(s, p.x, p.y, DOMINO.wall + 8, e => {
              if (e.boss || e.elite || e.prop || !dominoFair(e) || T(ENEMIES[e.type].@float) || ENEMIES[e.type].dive != null || CONFIG.hero.beads.over.Contains(e.type) || T(e.state)) return;
              double m = DOMINO.wall + e.r * DOMINO.soft, dx = e.x - p.x, dy = e.y - p.y, d = Hypot(dx, dy);
              if (d >= m) return;
              if (d < 0.01) { e.x += p.ux * m; e.y += p.uy * m; return; }
              e.x = p.x + dx / d * m; e.y = p.y + dy / d * m;
            });
            foreach (var z in s.hazards) if (Abs(z.x - p.x) < DOMINO.shot && Abs(z.y - p.y) < DOMINO.shot && flyingShot(z)) {
              z.dead = true; p.hurt = s.t; s.domShots++; addFx(s, new Fx { type = "domchip", x = z.x, y = z.y, ux = p.ux, uy = p.uy, seed = s.domShots % 7, t = 0, life = 0.35 }); s.events.Add("domchip");
            }
          }
        }
        static void dominoHit(Game s, Weapon w, WNums ws, DomRow R, DomSlab p, int i) {   // down it comes on whoever is before it
          double wide = ws.wide * s.stats.area, puff = ws.puff * s.stats.area; var hit = new List<Foe>();
          s.domSlabs++;
          forEnemiesNear(s, p.x + p.ux * p.d / 2, p.y + p.uy * p.d / 2, p.d / 2 + wide + puff + 14, e => { if (dominoFair(e) && dominoBox(p, wide + puff, e.x, e.y, Or(e.r, 0))) hit.Add(e); });
          foreach (var e in hit) {
            double side = (e.y - p.y) * p.ux - (e.x - p.x) * p.uy < 0 ? -1 : 1;
            if (e.dead) continue;
            bool under = dominoBox(p, wide, e.x, e.y, Or(e.r, 0));   // or only in the dust it throws up to its sides
            s.domHits++; R.n++;
            if (under && !e.boss && !e.prop) e.luchT = Max(Or(e.luchT, 0), T(R.ring) ? DOMINO.stun : DOMINO.daze);
            if (under && (e.boss || e.elite)) { e.slowT = Max(Or(e.slowT, 0), DOMINO.pin); e.slowBy = "domino"; }   // too big to miss: it catches the whole slab, and is pinned
            damageEnemy(s, e, ws.dmg * (T(R.ring) ? ws.crush : 1) * (under ? e.boss || e.elite ? DOMINO.big : 1 : ws.dust), (p.ux - p.uy * side) * 0.7, (p.uy + p.ux * side) * 0.7, T(R.ring) ? 0 : ws.kb);
            if (T(ws.slip) && !e.dead) dominoSlip(s, w, ws, e, p.ux, p.uy);
          }
          double x = p.x + p.ux * p.d / 2, y = p.y + p.uy * p.d / 2, far = p.d / 2 + wide + puff;
          foreach (var g in s.gems) if (!g.mag && Abs(g.x - x) < far && Abs(g.y - y) < far && dominoBox(p, wide + puff, g.x, g.y, 0)) { g.mag = true; g.age = 0; s.domGems++; }   // the crystals jump up, and off to him
          addFx(s, new Fx { type = "domslam", x = p.x, y = p.y, ux = p.ux, uy = p.uy, d = p.d, w = wide, r = puff, k = T(ws.both) ? 1 : 0, n = hit.Count, seed = Floor(Abs(p.x * 7 + p.y * 13)) % 97, t = 0, life = 0.4 });
          s.events.Add((T(ws.both) ? "domglass" : "domfall") + Math.Min(7, T(R.back) ? i % 8 : (R.L.Count - 1 - i) % 8));
        }
        static void dominoBoom(Game s, WNums ws, DomRow R) {   // the ring is down: the ground heaves, and flings out all in it and round it
          var L = R.L; double r = (Sqrt(dominoRoom(L) / PI) + ws.boom) * s.stats.area, x = 0, y = 0; var hit = new List<Foe>();
          foreach (var p in L) { x += p.x / L.Count; y += p.y / L.Count; }
          forEnemiesNear(s, x, y, r + 14, e => { if (dominoFair(e) && Hypot(e.x - x, e.y - y) < r + Or(e.r, 0)) hit.Add(e); });
          foreach (var e in hit) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y - y, d = Or(Hypot(dx, dy), 1);
            s.domHits++; R.n++;
            if (!e.boss && !e.prop) e.luchT = Max(Or(e.luchT, 0), DOMINO.stun);
            damageEnemy(s, e, ws.dmg * ws.crush, dx / d, dy / d, DOMINO.fling);
          }
          foreach (var g in s.gems) if (!g.mag && Hypot(g.x - x, g.y - y) < r) { g.mag = true; g.age = 0; s.domGems++; }
          addFx(s, new Fx { type = "domboom", x = x, y = y, r = r, k = T(ws.both) ? 1 : 0, n = hit.Count, t = 0, life = 0.6 }); s.events.Add("domboom");
        }
        static void dominoSlip(Game s, Weapon w, WNums ws, Foe e, double ux, double uy) {   // Хрустальное домино: flat on his back, and those behind him are next
          if (!beadFit(e) || s.t - e.beadAt < ws.slip + 1) return;
          double x = e.x + ux * 9, y = e.y + uy * 9; var near = new List<Foe>();
          e.beadAt = s.t; e.dazeT = Max(Or(e.dazeT, 0), e.elite ? ws.slip / 2 : ws.slip);
          if (!e.elite) e.downT = e.downL = ws.slip;
          if (e.state == "cast") { e.state = null; e.actCd = ENEMIES[e.type].ranged.every / 2; }   // the shot is lost
          s.domSlips++; addFx(s, new Fx { type = "beadslip", x = e.x, y = e.y, ux = ux, uy = uy, t = 0, life = 0.35 });
          w.tips ??= new List<DomTip>();
          forEnemiesNear(s, x, y, DOMINO.reach, o => { if (o != e && beadFit(o) && !(s.t - o.beadAt < ws.slip + 1) && !w.tips.Exists(q => q.id == o.id)) near.Add(o); });
          foreach (var o in near.OrderBy(p => Hypot(p.x - x, p.y - y)).ThenBy(p => p.id).Take(DOMINO.fan)) w.tips.Add(new DomTip { id = o.id, t = DOMINO.tip, ux = ux, uy = uy });
        }
        static void dominoTips(Game s, Weapon w, WNums ws, double dt) {
          var now = new List<DomTip>();
          foreach (var q in w.tips) if ((q.t -= dt) <= 0) now.Add(q);
          if (now.Count == 0) return;
          w.tips = w.tips.FindAll(q => q.t > 0);
          foreach (var q in now) {
            var e = s.enemies.Find(o => o.id == q.id);
            if (e == null || !beadFit(e)) continue;
            s.domHits++;
            damageEnemy(s, e, ws.dmg * Or(ws.share, 0), q.ux, q.uy, ws.kb);
            if (!e.dead) dominoSlip(s, w, ws, e, q.ux, q.uy);
          }
        }
    }
}
