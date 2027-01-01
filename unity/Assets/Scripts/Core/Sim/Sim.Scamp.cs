// core.js: Пострел (C401): scpSystem, scpGate, scpSlip, scpPair, scpRush, scpLine, scpStand, scpRun
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // Пострел: s.scp, what he is about (Scamp in State.cs); s.scpRow, the «ручеёк» (ScpRow). Two that rush together are held in `e.lasso`, ph 'scp'; those in the row, ph 'scr'. A foe has e.scpT: till when it can't be paired again
        static bool scpFit(Game s, Foe e) => goatFair(e) && e.lasso == null && !T(e.bub) && !T(e.net) && !T(e.pile) && !(e.scpT > s.t);
        static bool scpMoves(Foe e) => lassoable(e, 99);   // who can be made to run: a plain foe
        static void scpSystem(Game s, double dt) {
          var K = CONFIG.hero.scamp; var h = s.hero; var P = s.scp ??= new Scamp { n = 0, at = -9, go = -9, set = false, px = h.x, py = h.y };
          double d = Hypot(h.x - P.px, h.y - P.py), ux = d > 0.01 ? (h.x - P.px) / d : 0, uy = d > 0.01 ? (h.y - P.py) / d : 0; P.px = h.x; P.py = h.y;
          if (s.scpRow != null) { scpRun(s, K, P, s.scpRow, dt); return; }
          if (d < 0.2 || d > 14 || clackBusy(s) || crkBusy(s)) return;
          if (P.n >= K.need) { scpLine(s, K, P, ux, uy); return; }
          if (s.t - P.at < K.beat) return;
          var L = new List<Foe>(); Foe a = null, b = null; double bd = 1e9;
          forEnemiesNear(s, h.x, h.y, K.reach + 34, e => { if (Hypot(e.x - h.x, e.y - h.y) - e.r < K.reach && scpFit(s, e)) L.Add(e); });
          for (int i = 0; i < L.Count; i++) for (int j = i + 1; j < L.Count; j++) {
            var p = L[i]; var q = L[j]; double x = q.x - p.x, y = q.y - p.y, w = Hypot(x, y); if (w < 1 || w - p.r - q.r > K.gap || w >= bd) continue;
            double c = (x * uy - y * ux) / w; if (Abs(c) < K.slant) continue;   // he runs across their line, not along it
            double now = (h.x - p.x) * y - (h.y - p.y) * x, was = now - K.back * (ux * y - uy * x); if (now * was > 0) continue;   // over it just now
            double k = ((h.x - p.x) * x + (h.y - p.y) * y) / (w * w); if (k < 0.08 || k > 0.92) continue;
            if (!scpMoves(p) && !scpMoves(q)) continue;
            bd = w; a = p; b = q;
          }
          if (a != null) { scpSlip(s, K, P, a, b); P.n++; s.events.Add("scpslip" + Min(K.need, P.n)); if (P.n >= K.need) addFx(s, new Fx { type = "scpset", x = h.x, y = h.y, t = 0, life = 0.6 }); }
        }
        public static (Foe, Foe)? scpGate(Game s) {   // the gap before him that he could slip through (for the eye only)
          var K = CONFIG.hero.scamp; var h = s.hero; var L = new List<(double d, Foe e, double x, double y)>(); (Foe, Foe)? best = null; double bd = 1e9; if (s.scp == null || s.scpRow != null || s.scp.n >= K.need) return null;
          forEnemiesNear(s, h.x, h.y, 120, e => { double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y); if (d < 86 && x * h.dirX + y * h.dirY > -4 && scpFit(s, e)) L.Add((d, e, x, y)); });
          L = L.OrderBy(q => q.d).ThenBy(q => q.e.id).Take(12).ToList();
          for (int i = 0; i < L.Count; i++) for (int j = i + 1; j < L.Count; j++) {
            var (_, a, ax, ay) = L[i]; var (_, b, bx, by) = L[j]; double w = Hypot(bx - ax, by - ay), g = w - a.r - b.r, mx = (ax + bx) / 2, my = (ay + by) / 2, d = Hypot(mx, my); if (g < 14 || g > K.gap || d < 8 || d >= bd || !scpMoves(a) && !scpMoves(b)) continue;
            if ((mx * h.dirX + my * h.dirY) / d < 0.8 || Abs((bx - ax) * h.dirY - (by - ay) * h.dirX) / w < 0.6) continue;
            bd = d; best = (a, b);
          }
          return best;
        }
        static double scpHit(Game s, CfgHeroScamp K) => K.dmg * (1 + K.grow * s.t / 60);
        static void scpSlip(Game s, CfgHeroScamp K, Scamp P, Foe a, Foe b) {   // both at him, and he is not there
          var h = s.hero; bool ma = scpMoves(a), mb = scpMoves(b); double x = ma && mb ? (a.x + b.x) / 2 : ma ? b.x : a.x, y = ma && mb ? (a.y + b.y) / 2 : ma ? b.y : a.y;
          P.at = s.t; P.go = Max(P.go, s.t + K.dart); h.iframes = Max(h.iframes, K.guard); s.scpN++;
          scpPair(s, a, b, ma, mb, x, y, scpHit(s, K), P.n);
        }
        static void scpPair(Game s, Foe a, Foe b, bool ma, bool mb, double x, double y, double dmg, double k) {   // the two of them off to (x, y)
          double w = Or(Hypot(b.x - a.x, b.y - a.y), 1), ux = (b.x - a.x) / w, uy = (b.y - a.y) / w; var K = CONFIG.hero.scamp;
          for (int i = 0; i < 2; i++) {
            Foe e = i == 0 ? a : b, o = i == 0 ? b : a; double v = i == 0 ? -1 : 1;
            e.scpT = s.t + K.again; if (!(i == 0 ? ma : mb)) continue;
            double off = ma && mb ? e.r * 0.7 : e.r * 0.7 + o.r * 0.8;
            e.lasso = new Lasso { ph = "scp", t = 0, x0 = e.x, y0 = e.y, x1 = x + ux * off * v, y1 = y + uy * off * v, o = o.id, lead = e == (ma ? a : b), dmg = dmg, k = k };
            e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.state = null;
          }
        }
        static void scpRush(Game s, Foe e, Lasso L) {
          var K = CONFIG.hero.scamp; double k = Min(1, L.t / K.rush);
          e.x = L.x0 + (L.x1 - L.x0) * k * k; e.y = L.y0 + (L.y1 - L.y0) * k * k;
          if (k < 1) return;
          var o = s.enemies.Find(m => m.id == L.o && !m.dead); var src = s.dmgSrc; double k0 = s.kills;
          if (!L.lead) { if (o == null || o.lasso == null || o.lasso.ph != "scp") skpFree(e, K.daze); return; }   // the other strikes for both
          e.lasso = null; e.under = false; if (o != null && o.lasso != null && o.lasso.ph == "scp") { o.lasso = null; o.under = false; }
          double x = o != null ? (e.x + o.x) / 2 : e.x, y = o != null ? (e.y + o.y) / 2 : e.y; var all = new List<(Foe, double)> { (e, 1) }; var R = s.scpRow; if (o != null) all.Add((o, 1));
          forEnemiesNear(s, x, y, K.r + 34, m => { if (m != e && m != o && goatFair(m) && Hypot(m.x - x, m.y - y) < K.r + m.r * 0.6) all.Add((m, K.share)); });
          s.dmgSrc = null; s.scpHits += all.Count;
          foreach (var (m, part) in all) {
            if (m.dead || m.under) continue;
            double a = m.x - x, b = m.y - y, d = Or(Hypot(a, b), 1);
            if (!m.boss) m.dazeT = Max(Or(m.dazeT, 0), K.daze * (m.elite ? 0.4 : part));
            damageEnemy(s, m, L.dmg * part * (m.boss ? K.boss : m.elite ? K.big : 1), a / d, b / d, K.kb * part);
          }
          s.dmgSrc = src; s.scpKills += s.kills - k0; if (R != null) R.hit += s.kills - k0;
          addFx(s, new Fx { type = "scpbump", x = x, y = y, n = all.Count, k = L.k, r = K.r, seed = s.scpN * 13 % 97, t = 0, life = 0.55 });
          s.events.Add("scpbump" + L.k % 6);
        }
        static void scpLine(Game s, CfgHeroScamp K, Scamp P, double ux, double uy) {   // «Ручеёк»: the nearest of them hop into two rows before him
          var h = s.hero; var L = new List<(double d, Foe e)>();
          forEnemiesNear(s, h.x, h.y, K.look + 34, e => { double d = Hypot(e.x - h.x, e.y - h.y); if (d < K.look && goatFair(e) && !T(e.bub) && !T(e.net) && !T(e.pile) && lassoable(e, 99)) L.Add((d, e)); });
          if (L.Count < K.least) { P.set = true; return; }
          int n = (int)Floor(Min(K.most, L.Count) / 2);
          var A = L.OrderBy(q => q.d).ThenBy(q => q.e.id).Take(n * 2).Select(q => q.e).ToList();
          A.Sort((p, q) => { double c = (p.x - h.x) * ux + (p.y - h.y) * uy - (q.x - h.x) * ux - (q.y - h.y) * uy; return c > 0 ? 1 : c < 0 ? -1 : p.id.CompareTo(q.id); }); A.Reverse();
          var R = s.scpRow = new ScpRow { id = ++s.scpRows, t = 0, x = h.x, y = h.y, ux = ux, uy = uy, n = n, past = 0, last = 0, far = 0, hit = 0 };
          for (int i = 0; i < n; i++) {   // the farthest ahead takes the farthest place
            Foe a = A[i * 2], b = A[i * 2 + 1]; double at = K.first + (n - 1 - i) * K.step; if ((a.x - h.x) * -uy + (a.y - h.y) * ux > (b.x - h.x) * -uy + (b.y - h.y) * ux) (a, b) = (b, a);
            for (int j = 0; j < 2; j++) {
              Foe e = j == 0 ? a : b; double k = j == 0 ? -1 : 1;
              e.lasso = new Lasso { ph = "scr", t = 0, m = R.id, i = n - 1 - i, k = k, x0 = e.x, y0 = e.y, x1 = h.x + ux * at - uy * K.side * k, y1 = h.y + uy * at + ux * K.side * k };
              e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.state = null;
            }
          }
          s.scpIn += n * 2; P.n = 0; P.set = false; P.at = s.t; P.go = Max(P.go, s.t + K.dart); h.iframes = Max(h.iframes, K.hop);
          addFx(s, new Fx { type = "scpline", x = h.x, y = h.y, a = Atan2(uy, ux), n = n, t = 0, life = 0.7 });
          s.events.Add("scpline");
        }
        static void scpStand(Game s, Foe e, Lasso L) {   // over there in one hop, and up with the hand
          var K = CONFIG.hero.scamp; double k = Min(1, L.t / K.hop); var R = s.scpRow;
          if (R == null || R.id != L.m) { skpFree(e, K.loose); return; }
          e.x = L.x0 + (L.x1 - L.x0) * k; e.y = L.y0 + (L.y1 - L.y0) * k;
        }
        static List<Foe> scpTwo(Game s, ScpRow R, double i) => s.enemies.FindAll(e => !e.dead && e.lasso != null && e.lasso.ph == "scr" && e.lasso.m == R.id && e.lasso.i == i);
        static void scpRun(Game s, CfgHeroScamp K, Scamp P, ScpRow R, double dt) {
          var h = s.hero; double x = h.x - R.x, y = h.y - R.y, at = x * R.ux + y * R.uy, off = Abs(y * R.ux - x * R.uy), end = K.first + (R.n - 1) * K.step;
          R.t += dt; R.far = Max(R.far, at);
          if (off < K.wide && at > -12 && at < end + 14) h.iframes = Max(h.iframes, K.guard);
          while (R.past < R.n && R.t >= K.hop && off < K.wide && at >= K.first + R.past * K.step) {   // past one more pair
            var L = scpTwo(s, R, R.past); R.past++; R.last = R.t; s.scpPast++; P.go = Max(P.go, s.t + K.dart);
            if (L.Count == 2) { Foe a = L[0], b = L[1]; foreach (var e in L) { e.x = e.lasso.x1; e.y = e.lasso.y1; } scpPair(s, a, b, true, true, (a.x + b.x) / 2, (a.y + b.y) / 2, scpHit(s, K) * K.more, R.past); }
            else foreach (var e in L) skpFree(e, K.loose);
            s.events.Add("scpunder" + Min(5, R.past));
          }
          bool all = R.past >= R.n;
          if (!all && R.t < K.stay && off < K.@out && at > R.far - 26 && !clackBusy(s)) return;
          if (all && R.t < R.last + K.rush + 0.03) return;   // the last two have to meet yet
          s.scpBest = Max(s.scpBest, R.hit); s.scpRow = null; P.at = s.t;
          if (all) {
            s.scpFull++; P.go = Max(P.go, s.t + K.glad); double v = h.hp > 0 ? Min(h.maxHp - h.hp, K.mend) : 0; if (v > 0) { h.hp += v; if (v >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 }); }
            addFx(s, new Fx { type = "scpdone", x = h.x, y = h.y, n = R.n, t = 0, life = 0.9 }); s.events.Add("scpdone");
          } else { double n = 0; for (double i = R.past; i < R.n; i++) foreach (var e in scpTwo(s, R, i)) { skpFree(e, K.loose); n++; } if (T(n)) s.events.Add("scploose"); }
        }
    }
}
