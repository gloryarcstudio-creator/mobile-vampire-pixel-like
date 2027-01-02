// core.js: Неразменный пятак (C366): pytFit, pytDmg, pytFly, pytTaker, pytPay, pytSystem, pytHome, pytHold, pytNext, pytHead, pytChange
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
        // Неразменный пятак: s.pyt, the coin while it is away from him (PytCoin in State.cs). s.pytT: s till it can buy off another
        static bool pytFit(Foe e) => lassoable(e, 99) && goatFair(e);   // who takes it: a plain foe of any size
        static double pytDmg(Game s, CfgHeroPyatak K) => (K.dmg + K.dmgPer * (Max(1, s.stats.pyatak) - 1)) * (1 + K.up * s.t / 60);
        static void pytFly(CfgHeroPyatak K, PytCoin P, string st, double x, double y, double slow = 0)   // off it goes
        {
          P.st = st; P.t = 0; P.x0 = P.x; P.y0 = P.y; P.x1 = x; P.y1 = y; P.air = slow > 0 ? slow : Max(0.2, Hypot(x - P.x, y - P.y) / K.v);
        }
        static Foe pytTaker(Game s, CfgHeroPyatak K, double not)   // a plain foe not too near: they will all crowd there
        {
          var h = s.hero; Foe o = null; double bd = 1e9;
          forEnemiesNear(s, h.x, h.y, K.reach + 20, e => { double d = Hypot(e.x - h.x, e.y - h.y); if (e.id != not && d < K.reach && Abs(d - K.toss) < bd && pytFit(e)) { bd = Abs(d - K.toss); o = e; } });
          return o;
        }
        static void pytPay(Game s, double d, string by, double fx, double fy)
        {
          var K = CONFIG.hero.pyatak; var h = s.hero; double x = double.IsNaN(fx) ? h.x : fx, y = double.IsNaN(fx) ? h.y : fy, bd = 1e9; Foe who = null;
          foreach (var e in s.enemies) if (e.type == by && !e.dead) { double q = Hypot(e.x - x, e.y - y); if (q < bd) { bd = q; who = e; } }
          bool big = who != null && (who.boss || who.elite); var o = big ? null : pytTaker(s, K, 0);
          var P = new PytCoin { st = "", t = 0, x = h.x, y = h.y, x0 = 0, y0 = 0, x1 = 0, y1 = 0, air = 0, e = o != null ? o.id : 0, w = d, n = 0, hit = new List<double>(), lure = new PytLure { x = h.x, y = h.y, lureR = 0, pull = 1, stop = K.stop, rush = K.rush, brawl = true, lured = 0 } };
          s.pyt = P; s.pytN++; s.pytSaved += d; s.pytT = K.every + K.everyPer * (s.stats.pyatak - 1); s.pytSafe = s.t + K.safe; h.iframes = Max(h.iframes, K.safe);
          if (o != null) pytFly(K, P, "fly", o.x, o.y);
          else {   // nobody to take it: away it rolls, off whoever struck
            double X = h.x - (who != null ? who.x : x), Y = h.y - (who != null ? who.y : y), q = Hypot(X, Y), a = q > 0.5 ? Atan2(Y, X) : Atan2(h.dirY, h.dirX);
            pytFly(K, P, "roll", h.x + Cos(a) * K.roll, h.y + Sin(a) * K.roll, K.rolls); s.pytRolls++;
          }
          addFx(s, new Fx { type = "pytpay", x = h.x, y = h.y, t = 0, life = 0.5 });
          s.events.Add(o != null ? "pytpay" : "pytroll");
        }
        static void pytSystem(Game s, double dt)
        {
          var K = CONFIG.hero.pyatak; var h = s.hero; var P = s.pyt;
          if (s.pytT > 0 && (s.pytT -= dt) <= 0) s.pytT = 0;
          if (P == null) { if (s.pytT <= 0 && s.pytT > -1) { s.pytT = -1; s.events.Add("pytready"); } return; }
          P.t += dt;
          var e = P.st == "fly" || P.st == "hold" || P.st == "hop" ? s.enemies.Find(o => o.id == P.e && !o.dead) : null;
          if (P.st == "hold") { pytHold(s, K, P, e); return; }
          if (P.st == "lie") {
            if (Hypot(h.x - P.x, h.y - P.y) < K.pick && h.hp > 0 && h.fly == null) { s.pyt = null; s.pytPicks++; s.pytT = Max(0.01, s.pytT - K.quick); addFx(s, new Fx { type = "pytback", x = h.x, y = h.y, n = 0, t = 0, life = 0.5 }); s.events.Add("pytpick"); }
            else if (P.t >= K.lie) pytFly(K, P, "home", h.x, h.y);
            return;
          }
          if (e != null) { P.x1 = e.x; P.y1 = e.y; } else if (P.st == "back" || P.st == "home") { P.x1 = h.x; P.y1 = h.y; }
          double k = Min(1, P.t / P.air);
          P.x = P.x0 + (P.x1 - P.x0) * k; P.y = P.y0 + (P.y1 - P.y0) * k;
          if (k < 1) return;
          if (P.st == "roll") { P.st = "lie"; P.t = 0; s.events.Add("pytlie"); }
          else if (P.st == "fly") {
            if (e != null && pytFit(e)) { P.st = "hold"; P.t = 0; e.kbx = e.kby = 0; s.events.Add("pytgrab"); return; }
            var o = pytTaker(s, K, P.e); if (o != null) { P.e = o.id; pytFly(K, P, "fly", o.x, o.y); } else pytHome(s, K, P);
          } else if (P.st == "hop") { if (e != null) pytHead(s, K, P, e); pytNext(s, K, P); }
          else {
            if (P.st == "back") pytChange(s, K, P); else { addFx(s, new Fx { type = "pytback", x = h.x, y = h.y, n = 0, t = 0, life = 0.5 }); s.events.Add("pythome"); }
            s.pyt = null;
          }
        }
        static void pytHome(Game s, CfgHeroPyatak K, PytCoin P) { s.pytSlips++; pytFly(K, P, "home", s.hero.x, s.hero.y); s.events.Add("pytslip"); }
        static void pytHold(Game s, CfgHeroPyatak K, PytCoin P, Foe e)
        {
          if (e == null) { s.pytFells++; P.hit.Add(P.e); addFx(s, new Fx { type = "pytfree", x = P.x, y = P.y, t = 0, life = 0.5 }); s.events.Add("pytfree"); pytNext(s, K, P); return; }   // felled: home, from head to head
          if (P.t >= K.hold || Hypot(e.x - P.x, e.y - P.y) > 60 && P.t > 0.1) { pytHome(s, K, P); return; }
          P.x = e.x; P.y = e.y; e.luchT = Max(Or(e.luchT, 0), 0.1);
        }
        static void pytNext(Game s, CfgHeroPyatak K, PytCoin P)   // the nearest head it has not been on
        {
          var h = s.hero; Foe o = null; double bd = 1e9;
          if (P.n < K.hops + K.hopsPer * (Max(1, s.stats.pyatak) - 1)) forEnemiesNear(s, P.x, P.y, K.leap + 20, e => {
            if (!goatFair(e) || P.hit.Contains(e.id) || Abs(e.x - h.x) > s.view.w / 2 || Abs(e.y - h.y) > s.view.h / 2) return;
            double d = Hypot(e.x - P.x, e.y - P.y) - e.r; if (d < K.leap && d < bd) { bd = d; o = e; }
          });
          if (o != null) { P.e = o.id; pytFly(K, P, "hop", o.x, o.y); } else { P.e = 0; pytFly(K, P, "back", h.x, h.y); }
        }
        static void pytHead(Game s, CfgHeroPyatak K, PytCoin P, Foe e)   // bonk
        {
          double x = P.x1 - P.x0, y = P.y1 - P.y0, d = Or(Hypot(x, y), 1), k0 = s.kills; var src = s.dmgSrc;
          P.hit.Add(e.id); P.n++; s.pytHits++; s.pytBest = Max(s.pytBest, P.n);
          if (!e.boss) e.luchT = Max(Or(e.luchT, 0), K.daze * (e.elite ? 0.5 : 1));
          addFx(s, new Fx { type = "pythit", x = e.x, y = e.y - e.r, n = P.n, t = 0, life = 0.35 });
          s.dmgSrc = null; damageEnemy(s, e, pytDmg(s, K), x / d, y / d, K.kb); s.dmgSrc = src; s.pytKills += s.kills - k0;
          s.events.Add("pythop" + JsNum.ToString(Min(5, P.n - 1)));
        }
        static void pytChange(Game s, CfgHeroPyatak K, PytCoin P)   // and the change with it
        {
          var h = s.hero; double v = h.hp > 0 ? Min(h.maxHp - h.hp, P.w * (K.back + K.backPer * (Max(1, s.stats.pyatak) - 1))) : 0;
          if (v > 0) { h.hp += v; s.pytMend += v; if (v >= 1) addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 }); }
          if (P.n >= K.gold) { s.pytGold++; s.pickups.Add(new Pickup { kind = "coin", x = h.x, y = h.y + 6, v = 1 }); }
          s.pytT = Max(0.01, s.pytT - K.quick);
          addFx(s, new Fx { type = "pytback", x = h.x, y = h.y, n = Max(1, P.n), t = 0, life = 0.6 });
          s.events.Add("pytback");
        }
    }
}
