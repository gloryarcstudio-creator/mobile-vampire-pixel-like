// core.js: Тридцать три богатыря (C389): btrR, btrTake, btrFiles, btrOrder, btrOut, btrFall, btrHurt, btrPush, btrMarch, btrShields, btrStabs, btrWave, btrSystem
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
        // ---------- Тридцать три богатыря: knights out of the sea, a wall before him as he runs, a ring of shields as he stands ----------
        // `s.btr` (see BtrSquad in State.cs). The men of a file stand in the order of L: when one falls the next steps forward by himself. e.btrW: which wave has struck him, e.btrAt when he last broke a shield
        static double btrR(double n, CfgPropsKnights C) => Max(C.ring.min, n * C.ring.gap / (PI * 2));
        static void btrTake(Game s) {
          var C = CONFIG.props.knights; var h = s.hero; var D = s.btr;
          s.btrN++; s.events.Add("btrtake"); addFx(s, new Fx { type = "btrsplash", x = h.x, y = h.y, t = 0, life = 0.7 });
          if (D == null || D.st != "march") D = s.btr = new BtrSquad { id = s.btrN, st = "march", t = 0, a = Atan2(h.dirY, h.dirX), ring = false, still = 0, x = 0, y = 0, @out = 0, em = 0, no = 0, hit = 0, lost = 0, cx = h.x, cy = h.y, crun = 0, cmv = 0, fx = h.dirX < 0 ? -1 : 1, L = new List<BtrMan>() };
          D.t = 0; D.x = h.x; D.y = h.y; D.@out = C.n - D.L.Count;
        }
        static int[] btrFiles(BtrSquad D, CfgPropsKnights C) { var n = new int[(int)C.cols]; foreach (var k in D.L) n[(int)k.c]++; return n; }
        static void btrOrder(Game s, BtrSquad D) {   // who stands where in the ring: he who was in front stays in front, the ends of the wall close behind the hero
          var h = s.hero; var at = new Dictionary<double, double>();
          foreach (var k in D.L) { double w = Atan2(k.y - h.y, k.x - h.x) - D.a; w -= PI * 2 * Round(w / (PI * 2)); at[k.i] = w; }
          var by = new List<BtrMan>(D.L); by.Sort((a, b) => { double q = at[a.i] - at[b.i]; return q != 0 ? (q < 0 ? -1 : 1) : a.i.CompareTo(b.i); });
          for (int j = 0; j < by.Count; j++) by[j].o = j;
        }
        static void btrOut(Game s, BtrSquad D, CfgPropsKnights C) {   // one more out of the water, into the shortest file, the middle ones first
          var n = btrFiles(D, C); double m = (C.cols - 1) / 2; int b = 0, i = (int)D.no++;
          for (int c = 1; c < C.cols; c++) if (n[c] < n[b] || (n[c] == n[b] && Abs(c - m) < Abs(b - m))) b = c;
          D.L.Add(new BtrMan { i = i, x = D.x + (i * 7 % 11 - 5) * 3, y = D.y + (i * 5 % 7 - 3) * 2.4, hp = C.hp, cd = 0.3 + i % 5 * 0.07, k = 0, g = 0, tx = 1, ty = 0, c = b, o = 0, up = 0.35, run = i * 5, mv = 1, fx = D.fx });
          if (D.ring) btrOrder(s, D);
          if (i % 11 == 0) s.events.Add("btrrow");
        }
        static void btrFall(Game s, BtrSquad D, CfgPropsKnights C, BtrMan K) {   // his last shield is gone: he is foam
          D.L.RemoveAt(D.L.IndexOf(K)); s.btrFell++; D.lost++;
          addFx(s, new Fx { type = "btrfoam", x = K.x, y = K.y, k = K.i, t = 0, life = 0.6 }); s.events.Add("btrfall");
          if (D.L.Count == C.few) s.events.Add("btrfew");
          if (!D.L.Exists(k => k.c == K.c)) {   // nobody left in his file: the last man of the deepest one steps in
            var n = btrFiles(D, C); int b = -1;
            for (int c = 0; c < C.cols; c++) if (n[c] > 1 && (b < 0 || n[c] > n[b] || (n[c] == n[b] && Abs(c - K.c) < Abs(b - K.c)))) b = c;
            if (b >= 0) for (int i = D.L.Count - 1; i >= 0; i--) if (D.L[i].c == b) { D.L[i].c = K.c; break; }
          }
          if (D.ring) btrOrder(s, D);
        }
        static void btrHurt(Game s, BtrSquad D, Foe e, double dmg, double part, double elite, double boss, double kb, double ux, double uy) {
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
          damageEnemy(s, e, e.boss ? e.maxHp * boss : e.elite ? e.maxHp * elite : dmg * enemyHpMul(s) + e.maxHp * part, ux, uy, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.softHit = false; s.btrKills += s.kills - k0;
          D.hit++; s.btrBest = Max(s.btrBest, D.hit);
        }
        static void btrPush(Game s, Foe e, double dt) {   // nobody walks through a man, but whoever presses on him breaks his shields
          var C = CONFIG.props.knights; var D = s.btr; var h = s.hero; var G = C.ring; double hx = e.x - h.x, hy = e.y - h.y, hd = Hypot(hx, hy);
          if (D.st == "wave" || hd > 100 || D.L.Count == 0) return;
          double ox = hd > 1e-6 ? hx / hd : 1, oy = hd > 1e-6 ? hy / hd : 0, w = e.boss ? C.giant : e.elite ? C.heavy : 1;
          if (D.ring && D.L.Count >= G.hold) {
            double R = btrR(D.L.Count, C) + e.r * 0.6, q = Hypot(hx, hy / G.squash);
            if (q < R) { double v = Min(G.@out * dt * w, R - q); e.x += ox * v; e.y += oy * v; }
          }
          foreach (var k in D.L) {
            double dx = e.x - k.x, dy = e.y - k.y, R = C.r + e.r; if (dx >= R || dx <= -R || dy >= R || dy <= -R) continue;
            double d = Hypot(dx, dy); if (d >= R) continue;
            double ux = (d > 1e-6 ? dx / d : ox) + ox * C.outw, uy = (d > 1e-6 ? dy / d : oy) + oy * C.outw, u = Or(Hypot(ux, uy), 1), v = (R - d) * w;
            e.x += ux / u * v; e.y += uy / u * v;
            if (s.t - Or(e.btrAt, -9) >= C.bite && !(e.dazeT > 0)) { e.btrAt = s.t; k.hp -= e.boss ? C.crush : e.elite ? C.gash : 1; k.g = 0.2; }
          }
        }
        static void btrMarch(Game s, BtrSquad D, CfgPropsKnights C, double dt) {   // each to his place
          var h = s.hero; var G = C.ring; var full = btrFiles(D, C); var at = new int[full.Length]; var row = new int[full.Length]; double n = D.L.Count, ux = Cos(D.a), uy = Sin(D.a), R = btrR(n, C); int m = 0;
          for (int c = 0; c < full.Length; c++) { at[c] = m; if (full[c] > 0) m++; }
          if (Abs(ux) > 0.2) D.fx = ux > 0 ? 1 : -1;
          foreach (var k in D.L) {
            double tx, ty;
            if (D.ring) { double A = D.a - PI + (k.o + 0.5) / n * PI * 2; tx = h.x + Cos(A) * R; ty = h.y + Sin(A) * R * G.squash; }
            else { double sd = (at[(int)k.c] - (m - 1) / 2.0) * C.side, f = C.ahead - row[(int)k.c]++ * C.row - C.bow * sd * sd; tx = h.x + ux * f - uy * sd; ty = h.y + uy * f + ux * sd; }
            double dx = tx - k.x, dy = ty - k.y, d = Hypot(dx, dy), v = Min(d, Max(C.run, d * 7) * dt);
            if (d > 0) { k.x += dx / d * v; k.y += dy / d * v; } k.run += v; k.mv = v > 14 * dt ? 1 : 0;
            k.fx = k.k > 0 && Abs(k.tx) > 0.2 ? (k.tx > 0 ? 1 : -1) : D.ring ? (k.x < h.x ? -1 : 1) : D.fx;
            if (k.k > 0) k.k -= dt; if (k.g > 0) k.g -= dt; if (k.cd > 0) k.cd -= dt; if (k.up > 0) k.up -= dt;
          }
          double ex = h.x - (h.dirX < 0 ? -15 : 15) - D.cx, ey = h.y - 4 - D.cy, ed = Hypot(ex, ey), ev = Min(ed, Max(70, ed * 5) * dt);   // the old man keeps by his side
          if (ed > 0) { D.cx += ex / ed * ev; D.cy += ey / ed * ev; } D.crun += ev; D.cmv = ev > 14 * dt ? 1 : 0;
        }
        static void btrShields(Game s, BtrSquad D, CfgPropsKnights C) {   // a shot breaks on them
          var h = s.hero;
          foreach (var z in s.hazards) {
            if (!flyingShot(z) || Abs(z.x - h.x) > 90 || Abs(z.y - h.y) > 90) continue;
            var k = D.L.Find(o => Hypot(z.x - o.x, z.y - o.y) < C.shot); if (k == null) continue;
            z.dead = true; k.g = 0.3; k.hp--; s.btrShots++; addFx(s, new Fx { type = "btrblock", x = z.x, y = z.y, t = 0, life = 0.35 }); s.events.Add("btrblock");
          }
        }
        static void btrStabs(Game s, BtrSquad D, CfgPropsKnights C) {
          foreach (var k in D.L) {
            if (k.cd > 0 || k.up > 0) continue; Foe b = null; double bd = 1e9;
            forEnemiesNear(s, k.x, k.y, C.reach + 24, e => { if (!mitFair(e) || e.lasso != null) return; double q = Hypot(e.x - k.x, e.y - k.y) - e.r; if (q < C.reach && (q < bd || (q == bd && e.id < b.id))) { bd = q; b = e; } });
            if (b == null) continue;
            double dx = b.x - k.x, dy = b.y - k.y, d = Or(Hypot(dx, dy), 1); k.tx = dx / d; k.ty = dy / d; k.k = C.stab; k.cd = C.every;
            addFx(s, new Fx { type = "btrstab", x = b.x - k.tx * b.r * 0.7, y = b.y - k.ty * b.r * 0.7, k = k.i, t = 0, life = 0.2 }); s.btrHits++; s.events.Add("btrstab" + (int)(k.i % 3));
            btrHurt(s, D, b, C.dmg, C.part, C.elite, C.boss, C.kb, k.tx, k.ty);
          }
        }
        static void btrWave(Game s, BtrSquad D, CfgPropsKnights C, double dt) {   // they go home, and the crowd with them
          var W = C.wave; double r0 = D.r, w = W.w + W.more * D.n, ux = Cos(D.a), uy = Sin(D.a), v = W.v * dt; D.r = Min(W.len, r0 + v);
          if (r0 >= W.len) { if (D.t >= W.len / W.v + C.gone) s.btr = null; return; }
          int n = 0; var got = new List<Foe>();
          forEnemiesNear(s, D.wx + ux * D.r, D.wy + uy * D.r, w + 40, e => {
            if (!mitFair(e) || e.lasso != null) return;
            double dx = e.x - D.wx, dy = e.y - D.wy, f = dx * ux + dy * uy, sd = Abs(dy * ux - dx * uy);
            if (f < D.r - W.band || f > D.r + e.r || sd > w + e.r * 0.5) return;
            if (!e.boss) { double c = v * W.carry * (e.elite ? C.heavy : 1); e.x += ux * c; e.y += uy * c; }
            if (e.btrW != D.id) got.Add(e);
          });
          foreach (var e in got) {
            e.btrW = D.id; n++; if (e.dead) continue; if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), W.daze * (e.elite ? 0.4 : 1));
            addFx(s, new Fx { type = "btrwash", x = e.x, y = e.y, k = e.id % 7, t = 0, life = 0.35 }); btrHurt(s, D, e, W.dmg, W.part + W.full * D.n / C.n, W.elite, W.boss, W.kb, ux, uy);
          }
          if (n > 0) { s.btrWashed += n; s.events.Add("btrwash"); }
          if (D.r >= W.len) { addFx(s, new Fx { type = "btrsurf", x = D.wx + ux * D.r, y = D.wy + uy * D.r, a = D.a, r = w, t = 0, life = 0.8 }); s.events.Add("btrsurf"); }
        }
        static void btrGone(Game s, BtrSquad D) { addFx(s, new Fx { type = "btrfoam", x = D.cx, y = D.cy, k = 0, big = true, t = 0, life = 0.6 }); s.events.Add("btrbye"); s.btr = null; }   // the old man goes last
        static void btrSystem(Game s, double dt) {
          var C = CONFIG.props.knights; var D = s.btr; var h = s.hero; D.t += dt;
          if (D.st == "wave") { btrWave(s, D, C, dt); return; }
          double to = D.st == "end" ? D.aim : h.moving ? Atan2(h.dirY, h.dirX) : D.a, w = to - D.a; w -= PI * 2 * Round(w / (PI * 2));
          double most = C.turn * (D.st == "end" ? 3 : 1) * dt; if (!D.ring) D.a += Max(-most, Min(most, w));
          if (D.st == "march") {
            if (h.moving) { D.still = 0; if (D.ring) { D.ring = false; s.events.Add("btrgo"); } }
            else if ((D.still += dt) >= C.still && !D.ring && D.L.Count > 0) { D.ring = true; s.btrRings++; btrOrder(s, D); s.events.Add("btrring"); }
            if (D.@out > 0) { D.em += dt; while (D.@out > 0 && D.em >= C.each) { D.em -= C.each; D.@out--; btrOut(s, D, C); } }
          }
          foreach (var k in D.L.FindAll(o => o.hp <= 0)) btrFall(s, D, C, k);
          btrMarch(s, D, C, dt); btrShields(s, D, C); btrStabs(s, D, C);
          if (D.st == "march") {
            if (D.L.Count == 0 && !(D.@out > 0)) { btrGone(s, D); return; }
            if (D.t < C.t && !s.over && h.hp > 0) return;
            var (x, y) = dvoAim(s, 100, 34); D.st = "end"; D.t = 0; D.@out = 0; D.ring = false; D.aim = Atan2(y - h.y, x - h.x); s.events.Add("btrcall"); return;
          }
          if (D.t < C.end) return;
          if (D.L.Count == 0) { btrGone(s, D); return; }
          D.st = "wave"; D.t = 0; D.a = D.aim; D.wx = h.x; D.wy = h.y; D.r = 0; D.n = D.L.Count; s.btrHome += D.n; D.L = new List<BtrMan>(); s.events.Add("btrwave");
        }
    }
}
