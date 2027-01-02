// core.js: Змеёвка (C329): gildFit, gildBusy, gildSystem, gildTouch, gildHold, gildCrack, gildBurst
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
        // Змеёвка: s.gild, the little snake she is now (see State.cs); s.gildT s till she can again. A golden foe has e.gildT s left of gildD: a statue.
        // Felled, it lies in s.gildQ till it flies to pieces, so one sets off the next
        static bool gildFit(Foe o) => irisFit(o) && !(o.gildT > 0);
        static bool gildBusy(Game s) { var h = s.hero; return h.hp <= 0 || s.over || h.dashT > 0 || h.fly != null || h.pullT > 0 || h.tumT > 0 || s.swap != null || (s.sail != null && T(s.sail.ride) && !T(s.sail.end)) || (s.shaft != null && T(s.shaft.ride)) || emlOn(s); }
        internal static void gildSystem(Game s, double dt) {
          var K = CONFIG.hero.gild; var h = s.hero;
          for (int i = 0; i < s.gildQ.Count; i++) if ((s.gildQ[i].t -= dt) <= 0) gildBurst(s, s.gildQ[i]);   // a burst may add more of them
          if (s.gildQ.Exists(q => q.t <= 0)) s.gildQ = s.gildQ.FindAll(q => q.t > 0);
          var G = s.gild;
          if (G == null) {
            if (s.gildT > 0) { s.gildT -= dt; if (s.gildT <= 0) s.events.Add("gildready"); return; }
            if (!(s.stats.gild > 0) || gildBusy(s)) return;
            int n = 0;
            forEnemiesNear(s, h.x, h.y, K.near + 20, e => { if (swordFair(e) && !e.prop && !T(e.illusion) && e.dmg > 0 && !(e.gildT > 0) && Hypot(e.x - h.x, e.y - h.y) < K.near + e.r) n++; });
            s.gildNear = n;
            if (n < K.need && !(h.hurt > 0)) return;   // three about her, or a wound
            s.gildNear = 0; s.gild = new GildSnake { t = 0, n = 0, x0 = h.x, y0 = h.y, way = new List<double> { h.x, h.y } }; s.gildN++; h.iframes = Max(h.iframes, 0.1); h.snareT = 0;
            addFx(s, new Fx { type = "gildslip", x = h.x, y = h.y, flip = h.facing < 0, t = 0, life = 0.45 });
            s.events.Add("gildslip");
            gildSweep(s, s.gild, h.x, h.y, K.near);   // those who pressed her, all at once
            return;
          }
          G.t += dt; h.iframes = Max(h.iframes, 0.1);
          var W = G.way; int l = W.Count;
          if (Hypot(h.x - W[l - 2], h.y - W[l - 1]) > 1) { W.Add(h.x); W.Add(h.y); if (l > 80) W.RemoveRange(0, 2); }
          gildSweep(s, G, h.x, h.y, K.r);
          for (int i = W.Count - 12; i >= 0 && i >= W.Count - 44; i -= 10) gildSweep(s, G, W[i], W[i + 1], K.r);   // …and all along her tail
          if (G.t < K.t) return;
          s.gild = null; s.gildT = K.every; s.gildBest = Max(s.gildBest, G.n); h.iframes = Max(h.iframes, K.after);
          addFx(s, new Fx { type = "gildup", x = h.x, y = h.y, t = 0, life = 0.4 });
          s.events.Add("gildup");
        }
        static void gildSweep(Game s, GildSnake G, double x, double y, double r) { forEnemiesNear(s, x, y, r + 20, e => { if (Hypot(e.x - x, e.y - y) < r + e.r && gildFit(e)) gildTouch(s, G, e); }); }
        static void gildTouch(Game s, GildSnake G, Foe e) {
          var K = CONFIG.hero.gild;
          e.gildD = e.gildT = K.hold * (e.elite ? K.elite : 1); e.state = null; e.kbx = e.kby = 0; e.gildF = s.hero.x < e.x;
          G.n++; s.gildG++;
          addFx(s, new Fx { type = "gildtouch", x = e.x, y = e.y, r = e.r, t = 0, life = 0.35 });
          if (s.t - s.gildSnd > 0.07) { s.gildSnd = s.t; s.events.Add("gildtouch" + (int)(s.gildG % 3)); }
        }
        static void gildHold(Game s, Foe e, double dt) {   // no steps, no bites, no spells; gold is heavy, no blow moves it
          e.kbx = e.kby = 0;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (s.freezeT > 0) return;   // Ледяная печать
          if ((e.gildT -= dt) <= 0) { e.gildT = 0; e.stateT = 0; addFx(s, new Fx { type = "gildoff", x = e.x, y = e.y, r = e.r, t = 0, life = 0.4 }); if (s.t - s.gildSnd > 0.07) { s.gildSnd = s.t; s.events.Add("gildoff"); } }
        }
        static void gildCrack(Game s, Foe e) {   // felled
          var K = CONFIG.hero.gild; var h = s.hero; double hp0 = h.hp;
          e.gildT = 0; s.gildBroke++;
          if (h.hp > 0) h.hp = Min(h.maxHp, h.hp + K.mend);
          if (h.hp > hp0) { s.gildMend += h.hp - hp0; addFx(s, new Fx { type = "gildmend", x = e.x, y = e.y, k = s.gildBroke % 7, t = 0, life = 0.55 }); }
          s.gildQ.Add(new GildPiece { x = e.x, y = e.y, t = K.fuse, dmg = K.dmg + e.maxHp * K.share });
          if (s.gildBroke % K.coin == 0) s.pickups.Add(new Pickup { kind = "coin", x = e.x, y = e.y, v = 1 });
        }
        static void gildBurst(Game s, GildPiece q) {
          var K = CONFIG.hero.gild; double k0 = s.kills; var src = s.dmgSrc; int n = 0;
          s.dmgSrc = null;
          forEnemiesNear(s, q.x, q.y, K.burst + 20, e => {
            if (!swordFair(e) || e.prop || e.state == "hide" || e.state == "sky") return;
            double x = e.x - q.x, y = e.y - q.y, d = Or(Hypot(x, y), 1);
            if (d >= K.burst + e.r) return;
            n++; damageEnemy(s, e, q.dmg, x / d, y / d, K.kb);
          });
          s.dmgSrc = src; s.gildHit += n; s.gildKills += s.kills - k0;
          addFx(s, new Fx { type = "gildburst", x = q.x, y = q.y, r = K.burst, k = s.gildBroke % 7, t = 0, life = 0.45 });
          if (s.t - s.gildSnd > 0.05) { s.gildSnd = s.t; s.events.Add("gildburst" + (int)(s.gildBroke % 3)); }
        }
    }
}
