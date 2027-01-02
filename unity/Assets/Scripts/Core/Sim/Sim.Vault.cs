// core.js: испытание «Чехарда» (C368): vltOn, vltFit, vltRow, vltSystem, vltCall, vltAim, vltLeap, vltLand, vltFall, vltHeap, vltEnd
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
        // Испытание «Чехарда»: `s.vlt` {id, st, t s in that, L the ids of those in the row, the next to leap first, ux, uy the way it goes, hx, hy where its front is, or will be once the last
        // of them is down, n leaps so far, next s till the next one, lock: they can turn no more, miss: they have gone by him}. st: 'line' they run into a row and bend down, 'hop' the last leaps over the others to the
        // front, over and over, 'laugh' one has come down on him, 'fall' they tumble one on another, 'heap' they lie there. Each is held in `e.lasso` like one in a noose, so nothing else moves
        // it, but any blow finds it: ph 'vlt', m the row's id, k what it does (0 bent double, 1 runs to its place, 2 leaps, 3 tumbles, 4 lies in the heap), t s in that (below 0: not yet),
        // air how long it takes, x0, y0, x1, y1 from where to where, i its place in the heap
        static bool vltOn(Game s) => chMod(s, "vault", 0, Max) > 0;
        static bool vltFit(Foe e) { var d = ENEMIES[e.type]; return lassoable(e, 99) && !d.@float && !d.wobble && !(e.pitT > 0) && !(e.dazeT > 0) && !(e.fearT > 0) && !T(e.lost) && !T(e.thrall) && !T(e.calm); }   // whoever has a back to bend
        static readonly double[][] VLT_HEAP = { new double[] { -8, 0 }, new double[] { 8, 1 }, new double[] { 0, 5 }, new double[] { -4, 2 }, new double[] { 5, 3 }, new double[] { 0, -3 }, new double[] { -9, 5 }, new double[] { 9, 6 }, new double[] { 0, 2 } };   // where each comes down, from the middle of the heap
        static List<Foe> vltRow(Game s, Vault R)   // those of the row still alive, in its order
        {
          var by = new Dictionary<double, Foe>();
          foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "vlt" && e.lasso.m == R.id) by[e.id] = e;
          R.L.RemoveAll(id => !by.ContainsKey(id));
          var L = new List<Foe>(); foreach (var id in R.L) L.Add(by[id]);
          return L;
        }
        static bool vltAny(List<Foe> L, double k) { foreach (var e in L) if (e.lasso != null && e.lasso.k == k) return true; return false; }
        static void vltSystem(Game s, double dt)
        {
          var C = CONFIG.vault; var h = s.hero; var R = s.vlt;
          if (R == null) {
            if (s.t < s.vltT || !vltOn(s) || h.hp <= 0 || s.over || T(h.fly) || !mortarFree(s) || s.swap != null) return;
            if (!vltCall(s)) s.vltT = s.t + C.again;
            return;
          }
          var L = vltRow(s, R);
          R.t += dt;
          if (L.Count < ((R.st == "line" || R.st == "hop") && !R.miss ? 2 : 1)) { if (!R.miss) s.vltFew++; vltEnd(s, L, 0); return; }
          foreach (var e in L) {
            var P = e.lasso; P.t += dt;
            if (P.k == 0 || P.k == 4) continue;
            double q = Max(0, Min(1, P.t / P.air));
            e.x = P.x0 + (P.x1 - P.x0) * q; e.y = P.y0 + (P.y1 - P.y0) * q;
            if (q < 1) continue;
            if (P.k == 2) { P.k = 0; P.t = 0; vltLand(s, R, e); }
            else if (P.k == 1) { P.k = 0; P.t = 0; }
            else { P.k = 4; P.t = 0; s.events.Add("vltland"); }
          }
          if (R.st == "line") {
            if (R.t < C.line + C.set) return;
            var f = L[L.Count - 1];
            R.st = "hop"; R.t = 0; R.hx = f.x; R.hy = f.y; vltAim(s, R, PI);
            s.events.Add("vltset");
          } else if (R.st == "hop") {
            R.next -= dt;
            if (!R.miss && R.n < C.leaps && Hypot(h.x - R.hx, h.y - R.hy) < C.lose) { if (R.next <= 0 && L[0].lasso.k == 0) vltLeap(s, R, L[0]); return; }
            if (vltAny(L, 2)) return;
            if (R.miss) vltFall(s, R, L); else { s.vltTire++; vltEnd(s, L, C.pant); }
          } else if (R.st == "laugh") {
            if (R.t >= C.laugh && !vltAny(L, 2)) vltEnd(s, L, 0);
          } else if (R.st == "fall") {
            if (!vltAny(L, 3)) vltHeap(s, R, L);
          } else if (R.t >= C.lie) vltEnd(s, L, 0.25);
        }
        static bool vltCall(Game s)   // a row forms
        {
          var C = CONFIG.vault; var h = s.hero; var all = new List<Foe>();
          foreach (var e in s.enemies) { double d = Hypot(e.x - h.x, e.y - h.y); if (d > C.near && d < C.far && vltFit(e) && inSight(s, e)) all.Add(e); }
          if (all.Count < C.n) return false;
          var a = all[(int)Floor(s.rng() * all.Count)]; double far(Foe e) => Hypot(e.x - a.x, e.y - a.y);
          var L = all.FindAll(e => far(e) < C.gather); L.Sort((p, q) => { int c = far(p).CompareTo(far(q)); return c != 0 ? c : p.id.CompareTo(q.id); });
          int most = (int)Min(C.most, Floor(C.n + C.perMin * s.t / 60)); if (L.Count > most) L.RemoveRange(most, L.Count - most);
          if (L.Count < C.n) return false;
          double D = Hypot(h.x - a.x, h.y - a.y), ux = (h.x - a.x) / D, uy = (h.y - a.y) / D, half = C.gap * (L.Count - 1) / 2, back = Max(0, C.room + half - D), cx = a.x - ux * back, cy = a.y - uy * back;
          double at(Foe e) => e.x * ux + e.y * uy;
          L.Sort((p, q) => { int c = at(p).CompareTo(at(q)); return c != 0 ? c : p.id.CompareTo(q.id); });   // the last of them first
          var R = s.vlt = new Vault { id = ++s.vltId, st = "line", t = 0, L = L.ConvertAll(e => e.id), ux = ux, uy = uy, hx = cx + ux * half, hy = cy + uy * half, n = 0, next = 0, @lock = false, miss = false };
          for (int i = 0; i < L.Count; i++) { var e = L[i]; double k = i * C.gap - half; e.lasso = new Lasso { ph = "vlt", m = R.id, k = 1, t = 0, air = C.line, x0 = e.x, y0 = e.y, x1 = cx + ux * k, y1 = cy + uy * k, i = i, hit = new List<double>() }; e.kbx = e.kby = 0; e.slowT = 0; }
          s.vltN++; s.vltFoes += L.Count;
          s.events.Add("vltcall");
          return true;
        }
        static void vltAim(Game s, Vault R, double turn)   // they turn toward where they would meet him; near him they put all they have into it, and can turn no more
        {
          var C = CONFIG.vault; var h = s.hero; double a = Atan2(R.uy, R.ux), px = h.x - R.hx, py = h.y - R.hy, d = Hypot(px, py), w = 0;   // w: how far he will be by then: |p + v·T| = k·(T − c), the row going at k, its first leaper coming down c late
          if (h.moving) {
            double k = C.gap / C.beat, c = C.air - C.beat, v = Min(k * 0.9, CONFIG.hero.speed * s.stats.speed), A = k * k - v * v, H = k * k * c + (px * h.dirX + py * h.dirY) * v;
            w = v * Min(C.lead, (H + Sqrt(Max(0, H * H - A * (k * k * c * c - d * d)))) / A);
          }
          double b = Atan2(py + h.dirY * w, px + h.dirX * w) - a;
          if (b > PI) b -= PI * 2; else if (b < -PI) b += PI * 2;
          double to = a + Max(-turn, Min(turn, b));
          R.ux = Cos(to); R.uy = Sin(to);
          if (d > C.@lock) return;
          R.@lock = true; s.events.Add("vltlock");
        }
        static void vltLeap(Game s, Vault R, Foe e)   // the last of them, over all the others
        {
          var C = CONFIG.vault; var P = e.lasso;
          if (!R.@lock) vltAim(s, R, C.turn);
          R.hx += R.ux * C.gap; R.hy += R.uy * C.gap; R.n++; R.next = C.beat;
          P.k = 2; P.t = 0; P.air = C.air; P.x0 = e.x; P.y0 = e.y; P.x1 = R.hx; P.y1 = R.hy;
          double id = R.L[0]; R.L.RemoveAt(0); R.L.Add(id);
          s.vltLeaps++;
          addFx(s, new Fx { type = "vltdust", x = e.x, y = e.y + e.r * 0.6, n = R.n, t = 0, life = 0.35 });
          s.events.Add("vlthop" + (int)(R.n % 4));
        }
        static void vltLand(Game s, Vault R, Foe e)
        {
          var C = CONFIG.vault; var h = s.hero;
          addFx(s, new Fx { type = "vltdust", x = e.x, y = e.y + e.r * 0.6, n = R.n + 3, t = 0, life = 0.35 });
          s.events.Add("vltland");
          if (R.st == "hop" && R.@lock && (h.x - e.x) * R.ux + (h.y - e.y) * R.uy < 0) R.miss = true;   // he has let them by
          if (R.st != "hop" || h.hp <= 0 || T(h.fly) || !mortarFree(s) || s.swap != null || h.iframes > 0 || Hypot(h.x - e.x, h.y - e.y) >= C.reach) return;
          if (!hurtHero(s, C.hurt + C.perMin2 * s.t / 60, "vault", e.x, e.y)) return;
          R.st = "laugh"; R.t = 0; R.miss = false; s.vltOuch++;
          addFx(s, new Fx { type = "vltouch", x = h.x, y = h.y - 4, t = 0, life = 0.5 });
          s.events.Add("vltouch");
        }
        static void vltFall(Game s, Vault R, List<Foe> L)   // they look round at him, and miss the next back
        {
          var C = CONFIG.vault;
          R.st = "fall"; R.t = 0; s.vltMiss++;
          for (int j = 0; j < L.Count; j++) {
            var e = L[j]; int i = L.Count - 1 - j; var P = e.lasso; var o = VLT_HEAP[i % VLT_HEAP.Length];   // the front one goes down first
            P.k = 3; P.t = -i * C.lag; P.air = C.fall; P.x0 = e.x; P.y0 = e.y; P.x1 = R.hx + o[0]; P.y1 = R.hy + o[1]; P.i = i;
          }
          s.events.Add("vltmiss");
        }
        static void vltHeap(Game s, Vault R, List<Foe> L)   // the last of them is down
        {
          var C = CONFIG.vault; var src = s.dmgSrc; double k0 = s.kills;
          R.st = "heap"; R.t = 0; s.vltDown += L.Count; s.vltBest = Max(s.vltBest, L.Count);
          addFx(s, new Fx { type = "vltheap", x = R.hx, y = R.hy, n = L.Count, t = 0, life = 0.8 });
          s.events.Add("vltheap");
          s.dmgSrc = null;
          foreach (var e in L) if (!e.dead) damageEnemy(s, e, Max(C.dmg * enemyHpMul(s), e.maxHp * C.crush), 0, 0, 0);
          s.dmgSrc = src; s.vltKills += s.kills - k0;
        }
        static void vltEnd(Game s, List<Foe> L, double daze)   // the row breaks up
        {
          foreach (var e in L) {
            if (e.dead) continue;
            e.lasso = null; e.kbx = e.kby = 0;
            if (daze > 0) e.dazeT = Max(Or(e.dazeT, 0), daze);
            addFx(s, new Fx { type = "vltdust", x = e.x, y = e.y + e.r * 0.6, n = e.id % 7, t = 0, life = 0.35 });
          }
          s.vlt = null; s.vltT = s.t + CONFIG.vault.every;
          s.events.Add("vltoff");
        }
    }
}
