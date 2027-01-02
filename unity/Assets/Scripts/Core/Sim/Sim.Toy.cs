// core.js: Заводная элита (C304): toyPace, toyStep, toyBreak, toyAim, toySpin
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
        // Заводная элита: e.toySt says what she does ('run' while the spring drives her, 'rest' while the key winds itself up, 'spin'
        // with the spring broken, 'done' after), e.toyT how long yet, e.toyKey how far the key has turned (for the eye). e.toyA is how
        // far round her the hero has run (radians, the sign says which way), e.toyB the bearing from her to him where that turn ends
        internal static double toyPace(Foe e)
        {
          var Tr = CONFIG.elite.traits["toy"];
          if (e.toySt == "done") return 1;
          if (e.toySt != "run") return 0;
          return Min(Tr.slow + (Tr.fast - Tr.slow) * e.toyT / Tr.run, CONFIG.hero.speed * Tr.cap / e.speed);
        }
        static void toyStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          if (e.toySt == "spin" || e.toySt == "done") return;
          var h = s.hero; double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy), was = Abs(e.toyA);
          if (!(e.dazeT > 0) && !(e.trapT > 0)) {   // held fast, the spring holds too
            e.toyKey += dt * (e.toySt == "run" ? -2.4 * (0.4 + e.toyT / Tr.run) : 9);
            if ((e.toyT -= dt) <= 0) {
              e.toySt = e.toySt == "run" ? "rest" : "run"; e.toyT = e.toySt == "run" ? Tr.run : Tr.rest;
              if (inSight(s, e)) s.events.Add(e.toySt == "run" ? "toygo" : "toywind");
            }
          }
          bool on = d < Tr.near && d > e.r + Tr.touch && h.hp > 0 && !s.over && h.fly == null && !e.under && e.blink == null && inSight(s, e);
          if (on) {
            double b = Atan2(dy, dx);
            if (e.toyOn) {
              double da = b - e.toyB;
              if (da > PI) da -= PI * 2; else if (da < -PI) da += PI * 2;
              if (Abs(da) < 0.35) { e.toyA += da; e.toyKey += da * 2; }
            }
            e.toyB = b;
          } else if (e.toyA != 0) e.toyA -= Sign(e.toyA) * Min(was, Tr.back * dt);
          e.toyOn = on;
          double full = Tr.turns * PI * 2, now = Abs(e.toyA), q = Floor(now / full * 4);
          if (now >= full) { toyBreak(s, e, Tr); return; }
          if (q > Floor(was / full * 4)) s.events.Add("toyk" + JsNum.ToString(q));   // a quarter of the way: a click, each higher than the last
        }
        static void toyBreak(Game s, Foe e, TraitDef Tr)
        {
          e.toySt = "spin"; e.toyLeg = 0; e.toyT = 0; e.toyOn = false; e.kbx = e.kby = 0; e.state = null; e.spr = null;
          e.toyEnd = s.t + Tr.legs * Tr.leg + Tr.daze; s.toyBreaks++;
          addFx(s, new Fx { type = "toyburst", x = e.x, y = e.y, r = e.r, dir = e.toyA > 0 ? 1 : -1, seed = e.id % 97, t = 0, life = 1.1 });
          s.events.Add("toyburst");
        }
        // whom her whirl strikes: a plain foe in the open
        static bool toyHits(Foe o) => !o.dead && !o.boss && !o.elite && !o.prop && !o.sleep && !T(o.illusion) && !o.under && o.thrall == null && !o.calm && !T(o.hurl) && !T(o.net) && !(o.pile > 0) && o.bub == null;
        // which way (of 16) the most of them stand; she stays on the screen
        static double toyAim(Game s, Foe e, TraitDef Tr)
        {
          var h = s.hero; double len = Tr.speed * Tr.leg * 0.7; var near = new List<Foe>();
          forEnemiesNear(s, e.x, e.y, len + e.r, o => { if (o != e && toyHits(o)) near.Add(o); return true; });
          double best = Atan2(h.y - e.y, h.x - e.x), top = -1;   // nobody anywhere: past the hero
          for (int i = 0; i < 16; i++) {
            double a = i / 16.0 * PI * 2, ux = Cos(a), uy = Sin(a);
            if (Abs(e.x + ux * len - h.x) > s.view.w / 2 - 6 || Abs(e.y + uy * len - h.y) > s.view.h / 2 - 6) continue;
            double n = 0;
            foreach (var o in near) { double dx = o.x - e.x, dy = o.y - e.y, al = dx * ux + dy * uy; if (al > 0 && al < len + e.r && Abs(dy * ux - dx * uy) < e.r + o.r + 2) n++; }
            if (n > top) { top = n; best = a; }
          }
          return best;
        }
        static void toySpin(Game s, Foe e, double dt)
        {
          var Tr = CONFIG.elite.traits["toy"];
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (e.toyT <= 0) {
            if (e.toyLeg >= Tr.legs) {   // run out: she topples over
              e.toySt = "done"; e.dazeT = Max(Or(e.dazeT, 0), Tr.daze);
              addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 7, t = 0, life = 0.45 });
              s.events.Add("toystop");
              return;
            }
            double a = toyAim(s, e, Tr);
            e.toyLeg++; e.toyT = Tr.leg; e.toyUx = Cos(a); e.toyUy = Sin(a); s.toyRuns++;
            s.events.Add("toyspin");
          }
          e.toyT -= dt;
          double v = Tr.speed * (0.4 + 0.6 * Max(0, e.toyT) / Tr.leg), k0 = s.kills; var src = s.dmgSrc; var hit = new List<Foe>();
          e.x += e.toyUx * v * dt; e.y += e.toyUy * v * dt;
          forEnemiesNear(s, e.x, e.y, e.r + 14, o => {
            if (o == e || !toyHits(o) || o.toyN == s.toyRuns) return true;
            if (Hypot(o.x - e.x, o.y - e.y) < e.r + o.r + 2) hit.Add(o);
            return true;
          });
          if (hit.Count == 0) return;
          s.dmgSrc = null;
          foreach (var o in hit) {
            double dx = o.x - e.x, dy = o.y - e.y, d = Or(Hypot(dx, dy), 1);
            o.toyN = s.toyRuns; s.toyHits++;
            damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.foe), dx / d, dy / d, Tr.kb);
          }
          s.dmgSrc = src; s.toyKills += s.kills - k0;
          s.events.Add("toybump");
        }
    }
}
