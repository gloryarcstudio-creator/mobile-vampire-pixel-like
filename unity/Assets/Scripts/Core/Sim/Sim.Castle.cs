// core.js: Каменная тура (C316): castleAct, castleJam, castleCrush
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
        // Каменная тура (ENEMIES.castle.rank): she hops a square at a time along a row or a column until the hero stands on her line, takes
        // aim (`rankset`), slides down it (`rankrun`) and sticks fast at the end (`rankjam`)
        static (double, double) castleAct(Game s, Foe e, double dt, double spd, double slow)
        {
          var def = ENEMIES[e.type]; var K = def.rank; var h = s.hero;
          e.kbx = e.kby = 0;   // no blow moves stone
          if (double.IsNaN(e.rankCd)) { e.rankCd = K.first; e.ckT = K.hop * (e.phase % 1); e.ckA = 0; e.ckV = 0; }
          if (e.rankCd > 0) e.rankCd -= dt;
          if (e.state == "rankjam")
          {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.rankCd = K.every; e.ckT = K.hop * 0.5; if (inSight(s, e)) s.events.Add("castleup"); }
            return (0, 0);
          }
          if (T(e.state))
          {
            double gone = (e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy, slip = Abs((e.x - e.lineX) * e.cdy - (e.y - e.lineY) * e.cdx);
            if (e.state == "rankset")
            {
              if (slip > 3 || Abs(gone) > 3) { e.state = null; e.rankCd = K.every; return (0, 0); }   // something has carried it off its square
              if ((e.stateT -= dt) <= 0) { e.state = "rankrun"; e.rankN = ++s.castleRuns; e.rankK = 0; e.rankBit = false; if (inSight(s, e)) s.events.Add("castlerun"); }
              return (0, 0);
            }
            if (!T(slow) || slip > 3 || gone >= e.lineL) { castleJam(s, e, K); return (0, 0); }
            castleCrush(s, e, K);
            if (e.state != "rankrun") return (0, 0);
            if (Floor(gone / 9) != Floor((gone - K.speed * dt) / 9)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 5 + (T(e.cdy) ? (T(Floor(gone / 9) % 2) ? 9 : -9) : 0), y = e.y + e.r * 0.7, r = 3.5, t = 0, life = 0.45 });   // dust ground up, behind her or to both sides
            double v = K.speed * slow * Min(1, 0.3 + (e.lineL - gone) / 26);   // it grinds to a stop
            return (e.cdx * v, e.cdy * v);
          }
          if (e.ckA > 0)   // in the air
          {
            if ((e.ckA -= dt) > 0) return (e.cdx * e.ckV, e.cdy * e.ckV);
            e.ckA = 0;
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.8, r = 3, t = 0, life = 0.3 });
            if (inSight(s, e)) s.events.Add("castlehop");
            return (0, 0);
          }
          double ahead = h.moving ? CONFIG.hero.speed * (Or(s.stats.speed, 1)) * K.lead : 0;
          double px = h.x + h.dirX * ahead - e.x, py = h.y + h.dirY * ahead - e.y, ax = Abs(px), ay = Abs(py), off = Min(ax, ay), far = Max(ax, ay);
          bool seen = Abs(h.x - e.x) < s.view.w / 2.0 - 4 && Abs(h.y - e.y) < s.view.h / 2.0 - 4;
          if (e.rankCd <= 0 && T(slow) && seen && off < K.lane && far < K.near && !(s.t - s.castleLast < K.gap))
          {
            bool hor = ax >= ay;
            e.cdx = hor ? (px < 0 ? -1 : 1) : 0; e.cdy = hor ? 0 : (py < 0 ? -1 : 1);
            e.state = "rankset"; e.stateT = K.tell; e.lineX = e.x; e.lineY = e.y; e.lineL = Min(K.far, Max(K.min, far + K.past));
            s.castleLast = s.t;
            s.events.Add("castleset");
            return (0, 0);
          }
          if ((e.ckT -= dt * spd / def.speed) <= 0)   // a hop: from afar along the longer way, near by onto his row or column, and once on it along it
          {
            bool hor = far > K.near || off < K.lane ? ax >= ay : ax < ay; double q = hor ? px : py;
            e.cdx = hor ? (q < 0 ? -1 : 1) : 0; e.cdy = hor ? 0 : (q < 0 ? -1 : 1);
            e.ckA = K.air; e.ckV = Min(K.cell, Abs(q)) / K.air; e.ckT = K.hop;
          }
          return (0, 0);
        }
        static void castleJam(Game s, Foe e, EnemyDefRank K)   // the end of the slide: a jolt, and it stands askew, stuck between the flagstones
        {
          e.state = "rankjam"; e.stateT = K.jam;
          s.castleBest = Max(s.castleBest, e.rankK);
          addFx(s, new Fx { type = "puff", x = e.x + e.cdx * 6, y = e.y + e.r * 0.8 + e.cdy * 6, r = 6, t = 0, life = 0.5 });
          if (inSight(s, e)) s.events.Add("castlejam");
        }
        // on the slide: every foe and lantern in the way, once a slide, crushed and thrown aside; a guardian or another tower stops it
        static void castleCrush(Game s, Foe e, EnemyDefRank K)
        {
          var h = s.hero; var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          Foe wall = null;
          forEnemiesNear(s, e.x, e.y, e.r + 12, o => {
            if (o == e || o.dead || o.under || o.rankN == e.rankN || (!o.prop && T(ENEMIES[o.type].thief))) return;
            double ox = o.x - e.x, oy = o.y - e.y, or = Or(o.r, 4);
            if (Hypot(ox, oy) >= e.r + or + 1) return;
            if (!o.prop && (o.boss || T(ENEMIES[o.type].rank))) { if (ox * e.cdx + oy * e.cdy > 0) wall = wall ?? o; return; }
            o.rankN = e.rankN;
            if (o.prop) { s.castleProps++; damageEnemy(s, o, 1, e.cdx, e.cdy, 0); return; }
            double side = ox * -e.cdy + oy * e.cdx >= 0 ? 1 : -1, nx = e.cdx * 0.5 - e.cdy * side, ny = e.cdy * 0.5 + e.cdx * side, nl = Hypot(nx, ny); var k0 = s.kills;
            damageEnemy(s, o, o.elite ? o.maxHp * K.elite : K.foe + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
            addFx(s, new Fx { type = "ballhit", x = o.x, y = o.y + 4, t = 0, life = 0.3 });
            s.castleTrod++;
            if (s.kills > k0) { s.castleKills++; e.rankK++; }
            if (inSight(s, e)) s.events.Add("castlecrush");
          });
          if (wall != null)   // stopped dead: it cracks, and so does the other one if it is a tower too
          {
            s.castleCracks++;
            addFx(s, new Fx { type = "castlecrack", x = (e.x + wall.x) / 2, y = (e.y + wall.y) / 2, t = 0, life = 0.6 });
            s.events.Add("castlecrack");
            if (T(ENEMIES[wall.type].rank))
            {
              damageEnemy(s, wall, wall.maxHp * K.crack, 0, 0, 0);
              if (!wall.dead && wall.state != "rankjam") { wall.ckA = 0; wall.cdx = -e.cdx; wall.cdy = -e.cdy; wall.rankK = 0; wall.lineL = 0; castleJam(s, wall, K); }
            }
            damageEnemy(s, e, e.maxHp * K.crack, 0, 0, 0);
            if (!e.dead) castleJam(s, e, K); else s.castleBest = Max(s.castleBest, e.rankK);
          }
          s.dmgSrc = src;
          if (!e.rankBit && h.iframes <= 0 && h.hp > 0 && Hypot(h.x - e.x, h.y - e.y) < e.r + h.r && hurtHero(s, e.dmg * K.bite, e.type, e.x, e.y) != false) { e.rankBit = true; s.castleHits++; s.events.Add("castlehit"); }
        }
    }
}
