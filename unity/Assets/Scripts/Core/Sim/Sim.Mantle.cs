// core.js: Элита в мантии (C349): mantable, mntPile, mntRope, mntSpot, mntStep, mntSlip, mntPull, mantleSystem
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
        static bool mantable(EnemyDef d) => toyable(d);   // Элита в мантии: one that simply walks at the hero, her train after her
        // Элита в мантии. e.mntP: the train, points {x, y} from her shoulders to its hem, e.mntL apart at most. e.mntSt: "" it trails after her; "wind" she has stopped and
        // gathers it up, e.mntUx, e.mntUy: where it will go; "roll" it runs out; "lie" it lies there, her court on it. e.mntK: s left in that; e.mntIn: the hero stands on it as
        // it is, he must step off first; e.mntHit: it has struck him; e.mntOff: it is off her; till e.mntFell she lies. The same mantle on the hero: s.mntT, s.mntL, s.mntP
        static List<MantlePoint> mntPile(TraitDef Tr, double x, double y) { var P = new List<MantlePoint>(); for (int i = 0; i < Tr.n; i++) P.Add(new MantlePoint { x = x, y = y }); return P; }
        static void mntRope(List<MantlePoint> P, double x, double y, double L)   // its first point goes where its wearer does, the rest are dragged after
        {
          P[0].x = x; P[0].y = y;
          for (int i = 1; i < P.Count; i++) { double dx = P[i].x - P[i - 1].x, dy = P[i].y - P[i - 1].y, d = Hypot(dx, dy); if (d > L) { P[i].x = P[i - 1].x + dx / d * L; P[i].y = P[i - 1].y + dy / d * L; } }
        }
        internal static (double d, double x, double y) mntSpot(List<MantlePoint> P, double x, double y, int from)   // the nearest place of the cloth, from point `from` on: how far, where
        {
          double bd = double.PositiveInfinity, bx = 0, by = 0;
          for (int i = from; i < P.Count - 1; i++) {
            var a = P[i]; double ex = P[i + 1].x - a.x, ey = P[i + 1].y - a.y, l2 = ex * ex + ey * ey, q = l2 > 0 ? Max(0, Min(1, ((x - a.x) * ex + (y - a.y) * ey) / l2)) : 0;
            double px = a.x + ex * q, py = a.y + ey * q, d = Hypot(x - px, y - py);
            if (d < bd) { bd = d; bx = px; by = py; }
          }
          return (bd, bx, by);
        }
        static void mntStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          if (e.mntOff) return;
          var h = s.hero; var P = e.mntP; bool busy = lapBusy(e);
          e.mntK -= dt;
          if (busy && T(e.mntSt)) { e.mntSt = ""; e.mntCd = Tr.every; }
          if (e.mntSt == "wind") {
            e.mntL = Tr.seg * Max(0, e.mntK - Tr.wind * 0.5) / (Tr.wind * 0.5);
            mntRope(P, e.x, e.y, e.mntL);
            if (e.mntK <= 0) { e.mntSt = "roll"; e.mntK = Tr.roll; e.mntHit = false; s.mntLays++; s.events.Add("mntroll"); }
            return;
          }
          if (e.mntSt == "roll") {
            double q = Min(1, 1 - e.mntK / Tr.roll);
            e.mntL = Tr.len * q / (Tr.n - 1);
            for (int i = 0; i < P.Count; i++) { P[i].x = e.x + e.mntUx * e.mntL * i; P[i].y = e.y + e.mntUy * e.mntL * i; }
            if (!e.mntHit && h.iframes <= 0 && h.fly == null && h.hp > 0 && mntSpot(P, h.x, h.y, 0).d < Tr.half + h.r) { e.mntHit = true; if (hurtHero(s, e.dmg * Tr.hurt, e.type, e.x, e.y)) s.mntHits++; }
            e.mntIn = true;
            if (e.mntK <= 0) { e.mntSt = "lie"; e.mntK = Tr.lie; s.events.Add("mntlie"); }
            return;
          }
          if (e.mntSt == "lie") {
            var c = P[(int)Tr.n >> 1];
            P[0].x = e.x; P[0].y = e.y;
            forEnemiesNear(s, c.x, c.y, Tr.len / 2 + Tr.call + 14, o => {   // her court gets onto it and runs along it, then at him
              if (o == e || !toyHits(o)) return;
              var w = mntSpot(P, o.x, o.y, 0);
              if (w.d > Tr.call) return;
              if (w.d > 2 && Hypot(o.x - h.x, o.y - h.y) > Tr.leap) { double k = Min(1, Tr.draw * dt / w.d); o.x += (w.x - o.x) * k; o.y += (w.y - o.y) * k; }
              if (w.d < Tr.half + o.r) o.mntRush = s.t + 0.1;
            });
            if (e.mntK <= 0) { e.mntSt = ""; e.mntCd = Tr.every; s.events.Add("mntback"); }
          } else {
            e.mntL = Max(Tr.seg, e.mntL - Tr.reel / (Tr.n - 1) * dt);
            mntRope(P, e.x, e.y, e.mntL);
            if ((e.mntCd -= dt) <= 0) {
              double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1);
              if (busy || T(e.state) || h.hp <= 0 || h.fly != null || s.over || d < Tr.near || d > Tr.far || !inSight(s, e)) e.mntCd = Tr.retry;
              else { e.mntSt = "wind"; e.mntK = Tr.wind; e.mntUx = dx / d; e.mntUy = dy / d; e.kbx = e.kby = 0; s.events.Add("mntwind"); return; }
            }
          }
          if (h.fly != null || h.hp <= 0 || s.over) return;
          if (mntSpot(P, h.x, h.y, 1).d >= Tr.half + Tr.touch) e.mntIn = false;
          else if (!e.mntIn && (h.moving || h.dashT > 0)) mntPull(s, e, Tr);
        }
        static void mntSlip(Game s, Foe o, double t, double dmg, double ux, double uy, double kb)   // off its feet
        {
          o.dazeT = Max(Or(o.dazeT, 0), t);
          if (beadFit(o)) o.downT = o.downL = t;
          addFx(s, new Fx { type = "mntslip", x = o.x, y = o.y, ux = ux, uy = uy, seed = o.id % 97, t = 0, life = 0.45 });
          damageEnemy(s, o, dmg, ux, uy, kb);
        }
        static void mntPull(Game s, Foe e, TraitDef Tr)   // his foot on it: out it goes from under them all, and off her shoulders
        {
          var h = s.hero; var P = e.mntP; var src = s.dmgSrc; double k0 = s.kills, ux = -e.mntUx, uy = -e.mntUy; var L = new List<Foe>(); var w = mntSpot(P, h.x, h.y, 1);
          foreach (var o in s.enemies) if (o != e && toyHits(o) && !(o.huskHp > 0) && mntSpot(P, o.x, o.y, 0).d < Tr.half + o.r) L.Add(o);
          e.mntOff = true; e.mntSt = ""; e.mntIn = false; s.mntPulls++; s.mntFell += L.Count; s.mntBest = Max(s.mntBest, L.Count);
          addFx(s, new Fx { type = "mntpull", x = w.x, y = w.y, x1 = e.x, y1 = e.y, r = e.r, seed = e.id % 97, t = 0, life = 0.6 });
          s.events.Add("mntpull"); if (L.Count > 0) s.events.Add("mntfall" + Math.Min(2, (L.Count - 1) / 3));
          s.mntT = Tr.wear; s.mntL = e.mntL; s.mntP = new List<MantlePoint>(); for (int i = P.Count - 1; i >= 0; i--) s.mntP.Add(new MantlePoint { x = P[i].x, y = P[i].y });
          s.dmgSrc = null;
          foreach (var o in L) { o.mntAt = s.t + Tr.daze - Tr.again; mntSlip(s, o, Tr.daze, Max(Tr.dmg, o.maxHp * Tr.foe), ux, uy, Tr.kb); }   // (not to slip again before they are up)
          e.dazeT = Max(Or(e.dazeT, 0), Tr.fell); e.mntFell = s.t + Tr.fell; e.kbx = e.kby = 0;
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * Tr.own, 0, 0, 0);
          s.dmgSrc = src; s.mntKills += s.kills - k0;
        }
        static void mantleSystem(Game s, double dt)   // …and now it trails after him
        {
          var Tr = CONFIG.elite.traits["mantle"]; var h = s.hero; var P = s.mntP; var src = s.dmgSrc; double k0 = s.kills; var L = new List<Foe>();
          if ((s.mntT -= dt) <= 0) { s.mntT = 0; s.events.Add("mntgone"); return; }
          s.mntL = Max(Tr.seg, s.mntL - Tr.reel / (Tr.n - 1) * dt);
          mntRope(P, h.x, h.y, s.mntL);
          if (h.fly != null || s.over) return;
          var c = P[(int)Tr.n >> 1];
          forEnemiesNear(s, c.x, c.y, s.mntL * Tr.n / 2 + 20, o => { if (toyHits(o) && !(o.huskHp > 0) && !(s.t - o.mntAt < Tr.again) && mntSpot(P, o.x, o.y, 1).d < Tr.half + o.r * 0.5) L.Add(o); });
          L.Sort((p, q) => p.id.CompareTo(q.id));
          s.dmgSrc = null;
          foreach (var o in L) {
            double dx = o.x - h.x, dy = o.y - h.y, d = Or(Hypot(dx, dy), 1);
            o.mntAt = s.t; s.mntTrips++;
            s.events.Add("mntslip" + (int)(s.mntTrips % 3));
            mntSlip(s, o, Tr.slip, Max(Tr.tripMin, o.maxHp * Tr.trip), dx / d, dy / d, 0);
          }
          s.dmgSrc = src; s.mntKills += s.kills - k0;
        }
    }
}
