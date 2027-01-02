// core.js: Хрустальный орган (C333): organX, organPush, organLull, organTune, organClear, organWave, organCatch, organEnd, organSystem, organHold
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
        // Хрустальный орган (maps with `organ`): five crystal pipes play, their notes run down five strings of light and the hero
        // catches them by standing on the string: each rings out in a wave round him (see Organ in State.cs)
        internal static double organX(Organ o, double k) => o.x + (k - 2) * CONFIG.organ.lane;
        static void organPush(Game s, Body z, double foot, double pad, double dt)
        {   // keeps `z` (its feet `foot` below its middle, `pad` across) out of the five pipes
          var o = s.organ; var C = CONFIG.organ;
          if (o.st == "fall" || (o.st == "up" && o.stT < C.rise * 0.3)) return;
          double R = C.r + pad, dy = (z.y + foot - o.y) / C.squash;
          if (Abs(dy) >= R || Abs(z.x - o.x) >= C.lane * 2 + R) return;
          double px = organX(o, Max(0, Min(4, Round((z.x - o.x) / C.lane) + 2))), dx = z.x - px, d = Hypot(dx, dy);
          if (d >= R) return;
          double m = Min(R - d, o.st == "up" ? 130 * dt : 1e9), ux = d > 1e-3 ? dx / d : 0, uy = d > 1e-3 ? dy / d : 1;   // growing, a pipe nudges them aside
          z.x += ux * m; z.y += uy * m * C.squash;
        }
        static double organLull(Game s, Foe e)
        {   // the crowd listens while he misses nothing
          var C = CONFIG.organ;
          return e.boss || Hypot(e.x - s.hero.x, e.y - s.hero.y) > C.hear ? 1 : 1 - Min(C.lullMost, C.lull * s.organ.streak);
        }
        static readonly double[] ORGAN_STEPS = { -1, 1, 2, -2, 1, -1, 0 };
        static List<double> organTune(double n, double len, Func<double, double> u)
        {   // a phrase of four steps, its answer upside down, and so on; the last note is the golden one
          var m = new double[4]; var tune = new List<double>();
          for (int j = 0; j < 4; j++) m[j] = ORGAN_STEPS[(int)Floor(u(10 + j) * ORGAN_STEPS.Length)];
          double p = Floor(u(9) * 3) + 1;
          for (int i = 0; i < len; i++) {
            tune.Add(p);
            double d = m[i % 4] * (i / 4 % 2 != 0 ? -1 : 1);
            if (i % 4 == 3 && d == 0) d = p < 2 ? 1 : -1;
            if (p + d < 0 || p + d > 4) d = -d;
            p += d;
          }
          return tune;
        }
        static bool organClear(Game s, double x, double y)
        {   // is the floor under its strings free of rock, pits and gas?
          var C = CONFIG.organ; bool by(double zx, double zy, double r) => Abs(zx - x) < C.lane * 2.5 + r && zy > y - 14 - r && zy < y + C.len + r;
          if (s.cave != null && by(s.cave.x, s.cave.y, CONFIG.cavein.r)) return false;
          foreach (var m in s.mounds) if (by(m.x, m.y, m.r)) return false;
          if (s.vein != null && by(s.vein.x, s.vein.y, CONFIG.vein.r)) return false;
          foreach (var c in s.gas) if (by(c.x, c.y, c.r)) return false;
          return !(s.shaft != null && (by(s.shaft.ax, s.shaft.ay, CONFIG.shaft.r) || by(s.shaft.bx, s.shaft.by, CONFIG.shaft.r)));
        }
        static double organWave(Game s, double x, double y, double r, double dmg)
        {   // a note rings out: every foe in the wave struck and thrown off
          var C = CONFIG.organ; var hit = new List<Foe>(); var src = s.dmgSrc; double n = 0;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, x, y, r + 8, e => { if (smanPrey(e) && Hypot(e.x - x, e.y - y) < r + e.r * 0.5) hit.Add(e); });
          foreach (var e in hit) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y - y, d = Or(Hypot(dx, dy), 1);
            n++; s.organHits++;
            damageEnemy(s, e, dmg * (e.boss ? C.boss : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
            if (e.dead && !T(e.illusion)) s.organKills++;
          }
          s.dmgSrc = src;
          return n;
        }
        static void organCatch(Game s, Organ o, OrganNote z)
        {
          var C = CONFIG.organ; var h = s.hero; bool gold = z.i == o.tune.Count - 1;
          double r = gold ? C.gold : Min(C.wide, C.ring + C.grow * o.streak), dmg = (C.dmg + C.per * o.streak + C.perMin * s.t / 60) * (gold ? C.loud : 1);
          o.got++; o.streak++; o.lit[(int)z.k] = s.t; s.organNotes++; s.organBest = Max(s.organBest, o.streak);
          double n = organWave(s, h.x, h.y, r, dmg);
          dropGem(s, organX(o, z.k), z.y - CONFIG.bog.foot, Max(1, Round(CONFIG.xpForLevel(s.level) * C.xp)));
          addFx(s, new Fx { type = "orgring", x = h.x, y = h.y, r = r, k = gold ? 5 : z.k, n = n, t = 0, life = gold ? 0.75 : 0.5 });
          s.events.Add(gold ? "orggold" : "orgn" + JsNum.ToString(z.k));
        }
        static void organEnd(Game s, Organ o)
        {   // the last note is gone: what was his playing worth?
          var C = CONFIG.organ; bool full = o.miss == 0, rich = o.got >= Ceil(o.tune.Count * C.need);
          o.st = "coda"; o.stT = 0; o.full = full;
          if (rich) { s.organRich++; o.prize = new GatePrize { x = o.x, y = o.y + 20 - CONFIG.bog.foot, t = 0 }; }
          if (full) {   // all five pipes sing out at once
            s.organFull++;
            for (int k = 0; k < 5; k++) o.lit[k] = s.t;
            organWave(s, s.hero.x, s.hero.y, C.full, C.fullDmg + C.fullMin * s.t / 60);
            addFx(s, new Fx { type = "orgfull", x = s.hero.x, y = s.hero.y, r = C.full, t = 0, life = 1.1 });
          }
          s.events.Add(full ? "orgfull" : rich ? "orgend" : "orgpoor");
        }
        static void organSystem(Game s, double dt)
        {
          var C = CONFIG.organ; var h = s.hero; double foot = CONFIG.bog.foot;
          if (s.organ == null && s.t >= s.organT) {
            s.organT = s.t + C.every;
            if (s.finale && !s.endless) return;
            double x = h.x, y = h.y + foot - C.up;
            if (!organClear(s, x, y)) { s.organT = s.t + 1; organHold(s, 1.1); return; }   // it waits for room
            double n = ++s.organN; double u(double j) => bogHash(s.bogSeed, 5900 + n, j); double len = Min(C.most, C.n + (n - 1) * C.more);
            s.organ = new Organ { n = n, x = x, y = y, st = "up", stT = 0, tune = organTune(n, len, u), beat = Max(C.least, C.beat - (n - 1) * C.quick), next = 0, notes = new List<OrganNote>(), got = 0, miss = 0, streak = 0, lit = new List<double> { -9, -9, -9, -9, -9 }, full = false, prize = null, seed = u(0) };
            s.events.Add("orgup");
          }
          var o = s.organ;
          if (o == null) return;
          o.stT += dt;
          if (o.prize != null && (o.prize.t += dt) >= C.show) { s.pickups.Add(new Pickup { kind = "chest", x = o.prize.x, y = o.prize.y }); o.prize = null; }
          if (o.st == "fall") { if (o.stT >= C.fall && o.prize == null) s.organ = null; return; }
          organHold(s, 0.5);
          if (o.st != "coda" && Hypot(h.x - o.x, h.y + foot - o.y - C.up) > C.far) { s.organLost++; o.st = "fall"; o.stT = 0; o.notes = new List<OrganNote>(); o.streak = 0; s.events.Add("orghush"); return; }   // nobody listens
          if (o.st == "up") { if (o.stT >= C.rise) { o.st = "count"; o.stT = 0; } return; }
          if (o.st == "count") {   // it calls its strings, from the deepest to the highest
            double k = Floor(o.stT / C.count * 5), was = Floor((o.stT - dt) / C.count * 5);
            if ((k != was || o.stT <= dt) && k < 5) { o.lit[(int)k] = s.t; s.events.Add("orgcall" + JsNum.ToString(k)); }
            if (o.stT >= C.count) { o.st = "play"; o.stT = 0; }
            return;
          }
          if (o.st == "coda") { if (o.stT >= C.coda) { o.st = "fall"; o.stT = 0; o.streak = 0; s.events.Add("orgfall"); } return; }
          if (o.next < o.tune.Count && o.stT >= (o.next + 1) * o.beat) {   // a pipe breathes out its note
            double k = o.tune[(int)o.next];
            o.notes.Add(new OrganNote { i = o.next++, k = k, y = o.y + C.mouth }); o.lit[(int)k] = s.t; s.events.Add("orgpuff");
          }
          bool deaf = h.hp <= 0 || s.over || h.fly != null || (s.shaft != null && s.shaft.ride != null);
          foreach (var z in new List<OrganNote>(o.notes)) {
            z.y += C.speed * dt;
            if (!deaf && Abs(h.x - organX(o, z.k)) < C.grab && Abs(h.y + foot - z.y) < C.reach) { o.notes.Remove(z); organCatch(s, o, z); }
            else if (z.y >= o.y + C.len) {   // past him: it breaks, and the crowd shakes itself awake
              o.notes.Remove(z); o.miss++; o.streak = 0; s.organMiss++;
              addFx(s, new Fx { type = "orgmiss", x = organX(o, z.k), y = z.y, k = z.i == o.tune.Count - 1 ? 5 : z.k, t = 0, life = 0.6 });
              s.events.Add("orgmiss");
            }
          }
          if (o.next >= o.tune.Count && o.notes.Count == 0) organEnd(s, o);
        }
        static void organHold(Game s, double t)
        {   // the map's other events wait for the end of the music, and then come one after another
          s.caveT = Max(s.caveT, s.t + t); s.veinT = Max(s.veinT, s.t + t + 3); s.gasT = Max(s.gasT, s.t + t + 7); s.shaftT = Max(s.shaftT, s.t + t + 11);
          if (s.trl == null) s.trlT = Max(s.trlT, s.t + t + 15);
        }
    }
}
