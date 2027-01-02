// core.js: Элита-светописец (C412): phoFit, phoIn, phoHers, phoMeek, phoStep, phoSystem, phoAim, phoPack, phoPose, phoFlash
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
        // Элита-светописец. s.phoC: boxes on three legs (PhoBox in State.cs): st "set" she sets it up | "aim" the frame runs after him | "lock" it has clicked shut | "rest" a new plate goes in. Hers: e.phoCd s till she sets it up, e.phoK 1 under the cloth |
        // 2 changing the plate | 0. Of any foe: e.phoT till when it poses, e.phoS till when it stands brown, e.phoW till when it runs to phoX, phoY to be on the picture. s.phoDim: till when the hero is dazzled
        static bool phoFit(Game s, Foe o) => toyHits(o) && swordFair(o) && (!T(o.state) || (o.state == "cast" && ENEMIES[o.type].ranged != null)) && o.lasso == null && !(o.downT > 0) && !(o.combT > 0) && !(o.yawnT > 0) && !(o.napT > 0) && !(o.huskHp > 0);
        static bool phoIn(PhoBox P, TraitDef K, double x, double y, double m) => Abs(x - P.fx) < K.hw + m && Abs(y - P.fy) < K.hh + m;
        static bool phoHers(Foe e, PhoBox P, TraitDef K) => !gspGone(e) && T(e.phoK) && Hypot(e.x - P.x, e.y - P.y) < K.tie;
        static bool phoMeek(Game s, Foe e) => e.phoK == 1 || e.phoT > s.t || e.phoS > s.t || e.phoW > s.t;   // she under her cloth, they smiling, brown, or off to be on the picture
        static void phoStep(Game s, Foe e, TraitDef K, double dt)
        {
          if (T(e.phoK) || (e.phoCd -= dt) > 0) return;
          var h = s.hero; double x = h.x - e.x, y = h.y - e.y, d = Or(Hypot(x, y), 1);
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || d > K.far || !inSight(s, e)) { e.phoCd = K.retry; return; }
          double a = e.r + K.arm, px = e.x + x / d * a, py = e.y + y / d * a;
          s.phoC.Add(new PhoBox { id = s.nextId++, of = e.id, x = px, y = py, st = "set", t = K.set, fx = px, fy = py, hx = h.x, hy = h.y, vx = 0, vy = 0, n = 0, k = 0 });
          e.phoK = 1; e.kbx = e.kby = 0; s.phoGo++; s.events.Add("phoset");
        }
        static void phoSystem(Game s, double dt)
        {
          var K = CONFIG.elite.traits["photo"]; var h = s.hero; bool gone = false;
          double lim(double v) => Max(-140, Min(140, v));
          foreach (var P in s.phoC) {
            var o = gspFoe(s, P.of, false); var e = !P.own && phoHers(o, P, K) ? o : null;
            if (e == null && !P.own) { P.own = true; if (o != null && !o.dead) { o.phoK = 0; o.phoCd = K.every; } }   // felled, or carried off: the box sees to it by itself
            double k = Min(1, dt * 8);
            P.vx += (lim((h.x - P.hx) / dt) - P.vx) * k; P.vy += (lim((h.y - P.hy) / dt) - P.vy) * k; P.hx = h.x; P.hy = h.y; P.t -= dt;
            if (P.st != "lock" && (h.hp <= 0 || T(h.fly) || Hypot(h.x - P.x, h.y - P.y) > K.leave || P.own && P.st != "aim")) { phoPack(s, e, K, P); continue; }
            if (P.st == "set") { if (P.t <= 0) phoAim(s, e, K, P); continue; }
            if (P.st == "rest") { if (P.t <= 0) { if (P.n >= K.reel) phoPack(s, e, K, P); else phoAim(s, e, K, P); } continue; }
            if (P.st == "aim") {
              double X = h.x + P.vx * K.lead - P.fx, Y = h.y + P.vy * K.lead - P.fy, d = Hypot(X, Y), g = Min(d, Min(Min(1, dt * K.follow) * d, K.pan * dt));
              if (d > 0) { P.fx += X / d * g; P.fy += Y / d * g; }
            }
            P.k = phoPose(s, P, K); P.me = e != null && phoIn(P, K, e.x, e.y, 4); P.he = phoIn(P, K, h.x, h.y, 0);
            if (P.t > 0) continue;
            if (P.st == "aim") { P.st = "lock"; P.t = K.@lock; s.events.Add("pholock"); } else phoFlash(s, e, K, P);
          }
          foreach (var P in s.phoC) if (P.gone) gone = true;
          if (gone) s.phoC.RemoveAll(P => P.gone);
        }
        static void phoAim(Game s, Foe e, TraitDef K, PhoBox P) { P.st = "aim"; P.t = K.aim; P.fx = P.x; P.fy = P.y; P.sm = false; if (e != null) e.phoK = 1; s.events.Add("phoaim"); }
        static void phoPack(Game s, Foe e, TraitDef K, PhoBox P)
        {   // the legs fold up
          P.gone = true; if (e != null) { e.phoK = 0; e.phoCd = K.every; }
          addFx(s, new Fx { type = "phofall", x = P.x, y = P.y, k = e != null ? 0 : 1, seed = P.id % 97, t = 0, life = 0.6 }); s.events.Add(e != null ? "phopack" : "phofall");
        }
        static double phoPose(Game s, PhoBox P, TraitDef K)
        {   // «Улыбочку!»
          double n = 0, c = 0;
          forEnemiesNear(s, P.fx, P.fy, Hypot(K.hw, K.hh) + K.crave, o => {
            if (!phoFit(s, o)) return;
            if (!phoIn(P, K, o.x, o.y, 0)) { if (c++ >= K.most) return; o.phoW = s.t + 0.12; o.phoX = P.fx + Cos(o.id * 2.4) * K.hw * 0.7; o.phoY = P.fy + Sin(o.id * 2.4) * K.hh * 0.7; return; }   // everybody wants to be on it
            n++; if (!(o.phoT > s.t)) s.phoPosed++; o.phoT = s.t + 0.12; o.luchT = Max(Or(o.luchT, 0), 0.12); if (o.state == "cast") { o.state = null; o.actCd = 0.5; } o.kbx = o.kby = 0;
          });
          if (n > 0 && !P.sm) { P.sm = true; s.events.Add("phosmile"); }
          return n;
        }
        static void phoFlash(Game s, Foe e, TraitDef K, PhoBox P)
        {
          var h = s.hero; P.n++; P.st = "rest"; P.t = K.rest; if (e != null) e.phoK = 2; s.phoShots++;
          addFx(s, new Fx { type = "phobird", x = P.x, y = P.y, ux = h.x < P.x ? -1 : 1, seed = P.id % 97, t = 0, life = 1.1 }); s.events.Add("phoflash");
          forEnemiesNear(s, P.fx, P.fy, Hypot(K.hw, K.hh) + K.glare * 1.5, o => { if (phoFit(s, o) && phoIn(P, K, o.x, o.y, K.glare) && !(o.phoT > s.t)) o.luchT = Max(Or(o.luchT, 0), K.blink); });
          bool me = P.he && h.hp > 0 && !T(h.fly) && !(h.dashT > 0);
          addFx(s, new Fx { type = "phoflash", x = P.fx, y = P.fy, t = 0, life = 0.35 });
          if (me) {   // he blinked
            s.phoDim = s.t + K.blind; s.phoSpoilt++; foreach (var o in s.enemies) if (o.phoT > s.t) { o.phoT = 0; if (o.luchT <= 0.12) o.luchT = 0; }
            addFx(s, new Fx { type = "phocard", x = P.fx, y = P.fy, k = -1, n = 0, seed = P.id % 97, t = 0, life = 1.5 }); s.events.Add("phoblink"); return;
          }
          double n = 0;
          forEnemiesNear(s, P.fx, P.fy, Hypot(K.hw, K.hh), o => {
            if (!phoFit(s, o) || !phoIn(P, K, o.x, o.y, 0)) return; n++; o.phoT = 0; o.phoS = s.t + K.still; o.luchT = Max(Or(o.luchT, 0), K.still); o.kbx = o.kby = 0;
          });
          bool self = e != null && P.me; if (self) n++;
          s.phoFaces += n; s.phoBest = Max(s.phoBest, n); if (P.he) s.phoSmear++; if (n == 0) s.phoBare++;
          addFx(s, new Fx { type = "phocard", x = P.fx, y = P.fy, k = self ? 1 : 0, n = n, seed = P.id % 97, t = 0, life = 1.5 }); if (Floor(n / K.face) > 0) addGold(s, Floor(n / K.face));
          s.events.Add(self ? "phoself" : n > 0 ? "phoprint" + Min(4, Floor(n / 4)) : "phobare");
          if (!self) return;
          P.gone = true; addFx(s, new Fx { type = "phofall", x = P.x, y = P.y, k = 1, seed = P.id % 97, t = 0, life = 0.6 });   // and over goes the box
          e.phoK = 0; e.phoCd = K.every + K.shock; e.phoS = s.t + K.shock; e.luchT = Max(Or(e.luchT, 0), K.shock); e.kbx = e.kby = 0; s.phoSelf++; addGold(s, K.gift);
          var src = s.dmgSrc; s.dmgSrc = null; s.pureHit = true; damageEnemy(s, e, e.maxHp * K.self, 0, 0, 0); s.dmgSrc = src; if (e.dead) s.phoKills++;
        }
    }
}
