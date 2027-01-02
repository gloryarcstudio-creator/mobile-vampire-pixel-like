// core.js: Портновская игла (C301): needleAct, needleNext, sewDrag, needleStep, needleTight, needlePull, needleCut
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
        // Портновская игла: w.needles, each {id its own number, x, y, ux, uy its heading, to the foe it flies at, st "fly" | "pull",
        // t since the throw (or the pull), k its stitches {x, y, r, on: the foe still stands}, gold}. A foe it has sewn carries the
        // needle's number (e.sewK) and its place on the thread (e.sewJ; −1: its slab turned the needle aside). `tight`: s the pull
        // lasts; `slack`: how far apart the dragged come to lie; `grip`: s a sewn foe is slowed at a time; `off`: how near the hero
        // the middle of the heap may be; `far`: how far from the first needle's foe the next needle would rather start; `over`: a needle still flying after so long pulls what it has
        internal sealed class SewK { public readonly double tight = 0.24, slack = 4.5, grip = 0.12, off = 34, far = 45, over = 2.5, elite = 0.5; }
        internal static readonly SewK SEW = new SewK();
        internal static void needleAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var L = w.needles ??= new List<Needle>();
          w.cd -= dt;
          foreach (var c in L) needleStep(s, w, ws, c, dt);
          if (L.Any(c => c.st == "gone")) w.needles = L.Where(c => c.st != "gone").ToList();
          if (w.cd > 0 || w.needles.Count > 0) return;
          w.sew0 = s.needleN + 1;   // whoever carries this number or a later one is taken by this throw
          double R = ws.range * s.stats.area;
          Foe first = null;
          for (int i = 0; i < ws.count; i++) {
            var e = (first != null ? needleNext(s, w, h.x, h.y, R, first) : null) ?? needleNext(s, w, h.x, h.y, R, null, first);
            if (e == null) break;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1);
            w.needles.Add(new Needle { id = ++s.needleN, x = h.x, y = h.y, ux = dx / d, uy = dy / d, to = e.id, st = "fly", t = 0, k = new List<NeedleKnot>(), n = 0, cx = 0, cy = 0, gold = WEAPONS[w.id].evolved });
            first ??= e;
          }
          if (first == null) { w.cd = 0.1; return; }
          w.cd = ws.cd * s.stats.cd;
          s.events.Add("needle");
        }
        static bool sewable(Foe e) => !(e.dead || e.prop || e.sleep || e.thrall != null || e.calm || e.under);
        // the nearest foe in sight within R of the spot that this throw has not taken yet; `off`: not within SEW.far of this one,
        // `but`: nor this one itself
        static Foe needleNext(Game s, Weapon w, double x, double y, double R, Foe off = null, Foe but = null)
        {
          Foe best = null; double bd = R;
          forEnemiesNear(s, x, y, R, e => {
            if (!sewable(e) || e == but || e.sewK >= w.sew0 || !inSight(s, e)) return true;
            double d = Hypot(e.x - x, e.y - y);
            if (d < bd && !(off != null && Hypot(e.x - off.x, e.y - off.y) < SEW.far)) { bd = d; best = e; }
            return true;
          });
          return best;
        }
        // how much of the way the thread drags a foe
        static double sewDrag(Foe e) => e.boss ? 0 : e.elite ? (T(e.state) || e.trapT > 0 ? 0 : SEW.elite) : lassoable(e, 99) ? 1 : 0;
        static void needleStep(Game s, Weapon w, WNums ws, Needle c, double dt)
        {
          var sewn = new List<Foe>();
          c.t += dt;
          foreach (var p in c.k) p.on = false;
          foreach (var o in s.enemies) if (o.sewK == c.id && o.sewJ >= 0 && sewable(o)) {
            var p = c.k[(int)o.sewJ];
            p.x = o.x; p.y = o.y; p.on = true; sewn.Add(o);
            if (!o.boss) { o.slowT = Max(Or(o.slowT, 0), SEW.grip); o.slowBy = "needle"; }
          }
          if (c.st == "pull") { needlePull(s, w, ws, c, sewn, dt); return; }
          var e = s.enemies.Find(q => q.id == c.to);
          if (e == null || !sewable(e) || e.sewK >= w.sew0) e = needleNext(s, w, c.x, c.y, c.k.Count > 0 ? ws.reach * s.stats.area : ws.range * s.stats.area);
          if (e != null && c.t < SEW.over) {
            double dx = e.x - c.x, dy = e.y - c.y, d = Or(Hypot(dx, dy), 1), go = ws.speed * dt;
            c.to = e.id; c.ux = dx / d; c.uy = dy / d;
            if (d > go + e.r * 0.4) { c.x += c.ux * go; c.y += c.uy * go; return; }
            c.x = e.x; c.y = e.y; e.sewK = c.id; e.sewJ = -1;
            if (!shieldBlocks(s, e, c.ux, c.uy)) {
              double k0 = s.kills;
              e.sewJ = c.k.Count; c.k.Add(new NeedleKnot { x = e.x, y = e.y, r = e.r, on = true });
              damageEnemy(s, e, ws.dmg, c.ux, c.uy, 0);
              s.needleStitch++; s.needleKills += s.kills - k0;
              addFx(s, new Fx { type = "stitch", x = e.x, y = e.y, ux = c.ux, uy = c.uy, gold = c.gold, t = 0, life = 0.22 });
              s.events.Add("needlein");
              if (!e.dead) sewn.Add(e);
            }
            if (c.k.Count < ws.stitch && (e = needleNext(s, w, c.x, c.y, ws.reach * s.stats.area)) != null) { c.to = e.id; return; }
          }
          if (sewn.Count == 0) { c.st = "gone"; if (c.k.Count > 0) addFx(s, needleCut(c, false)); return; }
          needleTight(s, c, sewn);
        }
        // the thread is about to be pulled: where the heap is to be. In the middle of the sewn (a guardian among them: at him), but
        // not on top of the hero
        static void needleTight(Game s, Needle c, List<Foe> sewn)
        {
          var h = s.hero; var big = sewn.Find(e => e.boss);
          double x = 0, y = 0, m = 0;
          foreach (var e in sewn) { double q = e.elite ? 3 : 1; x += e.x * q; y += e.y * q; m += q; }
          c.cx = big != null ? big.x : x / m; c.cy = big != null ? big.y : y / m;
          double dx = c.cx - h.x, dy = c.cy - h.y, d = Hypot(dx, dy);
          if (big == null && d < SEW.off) {
            double ux = d > 3 ? dx / d : -h.dirX, uy = d > 3 ? dy / d : -h.dirY;
            c.cx = h.x + ux * SEW.off; c.cy = h.y + uy * SEW.off;
          }
          c.st = "pull"; c.t = 0; c.n = sewn.Count;
          s.events.Add("needletight");
        }
        static void needlePull(Game s, Weapon w, WNums ws, Needle c, List<Foe> sewn, double dt)
        {
          var h = s.hero; double ease(double t) { double q = Min(1, t / SEW.tight); return q * q; }
          double a = ease(c.t - dt), b = ease(c.t);
          foreach (var e in sewn) {
            double m = sewDrag(e);
            if (m == 0) continue;
            double k = m * (b - a) / (1 - m * a);   // of what is left of its way
            double a1 = e.sewJ * 2.4, r = SEW.slack * Sqrt(e.sewJ);
            e.x += (c.cx + Cos(a1) * r - e.x) * k; e.y += (c.cy + Sin(a1) * r - e.y) * k; e.kbx = e.kby = 0;
            double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), near = e.r + h.r + 2;
            if (d < near) { e.x = h.x + dx / d * near; e.y = h.y + dy / d * near; }   // it slides round him
          }
          if (c.t < SEW.tight) return;
          double k0 = s.kills, n = sewn.Count;
          foreach (var e in sewn) {
            if (T(ws.hide) && murkBlind(e, ENEMIES[e.type]) && !T(e.state) && !(e.fearT > 0)) { e.lost = new FoeLost { x = c.cx, y = c.cy, wait = 0 }; e.lostAt = s.t; e.sewT = ws.hide; s.needleHid++; }
            damageEnemy(s, e, ws.pull * c.k.Count, 0, 0, 0);
          }
          c.st = "gone";
          if (n > 0) {
            s.needlePulls++; s.needlePulled += n; s.needleKills += s.kills - k0; s.needleBest = Max(s.needleBest, n);
            addFx(s, new Fx { type = "sewheap", x = c.cx, y = c.cy, n = n, gold = c.gold, t = 0, life = 0.5, seed = c.id % 97 });
            s.events.Add(n >= 6 ? "needlebig" : "needleheap");
          }
          addFx(s, needleCut(c, n > 0));
        }
        // the thread left behind, falling (`up`: snapped by the pull)
        static Fx needleCut(Needle c, bool up) => new Fx { type = "sewcut", x = c.x, y = c.y, pts = c.k.Where(p => !up || p.on).Select(p => new FurrowPt { x = p.x, y = p.y }).ToList(), up = up, gold = c.gold, t = 0, life = 0.35, seed = c.id % 97 };
    }
}
