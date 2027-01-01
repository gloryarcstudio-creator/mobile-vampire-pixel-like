// core.js: Любит, не любит (C408): dsyFair, dsyWordAt, dsyAll, dsyHit, dsyOut, dsyAim, dsyWord, dsySpit, dsyGrab, dsyHug, daisyStep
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
        // ---------- Любит, не любит: a daisy in his hand loses a petal every few steps, and the word he stops at comes true ----------
        // `s.daisy` (see Daisy in State.cs): st 'rest' → 'grow' → 'pick' → ('last', all petals are off) → the word → 'rest', or 'hug' first. On a foe: `e.lovT` till when it is smitten, `e.dsyS` the spit that has struck it
        static bool dsyFair(Foe e) => craneFair(e) && e.hurl == null && e.lasso == null;
        static int dsyWordAt(Daisy k) => (int)(k.n - 1) % 6;   // what the last petal off has said
        static List<Foe> dsyAll(Game s, double R) { var h = s.hero; var L = new List<Foe>(); forEnemiesNear(s, h.x, h.y, R + 14, e => { if (dsyFair(e) && Hypot(e.x - h.x, e.y - h.y) < R + e.r * 0.5) L.Add(e); }); return L; }
        static void dsyHit(Game s, Daisy k, Foe e, double dmg, double part, double kb, double elite, double boss, double nx, double ny) {   // one blow of a word: not a weapon's
          var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
          damageEnemy(s, e, (e.boss ? e.maxHp * boss : e.elite ? e.maxHp * elite : dmg * enemyHpMul(s) + e.maxHp * part) * k.q, nx, ny, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.dsyKills += s.kills - k0; s.dsyHits++; k.got++; s.dsyBest = Max(s.dsyBest, k.got);
        }
        static void dsyOut(Game s, Daisy k, double dmg, double part, double kb, double elite, double boss, double R) {   // everyone within R, outward
          var h = s.hero; foreach (var e in dsyAll(s, R)) { if (e.dead) continue; double dx = e.x - h.x, dy = e.y - h.y, d = Hypot(dx, dy), a = e.id * 2.4; dsyHit(s, k, e, dmg, part, kb, elite, boss, d > 0.5 ? dx / d : Cos(a), d > 0.5 ? dy / d : Sin(a)); }
        }
        static double dsyAim(Game s, CfgOmenDaisySpit K) {   // into the thick of them
          var h = s.hero; var L = dsyAll(s, K.len * 0.8); double best = -1, b = Atan2(h.dirY, h.dirX);
          for (int i = 0; i < 16; i++) { double a = i / 16.0 * PI * 2, ux = Cos(a), uy = Sin(a), v = 0; foreach (var e in L) { double dx = e.x - h.x, dy = e.y - h.y, al = dx * ux + dy * uy; if (al > 0 && Abs(dy * ux - dx * uy) < al * 0.6 + K.r) v++; } if (v > best) { best = v; b = a; } }
          return b;
        }
        static void dsyWord(Game s, Daisy k, CfgOmenDaisy C, bool own) {   // the word comes true
          var h = s.hero; int w = dsyWordAt(k); k.w = w; k.wt = s.t; k.own = own; k.q = (1 + C.more * (k.n - 1)) * (own ? 1 : C.auto); k.got = 0; k.st = "rest"; k.t = 0; k.at = s.t + C.every;
          if (own) { s.dsyHeld++; if (s.dsyW[w] == 0) s.dsyKinds++; s.dsyW[w]++; } else s.dsyAuto++;
          addFx(s, new Fx { type = "dsyword", x = h.x, y = h.y, k = w, n = k.n, t = 0, life = 0.8 }); s.events.Add("dsyword" + w);
          if (w == 0) foreach (var e in dsyAll(s, C.love.r)) { if (e.boss) continue; double t = C.love.t * k.q * (e.elite ? C.love.elite : 1); e.dazeT = Max(Or(e.dazeT, 0), t); e.lovT = s.t + t; s.dsyLove++; k.got++; }
          else if (w == 1) dsyOut(s, k, C.hate.dmg, C.hate.part, C.hate.kb, C.hate.elite, C.hate.boss, C.hate.r);
          else if (w == 2) { var K = C.spit; double a0 = dsyAim(s, K); k.sid++; for (int i = 0; i < K.n; i++) { double a = a0 + (i - (K.n - 1) / 2.0) * K.arc; k.S.Add(new DsyDrop { x = h.x + Cos(a) * 8, y = h.y + Sin(a) * 8, ux = Cos(a), uy = Sin(a), go = 0 }); } }
          else if (w == 3) {
            if (chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + C.kiss.heal * k.q); s.dsyHeal += h.hp - was; }
            else for (int i = 0; i < C.kiss.coins; i++) s.pickups.Add(new Pickup { kind = "coin", x = h.x + Cos(i * 2.1) * 20, y = h.y + Sin(i * 2.1) * 20, v = 1 });
          } else if (w == 4) { k.st = "hug"; h.iframes = Max(h.iframes, C.hug.t + 0.5); }
          else {
            var K = C.devil; var L = dsyAll(s, K.reach).OrderByDescending(e => e.hp).ThenBy(e => e.id).ToList(); int m = (int)Min(L.Count, Round(K.n * k.q));
            for (int i = 0; i < m; i++) { var e = L[i]; if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), K.wait + 0.1); k.Q.Add(new DsyCatch { id = e.id, t = 0 }); addFx(s, new Fx { type = "dsypaw", x = e.x, y = e.y, r = e.r, k = e.id % 5, t = 0, life = K.wait + 0.65 }); }
          }
        }
        static void dsySpit(Game s, Daisy k, CfgOmenDaisy C, double dt) {
          var K = C.spit;
          foreach (var o in k.S) {
            double v = Min(K.v * dt, K.len - o.go); var L = new List<Foe>(); o.x += o.ux * v; o.y += o.uy * v; o.go += v;
            forEnemiesNear(s, o.x, o.y, K.r + 14, e => { if (dsyFair(e) && e.dsyS != k.sid && Hypot(e.x - o.x, e.y - o.y) < K.r + e.r * 0.5) L.Add(e); });
            foreach (var e in L) { if (e.dead) continue; double g = (e.y - o.y) * o.ux - (e.x - o.x) * o.uy < 0 ? -1 : 1; e.dsyS = k.sid; dsyHit(s, k, e, K.dmg, K.part, K.kb, K.elite, K.boss, o.ux * 0.8 - o.uy * g * 0.6, o.uy * 0.8 + o.ux * g * 0.6); addFx(s, new Fx { type = "dsysplash", x = e.x, y = e.y, k = e.id % 5, t = 0, life = 0.4 }); }
            if (L.Count > 0) s.events.Add("dsysplash");
            if (o.go >= K.len - 0.001) addFx(s, new Fx { type = "dsysplash", x = o.x, y = o.y, k = 1, t = 0, life = 0.4 });
          }
          k.S.RemoveAll(o => !(o.go < K.len - 0.001));
        }
        static void dsyGrab(Game s, Daisy k, CfgOmenDaisy C, double dt) {   // to the devil with it
          var K = C.devil;
          foreach (var o in k.Q) {
            o.t += dt; if (o.t < K.wait) continue;
            var e = s.enemies.Find(f => f.id == o.id && !f.dead); if (e == null) continue;
            var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
            damageEnemy(s, e, e.boss ? e.maxHp * K.boss * k.q : e.elite ? e.maxHp * K.elite * k.q : e.hp * 2 + 50, 0, 1, 0);
            s.dmgSrc = src; s.dsyKills += s.kills - k0; s.dsyHits++; s.dsyTaken++; k.got++; s.dsyBest = Max(s.dsyBest, k.got); s.events.Add("dsygrab");
          }
          k.Q.RemoveAll(o => !(o.t < K.wait));
        }
        static void dsyHug(Game s, Daisy k, CfgOmenDaisy C, double dt) {   // pressed to his heart, all of them
          var K = C.hug; var h = s.hero;
          if (k.t < K.t) {
            foreach (var e in dsyAll(s, K.r + 6)) { if (e.boss) continue; double dx = e.x - h.x, dy = e.y - h.y, d = Hypot(dx, dy); if (d > K.at) { double v = Min(d - K.at, K.v * dt * (e.elite ? 0.5 : 1)); e.x -= dx / d * v; e.y -= dy / d * v; } }
            return;
          }
          dsyOut(s, k, K.dmg, K.part, K.kb, K.elite, K.boss, K.near); k.st = "rest"; k.t = 0; k.at = s.t + C.every; addFx(s, new Fx { type = "dsyhug", x = h.x, y = h.y, r = K.near, t = 0, life = 0.6 }); s.events.Add("dsyhug");
        }
        static void daisyStep(Game s, double dt) {
          var C = CONFIG.omen.daisy; var k = s.daisy; var h = s.hero; double d = Hypot(h.x - k.x, h.y - k.y); k.x = h.x; k.y = h.y;
          if (k.S.Count > 0) dsySpit(s, k, C, dt);
          if (k.Q.Count > 0) dsyGrab(s, k, C, dt);
          if (h.hp <= 0 || s.swap != null || s.chmIn != null || slmSafe(s)) return;   // he is not himself
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (dsyFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need) { k.at = s.t + 0.5; return; }
            k.st = "grow"; k.t = 0; k.id++; k.n = 0; k.go = 0; k.still = 0; k.N = C.petals[0] + Floor(s.rng() * (C.petals[1] - C.petals[0] + 1)); s.dsyN++; s.events.Add("dsygrow"); return;
          }
          if (k.st == "grow") { if (k.t >= C.grow) { k.st = "pick"; k.t = 0; } return; }
          if (k.st == "hug") { dsyHug(s, k, C, dt); return; }
          if (d > C.run * dt) { k.go += Min(d, 3); k.still = 0; } else k.still += dt;
          if (k.n > 0 && k.still >= C.hold) { dsyWord(s, k, C, true); return; }
          if (k.st == "last") { if (k.t >= C.last) dsyWord(s, k, C, false); return; }
          if (k.go < C.way) return;
          k.go -= C.way; k.n++; s.dsyPet++; addFx(s, new Fx { type = "dsypetal", x = h.x, y = h.y, k = (k.n - 1) * 12 / k.N, n = dsyWordAt(k), t = 0, life = 1.1 }); s.events.Add("dsypet" + dsyWordAt(k));
          if (k.n >= k.N) { k.st = "last"; k.t = 0; }
        }
    }
}
