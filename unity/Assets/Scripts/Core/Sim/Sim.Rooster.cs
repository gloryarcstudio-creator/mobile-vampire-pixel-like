// core.js: Третьи петухи (C372): dwnFair, dwnAt, dwnBlind, dwnRise, dwnShots, dwnSear, dwnFlood, roosterStep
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
        // ---------- Третьи петухи: a cock crows three times, the light of the dawn stands on one side of the field and then runs over it ----------
        // `s.rooster`: st 'rest' → 'crow' → 'flood' (the light runs over the field) → 'noon' → 'out'; see State.cs. On a foe: `e.dwnI` the dawn that has caught it,
        // `e.dwnC` when it burns next, `e.dwnB` till when it is blind (`e.dwnD` how long that is), `e.dwnT` till when it squints, `e.dwnH` when it last stood at the
        // line, `e.dwnF` the flood that has struck it
        static bool dwnFair(Foe e) => craneFair(e) && e.hurl == null;
        internal static double dwnAt(Rooster k, double x, double y) => x * k.ux + y * k.uy;
        static void dwnBlind(Foe e, double till, double t) {
          e.dwnB = Max(Or(e.dwnB, 0), till); e.dwnD = t; e.dazeT = Max(Or(e.dazeT, 0), t); if (T(ENEMIES[e.type].ranged)) e.actCd = Max(Or(e.actCd, 0), t);
        }
        static void dwnRise(Game s, Rooster k, CfgOmenRooster C) {   // a cock at the edge of the screen
          var h = s.hero; double a = Atan2(h.dirY, h.dirX) + (s.rng() < 0.5 ? -1 : 1) * (C.side + (s.rng() * 2 - 1) * C.lean);
          k.st = "crow"; k.t = 0; k.id++; k.n = 0; k.up = 0; k.on = false; k.held = k.hits = 0; k.ux = -Cos(a); k.uy = -Sin(a);
          k.p = k.to = dwnAt(k, h.x, h.y + CONFIG.bog.foot) - leanReach(s, k.ux, k.uy) - 24;
          s.dwnN++; s.events.Add("dwnup");
        }
        static void dwnShots(Game s, Rooster k) {   // shots in the light burn up
          foreach (var z in s.hazards) if (flyingShot(z) && dwnAt(k, z.x, z.y + 6) < k.p) { z.dead = true; s.dwnShots++; addFx(s, new Fx { type = "dwnshot", x = z.x, y = z.y, t = 0, life = 0.4 }); }
        }
        static void dwnSear(Game s, Rooster k, CfgOmenRooster C) {   // the light stands: who is at its line, who in it
          bool run = k.p < k.to; var src = s.dmgSrc; double K0 = s.kills; var L = new List<Foe>();
          k.held = 0;
          foreach (var e in s.enemies) {
            if (!dwnFair(e)) continue;
            double d = k.p - dwnAt(k, e.x, e.y + e.r * 0.8);
            if (!(d > 0)) continue;
            if (e.dwnI != k.id) {
              if (!e.elite && !e.boss && !run && d <= C.deep) { e.x += k.ux * d; e.y += k.uy * d; e.dwnH = s.t; k.held++; continue; }
              e.dwnI = k.id; e.dwnC = s.t; s.dwnCaught++;
              if (s.t - s.dwnSnd > 0.09) { s.dwnSnd = s.t; s.events.Add("dwnhiss" + (int)(s.dwnCaught % 3)); }
            }
            if (e.elite || e.boss) e.dwnT = s.t + 0.1; else dwnBlind(e, s.t + 0.15, 0.15);
            if (s.t >= e.dwnC) { e.dwnC = s.t + C.sear.every; L.Add(e); }
          }
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in L) {
            addFx(s, new Fx { type = "dwnsear", x = e.x, y = e.y, r = e.r, t = 0, life = 0.5, seed = e.id % 7 });
            damageEnemy(s, e, C.sear.dmg * enemyHpMul(s) * (e.boss ? C.boss : 1), k.ux, k.uy, 0);
          }
          s.dmgSrc = src; s.dwnKills += s.kills - K0;
        }
        static void dwnFlood(Game s, Rooster k, CfgOmenRooster C) {   // it runs over them all
          var F = C.flood; var src = s.dmgSrc; double K0 = s.kills; var L = new List<Foe>();
          foreach (var e in s.enemies) if (e.dwnF != k.id && dwnFair(e) && dwnAt(k, e.x, e.y + e.r * 0.8) < k.p) L.Add(e);
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead) continue;
            double d = dwnAt(k, e.x, e.y + e.r * 0.8) - k.p0; bool near = d > -C.deep && d < F.thick;
            e.dwnF = k.id; k.hits++; s.dwnHits++; if (near) s.dwnPack++;
            if (!e.boss) { double t = F.blind * (e.elite ? C.elite : 1); dwnBlind(e, s.t + t, t); }
            addFx(s, new Fx { type = "dwnburn", x = e.x, y = e.y, r = e.r, k = near ? 1 : 0, a = Atan2(k.uy, k.ux), t = 0, life = 0.6, seed = e.id % 7 });
            damageEnemy(s, e, F.dmg * (near ? F.pack : 1) * enemyHpMul(s) * (e.boss ? C.boss : 1), k.ux, k.uy, e.boss ? 0 : F.kb);
          }
          s.dmgSrc = src; s.dwnKills += s.kills - K0; s.dwnBest = Max(s.dwnBest, k.hits);
          foreach (var g in s.gems) if (!g.mag && dwnAt(k, g.x, g.y) < k.p && inSight(s, g.x, g.y)) { g.mag = true; g.age = 0; s.dwnGems++; }
        }
        static void roosterStep(Game s, double dt) {
          var C = CONFIG.omen.rooster; var k = s.rooster; var h = s.hero; double y0 = h.y + CONFIG.bog.foot;
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (dwnFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n >= C.need) dwnRise(s, k, C); else k.at = s.t + 0.5;
            return;
          }
          if (k.st == "crow") {
            k.up = Min(1, k.up + dt * (k.up < (k.n + 1) / 3 ? 1 : 0));   // a third higher for each crow
            k.p = Min(k.to, k.p + C.run * dt);
            if (k.n > 0) { dwnSear(s, k, C); dwnShots(s, k); }
            bool on = k.n > 0 && dwnAt(k, h.x, y0) < k.p;
            if (on && !k.on) s.events.Add("dwnin");
            k.on = on;
            if (k.t < C.rise + k.n * C.gap) return;
            k.n++;
            s.events.Add("dwncrow" + (int)k.n);
            if (k.n == 1) k.to = Max(k.p, dwnAt(k, h.x, y0) - C.near);
            else if (k.n == 2) k.to += C.step;
            else if (k.on) { k.st = "flood"; k.t = 0; k.p0 = k.p; k.up = 1; s.dwnMet++; s.events.Add("dwnflood"); }
            else { k.st = "out"; k.t = 0; s.events.Add("dwnmiss"); }
            return;
          }
          if (k.st == "flood") {
            k.p += C.flood.v * dt;
            dwnFlood(s, k, C); dwnShots(s, k);
            if (k.p > dwnAt(k, h.x, y0) + leanReach(s, k.ux, k.uy) + 24) { k.st = "noon"; k.t = 0; }
            return;
          }
          if (k.st == "noon") { if (k.t >= C.hold) { k.st = "out"; k.t = 0; } return; }
          k.up = Max(0, 1 - k.t / C.@out);
          if (k.t >= C.@out) { k.st = "rest"; k.t = 0; k.at = s.t + C.every; k.up = 0; }
        }
    }
}
