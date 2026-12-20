// core.js: Частокол (C222): stakesAct, stakeSystem, stakeRise, stakePush, stakeBreak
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
        // Частокол: a stake is a post `r` thick at its foot. Stakes of one row stand in order (`i`), so two standing side by side
        // make a wall between them: a foe's feet (a circle `e.r` × 0.6) are set back out of the stake or the wall between two,
        // along the way out, and it slides along the row to its end. A stake comes up `lag` s after the one before it and blocks
        // from then on. At most `rows` rows stand: a new one pulls up the oldest. A stake wounds a pressing foe through its
        // weapon's damage (`dmgSrc` the weapon); `fxGap` s apart at most it throws chips. In its last `sink` s it sinks back.
        // A row comes up no nearer the hero than `near`; Калёный острог's arc spans no more than `arc` radians. Порубежник's
        // second row goes under a walker at least `twinGap` beyond the first row's end from the first one's (`rows` doubles)
        internal sealed class StakeK { public readonly double r = 2.5; public readonly double lag = 0.05; public readonly double rows = 4; public readonly double sink = 0.35; public readonly double fxGap = 0.12; public readonly double burstFx = 0.3; public readonly double near = 10; public readonly double arc = 3.5; public readonly double twinGap = 8; }
        internal static readonly StakeK STAKE = new StakeK();

        static bool stakeWalker(Foe e)
        {
            var def = ENEMIES[e.type];
            return !(e.dead || e.prop || T(e.sleep) || T(e.under) || e.boss || T(e.illusion) || T(def.@float) || T(def.wobble) || T(def.ghost) || T(def.dive));
        }

        internal static void stakesAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var fy = h.y + CONFIG.bog.foot;
          w.cd -= dt;
          if (w.cd > 0) return;
          if (h.fly != null) { w.cd = 0.1; return; }   // not from the air
          Foe tgt = null; double td = ws.reach * st.area;   // the nearest walker: the stakes come up in its way
          forEnemiesNear(s, h.x, fy, td, e => {
            if (!stakeWalker(e)) return;
            var d = Hypot(e.x - h.x, e.y + e.r * 0.6 - fy);
            if (d < td) { td = d; tgt = e; }
          });
          if (tgt == null && !h.moving) { w.cd = 0.1; return; }   // nobody near and standing: wait
          w.cd = ws.cd * st.cd;
          double ux = -h.dirX, uy = -h.dirY, D = ws.back * st.area;   // nobody near: behind him, the way he came
          if (tgt != null && td > 0) { ux = (tgt.x - h.x) / td; uy = (tgt.y + tgt.r * 0.6 - fy) / td; D = Max(STAKE.near, td); }   // up through its feet
          double n = Max(1, Round(ws.count) + Or(st.stakeMore, 0)), gap = ws.gap * st.area;   // Порубежник: more stakes a row
          stakePlant(s, w, ws, ux, uy, D, n, gap);
          if (st.stakeTwin > 0 && tgt != null) {   // Порубежник: a second row under the nearest walker the first row doesn't reach
            double tx = tgt.x, ty = tgt.y + tgt.r * 0.6, clear = n * gap / 2 + STAKE.twinGap;
            Foe t2 = null; double d2 = ws.reach * st.area;
            forEnemiesNear(s, h.x, fy, d2, e => {
              if (e == tgt || !stakeWalker(e)) return;
              var ey = e.y + e.r * 0.6;
              if (Hypot(e.x - tx, ey - ty) < clear) return;
              var d = Hypot(e.x - h.x, ey - fy);
              if (d < d2) { d2 = d; t2 = e; }
            });
            if (t2 != null && d2 > 0) { stakePlant(s, w, ws, (t2.x - h.x) / d2, (t2.y + t2.r * 0.6 - fy) / d2, Max(STAKE.near, d2), n, gap); s.stakeTwins++; }
          }
          var keep = STAKE.rows * (1 + (st.stakeTwin > 0 ? 1 : 0));
          if (s.stakes[0].row <= s.stakeN - keep) s.stakes = s.stakes.FindAll(k => k.row > s.stakeN - keep);
          s.events.Add("stakeup");
        }

        // one row of `n` stakes `gap` apart, `D` out from the hero's feet along (ux, uy), square across that way (Калёный
        // острог's: on an arc round him)
        static void stakePlant(Game s, Weapon w, WNums ws, double ux, double uy, double D, double n, double gap)
        {
          var h = s.hero; var st = s.stats; var fy = h.y + CONFIG.bog.foot;
          double row = ++s.stakeN, a0 = Atan2(uy, ux), da = Min(gap / D, STAKE.arc / Max(1, n - 1));
          for (int i = 0; i < n; i++) {
            double o = i - (n - 1) / 2, a = a0 + o * da, kx = T(ws.arc) ? Cos(a) : ux, ky = T(ws.arc) ? Sin(a) : uy;   // which way is out
            double x = T(ws.arc) ? h.x + kx * D : h.x + ux * D - uy * o * gap;
            double y = T(ws.arc) ? fy + ky * D : fy + uy * D + ux * o * gap;
            s.stakes.Add(new Stake { row = row, i = i, x = x, y = y, t = -i * STAKE.lag, life = ws.life * st.dur, hp = ws.wear, wear = ws.wear, dmg = ws.dmg, rehit = ws.rehit * st.cd, kb = ws.kb,
              src = w.id, hot = T(ws.arc), splinter = Or(ws.splinter, 0), burst = Or(ws.burst, 0) * st.area, rise = Or(ws.rise, 1), ux = kx, uy = ky, up = false, lean = kx < 0 ? -1 : 1, seed = s.rng(), fxAt = 0, dead = false });
          }
          s.stakeRows++;
        }

        // their time: a stake that has stood its `life` is gone, and so is a broken one
        internal static void stakeSystem(Game s, double dt)
        {
          bool gone = false;
          foreach (var k in s.stakes) {
            if (k.dead) { gone = true; continue; }
            k.t += dt;
            if (k.t >= k.life) { k.dead = true; gone = true; }
            else if (!k.up && k.t >= 0) stakeRise(s, k);
          }
          if (gone) s.stakes = s.stakes.FindAll(k => !k.dead);
        }

        // a stake bursts up: every walker standing on it is run through (`rise` × its damage) and thrown out on the far side
        // of the row from the hero
        static void stakeRise(Game s, Stake k)
        {
          k.up = true;
          var src = s.dmgSrc; s.dmgSrc = k.src;
          forEnemiesNear(s, k.x, k.y, STAKE.r + 16, e => {
            if (!stakeWalker(e)) return;
            double foot = e.r * 0.6, R = STAKE.r + foot, fx = e.x - k.x, fy = e.y + foot - k.y;
            if (fx * fx + fy * fy >= R * R) return;
            var along = fx * k.ux + fy * k.uy;
            if (along < R) { e.x += k.ux * (R - along); e.y += k.uy * (R - along); }
            e.stakeAt = s.t + k.rehit; s.stakeRisen++;
            if (!Eq(e.stakeRow, k.row)) { e.stakeRow = k.row; s.stakeFoes++; }
            damageEnemy(s, e, k.dmg * k.rise, k.ux, k.uy, k.kb * 2);
          });
          s.dmgSrc = src;
        }

        // one foe against the stakes: set back out of the nearest it overlaps (a post, or the wall between two side by side),
        // wounded by that stake now and then. A guardian or the Lord doesn't stop: the stake under his feet breaks
        static bool stakePush(Game s, Foe e)
        {
          var S = s.stakes; double foot = e.r * 0.6, R = STAKE.r + foot;
          Stake hk = null; double hnx = 0, hny = 0;
          for (int j = 0; j < S.Count; j++) {
            var a = S[j];
            if (a.dead || a.t < 0) continue;
            var b = j + 1 < S.Count ? S[j + 1] : null; bool wall = b != null && b.row == a.row && b.i == a.i + 1 && !b.dead && b.t >= 0;
            double fx = e.x, fy = e.y + foot, ex = wall ? b.x - a.x : 0, ey = wall ? b.y - a.y : 0, L2 = ex * ex + ey * ey;
            double u = L2 > 1e-9 ? Max(0, Min(1, ((fx - a.x) * ex + (fy - a.y) * ey) / L2)) : 0;
            double px = a.x + ex * u, py = a.y + ey * u, dx = fx - px, dy = fy - py, d2 = dx * dx + dy * dy;
            if (d2 >= R * R) continue;
            var k = wall && u > 0.5 ? b : a;
            if (e.boss) { stakeBreak(s, k, true); continue; }
            var d = Math.Sqrt(d2);
            double nx, ny;
            if (d > 1e-6) { nx = dx / d; ny = dy / d; }
            else { var h = s.hero; nx = wall ? -ey : 1; ny = wall ? ex : 0; var l = Or(Hypot(nx, ny), 1); nx /= l; ny /= l; if ((h.x - px) * nx + (h.y + CONFIG.bog.foot - py) * ny > 0) { nx = -nx; ny = -ny; } }   // right on it: out on the far side from the hero
            e.x = px + nx * R; e.y = py + ny * R - foot;
            if (e.kbx * nx + e.kby * ny < 0) { e.kbx = 0; e.kby = 0; }   // a blow that would knock it through spends itself on the stakes
            hk = k; hnx = nx; hny = ny;
          }
          if (hk == null || e.boss) return false;
          if (!Eq(e.stakeRow, hk.row)) { e.stakeRow = hk.row; s.stakeFoes++; }
          if (s.t < Or(e.stakeAt, 0) || hk.dead) return true;
          e.stakeAt = s.t + hk.rehit;
          var src = s.dmgSrc; s.dmgSrc = hk.src;
          damageEnemy(s, e, hk.dmg, hnx, hny, hk.kb);
          s.dmgSrc = src;
          s.stakeHits++;
          if (s.t >= hk.fxAt) { hk.fxAt = s.t + STAKE.fxGap; addFx(s, new Fx { type = "stakehit", x = hk.x + hnx * STAKE.r, y = hk.y + hny * STAKE.r, fire = hk.hot, t = 0, life = 0.3 }); s.events.Add("stakehit"); }
          if (--hk.hp <= 0) stakeBreak(s, hk, false);
          return true;
        }

        // a stake breaks: chips fly, and a red-hot one (Калёный острог) bursts, wounding all round it
        static void stakeBreak(Game s, Stake k, bool trod)
        {
          if (k.dead) return;
          k.dead = true; s.stakeBroken++; if (trod) s.stakeTrod++;
          addFx(s, new Fx { type = "stakebreak", x = k.x, y = k.y, fire = k.hot, side = k.lean, seed = k.seed, t = 0, life = 0.5 });
          s.events.Add("stakebreak");
          if (!T(k.splinter)) return;
          var src = s.dmgSrc; s.dmgSrc = k.src;
          forEnemiesNear(s, k.x, k.y, k.burst + 8, e => {
            if (e.dead || e.prop || T(e.sleep) || T(e.under)) return;
            double dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, d = Hypot(dx, dy);
            if (d > k.burst + e.r * 0.6) return;
            damageEnemy(s, e, k.dmg * k.splinter, dx / Or(d, 1), dy / Or(d, 1), k.kb * 2);
            s.stakeSplint++;
          });
          s.dmgSrc = src;
          addFx(s, new Fx { type = "splinters", x = k.x, y = k.y, r = k.burst, seed = k.seed, t = 0, life = STAKE.burstFx });
          s.events.Add("splinter");
        }
    }
}
