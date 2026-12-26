// core.js: Цвет папоротника (C317): fernTake, fernFit, fernTwine, fernHold, fernBloom, fernOut, fernEnd, fernSystem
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
        // ---------- Цвет папоротника: run and don't look back: whoever is left behind is caught by ferns, and a flower of fire bursts on it ----------
        // s.fern: the flower in his hand; s.fernPots: the earth opening; s.fernQ: flowers about to burst where the felled lay (see State.cs)
        internal static void fernTake(Game s) {
          var h = s.hero; var F = s.fern;
          s.fernN++;
          if (F != null) { F.t = 0; F.back = 0; s.events.Add("fernmore"); return; }   // one burns already: its time winds back
          s.fern = new Fern { id = ++s.fernSeq, t = 0, dx = h.dirX, dy = h.dirY, back = 0, n = 0, way = 0, last = -9, x = h.x, y = h.y };
          addFx(s, new Fx { type = "fernlit", x = h.x, y = h.y, t = 0, life = 0.6 });
          s.events.Add("fern");
        }
        static bool fernFit(Foe o) => gazeFit(o) && !(o.gazeT > 0) && !(o.jigT > 0) && !T(o.den) && !(o.huskTo > 0);   // whom ferns can catch
        static void fernTwine(Game s, Foe e) {
          var C = CONFIG.props.fern; var F = s.fern;
          e.fernN = F.id; e.fernD = e.fernT = C.hold * (e.elite ? C.elite : 1); e.state = null; e.kbx = e.kby = 0;
          F.n++; F.last = s.t; s.fernTwined++; s.fernBest = Max(s.fernBest, F.n);
          if (s.t - s.fernSnd > 0.09) { s.fernSnd = s.t; s.events.Add("ferntwine"); }
        }
        static void fernHold(Game s, Foe e, double dt) {   // rooted: no steps, no bites, no spells
          e.kbx = e.kby = 0;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if ((e.fernT -= dt) <= 0) { e.fernT = 0; fernBloom(s, e.x, e.y, e); }
        }
        static void fernBloom(Game s, double x, double y, Foe own) {   // the flower of fire: its host takes it all, those round it a share
          var C = CONFIG.props.fern; double dmg = C.dmg * enemyHpMul(s); var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
          s.fernBlooms++;
          var L = new List<Foe>();
          forEnemiesNear(s, x, y, C.r, e => { if (e != own && swordFair(e) && Hypot(e.x - x, (e.y - y) / C.squash) < C.r + e.r * 0.5) L.Add(e); });
          if (own != null && !own.dead) L.Add(own);
          foreach (var e in L) {
            if (e.dead) continue;
            double dx = e.x - x, dy = e.y - y, l = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg * (e == own ? 1 : C.splash), dx / l, dy / l, e.boss || e.prop || e.fernT > 0 ? 0 : C.kb);
            if (e.prop) continue;
            s.fernHits++; if (e.dead) s.fernKills++;
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "fernburst", x = x, y = y, r = C.r, n = s.fernBlooms % 4, t = 0, life = 0.55 });
          s.events.Add("fernbloom" + (int)(s.fernBlooms % 3));
        }
        static void fernOut(Game s) {   // he looked back: the flower is out, the ferns let go
          var F = s.fern;
          foreach (var e in s.enemies) if (e.fernT > 0) { e.fernT = 0; e.fernW = s.t; }
          addFx(s, new Fx { type = "fernout", x = F.x, y = F.y, t = 0, life = 0.9 });
          s.fernOuts++; s.fern = null; s.events.Add("fernout");
        }
        static void fernEnd(Game s) {   // midnight is past and he has not looked back: the earth opens before him
          var h = s.hero; var C = CONFIG.props.fern; var F = s.fern;
          s.fern = null;
          if (F.n < 1) { addFx(s, new Fx { type = "fernout", x = F.x, y = F.y, t = 0, life = 0.9 }); s.events.Add("fernend"); return; }
          s.fernPots.Add(new FernPot { x = h.x + F.dx * C.far, y = h.y + CONFIG.bog.foot + F.dy * C.far, t = 0, n = Min(C.most, Ceil(F.n / C.per)), big = F.n >= C.need });
          s.fernDug++; s.events.Add(F.n >= C.need ? "fernbig" : "fernpot");
        }
        internal static void fernSystem(Game s, double dt) {
          var C = CONFIG.props.fern; var h = s.hero; var F = s.fern; double foot = CONFIG.bog.foot;
          if (s.fernQ.Count > 0) {
            var Q = s.fernQ; s.fernQ = new List<FernBud>();
            foreach (var q in Q) if ((q.t -= dt) > 0) s.fernQ.Add(q); else fernBloom(s, q.x, q.y, null);
          }
          if (F != null && !saluteAway(s)) {
            double w0 = F.way;
            F.t += dt; F.way += Min(12, Hypot(h.x - F.x, h.y - F.y)); F.x = h.x; F.y = h.y;
            if (Floor(F.way / 11) > Floor(w0 / 11)) { double k = Floor(F.way / 11), m = k % 2 != 0 ? 1 : -1; addFx(s, new Fx { type = "fernsprig", x = h.x - F.dy * 6 * m, y = h.y + foot + F.dx * 5 * m, flip = k % 2 == 0, t = 0, life = 1.6 }); }   // ferns come up in his footprints
            if (h.moving) {
              if (h.dirX * F.dx + h.dirY * F.dy < C.look) { if (F.back == 0) s.events.Add("fernback"); F.back += dt; }
              else {
                F.back = Max(0, F.back - dt);
                double k = Min(1, C.ease * dt), x = F.dx + (h.dirX - F.dx) * k, y = F.dy + (h.dirY - F.dy) * k, l = Or(Hypot(x, y), 1);
                F.dx = x / l; F.dy = y / l;
              }
            } else F.back = Max(0, F.back - dt);
            if (F.back > C.grace) fernOut(s);
            else {
              forEnemiesNear(s, h.x, h.y, C.ahead, e => {
                if (e.prop || e.boss || e.fernN == F.id || !fernFit(e)) return;
                double x = e.x - h.x, y = e.y - h.y, a = x * F.dx + y * F.dy, b = y * F.dx - x * F.dy;
                if (a > 5) {
                  e.fernA = F.id;
                  if (a < C.part[0] && Abs(b) < C.part[1]) {   // the crowd gives way before the flower
                    double m = C.part[2] * (1 - Abs(b) / C.part[1] * 0.5) * (e.elite ? 0.5 : 1) * dt * (b < 0 ? -1 : 1);
                    e.x -= F.dy * m; e.y += F.dx * m;
                  }
                } else if (a < -2 && e.fernA == F.id && h.moving && x * x + y * y < C.wide * C.wide) fernTwine(s, e);
              });
              if (F.t >= C.t) fernEnd(s);
            }
          }
          if (s.fernPots.Count > 0) {
            foreach (var p in s.fernPots) {
              p.t += dt;
              if (p.done || p.t < C.dig) continue;
              p.done = true;
              double g = 0;
              for (int i = 0; i < p.n; i++) {
                double a = i / p.n * PI * 2 + 0.4, v = C.gold[0] + Floor(s.rng() * (C.gold[1] - C.gold[0] + 1));
                s.pickups.Add(new Pickup { kind = "coin", x = p.x + Cos(a) * 15, y = p.y - foot + Sin(a) * 9, v = v }); g += v;
              }
              if (p.big) { s.pickups.Add(new Pickup { kind = "chest", x = p.x, y = p.y - foot }); s.fernChests++; }
              s.fernGold += g; s.events.Add("ferngold");
            }
            if (s.fernPots.Exists(p => p.t > C.dig + 1.2)) s.fernPots = s.fernPots.FindAll(p => p.t <= C.dig + 1.2);
          }
        }
    }
}
