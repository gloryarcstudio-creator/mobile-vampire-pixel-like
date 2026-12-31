// core.js: Леший (C392): lshSystem, lshStep, lshFit, lshHoot, lshWalk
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
        // Леший: s.lsh, how tall he is (Leshy in State.cs). A foe has e.lshT: till when it is astray
        static void lshSystem(Game s, double dt) {
          var K = CONFIG.hero.leshy; var h = s.hero; var P = s.lsh ??= new Leshy { h = 0, sz = 0, szAt = -9, n = 0, low = 0, small = false, way = 0, foot = 1, at = -9, fx = 0, fy = 0, px = h.x, py = h.y, id = 0, hoot = -99, led = -9, dir = 1 };
          double x = h.x - P.px, y = h.y - P.py, d = Hypot(x, y), n = 0; bool away = crkBusy(s); P.px = h.x; P.py = h.y;
          if (!away) forEnemiesNear(s, h.x, h.y, K.near + 34, e => { if ((goatFair(e) || e.lasso != null && e.lasso.ph == "rsh" && !e.dead) && Hypot(e.x - h.x, e.y - h.y) - e.r < K.near) n += e.boss ? K.boss : e.elite ? K.elite : 1; });
          P.n = n; P.low = n > 1 ? 0 : P.low + dt;
          double to = Max(0, Min(1, (n - 1) / Min(K.most, K.need + K.more * s.t / 60)));
          P.h = to > P.h ? Min(to, P.h + dt / K.up) : Max(to, P.h - dt / K.down);
          bool small = P.h < 0.02 && P.low >= K.hush && !away; double up = P.sz < K.sizes.Length ? K.sizes[(int)P.sz] : double.NaN;
          if (P.sz < K.sizes.Length && P.h >= up) { P.sz++; P.szAt = s.t; s.events.Add("lshup" + P.sz); addFx(s, new Fx { type = "lshgrow", x = h.x, y = h.y, n = P.sz, seed = s.lshSteps % 97, t = 0, life = 0.6 }); }
          else if (P.sz > 0 && P.h < K.sizes[(int)P.sz - 1] - K.slack) { P.sz--; P.szAt = s.t; s.events.Add("lshdown"); }
          if (small != P.small) { P.small = small; s.events.Add(small ? "lshlow" : "lshpop"); addFx(s, new Fx { type = "lshlow", x = h.x, y = h.y, t = 0, life = 0.45 }); }
          if (P.h >= 1) s.lshFull += dt;
          if (away || h.dashT > 0) { P.way = 0; return; }
          P.way = d > 12 ? 0 : P.way + d;
          if (P.h >= K.least && d > 0.01 && P.way >= K.stride * (1 + K.@long * P.h)) lshStep(s, K, P, x / d, y / d);
          if (P.h >= 1 && s.t - P.hoot >= K.rest) lshHoot(s, K, P);
        }
        static void lshStep(Game s, CfgHeroLeshy K, Leshy P, double c, double q) {   // his foot comes down
          var h = s.hero; double r = K.r + K.rh * P.h, w = K.side + K.wide * P.h, x = h.x + c * K.ahead * (1 + P.h) - q * w * P.foot, y = h.y + q * K.ahead * (1 + P.h) + c * w * P.foot, D = (K.dmg + K.per * P.h) * (1 + K.grow * s.t / 60), k0 = s.kills; var src = s.dmgSrc; var L = new List<Foe>();
          forEnemiesNear(s, x, y, r + 34, e => { if (goatFair(e) && Hypot(e.x - x, e.y - y) < r + e.r * 0.7) L.Add(e); });
          s.dmgSrc = null; double n = 0;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double a = e.x - x, b = e.y - y, d = Or(Hypot(a, b), 1);
            n++; if (!e.boss && !e.elite) e.luchT = Max(Or(e.luchT, 0), K.daze);
            damageEnemy(s, e, D * (e.boss ? K.boss2 : e.elite ? K.big : 1), a / d, b / d, K.kb);
          }
          s.dmgSrc = src; s.lshKills += s.kills - k0; s.lshHits += n; if (T(n)) s.lshSteps++; s.lshBest = Max(s.lshBest, n);
          P.way = 0; P.at = s.t; P.fx = x; P.fy = y; P.id++;
          addFx(s, new Fx { type = "lshstep", x = x, y = y, r = r, a = Atan2(q, c), n = n, w = P.foot, h = P.h, seed = P.id % 97, t = 0, life = 2.4 });
          s.events.Add("lshstep" + (P.h >= 0.8 ? 2 : P.h >= 0.5 ? 1 : 0)); if (n >= 3) s.events.Add("lshcrush");
          P.foot = -P.foot;
        }
        static bool lshFit(Foe e) => goatFair(e) && murkBlind(e, ENEMIES[e.type]) && e.lasso == null && !T(e.bub) && !T(e.net);
        static void lshHoot(Game s, CfgHeroLeshy K, Leshy P) {   // «Ау-у!»: they lose their way
          var h = s.hero; double n = 0;
          P.hoot = s.t; P.led = s.t + K.lead; P.dir = -P.dir; s.lshHoots++; h.iframes = Max(h.iframes, K.guard);
          forEnemiesNear(s, h.x, h.y, K.loud + 34, e => {
            if (Hypot(e.x - h.x, e.y - h.y) - e.r > K.loud) return;
            if (e.elite && !e.boss && goatFair(e)) { e.luchT = Max(Or(e.luchT, 0), K.stun); return; }
            if (!lshFit(e)) return;
            e.lshT = s.t + K.lead * (0.85 + 0.15 * (e.id * 0.618 % 1)); e.state = null; n++;
          });
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < K.loud) { z.dead = true; s.lshShots++; addFx(s, new Fx { type = "crkshot", x = z.x, y = z.y, tx = z.x - h.x, ty = z.y - h.y, t = 0, life = 0.45 }); }
          s.lshLed += n;
          addFx(s, new Fx { type = "lshhoot", x = h.x, y = h.y, r = K.loud, t = 0, life = 1.2 });
          s.events.Add("lshhoot");
        }
        static (double, double) lshWalk(Game s, Foe e, double dx, double dy, double d, double spd) {   // round and round him
          var K = CONFIG.hero.leshy; var P = s.lsh; double v = Max(26, spd) * K.trot, k = P != null ? P.dir : 1, u = Max(-0.8, Min(0.8, (d - K.ring - e.id * 0.618 % 1 * 22) / 18));
          double x = -dy / d * k + dx / d * u, y = dx / d * k + dy / d * u, m = Or(Hypot(x, y), 1); x /= m; y /= m;
          e.cdx = x; e.cdy = y; return (x * v, y * v);
        }
    }
}
