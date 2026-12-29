// core.js: Кружевница (C379): lacStill, lacPrey, lacOff, lacPick, lacAct, lacHold, lacJerk, lacAim, lacFly, lacFree, lacDrop, lacHurt, lacSnap, lacFall, lacSystem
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
        // A spider in a lace cap. States: 'laccast' (the bobbins rattle), 'lacplay' (the threads are out; `lacP` 'walk' or 'jerk', `lacB` jerks so far), 'lactangle' (on her back in her
        // own lace); `lacCd` s till she may throw again, `lacN` threads snapped in this go of `lacAll`. The threads are s.lacs (LaceThread in State.cs). A foe on a thread has `lacI`, its id;
        // hoisted or in the leap it is held in `lasso` {ph 'lac', m the thread's id, k 0 or 1, t, i which of them, a, x0, y0, x1, y1}
        internal const double LAC_FADE = 0.5;
        static bool lacStill(Foe e) => e.state == "laccast" || e.state == "lactangle";
        static bool lacPrey(Foe o, EnemyDefLace K) => lassoable(o, K.big) && goatFair(o) && !(o.lacI > 0) && !forkOdd(ENEMIES[o.type]) && !(o.dazeT > 0) && !(o.fearT > 0) && o.lost == null && o.thrall == null && !T(o.calm) && !(o.pitT > 0);
        static (double, double) lacOff(double x0, double y0, double x1, double y1, double px, double py)   // how far px, py is from the thread, and how far along it
        {
          double lx = x1 - x0, ly = y1 - y0, l2 = Or(lx * lx + ly * ly, 1e-6), u = Max(0, Min(1, ((px - x0) * lx + (py - y0) * ly) / l2));
          return (Hypot(px - x0 - lx * u, py - y0 - ly * u), u);
        }
        static List<Foe> lacPick(Game s, Foe e, EnemyDefLace K)   // whom she would throw to, the nearest to the hero first
        {
          var h = s.hero; double hy = h.y + CONFIG.bog.foot; var near = new List<(double d, Foe o)>();
          forEnemiesNear(s, e.x, e.y, K.far, o => {
            if (o == e || !lacPrey(o, K) || !inSight(s, o) || Hypot(o.x - e.x, o.y - e.y) > K.far) return;
            if (lacOff(e.x, e.y + e.r * 0.6, o.x, o.y + o.r * 0.6, h.x, hy).Item1 < K.clear) return;
            near.Add((Hypot(o.x - h.x, o.y - h.y), o));
          });
          near.Sort((a, b) => a.d != b.d ? (a.d < b.d ? -1 : 1) : a.o.id.CompareTo(b.o.id));
          var L = new List<Foe>(); double n = K.n + (e.elite ? 2 : 0);
          foreach (var (_, o) in near) {   // from all round him, not in a heap
            if (L.Count >= n) break;
            double a = Atan2(o.y - h.y, o.x - h.x);
            if (L.TrueForAll(q => { double w = Abs(Atan2(q.y - h.y, q.x - h.x) - a); return Min(w, PI * 2 - w) >= K.apart; })) L.Add(o);
          }
          return L;
        }
        static (double, double) lacAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double spd, double slow)
        {
          var K = ENEMIES[e.type].lace; var h = s.hero;
          if (e.lacCd > 0) e.lacCd -= dt;
          if (d < K.keep[0]) { vx = -vx; vy = -vy; } else if (d < K.keep[1]) { double sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          if (!T(e.state)) {
            if (e.lacCd <= 0 && T(slow) && d < K.near && h.hp > 0 && inSight(s, e) && !s.enemies.Exists(o => o != e && !o.dead && (o.state == "laccast" || o.state == "lacplay"))) {
              if (lacPick(s, e, K).Count < 2) e.lacCd = 0.5; else { e.state = "laccast"; e.stateT = K.tell; s.events.Add("lacup"); return (0, 0); }
            }
            return (vx, vy);
          }
          if (!T(slow)) return (0, 0);
          e.stateT -= dt;
          if (e.state == "laccast") {
            if (e.stateT > 0) return (0, 0);
            var L = lacPick(s, e, K);
            if (L.Count == 0) { e.state = null; e.lacCd = 1.5; return (0, 0); }
            foreach (var o in L) { double id = ++s.lacSeq; s.lacs.Add(new LaceThread { id = id, own = e.id, who = o.id, st = "fly", t = 0, u = 0, x0 = e.x, y0 = e.y + e.r * 0.6, x1 = o.x, y1 = o.y + o.r * 0.6 }); o.lacI = s.lacSeq; }
            e.state = "lacplay"; e.stateT = K.fly + K.soon; e.lacP = "walk"; e.lacB = 0; e.lacN = 0; e.lacAll = L.Count; s.lacCasts++; s.lacThreads += L.Count;
            s.events.Add("lacfly");
            return (0, 0);
          }
          if (e.state == "lacplay") {
            bool on = s.lacs.Exists(p => p.own == e.id && (p.st == "on" || p.st == "fly"));
            if (!on) { e.state = null; e.lacCd = K.every; return (0, 0); }
            if (e.stateT <= 0) {
              if (e.lacP == "walk") { if (lacJerk(s, e, K)) { e.lacP = "jerk"; e.stateT = K.lift + K.leap; } else e.stateT = 0.3; }
              else if (++e.lacB >= K.beats) { lacDrop(s, e); e.state = null; e.lacCd = K.every; } else { e.lacP = "walk"; e.stateT = K.walk; }
            }
            return e.lacP == "walk" ? (vx * 0.6, vy * 0.6) : (0, 0);
          }
          e.kbx = e.kby = 0;
          if (e.stateT <= 0) { e.state = null; e.lacCd = K.every; }
          return (0, 0);
        }
        static (double, double) lacHold(Foe o, double vx, double vy, double dx, double dy, double d, double spd)   // she keeps them in a ring round him till the next jerk
        {
          var K = ENEMIES["lacer"].lace; double sd = T(o.id % 2) ? 0.5 : -0.5;
          return d < K.hold - 6 ? (-dx / d * spd * 0.8, -dy / d * spd * 0.8) : d < K.hold + 4 ? (-dy / d * spd * sd, dx / d * spd * sd) : (vx, vy);
        }
        static bool lacJerk(Game s, Foe e, EnemyDefLace K)   // up with them all, and down on him
        {
          var h = s.hero; var L = new List<(LaceThread p, Foe o)>();
          foreach (var p in s.lacs) if (p.own == e.id && p.st == "on") { var o = s.enemies.Find(q => q.id == p.who); if (o != null && lassoable(o, K.big) && Hypot(o.x - h.x, o.y - h.y) < K.reach + K.spread + K.r) L.Add((p, o)); }
          if (L.Count == 0) return false;
          for (int i = 0; i < L.Count; i++) {
            var (p, o) = L[i];
            o.lasso = new Lasso { ph = "lac", m = p.id, k = 0, t = 0, i = i, a = e.lacB * 1.1, x0 = o.x, y0 = o.y, x1 = o.x, y1 = o.y, hit = new List<double>() }; o.kbx = o.kby = 0; s.lacJumps++;
            var (x, y) = lacAim(s, o.lasso, K); o.lasso.x1 = x; o.lasso.y1 = y;
          }
          s.events.Add("lacjerk");
          return true;
        }
        static (double, double) lacAim(Game s, Lasso L, EnemyDefLace K)   // where the L.i-th of them would come down now
        {
          var h = s.hero; double v = h.moving ? CONFIG.hero.speed * s.stats.speed : 0, ux = v > 0 ? h.dirX : Cos(L.a), uy = v > 0 ? h.dirY : Sin(L.a), cx = h.x + ux * v * K.lead, cy = h.y + uy * v * K.lead, W = K.spread, b = v > 0 ? v * 0.15 : -W, tx, ty;
          switch ((int)(L.i % 6)) {
            case 0: tx = cx; ty = cy; break;
            case 1: tx = h.x + ux * b; ty = h.y + uy * b; break;
            case 2: tx = cx - uy * W; ty = cy + ux * W; break;
            case 3: tx = cx + uy * W; ty = cy - ux * W; break;
            case 4: tx = cx + ux * W; ty = cy + uy * W; break;
            default: tx = cx - ux * W; ty = cy - uy * W; break;
          }
          double l = Or(Hypot(tx - L.x0, ty - L.y0), 1), q = Min(1, K.reach / l);
          return (L.x0 + (tx - L.x0) * q, L.y0 + (ty - L.y0) * q);
        }
        static void lacFly(Game s, Foe o, Lasso L, double dt)   // on the thread: up, the ring gliding after him, then over
        {
          var K = ENEMIES["lacer"].lace; var h = s.hero;
          if (L.k == 0) { var (x, y) = lacAim(s, L, K); double g = Min(1, dt * K.glide); L.x1 += (x - L.x1) * g; L.y1 += (y - L.y1) * g; if (L.t >= K.lift) { L.k = 1; L.t = 0; if (L.i == 0) s.events.Add("lacgo"); } return; }
          double u = Min(1, L.t / K.leap);
          o.x = L.x0 + (L.x1 - L.x0) * u; o.y = L.y0 + (L.y1 - L.y0) * u;
          if (u < 1) return;
          o.lasso = null; o.kbx = o.kby = 0;
          addFx(s, new Fx { type = "puff", x = o.x, y = o.y + o.r * 0.6, r = 5, t = 0, life = 0.35 });
          s.events.Add("lacland");
          if (Hypot(h.x - o.x, (h.y - o.y) / 0.7) >= K.r || h.fly != null || h.hp <= 0 || h.iframes > 0 || h.dashT > 0) return;
          var p = s.lacs.Find(q => q.id == L.m); var e = p != null ? s.enemies.Find(q => q.id == p.own) : null;
          if (hurtHero(s, (e != null ? e.dmg : o.dmg) * K.bite, "lacer", o.x, o.y) != false) { s.lacHits++; s.events.Add("lachit"); }
        }
        static void lacFree(Foe o) { o.lacI = 0; if (o.lasso != null && o.lasso.ph == "lac") o.lasso = null; }
        static void lacDrop(Game s, Foe e)   // she lets go of them all
        {
          foreach (var p in s.lacs) if (p.own == e.id && (p.st == "on" || p.st == "fly")) { p.st = "gone"; p.t = 0; var o = s.enemies.Find(q => q.id == p.who); if (o != null) lacFree(o); }
        }
        static void lacHurt(Game s, Foe o, double dmg, EnemyDefLace K)   // he comes down in a heap
        {
          var src = s.dmgSrc; lacFree(o);
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          addFx(s, new Fx { type = "puff", x = o.x, y = o.y + o.r * 0.6, r = 6, t = 0, life = 0.4 });
          damageEnemy(s, o, dmg, 0, 0, 0);
          if (!o.dead) o.dazeT = Max(Or(o.dazeT, 0), K.daze);
          s.dmgSrc = src;
        }
        static void lacSnap(Game s, LaceThread p, Foe e, Foe o, double u, EnemyDefLace K)   // he has run through it
        {
          double k0 = s.kills;
          p.st = "cut"; p.t = 0; p.u = u; s.lacCut++; e.lacN++;
          lacHurt(s, o, K.hit * enemyHpMul(s) + o.maxHp * K.part, K);
          if (s.kills > k0) s.lacKills++;
          s.lacBest = Max(s.lacBest, e.lacN);
          s.events.Add("lacsnap" + JsNum.ToString(Min(3, e.lacN - 1)));
          if (e.lacN >= Min(K.need, e.lacAll) && e.state == "lacplay") {   // the loose ends wind round her
            lacDrop(s, e); e.state = "lactangle"; e.stateT = K.tangle; e.kbx = e.kby = 0; s.lacTangles++;
            s.events.Add("lactangle");
          }
        }
        static void lacFall(Game s, Foe e)   // she is felled: so are they
        {
          var K = ENEMIES[e.type].lace; var L = new List<Foe>();
          foreach (var p in s.lacs) if (p.own == e.id && (p.st == "on" || p.st == "fly")) { p.st = "gone"; p.t = 0; var o = s.enemies.Find(q => q.id == p.who && !q.dead); if (o != null) L.Add(o); }
          foreach (var o in L) if (!o.dead) { lacHurt(s, o, o.maxHp * K.fall, K); s.lacFell++; }
          if (L.Count > 0) s.events.Add("lacfall");
        }
        static void lacSystem(Game s, double dt)
        {
          var K = ENEMIES["lacer"].lace; var h = s.hero; double hy = h.y + CONFIG.bog.foot;
          bool gone = false;
          for (int i = 0; i < s.lacs.Count; i++) {
            var p = s.lacs[i];
            p.t += dt;
            if (p.st == "cut" || p.st == "gone") { if (p.t >= LAC_FADE) gone = true; continue; }
            var e = s.enemies.Find(q => q.id == p.own && !q.dead); var o = s.enemies.Find(q => q.id == p.who && !q.dead);
            if (e == null || o == null || e.state != "lacplay" || o.lacI != p.id || o.elite || o.hurl != null || o.under || o.bub != null || T(o.net) || T(o.pile) || (o.lasso != null && o.lasso.ph != "lac") || Hypot(o.x - e.x, o.y - e.y) > K.len) {
              p.st = "gone"; p.t = 0; if (o != null && o.lacI == p.id) lacFree(o); continue;
            }
            p.x0 = e.x; p.y0 = e.y + e.r * 0.6; p.x1 = o.x; p.y1 = o.y + o.r * 0.6;
            if (p.st == "fly") { if (p.t >= K.fly) { p.st = "on"; p.t = 0; s.events.Add("lachook"); } continue; }
            if (p.t < K.grace || h.fly != null || h.hp <= 0) continue;
            var (q, u) = lacOff(p.x0, p.y0, p.x1, p.y1, h.x, hy);
            if (q < K.w && u > K.cut[0] && u < K.cut[1]) lacSnap(s, p, e, o, u, K);
          }
          if (gone) s.lacs = s.lacs.FindAll(p => !((p.st == "cut" || p.st == "gone") && p.t >= LAC_FADE));
        }
    }
}
