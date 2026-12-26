// core.js lines 1073–1170: the mire pools of Туманная топь, the spatial grid, the standard-bearer's rally and the dread
// mask's frights.
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public sealed class BogPool { public double x, y, r, seed; }
    public sealed class SnowBank { public double x, y, rx, ry, seed; }
    public sealed class IceSheet { public double cx, cy, x, y, rx, ry, seed; }

    public static partial class Sim
    {
        // ---------- mire (Туманная топь) ----------

        // Pools of mire are fixed for the run: at most one per cell of CONFIG.bog.cell, kept inside its cell,
        // none near the starting point. The hero wades through them slowly; the locals do not care.
        internal static double bogHash(double a, double b, double c)
        {
            double h0 = (double)Imul(a, 374761393) + Imul(b, 668265263) + Imul(c, 1442695041);
            int h = Imul(ToInt32(h0) ^ (int)(ToUint32(h0) >> 13), 1274126177);
            return unchecked((uint)(h ^ (int)((uint)h >> 16))) / 4294967296.0;
        }
        internal static BogPool bogPool(Game s, double cx, double cy)
        {
            var B = CONFIG.bog; double k = ToInt32(s.bogSeed);
            if (bogHash(cx, cy, k) >= B.chance) return null;
            double r = B.r[0] + bogHash(cy, cx, k + 1) * (B.r[1] - B.r[0]);
            double x = cx * B.cell + r + bogHash(cx + 7, cy, k) * (B.cell - 2 * r);
            double y = cy * B.cell + r + bogHash(cx, cy + 7, k) * (B.cell - 2 * r);
            if (Hypot(x, y) < B.safe + r) return null;
            return new BogPool { x = x, y = y, r = r, seed = bogHash(cx, cy, k + 2) };
        }
        public static BogPool bogAt(Game s, double x, double y)
        {
            if (!MAPS[s.mapId].bog) return null;
            var B = CONFIG.bog; double cx = Floor(x / B.cell), cy = Floor(y / B.cell), m = 1 + CONFIG.tide.grow * Or(s.tide, 0);
            int n = m > 1 ? 1 : 0;   // a swollen pool can spill over into the next cell
            for (int i = -n; i <= n; i++) for (int j = -n; j <= n; j++)
                {
                    var p = bogPool(s, cx + i, cy + j);
                    if (p == null) continue;
                    double dx = (x - p.x) / (p.r * m), dy = (y - p.y) / (p.r * m * B.flat);
                    if (dx * dx + dy * dy < 1) return p;
                }
            return null;
        }

        // Сугробы (Снежный перевал): banks of deep snow, laid out like the pools of mire (by the run's seed, at most one per
        // cell, none near the start). Everyone wades over them; a foe's shot that flies into one is buried in the snow
        public static SnowBank snowBank(Game s, double cx, double cy)
        {
            var B = CONFIG.snowbank; double k = ToInt32(s.bogSeed) + 21;
            if (bogHash(cx, cy, k) >= B.chance) return null;
            double rx = B.rx[0] + bogHash(cy, cx, k + 1) * (B.rx[1] - B.rx[0]), ry = rx * B.flat;
            double x = cx * B.cell + rx + bogHash(cx + 7, cy, k) * (B.cell - 2 * rx);
            double y = cy * B.cell + ry + bogHash(cx, cy + 7, k) * (B.cell - 2 * ry);
            if (Hypot(x, y) < B.safe + rx) return null;
            return new SnowBank { x = x, y = y, rx = rx, ry = ry, seed = bogHash(cx, cy, k + 2) };
        }
        public static SnowBank bankAt(Game s, double x, double y)
        {
            if (!MAPS[s.mapId].banks) return null;
            var B = CONFIG.snowbank; var b = snowBank(s, Floor(x / B.cell), Floor(y / B.cell));
            if (b == null) return null;
            double dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
            return dx * dx + dy * dy < 1 ? b : null;
        }
        // Тонкий лёд: a sheet in a cell of the banks' grid that holds no bank; the ones cracking or broken are in s.ice
        public static IceSheet iceSheet(Game s, double cx, double cy)
        {
            var B = CONFIG.thinice; double cell = CONFIG.snowbank.cell, k = ToInt32(s.bogSeed) + 33;
            if (MAPS[s.mapId].banks && snowBank(s, cx, cy) != null) return null;   // a cell holds a bank or a sheet, never both
            if (bogHash(cx, cy, k) >= B.chance) return null;
            double rx = B.rx[0] + bogHash(cy, cx, k + 1) * (B.rx[1] - B.rx[0]), ry = rx * B.flat;
            double x = cx * cell + rx + bogHash(cx + 7, cy, k) * (cell - 2 * rx);
            double y = cy * cell + ry + bogHash(cx, cy + 7, k) * (cell - 2 * ry);
            if (Hypot(x, y) < B.safe + rx) return null;
            return new IceSheet { cx = cx, cy = cy, x = x, y = y, rx = rx, ry = ry, seed = bogHash(cx, cy, k + 2) };
        }
        public static IceSheet iceAt(Game s, double x, double y)
        {
            if (!MAPS[s.mapId].thinice) return null;
            double cell = CONFIG.snowbank.cell; var b = iceSheet(s, Floor(x / cell), Floor(y / cell));
            if (b == null) return null;
            double dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
            return dx * dx + dy * dy < 1 ? b : null;
        }
        internal static IceHole iceHole(Game s, IceSheet b) => s.ice.Find(o => o.cx == b.cx && o.cy == b.cy);
        internal static bool iceOpenAt(Game s, double x, double y)   // open water under this point
        {
            if (s.ice.Count == 0) return false;
            var b = iceAt(s, x, y); var o = b != null ? iceHole(s, b) : null;
            return o != null && o.open;
        }
        // A heavy walker on a sheet cracks it; it breaks `crack` s later. Every walker in an open hole falls in, once a hole:
        // held while it swims, and the cold takes a share of its health. A hole freezes over after `open` s
        internal static void iceSystem(Game s, double dt)
        {
            var C = CONFIG.thinice; var h = s.hero;
            bool seen(double x, double y) => Abs(x - h.x) < s.view.w / 2 + 10 && Abs(y - h.y) < s.view.h / 2 + 10;
            foreach (var o in s.ice)
            {
                o.t += dt;
                if (!o.open && o.t >= C.crack)
                {   // it gives way
                    o.open = true; o.t = 0; s.iceBreaks++;
                    addFx(s, new Fx { type = "icebreak", x = o.x, y = o.y, rx = o.rx, ry = o.ry, t = 0, life = 0.7 });
                    if (seen(o.x, o.y)) s.events.Add("icebreak");
                }
            }
            if (s.ice.Exists(o => o.open && o.t >= C.open)) s.ice = s.ice.FindAll(o => !(o.open && o.t >= C.open));   // frozen over again
            foreach (var e in s.enemies)
            {
                if (e.dead || e.boss || e.prop || e.sleep || T(e.illusion) || e.under || e.riseT > 0 || T(e.hurl) || T(e.lasso) || T(e.bub) || e.net || e.pile > 0 || e.swimT > 0) continue;
                var d = ENEMIES[e.type];
                if (d.@float || d.wobble || d.ghost || T(d.dive)) continue;
                var b = iceAt(s, e.x, e.y + e.r * 0.6);
                if (b == null) continue;
                var o = iceHole(s, b);
                if (o == null)
                {   // a heavy one cracks it
                    if (d.hp >= C.heavy) { s.ice.Add(new IceHole { cx = b.cx, cy = b.cy, x = b.x, y = b.y, rx = b.rx, ry = b.ry, seed = b.seed, open = false, t = 0, n = ++s.iceN }); if (seen(b.x, b.y)) s.events.Add("icecrack"); }
                    continue;
                }
                if (!o.open || e.iceN == o.n) continue;
                e.iceN = o.n; e.swimT = C.swim; s.iceDunks++;   // into the water
                var src = s.dmgSrc; var k0 = s.kills;
                s.dmgSrc = null;   // not a weapon: stays out of the damage report
                damageEnemy(s, e, e.maxHp * C.dmg * (e.elite ? 0.5 : 1), 0, 0, 0);
                s.dmgSrc = src; s.iceKills += s.kills - k0;
                addFx(s, new Fx { type = "icedunk", x = e.x, y = e.y + e.r * 0.6, r = e.r, t = 0, life = 0.6 });
                if (seen(e.x, e.y) && !(s.t - s.iceSndT < C.gap)) { s.iceSndT = s.t; s.events.Add("icedunk"); }
            }
        }
        // a foe's shot flew into a bank: it is buried in the snow with a puff
        // Жабий язык (ENEMIES.*.tongue): the nearest toad sitting between leaps, ready, with the shot within reach of its mouth
        // (a little ahead of it on the shot's side) snaps it up
        static double TONGUE_R = -1;
        internal static bool toadSnap(Game s, Hazard z)
        {
          if (TONGUE_R < 0) { TONGUE_R = 0; foreach (var d in ENEMIES.Values) if (T(d.tongue)) TONGUE_R = Max(TONGUE_R, d.tongue.reach); }
          Foe best = null; double bd = 1e9;
          forEnemiesNear(s, z.x, z.y, TONGUE_R + 4, e => {
            if (e.prop || e.dead) return;
            var Tg = ENEMIES[e.type].tongue;
            if (!T(Tg) || T(e.state) || e.tongueCd > 0 || e.riseT > 0 || e.fearT > 0 || T(e.lost) || e.thrall != null || e.under || e.sleep || e.hurl != null || e.lasso != null || e.bub != null || e.net || e.pile > 0 || e.swimT > 0) return;
            double q = Hypot(z.x - (e.x + (z.x > e.x ? 3 : -3)), z.y - (e.y - 2));
            if (q < Tg.reach && q < bd) { bd = q; best = e; }
          });
          if (best == null) return false;
          var T0 = ENEMIES[best.type].tongue; var h = s.hero; double mx = best.x + (z.x > best.x ? 3 : -3), my = best.y - 2;
          z.dead = true; s.toadSnaps++;
          best.tongueCd = T0.cd; best.bellyT = T0.glow; best.actCd = Max(best.actCd, T0.sit); best.cdx = z.x > best.x ? 1 : -1; best.cdy = 0;
          addFx(s, new Fx { type = "toadtongue", x = mx, y = my, tx = z.x, ty = z.y, t = 0, life = 0.2 });
          if (Abs(best.x - h.x) < s.view.w / 2 + 10 && Abs(best.y - h.y) < s.view.h / 2 + 10 && s.t - s.toadSndT >= T0.gap) { s.toadSndT = s.t; s.events.Add("toadsnap"); }
          return true;
        }
        internal static void buryShot(Game s, Hazard z, bool man = false)   // `man`: in the snowman or his ball (Снеговик), not in a bank
        {
            var C = CONFIG.snowbank; var h = s.hero; double fy = z.y + CONFIG.bog.foot;
            z.dead = true; if (man) s.smanShots++; else s.bankShots++;
            addFx(s, new Fx { type = "bankpuff", x = z.x, y = fy, t = 0, life = 0.6 });
            if (Abs(z.x - h.x) < s.view.w / 2 + 10 && Abs(z.y - h.y) < s.view.h / 2 + 10 && !(s.t - s.bankSndT < C.gap)) { s.bankSndT = s.t; s.events.Add(man ? "smanbury" : "bankshot"); }
        }

        // ---------- spatial grid ----------

        internal static double gkey(double cx, double cy) => (cx + 32768) * 65536 + (cy + 32768);

        internal static void gridAdd(Dictionary<double, List<Foe>> g, Foe e)
        {
            double k = gkey(Floor(e.x / GRID_CELL), Floor(e.y / GRID_CELL));
            if (!g.TryGetValue(k, out var a)) { a = new List<Foe>(); g[k] = a; }
            a.Add(e);
        }

        internal static void buildGrid(Game s)
        {
            var g = s.grid;
            g.Clear();
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (T(e.under)) continue;   // a worm under the ash: nothing can reach it
                gridAdd(g, e);
            }
            // lanterns share the grid, so every weapon that hits enemies can break them too (and chip a charm stone)
            void put(Foe p) { if (!p.dead && !p.hid) gridAdd(g, p); }
            for (var (l_p, i_p) = (s.props, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; put(p); }
            if (s.charms.Count > 0 || s.gyres.Count > 0 || s.vein != null || s.rick != null || s.dw != null)
            {
                for (var (l_p, i_p) = (s.charms, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; put(p); }
                for (var (l_p, i_p) = (s.gyres, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; put(p); }
                if (s.vein != null) put(s.vein);
                if (s.rick != null) put(s.rick);   // Скирда
                if (s.dw != null) put(s.dw);   // Сухостой
            }
        }

        // calls cb for each foe (or lantern, stone, vein) whose body reaches within r of (x, y); cb returning false stops it
        public static void forEnemiesNear(Game s, double x, double y, double r, Func<Foe, bool> cb)
        {
            double c0x = Floor((x - r - 12) / GRID_CELL), c1x = Floor((x + r + 12) / GRID_CELL);
            double c0y = Floor((y - r - 12) / GRID_CELL), c1y = Floor((y + r + 12) / GRID_CELL);
            for (double cx = c0x; cx <= c1x; cx++) for (double cy = c0y; cy <= c1y; cy++)
                {
                    if (!s.grid.TryGetValue(gkey(cx, cy), out var a)) continue;
                    for (int i = 0; i < a.Count; i++)
                    {
                        var e = a[i];
                        if (e.dead || T(e.under)) continue;   // a worm that went under since the grid was built
                        double rr = r + e.r;
                        double dx = e.x - x, dy = e.y - y;
                        if (dx * dx + dy * dy <= rr * rr) { if (!cb(e)) return; }
                    }
                }
        }
        public static void forEnemiesNear(Game s, double x, double y, double r, Action<Foe> cb) => forEnemiesNear(s, x, y, r, e => { cb(e); return true; });

        // ---------- enemies ----------

        // Павший знаменосец: every foe within his banner's reach (not a guardian, a false lantern or another bannerman) is
        // rallied for a moment, and marches `speed` times as fast while it lasts (enemySystem); s.rallied counts the moments
        internal static void rally(Game s, Foe b)
        {
            var B = ENEMIES[b.type].banner;
            forEnemiesNear(s, b.x, b.y, B.r, o =>
            {
                if (o == b || o.boss || o.prop || o.sleep || T(ENEMIES[o.type].banner)) return;
                double ex = (o.x - b.x) / B.r, ey = (o.y - b.y) / (B.r * B.flat);
                if (ex * ex + ey * ey > 1) return;   // the ellipse the render draws on the ground
                if (!(o.rallyT > 0)) s.rallied++;
                o.rallyT = 0.25; o.rally = B.speed;
            });
        }
        // Страшная личина: a plain foe that has come right up to the hero may take fright (one try every `every` s while it is that
        // near; rng only when the item is held): it runs from him for `t` s (enemySystem) and cannot be scared again for `rest` s
        internal static bool dreadable(Foe e, EnemyDef d) => !e.dead && !e.boss && !e.elite && !e.prop && !e.sleep && !T(e.illusion) && !T(e.under) && !T(e.blink) && !(e.riseT > 0)
            && !T(e.state) && Undef(e.chain) && !T(d.thief) && !T(d.song) && !T(d.egg) && !T(d.chain) && !T(d.final) && !T(d.watch);
        internal static void dreadSystem(Game s)
        {
            var D = CONFIG.hero.dread; var h = s.hero; double p = s.stats.dread;
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.fearT > 0 || Or(e.dreadAt, 0) > s.t) continue;
                var d = ENEMIES[e.type];
                if (!dreadable(e, d) || Hypot(h.x - e.x, h.y - e.y) >= e.r + h.r + D.reach) continue;
                if (s.rng() < p)
                {
                    e.fearT = D.t; e.dreadAt = s.t + D.t + D.rest; s.frights++;
                    addFx(s, new Fx { type = "fright", x = e.x, y = e.y, r = e.r, foe = e.id, t = 0, life = 0.5 });
                    if (!(s.t - s.frightCue < 0.25)) { s.frightCue = s.t; s.events.Add("fright"); }
                }
                else e.dreadAt = s.t + D.every;
            }
        }
    }
}
