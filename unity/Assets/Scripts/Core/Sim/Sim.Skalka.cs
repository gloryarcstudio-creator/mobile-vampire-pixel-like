// core.js: Скалка (C382): sklR, sklOn, sklAim, sklMeet, sklPress, sklHit, sklLoot, sklWay, sklFree, sklAct, sklRun, sklHome, sklCut, sklSlices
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
        // Скалка: w.skl, the pins on the ground (see State.cs). Those wound on one are held in `e.lasso`: ph 'skl' {m the pin's id, i his number, u where along the pin, w the turn of the pin as he was
        // wound}. e.sklN the run that has met him, e.sklF till when he is flat, e.sklA since when
        // `see`: with no foe so near it waits; `start`: it is laid down so far before him; `turn` s it stops at the far end; `bend`: how fast it comes round to him (rad/s), `bends` more for each second: at first it
        // goes back the way it came; `hop`: so near it is at his feet; `late` s of rolling home at most; `soft`: before it is unrolled a blow takes no more than so much of the health a plain foe has left; `sticky`:
        // the roll takes those so near its ends too; `on`, `per`, `far`: how far it goes past him, more for each one wound, at most; `cone`: how far to either side it may turn there, a guardian it finds anywhere; `rush`:
        // it goes on so much faster; `r`, `grow`: how thick it is, more for each one; `lie` s those laid out are flat; `share` of the blow for whoever is met on the way; `full`, `boss`, `elite`: × the blow, `slam`: at a
        // guardian, of the roll. Яблочный рулет: `least`, `some`, `most` slices, one more for so many wound on it; `cutV` their speed; `cutR`; `snack`: health from a full roll
        internal sealed class SklK { public readonly double see = 110, start = 10, turn = 0.18, bend = 0.7, bends = 5, hop = 11, late = 3.5, on = 34, per = 7, far = 125, cone = 0.7, rush = 1.15, r = 3.2, grow = 0.42, lie = 0.8, share = 0.7, full = 1.5, boss = 2, elite = 1.4, slam = 4, soft = 0.45, sticky = 5, least = 4, some = 2, most = 10, cutV = 170, cutR = 7, snack = 2; }
        internal static readonly SklK SKL = new SklK();
        internal static double sklR(SklPin P) => SKL.r + SKL.grow * P.n;
        internal static List<Foe> sklOn(Game s, SklPin P) { var L = s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "skl" && e.lasso.m == P.id); uhvSort(L, e => e.lasso.i, null); return L; }
        static double? sklAim(Game s, double len, double half, double? mid) {   // the row where most stand; `mid`: no farther than `cone` off that way
          var h = s.hero; var all = new List<(double x, double y, double v, double d)>();
          forEnemiesNear(s, h.x, h.y, len + 14, e => { if (!grdFair(e) || e.prop || e.lasso != null || !inSight(s, e)) return; double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y); if (d < 4) return; all.Add((x, y, e.boss ? 6 : e.elite ? 2 : e.sklF > s.t ? 0.4 : 1, d)); });
          double best = 0; double? ba = null;
          int step = Math.Max(1, (int)Ceil(all.Count / 24.0));
          for (int i = 0; i < all.Count; i += step) {
            var (x, y, _, d) = all[i]; double c = x / d, q = y / d, n = 0;
            if (mid != null && c * Cos(mid.Value) + q * Sin(mid.Value) < Cos(SKL.cone)) continue;
            foreach (var (ox, oy, v, _) in all) { double f = ox * c + oy * q, o = oy * c - ox * q; if (f > 0 && f < len && Abs(o) < half + 2) n += v; }
            if (n > best) { best = n; ba = Atan2(y, x); }
          }
          return ba;
        }
        static List<(double off, Foe e)> sklMeet(Game s, SklPin P, double wide) {   // whoever is under it and has not been in this run of it, along the pin
          double c = Cos(P.a), q = Sin(P.a), R = sklR(P) + 2; var near = new List<(double off, Foe e)>();
          forEnemiesNear(s, P.x, P.y, P.half + wide + R + 14, e => {
            if (e.sklN == P.leg || !grdFair(e) || e.prop || e.lasso != null) return;
            double x = e.x - P.x, y = e.y - P.y, off = y * c - x * q;
            if (Abs(x * c + y * q) < R + e.r * 0.6 && Abs(off) < P.half + wide + e.r * 0.6) near.Add((off, e));
          });
          for (int i = 1; i < near.Count; i++) { var a = near[i]; int j = i; while (j > 0 && (near[j - 1].off > a.off || near[j - 1].off == a.off && near[j - 1].e.id > a.e.id)) { near[j] = near[j - 1]; j--; } near[j] = a; }
          return near;
        }
        static void sklPress(Game s, Foe e, double t) {   // flat as a pancake
          if (!kasFit(e)) return;
          if (!(e.sklF > s.t)) { e.sklA = s.t; s.sklFlat++; }
          e.sklF = Max(Or(e.sklF, 0), s.t + t); e.dazeT = Max(Or(e.dazeT, 0), t); e.kbx = e.kby = 0;
        }
        static void sklHit(Game s, Foe e, double dmg, double ux, double uy, double kb, double t) {
          s.sklHits++;
          addFx(s, new Fx { type = "sklhit", x = e.x, y = e.y + e.r * 0.6, r = e.r, seed = s.sklHits % 97, t = 0, life = 0.3 });
          s.events.Add("sklflat" + s.sklHits % 3);
          damageEnemy(s, e, dmg, ux, uy, e.boss || kasFit(e) ? 0 : kb);
          if (!e.dead && T(t)) sklPress(s, e, t);
        }
        static void sklLoot(Game s, double k0, int n0) {   // those felled since then: what they leave flies to him
          s.sklKills += s.kills - k0;
          for (int i = n0; i < s.gems.Count; i++) { var g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.sklGems++; } }
        }
        internal static void sklWay(SklPin P, double x, double y, double v, Action<double, double, double> cb) {   // the way it will come home if he stands at (x, y): cb(x, y, a) every 0.06 s
          double px = P.x, py = P.y, a = P.a, t = 0; if (P.st == "turn") a += PI; else t = P.t;
          for (int i = 0; i < 60; i++) {
            if (Hypot(x - px, y - py) < SKL.hop) return;
            double g = (Atan2(y - py, x - px) - a) % (PI * 2); if (g > PI) g -= PI * 2; else if (g < -PI) g += PI * 2;
            double b = (SKL.bend + SKL.bends * t) * 0.06; a += Max(-b, Min(b, g)); t += 0.06; px += Cos(a) * v * 0.06; py += Sin(a) * v * 0.06;
            cb(px, py, a);
          }
        }
        static void sklFree(Game s, SklPin P) { foreach (var e in sklOn(s, P)) { e.lasso = null; e.under = false; e.dazeT = Max(Or(e.dazeT, 0), SKL.lie); } P.n = 0; }
        internal static void sklAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; double area = s.stats.area, half = ws.half * area, k0 = s.kills; int n0 = s.gems.Count; var all = w.skl ??= new List<SklPin>();
          if (h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.hp <= 0) { foreach (var P in all) sklFree(s, P); w.skl = new List<SklPin>(); return; }
          w.cd -= dt;
          if (w.cd <= 0) {
            var a = nearestTo(s, h.x, h.y, SKL.see * area, null, true) != null ? sklAim(s, ws.len * area, half, null) : null;
            if (a == null) w.cd = 0.1;
            else {
              w.cd = ws.cd * s.stats.cd; s.sklN++; s.events.Add("sklroll");
              for (int i = 0; i < Max(1, ws.count); i++) { double b = a.Value + (i % 4 == 0 ? 0 : i % 4 == 1 ? PI : i % 4 == 2 ? PI / 2 : -PI / 2); all.Add(new SklPin { id = ++s.sklSeq, leg = ++s.sklLeg, st = "out", t = 0, x = h.x + Cos(b) * SKL.start, y = h.y + Sin(b) * SKL.start, a = b, d = SKL.start, D = ws.len * area, n = 0, N = 0, roll = 0, full = 0, half = half, src = w.id }); }
            }
          }
          foreach (var P in all) sklRun(s, w, ws, P, dt);
          if (all.Exists(P => P.st == "gone")) w.skl = all.FindAll(P => P.st != "gone");
          sklLoot(s, k0, n0);
        }
        static void sklRun(Game s, Weapon w, WNums ws, SklPin P, double dt) {
          var h = s.hero; double flat = ws.flat * s.stats.dur;
          P.t += dt; P.half = ws.half * s.stats.area;
          if (P.st == "turn") { if (P.t >= SKL.turn) { P.st = "back"; P.t = 0; P.d = 0; P.a += PI; P.leg = ++s.sklLeg; s.events.Add("sklback"); } return; }
          if (P.st == "back") { double g = (Atan2(h.y - P.y, h.x - P.x) - P.a) % (PI * 2); if (g > PI) g -= PI * 2; else if (g < -PI) g += PI * 2; double b = (SKL.bend + SKL.bends * P.t) * dt; P.a += Max(-b, Min(b, g)); }
          double v = ws.speed * (P.st == "on" ? SKL.rush : P.st == "out" ? 1.15 - 0.45 * P.d / P.D : 1), c = Cos(P.a), q = Sin(P.a);
          P.x += c * v * dt; P.y += q * v * dt; P.d += v * dt; P.roll += v * dt / sklR(P);
          double load = 1 + ws.heavy * Max(0, (P.st == "on" ? P.N : P.n) - 1), big = T(P.full) ? SKL.full : 1;
          foreach (var (off, e) in sklMeet(s, P, P.st == "back" ? SKL.sticky : 0)) {
            if (e.dead) continue;
            e.sklN = P.leg;
            double k = e.boss ? SKL.boss : e.elite ? SKL.elite : 1, side = off >= 0 ? 1 : -1;
            if (P.st == "on") { sklHit(s, e, ws.cast * SKL.share * load * big * (e.boss ? SKL.slam : k), c - q * side * 0.6, q + c * side * 0.6, ws.kb, SKL.lie); continue; }
            if (P.st == "back" && P.n < ws.cap && kasFit(e)) {
              if (!(e.sklF > s.t)) sklHit(s, e, Min(ws.dmg * load, e.hp * SKL.soft), c, q, 0, 0);
              if (e.dead) continue;
              e.lasso = new Lasso { ph = "skl", m = P.id, i = P.n++, t = 0, u = Max(-P.half + 2, Min(P.half - 2, off)), w = P.roll, hit = new List<double>() }; e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.sklF = 0;
              s.sklWound++; s.events.Add("skltake" + Min(4, Floor((P.n - 1) / 2)));
              if (!T(P.full) && P.n >= Min(ws.cap, ws.fill)) { P.full = 1; s.events.Add("sklfull"); }
              continue;
            }
            sklHit(s, e, kasFit(e) ? Min(ws.dmg * load, e.hp * SKL.soft) : ws.dmg * load * k, c - q * side * 0.6, q + c * side * 0.6, ws.kb, flat);
          }
          foreach (var e in sklOn(s, P)) { var L = e.lasso; double z = (L.i * 0.618 + 0.5) % 1; L.u += ((z * 2 - 1) * (P.half - 3) - L.u) * Min(1, 5 * dt); e.x = P.x - q * L.u; e.y = P.y + c * L.u; }   // spread along it
          if (P.st == "out") { if (P.d >= P.D) { P.st = "turn"; P.t = 0; addFx(s, new Fx { type = "skllane", x = P.x - c * (P.d - SKL.start), y = P.y - q * (P.d - SKL.start), x1 = P.x, y1 = P.y, w = P.half, n = 0, seed = P.id % 97, t = 0, life = 0.6 }); } return; }
          if (P.st == "back") { if (Hypot(h.x - P.x, h.y - P.y) < SKL.hop || P.t > SKL.late) sklHome(s, w, ws, P); return; }
          // past him: it unrolls, and lays them out one after another
          var on = sklOn(s, P); double due = P.d >= P.D ? 0 : Ceil(P.N * (1 - P.d / P.D));
          while (on.Count > due) {
            var e = on[on.Count - 1]; on.RemoveAt(on.Count - 1);
            e.lasso = null; e.under = false; e.sklN = P.leg; P.n--; e.x -= c * 5; e.y -= q * 5;
            sklHit(s, e, ws.cast * load * big, -c, -q, 0, SKL.lie);
          }
          if (P.d >= P.D) { P.st = "gone"; s.events.Add("sklend"); addFx(s, new Fx { type = "skllane", x = P.x - c * P.d, y = P.y - q * P.d, x1 = P.x, y1 = P.y, w = P.half, n = 1, seed = P.id % 97, t = 0, life = 0.9 }); addFx(s, new Fx { type = "sklend", x = P.x, y = P.y, a = P.a, w = P.half, t = 0, life = 0.35 }); }
        }
        static void sklHome(Game s, Weapon w, WNums ws, SklPin P) {   // at his feet
          var h = s.hero;
          if (!T(P.n)) { P.st = "gone"; s.events.Add("sklcatch"); return; }
          P.N = P.n; s.sklBest = Max(s.sklBest, P.n); s.sklRolls++; if (T(P.full)) s.sklFull++;
          if (T(ws.slice)) { sklCut(s, w, ws, P); return; }
          P.D = Min(SKL.far, SKL.on + SKL.per * P.n) * s.stats.area;
          Foe boss = null; double bd = SKL.far; foreach (var e in s.enemies) if (e.boss && !e.dead && e.lasso == null && grdFair(e)) { double d = Hypot(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; boss = e; } }
          if (boss != null) { P.a = Atan2(boss.y - h.y, boss.x - h.x); P.D = Max(P.D, bd + 14); }   // as far as the guardian is
          else { var a = sklAim(s, P.D, P.half, P.a); if (a != null) P.a = a.Value; }
          P.st = "on"; P.t = 0; P.d = 0; P.leg = ++s.sklLeg; P.x = h.x; P.y = h.y; s.sklHop = s.t;
          s.events.Add(T(P.full) ? "sklon1" : "sklon0");
        }
        static void sklCut(Game s, Weapon w, WNums ws, SklPin P) {   // Яблочный рулет: knives, and slices roll off to all sides
          var h = s.hero; var on = sklOn(s, P); double n = Min(SKL.most, SKL.least + Ceil(P.N / SKL.some)), dmg = ws.cast * (1 + ws.heavy * (P.N - 1)) * (T(P.full) ? SKL.full : 1);
          for (int i = 0; i < on.Count; i++) { var e = on[i]; double b = P.a + (double)i / on.Count * PI * 2; e.lasso = null; e.under = false; e.x = h.x + Cos(b) * 15; e.y = h.y + Sin(b) * 15; sklHit(s, e, dmg, Cos(b), Sin(b), 0, SKL.lie); }
          for (int i = 0; i < n; i++) s.sklCuts.Add(new SklCut { x = h.x, y = h.y, a = P.a + (i + 0.5) / n * PI * 2, d = 0, D = ws.slice * s.stats.area, leg = ++s.sklLeg, r = SKL.cutR * s.stats.area, dmg = dmg * SKL.share, kb = ws.kb, src = w.id, roll = i, full = P.full });
          if (T(P.full) && h.hp > 0 && h.hp < h.maxHp && chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + SKL.snack); s.sklFed += h.hp - was; addFx(s, new Fx { type = "sklsnack", x = h.x, y = h.y, t = 0, life = 0.7 }); }
          P.n = 0; P.st = "gone"; s.sklHop = s.t;
          addFx(s, new Fx { type = "sklcut", x = P.x, y = P.y, a = P.a, w = P.half, n = n, t = 0, life = 0.35 });
          s.events.Add(T(P.full) ? "sklcut1" : "sklcut0");
        }
        static void sklSlices(Game s, double dt) {
          double k0 = s.kills; int n0 = s.gems.Count; var src = s.dmgSrc;
          foreach (var C in s.sklCuts) {
            double v = SKL.cutV * (1.1 - 0.6 * C.d / C.D), c = Cos(C.a), q = Sin(C.a); var near = new List<Foe>();
            C.x += c * v * dt; C.y += q * v * dt; C.d += v * dt; C.roll += v * dt / C.r;
            forEnemiesNear(s, C.x, C.y, C.r + 14, e => { if (e.sklN != C.leg && grdFair(e) && !e.prop && e.lasso == null && Hypot(e.x - C.x, e.y - C.y) < C.r + e.r * 0.6) near.Add(e); });
            s.dmgSrc = C.src;
            foreach (var e in near) { if (e.dead) continue; e.sklN = C.leg; s.sklHits++; s.events.Add("sklslice" + s.sklHits % 2); damageEnemy(s, e, C.dmg * (e.boss ? SKL.boss : e.elite ? SKL.elite : 1), c, q, e.boss ? 0 : C.kb); }
            if (C.d >= C.D) addFx(s, new Fx { type = "sklcrumb", x = C.x, y = C.y, a = C.a, seed = C.leg % 97, t = 0, life = 0.35 });
          }
          s.dmgSrc = src; sklLoot(s, k0, n0);
          if (s.sklCuts.Exists(C => C.d >= C.D)) s.sklCuts = s.sklCuts.FindAll(C => C.d < C.D);
        }
    }
}
