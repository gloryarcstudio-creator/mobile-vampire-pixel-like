// core.js: Рукавичка (C357): mitFair, mitFit, mitRoom, mitCuff, mitDmg, mittenSystem, mitAim, mitShots, mitCrawl, mitHold, mitPut, mitWay, mitFling, mitOut, mitFly, mitBurst, mitWard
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
        // Рукавичка: s.mitten (MitRun in State.cs), the one he has dropped; those in it are held in `e.lasso`, ph 'mit', and shaken out ph 'mitfly'
        static bool mitFair(Foe e) => swordFair(e) && !e.prop && !T(e.illusion) && e.state != "hide" && e.state != "sky";
        static bool mitFit(Foe e) => lassoable(e, 99) && mitFair(e);   // who may crawl in: a plain foe of any size
        static double mitRoom(Game s, CfgHeroMitten K) => K.room + K.roomPer * (Max(1, s.stats.mitten) - 1);
        static double mitCuff(Game s, CfgHeroMitten K, MitRun M) => K.cuff[0] + (K.cuff[1] - K.cuff[0]) * Min(1, M.n / mitRoom(s, K));
        static double mitDmg(Game s, CfgHeroMitten K) => (K.dmg + K.dmgPer * (Max(1, s.stats.mitten) - 1)) * (1 + K.up * s.t / 60);
        static bool mitDread(Game s, CfgHeroMitten K, Hazard z)   // clewDread with its own `dread`
        {
          if (!flyingShot(z)) return false;
          var h = s.hero; double x = h.x - z.x, y = h.y - z.y, v = Hypot(z.vx, z.vy), a = (x * z.vx + y * z.vy) / v;
          return a > 0 && a < v * K.dread + h.r + z.r && Abs(x * z.vy - y * z.vx) / v < h.r + z.r + 1;
        }
        static void mittenSystem(Game s, double dt)
        {
          var K = CONFIG.hero.mitten; var h = s.hero; var M = s.mitten; double lv = Max(1, s.stats.mitten); bool away = h.hp <= 0 || h.fly != null || (s.shaft != null && T(s.shaft.ride));
          if (s.mitWarm > 0 && (s.mitWarm -= dt) <= 0) { s.mitWarm = 0; if (s.mitPads > 0) s.events.Add("mitcool"); s.mitPads = 0; }
          if (s.mitT > 0 && (s.mitT -= dt) <= 0) { s.mitT = 0; s.events.Add("mitready"); }
          if (M == null) {
            if (s.mitT > 0 || away || s.over || !(s.stats.mitten > 0)) return;
            double n = 0;
            forEnemiesNear(s, h.x, h.y, K.near + 20, e => { if (mitFair(e) && Hypot(e.x - h.x, e.y - h.y) < K.near) n++; });
            var z = s.hazards.Find(o => mitDread(s, K, o));
            if (n < K.need && z == null) return;
            var (x1, y1) = mitAim(s, K, z);
            s.mitT = K.every + K.everyPer * (lv - 1);
            s.mitten = new MitRun { id = ++s.mitN, st = "toss", t = 0, x = h.x, y = h.y, x0 = h.x, y0 = h.y, x1 = x1, y1 = y1, dir = x1 < h.x ? -1 : 1, n = 0, @in = new List<double>(), gap = 0, a = -1, lure = new MitLure { x = x1, y = y1, lureR = 0, pull = 1, stop = K.mouth - 1, rush = K.rush, brawl = true, lured = 0 } };
            mitShots(s, K, s.mitten);
            s.events.Add("mittoss");
            return;
          }
          M.t += dt;
          if (M.st == "fling") { mitFling(s, K, M, dt); return; }
          if (M.st == "toss") {
            double k = Min(1, M.t / K.air);
            M.x = M.x0 + (M.x1 - M.x0) * k; M.y = M.y0 + (M.y1 - M.y0) * k;
            mitShots(s, K, M);
            if (k >= 1) { M.st = "open"; M.t = 0; s.events.Add("mitland"); }
            return;
          }
          bool near = !away && Hypot(M.x - h.x, M.y - h.y) < K.on;
          if (M.st == "open") {
            mitShots(s, K, M);
            if ((M.gap -= dt) <= 0) mitCrawl(s, K, M);
            if (near && M.@in.Count >= K.least) { mitPut(s, K, M, lv); return; }
            if (M.n >= mitRoom(s, K) || M.t >= K.life) {
              if (M.@in.Count == 0) { s.mitEmpty++; addFx(s, new Fx { type = "puff", x = M.x, y = M.y, r = 9, t = 0, life = 0.4 }); s.events.Add("mitempty"); s.mitten = null; return; }
              M.st = "full"; M.t = 0; s.events.Add("mitfull");
            }
            return;
          }
          if (near) mitPut(s, K, M, lv);
          else if (M.t >= K.wait) mitBurst(s, K, M);
        }
        static (double x, double y) mitAim(Game s, CfgHeroMitten K, Hazard z)   // where they stand thickest; or towards whoever has shot at him
        {
          var h = s.hero; var L = new List<Foe>(); Foe best = null; double bn = 0;
          forEnemiesNear(s, h.x, h.y, K.near + 40, e => { if (mitFit(e) && Hypot(e.x - h.x, e.y - h.y) < K.near + 20) L.Add(e); });
          foreach (var e in L) { double n = 0; foreach (var o in L) if (Hypot(o.x - e.x, o.y - e.y) < K.heap) n++; if (n > bn) { bn = n; best = e; } }
          double x = best != null ? best.x - h.x : z != null ? -z.vx : h.dirX, y = best != null ? best.y - h.y : z != null ? -z.vy : h.dirY, d = Or(Hypot(x, y), 1), r = Max(K.toss[0], Min(K.toss[1], best != null ? d : K.toss[1]));
          return (h.x + x / d * r, h.y + y / d * r);
        }
        static void mitShots(Game s, CfgHeroMitten K, MitRun M)   // wool stops an arrow
        {
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - M.x, z.y - M.y) < K.shots) {
            z.dead = true; s.mitShots++;
            addFx(s, new Fx { type = "mitshot", x = z.x, y = z.y, tx = M.st == "toss" ? M.x1 : M.x, ty = M.st == "toss" ? M.y1 : M.y, t = 0, life = 0.26 }); s.events.Add("mitshot");
          }
        }
        static void mitCrawl(Game s, CfgHeroMitten K, MitRun M)   // the nearest to the cuff goes in, whoever has got there
        {
          double x = M.x + M.dir * mitCuff(s, K, M), left = mitRoom(s, K) - M.n, bd = 1e9; Foe o = null;
          forEnemiesNear(s, x, M.y, K.mouth + 24, e => { if (!mitFit(e) || (e.r > K.big && left < 2)) return; double d = Hypot(e.x - x, e.y - M.y) - e.r; if (d < K.mouth && d < bd) { bd = d; o = e; } });
          if (o == null) return;
          o.lasso = new Lasso { ph = "mit", t = 0, x0 = o.x, y0 = o.y, m = M.id, hit = new List<double>() }; o.under = true; o.kbx = o.kby = 0; o.slowT = 0;
          M.gap = K.gap; M.n += o.r > K.big ? 2 : 1; M.@in.Add(o.id); s.mitIn++; s.mitMost = Max(s.mitMost, M.@in.Count);
          s.events.Add("mitin" + Math.Min(7, M.@in.Count - 1));
        }
        static void mitHold(Game s, Foe o, Lasso L)
        {
          var K = CONFIG.hero.mitten; var M = s.mitten;
          if (M == null || M.id != L.m) { o.lasso = null; o.under = false; return; }
          double k = Min(1, L.t / K.into), x = M.x + M.dir * mitCuff(s, K, M) * (1 - k);
          o.x = L.x0 + (x - L.x0) * k; o.y = L.y0 + (M.y - L.y0) * k;
        }
        static void mitPut(Game s, CfgHeroMitten K, MitRun M, double lv)   // on his hand, and out they go
        {
          var h = s.hero; double n = M.@in.Count, hp0 = h.hp;
          h.hp = Min(h.maxHp, h.hp + n * (K.heal + K.healPer * (lv - 1))); s.mitMend += h.hp - hp0;
          M.st = "fling"; M.t = 0; M.gap = 0; s.mitPuts++;
          s.mitWarm = K.warm + K.warmPer * n; s.mitPads = K.pads + Floor(n / K.per);
          h.iframes = Max(h.iframes, K.spare);
          addFx(s, new Fx { type = "mitput", x = M.x, y = M.y, n = n, t = 0, life = 0.5 });
          if (h.hp - hp0 >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(h.hp - hp0), heal = true, t = 0, life = 0.7 });
          s.events.Add("mitput");
        }
        static int mitWay(Game s, CfgHeroMitten K, MitRun M)   // which way to shake the next one out: where most of them stand in its path, not the same way twice running
        {
          var h = s.hero; var L = new List<Foe>(); int best = 0; double bq = -1e9;
          forEnemiesNear(s, h.x, h.y, K.fly + 20, e => { if (mitFair(e)) L.Add(e); });
          for (int i = 0; i < 24; i++) {
            double a = i * PI / 12, ux = Cos(a), uy = Sin(a), q = i == M.a ? -1.5 : 0;
            if (h.moving) q += 0.3 * (ux * h.dirX + uy * h.dirY);
            foreach (var e in L) { double x = e.x - h.x, y = e.y - h.y, f = x * ux + y * uy; if (f > 0 && f < K.fly && Abs(x * uy - y * ux) < e.r + 7) q += e.boss || e.elite ? 2 : 1; }
            if (q > bq + 1e-9) { bq = q; best = i; }
          }
          return best;
        }
        static Foe mitGuest(Game s, MitRun M, double id) => s.enemies.Find(e => e.id == id && !e.dead && e.lasso != null && e.lasso.m == M.id);
        static void mitFling(Game s, CfgHeroMitten K, MitRun M, double dt)
        {
          var h = s.hero;
          M.x = h.x; M.y = h.y;
          if ((M.gap -= dt) > 0) return;
          Foe o = null; while (M.@in.Count > 0 && o == null) { double id = M.@in[0]; M.@in.RemoveAt(0); o = mitGuest(s, M, id); }
          if (o != null) { int i = mitWay(s, K, M); double a = i * PI / 12; M.a = i; M.gap = K.volley; mitOut(s, K, o, Cos(a), Sin(a), K.fly, mitDmg(s, K)); s.events.Add("mitout" + M.@in.Count % 3); }
          if (M.@in.Count == 0) s.mitten = null;
        }
        static double mitEdge(double p, double v, double w) => Abs(v) < 0.01 ? 1e9 : (w - p * Sign(v)) / Abs(v);
        static void mitOut(Game s, CfgHeroMitten K, Foe o, double ux, double uy, double D, double dmg)
        {
          var h = s.hero; double x = s.mitten.x, y = s.mitten.y;
          D = Max(30, Min(D, Min(mitEdge(x - h.x, ux, s.view.w / 2 - 10), mitEdge(y - h.y, uy, s.view.h / 2 - 10))));   // in sight, all the way
          o.x = x; o.y = y; o.state = null;
          o.lasso = new Lasso { ph = "mitfly", t = 0, air = D / K.v, x0 = x, y0 = y, x1 = x + ux * D, y1 = y + uy * D, ux = ux, uy = uy, dmg = dmg, m = s.mitten.id, hit = new List<double>() };
        }
        static void mitFly(Game s, Foe o, Lasso L)
        {
          var K = CONFIG.hero.mitten; double k = Min(1, L.t / L.air), k0 = s.kills; var src = s.dmgSrc; var B = new List<Foe>();
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
          s.dmgSrc = null;
          forEnemiesNear(s, o.x, o.y, o.r + K.pad + 24, m => { if (m != o && mitFair(m) && !L.hit.Contains(m.id) && Hypot(m.x - o.x, m.y - o.y) < o.r + m.r + K.pad) B.Add(m); });
          foreach (var m in B) {
            double x = m.x - o.x, y = m.y - o.y, side = y * L.ux - x * L.uy >= 0 ? 1 : -1;
            L.hit.Add(m.id); s.mitHit++;
            if (!m.boss) m.luchT = Max(Or(m.luchT, 0), K.daze * (m.elite ? 0.5 : 1));
            damageEnemy(s, m, L.dmg * K.share, L.ux * 0.5 - L.uy * side * 0.85, L.uy * 0.5 + L.ux * side * 0.85, K.kb);
            addFx(s, new Fx { type = "goatbowl", x = m.x - x * 0.4, y = m.y - y * 0.4, nx = -L.uy * side, ny = L.ux * side, k = L.hit.Count % 5, t = 0, life = 0.32 });
          }
          if (B.Count > 0) s.events.Add("mithit" + L.hit.Count % 3);
          s.mitBest = Max(s.mitBest, L.hit.Count);
          if (k >= 1) {
            o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), K.daze);
            damageEnemy(s, o, L.dmg, L.ux, L.uy, 30);
            addFx(s, new Fx { type = "puff", x = L.x1, y = L.y1, r = o.r + 3, t = 0, life = 0.35 });
            s.events.Add("mitdrop");
          }
          s.dmgSrc = src; s.mitKills += s.kills - k0;
        }
        static void mitBurst(Game s, CfgHeroMitten K, MitRun M)   // no seam holds that long
        {
          var L = new List<Foe>(); foreach (double id in M.@in) { var o = mitGuest(s, M, id); if (o != null) L.Add(o); }
          int n = L.Count;
          for (int i = 0; i < n; i++) { double a = (i + 0.5) / n * PI * 2; mitOut(s, K, L[i], Cos(a), Sin(a), K.@out, mitDmg(s, K) * K.loose); }
          s.mitBursts++;
          addFx(s, new Fx { type = "mitburst", x = M.x, y = M.y, r = K.@out, n = n, t = 0, life = 0.7 });
          s.events.Add("mitburst"); s.mitten = null;
        }
        static void mitWard(Game s, double fx, double fy)   // the warm palm: aside with it, and a slap for whoever stands there
        {
          var h = s.hero; var K = CONFIG.hero.mitten; double x = double.IsNaN(fx) ? h.dirX : fx - h.x, y = double.IsNaN(fx) ? h.dirY : fy - h.y, d = Or(Hypot(x, y), 1), ux = x / d, uy = y / d, k0 = s.kills; var L = new List<Foe>(); var src = s.dmgSrc;
          h.iframes = Max(h.iframes, K.spare); s.mitCaught++;
          if (--s.mitPads <= 0) s.mitWarm = 0;
          forEnemiesNear(s, h.x, h.y, K.slap + 24, e => { double ex = e.x - h.x, ey = e.y - h.y, r = Hypot(ex, ey); if (mitFair(e) && r < K.slap + e.r && ex * ux + ey * uy > r * 0.2) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) { double ex = e.x - h.x, ey = e.y - h.y, r = Or(Hypot(ex, ey), 1); if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1)); damageEnemy(s, e, mitDmg(s, K) * K.palm, ex / r, ey / r, K.kb); }
          s.dmgSrc = src; s.mitHit += L.Count; s.mitKills += s.kills - k0;
          addFx(s, new Fx { type = "mitward", x = h.x, y = h.y, nx = ux, ny = uy, n = s.mitPads, t = 0, life = 0.34 });
          s.events.Add(s.mitPads > 0 ? "mitward" : "mitlast");
        }
    }
}
