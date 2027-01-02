// core.js: Посуда к счастью (C336): chinaFit, chinaPick, chinaStep, chinaRing, chinaHold, chinaSmash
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
        // Посуда к счастью (CONFIG.omen.china). s.china: the sets of crockery and the smashes to come (see State.cs); on a foe e.chinaT s it carries on yet
        static bool chinaFit(Foe o) => irisFit(o) && !o.boss && !(o.gildT > 0) && !(o.yawnT > 0) && !(o.napT > 0);
        static List<Foe> chinaPick(Game s, China k) {   // who is to carry them: from the thickest knot he can see, from one to the next
          var C = CONFIG.omen.china; var h = s.hero; List<Foe> L = new List<Foe>(), res = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.reach, e => { if (Hypot(e.x - h.x, e.y - h.y) < C.reach && Abs(e.x - h.x) < s.view.w / 2 - C.edge && e.y - h.y < s.view.h / 2 - C.edge && h.y - e.y < s.view.h / 2 - C.top && chinaFit(e)) L.Add(e); });
          if (L.Count < C.need) return res;
          Foe b = null; double best = -1e9;
          for (int i = 0; i < L.Count; i += (L.Count + 23) / 24) { double n = -Hypot(L[i].x - h.x, L[i].y - h.y) * C.far; foreach (var o in L) if (Hypot(o.x - L[i].x, o.y - L[i].y) < C.link) n++; if (n > best) { best = n; b = L[i]; } }
          double most = Min(C.most, C.n + k.more);
          while (b != null && res.Count < most) {
            res.Add(b); b = null;
            double bd = C.link;
            foreach (var o in L) {
              if (res.Contains(o)) continue;
              double d = 1e9; foreach (var p in res) d = Min(d, Hypot(o.x - p.x, o.y - p.y));
              if (d >= C.gap && d < bd) { bd = d; b = o; }
            }
          }
          return res;
        }
        internal static void chinaStep(Game s, double dt) {
          var C = CONFIG.omen.china; var k = s.china;
          if (s.chinaGlow > 0 && (s.chinaGlow -= dt) <= 0) { s.chinaGlow = 0; s.chinaLuck = 0; recalcStats(s); s.events.Add("chinadim"); }
          for (int i = 0; i < k.q.Count; i++) {   // those whose turn it is
            var p = k.q[i];
            if (s.t < p.at) continue;
            k.q.RemoveAt(i--);
            if (p.id != 0) {
              var e = s.enemies.Find(o => o.id == p.id);
              if (e == null || e.dead || !(e.chinaT > 0)) continue;
              p.x = e.x; p.y = e.y; e.chinaT = 0; e.under = false; e.chinaC = s.t + C.calm; e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            }
            chinaSmash(s, k, p);
          }
          if (k.n != 0) {   // is any of the set left?
            double left = k.q.Count;
            foreach (var e in s.enemies) if (e.chinaT > 0 && e.chinaN == k.id && !e.dead) left++;
            if (left != 0) return;
            if (k.row >= k.n && k.slip == 0) {   // the whole set, and in one go
              var h = s.hero; double a = h.facing < 0 ? PI : 0;
              s.chinaWhole++; k.more = Min(C.most - C.n, k.more + C.more);
              s.pickups.Add(new Pickup { kind = "coin", x = h.x + Cos(a) * 18, y = h.y, v = C.gold[0] + Floor(s.rng() * (C.gold[1] - C.gold[0] + 1)) });
              addFx(s, new Fx { type = "chinawhole", x = h.x, y = h.y, t = 0, life = 1 }); s.events.Add("chinawhole");
            }
            k.n = 0;
            return;
          }
          if (s.t < k.at) return;
          var L = chinaPick(s, k);
          if (L.Count < C.need) { k.at = s.t + C.again; s.chinaMiss++; return; }
          k.at = s.t + C.every; k.id++; k.n = L.Count; k.row = 0; k.slip = 0; s.chinaN++; s.chinaPut += L.Count;
          for (int i = 0; i < L.Count; i++) { var e = L[i]; e.chinaT = C.fall + C.hold + i * 0.05; e.chinaA = -i * 0.05; e.chinaN = k.id; e.chinaK = i; e.chinaV = Floor(s.rng() * 6); e.state = null; e.stateT = 0; e.under = true; e.kbx = e.kby = 0; }
          s.events.Add("chinaset");
        }
        static double chinaRing(Game s, China k) => k.ring = Max(k.ring + CONFIG.omen.china.wait, s.t);   // they go one after another, so that each is heard
        static void chinaHold(Game s, Foe e, double dt) {   // off to the hero, but gently: not a plate must fall
          var C = CONFIG.omen.china; var h = s.hero; var k = s.china;
          if (e.flash > 0) e.flash -= dt;
          if (k == null) { e.chinaT = 0; e.under = false; return; }
          double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1);
          if (s.freezeT > 0 && (e.chinaA < C.fall || d >= C.touch)) return;   // Ледяная печать: he can still run into it
          e.chinaA += dt;
          if (e.chinaA < C.fall) { e.chinaT -= dt; return; }   // it stands and catches them
          if ((e.chinaT -= dt) <= 0) { e.chinaT = 0; e.under = false; e.chinaC = s.t + C.calm; e.dazeT = Max(Or(e.dazeT, 0), C.daze); k.slip++; s.chinaSlip++; k.q.Add(new ChinaDue { id = 0, x = e.x, y = e.y, r = e.r, v = e.chinaV, how = 3, at = chinaRing(s, k) }); return; }
          if (d < C.touch && h.hp > 0 && h.fly == null && !(s.shaft != null && s.shaft.ride != null) && !k.q.Exists(p => p.id == e.id)) { k.q.Add(new ChinaDue { id = e.id, x = e.x, y = e.y, r = e.r, v = e.chinaV, how = 1, at = chinaRing(s, k) }); return; }
          if (d > C.near) { double m = e.speed * C.slow * dt; e.x += dx / d * m; e.y += dy / d * m; }
          foreach (var o in s.enemies) if (o != e && o.chinaT > 0 && !o.dead) {   // and not too near each other
            double x = e.x - o.x, y = e.y - o.y, l = Hypot(x, y);
            if (l < C.apart && l > 0.01) { double m = Min(C.apart - l, C.push * dt) / 2 / l; e.x += x * m; e.y += y * m; }
          }
        }
        static void chinaSmash(Game s, China k, ChinaDue p) {   // to smithereens: the shards fly, the ring runs on to those near by, and luck grows
          var C = CONFIG.omen.china; var src = s.dmgSrc; bool live = p.how != 3; double y = p.y + p.r * 0.5, dmg = C.dmg * (live ? 1 : C.miss) * enemyHpMul(s);
          if (live) {
            k.row = s.t - k.last < C.run ? k.row + 1 : 1; k.last = s.t; s.chinaBroke++; s.chinaBest = Max(s.chinaBest, k.row); if (p.how == 1) s.chinaTouch++;
            s.chinaLuck = Max(s.chinaLuck, Min(C.cap, k.row * C.luck)); s.chinaGlow = C.t; recalcStats(s);
            s.events.Add("chinabreak" + JsNum.ToString((k.row - 1) % 8));
            var L = new List<Foe>();
            foreach (var e in s.enemies) if (e.chinaT > 0 && !e.dead && e.chinaA >= 0 && Hypot(e.x - p.x, e.y - p.y) < C.ring && !k.q.Exists(q => q.id == e.id)) L.Add(e);
            L.Sort((a, b) => { double u = Hypot(a.x - p.x, a.y - p.y) - Hypot(b.x - p.x, b.y - p.y); return u < 0 ? -1 : u > 0 ? 1 : a.id.CompareTo(b.id); });
            foreach (var e in L) k.q.Add(new ChinaDue { id = e.id, x = e.x, y = e.y, r = e.r, v = e.chinaV, how = 2, at = chinaRing(s, k) });
          } else s.events.Add("chinaslip");
          addFx(s, new Fx { type = "chinasmash", x = p.x, y = p.y, r = C.r, k = p.v, n = live ? k.row : 0, r0 = p.r, t = 0, life = 0.8 });
          addFx(s, new Fx { type = "chinabits", x = p.x, y = y, k = p.v, seed = Floor(Abs(p.x * 7 + p.y * 13)) % 97, t = 0, life = 5 });
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          var near = s.enemies.FindAll(e => !e.dead && !e.under && !e.prop && !e.sleep && !(e.riseT > 0) && Hypot(e.x - p.x, (e.y + e.r * 0.5 - y) / C.squash) < C.r + e.r * 0.5);   // not by the grid: the one whose stack it was is not in it yet
          foreach (var e in near) {
            double dx = e.x - p.x, dy = e.y + e.r * 0.5 - y, l = Hypot(dx, dy), nx = l > 0.5 ? dx / l : 0, ny = l > 0.5 ? dy / l : 0;
            if (e.dead) continue;
            s.chinaHits++;
            damageEnemy(s, e, dmg, nx, ny, e.boss ? 0 : C.kb);
            if (e.dead) s.chinaKills++;
          }
          s.dmgSrc = src;
        }
    }
}
