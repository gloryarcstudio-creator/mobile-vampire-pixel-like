// core.js: Молодильное яблоко (C375): molFit, molLv, molSpot, molSystem, molHeal, molBurst, molKid, molRuns, molTag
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
        // Молодильное яблоко: s.mol, the apple and those who were under it (MolApple in State.cs); s.molT: s till the next one, s.molYoung: till when he is young himself. A child is held in
        // `e.lasso`, ph 'mol' {t, m the apple's id, i which in turn, life s it has as a child}
        static bool molFit(Foe e) => lassoable(e, 99) && goatFair(e);   // a plain foe of any size
        static double molLv(Game s) => Max(1, s.stats.apple) - 1;
        static Foe molSpot(Game s, CfgHeroApple K) {   // the thickest knot, rather one near at hand
          var h = s.hero; var L = new List<Foe>(); double r = K.r + K.rPer * molLv(s);
          forEnemiesNear(s, h.x, h.y, K.reach + 20, e => { if (Hypot(e.x - h.x, e.y - h.y) < K.reach && Abs(e.x - h.x) < s.view.w / 2 - 6 && Abs(e.y - h.y) < s.view.h / 2 - 6 && molFit(e)) L.Add(e); });
          double best = 0; Foe to = null;
          for (int i = 0; i < L.Count; i += (int)Max(1, Ceil(L.Count / 20.0))) {
            var o = L[i]; double n = 0; foreach (var e in L) if (Hypot(e.x - o.x, e.y - o.y) < r) n++;
            if (n < K.need) continue;
            double v = Min(n, K.most + K.mostPer * molLv(s)) - Hypot(o.x - h.x, o.y - h.y) * 0.03; if (to == null || v > best) { best = v; to = o; }
          }
          return to;
        }
        static void molSystem(Game s, double dt) {
          var K = CONFIG.hero.apple; var h = s.hero; var P = s.mol;
          if (s.molT > 0 && (s.molT -= dt) <= 0) { s.molT = 0; s.events.Add("molready"); }
          if (P == null) {
            if (s.molT > 0 || h.hp <= 0 || s.over || T(h.fly) || !(s.stats.apple > 0)) return;
            var to = molSpot(s, K); if (to == null) return;
            s.mol = new MolApple { id = ++s.molN, st = "fly", t = 0, x0 = h.x, y0 = h.y, x1 = to.x, y1 = to.y, n = 0, left = 0, tag = 0 };
            s.molT = K.every + K.everyPer * molLv(s); s.events.Add("molthrow"); return;
          }
          P.t += dt;
          if (P.st == "fly") { if (P.t >= K.air) molBurst(s, K, P); return; }
          if (!T(h.fly) && h.hp > 0) {
            var L = new List<Foe>(); foreach (var e in s.enemies) if (!e.dead && e.lasso != null && e.lasso.ph == "mol" && Hypot(e.x - h.x, e.y - h.y) < h.r + e.r * 0.6 + K.arm) L.Add(e);
            foreach (var e in L) molTag(s, K, P, e);
          }
          if (P.left > 0 && P.t < K.life + K.lifePer * molLv(s) + 0.5) return;
          if (P.tag >= P.n && P.n >= K.least) {   // everybody: his second youth
            s.molAll++; s.molYoung = s.t + K.glad; s.molT = Max(0.01, s.molT - K.sooner); molHeal(s, K.mend);
            addFx(s, new Fx { type = "molall", x = h.x, y = h.y, n = P.n, t = 0, life = 0.9 }); s.events.Add("molall");
          }
          s.mol = null;
        }
        static void molHeal(Game s, double n) { var h = s.hero; double v = h.hp > 0 ? Min(h.maxHp - h.hp, n) : 0; if (v > 0) { h.hp += v; s.molMend += v; if (v >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 }); } }
        static void molBurst(Game s, CfgHeroApple K, MolApple P) {
          var L = new List<(double d, Foe e)>(); var big = new List<Foe>(); double lv = molLv(s), r = K.r + K.rPer * lv; var src = s.dmgSrc;
          forEnemiesNear(s, P.x1, P.y1, r + 30, e => { double d = Hypot(e.x - P.x1, e.y - P.y1); if (d >= r + e.r * 0.5) return; if ((e.elite || e.boss) && goatFair(e)) big.Add(e); else if (molFit(e)) L.Add((d, e)); });
          L.Sort((a, b) => a.d != b.d ? a.d.CompareTo(b.d) : a.e.id.CompareTo(b.e.id));
          for (int i = 0; i < L.Count && i < K.most + K.mostPer * lv; i++) {
            var e = L[i].e;
            e.lasso = new Lasso { ph = "mol", t = 0, m = P.id, i = P.n++, life = K.life + K.lifePer * lv };
            e.under = true; e.kbx = e.kby = 0; e.slowT = 0; e.state = null;
          }
          P.st = "play"; P.t = 0; P.left = P.n; s.molKids += P.n;
          foreach (var z in s.hazards) if (flyingShot(z) && Hypot(z.x - P.x1, z.y - P.y1) < r + z.r) { z.dead = true; s.molShots++; }
          addFx(s, new Fx { type = "molburst", x = P.x1, y = P.y1, r = r, n = P.n, t = 0, life = 0.8 });
          s.events.Add("molburst"); if (P.n > 0) s.events.Add("molgiggle" + P.id % 3);
          s.dmgSrc = null;
          foreach (var e in big) { double x = e.x - P.x1, y = e.y - P.y1, d = Or(Hypot(x, y), 1); damageEnemy(s, e, (K.dmg + K.dmgPer * lv) * (1 + K.up * s.t / 60) * (e.boss ? K.boss : 1), x / d, y / d, K.kb); }
          s.dmgSrc = src;
        }
        static void molKid(Game s, Foe e, Lasso L, double dt) {   // a child: off it runs, looks back, off again
          var K = CONFIG.hero.apple; var h = s.hero; var P = s.mol; double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
          if (L.t >= L.life || P == null || P.id != L.m) {   // grown up
            e.lasso = null; e.under = false; e.dazeT = Max(Or(e.dazeT, 0), K.daze); s.molGrew++;
            if (P != null && P.id == L.m) P.left--;
            addFx(s, new Fx { type = "molgrow", x = e.x, y = e.y, k = L.i % 4, t = 0, life = 0.35 }); if (s.t - s.molSnd > 0.1) { s.molSnd = s.t; s.events.Add("molgrow"); }
            return;
          }
          if (!molRuns(L, d)) return;
          double a = Atan2(y, x) + Sin(L.t * 3.4 + L.i * 2.4) * 0.7;
          e.x += Cos(a) * K.v * dt; e.y += Sin(a) * K.v * dt;
        }
        internal static bool molRuns(Lasso L, double d) { var K = CONFIG.hero.apple; return L.t > 0.35 && d < K.far && (L.t + L.i * 0.37) % (K.go + K.look) < K.go; }
        static void molTag(Game s, CfgHeroApple K, MolApple P, Foe e) {   // «Осалил!»
          var src = s.dmgSrc;
          P.left--; P.tag++; s.molTags++; s.molBest = Max(s.molBest, P.tag);
          addFx(s, new Fx { type = "moltag", x = e.x, y = e.y, k = e.lasso.i % 4, n = P.tag, sprite = Or(e.spr, ENEMIES[e.type].sprite), flip = s.hero.x < e.x, t = 0, life = 0.6 });
          e.lasso = null; e.under = false; e.molHome = e.burst = e.risen = true;
          s.dmgSrc = null; killEnemy(s, e); s.dmgSrc = src;
          molHeal(s, K.heal + K.healPer * molLv(s));
          s.events.Add("moltag" + Min(6, P.tag - 1));
        }
    }
}
