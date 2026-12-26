// core.js: Стеклянные бусы (C321): beadFit, beadSnap, beadSystem, beadFall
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
        // Стеклянные бусы: a bead {id, c its colour, x, y, vx, vy, t s on the ground, n feet that slipped on it, d how far it has rolled};
        // one about to be knocked over: e.topT s left, e.topG how far down the row, e.topX, e.topY the way; e.downT s it lies yet, of e.downL;
        // e.beadAt: when it last fell
        static bool beadFit(Foe e) => swordFair(e) && !e.prop && !e.boss && (!T(e.state) || (e.state == "cast" && ENEMIES[e.type].ranged != null)) && e.hurl == null && e.lasso == null && e.bub == null && !e.net && !(e.pile > 0) && !(e.downT > 0) && !(e.combT > 0) && !(e.yawnT > 0) && !(e.napT > 0) && !T(ENEMIES[e.type].@float) && Array.IndexOf(CONFIG.hero.beads.over, e.type) < 0;
        static bool beadRested(Game s, Foe o) => !(o.topT > 0) && !(s.t - o.beadAt < CONFIG.hero.beads.again + CONFIG.hero.beads.down);
        internal static void beadSnap(Game s)
        {
          var C = CONFIG.hero.beads; var h = s.hero; double lv = s.stats.beads, n = C.n + C.nPer * (lv - 1), a0 = ++s.beadN * 0.9;
          s.beadOff = true; s.beadCd = C.every + C.everyPer * (lv - 1); s.beadRow = 0;
          for (int i = 0; i < n; i++) {
            double a = a0 + i / n * PI * 2, v = (C.v[0] + (C.v[1] - C.v[0]) * (i * 0.618 % 1)) * s.stats.area;
            s.beads.Add(new Bead { id = s.beadN * 100 + i, c = i % 6, x = h.x + Cos(a) * 3, y = h.y + 4 + Sin(a) * 3, vx = Cos(a) * v, vy = Sin(a) * v, t = 0, n = 0, d = i });
          }
          addFx(s, new Fx { type = "beadsnap", x = h.x, y = h.y, t = 0, life = 0.5, seed = s.beadN % 97 });
          s.events.Add("beadsnap");
        }
        internal static void beadSystem(Game s, double dt)
        {
          var C = CONFIG.hero.beads; var h = s.hero; double drag = Exp(-C.fric * dt), k0 = s.kills;
          bool gone = false; int got = 0;
          for (int i = 0; i < s.beads.Count; i++) {
            var b = s.beads[i];
            b.t += dt;
            b.x += b.vx * dt; b.y += b.vy * dt; b.d += Hypot(b.vx, b.vy) * dt; b.vx *= drag; b.vy *= drag;
            if (b.t > C.wait && h.hp > 0 && Hypot(b.x - h.x, b.y - h.y - 4) < C.pick) { b.n = 99; got++; gone = true; addFx(s, new Fx { type = "beadget", x = b.x, y = b.y, k = b.c, t = 0, life = 0.35 }); continue; }
            if (b.t >= C.life) { gone = true; continue; }
            Foe e = null; double near = 1e9;
            forEnemiesNear(s, b.x, b.y - 4, 2, o => { double q = Hypot(o.x - b.x, o.y - b.y + 4); if (q < near && beadRested(s, o) && beadFit(o)) { near = q; e = o; } });
            if (e == null) continue;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), a = b.id * 2.4 + b.n * 1.9;
            beadFall(s, e, dx / d, dy / d, 0); s.beadTrips++;
            b.vx = Cos(a) * C.kick; b.vy = Sin(a) * C.kick;
            if (++b.n >= C.trips) { gone = true; addFx(s, new Fx { type = "beadcrack", x = b.x, y = b.y, k = b.c, t = 0, life = 0.3 }); }
          }
          if (got > 0) {
            double hp = Min(h.maxHp, h.hp + got * C.mend);
            s.beadGot += got; s.beadMend += hp - h.hp; h.hp = hp; s.beadCd -= got * C.quick;
            s.events.Add("beadget" + JsNum.ToString(s.beadGot % 3));
          }
          if (gone) s.beads = s.beads.Where(b => b.t < C.life && b.n < C.trips).ToList();
          for (int i = 0; i < s.enemies.Count; i++) { var e = s.enemies[i]; if (e.topT > 0 && (e.topT -= dt) <= 0) { e.topT = 0; if (beadFit(e)) beadFall(s, e, e.topX, e.topY, e.topG); } }
          s.beadKills += s.kills - k0;
          if (s.beadOff && (s.beadCd -= dt) <= 0) {
            s.beadOff = false; s.beadCd = 0;
            if (s.stats.beads > 0) { addFx(s, new Fx { type = "beadset", x = h.x, y = h.y, t = 0, life = 0.6 }); s.events.Add("beadset"); }
          }
        }
        // over it goes, and takes those behind it along; `g`: how many fell before it in the row
        static void beadFall(Game s, Foe e, double ux, double uy, double g)
        {
          var C = CONFIG.hero.beads; double x = e.x + ux * 9, y = e.y + uy * 9; var L = new List<Foe>();
          e.beadAt = s.t;
          e.dazeT = Max(Or(e.dazeT, 0), e.elite ? C.down / 2 : C.down);
          if (!e.elite) e.downT = e.downL = C.down;
          s.beadFell++; s.beadBest = Max(s.beadBest, ++s.beadRow);
          addFx(s, new Fx { type = "beadslip", x = e.x, y = e.y, ux = ux, uy = uy, t = 0, life = 0.35 });
          s.events.Add("beadslip" + JsNum.ToString(Min(2, g)));
          damageEnemy(s, e, (C.dmg + C.dmgPer * (Max(1, s.stats.beads) - 1)) * (g > 0 ? C.share : 1), ux, uy, C.kb);
          if (e.state == "cast") { e.state = null; e.actCd = ENEMIES[e.type].ranged.every / 2; }   // the shot is lost
          if (g >= C.chain) return;
          forEnemiesNear(s, x, y, C.reach, o => { if (o != e && beadRested(s, o) && beadFit(o)) L.Add(o); });
          foreach (var o in L.OrderBy(p => Hypot(p.x - x, p.y - y)).ThenBy(p => p.id).Take((int)C.fan)) { o.topT = C.step; o.topG = g + 1; o.topX = ux; o.topY = uy; }
        }
    }
}
