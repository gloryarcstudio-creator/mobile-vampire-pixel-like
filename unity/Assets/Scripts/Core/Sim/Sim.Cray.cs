// core.js: Рак-свистун (C388): rakStill, rakHill, rakDrop, rakNear, rakAct, rakBlast, rakShove, rakSweep, rakSystem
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
        // A crayfish with a clay whistle. States: 'rakdig' (the hill comes up under him), 'rakpuff' (his cheeks fill), 'rakblow' (the whistle), 'rakoff' (down he slides), 'rakback' (shoved off: on his back, helpless);
        // `rakCd` s till he may dig again, `rakN` whistles blown from this hill; `cdx` which way he looks. The hills s.rakH, the whistles on their way s.rakW, the one in the hero's hands s.rakP: see State.cs. A foe a whistle
        // carries: `rakT` s left of `rakL`, `rakX`, `rakY` which way, `rakO` whose, `rakI` the whistle's id; `rakF`: flung at the hero himself, straight and at an even pace
        internal const double RAK_FADE = 0.6;
        static bool rakStill(Foe e) => e.state == "rakdig" || e.state == "rakpuff" || e.state == "rakblow" || e.state == "rakoff" || e.state == "rakback";
        static RakHill rakHill(Game s, Foe e) => s.rakH.Find(p => p.id == e.id && p.st == "up");
        static void rakDrop(Game s, Foe e) { var p = rakHill(s, e); if (p != null) { p.st = "gone"; p.t = 0; } }
        static bool rakNear(Game s, Foe e, EnemyDefWhistle K) { var h = s.hero; return h.fly == null && h.hp > 0 && Hypot(h.x - e.x, (h.y + CONFIG.bog.foot - e.y - e.r * 0.6) / 0.7) < K.hill + K.touch; }
        static (double, double) rakAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double spd, double slow)
        {
          var K = ENEMIES[e.type].whistle; var h = s.hero;
          if (e.rakCd > 0) e.rakCd -= dt;
          if (!T(e.state)) {
            if (d < K.keep[0]) { vx = -vx; vy = -vy; } else if (d < K.keep[1] && e.rakCd > 0) { double sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
            e.cdx = vx > 0 ? -1 : 1;   // tail first
            if (e.rakCd <= 0 && T(slow) && d < K.near && d > K.least && h.hp > 0 && inSight(s, e) && !s.rakH.Exists(p => p.st == "up" && Hypot(p.x - e.x, p.y - e.y) < 48)) {
              e.state = "rakdig"; e.stateT = K.dig; e.rakN = 0; e.kbx = e.kby = 0; s.rakH.Add(new RakHill { id = e.id, x = e.x, y = e.y + e.r * 0.6, t = 0, st = "up" });
              s.events.Add("rakdig"); return (0, 0);
            }
            return (vx, vy);
          }
          if (e.state != "rakback") { e.kbx = e.kby = 0; e.cdx = dx < 0 ? -1 : 1; if (!(e.state == "rakdig" && e.stateT > K.dig * 0.4) && rakNear(s, e, K)) { rakShove(s, e, K, dx, dy, d); return (0, 0); } }
          if (!T(slow)) return (0, 0);
          e.stateT -= dt;
          if (e.stateT > 0) return (0, 0);
          if (e.state == "rakdig") { e.state = "rakpuff"; e.stateT = K.tell; s.events.Add("rakpuff0"); }
          else if (e.state == "rakpuff") { rakBlast(s, 0, e.rakN, e.x, e.y + e.r * 0.6, K.reach * (e.rakN == K.beats - 1 ? K.last : 1) * (e.elite ? 1.2 : 1)); e.rakN++; s.rakBlown++; e.state = "rakblow"; e.stateT = K.gap; }
          else if (e.state == "rakblow" && e.rakN < K.beats) { e.state = "rakpuff"; e.stateT = K.tell; s.events.Add("rakpuff" + (int)Min(2, e.rakN)); }
          else if (e.state == "rakblow") { rakDrop(s, e); e.state = "rakoff"; e.stateT = K.off; s.events.Add("rakoff"); }
          else { e.state = null; e.rakCd = K.every; }
          return (0, 0);
        }
        static void rakBlast(Game s, double own, double n, double x, double y, double R) { s.rakW.Add(new RakWhistle { id = ++s.rakSeq, own = own, n = n, x = x, y = y, r = 0, R = R, t = 0, got = 0, hot = 0 }); s.events.Add((own != 0 ? "rakmine" : "rakwhistle") + (int)Min(2, n)); }
        static void rakShove(Game s, Foe e, EnemyDefWhistle K, double dx, double dy, double d)   // off the hill with him
        {
          rakDrop(s, e); e.state = "rakback"; e.stateT = K.back; e.kbx = -dx / d * 210; e.kby = -dy / d * 210; e.cdx = dx < 0 ? -1 : 1; s.rakShoved++;
          s.rakP = new RakPipe { n = Min(K.shrill * 2, (s.rakP != null ? s.rakP.n : 0) + K.shrill), t = K.soon, i = 0 };
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = 9, t = 0, life = 0.45 });
          s.events.Add("rakshove");
        }
        static void rakSweep(Game s, RakWhistle w, double r0, double r1, EnemyDefWhistle K)   // whoever the ring has just reached
        {
          var L = new List<Foe>();
          forEnemiesNear(s, w.x, w.y, r1 + 14, e => { var D = ENEMIES[e.type]; if (jstPrey(e) && e.rakI != w.id && !rakStill(e) && !(T(D.rank) || T(D.elk) || T(D.song) || T(D.stove)) && Hypot(e.x - w.x, e.y + e.r * 0.6 - w.y) < r1) L.Add(e); });
          var src = s.dmgSrc; double k0 = s.kills;
          foreach (var e in L) {
            double ax = e.x - w.x, ay = e.y + e.r * 0.6 - w.y, l = Hypot(ax, ay), ux = l > 0.5 ? ax / l : Cos(e.id), uy = l > 0.5 ? ay / l : Sin(e.id);
            e.rakI = w.id;
            if (!e.boss) {
              double hx = s.hero.x - e.x, hy = s.hero.y - e.y, hd = Or(Hypot(hx, hy), 1);
              e.rakT = e.rakL = K.slide * (e.elite ? 0.5 : 1); e.rakX = ux; e.rakY = uy; e.rakO = w.own; e.rakF = false; w.got++;
              if (w.own == 0 && !e.elite && e.dmg > 0 && w.hot < K.aim.n && hd < K.aim.far && (hx * ux + hy * uy) / hd > K.aim.cos) { w.hot++; e.rakF = true; e.rakX = hx / hd; e.rakY = hy / hd; e.rakT = e.rakL = (hd + K.aim.over) / K.aim.v; }   // he stands between the hill and the hero
              s.rakTill = Max(s.rakTill, s.t + e.rakT + 0.1); if (w.own != 0) s.rakOwnSwept++; else s.rakSwept++;
            }
            if (w.own == 0) continue;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            damageEnemy(s, e, e.boss ? e.maxHp * K.boss : e.elite ? e.maxHp * K.own : Max(K.hit * enemyHpMul(s), e.maxHp * K.share), ux, uy, 0);
          }
          s.dmgSrc = src; if (w.own != 0) { s.rakKills += s.kills - k0; s.rakBest = Max(s.rakBest, w.got); }
        }
        static void rakSystem(Game s, double dt)
        {
          var K = ENEMIES["cray"].whistle; var h = s.hero;
          foreach (var p in s.rakH) p.t += dt;
          s.rakH = s.rakH.FindAll(p => p.st == "up" || p.t < RAK_FADE);
          foreach (var w in s.rakW) { double r0 = w.r; w.t += dt; w.r += K.run * dt; if (r0 < w.R) rakSweep(s, w, r0, Min(w.r, w.R), K); }
          s.rakW = s.rakW.FindAll(w => w.r < w.R + K.run * 0.2);
          if (s.t < s.rakTill) foreach (var e in s.enemies) {   // carried off by it
            if (!(e.rakT > 0)) continue;
            if (e.dead || e.lasso != null || e.hurl != null || e.under || e.net || e.bub != null) { e.rakT = 0; continue; }
            double v = e.rakF ? K.aim.v : 2 * K.push / K.slide * (e.rakT / K.slide);
            e.kbx = e.rakX * v; e.kby = e.rakY * v; e.rakT -= dt;
            if (e.rakT <= 0) { e.rakT = 0; if (e.rakO != 0 && !e.elite) e.dazeT = Max(Or(e.dazeT, 0), K.daze); continue; }
            if (e.rakO != 0 || h.fly != null || h.hp <= 0 || h.iframes > 0 || h.dashT > 0 || !(e.dmg > 0) || Hypot(h.x - e.x, h.y - e.y) >= e.r + h.r + 1) continue;
            e.rakT = 0; e.kbx = -e.rakX * 90; e.kby = -e.rakY * 90;
            if (hurtHero(s, e.dmg * K.bite, "cray", e.x, e.y) != false) { s.rakHits++; s.events.Add("rakhit"); }
          }
          var P = s.rakP;
          if (P == null || h.hp <= 0 || h.fly != null) return;
          P.t -= dt;
          if (P.t > 0) return;
          if (!T(P.n)) { s.rakP = null; s.events.Add("rakcrack"); return; }
          rakBlast(s, 1, P.i, h.x, h.y + CONFIG.bog.foot, K.mine); P.n--; P.i++; s.rakOwn++; P.t = T(P.n) ? K.each : 0.7;
        }
    }
}
