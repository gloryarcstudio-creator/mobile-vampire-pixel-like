// core.js: Элита с лаптой (C331): lapBusy, lapStep, lapBat, lapsSystem, lapNear, lapBlow, lapHit, lapReturn, lapPin, lapEnd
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
        static bool lapable(EnemyDef d) => hurlerable(d);   // Элита с лаптой: one that stands on the ground, with something to swing a bat with
        // Элита с лаптой. She throws the ball up (e.lapK s left) and bats it; the ball (s.laps) then keeps its own time, and she stands till it
        // is gone (e.lapId). Scared off, stunned or sunk before the blow she drops it; when it comes back to her so, she misses it
        static bool lapBusy(Foe e) => e.fearT > 0 || e.lost != null || e.under || T(e.blink) || e.dazeT > 0 || e.trapT > 0 || e.gildT > 0 || e.yawnT > 0 || e.napT > 0 || e.combT > 0 || e.frogT > 0 || e.rubT > 0 || e.irisT > 0 || e.jigT > 0 || e.gazeT > 0 || e.quiltN > 0 || e.feastT > 0 || e.turT > 0 || e.depT > 0 || e.sawI > 0 || T(e.net) || e.pile > 0 || e.bub != null;
        static void lapStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero; bool busy = lapBusy(e);
          if (T(e.lapId)) { if (s.laps.Exists(k => k.id == e.lapId)) return; e.lapId = 0; e.lapCd = Tr.every; }
          if (e.lapK > 0) {
            if (busy || h.hp <= 0 || s.over) { e.lapK = 0; e.lapCd = Tr.every / 2; return; }
            if ((e.lapK -= dt) > 0) return;
            e.lapK = 0;
            var k = new LapBall { id = s.nextId++, of = e.id, st = "out", t = 0, dur = 0, x0 = 0, y0 = 0, x1 = 0, y1 = 0, x = e.x, y = e.y, n = 0, to = 0, dmg = e.dmg, by = e.type, hit = new List<double>(), gone = false };
            s.laps.Add(k); e.lapId = k.id; lapBat(s, e, k);
            return;
          }
          if ((e.lapCd -= dt) > 0) return;
          double d = Hypot(h.x - e.x, h.y - e.y);
          if (busy || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || d < Tr.near || d > Tr.far || !inSight(s, e)) { e.lapCd = Tr.retry; return; }
          e.lapK = Tr.toss; s.events.Add("laptoss");
        }
        static void lapBat(Game s, Foe e, LapBall k)   // crack: off it goes, and the ring lights up ahead of the hero
        {
          var Tr = CONFIG.elite.traits["lapta"]; var h = s.hero; double q = Pow(Tr.faster, k.n), wx = s.view.w / 2 - Tr.edge[0], wy = s.view.h / 2 - Tr.edge[1];
          double a = (h.moving ? Atan2(h.dirY, h.dirX) : Atan2(h.y - e.y, h.x - e.x)) + ((k.id + k.n) % 2 != 0 ? Tr.side : -Tr.side);
          k.st = "out"; k.t = 0; k.dur = Tr.fly * q; k.x0 = e.x; k.y0 = e.y; k.hit = new List<double>(); k.to = 0;
          k.x1 = h.x + Max(-wx, Min(wx, Cos(a) * Tr.lead * q)); k.y1 = h.y + Max(-wy, Min(wy, Sin(a) * Tr.lead * q));
          double ex = k.x1 - e.x, ey = k.y1 - e.y, ed = Hypot(ex, ey);
          if (ed > Tr.span) { k.x1 = e.x + ex / ed * Tr.span; k.y1 = e.y + ey / ed * Tr.span; }   // no further from her than that, or they lose sight of each other
          e.lapAt = s.t; s.lapServes++;
          addFx(s, new Fx { type = "lapbat", x = e.x, y = e.y, r = e.r, flip = h.x < e.x, t = 0, life = 0.3 });
          s.events.Add("lapbat" + (int)Min(1, k.n));
        }
        static void lapsSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["lapta"]; var h = s.hero;
          foreach (var k in s.laps.ToArray()) {
            var own = s.enemies.Find(e => e.id == k.of && !e.dead);
            k.t += dt;
            if (k.st == "back" && own != null) { k.x1 = own.x; k.y1 = own.y; }
            if (k.st == "pin") { var o = s.enemies.Find(e => e.id == k.to && !e.dead); if (o != null) { k.x1 = o.x; k.y1 = o.y; } }
            double q = Min(1, k.t / k.dur);
            k.x = k.x0 + (k.x1 - k.x0) * q; k.y = k.y0 + (k.y1 - k.y0) * q;
            if (k.st == "back") foreach (var o in lapNear(s, k, Tr.cut)) if (o != own) lapHit(s, k, o, Tr.foe);
            if (q < 1) continue;
            if (k.st == "out") {
              if (!T(h.fly) && h.hp > 0 && Hypot(k.x1 - h.x, (k.y1 - h.y) / Tr.flat) < Tr.@catch + h.r) { lapReturn(s, k, own); continue; }
              double dx = h.x - k.x1, dy = h.y - k.y1, d = Or(Hypot(dx, dy), 1), far = Min(d, Tr.hopFar);   // he let it fall: it hops on at him
              s.lapLate++; k.st = "hop"; k.t = 0; k.dur = Tr.hop; k.x0 = k.x1; k.y0 = k.y1; k.x1 += dx / d * far; k.y1 += dy / d * far;
              addFx(s, new Fx { type = "lapland", x = k.x0, y = k.y0, k = 0, t = 0, life = 0.4 }); s.events.Add("lapland");
            } else if (k.st == "hop") {
              if (Hypot(k.x1 - h.x, k.y1 - h.y) < Tr.hopR + h.r && !T(h.fly) && h.iframes <= 0 && h.hp > 0 && hurtHero(s, k.dmg * Tr.hurt, k.by, k.x0, k.y0)) s.lapWounds++;
              lapEnd(s, k);
            } else if (k.st == "back") {
              if (own != null && k.n < Tr.need && !lapBusy(own)) { lapBat(s, own, k); continue; }
              if (own != null) {   // a miss: right on the nose
                s.lapOuts++; own.lapId = 0; own.lapCd = Tr.every; own.dazeT = Max(Or(own.dazeT, 0), Tr.daze);
                addFx(s, new Fx { type = "lapout", x = own.x, y = own.y, r = own.r, t = 0, life = 0.8 }); s.events.Add("lapout");
                lapBlow(s, own, own.maxHp * Tr.own, k.x1 - k.x0, k.y1 - k.y0, 0);
              }
              lapPin(s, k);
            } else {   // "pin"
              var o = s.enemies.Find(e => e.id == k.to && !e.dead);
              if (o != null) lapHit(s, k, o, Tr.foe);
              lapPin(s, k);
            }
          }
          if (s.laps.Exists(k => k.gone)) s.laps = s.laps.FindAll(k => !k.gone);
        }
        static List<Foe> lapNear(Game s, LapBall k, double R)
        {
          var L = new List<Foe>(); forEnemiesNear(s, k.x, k.y, R + 14, o => { if (toyHits(o) && !(o.huskHp > 0) && !k.hit.Contains(o.id) && Hypot(o.x - k.x, o.y - k.y) < R + o.r) L.Add(o); });
          L.Sort((p, q) => p.id.CompareTo(q.id)); return L;
        }
        static void lapBlow(Game s, Foe o, double dmg, double dx, double dy, double kb) { var src = s.dmgSrc; double k0 = s.kills, d = Or(Hypot(dx, dy), 1); s.dmgSrc = null; damageEnemy(s, o, dmg, dx / d, dy / d, kb); s.dmgSrc = src; s.lapKills += s.kills - k0; }
        static void lapHit(Game s, LapBall k, Foe o, double share)
        {
          var Tr = CONFIG.elite.traits["lapta"];
          k.hit.Add(o.id); s.lapHits++;
          addFx(s, new Fx { type = "laphit", x = o.x, y = o.y, k = k.hit.Count, t = 0, life = 0.35 });
          s.events.Add("laphit" + Math.Min(3, (k.hit.Count - 1) / 2));
          lapBlow(s, o, Max(Tr.dmg, o.maxHp * share), k.x1 - k.x0, k.y1 - k.y0, Tr.kb);
        }
        static void lapReturn(Game s, LapBall k, Foe own)   // the hero bats it back; if she is gone it flies straight into her crowd
        {
          var Tr = CONFIG.elite.traits["lapta"]; var h = s.hero;
          k.n++; k.hit = new List<double>(); s.lapBacks++;
          addFx(s, new Fx { type = "lapswing", x = h.x, y = h.y, k = k.n, flip = (own != null ? own.x : k.x0) < h.x, t = 0, life = 0.45 });
          s.events.Add("lapback" + (int)Min(1, k.n - 1));
          k.x = k.x1; k.y = k.y1;
          if (own == null) { lapPin(s, k); return; }
          k.st = "back"; k.t = 0; k.x0 = k.x; k.y0 = k.y; k.x1 = own.x; k.y1 = own.y; k.dur = Max(0.22, Hypot(k.x1 - k.x0, k.y1 - k.y0) / Tr.back);
        }
        static void lapPin(Game s, LapBall k)   // on to the nearest it has not struck yet
        {
          var Tr = CONFIG.elite.traits["lapta"];
          if (k.st != "pin") { k.hit = new List<double>(); k.st = "pin"; }
          Foe o = null; double bd = Tr.pinFar;
          if (k.hit.Count < Tr.pin) forEnemiesNear(s, k.x, k.y, Tr.pinFar + 14, q => { if (!toyHits(q) || q.huskHp > 0 || k.hit.Contains(q.id)) return; double d = Hypot(q.x - k.x, q.y - k.y); if (d < bd) { bd = d; o = q; } });
          if (o == null) { lapEnd(s, k); return; }
          k.to = o.id; k.t = 0; k.x0 = k.x; k.y0 = k.y; k.x1 = o.x; k.y1 = o.y; k.dur = Max(0.05, bd / Tr.pinV);
        }
        static void lapEnd(Game s, LapBall k) { k.gone = true; addFx(s, new Fx { type = "lapend", x = k.x, y = k.y, k = 0, t = 0, life = 0.7 }); }
    }
}
