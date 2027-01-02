// core.js: Чистый лист (C419): papForm, papWrap, papAim, papFold, papBlow, papAll, papLaunch, papFly, papDove, papBoat, papWalk, papAct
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
        // Чистый лист: w.pap (see PaperState in State.cs); the constants are explained at PAP in core.js
        internal static class PAP
        {
            internal const double see = 130, fold = 0.6, turn = 1.05, stand = 0.5, boss = 2, elite = 1.3, kb = 70, light = 2, drift = 20;
            internal static class Plane { internal const double v = 225, @out = 118, home = 7.5, last = 3; }
            internal static class Wheel { internal const double off = 18, r = 2.5, life = 2.4, step = 0.4, part = 0.5, gust = 90, far = 70; }
            internal static class Crane { internal const double r0 = 24, r1 = 64, life = 2.2, turns = 2.5, part = 0.85, again = 0.7; }
            internal static class Big { internal const double wide = 2, hard = 5; }
            internal static class Dove { internal const double v = 190, reach = 95, part = 0.3, most = 10, idle = 0.5; }
            internal static class Boat { internal const double v = 125, life = 1.25, r = 12, gap = 26, part = 0.5, seats = 3, sink = 1.1, sinkR = 34; }
        }
        internal static int papForm(PaperState P) => P.mv < P.t * PAP.stand ? 1 : Abs(P.trn) >= PAP.turn ? 2 : 0;   // what the sheet is going to be, as he goes now
        static double papWrap(double a) => a > PI ? a - PI * 2 : a < -PI ? a + PI * 2 : a;
        static double papAim(Game s, double half, double far) {   // the heading that meets the most of them (99: nobody in sight)
          var h = s.hero; var all = new List<Foe>(); forEnemiesNear(s, h.x, h.y, far, e => { if (panFair(e) && inSight(s, e)) all.Add(e); }); if (all.Count == 0) return 99;
          int step = Math.Max(1, (int)Ceil(all.Count / 24.0)); double best = -1, a = 0;
          for (int i = 0; i < all.Count; i += step) {
            double b = Atan2(all[i].y - h.y, all[i].x - h.x), ux = Cos(b), uy = Sin(b), n = 0;
            foreach (var o in all) { double dx = o.x - h.x, dy = o.y - h.y, along = dx * ux + dy * uy; if (along > 0 && Abs(dx * uy - dy * ux) < half + o.r * 0.5) n += (o.boss ? 4 : o.elite ? 2 : 1) * (o.papT > s.t ? 0.5 : 1) * (1 - along / (far * 2.5)); }
            if (n > best) { best = n; a = b; }
          }
          return a;
        }
        static double papFold(Game s, Foe e, WNums ws) {   // folded up: a doll
          if (e.boss) return 0; bool on = e.papT > s.t; double t = ws.hold * s.stats.dur * (e.elite ? 0.5 : 1);
          if (!on) { s.papFolded++; e.papS = s.t; e.papC = (s.papFolded + e.id) % 3; e.papA = Atan2(e.y - s.hero.y, e.x - s.hero.x) + (s.rng() - 0.5) * 1.8; e.papB = 0; }
          e.papT = Max(Or(e.papT, 0), s.t + t); return on ? 0 : 1;
        }
        static double papBlow(Game s, Weapon w, WNums ws, Foe e, double dmg, double ux, double uy, double kb, double doves, bool peck = false) {   // folds it (a dove's peck does not) and strikes it; one that falls is a dove (1: it was not paper yet)
          var P = w.pap; bool was = e.papT > s.t; double n = peck ? 0 : papFold(s, e, ws), x = e.x, y = e.y; s.papHits++;
          damageEnemy(s, e, dmg * (e.boss ? PAP.boss : e.elite ? PAP.elite : 1), ux, uy, e.boss ? 0 : kb * (e.elite ? 0.35 : was ? PAP.light : 1));
          if (e.dead && !e.boss && doves > 0 && P.D.Count < PAP.Dove.most) { s.papDoves++; P.D.Add(new PaperDove { id = ++s.papSeq, x = x, y = y, a = Atan2(uy, ux), t = 0, n = doves, d = ws.dmg * PAP.Dove.part, to = 0, hit = new List<double> { e.id } }); s.events.Add("papdove" + (int)(s.papSeq % 3)); }
          return n;
        }
        static List<Foe> papAll(Game s, double x, double y, double r, List<double> hit) {   // everybody within r whom it has not met yet
          var all = new List<Foe>(); forEnemiesNear(s, x, y, r + 14, e => { if (panFair(e) && Hypot(e.x - x, e.y - y) < r + e.r * 0.6 && !(hit != null && hit.Contains(e.id))) all.Add(e); }); return all;
        }
        static readonly string[] PAP_OFF = { "papplane", "papwheel", "papcrane" };
        static void papLaunch(Game s, Weapon w, WNums ws, PaperState P) {   // folded: off it goes
          var h = s.hero; int k = papForm(P); double big = P.big, r = ws.wide * s.stats.area * (T(big) ? PAP.Big.wide : 1), d = ws.dmg * (T(big) ? PAP.Big.hard : 1), to = papAim(s, r, 150), a = k == 0 && to != 99 ? to : Atan2(h.dirY, h.dirX);
          double off = k == 1 ? PAP.Wheel.off : 0, b0 = to != 99 ? to : a, x = h.x + Cos(b0) * off, y = h.y + Sin(b0) * off;
          P.F.Add(new PaperFly { id = ++s.papSeq, k = k, big = big, x = x, y = y, x0 = x, y0 = y, a = a, side = P.trn < 0 ? -1 : 1, leg = 0, t = 0, c = 0, r = k == 1 ? r * PAP.Wheel.r : r, d = k == 0 ? d : d * (k == 1 ? PAP.Wheel.part : PAP.Crane.part), n = 0 });
          s.papN++; if (k == 0) s.papPlanes++; else if (k == 1) s.papWheels++; else s.papCranes++; P.big = 0; s.events.Add(PAP_OFF[k]);
          P.set = (int)P.set | 1 << k; if (P.set == 7) { P.set = 0; P.big = 1; s.papSets++; s.events.Add("papset"); addFx(s, new Fx { type = "papset", x = h.x, y = h.y, t = 0, life = 0.9 }); }
          if (ws.boats > 0) {   // the fleet
            double b = to != 99 ? papAim(s, PAP.Boat.gap, 160) : a, ux = Cos(b), uy = Sin(b);
            for (int i = 0; i < ws.boats; i++) { double o = i - (ws.boats - 1) / 2; P.B.Add(new PaperBoat { id = ++s.papSeq, x = h.x - uy * o * PAP.Boat.gap - ux * Abs(o) * 12, y = h.y + ux * o * PAP.Boat.gap - uy * Abs(o) * 12, a = b, t = 0, n = 0, c = i % 3 }); s.papBoats++; }
            s.events.Add("papfleet");
          }
        }
        static bool papFly(Game s, Weapon w, WNums ws, PaperState P, PaperFly F, double dt) {   // one of the figures: true while it lasts
          var h = s.hero; F.t += dt;
          if (F.k == 1) {   // a pinwheel
            F.c += dt; if (F.c >= PAP.Wheel.step) {
              F.c -= PAP.Wheel.step; foreach (var e in papAll(s, F.x, F.y, F.r, null)) { double dx = e.x - F.x, dy = e.y - F.y, d = Or(Hypot(dx, dy), 1); F.n += papBlow(s, w, ws, e, F.d, dx / d, dy / d, 24, ws.doves); }
              foreach (var e in papAll(s, F.x, F.y, PAP.Wheel.far * (T(F.big) ? 1.4 : 1), null)) if (e.papT > s.t && !e.elite) { double dx = e.x - F.x, dy = e.y - F.y, d = Or(Hypot(dx, dy), 1); e.kbx += dx / d * PAP.Wheel.gust; e.kby += dy / d * PAP.Wheel.gust; }
            }
            return F.t < PAP.Wheel.life;
          }
          double ux, uy;
          if (F.k == 0) {   // a plane: out, round and home
            if (T(F.leg)) { double da = papWrap(Atan2(h.y - F.y, h.x - F.x) - F.a), m = PAP.Plane.home * dt; F.a = papWrap(F.a + (Abs(da) > 2.3 ? F.side * m : Max(-m, Min(m, da)))); }
            ux = Cos(F.a); uy = Sin(F.a); F.x += ux * PAP.Plane.v * dt; F.y += uy * PAP.Plane.v * dt; if (!T(F.leg) && Hypot(F.x - F.x0, F.y - F.y0) > PAP.Plane.@out) { F.leg = 1; F.hit = new List<double>(); s.events.Add("paploop"); }
          } else {   // a crane: round him
            double q = Min(1, F.t / PAP.Crane.life), R = PAP.Crane.r0 + (PAP.Crane.r1 - PAP.Crane.r0) * q, b = F.a + F.side * q * PAP.Crane.turns * PI * 2; F.c += dt; if (F.c >= PAP.Crane.again) { F.c -= PAP.Crane.again; F.hit = new List<double>(); }
            F.x = h.x + Cos(b) * R; F.y = h.y + Sin(b) * R; ux = -Sin(b) * F.side; uy = Cos(b) * F.side;
          }
          foreach (var e in papAll(s, F.x, F.y, F.r, F.hit)) { F.hit.Add(e.id); F.n += papBlow(s, w, ws, e, F.d, ux, uy, PAP.kb, ws.doves); }
          return F.k == 0 ? F.t < PAP.Plane.last && !(T(F.leg) && Hypot(h.x - F.x, h.y - F.y) < 13) : F.t < PAP.Crane.life;
        }
        static bool papDove(Game s, Weapon w, WNums ws, PaperState P, PaperDove D, double dt) {   // who fell flies at the next: true while it lasts
          D.t += dt; Foe to = T(D.to) ? s.enemies.Find(e => e.id == D.to && !e.dead && !T(e.under)) : null;
          if (to == null) { double bd = PAP.Dove.reach; D.to = 0; forEnemiesNear(s, D.x, D.y, PAP.Dove.reach, e => { if (!panFair(e) || D.hit.Contains(e.id)) return; double q = Hypot(e.x - D.x, e.y - D.y); if (q < bd) { bd = q; to = e; } }); if (to != null) D.to = to.id; }
          if (to == null) { D.x += Cos(D.a) * PAP.Dove.v * 0.3 * dt; D.y += Sin(D.a) * PAP.Dove.v * 0.3 * dt; return D.t < PAP.Dove.idle; }
          double dx = to.x - D.x, dy = to.y - D.y, d = Or(Hypot(dx, dy), 1), ux = dx / d, uy = dy / d, v = PAP.Dove.v * Min(1, 0.35 + D.t * 3); D.a = Atan2(uy, ux); D.x += ux * Min(d, v * dt); D.y += uy * Min(d, v * dt);
          if (d > to.r + 4) return true;
          D.hit.Add(to.id); D.to = 0; D.t = 0; D.n--; s.papPecks++; papBlow(s, w, ws, to, D.d, ux, uy, 30, D.n, true); s.events.Add("pappeck" + (int)(D.id % 2)); return D.n > 0;
        }
        static bool papBoat(Game s, Weapon w, WNums ws, PaperState P, PaperBoat B, double dt) {   // true while it floats
          double ux = Cos(B.a), uy = Sin(B.a); B.t += dt; B.x += ux * PAP.Boat.v * dt; B.y += uy * PAP.Boat.v * dt; double r = PAP.Boat.r * s.stats.area;
          foreach (var e in papAll(s, B.x, B.y, r, B.hit)) { B.hit.Add(e.id); papBlow(s, w, ws, e, ws.dmg * PAP.Boat.part, ux, uy, 40, ws.doves); if (!e.dead && !e.elite && !e.boss && B.n < PAP.Boat.seats) { B.n++; s.papAboard++; e.papB = B.id; e.papT = Max(e.papT, s.t + PAP.Boat.life - B.t + 0.1); } }
          if (B.t < PAP.Boat.life) return true;
          foreach (var e in papAll(s, B.x, B.y, PAP.Boat.sinkR * s.stats.area, null)) { double dx = e.x - B.x, dy = e.y - B.y, d = Or(Hypot(dx, dy), 1); if (e.papB == B.id) e.papB = 0; papBlow(s, w, ws, e, ws.dmg * PAP.Boat.sink, dx / d, dy / d, 60, ws.doves); }   // soaked through, and down
          addFx(s, new Fx { type = "papsink", x = B.x, y = B.y, r = PAP.Boat.sinkR * s.stats.area, k = B.c, t = 0, life = 0.7 }); s.events.Add("papsink"); return false;
        }
        static (double, double) papWalk(Game s, Foe e) {   // a paper doll goes where the wind blows, or sits in its boat
          if (T(e.papB)) { foreach (var w in s.weapons) if (w.pap != null) foreach (var B in w.pap.B) if (B.id == e.papB) return (Cos(B.a) * PAP.Boat.v + (B.x - e.x) * 7, Sin(B.a) * PAP.Boat.v + (B.y - e.y) * 7); e.papB = 0; }
          double a = e.papA + Sin(s.t * 2.2 + Or(e.phase, e.id)) * 0.9; e.cdx = Cos(a); e.cdy = Sin(a); return e.elite ? (0, 0) : (e.cdx * PAP.drift, e.cdy * PAP.drift);
        }
        static void papAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; double k0 = s.kills; var P = w.pap ??= new PaperState { st = "rest", t = 0, left = 0, a = 99, mv = 0, trn = 0, set = 0, big = 0 }; List<double> gone = null;
          foreach (var F in P.F) if (!papFly(s, w, ws, P, F, dt)) (gone ??= new List<double>()).Add(F.id); if (gone != null) { foreach (var F in P.F) if (gone.Contains(F.id)) s.papBest = Max(s.papBest, F.n); P.F = P.F.FindAll(F => !gone.Contains(F.id)); }
          if (P.B.Count > 0) { var L = new List<PaperBoat>(); foreach (var B in P.B) if (papBoat(s, w, ws, P, B, dt)) L.Add(B); P.B = L; }
          if (P.D.Count > 0) { List<double> o = null; foreach (var D in P.D.ToArray()) if (!papDove(s, w, ws, P, D, dt)) (o ??= new List<double>()).Add(D.id); if (o != null) P.D = P.D.FindAll(D => !o.Contains(D.id)); }
          if (P.st == "rest") {
            if ((w.cd -= dt) <= 0) { if (panOff(s) || nearestTo(s, h.x, h.y, PAP.see, null, true) == null) w.cd = 0.15; else { P.st = "fold"; P.t = P.mv = P.trn = 0; P.a = 99; P.left = Max(1, ws.count); s.events.Add("papopen"); } }
          } else if (!panOff(s)) {
            double t0 = P.t; P.t += dt; if (h.moving) { double a = Atan2(h.dirY, h.dirX); P.mv += dt; if (P.a != 99) P.trn += papWrap(a - P.a); P.a = a; }
            for (int i = 1; i < 3; i++) if (t0 < PAP.fold * i / 3 && P.t >= PAP.fold * i / 3) s.events.Add(i == 1 ? "papcrease0" : "papcrease1");
            if (P.t >= PAP.fold) { papLaunch(s, w, ws, P); P.left--; P.t = P.mv = P.trn = 0; P.a = 99; if (P.left <= 0) { P.st = "rest"; w.cd = ws.cd * s.stats.cd; } }
          }
          s.papKills += s.kills - k0;
        }
    }
}
