// core.js: Удочка (C411): rodLv, rodHung, rodSystem, rodCast, rodBite, rodHook, rodStrike, rodLand, rodEnd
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
        // Удочка: s.rod, the line out now (RodLine in State.cs); s.rodT: s till the next. The hooked are held in `e.lasso`, ph 'rod' {t, m the line's id, i which hook, x0, y0, x1, y1 whence and whither it flies}
        static double rodLv(Game s) => Max(1, s.stats.rod) - 1;
        internal static List<Foe> rodHung(Game s) { var L = new List<Foe>(); foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "rod" && e.lasso.m == s.rod.id) L.Add(e); L.Sort((a, b) => a.lasso.i.CompareTo(b.lasso.i)); return L; }
        static void rodSystem(Game s, double dt) {
          var K = CONFIG.hero.rod; var h = s.hero; var P = s.rod;
          if (s.rodT > 0 && (s.rodT -= dt) <= 0) { s.rodT = 0; s.events.Add("rodready"); }
          if (P == null) {
            if (s.rodT > 0 || !(s.stats.rod > 0) || h.snareT > 0 || uzdBusy(s) || uzdOn(s) || Floor(s.t * 5) == Floor((s.t - dt) * 5)) return;   // five looks a second
            var N = new RodLine { id = 0, st = "fly", t = 0, k = 0, x0 = 0, y0 = 0, x = 0, y = 0, p = 0, a = 0, R = 0, sg = 1, hx = h.x, hy = h.y, ux = 1, uy = 0 };
            if (!rodCast(s, K, N, K.need)) return;
            s.rod = N; N.id = ++s.rodN; return;
          }
          P.t += dt;
          if (uzdBusy(s)) { rodEnd(s, K); return; }
          if (P.st == "fly") { if (P.t >= K.fly) { P.st = "wait"; P.t = 0; s.events.Add("rodplop"); } return; }
          if (P.st == "wait") {
            if (P.t >= K.nib) { var B = rodBite(s, K, P); if (B.Count > 0) { P.st = "bite"; P.t = 0; P.p = 0; P.hx = h.x; P.hy = h.y; rodHook(s, P, B[0]); s.rodBites++; s.events.Add("rodbite"); return; } }
            if (P.t >= K.wait) { double k = P.k; s.events.Add("rodwind"); rodEnd(s, K); if (k == 0) s.rodT = K.again; }
            return;
          }
          var L = rodHung(s);
          if (P.st == "bite") {
            if (L.Count == 0) { rodEnd(s, K); return; }
            double mx = h.x - P.hx, my = h.y - P.hy, m = Hypot(mx, my), c = -(mx * Cos(P.a) + my * Sin(P.a)); P.hx = h.x; P.hy = h.y;   // how much further from the fish this step has taken him
            P.p = Max(0, P.p + (c > 0 ? c : c * K.slack)); P.a += P.sg * K.swim * dt; P.R += Max(-K.haul * dt, Min(K.haul * dt, K.line - P.R));
            P.x = h.x + Cos(P.a) * P.R; P.y = h.y + Sin(P.a) * P.R;
            for (int i = 0; i < L.Count; i++) { var e = L[i]; double a = P.a - P.sg * K.lag * i, x = h.x + Cos(a) * P.R, y = h.y + Sin(a) * P.R, d = Hypot(x - e.x, y - e.y), g = d > 0 ? Min(d, K.haul * 3 * dt) / d : 0; e.x += (x - e.x) * g; e.y += (y - e.y) * g; }
            if (m > 0 && c > m * K.sure) h.iframes = Max(h.iframes, K.calm);   // while he pulls the right way nobody can hurt him
            if (P.p >= K.pull) { rodStrike(s, K, P, L, m > 0 ? mx / m : -Cos(P.a), m > 0 ? my / m : -Sin(P.a)); return; }
            if (P.t >= K.win) { foreach (var e in L) skpFree(e, K.slip); s.rodSlips++; s.rodRow = 0; addFx(s, new Fx { type = "rodslip", x = P.x, y = P.y, t = 0, life = 0.5 }); s.events.Add("rodslip"); rodEnd(s, K); }
            return;
          }
          double q = Min(1, P.t / K.air); foreach (var e in L) { var o = e.lasso; e.x = o.x0 + (o.x1 - o.x0) * q; e.y = o.y0 + (o.y1 - o.y0) * q; }
          if (q < 1) return;
          foreach (var e in L) rodLand(s, K, e);
          if (P.k >= K.bout || !rodCast(s, K, P, 1)) rodEnd(s, K);
        }
        static bool rodCast(Game s, CfgHeroRod K, RodLine P, double need) {   // into the thick of them
          var h = s.hero; var L = new List<Foe>(); int n = 0; Foe o = null; double best = -1e9;
          forEnemiesNear(s, h.x, h.y, K.reach + K.pond, e => { if (divFit(e) && !e.under) { L.Add(e); if (Hypot(e.x - h.x, e.y - h.y) < K.reach) n++; } });
          if (n < need) return false;
          foreach (var e in L) { double d = Hypot(e.x - h.x, e.y - h.y); if (d < K.near || d > K.far) continue; double v = -d * 0.02; foreach (var m in L) if (Hypot(m.x - e.x, m.y - e.y) < K.pond) v++; if (v > best) { best = v; o = e; } }
          if (o == null) return false;
          P.st = "fly"; P.t = 0; P.x0 = h.x; P.y0 = h.y; P.x = o.x; P.y = o.y; s.events.Add("rodcast"); return true;
        }
        static List<Foe> rodBite(Game s, CfgHeroRod K, RodLine P) {   // the biggest of those round the float
          var C = new List<(double hp, double d, Foe e)>(); forEnemiesNear(s, P.x, P.y, K.pond + 30, e => { double d = Hypot(e.x - P.x, e.y - P.y); if (divFit(e) && !e.under && e.lasso == null && d < K.pond + e.r) C.Add((e.maxHp, d, e)); });
          C.Sort((a, b) => a.hp != b.hp ? b.hp.CompareTo(a.hp) : a.d != b.d ? a.d.CompareTo(b.d) : a.e.id.CompareTo(b.e.id)); var L = new List<Foe>();
          for (int i = 0; i < C.Count && i < K.hooks + Floor(rodLv(s) / 2); i++) { var e = C[i].e; e.lasso = new Lasso { ph = "rod", t = 0, m = P.id, i = i, x0 = e.x, y0 = e.y, x1 = e.x, y1 = e.y }; e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.state = null; L.Add(e); }
          if (L.Count > 0) { P.x = L[0].x; P.y = L[0].y; }
          return L;
        }
        static void rodHook(Game s, RodLine P, Foe e) {   // it makes off the shorter way to where he is going
          var h = s.hero; double x = e.x - h.x, y = e.y - h.y, k = x * h.dirY - y * h.dirX; P.a = Atan2(y, x); P.R = Hypot(x, y); P.sg = Abs(k) > 0.05 * P.R ? Sign(k) : e.id % 2 != 0 ? 1 : -1;
        }
        static void rodStrike(Game s, CfgHeroRod K, RodLine P, List<Foe> L, double x, double y) {   // «Подсёк!»: over his head, and down before him
          var h = s.hero; double a = Atan2(y, x); P.st = "yank"; P.t = 0; P.k++; P.ux = x; P.uy = y; s.rodGo = s.t + K.dart; h.iframes = Max(h.iframes, K.guard);
          double R = K.r + K.rPer * rodLv(s); var C = new List<Foe>(); var U = new List<(double x, double y)>();
          forEnemiesNear(s, h.x, h.y, K.deep + R, e => { if (goatFair(e) && e.lasso == null && !e.under) C.Add(e); });
          for (int i = 0; i < L.Count; i++) {
            var e = L[i]; double b = a + (i - (L.Count - 1) / 2.0) * K.fan; var o = e.lasso; o.x0 = e.x; o.y0 = e.y; o.x1 = h.x + Cos(b) * K.ahead; o.y1 = h.y + Sin(b) * K.ahead; o.t = 0; o.air = K.air; double best = 0;
            foreach (var m in C) {
              double dx = m.x - h.x, dy = m.y - h.y, d = Hypot(dx, dy); if (d < K.close || d > K.deep || dx * x + dy * y < Cos(K.wide) * d || U.Exists(u => Hypot(u.x - m.x, u.y - m.y) < R)) continue;
              double n = -d * 0.005; foreach (var w in C) if (Hypot(w.x - m.x, w.y - m.y) < R) n += w.elite || w.boss ? 2 : 1; if (n > best) { best = n; o.x1 = m.x; o.y1 = m.y; }
            }
            U.Add((o.x1, o.y1));
          }
          s.events.Add("rodstrike");
        }
        static void rodLand(Game s, CfgHeroRod K, Foe o) {   // smack
          var h = s.hero; double lv = rodLv(s), r = K.r + K.rPer * lv, k0 = s.kills, D = (K.dmg + K.dmgPer * lv) * (1 + K.up * s.t / 60) * (1 + K.row * Min(K.rowMax, s.rodRow)) * (1 + K.size * Max(0, o.r - 5)); var src = s.dmgSrc; var L = new List<Foe>();
          o.lasso = null; o.under = false; s.rodFish++; s.rodRow++; s.rodBest = Max(s.rodBest, s.rodRow);
          forEnemiesNear(s, o.x, o.y, r + 30, e => { if (e != o && goatFair(e) && e.lasso == null && Hypot(e.x - o.x, e.y - o.y) < r + e.r * 0.6) L.Add(e); });
          s.dmgSrc = null; s.rodHits += L.Count + 1; addFx(s, new Fx { type = "rodland", x = o.x, y = o.y, r = r, n = s.rodRow, seed = o.id % 97, t = 0, life = 0.55 }); s.events.Add("rodland" + Min(7, s.rodRow - 1));
          foreach (var e in L) {
            if (e.dead) continue; double x = e.x - o.x, y = e.y - o.y, d = Or(Hypot(x, y), 1); if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), K.daze * (e.elite ? 0.4 : 1));
            damageEnemy(s, e, D * (e.boss ? K.boss : e.elite ? K.big : 1), x / d, y / d, e.boss ? 0 : K.kb);
          }
          o.dazeT = Max(Or(o.dazeT, 0), K.daze); damageEnemy(s, o, D + o.maxHp * K.life, 0, 0, 0);
          s.dmgSrc = src; s.rodKills += s.kills - k0;
          if (++s.rodCan < K.can) return;
          s.rodCan = 0; s.rodSoups++; double v = h.hp > 0 ? Max(0, Min(h.maxHp - h.hp, K.soup + K.soupPer * lv)) : 0; h.hp += v; s.rodMend += v;
          addFx(s, new Fx { type = "rodsoup", x = h.x, y = h.y, r = K.steam, n = Round(v), t = 0, life = 0.9 }); s.events.Add("rodsoup");
          forEnemiesNear(s, h.x, h.y, K.steam + 20, e => { double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1); if (!goatFair(e) || e.boss || e.lasso != null || d > K.steam + e.r) return; double f = K.push * (e.elite ? 0.4 : 1); e.kbx = x / d * f; e.kby = y / d * f; });
        }
        static void rodEnd(Game s, CfgHeroRod K) {   // the line is in
          foreach (var e in rodHung(s)) skpFree(e, K.slip);
          s.rod = null; s.rodT = K.every + K.everyPer * rodLv(s);
        }
    }
}
