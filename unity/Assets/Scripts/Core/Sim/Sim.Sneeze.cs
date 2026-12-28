// core.js: Чих к правде (C363): sneezeFit, sneezeIn, sneezeStep, sneezeBlow, sneezeGust, sneezeCatch, sneezeFoes, sneezeOne, sneezeBless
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
        // ---------- Чих к правде: a feather on his nose, a sneeze that blows the crowd away and goes on from one of them to the next ----------
        // `s.sneeze`: st 'rest' → 'itch' (the feather is on his nose) → 'blow' (thrown back by it); see State.cs, and there `e.snz…` on a foe
        static bool sneezeFit(Foe e) => !(e.snzT > 0) && (e.boss ? craneFair(e) : combFit(e) && !(e.depT > 0) && !(e.frogT > 0));
        static bool sneezeIn(double len, double half, double x, double y, double a, double ex, double ey, double r) {   // is that place in the gust
          double dx = ex - x, dy = ey - y, d = Hypot(dx, dy);
          return d < len + r && (d < 9 + r || dx * Cos(a) + dy * Sin(a) > d * Cos(half + r / Max(12, d)));
        }
        static void sneezeStep(Game s, double dt) {
          var C = CONFIG.omen.sneeze; var k = s.sneeze; var h = s.hero;
          if (k.live > 0 || k.q.Count > 0) sneezeFoes(s, k, C, dt);
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at || h.hp <= 0) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (craneFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need) return;
            k.st = "itch"; k.t = 0; s.events.Add("snzitch");
            return;
          }
          bool off = h.fly != null || (s.shaft != null && s.shaft.ride != null) || h.tumT > 0 || s.gild != null;
          if (k.st == "itch") {
            double i = Floor(k.t / C.itch * 3), j = Floor(Max(0, k.t - dt) / C.itch * 3);
            if (i != j && i < 3 || k.t == dt) s.events.Add("snzgasp" + (int)Min(2, i));
            if (k.t < C.itch) return;
            if (off || h.dashT > 0 || h.hp <= 0) { k.t = C.itch; return; }   // not in the air
            sneezeBlow(s, k, C);
            return;
          }
          var B = C.back; double q = Min(1, k.t / B.t);
          if (!off && !(h.dashT > 0) && !(h.snareT > 0)) { double m = 2 * B.dist / B.t * (1 - q) * dt; h.x -= k.ux * m; h.y -= k.uy * m; }
          if (q >= 1) { k.st = "rest"; k.t = 0; k.at = s.t + C.every; }
        }
        static void sneezeBlow(Game s, Sneeze k, CfgOmenSneeze C) {   // а… а… апчхи!
          var h = s.hero; var G = C.cone; double l = Or(Hypot(h.dirX, h.dirY), 1), a = Atan2(h.dirY / l, h.dirX / l);
          k.st = "blow"; k.t = 0; k.ux = h.dirX / l; k.uy = h.dirY / l; k.id++; k.n = k.got = 0; s.snzN++;
          h.iframes = Max(h.iframes, C.back.safe); s.snzSafe = s.t + C.back.safe;
          s.events.Add("snzboo");
          addFx(s, new Fx { type = "snzgust", x = h.x, y = h.y, a = a, r = G.len, w = G.half, k = 3, seed = k.id % 13, t = 0, life = 0.7 });
          foreach (var z in s.hazards) if (flyingShot(z) && sneezeIn(G.len, G.half, h.x, h.y, a, z.x, z.y, Or(z.r, 0))) { z.dead = true; s.snzShots++; addFx(s, new Fx { type = "snzshot", x = z.x, y = z.y, a = a, t = 0, life = 0.4 }); }
          sneezeGust(s, k, C, G.len, G.half, G.dmg, G.kb, h.x, h.y, a, 0, 0);
        }
        static void sneezeGust(Game s, Sneeze k, CfgOmenSneeze C, double len, double half, double hit, double kb, double x, double y, double a, double g, double id) {   // whoever it reaches is struck, blown off and catches it (`id`: the one who sneezed)
          var near = new List<Foe>(); var src = s.dmgSrc; double K0 = s.kills, dmg = hit * enemyHpMul(s), ux = Cos(a), uy = Sin(a);
          forEnemiesNear(s, x, y, len + 16, e => { if (e.id != id && craneFair(e) && !(e.snzAt > s.t) && sneezeIn(len, half, x, y, a, e.x, e.y, e.r * 0.5)) near.Add(e); });
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y - y, d = Or(Hypot(dx, dy), 1), mx = dx / d + ux, my = dy / d + uy, l = Or(Hypot(mx, my), 1);
            e.snzAt = s.t + C.again; s.snzHits++;
            sneezeCatch(s, k, C, e, g + 1, Atan2(my / l, mx / l));   // before the blow: one felled by it sneezes too
            damageEnemy(s, e, e.boss ? dmg * C.bossHurt : dmg, mx / l, my / l, e.boss ? 0 : kb * (1 - 0.4 * Min(1, d / len)));
          }
          s.dmgSrc = src; s.snzKills += s.kills - K0;
        }
        static void sneezeCatch(Game s, Sneeze k, CfgOmenSneeze C, Foe e, double g, double a) {
          if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
          if (e.snzId == k.id || k.got >= C.most || g > C.gen || !sneezeFit(e)) return;
          double u(double j) => bogHash(s.bogSeed, 8000 + k.id, e.id * 2 + j);
          e.snzId = k.id; e.snzG = g; e.snzA = a + (u(0) - 0.5) * 2 * C.sway; e.snzT = e.snzD = e.boss ? C.boss.after : C.after[0] + (C.after[1] - C.after[0]) * u(1);
          k.got++; k.live++;
          if (e.boss) return;
          e.state = null; e.dazeT = Max(e.dazeT, e.snzT + C.daze); if (T(ENEMIES[e.type].ranged)) e.actCd = Max(Or(e.actCd, 0), e.snzT + C.daze);   // no steps, no bites, no spells
        }
        static void sneezeFoes(Game s, Sneeze k, CfgOmenSneeze C, double dt) {   // theirs
          var L = new List<Foe>();
          k.live = 0;
          foreach (var e in s.enemies) if (e.snzT > 0 && !e.dead) {
            if (s.freezeT > 0 || (e.snzT -= dt) > 0) { k.live++; continue; }   // Ледяная печать
            e.snzT = 0; e.snzP = s.t; L.Add(e);
          }
          var Q = k.q; k.q = new List<SneezeLate>();
          foreach (var o in Q) sneezeOne(s, k, C, o.x, o.y, o.r, (int)o.k, o.a, o.g, 0);
          foreach (var e in L) {
            if (e.dead) continue;
            var src = s.dmgSrc;
            sneezeOne(s, k, C, e.x, e.y, e.r, e.boss ? 2 : e.elite ? 1 : 0, e.snzA, e.snzG, e.id);
            s.dmgSrc = null; damageEnemy(s, e, e.maxHp * (e.boss ? C.boss.self : e.elite ? C.elite.self : C.foe.self), 0, 0, 0); s.dmgSrc = src;
            if (!e.boss && !e.dead) { e.kbx = -Cos(e.snzA) * 50; e.kby = -Sin(e.snzA) * 50; }
          }
        }
        static void sneezeOne(Game s, Sneeze k, CfgOmenSneeze C, double x, double y, double r, int kind, double a, double g, double id) {
          var (len, half, dmg, kb) = kind == 0 ? (C.foe.len, C.foe.half, C.foe.dmg, C.foe.kb) : kind == 1 ? (C.elite.len, C.elite.half, C.elite.dmg, C.elite.kb) : (C.boss.len, C.boss.half, C.boss.dmg, C.boss.kb);
          k.n++; s.snzF++; s.snzBest = Max(s.snzBest, k.n);
          addFx(s, new Fx { type = "snzgust", x = x, y = y, a = a, r = len, w = half, k = kind, seed = k.n % 13, t = 0, life = kind != 0 ? 0.6 : 0.45 });
          if (kind != 0) s.events.Add(kind > 1 ? "snzboss" : "snzelite");
          else if (s.t - s.snzSnd > 0.07) { s.snzSnd = s.t; s.events.Add("snzfoe" + (r > 8 ? 3 : r < 5 ? 0 : 1 + (int)(k.n % 2))); }
          if (k.n % C.bless == 0) sneezeBless(s, k, C);
          sneezeGust(s, k, C, len, half, dmg, kb, x, y, a, g, id);
        }
        static void sneezeBless(Game s, Sneeze k, CfgOmenSneeze C) {   // «Будь здоров!»
          var h = s.hero; double m = h.hp > 0 ? Min(h.maxHp - h.hp, C.heal * chMod(s, "potions", 1, (a, v) => a * v)) : 0;
          int n = (int)Min(3, k.n / C.bless - 1);
          h.hp += m; s.snzHeal += m; s.snzBless++;
          addFx(s, new Fx { type = "snzbless", x = h.x, y = h.y, n = n, t = 0, life = 1 }); s.events.Add("snzbless" + n);
        }
    }
}
