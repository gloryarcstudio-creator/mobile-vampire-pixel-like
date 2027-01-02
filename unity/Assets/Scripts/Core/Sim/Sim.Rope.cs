// core.js: Элита со скакалкой (C376): skpStep, skpMate, skpFree, skpOff, skpAct, skpAt, skpUnder, skpWhip, skpLash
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
        // Элита со скакалкой. e.skpSt: "" no rope; "call" her mate hops to the other end; "turn" it goes round; "knot" she and it are being wound up. e.skpK: s left in the first and the
        // last; e.skpId: her mate, held in `e.lasso`, ph "skp" {t, m her id, x0, y0 whence}; e.skpX, e.skpY: the middle of the rope, she at −half along e.skpUx, e.skpUy, her mate at +half;
        // e.skpQ: how far round it is, 0 and 1 at the ground; e.skpT: s a round; e.skpB: beats; e.skpC: how often he has run under, e.skpAt: at which beat last (once a round counts);
        // e.skpSd: on which side of it he was last (0: neither yet); e.skpHit: struck since; e.skpCd: s till she calls again
        static void skpStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero;
          if (T(e.skpSt)) { if (e.fearT > 0 || T(e.lost) || e.under || T(e.blink) || (e.skpSt != "knot" && Hypot(e.x - (e.skpX - e.skpUx * Tr.half), e.y - (e.skpY - e.skpUy * Tr.half)) > 14)) skpOff(s, e, Tr); return; }   // scared, stolen or carried off
          if ((e.skpCd -= dt) > 0) return;
          double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1), ux = dx / d, uy = dy / d;
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || d > Tr.far || !inSight(s, e)) { e.skpCd = Tr.retry; return; }
          double x = e.x + ux * Tr.half * 2, y = e.y + uy * Tr.half * 2; Foe b = null; double bd = 1e9;
          forEnemiesNear(s, e.x, e.y, Tr.pick, o => { if (o == e || !lassoable(o, 9) || !goatFair(o) || Hypot(o.x - e.x, o.y - e.y) > Tr.pick) return; double q = Hypot(o.x - x, o.y - y); if (q < bd) { bd = q; b = o; } });
          if (b == null) { e.skpCd = Tr.retry; return; }
          b.lasso = new Lasso { ph = "skp", t = 0, m = e.id, x0 = b.x, y0 = b.y }; b.under = true; b.kbx = b.kby = 0;
          e.skpSt = "call"; e.skpK = Tr.call; e.skpId = b.id; e.skpX = e.x + ux * Tr.half; e.skpY = e.y + uy * Tr.half; e.skpUx = ux; e.skpUy = uy; e.skpQ = 0; e.skpT = Tr.beat; e.skpB = 0; e.skpC = 0; e.skpSd = 0; e.skpAt = -1; e.skpHit = false;
          e.kbx = e.kby = 0; s.skpTurns++;
          s.events.Add("skpcall");
        }
        internal static Foe skpMate(Game s, Foe e) { foreach (var o in s.enemies) if (o.id == e.skpId && !o.dead && o.lasso != null && o.lasso.ph == "skp") return o; return null; }
        static void skpFree(Foe o, double daze) { o.lasso = null; o.under = false; if (daze != 0) o.dazeT = Max(Or(o.dazeT, 0), daze); }
        static bool skpHeld(Game s, Foe o, Lasso L) { foreach (var e in s.enemies) if (e.id == L.m && e.skpId == o.id && T(e.skpSt) && !e.dead) return true; return false; }
        static void skpOff(Game s, Foe e, TraitDef Tr)   // she lets go of it, or winds it up
        {
          var o = skpMate(s, e);
          addFx(s, new Fx { type = "skpdrop", x = e.skpX, y = e.skpY, ux = e.skpUx, uy = e.skpUy, r = Tr.half, q = e.skpQ, t = 0, life = 0.5 });
          if (o != null) skpFree(o, 0.6);
          e.skpSt = ""; e.skpCd = Tr.every;
        }
        static void skpAct(Game s, Foe e, double dt)
        {
          var Tr = CONFIG.elite.traits["rope"]; var h = s.hero; var o = skpMate(s, e);
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          e.kbx = e.kby = 0;
          if (o == null) { skpOff(s, e, Tr); return; }
          if (e.skpSt == "knot") {   // together they fly, the rope round and round them
            double q = Min(1, 1 - (e.skpK -= dt) / Tr.knot), l = Tr.half * (1 - q * q) + 5;
            e.x = e.skpX - e.skpUx * l; e.y = e.skpY - e.skpUy * l; o.x = e.skpX + e.skpUx * l; o.y = e.skpY + e.skpUy * l;
            if (e.skpK <= 0) skpLash(s, e, Tr, o);
            return;
          }
          if (e.dazeT > 0 || e.trapT > 0) return;   // stunned: the rope hangs where it is
          double dx = h.x - e.skpX, dy = h.y - e.skpY, d = Or(Hypot(dx, dy), 1), go = Min(Tr.trail * dt, d);
          e.skpX += dx / d * go; e.skpY += dy / d * go;
          e.x = e.skpX - e.skpUx * Tr.half; e.y = e.skpY - e.skpUy * Tr.half;
          double x = e.skpX + e.skpUx * Tr.half, y = e.skpY + e.skpUy * Tr.half;
          if (e.skpSt == "call") {
            double q = Min(1, 1 - (e.skpK -= dt) / Tr.call), u = q * q * (3 - 2 * q);
            o.x = o.lasso.x0 + (x - o.lasso.x0) * u; o.y = o.lasso.y0 + (y - o.lasso.y0) * u;
            if (e.skpK <= 0) { e.skpSt = "turn"; e.skpQ = 0; s.events.Add("skpgo"); }
            return;
          }
          o.x = x; o.y = y;
          skpUnder(s, e, Tr);
          if (e.skpC >= Tr.need) { e.skpSt = "knot"; e.skpK = Tr.knot; s.skpKnots++; s.events.Add("skpknot"); return; }
          if ((e.skpQ += dt / e.skpT) < 1) return;
          e.skpQ -= 1; e.skpB++; skpWhip(s, e, Tr, o);
          e.skpT = Max(Tr.least, e.skpT * Tr.quick);
          if (e.skpB >= Tr.beats || h.hp <= 0 || d > Tr.leave) skpOff(s, e, Tr);
        }
        static (double a, double d) skpAt(Foe e, double ox, double oy) { double x = ox - e.skpX, y = oy - e.skpY; return (x * e.skpUx + y * e.skpUy, y * e.skpUx - x * e.skpUy); }   // along the rope from its middle, and off it to one side
        static void skpUnder(Game s, Foe e, TraitDef Tr)   // has he run under it?
        {
          var h = s.hero; var (a, d) = skpAt(e, h.x, h.y); double m = d >= 0 ? 1 : -1;
          if (T(h.fly) || Abs(a) > Tr.half - 3) { if (m != e.skpSd) e.skpSd = 0; return; }   // round the end does not count
          if (Abs(d) < Tr.arm) return;
          if (T(e.skpSd) && m != e.skpSd && !e.skpHit && e.skpAt != e.skpB) {   // once a round
            e.skpAt = e.skpB; e.skpC++; s.skpJumps++;
            addFx(s, new Fx { type = "skpjump", x = h.x, y = h.y, n = e.skpC, t = 0, life = 0.7 });
            s.events.Add("skpjump" + (int)Min(2, e.skpC - 1));
          }
          e.skpSd = m; e.skpHit = false;
        }
        static void skpWhip(Game s, Foe e, TraitDef Tr, Foe mate)   // down it comes
        {
          var h = s.hero; var src = s.dmgSrc; double k0 = s.kills, nx = -e.skpUy, ny = e.skpUx; var L = new List<Foe>(); var at = skpAt(e, h.x, h.y);
          s.skpBeats++;
          addFx(s, new Fx { type = "skpwhip", x = e.skpX, y = e.skpY, ux = e.skpUx, uy = e.skpUy, r = Tr.half, seed = s.skpBeats * 13 % 97, t = 0, life = 0.4 });
          if (inSight(s, e)) s.events.Add("skpbeat" + (int)(s.skpBeats % 2));
          if (h.iframes <= 0 && !T(h.fly) && h.hp > 0 && Abs(at.d) < Tr.w + h.r * 0.5 && Abs(at.a) < Tr.half - 5 && hurtHero(s, e.dmg * Tr.hurt, e.type, h.x - nx * 6, h.y - ny * 6)) { s.skpHurt++; e.skpHit = true; }
          forEnemiesNear(s, e.skpX, e.skpY, Tr.half + 14, o => { if (o == e || o == mate || !toyHits(o) || o.huskHp > 0) return; var p = skpAt(e, o.x, o.y); if (Abs(p.d) < Tr.w + o.r * 0.7 && Abs(p.a) < Tr.half - 5) L.Add(o); });
          s.dmgSrc = null;
          foreach (var o in L) { if (o.dead) continue; o.dazeT = Max(Or(o.dazeT, 0), Tr.reel); damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.foe), nx, ny, Tr.kb); }
          s.dmgSrc = src; s.skpWhip += L.Count; s.skpKills += s.kills - k0;
        }
        static void skpLash(Game s, Foe e, TraitDef Tr, Foe mate)   // wound up to the ears, and the loose ends lash out
        {
          double x = e.skpX, y = e.skpY, k0 = s.kills; var src = s.dmgSrc; var L = new List<Foe>();
          skpFree(mate, 1); e.skpSt = "";
          forEnemiesNear(s, x, y, Tr.r + 14, o => { if (o != e && o != mate && (toyHits(o) || (o.boss && !o.dead && !o.under)) && !(o.huskHp > 0) && Hypot(o.x - x, o.y - y) < Tr.r + o.r) L.Add(o); });
          s.skpHits += L.Count; s.skpBest = Max(s.skpBest, L.Count);
          addFx(s, new Fx { type = "skplash", x = x, y = y, r = Tr.r, n = L.Count, seed = e.id % 97, t = 0, life = 0.7 });
          s.events.Add("skplash");
          s.dmgSrc = null;
          foreach (var o in L) {
            if (o.dead) continue;
            if (o.boss) { s.skpBossed++; damageEnemy(s, o, e.maxHp * Tr.boss, 0, 0, 0); continue; }
            double dx = o.x - x, dy = o.y - y, d = Or(Hypot(dx, dy), 1);
            o.dazeT = Max(Or(o.dazeT, 0), Tr.reel); damageEnemy(s, o, Max(Tr.hard, o.maxHp * Tr.lash), dx / d, dy / d, Tr.kb);
          }
          if (!mate.dead) damageEnemy(s, mate, mate.maxHp * Tr.mate, e.skpUx, e.skpUy, Tr.kb);
          e.dazeT = Max(Or(e.dazeT, 0), Tr.daze); e.skpCd = Tr.daze + Tr.every;
          if (!e.dead) { s.pureHit = true; damageEnemy(s, e, e.maxHp * Tr.own, 0, 0, 0); }
          s.dmgSrc = src; s.skpKills += s.kills - k0;
        }
    }
}
