// core.js: Полудница (C361): flxLulls, flxCome, flxMark, flxTell, flxSystem, flxReap, flxAct, flxIn, flxSlash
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
        // `s.flax`: she while she is no foe (class Flax in State.cs). In a rage she is the foe `noon`: states 'flxup' (the sickle over cdx, cdy), 'flxrest', 'flxgo' (leaving);
        // `flxCd` s till she may strike, `flxI` strokes struck
        internal const double FLX_SQ = 0.72;   // her noon lies flat on the ground
        internal static bool flxLulls(Game s, Foe e) { var k = s.flax; var F = ENEMIES["noon"].flax; return (k.st == "ask" || k.st == "reap") && Hypot(e.x - k.x, (e.y - k.y) / FLX_SQ) < F.r; }
        static void flxCome(Game s, string type)
        {
          var F = ENEMIES[type].flax; var h = s.hero;
          if (s.flax != null || s.t < s.flxNext || h.hp <= 0 || s.over || countAlive(s, type) >= F.max) return;
          s.flxNext = s.t + F.gap;
          double a = h.moving ? Atan2(h.dirY, h.dirX) : s.rng() * PI * 2; a += (s.rng() - 0.5) * 1.4;
          double x = h.x + Cos(a) * F.ahead, y = h.y + Sin(a) * F.ahead;
          s.flax = new Flax { id = ++s.flxSeen, st = "come", t = 0, x = x, y = y, sd = x < h.x ? -1 : 1, ox = x < h.x ? -F.side : F.side, oy = -F.up, a = a, k = 0, mx = 0, my = 0, mt = 0, n = 0 };
          s.events.Add("flxcome");
        }
        static void flxMark(Game s, Flax k, EnemyDefFlax F)   // the next sign: a slalom along his way
        {
          var h = s.hero; double sg = (k.id + k.k) % 2 != 0 ? 1 : -1, a = (h.moving ? Atan2(h.dirY, h.dirX) : k.a) + sg * (F.turn[0] + s.rng() * (F.turn[1] - F.turn[0])), d = F.off[0] + s.rng() * (F.off[1] - F.off[0]);
          k.a = a; k.mx = h.x + Cos(a) * d; k.my = h.y + CONFIG.bog.foot + Sin(a) * d; k.mt = 0;
          if (k.sd * Cos(a) > 0.3) k.sd = -k.sd;   // she keeps to one side of his way, never below him
          k.ox = -Sin(a) * k.sd * F.side; k.oy = Cos(a) * k.sd * F.side * FLX_SQ - F.up;
        }
        static void flxTell(Game s, Flax k, EnemyDefFlax F)   // it is told: the flax shoots up round it
        {
          k.k++; s.flxTold++;
          double n = 0;
          forEnemiesNear(s, k.mx, k.my, F.bind.r + 14, o => {
            if (!smanPrey(o) || o.boss || T(o.blink) || Hypot(o.x - k.mx, o.y + o.r * 0.6 - k.my) > F.bind.r + o.r * 0.5) return;
            o.dazeT = Max(Or(o.dazeT, 0), F.bind.t * (o.elite ? 0.5 : 1)); n++;
          });
          s.flxHeld += n;
          addFx(s, new Fx { type = "flxgrow", x = k.mx, y = k.my, r = F.bind.r, n = n, v = k.k - 1, seed = (k.id * 13 + k.k * 5) % 97, t = 0, life = F.bind.t + 0.6 });
          s.events.Add("flxtell" + JsNum.ToString(k.k - 1));
          if (k.k < F.n) { flxMark(s, k, F); return; }
          var h = s.hero;
          k.st = "reap"; k.t = 0; k.n = 0; k.a = Atan2(k.y - h.y, k.x - h.x); s.flxDone++;
          s.events.Add("flxdone");
        }
        static void flxSystem(Game s, double dt)
        {
          var F = ENEMIES["noon"].flax; var h = s.hero; var k = s.flax; double foot = CONFIG.bog.foot;
          if (h.hp <= 0) return;
          if (s.over && k.st != "bye") { k.st = "bye"; k.t = 0; }
          if (!(k.st == "ask" && T(h.fly))) k.t += dt;   // up in the air he tells nothing, and she waits
          if (k.st == "bye") { if (k.t >= F.bye) s.flax = null; return; }
          double tx = h.x + k.ox - k.x, ty = h.y + k.oy - k.y, d = Or(Hypot(tx, ty), 1);
          if (k.st == "come") {
            double v = Min(d, F.glide * dt); k.x += tx / d * v; k.y += ty / d * v;
            if (d < 8) { k.st = "ask"; k.t = 0; flxMark(s, k, F); s.events.Add("flxask"); }
            return;
          }
          double m = Min(1, F.follow * dt); k.x += tx * m; k.y += ty * m;
          if (k.st == "reap") { flxReap(s, k, F, F.reap); return; }
          k.mt += dt;
          double q = Hypot(k.mx - h.x, k.my - h.y - foot);
          if (!T(h.fly) && k.mt > 0.12 && q < F.grab) flxTell(s, k, F);
          else if (q > F.lost) flxMark(s, k, F);
          if (k.st == "ask" && k.t >= F.ask) {   // not told in time
            spawnEnemy(s, "noon", k.x, k.y); s.flax = null; s.flxWraths++;
            addFx(s, new Fx { type = "flxwrath", x = k.x, y = k.y, t = 0, life = 0.7 });
            s.events.Add("flxwrath");
          }
        }
        static void flxReap(Game s, Flax k, EnemyDefFlax F, EnemyDefFlaxReap R)   // once round him, mowing the crowd like rye
        {
          var h = s.hero; double q = Min(1, (k.t - R.up) / R.t), fy = h.y + CONFIG.bog.foot, TAU = PI * 2; var near = new List<Foe>(); var src = s.dmgSrc;
          if (q <= 0) return;
          if (k.mt >= 0) { k.mt = -1; s.events.Add("flxreap"); }
          forEnemiesNear(s, h.x, fy, R.r + 14, o => {
            if (o.flxHit == k.id || !smanPrey(o) || T(o.blink)) return;
            double ox = o.x - h.x, oy = o.y + o.r * 0.6 - fy;
            if (Hypot(ox, oy) < R.r + o.r * 0.5 && (((Atan2(oy, ox) - k.a) % TAU) + TAU) % TAU <= q * TAU) near.Add(o);
          });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var o in near) {
            if (o.dead) continue;
            double ox = o.x - h.x, oy = o.y - h.y, l = Or(Hypot(ox, oy), 1), k0 = s.kills;
            o.flxHit = k.id; k.n++; s.flxReaped++; s.flxBest = Max(s.flxBest, k.n);
            damageEnemy(s, o, o.boss ? o.maxHp * R.boss : o.elite ? o.maxHp * R.elite : R.cut * enemyHpMul(s) + o.maxHp * R.part, ox / l, oy / l, o.boss ? 0 : R.kb);
            if (s.kills > k0) s.flxKills++;
            addFx(s, new Fx { type = "flxcut", x = o.x, y = o.y, a = Atan2(oy, ox) + PI / 2, t = 0, life = 0.35 });
          }
          s.dmgSrc = src;
          if (q < 1) return;
          k.st = "bye"; k.t = 0; s.shirt = F.shirt; s.killsBy["noon"] = Or(s.killsBy["noon"], 0) + 1;   // she counts as beaten: her page in the bestiary opens
          for (int i = 0; i < F.gems; i++) { double a = i / F.gems * PI * 2 + k.id; dropGem(s, h.x + Cos(a) * 24, h.y + Sin(a) * 17, F.gem); }
          addFx(s, new Fx { type = "flxshirt", x = h.x, y = h.y, t = 0, life = 0.9 });
          s.events.Add("flxshirt");
        }
        static (double, double) flxAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double slow)   // in a rage: before him, and the sickle down
        {
          var W = ENEMIES[e.type].flax.wrath; var h = s.hero;
          if (e.flxCd > 0) e.flxCd -= dt;
          if (e.state == "flxup") {
            e.kbx = e.kby = 0;
            if (T(slow) && (e.stateT -= dt) <= 0) { flxSlash(s, e, W); e.state = "flxrest"; e.stateT = W.rest; }
            return (0, 0);
          }
          if (e.state == "flxrest") {
            if ((e.stateT -= dt) <= 0) {
              e.state = null;
              if (e.flxI >= W.n) { e.state = "flxgo"; e.stateT = ENEMIES[e.type].flax.bye; e.under = true; s.flxLeft++; s.events.Add("flxgone"); }
            }
            return (0, 0);
          }
          if (e.state == "flxgo") { if ((e.stateT -= dt) <= 0) e.dead = true; return (0, 0); }
          e.cdx = dx / d; e.cdy = dy / d;
          double m = h.moving ? W.ahead : 0, tx = h.x + h.dirX * m - e.x, ty = h.y + h.dirY * m - e.y, q = Or(Hypot(tx, ty), 1);
          if (e.flxCd <= 0 && T(slow) && h.hp > 0 && !T(h.fly) && !s.over && d < W.near + 12 && (q < 14 || !h.moving)) { e.state = "flxup"; e.stateT = W.warn; s.events.Add("flxup"); return (0, 0); }
          if (!h.moving && d < W.near * 0.7) return (0, 0);
          double v = Min(spd, q * 10);
          return (tx / q * v, ty / q * v);
        }
        static bool flxIn(EnemyDefFlaxWrath W, Foe e, double x, double y, double r)   // within the slice she strikes over
        {
          double ox = x - e.x, oy = y - e.y, l = Hypot(ox, oy);
          return l < W.r + r * 0.5 && (l < 6 || (ox * e.cdx + oy * e.cdy) / l >= Cos(W.arc));
        }
        static void flxSlash(Game s, Foe e, EnemyDefFlaxWrath W)
        {
          var h = s.hero; var near = new List<Foe>(); var src = s.dmgSrc;
          e.flxI++; e.flxCd = 0.3; s.flxSlashes++;
          forEnemiesNear(s, e.x, e.y, W.r + 14, o => { if (o != e && smanPrey(o) && !T(o.blink) && flxIn(W, e, o.x, o.y, o.r)) near.Add(o); });
          s.dmgSrc = null;
          foreach (var o in near) {
            if (o.dead) continue;
            s.flxCuts++;
            damageEnemy(s, o, o.boss ? o.maxHp * W.boss : o.elite ? o.maxHp * W.elite : W.cut * enemyHpMul(s) + o.maxHp * W.part, e.cdx, e.cdy, o.boss ? 0 : W.kb);
          }
          s.dmgSrc = src;
          if (h.hp > 0 && !T(h.fly) && h.iframes <= 0 && flxIn(W, e, h.x, h.y, h.r)) { s.flxHits++; hurtHero(s, e.dmg * W.hurt, e.type, e.x, e.y); }
          addFx(s, new Fx { type = "flxslash", x = e.x, y = e.y, a = Atan2(e.cdy, e.cdx), r = W.r, n = near.Count, t = 0, life = 0.35 });
          s.events.Add("flxslash");
        }
    }
}
