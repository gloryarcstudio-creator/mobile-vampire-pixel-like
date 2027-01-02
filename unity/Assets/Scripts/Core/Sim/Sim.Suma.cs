// core.js: Двое из сумы (C380): dvoBalls, dvoTake, dvoHurt, dvoCount, dvoBat, dvoFly, dvoAim, dvoLand, dvoSystem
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
        // ---------- Двое из сумы: two lads with cudgels bat a foe to each other through the crowd ----------
        // `s.dvo` (see DvoPair in State.cs). The balls are held in `e.lasso` like one in a noose, `under` (no weapon finds them): ph 'dvo' {m the id, i whose cudgel he is off, q s of the flight
        // (below 0 he is still on the cudgel), air, x0, y0, c passes of his, hit whom he has struck}, then ph 'dvofly' {t, air, x0, y0, x1, y1}, on his way into the crowd
        static List<Foe> dvoBalls(Game s) => s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "dvo");
        static void dvoTake(Game s) {
          var C = CONFIG.props.suma; var h = s.hero; var D = s.dvo;
          s.dvoN++; s.events.Add("dvotake");
          if (D != null && (D.st == "up" || D.st == "play")) { D.T += C.t; return; }   // they are out already: so much the longer
          if (D != null) foreach (var e in dvoBalls(s)) skpFree(e, 0.6);
          D = s.dvo = new DvoPair { id = s.dvoN, st = "up", t = 0, T = C.t, a = Atan2(h.dirY, h.dirX), n = 0, hit = 0, x = h.x, y = h.y, L = new List<DvoLad>() };
          for (int i = 0; i < 2; i++) D.L.Add(new DvoLad { x = h.x, y = h.y, k = 0, cd = 0.3 * i, run = 0, mv = 0, w = 0, fx = i != 0 ? 1 : -1 });
        }
        static void dvoHurt(Game s, Foe e, double dmg, double part, double elite, double boss, double kb, double ux, double uy) {   // a blow of theirs
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, e, e.boss ? e.maxHp * boss : e.elite ? e.maxHp * elite : dmg * enemyHpMul(s) + e.maxHp * part, ux, uy, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.dvoKills += s.kills - k0;
        }
        static void dvoCount(Game s, double n) { var D = s.dvo; if (D != null) { D.hit += n; s.dvoBest = Max(s.dvoBest, D.hit); } }
        static void dvoBat(Game s, DvoPair D, CfgPropsSuma C, Foe e, int i, double c) {   // lad i sends him to the other; c: which pass of his this is
          var P = D.L[i]; var src = s.dmgSrc; double k0 = s.kills; P.k = C.swing;
          e.under = false; s.dmgSrc = null; damageEnemy(s, e, e.maxHp * C.self, 0, 0, 0); s.dmgSrc = src; s.dvoKills += s.kills - k0;
          addFx(s, new Fx { type = "dvobat", x = e.x, y = e.y, k = i, n = c, t = 0, life = 0.28 });
          if (e.dead) { s.events.Add("dvopop"); return; }
          e.under = true; e.kbx = e.kby = 0; e.slowT = 0;
          e.lasso = new Lasso { ph = "dvo", m = D.id, t = 0, i = i, q = -C.hold, air = 1, x0 = e.x, y0 = e.y, c = c, hit = new List<double>() };
          D.n++; s.dvoPass++; s.events.Add("dvobat" + (int)Min(5, c));
          if (Array.IndexOf(C.more, D.n) >= 0) s.events.Add("dvomore");
        }
        static void dvoFly(Game s, DvoPair D, CfgPropsSuma C, Foe e, double dt) {   // one of the balls, on his way to the other lad
          var L = e.lasso; var P = D.L[(int)L.i]; var Q = D.L[1 - (int)L.i]; L.q += dt;
          if (L.q < 0 || (D.st == "end" && L.q > 1e8)) { e.x = P.x + P.fx * 7; e.y = P.y - 1; return; }
          if (L.q - dt < 0) { L.x0 = e.x; L.y0 = e.y; L.air = Max(C.least, Hypot(Q.x - e.x, Q.y - e.y) / C.v); }
          double k = Min(1, L.q / L.air), x = e.x, y = e.y; e.x = L.x0 + (Q.x + Q.fx * 7 - L.x0) * k; e.y = L.y0 + (Q.y - 1 - L.y0) * k;
          double vx = e.x - x, vy = e.y - y, v = Or(Hypot(vx, vy), 1), ux = vx / v, uy = vy / v; int n = 0;
          forEnemiesNear(s, e.x, e.y, C.r + 24, o => {
            if (o == e || !mitFair(o) || o.lasso != null || L.hit.Contains(o.id) || s.t - Or(o.dvoAt, -9) < C.again || Hypot(o.x - e.x, o.y - e.y) >= C.r + o.r) return;
            double side = (o.y - e.y) * ux - (o.x - e.x) * uy >= 0 ? 1 : -1;
            L.hit.Add(o.id); o.dvoAt = s.t; n++;
            addFx(s, new Fx { type = "dvohit", x = (o.x + e.x) / 2, y = (o.y + e.y) / 2, k = L.hit.Count, n = 0, t = 0, life = 0.3 });
            dvoHurt(s, o, C.dmg, C.part, C.elite, C.boss, C.kb, ux * 0.35 - uy * side * 0.94, uy * 0.35 + ux * side * 0.94);
          });
          if (n > 0) { s.dvoHits += n; dvoCount(s, n); s.events.Add("dvohit" + L.hit.Count % 3); }
          if (k < 1) return;
          if (D.st == "end") { L.i = 1 - L.i; L.q = 1e9; return; }   // caught, and kept for the last blow
          dvoBat(s, D, C, e, 1 - (int)L.i, L.c + 1);
        }
        static (double, double) dvoAim(Game s, double far, double r) {   // where the crowd is the thickest
          var h = s.hero; var F = s.enemies.FindAll(e => mitFair(e) && e.lasso == null && Hypot(e.x - h.x, e.y - h.y) < far); Foe b = null; int bn = 0;
          foreach (var e in F) { int n = 0; foreach (var o in F) if (Hypot(o.x - e.x, o.y - e.y) < r) n += o.boss ? 4 : o.elite ? 2 : 1; if (n > bn) { bn = n; b = e; } }
          return b != null ? (b.x, b.y) : (h.x + h.dirX * 70, h.y + h.dirY * 70);
        }
        static void dvoLand(Game s, Foe o, Lasso L) {   // batted into the crowd
          var E = CONFIG.props.suma.end; double k = Min(1, L.t / L.air);
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k; if (k < 1) return;
          var near = new List<Foe>(); skpFree(o, E.daze);
          forEnemiesNear(s, o.x, o.y, E.r + 24, e => { if (e != o && mitFair(e) && Hypot(e.x - o.x, e.y - o.y) < E.r + e.r * 0.5) near.Add(e); });
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - o.x, dy = e.y - o.y, d = Or(Hypot(dx, dy), 1);
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), E.daze * (e.elite ? 0.4 : 1));
            dvoHurt(s, e, E.dmg, E.part, E.elite, E.boss, E.kb, dx / d, dy / d);
          }
          dvoHurt(s, o, E.dmg, E.part, E.elite, E.boss, E.kb, 0, 0); s.dvoBursts++; s.dvoHits += near.Count; dvoCount(s, near.Count);
          addFx(s, new Fx { type = "dvoburst", x = o.x, y = o.y + o.r * 0.6, r = E.r, seed = o.id % 97, t = 0, life = 0.5 }); s.events.Add("dvoburst");
        }
        static void dvoSystem(Game s, double dt) {
          var C = CONFIG.props.suma; var D = s.dvo; var h = s.hero; D.t += dt;
          if (h.moving && D.st != "gone") { double w = Atan2(h.dirY, h.dirX) - D.a; w -= PI * Round(w / PI); D.a += Max(-C.turn * dt, Min(C.turn * dt, w)); }
          double pop = D.st == "up" ? Min(1, D.t / C.up) : D.st == "gone" ? Max(0, 1 - D.t / C.gone) : 1;
          for (int i = 0; i < 2; i++) {   // each to his place
            var P = D.L[i]; double g = i != 0 ? 1 : -1; var w = T(P.w) ? s.enemies.Find(e => e.id == P.w) : null;
            double x = w != null ? w.x : h.x + Cos(D.a) * C.side * g * pop, y = w != null ? w.y : h.y + Sin(D.a) * C.side * g * pop, dx = x - P.x, dy = y - P.y, d = Hypot(dx, dy), v = Min(d, Max(C.run, d * 6) * dt);
            if (d > 0) { P.x += dx / d * v; P.y += dy / d * v; } P.run += v; P.mv = v > 12 * dt ? 1 : 0;
            if (P.k > 0) P.k -= dt; if (P.cd > 0) P.cd -= dt;
          }
          DvoLad A = D.L[0], Z = D.L[1]; if (Abs(A.x - Z.x) > 4) { A.fx = A.x < Z.x ? 1 : -1; Z.fx = -A.fx; }
          if (D.st == "gone") { if (D.t >= C.gone) s.dvo = null; return; }
          if (D.st == "up") { if (D.t >= C.up) { D.st = "play"; D.t = 0; } return; }
          if (D.st == "play" && (D.t >= D.T || T(s.over) || h.hp <= 0)) { D.st = "end"; D.t = 0; s.events.Add("dvowind"); }
          foreach (var e in dvoBalls(s)) if (e.lasso.m == D.id) dvoFly(s, D, C, e, dt);
          if (D.st == "end") {
            foreach (var P in D.L) P.w = 0;
            if (D.t < C.end.wind) return;
            var (x, y) = dvoAim(s, C.end.far, C.end.r); var B = dvoBalls(s); double a = Atan2(y - h.y, x - h.x);
            for (int j = 0; j < B.Count; j++) { var e = B[j]; double o = (j - (B.Count - 1) / 2.0) * C.end.apart; e.lasso = new Lasso { ph = "dvofly", m = D.id, t = 0, air = C.end.air, x0 = e.x, y0 = e.y, x1 = x - Sin(a) * o, y1 = y + Cos(a) * o, hit = new List<double>() }; }
            foreach (var P in D.L) P.k = C.swing;
            D.st = "gone"; D.t = 0; s.events.Add(B.Count > 0 ? "dvoend" : "dvobye"); return;
          }
          int n = dvoBalls(s).Count + D.L.FindAll(P => T(P.w)).Count, most = 1; foreach (double m in C.more) if (D.n >= m) most++;
          for (int i = 0; i < 2; i++) {
            var P = D.L[i];
            if (T(P.w)) {   // after a new ball
              var e = s.enemies.Find(q => q.id == P.w);
              if (e == null || !mitFair(e) || !lassoable(e, C.big) || Hypot(e.x - h.x, e.y - h.y) > C.side + C.near) { P.w = 0; n--; }
              else { if (Hypot(e.x - P.x, e.y - P.y) < 13) { P.w = 0; P.cd = 0.3; s.dvoBalls++; dvoBat(s, D, C, e, i, 0); } continue; }
            }
            if (P.cd > 0 || P.k > 0) continue;
            var G = C.beat; var hit = new List<Foe>(); Foe b = null; double bd = C.near;
            forEnemiesNear(s, P.x, P.y, C.near + 24, e => {
              if (!mitFair(e) || e.lasso != null) return;
              double d = Hypot(e.x - P.x, e.y - P.y); if (d < G.r + e.r) hit.Add(e);
              if (n < most && lassoable(e, C.big) && !D.L.Exists(Q => Q.w == e.id) && (d < bd || (d == bd && b != null && e.id < b.id))) { bd = d; b = e; }
            });
            if (b != null) { n++; P.w = b.id; continue; }
            if (hit.Count == 0) continue;
            P.cd = G.every; P.k = C.swing;
            foreach (var e in hit) { double dx = e.x - P.x, dy = e.y - P.y, d = Or(Hypot(dx, dy), 1); if (e.dead) continue; addFx(s, new Fx { type = "dvohit", x = e.x - dx * 0.3, y = e.y - dy * 0.3, k = 1, n = 0, t = 0, life = 0.3 }); dvoHurt(s, e, G.dmg, G.part, G.elite, G.boss, G.kb, dx / d, dy / d); }
            s.dvoBeats += hit.Count; dvoCount(s, hit.Count); s.events.Add("dvobeat");
          }
        }
    }
}
