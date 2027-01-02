// core.js: Коза-дереза (C347): goatSystem, goatParry, goatButt, goatFly, goatShot, goatStamp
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
        // Коза-дереза: s.goat (see State.cs). The foe she has tossed is held in `e.lasso` like one in a noose, so nothing else touches it: ph 'butt'
        static bool goatLight(Foe o) => !o.elite && !o.boss && edible(o) && o.hurl == null && o.lasso == null && !(o.trapT > 0) && lassoKind(ENEMIES[o.type]);   // a boar on the charge too
        static bool goatFair(Foe e) => swordFair(e) && !e.prop && !T(e.illusion) && e.state != "hide" && e.state != "sky";
        static readonly double[] GOAT_LEAN = { 0, 0.16, -0.16, 0.32, -0.32 };
        static void goatSystem(Game s, double dt) {
          var K = CONFIG.hero.goat; var h = s.hero; var G = s.goat ??= new GoatRun { run = 0, ux = 0, uy = 0, x = h.x, y = h.y, rest = 0, idle = 0, at = -9, safe = -9, row = 0, hoof = 0 }; double d = Hypot(h.x - G.x, h.y - G.y);
          G.x = h.x; G.y = h.y;
          if (G.rest > 0) G.rest -= dt;
          if (h.hurt > 0 || s.t - G.at > K.lull) G.row = 0;
          if (G.hoof > 0 && (G.hoof -= dt) <= 0) { G.hoof = 0; goatStamp(s); }
          if (clackBusy(s)) { G.run = G.ux = G.uy = 0; return; }
          if (!h.moving && !(h.dashT > 0)) { if ((G.idle += dt) > K.keep) G.run = G.ux = G.uy = 0; return; }
          G.idle = 0;
          double l = Hypot(G.ux, G.uy), hl = Or(Hypot(h.dirX, h.dirY), 1), hx = h.dirX / hl, hy = h.dirY / hl;
          if (l > 0.3 && (hx * G.ux + hy * G.uy) / l < K.turn) { G.run *= 1 - K.lose; G.ux = hx; G.uy = hy; return; }   // a sharp turn
          double was = G.run, u = Min(1, dt / K.ease);
          G.run = Min(K.most, was + d); G.ux += (hx - G.ux) * u; G.uy += (hy - G.uy) * u;
          if (was < K.least && G.run >= K.least) s.events.Add("goatset");
          if (was < K.most && G.run >= K.most) s.events.Add("goatfull");
          if (G.run >= K.least && !(G.rest > 0)) { goatParry(s, G); goatButt(s, G); }
        }
        static void goatParry(Game s, GoatRun G) {   // her horns are down: shots from before her break on them
          var K = CONFIG.hero.goat; var h = s.hero; double l = Or(Hypot(G.ux, G.uy), 1), wx = G.ux / l, wy = G.uy / l;
          foreach (var z in s.hazards) if (flyingShot(z)) { double x = z.x - h.x, y = z.y - h.y, d = Hypot(x, y); if (d < h.r + z.r + K.parry && x * wx + y * wy > 0.2 * d) { goatShot(s, z, wx, wy); s.goatParry++; } }
        }
        static double goatEdge(double p, double v, double w) => Abs(v) < 0.01 ? 1e9 : (w - p * (v < 0 ? -1 : 1)) / Abs(v);
        static void goatButt(Game s, GoatRun G) {
          var K = CONFIG.hero.goat; var h = s.hero; double l = Or(Hypot(G.ux, G.uy), 1), wx = G.ux / l, wy = G.uy / l, bd = K.reach; Foe o = null;
          forEnemiesNear(s, h.x, h.y, h.r + K.reach + 24, e => {
            if (!goatFair(e)) return;
            double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y), gap = d - e.r - h.r;
            if (gap < bd && x * wx + y * wy > K.cone * d) { bd = gap; o = e; }
          });
          if (o == null) return;
          double k = (G.run - K.least) / (K.most - K.least), dmg = (K.dmg[0] + (K.dmg[1] - K.dmg[0]) * k) * (1 + K.grow * s.t / 60), k0 = s.kills, ux = wx, uy = wy; bool fly = goatLight(o); var src = s.dmgSrc;
          if (fly) {   // tossed: a little aside of her way if more of them stand there
            double D = 0, best = -1;
            foreach (double a in GOAT_LEAN) {
              double vx = wx * Cos(a) - wy * Sin(a), vy = wx * Sin(a) + wy * Cos(a);
              double far = Max(40, Min(K.fly[0] + (K.fly[1] - K.fly[0]) * k, Min(goatEdge(o.x - h.x, vx, s.view.w / 2 - K.edge), goatEdge(o.y - h.y, vy, s.view.h / 2 - K.edge)))), n = 0;   // …and in sight
              foreach (var m in s.enemies) if (m != o && goatFair(m)) { double x = m.x - o.x, y = m.y - o.y, f = x * vx + y * vy; if (f > 0 && f < far && Abs(x * vy - y * vx) < o.r + m.r + K.pad) n++; }
              if (n > best) { best = n; ux = vx; uy = vy; D = far; }
            }
            o.lasso = new Lasso { ph = "butt", t = 0, air = D / K.v, x0 = o.x, y0 = o.y, x1 = o.x + ux * D, y1 = o.y + uy * D, ux = ux, uy = uy, dmg = dmg, hit = new List<double>(), seed = s.goatN % 64 };
            o.under = true; o.kbx = o.kby = 0; o.slowT = 0; o.state = null;
          } else {   // too heavy: it staggers, those behind it are shoved
            var L = new List<Foe>();
            forEnemiesNear(s, o.x, o.y, K.near + 20, m => { double x = m.x - o.x, y = m.y - o.y; if (m != o && goatFair(m) && Hypot(x, y) < o.r + K.near + m.r && x * wx + y * wy > 0) L.Add(m); });
            s.dmgSrc = null;
            foreach (var m in L) { double x = m.x - o.x, y = m.y - o.y, d = Or(Hypot(x, y), 1); if (!m.boss) m.luchT = Max(Or(m.luchT, 0), K.daze * (m.elite ? 0.5 : 1)); damageEnemy(s, m, dmg * K.share, x / d, y / d, K.side); }
            if (!o.boss) o.luchT = Max(Or(o.luchT, 0), K.daze * (o.elite ? 0.5 : 1));
            o.slowT = Max(Or(o.slowT, 0), K.stagger); o.slowBy = "goat";
            damageEnemy(s, o, dmg * K.big, wx, wy, K.kb);
            s.dmgSrc = src; s.goatBig++; s.goatBowl += L.Count; s.goatKills += s.kills - k0;
          }
          double safe = K.guard[0] + (K.guard[1] - K.guard[0]) * k;
          G.run = 0; G.rest = K.rest; G.at = s.t; G.safe = s.t + safe; G.row++; s.goatN++; if (k >= 1) s.goatFull++;
          addFx(s, new Fx { type = "goatbutt", x = o.x - ux * o.r * 0.6, y = o.y - uy * o.r * 0.6, nx = ux, ny = uy, k = k, n = fly ? 0 : 1, t = 0, life = 0.36 });
          s.events.Add(fly ? k >= 1 ? "goatbutt1" : "goatbutt0" : "goatbig");
          if (G.row >= K.row) { G.row = 0; G.hoof = K.stomp.wait; G.safe = Max(G.safe, s.t + K.stomp.wait + 0.1); s.events.Add("goattop"); }
          h.iframes = Max(h.iframes, G.safe - s.t);
        }
        static void goatFly(Game s, Foe o, Lasso L) {
          var K = CONFIG.hero.goat; double k = Min(1, L.t / L.air), k0 = s.kills; var src = s.dmgSrc;
          o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
          s.dmgSrc = null;
          forEnemiesNear(s, o.x, o.y, o.r + K.pad + 24, m => {
            if (m == o || !goatFair(m) || L.hit.Contains(m.id)) return;
            double x = m.x - o.x, y = m.y - o.y;
            if (Hypot(x, y) >= o.r + m.r + K.pad) return;
            double side = y * L.ux - x * L.uy >= 0 ? 1 : -1;
            L.hit.Add(m.id); s.goatBowl++;
            if (!m.boss) m.luchT = Max(Or(m.luchT, 0), K.daze * (m.elite ? 0.5 : 1));
            damageEnemy(s, m, L.dmg * K.share, L.ux * 0.5 - L.uy * side * 0.85, L.uy * 0.5 + L.ux * side * 0.85, K.side);
            addFx(s, new Fx { type = "goatbowl", x = m.x - x * 0.4, y = m.y - y * 0.4, nx = -L.uy * side, ny = L.ux * side, k = L.hit.Count % 5, t = 0, life = 0.32 });
            s.events.Add("goatbowl" + Math.Min(4, L.hit.Count - 1));
          });
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - o.x, z.y - o.y) < o.r + z.r + K.pad) goatShot(s, z, L.ux, L.uy);
          if (k >= 1) {
            o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), K.daze); s.goatBest = Max(s.goatBest, L.hit.Count);
            damageEnemy(s, o, L.dmg, L.ux, L.uy, 30);
            addFx(s, new Fx { type = "goatland", x = L.x1, y = L.y1, r = o.r, t = 0, life = 0.4 });
            s.events.Add("goatland");
          }
          s.dmgSrc = src; s.goatKills += s.kills - k0;
        }
        static void goatShot(Game s, Hazard z, double tx, double ty) { z.dead = true; s.goatShots++; addFx(s, new Fx { type = "goatshot", x = z.x, y = z.y, tx = tx, ty = ty, t = 0, life = 0.4 }); s.events.Add("blowoff"); }
        static void goatStamp(Game s) {
          var K = CONFIG.hero.goat; var P = K.stomp; var h = s.hero; double R = P.r * s.stats.area, dmg = P.dmg * (1 + K.grow * s.t / 60), k0 = s.kills; var L = new List<Foe>(); var src = s.dmgSrc;
          forEnemiesNear(s, h.x, h.y, R + 20, e => { if (goatFair(e) && Hypot(e.x - h.x, e.y - h.y) < R + e.r) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            if (!e.boss) e.luchT = Max(Or(e.luchT, 0), P.daze * (e.elite ? 0.5 : 1));
            damageEnemy(s, e, dmg, x / d, y / d, P.kb);
          }
          s.dmgSrc = src;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < R + z.r) goatShot(s, z, z.x - h.x, z.y - h.y);
          s.goatTop++; s.goatTopHits += L.Count; s.goatKills += s.kills - k0;
          addFx(s, new Fx { type = "goatstamp", x = h.x, y = h.y, r = R, t = 0, life = 0.6 });
          s.events.Add("goatstamp");
        }
    }
}
