// core.js: Элита-сплетница (C403): gspGone, gspFit, gspMeek, gspStep, gspPick, gspSystem, gspFree, gspShout, gspScold, gspWalk, gspPace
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
        // Элита-сплетница. s.gspL: her strings of cans (GspLine in State.cs). e.gspSt of a foe: "hear" it listens | "told" it has heard | "mad" off at the hero | "back" off to tell her off; e.gspH: how garbled it heard the word, -1 not yet; e.gspOf: whose
        // word; e.gspT: s in this state yet. Hers: e.gspCd s till the next; e.gspRed s she blushes yet
        static bool gspGone(Foe o) => o == null || o.dead || o.under || o.thrall != null || o.calm || o.sleep || T(o.hurl) || o.lasso != null || T(o.net) || o.bub != null || o.pile > 0;
        static bool gspFit(Game s, Foe o) => toyHits(o) && beadFit(o) && !T(o.state) && !T(o.gspSt) && !(o.huskHp > 0) && !(o.riseT > 0) && !lapBusy(o) && inSight(s, o);
        static bool gspMeek(Foe e) => e.gspSt == "hear" || e.gspSt == "told" || e.gspSt == "back" || e.gspRed > 0;
        internal static Foe gspFoe(Game s, double id, bool live) { foreach (var q in s.enemies) if (q.id == id && !(live && q.dead)) return q; return null; }
        static void gspStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          if (e.gspRed > 0) { e.gspRed = Max(0, e.gspRed - dt); return; }
          foreach (var q in s.gspL) if (q.of == e.id) return;
          if ((e.gspCd -= dt) > 0) return;
          var h = s.hero;
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || Hypot(h.x - e.x, h.y - e.y) > Tr.far || !inSight(s, e)) { e.gspCd = Tr.retry; return; }
          var L = gspPick(s, e, Tr, Min(Tr.max, Floor(Tr.n + Tr.nPer * s.t / 60)));
          if (L.Count < Tr.least) { e.gspCd = Tr.retry; return; }
          var P = new GspLine { L = new List<double>(), hum = new List<double>(), sd = new List<double>(), at = new List<double>(), id = s.nextId++, of = e.id, i = 0, q = 0, t = -L.Count * Tr.lay - Tr.wait, k = 0, g = 0, sx = e.x, sy = e.y, n = 0, bad = 0 };
          foreach (var o in L) { o.gspSt = "hear"; o.gspH = -1; o.gspOf = e.id; o.gspT = 0; P.L.Add(o.id); P.hum.Add(0); P.sd.Add(0); P.at.Add(o.x); P.at.Add(o.y); }
          s.gspL.Add(P); s.gspGo++; s.events.Add("gspgo");
        }
        static List<Foe> gspPick(Game s, Foe e, TraitDef Tr, double n)   // from ear to ear, round the hero one way
        {
          var h = s.hero; var L = new List<Foe>(); var O = new List<Foe>(); double m = e.id % 2 != 0 ? 1 : -1; var a = e;
          foreach (var o in s.enemies) if (o != e && Hypot(o.x - h.x, o.y - h.y) < Tr.far && gspFit(s, o)) O.Add(o);
          while (L.Count < n) {
            Foe b = null; double c = 1e9, a0 = Atan2(a.y - h.y, a.x - h.x);
            foreach (var o in O) {
              double d = Hypot(o.x - a.x, o.y - a.y); if (d < Tr.near || d > Tr.hop || L.Contains(o)) continue;
              double w = (Atan2(o.y - h.y, o.x - h.x) - a0) * m; w -= PI * 2 * Floor((w + PI) / (PI * 2));
              double v = Abs(Hypot(o.x - h.x, o.y - h.y) - Tr.ring) + (w > 0 && w < 2 ? 0 : 50); if (v < c) { c = v; b = o; }
            }
            if (b == null) break;
            L.Add(b); a = b;
          }
          return L;
        }
        static void gspSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["gossip"]; var h = s.hero;
          foreach (var P in s.gspL) {
            var e = gspFoe(s, P.of, true); var O = new List<Foe>(); foreach (var id in P.L) O.Add(gspFoe(s, id, false));   // once out of her mouth, the word runs on without her
            for (int j = P.L.Count - 1; j >= P.i; j--) {   // somebody fell: the one nearest picks up his can, or the thread joins his neighbours
              var o = O[j]; if (!gspGone(o)) { P.at[j * 2] = o.x; P.at[j * 2 + 1] = o.y; continue; }
              if (o != null) o.gspSt = ""; P.sd[j] = 0; if (j + 1 < P.L.Count) P.sd[j + 1] = 0;
              Foe b = null; double c = Tr.pick, px = P.at[j * 2], py = P.at[j * 2 + 1]; forEnemiesNear(s, px, py, Tr.pick, q => { if (q == e || !gspFit(s, q)) return; double d = Hypot(q.x - px, q.y - py); if (d < c) { c = d; b = q; } });
              if (b != null) { b.gspSt = "hear"; b.gspH = -1; b.gspOf = P.of; b.gspT = 0; P.L[j] = b.id; O[j] = b; P.at[j * 2] = b.x; P.at[j * 2 + 1] = b.y; s.gspPicks++; }
              else { P.L.RemoveAt(j); P.hum.RemoveAt(j); P.sd.RemoveAt(j); P.at.RemoveRange(j * 2, 2); O.RemoveAt(j); }
            }
            if (P.i >= P.L.Count) { gspShout(s, e, Tr, P); continue; }
            int i = (int)P.i; var was = i > 0 ? O[i - 1] : e; if (!gspGone(was) && (i == 0 || was.gspSt == "told")) { P.sx = was.x; P.sy = was.y; }
            P.t += dt;
            double ax = P.sx, ay = P.sy;
            for (int j = i; j < P.L.Count; j++) {
              var o = O[j]; double X = o.x - ax, Y = o.y - ay, l = Or(Hypot(X, Y), 1), u = ((h.x - ax) * X + (h.y - ay) * Y) / (l * l), c = ((h.y - ay) * X - (h.x - ax) * Y) / l;
              if (P.hum[j] > 0) P.hum[j] = Max(0, P.hum[j] - dt);
              if (P.sd[j] * c < 0 && u > 0 && u < 1 && h.moving && !T(h.fly) && h.hp > 0 && !(P.hum[j] > 0) && P.t + P.L.Count * Tr.lay + Tr.wait > j * Tr.lay) {
                P.hum[j] = Tr.hum; h.iframes = Max(h.iframes, Tr.guard); s.gspPlucks++; addFx(s, new Fx { type = "gsppluck", x = h.x, y = h.y, ux = X / l, uy = Y / l, seed = o.id % 97, t = 0, life = 0.45 }); s.events.Add("gsppluck");
              }
              if (T(c)) P.sd[j] = c; ax = o.x; ay = o.y;
            }
            if (P.t <= 0) continue;
            var w = O[i];
            if (P.hum[i] > 0 && P.g != w.id && P.k < Tr.silly) {   // the thread hums, and the word is not what it was
              P.g = w.id; P.k++; s.gspTwists++;
              addFx(s, new Fx { type = "gsptwist", x = P.sx + (w.x - P.sx) * P.q, y = P.sy + (w.y - P.sy) * P.q, k = P.k, seed = P.id % 97, t = 0, life = 0.6 }); s.events.Add("gsptwist" + (int)P.k);
            }
            P.q += dt / Tr.say; if (P.q < 1) continue;
            w.gspSt = "told"; w.gspH = P.k; P.n++; s.gspHeard++;
            if (T(P.k)) {   // «What?!» — off he goes at once to have it out with her; with nobody to scold he stands there dizzy
              P.bad++; s.gspBad++; if (e != null) { w.gspSt = "back"; w.gspT = Tr.walk; s.gspTill = Max(s.gspTill, s.t + Tr.walk + 0.1); } else { w.gspSt = ""; w.dazeT = Max(Or(w.dazeT, 0), Tr.sulk); }
            }
            addFx(s, new Fx { type = "gsphear", x = w.x, y = w.y, k = P.k, seed = w.id % 97, t = 0, life = 0.4 }); s.events.Add((T(P.k) ? "gspwrong" : "gspear") + (int)Min(7, P.i));
            P.q = 0; P.sx = w.x; P.sy = w.y; P.i++;
            if (P.i >= P.L.Count) gspShout(s, e, Tr, P);
          }
          if (s.gspL.Exists(P => P.gone)) s.gspL = s.gspL.FindAll(P => !P.gone);
          if (s.t < s.gspTill) for (int z = 0; z < s.enemies.Count; z++) {
            var o = s.enemies[z]; if (o.dead || o.gspSt != "mad" && o.gspSt != "back") continue;
            bool back = o.gspSt == "back"; var e = back ? gspFoe(s, o.gspOf, true) : null;
            if ((o.gspT -= dt) <= 0 || gspGone(o) || back && e == null) { if (back && e == null && !gspGone(o)) o.dazeT = Max(Or(o.dazeT, 0), Tr.sulk); o.gspSt = ""; continue; }
            if (e != null && Hypot(o.x - e.x, o.y - e.y) < o.r + e.r + 5) gspScold(s, Tr, o, e);
          }
        }
        static void gspFree(Game s, double of) { foreach (var o in s.enemies) if (o.gspOf == of && (o.gspSt == "hear" || o.gspSt == "told")) o.gspSt = ""; }
        static void gspShout(Game s, Foe e, TraitDef Tr, GspLine P)   // the word is out
        {
          P.gone = true; if (e != null) e.gspCd = Tr.every;
          double n = 0;
          foreach (var o in s.enemies) if (!o.dead && o.gspOf == P.of && o.gspSt == "told") { n++; o.gspSt = "mad"; o.gspT = Tr.rage; }
          gspFree(s, P.of); if (!T(P.n)) { if (e != null) e.gspCd = Tr.every / 2; s.gspCut++; s.events.Add("gspcut"); return; }
          s.gspTill = Max(s.gspTill, s.t + Tr.rage + 0.1); s.gspMad += n; s.gspBest = Max(s.gspBest, P.bad);
          addFx(s, new Fx { type = "gspshout", x = P.sx, y = P.sy, k = P.k, t = 0, life = 0.7 });
          if (T(P.bad)) s.gspSpoilt++;
          s.events.Add(T(n) ? "gspcharge" : "gsphuh");
          if (e != null && T(P.bad) && P.bad >= P.n * Tr.red) { e.gspRed = Tr.shame; e.kbx = e.kby = 0; s.gspReds++; addFx(s, new Fx { type = "gspred", x = e.x, y = e.y, t = 0, life = 0.8 }); addGold(s, Tr.gift); s.events.Add("gspred"); }
        }
        static void gspScold(Game s, TraitDef Tr, Foe o, Foe e)   // «What was it you said?!»
        {
          var src = s.dmgSrc; double x = e.x - o.x, y = e.y - o.y, d = Or(Hypot(x, y), 1);
          o.gspSt = ""; o.dazeT = Max(Or(o.dazeT, 0), Tr.sulk); o.kbx = -x / d * 90; o.kby = -y / d * 90; s.gspScolds++;
          addFx(s, new Fx { type = "gspscold", x = o.x + x / d * o.r, y = o.y + y / d * o.r, k = o.gspH, seed = o.id % 97, t = 0, life = 0.5 }); s.events.Add("gspscold" + (int)(o.id % 3));
          s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * Tr.scold * (1 + Tr.more * (o.gspH - 1)), x / d, y / d, 0); s.dmgSrc = src; if (e.dead) s.gspKills++;
        }
        static (double, double) gspWalk(Game s, Foe e, double vx, double vy, double spd)   // back to her, with something to say
        {
          var o = gspFoe(s, e.gspOf, true); if (o == null) return (vx, vy);
          double x = o.x - e.x, y = o.y - e.y, d = Or(Hypot(x, y), 1); e.cdx = x / d; e.cdy = y / d;
          return (x / d * spd, y / d * spd);
        }
        static double gspPace(Foe e, TraitDef Tr, double d) => e.gspSt == "mad" ? Tr.rush : e.gspSt == "back" ? Tr.back : T(e.gspSt) && d < Tr.ring ? Tr.stroll : 1;
    }
}
