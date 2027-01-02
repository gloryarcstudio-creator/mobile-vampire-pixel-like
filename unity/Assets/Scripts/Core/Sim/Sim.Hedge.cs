// core.js: испытание «Живая изгородь» (C377): hdgOn, hdgWall, hdgSet, hdgFlow, hdgCell, hdgGate, hdgClear, hdgGrow, hdgSolid, hdgPush, hdgTear, hdgFoe, hdgWay, hdgRound, hdgSystem, hdgShut, hdgPrick, hdgClose, hdgEnd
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
        // Испытание «Живая изгородь»: `s.hdg` {id, st, t s in that, x0, y0 its corner on the ground, H the hedges that lie across (index j·cols + i: over the cell i, j; the last row under the lowest), V those
        // that stand upright (j·(cols + 1) + i: left of the cell i, j); 0 none, 1 a hedge, 2 an opening; ex the ways out {i, j, d: 0 up, 1 right, 2 down, 3 left}; D how many cells it is from each cell to the
        // hero's, c that cell (−1: not reckoned yet); said: it has stirred, n foes the thorns have found}. st: "up" it stands, "snap" he is out and it has shut, "shut" it has closed on him, both till it has withered
        static bool hdgOn(Game s) => chMod(s, "hedge", 0, Max) > 0;
        internal static readonly int[][] HDG_WAY = { new[] { 0, -1 }, new[] { 1, 0 }, new[] { 0, 1 }, new[] { -1, 0 } };
        static int HC => (int)CONFIG.hedge.cols;
        static int HR => (int)CONFIG.hedge.rows;
        internal static double hdgWall(Hedge M, int i, int j, int d) => d == 0 ? M.H[j * HC + i] : d == 2 ? M.H[(j + 1) * HC + i] : d == 3 ? M.V[j * (HC + 1) + i] : M.V[j * (HC + 1) + i + 1];
        static void hdgSet(Hedge M, int i, int j, int d, double v) { if (d == 0) M.H[j * HC + i] = v; else if (d == 2) M.H[(j + 1) * HC + i] = v; else if (d == 3) M.V[j * (HC + 1) + i] = v; else M.V[j * (HC + 1) + i + 1] = v; }
        static readonly List<int> hdgQ = new List<int>();
        static void hdgFlow(Hedge M, int c)   // how far every cell is from the cell `c`
        {
          int cols = HC, rows = HR; var D = M.D; D.Clear(); var Q = hdgQ; Q.Clear(); Q.Add(c);
          for (int i = 0; i < cols * rows; i++) D.Add(-1);
          D[c] = 0;
          for (int q = 0; q < Q.Count; q++) {
            int i = Q[q] % cols, j = Q[q] / cols;
            for (int d = 0; d < 4; d++) {
              int a = i + HDG_WAY[d][0], b = j + HDG_WAY[d][1], k = b * cols + a;
              if (a < 0 || b < 0 || a >= cols || b >= rows || D[k] >= 0 || hdgWall(M, i, j, d) != 0) continue;
              D[k] = D[Q[q]] + 1; Q.Add(k);
            }
          }
          M.c = c;
        }
        static int hdgCell(Hedge M, double x, double y)   // the cell of a spot on the ground, −1 outside
        {
          var C = CONFIG.hedge; double i = Floor((x - M.x0) / C.cell), j = Floor((y - M.y0) / C.cell);
          return i < 0 || j < 0 || i >= C.cols || j >= C.rows ? -1 : (int)(j * C.cols + i);
        }
        internal static (double, double) hdgGate(Hedge M, HdgWay x)   // the middle of a way out, on the line of the outer hedge
        {
          var C = CONFIG.hedge; var w = HDG_WAY[(int)x.d];
          return (M.x0 + (x.i + 0.5 + w[0] * 0.5) * C.cell, M.y0 + (x.j + 0.5 + w[1] * 0.5) * C.cell);
        }
        static bool hdgClear(Game s)   // nothing solid where it would grow
        {
          var C = CONFIG.hedge; var h = s.hero; double w = C.cols * C.cell / 2 + 26, H = C.rows * C.cell / 2 + 26;
          bool at(double x, double y) => Abs(x - h.x) < w && Abs(y - h.y) < H;
          if (s.caravan != null || s.trader != null && at(s.trader.x, s.trader.y)) return false;
          if (s.gate != null && at(s.gate.x, s.gate.y) || s.hut != null && at(s.hut.x, s.hut.y) || s.organ != null && at(s.organ.x, s.organ.y) || s.vein != null && at(s.vein.x, s.vein.y)
            || s.sph != null && at(s.sph.x, s.sph.y) || s.anv != null && at(s.anv.x, s.anv.y) || s.rick != null && at(s.rick.x, s.rick.y) || s.saw != null && at(s.saw.x, s.saw.y)
            || s.samovar != null && at(s.samovar.x, s.samovar.y) || s.sman != null && at(s.sman.x, s.sman.y) || s.bkh != null && at(s.bkh.x, s.bkh.y) || s.swn != null && at(s.swn.x, s.swn.y)
            || s.dw != null && at(s.dw.x, s.dw.y) || s.sundew != null && at(s.sundew.x, s.sundew.y) || s.drake != null && at(s.drake.x, s.drake.y) || s.mill != null && at(s.mill.x, s.mill.y) || s.krs != null && at(s.krs.x, s.krs.y) || s.jst != null && at(s.jst.x, s.jst.y) || s.trl != null && at(s.trl.x, s.trl.y) || s.krv != null && at(s.krv.x, s.krv.y) || s.kch != null && at(s.kch.x, s.kch.y)) return false;
          foreach (var m in s.mounds) if (at(m.x, m.y)) return false;
          return true;
        }
        static void hdgGrow(Game s)   // it springs up round him
        {
          var C = CONFIG.hedge; var h = s.hero; int cols = HC, rows = HR, n = cols * rows, ci = cols / 2, cj = rows / 2, start = cj * cols + ci;
          var M = new Hedge { id = ++s.hdgId, st = "up", t = 0, x0 = h.x - (ci + 0.5) * C.cell, y0 = h.y + CONFIG.bog.foot - (cj + 0.5) * C.cell, H = new List<double>(), V = new List<double>(), ex = new List<HdgWay>(), D = new List<double>(), c = -1, said = false, n = 0 };
          for (int i = 0; i < cols * (rows + 1); i++) M.H.Add(1);
          for (int i = 0; i < (cols + 1) * rows; i++) M.V.Add(1);
          var seen = new bool[n]; var path = new List<int> { start }; var go = new List<int>();
          seen[start] = true;
          while (path.Count > 0) {   // wander from cell to cell, back where there is no new one, till all have been seen
            int k = path[path.Count - 1], i = k % cols, j = k / cols; go.Clear();
            for (int q = 0; q < 4; q++) { int a = i + HDG_WAY[q][0], b = j + HDG_WAY[q][1]; if (a >= 0 && b >= 0 && a < cols && b < rows && !seen[b * cols + a]) go.Add(q); }
            if (go.Count == 0) { path.RemoveAt(path.Count - 1); continue; }
            int d = go[(int)Floor(s.rng() * go.Count)], o = (j + HDG_WAY[d][1]) * cols + i + HDG_WAY[d][0];
            hdgSet(M, i, j, d, 0); seen[o] = true; path.Add(o);
          }
          double left = C.loops;
          for (int q = 0; q < 60 && left > 0; q++) {   // a few more ways through, so that it does not all hang on one
            int i = (int)Floor(s.rng() * cols), j = (int)Floor(s.rng() * rows), d = s.rng() < 0.5 ? 1 : 2;
            if ((d == 1 ? i == cols - 1 : j == rows - 1) || hdgWall(M, i, j, d) == 0) continue;
            hdgSet(M, i, j, d, 0); left--;
          }
          hdgFlow(M, start);
          var all = new List<HdgWay>();
          for (int i = 0; i < cols; i++) { all.Add(new HdgWay { i = i, j = 0, d = 0 }); all.Add(new HdgWay { i = i, j = rows - 1, d = 2 }); }
          for (int j = 0; j < rows; j++) { all.Add(new HdgWay { i = cols - 1, j = j, d = 1 }); all.Add(new HdgWay { i = 0, j = j, d = 3 }); }
          for (int q = all.Count - 1; q > 0; q--) { int k = (int)Floor(s.rng() * (q + 1)); var o = all[q]; all[q] = all[k]; all[k] = o; }
          for (double far = C.path; far >= 0 && M.ex.Count < C.gates; far--) foreach (var x in all) {
            double Dx = M.D[(int)(x.j * cols + x.i)];
            if (M.ex.Count >= C.gates || Dx != far && (far < C.path || Dx < far)) continue;
            var (gx, gy) = hdgGate(M, x);
            bool near = false; foreach (var o in M.ex) { var g = hdgGate(M, o); if (Hypot(g.Item1 - gx, g.Item2 - gy) < C.apart) { near = true; break; } }
            if (near) continue;
            M.ex.Add(x);
          }
          foreach (var x in M.ex) hdgSet(M, (int)x.i, (int)x.j, (int)x.d, 2);
          M.c = -1;
          s.hdg = M; s.hdgN++;
          s.events.Add("hdggrow");
        }
        static bool hdgSolid(Hedge M, bool edge) { var C = CONFIG.hedge; return M.st == "up" ? M.t >= (edge ? C.@out : C.grown) : M.st == "snap" && M.t < C.snap + C.hold; }
        // out of the hedges it stands in: `foot` where its feet are below its middle, `r` how round it is there. Only the four hedges that meet at the nearest corner can be in its way. Answers whether any was; with
        // `tear`, they are torn down instead
        static bool hdgPush(Game s, Body o, double foot, double r, bool tear)
        {
          var M = s.hdg; var C = CONFIG.hedge; int cols = HC, rows = HR; double fi = Round((o.x - M.x0) / C.cell), fj = Round((o.y + foot - M.y0) / C.cell);
          if (!(fi >= 0 && fj >= 0 && fi <= cols && fj <= rows)) return false;
          int i = (int)fi, j = (int)fj;
          bool hit = false;
          for (int d = 0; d < 4; d++) {   // up, right, down, left of the corner
            bool flat = d % 2 == 1; int a = d == 3 ? i - 1 : i, b = d == 0 ? j - 1 : j;
            if (flat ? a < 0 || a >= cols : b < 0 || b >= rows) continue;
            int k = flat ? b * cols + a : b * (cols + 1) + a; var W = flat ? M.H : M.V;
            if (W[k] != 1 || !hdgSolid(M, flat ? b == 0 || b == rows : a == 0 || a == cols)) continue;
            double xa = M.x0 + a * C.cell - C.w, xb = M.x0 + (flat ? a + 1 : a) * C.cell + C.w, ya = M.y0 + b * C.cell - C.w, yb = M.y0 + (flat ? b : b + 1) * C.cell + C.w, y = o.y + foot;
            double nx = Max(xa, Min(xb, o.x)), ny = Max(ya, Min(yb, y)), dx = o.x - nx, dy = y - ny, d2 = dx * dx + dy * dy;
            if (d2 >= r * r) continue;
            hit = true;
            if (tear) { hdgTear(s, M, W, k, flat, a, b); continue; }
            if (d2 > 1e-6) { double q = r / Sqrt(d2); o.x = nx + dx * q; o.y = ny - foot + dy * q; continue; }
            if (flat) o.y = (y < M.y0 + b * C.cell ? ya - r : yb + r) - foot; else o.x = o.x < M.x0 + a * C.cell ? xa - r : xb + r;   // right in it: out by the nearer side
          }
          return hit;
        }
        static void hdgTear(Game s, Hedge M, List<double> W, int k, bool flat, int a, int b)   // an elite or a guardian has gone through it
        {
          var C = CONFIG.hedge;
          W[k] = 0; M.c = -1; s.hdgTorn++;
          if (flat ? b == 0 : a == 0) M.ex.Add(new HdgWay { i = a, j = b, d = flat ? 0 : 3 }); else if (flat ? b == HR : a == HC) M.ex.Add(new HdgWay { i = flat ? a : a - 1, j = flat ? b - 1 : b, d = flat ? 2 : 1 });
          addFx(s, new Fx { type = "hdgtorn", x = M.x0 + (a + (flat ? 0.5 : 0)) * C.cell, y = M.y0 + (b + (flat ? 0 : 0.5)) * C.cell, flat = flat ? 1 : 0, n = s.hdgTorn, t = 0, life = 0.6 });
          s.events.Add("hdgtear");
        }
        static bool hdgWalks(EnemyDef def) => !T(def.@float) && !T(def.wobble) && !T(def.ghost) && !T(def.dive) && !T(def.thief) && !T(def.burrow);   // it goes on foot, so the hedges are in its way
        static void hdgFoe(Game s, Foe e, EnemyDef def)
        {
          if (!hdgWalks(def) || e.prop) return;
          if (e.boss || T(e.elite)) { if (s.hdg.st == "up") hdgPush(s, e, e.r * 0.6, e.r * 0.6, true); return; }
          hdgPush(s, e, e.r * 0.6, e.r * 0.6, false);
        }
        static (double, double) hdgWay(Game s, Foe e, EnemyDef def, double vx, double vy, double dx, double dy, double d)   // a foe making for the hero: by the ways of the maze
        {
          var M = s.hdg; var C = CONFIG.hedge; int cols = HC, rows = HR;
          if (M.st != "up" || M.t < C.grown || M.c < 0 || e.boss || T(e.elite) || T(e.state) || !hdgWalks(def)) return (vx, vy);
          double v = Hypot(vx, vy);
          if (v < 1 || vx * dx + vy * dy < 0.5 * v * d) return (vx, vy);   // about something else
          double x = e.x, y = e.y + e.r * 0.6, side = (e.id % 5 - 2) * 4; int c = hdgCell(M, x, y);   // they do not all tread in one line
          if (c >= 0) { vx *= C.slow; vy *= C.slow; v *= C.slow; }   // twigs catch at them
          if (c == M.c) return (vx, vy);
          double tx = 0, ty = 0;
          if (c >= 0) {
            int i = c % cols, j = c / cols, to = -1; double far = 1e9;
            for (int q = 0; q < 4; q++) {
              int a = i + HDG_WAY[q][0], b = j + HDG_WAY[q][1];
              if (a < 0 || b < 0 || a >= cols || b >= rows || hdgWall(M, i, j, q) != 0) continue;
              double D = M.D[b * cols + a];
              if (D >= 0 && D < far) { far = D; to = q; }
            }
            if (to < 0) return (vx, vy);
            var w = HDG_WAY[to];
            tx = M.x0 + (i + 0.5 + w[0] * 0.7) * C.cell - w[1] * side; ty = M.y0 + (j + 0.5 + w[1] * 0.7) * C.cell + w[0] * side;
          } else {
            double best = 1e9;
            foreach (var o in M.ex) {
              var (ax, ay, len) = hdgRound(M, o, x, y, side); double D = M.D[(int)(o.j * cols + o.i)];
              if (D >= 0 && len + D * C.cell < best) { best = len + D * C.cell; tx = ax; ty = ay; }
            }
            if (best == 1e9) return (vx, vy);
          }
          double l = Or(Hypot(tx - x, ty - y), 1);
          return ((tx - x) / l * v, (ty - y) / l * v);
        }
        static (double, double, double) hdgRound(Hedge M, HdgWay o, double x, double y, double side)   // from outside to the way out `o`: where to go first, and how far it is in all
        {
          var C = CONFIG.hedge; var w = HDG_WAY[(int)o.d]; double @out = 14, x1 = M.x0 + C.cols * C.cell, y1 = M.y0 + C.rows * C.cell, L = M.x0 - @out, Rt = x1 + @out, Tp = M.y0 - @out, Bt = y1 + @out;
          var (gx, gy) = hdgGate(M, o); double mx = gx + w[1] * side, my = gy + w[0] * side; bool up = o.d % 2 == 0, low = o.d == 0 || o.d == 3;
          bool within = up ? x >= M.x0 && x <= x1 : y >= M.y0 && y <= y1; double a0 = up ? (low ? M.y0 - y : y - y1) : low ? M.x0 - x : x - x1;   // a0: how far out on its side
          if (a0 > 0 && Abs(up ? x - gx : y - gy) < 10) { double ix = mx - w[0] * 8, iy = my - w[1] * 8; return (ix, iy, Hypot(ix - x, iy - y)); }   // before it: in
          if (a0 > (within ? 0 : 4)) { double px = mx + w[0] * @out, py = my + w[1] * @out; return (px, py, Hypot(px - x, py - y) + @out); }   // on that side already
          if (up) {
            double Y = low ? Tp : Bt, Z = low ? Bt : Tp;
            if (!within) { double X = x < M.x0 ? L : Rt; return (X, Y, Hypot(X - x, Y - y) + Abs(mx - X)); }
            double a = Abs(x - L) + Abs(mx - L), b = Abs(x - Rt) + Abs(mx - Rt);
            return (a < b ? L : Rt, Z, Min(a, b) + Bt - Tp);
          }
          {
            double X = low ? L : Rt, Z = low ? Rt : L;
            if (!within) { double Y = y < M.y0 ? Tp : Bt; return (X, Y, Hypot(X - x, Y - y) + Abs(my - Y)); }
            double a = Abs(y - Tp) + Abs(my - Tp), b = Abs(y - Bt) + Abs(my - Bt);
            return (Z, a < b ? Tp : Bt, Min(a, b) + Rt - L);
          }
        }
        static void hdgSystem(Game s, double dt)
        {
          var C = CONFIG.hedge; var h = s.hero; var M = s.hdg; double y = h.y + CONFIG.bog.foot;
          if (M == null) {
            if (s.t < s.hdgT || !hdgOn(s) || h.hp <= 0 || s.over || T(h.fly) || slmSafe(s) || !mortarFree(s) || s.swap != null || krvIn(s)) return;
            if (hdgClear(s)) hdgGrow(s); else s.hdgT = s.t + C.again;
            return;
          }
          M.t += dt;
          if (M.st == "up") {
            s.hdgTime += dt;
            double o = C.w + 2;   // clear of the outer hedge
            if (h.x < M.x0 - o || h.x > M.x0 + C.cols * C.cell + o || y < M.y0 - o || y > M.y0 + C.rows * C.cell + o) { hdgShut(s, M); return; }
            int c = hdgCell(M, h.x, y);
            if (c >= 0 && c != M.c) hdgFlow(M, c);
            if (!M.said && M.t >= C.stay - C.warn) { M.said = true; s.events.Add("hdgwarn"); }
            if (M.t >= C.stay) hdgClose(s, M);
          } else if (M.st == "snap") {
            if (M.t >= C.snap && M.t - dt < C.snap) hdgPrick(s, M);
            if (M.t >= C.snap + C.hold && M.t - dt < C.snap + C.hold) s.events.Add("hdgwilt");
            if (M.t >= C.snap + C.hold + C.wilt) hdgEnd(s);
          } else if (M.t >= C.wilt) hdgEnd(s);
        }
        static void hdgShut(Game s, Hedge M)   // he is out: it grows together behind him
        {
          int cols = HC, rows = HR;
          for (int i = 0; i < cols; i++) { hdgSet(M, i, 0, 0, 1); hdgSet(M, i, rows - 1, 2, 1); }
          for (int j = 0; j < rows; j++) { hdgSet(M, 0, j, 3, 1); hdgSet(M, cols - 1, j, 1, 1); }
          M.st = "snap"; M.t = 0; s.hdgOut++;
          s.events.Add("hdgout");
        }
        static void hdgPrick(Game s, Hedge M)   // the thorns find whoever is still inside
        {
          var C = CONFIG.hedge; var src = s.dmgSrc; double k0 = s.kills, x1 = M.x0 + C.cols * C.cell, y1 = M.y0 + C.rows * C.cell;
          s.dmgSrc = null;
          foreach (var e in s.enemies.ToArray()) {
            double y = e.y + e.r * 0.6; var def = ENEMIES[e.type];
            if (e.dead || e.sleep || T(e.illusion) || e.lasso != null || e.hurl != null || T(e.under) || !hdgWalks(def) || e.x < M.x0 || e.x > x1 || y < M.y0 || y > y1) continue;
            M.n++;
            addFx(s, new Fx { type = "hdgthorn", x = e.x, y = y, r = e.r, n = e.id % 8, t = 0, life = 0.5 });
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), T(e.elite) ? C.hold / 2 : C.hold);
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : T(e.elite) ? e.maxHp * C.own : Max(C.dmg * enemyHpMul(s), e.maxHp * C.prick), 0, 0, 0);
          }
          s.dmgSrc = src; s.hdgKills += s.kills - k0; s.hdgIn += M.n; s.hdgBest = Max(s.hdgBest, M.n);
          s.events.Add(M.n > 0 ? "hdgprick" : "hdgbare");
        }
        static void hdgClose(Game s, Hedge M)   // too late: it closes on him
        {
          var C = CONFIG.hedge; var h = s.hero;
          M.st = "shut"; M.t = 0; s.hdgShut++;
          addFx(s, new Fx { type = "hdgouch", x = h.x, y = h.y, t = 0, life = 0.6 });
          if (!T(h.fly)) hurtHero(s, C.hurt + C.perMin * s.t / 60, "hedge", h.x, h.y - 1);
          s.events.Add("hdgouch"); s.events.Add("hdgwilt");
        }
        static void hdgEnd(Game s) { s.hdg = null; s.hdgT = s.t + CONFIG.hedge.every; }
    }
}
