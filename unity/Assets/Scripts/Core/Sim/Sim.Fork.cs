// core.js: Распутье (C300): forkEnd, forkStep, forkTake, forkOdd, forkFoe
using System;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Распутье (CONFIG.omen.fork): a rune stone rises ahead of the hero with three roads running on from it: to the sword, to
        // the coins, to the heart, each with its price. s.fork {x, y, a bearing, kinds in order, t, got the road taken or -1, gt
        // seconds since}; s.forkMight and s.forkWeak: seconds of the sword's strength and of the heart's weakness left
        internal static readonly string[] FORK_ROADS = { "might", "gold", "mend" };
        internal static (double, double) forkEnd(Fork k, int i) {
          var F = CONFIG.omen.fork; double a = k.a + (i - 1) * F.fan;
          return (k.x + Cos(a) * F.len, k.y + Sin(a) * F.len);
        }
        internal static void forkStep(Game s, double dt) {
          var F = CONFIG.omen.fork; var h = s.hero; double fy = h.y + CONFIG.bog.foot;
          bool hot = s.forkMight > 0, weak = s.forkWeak > 0;
          if (hot) { s.forkMight = Max(0, s.forkMight - dt); s.forkHot += dt; }
          if (weak) s.forkWeak = Max(0, s.forkWeak - dt);
          if (hot && s.forkMight == 0 || weak && s.forkWeak == 0) { recalcStats(s); s.events.Add(hot && s.forkMight == 0 ? "forkend" : "forkfree"); }
          if (s.fork == null && s.t >= s.forkAt) {
            s.forkAt = s.t + F.every;
            double a = h.moving ? Atan2(h.dirY, h.dirX) : s.rng() * PI * 2; var kinds = (string[])FORK_ROADS.Clone();
            for (int i = 2; i > 0; i--) { int j = (int)Floor(s.rng() * (i + 1)); string q = kinds[i]; kinds[i] = kinds[j]; kinds[j] = q; }
            s.fork = new Fork { x = h.x + Cos(a) * F.dist, y = fy + Sin(a) * F.dist, a = a, kinds = kinds, t = 0, got = -1, gt = 0 };
            s.forkN++; s.events.Add("forkup");
          }
          var k = s.fork;
          if (k == null) return;
          double was = k.t;
          k.t += dt;
          if (k.got >= 0) { if ((k.gt += dt) >= F.sink) s.fork = null; return; }
          if (k.t >= F.life) { s.fork = null; return; }
          if (k.t >= F.life - F.sink) { if (was < F.life - F.sink) s.events.Add("forkgone"); return; }   // nobody came: it sinks
          if (was < F.ripe && k.t >= F.ripe) s.events.Add("forkripe");
          if (k.t < F.ripe || h.fly != null || h.hp <= 0) return;
          for (int i = 0; i < 3; i++) {
            var (x, y) = forkEnd(k, i); double qx = (h.x - x) / F.end, qy = (fy - y) / (F.end * F.flat);
            if (qx * qx + qy * qy < 1) { forkTake(s, k, i, x, y); break; }
          }
        }
        // the road is taken: its gift, and its price
        internal static void forkTake(Game s, Fork k, int i, double x, double y) {
          var F = CONFIG.omen.fork; var h = s.hero; string kind = k.kinds[i];
          k.got = i; k.gt = 0; s.forkTook++;
          if (kind == "might") {
            double toll = Min(h.hp - 1, h.maxHp * F.might.toll);
            if (toll > 0) { h.hp -= toll; s.forkToll += toll; }
            s.forkMight = F.might.t; s.forkM++;
          } else if (kind == "mend") {
            double hp0 = h.hp;
            h.hp = Min(h.maxHp, h.hp + F.mend.heal); s.forkHeal += h.hp - hp0;
            if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
            s.forkWeak = F.mend.t; s.forkH++;
          } else {
            var G = F.gold;
            for (int n = 0; n < G.n; n++) {
              double a = n / G.n * PI * 2 + 0.5, v = G.coin[0] + Floor(s.rng() * (G.coin[1] - G.coin[0] + 1));
              s.pickups.Add(new Pickup { kind = "coin", x = x + Cos(a) * G.r, y = y - CONFIG.bog.foot + Sin(a) * G.r * F.flat, v = v }); s.forkCoins += v;
            }
            for (int n = 0; n < G.foes && s.enemies.Count < CONFIG.maxEnemies; n++) spawnEnemy(s, forkFoe(s));
            s.forkG++;
          }
          recalcStats(s);
          addFx(s, new Fx { type = "forktake", x = x, y = y, kind = kind, t = 0, life = 0.9 });
          s.events.Add("fork" + kind);
        }
        // the foes the coins' road brings are plain ones of the hour: none of those that come only on their own terms
        internal static bool forkOdd(EnemyDef d) => (T(d.latch) || T(d.dive) || T(d.watch) || T(d.banner) || T(d.lob) || T(d.sap) || T(d.siege) || T(d.rank) || T(d.lode) || T(d.lace) || T(d.whistle) || T(d.rink) || T(d.wrap) || T(d.hose) || T(d.mime) || T(d.stove) || T(d.knife) || T(d.jinn) || T(d.flax) || T(d.lens) || T(d.jet) || T(d.skate) || T(d.prowl) || T(d.howl) || T(d.rides) || T(d.hear) || T(d.gaze) || T(d.jab) || T(d.moth) || T(d.toss) || T(d.plague) || T(d.gaggle) || T(d.elk) || T(d.song) || T(d.chain) || T(d.burrow) || T(d.egg) || T(d.lay) || T(d.pack));
        internal static string forkFoe(Game s) {
          string type = pickEnemyType(s);
          for (int n = 0; n < 12 && forkOdd(ENEMIES[type]); n++) type = pickEnemyType(s);
          return forkOdd(ENEMIES[type]) ? "skeleton" : type;
        }
    }
}
