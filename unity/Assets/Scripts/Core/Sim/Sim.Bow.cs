// core.js: Тугой лук (C364): bowAct, bowAim, bowLoose, bowFly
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
        // Тугой лук: w.bow, the string, w.arrows, those about now (see State.cs). On a foe: e.bowN the number of the arrow that struck it last, e.bowM the one before.
        // `nock` s before he draws again; `turn`, `cone`: how far (rad) from his line he turns to shoot, how far to each side of straight back he may aim; `ease`: his line follows him, a share a
        // second; `min`: drawn less than that there is no shot; `hold`, `gold`, `daze`: the golden gleam; `weak`: the hardness of a barely drawn one; `few`: how many foes a full string's worth goes
        // through; `near`: its shortest flight, a share of `len`; `thin`: its narrowest, a share of `wide`; `speed`; `fan`: rad between two arrows; `stay` s an arrow waits in the ground, `most` of
        // them; `past`: farther than that from him it is not called; `back`: flies home so fast; `rush`: a golden shot flings him on, so many times his speed, for `rushT` s; `gem`: the
        // crystals so near an arrow's way fly to him; `boss`, `elite`: it goes so many times deeper into those
        internal sealed class BowK { public readonly double nock = 0.25, turn = 0.7, cone = 1, ease = 1.1, min = 0.5, hold = 0.7, gold = 1.5, daze = 0.45, weak = 0.4, few = 6, near = 0.5, thin = 0.5, speed = 380, fan = 0.15, look = 0.12, stay = 9, most = 9, past = 330, back = 430, rush = 1.35, rushT = 0.7, gem = 7, boss = 2.5, elite = 1.5; }
        internal static readonly BowK BOW = new BowK();
        internal static void bowAct(Game s, Weapon w, WNums ws, double dt) {
          var h = s.hero; var B = w.bow ??= new Bow { t = 9, ux = 1, uy = 0, p = 0, full = 0, a = PI, look = 0 }; var A = w.arrows ??= new List<BowArrow>(); double k0 = s.kills;
          foreach (var o in A) bowFly(s, ws, o, dt);
          if (A.Exists(o => o.st == "gone")) w.arrows = A.FindAll(o => o.st != "gone");
          s.bowKills += s.kills - k0;
          B.t += dt;
          if (h.fly != null || (s.shaft != null && T(s.shaft.ride)) || h.tumT > 0 || h.hp <= 0) { B.p = B.full = 0; return; }
          if (B.t < BOW.nock) return;
          double l = Or(Hypot(h.dirX, h.dirY), 1), dx = h.dirX / l, dy = h.dirY / l; bool run = h.moving || h.dashT > 0;
          if (B.p <= 0) { if (!run) return; B.ux = dx; B.uy = dy; B.full = 0; B.look = 0; }
          else if (!run ? s.stillT > 0.06 : dx * B.ux + dy * B.uy < Cos(BOW.turn)) { bowLoose(s, w, ws, B.p >= 1); return; }
          else { double q = BOW.ease * dt, x = B.ux + (dx - B.ux) * q, y = B.uy + (dy - B.uy) * q, m = Or(Hypot(x, y), 1); B.ux = x / m; B.uy = y / m; }
          double p = B.p; B.p = Min(1, p + dt / (ws.cd * s.stats.cd));
          if (p < 0.3 && B.p >= 0.3) s.events.Add("bowdraw");
          if (B.p >= 1) { if (p < 1) s.events.Add("bowfull"); else if ((B.full += dt) >= BOW.hold) { bowLoose(s, w, ws, false); return; } }
          if ((B.look -= dt) <= 0) { B.look = BOW.look; double a = bowAim(s, ws, B); B.a = double.IsNaN(a) ? Atan2(-B.uy, -B.ux) : a; }
        }
        static double bowAim(Game s, WNums ws, Bow B) {   // the line behind him with most foes on it; nobody there: the nearest one anywhere; nobody at all: NaN
          var h = s.hero; double len = ws.len * s.stats.area * (BOW.near + (1 - BOW.near) * B.p), r = ws.wide * s.stats.area * (BOW.thin + (1 - BOW.thin) * B.p) + 3, C = Cos(BOW.cone), od = 1e9; var all = new List<(double x, double y, double v, double d)>();
          Foe one = null;
          forEnemiesNear(s, h.x, h.y, len, e => {
            if (!grdFair(e) || e.prop || !inSight(s, e)) return;
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            if (d > len) return;
            if (d < od) { od = d; one = e; }
            if (-(x * B.ux + y * B.uy) >= d * C) all.Add((x, y, e.boss ? 5 : e.elite ? 2 : 1, d));
          });
          if (all.Count == 0) return one != null ? Atan2(one.y - h.y, one.x - h.x) : double.NaN;
          int step = Math.Max(1, (int)Ceil(all.Count / 20.0));
          double best = -1, a = 0;
          for (int i = 0; i < all.Count; i += step) {
            var (x, y, _, d) = all[i]; double ux = x / d, uy = y / d;
            double n = 0; foreach (var (ox, oy, v, _) in all) if (ox * ux + oy * uy > 0 && Abs(oy * ux - ox * uy) < r) n += v;
            if (n > best) { best = n; a = Atan2(y, x); }
          }
          return a;
        }
        static void bowLoose(Game s, Weapon w, WNums ws, bool gold) {
          var h = s.hero; var B = w.bow; double p = B.p, a = p < BOW.min ? double.NaN : bowAim(s, ws, B); bool full = p >= 1;
          if (double.IsNaN(a)) {   // drawn less than `min`, or nobody to shoot at: the string waits as it is, he takes a new line
            double l = Or(Hypot(h.dirX, h.dirY), 1);
            B.ux = h.dirX / l; B.uy = h.dirY / l; B.full = 0;
            return;
          }
          double n = Max(1, ws.count), area = s.stats.area, g = full && gold ? 1 : 0, hard = ws.dmg * (BOW.weak + (1 - BOW.weak) * p) * (g > 0 ? BOW.gold : 1);
          if (T(ws.home)) foreach (var o in w.arrows) if (o.st == "stuck" && Hypot(o.x - h.x, o.y - h.y) < BOW.past) { o.st = "home"; o.t = 0; o.id = ++s.bowSeq; o.n = 0; o.left = 99; }
          if (T(ws.home) && w.arrows.Exists(o => o.st == "home" && o.t == 0)) s.events.Add("bowcall");
          for (int i = 0; i < n; i++) {
            double b = a + (i - (n - 1) / 2) * BOW.fan;
            w.arrows.Add(new BowArrow { id = ++s.bowSeq, st = "fly", t = 0, x = h.x, y = h.y, ux = Cos(b), uy = Sin(b), run = 0, len = ws.len * area * (BOW.near + (1 - BOW.near) * p), r = ws.wide * area * (BOW.thin + (1 - BOW.thin) * p), p = p, gold = g, dmg = hard, kb = ws.kb * p, left = full ? 99 : 1 + Floor(p * BOW.few), n = 0 });
          }
          if (w.arrows.Count > BOW.most * 2) foreach (var o in w.arrows) if (o.st == "stuck") { o.st = "gone"; if (w.arrows.FindAll(q => q.st != "gone").Count <= BOW.most * 2) break; }
          s.bowN++; if (full) s.bowFull++; if (g > 0) { s.bowGold++; s.bowRush = s.t + BOW.rushT; }
          addFx(s, new Fx { type = "bowloose", x = h.x, y = h.y, a = a, k = g, n = p, t = 0, life = 0.25 });
          s.events.Add(g > 0 ? "bowgold" : full ? "bowloose1" : "bowloose0");
          B.t = 0; B.p = B.full = 0; B.a = a;
        }
        static void bowFly(Game s, WNums ws, BowArrow o, double dt) {
          var h = s.hero;
          o.t += dt;
          if (o.st == "stuck") { if (o.t > BOW.stay) o.st = "gone"; return; }
          if (o.st == "home") {
            double hx = h.x - o.x, hy = h.y - o.y, d = Or(Hypot(hx, hy), 1); o.ux = hx / d; o.uy = hy / d;
            if (d < BOW.back * dt + 6 || o.t > 2) { o.st = "gone"; s.bowHome++; s.events.Add("bowback"); return; }
          }
          double v = (o.st == "home" ? BOW.back : BOW.speed) * dt, x = o.x + o.ux * v / 2, y = o.y + o.uy * v / 2; var near = new List<Foe>();
          forEnemiesNear(s, x, y, v / 2 + o.r + 14, e => {
            if (e.bowN == o.id || e.bowM == o.id || !grdFair(e)) return;
            double dx = e.x - x, dy = e.y - y;
            if (Abs(dx * o.ux + dy * o.uy) < v / 2 + e.r && Abs(dy * o.ux - dx * o.uy) < o.r + e.r) near.Add(e);
          });
          foreach (var g in s.gems) if (!g.mag) { double dx = g.x - x, dy = g.y - y; if (Abs(dx * o.ux + dy * o.uy) < v / 2 + 2 && Abs(dy * o.ux - dx * o.uy) < o.r + BOW.gem) { g.mag = true; g.age = 0; s.bowGems++; } }   // the wind of it lifts them
          o.x += o.ux * v; o.y += o.uy * v; o.run += v;
          for (int i = 1; i < near.Count; i++) {   // those nearest along its way first; List.Sort is not stable, the one in core.js is
            var a = near[i]; int j = i;
            while (j > 0 && ((near[j - 1].x - x) * o.ux + (near[j - 1].y - y) * o.uy) - ((a.x - x) * o.ux + (a.y - y) * o.uy) > 0) { near[j] = near[j - 1]; j--; }
            near[j] = a;
          }
          foreach (var e in near) {
            if (e.dead) continue;
            double m = (e.y - o.y) * o.ux - (e.x - o.x) * o.uy < 0 ? -1 : 1;
            e.bowM = e.bowN; e.bowN = o.id; o.n++; s.bowHits++; s.bowBest = Max(s.bowBest, o.n);
            if (o.gold > 0 && !e.boss && !e.prop) e.dazeT = Max(Or(e.dazeT, 0), BOW.daze * (e.elite ? 0.5 : 1));
            addFx(s, new Fx { type = "bowhit", x = e.x, y = e.y, a = Atan2(o.uy, o.ux), k = o.gold, seed = s.bowHits % 97, t = 0, life = 0.25 });
            if (o.n < 4) s.events.Add("bowhit" + Min(2, o.n - 1));
            damageEnemy(s, e, o.dmg * (e.boss ? BOW.boss : e.elite ? BOW.elite : 1), o.ux - o.uy * m * 0.5, o.uy + o.ux * m * 0.5, e.boss || e.prop ? 0 : o.kb);
            if (--o.left <= 0) { o.st = "gone"; return; }
          }
          if (o.st == "fly" && o.run >= o.len) { if (T(ws.home)) { o.st = "stuck"; o.t = 0; s.events.Add("bowstick"); } else o.st = "gone"; }
        }
    }
}
