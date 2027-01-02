// core.js: Гребень Яги (C339): combFit, combIn, combSystem, combSow, combFall, combHold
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
        // Гребень Яги: s.comb, the wood he has thrown (CombWood in State.cs). A foe caught has e.combT, renewed on each step
        static bool combFit(Foe o) => chinaFit(o) && !(o.chinaT > 0);
        static bool combIn(CombWood C, double x, double y, double pad)   // is that place among the trees (`pad` wider)
        {
          double k = C.st == "stand" ? Min(1, C.t / CONFIG.hero.comb.grow) : 1, dx = x - C.x, dy = y - C.y, a = (dy * C.ux - dx * C.uy) / (C.hl * k + pad), b = (dx * C.ux + dy * C.uy) / (C.dp * k + pad);
          return a * a + b * b < 1;
        }
        static void combSystem(Game s, double dt)
        {
          var K = CONFIG.hero.comb; var h = s.hero; var C = s.comb; double lv = Max(1, s.stats.comb);
          if (s.combT > 0 && (s.combT -= dt) <= 0) { s.combT = 0; s.events.Add("combready"); }
          if (C == null) {
            if (s.combT > 0 || h.hp <= 0 || s.over || h.fly != null || (s.shaft != null && T(s.shaft.ride))) return;
            double n = 0, ux = 0, uy = 0;
            forEnemiesNear(s, h.x, h.y, K.near + 20, e => {
              if (!combFit(e)) return;
              double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y);
              if (d < K.near) { n++; ux += x / d / Max(10, d); uy += y / d / Max(10, d); }
            });
            double l = Hypot(ux, uy);
            if (n < K.need || !(l > 0)) return;
            ux /= l; uy /= l;
            s.combT = K.every + K.everyPer * (lv - 1);
            s.comb = new CombWood { id = ++s.combN, x0 = h.x, y0 = h.y, x = h.x + ux * K.back, y = h.y + uy * K.back, ux = ux, uy = uy, hl = (K.half + K.halfPer * (lv - 1)) * s.stats.area, dp = K.deep * s.stats.area, st = "fly", t = 0, dur = (K.stand + K.standPer * (lv - 1)) * s.stats.dur, n = 0, side = 0, hit = false, bs = new List<CombBerry>() };
            s.events.Add("combthrow");
            return;
          }
          double t0 = C.t; C.t += dt;
          if (C.st == "fly") { if (C.t >= K.fly) { C.st = "stand"; C.t = 0; combSow(K, C, lv); s.events.Add("combgrow"); } return; }
          if (C.st == "stand" || !C.hit) {
            double was = C.n;
            forEnemiesNear(s, C.x, C.y, C.hl + 20, e => {
              if (!(e.combT > 0 ? thrallFree(e) : combFit(e)) || !combIn(C, e.x, e.y, 2)) return;
              if (!(e.combT > 0)) { C.n++; s.combHeld++; }
              e.combT = 0.12;
            });
            if (C.n > was && s.t - s.combSnd > 0.12) { s.combSnd = s.t; s.events.Add("combcatch" + (int)(C.n % 3)); }
            foreach (var z in s.hazards) if (flyingShot(z) && combIn(C, z.x, z.y, 0)) {   // stuck in a trunk
              z.dead = true; s.combShots++; s.events.Add("combshot" + (int)(s.combShots % 2));
              addFx(s, new Fx { type = "combshot", x = z.x, y = z.y, seed = s.combShots % 7, t = 0, life = 0.45 });
            }
            if (combIn(C, h.x, h.y, 0)) s.combHid += dt;
            if (C.t > K.grow || C.st == "fall") for (int i = C.bs.Count - 1; i >= 0 && h.hp > 0 && h.hp < h.maxHp; i--) {   // a strawberry
              var b = C.bs[i]; if (Hypot(b.x - h.x, b.y - h.y) >= K.pick) continue;
              double hp0 = h.hp; C.bs.RemoveAt(i); h.hp = Min(h.maxHp, h.hp + K.heal + K.healPer * (lv - 1)); s.combEat++; s.combHeal += h.hp - hp0;
              addFx(s, new Fx { type = "combeat", x = b.x, y = b.y, seed = s.combEat % 7, t = 0, life = 0.5 });
              if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
              s.events.Add("combeat");
            }
          }
          if (C.st == "stand") {
            if (t0 < C.dur - K.warn && C.t >= C.dur - K.warn) s.events.Add("combcreak");
            if (C.t >= C.dur) { double b = (h.x - C.x) * C.ux + (h.y - C.y) * C.uy; C.st = "fall"; C.t = 0; C.side = combIn(C, h.x, h.y, 0) ? 0 : b > 0 ? -1 : 1; }
            return;
          }
          if (!C.hit && C.t >= K.blow) combFall(s, K, C, lv);
          if (C.t >= K.fall) { addFx(s, new Fx { type = "combfell", x = C.x, y = C.y, ux = C.ux, uy = C.uy, r = C.hl, r0 = C.dp, dir = C.side, seed = C.id, t = 0, life = 0.9 }); s.comb = null; }
        }
        static void combSow(CfgHeroComb K, CombWood C, double lv)   // strawberries along the wood, now nearer to him, now further
        {
          double n = Floor(K.berry + K.berryPer * (lv - 1));
          for (int i = 0; i < n; i++) { double a = ((i + 0.5) / n * 2 - 1) * 0.74 * C.hl, b = (i % 2 != 0 ? 0.4 : -0.4) * C.dp; C.bs.Add(new CombBerry { x = C.x - C.uy * a + C.ux * b, y = C.y + C.ux * a + C.uy * b }); }
        }
        static void combFall(Game s, CfgHeroComb K, CombWood C, double lv)   // the trees come down
        {
          double dmg = (K.dmg + K.dmgPer * (lv - 1)) * (1 + K.up * s.t / 60), k0 = s.kills; var src = s.dmgSrc; var L = new List<Foe>();
          C.hit = true;
          forEnemiesNear(s, C.x, C.y, C.hl + K.reach + 30, e => {
            if (!swordFair(e) || e.state == "hide" || e.state == "sky") return;
            double dx = e.x - C.x, dy = e.y - C.y, a = Abs(dy * C.ux - dx * C.uy), b = dx * C.ux + dy * C.uy, on = C.dp + K.reach + e.r;
            if (a < C.hl + e.r && b < (C.side < 0 ? C.dp + e.r : on) && b > (C.side > 0 ? -C.dp - e.r : -on)) L.Add(e);
          });
          s.dmgSrc = null;
          foreach (var e in L) {
            double m = C.side != 0 ? C.side : (e.x - C.x) * C.ux + (e.y - C.y) * C.uy < 0 ? -1 : 1;
            e.combT = 0;
            if (!e.boss && !e.prop) e.luchT = Max(Or(e.luchT, 0), K.daze);
            damageEnemy(s, e, dmg, C.ux * m, C.uy * m, K.kb);
          }
          s.dmgSrc = src;
          s.combHit += L.Count; s.combKills += s.kills - k0; s.combBest = Max(s.combBest, L.Count);
          s.events.Add("combfall");
        }
        static void combHold(Game s, Foe e, double dt)   // creeping through the brushwood: no bites, no spells
        {
          var K = CONFIG.hero.comb; var h = s.hero; double d = Or(Hypot(h.x - e.x, h.y - e.y), 1), v = e.speed * (e.elite ? K.elite : K.creep) * dt;
          e.combT -= dt; e.kbx = e.kby = 0;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (s.freezeT > 0 || d < e.r + h.r) return;
          e.x += (h.x - e.x) / d * v; e.y += (h.y - e.y) / d * v;
        }
    }
}
