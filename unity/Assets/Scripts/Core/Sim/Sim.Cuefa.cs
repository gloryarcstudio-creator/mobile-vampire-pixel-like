// core.js: испытание «Цу-е-фа» (C386): cufOn, cufSign, cufBeats, cufPlays, cufWeak, cufStrong, cufPace, cufBite, cufCall, cufSystem, cufBreak, cufIn, cufAim, cufFlick, cufOuch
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
        // Испытание «Цу-е-фа»: a sign is 0 stone, 1 scissors, 2 paper; a foe's is its id's (`cufSign`), so it keeps it. `s.cuf` {id, st, t s in that, k his sign, n points, need, a which way the hand flicks, hit: it has, x, y where he was then}; st: "call" his
        // fist swings, "play", "win" the hand flicks the crowd, "lose" it flicks him; s.cufK: his last sign, s.cufT: when the next round may begin; e.cufAt: s.t from which it can be broken again
        static bool cufOn(Game s) => chMod(s, "cuf", 0, Max) > 0;
        internal static int cufSign(Foe e) => (int)(e.id % 3);
        static bool cufBeats(double a, double b) => (b - a + 3) % 3 == 1;   // stone blunts scissors, scissors cut paper, paper wraps stone
        internal static bool cufPlays(Foe e) => !e.dead && !e.prop && !e.sleep && !T(e.illusion) && !T(e.under) && e.thrall == null && !e.calm && e.hurl == null && !e.net && !T(e.pile) && e.bub == null && e.lasso == null;
        internal static bool cufWeak(Game s, Foe e) => s.cuf != null && s.cuf.st == "play" && cufPlays(e) && cufBeats(s.cuf.k, cufSign(e));
        internal static bool cufStrong(Game s, Foe e) => s.cuf != null && s.cuf.st == "play" && cufPlays(e) && cufBeats(cufSign(e), s.cuf.k);
        static double cufPace(Game s, Foe e) { var C = CONFIG.cuf; return cufWeak(s, e) ? C.meek : !e.boss && cufStrong(s, e) ? C.rush : 1; }
        static void cufBite(Game s, Foe e)   // one that beats him has bitten
        {
          var M = s.cuf;
          s.cufBit++; if (M.n > 0) { M.n--; s.events.Add("cufminus"); }
          addFx(s, new Fx { type = "cufbite", x = s.hero.x, y = s.hero.y, k = cufSign(e), t = 0, life = 0.5 });
        }
        static void cufCall(Game s)   // a new round: the sign that the most round him can lose to, or any that enough of them can
        {
          var C = CONFIG.cuf; var h = s.hero; var n = new int[3]; var ok = new List<int>(); int all = 0, best = -1;
          foreach (var e in s.enemies) if (cufPlays(e) && !e.boss && Hypot(e.x - h.x, e.y - h.y) < C.near) { all++; n[(cufSign(e) + 2) % 3]++; }
          if (all < C.least) { s.cufT = s.t + C.again; return; }
          for (int k = 0; k < 3; k++) if (k != s.cufK) { if (n[k] >= C.few) ok.Add(k); if (best < 0 || n[k] > n[best]) best = k; }
          int own = ok.Count > 0 ? ok[(int)Floor(s.rng() * ok.Count)] : best;
          s.cuf = new CufRound { id = ++s.cufId, st = "call", t = 0, k = own, n = 0, need = 0, a = 0, hit = 0, x = 0, y = 0 }; s.cufK = own; s.cufN++;
          s.events.Add("cufone");
        }
        static void cufSystem(Game s, double dt)
        {
          var C = CONFIG.cuf; var h = s.hero; var M = s.cuf;
          if (M == null) { if (s.t >= s.cufT && cufOn(s) && h.hp > 0 && !s.over && !T(h.fly) && !slmSafe(s) && mortarFree(s) && s.swap == null) cufCall(s); return; }
          double was = M.t; M.t += dt;
          if (M.st == "call") {
            if (was < C.call / 3 && M.t >= C.call / 3) s.events.Add("cuftwo");
            if (was < C.call * 2 / 3 && M.t >= C.call * 2 / 3) s.events.Add("cufthree");
            if (M.t < C.call) return;
            int n = 0; foreach (var e in s.enemies) if (cufPlays(e) && cufBeats(M.k, cufSign(e)) && Hypot(e.x - h.x, e.y - h.y) < C.near) n++;
            M.st = "play"; M.t = 0; M.need = Max(C.few, Min(C.many, Ceil(n * C.part)));
            addFx(s, new Fx { type = "cufshow", x = h.x, y = h.y, k = M.k, t = 0, life = 0.6 });
            s.events.Add("cufshow" + (int)M.k);
            return;
          }
          if (M.st == "play") {
            if (!T(h.fly) && h.hp > 0) cufBreak(s, M);
            if (M.n >= M.need) { cufAim(s, M); return; }
            if (was < C.play - C.warn && M.t >= C.play - C.warn) s.events.Add("cufwarn");
            if (M.t >= C.play) { M.st = "lose"; M.t = 0; M.a = s.rng() < 0.5 ? 0 : PI; s.cufLost++; s.events.Add("cufcock"); }
            return;
          }
          if (!T(M.hit) && M.t >= C.aim) { M.hit = 1; M.x = h.x; M.y = h.y; if (M.st == "win") cufFlick(s, M); else cufOuch(s); }
          if (M.st == "lose" && T(M.hit) && M.t < C.aim + 0.25 && !T(h.fly) && !(h.dashT > 0)) { double v = C.push * (1 - (M.t - C.aim) / 0.25); h.x += Cos(M.a) * v * dt; h.y += Sin(M.a) * v * dt; }
          if (M.t >= C.aim + C.gone) { s.cuf = null; s.cufT = s.t + C.rest; }
        }
        static void cufBreak(Game s, CufRound M)   // he runs into those his sign beats
        {
          var C = CONFIG.cuf; var h = s.hero; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          foreach (var e in s.enemies) if (cufWeak(s, e) && !(e.cufAt > s.t) && Hypot(e.x - h.x, e.y - h.y) < e.r + h.r + C.touch) L.Add(e);
          s.dmgSrc = null;
          foreach (var e in L) {
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            e.cufAt = s.t + C.again2; M.n += e.boss ? C.bossFor : T(e.elite) ? C.eliteFor : 1; s.cufBroke++;
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            addFx(s, new Fx { type = "cufbreak", x = e.x, y = e.y, k = cufSign(e), r = e.r, n = Min(M.n, M.need), seed = e.id % 97, t = 0, life = 0.6 });
            s.events.Add("cufbreak" + (int)Max(0, Min(7, Floor(8 * M.n / M.need) - 1)));
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : T(e.elite) ? e.maxHp * C.own : Max(C.dmg * enemyHpMul(s), e.maxHp * C.hit), x / d, y / d, e.boss || T(e.elite) ? 0 : C.kb);
          }
          s.dmgSrc = src; s.cufKills += s.kills - k0;
        }
        static List<Foe> cufIn(Game s, double a)   // whom a flick that way would reach
        {
          var C = CONFIG.cuf; var h = s.hero; var L = new List<Foe>(); double ux = Cos(a), uy = Sin(a), c = Cos(C.cone);
          foreach (var e in s.enemies) if (cufPlays(e)) { double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y); if (d < C.reach + e.r && (d < 14 || x * ux + y * uy > d * c)) L.Add(e); }
          return L;
        }
        static void cufAim(Game s, CufRound M)   // the round is won: where are the most of them?
        {
          int best = -1;
          M.st = "win"; M.t = 0; s.cufWon++;
          for (int q = 0; q < 16; q++) { double a = q / 16.0 * PI * 2; int n = cufIn(s, a).Count; if (n > best) { best = n; M.a = a; } }
          s.events.Add("cufwin");
        }
        static void cufFlick(Game s, CufRound M)
        {
          var C = CONFIG.cuf; var h = s.hero; var L = cufIn(s, M.a); var src = s.dmgSrc; double k0 = s.kills;
          addFx(s, new Fx { type = "cufflick", x = h.x, y = h.y, a = M.a, r = C.reach, n = L.Count, seed = M.id % 97, t = 0, life = 0.6 });
          s.events.Add("cufflick");
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead) continue;
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            damageEnemy(s, e, e.boss ? e.maxHp * C.flickBoss : T(e.elite) ? e.maxHp * C.flickOwn : Max(C.flickDmg * enemyHpMul(s), e.maxHp * C.flick), x / d, y / d, e.boss || T(e.elite) ? 0 : C.flickKb);
          }
          s.dmgSrc = src; s.cufHits += L.Count; s.cufBest = Max(s.cufBest, L.Count); s.cufKills += s.kills - k0;
        }
        static void cufOuch(Game s)   // time over: on his own forehead
        {
          var C = CONFIG.cuf; var h = s.hero;
          addFx(s, new Fx { type = "cufouch", x = h.x, y = h.y, t = 0, life = 0.8 });
          s.events.Add("cufouch");
          if (!T(h.fly)) hurtHero(s, (C.hurt + C.perMin * s.t / 60) * (C.soft + (1 - C.soft) * (1 - s.cuf.n / s.cuf.need)), "cuf", h.x - Cos(s.cuf.a), h.y);
        }
    }
}
