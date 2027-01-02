// core.js: Ванька-встанька (C312): vankaDmg, vankaFair, vankaSystem, vankaAim, vankaPushed, vankaSlap, vankaThump, vankaStrike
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
        // Ванька-встанька: s.vanka, a roly-poly doll: he hops out among the foes, they shove him, he sways and strikes back
        static double vankaDmg(Game s) => CONFIG.hero.vanka.dmg + CONFIG.hero.vanka.dmgPer * (Max(1, s.stats.vanka) - 1);
        static bool vankaFair(Foe e) => swordFair(e) && !e.prop;
        static void vankaSystem(Game s, double dt)
        {
          var C = CONFIG.hero.vanka; var h = s.hero; var v = s.vanka;
          s.vankaCd -= dt;
          if (v == null) {
            if (s.vankaCd > 0 || !(s.stats.vanka > 0) || h.hp <= 0) return;
            var a = vankaAim(s);
            if (a == null) { s.vankaCd = 0.25; return; }
            s.vankaCd = C.every + C.everyPer * (s.stats.vanka - 1);
            double ax = a.x - h.x, ay = a.y - h.y, ad = Or(Hypot(ax, ay), 1), k = Max(C.off, ad) / ad;   // no closer to the hero than `off`
            s.vanka = new Vanka { id = ++s.vankaN, x = h.x + ax * k, y = h.y + ay * k, x0 = h.x, y0 = h.y, t = 0, st = "hop", ux = ax / ad, uy = ay / ad, a = C.start, ph = 0, hit = false, n = 0, felled = 0, spin = 0, gone = false, rest = 0 };
            s.events.Add("vankaout");
            return;
          }
          v.t += dt;
          if (v.st == "hop") {
            if (v.t < C.rise) return;
            v.st = "sway"; v.t = 0;
            addFx(s, new Fx { type = "quake", x = v.x, y = v.y + 2.5, r = 9, a = v.id * 2.4, t = 0, life = 0.45, big = false });
            s.events.Add("vankaland");
            return;
          }
          if (v.st == "bow") {   // up, and down with a thump
            if (!v.hit && v.t >= C.fall) { v.hit = true; vankaThump(s, v); }
            if (v.t >= C.off0) { addFx(s, new Fx { type = "puff", x = v.x, y = v.y, r = 9, t = 0, life = 0.4 }); s.vanka = null; }
            return;
          }
          double dx = v.x - h.x, dy = v.y - h.y, d = Hypot(dx, dy);
          if (d > C.far0) { addFx(s, new Fx { type = "puff", x = v.x, y = v.y, r = 9, t = 0, life = 0.4 }); s.vanka = null; return; }   // the hero has run off: he goes after him
          v.rest -= dt;
          if (d > C.off) v.gone = true;
          if (v.gone && v.rest <= 0 && d < C.shove && (h.moving || h.dashT > 0) && h.hp > 0) {   // the hero himself gives him a shove
            v.rest = C.rest; v.a = 1; v.ph = 0; v.hit = false; s.vankaShoves++;
            if (d > 0.5) { v.ux = dx / d; v.uy = dy / d; }
            if (h.dashT > 0) v.spin = C.spin;
            s.events.Add(v.spin > 0 ? "vankaspin" : "vankashove");
          }
          v.ph += dt / C.beat;
          if (!v.hit && v.ph >= 0.5) { v.hit = true; vankaSlap(s, v); }
          if (v.ph < 1) return;
          v.ph -= 1; v.hit = false; v.n++;
          if (v.spin > 0) v.spin--;
          if (v.spin > 0) return;
          v.ux = -v.ux; v.uy = -v.uy; v.a *= C.keep;
          vankaPushed(s, v);
          if (v.t >= C.life) { v.st = "bow"; v.t = 0; s.events.Add("vankabow"); }
        }
        // where the foes near the hero stand thickest (beside the one with the most others about it); null: too few of them
        static Foe vankaAim(Game s)
        {
          var C = CONFIG.hero.vanka; var h = s.hero; var near = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.near, e => { if (vankaFair(e) && inSight(s, e)) near.Add(e); });
          Foe best = null; double top = C.need - 1;
          foreach (var e in near) {
            int n = 0;
            foreach (var o in near) if ((o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y) < C.knot * C.knot) n++;
            if (n > top) { top = n; best = e; }
          }
          return best;
        }
        // upright again: those who stand at him shove him, and he goes over away from them, further the more of them there are
        static void vankaPushed(Game s, Vanka v)
        {
          var C = CONFIG.hero.vanka;
          int n = 0; double mx = 0, my = 0;
          forEnemiesNear(s, v.x, v.y, C.touch + 16, e => {
            double dx = v.x - e.x, dy = v.y - e.y, d = Or(Hypot(dx, dy), 1);
            if (!vankaFair(e) || d > C.touch + e.r) return;
            n++; mx += dx / d; my += dy / d;
          });
          if (n == 0) return;
          double k = Min(n, C.most) * C.push, m = Or(Hypot(mx, my), 1), x = v.ux * v.a + mx / m * k * 1.5, y = v.uy * v.a + my / m * k * 1.5, l = Hypot(x, y);
          v.a = Min(1, v.a + k);
          if (l > 0.05) { v.ux = x / l; v.uy = y / l; }
          addFx(s, new Fx { type = "vankapush", x = v.x - mx / m * 6, y = v.y - my / m * 6, ux = mx / m, uy = my / m, t = 0, life = 0.3, seed = (v.id * 13 + v.n) % 97 });
        }
        // all the way over: his head strikes whoever stands on that side (in the whirl, everyone round him)
        static void vankaSlap(Game s, Vanka v)
        {
          var C = CONFIG.hero.vanka; double R = (C.reach + C.far * v.a) * s.stats.area; var hit = new List<Foe>();
          forEnemiesNear(s, v.x, v.y, R + 24, e => {
            if (!vankaFair(e)) return;
            double dx = e.x - v.x, dy = e.y - v.y, d = Hypot(dx, dy);
            if (d > R + e.r || (!(v.spin > 0) && d > 4 && (dx * v.ux + dy * v.uy) / d < 0.2)) return;
            hit.Add(e);
          });
          addFx(s, new Fx { type = "vankaslap", x = v.x, y = v.y, ux = v.ux, uy = v.uy, r = R, a = v.a, all = v.spin > 0, n = hit.Count, t = 0, life = 0.28, seed = (v.id * 13 + v.n) % 97 });
          vankaStrike(s, v, hit, vankaDmg(s) * (C.soft + (1 - C.soft) * v.a), C.kb + C.kbFull * v.a, 0);
          s.events.Add(hit.Count > 0 ? (v.a > 0.7 ? "vankahit2" : "vankahit") : "vankatock");
        }
        static void vankaThump(Game s, Vanka v)
        {
          var C = CONFIG.hero.vanka; double R = C.bowR * s.stats.area; var hit = new List<Foe>();
          forEnemiesNear(s, v.x, v.y, R + 24, e => { if (vankaFair(e) && Hypot(e.x - v.x, e.y - v.y) <= R + e.r) hit.Add(e); });
          addFx(s, new Fx { type = "vankathump", x = v.x, y = v.y, r = R, t = 0, life = 0.5, seed = v.id % 97 });
          vankaStrike(s, v, hit, vankaDmg(s) * C.bow, C.kbBow, C.daze);
          s.events.Add("vankathump");
        }
        static void vankaStrike(Game s, Vanka v, List<Foe> hit, double dmg, double kb, double daze)
        {
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;
          foreach (var e in hit) {
            double dx = e.x - v.x, dy = e.y - v.y, d = Hypot(dx, dy), x = d > 0.5 ? dx / d : v.ux, y = d > 0.5 ? dy / d : v.uy;
            damageEnemy(s, e, dmg, x, y, kb);
            if (daze != 0 && !e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), daze);
          }
          s.dmgSrc = src;
          v.felled += s.kills - k0; s.vankaKills += s.kills - k0; s.vankaHits += hit.Count;
          if (hit.Count > 0) s.vankaSlaps++;
          s.vankaBest = Max(s.vankaBest, v.felled);
        }
    }
}
