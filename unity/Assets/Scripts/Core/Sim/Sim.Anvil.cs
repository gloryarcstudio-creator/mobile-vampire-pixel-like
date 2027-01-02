// core.js: событие «Небесная кузня» (C351): anvIn, anvPush, anvPlace, anvSystem, anvBlow, anvPick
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
        // Небесная кузня (maps with `anvil`): an anvil with a white-hot blank comes up out of the ash, and a hammer out of a cloud strikes where the hero has
        // just been, in a steady beat. Led onto the anvil it forges the blank into the key of a chest; anywhere else it only flattens whoever ran after him.
        // Placed by a hash of the run's seed (no s.rng), clear of the geysers and the egg
        internal static bool anvIn(double x0, double y0, double x, double y, double R) => Hypot(x - x0, (y - y0) / CONFIG.anvil.squash) < R;
        static void anvPush(Game s, Body o, double foot, double pad)
        {   // solid while it stands
          var k = s.anv; var C = CONFIG.anvil;
          if (k.st == "gone" || k.t < C.rise * 0.5) return;
          double R = C.body + pad, dx = o.x - k.x, dy = (o.y + foot - k.y) / C.squash, d = Hypot(dx, dy);
          if (d >= R) return;
          if (d < 1e-3) { o.x = k.x + R; return; }
          o.x = k.x + dx * R / d; o.y = k.y - foot + dy * R / d * C.squash;
        }
        static Anvil anvPlace(Game s, double n)
        {
          var C = CONFIG.anvil; var h = s.hero; Func<double, double> u = j => bogHash(s.bogSeed, 7200 + n, j); double way = h.moving ? Atan2(h.dirY, h.dirX) : u(1) * PI * 2;
          double x = 0, y = 0;
          for (int i = 0; i < 6; i++) {   // ahead of him first, wider and wider to the sides, till the spot is clear
            double a = way + (u(10 + i) - 0.5) * (1.4 + i * 0.9), d = C.dist[0] + u(20 + i) * (C.dist[1] - C.dist[0]);
            x = h.x + Cos(a) * d; y = h.y + CONFIG.bog.foot + Sin(a) * d;
            bool vent = false; foreach (var v in s.geysers) if (Hypot(v.x - x, v.y - y) < 34) { vent = true; break; }
            if (!vent && !(s.drake != null && s.drake.st == "egg" && Hypot(s.drake.x - x, s.drake.y - y) < 34)) break;
          }
          return new Anvil { n = n, x = x, y = y, t = 0, st = "up", stT = 0, hx = x, hy = y, bt = -C.come, @lock = false, at = 9, lx = x, ly = y, good = false, step = 0, left = 0, tx = x, ty = y, kills = 0, prize = null, seed = u(0) };
        }
        static void anvSystem(Game s, double dt)
        {
          var C = CONFIG.anvil; var h = s.hero;
          if (s.anv == null) {
            s.anvT = s.t + C.every;
            if (T(s.finale) && !s.endless) return;
            s.anv = anvPlace(s, ++s.anvN);
            s.events.Add("anvup");
          }
          var k = s.anv;
          k.t += dt; k.stT += dt; k.at += dt;
          if (k.prize != null && k.stT >= C.show) { s.pickups.Add(new Pickup { kind = k.prize, x = k.x, y = k.y + C.front - CONFIG.bog.foot, v = C.coin }); k.prize = null; }   // up out of the ash before the anvil
          if (k.st == "gone") { if (k.stT >= C.fade) s.anv = null; return; }
          if (k.st == "up" && k.t >= C.rise + C.hot) {   // the iron has gone cold
            k.st = "gone"; k.stT = 0; k.@lock = false; s.anvLost++;
            s.events.Add("anvcold");
            return;
          }
          bool thanks = k.st == "thanks"; double beat = thanks ? C.quick : C.beat;
          if (!k.@lock && k.at > (thanks ? C.lift * 0.3 : C.lift)) {   // its shadow runs after his feet; in thanks, to the thick of the crowd
            double q = 1 - Exp(-(thanks ? 14 : C.follow) * dt);
            k.hx += ((thanks ? k.tx : h.x) - k.hx) * q; k.hy += ((thanks ? k.ty : h.y + CONFIG.bog.foot) - k.hy) * q;
          }
          k.bt += dt;
          if (!k.@lock && k.bt >= beat - (thanks ? C.quick * 0.4 : C.warn)) {
            k.@lock = true;
            if (!thanks) s.events.Add(anvIn(k.x, k.y, k.hx, k.hy, C.near) ? "anvlock1" : "anvlock0");
          }
          if (k.bt < beat) return;
          k.bt = 0; k.@lock = false; k.at = 0;
          anvBlow(s, k);
        }
        static bool nailFree(Game s) => !(s.hero.dashT > 0) && s.swap == null && s.gild == null && !jstOn(s) && !uzdOn(s) && mortarFree(s);   // on his own two feet
        static bool nailStep(Game s, Hero h, double ix, double iy, bool dash, double dt)
        {   // in the ash up to his waist; true while it holds him
          var C = CONFIG.anvil.nail; var P = s.nail;
          if (h.fly != null || h.hp <= 0 || s.over || !nailFree(s)) { s.nail = null; return false; }
          P.t += dt; h.x = P.x; h.y = P.y; h.vx = h.vy = 0; h.slip = 0;
          if (P.t < (dash ? C.least : C.t)) return true;
          double l = Hypot(ix, iy); bool go = l > 0.1;   // out he pops
          s.nail = null; s.anvPops++;
          h.dashX = go ? ix / l : T(h.facing) ? h.facing : 1; h.dashY = go ? iy / l : 0; h.dashT = C.air; h.fly = new HeroFly { v = go ? C.len / C.air : 0, t0 = s.t, air = C.air };
          h.iframes = Max(h.iframes, C.air + C.safe); h.snareT = 0; h.pullT = 0;
          if (Abs(h.dashX) > 0.1) h.facing = h.dashX > 0 ? 1 : -1;
          var near = new List<Foe>(); forEnemiesNear(s, h.x, h.y, C.r + 14, e => { if (smanPrey(e) && e.blink == null && !e.boss) near.Add(e); });
          foreach (var e in near) {
            double dx = e.x - h.x, dy = e.y - h.y, d = Hypot(dx, dy); if (d == 0) d = 1; double m = e.elite ? 0.5 : 1; if (d >= C.r + e.r * 0.5) continue;
            e.kbx += dx / d * C.push * m; e.kby += dy / d * C.push * m; e.dazeT = Max(Or(e.dazeT, 0), C.daze * m);
          }
          addFx(s, new Fx { type = "anvhole", x = h.x, y = h.y + CONFIG.bog.foot, seed = bogHash(s.bogSeed, 7400, s.anvPops), t = 0, life = 4 });
          s.events.Add("anvpop");
          return true;
        }
        static void anvBlow(Game s, Anvil k)
        {   // down it comes
          var C = CONFIG.anvil; var h = s.hero; double foot = CONFIG.bog.foot, x = k.hx, y = k.hy; bool thanks = k.st == "thanks", good = !thanks && anvIn(k.x, k.y, x, y, C.near); var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          k.lx = x; k.ly = y; k.good = good; s.anvBlows++; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, good ? k.x : x, good ? k.y : y, (good ? C.ring : C.r) + 14, e => { if (smanPrey(e) && !T(e.blink)) L.Add(e); });
          double n = 0;
          foreach (var e in L) {
            if (e.dead) continue;
            double fy = e.y + e.r * 0.6, m = e.elite ? 0.5 : 1;
            if (anvIn(x, y, e.x, fy, C.r + e.r * 0.4)) {
              double dx = e.x - x, dy = fy - y, d = Or(Hypot(dx, dy), 1);
              n++; s.pureHit = true;
              damageEnemy(s, e, e.maxHp * (e.boss ? C.boss : e.elite ? C.elite : thanks ? C.last : C.foe), dx / d, dy / d, e.boss ? 0 : C.kb);
              if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze * m);
            }
            if (!good || e.dead || e.boss || !anvIn(k.x, k.y, e.x, fy, C.ring)) continue;
            double ex = e.x - k.x, ey = fy - k.y, ed = Or(Hypot(ex, ey), 1);   // the clang: the crowd reels back from the anvil
            e.kbx += ex / ed * C.push * m; e.kby += ey / ed * C.push * m; e.dazeT = Max(Or(e.dazeT, 0), C.stun * m);
          }
          s.dmgSrc = src; s.anvHits += n; s.anvBest = Max(s.anvBest, n); s.anvKills += s.kills - k0; k.kills += s.kills - k0;
          bool near(double cx, double cy, double R) => h.hp > 0 && !s.over && h.fly == null && anvIn(cx, cy, h.x, h.y + foot, R);
          if (!thanks && near(x, y, C.r + h.r * 0.4) && h.iframes <= 0) {
            s.anvHurt++;
            if (hurtHero(s, C.hurt, "anvil", x, y - 20) && h.hp > 0 && !s.over && s.nail == null && nailFree(s)) { s.nail = new Nail { t = 0, x = h.x, y = h.y }; s.anvNails++; h.iframes = Max(h.iframes, C.nail.t + 0.1); s.events.Add("anvnail"); }
          }
          else if (good && near(k.x, k.y, C.ring)) h.iframes = Max(h.iframes, C.safe);
          if (good && near(k.x, k.y, C.ring)) s.anvTmp = s.t + C.temper;
          addFx(s, new Fx { type = "anvhit", x = x, y = y, n = n, v = thanks ? 2 : good ? 1 : 0, ax = k.x, ay = k.y, seed = bogHash(s.bogSeed, 7300 + k.n, s.anvBlows), t = 0, life = good ? 0.8 : 0.5 });
          if (good) {
            k.step++; s.anvForged++;
            s.events.Add("anvclang" + JsNum.ToString(Min(3, k.step - 1)));
            if (k.step < C.need) return;
            k.st = "thanks"; k.stT = 0; k.left = C.thanks; k.prize = "chest"; s.anvDone++;
            s.events.Add("anvkey");
          } else {
            s.events.Add(thanks ? "anvthx" : n > 0 ? "anvhit1" : "anvhit0");
            if (!thanks) return;
            k.left--;
          }
          if (k.left > 0 && anvPick(s, k)) return;
          k.st = "gone"; k.stT = k.prize != null ? k.stT : 0;
          s.events.Add("anvgone");
        }
        static bool anvPick(Game s, Anvil k)
        {   // where the crowd is thickest, off the hero
          var C = CONFIG.anvil; var h = s.hero; double foot = CONFIG.bog.foot;
          double best = 0; Foe at = null;
          foreach (var e in s.enemies) {
            double fy = e.y + e.r * 0.6;
            if (!smanPrey(e) || T(e.blink) || Abs(e.x - h.x) > C.scan[0] || Abs(fy - h.y) > C.scan[1] || anvIn(h.x, h.y + foot, e.x, fy, C.clear)) continue;
            double n = 0;
            forEnemiesNear(s, e.x, fy, C.r, o => { if (smanPrey(o) && !T(o.blink) && anvIn(e.x, fy, o.x, o.y + o.r * 0.6, C.r)) n++; });
            if (n > best) { best = n; at = e; }
          }
          if (at == null) return false;
          k.tx = at.x; k.ty = at.y + at.r * 0.6;
          return true;
        }
    }
}
