// core.js: Гусли-самогуды (C310): gusliAct, gusliNear, gusliBosses, jigTake, jigHop, jigHold, gusliBeat, gusliReek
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
        // Гусли-самогуды: w.tune {id, k the beat it is at, t s till that beat, dir which way the ring goes, n dancers at the last beat},
        // w.smokes {x, y, t, tick, r, life, id}. A dancer carries the tune's number (e.jigN), how long it is held yet (e.jigT, renewed on
        // each beat), its hop (e.jigX, e.jigY steps a second for e.jigD s, e.jigA s since it left the ground) and the beats it has danced
        // (e.jigK). `lead`: s before the first beat; `air`: the share of a beat a hop lasts; `near`, `far`: how near and far from the hero
        // the ring goes; `elite`: how much of a hop an elite makes; `lag`: s a dancer is held past the beat
        internal sealed class JigK { public readonly double lead = 0.3, air = 0.7, near = 32, far = 62, elite = 0.5, lag = 0.12; }
        internal static readonly JigK JIG = new JigK();
        static bool jigFit(Foe o) => quiltFit(o) && ENEMIES[o.type].egg == null && !(o.toySt == "spin") && !(o.swapT > 0) && !(o.gazeT > 0) && !(o.quiltN > 0);
        internal static void gusliAct(Game s, Weapon w, WNums ws, double dt)
        {
          var N = w.tune;
          if (w.smokes != null) gusliReek(s, w, ws, dt);
          if (N == null) {
            if ((w.cd -= dt) > 0) return;
            var near = gusliNear(s, ws);
            if (near.Count == 0 && gusliBosses(s, ws).Count == 0) { w.cd = 0.15; return; }
            w.tune = new JigTune { id = ++s.gusN, k = 0, t = JIG.lead, dir = s.gusN % 2 != 0 ? 1 : -1, n = 0 };
            if (s.stats.solo > 0) soloCall(s, w.tune, JIG.lead);   // Гусляр: the hardiest goes first, the ring makes do with the rest
            foreach (var e in near.Where(e => !(e.jigT > 0)).Take((int)ws.count).ToList()) jigTake(s, w.tune, ws, e, JIG.lead);
            s.events.Add("gusli");
            return;
          }
          if ((N.t -= dt) <= 0) gusliBeat(s, w, ws, N);
        }
        // the foes within earshot who could dance and do not yet, the nearest first
        static List<Foe> gusliNear(Game s, WNums ws)
        {
          var h = s.hero; double R = ws.range * s.stats.area; var near = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, R, e => { if (!(e.jigT > 0) && jigFit(e) && inSight(s, e)) near.Add(e); });
          return near.OrderBy(e => Hypot(e.x - h.x, e.y - h.y)).ThenBy(e => e.id).ToList();
        }
        static List<Foe> gusliBosses(Game s, WNums ws)
        {
          var L = new List<Foe>();
          forEnemiesNear(s, s.hero.x, s.hero.y, ws.range * s.stats.area, e => { if (e.boss && swordFair(e)) L.Add(e); });
          return L;
        }
        static void jigTake(Game s, JigTune N, WNums ws, Foe e, double t) { e.jigN = N.id; e.jigK = 0; e.state = null; e.kbx = e.kby = 0; s.gusDanced++; jigHop(s, N, ws, e, t); }
        // one hop on, round the hero, and in or out into the ring
        static void jigHop(Game s, JigTune N, WNums ws, Foe e, double t)
        {
          var h = s.hero; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), R = Max(JIG.near + e.r, Min(JIG.far, d));
          double hop = ws.hop * (e.elite ? JIG.elite : 1), a = hop / R * N.dir, c = Cos(a), n = Sin(a), ux = dx / d, uy = dy / d;
          double mx = h.x + (ux * c - uy * n) * R - e.x, my = h.y + (ux * n + uy * c) * R - e.y;
          double l = Or(Hypot(mx, my), 1), q = Min(1, hop * 1.3 / l);
          e.jigD = t * JIG.air; e.jigX = mx * q / e.jigD; e.jigY = my * q / e.jigD; e.jigA = 0; e.jigT = t + JIG.lag; e.jigK++;
        }
        static void jigHold(Foe e, double dt)   // in the ring: no bites, no spells, though a blow still shoves it
        {
          e.jigT -= dt;
          if (e.jigA < e.jigD) { double q = Min(dt, e.jigD - e.jigA); e.x += e.jigX * q; e.y += e.jigY * q; }
          e.jigA += dt;
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
        }
        // all the dancers come down at once
        static void gusliBeat(Game s, Weapon w, WNums ws, JigTune N)
        {
          bool last = N.k >= ws.beats - 1; double blow = ws.dmg * (1 + ws.rise * N.k) * (last ? ws.fin : 1), R = ws.r * s.stats.area, k0 = s.kills, mark = ++s.gusStamps;
          var D = s.enemies.Where(e => e.jigT > 0 && e.jigN == N.id && jigFit(e)).ToList(); var L = D.Where(e => e.solo != N.id).ToList(); var star = D.Find(e => e.solo == N.id); var side = gusliBosses(s, ws);
          if (star != null) star.jigS = mark;   // Гусляр's soloist: nobody stamps on its toes
          foreach (var e in L) e.jigS = mark;
          foreach (var e in side) e.jigS = mark;
          foreach (var e in L) forEnemiesNear(s, e.x, e.y, R, o => { if (o.jigS != mark && !o.prop && swordFair(o)) { o.jigS = mark; side.Add(o); } });
          N.n = L.Count; s.gusHits += L.Count + side.Count; s.gusBest = Max(s.gusBest, L.Count);
          foreach (var e in L) damageEnemy(s, e, blow, 0, 0, 0);
          foreach (var e in side) if (!e.dead) damageEnemy(s, e, blow * (e.boss ? 1 : ws.spl), 0, 0, 0);
          s.gusKills += s.kills - k0;
          var on = L.Where(e => !e.dead && jigFit(e)).ToList();
          s.events.Add(last ? "jigend" : "jig" + (int)(N.k % 8));
          if (star != null) soloKick(s, N, ws, star, last);
          if (last) {
            foreach (var e in on) { e.jigT = 0; e.dazeT = Max(Or(e.dazeT, 0), ws.daze); }
            if (T(ws.smoke)) { (w.smokes ??= new List<JigSmoke>()).Add(new JigSmoke { x = s.hero.x, y = s.hero.y, t = 0, tick = 0, r = ws.reek * s.stats.area, life = ws.smoke, id = N.id }); s.events.Add("jigsmoke"); }
            w.tune = null; w.cd = ws.cd * s.stats.cd;
            return;
          }
          foreach (var e in on) jigHop(s, N, ws, e, ws.beat);
          int n = on.Count;
          foreach (var e in side) if (n < ws.most && !e.dead && !(e.jigT > 0) && jigFit(e)) { jigTake(s, N, ws, e, ws.beat); n++; }
          if (n < ws.count) foreach (var e in gusliNear(s, ws)) { if (n >= ws.count) break; jigTake(s, N, ws, e, ws.beat); n++; }   // the ring has thinned out: others are called in
          if (s.stats.solo > 0 && N.k < ws.beats - 2 && !(star != null && !star.dead && star.jigT > 0)) soloCall(s, N, ws.beat);   // Гусляр: the soloist fell, another takes its place
          N.k++; N.t += ws.beat;
        }
        static void gusliReek(Game s, Weapon w, WNums ws, double dt)   // Дым коромыслом
        {
          foreach (var c in w.smokes) {
            c.t += dt;
            if ((c.tick -= dt) > 0 || c.t >= ws.smoke) continue;
            c.tick += ws.tick;
            double k0 = s.kills; var L = new List<Foe>();
            forEnemiesNear(s, c.x, c.y, c.r, e => { if (!e.prop && swordFair(e)) L.Add(e); });
            foreach (var e in L) {
              if (e.dead) continue;
              if (!e.boss) { e.slowT = Max(Or(e.slowT, 0), ws.tick + 0.1); e.slowBy = "reek"; }
              double fl = e.flash; damageEnemy(s, e, ws.choke, 0, 0, 0); s.gusReek++;
              e.flash = fl;   // it chokes, nothing strikes it: no white flash
            }
            s.gusKills += s.kills - k0;
          }
          if (w.smokes.Any(c => c.t >= ws.smoke)) w.smokes = w.smokes.Where(c => c.t < ws.smoke).ToList();
        }
    }
}
