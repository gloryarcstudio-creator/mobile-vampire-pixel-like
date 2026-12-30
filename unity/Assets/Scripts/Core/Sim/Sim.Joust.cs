// core.js: событие «Призрачный турнир» (C387): jstPrey, jstOn, jstPost, jstSolid, jstPush, jstPlace, jstTread, jstRing, jstMeet, jstWin, jstEnd, jstSystem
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
        // Призрачный турнир (maps with `joust`): a painted barrier lies along x; a ghost horse waits at his end of it, on the near side, a ghost knight at the other end on the far side. In the saddle he rides at the knight, and as they
        // pass, the blow is his who gallops. The fields of `s.jst`: see State.cs. Placed by a hash of the run's seed (no s.rng)
        static bool jstPrey(Foe e) => smanPrey(e) && !T(e.illusion) && e.lasso == null && e.hurl == null && !e.net && e.bub == null;
        public static bool jstOn(Game s) => s.jst != null && s.jst.on;
        internal static (double, double) jstPost(Joust M) => (M.x + M.side * CONFIG.joust.half, M.y + CONFIG.joust.lane);   // where his horse waits
        static bool jstSolid(Joust M) => M.st != "win" && M.st != "gone" && M.t > CONFIG.joust.rise * 0.5;
        static void jstPush(Game s, Body o, double foot, double pad)   // the barrier: round it, not over it
        {
          var M = s.jst; var C = CONFIG.joust; if (!jstSolid(M)) return;
          double dx = o.x - M.x, dy = o.y + foot - M.y, R = 3 + pad, nx = Max(-C.half, Min(C.half, dx)), ax = dx - nx, d = Hypot(ax, dy);
          if (d >= R) return;
          if (ax == 0) { o.y = M.y - foot + (dy < 0 ? -R : R); return; }
          o.x = M.x + nx + ax * R / d; o.y = M.y - foot + dy * R / d;
        }
        static Joust jstPlace(Game s, CfgJoust C, double n)
        {
          var h = s.hero; double foot = CONFIG.bog.foot; Func<double, double> u = j => bogHash(s.bogSeed, 9300 + n, j); double way = h.moving ? Atan2(h.dirY, h.dirX) : u(1) * PI * 2;
          if (s.hdg != null || s.chmIn != null) return null;
          for (int i = 0; i < 9; i++) {   // ahead of him first, wider and wider to the sides, till nothing solid stands in the way
            double a = way + (u(10 + i) - 0.5) * (0.8 + i * 0.7), d = C.dist[0] + u(20 + i) * (C.dist[1] - C.dist[0]), hx = h.x + Cos(a) * d, hy = h.y + foot + Sin(a) * d, side = Abs(Cos(a)) > 0.3 ? (Cos(a) > 0 ? -1 : 1) : u(30 + i) < 0.5 ? -1 : 1, x = hx - side * C.half, y = hy - C.lane;
            bool near(double ox, double oy) => Abs(ox - x) < C.half + 66 && Abs(oy - y) < 62;
            bool ok = !(s.gate != null && near(s.gate.x, s.gate.y) || s.mill != null && near(s.mill.x, s.mill.y) || s.pend != null && near(s.pend.x, s.pend.y) || s.hut != null && near(s.hut.x, s.hut.y) || s.altar != null && near(s.altar.x, s.altar.y));
            foreach (var m in s.mounds) if (Abs(m.x - x) < C.half + 20 && Abs(m.y - y) < 34) ok = false;
            if (ok) return new Joust { n = n, x = x, y = y, t = 0, st = "up", stT = 0, side = side, on = false, kx = x - side * C.half, kd = side, kv = 0, met = false, v = 0, px = h.x, won = 0, lost = 0, hop = -9, last = 0, till = 1e9, clop = 0, hx = x + side * C.half, hy = y + C.lane, hd = -side, seed = u(0) };
          }
          return null;
        }
        static void jstTread(Game s, Joust M, double x, double y, double ux, double uy, double part, bool own)   // whoever is under the hooves
        {
          var C = CONFIG.joust; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          forEnemiesNear(s, x, y, C.body + 14, e => { if (jstPrey(e) && !(e.jstAt > s.t) && Hypot(e.x - x, e.y + e.r * 0.6 - y) < C.body + e.r) L.Add(e); });
          if (L.Count == 0) return;
          s.dmgSrc = null;
          foreach (var e in L) {
            double sd = (e.x - x) * -uy + (e.y + e.r * 0.6 - y) * ux < 0 ? -1 : 1; bool big = e.boss || T(e.elite);
            e.jstAt = s.t + C.again2; if (!big) e.dazeT = Max(Or(e.dazeT, 0), 0.4); if (own) s.jstTrod++;
            addFx(s, new Fx { type = "jsttrod", x = e.x, y = e.y + e.r * 0.6, n = e.id % 8, t = 0, life = 0.45 });
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : T(e.elite) ? e.maxHp * C.own : Max(C.dmg * enemyHpMul(s), e.maxHp * part), ux * 0.5 - uy * sd * 0.85, uy * 0.5 + ux * sd * 0.85, big ? 0 : C.kb);
          }
          s.dmgSrc = src; s.jstKills += s.kills - k0;
          s.events.Add("jsttrod");
        }
        static void jstRing(Game s, Joust M, double x, double y)   // lance on shield: it throws the crowd round them
        {
          var C = CONFIG.joust; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          forEnemiesNear(s, x, y, C.ring + 14, e => { if (jstPrey(e) && Hypot(e.x - x, e.y - y) < C.ring + e.r) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) { double dx = e.x - x, dy = e.y - y, d = Or(Hypot(dx, dy), 1); bool big = e.boss || T(e.elite); if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze); damageEnemy(s, e, e.boss ? e.maxHp * C.clashBoss : T(e.elite) ? e.maxHp * C.clashOwn : Max(C.dmg * enemyHpMul(s), e.maxHp * C.clash), dx / d, dy / d, big ? 0 : C.clashKb); }
          s.dmgSrc = src; s.jstRing += L.Count; s.jstKills += s.kills - k0;
        }
        static void jstMeet(Game s, Joust M)   // they pass: whose is the blow?
        {
          var C = CONFIG.joust; var h = s.hero; double gy = h.y + CONFIG.bog.foot - M.y; bool near = gy > 0 && gy < C.wide && Abs(h.x - M.x) < C.half + 26; double x = (h.x + M.kx) / 2;
          M.met = true; M.hop = s.t; s.jstPass++;
          if (near && -M.v * M.kd >= C.need) {
            M.won++; M.last = 1; s.jstHits++;
            addFx(s, new Fx { type = "jstclash", x = x, y = M.y - 14, a = M.kd, n = M.won, r = C.ring, seed = M.seed + M.won, t = 0, life = 0.8 });
            s.events.Add("jsthit" + (int)(M.won - 1)); jstRing(s, M, x, M.y);
            if (M.won >= C.score) jstWin(s, M);
            return;
          }
          M.lost++; M.last = near ? -1 : 0;
          if (near) { s.jstOuts++; s.events.Add("jstouch"); addFx(s, new Fx { type = "jstsmite", x = h.x, y = h.y - 8, a = M.kd, n = 0, r = 20, seed = M.seed, t = 0, life = 0.6 }); hurtHero(s, C.hurt + C.perMin * s.t / 60, "joust", M.kx, h.y); }
          else { s.jstMiss++; s.events.Add("jstmiss"); }
        }
        static void jstWin(Game s, Joust M)   // out of the saddle with him
        {
          var C = CONFIG.joust; double foot = CONFIG.bog.foot;
          M.st = "win"; M.stT = 0; M.till = s.t + (T(M.lost) ? C.keep : C.clean); s.jstWon++; if (!T(M.lost)) s.jstClean++;
          s.pickups.Add(new Pickup { kind = "coin", x = M.kx, y = M.y - 6 - foot, v = C.coin });
          s.events.Add("jstwin");
        }
        static void jstEnd(Game s, Joust M, string ev) { M.on = false; M.st = "gone"; M.stT = 0; s.events.Add(ev); }
        static void jstSystem(Game s, double dt)
        {
          var C = CONFIG.joust; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.jst == null) {
            if (s.t < s.jstT) return;
            s.jstT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var P = jstPlace(s, C, s.jstN + 1);
            if (P == null) { s.jstT = s.t + C.again; return; }
            s.jst = P; s.jstN++;
            s.events.Add("jstup");
          }
          var M = s.jst; bool free = h.hp > 0 && !s.over && h.fly == null && mortarFree(s) && s.swap == null;
          M.t += dt; M.stT += dt;
          M.v += ((h.x - M.px) / dt - M.v) * Min(1, dt * 9); M.px = h.x;
          if (M.on && !free) { jstEnd(s, M, "jstoff"); return; }
          if (M.on) { if (!h.moving && (M.st == "set" || M.st == "turn" && (h.x - M.x) * M.kd > C.half * 0.6)) h.facing = -M.kd; M.hx = h.x; M.hy = h.y + foot; M.hd = h.facing < 0 ? -1 : 1; }   // at rest he turns to the knight
          if (M.on && (h.moving || h.dashT > 0)) {
            double v = CONFIG.hero.speed * C.pace; M.clop -= v * dt; if (M.clop <= 0) { M.clop += 26; s.events.Add("jstclop"); }
            jstTread(s, M, h.x, h.y + foot, h.dirX, h.dirY, M.st == "win" ? C.tread : C.hit, true);
          }
          if (M.st == "up") { if (M.stT >= C.rise) { M.st = "call"; M.stT = 0; M.till = s.t + C.wait; } return; }
          if (M.st == "call") {
            var (x, y) = jstPost(M);
            if (free && Hypot(h.x - x, h.y + foot - y) < C.mount) { M.on = true; M.st = "set"; M.stT = 0; M.v = 0; M.till = 1e9; M.clop = 0; s.jstRode++; s.events.Add("jstmount"); } else if (s.t >= M.till) jstEnd(s, M, "jstgone");
            return;
          }
          if (M.st == "set") { if (M.stT >= C.set) { M.st = "run"; M.stT = 0; M.kv = 0; M.met = false; s.events.Add("jstrun"); } return; }
          if (M.st == "run") {
            double top = C.foe * (1 + C.faster * (M.met ? M.won + M.lost - 1 : M.won + M.lost)); M.kv = Min(top, M.kv + top * dt / C.spur); M.kx += M.kd * M.kv * dt;
            double end = M.x + M.kd * C.half; bool there = (M.kx - end) * M.kd >= 0;
            jstTread(s, M, M.kx, M.y - C.lane, M.kd, 0, C.trample, false);
            if (!M.met && ((M.kx - h.x) * M.kd >= -3 || there)) { jstMeet(s, M); if (M.st != "run") return; }
            if (!there) return;
            M.kx = end;
            if (M.lost >= C.score) { s.jstLost++; jstEnd(s, M, "jstlose"); return; }
            M.kd = -M.kd; M.st = "turn"; M.stT = 0;
            return;
          }
          if (M.st == "turn") {   // he waits for the hero to be at the other end
            if (M.stT >= C.turn && ((h.x - M.x) * M.kd >= C.half * 0.6 || M.stT >= C.late)) { M.st = "set"; M.stT = 0; s.events.Add("jstset"); }
            return;
          }
          if (M.st == "win") { if (s.t >= M.till) jstEnd(s, M, "jstoff"); return; }
          if (M.stT >= C.gone) s.jst = null;
        }
    }
}
