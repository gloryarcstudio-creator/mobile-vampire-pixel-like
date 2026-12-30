// core.js: Ухват (C373): uhvFit, uhvOn, uhvSpot, uhvDrop, uhvTake, uhvAct, uhvPlace, uhvHit, uhvAim, uhvFling, uhvFly, uhvOvens, uhvBurn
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
        // Ухват: w.uhv, the fork (see State.cs). Those on it are held in `e.lasso` like one in a noose: ph 'uhv' {m the jab's number, i his place}, then ph 'uhvfly' {t, air, x0, y0, x1, y1, ux, uy,
        // dmg, r, src, full, m the stove he flies into}. e.uhvN the jab that has met him, e.uhvAt when he was last rammed, e.uhvB till when he does not bite (thrust aside)
        // `see`: with no foe so near he waits; `jab` s the thrust; `start`, `grip`: how far from him the horns are as it begins, and as he carries; `turn`, `ease`: how fast it comes round to his
        // way; `half`: how wide the thrust is; `cols`, `gap`, `deep`: those on it stand `cols` abreast; `pad`: the ram reaches so far past them; `again` s between two blows at one foe; `speed`: so
        // fast is × 1, `min` … `max`; `side`: thrust aside, a second; `guard` s without bites; `ready` s a full fork waits; `cone`: how far to either side is `before him`, those elsewhere count `back` as much; `air` s; `fan`; `daze`;
        // `share`: of the blow for those near; `full`, `boss`, `elite`: × the blow, `slam`: at a guardian, of one flung at him; `haste`: he runs so much faster with a load; `poke`: × `cd` when nobody was caught, `rest`: he rests at least so much of it after a throw
        // Садись на лопату: s.uhvOvs, the stoves. Whoever has flown in is held in `e.lasso`: ph 'uhvin' {m the stove's id}. `aside`: it rises no farther off to the side (a phone is narrow); at
        // `shut` s the shutter goes on, at `blow` it breathes on all within `r`; those within are done, a tough one is thrown out; at `gone` it has sunk; `burn` s they burn, `heat` of the blow a
        // tick; a full peel bakes a loaf: `loaf` health
        internal sealed class UhvK { public readonly double see = 58, jab = 0.14, start = 8, grip = 21, turn = 9, ease = 11, half = 8, cols = 3, gap = 9, deep = 8, pad = 6, again = 0.4, speed = 58, min = 0.7, max = 1.8, side = 70, guard = 0.35, ready = 0.5, cone = 0.7, back = 0.4, air = 0.34, fan = 0.26, daze = 0.7, share = 0.7, full = 1.5, boss = 2, slam = 4, elite = 1.4, haste = 1.1, poke = 0.6, rest = 0.4, aside = 62, shut = 0.55, blow = 0.95, gone = 1.7, burn = 2, heat = 0.1, loaf = 2; }
        internal static readonly UhvK UHV = new UhvK();
        static bool uhvFit(Game s, Foe e) => kasFit(e) && !(s.cuf != null && cufWeak(s, e));   // a plain foe on foot; «Цу-е-фа»: those he beats are left to himself
        static List<Foe> uhvOn(Game s, Uhv F) { var L = s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "uhv" && e.lasso.m == F.id); uhvSort(L, e => e.lasso.i, null); return L; }
        static void uhvSort(List<Foe> L, Func<Foe, double> by, Func<Foe, double> then) {   // List.Sort is not stable, the one in core.js is
          for (int i = 1; i < L.Count; i++) {
            var a = L[i]; int j = i; double v = by(a);
            while (j > 0) { double u = by(L[j - 1]) - v; if (u == 0 && then != null) u = then(L[j - 1]) - then(a); if (!(u > 0)) break; L[j] = L[j - 1]; j--; }
            L[j] = a;
          }
        }
        static (double x, double y) uhvSpot(Hero h, Uhv F, int i, int n) {   // the i-th of n: rows of `cols`, the middle one first
          int cols = (int)UHV.cols, row = i / cols, in_ = Math.Min(cols, n - row * cols), j = i % cols; double o = (in_ == 2 ? j - 0.5 : j == 0 ? 0 : j == 1 ? -1 : 1) * UHV.gap, L = F.L + row * UHV.deep, c = Cos(F.a), q = Sin(F.a);
          return (h.x + c * L - q * o, h.y + q * L + c * o);
        }
        static void uhvDrop(Game s, Uhv F) { foreach (var e in uhvOn(s, F)) { e.lasso = null; e.under = false; e.dazeT = Max(Or(e.dazeT, 0), UHV.daze); } F.st = "rest"; F.t = F.n = F.full = 0; }
        static void uhvTake(Game s, Uhv F, Foe e) { e.lasso = new Lasso { ph = "uhv", m = F.id, i = F.n++, t = 0, x0 = e.x, y0 = e.y, hit = new List<double>() }; e.under = true; e.kbx = e.kby = 0; e.slowT = 0; if (F.st == "hold") F.t = Min(F.t, 0.3); s.uhvTaken++; s.events.Add("uhvtake" + Min(4, F.n - 1)); }
        internal static void uhvAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var F = w.uhv ??= new Uhv { st = "rest", t = 0, id = 0, a = 0, v = 0, L = 0, n = 0, full = 0, hx = h.x, hy = h.y }; double vx = (h.x - F.hx) / Or(dt, 1), vy = (h.y - F.hy) / Or(dt, 1), k0 = s.kills, cap = Max(1, ws.count), reach = (UHV.see - 6) * s.stats.area; int n0 = s.gems.Count;
          F.t += dt; F.hx = h.x; F.hy = h.y;
          if (h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.tumT > 0 || h.hp <= 0 || s.kol != null && s.kol.R != null || s.crk != null && T(s.crk.on)) { if (F.st != "rest") uhvDrop(s, F); return; }   // (Колобок lays it down to roll, Горшеня to hide)
          w.cd -= dt;   // it runs while he carries, too
          if (F.st == "rest") {
            if (w.cd > 0) return;
            var t = uhvPrey(s, UHV.see * s.stats.area);
            if (t == null) { w.cd = 0.1; return; }
            F.st = "jab"; F.t = 0; F.id = ++s.uhvSeq; F.a = Atan2(t.y - h.y, t.x - h.x); F.v = 0; F.n = 0; F.full = 0; F.L = UHV.start; w.cd = ws.cd * s.stats.cd;
            s.uhvN++; s.events.Add("uhvjab");
            return;
          }
          double c = Cos(F.a), q = Sin(F.a);
          if (F.st == "jab") {
            double k = Min(1, F.t / UHV.jab), half = UHV.half * Sqrt(s.stats.area); var met = new List<Foe>();
            F.L = UHV.start + (reach - UHV.start) * Sin(k * PI / 2);
            forEnemiesNear(s, h.x, h.y, F.L + 14, e => {
              if (e.uhvN == F.id || !grdFair(e) || e.prop || e.lasso != null) return;
              double x = e.x - h.x, y = e.y - h.y, on1 = x * c + y * q, off = y * c - x * q;
              if (on1 > -4 && on1 < F.L + e.r && Abs(off) < half + e.r) met.Add(e);
            });
            double hx0 = h.x, hy0 = h.y; uhvSort(met, e => (e.x - hx0) * c + (e.y - hy0) * q, e => e.id);
            foreach (var e in met) {
              if (e.dead) continue;
              e.uhvN = F.id;
              if (F.n < Min(cap, ws.grab) && uhvFit(s, e)) uhvTake(s, F, e);
              else uhvHit(s, ws, e, 1, c, q);
            }
            uhvPlace(s, F);
            uhvLoot(s, k0, n0);
            if (k >= 1) { if (F.n > 0) { F.st = "hold"; F.t = 0; } else { F.st = "rest"; F.t = 0; w.cd = ws.cd * s.stats.cd * UHV.poke; } }
            return;
          }
          // he carries them before him, the way he runs
          var on = uhvOn(s, F); int n = on.Count;
          if (n == 0) { uhvDrop(s, F); w.cd = Max(w.cd, ws.cd * s.stats.cd * UHV.rest); return; }
          for (int i = 0; i < n; i++) on[i].lasso.i = i;
          F.n = n;
          if (h.moving || h.dashT > 0) { double d = (Atan2(h.dirY, h.dirX) - F.a) % (PI * 2); if (d > PI) d -= PI * 2; else if (d < -PI) d += PI * 2; F.v = Max(-UHV.turn, Min(UHV.turn, d * UHV.ease)); }
          else F.v = 0;
          F.a += F.v * dt; F.L += (UHV.grip - F.L) * Min(1, 12 * dt);
          s.uhvOn = s.t + 0.05;
          double C = Cos(F.a), Q = Sin(F.a), rows = Ceil(n / UHV.cols), far = F.L + (rows - 1) * UHV.deep + UHV.pad, wide = (Min(n, UHV.cols) - 1) * UHV.gap / 2 + UHV.pad; var near = new List<(double f, double o, Foe e)>();
          bool inBox(double x, double y, double r, out double f, out double o) { f = x * C + y * Q; o = y * C - x * Q; return f > 6 - r && f < far + r && Abs(o) < wide + r; }
          forEnemiesNear(s, h.x, h.y, Hypot(far, wide) + 14, e => { if (!grdFair(e) || e.prop || e.lasso != null) return; if (inBox(e.x - h.x, e.y - h.y, e.r * 0.8, out double f, out double o)) near.Add((f, o, e)); });
          for (int i = 1; i < near.Count; i++) { var a = near[i]; int j = i; while (j > 0 && (near[j - 1].f - a.f > 0 || near[j - 1].f == a.f && near[j - 1].e.id > a.e.id)) { near[j] = near[j - 1]; j--; } near[j] = a; }
          foreach (var (f, o, e) in near) {
            if (e.dead) continue;
            double side = o >= 0 ? 1 : -1;
            if (!e.boss) { e.uhvB = s.t + UHV.guard; if (!e.elite) { e.x -= Q * side * UHV.side * dt; e.y += C * side * UHV.side * dt; } }
            if (s.t - (double.IsNaN(e.uhvAt) ? -9 : e.uhvAt) < UHV.again) continue;
            e.uhvAt = s.t;
            if (F.n < cap && uhvFit(s, e)) { uhvTake(s, F, e); continue; }
            double fast = Hypot(vx - F.v * f * Q, vy + F.v * f * C) / UHV.speed;
            uhvHit(s, ws, e, (1 + ws.heavy * (n - 1)) * Max(UHV.min, Min(UHV.max, fast)), C * 0.5 - Q * side, Q * 0.5 + C * side);
          }
          foreach (var z in s.hazards) if (flyingShot(z)) { if (!inBox(z.x - h.x, z.y - h.y, Or(z.r, 2) + 2, out _, out _)) continue; z.dead = true; s.uhvShots++; s.events.Add("uhvblock"); addFx(s, new Fx { type = "uhvblock", x = z.x, y = z.y, t = 0, life = 0.25 }); }
          uhvPlace(s, F);
          uhvLoot(s, k0, n0);
          if (F.n >= cap) F.full += dt;
          if (F.full >= UHV.ready) uhvFling(s, w, ws, F, 1);
          else if (F.t >= ws.hold * s.stats.dur) uhvFling(s, w, ws, F, 0);
        }
        static void uhvPlace(Game s, Uhv F) {
          var on = uhvOn(s, F); var h = s.hero;
          for (int i = 0; i < on.Count; i++) { var e = on[i]; var L = e.lasso; var (x, y) = uhvSpot(h, F, i, on.Count); double k = Min(1, L.t / 0.12); e.x = L.x0 + (x - L.x0) * k; e.y = L.y0 + (y - L.y0) * k; if (k < 1) { L.x0 = e.x; L.y0 = e.y; } }
        }
        static void uhvHit(Game s, WNums ws, Foe e, double k, double ux, double uy) {
          double l = Or(Hypot(ux, uy), 1);
          s.uhvHits++;
          addFx(s, new Fx { type = "uhvhit", x = e.x - ux / l * e.r, y = e.y - uy / l * e.r, a = Atan2(uy, ux), seed = s.uhvHits % 97, t = 0, life = 0.22 });
          s.events.Add("uhvhit" + s.uhvHits % 3);
          damageEnemy(s, e, ws.dmg * k * (e.boss ? UHV.boss : e.elite ? UHV.elite : 1), ux / l, uy / l, e.boss ? 0 : ws.kb);
        }
        static Foe uhvPrey(Game s, double R) {   // the nearest who fits on it, else the nearest of all
          var h = s.hero; var no = new HashSet<double>(); forEnemiesNear(s, h.x, h.y, R, e => { if (!uhvFit(s, e)) no.Add(e.id); });
          return nearestTo(s, h.x, h.y, R, no, true) ?? nearestTo(s, h.x, h.y, R, null, true);
        }
        static void uhvLoot(Game s, double k0, int n0) {   // those felled since then: what they leave flies to him
          s.uhvKills += s.kills - k0;
          for (int i = n0; i < s.gems.Count; i++) { var g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.uhvGems++; } }
        }
        internal static (double x, double y) uhvAim(Game s, Uhv F, double D) {   // where the crowd is thickest: before him first of all, but if it is far thicker behind, there; a guardian he finds anywhere
          var h = s.hero; var all = new List<(double x, double y, double v)>();
          forEnemiesNear(s, h.x, h.y, D + 26, e => { if (!grdFair(e) || e.prop || e.lasso != null) return; double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1); if (e.boss) all.Insert(0, (x, y, 12)); else if (d > 24) all.Add((x, y, (e.elite ? 2 : 1) * ((x * Cos(F.a) + y * Sin(F.a)) / d > Cos(UHV.cone) ? 1 : UHV.back))); });
          double best = 0, bx = Cos(F.a) * D, by = Sin(F.a) * D;
          int step = Math.Max(1, (int)Ceil(all.Count / 20.0));
          for (int i = 0; i < all.Count; i += step) { var (x, y, _) = all[i]; double n = 0; foreach (var (ox, oy, v) in all) if ((ox - x) * (ox - x) + (oy - y) * (oy - y) < 26 * 26) n += v; if (n > best) { best = n; bx = x; by = y; } }
          return (bx, by);
        }
        static void uhvFling(Game s, Weapon w, WNums ws, Uhv F, double full) {
          var h = s.hero; var on = uhvOn(s, F); int n = on.Count, cols = (int)UHV.cols; double area = s.stats.area; var (ax, ay) = uhvAim(s, F, ws.fling * area); double a = Atan2(ay, ax), D = Hypot(ax, ay);
          var ov = T(ws.oven) ? new UhvOven { id = ++s.uhvOvN, x = h.x + Max(-UHV.aside, Min(UHV.aside, ax)), y = h.y + ay, t = 0, n = 0, st = 0, dmg = 0, r = ws.r * area, src = w.id, full = full } : null; double dmg = ws.cast * (1 + ws.heavy * (n - 1)) * (T(full) ? UHV.full : 1);
          if (ov != null) { ov.dmg = dmg; s.uhvOvs.Add(ov); s.events.Add("uhvoven"); }
          for (int i = 0; i < n; i++) {
            var e = on[i]; double b = a + (i % cols == 0 ? 0 : i % cols == 1 ? -1 : 1) * UHV.fan, d = D + i / cols * 16, x1 = ov != null ? ov.x : h.x + Cos(b) * d, y1 = ov != null ? ov.y : h.y + Sin(b) * d, l = Or(Hypot(x1 - e.x, y1 - e.y), 1);
            e.lasso = new Lasso { ph = "uhvfly", src = w.id, t = 0, air = UHV.air + i * 0.03, x0 = e.x, y0 = e.y, x1 = x1, y1 = y1, ux = (x1 - e.x) / l, uy = (y1 - e.y) / l, dmg = dmg, r = ws.r * area, full = full, m = ov != null ? ov.id : 0, hit = new List<double>() };
          }
          s.uhvFlung += n; s.uhvBest = Max(s.uhvBest, n); if (T(full)) s.uhvFull++;
          addFx(s, new Fx { type = "uhvfling", x = h.x, y = h.y, a = a, n = n, full = full > 0, t = 0, life = 0.3 });
          s.events.Add(T(full) ? "uhvfling1" : "uhvfling0");
          F.st = "rest"; F.t = F.n = F.full = 0; w.cd = Max(w.cd, ws.cd * s.stats.cd * UHV.rest);
        }
        static void uhvFly(Game s, Foe o, Lasso L) {
          double k = Min(1, L.t / L.air);
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
          if (k < 1) return;
          var O = T(L.m) ? s.uhvOvs.Find(v => v.id == L.m) : null;
          if (O != null && O.st == 0) { o.lasso = new Lasso { ph = "uhvin", m = O.id, t = 0, hit = new List<double>() }; O.n++; s.events.Add("uhvin" + Min(4, O.n - 1)); return; }   // into the stove
          var near = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills; int n0 = s.gems.Count;
          o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), UHV.daze);
          forEnemiesNear(s, o.x, o.y, L.r + 14, e => { if (e != o && grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - o.x, e.y - o.y) < L.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = L.src;
          damageEnemy(s, o, L.dmg, L.ux, L.uy, 20); s.uhvHits++;
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - o.x, dy = e.y - o.y, d = Or(Hypot(dx, dy), 1);
            if (!e.boss && !e.elite) e.dazeT = Max(Or(e.dazeT, 0), UHV.daze * 0.5);
            s.uhvHits++; damageEnemy(s, e, L.dmg * UHV.share * (e.boss ? UHV.slam : e.elite ? UHV.elite : 1), dx / d, dy / d, e.boss ? 0 : 60);
          }
          s.dmgSrc = src; uhvLoot(s, k0, n0);
          addFx(s, new Fx { type = "uhvland", x = o.x, y = o.y + o.r * 0.6, r = L.r, full = L.full > 0, seed = o.id % 97, t = 0, life = 0.4 });
          s.events.Add(T(L.full) ? "uhvland1" : "uhvland0");
        }
        static void uhvOvens(Game s, double dt) {
          var h = s.hero;
          foreach (var O in s.uhvOvs) {
            O.t += dt;
            if (O.st == 0 && O.t >= UHV.shut) { O.st = 1; s.events.Add("uhvshut"); }
            if (O.st != 1 || O.t < UHV.blow) continue;
            O.st = 2;
            var src = s.dmgSrc; double k0 = s.kills; int n0 = s.gems.Count; var near = new List<Foe>();
            s.dmgSrc = O.src;
            for (int i = 0; i < s.enemies.Count; i++) { var e = s.enemies[i]; if (!e.dead && e.lasso != null && e.lasso.ph == "uhvin" && e.lasso.m == O.id) {   // baked; one who is not done yet flies out
              e.lasso = null; e.under = false; e.dazeT = Max(Or(e.dazeT, 0), UHV.daze); e.x = O.x + (e.id % 5 - 2) * 5; e.y = O.y + 8 + e.id % 3 * 3; s.uhvHits++;
              damageEnemy(s, e, O.dmg, (e.id % 5 - 2) * 0.3, 1, 60); if (e.dead) s.uhvBaked++; else uhvBurn(e, O);
            } }
            forEnemiesNear(s, O.x, O.y, O.r + 14, e => { if (grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - O.x, e.y - O.y) < O.r + e.r * 0.5) near.Add(e); });
            foreach (var e in near) {
              if (e.dead) continue;
              double dx = e.x - O.x, dy = e.y - O.y, d = Or(Hypot(dx, dy), 1);
              s.uhvHits++; damageEnemy(s, e, O.dmg * UHV.share * (e.boss ? UHV.slam : e.elite ? UHV.elite : 1), dx / d, dy / d, e.boss ? 0 : 90); if (!e.dead) uhvBurn(e, O);
            }
            s.dmgSrc = src; uhvLoot(s, k0, n0);
            if (T(O.full) && h.hp > 0 && h.hp < h.maxHp && chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + UHV.loaf); s.uhvFed += h.hp - was; addFx(s, new Fx { type = "uhvloaf", x = O.x, y = O.y, t = 0, life = 0.6 }); }   // a loaf flies to him
            addFx(s, new Fx { type = "uhvblow", x = O.x, y = O.y, r = O.r, seed = O.id % 97, t = 0, life = 0.55 });
            s.events.Add(T(O.full) ? "uhvblow1" : "uhvblow0");
          }
          if (s.uhvOvs.Exists(O => O.t >= UHV.gone)) s.uhvOvs = s.uhvOvs.FindAll(O => O.t < UHV.gone);
        }
        static void uhvBurn(Foe e, UhvOven O) { if (e.boss || !(e.burnT < UHV.burn) && e.burnT > 0) return; e.burnT = UHV.burn; e.burnDmg = O.dmg * UHV.heat; e.burnSrc = O.src; e.burnAcc = 0; }
    }
}
