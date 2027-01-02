// core.js: Море в бутылке (C402): seaLv, seaUp, seaPace, seaSurf, seaSystem, seaRise, seaWash, seaStill, seaPart, seaPop, seaMend, seaEnd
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
        // Море в бутылке: s.sea, the game on (SeaGame in State.cs); s.seaT: s till the next. On a foe: `e.seaI` the game it got wet in, `e.seaW` in how many waves, `e.seaC` which wave it was last in (4 × game + wave), `e.seaF` till when it stands as a figure
        static double seaLv(Game s) => Max(1, s.stats.sea) - 1;
        static double seaUp(Game s, CfgHeroSea K) => 1 + K.up * s.t / 60;
        static double seaPace(Game s) { var P = s.sea; var h = s.hero; var K = CONFIG.hero.sea; return P.st == "still" ? K.rush : seaSurf(P, h, K) ? K.surf : 1; }
        static bool seaSurf(SeaGame P, Hero h, CfgHeroSea K) => P.st == "wave" && P.f < K.len && h.moving && h.dirX * P.ux + h.dirY * P.uy > 0.3;
        static void seaSystem(Game s, double dt) {
          var K = CONFIG.hero.sea; var h = s.hero; var P = s.sea; double lv = seaLv(s);
          if (s.seaT > 0 && (s.seaT -= dt) <= 0) { s.seaT = 0; s.events.Add("seaready"); }
          if (P == null) {
            if (s.seaT > 0 || !(s.stats.sea > 0) || h.snareT > 0 || uzdBusy(s) || uzdOn(s)) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, K.reach + 20, e => { if (goatFair(e) && Hypot(e.x - h.x, e.y - h.y) < K.reach) n++; });
            if (n < Floor(K.need + K.needPer * s.t / 60)) return;
            s.sea = new SeaGame { id = ++s.seaN, st = "pour", t = 0, i = 0, x = h.x, y = h.y, ux = h.dirX, uy = h.dirY, f = -K.back, w = K.wide + K.widePer * lv, wet = 0, n = 0, left = 0, hold = K.hold + K.holdPer * lv };
            s.seaT = K.every + K.everyPer * lv; s.events.Add("seaopen"); return;
          }
          P.t += dt;
          if (uzdBusy(s)) { seaEnd(s, K, P); return; }
          if (P.st == "pour") { if (P.t >= K.pour) seaRise(s, K, P); return; }
          if (P.st == "wave") {
            double f0 = P.f; if (seaSurf(P, h, K)) h.iframes = Max(h.iframes, K.guard); P.f = Min(K.len, P.f + K.v * dt); if (P.f > f0) seaWash(s, K, P, P.f - f0, lv, dt);
            if (P.t >= K.beat) { if (P.i < 3) seaRise(s, K, P); else seaStill(s, K, P); }
            return;
          }
          var L = new List<Foe>(); P.left = 0;
          foreach (var e in s.enemies) if (!e.dead && e.seaF > s.t) { P.left++; if (P.t >= K.hush && !e.under && !T(h.fly) && Hypot(e.x - h.x, e.y - h.y) < e.r + h.r + K.touch) L.Add(e); }
          if (P.t < K.part) seaPart(s, K, dt);
          foreach (var e in L) if (!e.dead && e.seaF > s.t) { P.left--; seaPop(s, K, P, e, lv); }
          if (P.left <= 0 || P.t >= P.hold) seaEnd(s, K, P);
        }
        static void seaRise(Game s, CfgHeroSea K, SeaGame P) {   // «Море волнуется раз…»: the next wave gets up behind him
          var h = s.hero; double l = Or(Hypot(h.dirX, h.dirY), 1);
          P.i++; P.st = "wave"; P.t = 0; P.x = h.x; P.y = h.y; P.ux = h.dirX / l; P.uy = h.dirY / l; P.f = -K.back; s.events.Add("seawave" + (P.i - 1));
          addFx(s, new Fx { type = "seawet", x = h.x, y = h.y, a = Atan2(P.uy, P.ux), r = P.w, n = P.i, t = 0, life = 2.6 });   // the wet sand it leaves
        }
        static void seaWash(Game s, CfgHeroSea K, SeaGame P, double df, double lv, double dt) {   // the crest: whom it finds, it takes along
          double cx = P.x + P.ux * P.f, cy = P.y + P.uy * P.f, key = P.id * 4 + P.i, k0 = s.kills, D = (K.wash + K.washPer * lv) * seaUp(s, K); var src = s.dmgSrc; var L = new List<Foe>();
          bool at(double x, double y, double r) { double a = (x - P.x) * P.ux + (y - P.y) * P.uy, b = (y - P.y) * P.ux - (x - P.x) * P.uy, F = P.f + K.curve * (b / P.w) * (b / P.w); return Abs(b) < P.w + r * 0.5 && a < F + r && a > F - K.thick - df; }
          forEnemiesNear(s, cx, cy, P.w + K.curve + 30, e => { if (goatFair(e) && e.lasso == null && at(e.x, e.y, e.r)) L.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            if (e.seaC != key) {
              e.seaC = key; if (e.seaI != P.id) { e.seaI = P.id; e.seaW = 0; P.wet++; s.seaWet++; } e.seaW++; if (e.seaW == 3) s.seaThrice++;
              addFx(s, new Fx { type = "seasplash", x = e.x, y = e.y, n = e.seaW, seed = e.id % 97, t = 0, life = 0.4 });
              damageEnemy(s, e, D * (e.boss ? K.boss : e.elite ? K.big : 1), P.ux, P.uy, 0); if (e.dead) continue;
            }
            if (e.boss) continue;
            double m = e.elite || !lassoable(e, 99) ? K.heavy : 1, b = (e.y - P.y) * P.ux - (e.x - P.x) * P.uy, q = -b * Min(1, K.draw * dt) * m;
            e.x += P.ux * df * m - P.uy * q; e.y += P.uy * df * m + P.ux * q; e.kbx = e.kby = 0; e.luchT = Max(Or(e.luchT, 0), K.tumble * (e.elite ? 0.5 : 1));
          }
          s.dmgSrc = src; s.seaKills += s.kills - k0;
          foreach (var z in s.hazards) if (flyingShot(z) && at(z.x, z.y, Or(z.r, 2))) { z.dead = true; s.seaShots++; addFx(s, new Fx { type = "seasplash", x = z.x, y = z.y, n = 0, seed = Floor(s.t * 60) % 97, t = 0, life = 0.4 }); }
        }
        static void seaStill(Game s, CfgHeroSea K, SeaGame P) {   // «Морская фигура, на месте замри!»
          P.st = "still"; P.t = 0; P.left = 0;
          foreach (var e in s.enemies) if (!e.dead && !e.boss && e.seaI == P.id && goatFair(e) && e.lasso == null) { double tm = P.hold * (e.elite ? K.stiff : 1); P.left++; e.seaF = s.t + tm; e.luchT = Max(Or(e.luchT, 0), tm); e.kbx = e.kby = 0; addFx(s, new Fx { type = "seafix", x = e.x, y = e.y, n = e.seaW, seed = e.id % 97, t = 0, life = 0.45 }); }
          if (T(P.left)) s.events.Add("seastill"); else { s.sea = null; s.events.Add("seaend"); }
        }
        static void seaPart(Game s, CfgHeroSea K, double dt) {   // the figures make room for each other
          double k = Min(0.5, 14 * dt);
          foreach (var e in s.enemies) {
            if (e.dead || !(e.seaF > s.t) || e.elite) continue; double x = 0, y = 0;
            forEnemiesNear(s, e.x, e.y, e.r + K.gap + 24, o => { if (o == e || o.dead || !(o.seaF > s.t)) return; double a = e.x - o.x, b = e.y - o.y, d = Hypot(a, b), w = e.r + o.r + K.gap; if (d >= w) return; double q = d > 0.01 ? (w - d) / d : w, c = d > 0.01 ? a : Cos(e.id), n = d > 0.01 ? b : Sin(e.id); x += c * q; y += n * q; });
            double l = Hypot(x, y), m = l > 0 ? Min(l * k, 4) / l : 0; e.x += x * m; e.y += y * m;
          }
        }
        static void seaPop(Game s, CfgHeroSea K, SeaGame P, Foe o, double lv) {   // «Отомри!»
          var h = s.hero; var L = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills, D = (K.dmg + K.dmgPer * lv) * seaUp(s, K) * (1 + K.more * (o.seaW - 1)), x0 = o.x - h.x, y0 = o.y - h.y, d0 = Or(Hypot(x0, y0), 1);
          forEnemiesNear(s, o.x, o.y, K.r + 30, e => { if (e != o && goatFair(e) && e.lasso == null && Hypot(e.x - o.x, e.y - o.y) < K.r + e.r) L.Add(e); });
          o.seaF = 0; P.n++; s.seaHits++; s.dmgSrc = null;
          addFx(s, new Fx { type = "seapop", x = o.x, y = o.y, k = o.id % 5, n = o.seaW, r = K.r, seed = o.id % 97, t = 0, life = 0.5 }); s.events.Add("seapop" + Min(7, P.n - 1));
          o.luchT = K.daze; damageEnemy(s, o, o.elite ? D * K.big : D + o.maxHp * K.life, x0 / d0, y0 / d0, K.kb);
          foreach (var e in L) {
            if (e.dead || e.under) continue;
            double x = e.x - o.x, y = e.y - o.y, d = Or(Hypot(x, y), 1); bool still = e.seaF > s.t; if (!e.boss && !still) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
            double F = e.seaF; if (still) e.seaF = 0;
            damageEnemy(s, e, D * K.share * (e.boss ? K.boss : e.elite ? K.big : 1), x / d, y / d, still ? 0 : K.kb * 0.6); if (still) e.seaF = F;
          }
          s.dmgSrc = src; s.seaKills += s.kills - k0;
          if (P.n % K.healPer == 0) seaMend(s, 1);
        }
        static void seaMend(Game s, double n) { var h = s.hero; double v = h.hp > 0 ? Max(0, Min(h.maxHp - h.hp, n)) : 0; h.hp += v; s.seaMend += v; if (v > 0) addFx(s, new Fx { type = "seaheal", x = h.x, y = h.y, n = n, t = 0, life = 0.7 }); }
        static void seaEnd(Game s, CfgHeroSea K, SeaGame P) {   // the game is over: who still stands comes to
          bool all = P.st == "still" && P.left <= 0 && P.n >= K.least;
          foreach (var e in s.enemies) if (e.seaF > s.t) { e.seaF = 0; addFx(s, new Fx { type = "seathaw", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.4 }); }
          s.seaBest = Max(s.seaBest, P.n); s.sea = null;
          if (all) { s.seaAll++; seaMend(s, K.all); addFx(s, new Fx { type = "seaall", x = s.hero.x, y = s.hero.y, n = P.n, t = 0, life = 0.9 }); s.events.Add("seaall"); } else s.events.Add("seaend");
        }
    }
}
