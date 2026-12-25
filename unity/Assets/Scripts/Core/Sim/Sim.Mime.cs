// core.js: Передразница (C325): mimeAct, mimeLine, mimeTire, mimeCut, mimeShatter, mimeBurst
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
        // Передразница (ENEMIES.mime.mime): she walks up, curtsies (`mimebow`: the line between them turns after him till she is up again), dances
        // (`mime`: his reflection across the line through mx, my, square to mnx, mny, which points at his side of it) and then stands out
        // of breath (`mimetired`). mimeK: foes cut in this dance, each a crack
        static (double, double) mimeAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, double slow)
        {
          var def = ENEMIES[e.type]; var K = def.mime; var h = s.hero;
          if (double.IsNaN(e.mimeCd)) e.mimeCd = K.first;
          if (e.mimeCd > 0) e.mimeCd -= dt;
          if (!T(e.state)) {
            if (e.mimeCd <= 0 && T(slow) && d < K.near && d > 24 && h.hp > 0 && inSight(s, e) && !s.enemies.Any(o => o != e && !o.dead && (o.state == "mime" || o.state == "mimebow"))) {
              e.state = "mimebow"; e.stateT = K.bow; mimeLine(e, dx, dy, d); s.events.Add("mimebow");
              return (0, 0);
            }
            return (vx, vy);
          }
          e.kbx = e.kby = 0;   // no blow moves her in the dance
          e.stateT -= dt;
          if (e.state == "mimetired") { if (e.stateT <= 0) { e.state = null; e.mimeCd = K.every; } return (0, 0); }
          if (e.state == "mimebow") {
            if (d > K.far) { e.state = null; e.mimeCd = 2; return (0, 0); }   // he is gone: no partner
            mimeLine(e, dx, dy, d);
            if (e.stateT <= 0) { e.state = "mime"; e.stateT = K.dur; e.mimeK = 0; e.shardT = K.shard.first; e.mimeV = 0; e.beatT = 0; e.beatN = 0; s.mimeDances++; s.events.Add("mimestart"); }
            return (0, 0);
          }
          double off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny;   // how far he is from the line
          if (off > K.lead) { e.mx += e.mnx * (off - K.lead); e.my += e.mny * (off - K.lead); off = K.lead; }
          if (off < (e.r + h.r) * 0.5 && h.hp > 0) {   // face to face
            if (h.fly != null || (s.shaft != null && T(s.shaft.ride))) { mimeTire(s, e, K); return (0, 0); }   // over her head (or under her feet)
            if (h.iframes > 0) s.mimeDashed++;
            else { s.mimeBumps++; hurtHero(s, e.dmg * K.bump, e.type, e.x, e.y); }
            mimeShatter(s, e, K, "mimebump");
            return (0, 0);
          }
          if (e.stateT <= 0) { s.mimeOver++; mimeTire(s, e, K); return (0, 0); }
          if (T(slow)) {
            double tx = h.x - 2 * off * e.mnx - e.x, ty = h.y - 2 * off * e.mny - e.y, l = Hypot(tx, ty), m = Min(l, K.pace * dt);
            if (m > 0.001) { e.x += tx / l * m; e.y += ty / l * m; e.cdx = tx / l; e.cdy = ty / l; }
            e.mimeV = m / dt;
            if (e.mimeV >= K.min) {
              if ((e.beatT -= dt) <= 0) { e.beatT = K.beat; s.events.Add("mimewaltz" + JsNum.ToString(e.beatN % 3)); e.beatN++; }   // one, two, three
              mimeCut(s, e, K);
            }
            if (e.dead || e.state != "mime") return (0, 0);
          } else e.mimeV = 0;
          if ((e.shardT -= dt) <= 0) {   // a splinter straight across the line
            var S = K.shard; double ax = h.x - e.x, ay = h.y - e.y, al = Or(Hypot(ax, ay), 1);
            e.shardT = S.every; s.mimeShards++;
            s.hazards.Add(new Hazard { x = e.x + ax / al * 6, y = e.y + ay / al * 6, vx = ax / al * S.speed, vy = ay / al * S.speed, r = S.r, dmg = e.shotDmg, t = 0, life = S.life, dead = false, glass = true, by = e.type });
            s.events.Add("mimeshard");
          }
          return (0, 0);
        }
        static void mimeLine(Foe e, double dx, double dy, double d) { double g = Max(d / 2, ENEMIES[e.type].mime.gap); e.mnx = dx / d; e.mny = dy / d; e.mx = e.x + dx - e.mnx * g; e.my = e.y + dy - e.mny * g; }   // midway between them, but never at his very feet
        static void mimeTire(Game s, Foe e, EnemyDefMime K) { e.state = "mimetired"; e.stateT = K.tired; if (inSight(s, e)) s.events.Add("mimetired"); }
        static void mimeCut(Game s, Foe e, EnemyDefMime K)   // whoever is in her way
        {
          var src = s.dmgSrc; var near = new List<Foe>();
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, e.x, e.y, e.r + 14, o => { if (o != e && !o.boss && smanPrey(o) && !T(ENEMIES[o.type].thief) && !(s.t - o.mimeAt < K.again) && Hypot(o.x - e.x, o.y - e.y) < e.r + o.r + 2) near.Add(o); });
          foreach (var o in near) {
            if (o.dead) continue;
            double ox = o.x - e.x, oy = o.y - e.y, sd = ox * -e.cdy + oy * e.cdx >= 0 ? 1 : -1, nx = e.cdx * 0.4 - e.cdy * sd, ny = e.cdy * 0.4 + e.cdx * sd, nl = Hypot(nx, ny); var k0 = s.kills;
            o.mimeAt = s.t; e.mimeK++; s.mimeCuts++;
            damageEnemy(s, o, o.elite ? o.maxHp * K.elite : K.foe + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
            if (s.kills > k0) s.mimeKills++;
            addFx(s, new Fx { type = "mimecut", x = o.x, y = o.y, a = Atan2(e.cdy, e.cdx), n = e.mimeK, t = 0, life = 0.3 });
            if (inSight(s, o)) s.events.Add("mimecut");
          }
          s.dmgSrc = src;
          if (near.Count > 0 && e.mimeK >= K.need) { s.mimeBroke++; mimeShatter(s, e, K, "mimebreak"); }
        }
        static void mimeShatter(Game s, Foe e, EnemyDefMime K, string ev)   // on the crowd, or on him
        {
          s.events.Add(ev);
          if (e.elite && e.hp > e.maxHp * K.whole) {   // an elite stands it: a third of her health gone, out of breath
            mimeBurst(s, e); e.hp -= e.maxHp * K.whole; e.flash = 0.12; mimeTire(s, e, K);
            return;
          }
          if (ev == "mimebreak") for (int i = 0; i < K.gems; i++) { double a = i / K.gems * PI * 2 + e.phase; dropGem(s, e.x + Cos(a) * 12, e.y + Sin(a) * 9, 2); }
          e.hp = 0; killEnemy(s, e);
        }
        static void mimeBurst(Game s, Foe e)   // splinters all round
        {
          var K = ENEMIES[e.type].mime; var src = s.dmgSrc; var near = new List<Foe>();
          s.dmgSrc = null; s.mimeBursts++;
          forEnemiesNear(s, e.x, e.y, K.boomR + 12, o => { if (o != e && smanPrey(o) && !T(ENEMIES[o.type].thief) && Hypot(o.x - e.x, o.y - e.y) < K.boomR + o.r * 0.5) near.Add(o); });
          foreach (var o in near) {
            if (o.dead) continue;
            double ox = o.x - e.x, oy = o.y - e.y, ol = Or(Hypot(ox, oy), 1);
            s.mimeStruck++; damageEnemy(s, o, K.boom * enemyHpMul(s) * (o.boss ? 0.3 : o.elite ? 0.6 : 1), ox / ol, oy / ol, o.boss ? 0 : K.boomKb);
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "mimeburst", x = e.x, y = e.y, r = K.boomR, n = near.Count, t = 0, life = 0.7 });
          s.events.Add("mimeburst");
        }
    }
}
