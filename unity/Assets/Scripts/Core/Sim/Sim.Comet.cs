// core.js: Хвостатая звезда (C309): cometLit, cometMight, cometKill, cometStep, cometLash
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;
using System.Collections.Generic;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Хвостатая звезда (CONFIG.omen.comet), s.comet: a star over his head whose tail lies on the field and turns round him (see State.cs)
        internal static bool cometLit(Game s, double x, double y) {
          var C = CONFIG.omen.comet; var k = s.comet; double dx = x - s.hero.x, dy = y - s.hero.y, d = Hypot(dx, dy);
          return d < C.reach && dx * k.ux + dy * k.uy >= d * Cos(C.half);
        }
        internal static double cometMight(Game s, Foe e) {
          var C = CONFIG.omen.comet;
          s.cometBlows++;
          if (!cometLit(s, e.x, e.y)) return 1;
          s.cometLit++;
          return 1 + C.might * (e.boss ? C.boss : 1);
        }
        internal static void cometRise(Game s) {   // taken: her tail starts behind him
          var h = s.hero; double a = Atan2(-h.dirY, -h.dirX);
          s.comet = new Comet { a = a, ux = Cos(a), uy = Sin(a), dir = 1, n = 0, full = 0, whip = -1, a0 = 0, id = 0, kills = 0, at = s.t, rest = s.t };
          s.events.Add("cometup");
        }
        internal static void cometKill(Game s, Foe e) {
          var C = CONFIG.omen.comet; var k = s.comet;
          if (k.whip >= 0 || k.full > 0 || s.t < k.rest || !cometLit(s, e.x, e.y)) return;
          k.n++; s.cometFelled++;
          addFx(s, new Fx { type = "cometmote", x = e.x, y = e.y, n = k.n, t = 0, life = 0.55 });
          s.events.Add("cometmote");
          if (k.n >= C.need) { k.full = C.flare; s.events.Add("cometfull"); }
        }
        internal static void cometStep(Game s, double dt) {
          var C = CONFIG.omen.comet; var k = s.comet; double T = PI * 2;
          if (k.whip >= 0) {
            k.whip += dt;
            double q = Min(1, k.whip / C.whip);
            k.a = k.a0 + k.dir * T * q * q * (3 - 2 * q);
            k.ux = Cos(k.a); k.uy = Sin(k.a);
            cometLash(s, k);
            if (q >= 1) { k.a = k.a0; k.whip = -1; k.dir = -k.dir; k.n = 0; k.rest = s.t + C.rest; s.cometBest = Max(s.cometBest, k.kills); }
            return;
          }
          if (k.full > 0) {   // she flares up, the tail stands still
            if ((k.full -= dt) <= 0) { k.full = 0; k.whip = 0; k.a0 = k.a; k.id++; k.kills = 0; s.cometN++; s.events.Add("cometwhip"); }
            return;
          }
          k.a += k.dir * T / C.turn * dt;
          k.ux = Cos(k.a); k.uy = Sin(k.a);
        }
        static void cometLash(Game s, Comet k) {   // whom the tail passes: thrown on with it and outward
          var C = CONFIG.omen.comet; var h = s.hero; var src = s.dmgSrc; double dmg = C.dmg * enemyHpMul(s); var hit = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.reach, e => { if (e.cometN != k.id && !e.prop && swordFair(e) && cometLit(s, e.x, e.y)) hit.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in hit) {
            if (e.dead) continue;
            e.cometN = k.id; s.cometHits++;
            double nx = k.ux * 0.8 - k.uy * k.dir * 0.6, ny = k.uy * 0.8 + k.ux * k.dir * 0.6;
            damageEnemy(s, e, dmg * (e.boss ? C.boss : 1), nx, ny, e.boss ? 0 : C.kb);
            if (e.dead) { k.kills++; s.cometKills++; }
          }
          s.dmgSrc = src;
          if (hit.Count > 0) s.events.Add("comethit");
        }
    }
}
