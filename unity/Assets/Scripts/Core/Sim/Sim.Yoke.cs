// core.js: Коромысло (C303): yokeNeed, yokeFill, yokeSystem, yokeAim, yokeWave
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
        // Коромысло: a crystal goes into one pail, the next into the other; a full one passes its turn. s.waves, each {id, x, y where
        // it was tipped, ux, uy, t, n struck}; a foe a wave has struck carries its id (e.waveN)
        public static double yokeNeed(Game s) => CONFIG.hero.yoke.need + CONFIG.hero.yoke.needPer * (s.stats.yoke - 1);
        static void yokeFill(Game s)
        {
          double need = yokeNeed(s); bool a = s.yokeA < need, b = s.yokeB < need;
          if (!a && !b) return;
          if (a && (s.yokeTurn == 0 || !b)) { s.yokeTurn = 1; if (++s.yokeA >= need) s.events.Add("yokefull"); }
          else { s.yokeTurn = 0; if (++s.yokeB >= need) s.events.Add("yokefull"); }
        }
        internal static double yokeHalf(CfgHeroYoke C, double a, double len) => C.near + (C.far - C.near) * Max(0, Min(1, a / len));   // how wide the wave is `a` along
        static void yokeSystem(Game s, double dt)
        {
          var C = CONFIG.hero.yoke; var h = s.hero; double need = yokeNeed(s);
          foreach (var w in s.waves) yokeWave(s, w, dt);
          s.waves.RemoveAll(w => w.t >= C.run + 0.6);   // what is left of it dries
          s.yokeCd -= dt; s.yokeDrinkT -= dt;
          if (!(s.stats.yoke > 0) || h.hp <= 0) return;
          double heal = C.heal + C.healPer * (s.stats.yoke - 1);
          if (s.yokeB >= need && s.yokeDrinkT <= 0 && h.hp <= h.maxHp - heal) {
            double hp0 = h.hp;
            h.hp = Min(h.maxHp, h.hp + heal); s.yokeHeal += h.hp - hp0; s.yokeDrinks++;
            s.yokeB = 0; s.yokeDrinkT = C.drink; s.yokeAtB = s.t;
            addFx(s, new Fx { type = "yokeheal", x = h.x, y = h.y, t = 0, life = 1.3, seed = s.yokeDrinks % 89 });
            addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = heal, heal = true, t = 0, life = 0.7 });
            s.events.Add("yokeheal");
          }
          if (s.yokeA >= need && s.yokeCd <= 0) {
            double a = yokeAim(s);
            if (double.IsNaN(a)) { s.yokeCd = 0.15; return; }
            s.yokeA = 0; s.yokeCd = C.rest; s.yokeAtA = s.t;
            s.waves.Add(new Wave { id = ++s.yokeN, x = h.x, y = h.y, ux = Cos(a), uy = Sin(a), t = 0, n = 0 });
            s.events.Add("yokepour");
          }
        }
        // which way the wave would take the most foes (of 16); null: fewer than `min` whichever way
        static double yokeAim(Game s)
        {
          var C = CONFIG.hero.yoke; var h = s.hero; double len = C.len * s.stats.area; var near = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, len, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && e.thrall == null && !e.calm && inSight(s, e)) near.Add(e); return true; });
          double best = double.NaN, top = C.min - 1;
          for (int i = 0; i < 16; i++) {
            double a = i / 16.0 * PI * 2, ux = Cos(a), uy = Sin(a);
            double n = 0;
            foreach (var e in near) { double dx = e.x - h.x, dy = e.y - h.y, al = dx * ux + dy * uy; if (al > 0 && al < len && Abs(dy * ux - dx * uy) < yokeHalf(C, al, len) * s.stats.area) n++; }
            if (n > top) { top = n; best = a; }
          }
          return best;
        }
        internal static double yokeFront(CfgHeroYoke C, double t) { double k = Min(1, t / C.run); return 1 - (1 - k) * (1 - k); }   // how far of its way it has run: fast at first
        static void yokeWave(Game s, Wave w, double dt)
        {
          var C = CONFIG.hero.yoke; double len = C.len * s.stats.area, f0 = yokeFront(C, w.t) * len;
          w.t += dt;
          if (w.t - dt >= C.run) return;
          double f = yokeFront(C, w.t) * len, dmg = C.dmg + C.dmgPer * (Max(1, s.stats.yoke) - 1), k0 = s.kills; var src = s.dmgSrc; var hit = new List<Foe>();
          forEnemiesNear(s, w.x + w.ux * f, w.y + w.uy * f, C.far * s.stats.area + 24, e => {
            if (e.dead || e.prop || e.sleep || e.under || e.thrall != null || e.calm || e.waveN == w.id) return true;
            double dx = e.x - w.x, dy = e.y - w.y, al = dx * w.ux + dy * w.uy;
            if (al < f0 - 12 || al > f + e.r || Abs(dy * w.ux - dx * w.uy) > yokeHalf(C, al, len) * s.stats.area + e.r * 0.5) return true;
            hit.Add(e);
            return true;
          });
          s.dmgSrc = null;
          foreach (var e in hit) {
            e.waveN = w.id; w.n++;
            if (!e.boss) { e.slowT = Max(Or(e.slowT, 0), C.wet); e.slowBy = "yoke"; }
            addFx(s, new Fx { type = "yokehit", x = e.x, y = e.y, ux = w.ux, uy = w.uy, t = 0, life = 0.35, seed = (e.id * 7 + w.id) % 97 });
            damageEnemy(s, e, dmg, w.ux, w.uy, C.kb);
          }
          s.dmgSrc = src;
          if (hit.Count == 0) return;
          s.yokeHits += hit.Count; s.yokeKills += s.kills - k0; s.yokeBest = Max(s.yokeBest, w.n);
          s.events.Add("yokehit");
        }
    }
}
