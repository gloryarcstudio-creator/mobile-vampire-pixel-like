// core.js: испытание «Спящий великан» (C314): rollFit, leanReach, giantSystem, giantRoll, giantKnock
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
        // Испытание «Спящий великан»: `s.giant` {st, t, a, k, x, y, set, n}: st 'warn' (he groans; `a` is the way the ground will
        // lean, x, y a point of the gully's middle line, `set` once it follows the hero no more), 'lean', 'doze' (he has settled, the
        // rollers lie dazed). `s.leanX/Y`: the slope just now, 0..1 along `a`; the hero's step adds it. A foe that has lost its feet
        // has `rollV` > 0, its speed, and `rollA`, how far it has turned over; the hero, `h.tumT` s left to roll and `h.tumA`
        internal static bool giantOn(Game s) => chMod(s, "giant", 0, Max) > 0;
        static bool rollable(EnemyDef d) => !(d.@float || d.wobble || d.ghost || T(d.dive) || T(d.chain) || T(d.song) || T(d.elk) || d.thief || T(d.egg) || d.final || T(d.latch) || T(d.rides) || T(d.moth) || T(d.gaggle) || T(d.plague) || T(d.rank) || T(d.lode) || T(d.lace) || T(d.whistle) || T(d.rink) || T(d.wrap) || T(d.hose) || T(d.mime) || T(d.stove) || T(d.knife) || T(d.jinn) || T(d.flax) || T(d.jab));
        static bool rollFit(Foe o) => quiltFit(o) && !o.elite && !T(o.state) && !(o.huskTo > 0) && !(o.trapT > 0) && !(o.swimT > 0) && !(o.jigT > 0) && !(o.gazeT > 0) && rollable(ENEMIES[o.type]);
        // how far down the slope from the hero the screen reaches
        static double leanReach(Game s, double ux, double uy) => Min(s.view.w / 2 / Max(0.001, Abs(ux)), s.view.h / 2 / Max(0.001, Abs(uy)));
        static void giantSystem(Game s, double dt)
        {
          var C = CONFIG.giant; var h = s.hero; var G = s.giant;
          if (G == null) {
            if (s.t < s.giantT || !swapFree(s) || h.hp <= 0) return;
            s.giant = new Giant { st = "warn", t = 0, a = Floor(s.rng() * 8) * PI / 4, k = 0, x = h.x, y = h.y, set = false, n = 0 };
            s.giantN++; s.events.Add("giantup");
            return;
          }
          G.t += dt;
          if (G.st == "warn") {
            if (!G.set) {
              G.x = h.x; G.y = h.y;
              if (G.t >= C.warn - C.set) { G.set = true; s.events.Add("giantset"); }
            }
            if (G.t >= C.warn) { G.st = "lean"; G.t = 0; s.events.Add("giantlean"); }
            return;
          }
          if (G.st == "doze") {
            if (G.t >= C.doze) { s.giant = null; s.giantT = s.t + C.every; addFx(s, new Fx { type = "giantzz", x = h.x, y = h.y, t = 0, life = 2.2 }); s.events.Add("giantsnore"); }
            return;
          }
          double ux = Cos(G.a), uy = Sin(G.a); bool end = G.t >= C.lean; double k = end ? 0 : Min(1, Min(G.t / C.ramp, (C.lean - G.t) / C.ramp + 0.25));
          G.k = k; s.leanX = ux * k; s.leanY = uy * k;
          if (end) {   // he lies still again: the thump lays out all who rolled
            int m = 0;
            foreach (var e in s.enemies) if (e.rollV > 0) { e.rollV = 0; if (e.dead) continue; m++; e.dazeT = Max(Or(e.dazeT, 0), C.daze); e.rileT = C.daze + C.madT; e.kbx = e.kby = 0; }
            G.st = "doze"; G.t = 0; s.giantBest = Max(s.giantBest, m);
            addFx(s, new Fx { type = "giantthud", x = h.x, y = h.y, a = G.a, t = 0, life = 0.9 });
            s.events.Add("giantthud");
            return;
          }
          double E = leanReach(s, ux, uy) - C.edge;
          void slide(Loot o, double v) {   // a loose thing rolls down and into the gully, no further than the rim of the screen
            if ((o.x - h.x) * ux + (o.y - h.y) * uy >= E) return;
            double la = (o.x - G.x) * -uy + (o.y - G.y) * ux, m = Abs(la) > C.half * 0.6 ? -Sign(la) * Min(C.drawMax, Abs(la) * C.draw) * 0.6 : 0;
            o.x += (ux * v - uy * m) * k * dt; o.y += (uy * v + ux * m) * k * dt;
          }
          foreach (var g in s.gems) if (!g.mag) slide(g, C.gem);
          foreach (var p in s.pickups) if (!p.mag && p.kind != "chest") slide(p, C.loot);
          if (s.freezeT > 0) return;
          int n = 0;
          foreach (var e in s.enemies) {
            if (e.dead) continue;
            if (e.rollV > 0) { n++; continue; }
            var d = ENEMIES[e.type];
            if (e.r <= C.big && rollFit(e) && (e.x - h.x) * ux + (e.y - h.y) * uy < 0) {   // those above him lose their feet, those below climb on
              if (G.t < C.trip * (e.phase * 7 % 1)) continue;
              e.rollV = 1; e.rollA = 0; G.n++; s.giantRolled++; n++;
            } else if (!e.boss && !e.prop && !e.sleep && !e.under && e.blink == null && !T(e.ride) && !(e.riseT > 0) && e.hurl == null && e.lasso == null && e.bub == null && !(d.@float || d.wobble || d.ghost || T(d.dive) || T(d.chain) || T(d.song) || T(d.egg) || d.thief)) { e.x += s.leanX * C.heavy * dt; e.y += s.leanY * C.heavy * dt; }
          }
          if (n >= 3 && s.t - s.giantSnd >= 0.5) { s.giantSnd = s.t; s.events.Add("giantroll"); }
        }
        // a foe head over heels: down the slope and into its own place in the gully's width
        static (double, double) giantRoll(Game s, Foe e, double dt)
        {
          var C = CONFIG.giant; var h = s.hero; var G = s.giant;
          if (G == null || G.st != "lean" || e.trapT > 0 || e.swimT > 0) { e.rollV = 0; return (0, 0); }
          double ux = Cos(G.a), uy = Sin(G.a); bool far = (e.x - h.x) * ux + (e.y - h.y) * uy > C.past * (e.phase * 11 % 1);
          double v = far ? 1 : C.roll * G.k * (1 - C.spread / 2 + C.spread * (e.phase * 3 % 1));
          e.rollV = Max(1, e.rollV + (v - e.rollV) * Min(1, dt * (far ? 12 : C.gather)));
          if (e.rollV > 4) e.rollA += e.rollV * dt / (e.r * 1.2) * (ux < -0.1 ? -1 : 1);
          double la = (e.x - G.x) * -uy + (e.y - G.y) * ux - (e.phase * 5 % 1 * 2 - 1) * C.half * 0.8, m = far ? 0 : -Sign(la) * Min(C.drawMax, Abs(la) * C.draw) * Min(1, e.rollV / 30);
          return (ux * e.rollV - uy * m, uy * e.rollV + ux * m);
        }
        // a roller has run into the hero: off his feet, down the gully with it
        static void giantKnock(Game s, Foe e)
        {
          var C = CONFIG.giant; var h = s.hero;
          s.giantBumps++; s.events.Add("giantbump");
          if (h.hp <= 0 || !swapFree(s) || h.dashT > 0) return;
          h.tumT = C.tumble; h.tumA = 0; h.iframes = Max(h.iframes, C.grace); h.snareT = 0; h.vx = h.vy = 0;
        }
    }
}
