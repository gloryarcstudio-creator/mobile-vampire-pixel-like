// core.js: Присядем на дорожку (C345): departStep, departSit, departGo, departPost, departBlow, departOver, departHold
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
        // Присядем на дорожку (CONFIG.omen.depart). s.depart: his bundle, his road and the milestones on it (see State.cs); on a foe e.depT s it sits yet
        internal static void departStep(Game s, double dt) {
          var C = CONFIG.omen.depart; var k = s.depart; var h = s.hero;
          if (s.depGlow > 0 && (s.depGlow -= dt) <= 0) { departOver(s, k, 2); s.events.Add("depdim"); }
          for (int i = k.posts.Count - 1; i >= 0; i--) { var p = k.posts[i]; p.t += dt; if (p.st != 0 && p.t >= C.gone) k.posts.RemoveAt(i); }
          k.t += dt;
          if (k.st == "rest") { if (s.t >= k.at) { k.st = "ready"; k.t = 0; s.events.Add("depready"); } return; }
          bool off = h.fly != null || s.shaft != null && s.shaft.ride != null || h.tumT > 0 || s.gild != null;
          if (k.st == "ready") {
            if (off || h.hp <= 0 || s.stillT < C.still || s.t < Or(s.rushHoldTo, 0)) return;   // (rushHoldTo: the front end, after a panel)
            k.st = "sit"; k.t = 0; k.id++; k.sat = 0; s.depN++;
            addFx(s, new Fx { type = "depsit", x = h.x, y = h.y, r = C.r, t = 0, life = 0.7 }); s.events.Add("depsit");
          }
          if (k.st == "sit") departSit(s, k, off, dt);
          else departGo(s, k, off);
        }
        static double departDot(double q) => Floor(q / CONFIG.omen.depart.sit * 3 + 1e-9);
        static void departSit(Game s, Depart k, bool off, double dt) {
          var C = CONFIG.omen.depart; var h = s.hero;
          k.x = h.x; k.y = h.y;
          if (off || s.stillT == 0) {   // up too soon: that does not count
            k.st = "rest"; k.t = 0; k.at = s.t + C.again; s.depBroke++; s.events.Add("depbreak");
            foreach (var e in s.enemies) if (e.depT > 0) e.depT = Min(e.depT, 0.25 + e.phase * 7 % 1 * 0.3);
            return;
          }
          forEnemiesNear(s, h.x, h.y, C.r, e => {
            if (Hypot(e.x - h.x, e.y - h.y) >= C.r || !combFit(e)) return;
            e.depT = C.late; e.depA = 0; e.depN = k.id; e.state = null; k.sat++; s.depSat++;
          });
          s.depBest = Max(s.depBest, k.sat);
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < C.r) {   // not a sound: a shot drops out of the air
            z.dead = true; s.depShots++; addFx(s, new Fx { type = "depshot", x = z.x, y = z.y, seed = s.depShots % 7, t = 0, life = 0.4 });
          }
          double n = departDot(k.t);
          if (n > 0 && n < 3 && n > departDot(Max(0, k.t - dt))) s.events.Add("depdot" + JsNum.ToString(n - 1));
          if (k.t < C.sit) return;
          k.st = "go"; k.t = 0; k.best = 0; k.n = 0; k.wx = new List<double> { h.x }; k.wy = new List<double> { h.y }; s.depRoads++;
          recalcStats(s); s.events.Add("depgo");
        }
        static void departGo(Game s, Depart k, bool off) {
          var C = CONFIG.omen.depart; var h = s.hero; double dx = h.x - k.x, dy = h.y - k.y, d = Hypot(dx, dy); int i = k.wx.Count - 1;
          if (Hypot(h.x - k.wx[i], h.y - k.wy[i]) >= C.step) { k.wx.Add(h.x); k.wy.Add(h.y); }
          k.best = Max(k.best, d);
          if (k.best - d > C.back) {   // he has turned back: a bad omen
            departOver(s, k, 1); k.st = "rest"; k.t = 0; k.at = s.t + C.rest; s.depBack++;
            recalcStats(s); s.events.Add("depback");
            return;
          }
          if (d > 1 && !off && k.n < C.posts && d >= (k.n + 1) * C.gap - C.ahead) departPost(s, k, h.moving ? h.dirX : dx / d, h.moving ? h.dirY : dy / d);
          if (k.n < C.posts && k.t < C.go) return;
          k.st = "rest"; k.t = 0; k.at = s.t + C.rest;
          recalcStats(s);
        }
        static void departPost(Game s, Depart k, double ux, double uy) {   // a milestone shoots up out of the ground, and those behind it ring out with it
          var C = CONFIG.omen.depart; var h = s.hero; int side = k.n % 2 != 0 ? -1 : 1;
          k.n++; s.depPosts++;
          k.posts.Add(new DepPost { x = h.x + ux * C.ahead - uy * C.side * side, y = h.y + uy * C.ahead + ux * C.side * side, ux = ux, uy = uy, n = k.n, t = 0, st = 0 });
          s.depMight = Max(s.depGlow > 0 ? s.depMight : 0, k.n * C.might); s.depGlow = C.glow; recalcStats(s);
          s.events.Add("deppost" + JsNum.ToString(k.n - 1));
          foreach (var p in k.posts) if (p.st == 0) departBlow(s, k, p, p.n == k.n);
          if (k.n < C.posts) return;
          s.depFull++; s.events.Add("depfull");   // the whole road
          s.pickups.Add(new Pickup { kind = "coin", x = h.x + ux * 14, y = h.y + uy * 14, v = C.gold[0] + Floor(s.rng() * (C.gold[1] - C.gold[0] + 1)) });
        }
        static void departBlow(Game s, Depart k, DepPost p, bool fresh) {   // whoever stands by a milestone flies off the road
          var C = CONFIG.omen.depart; var src = s.dmgSrc; double dmg = C.dmg * enemyHpMul(s); var L = new List<Foe>();
          addFx(s, new Fx { type = "deppost", x = p.x, y = p.y, r = C.blow, n = p.n, k = fresh ? 1 : 0, t = 0, life = 0.6 });
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          forEnemiesNear(s, p.x, p.y, C.blow + 14, e => { if (!e.dead && !e.under && !e.prop && !e.sleep && !(e.riseT > 0) && Hypot(e.x - p.x, (e.y - p.y) / C.squash) < C.blow + e.r * 0.5) L.Add(e); });
          foreach (var e in L) {
            if (e.dead) continue;
            double to = (e.y - p.y) * p.ux - (e.x - p.x) * p.uy < 0 ? -1 : 1, nx = -p.uy * to * 0.9 + p.ux * 0.4 * (fresh ? 1 : -1), ny = p.ux * to * 0.9 + p.uy * 0.4 * (fresh ? 1 : -1);
            s.depHits++;
            if (e.depT > 0) { e.depT = 0; e.chinaC = s.t + C.calm; }
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            damageEnemy(s, e, dmg * (e.boss ? C.boss : 1), nx, ny, e.boss ? 0 : C.kb);
            if (e.dead) s.depKills++;
          }
          s.dmgSrc = src;
        }
        static void departOver(Game s, Depart k, double st) {   // the milestones fall over (1) or sink (2), and what they gave is gone
          s.depGlow = 0; s.depMight = 0; recalcStats(s);
          foreach (var p in k.posts) if (p.st == 0) { p.st = st; p.t = 0; }
        }
        static void departHold(Game s, Foe e, double dt) {   // it sits as long as he does, and a little longer: no steps, no bites, no spells
          var C = CONFIG.omen.depart; var k = s.depart;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (s.freezeT > 0) return;
          e.depA += dt;
          if (k != null && k.st == "sit" && e.depN == k.id) { e.depT = C.late + e.phase * 7 % 1 * 0.5; return; }
          if ((e.depT -= dt) <= 0) { e.depT = 0; e.chinaC = s.t + C.calm; }
        }
    }
}
