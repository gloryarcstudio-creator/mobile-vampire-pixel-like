// core.js: событие «Вагонетки» (C396): trlPrey, trlAt, trlHold, trlPlace, trlFlip, trlRoll, trlSpill, trlSystem, trlLoose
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
        // Вагонетки (maps with `trolley`): a mine track comes up near the hero and parts in two; three trains go down it, and where the points send them is up to him. The fields of `s.trl`: see State.cs. Placed by a hash of the run's seed (no s.rng)
        static bool trlPrey(Foe e) => smanPrey(e) && !T(e.illusion) && e.lasso == null && e.hurl == null && !e.net && e.bub == null;
        internal static (double, double) trlAt(Trolley M, double f, double side)   // where on the ground is a spot `f` beyond the points on that branch
        {
          var C = CONFIG.trolley; double q = Max(0, Min(1, f / C.bend));
          return (M.x + side * C.wide * q * q * (3 - 2 * q), M.y + M.uy * f);
        }
        static void trlHold(Game s, double t) { organHold(s, t); s.organT = Max(s.organT, s.t + t + 3); }
        static Trolley trlPlace(Game s, CfgTrolley C, double n)
        {
          var h = s.hero; double u(double j) => bogHash(s.bogSeed, 9500 + n, j); double uy = u(1) < 0.5 ? 1 : -1, x = h.x, y = h.y + CONFIG.bog.foot - uy * C.up;
          if (s.organ != null || s.shaft != null || s.vein != null || s.cave != null || s.hdg != null || s.chmIn != null) return null;
          return new Trolley { n = n, x = x, y = y, uy = uy, side = u(2) < 0.5 ? -1 : 1, t = 0, st = "up", stT = 0, k = 0, head = -C.from, len = C.n, flip = -9, arm = true, now = 0, got = 0, his = false, tip = null, sum = 0, seed = u(0) };
        }
        static void trlFlip(Game s, Trolley M, bool by)
        {
          M.side = -M.side; M.flip = s.t; if (by) s.trlFlips++;
          s.events.Add(by ? "trlflip" : "trlspring");
        }
        static void trlRoll(Game s, Trolley M, double from, double to)   // the carts go on from `from` to `to`: who is in their way?
        {
          var C = CONFIG.trolley; var h = s.hero; double foot = CONFIG.bog.foot, k0 = s.kills; var src = s.dmgSrc; bool free = h.hp > 0 && h.fly == null && !s.over && mortarFree(s) && s.swap == null;
          s.dmgSrc = null;
          for (int i = 0; i < M.len; i++) {
            double f = to - i * C.gap; if (f < -C.from || f > C.to) continue;
            var (x, y) = trlAt(M, f, M.side); if (f >= 0 && f < to - from) s.events.Add("trlclack");
            if (free && !M.his && Hypot(h.x - x, h.y + foot - y) < C.body + h.r * 0.5) {
              M.his = true; double sd = h.x < x ? -1 : 1; h.x += sd * 11; s.trlOuch++;
              addFx(s, new Fx { type = "trlhit", x = h.x, y = h.y + foot, n = 9, t = 0, life = 0.45 }); hurtHero(s, C.hurt + C.perMin * s.t / 60, "trolley", x, y - foot); s.events.Add("trlouch");
            }
            foreach (var m in s.mounds) if (m.t < m.life - 0.3 && Hypot(m.x - x, m.y - y) < m.r + 4) { m.t = m.life - 0.3; s.trlSmash++; addFx(s, new Fx { type = "trlsmash", x = m.x, y = m.y, n = 3, t = 0, life = 0.6 }); s.events.Add("trlsmash"); }
            var L = new List<Foe>(); forEnemiesNear(s, x, y, C.body + 16, e => { if (trlPrey(e) && !(e.trlAt > s.t) && Hypot(e.x - x, e.y + e.r * 0.6 - y) < C.body + e.r) L.Add(e); });
            foreach (var e in L) {
              double sd = e.x == x ? (e.id % 2 != 0 ? 1 : -1) : e.x < x ? -1 : 1; bool big = e.boss || T(e.elite);
              e.trlAt = s.t + C.again2; if (!big) e.dazeT = Max(Or(e.dazeT, 0), C.daze); M.now++; M.got++; s.trlHits++;
              addFx(s, new Fx { type = "trlhit", x = e.x, y = e.y + e.r * 0.6, n = e.id % 8, t = 0, life = 0.45 });
              damageEnemy(s, e, e.boss ? e.maxHp * C.boss : T(e.elite) ? e.maxHp * C.own : Max(C.dmg * enemyHpMul(s), e.maxHp * C.hit), sd * 0.93, M.uy * 0.37, big ? 0 : C.kb);
              s.events.Add("trlhit" + (int)Min(3, Floor((M.now - 1) / 3)));
            }
          }
          s.dmgSrc = src; s.trlKills += s.kills - k0;
        }
        static void trlSpill(Game s, Trolley M)   // the ore of the loose cart
        {
          var C = CONFIG.trolley; var (x, y) = trlAt(M, M.tip.f, M.side); double u(double j) => bogHash(s.bogSeed, 9600 + M.n, j); double n = Min(C.most, C.gems + Floor(M.got / C.per)), v = Max(1, Round(CONFIG.xpForLevel(s.level) * C.xp)), g = Min(C.goldMost, Floor(M.got * C.gold));
          for (int i = 0; i < n; i++) { double a = i * 2.4 + u(1), d = 7 + Sqrt(i + 0.5) * 5; dropGem(s, x - M.side * 12 + Cos(a) * d, y - CONFIG.bog.foot + Sin(a) * d * 0.7, v); }
          if (T(g)) s.pickups.Add(new Pickup { kind = "coin", x = x - M.side * 14, y = y - CONFIG.bog.foot + 4, v = g }); else s.trlEmpty++;
          M.sum = n; s.trlGems += n; s.trlGold += g;
          addFx(s, new Fx { type = "trlspill", x = x - M.side * 8, y = y, n = n, a = -M.side, t = 0, life = 0.7 }); s.events.Add("trlspill");
        }
        static void trlSystem(Game s, double dt)
        {
          var C = CONFIG.trolley; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.trl == null) {
            if (s.t < s.trlT) return;
            s.trlT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var P = trlPlace(s, C, s.trlN + 1);
            if (P == null) { s.trlT = s.t + C.again; return; }
            s.trl = P; s.trlN++;
            s.events.Add("trlup");
          }
          var M = s.trl;
          M.t += dt; M.stT += dt;
          if (M.st == "gone") { if (M.stT >= C.gone) s.trl = null; return; }
          trlHold(s, 0.5);
          if (M.st == "up") { if (M.stT >= C.rise) { M.st = "calm"; M.stT = 0; } return; }
          double d = Hypot(h.x - M.x - C.lever, h.y + foot - M.y); bool last = M.k == C.trains - 1;   // the lever
          if (d > C.away) M.arm = true;
          if (M.arm && d < C.reach && h.hp > 0 && h.fly == null && (M.st == "calm" || M.st == "warn" || M.st == "go" && M.head < -4)) { M.arm = false; trlFlip(s, M, true); }
          if (M.st == "calm") { if (M.stT >= C.calm) { M.st = "warn"; M.stT = 0; s.events.Add("trlwarn"); } return; }
          if (M.st == "warn") { if (M.stT >= C.warn) { M.st = "go"; M.stT = 0; M.head = -C.from; M.len = C.n + M.k; M.now = 0; M.his = false; s.trlTrains++; s.events.Add("trlgo"); } return; }
          if (M.st == "go") {
            double was = M.head; M.head += C.speed * dt;
            if (last && M.tip == null && M.head - (M.len - 1) * C.gap >= C.stop - 60) { M.len--; M.tip = new TrolleyTip { f = M.head - M.len * C.gap, v = C.speed, q = 0 }; }   // the last cart comes loose
            trlRoll(s, M, was, M.head);
            if (M.tip != null) trlLoose(s, M, dt);
            if (M.head - (M.len - 1) * C.gap < C.to) return;
            s.trlBest = Max(s.trlBest, M.now); M.k++; M.stT = 0;
            if (M.k >= C.trains) { M.st = "tip"; return; }
            M.st = "calm"; trlFlip(s, M, false);
            return;
          }
          trlLoose(s, M, dt);   // 'tip'
          if (M.tip.q >= 1 && M.stT >= C.tip + 1.4) { M.st = "gone"; M.stT = 0; s.events.Add("trloff"); }
        }
        static void trlLoose(Game s, Trolley M, double dt)   // it brakes, with sparks, and goes over
        {
          var C = CONFIG.trolley; var t = M.tip;
          if (t.f < C.stop) {
            double was = t.f; t.v = Max(30, C.speed * Sqrt(Max(0, (C.stop - t.f) / 60))); t.f = Min(C.stop, t.f + t.v * dt);
            double len = M.len, side = M.side; M.len = 1; trlRoll(s, M, was, t.f); M.len = len; M.side = side;
            if (t.f >= C.stop) s.events.Add("trlcreak");
            return;
          }
          if (t.q < 1) { t.q = Min(1, t.q + dt / C.tip); if (t.q >= 1) trlSpill(s, M); }
        }
    }
}
