// core.js: Уздечка (C393): uzdOn, uzdLv, uzdMount, uzdBusy, uzdPace, uzdPick, uzdWay, uzdSystem, uzdStep, uzdTread, uzdKick, uzdHurt, uzdDrop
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
        // Уздечка: s.uzd, the ride on (UzdRide in State.cs); s.uzdT: s till the next one; s.uzdWho: the kinds ridden so far. The mount is held in `e.lasso`, ph 'uzd' {t, m the ride's id}. A foe has e.uzdAt: from when it can be trodden down again
        internal static bool uzdOn(Game s) => s.uzd != null && s.uzd.st == "ride";
        static double uzdLv(Game s) => Max(1, s.stats.uzda) - 1;
        internal static Foe uzdMount(Game s) => s.enemies.Find(e => !e.dead && e.lasso != null && e.lasso.ph == "uzd" && e.lasso.m == s.uzd.id);
        static bool uzdBusy(Game s) => crkBusy(s) || jstOn(s) || s.gild != null || s.kol != null && s.kol.R != null || s.crk != null && T(s.crk.on);
        static double uzdPace(Game s) { var K = CONFIG.hero.uzda; var P = s.uzd; return (K.v + K.vMore * P.gal) * P.q; }
        static Foe uzdPick(Game s, CfgHeroUzda K) {   // of the plain ones near, if there are enough: one of a kind he has not ridden, the strongest
          var h = s.hero; int n = 0; Foe best = null; bool bn = false;
          forEnemiesNear(s, h.x, h.y, K.reach + 20, e => {
            if (Hypot(e.x - h.x, e.y - h.y) >= K.reach || !goatFair(e)) return;
            n++; if (!lassoable(e, 99) || Abs(e.x - h.x) > s.view.w / 2 - 8 || Abs(e.y - h.y) > s.view.h / 2 - 8) return;
            bool fresh = !s.uzdWho.Contains(e.type);
            if (best == null || fresh && !bn || fresh == bn && (e.maxHp > best.maxHp || e.maxHp == best.maxHp && e.id < best.id)) { best = e; bn = fresh; }
          });
          return n >= K.need ? best : null;
        }
        static (double x, double y) uzdWay(Game s, double ix, double iy, double dt) {   // where it goes: after the stick, but not at once
          var K = CONFIG.hero.uzda; var P = s.uzd; double l = Hypot(ix, iy), v = K.slow;
          if (l > 0.2) {
            double to = Atan2(iy, ix), q = Atan2(Sin(to - P.a), Cos(to - P.a)), m = K.turn * dt;
            if (Abs(q) > K.rear && s.t - P.kick >= K.kickEvery) { uzdKick(s, K, P); P.a = to; P.gal = 0; }
            else { P.a += Max(-m, Min(m, q)); P.gal = Abs(q) < 0.5 ? Min(1, P.gal + dt / K.rise) : Max(0, P.gal - dt * 2); }
            v = Min(1, l);
          } else P.gal = Max(0, P.gal - dt * 2);
          if (s.t - P.kick < K.stand) v *= 0.15;   // on its forelegs yet
          return (Cos(P.a) * v, Sin(P.a) * v);
        }
        static void uzdSystem(Game s, double dt) {
          var K = CONFIG.hero.uzda; var h = s.hero; var P = s.uzd; double lv = uzdLv(s);
          if (s.uzdT > 0 && (s.uzdT -= dt) <= 0) { s.uzdT = 0; s.events.Add("uzdready"); }
          if (P == null) {
            if (s.uzdT > 0 || !(s.stats.uzda > 0) || h.dashT > 0 || h.snareT > 0 || uzdBusy(s)) return;
            var o = uzdPick(s, K); if (o == null) return;
            var d = ENEMIES[o.type];
            s.uzd = new UzdRide { id = ++s.uzdN, st = "throw", t = 0, x0 = h.x, y0 = h.y - 6, a = Atan2(h.y - o.y, h.x - o.x), gal = 0, way = 0, q = Max(K.least, Min(K.most, d.speed / K.quick)), w = 1 + K.heft * Max(0, Min(4, o.r - 5)), big = o.r >= K.big2 ? 2 : o.r > 5 ? 1 : 0, hp = K.lives + (o.r >= K.big2 ? 1 : 0), n = 0, kick = -9, ka = 0, hit = -9 };
            o.lasso = new Lasso { ph = "uzd", t = 0, m = s.uzdN }; o.under = true; o.kbx = o.kby = 0; o.slowT = 0; o.state = null;
            s.uzdT = K.every + K.everyPer * lv; s.events.Add("uzdthrow"); return;
          }
          var e = uzdMount(s); if (e == null) { s.uzd = null; return; }
          P.t += dt;
          if (P.st == "throw") { if (P.t >= K.air) { P.st = "come"; P.t = 0; P.x0 = e.x; P.y0 = e.y; s.events.Add("uzdcatch"); } return; }
          if (P.st == "come") {
            double k = Min(1, P.t / K.hop); e.x = P.x0 + (h.x - P.x0) * k; e.y = P.y0 + (h.y - P.y0) * k; if (k < 1) return;
            if (uzdBusy(s)) { uzdDrop(s, K, P, e, false); return; }
            P.st = "ride"; P.t = 0; P.a = h.moving ? Atan2(h.dirY, h.dirX) : h.facing < 0 ? PI : 0; P.hit = s.t; if (!s.uzdWho.Contains(e.type)) s.uzdWho.Add(e.type);
            addFx(s, new Fx { type = "uzdup", x = h.x, y = h.y, t = 0, life = 0.45 }); s.events.Add("uzdon" + P.big); return;
          }
          if (P.st == "run") {   // alone, straight ahead
            e.x += Cos(P.a) * K.runV * dt; e.y += Sin(P.a) * K.runV * dt; uzdStep(s, K, P, K.runV * dt);
            uzdTread(s, K, P, e, K.runK, lv); if (P.t >= K.run) uzdDrop(s, K, P, e, true); return;
          }
          double w = Hypot(h.x - e.x, h.y - e.y); e.x = h.x; e.y = h.y; if (w < 12) uzdStep(s, K, P, w);
          uzdTread(s, K, P, e, 1, lv);
          if (P.hp <= 0) { s.uzdFell++; h.iframes = Max(h.iframes, K.safe); uzdDrop(s, K, P, e, true); return; }
          if (P.t >= K.time + K.timePer * lv || h.dashT > 0 || uzdBusy(s)) {   // off he jumps
            if (h.dashT > 0) s.uzdJump++;
            P.st = "run"; P.t = 0; P.gal = 1; h.iframes = Max(h.iframes, K.safe); addFx(s, new Fx { type = "uzdoff", x = h.x, y = h.y, a = P.a, t = 0, life = 0.5 }); s.events.Add("uzdoff");
          }
        }
        static void uzdStep(Game s, CfgHeroUzda K, UzdRide P, double w) { P.way += w; if (P.way >= 22 + 10 * P.gal) { P.way = 0; s.events.Add("uzdclop" + (P.big > 1 ? 1 : 0)); } }
        static void uzdTread(Game s, CfgHeroUzda K, UzdRide P, Foe o, double k, double lv) {   // those before its breast
          double c = Cos(P.a), q = Sin(P.a), x = o.x + c * 7, y = o.y + q * 7, R = K.body + o.r, k0 = s.kills, D = (K.dmg + K.dmgPer * lv) * (1 + K.up * s.t / 60) * (1 + K.gal * P.gal) * P.w * k; var L = new List<Foe>(); var src = s.dmgSrc;
          forEnemiesNear(s, x, y, R + 34, e => { if (e != o && goatFair(e) && e.lasso == null && !(e.uzdAt > s.t) && Hypot(e.x - x, e.y - y) < R + e.r * 0.8) L.Add(e); });
          s.dmgSrc = null; double n = 0;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double a = e.x - o.x, b = e.y - o.y, side = b * c - a * q >= 0 ? 1 : -1;
            n++; P.n++; s.uzdTrod++; e.uzdAt = s.t + K.again; if (!e.boss && !e.elite) e.luchT = Max(Or(e.luchT, 0), K.daze);
            addFx(s, new Fx { type = "uzdtrod", x = e.x, y = e.y, n = e.boss ? 2 : e.elite ? 1 : 0, seed = e.id % 97, t = 0, life = 0.4 });
            damageEnemy(s, e, D * (e.boss ? K.boss : e.elite ? K.big : 1), c * 0.55 - q * side * 0.83, q * 0.55 + c * side * 0.83, K.kb);
          }
          s.dmgSrc = src; s.uzdKills += s.kills - k0; if (T(n)) s.events.Add("uzdtrod" + Min(5, P.n - 1));
        }
        static void uzdKick(Game s, CfgHeroUzda K, UzdRide P) {   // it rears round and strikes out behind, where it was going
          var h = s.hero; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, D = (K.kick + K.kickPer * uzdLv(s)) * (1 + K.up * s.t / 60) * (1 + K.gal * P.gal) * P.w;
          bool at(double x, double y) { double g = Atan2(y - h.y, x - h.x) - P.a; return Abs(Atan2(Sin(g), Cos(g))) < K.kickA; }
          forEnemiesNear(s, h.x, h.y, K.kickR + 34, e => { double d = Hypot(e.x - h.x, e.y - h.y); if (goatFair(e) && e.lasso == null && d < K.kickR + e.r && (d < 8 || at(e.x, e.y))) L.Add(e); });
          s.dmgSrc = null; double n = 0;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double a = e.x - h.x, b = e.y - h.y, d = Or(Hypot(a, b), 1);
            n++; s.uzdHits++; e.uzdAt = s.t + K.again; if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 1 : 1.6));
            damageEnemy(s, e, D * (e.boss ? K.kickBoss : e.elite ? K.big : 1), a / d, b / d, K.kickKb);
          }
          s.dmgSrc = src; s.uzdKills += s.kills - k0; s.uzdKicks++; P.n += n; P.kick = s.t; P.ka = P.a;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < K.kickR && at(z.x, z.y)) { z.dead = true; s.uzdShots++; addFx(s, new Fx { type = "crkshot", x = z.x, y = z.y, tx = z.x - h.x, ty = z.y - h.y, t = 0, life = 0.45 }); }
          addFx(s, new Fx { type = "uzdkick", x = h.x, y = h.y, a = P.a, r = K.kickR, n = n, t = 0, life = 0.45 }); s.events.Add(T(n) ? "uzdkick" : "uzdrear");
        }
        static void uzdHurt(Game s) {   // the mount takes the wound
          var P = s.uzd; var h = s.hero; if (s.t - P.hit < CONFIG.hero.uzda.guard) return;
          P.hp--; P.hit = s.t; s.uzdTook++;
          addFx(s, new Fx { type = "uzdhit", x = h.x, y = h.y, n = P.hp, t = 0, life = 0.6 }); s.events.Add("uzdhit");
        }
        static void uzdDrop(Game s, CfgHeroUzda K, UzdRide P, Foe e, bool dead) {   // it has done its part
          e.lasso = null; e.under = false; s.uzdBest = Max(s.uzdBest, P.n); s.uzd = null;
          if (dead) { addFx(s, new Fx { type = "uzdfall", x = e.x, y = e.y, a = P.a, n = P.n, t = 0, life = 0.6 }); s.events.Add("uzdfall"); var src = s.dmgSrc; s.dmgSrc = null; damageEnemy(s, e, e.hp * 2 + 5, Cos(P.a), Sin(P.a), 60); s.dmgSrc = src; }
        }
    }
}
