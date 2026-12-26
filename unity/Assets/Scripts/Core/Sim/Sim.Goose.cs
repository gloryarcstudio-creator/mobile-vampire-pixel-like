// core.js: Гуси (C307): gaggleSpawn, gaggleSystem, gooseScare, gooseBowl, gooseAct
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
        // ---------- Гуси (ENEMIES.goose.gaggle) ----------
        // `s.gaggles`: each { id, st, t, nerve, itch, ux, uy, no, hits, n }: `st` 'file' (in single file at the hero), 'chase', 'puff'
        // (getting their breath back), 'flee' (along (ux, uy), flight number `no`, `hits` knocked aside in it) or 'rest'; `nerve`: s the hero has
        // been walking at them, `itch`: away from them. A goose carries its gaggle's id in `gan`; the first of them alive leads. Those
        // with their wits about them have `state` = `st` (null in file); `gpx`, `gpy`: whom each follows, or where it runs
        internal static void gaggleSpawn(Game s, string type)
        {
          var K = ENEMIES[type].gaggle; var h = s.hero; var L = spawnEnemy(s, type); double id = ++s.gaggleN;
          double ux = L.x - h.x, uy = L.y - h.y;
          double l = Or(Hypot(ux, uy), 1);
          ux /= l; uy /= l;
          L.hp *= K.lead; L.maxHp = L.hp; L.r += 1; L.xp *= 2; L.spr = "gander"; L.gan = id;
          for (int i = 1; i < K.n; i++) spawnEnemy(s, type, L.x + ux * K.step * i, L.y + uy * K.step * i).gan = id;
          s.gaggles.Add(new Gaggle { id = id, st = "file", t = 0, nerve = 0, itch = 0, ux = 0, uy = 1, no = 0, hits = 0, n = K.n });
          s.gooseLots++;
        }
        static void gaggleSystem(Game s, double dt, double farX, double farY)
        {
          var K = ENEMIES["goose"].gaggle; var h = s.hero; bool walk = h.moving && h.hp > 0 && !s.over && h.fly == null;
          foreach (var G in s.gaggles) {
            var all = s.enemies.FindAll(o => o.gan == G.id && !o.dead); var own = all.FindAll(plagueFit);
            G.n = all.Count;
            foreach (var o in all) if (!own.Contains(o)) o.state = null;
            if (own.Count == 0) continue;
            var L = own[0];
            if (G.st != "flee" && (Abs(h.x - L.x) > farX || Abs(h.y - L.y) > farY)) {   // left far behind: round to the front, the whole file
              double x = h.x + (h.x - L.x) * 0.9, y = h.y + (h.y - L.y) * 0.9, lx = L.x, ly = L.y;
              foreach (var o in own) { o.x = x - (o.x - lx); o.y = y - (o.y - ly); }
            }
            bool press = false;   // is he walking straight at one of them?
            if (walk) foreach (var o in own) {
              double x = o.x - h.x, y = o.y - h.y, d = Or(Hypot(x, y), 1);
              if (d < K.near && (x * h.dirX + y * h.dirY) / d >= K.at) { press = true; break; }
            }
            G.nerve = press ? G.nerve + dt : Max(0, G.nerve - dt * 2);
            if (G.st == "flee") {
              gooseBowl(s, G, own, K);
              if ((G.t -= dt) <= 0) { G.st = "rest"; G.t = K.rest; s.events.Add("gooserest"); }
            } else if (G.st == "rest") {
              if ((G.t -= dt) <= 0) { G.st = "file"; G.nerve = 0; G.itch = 0; }
            } else if (press && (G.nerve >= K.dare || h.dashT > 0)) gooseScare(s, G, own, K);
            else if (G.st == "file") {
              double x = h.x - L.x, y = h.y - L.y, d = Or(Hypot(x, y), 1);
              G.itch = walk && d < K.see && (x * h.dirX + y * h.dirY) / d >= K.away ? G.itch + dt : Max(0, G.itch - dt);
              if (G.itch >= K.itch) { G.st = "chase"; G.t = K.@long; G.itch = 0; s.gooseChases++; s.events.Add("goosehiss"); }
            } else if ((G.t -= dt) <= 0) {
              if (G.st == "chase") { G.st = "puff"; G.t = K.puff; } else { G.st = "file"; G.itch = 0; }
            }
            for (int i = 0; i < own.Count; i++) {
              var o = own[i];
              o.state = G.st == "file" ? null : G.st;
              double m = i - (own.Count - 1) / 2.0;
              if (G.st == "flee") {
                double c = Cos(m * K.fan), q = Sin(m * K.fan);
                o.gpx = G.ux * c - G.uy * q; o.gpy = G.uy * c + G.ux * q;
              } else if (G.st == "chase") {   // shoulder to shoulder, closing in as they get to him
                double x = h.x - L.x, y = h.y - L.y, d = Or(Hypot(x, y), 1), w = m * K.wide * Min(1, d / 40);
                o.gpx = h.x - y / d * w; o.gpy = h.y + x / d * w;
              } else if (i != 0) { o.gpx = own[i - 1].x; o.gpy = own[i - 1].y; }
              o.ganI = i;
            }
          }
          s.gaggles.RemoveAll(G => !T(G.n));
        }
        // they lose their nerve: off the way he was going, and rather away from him
        static void gooseScare(Game s, Gaggle G, List<Foe> own, EnemyDefGaggle K)
        {
          var h = s.hero;
          double x = 0, y = 0;
          foreach (var o in own) { x += o.x; y += o.y; }
          x = x / own.Count - h.x; y = y / own.Count - h.y;
          double d = Or(Hypot(x, y), 1), ux = h.dirX * 0.75 + x / d * 0.25, uy = h.dirY * 0.75 + y / d * 0.25, l = Or(Hypot(ux, uy), 1);
          G.ux = ux / l; G.uy = uy / l; G.st = "flee"; G.t = K.run; G.no = ++s.gooseScares; G.hits = 0; G.nerve = 0;
          foreach (var o in own) addFx(s, new Fx { type = "gfeather", x = o.x, y = o.y, t = 0, life = 1.4, seed = o.id, n = 6 });
          s.events.Add("goosescare");
        }
        // whoever stands in their way is knocked aside, once a flight
        static void gooseBowl(Game s, Gaggle G, List<Foe> own, EnemyDefGaggle K)
        {
          var src = s.dmgSrc;
          s.dmgSrc = null;
          foreach (var o in own) forEnemiesNear(s, o.x, o.y, o.r + K.hit, q => {
            if (q.dead || T(q.gan) || q.boss || q.prop || q.sleep || T(q.illusion) || q.blink != null || q.riseT > 0 || q.gooseNo == G.no) return true;
            double sg = (q.x - o.x) * -G.uy + (q.y - o.y) * G.ux < 0 ? -1 : 1, kx = G.ux * 0.45 - G.uy * sg * 0.9, ky = G.uy * 0.45 + G.ux * sg * 0.9;
            q.gooseNo = G.no; s.gooseHits++; G.hits++; s.gooseBest = Max(s.gooseBest, G.hits);
            damageEnemy(s, q, q.maxHp * (q.elite ? K.elite : K.cut), kx, ky, q.elite ? 0 : K.kb);
            if (q.dead) s.gooseKills++; else if (!q.elite) q.dazeT = Max(Or(q.dazeT, 0), K.daze);
            addFx(s, new Fx { type = "gfeather", x = (q.x + o.x) / 2, y = (q.y + o.y) / 2, t = 0, life = 0.9, seed = q.id, n = 2 });
            s.events.Add("goosehit");
            return true;
          });
          s.dmgSrc = src;
        }
        static (double, double) gooseAct(Game s, Foe e, double dx, double dy, double d, double spd, double slow)
        {
          var K = ENEMIES[e.type].gaggle;
          if (e.state == "rest") return (0, 0);
          if (e.state == "flee") { e.cdx = e.gpx; e.cdy = e.gpy; return (e.gpx * K.flee * slow, e.gpy * K.flee * slow); }
          if (e.state == "chase") {
            double x = e.gpx - e.x, y = e.gpy - e.y, l = Or(Hypot(x, y), 1);
            e.cdx = x / l; e.cdy = y / l;
            return (e.cdx * K.rush * slow, e.cdy * K.rush * slow);
          }
          double v = e.state == "puff" ? spd * K.slow : spd;
          if (!T(e.ganI)) {   // the first in the file, waddling from side to side
            double a = Sin(s.t * 1.3 + e.phase) * K.sway, c = Cos(a), q = Sin(a);
            e.cdx = (dx * c - dy * q) / d; e.cdy = (dy * c + dx * q) / d;
            return (e.cdx * v, e.cdy * v);
          }
          double X = e.gpx - e.x, Y = e.gpy - e.y, D = Or(Hypot(X, Y), 1), w = Max(0, Min(v * K.haul, (D - K.step) * 8));
          e.cdx = X / D; e.cdy = Y / D;
          return (e.cdx * w, e.cdy * w);
        }
    }
}
