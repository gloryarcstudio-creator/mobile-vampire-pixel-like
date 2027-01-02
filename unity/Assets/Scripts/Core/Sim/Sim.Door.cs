// core.js: Элита-привратница (C322): doorStep, doorFit, doorsSystem, doorWalk, doorIn, doorPass, doorOut, doorFade, doorSlam, doorFall
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Элита-привратница. She stands and knocks (e.dorK s left); her pair of doors (s.doors) keeps its own time. Scared off, stunned or
        // sunk before the third knock, she loses it: the chalk fades
        static void doorStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero; bool busy = e.fearT > 0 || e.lost != null || e.under || e.blink != null || e.dazeT > 0 || e.trapT > 0;
          if (e.dorK > 0) {
            if (!busy) { e.dorK = Max(0, e.dorK - dt); return; }
            var p = s.doors.Find(q => q.id == e.dorId);
            e.dorK = 0; e.dorId = 0; e.dorCd = Tr.every / 2;
            if (p != null && !p.open) { s.doors = s.doors.Where(q => q != p).ToList(); doorFade(s, p); }
            return;
          }
          if (T(e.dorId)) { if (s.doors.Any(q => q.id == e.dorId)) return; e.dorId = 0; e.dorCd = Tr.every; }
          if ((e.dorCd -= dt) > 0) return;
          double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1);
          int n = 0; forEnemiesNear(s, e.x, e.y, Tr.call, o => { if (doorFit(o)) n++; });
          if (busy || T(e.state) || h.hp <= 0 || h.fly != null || s.over || d < Tr.near || d > Tr.far || n < Tr.min) { e.dorCd = Tr.retry; return; }
          double ax = e.x, ay = e.y; int best = -1;   // by her, where the crowd is thickest
          for (int i = 0; i < 8; i++) {
            double b = i / 8.0 * PI * 2, x = e.x + Cos(b) * Tr.beside, y = e.y + Sin(b) * Tr.beside; int m = 0;
            forEnemiesNear(s, x, y, 45, o => { if (doorFit(o)) m++; });
            if (m > best) { best = m; ax = x; ay = y; }
          }
          double id = s.nextId++, a = (h.moving ? Atan2(h.dirY, h.dirX) : Atan2(dy, dx)) + (id % 2 != 0 ? Tr.side : -Tr.side), wx = s.view.w / 2 - Tr.edge[0], wy = s.view.h / 2 - Tr.edge[1];
          double bx = h.x + Max(-wx, Min(wx, Cos(a) * Tr.ahead)), by = h.y + Max(-wy, Min(wy, Sin(a) * Tr.ahead));
          s.doors.Add(new Doors { id = id, of = e.id, ax = ax, ay = ay, bx = bx, by = by, t = 0, k = -1, open = false, cd = 0, n = 0 });
          e.dorId = id; e.dorK = Tr.knock;
        }
        // who goes in: a plain walker in the open with nothing else on its mind
        static bool doorFit(Foe o) => huskFit(o) && !(o.huskTo > 0) && !(o.downT > 0);
        static void doorsSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["door"]; var h = s.hero;
          foreach (var k in s.doors.ToList()) {
            if (k.gone) continue;
            k.t += dt;
            if (k.t < Tr.knock) {
              double m = Min(2, Floor(k.t / Tr.knock * 3));
              if (m > k.k) { k.k = m; addFx(s, new Fx { type = "doorknock", x = k.ax, y = k.ay, k = m, t = 0, life = 0.3 }); addFx(s, new Fx { type = "doorknock", x = k.bx, y = k.by, k = m, t = 0, life = 0.3 }); s.events.Add("doorknock" + JsNum.ToString(m)); }
              continue;
            }
            if (!k.open) { k.open = true; s.dorOpens++; s.events.Add("dooropen"); }
            double u = k.t - Tr.knock, foot = h.y + CONFIG.bog.foot, R = h.r + Tr.touch;
            if (u >= Tr.young && h.fly == null && h.hp > 0 && (Hypot(k.ax - h.x, k.ay - foot) < R || Hypot(k.bx - h.x, k.by - foot) < R)) { s.dorSlams++; doorSlam(s, k); continue; }   // his hand
            if (u >= Tr.open) { k.gone = true; doorFade(s, k); s.events.Add("doorshut"); continue; }
            k.cd -= dt;
            double n = 0, bd = 1e9; Foe o = null;
            foreach (var q in s.enemies) {
              if (q.dorTo != k.id) continue;
              double d = Hypot(q.x - k.ax, q.y - k.ay) - q.r;
              if (!doorFit(q) || d > Tr.call * 1.5) { q.dorTo = 0; continue; }
              n++; if (d < bd) { bd = d; o = q; }
            }
            if (o != null && k.cd <= 0 && bd < Tr.into) { doorIn(s, o, k); k.cd = Tr.gap; n--; }
            if (k.n + n >= Tr.max) continue;
            Foe c = null; double cd = Tr.call;   // one more is called, the nearest to it
            forEnemiesNear(s, k.ax, k.ay, Tr.call, q => { if (q.dorTo > 0 || !doorFit(q)) return; double d = Hypot(q.x - k.ax, q.y - k.ay); if (d < cd) { cd = d; c = q; } });
            if (c != null) c.dorTo = k.id;
          }
          if (!s.doors.Any(k => k.gone)) return;
          foreach (var e in s.enemies) if (e.dorTo > 0 && s.doors.Any(k => k.gone && k.id == e.dorTo)) e.dorTo = 0;
          s.doors = s.doors.Where(k => !k.gone).ToList();
        }
        static (double, double) doorWalk(Game s, Foe e, double vx, double vy, double spd)
        {
          var k = s.doors.Find(q => q.id == e.dorTo);
          if (k == null) { e.dorTo = 0; return (vx, vy); }
          double dx = k.ax - e.x, dy = k.ay - e.y, d = Or(Hypot(dx, dy), 1), v = spd * CONFIG.elite.traits["door"].rush;
          e.cdx = dx / d; e.cdy = dy / d;
          return (dx / d * v, dy / d * v);
        }
        static void doorIn(Game s, Foe o, Doors k)   // over the threshold
        {
          o.dorTo = 0; o.dorT = CONFIG.elite.traits["door"].pass; o.dorAt = k.id; o.dorX = k.bx; o.dorY = k.by; o.under = true; o.kbx = o.kby = 0;
          k.n++; s.dorIn++;
          addFx(s, new Fx { type = "doorgo", x = k.ax, y = k.ay, sprite = ENEMIES[o.type].sprite, k = 0, t = 0, life = 0.25 });
          s.events.Add("doorin");
        }
        static void doorPass(Game s, Foe e, double dt)
        {
          if ((e.dorT -= dt) > 0) return;
          var h = s.hero; var Tr = CONFIG.elite.traits["door"]; double dx = h.x - e.dorX, dy = h.y - e.dorY, d = Or(Hypot(dx, dy), 1);
          doorOut(e, e.dorX + (e.id % 3 - 1) * 4, e.dorY + 3);
          e.kbx = dx / d * Tr.push; e.kby = dy / d * Tr.push;
          addFx(s, new Fx { type = "doorgo", x = e.dorX, y = e.dorY, sprite = ENEMIES[e.type].sprite, k = 1, t = 0, life = 0.25 });
          s.events.Add("doorout");
        }
        static void doorOut(Foe e, double x, double y) { e.dorT = 0; e.dorAt = 0; e.under = false; e.x = x; e.y = y; }
        static void doorFade(Game s, Doors k) { for (int i = 0; i < 2; i++) addFx(s, new Fx { type = "doorfade", x = i != 0 ? k.bx : k.ax, y = i != 0 ? k.by : k.ay, k = i, n = k.open ? 1 : 0, t = 0, life = 0.4 }); }
        static void doorSlam(Game s, Doors k)   // both at once, with a bang
        {
          var Tr = CONFIG.elite.traits["door"]; var src = s.dmgSrc; double k0 = s.kills; var hit = new List<(Foe o, double x, double y)>(); var own = s.enemies.Find(q => q.id == k.of && !q.dead);
          k.gone = true; s.dmgSrc = null;
          foreach (var o in s.enemies) if (o.dorT > 0 && o.dorAt == k.id) doorOut(o, k.ax + (o.id % 3 - 1) * 5, k.ay + 4);   // whoever was between them
          for (int i = 0; i < 2; i++) {
            double x = i != 0 ? k.bx : k.ax, y = i != 0 ? k.by : k.ay;
            foreach (var o in s.enemies) if (toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - x, o.y - y) < Tr.bang + o.r && !hit.Any(q => q.o == o)) hit.Add((o, x, y));
            addFx(s, new Fx { type = "doorbang", x = x, y = y, k = i, r = Tr.bang, seed = (k.id * 7 + i * 31) % 97, t = 0, life = 0.6 });
          }
          if (own != null && !own.under && Hypot(own.x - k.ax, own.y - k.ay) < Tr.bang + own.r) hit.Add((own, k.ax, k.ay));
          foreach (var (o, x, y) in hit) {
            if (o.dead) continue;
            double dx = o.x - x, dy = o.y - y, d = Or(Hypot(dx, dy), 1);
            if (o != own) s.dorHits++;
            o.dazeT = Max(Or(o.dazeT, 0), Tr.daze);
            damageEnemy(s, o, o == own ? o.maxHp * Tr.own : Max(Tr.dmg, o.maxHp * Tr.foe), dx / d, dy / d, o == own ? 0 : Tr.kb);
          }
          s.dmgSrc = src; s.dorKills += s.kills - k0;
          s.events.Add("doorslam");
        }
        static void doorFall(Game s, Foe e)   // the last thing she does: her open doors slam; chalk just fades
        {
          var k = s.doors.Find(q => q.of == e.id && !q.gone);
          if (k == null) return;
          if (k.open) { s.dorFalls++; doorSlam(s, k); } else { k.gone = true; doorFade(s, k); }
        }
    }
}
