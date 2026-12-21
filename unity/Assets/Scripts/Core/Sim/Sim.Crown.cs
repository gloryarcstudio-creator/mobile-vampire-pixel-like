// core.js: Гранёный венец (C235): CROWN, crownFeed, crownAct (the shards hit in projectileSystem, Sim.Weapons3.cs)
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
        // `lift`: the crown over the hero's middle; a shard is drawn dropping from it to the foes' height over `drop` s
        public static class CROWN { public const double lift = 11, drop = 0.12, kb = 20, r = 3, cone = 0.6; }   // `cone`: how far it may turn off its way out towards a foe

        // a crystal the hero picks up is queued in every crown he wears as `count` shards (+1 for a green one, +2 for a red
        // one), fanned `spread` apart round the way it came in (from the hero to where it was when he took it)
        internal static void crownFeed(Game s, Gem g)
        {
            var h = s.hero;
            foreach (var w in s.weapons)
            {
                if (WEAPONS[w.id].kind != "crown") continue;
                var ws = w.st; var q = w.q ?? (w.q = new List<CrownQ>());
                double tier = g.v >= 10 ? 2 : g.v >= 3 ? 1 : 0, n = ws.count + tier;
                double dx = g.x - h.x, dy = g.y - h.y, a = Hypot(dx, dy) > 0.5 ? Atan2(dy, dx) : (s.crownGems % 8) * PI / 4;
                s.crownGems++;
                for (int i = 0; i < n; i++)
                {
                    if (q.Count >= ws.queue) { s.crownLost += n - i; break; }
                    q.Add(new CrownQ { a = a + (i - (n - 1) / 2) * ws.spread, tier = tier });
                }
            }
        }

        // the shards leave the crown one every `gap` s (Песочные часы make it shorter), straight out for `range`
        internal static void crownAct(Game s, Weapon w, WNums ws, double dt)
        {
            var h = s.hero; var st = s.stats;
            if (st.crownSelf > 0 && !(w.q != null && w.q.Count > 0)) crownSelf(s, w, ws, dt);
            var q = w.q;
            if (q == null || q.Count == 0) { w.cd = Max(0, w.cd - dt); return; }
            w.cd -= dt;
            int shot = 0;
            double R = ws.range * st.area; var aimed = new HashSet<double>();
            while (q.Count > 0 && w.cd <= 0)
            {
                var o = q[0]; q.RemoveAt(0); double sp = ws.speed;
                double a = o.a, bd = 1e9; Foe best = null;   // it turns to the nearest foe within `cone` of its way out, one not aimed at yet if it can
                forEnemiesNear(s, h.x, h.y, R, e =>
                {
                    if (e.prop || e.sleep || e.under) return;
                    double da = Atan2(e.y - h.y, e.x - h.x) - o.a;
                    while (da > PI) da -= PI * 2; while (da < -PI) da += PI * 2;
                    if (Abs(da) > CROWN.cone) return;
                    double d = Hypot(e.x - h.x, e.y - h.y) + (aimed.Contains(e.id) ? R : 0);
                    if (d < bd) { bd = d; best = e; }
                });
                if (best != null) { a = Atan2(best.y - h.y, best.x - h.x); aimed.Add(best.id); }
                double life = R / sp;   // (it flies at the height of the foes; it is drawn dropping from the crown at first)
                s.projectiles.Add(new Shot { kind = "shard", x = h.x, y = h.y - 2, vx = Cos(a) * sp, vy = Sin(a) * sp, dmg = ws.dmg, pierce = ws.pierce,
                    r = CROWN.r * st.area, life = life, life0 = life, hit = new HashSet<double>(), kb = CROWN.kb, tier = o.tier, home = Or(ws.home, 0), split = Or(st.crownSplit, 0), kid = 0 });
                w.cd += ws.gap * st.cd; s.crownShards++; shot++;
            }
            if (shot > 0) s.events.Add("crownshot");
        }

        // Княжна: while her crown holds no shards, it sends one out by itself every `crownSelf` s at the nearest foe in its
        // reach (it waits, ready, while there is none)
        internal static void crownSelf(Game s, Weapon w, WNums ws, double dt)
        {
            var h = s.hero; var st = s.stats;
            w.selfT = Min(st.crownSelf, Or(w.selfT, 0) + dt);
            if (w.selfT < st.crownSelf) return;
            double R = ws.range * st.area, bd = R; Foe best = null;
            forEnemiesNear(s, h.x, h.y, R, e =>
            {
                if (e.prop || e.sleep || e.under) return;
                double d = Hypot(e.x - h.x, e.y - h.y);
                if (d < bd) { bd = d; best = e; }
            });
            if (best == null) return;
            w.selfT = 0; (w.q ?? (w.q = new List<CrownQ>())).Add(new CrownQ { a = Atan2(best.y - h.y, best.x - h.x), tier = 0 }); s.crownSelfN++;
        }

        // Княжна: the shard that felled `e` bursts there into `split` smaller ones (CONFIG.hero.shatter), fanned either side of
        // its way on; they stop in the first foe they meet and do not burst again
        internal static void crownShatter(Game s, Shot p, Foe e)
        {
            var C = CONFIG.hero.shatter; double n = p.split, sp = Or(Hypot(p.vx, p.vy), 1), a0 = Atan2(p.vy, p.vx), life = p.life0 * C.life;
            for (int i = 0; i < n; i++)
            {
                double a = a0 + (n > 1 ? (i / (n - 1) * 2 - 1) * C.a : 0);
                s.projectiles.Add(new Shot { kind = "shard", x = e.x, y = e.y, vx = Cos(a) * sp, vy = Sin(a) * sp, dmg = p.dmg * C.dmg, pierce = 1,
                    r = p.r, life = life, life0 = life, hit = new HashSet<double> { e.id }, kb = p.kb, tier = p.tier, home = p.home, split = 0, kid = 1, src = p.src });
            }
            s.crownSplits += n;
            addFx(s, new Fx { type = "shardburst", x = e.x, y = e.y - e.r * 0.5, tier = p.tier, t = 0, life = 0.3 });
            s.events.Add("crownsplit");
        }
    }
}
