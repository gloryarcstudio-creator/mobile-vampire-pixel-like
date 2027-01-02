// core.js: Платок для жмурок (C384): zhmLv, zhmIt, zhmPick, zhmHeal, zhmSystem, zhmRing, zhmWalk, zhmCatch, zhmEnd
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
        // Платок для жмурок: s.zhm, the game on (ZhmGame in State.cs); s.zhmT: s till the next one. He who is «it» is held in `e.lasso`, ph 'zhm' {t, m the game's id}. A foe has e.zhmC: the game it was
        // caught in, e.zhmAt: when, e.zhmH: till when it holds its breath, e.zhmR: till when it is running there
        static double zhmLv(Game s) => Max(1, s.stats.zhmur) - 1;
        internal static Foe zhmIt(Game s) => s.enemies.Find(e => !e.dead && e.lasso != null && e.lasso.ph == "zhm" && e.lasso.m == s.zhm.id);
        static Foe zhmPick(Game s, CfgHeroZhmur K) {   // the strongest plain one of those near, if there are enough of them
          var h = s.hero; int n = 0; Foe best = null;
          forEnemiesNear(s, h.x, h.y, K.reach + 20, e => {
            double d = Hypot(e.x - h.x, e.y - h.y); if (d >= K.reach || !goatFair(e)) return;
            n++;
            if (d < K.from || !lassoable(e, 99) || Abs(e.x - h.x) > s.view.w / 2 - 8 || Abs(e.y - h.y) > s.view.h / 2 - 8) return;
            if (best == null || e.maxHp > best.maxHp || e.maxHp == best.maxHp && e.id < best.id) best = e;
          });
          return n >= K.need ? best : null;
        }
        static double zhmHeal(Game s, double n) { var h = s.hero; double v = h.hp > 0 ? Min(h.maxHp - h.hp, n) : 0; if (v > 0) { h.hp += v; s.zhmMend += v; } return v; }
        static void zhmSystem(Game s, double dt) {
          var K = CONFIG.hero.zhmur; var h = s.hero; var P = s.zhm; double lv = zhmLv(s);
          if (s.zhmT > 0 && (s.zhmT -= dt) <= 0) { s.zhmT = 0; s.events.Add("zhmready"); }
          if (P == null) {
            if (s.zhmT > 0 || h.hp <= 0 || s.over || T(h.fly) || !(s.stats.zhmur > 0)) return;
            var o = zhmPick(s, K); if (o == null) return;
            s.zhm = new ZhmGame { id = ++s.zhmN, st = "fly", t = 0, x0 = h.x, y0 = h.y - 6, a = Atan2(h.y - o.y, h.x - o.x), v = 0, cx = h.x, cy = h.y, ct = 0, n = 0, hug = 0, back = 0 };
            o.lasso = new Lasso { ph = "zhm", t = 0, m = s.zhmN }; o.under = true; o.kbx = o.kby = 0; o.slowT = 0; o.state = null;
            s.zhmT = K.every + K.everyPer * lv; s.events.Add("zhmthrow"); return;
          }
          var e = zhmIt(s); if (e == null) { s.zhm = null; return; }
          P.t += dt;
          if (P.st == "fly") { if (P.t >= K.air) { P.st = "spin"; P.t = 0; s.events.Add("zhmspin"); } return; }
          zhmRing(s, K, P, e, lv, dt);
          if (P.st == "spin") { if (P.t >= K.spin) { P.st = "go"; P.t = 0; } return; }
          if ((P.ct -= dt) <= 0 && !T(h.fly)) { P.ct = K.clap; P.cx = h.x; P.cy = h.y; addFx(s, new Fx { type = "zhmclap", x = h.x, y = h.y, x1 = e.x, y1 = e.y, t = 0, life = 0.55 }); s.events.Add("zhmclap"); }
          zhmWalk(s, K, P, e, dt);
          zhmCatch(s, K, P, e, lv);
          double d = Hypot(e.x - h.x, e.y - h.y); bool got = P.t >= K.fair && !T(h.fly) && !(h.dashT > 0) && d < e.r + h.r + 3;
          if (got) { s.zhmGot++; addFx(s, new Fx { type = "zhmgot", x = h.x, y = h.y, t = 0, life = 0.6 }); }
          if (got || P.t >= K.time + K.timePer * lv || h.hp <= 0 || d > K.far) zhmEnd(s, K, P, e, got);
        }
        static void zhmRing(Game s, CfgHeroZhmur K, ZhmGame P, Foe o, double lv, double dt) {   // they come to tease him, just out of his reach, and hold their breath
          double r = K.call + K.callPer * lv, arm = o.r + K.arm + K.armPer * lv + K.ring;
          forEnemiesNear(s, o.x, o.y, r + 20, e => {
            if (e == o || e.elite || e.boss || e.zhmC == P.id || !goatFair(e)) return;
            double x = o.x - e.x, y = o.y - e.y, d = Or(Hypot(x, y), 1); if (d >= r) return;
            e.luchT = Max(Or(e.luchT, 0), 0.1); e.zhmH = s.t + 0.12;
            if (ENEMIES[e.type].ranged != null) { if (e.state == "cast") e.state = null; e.actCd = Max(e.actCd, 0.5); }
            double m = Min(d - arm - e.r - e.id % 3 * K.row, K.run * dt); if (m > 0 && !T(e.state) && !(e.trapT > 0)) { e.x += x / d * m; e.y += y / d * m; e.zhmR = s.t + 0.12; }
          });
        }
        static void zhmWalk(Game s, CfgHeroZhmur K, ZhmGame P, Foe e, double dt) {   // to where he last heard a clap
          double x = P.cx - e.x, y = P.cy - e.y, d = Hypot(x, y);
          if (P.hug > 0) P.hug -= dt;
          if (P.back > 0) { P.back -= dt; P.v = -K.v * 0.9; }
          else if (d < 4) P.v = 0;   // he stands and listens
          else {
            double to = Atan2(y, x) + Sin(P.t * 5) * 0.3, q = Atan2(Sin(to - P.a), Cos(to - P.a)), m = K.turn * dt;
            P.a += Max(-m, Min(m, q)); P.v = Min(K.v, Max(0, P.v) + K.v * 4 * dt);
          }
          e.x += Cos(P.a) * P.v * dt; e.y += Sin(P.a) * P.v * dt;
        }
        static void zhmCatch(Game s, CfgHeroZhmur K, ZhmGame P, Foe o, double lv) {   // «Поймал!»
          double arm = o.r + K.arm + K.armPer * lv, k0 = s.kills, c = Cos(P.a), q = Sin(P.a); var L = new List<Foe>(); var src = s.dmgSrc;
          forEnemiesNear(s, o.x, o.y, arm + 30, e => { if (e == o || !goatFair(e) || Hypot(e.x - o.x, e.y - o.y) >= arm + e.r) return; if (e.zhmC != P.id || (e.elite || e.boss) && s.t - e.zhmAt >= K.again) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double x = e.x - o.x, y = e.y - o.y, side = y * c - x * q >= 0 ? 1 : -1;
            e.zhmC = P.id; e.zhmAt = s.t; P.n++; s.zhmCaught++; P.hug = 0.16; if (P.n == K.win) s.events.Add("zhmfull");
            addFx(s, new Fx { type = "zhmcatch", x = o.x + x * 0.6, y = o.y + y * 0.6, k = P.n % 6, n = e.boss ? 2 : e.elite ? 1 : 0, t = 0, life = 0.4 });
            s.events.Add(e.boss ? "zhmbump" : "zhmcatch" + Min(6, P.n - 1));
            if (e.boss) P.back = K.back; else e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
            damageEnemy(s, e, (K.dmg + K.dmgPer * lv) * (1 + K.up * s.t / 60) * (e.boss ? K.boss : e.elite ? K.big : 1), c * 0.5 - q * side * 0.85, q * 0.5 + c * side * 0.85, K.kb);
            zhmHeal(s, K.heal + K.healPer * lv);
          }
          s.dmgSrc = src; s.zhmKills += s.kills - k0;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - o.x, z.y - o.y) < arm + z.r) { z.dead = true; s.zhmShots++; addFx(s, new Fx { type = "zhmshot", x = z.x, y = z.y, tx = z.x - o.x, ty = z.y - o.y, t = 0, life = 0.45 }); s.events.Add("blowoff"); }
        }
        static void zhmEnd(Game s, CfgHeroZhmur K, ZhmGame P, Foe e, bool got) {   // off with the kerchief
          var h = s.hero; bool won = !got && P.n >= K.win;
          e.lasso = null; e.under = false; e.luchT = Max(Or(e.luchT, 0), K.daze * 2);
          s.zhmBest = Max(s.zhmBest, P.n); s.zhm = null;
          if (won) {
            s.zhmWon++; s.zhmT = Max(0.01, s.zhmT - K.sooner); double v = zhmHeal(s, K.mend); if (v >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 });
            foreach (var g in s.gems) if (!g.mag && Hypot(g.x - h.x, g.y - h.y) < K.pull) { g.mag = true; g.age = 0; }
          }
          addFx(s, new Fx { type = "zhmend", x = e.x, y = e.y - e.r, n = P.n, w = won ? 1 : 0, t = 0, life = 0.7 });
          s.events.Add(got ? "zhmgot" : won ? "zhmwin" : "zhmend");
        }
    }
}
