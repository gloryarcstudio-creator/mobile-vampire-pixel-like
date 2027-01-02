// core.js: Сковорода (C409): panFair, panOff, panAim, panHurt, panHop, panLump, panLumps, panToss, panThrow, panLand, panSlap, panWalk, panAct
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
        // Сковорода: w.pan (see State.cs); w.panR, caught in a row; the constants are explained at PAN in core.js
        internal sealed class PanK { public readonly double see = 125, sizzle = 0.32, gap = 0.22, up = 0.95, @catch = 14, reach = 150, fly = 0.3, grow = 0.07, more = 0.1, most = 6, full = 1.35, lump = 15, small = 0.4, hop = 0.26, hopR = 78, ram = 1, kb = 130, daze = 0.7, burn = 0.22, step = 0.5, walk = 0.8, boss = 2, elite = 1.3, sunR = 46, sunPer = 7, sunT = 0.75, sunFar = 95, butter = 190, lie = 0.7; public readonly double[] lead = { 0.62, 0.95 }, side = { 10, 27 }, still = { 16, 28 }; }
        internal static readonly PanK PAN = new PanK();
        static bool panFair(Foe e) => grdFair(e) && !e.prop;
        static bool panOff(Game s) { var h = s.hero; return h.fly != null || h.hp <= 0 || s.shaft != null && T(s.shaft.ride); }
        static (double x, double y)? panAim(Game s, double R, double far) {   // where it covers the most; a guardian is worth six, one that is blind already a third
          var h = s.hero; var all = new List<Foe>(); forEnemiesNear(s, h.x, h.y, far, e => { if (panFair(e) && inSight(s, e)) all.Add(e); }); if (all.Count == 0) return null;
          int step = Math.Max(1, (int)Ceil(all.Count / 24.0)); double best = -1, x = 0, y = 0;
          for (int i = 0; i < all.Count; i += step) {
            var a = all[i]; double n = 0; foreach (var o in all) if (Hypot(o.x - a.x, o.y - a.y) < R + o.r * 0.4) n += (o.boss ? 6 : o.elite ? 3 : 1) * (o.panT > s.t ? 0.35 : 1);
            n -= Hypot(a.x - h.x, a.y - h.y) / 200; if (n > best) { best = n; x = a.x; y = a.y; }
          }
          return (x, y);
        }
        static void panHurt(Game s, Foe e, double dmg, double ux, double uy, double kb) { s.panHits++; damageEnemy(s, e, dmg * (e.boss ? PAN.boss : e.elite ? PAN.elite : 1), ux, uy, e.boss ? 0 : e.elite ? kb * 0.35 : kb); }
        static bool panHop(Game s, PanLump L) {   // where the lump hops to: whoever is in reach, sooner one with others about him, whom it has not gone for yet
          double best = -1e9; Foe to = null;
          forEnemiesNear(s, L.x, L.y, PAN.hopR, e => {
            if (!panFair(e) || L.hit.Contains(e.id)) return; double d = Hypot(e.x - L.x, e.y - L.y); if (d > PAN.hopR) return; double n = 0;
            forEnemiesNear(s, e.x, e.y, L.r + 6, o => { if (panFair(o) && Hypot(o.x - e.x, o.y - e.y) < L.r + 6) n += o.boss ? 4 : o.elite ? 2 : 1; });
            double v = n - d / 45; if (v > best) { best = v; to = e; }
          });
          L.x0 = L.x; L.y0 = L.y; L.t = 0; L.T = PAN.hop;
          if (to != null) { L.x = to.x; L.y = to.y; L.hit.Add(to.id); } else L.left = 0;
          return to != null;
        }
        static bool panLump(Game s, WNums ws, PanState P, double x, double y, bool small) {   // комом
          var L = new PanLump { id = ++s.panSeq, x0 = x, y0 = y, x = x, y = y, t = 0, T = PAN.hop, left = Max(1, Round(ws.hops * (small ? PAN.small : 1))), d = ws.dmg * PAN.ram * (small ? PAN.small : 1), r = PAN.lump * s.stats.area * (small ? 0.75 : 1), small = small ? 1 : 0 };
          if (panHop(s, L)) { P.L.Add(L); return true; }
          addFx(s, new Fx { type = "pancrumb", x = x, y = y, r = L.r, seed = L.id % 97, t = 0, life = 0.5 }); return false;
        }
        static void panLumps(Game s, PanState P, double dt) {
          foreach (var L in P.L) {
            L.t += dt; if (L.t < L.T) continue;
            var all = new List<Foe>(); forEnemiesNear(s, L.x, L.y, L.r + 14, e => { if (panFair(e) && Hypot(e.x - L.x, e.y - L.y) < L.r + e.r * 0.6) all.Add(e); });
            double vx = L.x - L.x0, vy = L.y - L.y0, v = Or(Hypot(vx, vy), 1);
            foreach (var e in all) { double dx = e.x - L.x, dy = e.y - L.y, d = Or(Hypot(dx, dy), 1), ux = dx / d * 0.7 + vx / v * 0.6, uy = dy / d * 0.7 + vy / v * 0.6; s.panKnock++; if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), PAN.daze * (e.elite ? 0.5 : 1)); panHurt(s, e, L.d, ux, uy, PAN.kb); }
            addFx(s, new Fx { type = "pancrumb", x = L.x, y = L.y, r = L.r, seed = (L.id + L.left * 7) % 97, t = 0, life = 0.45 }); s.events.Add("panthud" + (int)(L.left % 2));
            L.left--; if (L.left > 0) panHop(s, L);
          }
          if (P.L.Exists(L => L.left <= 0)) P.L = P.L.FindAll(L => L.left > 0);
        }
        static double panMix(double[] q, double k) => q[0] + (q[1] - q[0]) * k;
        static double panMany(Game s, double x, double y) { double n = 0; forEnemiesNear(s, x, y, 30, e => { if (!e.prop && Hypot(e.x - x, e.y - y) < 30) n++; }); return n; }
        static void panToss(Game s, PanState P) {   // up with it
          var h = s.hero; double v = CONFIG.hero.speed * s.stats.speed * PAN.up, ux = h.dirX, uy = h.dirY, go = 0, off;
          if (h.moving) { go = v * panMix(PAN.lead, s.rng()); off = panMix(PAN.side, s.rng()); } else { double a0 = s.rng() * PI * 2; ux = Cos(a0); uy = Sin(a0); off = panMix(PAN.still, s.rng()); }
          double l = Or(Hypot(ux, uy), 1), k = s.rng() < 0.5 ? 1 : -1, ax = h.x + ux / l * go - uy / l * off * k, ay = h.y + uy / l * go + ux / l * off * k, bx = h.x + ux / l * go - uy / l * off * -k, by = h.y + uy / l * go + ux / l * off * -k;
          bool other = panMany(s, bx, by) < panMany(s, ax, ay);   // on the side with fewer foes
          P.st = "up"; P.t = 0; P.left--; P.x0 = h.x; P.y0 = h.y; P.x = other ? bx : ax; P.y = other ? by : ay; P.sp = s.rng(); s.panUp++; s.events.Add("pantoss" + (int)((P.of - P.left - 1) % 4));
        }
        static void panThrow(Game s, Weapon w, WNums ws, PanState P, bool full) {   // caught: off it goes
          var h = s.hero; double k = Min(PAN.most, w.panR), R = ws.wide * s.stats.area * (1 + PAN.grow * (k - 1)) * (full ? PAN.full : 1); var (x, y) = panAim(s, R, PAN.reach) ?? (h.x + h.dirX * 50, h.y + h.dirY * 50); double d = Hypot(x - h.x, y - h.y);
          P.S.Add(new PanFly { id = ++s.panSeq, x0 = h.x, y0 = h.y, x = x, y = y, t = 0, T = PAN.fly + d / 700, r = R, d = ws.dmg * (1 + PAN.more * (k - 1)), k = k, full = full ? 1 : 0, sun = 0 });
        }
        static void panLand(Game s, Weapon w, WNums ws, PanState P) {   // the one in the air has come down
          var h = s.hero; P.st = "gap"; P.t = 0;
          if (panOff(s) || Hypot(h.x - P.x, h.y - P.y) > PAN.@catch) {   // комом
            w.panR = 0; s.panMiss++; s.events.Add("panmiss"); addFx(s, new Fx { type = "panflop", x = P.x, y = P.y, t = 0, life = 0.7 }); panLump(s, ws, P, P.x, P.y, true); return;
          }
          P.got++; w.panR = Or(w.panR, 0) + 1; s.panGot++; s.panBest = Max(s.panBest, w.panR);
          bool full = P.left <= 0 && P.got >= P.of; panThrow(s, w, ws, P, full); addFx(s, new Fx { type = "pancatch", x = h.x, y = h.y, n = w.panR, full = full, t = 0, life = 0.6 }); s.events.Add("pancatch" + (int)Min(5, w.panR - 1));
          if (!full) return;
          s.panFull++; s.events.Add("panfull");
          if (ws.eat > 0 && h.hp > 0 && h.hp < h.maxHp && chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + ws.eat); s.panAte += h.hp - was; addFx(s, new Fx { type = "sklsnack", x = h.x, y = h.y, t = 0, life = 0.7 }); }
        }
        static void panSlap(Game s, WNums ws, PanState P, PanFly Q) {   // down on their heads
          int n = 0; var all = new List<Foe>(); forEnemiesNear(s, Q.x, Q.y, Q.r + 14, e => { if (panFair(e) && Hypot(e.x - Q.x, e.y - Q.y) < Q.r + e.r * 0.5) all.Add(e); });
          foreach (var e in all) {
            double dx = e.x - Q.x, dy = e.y - Q.y, d = Or(Hypot(dx, dy), 1); n++;
            if (!e.boss) { double t = ws.hold * (e.elite ? 0.5 : 1), a = Atan2(e.y - s.hero.y, e.x - s.hero.x); if (!(e.panT > s.t)) s.panBlind++; e.panT = Max(Or(e.panT, 0), s.t + t); e.panA = a + (s.rng() - 0.5) * 3.4; e.panH = s.t + PAN.step; e.panD = ws.dmg * PAN.burn; }
            panHurt(s, e, Q.d, dx / d, dy / d, T(Q.sun) ? PAN.butter : 20);
          }
          s.panSlapped += n; s.panMost = Max(s.panMost, n); P.D.Add(new PanDown { x = Q.x, y = Q.y, r = Q.r, t = 0, sun = Q.sun, n = n }); s.events.Add(T(Q.sun) ? "pansunny" : T(Q.full) ? "panslap1" : "panslap0");
        }
        static (double, double) panWalk(Game s, Foe e, double spd) {   // with a pancake over its eyes it wanders this way and that
          double a = e.panA + Sin(s.t * 2.6 + Or(e.phase, e.id)) * 1.1, v = Max(20, spd) * PAN.walk; e.cdx = Cos(a); e.cdy = Sin(a); return (e.cdx * v, e.cdy * v);
        }
        static void panAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; double k0 = s.kills; var P = w.pan ??= new PanState { id = 0, st = "rest", t = 0, left = 0, of = 0, got = 0, x0 = 0, y0 = 0, x = 0, y = 0, sp = 0 }; P.t += dt;
          if (P.L.Count > 0) panLumps(s, P, dt);
          foreach (var Q in P.S) { Q.t += dt; if (Q.t >= Q.T) panSlap(s, ws, P, Q); } if (P.S.Exists(Q => Q.t >= Q.T)) P.S = P.S.FindAll(Q => Q.t < Q.T);
          foreach (var D in P.D) D.t += dt; if (P.D.Exists(D => D.t >= PAN.lie)) P.D = P.D.FindAll(D => D.t < PAN.lie);
          for (int i = 0; i < s.enemies.Count; i++) { var e = s.enemies[i]; if (e.panT > s.t && !e.dead && s.t >= e.panH) { e.panH = s.t + PAN.step; s.panBurnt++; damageEnemy(s, e, e.panD, 0, 0, 0); } }   // it is hot
          if (P.st == "rest") {
            if ((w.cd -= dt) <= 0) { if (panOff(s) || nearestTo(s, h.x, h.y, PAN.see, null, true) == null) w.cd = 0.15; else { P.id++; P.st = "fry"; P.t = 0; P.left = P.of = Max(1, ws.count); P.got = 0; s.panN++; s.events.Add("panfry"); } }
          } else if (P.st == "fry") {
            if (P.t >= PAN.sizzle) { P.st = "gap"; P.t = 0; panLump(s, ws, P, h.x, h.y, false); s.events.Add("panlump"); }
          } else if (P.st == "gap") {
            if (P.t >= PAN.gap && !panOff(s)) {
              if (P.left > 0) panToss(s, P);
              else {   // the stack is done
                P.st = "rest"; w.cd = ws.cd * s.stats.cd;
                if (ws.sun > 0) { double R = (PAN.sunR + PAN.sunPer * P.got) * s.stats.area; if ((panAim(s, R, PAN.sunFar) ?? panAim(s, R, PAN.reach)) is (double qx, double qy)) { P.S.Add(new PanFly { id = ++s.panSeq, x0 = qx, y0 = qy, x = qx, y = qy, t = 0, T = PAN.sunT, r = R, d = ws.dmg * ws.sun, k = P.got, full = 1, sun = 1 }); s.panSuns++; s.events.Add("pansun"); } }
              }
            }
          } else if (P.t >= PAN.up) panLand(s, w, ws, P);
          s.panKills += s.kills - k0;
        }
    }
}
