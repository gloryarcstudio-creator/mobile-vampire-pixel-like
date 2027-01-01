// core.js: Игрушечник (C338): clackBusy, clackSystem, clackBlow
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
        // Игрушечник: s.clack, his toy (see State.cs)
        static bool clackBusy(Game s) { var h = s.hero; return h.hp <= 0 || h.fly != null || h.pullT > 0 || h.tumT > 0 || h.snareT > 0 || s.swap != null || (s.sail != null && T(s.sail.ride) && !T(s.sail.end)) || (s.shaft != null && T(s.shaft.ride)) || emlOn(s); }
        static void clackSystem(Game s, double dt) {
          var K = CONFIG.hero.clack; var h = s.hero; var C = s.clack ??= new ClackToy { run = 0, ux = 0, uy = 0, x = h.x, y = h.y, side = 0, rest = 0, idle = 0, at = -9, safe = -9 }; double d = Hypot(h.x - C.x, h.y - C.y);
          C.x = h.x; C.y = h.y;
          if (C.rest > 0) C.rest -= dt;
          if (clackBusy(s)) { C.run = C.ux = C.uy = 0; return; }
          if (!h.moving && !(h.dashT > 0)) { if ((C.idle += dt) > K.keep) C.run = C.ux = C.uy = 0; return; }
          C.idle = 0;
          double l = Hypot(C.ux, C.uy), hl = Or(Hypot(h.dirX, h.dirY), 1), hx = h.dirX / hl, hy = h.dirY / hl;
          if (l > 0.3 && (hx * C.ux + hy * C.uy) / l < K.turn) {   // a sharp turn
            if (C.run < K.least || (C.rest <= 0 && clackBlow(s, C))) C.run = 0;
            C.ux = hx; C.uy = hy;
            return;
          }
          double was = C.run, u = Min(1, dt / K.ease);
          C.run = Min(K.most, was + d); C.ux += (hx - C.ux) * u; C.uy += (hy - C.uy) * u;
          if (was < K.most && C.run >= K.most) s.events.Add("clackfull");
        }
        static bool clackBlow(Game s, ClackToy C) {   // false: nobody about, the bars stay drawn
          var K = CONFIG.hero.clack; var h = s.hero; bool bear = C.side != 0; var L = new List<Foe>(); double k0 = s.kills; var src = s.dmgSrc;
          double[] r = bear ? K.bear.r : K.man.r, w2 = bear ? K.bear.dmg : K.man.dmg; double daze = bear ? K.bear.daze : K.man.daze, kb = bear ? K.bear.kb : K.man.kb;
          double k = (C.run - K.least) / (K.most - K.least), R = (r[0] + (r[1] - r[0]) * k) * s.stats.area, dmg = (w2[0] + (w2[1] - w2[0]) * k) * (1 + K.grow * s.t / 60);
          forEnemiesNear(s, h.x, h.y, R + 20, e => { if (swordFair(e) && e.state != "hide" && e.state != "sky" && Hypot(e.x - h.x, e.y - h.y) < R + e.r) L.Add(e); });
          var tops = new List<KubarTop>(); foreach (var w in s.weapons) if (w.tops != null) foreach (var P in w.tops) if (P.st == "spin" && !T(P.tap) && Hypot(P.vx, P.vy) <= KUBAR.slow && Hypot(P.x - h.x, P.y - h.y) < R) tops.Add(P);
          var shots = s.hazards.FindAll(z => flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < R + z.r);
          if (L.Count == 0 && tops.Count == 0 && shots.Count == 0) return false;
          s.dmgSrc = null;
          foreach (var e in L) {
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            if (daze > 0 && !e.boss && !e.prop) e.luchT = Max(Or(e.luchT, 0), daze * (0.5 + 0.5 * k));
            damageEnemy(s, e, dmg, x / d, y / d, kb * (0.5 + 0.5 * k));
          }
          s.dmgSrc = src;
          foreach (var P in tops) { P.tap = 1; s.clackTops++; }   // his top jumps up
          foreach (var z in shots) { z.dead = true; s.clackShots++; addFx(s, new Fx { type = "clackshot", x = z.x, y = z.y, tx = z.x - h.x, ty = z.y - h.y, t = 0, life = 0.4 }); }   // shots are knocked out of the air
          if (shots.Count > 0) s.events.Add("blowoff");
          s.clackN++; s.clackHits += L.Count; s.clackKills += s.kills - k0; s.clackBest = Max(s.clackBest, L.Count); if (k >= 1) s.clackFull++;
          addFx(s, new Fx { type = "clackblow", x = h.x, y = h.y, r = R, k = k, n = C.side, t = 0, life = 0.5 });
          s.events.Add((bear ? "clackbear" : "clackman") + (k >= 1 ? 2 : k > 0.45 ? 1 : 0));
          C.side = 1 - C.side; C.rest = K.rest; C.at = s.t; C.safe = s.t + K.guard[0] + (K.guard[1] - K.guard[0]) * k; h.iframes = Max(h.iframes, C.safe - s.t);
          return true;
        }
    }
}
