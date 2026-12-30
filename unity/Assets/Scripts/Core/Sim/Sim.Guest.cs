// core.js: Упала вилка (C381): gstFair, gstAim, gstHurt, gstUnder, gstGape, gstLand, gstLoose, gstCome, gstSweep, gstCake, guestStep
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
        // ---------- Упала вилка: a giant's fork, spoon and knife fall on the field, then his hand sweeps it ----------
        // `s.guest`: st 'rest' → 'hang' (its shadow runs before him) → 'fall' → 'lie' → 'lift' (the hand picks it up) → 'rest', and after every third 'come' → 'sweep' → 'rest'; see State.cs.
        // On a foe: `e.gstF` the id of the sweep that has struck it, `e.gstU` till when it stares up and neither walks nor bites. Held in `e.lasso`: ph 'gst' {m id, t, x1, y1 its tine}
        // on the fork, ph 'gstc' {m id, t, o how far before the hand} pushed by the hand
        internal static readonly string[] GST_ITEMS = { "fork", "spoon", "knife" };
        static bool gstFair(Foe e) => craneFair(e) && e.hurl == null;
        static double gstAhead(CfgOmenGuest C, double i) => i == 0 ? C.fork.ahead : i == 1 ? C.spoon.ahead : C.knife.ahead;
        internal static double gstR(CfgOmenGuest C, double i) => i == 0 ? C.fork.r : i == 1 ? C.spoon.r : C.knife.w;   // how far from its middle (from its line, for the knife)
        static void gstAim(Game s, Guest k, CfgOmenGuest C) { var h = s.hero; double d = gstAhead(C, k.i); k.x = h.x + Cos(k.a) * d; k.y = h.y + CONFIG.bog.foot + Sin(k.a) * d; }
        static void gstHurt(Game s, Foe e, CfgOmenGuest C, double dmg, double part, double ux, double uy, double kb) {
          var src = s.dmgSrc; double k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : dmg * enemyHpMul(s) + e.maxHp * part, ux, uy, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.gstKills += s.kills - k0;
        }
        public static List<(Foe e, double d, double ux, double uy)> gstUnder(Game s, Guest k, CfgOmenGuest C, double more) {   // who is under it, or within `more` of its edge
          bool knife = k.i == 2; double R = gstR(C, k.i), c = Cos(k.a), n = Sin(k.a), half = C.knife.half; var L = new List<(Foe, double, double, double)>();
          foreach (var e in s.enemies) {
            if (!gstFair(e)) continue;
            double x = e.x - k.x, y = e.y + e.r * 0.6 - k.y;
            if (knife) { double f = Max(-half, Min(half, x * c + y * n)); x -= c * f; y -= n * f; }
            double d = Hypot(x, y); if (d < R + e.r * 0.5 + more) L.Add((e, d, d > 0.01 ? x / d : 1, d > 0.01 ? y / d : 0));
          }
          return L;
        }
        static void gstGape(Game s, Guest k, CfgOmenGuest C, double dt) {   // plain foes run together under it and stare up
          double R = gstR(C, k.i) * 0.8;
          foreach (var (e, d, ux, uy) in gstUnder(s, k, C, C.call)) {
            if (!lassoable(e, 99)) continue;
            e.gstU = s.t + C.gape; if (d > R) { double v = Min(d - R, C.run * dt); e.x -= ux * v; e.y -= uy * v; }
          }
        }
        static void gstLand(Game s, Guest k, CfgOmenGuest C) {
          string id = GST_ITEMS[(int)k.i]; var L = gstUnder(s, k, C, 0); int p = 0; bool fork = k.i == 0;
          double dmg = fork ? C.fork.dmg : k.i == 1 ? C.spoon.dmg : C.knife.dmg, part = fork ? C.fork.part : k.i == 1 ? C.spoon.part : C.knife.part, kb = fork ? C.fork.kb : k.i == 1 ? C.spoon.kb : C.knife.kb, daze = fork ? C.fork.daze : k.i == 1 ? C.spoon.daze : C.knife.daze;
          if (fork) L.Sort((a, b) => a.d != b.d ? a.d.CompareTo(b.d) : a.e.id.CompareTo(b.e.id));
          foreach (var (e, _, ux, uy) in L) {
            if (e.dead) continue;
            if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), daze * (e.elite ? 0.5 : 1));
            bool pin = fork && p < C.fork.most && lassoable(e, 99);
            if (!pin) { gstHurt(s, e, C, dmg, part, ux, uy, kb); continue; }
            e.lasso = new Lasso { ph = "gst", m = k.id, t = 0, x1 = k.x + (p % 4 - 1.5) * 9, y1 = k.y - e.r * 0.6 + (p >> 2) * 7 - 3, hit = new List<double>() }; e.kbx = e.kby = 0; p++;
          }
          k.hits = L.Count; k.n++; s.gstN++; s.gstPins += p; s.gstHits += L.Count; s.gstMost = Max(s.gstMost, L.Count);
          addFx(s, new Fx { type = "gst" + id, x = k.x, y = k.y, a = k.a, r = k.i == 2 ? C.knife.half : gstR(C, k.i), seed = k.id % 97, t = 0, life = k.i == 1 ? 0.7 : 0.5 });
          s.events.Add("gst" + id);
        }
        static void gstLoose(Game s, Guest k, CfgOmenGuest C) {   // the hand has it: those on the tines go with it
          for (int i = 0; i < s.enemies.Count; i++) { var e = s.enemies[i]; if (!e.dead && e.lasso != null && e.lasso.ph == "gst" && e.lasso.m == k.id) { skpFree(e, 0); gstHurt(s, e, C, 0, 9, 0, 0, 0); } }
        }
        static void gstCome(Game s, Guest k, CfgOmenGuest C) {   // along which line are most of them
          var h = s.hero; var H = C.hand; var F = s.enemies.FindAll(e => gstFair(e) && Abs(e.x - h.x) < s.view.w / 2 && Abs(e.y - h.y) < C.sees * 0.9); int bn = 0;
          k.by = h.y + CONFIG.bog.foot;
          foreach (var e in F) { int n = 0; double y = e.y + e.r * 0.6; foreach (var o in F) if (Abs(o.y + o.r * 0.6 - y) < H.w) n++; if (n > bn) { bn = n; k.by = y; } }
          k.st = "come"; k.t = 0; k.dir = h.dirX < 0 ? -1 : 1; k.x0 = h.x - k.dir * (s.view.w / 2 + 34); k.x1 = h.x + k.dir * (s.view.w / 2 - 4); k.hx = k.x0; k.swept = 0; s.gstMeet++; s.events.Add("gstguest");
        }
        static void gstSweep(Game s, Guest k, CfgOmenGuest C, double dt) {   // the hand goes over the table
          var H = C.hand; double was = k.hx; k.hx += k.dir * H.v * dt; bool end = (k.x1 - k.hx) * k.dir <= 0; int n = 0; if (end) k.hx = k.x1;
          for (int i = 0; i < s.enemies.Count; i++) {
            var e = s.enemies[i];
            if (e.dead) continue;
            var L = e.lasso;
            if (L != null && L.ph == "gstc" && L.m == k.id) { e.x = k.hx + k.dir * L.o; e.kbx = e.kby = 0; if (end) { skpFree(e, H.daze); gstHurt(s, e, C, 0, H.end, k.dir, 0, H.kb); } continue; }
            if (e.gstF == k.id || !gstFair(e) || L != null || Abs(e.y + e.r * 0.6 - k.by) > H.w + e.r * 0.4 || (k.hx + k.dir * 6 - e.x) * k.dir < 0 || (e.x - k.x0) * k.dir < 0) continue;
            e.gstF = k.id; k.swept++; n++; bool hold = lassoable(e, 99) && k.swept <= H.most;
            gstHurt(s, e, C, H.dmg, H.part, k.dir, 0, hold ? 0 : H.kb);
            if (!e.dead && hold && !end) { e.lasso = new Lasso { ph = "gstc", m = k.id, t = 0, o = 8 + k.swept * 7 % 24, hit = new List<double>() }; e.kbx = e.kby = 0; }
            else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), H.daze * (e.elite ? 0.5 : 1));
          }
          if (n > 0) s.events.Add("gstcrumb" + (int)(k.swept % 3));
          foreach (var g in s.gems) if (!g.mag && Abs(g.y - k.by) < H.w && (k.hx - g.x) * k.dir > 0 && (g.x - was) * k.dir > -8) { g.mag = true; g.age = 0; s.gstGems++; }
          if (!end) return;
          s.gstSwept += k.swept; s.gstBest = Max(s.gstBest, k.swept);
          var h = s.hero; k.cake = new GuestCake { x0 = k.hx, y0 = k.by, x = h.x + k.dir * 30, y = h.y + CONFIG.bog.foot, t = 0 };
          k.st = "rest"; k.t = 0; k.at = s.t + C.every; s.events.Add("gstbye");
        }
        static void gstCake(Game s, Guest k, CfgOmenGuest C, double dt) {   // what the guest has left him
          var c = k.cake; var K = C.cake; var h = s.hero; c.t += dt;
          if (c.t >= K.t) { k.cake = null; return; }
          if (c.t < K.air || T(h.fly) || h.hp <= 0 || Hypot(c.x - h.x, c.y - h.y - CONFIG.bog.foot) >= K.r) return;
          if (chMod(s, "potions", 1, (a, v) => a * v) > 0) { double v = Min(h.maxHp - h.hp, K.heal); if (v > 0) { h.hp += v; addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = Round(v), heal = true, t = 0, life = 0.7 }); } }   // «Без зелий» holds here too
          for (int i = 0; i < K.coins; i++) { double a = i / K.coins * PI * 2 + 0.5, v = K.gold[0] + Floor(bogHash(s.bogSeed, 8600 + k.id, i) * (K.gold[1] - K.gold[0] + 1)); s.pickups.Add(new Pickup { kind = "coin", x = c.x + Cos(a) * 20, y = c.y - CONFIG.bog.foot + Sin(a) * 14, v = v }); s.gstGold += v; }
          s.gstCakes++; addFx(s, new Fx { type = "gstate", x = c.x, y = c.y, seed = k.id % 97, t = 0, life = 0.6 }); s.events.Add("gstcake"); k.cake = null;
        }
        static void guestStep(Game s, double dt) {
          var C = CONFIG.omen.guest; var k = s.guest; var h = s.hero;
          k.t += dt;
          if (k.cake != null) gstCake(s, k, C, dt);
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (gstFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need || T(h.fly)) { k.at = s.t + 0.5; return; }
            k.st = "hang"; k.t = 0; k.id++; k.still = 0; k.hits = 0; k.a = Atan2(h.dirY, h.dirX); gstAim(s, k, C); s.events.Add("gstup");
            return;
          }
          if (k.st == "hang") {
            if (h.moving) { double w = Atan2(h.dirY, h.dirX) - k.a; w -= PI * 2 * Round(w / (PI * 2)); k.a += Max(-C.turn * dt, Min(C.turn * dt, w)); k.still = 0; } else k.still += dt;
            gstAim(s, k, C); gstGape(s, k, C, dt);
            bool auto = k.t >= C.hang;
            if (!auto && (k.t < C.ready || k.still < C.still)) return;
            k.st = "fall"; k.t = 0; if (auto) s.gstAuto++; s.events.Add("gstdrop");
            return;
          }
          if (k.st == "fall") { gstGape(s, k, C, dt); if (k.t >= C.fall) { gstLand(s, k, C); k.st = "lie"; k.t = 0; } return; }
          if (k.st == "lie") { if (k.t >= C.lie) { k.st = "lift"; k.t = 0; s.events.Add("gstpick"); } return; }
          if (k.st == "lift") {
            if (k.t < C.lift) return;
            if (k.i == 0) gstLoose(s, k, C);
            k.i = (k.i + 1) % 3;
            if (k.n % 3 == 0) gstCome(s, k, C); else { k.st = "rest"; k.t = 0; k.at = s.t + C.every; }
            return;
          }
          if (k.st == "come") { if (k.t >= C.hand.wait) { k.st = "sweep"; k.t = 0; s.events.Add("gstsweep"); } return; }
          gstSweep(s, k, C, dt);
        }
    }
}
