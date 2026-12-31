// core.js: Горностай-фигурист (C397): ermStill, ermRing, ermDrop, ermOn, ermWater, ermAct, ermAim, ermTrip, ermSlip, ermDunk, ermSystem, ermMarks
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
        // An ermine on skates of fish bone. States: 'ermjump' (in the air, from `ermX`, `ermY` to the ring), 'ermcut' (round it), 'ermbow' (done, he bows), 'ermslip' (tripped, spinning off along `ermDX`, `ermDY`), 'ermdown' (on his back);
        // `ermCd` s till he may cut again, `ermG` how many he has bowled over. The rings s.ermR: see State.cs. A foe that has been in this water: `ermI`, the ring's n; bowled over: `ermB`, the slip's
        internal const double ERM_HEAL = 0.8;
        static bool ermStill(Foe e) => e.state == "ermcut" || e.state == "ermslip" || e.state == "ermdown" || e.state == "ermbow";
        static ErmRing ermRing(Game s, Foe e) => s.ermR.Find(r => r.id == e.id && (r.st == "cut" || r.st == "jump"));
        static void ermDrop(Game s, Foe e) { var r = ermRing(s, e); if (r != null) { r.st = "heal"; r.t = 0; } }
        static bool ermOn(ErmRing r, double x, double y, double k) => Hypot(x - r.x, (y - r.y) / ENEMIES["ermine"].rink.flat) < r.R - k;   // on the floe, at least k from its edge
        static bool ermWater(Game s, double x, double y) => s.ermR.Exists(r => (r.st == "tip" || r.st == "open") && !(r.st == "tip" && r.t < 0.25) && ermOn(r, x, y, 2));
        static (double, double) ermAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double spd, double slow)
        {
          var K = ENEMIES[e.type].rink; var h = s.hero; double foot = CONFIG.bog.foot;
          if (e.ermCd > 0) e.ermCd -= dt;
          if (!T(e.state)) {
            if (d < K.keep[0]) { vx = -vx; vy = -vy; } else if (d < K.keep[1]) { double sd = T(e.id % 2) ? 0.8 : -0.8; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
            double sw = Sin(s.t * K.weave + e.id) * 0.75, x = vx; vx -= vy * sw; vy += x * sw;   // weaving, as skaters do
            e.cdx = vx > 0 ? 1 : -1;
            if (e.ermCd <= 0 && T(slow) && d < K.near && d > K.least && h.hp > 0 && h.fly == null && inSight(s, e)) {
              double R = K.r * (e.elite ? K.big : 1), v = h.moving ? CONFIG.hero.speed * s.stats.speed * K.lead : 0, x0 = h.x + h.dirX * v, y0 = h.y + foot + h.dirY * v;
              if (s.ermR.Exists(q => q.st != "heal" && Hypot(q.x - x0, q.y - y0) < q.R + R)) return (vx, vy);   // no two floes side by side
              e.state = "ermjump"; e.stateT = K.jump; e.ermX = e.x; e.ermY = e.y; e.kbx = e.kby = 0; e.cdx = dx < 0 ? -1 : 1; s.ermRings++;
              s.ermR.Add(new ErmRing { n = ++s.ermSeq, id = e.id, x = x0, y = y0, R = R, a = Atan2((e.y + e.r * 0.6 - y0) / K.flat, e.x - x0), w = T(e.id % 2) ? 1 : -1, u = 0, t = 0, dmg = e.dmg * K.wound, got = 0, st = "jump" });
              s.events.Add("ermjump"); return (0, 0);
            }
            return (vx, vy);
          }
          if (e.state == "ermslip") { ermSlip(s, e, K, dt); return (0, 0); }
          if (e.state == "ermdown" || e.state == "ermbow") {
            e.kbx = e.kby = 0; e.stateT -= dt;
            if (e.stateT <= 0) { e.state = null; e.ermCd = K.every; }
            return (0, 0);
          }
          var r = ermRing(s, e);
          if (r == null) { e.state = null; e.ermCd = 2; return (0, 0); }
          e.kbx = e.kby = 0;
          if (e.state == "ermjump") {
            e.stateT -= dt;
            double q = Max(0, Min(1, 1 - e.stateT / K.jump)), tx = r.x + Cos(r.a) * r.R, ty = r.y + Sin(r.a) * r.R * K.flat - e.r * 0.6;
            e.x = e.ermX + (tx - e.ermX) * q; e.y = e.ermY + (ty - e.ermY) * q;
            if (e.stateT <= 0) { e.state = "ermcut"; r.st = "cut"; r.t = 0; s.events.Add("ermland"); s.events.Add("ermcut0"); }
            return (0, 0);
          }
          if (T(slow)) { double q = Floor(r.u * 4); r.u = Min(1, r.u + dt / K.turn * (slow < 1 ? 0.6 : 1)); if (Floor(r.u * 4) > q && r.u < 1) s.events.Add("ermcut" + (int)Floor(r.u * 4)); }   // round and round, a bar of the waltz a quarter
          double a = r.a + r.w * r.u * PI * 2, x1 = r.x + Cos(a) * r.R, y1 = r.y + Sin(a) * r.R * K.flat - e.r * 0.6;
          e.cdx = x1 >= e.x ? 1 : -1; e.x = x1; e.y = y1;
          if (h.fly == null && h.hp > 0 && r.u < 1 && Hypot(h.x - e.x, h.y + foot - e.y - e.r * 0.6) < h.r + e.r + K.touch) { ermTrip(s, e, r, K); return (0, 0); }
          if (r.u >= 1) { r.st = "crack"; r.t = 0; s.ermShut++; e.state = "ermbow"; e.stateT = K.bow; e.x = r.x + Cos(a) * (r.R + 9); e.y = r.y + Sin(a) * (r.R + 9) * K.flat - e.r * 0.6; e.cdx = Cos(a) > 0 ? -1 : 1; s.events.Add("ermshut"); }
          return (0, 0);
        }
        static readonly double[] ERM_FAN = { 0, 0.35, -0.35, 0.7, -0.7, 1, -1 };
        static (double, double) ermAim(Game s, Foe e, double ux, double uy, double far)   // where the crowd is thickest, no more than a radian off
        {
          double bx = ux, by = uy, bn = -1;
          foreach (double o in ERM_FAN) {
            double c = Cos(o), z = Sin(o), x = ux * c - uy * z, y = ux * z + uy * c, n = -Abs(o) * 0.8;
            forEnemiesNear(s, e.x + x * far / 2, e.y + y * far / 2, far / 2 + 10, q => { if (jstPrey(q) && q.id != e.id) { double u = (q.x - e.x) * x + (q.y - e.y) * y, v = Abs(-(q.x - e.x) * y + (q.y - e.y) * x); if (u > 0 && u < far && v < e.r + q.r + 3) n++; } });
            if (n > bn + 1e-9) { bn = n; bx = x; by = y; }
          }
          return (bx, by);
        }
        static void ermTrip(Game s, Foe e, ErmRing r, EnemyDefRink K)   // the hero has put out a foot
        {
          var h = s.hero; double x = e.x - h.x, y = e.y - h.y, l = Or(Hypot(x, y), 1), a = r.a + r.w * r.u * PI * 2, gx = -Sin(a) * r.w, gy = Cos(a) * r.w, mx = x / l + gx * 0.8, my = y / l + gy * 0.8, m = Or(Hypot(mx, my), 1);   // away from him and on along the way he was going
          r.st = "heal"; r.t = 0; e.state = "ermslip"; e.stateT = K.slip; (e.ermDX, e.ermDY) = ermAim(s, e, mx / m, my / m, K.sv * K.slip / 2); e.ermG = 0; e.ermN = ++s.ermSeq; s.ermTrips++;
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = 8, t = 0, life = 0.4 });
          s.events.Add("ermtrip");
        }
        static void ermSlip(Game s, Foe e, EnemyDefRink K, double dt)   // a curling stone with a tail
        {
          double v = K.sv * Max(0, e.stateT / K.slip); e.kbx = e.kby = 0; e.x += e.ermDX * v * dt; e.y += e.ermDY * v * dt; e.stateT -= dt;
          if (v > 45) {
            var L = new List<Foe>();
            forEnemiesNear(s, e.x, e.y, e.r + 16, o => { if (jstPrey(o) && o.id != e.id && o.ermB != e.ermN && Hypot(o.x - e.x, o.y - e.y) < e.r + o.r + 3) L.Add(o); });
            var src = s.dmgSrc;
            foreach (var o in L) {
              double x = o.x - e.x, y = o.y - e.y, l = Or(Hypot(x, y), 1);
              o.ermB = e.ermN; e.ermG++; s.ermBowled++; s.ermRoll = Max(s.ermRoll, e.ermG);
              s.dmgSrc = null;   // not a weapon: stays out of the damage report
              damageEnemy(s, o, o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.own : Max(K.bowl * enemyHpMul(s), o.maxHp * K.bowlShare), x / l, y / l, 150);
              s.events.Add("ermbowl");
            }
            s.dmgSrc = src;
          }
          if (e.stateT <= 0) { e.state = "ermdown"; e.stateT = K.down; s.events.Add("ermdown"); }
        }
        static void ermDunk(Game s, ErmRing r, EnemyDefRink K, bool first)   // whoever is on the floe as it goes over, and later whoever walks into the water
        {
          var L = new List<Foe>();
          forEnemiesNear(s, r.x, r.y, r.R + 14, e => {
            var d = ENEMIES[e.type];
            if (!jstPrey(e) || e.id == r.id || e.ermI == r.n || e.swimT > 0 || d.@float || d.wobble || d.ghost || T(d.dive) || (!first && e.boss) || !ermOn(r, e.x, e.y + e.r * 0.6, first ? 0 : 4)) return;
            L.Add(e);
          });
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in L) {
            e.ermI = r.n; r.got++; s.ermSunk++;
            if (!e.boss) {   // in he goes, no nearer to the edge than his own width
              double y = e.y + e.r * 0.6 - r.y, q = Hypot(e.x - r.x, y / K.flat), k = q > r.R - 9 ? (r.R - 9) / q : 1;
              e.swimT = K.swim * (e.elite ? 0.5 : 1); e.kbx = e.kby = 0; e.x = r.x + (e.x - r.x) * k; e.y = r.y + y * k - e.r * 0.6;
            }
            damageEnemy(s, e, e.maxHp * (e.boss ? K.boss : e.elite ? K.own : first ? K.share : K.late), 0, 0, 0);
            addFx(s, new Fx { type = "icedunk", x = e.x, y = e.y + e.r * 0.6, r = e.r, t = 0, life = 0.6 });
          }
          s.dmgSrc = src; s.ermKills += s.kills - k0; if (r.st == "tip") s.ermBest = Max(s.ermBest, r.got);
          if (L.Count > 0 && !first) s.events.Add("icedunk");
        }
        static void ermSystem(Game s, double dt)
        {
          var K = ENEMIES["ermine"].rink; var h = s.hero; double foot = CONFIG.bog.foot;
          foreach (var r in s.ermR) {
            r.t += dt;
            if (r.st == "crack" && r.t >= K.crack) {   // over it goes
              r.st = "tip"; r.t = 0; s.events.Add("ermtip"); addFx(s, new Fx { type = "ermsplash", x = r.x, y = r.y, r = r.R, t = 0, life = 0.75 });
              ermDunk(s, r, K, true);
              if (ermOn(r, h.x, h.y + foot, 0) && h.fly == null && h.hp > 0 && !(h.iframes > 0) && !(h.dashT > 0) && hurtHero(s, r.dmg, "ermine", r.x, r.y) != false) {
                h.chill = h.chillT > 0 ? Min(h.chill, K.chill) : K.chill; h.chillT = Max(h.chillT, K.cold); s.ermHits++; s.events.Add("ermsoak");
                addFx(s, new Fx { type = "icedunk", x = h.x, y = h.y + foot, r = h.r, t = 0, life = 0.6 });
              }
            } else if (r.st == "tip" || r.st == "open") {
              ermDunk(s, r, K, false);
              if (r.st == "tip" && r.t >= K.tip) { r.st = "open"; r.t = 0; ermMarks(s, r, K); } else if (r.st == "open" && r.t >= K.open) { r.st = "freeze"; r.t = 0; s.events.Add("ermfreeze"); }
            }
          }
          s.ermR = s.ermR.FindAll(r => !(r.st == "heal" && r.t >= ERM_HEAL) && !(r.st == "freeze" && r.t >= K.freeze));
        }
        static void ermMarks(Game s, ErmRing r, EnemyDefRink K)   // the judges: 6,0 for `six` foes in one floe, and flowers on the ice
        {
          if (!T(r.got)) return;
          bool six = r.got >= K.six;
          addFx(s, new Fx { type = "ermmarks", x = r.x, y = r.y - r.R * K.flat - 24, n = r.got, six = six, seed = r.n, t = 0, life = 2.4 });
          s.events.Add(six ? "ermsix" : "ermmarks");
          if (!six) return;
          s.ermSix++;
          double v = Max(1, Round(CONFIG.xpForLevel(s.level) * 0.02));
          for (int i = 0; i < K.roses; i++) { double a = i / K.roses * PI * 2 + r.n, x = r.x + Cos(a) * (r.R + 10), y = r.y + Sin(a) * (r.R + 10) * K.flat; dropGem(s, x, y, v); addFx(s, new Fx { type = "ermrose", x = x, y = y, k = i, t = 0, life = 1.6 }); }
        }
    }
}
