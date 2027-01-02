// core.js: Репка (C344): turnipTake, turnipSow, turTug, turPlace, turnipFree, turnipHold, turnipCall, turnipOut, turnipTopple, turnipLand, turnipSystem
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
        // ---------- Репка: a giant turnip, a row of foes that pull it, and the hero for the mouse ----------
        // s.turnip: the one in the ground (see State.cs); on a foe e.turT 1 running up, 2 in the row, e.turI its place there, e.turK whose row
        internal static void turnipTake(Game s) {
          var h = s.hero; var C = CONFIG.props.turnip; var k = s.turnip;
          s.turN++;
          if (k != null && (k.st == "grow" || k.st == "row")) { if (k.st == "row") k.t = 0; s.events.Add("turmore"); return; }   // they have more strength yet
          if (k != null) { k.more = true; return; }   // it will be sown once this one is eaten
          turnipSow(s, h.x - h.dirX * C.back, h.y + CONFIG.bog.foot - h.dirY * C.back);
        }
        static void turnipSow(Game s, double x, double y) {
          s.turnip = new Turnip { id = ++s.turSeq, st = "grow", t = 0, x = x, y = y, a = Atan2(y - s.hero.y - CONFIG.bog.foot, x - s.hero.x), row = new List<double>(), n = 0, own = false, fell = 0, lx = x, ly = y, beat = 0, more = false };
          s.events.Add("tursow");
        }
        internal static double turTug(Turnip k) { double q = k.t % CONFIG.props.turnip.beat / 0.32; return k.st == "row" && q < 1 && k.row.Count > 1 ? Sin(q * PI) : 0; }   // all together now: how far they lean back, 0…1
        internal static double turPlace(Turnip k, double i) => CONFIG.props.turnip.first + i * CONFIG.props.turnip.pitch;   // how far from the middle of it the i-th stands
        static void turnipFree(Foe e) { e.turT = 0; }
        static void turnipHold(Game s, Foe e, double dt) {   // off to the end of the row, or in it: no bites, no spells
          var k = s.turnip; var C = CONFIG.props.turnip;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          e.kbx = e.kby = 0;
          if (k == null || k.id != e.turK || k.st == "lie" || (e.turT == 1 && k.st != "row")) { turnipFree(e); return; }
          if (s.freezeT > 0) return;
          double i = e.turT == 1 ? k.row.Count : e.turI, D = turPlace(k, i) + (e.turT == 1 ? 0 : k.st == "heave" ? 5 * Min(1, k.t / C.heave) : 2 * turTug(k));
          double dx = k.x + Cos(k.a) * D - e.x, dy = k.y + Sin(k.a) * D - e.r * 0.8 - e.y, d = Hypot(dx, dy), m = Max(C.rush, e.speed * C.run) * dt;
          if (d > m) { e.x += dx / d * m; e.y += dy / d * m; } else { e.x += dx; e.y += dy; }
          if (e.turT != 1 || d > m + 2) return;
          if (k.row.Count >= C.most) { turnipFree(e); return; }
          e.turT = 2; e.turI = k.row.Count; k.row.Add(e.id); s.turJoined++;   // takes hold of the last one
          s.events.Add(k.row.Count == C.need ? "turready" : "turjoin" + (int)(e.turI % 5));
        }
        static void turnipCall(Game s, Turnip k) {   // who else will lend a hand?
          var C = CONFIG.props.turnip;
          double way = 0;
          foreach (var e in s.enemies) if (e.turT == 1 && e.turK == k.id && !e.dead) way++;
          if (way >= C.way || k.row.Count + way >= C.most) return;
          double D = turPlace(k, k.row.Count), x = k.x + Cos(k.a) * D, y = k.y + Sin(k.a) * D;
          Foe b = null; double bd = C.call;
          forEnemiesNear(s, x, y, C.call, e => { if (e.boss || e.elite || !feastFit(e) || e.feastT > 0) return; double d = Hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } });
          if (b != null) { b.turT = 1; b.turK = k.id; b.turI = 0; b.state = null; }
        }
        static void turnipOut(Game s, Turnip k, bool own) {   // everyone leans back, and out it comes
          var C = CONFIG.props.turnip; var h = s.hero; double D = turPlace(k, k.row.Count - 1) + C.over;
          k.st = "heave"; k.t = 0; k.own = own; k.n = k.row.Count; k.fell = 0;
          k.lx = k.x + Cos(k.a) * D; k.ly = k.y + Sin(k.a) * D;
          if (own) { s.turPulls++; s.turBest = Max(s.turBest, k.n); h.iframes = Max(h.iframes, C.heave + C.air + C.safe); s.events.Add("turgrip"); }
          else { s.turSelf++; s.events.Add("turself"); }
        }
        static void turnipTopple(Game s, Turnip k, int i) {   // the i-th falls on the one behind
          var C = CONFIG.props.turnip; var e = s.enemies.Find(o => o.id == k.row[i]);
          if (e == null || e.dead || !(e.turT > 0) || e.turK != k.id) return;
          turnipFree(e);
          var src = s.dmgSrc; double K0 = s.kills, f = k.own ? 1 : C.self;
          s.dmgSrc = null; e.dazeT = Max(Or(e.dazeT, 0), C.daze); s.turFell++;   // not a weapon of his: stays out of the damage report
          damageEnemy(s, e, (C.dmg + C.each * i) * enemyHpMul(s) * f, Cos(k.a), Sin(k.a), C.kb * f);
          s.dmgSrc = src; s.turKills += s.kills - K0;
          addFx(s, new Fx { type = "turfall", x = e.x, y = e.y + e.r * 0.8, dir = Cos(k.a) < 0 ? -1 : 1, t = 0, life = 0.4 });
          s.events.Add("turfall" + i % 5);
        }
        static void turnipLand(Game s, Turnip k) {   // down it comes, and splits
          var C = CONFIG.props.turnip; double x = k.lx, y = k.ly, f = k.own ? 1 : C.self, dmg = (C.land + C.landEach * k.n) * enemyHpMul(s) * f, foot = CONFIG.bog.foot; var near = new List<Foe>(); var src = s.dmgSrc;
          k.st = "lie"; k.t = 0;
          forEnemiesNear(s, x, y, C.r + 14, e => { if (swordFair(e) && Hypot(e.x - x, (e.y + e.r * 0.8 - y) / C.squash) < C.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = null;
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y + e.r * 0.8 - y, l = Or(Hypot(dx, dy), 1), K0 = s.kills;
            if (!e.boss && !e.prop) e.dazeT = Max(Or(e.dazeT, 0), C.daze * (e.elite ? 0.5 : 1));
            s.turHits++; damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / l, dy / l, e.boss || e.prop ? 0 : C.kb);
            s.turKills += s.kills - K0;
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "turland", x = x, y = y, r = C.r, n = k.n, t = 0, life = 0.9 });
          s.events.Add("turland");
          if (!k.own) return;
          bool eat = chMod(s, "potions", 1, (a, v) => a * v) > 0; double m = eat ? Floor(k.n / C.per) : 0;   // «Без зелий» holds here too
          for (int j = 0; j < m + C.coins; j++) {
            double a = j / (m + C.coins) * PI * 2 + 0.6, px = x + Cos(a) * 20, py = y - foot + Sin(a) * 13;
            if (j % 2 == 0 && j / 2.0 < m) { s.pickups.Add(new Pickup { kind = "turslice", x = px, y = py }); continue; }
            double v = C.gold[0] + Floor(s.rng() * (C.gold[1] - C.gold[0] + 1));
            s.pickups.Add(new Pickup { kind = "coin", x = px, y = py, v = v }); s.turGold += v;
          }
          if (k.n >= C.full) { s.pickups.Add(new Pickup { kind = "chest", x = x, y = y - foot }); s.turChests++; s.events.Add("turprize"); }
        }
        internal static void turnipSystem(Game s, double dt) {
          var C = CONFIG.props.turnip; var h = s.hero; var k = s.turnip;
          if (k.st == "row" && s.freezeT > 0) return;   // all of them stand frozen
          k.t += dt;
          if (k.st == "grow") { if (k.t >= C.grow) { k.st = "row"; k.t = 0; s.events.Add("turgrown"); } return; }
          if (k.st == "row") {
            var on = new List<double>();
            foreach (double id in k.row) { var e = s.enemies.Find(o => o.id == id); if (e != null && !e.dead && e.turT == 2 && e.turK == k.id) { e.turI = on.Count; on.Add(id); } }   // one is gone: those behind it step up
            k.row = on;
            int n = on.Count; double D = turPlace(k, n), gx = h.x - k.x, gy = h.y + CONFIG.bog.foot - k.y;
            if (Hypot(gx, gy) > C.first) {   // they would rather have him than the turnip: the row swings round after him
              double da = Atan2(Sin(Atan2(gy, gx) - k.a), Cos(Atan2(gy, gx) - k.a)), m = C.swing / D * dt;
              k.a += Max(-m, Min(m, da));
            }
            if (Floor(s.t * 8) != Floor((s.t - dt) * 8)) turnipCall(s, k);
            if (n >= 2 && Floor(k.t / C.beat) != Floor((k.t - dt) / C.beat)) { k.beat++; s.events.Add("turbeat" + (int)(k.beat % 2)); }
            if (!saluteAway(s) && h.hp > 0 && Hypot(k.x + Cos(k.a) * D - h.x, k.y + Sin(k.a) * D - h.y - CONFIG.bog.foot) < C.reach) {
              if (n >= C.need) { turnipOut(s, k, true); return; }
              if (n > 0 && s.t - s.turNoAt > 1.2) { s.turNoAt = s.t; s.turTugs++; s.events.Add("turno"); }   // they pull and pull, and can't pull it out
            }
            if (k.t < C.t) return;
            if (n != 0) turnipOut(s, k, false); else { k.st = "lie"; k.t = 0; k.n = 0; s.events.Add("turwilt"); }
            return;
          }
          if (k.st == "heave") { if (k.t >= C.heave) { k.st = "air"; k.t = 0; s.events.Add("turpop"); } return; }
          if (k.st == "air") {
            while (k.fell < k.row.Count && k.t >= k.fell * C.domino) turnipTopple(s, k, (int)k.fell++);
            if (k.t >= C.air) turnipLand(s, k);
            return;
          }
          if (k.t < C.lie) return;
          s.turnip = null;
          if (k.more) turnipSow(s, h.x - h.dirX * C.back, h.y + CONFIG.bog.foot - h.dirY * C.back);
        }
    }
}
