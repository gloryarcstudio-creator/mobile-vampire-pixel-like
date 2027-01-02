// core.js: Емелина печь (C407): emlOn, emlUp, emlFree, emlPace, emlTake, emlWay, emlHit, emlFair, emlRoll, emlGrant, emlPails, emlAxe, emlSled, emlStop, emlSystem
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
        // ---------- Емелина печь: the stove goes by itself, and he on top of it ----------
        // `s.eml` (see EmlRide in State.cs); e.emlT till when it can't run over him again, e.emlP the pails, e.emlA the flight of the axe and e.emlS the run of the sledge that have struck him
        internal static bool emlOn(Game s) => s.eml != null && s.eml.st != "end";
        internal static bool emlUp(Game s) => s.eml != null && s.eml.st == "ride";
        static bool emlFree(Game s) => emlOn(s) || (mortarFree(s) && s.hero.fly == null && s.swap == null && !uzdBusy(s) && !uzdOn(s));   // nothing else carries him: he can get on
        static double emlPace(Game s) => s.eml.st == "ride" ? CONFIG.props.emelya.speed + CONFIG.props.emelya.more * s.eml.heat : 1;
        static void emlTake(Game s) {
          var C = CONFIG.props.emelya; var h = s.hero; var P = s.eml; s.emlN++;
          if (emlOn(s)) { if (P.st == "ride") { P.t = 0; P.told = false; } P.heat = Min(1, P.heat + C.again); s.events.Add("emlmore"); return; }
          s.eml = new EmlRide { id = s.emlN, st = "rise", t = 0, a = Atan2(h.dirY, h.dirX), v = 0.5, heat = 0, hot = false, n = 0, w = 0, say = null, pails = 0, B = null, axe = null, sled = null, x = h.x, y = h.y, told = false, way = 0, wk = -1, wt = -9 };
          s.events.Add("emltake");
        }
        static (double x, double y) emlWay(Game s, double ix, double iy, double dt) {   // where it goes: after the stick, but not at once
          var C = CONFIG.props.emelya; var P = s.eml; double l = Hypot(ix, iy); if (P.st != "ride") return (ix, iy);
          if (l > 0.2) { double to = Atan2(iy, ix), q = Atan2(Sin(to - P.a), Cos(to - P.a)), m = C.turn * (1 - C.stiff * P.heat) * dt; P.a += Max(-m, Min(m, q)); }
          P.v += ((l > 0.2 ? 1 : C.idle) - P.v) * Min(1, C.ease * dt);
          return (Cos(P.a) * P.v, Sin(P.a) * P.v);
        }
        static void emlHit(Game s, Foe e, double dmg, double share, double elite, double boss, double nx, double ny, double kb, double flat) {   // one blow of all this: not a weapon's
          var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
          damageEnemy(s, e, dmg * enemyHpMul(s) + e.maxHp * (e.boss ? boss : e.elite ? elite : share), nx, ny, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.emlKills += s.kills - k0;
          if (!e.dead && !e.elite && flat > 0 && beadFit(e)) e.downT = e.downL = flat;
        }
        static bool emlFair(Foe e) => craneFair(e) && e.hurl == null && e.lasso == null;
        static void emlRoll(Game s, EmlRide P, CfgPropsEmelya C) {   // whoever is under it
          var h = s.hero; double ux = Cos(P.a), uy = Sin(P.a); var L = new List<(Foe e, double g)>(); int n = 0; bool big = false;
          forEnemiesNear(s, h.x, h.y, C.r + C.@long + 20, e => {
            if (!emlFair(e) || e.emlT > s.t) return; double dx = e.x - h.x, dy = e.y - h.y, al = dx * ux + dy * uy, sd = dy * ux - dx * uy;
            if (Abs(al) <= C.@long + e.r * 0.6 && Abs(sd) <= C.r + e.r * 0.5) L.Add((e, sd < 0 ? -1 : 1));
          });
          foreach (var (e, g) in L) {
            if (e.dead) continue; double q = 1 + C.hotter * P.heat; e.emlT = s.t + C.every; n++; P.n++; s.emlHits++; if (e.boss) { P.v = C.bump; big = true; }
            P.heat = Min(1, P.heat + C.log * (e.elite || e.boss ? 3 : 1));
            addFx(s, new Fx { type = "emlflat", x = e.x, y = e.y, g = g, a = P.a, k = e.id % 5, t = 0, life = 0.4 });
            emlHit(s, e, C.dmg * q, C.share * q, C.elite * q, C.boss, ux * 0.45 - uy * g * 0.89, uy * 0.45 + ux * g * 0.89, C.kb, C.flat);
          }
          if (n == 0) return;
          s.emlBest = Max(s.emlBest, P.n); s.events.Add(big ? "emlbump" : "emlhit" + P.n % 3);
          if (P.heat >= C.hot && !P.hot) { P.hot = true; s.emlHot++; s.events.Add("emlhot"); }
          int W = C.wish.Length; double need = P.w < W ? C.wish[(int)P.w] : C.wish[W - 1] + C.next * (P.w - W + 1);
          if (P.n >= need && P.say == null) { P.say = new EmlSay { k = P.w % 3, t = 0 }; P.wk = P.w % 3; P.wt = s.t; P.w++; s.emlWish++; s.events.Add("emlwish"); }
        }
        static void emlGrant(Game s, EmlRide P, CfgPropsEmelya C, double k) {   // as the pike wills
          var h = s.hero; double ux = Cos(P.a), uy = Sin(P.a);
          if (k == 0) { P.pails = C.pails.t; P.B = new List<EmlPail> { new EmlPail { x = h.x - ux * 4, y = h.y - uy * 4, g = -1 }, new EmlPail { x = h.x - ux * 4, y = h.y - uy * 4, g = 1 } }; s.events.Add("emlpails"); }
          else if (k == 1) { P.axe = new EmlAxe { x = h.x, y = h.y, to = 0, n = C.axe.n, k = P.id * 100 + P.w, back = false, t = 0 }; s.events.Add("emlaxe"); }
          else { P.sled = new EmlSled { x = h.x + ux * 12, y = h.y + uy * 12, ux = ux, uy = uy, go = 0, k = P.id * 100 + P.w }; s.events.Add("emlsled"); }
        }
        static void emlPails(Game s, EmlRide P, CfgPropsEmelya C, double dt) {
          var K = C.pails; var h = s.hero; double ux = Cos(P.a), uy = Sin(P.a), was = P.pails; P.pails = Max(0, P.pails - dt);
          foreach (var b in P.B) {
            double q = Min(1, 10 * dt); var L = new List<Foe>(); b.x += (h.x - uy * b.g * K.off - ux * 5 - b.x) * q; b.y += (h.y + ux * b.g * K.off - uy * 5 - b.y) * q;
            forEnemiesNear(s, b.x, b.y, K.r + 14, e => { if (emlFair(e) && !(e.emlP > s.t) && Hypot(e.x - b.x, e.y - b.y) < K.r + e.r * 0.5) L.Add(e); });
            foreach (var e in L) { if (e.dead) continue; double dx = e.x - b.x, dy = e.y - b.y, d = Or(Hypot(dx, dy), 1); e.emlP = s.t + C.every; s.emlPails++; emlHit(s, e, K.dmg, K.share, C.elite * 0.5, 0, dx / d, dy / d, 90, K.slip); addFx(s, new Fx { type = "emlsplash", x = e.x, y = e.y, k = e.id % 5, t = 0, life = 0.45 }); }
            if (L.Count > 0) s.events.Add("emlsplash");
          }
          if (Floor(was / 0.24) != Floor(P.pails / 0.24)) s.events.Add("emlpail");
          if (P.pails == 0) { foreach (var b in P.B) addFx(s, new Fx { type = "emlpuff", x = b.x, y = b.y, t = 0, life = 0.4 }); P.B = null; }
        }
        static void emlAxe(Game s, EmlRide P, CfgPropsEmelya C, double dt) {
          var K = C.axe; var A = P.axe; var h = s.hero; A.t += dt;
          Foe e = A.to != 0 ? s.enemies.Find(o => o.id == A.to && !o.dead) : null;
          if (e == null && !A.back) {   // the next to be felled: the strongest in reach
            A.to = 0; Foe b = null; if (A.n > 0) forEnemiesNear(s, h.x, h.y, K.reach, o => { if (emlFair(o) && o.emlA != A.k && Hypot(o.x - h.x, o.y - h.y) < K.reach && (b == null || o.hp > b.hp || (o.hp == b.hp && o.id < b.id))) b = o; });
            if (b != null) { A.to = b.id; e = b; } else A.back = true;
          }
          double tx = e != null ? e.x : h.x, ty = e != null ? e.y : h.y, dx = tx - A.x, dy = ty - A.y, d = Hypot(dx, dy), v = K.v * dt;
          if (d > v + (e != null ? e.r * 0.5 : 2)) { A.x += dx / d * v; A.y += dy / d * v; return; }
          A.x = tx; A.y = ty;
          if (e == null) { P.axe = null; s.events.Add("emlback"); return; }
          e.emlA = A.k; A.to = 0; A.n--; s.emlAxe++; P.heat = Min(1, P.heat + K.log); addFx(s, new Fx { type = "emllogs", x = e.x, y = e.y, x1 = h.x, y1 = h.y, k = e.id % 5, t = 0, life = 0.5 }); s.events.Add("emlchop");
          emlHit(s, e, K.dmg, K.share, K.elite, K.boss, d > 0 ? dx / d : 1, d > 0 ? dy / d : 0, 60, 0);
        }
        static void emlSled(Game s, EmlRide P, CfgPropsEmelya C, double dt) {
          var K = C.sled; var D = P.sled; var L = new List<Foe>(); double v = Min(K.v * dt, K.len - D.go); D.x += D.ux * v; D.y += D.uy * v; D.go += v;
          forEnemiesNear(s, D.x, D.y, K.r + 14, e => { if (emlFair(e) && e.emlS != D.k && Hypot(e.x - D.x, e.y - D.y) < K.r + e.r * 0.5) L.Add(e); });
          foreach (var e in L) { if (e.dead) continue; double g = (e.y - D.y) * D.ux - (e.x - D.x) * D.uy < 0 ? -1 : 1; e.emlS = D.k; s.emlSled++; emlHit(s, e, K.dmg, K.share, K.elite, K.boss, D.ux * 0.6 - D.uy * g * 0.8, D.uy * 0.6 + D.ux * g * 0.8, K.kb, K.flat); addFx(s, new Fx { type = "emlflat", x = e.x, y = e.y, g = g, a = P.a, k = e.id % 5, t = 0, life = 0.4 }); }
          if (L.Count > 0) s.events.Add("emlrun");
          if (D.go >= K.len - 0.001) { addFx(s, new Fx { type = "emlsnow", x = D.x, y = D.y, t = 0, life = 0.6 }); P.sled = null; }
        }
        static void emlStop(Game s, EmlRide P, CfgPropsEmelya C) {   // home: he jumps off, and it sneezes
          var E = C.end; var h = s.hero; var L = new List<Foe>(); int n = 0; P.st = "end"; P.t = 0; P.x = h.x; P.y = h.y; h.iframes = Max(h.iframes, C.grace);
          forEnemiesNear(s, h.x, h.y, E.r + 14, e => { if (emlFair(e) && Hypot(e.x - h.x, e.y - h.y) < E.r + e.r * 0.5) L.Add(e); });
          foreach (var e in L) { if (e.dead) continue; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1); n++; emlHit(s, e, E.dmg, 0.1, 0.04, 0.01, dx / d, dy / d, E.kb, 0); if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), E.daze * (e.elite ? 0.4 : 1)); }
          s.emlBurst += n; addFx(s, new Fx { type = "emlsoot", x = h.x, y = h.y, r = E.r, t = 0, life = 0.9 }); s.events.Add("emlend");
          bool eat = chMod(s, "potions", 1, (a, v) => a * v) > 0; double m = Min(E.most, Floor(P.n / E.per));
          for (int i = 0; i < m; i++) { double a = P.a + (i - (m - 1) / 2) * 0.55, r = 24 + i % 2 * 9; s.pickups.Add(eat ? new Pickup { kind = "kalach", x = h.x + Cos(a) * r, y = h.y + Sin(a) * r } : new Pickup { kind = "coin", x = h.x + Cos(a) * r, y = h.y + Sin(a) * r, v = 2 }); s.emlPies++; }
        }
        static void emlSystem(Game s, double dt) {
          var C = CONFIG.props.emelya; var h = s.hero; var P = s.eml;
          if (P.st == "end") { P.t += dt; if (P.t >= C.gone) s.eml = null; }
          else if (h.hp > 0 && !s.over && h.fly == null && s.swap == null) {   // carried off by something else: the stove waits for him under it
            P.way = (P.way + Hypot(h.x - P.x, h.y - P.y) * 0.3) % 4; P.t += dt; P.x = h.x; P.y = h.y; if (h.snareT > 0) { h.snareT = 0; s.events.Add("unroot"); }   // no root holds it
            if (P.st == "rise") { if (P.t >= C.up) { P.st = "ride"; P.t = 0; P.a = Atan2(h.dirY, h.dirX); s.events.Add("emlgo"); } }
            else {
              P.heat = Max(0, P.heat - C.cool * dt); if (P.hot && P.heat < C.hot * 0.6) P.hot = false;
              emlRoll(s, P, C);
              if (P.say != null && (P.say.t += dt) >= C.say) { double k = P.say.k; P.say = null; emlGrant(s, P, C, k); }
              if (!P.told && P.t >= C.t - C.warn) { P.told = true; s.events.Add("emlwarn"); }
              if (P.t >= C.t) emlStop(s, P, C);
            }
          }
          if (P.pails > 0) emlPails(s, P, C, dt);
          if (P.axe != null) emlAxe(s, P, C, dt);
          if (P.sled != null) emlSled(s, P, C, dt);
        }
    }
}
