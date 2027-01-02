// core.js: Кот учёный (C356): bayunSystem, bynSong, bynWave, bynTale, bynChain, bynRing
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
        // Кот учёный: s.bayun (see State.cs). A foe has e.bynW: the last song that struck it, e.bynAt: when the chain did
        static void bayunSystem(Game s, double dt) {
          var K = CONFIG.hero.bayun; var h = s.hero; var B = s.bayun ??= new BayunCat { x = h.x, sung = 0, told = 0, songAt = -99, taleAt = -99, act = null, at = -99, rest = 0, due = 0, safe = -99, wave = null, ring = null }; double dx = h.x - B.x;
          B.x = h.x;
          if (B.rest > 0) B.rest -= dt;
          if (B.wave != null) bynWave(s, B, dt);
          if (B.ring != null) bynRing(s, B, dt);
          if (B.due > 0 && (B.due -= dt) <= 0) { B.due = 0; bynChain(s, B); }
          if (clackBusy(s)) return;
          if (dx > 0 && dx < 12) { double was = B.sung; B.sung = Min(1, was + dx / K.way); if (was < 1 && B.sung >= 1) s.events.Add("bynfull0"); }
          if (dx < 0 && dx > -12) { double was = B.told; B.told = Min(1, was - dx / K.way); if (was < 1 && B.told >= 1) s.events.Add("bynfull1"); }
          if (B.rest > 0) return;
          if (h.facing > 0 ? B.sung >= 1 && bynSong(s, B) : B.told >= 1 && bynTale(s, B)) {
            B.rest = K.rest; B.at = s.t;
            if (s.t - B.songAt < K.chain.keep && s.t - B.taleAt < K.chain.keep) { B.songAt = B.taleAt = -99; B.due = K.chain.wait; }
          }
        }
        static void bynShot(Game s, Hazard z, double n, double tx, double ty) { z.dead = true; s.bynShots++; addFx(s, new Fx { type = "bynshot", x = z.x, y = z.y, n = n, tx = tx, ty = ty, t = 0, life = 0.55 }); s.events.Add("blowoff"); }
        static void bynHit(Game s, Foe e, double dmg, double x, double y, double kb, double daze) { if (!e.boss) e.luchT = Max(Or(e.luchT, 0), daze * (e.elite ? 0.5 : 1)); damageEnemy(s, e, dmg * (1 + CONFIG.hero.bayun.grow * s.t / 60), x, y, kb); }
        static bool bynSong(Game s, BayunCat B) {
          var h = s.hero; var P = CONFIG.hero.bayun.song; double l = Or(Hypot(h.dirX, h.dirY), 1), ux = h.dirX / l, uy = h.dirY / l, R = P.r * s.stats.area; bool any = false;
          forEnemiesNear(s, h.x, h.y, R + 20, e => { if (any || !goatFair(e)) return; double x = e.x - h.x, y = e.y - h.y, d = Hypot(x, y); if (d - e.r < R * 0.85 && x * ux + y * uy > P.cone * d) any = true; });
          if (!any) return false;
          B.wave = new BynWave { n = ++s.bynSongs, x = h.x, y = h.y, ux = ux, uy = uy, t = 0, R = R }; B.sung = 0; B.songAt = s.t; B.act = "song";
          addFx(s, new Fx { type = "bynsong", x = h.x, y = h.y, nx = ux, ny = uy, r = R, n = s.bynSongs % 3, t = 0, life = R / P.v + 0.3 });
          s.events.Add("bynsong" + s.bynSongs % 3);
          return true;
        }
        static void bynWave(Game s, BayunCat B, double dt) {   // the song runs ahead
          var P = CONFIG.hero.bayun.song; var W = B.wave; double r = Min(W.R, (W.t += dt) * P.v), k0 = s.kills; var src = s.dmgSrc; var L = new List<Foe>();
          forEnemiesNear(s, W.x, W.y, r + 20, e => { double x = e.x - W.x, y = e.y - W.y, d = Hypot(x, y); if (e.bynW != W.n && d - e.r < r && x * W.ux + y * W.uy > P.cone * d - e.r && goatFair(e)) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) { double x = e.x - W.x + W.ux * 20, y = e.y - W.y + W.uy * 20, d = Or(Hypot(x, y), 1); e.bynW = W.n; s.bynHits++; bynHit(s, e, P.dmg, x / d, y / d, P.kb, P.daze); }
          s.dmgSrc = src; s.bynKills += s.kills - k0;
          foreach (var z in s.hazards) if (flyingShot(z)) { double x = z.x - W.x, y = z.y - W.y, d = Hypot(x, y); if (d < r + z.r && x * W.ux + y * W.uy > P.cone * d) bynShot(s, z, 0, W.ux, W.uy); }
          if (r >= W.R) B.wave = null;
        }
        static bool bynTale(Game s, BayunCat B) {
          var h = s.hero; var P = CONFIG.hero.bayun.tale; double R = P.r * s.stats.area; List<Foe> L = new List<Foe>(), big = new List<Foe>(); Func<Foe, double> far = e => Hypot(e.x - h.x, e.y - h.y) - e.r;
          forEnemiesNear(s, h.x, h.y, R + 20, e => { if (far(e) >= R) return; if (e.boss) { if (goatFair(e)) big.Add(e); } else if (yawnFit(e)) L.Add(e); });
          if (L.Count == 0 && big.Count == 0) return false;
          L = L.OrderBy(far).ThenBy(e => e.id).Take((int)P.n).ToList();
          foreach (var e in L) {
            var S = ENEMIES[e.type].ranged; if (S != null) e.actCd = Max(Or(e.actCd, 0), S.every / 2);
            e.state = null; e.kbx = e.kby = 0; e.napF = h.x < e.x; e.napT = e.napD = P.nap * (e.elite ? P.elite : 1);
            addFx(s, new Fx { type = "bynword", x = h.x, y = h.y, tx = e.x - h.x, ty = e.y - h.y, k = e.id % 5, t = 0, life = 0.5 });
          }
          foreach (var e in big) { e.slowT = Max(Or(e.slowT, 0), P.slow); e.slowBy = "bayun"; }
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - h.x, z.y - h.y) < R) bynShot(s, z, 1, 0, 1);
          B.told = 0; B.taleAt = s.t; B.act = "tale"; s.bynTales++; s.bynSlept += L.Count;
          addFx(s, new Fx { type = "byntale", x = h.x, y = h.y, r = R, n = s.bynTales % 3, t = 0, life = 0.8 });
          s.events.Add("byntale" + s.bynTales % 3);
          return true;
        }
        static void bynChain(Game s, BayunCat B) {   // a song and a tale: round he goes on his golden chain
          var K = CONFIG.hero.bayun;
          B.ring = new BynRing { t = 0, n = 0 }; B.act = "chain"; B.at = s.t; B.safe = s.t + K.guard; s.hero.iframes = Max(s.hero.iframes, K.guard); s.bynChains++;
          s.events.Add("bynchain");
        }
        public static double bynReach(Game s, BynRing G) => CONFIG.hero.bayun.chain.r * s.stats.area * Min(1, G.t / CONFIG.hero.bayun.chain.open);
        static void bynRing(Game s, BayunCat B, double dt) {
          var h = s.hero; var C = CONFIG.hero.bayun.chain; var G = B.ring; var src = s.dmgSrc; double k0 = s.kills; var L = new List<Foe>();
          G.t += dt;
          double R = bynReach(s, G);
          forEnemiesNear(s, h.x, h.y, R + C.w + 20, e => { double d = Hypot(e.x - h.x, e.y - h.y); if (Abs(d - R) < e.r + C.w && !(s.t - e.bynAt < C.again) && goatFair(e)) L.Add(e); });
          s.dmgSrc = null;
          foreach (var e in L) {
            double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
            e.bynAt = s.t; G.n++; s.bynStruck++; bynHit(s, e, C.dmg, x / d, y / d, C.kb, C.daze);
            addFx(s, new Fx { type = "bynhit", x = h.x + x / d * R, y = h.y + y / d * R, nx = x / d, ny = y / d, k = e.id % 3, t = 0, life = 0.3 });
            s.events.Add("bynhit" + G.n % 3);
          }
          s.dmgSrc = src; s.bynKills += s.kills - k0; s.bynBest = Max(s.bynBest, G.n);
          foreach (var z in s.hazards) if (flyingShot(z)) { double x = z.x - h.x, y = z.y - h.y, d = Hypot(x, y); if (Abs(d - R) < z.r + C.w) bynShot(s, z, 2, x, y); }
          if (G.t >= C.open + C.hold) { B.ring = null; addFx(s, new Fx { type = "bynoff", x = h.x, y = h.y, r = R, t = 0, life = 0.5 }); s.events.Add("bynoff"); }
        }
    }
}
