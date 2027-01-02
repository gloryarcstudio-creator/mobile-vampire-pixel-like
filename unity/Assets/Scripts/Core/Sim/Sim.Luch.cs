// core.js: Лучина (C319): luchFit, shadeLie, shadeHalf, inShade, luchinaAct, luchPick, luchBite, shadeGrip, shadesRun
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
        // Лучина: w.luch {id, t s since it flared, k beats gone, L the shadows}, a shadow {e its owner's id (0: it has fallen and the shadow
        // stays), x, y, r, type, ux, uy the way it lies, d how far from the light, len}; w.shades (Театр теней): those on the run, the
        // same and {id, t}, going round him. A foe bitten by one of them carries the flare's number (e.luchR); one that throws a shadow is
        // dazzled (e.luchT, renewed on each step): it neither steps nor bites.
        // `near`: no foe counts as nearer the light than that; `look`: so many of the nearest are tried; `apart`: rad between two owners;
        // `pad`: how much wider than its owner a shadow begins; `wide`: at most so many times as wide at its end
        internal sealed class LuchK { public readonly double near = 26, apart = 0.35, pad = 3, wide = 3.2; public readonly int look = 16; }
        internal static readonly LuchK LUCH = new LuchK();
        static bool luchFit(Foe o) => swordFair(o) && !o.prop && o.state != "hide" && o.state != "sky";
        static void shadeLie(Game s, WNums ws, LuchShade c)   // away from the light, and it is in his hand
        {
          double dx = c.x - s.hero.x, dy = c.y - s.hero.y, d = Or(Hypot(dx, dy), 1);
          c.ux = dx / d; c.uy = dy / d; c.d = Max(LUCH.near, d); c.len = ws.len * s.stats.area * (0.75 + c.r / 20);
        }
        static double shadeHalf(LuchShade c, double a) => (c.r + LUCH.pad) * Min(LUCH.wide, 1 + a / c.d);
        static bool inShade(LuchShade c, Foe o)
        {
          double x = o.x - c.x, y = o.y - c.y, a = x * c.ux + y * c.uy;
          return a > 0 && a < c.len + o.r * 0.5 && Abs(y * c.ux - x * c.uy) < shadeHalf(c, a) + o.r * 0.5;
        }
        internal static void luchinaAct(Game s, Weapon w, WNums ws, double dt)
        {
          var F = w.luch;
          if (w.shades != null) shadesRun(s, w, ws, dt);
          if (F == null) {
            if ((w.cd -= dt) > 0) return;
            var L = luchPick(s, ws);
            if (L.Count == 0) { w.cd = 0.15; return; }
            w.luch = new LuchFlare { id = ++s.luchN, t = 0, k = 0, L = L }; s.luchCast += L.Count;
            if (s.stats.tale > 0 && s.tale == null) taleCall(s, ws);   // Сказочница
            s.events.Add("luch");
            return;
          }
          F.t += dt;
          foreach (var c in F.L) {
            var e = c.e != 0 ? s.enemies.Find(o => o.id == c.e) : null;
            if (e != null && luchFit(e)) { c.x = e.x; c.y = e.y; c.r = e.r; if (!e.boss) { e.luchT = 0.1; e.slowT = Max(Or(e.slowT, 0), 0.1); e.slowBy = "dazzle"; } } else c.e = 0;
            shadeLie(s, ws, c);
          }
          if (F.t < ws.beat * (F.k + 1)) return;
          luchBite(s, ws, F);
          if (F.k < ws.bites) return;
          w.luch = null; w.cd = ws.cd * s.stats.cd;
          if (T(ws.walk)) {
            w.shades = w.shades ?? new List<LuchShade>();
            foreach (var c in F.L) w.shades.Add(new LuchShade { e = c.e, x = c.x, y = c.y, r = c.r, type = c.type, ux = c.ux, uy = c.uy, d = c.d, len = c.len, id = F.id, t = 0 });
            s.events.Add("luchrun");
          } else s.events.Add("luchout");
        }
        // who is to throw a shadow: of the nearest, those whose shadows cover the most others, no two of them side by side
        static List<LuchShade> luchPick(Game s, WNums ws)
        {
          var h = s.hero; double A = s.stats.area; var near = new List<(double d, Foe e)>(); var all = new List<Foe>(); var L = new List<LuchShade>();
          forEnemiesNear(s, h.x, h.y, (ws.reach + ws.len * 1.5) * A, e => { if (!luchFit(e)) return; all.Add(e); double d = Hypot(e.x - h.x, e.y - h.y); if (d < ws.reach * A && inSight(s, e)) near.Add((d, e)); });
          var N = near.OrderBy(p => p.d).ThenBy(p => p.e.id).Take(LUCH.look).Select(p => {
            var e = p.e; var c = new LuchShade { e = e.id, x = e.x, y = e.y, r = e.r, type = e.type, ux = 0, uy = 0, d = 0, len = 0 };
            shadeLie(s, ws, c);
            int n = e.boss ? 3 : 0;   // a guardian's own share is worth three
            foreach (var o in all) if (o != e && inShade(c, o)) n++;
            return (n, c);
          }).ToList();
          while (L.Count < ws.count) {
            LuchShade best = null; int most = 0;
            foreach (var (n, c) in N) if ((best == null || n > most) && !L.Any(q => q.ux * c.ux + q.uy * c.uy > Cos(LUCH.apart))) { best = c; most = n; }
            if (best == null) break;
            L.Add(best);
          }
          return L;
        }
        static void luchBite(Game s, WNums ws, LuchFlare F)
        {
          var h = s.hero; double k0 = s.kills; var hit = new List<Foe>(); var own = new List<Foe>();
          F.k++; s.luchBeats++;
          forEnemiesNear(s, h.x, h.y, (ws.reach + ws.len * 1.5) * s.stats.area + 30, e => {
            if (!luchFit(e)) return;
            if (F.L.Any(c => c.e != e.id && inShade(c, e))) hit.Add(e); else if (F.L.Any(c => c.e == e.id)) own.Add(e);
          });
          foreach (var e in hit) { damageEnemy(s, e, ws.dmg, 0, 0, 0); shadeGrip(s, ws, e); }
          foreach (var e in own) damageEnemy(s, e, ws.dmg * ws.own, 0, 0, 0);
          s.luchBit += hit.Count; s.luchBest = Max(s.luchBest, hit.Count); s.luchKills += s.kills - k0;
          s.events.Add(hit.Count > 0 ? "luchbite" + (int)(F.k % 3) : "luchtick");
        }
        static void shadeGrip(Game s, WNums ws, Foe e)   // claws out of the ground
        {
          if (!e.dead && !e.boss) { e.slowT = Max(Or(e.slowT, 0), ws.grip); e.slowBy = "shade"; }
          if (s.fx.Count < 220) addFx(s, new Fx { type = "luchbite", x = e.x, y = e.y, r = e.r, k = e.id % 4, t = 0, life = 0.28 });
        }
        static void shadesRun(Game s, Weapon w, WNums ws, double dt)   // Театр теней: loose, they go round him and bite each foe once
        {
          double k0 = s.kills;
          int n = 0;
          foreach (var c in w.shades) {
            double v = (c.id % 2 != 0 ? 1 : -1) * PI / 2 * ws.turn / ws.walk * Sin(PI * Min(1, c.t / ws.walk)) * dt, ux = c.ux - c.uy * v, uy = c.uy + c.ux * v, m = Hypot(ux, uy);   // slowly, faster, slowly
            c.t += dt; c.d = Max(LUCH.near, c.d - ws.pull * dt); c.ux = ux / m; c.uy = uy / m; c.x = s.hero.x + c.ux * c.d; c.y = s.hero.y + c.uy * c.d;
            forEnemiesNear(s, c.x + c.ux * c.len * 0.5, c.y + c.uy * c.len * 0.5, c.len * 0.5 + 34, e => {
              if (e.luchR == c.id || !luchFit(e) || !inShade(c, e)) return;
              e.luchR = c.id; n++;
              damageEnemy(s, e, ws.dmg, c.ux, c.uy, 0); shadeGrip(s, ws, e);
            });
          }
          if (n > 0) { s.luchRan += n; s.luchKills += s.kills - k0; if (s.t - s.luchSnd > 0.12) { s.luchSnd = s.t; s.events.Add("luchsnap"); } }
          w.shades = w.shades.Where(c => c.t < ws.walk).ToList();
          if (w.shades.Count == 0) w.shades = null;
        }
    }
}
