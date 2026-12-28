// core.js: Китоврас (C365): paveSystem, paveRoad, paveBlow, paveWave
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
        // Китоврас: s.pave (see State.cs). A foe has e.pavN: the last road that moved it aside, e.pavW: whose wave struck it
        static void paveSystem(Game s, double dt) {
          var K = CONFIG.hero.pave; var h = s.hero; var P = s.pave ??= new PaveWay { x = h.x, y = h.y, ux = 0, uy = 0, run = 0, idle = 0, from = -99, safe = -99, road = null }; double d = Hypot(h.x - P.x, h.y - P.y);
          P.x = h.x; P.y = h.y;
          if (s.pavN > 0 && s.t - P.from >= K.every && s.t - dt - P.from < K.every) s.events.Add("pavset");
          if (P.road != null) paveRoad(s, P, dt);
          if (clackBusy(s)) { P.run = P.ux = P.uy = 0; return; }
          if (!h.moving && !(h.dashT > 0)) { if ((P.idle += dt) > K.keep) P.run = P.ux = P.uy = 0; return; }
          P.idle = 0;
          double l = Hypot(P.ux, P.uy), hl = Or(Hypot(h.dirX, h.dirY), 1), hx = h.dirX / hl, hy = h.dirY / hl, u = Min(1, dt / K.ease);
          if (l > 0.3 && (hx * P.ux + hy * P.uy) / l < K.turn) { P.run = 0; P.ux = hx; P.uy = hy; return; }   // no crooked ways
          P.run = Min(K.least, P.run + Min(d, 12)); P.ux += (hx - P.ux) * u; P.uy += (hy - P.uy) * u;
          if (P.road != null || P.run < K.least || s.t - P.from < K.every || h.dashT > 0) return;
          double n = 0;
          forEnemiesNear(s, h.x, h.y, K.near + 20, e => { if (goatFair(e) && Hypot(e.x - h.x, e.y - h.y) < K.near + e.r) n += e.elite || e.boss ? K.need : 1; });
          if (n < K.need) return;
          P.from = s.t; s.pavN++;
          P.road = new PaveRoad { n = s.pavN, ph = "run", t = 0, x = h.x, y = h.y, ux = hx, uy = hy, laid = 0, at = 0, step = 0, hit = 0 };
          s.events.Add("pavroad" + s.pavN % 3);
        }
        static void paveShot(Game s, Hazard z, double tx, double ty) { z.dead = true; s.pavShots++; addFx(s, new Fx { type = "pavshot", x = z.x, y = z.y, tx = tx, ty = ty, t = 0, life = 0.45 }); s.events.Add("blowoff"); }
        static void paveRoad(Game s, PaveWay P, double dt) {
          var K = CONFIG.hero.pave; var h = s.hero; var R = P.road; R.t += dt;
          if (R.ph == "fade") { if (R.t > 0.6) P.road = null; return; }
          if (R.ph == "blow") { paveWave(s, R); if (R.t > (K.len + K.tail) / K.wave + 0.5) P.road = null; return; }
          double x = h.x - R.x, y = h.y - R.y, at = x * R.ux + y * R.uy, off = Abs(y * R.ux - x * R.uy);
          R.laid = Min(K.len, R.t * K.v);
          if (clackBusy(s) || off > K.w + K.off || at < R.at - K.back || R.t > K.t) { R.ph = "fade"; R.t = 0; s.events.Add("pavlost"); return; }
          R.at = Max(R.at, at);
          if (R.at >= K.len - K.end) { paveBlow(s, P, R); return; }
          double st = Floor(R.at / 17); if (st > R.step) { R.step = st; s.events.Add("pavstep" + st % 2); }
          double mx = R.x + R.ux * K.len / 2, my = R.y + R.uy * K.len / 2;
          forEnemiesNear(s, mx, my, K.len / 2 + K.side + 24, e => {   // before him the way is clear, behind him they come out on the road
            if (!goatFair(e)) return;
            double ex = e.x - R.x, ey = e.y - R.y, f = ex * R.ux + ey * R.uy, v = ey * R.ux - ex * R.uy, need = K.w + e.r - Abs(v);
            if (f < R.at - 12 && f > -K.tail && Abs(v) < K.side && !e.boss) { double w = Min(Abs(v), K.draw * (e.elite ? 0.5 : 1) * dt) * (v > 0 ? -1 : 1), q = Abs(v) < K.w && f < R.at - 22 ? K.haste * (e.elite ? 0.5 : 1) * dt : 0; e.x += R.ux * q - R.uy * w; e.y += R.uy * q + R.ux * w; return; }
            if (need <= 0 || f < R.at - 4 || f > R.laid + e.r) return;
            if (e.boss) { e.slowT = Max(Or(e.slowT, 0), K.wade); e.slowBy = "pave"; return; }
            double g = Min(need, K.part * (e.elite ? 0.5 : 1) * dt) * (v > 0 || (v == 0 && e.id % 2 != 0) ? 1 : -1);
            e.x -= R.uy * g; e.y += R.ux * g;
            if (e.pavN != R.n) { e.pavN = R.n; s.pavParted++; }
          });
          foreach (var z in s.hazards) if (flyingShot(z)) { double zx = z.x - R.x, zy = z.y - R.y, f = zx * R.ux + zy * R.uy; if (f > R.at - 4 && f < R.laid && Abs(zy * R.ux - zx * R.uy) < K.w + z.r) paveShot(s, z, R.ux, R.uy); }
        }
        static void paveBlow(Game s, PaveWay P, PaveRoad R) {   // the end of the road
          var K = CONFIG.hero.pave; var h = s.hero;
          R.ph = "blow"; R.t = 0; R.at = K.len; R.laid = K.len; s.pavEnds++;
          P.safe = s.t + K.guard; h.iframes = Max(h.iframes, K.guard);
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < K.ring * s.stats.area + z.r) paveShot(s, z, z.x - h.x, z.y - h.y);
          addFx(s, new Fx { type = "pavhoof", x = h.x, y = h.y, r = K.ring * s.stats.area, nx = R.ux, ny = R.uy, t = 0, life = 0.6 });
          s.events.Add("pavhoof");
        }
        static void paveWave(Game s, PaveRoad R) {   // …and it runs back along it
          var K = CONFIG.hero.pave; double b = Min(K.len + K.tail, R.t * K.wave), A = s.stats.area, ex = R.x + R.ux * K.len, ey = R.y + R.uy * K.len, k0 = s.kills; var L = new List<(Foe e, double g, double v)>(); var src = s.dmgSrc;
          forEnemiesNear(s, ex - R.ux * b / 2, ey - R.uy * b / 2, b / 2 + Max(K.side, K.ring) * A + 24, e => {
            if (e.pavW == R.n || !goatFair(e)) return;
            double x = e.x - ex, y = e.y - ey, g = -(x * R.ux + y * R.uy), v = y * R.ux - x * R.uy;
            if (g > 0 && g < b + e.r ? Abs(v) < K.side * A + e.r : Hypot(x, y) < K.ring * A + e.r && g < b + e.r) L.Add((e, g, v));
          });
          s.dmgSrc = null;
          foreach (var (e, g, v) in L) {
            bool on = g > 0 && Abs(v) < K.w + e.r * 0.5; double side = v < 0 ? -1 : 1, q = on ? 0.35 : 0.8, p = g < 0 ? 0.6 : -Sqrt(1 - q * q);
            e.pavW = R.n; R.hit++; s.pavHits++; if (on) s.pavFollow++;
            if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
            damageEnemy(s, e, K.dmg * (on ? K.follow : 1) * (1 + K.grow * s.t / 60), R.ux * p - R.uy * side * q, R.uy * p + R.ux * side * q, K.kb);
          }
          s.dmgSrc = src; s.pavKills += s.kills - k0; s.pavBest = Max(s.pavBest, R.hit);
        }
    }
}
