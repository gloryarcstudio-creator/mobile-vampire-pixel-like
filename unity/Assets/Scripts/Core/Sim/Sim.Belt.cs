// core.js: испытание «Дырявый пояс» (C305): armsOf, beltSystem, beltIn, beltGrab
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
        // Испытание «Дырявый пояс»: `s.belt` {st, t, w, i, x, y, x0, y0}: st 'slip' (the weapon dangles at the hero's hip), 'fall'
        // (in the air), 'lie' (sticks in the ground), 'home' (flies back). From the fall on the weapon `w` is out of s.weapons,
        // so nothing of it strikes or is drawn; `i` is the slot it goes back to. `armsOf`: all he owns, the fallen one in its slot
        internal static bool beltOn(Game s) => chMod(s, "belt", 0, Max) > 0;
        public static List<Weapon> armsOf(Game s)
        {
          var b = s.belt;
          if (b == null || b.st == "slip") return s.weapons;
          var a = new List<Weapon>(s.weapons); a.Insert((int)b.i, b.w);
          return a;
        }
        // a weapon laid aside, or read from a save: what it had in the air is gone
        internal static void restWeapon(Game s, Weapon w) { restat(s, w); w.blades = new List<WeaponBlade>(); w.beams = new List<WeaponBeam>(); w.gust = null; w.sweep = null; w.hares = null; w.suns = null; w.needles = null; w.tune = null; w.smokes = null; w.luch = null; w.shades = null; w.snakes = null; w.tops = null; w.doms = null; w.tips = null; w.figs = null; w.bats = null; w.bow = null; w.arrows = null; w.uhv = null; w.skl = null; w.pap = null; w.pan = null; w.panR = 0; w.oxo = null; w.oxoR = 0; w.rsh = null; w.rshG = null; w.rshT = 0; w.echoes = null; w.wells = new List<WeaponWell>(); w.balls = null; w.hit = null; w.hx = double.NaN; w.vines = null; }
        static void beltSystem(Game s, double dt)
        {
          var C = CONFIG.belt; var h = s.hero;
          foreach (var w in s.weapons) if (w.eagerT > 0 && (w.eagerT -= dt) <= 0) { w.eagerT = 0; s.buildVersion++; s.events.Add("beltend"); }
          var b = s.belt;
          if (b == null) {
            if (s.t < s.beltT || !swapFree(s) || h.hp <= 0 || s.weapons.Count == 0) return;
            int i = (int)Floor(s.rng() * s.weapons.Count);
            if (s.weapons.Count > 1 && s.weapons[i].id == s.beltLast) i = (i + 1) % s.weapons.Count;   // not the same one twice running
            s.beltLast = s.weapons[i].id;
            s.belt = new Belt { st = "slip", t = 0, w = null, i = i, x = h.x, y = h.y, x0 = h.x, y0 = h.y, lured = 0, gaped = false };
            s.events.Add("beltslip");
            return;
          }
          b.t += dt;
          if (b.st == "slip") {
            if (b.t < C.slip || !swapFree(s)) return;
            b.w = s.weapons[(int)b.i]; s.weapons.RemoveAt((int)b.i); restWeapon(s, b.w); b.w.eagerT = 0;
            b.st = "fall"; b.t = 0; b.x0 = h.x; b.y0 = h.y; b.x = h.x - h.dirX * C.drop; b.y = h.y - h.dirY * C.drop;
            s.buildVersion++; s.belts++;
            s.events.Add("beltfall");
            return;
          }
          s.beltOff += dt;
          if (b.st == "fall") {
            if (b.t < C.fall) return;
            b.st = "lie"; b.t = 0;
            addFx(s, new Fx { type = "beltland", x = b.x, y = b.y, t = 0, life = 0.5 });
            s.events.Add("beltland");
          } else if (b.st == "lie") {
            s.beltMost = Max(s.beltMost, Or(b.lured, 0));
            if (!b.gaped && b.lured >= 4) { b.gaped = true; s.events.Add("beltgape"); }
            double dx = b.x - h.x, dy = b.y - h.y;
            if (dx * dx + dy * dy < C.reach * C.reach && h.hp > 0 && h.fly == null && mortarFree(s)) beltGrab(s, b);
            else if (b.t >= (s.weapons.Count > 0 ? C.wait : C.alone)) { b.st = "home"; b.t = 0; b.x0 = b.x; b.y0 = b.y; s.events.Add("beltback"); }
          } else {
            double k = Min(1, b.t / C.home), q = k * k;
            b.x = b.x0 + (h.x - b.x0) * q; b.y = b.y0 + (h.y - b.y0) * q;
            if (k >= 1) { s.beltHome++; beltIn(s, b); s.events.Add("beltin"); }
          }
        }
        // back in its slot
        static void beltIn(Game s, Belt b)
        {
          s.weapons.Insert((int)b.i, b.w); b.w.cd = Min(Or(b.w.cd, 0), 0.2);
          s.belt = null; s.beltT = s.t + CONFIG.belt.every; s.buildVersion++;
        }
        // he snatches it up with a swing right round: those who gaped at it fly aside, dazed
        static void beltGrab(Game s, Belt b)
        {
          var C = CONFIG.belt; var src = s.dmgSrc; double dmg = C.dmg * enemyHpMul(s);
          double n = 0;
          s.dmgSrc = b.w.id;
          forEnemiesNear(s, b.x, b.y, C.r, e => {
            if (e.dead || e.prop || e.sleep || e.under || e.blink != null || e.riseT > 0) return;
            double dx = e.x - b.x, dy = e.y - b.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg, dx / d, dy / d, C.kb);
            n++;
            if (e.dead) s.beltKills++;
            else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
          });
          s.dmgSrc = src;
          s.beltGrabs++; s.beltHits += n; b.w.eagerT = C.eager;
          addFx(s, new Fx { type = "beltgrab", x = b.x, y = b.y, n = n, id = b.w.id, t = 0, life = 0.6 });
          beltIn(s, b);
          s.events.Add("beltgrab");
        }
    }
}
