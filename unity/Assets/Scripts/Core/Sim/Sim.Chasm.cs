// core.js: испытание «Пропасть за спиной» (C350): chasmOn, chmGape, chmAt, chmFit, chasmSystem, chmDunk, chmFall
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
        // Испытание «Пропасть за спиной»: `s.chmP`, the marks of his feet in the order he left them {n, x, y (on the ground), t s since he left it,
        // go: he has left it, open, gems: the crystals that went down with it}. A mark cracks, gapes, stands open and closes by its t alone.
        // `s.chmIn` {t, x0, y0, x1, y1 (his middle, in the pit and where he comes down)} while he is in one or leaping out of it
        internal static bool chasmOn(Game s) => chMod(s, "chasm", 0, Max) > 0;
        internal static bool chmGape(ChasmMark p) => p.open && p.t < CONFIG.chasm.crack + CONFIG.chasm.life;   // open to the bottom: whoever steps there goes in
        internal static ChasmMark chmAt(Game s, double x, double y, double pad)   // the pit under this point of the ground (`pad` wider), the last opened first
        {
          var C = CONFIG.chasm; double R = C.r + pad;
          for (int i = s.chmP.Count - 1; i >= 0; i--) {
            var p = s.chmP[i]; double dx = x - p.x, dy = (y - p.y) / C.flat;
            if (dx < R && dx > -R && dy < R && dy > -R && chmGape(p) && dx * dx + dy * dy < R * R) return p;
          }
          return null;
        }
        static bool chmFit(Game s, Foe e)   // who walks, and is not in the middle of something the pit would spoil
        {
          var d = ENEMIES[e.type];
          if (e.dead || e.boss || e.prop || e.sleep || T(e.illusion) || e.under || T(e.blink) || e.riseT > 0 || T(e.hurl) || T(e.lasso) || T(e.bub) || T(e.net) || e.pile > 0 || T(e.ride) || e.pitT > 0 || e.pitUp > s.t || e.swimT > 0 || e.huskHp > 0 || e.quiltN > 0) return false;
          if (T(d.@float) || T(d.wobble) || T(d.ghost) || T(d.dive) || T(d.chain) || T(d.song) || T(d.egg) || T(d.thief) || T(d.latch) || T(d.burrow)) return false;
          return e.elite ? !T(e.state) && !T(e.blnSt) && !T(e.mntSt) && !(e.thbId > 0) && !T(e.stlSt) && !T(e.skpSt) && e.brsSt != "flat" && !wepLies(e) && !e.swapFly && e.toySt != "spin" : edible(e) && (!T(e.state) || lassoKind(d));
        }
        static void chasmSystem(Game s, double dt)
        {
          var C = CONFIG.chasm; var h = s.hero; double foot = CONFIG.bog.foot; var P = s.chmP; var F = s.chmIn;
          if (F != null) {   // at the bottom, then up and over to sound ground
            F.t += dt;
            double q = Max(0, Min(1, (F.t - C.down) / C.up));
            if (q > 0 && F.t - dt <= C.down) s.events.Add("chmup");
            h.x = F.x0 + (F.x1 - F.x0) * q; h.y = F.y0 + (F.y1 - F.y0) * q;
            if (q >= 1) {
              s.chmIn = null; h.fly = null; h.iframes = Max(h.iframes, C.grace); s.chmSafe = s.t + C.grace;
              foreach (var p in P) if (p.open && Hypot(p.x - h.x, (p.y - h.y - foot) / C.flat) < C.mend) p.t = Max(p.t, C.crack + C.life);
              addFx(s, new Fx { type = "chmland", x = h.x, y = h.y + foot, t = 0, life = 0.45 });
              s.events.Add("chmland");
            }
          }
          bool free = h.fly == null && s.swap == null && mortarFree(s) && h.hp > 0 && !s.over; double fy = h.y + foot;
          if (free && !(h.dashT > 0) && s.t >= C.first && chasmOn(s)) {   // the marks of his feet; none beside one that has yet to fall in
            bool near = false;
            for (int i = P.Count - 1; i >= 0 && !near; i--) { var p = P[i]; near = !p.open && Hypot(h.x - p.x, fy - p.y) < C.step; }
            if (!near) P.Add(new ChasmMark { n = s.chmMk++, x = h.x, y = fy, t = 0, go = false, open = false, gems = null });
          }
          bool shut = false;
          foreach (var p in P) {
            if (!p.go) { if (Hypot(h.x - p.x, fy - p.y) > C.leave) p.go = true; else continue; }
            p.t += dt;
            if (!p.open) {
              if (p.t < C.crack) continue;
              p.open = true; s.chmN++;
              addFx(s, new Fx { type = "chmopen", x = p.x, y = p.y, n = s.chmN, t = 0, life = 0.6 });
              if (s.chmN == 1) s.events.Add("chmfirst");
              if (s.t - s.chmSnd >= 0.42) { s.chmSnd = s.t; s.events.Add("chmopen" + (int)(s.chmN % 3)); }
            } else if (p.t >= C.crack + C.life + C.shut) {
              shut = true;
              if (p.gems != null) {   // the earth gives back what it took
                foreach (var g in p.gems) { s.gems.Add(g); s.chmBack++; }
                addFx(s, new Fx { type = "chmgems", x = p.x, y = p.y, k = Min(6, p.gems.Count), t = 0, life = 0.6 });
                s.events.Add("chmgems");
              }
            }
          }
          if (shut) s.chmP = P.FindAll(p => p.t < C.crack + C.life + C.shut);
          if (s.chmP.Count == 0) return;
          if ((s.chmSift -= dt) <= 0) {   // crystals lying where it gapes go down
            s.chmSift += C.sift;
            HashSet<Gem> took = null;
            foreach (var g in s.gems) {
              if (T(g.mag)) continue;
              var p = chmAt(s, g.x, g.y, -1);
              if (p != null) { (p.gems ??= new List<Gem>()).Add(g); (took ??= new HashSet<Gem>()).Add(g); s.chmGems++; }
            }
            if (took != null) s.gems = s.gems.FindAll(g => !took.Contains(g));
          }
          if (free && !(s.t < s.chmSafe)) {
            var p = chmAt(s, h.x, fy, -3);
            if (p != null && h.dashT > 0) { if (s.chmLeapt != s.dashes) { s.chmLeapt = s.dashes; s.chmLeaps++; s.events.Add("chmleap"); } }
            else if (p != null) chmFall(s, p);
          }
          var En = s.enemies;   // (one that dies of it may leave others: they join the list as it is gone through)
          for (int i = 0; i < En.Count; i++) {
            var e = En[i];
            if (e.pitT > 0) { e.x = e.pitX; e.y = e.pitY; e.kbx = e.kby = 0; continue; }   // held there: neither the crowd nor a blow shoves it out
            if (!chmFit(s, e)) continue;
            var p = chmAt(s, e.x, e.y + e.r * 0.6, -3);
            if (p != null) chmDunk(s, e, p);
          }
        }
        static void chmDunk(Game s, Foe e, ChasmMark p)   // a foe goes in
        {
          var C = CONFIG.chasm; var src = s.dmgSrc; double k0 = s.kills;
          e.pitT = Min(C.hold * (e.elite ? C.elite : 1), C.crack + C.life - p.t + 0.2); e.kbx = e.kby = 0;
          if (T(e.state) && !e.elite) { e.state = null; e.spr = null; }
          e.x += (p.x - e.x) * 0.4; e.y = Min(e.y, p.y - e.r * 1.4); e.pitX = e.x; e.pitY = e.y;   // down in the middle of it, not on its near edge
          addFx(s, new Fx { type = "chmdunk", x = e.x, y = e.y + e.r * 0.6, r = e.r, t = 0, life = 0.45 });
          if (e.pitAt > s.t) return;
          e.pitAt = s.t + C.again; s.chmFoes++;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          s.pureHit = true; damageEnemy(s, e, Max(C.min, e.maxHp * C.foe * (e.elite ? C.elite : 1)), 0, 0, 0); s.pureHit = false;
          s.dmgSrc = src; s.chmKills += s.kills - k0;
          if (s.t - s.chmDunkAt >= 0.16 && Abs(e.x - s.hero.x) < s.view.w / 2 && Abs(e.y - s.hero.y) < s.view.h / 2) { s.chmDunkAt = s.t; s.events.Add("chmdunk" + (int)(s.chmFoes % 3)); }
        }
        static void chmFall(Game s, ChasmMark p)   // his own foot goes in: a blow, and up again on the far side
        {
          var C = CONFIG.chasm; var h = s.hero; double foot = CONFIG.bog.foot, a0 = Atan2(h.dirY, h.dirX);
          hurtHero(s, C.dmg + C.perMin * s.t / 60, "chasm", p.x, p.y); s.chmFalls++;
          addFx(s, new Fx { type = "chmfall", x = h.x, y = h.y + foot, t = 0, life = 0.5 });
          s.events.Add("chmfall");
          if (h.hp <= 0) return;
          double bx = h.x + Cos(a0) * C.far, by = h.y + Sin(a0) * C.far, bv = -1e9;   // on the way he was going, or as near to that as the ground is sound
          for (int i = 0; i < 12; i++) {
            double st = Ceil(i / 2.0), a = a0 + (i % 2 != 0 ? 1 : -1) * st * PI / 6, x = h.x + Cos(a) * C.far, y = h.y + Sin(a) * C.far;
            double room = 40;
            foreach (var o in s.chmP) if (o.t < C.crack + C.life) room = Min(room, Hypot(o.x - x, (o.y - y - foot) / C.flat) - C.r);
            double v = Min(room, 14) - st * 2.5;
            if (v > bv) { bv = v; bx = x; by = y; }
          }
          s.chmIn = new ChasmFall { t = 0, x0 = h.x, y0 = h.y, x1 = bx, y1 = by };
          h.fly = new HeroFly { chasm = true, t0 = s.t + C.down, air = C.up }; h.dashT = 0; h.vx = h.vy = 0; h.slip = 0; h.snareT = 0; h.pullT = 0; h.tumT = 0;
          h.iframes = Max(h.iframes, C.down + C.up + C.grace);
          if (Abs(bx - h.x) > 2) h.facing = bx > h.x ? 1 : -1;
        }
    }
}
