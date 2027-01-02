// core.js: Элита-несмеяна (C394): wepLies, wepFit, wepStep, wepSystem, wepSkid, wepTrip, wepLaugh, wepAct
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
        // Элита-несмеяна. s.wepPuds: her tears (WepPud in State.cs). e.wepSt: "" | "cry" while any of hers lie about | "fun" she laughs on her back | "wail" she draws breath; e.wepCd: s till she weeps again; e.wepK: s in this state yet; e.wepJ: how
        // cheerful she is, of e.wepNd. A foe that slipped: e.wepS: s it slides yet, e.wepUx, e.wepUy the way, e.wepG how deep in the row, e.wepF how many it may take along, till e.wepUp it keeps its feet; till e.wepHa it laughs with her. The hero:
        // s.wepT s he skids yet along s.wepUx, s.wepUy, till s.wepUp he keeps his feet
        internal static bool wepLies(Foe e) => e.wepSt == "fun" || e.wepSt == "wail";
        static bool wepFit(Game s, Foe o) => toyHits(o) && beadFit(o) && !(o.huskHp > 0) && !(o.riseT > 0) && !(o.wepUp > s.t);
        static bool wepHas(Game s, Foe e) { foreach (var p in s.wepPuds) if (p.of == e.id) return true; return false; }
        static Foe wepOwner(Game s, double of) { foreach (var q in s.enemies) if (q.id == of && !q.dead) return q; return null; }
        static void wepStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          if (wepLies(e)) return;
          var h = s.hero;
          if (e.wepSt == "cry") {
            if (e.wepJ >= e.wepNd) { if (!T(e.state)) wepLaugh(s, e, Tr); return; }
            if (wepHas(s, e) || T(e.state) || lapBusy(e)) return;
            if (e.wepJ >= e.wepNd / 2 || !inSight(s, e) || h.hp <= 0) { e.wepSt = ""; e.wepCd = Tr.every; s.wepCalm++; return; }   // she sniffs, and that is that
            e.wepSt = "wail"; e.wepK = Tr.wind; e.kbx = e.kby = 0; s.events.Add("wepgasp");
            return;
          }
          if ((e.wepCd -= dt) > 0) return;
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || Hypot(h.x - e.x, h.y - e.y) > Tr.far || !inSight(s, e) || s.wepPuds.Count > 0) { e.wepCd = Tr.retry; return; }
          double a = Atan2(e.y - h.y, e.x - h.x), m = e.id % 2 != 0 ? 1 : -1;
          for (int i = 0; i < Tr.n; i++) { double b = a + m * i * PI * 2 / Tr.n; s.wepPuds.Add(new WepPud { id = s.nextId++, of = e.id, n = i, x = h.x + Cos(b) * Tr.ring, y = h.y + Sin(b) * Tr.ring, sx = e.x, sy = e.y, t = -Tr.air - i * Tr.gap }); }
          e.wepSt = "cry"; e.wepJ = 0; e.wepNd = Round(Tr.need + Tr.needPer * s.t / 60); s.wepGo++; s.wepRow = 0;
          s.events.Add("wepcry");
        }
        static void wepSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["weep"]; var h = s.hero;
          if (s.wepT > 0) {   // he skids, and they go down like ninepins
            var L = new List<Foe>(); forEnemiesNear(s, h.x, h.y, Tr.bowl + h.r + 14, o => { if (Hypot(o.x - h.x, o.y - h.y) < h.r + o.r + Tr.bowl && wepFit(s, o)) L.Add(o); });
            foreach (var o in L) { double x = o.x - h.x, y = o.y - h.y, d = Or(Hypot(x, y), 1), u = x / d + s.wepUx, v = y / d + s.wepUy, w = Or(Hypot(u, v), 1); s.wepBowls++; wepTrip(s, Tr, o, u / w, v / w, 0, s.wepOf); }
          }
          foreach (var p in s.wepPuds) {
            var e = wepOwner(s, p.of); double was = p.t;
            p.t += dt;
            if (e == null) { if (p.t < 0) { p.gone = true; continue; } p.t = Max(p.t, Tr.life - 0.6); }   // she is felled: they dry up
            if (was <= -Tr.air && p.t > -Tr.air && e != null) { p.sx = e.x; p.sy = e.y; if (T(p.n)) s.events.Add("wepdrop"); }
            if (was <= 0 && p.t > 0) { s.wepMade++; addFx(s, new Fx { type = "wepsplash", x = p.x, y = p.y, r = Tr.r, seed = p.id % 97, t = 0, life = 0.5 }); s.events.Add("wepsplat" + (int)(p.n % 4)); }
            if (p.t <= 0) continue;
            if (p.t >= Tr.life) { p.gone = true; continue; }
            var L = new List<Foe>(); forEnemiesNear(s, p.x, p.y, Tr.r + 14, o => { if (Hypot(o.x - p.x, o.y + o.r * 0.5 - p.y) < Tr.r + o.r * 0.3 && wepFit(s, o)) L.Add(o); });
            foreach (var o in L) { double x = h.x - o.x, y = h.y - o.y, d = Or(Hypot(x, y), 1); wepTrip(s, Tr, o, x / d, y / d, 0, p.of); }
            if (!(s.wepT > 0) && !(s.wepUp > s.t) && h.moving && !(h.dashT > 0) && !(h.snareT > 0) && !crkBusy(s) && !uzdBusy(s) && !uzdOn(s) && Hypot(h.x - p.x, h.y + CONFIG.bog.foot - p.y) < Tr.r - 2) { s.wepSkids++; if (e != null && e.wepSt == "cry") e.wepJ += Tr.own; wepSkid(s, Tr, h.dirX, h.dirY, p.of); s.events.Add("wepskid"); }
          }
          if (s.wepPuds.Exists(p => p.gone)) s.wepPuds = s.wepPuds.FindAll(p => !p.gone);
          if (s.t < s.wepTill) for (int i = 0; i < s.enemies.Count; i++) {   // sliding on, it takes others along
            var o = s.enemies[i]; if (!(o.wepS > 0) || o.dead) continue;
            o.wepS -= dt; if (o.wepG >= Tr.chain) continue;
            var L = new List<Foe>(); if (o.wepF > 0) forEnemiesNear(s, o.x, o.y, o.r + 14, q => { if (q != o && Hypot(q.x - o.x, q.y - o.y) < o.r + q.r + 1 && wepFit(s, q)) L.Add(q); });
            foreach (var q in L) if (o.wepF-- > 0) wepTrip(s, Tr, q, o.wepUx, o.wepUy, o.wepG + 1, o.wepOf);
          }
        }
        static void wepSkid(Game s, TraitDef Tr, double x, double y, double of) { s.wepT = Tr.skid; s.wepUx = x; s.wepUy = y; s.wepUp = s.t + Tr.skid + Tr.grip; s.wepOf = of; addFx(s, new Fx { type = "wepskid", x = s.hero.x, y = s.hero.y, ux = x, uy = y, t = 0, life = 0.5 }); }
        static void wepTrip(Game s, TraitDef Tr, Foe o, double ux, double uy, double g, double of)   // up go its heels
        {
          var e = wepOwner(s, of); var src = s.dmgSrc; double k0 = s.kills;
          o.wepUp = s.t + Tr.lie + Tr.again; o.dazeT = Max(Or(o.dazeT, 0), Tr.lie); o.downT = o.downL = Tr.lie; o.wepS = 0.3; o.wepUx = ux; o.wepUy = uy; o.wepG = g; o.wepF = Tr.fan; o.wepOf = of; s.wepTill = s.t + 0.4;
          if (o.state == "cast") { o.state = null; o.actCd = ENEMIES[o.type].ranged.every / 2; }
          s.wepTrips++; if (T(g)) s.wepChain++; s.wepBest = Max(s.wepBest, ++s.wepRow);
          if (e != null && e.wepSt == "cry") e.wepJ++;
          addFx(s, new Fx { type = "weptrip", x = o.x, y = o.y, ux = ux, uy = uy, seed = o.id % 97, t = 0, life = 0.45 });
          s.events.Add("weptrip" + (int)Min(5, e != null ? Floor(e.wepJ / e.wepNd * 5) : 0));
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, o, Max(Tr.tripMin, o.maxHp * Tr.trip), ux, uy, 0); s.dmgSrc = src; s.wepKills += s.kills - k0;
          if (!o.dead) { o.kbx = ux * Tr.slide * 8.4; o.kby = uy * Tr.slide * 8.4; }
        }
        static void wepLaugh(Game s, Foe e, TraitDef Tr)   // he has made the princess laugh
        {
          var src = s.dmgSrc; double n = 0;
          e.wepSt = "fun"; e.wepK = Tr.fun; e.kbx = e.kby = 0; s.wepFun++;
          forEnemiesNear(s, e.x, e.y, Tr.@catch + 14, o => { if (o == e || !toyHits(o) || lapBusy(o) || Hypot(o.x - e.x, o.y - e.y) > Tr.@catch) return; o.dazeT = Tr.giggle; o.wepHa = s.t + Tr.giggle; n++; });
          s.wepGiggles += n;
          addFx(s, new Fx { type = "wepfun", x = e.x, y = e.y, r = Tr.@catch, t = 0, life = 0.8 });
          s.events.Add("wepfun"); addGold(s, Tr.gift);
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * Tr.cut, 0, 0, 0); s.dmgSrc = src;
        }
        static void wepAct(Game s, Foe e, double dt)   // on her back, or drawing breath: no steps, no bites
        {
          var Tr = CONFIG.elite.traits["weep"]; var h = s.hero;
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if ((e.wepK -= dt) > 0) return;
          if (e.wepSt == "wail") {
            s.wepWails++; addFx(s, new Fx { type = "wepwail", x = e.x, y = e.y, r = Tr.wail, seed = e.id % 97, t = 0, life = 0.6 }); s.events.Add("wepwail");
            double x = h.x - e.x, y = h.y - e.y, d = Or(Hypot(x, y), 1);
            if (h.iframes <= 0 && !T(h.fly) && h.hp > 0 && d < Tr.wail && hurtHero(s, e.dmg * Tr.hurt, e.type, e.x, e.y)) { s.wepHits++; if (h.hp > 0 && !crkBusy(s) && !uzdBusy(s) && !uzdOn(s)) wepSkid(s, Tr, x / d, y / d, e.id); }
          } else s.events.Add("wepup");
          e.wepSt = ""; e.wepCd = Tr.every;
        }
    }
}
