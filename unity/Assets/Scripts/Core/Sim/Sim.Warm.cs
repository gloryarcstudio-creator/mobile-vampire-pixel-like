// core.js: испытание «Холодно — горячо» (C404): wrmOn, wrmSpot, wrmBand, wrmPace, wrmArms, wrmGlow, wrmSinge, wrmSystem, wrmFind, wrmFreeze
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
        // «Холодно — горячо»: s.wrm (WarmSearch in State.cs): "hide" he counts, "seek" he looks for the stone, "out" found, "ice" he was too late. e.wrmT of a foe: till when it does not jump again
        static bool wrmOn(Game s) => chMod(s, "wrm", 0, Max) > 0;
        static double[] wrmSpot(Game s)   // somewhere about him, on firm ground, inside the ring of «Тесный круг»
        {
          var C = CONFIG.wrm; var h = s.hero; double r = closingOn(s) ? closeRing(s.t + C.time).r - 16 : 0;
          for (int i = 0; i < 24; i++) {
            double a = bogHash(s.bogSeed, 8800 + s.wrmId, i * 2) * PI * 2, d = C.from + bogHash(s.bogSeed, 8800 + s.wrmId, i * 2 + 1) * (C.to - C.from), x = h.x + Cos(a) * d, y = h.y + Sin(a) * d;
            if (bogAt(s, x, y) != null || T(r) && Hypot(x - s.closeX, y - s.closeY) > r || s.chmP.Exists(p => Hypot(p.x - x, p.y - y) < 40)) continue;
            return new[] { x, y };
          }
          return null;
        }
        static double wrmBand(double q) { double b = 0; foreach (var v in CONFIG.wrm.band) if (q >= v) b++; return b; }
        static double wrmPace(Game s)   // stiff with cold, or light on his feet
        {
          var C = CONFIG.wrm; var R = s.wrm;
          return s.wrmIce > s.t ? C.stiff : s.wrmHot > s.t ? C.pace : R != null && R.st == "seek" && R.q < C.mild ? 1 - C.chill * (C.mild - R.q) / C.mild : 1;
        }
        static double wrmArms(Game s) { var C = CONFIG.wrm; var R = s.wrm; return 1 - C.stall * (s.wrmIce > s.t ? 1 : !(s.wrmHot > s.t) && R != null && R.st == "seek" && R.q < C.mild ? (C.mild - R.q) / C.mild : 0); }   // his fingers freeze: how fast his weapons are
        internal static double wrmGlow(double q) { var C = CONFIG.wrm; return C.glow[0] + (C.glow[1] - C.glow[0]) * Max(0, Min(1, (q - C.hot) / (1 - C.hot))); }
        static void wrmSinge(Game s, double q, double dt)   // the ground smoulders round him
        {
          var C = CONFIG.wrm; var h = s.hero; if ((s.wrmK -= dt) > 0) return;
          s.wrmK = C.tick; double r = wrmGlow(q); var N = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, r + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && Hypot(e.x - h.x, e.y - h.y) < r + e.r) N.Add(e); });
          if (N.Count == 0) return;
          var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null; s.softHit = true;
          foreach (var e in N) { s.wrmSinged++; damageEnemy(s, e, C.singe * enemyHpMul(s), 0, 0, 0); }
          s.softHit = false; s.dmgSrc = src; s.wrmKills += s.kills - k0;
        }
        static void wrmSystem(Game s, double dt)
        {
          var C = CONFIG.wrm; var h = s.hero; var R = s.wrm;
          if (s.wrmHot > s.t && h.hp > 0) wrmSinge(s, 1, dt);
          if (R == null) {
            if (s.t < s.wrmT || !wrmOn(s) || s.knt != null || s.hdg != null || crkBusy(s) || uzdBusy(s) || uzdOn(s) || !mortarFree(s)) return;
            s.wrm = new WarmSearch { id = ++s.wrmId, st = "hide", t = 0, x = h.x, y = h.y, q = C.mild, p = C.mild, b = 2, k = 0, L = new List<double>(), lx = h.x, ly = h.y, w = -1, wt = 0 };
            s.events.Add("wrmhide");
            return;
          }
          if (s.knt != null || s.hdg != null || krvIn(s) || crkBusy(s) || !mortarFree(s)) return;   // he has other things on his mind: the clock waits
          R.t += dt; R.wt += dt;
          if (R.st == "hide") {
            if (R.t < C.hide) return;
            var at = wrmSpot(s); if (at == null) { s.wrm = null; s.wrmT = s.t + C.again; return; }
            R.x = at[0]; R.y = at[1];
          }
          double d = Hypot(h.x - R.x, h.y - R.y); if (d > C.reach && R.st == "seek") { R.x = h.x + (R.x - h.x) / d * C.reach; R.y = h.y + (R.y - h.y) / d * C.reach; d = C.reach; }
          double q = 1 - Max(0, Min(1, (d - C.take) / (C.reach - C.take)));
          if (R.st == "hide") { R.st = "seek"; R.t = 0; R.q = R.p = q; R.b = wrmBand(q); R.w = 6; R.wt = 0; R.lx = h.x; R.ly = h.y; s.events.Add("wrmgo"); return; }
          if (R.st != "seek") { if (R.t >= C.show) { s.wrm = null; s.wrmT = s.t + C.rest; } return; }
          R.q = q; R.p += (q - R.p) * Min(1, dt * 3);
          if ((R.k -= dt) <= 0) { R.k = C.beat[0] + (C.beat[1] - C.beat[0]) * q; s.events.Add("wrmtick" + (int)R.b); }   // a tick, the quicker the warmer
          double b = Max(wrmBand(q), Min(R.b, wrmBand(q + C.slack)));
          if (b != R.b) { bool up = b > R.b; R.b = b; R.w = up ? (b < 3 ? 2 : b) : b > 1 ? 5 : b; R.wt = 0; s.events.Add((up ? "wrmup" : "wrmdn") + (int)b); }
          if (Hypot(h.x - R.lx, h.y - R.ly) >= C.step) { R.L.Add(h.x); R.L.Add(h.y); R.L.Add(q); R.lx = h.x; R.ly = h.y; if (R.L.Count > C.prints * 3) R.L.RemoveRange(0, 3); }
          for (int i = 0; i < s.enemies.Count; i++) {
            var e = s.enemies[i]; if (e.dead || e.boss || e.elite || e.wrmT > s.t || !(Abs(e.x - R.x) < C.hop) || !(Abs(e.y - R.y) < C.hop) || !vltFit(e)) continue;   // one of them has trodden on it
            double x = e.x - R.x, y = e.y - R.y, l = Or(Hypot(x, y), 1); var src = s.dmgSrc; e.wrmT = s.t + C.hopCd; s.wrmHops++; addFx(s, new Fx { type = "wrmhop", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.5 }); s.events.Add("wrmhop");
            s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * C.scald, x / l, y / l, 60); s.dmgSrc = src;
          }
          if (q >= C.hot && !(s.wrmHot > s.t)) wrmSinge(s, q, dt);
          if (d < C.take) wrmFind(s, R);
          else if (R.t >= C.time) wrmFreeze(s, R);
        }
        static void wrmFind(Game s, WarmSearch R)   // here it is!
        {
          var C = CONFIG.wrm; var h = s.hero; var N = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          s.wrmSum += R.t; R.st = "out"; R.t = 0; R.q = R.p = 1; R.b = 4; R.w = 7; R.wt = 0; s.wrmFound++; s.wrmRow++; s.wrmBest = Max(s.wrmBest, s.wrmRow); s.wrmHot = s.t + C.thaw; s.wrmIce = 0; s.wrmK = C.tick;
          addFx(s, new Fx { type = "wrmflare", x = R.x, y = R.y, r = C.blast, seed = R.id % 97, t = 0, life = 0.8 }); s.events.Add("wrmfind");
          forEnemiesNear(s, R.x, R.y, C.blast + 14, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && Hypot(e.x - R.x, e.y - R.y) < C.blast + e.r) N.Add(e); });
          s.dmgSrc = null;
          foreach (var e in N) { double x = e.x - R.x, y = e.y - R.y, l = Or(Hypot(x, y), 1); s.wrmHit++; s.pureHit = true; damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * C.crush) * (e.boss ? C.big : e.elite ? C.tough : 1), x / l, y / l, e.boss ? 0 : C.kb * (e.elite ? 0.4 : 1)); }
          s.dmgSrc = src; s.wrmKills += s.kills - k0;
          foreach (var g in s.gems) if (!g.mag && Hypot(g.x - R.x, g.y - R.y) < C.sweep) { g.mag = true; g.age = 0; s.wrmGems++; }
          double v = h.hp > 0 ? Max(0, Min(h.maxHp - h.hp, C.mend)) : 0; h.hp += v; s.wrmMend += v;
          addGold(s, C.gold * Min(C.row, s.wrmRow));
        }
        static void wrmFreeze(Game s, WarmSearch R)   // too late
        {
          var C = CONFIG.wrm; var h = s.hero;
          R.st = "ice"; R.t = 0; R.w = 0; R.wt = 0; s.wrmLost++; s.wrmRow = 0; s.wrmIce = s.t + C.numb;
          addFx(s, new Fx { type = "wrmfroze", x = h.x, y = h.y, t = 0, life = 0.7 }); addFx(s, new Fx { type = "wrmout", x = R.x, y = R.y, t = 0, life = C.show }); s.events.Add("wrmfreeze");
          hurtHero(s, C.hurt + C.perMin2 * s.t / 60, "wrm", h.x, h.y);
        }
    }
}
