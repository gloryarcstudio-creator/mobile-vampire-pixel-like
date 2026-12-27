// core.js: Журавлиный клин (C354): craneFair, craneSlot, craneTo, craneCall, craneTurn, craneBeat, craneHit, craneRoad, craneStep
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
        // ---------- Журавлиный клин: a wedge of cranes that wheels round him, then clears the way ----------
        // `s.crane`: st 'rest' → 'fly' (over the field) → 'wheel' → 'form' (a wedge again) → 'road'; see State.cs. On a foe: `e.crnAt` till when no wing
        // strikes it again, `e.crnId` the flock that flung it off the road
        static bool craneFair(Foe e) => swordFair(e) && !e.prop && !T(e.illusion) && e.state != "hide" && e.state != "sky";
        static (double x, double y) craneSlot(Crane k, int i) {   // the i-th one's place in the wedge, from its leader
          var C = CONFIG.omen.crane; double q = Ceil(i / 2.0), m = i % 2 != 0 ? 1 : -1;
          return (-k.ux * q * C.gap - k.uy * m * q * C.side, -k.uy * q * C.gap + k.ux * m * q * C.side);
        }
        static void craneTo(CraneBird b, double x, double y, double z) {   // it flies there, and looks where it goes
          double dx = x - b.x, dy = y - b.y;
          if (dx * dx + dy * dy > 0.01) b.a = Atan2(dy, dx);
          b.x = x; b.y = y; b.z = z;
        }
        static void craneCall(Game s, Crane k, CfgOmenCrane C) {   // a wedge comes over from behind him
          var h = s.hero; var P = C.pass; double l = Or(Hypot(h.dirX, h.dirY), 1), a = Atan2(h.dirY, h.dirX) + (s.rng() * 2 - 1) * P.spread, sd = s.rng() < 0.5 ? -1 : 1, go = h.moving ? CONFIG.hero.speed * P.lead * P.from / P.speed : 0;
          k.st = "fly"; k.t = 0; k.id++; k.run = 0; k.n = 0; k.ux = Cos(a); k.uy = Sin(a);
          k.x = h.x + h.dirX / l * go - k.uy * sd * P.off - k.ux * P.from; k.y = h.y + CONFIG.bog.foot + h.dirY / l * go + k.ux * sd * P.off - k.uy * P.from;
          k.birds = new List<CraneBird>();
          for (int i = 0; i < C.n; i++) { var (x, y) = craneSlot(k, i); k.birds.Add(new CraneBird { x = k.x + x, y = k.y + y, z = C.high, a = a, fx = 0, fy = 0, fz = 0 }); }
          s.crnN++; s.events.Add("crnup");
        }
        static void craneTurn(Game s, Crane k, string st) {   // from here each one flies to its new place
          var h = s.hero;
          k.st = st; k.t = 0;
          foreach (var b in k.birds) { b.fx = b.x - h.x; b.fy = b.y - h.y; b.fz = b.z; }
        }
        static void craneBeat(Game s, Crane k, CfgOmenCrane C) {   // wings against whoever is in the way
          var H = C.hit; var src = s.dmgSrc; double dmg = H.dmg * enemyHpMul(s); var h = s.hero; var near = new List<Foe>();
          foreach (var b in k.birds) {
            near.Clear();
            forEnemiesNear(s, b.x, b.y, H.r + 14, e => { if (craneFair(e) && !(e.crnAt > s.t) && Hypot(e.x - b.x, (e.y + e.r * 0.8 - b.y) / C.wheel.squash) < H.r + e.r * 0.7) near.Add(e); });
            foreach (var e in near) if (!e.dead) craneHit(s, k, e, dmg, e.x - h.x, e.y - h.y, H.kb, H.daze);
            foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - b.x, z.y + 6 - b.y) < H.shot + z.r) {
              z.dead = true; s.crnShots++; addFx(s, new Fx { type = "crnshot", x = z.x, y = z.y, a = b.a, t = 0, life = 0.4 }); s.events.Add("crnshot");
            }
          }
          s.dmgSrc = src;
        }
        static void craneHit(Game s, Crane k, Foe e, double dmg, double x, double y, double kb, double daze) {
          var C = CONFIG.omen.crane; double K0 = s.kills, d = Or(Hypot(x, y), 1);
          e.crnAt = s.t + C.hit.again; k.n++; s.crnHits++; s.crnBest = Max(s.crnBest, k.n);
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, e, dmg * (e.boss ? C.hit.boss : 1), x / d, y / d, e.boss ? 0 : kb);
          if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), daze * (e.elite ? 0.5 : 1));
          s.crnKills += s.kills - K0;
          addFx(s, new Fx { type = "crnhit", x = e.x, y = e.y, a = Atan2(y, x), t = 0, life = 0.45, seed = s.crnHits % 7 });
          if (inSight(s, e)) s.events.Add("crnhit" + (int)(s.crnHits % 3));
        }
        static void craneRoad(Game s, Crane k, CfgOmenCrane C) {   // the wedge rushes on over them: off to the sides with them all
          var R = C.road; double q = (C.n - 1) / 2, L = q * C.gap; var near = new List<Foe>(); var src = s.dmgSrc; double x = k.x - k.ux * L / 2, y = k.y - k.uy * L / 2;
          int in_(double px, double py, double r) { double back = (k.x - px) * k.ux + (k.y - py) * k.uy, lat = (py - k.y) * k.ux - (px - k.x) * k.uy; return back > -R.w - r && back < L + R.w && Abs(lat) < Max(0, back) * C.side / C.gap + R.w + r ? lat < 0 ? -1 : 1 : 0; }
          forEnemiesNear(s, x, y, L / 2 + q * C.side + R.w + 16, e => { if (craneFair(e) && e.crnId != k.id && in_(e.x, e.y + e.r * 0.8, e.r * 0.5) != 0) near.Add(e); });
          foreach (var e in near) {
            if (e.dead) continue;
            double m = in_(e.x, e.y + e.r * 0.8, e.r * 0.5); e.crnId = k.id; s.crnRoad++;
            craneHit(s, k, e, R.dmg * enemyHpMul(s), -k.uy * m + k.ux * 0.3, k.ux * m + k.uy * 0.3, R.kb, R.daze);
          }
          s.dmgSrc = src;
          foreach (var g in s.gems) if (!g.mag && in_(g.x, g.y, 2) != 0) { g.mag = true; g.age = 0; s.crnGems++; }
          foreach (var z in s.hazards) if (flyingShot(z) && in_(z.x, z.y + 6, z.r) != 0) { z.dead = true; s.crnShots++; addFx(s, new Fx { type = "crnshot", x = z.x, y = z.y, a = Atan2(k.uy, k.ux), t = 0, life = 0.4 }); s.events.Add("crnshot"); }
        }
        static void craneStep(Game s, double dt) {
          var C = CONFIG.omen.crane; var k = s.crane; var h = s.hero; double foot = CONFIG.bog.foot; var W = C.wheel; double ease(double v) => v * v * (3 - 2 * v);
          k.t += dt;
          if (k.st == "rest") { if (s.t >= k.at) craneCall(s, k, C); return; }
          if (k.st == "fly" || k.st == "road") {
            bool fly = k.st == "fly"; var R = C.road; double v = fly ? C.pass.speed : R.speed * Min(1, 0.35 + k.t * 2.2);
            k.x += k.ux * v * dt; k.y += k.uy * v * dt; k.run += v * dt;
            double z = fly ? C.high : W.low + (C.high - W.low) * Max(0, k.t / R.t * 2 - 1);
            for (int i = 0; i < k.birds.Count; i++) { var (x, y) = craneSlot(k, i); craneTo(k.birds[i], k.x + x, k.y + y, z); }
            if (!fly) { craneRoad(s, k, C); if (k.t >= R.t) { k.st = "rest"; k.t = 0; k.at = s.t + C.every; k.birds = new List<CraneBird>(); } return; }
            if (h.hp > 0 && Hypot(h.x - k.x, h.y + foot - k.y) < C.pass.reach) {   // «Колесом дорога!»
              var b = k.birds[0]; k.dir = (b.x - h.x) * k.uy - (b.y - h.y) * k.ux > 0 ? -1 : 1; k.a = Atan2(k.y - h.y - foot, k.x - h.x);
              craneTurn(s, k, "wheel"); s.crnCaught++; s.events.Add("crncatch");
              addFx(s, new Fx { type = "crncatch", x = k.x, y = k.y, t = 0, life = 0.7 });
            } else if (k.run > C.pass.from * 2 + 100) { k.st = "rest"; k.t = 0; k.at = s.t + C.again; k.birds = new List<CraneBird>(); s.crnMiss++; s.events.Add("crnmiss"); }
            return;
          }
          if (k.st == "wheel") {
            k.a += W.turn * k.dir * dt;
            double q0 = ease(Min(1, k.t / W.join));
            for (int i = 0; i < k.birds.Count; i++) {
              var b = k.birds[i]; double a = k.a - k.dir * i / C.n * PI * 2, x = Cos(a) * W.r, y = foot + Sin(a) * W.r * W.squash;
              craneTo(b, h.x + b.fx + (x - b.fx) * q0, h.y + b.fy + (y - b.fy) * q0, b.fz + (W.low - b.fz) * q0);
            }
            if (Floor(k.t * 2) != Floor((k.t - dt) * 2)) s.events.Add("crnflap" + (int)(Floor(k.t * 2) % 2));
            craneBeat(s, k, C);
            if (k.t >= W.t + W.join) { double l0 = Or(Hypot(h.dirX, h.dirY), 1); k.ux = h.dirX / l0; k.uy = h.dirY / l0; craneTurn(s, k, "form"); s.events.Add("crnform"); }
            return;
          }
          double l = Or(Hypot(h.dirX, h.dirY), 1), m = Min(1, 9 * dt), q = ease(Min(1, k.t / C.road.form)), ux = k.ux + (h.dirX / l - k.ux) * m, uy = k.uy + (h.dirY / l - k.uy) * m;   // 'form': the wedge turns with him
          double n = Or(Hypot(ux, uy), 1); k.ux = ux / n; k.uy = uy / n;
          for (int i = 0; i < k.birds.Count; i++) {
            var b = k.birds[i]; var (x, y) = craneSlot(k, i); double tx = k.ux * C.road.front + x, ty = foot + k.uy * C.road.front + y;
            craneTo(b, h.x + b.fx + (tx - b.fx) * q, h.y + b.fy + (ty - b.fy) * q, W.low);
          }
          craneBeat(s, k, C);
          if (k.t >= C.road.form) { k.st = "road"; k.t = 0; k.run = 0; k.x = k.birds[0].x; k.y = k.birds[0].y; s.events.Add("crnroad"); }
        }
    }
}
