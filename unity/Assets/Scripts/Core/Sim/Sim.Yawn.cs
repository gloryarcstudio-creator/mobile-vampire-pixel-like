// core.js: Сон-трава (C330): yawnFit, napDeep, yawnSystem, yawnStart, yawnPass, dreamTrue, napHold, napWake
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
        // Сон-трава: s.yawnW counts the yawns that ran through a crowd. A foe has e.yawnT s of its yawn left, then e.napT of e.napD asleep;
        // e.yawnW: the last one it caught, so none yawns twice at one go
        static bool yawnFit(Foe o) => thrallFree(o) && !o.boss && !T(o.ride) && !o.calm && !T(o.den) && !(o.huskTo > 0) && !(o.feastT > 0) && !(o.combT > 0) && !(o.frogT > 0) && !(o.irisT > 0) && !(o.gildT > 0) && !(o.gazeT > 0) && !(o.jigT > 0) && !(o.fernT > 0) && !(o.swapT > 0) && !(o.downT > 0) && !(o.yawnT > 0) && !(o.napT > 0) && !(o.toySt == "spin") && ENEMIES[o.type].egg == null && !T(ENEMIES[o.type].thief) && (!T(o.state) || (o.state == "cast" && ENEMIES[o.type].ranged != null));
        static double napDeep(Game s) { var K = CONFIG.hero.yawn; return K.deep + K.deepPer * (Max(1, s.stats.yawn) - 1); }
        static void yawnSystem(Game s, double dt)
        {
          var K = CONFIG.hero.yawn; var h = s.hero; double lv = s.stats.yawn;
          if (s.yawnT > 0) { s.yawnT -= dt; if (s.yawnT > 0) return; s.yawnT = 0; s.events.Add("yawnready"); }
          if (h.hp <= 0 || s.over) return;
          Foe a = null; int n = 0; double near = K.at;
          double far(Foe e) => Hypot(e.x - h.x, e.y - h.y); var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, K.sees + 20, e => { double d = far(e); if (d >= K.sees || !yawnFit(e)) return; if (ENEMIES[e.type].ranged != null) L.Add(e); if (d >= K.at) return; n++; if (d < near) { near = d; a = e; } });
          if (n < K.need) return;
          s.yawnT = K.every + K.everyPer * (lv - 1); s.yawnW++; s.yawnRow = 0; s.yawnLeft = K.most + K.mostPer * (lv - 1);
          s.events.Add("yawnpuff");
          L.Remove(a); L.Sort((p, q) => { double d = far(p) - far(q); return d < 0 ? -1 : d > 0 ? 1 : p.id.CompareTo(q.id); });
          if (L.Count > K.casters) L.RemoveRange((int)K.casters, L.Count - (int)K.casters);
          L.Insert(0, a);
          foreach (var e in L) {   // the nearest, and those who shoot from afar
            addFx(s, new Fx { type = "yawnpuff", x = h.x, y = h.y, ux = e.x - h.x, uy = e.y - h.y, t = 0, life = 0.6 });
            yawnStart(s, e);
          }
        }
        static void yawnStart(Game s, Foe e)
        {
          var R = ENEMIES[e.type].ranged; if (R != null) e.actCd = Max(Or(e.actCd, 0), R.every / 2);   // the spell is yawned away
          e.state = null; e.yawnT = CONFIG.hero.yawn.yawn; e.yawnW = s.yawnW; e.kbx = e.kby = 0; e.napF = s.hero.x < e.x;
          s.yawnLeft--; s.yawnF++; s.yawnBest = Max(s.yawnBest, ++s.yawnRow);
          if (s.yawnRow == CONFIG.hero.yawn.dream && !T(s.dreamN)) { s.dreamN = 1; s.dreamAt = s.t; s.events.Add("dreamup"); }   // a prophetic dream comes
          if (s.t - s.yawnSnd > 0.11) { s.yawnSnd = s.t; s.events.Add("yawn" + (e.r > 8 ? 2 : e.r < 5 ? 0 : 1)); }
        }
        static void yawnPass(Game s, Foe e)   // it catches
        {
          var K = CONFIG.hero.yawn; var L = new List<Foe>(); double far(Foe o) => Hypot(o.x - e.x, o.y - e.y) - (ENEMIES[o.type].ranged != null ? K.keen : 0);
          forEnemiesNear(s, e.x, e.y, K.reach + K.keen, o => { if (o != e && o.yawnW != s.yawnW && yawnFit(o) && far(o) < K.reach) L.Add(o); });
          L.Sort((p, q) => { double d = far(p) - far(q); return d < 0 ? -1 : d > 0 ? 1 : p.id.CompareTo(q.id); });
          for (int i = 0; i < L.Count && i < K.fan; i++) if (s.yawnLeft > 0) yawnStart(s, L[i]);
        }
        static void dreamTrue(Game s, double d, string by, double fx, double fy)   // the prophetic dream comes true: he saw the blow (`by`, from `fx, fy`) coming, and whoever dealt it falls asleep
        {
          var K = CONFIG.hero.yawn; var h = s.hero; double px = double.IsNaN(fx) ? h.x : fx, py = double.IsNaN(fy) ? h.y : fy; Foe a = null; double near = K.sees;
          s.dreamN = 0; s.dreams++; s.dreamSaved += d; h.iframes = Max(h.iframes, K.awake);
          addFx(s, new Fx { type = "dreamed", x = h.x, y = h.y, flip = h.facing < 0, t = 0, life = 0.9 });
          s.events.Add("dreamed");
          forEnemiesNear(s, px, py, near, e => { if (e.type != by || !yawnFit(e)) return; double q = Hypot(e.x - px, e.y - py); if (q < near) { near = q; a = e; } });
          if (a == null) return;
          addFx(s, new Fx { type = "yawnpuff", x = h.x, y = h.y, ux = a.x - h.x, uy = a.y - h.y, t = 0, life = 0.6 });
          s.yawnLeft = Max(1, s.yawnLeft); yawnStart(s, a);
        }
        static void napHold(Game s, Foe e, double dt)   // no steps, no bites, no spells
        {
          var K = CONFIG.hero.yawn;
          e.kbx = e.kby = 0;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (s.freezeT > 0) return;   // Ледяная печать
          if (e.yawnT > 0) {
            double t0 = K.yawn - e.yawnT; e.yawnT -= dt;
            if (t0 < K.gap && K.yawn - e.yawnT >= K.gap && e.yawnW == s.yawnW) yawnPass(s, e);
            if (e.yawnT > 0) return;
            e.yawnT = 0; e.napT = e.napD = (K.nap + K.napPer * (Max(1, s.stats.yawn) - 1)) * (e.elite ? K.elite : 1);
            if (s.t - s.napSnd > 0.5) { s.napSnd = s.t; s.events.Add("nap" + (int)(e.id % 2)); }
          } else if ((e.napT -= dt) <= 0) { e.napT = 0; e.stateT = 0; addFx(s, new Fx { type = "napoff", x = e.x, y = e.y, r = e.r, k = e.id % 3, t = 0, life = 0.45 }); }   // slept its fill
        }
        static void napWake(Game s, Foe e)   // struck in its sleep
        {
          e.napT = 0; e.stateT = 0; e.dazeT = Max(Or(e.dazeT, 0), CONFIG.hero.yawn.groggy); s.napHits++; if (e.hp <= 0) s.napFelled++;
          addFx(s, new Fx { type = "napwake", x = e.x, y = e.y, r = e.r, k = e.id % 3, flip = s.hero.x < e.x, t = 0, life = 0.6 });
          if (s.t - s.yawnSnd > 0.06) { s.yawnSnd = s.t; s.events.Add("napwake"); }
        }
    }
}
