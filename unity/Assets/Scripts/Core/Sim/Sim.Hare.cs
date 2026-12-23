// core.js: Солнечный зайчик (C292): hareAct, hareAim, hareHop, hareLand, hareGlow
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
        // Солнечный зайчик: w.hares, each at x, y, its hop from x0, y0 to x1, y1, t since the hop began (it lands at `fly` s and
        // sits until `cd`), up in the air, flip facing left. `fan`: rad between two hares; `seek`: how far from the hero it looks
        // for foes, `side`: how squarely across from his way (the cosine); `far`: how far it hops at a time; `leash`: further
        // than that from the hero it leaps all the way
        internal sealed class HareK { public readonly double fly = 0.26, fan = 0.95, seek = 105, side = 0.25, far = 110, leash = 150, start = 0.15; }
        internal static readonly HareK HARE = new HareK();
        internal static void hareAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var H = HARE; var L = w.hares ??= new List<WeaponHare>(); double cd = Max(H.fly + 0.04, ws.cd * s.stats.cd), R = ws.r * s.stats.area;
          while (L.Count < ws.count) L.Add(new WeaponHare { x = h.x, y = h.y, x0 = h.x, y0 = h.y, x1 = h.x, y1 = h.y, t = cd - H.start - cd * L.Count / ws.count, up = false, flip = h.facing > 0 });
          if (L.Count > ws.count) L.RemoveRange((int)ws.count, L.Count - (int)ws.count);
          for (int i = 0; i < L.Count; i++) {
            var c = L[i];
            c.t += dt;
            if (c.up) {
              double k = Min(1, c.t / H.fly);
              c.x = c.x0 + (c.x1 - c.x0) * k; c.y = c.y0 + (c.y1 - c.y0) * k;
              if (k >= 1) { c.up = false; hareLand(s, w, ws, c, R); }
            } else if (c.t >= cd) hareHop(s, w, ws, c, i, R);
          }
          if (w.suns != null) hareGlow(s, w, ws, dt);
        }
        // the foe with the most others round it (within `R`), of those within `H.seek` of the hero that lie on the bearing (ux, uy),
        // `side` the cosine it may be off by, and where no other hare is bound; null: nobody there
        static Foe hareAim(Game s, Weapon w, WeaponHare c, double ux, double uy, double R, double side)
        {
          var h = s.hero; var H = HARE;
          Foe best = null; double top = 0, bd = 1e9;
          forEnemiesNear(s, h.x, h.y, H.seek, e => {
            if (e.dead || e.prop || e.sleep || e.thrall != null || e.calm || e.under || !inSight(s, e)) return true;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            if (d > H.seek || dx * ux + dy * uy < side * d) return true;
            foreach (var o in w.hares) if (o != c && Hypot(o.x1 - e.x, o.y1 - e.y) < R) return true;
            double n = 0;
            forEnemiesNear(s, e.x, e.y, R, o => { if (!o.dead && !o.prop && Hypot(o.x - e.x, o.y - e.y) < R + o.r) n++; return true; });
            if (n > top || (n == top && d < bd)) { best = e; top = n; bd = d; }
            return true;
          });
          return best;
        }
        // where to: across from where the hero runs (each hare on its own bearing), into the thickest of the foes there; if there is
        // nobody, to the empty spot `range` off. While he stands, to the thickest place about him
        static void hareHop(Game s, Weapon w, WNums ws, WeaponHare c, int i, double R)
        {
          var h = s.hero; var H = HARE; bool cross = T(ws.cross); double off = cross ? i * PI * 2 / ws.count : (i - (ws.count - 1) / 2) * H.fan;
          double a = (h.moving ? Atan2(-h.dirY, -h.dirX) : h.facing > 0 ? PI : 0) + off, ux = Cos(a), uy = Sin(a);
          var e = h.moving || cross ? hareAim(s, w, c, ux, uy, R, H.side) : hareAim(s, w, c, 0, 0, R, -1);
          double x = h.x + ux * ws.range, y = h.y + uy * ws.range;
          if (e != null) { x = e.x; y = e.y; } else if (!h.moving && !cross) { x = c.x; y = c.y; }
          double dx = x - c.x, dy = y - c.y, d = Hypot(dx, dy), k = d > H.far && Hypot(c.x - h.x, c.y - h.y) < H.leash ? H.far / d : 1;
          c.x0 = c.x; c.y0 = c.y; c.x1 = c.x + dx * k; c.y1 = c.y + dy * k; c.t = 0; c.up = true;
          if (Abs(dx) > 2) c.flip = dx < 0;
        }
        static void hareLand(Game s, Weapon w, WNums ws, WeaponHare c, double R)
        {
          double k0 = s.kills, n = 0;
          forEnemiesNear(s, c.x, c.y, R + 12, e => {
            if (e.dead || e.sleep || e.thrall != null || e.calm || e.under) return true;
            double dx = e.x - c.x, dy = e.y - c.y, d = Hypot(dx, dy);
            if (d >= R + e.r) return true;
            if (!e.prop) n++;
            damageEnemy(s, e, ws.dmg, dx / Or(d, 1), dy / Or(d, 1), ws.kb);
            return true;
          });
          s.hareN++; s.hareHits += n; s.hareKills += s.kills - k0; s.hareBest = Max(s.hareBest, n);
          addFx(s, new Fx { type = "hareland", x = c.x, y = c.y, r = R, n = n, t = 0, life = 0.4 });
          if (n != 0) s.events.Add(n >= 6 ? "harebig" : "harehit");
          if (T(ws.glow)) (w.suns ??= new List<HareSun>()).Add(new HareSun { x = c.x, y = c.y, r = R, t = 0, next = ws.tick });
        }
        // Солнцеворот: the lit ground burns on
        static void hareGlow(Game s, Weapon w, WNums ws, double dt)
        {
          double k0 = s.kills;
          foreach (var p in w.suns) {
            p.t += dt;
            if (p.t < p.next) continue;
            p.next += ws.tick;
            forEnemiesNear(s, p.x, p.y, p.r + 12, e => {
              if (e.dead || e.prop || e.sleep || e.thrall != null || e.calm || e.under || Hypot(e.x - p.x, e.y - p.y) >= p.r + e.r) return true;
              s.softHit = true; damageEnemy(s, e, ws.dmg * ws.after, 0, 0, 0); s.softHit = false;
              return true;
            });
          }
          w.suns = w.suns.FindAll(p => p.t < ws.glow);
          s.hareKills += s.kills - k0;
        }
    }
}
