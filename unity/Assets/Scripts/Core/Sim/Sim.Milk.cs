// core.js: Крынка молока (C371): mlkWalks, mlkAt, mlkNear, mlkTake, mlkPour, mlkLet, mlkSpit, mlkFly, mlkCarry, mlkSip, mlkButter, mlkSystem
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
        // ---------- Крынка молока: a river of milk between banks of kissel ----------
        // `s.mlks`: the rivers, each { id, st, t, age, P, L, len, x, y, n, spat, fat, drunk, seed }: st 'pour' (the milk runs out of the jug behind him) | 'run' | 'butter' | 'dry', t s in it,
        // age s since the jug was picked up, P its points [x, y, S along it from the mouth, age it was poured at], L how long it is, len how long it may get, x, y where the pouring has
        // got to, n foes it has carried off, spat its age when it last spat one out, fat: it is butter, drunk: what he has drunk of it. Those in it are held in `e.lasso` like one in a noose, though any blow finds them:
        // ph 'mlk' {m the river's id, at S, o how far off its middle}, then ph 'mlkfly' {t, air, x0, y0, x1, y1, ux, uy}. e.mlkB: till when the kissel holds him, e.mlkAt when it last carried him
        static bool mlkWalks(EnemyDef D) => !T(D.@float) && !T(D.wobble) && !T(D.dive) && !T(D.ghost);
        internal static (double x, double y, double ux, double uy) mlkAt(MilkRiver k, double S) {   // the point S along it, and which way it runs there
          var P = k.P; if (P.Count < 2) return (P[0][0], P[0][1], 0, 1);
          int i = 1; while (i < P.Count - 1 && P[i][2] < S) i++;
          var a = P[i - 1]; var b = P[i]; double q = Max(0, Min(1, (S - a[2]) / Or(b[2] - a[2], 1))), dx = a[0] - b[0], dy = a[1] - b[1], d = Or(Hypot(dx, dy), 1);
          return (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, dx / d, dy / d);
        }
        internal static (double d, double S, double o) mlkNear(MilkRiver k, double x, double y) {   // how far x, y is from it, where along it that is, and on which side
          var C = CONFIG.props.milk; var P = k.P; double sq = C.squash, rd = 1e9, rS = 0, ro = 0;
          for (int i = 1; i < P.Count; i++) {
            var a = P[i - 1]; var b = P[i]; if (b[3] > k.age - C.grow * 0.5) break;   // only just poured
            double lx = b[0] - a[0], ly = (b[1] - a[1]) / sq, px = x - a[0], py = (y - a[1]) / sq, l2 = Or(lx * lx + ly * ly, 1), q = Max(0, Min(1, (px * lx + py * ly) / l2)), ox = px - lx * q, oy = py - ly * q, d = Hypot(ox, oy);
            if (d < rd) { rd = d; rS = a[2] + (b[2] - a[2]) * q; ro = oy * lx - ox * ly >= 0 ? -d : d; }
          }
          return (rd, rS, ro);
        }
        internal static void mlkTake(Game s) {
          var C = CONFIG.props.milk; var h = s.hero; MilkRiver on = s.mlks.Find(k => k.st == "pour"); double y = h.y + CONFIG.bog.foot;
          s.mlkN++;
          if (on != null) on.len += C.len;   // a second jug while the first still pours: one long river
          else s.mlks.Add(new MilkRiver { id = s.mlkN, st = "pour", t = 0, age = 0, P = new List<double[]> { new double[] { h.x, y, 0, 0 } }, L = 0, len = C.len, x = h.x, y = y, n = 0, spat = -9, fat = false, drunk = 0, seed = s.mlkN * 37 % 97 / 97 });
          s.events.Add("mlktake");
        }
        static void mlkPour(Game s, MilkRiver k, CfgPropsMilk C) {   // it follows his way on a slack rope, so in smooth bends
          var h = s.hero; double gx = h.x - k.x, gy = h.y + CONFIG.bog.foot - k.y, d = Hypot(gx, gy);
          if (d > 90) { k.len = k.L; return; }   // carried off somewhere: that is all of it
          double m = h.fly != null || h.hp <= 0 ? 0 : Min(d - C.rope, k.len - k.L);
          while (m > 0) {
            double last = k.P[k.P.Count - 1][2], u = Min(m, last + C.gap - k.L);
            k.x += gx / d * u; k.y += gy / d * u; k.L += u; m -= u;
            if (k.L >= last + C.gap - 1e-6 || k.L >= k.len) k.P.Add(new double[] { k.x, k.y, k.L, k.age });
            if (u <= 0) break;
          }
        }
        static void mlkLet(Game s, MilkRiver k, double daze) { foreach (var e in s.enemies) if (e.lasso != null && e.lasso.ph == "mlk" && e.lasso.m == k.id) { e.lasso = null; e.kbx = e.kby = 0; if (!e.dead) e.dazeT = Max(Or(e.dazeT, 0), daze); } }
        static void mlkSpit(Game s, MilkRiver k, CfgPropsMilk C, Foe e) {   // out at the mouth, the way it runs
          var S = C.spit; var (x, y, ux, uy) = mlkAt(k, 0); double a = Atan2(uy, ux) + (bogHash(s.bogSeed, 8300 + k.id, e.id) - 0.5) * S.fan, D = S.dist[0] + bogHash(s.bogSeed, 8400 + k.id, e.id) * (S.dist[1] - S.dist[0]);
          e.lasso = new Lasso { ph = "mlkfly", m = k.id, t = 0, air = S.air, x0 = x, y0 = y - e.r * 0.6, x1 = x + Cos(a) * D, y1 = y + Sin(a) * D * C.squash - e.r * 0.6, ux = Cos(a), uy = Sin(a), hit = new List<double>() };
          e.under = true; e.kbx = e.kby = 0; e.mlkAt = s.t; k.spat = k.age;
          addFx(s, new Fx { type = "mlkspit", x = x, y = y, seed = e.id % 97, t = 0, life = 0.4 });
          if (inSight(s, e)) s.events.Add("mlkout" + (int)(e.id % 3));
        }
        static void mlkFly(Game s, Foe o, Lasso L) {
          var C = CONFIG.props.milk; var S = C.spit; double k = Min(1, L.t / L.air);
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k; o.mlkAt = s.t;
          if (k < 1) return;
          var near = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills; Func<Foe, double> dmg = e => S.dmg * enemyHpMul(s) + e.maxHp * S.part;
          o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), S.daze);
          forEnemiesNear(s, o.x, o.y, S.r + 12, e => { if (e != o && mitFair(e) && !(e.lasso != null && e.lasso.ph == "mlk") && Hypot(e.x - o.x, e.y - o.y) < S.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, o, dmg(o), L.ux, L.uy, 30); s.mlkHits++;
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - o.x, dy = e.y - o.y, d = Or(Hypot(dx, dy), 1);
            s.mlkHits++; damageEnemy(s, e, e.boss ? e.maxHp * S.elite * 0.15 : e.elite ? e.maxHp * S.elite : dmg(e) * S.share, dx / d, dy / d, e.boss ? 0 : S.kb);
          }
          s.dmgSrc = src; s.mlkKills += s.kills - k0;
          addFx(s, new Fx { type = "mlkdrop", x = o.x, y = o.y + o.r * 0.6, r = S.r, seed = o.id % 97, t = 0, life = 0.45 });
          if (inSight(s, o)) s.events.Add("mlkdrop");
        }
        static void mlkCarry(Game s, MilkRiver k, CfgPropsMilk C, double dt) {
          double R = C.w + C.bank, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          foreach (var p in k.P) { x0 = Min(x0, p[0]); x1 = Max(x1, p[0]); y0 = Min(y0, p[1]); y1 = Max(y1, p[1]); }
          for (int n = 0; n < s.enemies.Count; n++) {
            var e = s.enemies[n];
            if (e.dead || e.prop || T(e.sleep) || T(e.illusion)) continue;
            var L = e.lasso;
            if (L != null) {
              if (L.ph != "mlk" || L.m != k.id) continue;
              L.at -= C.flow * dt; L.o *= 1 - 3 * dt; e.mlkAt = s.t;
              var (x, my, ux, uy) = mlkAt(k, Max(0, L.at)); e.x = x + uy * L.o; e.y = my - ux * L.o * C.squash - e.r * 0.6;
              if (L.at <= 0) mlkSpit(s, k, C, e);
              continue;
            }
            double y = e.y + e.r * 0.6;
            if (e.x < x0 - R || e.x > x1 + R || y < y0 - R || y > y1 + R || e.under || e.hurl != null || e.net || e.bub != null || e.pile > 0 || T(e.ride) || e.riseT > 0 || !mlkWalks(ENEMIES[e.type])) continue;
            var (d, S, o) = mlkNear(k, e.x, y); if (d >= R) continue;
            e.mlkB = s.t + 0.1;
            if (d >= C.w || s.t - e.mlkAt < C.again) continue;
            if (kasFit(e)) {
              e.lasso = new Lasso { ph = "mlk", m = k.id, t = 0, at = S, o = o, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; k.n++; s.mlkHeld++; s.mlkBest = Max(s.mlkBest, k.n);
              if (inSight(s, e)) s.events.Add("mlkin" + (int)(e.id % 3));
            } else if (e.elite && !e.boss && !T(e.state)) {
              var (_, _, ux, uy) = mlkAt(k, S); e.x += ux * C.flow * C.elite * dt; e.y += uy * C.flow * C.elite * dt;
              if (S < 8) { var src = s.dmgSrc; s.dmgSrc = null; e.mlkAt = s.t; s.mlkShy++; damageEnemy(s, e, e.maxHp * C.spit.elite, ux, uy, C.spit.kb); s.dmgSrc = src; }
            }
          }
        }
        static void mlkSip(Game s, MilkRiver k, CfgPropsMilk C, double dt, Hero h) {   // he stands in it and drinks («Без зелий» holds here too)
          if (h.hp <= 0 || h.fly != null || k.drunk >= C.sip[1] || h.hp >= h.maxHp || chMod(s, "potions", 1, (a, v) => a * v) <= 0 || mlkNear(k, h.x, h.y + CONFIG.bog.foot).d >= C.w) return;
          double was = k.drunk, n = Min(C.sip[0] * dt, Min(C.sip[1] - k.drunk, h.maxHp - h.hp)); h.hp += n; k.drunk += n; s.mlkDrunk += n;
          if (Floor(was / 2) != Floor(k.drunk / 2)) { s.events.Add("mlksip"); addFx(s, new Fx { type = "mlksip", x = h.x, y = h.y, n = Floor(k.drunk / 2), t = 0, life = 0.7 }); }
        }
        static void mlkButter(Game s, MilkRiver k, CfgPropsMilk C) {   // churned
          var B = C.butter; k.st = "butter"; k.fat = true; k.t = 0; s.mlkButters++; mlkLet(s, k, B.daze);
          foreach (var e in s.enemies) if (!e.dead && !e.boss && !e.prop && !T(e.sleep) && e.lasso == null && !e.under && e.mlkB > s.t) e.dazeT = Max(Or(e.dazeT, 0), B.daze * (e.elite ? 0.5 : 1));
          for (int i = 0; i < B.coins; i++) {
            var (x, y, _, _) = mlkAt(k, k.L * (i + 0.6) / B.coins); double v = B.gold[0] + Floor(bogHash(s.bogSeed, 8500 + k.id, i) * (B.gold[1] - B.gold[0] + 1));
            s.pickups.Add(new Pickup { kind = "coin", x = x, y = y - CONFIG.bog.foot, v = v }); s.mlkGold += v;
          }
          for (int i = 0; i < B.seeds; i++) { var (x, y, _, _) = mlkAt(k, k.L * (i + 0.3) / B.seeds); dropGem(s, x, y - CONFIG.bog.foot, B.gem); }
          s.events.Add("mlkbutter");
        }
        internal static void mlkSystem(Game s, double dt) {
          var C = CONFIG.props.milk; var h = s.hero; bool still = s.freezeT > 0;
          foreach (var k in s.mlks) {
            double t0 = k.t; k.age += dt;
            if (k.st == "pour" || !still) k.t += dt;
            if (k.st == "pour") {
              mlkPour(s, k, C);
              if (k.L >= k.len - 1e-6 || k.t >= C.lay * k.len / C.len || s.over) { k.t = 0; k.st = k.L > 24 ? "run" : "dry"; s.events.Add("mlkrun"); if (k.st == "dry") mlkLet(s, k, 0.4); }
            } else if (k.st == "run" && k.t >= C.t) { if (k.n >= C.need && !s.over) mlkButter(s, k, C); else { k.st = "dry"; k.t = 0; mlkLet(s, k, 0.6); s.events.Add("mlkdry"); } }
            else if (k.st == "butter" && k.t >= C.butter.t) { k.st = "dry"; k.t = 0; }
            if ((k.st == "pour" || k.st == "run") && !still && k.P.Count > 1) {
              mlkCarry(s, k, C, dt); mlkSip(s, k, C, dt, h);
              if (Floor(t0 / 0.7) != Floor(k.t / 0.7) && Hypot(h.x - k.x, h.y - k.y) < 170) s.events.Add("mlkflow");
            }
          }
          if (s.mlks.Exists(k => k.st == "dry" && k.t >= C.gone)) s.mlks = s.mlks.FindAll(k => !(k.st == "dry" && k.t >= C.gone));
        }
    }
}
