// core.js: Летал во сне (C399): slmFair, slmSafe, slmArms, slmInput, slmBusy, slmNear, slmFly, slmLast, slmWake, slmTread, slmEnd, slumberStep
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
        // ---------- Летал во сне: he falls asleep in the thick of it, flies over the crowd, and the dream comes true ----------
        // `s.slumber` (see Slumber in State.cs): st 'rest' → 'yawn' → 'dream' → 'rise' (he is up, and so is his dream) → 'walk' → 'rest'. On a foe: `e.slmI` the dream that has trampled it, `e.slmT` till when it stands and stares
        static bool slmFair(Foe e) => craneFair(e) && e.hurl == null;
        public static bool slmSafe(Game s) => s.slumber != null && s.slumber.st != "rest" && s.slumber.st != "yawn";
        static double slmArms(Game s) => s.slumber != null && s.slumber.st == "dream" ? CONFIG.omen.slumber.arms : 1;   // his weapons doze off with him
        static Input slmInput(Game s, Input input) { var k = s.slumber; k.ix = Or(input.x, 0); k.iy = Or(input.y, 0); k.dash = input.dash; return new Input { x = 0, y = 0, dash = false }; }   // asleep: the stick leads his dream-self
        static bool slmBusy(Game s) {   // something carries him, or he is not himself: no time to sleep
          var h = s.hero;
          return h.fly != null || s.swap != null || s.gild != null || s.shackle != null || s.chmIn != null || h.tumT > 0 || h.pullT > 0 || s.wepT > 0 || uzdOn(s) || jstOn(s) || !mortarFree(s) || (s.sail != null && T(s.sail.ride)) || (s.kol != null && s.kol.R != null) || (s.crk != null && T(s.crk.on)) || s.knt != null || s.cuf != null || s.hdg != null;
        }
        static int slmNear(Slumber k, double x, double y, double R, int i0, int i1) {   // the point of the way nearest to x, y, if one is within R
          int b = -1; double bd = R * R;
          for (int i = i0; i < i1; i++) { double dx = x - k.px[i], dy = y - k.py[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; } }
          return b;
        }
        static void slmFly(Game s, Slumber k, CfgOmenSlumber C, double dt) {   // over the crowd, as light as only in a dream
          double m = Hypot(k.ix, k.iy), q = Min(1, dt * 8), w = m > 1 ? 1 / m : 1;
          k.ux += (k.ix * w - k.ux) * q; k.uy += (k.iy * w - k.uy) * q; k.v = Hypot(k.ux, k.uy);
          k.x = Max(k.bx - C.far[0], Min(k.bx + C.far[0], k.x + k.ux * C.speed * dt)); k.y = Max(k.by - C.far[1], Min(k.by + C.far[1], k.y + k.uy * C.speed * dt));
          if (Abs(k.ux) > 0.15) k.dir = k.ux < 0 ? -1 : 1;
          int n = k.px.Count; double d = Hypot(k.x - k.px[n - 1], k.y - k.py[n - 1]);
          if (d >= C.step) { k.px.Add(k.x); k.py.Add(k.y); s.slmWay += d; if (n % 9 == 0) s.events.Add("slmfly" + n / 9 % 4); }
          k.ct -= dt;
          if (k.ct <= 0) {   // how many are on it
            k.ct = 0.15; double on = 0; foreach (var e in s.enemies) if (slmFair(e) && slmNear(k, e.x, e.y + e.r * 0.6, C.w + e.r * 0.5, 0, k.px.Count) >= 0) on++;
            if (on > k.on && Floor(on / 5) > Floor(k.on / 5)) s.events.Add("slmmore"); k.on = on;
          }
        }
        static double slmLast(Slumber k, CfgOmenSlumber C) => Max(0.2, Min(C.run, k.px.Count * C.step / C.pace));   // how long the giant walks
        static void slmWake(Game s, Slumber k, CfgOmenSlumber C) {
          k.st = "rise"; k.t = 0; k.gi = 0; k.gx = k.px[0]; k.gy = k.py[0]; k.feet = 0; k.n = 0; k.ux = k.uy = k.v = 0;
          double T0 = s.t + C.rise + slmLast(k, C); foreach (var e in s.enemies) if (!e.boss && slmFair(e)) e.slmT = T0;   // they stare at what gets up
          addFx(s, new Fx { type = "slmwake", x = s.hero.x, y = s.hero.y, seed = k.id * 7 % 97, t = 0, life = 0.7 }); s.events.Add("slmwake");
        }
        static void slmTread(Game s, Slumber k, CfgOmenSlumber C, double dt) {   // the dream walks its way in its sleep
          int n = k.px.Count; double T0 = slmLast(k, C); int i0 = (int)Floor(k.gi); k.gi = Min(n, k.gi + n / T0 * dt);
          int i1 = Math.Max(i0 + 1, (int)Floor(k.gi)), i = Math.Min(n - 1, (int)Floor(k.gi)); var src = s.dmgSrc; double k0 = s.kills;
          if (Abs(k.px[i] - k.gx) > 0.4) k.dir = k.px[i] < k.gx ? -1 : 1; k.gx = k.px[i]; k.gy = k.py[i];
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (int z = 0; z < s.enemies.Count; z++) {
            var e = s.enemies[z];
            if (e.slmI == k.id || !slmFair(e)) continue;
            double y = e.y + e.r * 0.6; int j = slmNear(k, e.x, y, C.w + e.r * 0.5, i0, Math.Min(n, i1)); if (j < 0) continue;
            e.slmI = k.id; e.slmT = 0; k.n++; s.slmHits++; if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze * (e.elite ? 0.5 : 1));
            double x = e.x - k.px[j], v = y - k.py[j], d = Hypot(x, v), a = e.id * 2.4;
            damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : C.dmg * enemyHpMul(s) + e.maxHp * C.part, d > 0.5 ? x / d : Cos(a), d > 0.5 ? v / d : Sin(a), e.boss ? 0 : e.elite ? C.kb * 0.4 : C.kb);
          }
          s.dmgSrc = src; s.slmKills += s.kills - k0;
          double feet = Floor(k.gi * C.step / C.foot) + 1;
          if (feet > k.feet) { k.feet = feet; int p = Math.Min(n - 1, i + 1); double a = p > i ? Atan2(k.py[p] - k.gy, k.px[p] - k.gx) : i > 0 ? Atan2(k.gy - k.py[i - 1], k.gx - k.px[i - 1]) : 0; addFx(s, new Fx { type = "slmstep", x = k.gx, y = k.gy, k = feet % 2 > 0 ? 1 : -1, a = a, r = C.w, seed = feet, t = 0, life = 0.9 }); s.events.Add("slmstep" + (feet % 2 > 0 ? "1" : "0")); }
          if (k.gi >= n) slmEnd(s, k, C);
        }
        static void slmEnd(Game s, Slumber k, CfgOmenSlumber C) {   // the dream is over: how much has he grown?
          var h = s.hero; double g = Min(C.cap - s.slmGrew, Floor(k.n / C.per) * C.hp);
          s.slmBest = Max(s.slmBest, k.n); addFx(s, new Fx { type = "slmgone", x = k.gx, y = k.gy, k = k.dir, seed = k.id * 11 % 97, t = 0, life = 0.8 });
          if (g > 0) { s.slmGrew += g; recalcStats(s); if (h.hp > 0) h.hp = Min(h.maxHp, h.hp + g); addFx(s, new Fx { type = "slmgrow", x = h.x, y = h.y, n = g, t = 0, life = 1.2 }); s.events.Add("slmgrow"); }
          h.iframes = Max(h.iframes, C.grace); k.st = "rest"; k.t = 0; k.at = s.t + C.every; k.px = new List<double>(); k.py = new List<double>(); k.on = 0;
        }
        static void slumberStep(Game s, double dt) {
          var C = CONFIG.omen.slumber; var k = s.slumber; var h = s.hero;
          k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (slmFair(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need || h.hp <= 0 || slmBusy(s)) { k.at = s.t + 0.5; return; }
            k.st = "yawn"; k.t = 0; s.events.Add("slmyawn"); return;
          }
          if (k.st == "yawn") {
            if (k.t < C.yawn || h.dashT > 0) return;
            if (h.hp <= 0 || slmBusy(s)) { k.st = "rest"; k.at = s.t + 0.5; return; }
            k.st = "dream"; k.t = 0; k.id++; s.slmN++; k.bx = k.x = h.x; k.by = k.y = h.y + CONFIG.bog.foot; k.px = new List<double> { k.x }; k.py = new List<double> { k.y }; k.ux = k.uy = k.v = 0; k.ix = k.iy = 0; k.dash = false; k.on = 0; k.ct = 0; k.dir = h.facing < 0 ? -1 : 1;
            addFx(s, new Fx { type = "slmnod", x = h.x, y = h.y, seed = k.id * 7 % 97, t = 0, life = 0.7 }); s.events.Add("slmsleep"); return;
          }
          if (k.st == "dream") {
            slmFly(s, k, C, dt);
            bool soon = k.dash && k.t > C.early; if (soon) s.slmEarly++;
            if (soon || k.t >= C.t || h.hp <= 0 || slmBusy(s)) slmWake(s, k, C);
            else if (Floor(k.t / 1.3) != Floor((k.t - dt) / 1.3)) s.events.Add("slmsnore");
            return;
          }
          if (k.st == "rise") { if (k.t >= C.rise) { k.st = "walk"; k.t = 0; } return; }
          slmTread(s, k, C, dt);
        }
    }
}
