// core.js lines 1858–2245: map events: meteors, the cave-in, gas, the crystal vein, the hot spring, geysers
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
        internal static void meteorSystem(Game s, double dt)
        {
          var M = CONFIG.meteor; var h = s.hero;
          if (!s.raining && s.t >= s.rainT) {
            s.rainT = s.t + M.every;
            if (s.finale && !s.endless) return;
            s.raining = true; s.rainEnd = s.t + M.dur; s.rainAcc = 0.6; s.rainHit = false;
            s.events.Add("rain");
          }
          if (!s.raining) return;
          if (s.t >= s.rainEnd) {
            s.raining = false; s.rains++;
            if (!s.rainHit) s.rainsDry++;
            s.events.Add("rainend");
            return;
          }
          s.rainAcc += dt * M.rate;
          while (s.rainAcc >= 1) {
            s.rainAcc -= 1;
            double x = double.NaN; double y = double.NaN;
            var fy = h.y + CONFIG.bog.foot;   // stones land where the feet are
            if (s.rng() < M.aim) {
              var go = h.moving ? CONFIG.hero.speed * s.stats.speed * M.lead : 0;
              x = h.x + h.dirX * go + (s.rng() - 0.5) * 18; y = fy + h.dirY * go + (s.rng() - 0.5) * 12;
            } else {
              var a = s.rng() * PI * 2; var d = 18 + s.rng() * M.spread;
              x = h.x + Cos(a) * d; y = fy + Sin(a) * d * 0.8;
            }
            s.hazards.Add(new Hazard { kind = "meteor", x = x, y = y, vx = 0, vy = 0, r = M.r, dmg = M.hurt, t = 0, life = M.fall, seed = s.rng() });
          }
        }

        // a stone lands: hurts whoever stands inside the marked oval, then smoulders
        internal static void meteorLand(Game s, Hazard z)
        {
          var M = CONFIG.meteor; var h = s.hero;
          var dx = (h.x - z.x) / (z.r + h.r * 0.5); var dy = (h.y + CONFIG.bog.foot - z.y) / ((z.r + h.r * 0.5) * 0.62);
          if (dx * dx + dy * dy < 1 && h.iframes <= 0) { hurtHero(s, drakeShell(s, z.dmg), "meteor"); s.rainHit = true; }
          var src = s.dmgSrc;
          s.dmgSrc = null;                              // not a weapon: stays out of the damage report
          forEnemiesNear(s, z.x, z.y, z.r, e => {
            var q = Or(Hypot(e.x - z.x, e.y - z.y), 1);
            damageEnemy(s, e, M.foe, (e.x - z.x) / q, (e.y - z.y) / q, 70);
          });
          s.dmgSrc = src;
          s.hazards.Add(new Hazard { kind = "ember", x = z.x, y = z.y, vx = 0, vy = 0, r = M.ember.r, dmg = M.ember.dmg, t = 0, life = M.ember.life, seed = z.seed, by = "meteor" });
          addFx(s, new Fx { type = "ring", x = z.x, y = z.y, r = z.r * 1.1, c = "#ffa030", t = 0, life = 0.4 });
          for (int i = 0; i < 6; i++) {
            var a = (double)i / 6 * PI * 2 + z.seed * 6; var v = 30 + s.rng() * 40;
            addFx(s, new Fx { type = "spark", x = z.x, y = z.y - 2, vx = Cos(a) * v, vy = Sin(a) * v * 0.6 - 35, c = T(i % 2) ? "#ffa030" : "#ffe890", t = 0, life = 0.45 + s.rng() * 0.3 });
          }
          s.events.Add(Hypot(h.x - z.x, h.y - z.y) < M.near ? "meteornear" : "meteor");
        }

        // Обвал (maps with `cavein`): the roof cracks over where the hero is heading, then comes down on whoever is still there
        // and leaves a heap of rock to go round. Not during the Dusk Lord's finale.
        internal static void caveSystem(Game s, double dt)
        {
          var C = CONFIG.cavein; var h = s.hero;
          if (T(s.mounds.Count)) {
            for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; m.t += dt; }
            if (s.mounds.Exists(m => m.t >= m.life)) s.mounds = s.mounds.FindAll(m => m.t < m.life);
          }
          if (!T(s.cave) && s.t >= s.caveT) {
            s.caveT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var go = h.moving ? CONFIG.hero.speed * s.stats.speed * C.lead : 0; var a = s.rng() * PI * 2; var o = s.rng() * C.off;
            s.cave = new Cave { x = h.x + h.dirX * go + Cos(a) * o, y = h.y + CONFIG.bog.foot + h.dirY * go + Sin(a) * o * C.squash, r = C.r, t = 0, life = C.warn, seed = s.rng() };
            s.events.Add("caveup");
          }
          var c = s.cave;
          if (!T(c)) return;
          c.t += dt;
          if (c.t >= c.life) { s.cave = null; caveLand(s, c); }
        }

        // the roof comes down: hurts the hero and crushes the foes inside the oval, then the heap settles there
        internal static void caveLand(Game s, /*?*/ Cave c)
        {
          var C = CONFIG.cavein; var h = s.hero;
          bool inside(double x, double y, double pad)
          {
            var dx = (x - c.x) / (c.r + pad); var dy = (y - c.y) / ((c.r + pad) * C.squash);
            return dx * dx + dy * dy < 1;
          }
          if (inside(h.x, h.y + CONFIG.bog.foot, h.r * 0.5) && h.iframes <= 0) { hurtHero(s, C.hurt, "cavein"); s.caveHits++; }
          var k0 = s.kills; var src = s.dmgSrc;
          s.dmgSrc = null;                              // not a weapon: stays out of the damage report
          forEnemiesNear(s, c.x, c.y, c.r, e => {
            if (!inside(e.x, e.y, e.r * 0.5)) return;
            var q = Or(Hypot(e.x - c.x, e.y - c.y), 1);
            damageEnemy(s, e, C.foe, (e.x - c.x) / q, (e.y - c.y) / q, 90);
          });
          s.dmgSrc = src;
          s.caves++; s.caveEv = s.kills - k0; s.caveKills += s.caveEv; s.caveBest = Max(s.caveBest, s.caveEv);
          s.mounds.Add(new Mound { x = c.x, y = c.y, r = C.mound.r, t = 0, life = C.mound.life, seed = c.seed });
          addFx(s, new Fx { type = "ring", x = c.x, y = c.y, r = c.r * 1.05, c = "#c8b8e8", t = 0, life = 0.5 });
          for (int i = 0; i < 10; i++) {   // a cloud of dust over the whole oval
            var a = (double)i / 10 * PI * 2 + c.seed * 6; var d = c.r * (0.25 + 0.6 * ((i * 7) % 10) / 10);
            addFx(s, new Fx { type = "puff", x = c.x + Cos(a) * d, y = c.y + Sin(a) * d * C.squash, r = 7 + (i % 3) * 2, t = 0, life = 0.6 + (i % 4) * 0.1 });
          }
          for (int i = 0; i < 10; i++) {   // and chips of rock and crystal flying off the heap
            var a = (double)i / 10 * PI * 2 + c.seed * 3; var v = 40 + s.rng() * 50;
            addFx(s, new Fx { type = "spark", x = c.x, y = c.y - 4, vx = Cos(a) * v, vy = Sin(a) * v * 0.6 - 40, c = T(i % 3) ? "#6a6480" : "#c8a8ff", t = 0, life = 0.5 + s.rng() * 0.3 });
          }
          s.events.Add(Hypot(h.x - c.x, h.y - c.y) < C.near ? "cavein" : "caveinfar");
        }

        // Гремучий газ (maps with `gas`): clouds of firedamp seep up round the hero and drift. A blow on a foe standing in
        // one lights it (gasSpark, from damageEnemy); the flame runs through it and it bursts (gasBoom). Not during the finale.
        internal static bool gasInside(/*?*/ GasCloud c, double x, double y, double pad)
        {
          var C = CONFIG.gas; var R = c.r * C.reach + pad; var dx = (x - c.x) / R; var dy = (y - c.y) / (R * C.squash);
          return dx * dx + dy * dy < 1;
        }
        internal static void gasSystem(Game s, double dt)
        {
          var C = CONFIG.gas; var h = s.hero;
          if (s.t >= s.gasT) {
            s.gasT = s.t + C.every;
            if (!(s.finale && !s.endless)) {
              var a0 = s.rng() * PI * 2; var fy = h.y + CONFIG.bog.foot;
              for (int i = 0; i < C.n; i++) {
                double x = 0; double y = 0;
                for (int k = 0; k < 6; k++) {   // spread round the hero, clear of the other clouds
                  var a = a0 + (i + s.rng() * 0.6 - 0.3) * PI * 2 / C.n; var d = C.dist[0] + s.rng() * (C.dist[1] - C.dist[0]);
                  x = h.x + Cos(a) * d; y = fy + Sin(a) * d * C.squash;
                  if (!s.gas.Exists(o => Hypot(o.x - x, (o.y - y) / C.squash) < C.gap)) break;
                }
                var da = s.rng() * PI * 2;
                s.gas.Add(new GasCloud { id = ++s.gasN, x = x, y = y, r = C.r, t = 0, life = C.life, vx = Cos(da) * C.drift, vy = Sin(da) * C.drift * C.squash, lit = false, fuse = 0, sx = x, sy = y, seed = s.rng() });
              }
              s.gasUps++;
              s.events.Add("gasup");
            }
          }
          if (!T(s.gas.Count)) return;
          for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
            if (c.lit) c.fuse -= dt;
          }
          for (var (l_c, i_c) = (new List<GasCloud>(s.gas), 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (c.lit && c.fuse <= 0) gasBoom(s, c); }
          if (s.gas.Exists(c => c.t >= c.life && !c.lit)) s.gas = s.gas.FindAll(c => c.t < c.life || c.lit);
        }
        // a blow lands on a foe: a cloud it stands in catches (once grown in, not while thinning away)
        internal static void gasSpark(Game s, Foe e)
        {
          var C = CONFIG.gas;
          for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
            if (c.lit || c.t < C.rise * 0.5 || c.t > c.life - C.fade * 0.5 || !gasInside(c, e.x, e.y, 0)) continue;
            c.lit = true; c.fuse = c.fuse0 = C.fuse; c.sx = e.x; c.sy = e.y;
            s.events.Add("gaslit");
          }
        }
        // the burst: hurts the hero if he is still inside, throws out and wounds every foe in it, lights the clouds it touches
        internal static void gasBoom(Game s, /*?*/ GasCloud c)
        {
          var C = CONFIG.gas; var h = s.hero;
          s.gas = s.gas.FindAll(o => o != c);
          if (gasInside(c, h.x, h.y + CONFIG.bog.foot, h.r * 0.5) && h.iframes <= 0 && !(h.dashT > 0)) { hurtHero(s, C.hurt, "gas"); s.gasHits++; s.events.Add("gashit"); }
          var k0 = s.kills; var src = s.dmgSrc;
          s.dmgSrc = null;                              // not a weapon: stays out of the damage report
          forEnemiesNear(s, c.x, c.y, c.r * C.reach + 8, e => {
            if (!gasInside(c, e.x, e.y, e.r * 0.5)) return;
            var q = Or(Hypot(e.x - c.x, e.y - c.y), 1);
            damageEnemy(s, e, C.foe, (e.x - c.x) / q, (e.y - c.y) / q, C.kb);
          });
          s.dmgSrc = src;
          for (var (l_o, i_o) = (s.gas, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (!o.lit && Hypot(o.x - c.x, (o.y - c.y) / C.squash) < (o.r + c.r) * 0.95) {   // the fire leaps on
            var q = c.r / (o.r + c.r);
            o.lit = true; o.fuse = o.fuse0 = C.chain; o.sx = c.x + (o.x - c.x) * q; o.sy = c.y + (o.y - c.y) * q;
          } }
          s.gasBooms++; s.gasEv = s.kills - k0; s.gasKills += s.gasEv; s.gasBest = Max(s.gasBest, s.gasEv);
          addFx(s, new Fx { type = "gasboom", x = c.x, y = c.y, r = c.r * C.reach, seed = c.seed, t = 0, life = 0.55 });
          for (int i = 0; i < 8; i++) {   // smoke rolling off it
            var a = (double)i / 8 * PI * 2 + c.seed * 6; var d = c.r * (0.3 + 0.5 * ((i * 5) % 8) / 8);
            addFx(s, new Fx { type = "puff", x = c.x + Cos(a) * d, y = c.y + Sin(a) * d * C.squash, r = 6 + (i % 3) * 2, t = 0, life = 0.7 + (i % 4) * 0.1, smoke = true });
          }
          for (int i = 0; i < 12; i++) {   // and burning flecks flung out
            var a = (double)i / 12 * PI * 2 + c.seed * 3; var v = 50 + ((i * 7) % 12) * 5;
            addFx(s, new Fx { type = "spark", x = c.x, y = c.y - 4, vx = Cos(a) * v, vy = Sin(a) * v * 0.6 - 30, c = T(i % 3) ? "#ffb040" : "#fff0a0", t = 0, life = 0.45 + ((i * 3) % 5) * 0.06 });
          }
          s.events.Add(Hypot(h.x - c.x, h.y + CONFIG.bog.foot - c.y) < C.near ? "gasboom" : "gasboomfar");
        }

        // Самоцветная жила (maps with `vein`): a crystal vein pushes up out of the floor near the hero. It is solid; it lies in the
        // grid beside the lanterns, so a weapon's blow knocks a crystal out of it (one every `rest` s), and so does the hero
        // standing against it, one every `dig` s. The last crystal is its heart. After `life` s it sinks with what is left
        internal static bool veinIn(Foe v, double x, double y, double pad)
        {
          var C = CONFIG.vein;
          return Hypot(x - v.x, (y - v.y) / C.squash) < C.r + pad;
        }
        internal static bool veinPush(Game s, Body o, double foot, double pad)
        {
          var v = s.vein; var C = CONFIG.vein;
          if (!T(v) || v.dead || v.t < C.rise * 0.5) return false;
          var R = C.r + pad; var dx = o.x - v.x; var dy = (o.y + foot - v.y) / C.squash; var d2 = dx * dx + dy * dy;
          if (d2 >= R * R) return false;
          if (d2 < 1e-6) { o.x = v.x + R; return true; }
          var k = R / Sqrt(d2);
          o.x = v.x + dx * k; o.y = v.y - foot + dy * k * C.squash;
          return true;
        }
        internal static void veinChip(Game s, Foe v, string how)
        {   // `how`: 'hit' (a weapon's blow) or 'dig' (the hero against it)
          var C = CONFIG.vein;
          if (v.dead || v.left <= 0 || v.t < C.rise) return;
          if (how == "hit") { if (s.t - v.restAt < C.rest) return; v.restAt = s.t; }
          v.left--; v.chips++; s.veinChips++;
          if (how == "dig") s.veinDug++;
          var heart = v.left == 0; double @base = Max(1, Round(CONFIG.xpForLevel(s.level) * C.xp)); var val = heart ? @base * C.heart : @base;
          double u(double k) => bogHash(s.bogSeed, 3100 + v.n * 61 + v.chips, k); var a = u(0) * PI * 2; var d = C.r + C.fling[0] + u(1) * (C.fling[1] - C.fling[0]);
          var gx = v.x + Cos(a) * d; var gy = v.y + Sin(a) * d * C.squash;
          dropGem(s, gx, gy, val); s.veinXp += val;
          addFx(s, new Fx { type = "veinchip", x = v.x, y = v.y, tx = gx, ty = gy, heart = heart, dig = how == "dig", t = 0, life = heart ? 0.6 : 0.35 });
          if (heart) {   // its heart out: the vein crumbles
            v.dead = true; v.end = "done"; s.veinDone++; s.veinBest = Max(s.veinBest, v.chips);
            addFx(s, new Fx { type = "veinheart", x = v.x, y = v.y, seed = v.seed, t = 0, life = C.sink });
            s.events.Add("veinheart");
          } else s.events.Add("veinchip");
        }
        internal static void veinSystem(Game s, double dt)
        {
          var C = CONFIG.vein; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.t >= s.veinT) {
            s.veinT = s.t + C.every;
            if (!(s.finale && !s.endless) && !T(s.vein)) {
              var n = ++s.veinN;
              var x = h.x; var y = h.y + foot;
              for (int j = 0; j < 6; j++) {   // a spot clear of fallen rock
                double u(double k) => bogHash(s.bogSeed, 3000 + n * 7 + j, k); var a = u(0) * PI * 2; var d = C.dist[0] + u(1) * (C.dist[1] - C.dist[0]);
                x = h.x + Cos(a) * d; y = h.y + foot + Sin(a) * d * C.squash;
                if (!s.mounds.Exists(m => Hypot(x - m.x, (y - m.y) / C.squash) < m.r + C.r + 8)) break;
              }
              s.vein = new Foe { id = s.nextId++, prop = true, vein = true, n = n, x = x, y = y, r = C.r, t = 0, left = C.n, chips = 0, restAt = -1e9, digT = 0, digging = false, end = null, endT = 0, dead = false, hid = true, seed = bogHash(s.bogSeed, 3000 + n * 7, 5) };
              addFx(s, new Fx { type = "veinrise", x = x, y = y, seed = s.vein.seed, t = 0, life = C.rise + 0.5 });
              s.events.Add("veinup");
            }
          }
          var v = s.vein;
          if (!T(v)) return;
          v.t += dt; v.hid = v.t < C.rise * 0.5;   // not in the grid till it is half out of the floor
          if (T(v.end)) { if ((v.endT += dt) >= C.sink) s.vein = null; return; }
          if (v.t >= C.life) {   // it sinks back with what is left in it
            v.dead = true; v.end = "sink"; s.veinLost += v.left; s.veinBest = Max(s.veinBest, v.chips);
            addFx(s, new Fx { type = "veinsink", x = v.x, y = v.y, t = 0, life = C.sink });
            s.events.Add("veingone");
            return;
          }
          v.digging = v.t >= C.rise && h.hp > 0 && !s.over && !(h.dashT > 0) && !T(h.fly) && veinIn(v, h.x, h.y + foot, h.r + C.reach);
          if (v.digging) { if ((v.digT += dt) >= C.dig) { v.digT -= C.dig; veinChip(s, v, "dig"); } }
          else v.digT = 0;
        }
        // Старая штольня (maps with `shaft`): two old shaft mouths break open, one near the hero, the other well beyond it, away
        // from the crowd round him. A hero whose feet reach a mouth drops in and runs underground to the other (out of reach of
        // every blow, the stick and the dash waiting), climbs out beyond it and rock bursts out after him. Placed by a hash of the
        // run's seed, not s.rng: a run that never steps in plays as before
        internal static bool shaftIn(double x0, double y0, double x, double y, double pad)
        {
          var C = CONFIG.shaft;
          return Hypot(x - x0, (y - y0) / C.squash) < C.r + pad;
        }
        internal static void shaftFall(Game s, Shaft m)
        {   // the timbers give and both mouths fall in
          m.end = true; m.endT = 0;
          if (!T(m.trips)) s.shaftUnused++;
          addFx(s, new Fx { type = "shaftfall", x = m.ax, y = m.ay, seed = m.seed, t = 0, life = CONFIG.shaft.fall + 0.4 });
          addFx(s, new Fx { type = "shaftfall", x = m.bx, y = m.by, seed = (m.seed + 0.5) % 1, t = 0, life = CONFIG.shaft.fall + 0.4 });
          s.events.Add("shaftfall");
        }
        internal static void shaftBurst(Game s, Shaft m, double x, double y)
        {   // rock bursts out of the mouth he climbed from: every foe near it struck and thrown off
          var C = CONFIG.shaft; var cx = x; var cy = y - CONFIG.bog.foot; var hit = new List<Foe>();
          forEnemiesNear(s, cx, cy, C.burst, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && !T(e.blink)) hit.Add(e); });
          var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_e, i_e) = (hit, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            double dx = e.x - cx, dy = e.y - cy, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
            s.shaftHits++;
            if (e.dead) s.shaftKills++;
          }
          s.dmgSrc = src;
          addFx(s, new Fx { type = "shaftburst", x = x, y = y, seed = (m.seed + m.trips * 0.37) % 1, t = 0, life = 0.6 });
        }
        internal static void shaftSystem(Game s, double dt)
        {
          var C = CONFIG.shaft; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.t >= s.shaftT) {
            s.shaftT = s.t + C.every;
            if (!(s.finale && !s.endless) && s.shaft == null) {
              var n = ++s.shaftN; double u(double j) => bogHash(s.bogSeed, 3400 + n * 11, j);
              double cx = 0, cy = 0, k = 0;   // the far mouth lies the way from the middle of the crowd to the hero, turned a little
              forEnemiesNear(s, h.x, h.y, C.crowd, e => { if (!e.prop && !e.sleep) { cx += e.x; cy += e.y; k++; } });
              var away = T(k) && Hypot(h.x - cx / k, h.y - cy / k) > 1 ? Atan2(h.y - cy / k, h.x - cx / k) : u(0) * PI * 2;
              double a0 = u(1) * PI * 2, d0 = C.near[0] + u(2) * (C.near[1] - C.near[0]);
              double ax = h.x + Cos(a0) * d0, ay = h.y + foot + Sin(a0) * d0 * C.squash;
              double a1 = away + (u(3) - 0.5) * 2 * C.turn, d1 = C.far[0] + u(4) * (C.far[1] - C.far[0]);
              s.shaft = new Shaft { n = n, ax = ax, ay = ay, bx = ax + Cos(a1) * d1, by = ay + Sin(a1) * d1, t = 0, trips = 0, ride = null, cd = 0, end = false, endT = 0, seed = u(5) };
              addFx(s, new Fx { type = "shaftopen", x = ax, y = ay, seed = s.shaft.seed, t = 0, life = C.rise + 0.5 });
              addFx(s, new Fx { type = "shaftopen", x = s.shaft.bx, y = s.shaft.by, seed = (s.shaft.seed + 0.5) % 1, t = 0, life = C.rise + 0.5 });
              s.events.Add("shaftup");
            }
          }
          var m = s.shaft;
          if (m == null) return;
          m.t += dt;
          if (m.end) { if ((m.endT += dt) >= C.fall) s.shaft = null; return; }
          if (m.cd > 0) m.cd -= dt;
          var R = m.ride;
          if (R != null) {   // underground: carried straight on to the other mouth
            R.t += dt;
            var q = Min(1, R.t / R.dur);
            h.x = R.x0 + (R.x1 - R.x0) * q; h.y = R.y0 + (R.y1 - R.y0) * q - foot;
            if (q < 1) return;
            h.x = R.x1 + R.dx * C.step; h.y = R.y1 + R.dy * C.step - foot;   // he climbs out a step beyond the mouth
            m.ride = null; m.cd = C.again; m.trips++; s.shaftTrips++;
            shaftBurst(s, m, R.x1, R.y1);
            s.events.Add("shaftout");
            if (m.trips >= C.trips) shaftFall(s, m);
            return;
          }
          if (m.t >= C.life) { shaftFall(s, m); return; }
          if (m.t < C.rise || m.cd > 0 || h.hp <= 0 || s.over || h.fly != null || T(s.shackle) || h.pullT > 0 || h.snareT > 0 || s.ropeT > 0) return;
          var fy = h.y + foot; var i = shaftIn(m.ax, m.ay, h.x, fy, 0) ? 0 : shaftIn(m.bx, m.by, h.x, fy, 0) ? 1 : -1;
          if (i < 0) return;
          double x0 = T(i) ? m.bx : m.ax, y0 = T(i) ? m.by : m.ay, x1 = T(i) ? m.ax : m.bx, y1 = T(i) ? m.ay : m.by, D = Or(Hypot(x1 - x0, y1 - y0), 1);
          m.ride = new ShaftRide { from = i, t = 0, dur = D / C.speed, x0 = x0, y0 = y0, x1 = x1, y1 = y1, dx = (x1 - x0) / D, dy = (y1 - y0) / D };
          h.x = x0; h.y = y0 - foot; h.dashT = 0; h.vx = h.vy = 0; h.slip = 0;
          addFx(s, new Fx { type = "shaftdive", x = x0, y = y0, t = 0, life = 0.45 });
          s.events.Add("shaftin");
        }
        // Призрачный караван (maps with `caravan`): a ghost caravan walks past the hero on a level lane, from beyond one edge of
        // the view to beyond the other. The ghosts let the hero through but not the crowd. The hero walking into a laden camel
        // knocks a bundle off it, one every `brush` s; weapons pass through ghosts. Placed, and its loot drawn, by a hash of the
        // run's seed, not s.rng
        internal static bool caravanIn(Camel c, double x, double y, double pad)
        {
          var C = CONFIG.caravan;
          return Hypot(x - c.x, (y - c.y) / C.squash) < C.r + pad;
        }
        internal static bool caravanPush(Game s, Body o, double foot, double pad)
        {   // the camels and the halter ropes between them make one wall along the lane: a band as tall as a camel from the
            // first to the last, rounded off by their ellipses at the two ends
          var C = CONFIG.caravan; var v = s.caravan; var a = v.camels[0]; var b = v.camels[v.camels.Count - 1];
          var lo = Min(a.x, b.x); var hi = Max(a.x, b.x); var R = C.r + pad; var dy = (o.y + foot - v.y) / C.squash;
          if (o.x >= lo && o.x <= hi) {
            if (Abs(dy) >= R) return false;
            o.y = v.y + (dy < 0 ? -R : R) * C.squash - foot;
            return true;
          }
          var c = (o.x < lo) == (a.x < b.x) ? a : b; var dx = o.x - c.x; var d2 = dx * dx + dy * dy;
          if (d2 >= R * R) return false;
          var k = R / Sqrt(d2);
          o.x = c.x + dx * k; o.y = v.y + dy * k * C.squash - foot;
          return true;
        }
        internal static void caravanKnock(Game s, Camel c)
        {   // the hero walked into it: a bundle falls off
          var C = CONFIG.caravan; var v = s.caravan;
          if (v == null || v.end || c.packs <= 0) return;
          c.packs--; v.knocked++; s.caravanPacks++; c.knockAt = s.t;
          double u(double k) => bogHash(s.bogSeed, 3300 + v.n * 97 + v.knocked, k);
          var a = u(0) * PI * 2; var d = C.r + C.fling[0] + u(1) * (C.fling[1] - C.fling[0]);
          var x = c.x + Cos(a) * d; var y = c.y + Sin(a) * d * C.squash; var foot = CONFIG.bog.foot;
          double tot = 0; foreach (var l in C.loot) tot += l._1;
          var r = u(2) * tot; var kind = C.loot[0]._0;
          foreach (var l in C.loot) { if ((r -= l._1) < 0) { kind = l._0; break; } }
          if (kind == "gem") { var val = Max(1, Round(CONFIG.xpForLevel(s.level) * C.gem)); dropGem(s, x, y - foot, val); s.caravanXp += val; }
          else if (kind == "coin") { var g = C.coin[0] + Floor(u(3) * (C.coin[1] - C.coin[0] + 1)); s.pickups.Add(new Pickup { kind = "coin", x = x, y = y - foot, v = g }); s.caravanGold += g; }
          else { s.pickups.Add(new Pickup { kind = "potion", x = x, y = y - foot }); s.caravanPotions++; }
          addFx(s, new Fx { type = "packdrop", x = c.x, y = c.y, tx = x, ty = y, kind = kind, seed = u(4), t = 0, life = 0.45 });
          if (v.knocked >= v.total) { s.caravanFull++; s.events.Add("caravanfull"); } else s.events.Add("caravanpack");
        }
        internal static void caravanSystem(Game s, double dt)
        {
          var C = CONFIG.caravan; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.t >= s.caravanT) {
            s.caravanT = s.t + C.every;
            if (!(s.finale && !s.endless) && s.caravan == null) {
              var n = ++s.caravanN;
              double u(double k) => bogHash(s.bogSeed, 3200 + n * 13, k);
              double dir = u(0) < 0.5 ? 1 : -1; var side = (u(1) < 0.5 ? -1 : 1) * (C.side[0] + u(2) * (C.side[1] - C.side[0]));
              var x0 = h.x - dir * (s.view.w / 2 + C.@out); var y = h.y + foot + side; var camels = new List<Camel>();
              for (int i = 0; i < C.n; i++) camels.Add(new Camel { i = i, x = x0 - dir * i * C.gap, y = y, packs = C.packs, knockAt = -1e9, dead = false });
              s.caravan = new Caravan { n = n, dir = dir, x0 = x0, y = y, t = 0, D = s.view.w + 2 * C.@out + (C.n - 1) * C.gap, camels = camels, knocked = 0, total = C.n * C.packs, brushT = 0, brushing = false, end = false, endT = 0, bellT = 0, seed = u(3) };
              s.events.Add("caravanup");
            }
          }
          var v = s.caravan;
          if (v == null) return;
          v.t += dt;
          if (v.end) { if ((v.endT += dt) >= C.fade) s.caravan = null; return; }
          var lead = v.x0 + v.dir * C.speed * v.t;
          foreach (var c in v.camels) c.x = lead - v.dir * c.i * C.gap;
          if (C.speed * v.t >= v.D) {   // past the far edge: the ghosts fade with what they still carry
            v.end = true;
            foreach (var c in v.camels) { c.dead = true; s.caravanLost += c.packs; }
            s.caravanBest = Max(s.caravanBest, v.knocked);
            s.events.Add("caravangone");
            return;
          }
          Camel at = null;   // the hero walking into a camel knocks a bundle off it
          if (h.hp > 0 && !s.over && !(h.dashT > 0) && !T(h.fly)) foreach (var c in v.camels) if (c.packs > 0 && caravanIn(c, h.x, h.y + foot, h.r + C.reach)) { at = c; break; }
          v.brushing = at != null;
          if (at != null) { if ((v.brushT += dt) >= C.brush) { v.brushT -= C.brush; caravanKnock(s, at); } }
          else v.brushT = 0;
          if ((v.bellT -= dt) <= 0) {   // the lead camel's bell, while some camel is in view
            v.bellT = C.bell;
            if (v.camels.Exists(c => Abs(c.x - h.x) < s.view.w / 2 + 10 && Abs(c.y - h.y) < s.view.h / 2 + 10)) s.events.Add("caravanbell");
          }
        }
        // Горячий источник (maps with `hotspring`): a hot spring breaks out of the snow near the hero, steams a while and ices
        // over. The hero standing in it heals and his frozen hands thaw; ice-born foes that wade in melt. Placed by a hash of the
        // run's seed, not s.rng
        internal static bool springIn(Spring v, double x, double y)
        {
          var C = CONFIG.hotspring;
          return Hypot(x - v.x, (y - v.y) / C.squash) < C.r;
        }
        internal static double springWarm(Spring v)
        {
          var C = CONFIG.hotspring;
          return v.t < C.open ? 0 : v.t > C.life - C.fade ? Max(0, (C.life - v.t) / C.fade) : 1;
        }
        internal static void springSystem(Game s, double dt)
        {
          var C = CONFIG.hotspring; var h = s.hero; var foot = CONFIG.bog.foot;
          if (s.t >= s.springT) {
            s.springT = s.t + C.every;
            if (!(s.finale && !s.endless) && !T(s.spring)) {
              var n = ++s.springN; Func<double, double> u = j => bogHash(s.bogSeed, 2700 + n, j); var a = u(0) * PI * 2; var d = C.dist[0] + u(1) * (C.dist[1] - C.dist[0]);
              s.spring = new Spring { n = n, x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d * C.squash, t = 0, seed = u(2), meltAt = 0, @in = false, healAt = 0, left = C.pool };
              addFx(s, new Fx { type = "springopen", x = s.spring.x, y = s.spring.y, seed = s.spring.seed, t = 0, life = C.open });
              s.events.Add("springup");
            }
          }
          var v = s.spring;
          if (!T(v)) return;
          v.t += dt;
          if (v.t >= C.life) {   // iced over: gone
            addFx(s, new Fx { type = "springfreeze", x = v.x, y = v.y, seed = v.seed, t = 0, life = 0.9 });
            s.spring = null; s.events.Add("springgone");
            return;
          }
          var warm = springWarm(v);
          if (warm <= 0) return;
          var inside = h.hp > 0 && !s.over && !T(h.fly) && springIn(v, h.x, h.y + foot);
          if (inside && !v.@in) { s.events.Add("springin"); addFx(s, new Fx { type = "springsplash", x = h.x, y = h.y + foot, t = 0, life = 0.5 }); }
          v.@in = inside;
          if (inside) {
            var hp0 = h.hp; h.hp = Min(h.maxHp, h.hp + Min(v.left, C.heal * warm * dt));
            v.left -= h.hp - hp0; s.springHeal += h.hp - hp0; s.springTime += dt;
            if (v.left <= 1e-6 && v.t < C.life - C.fade) { v.left = 0; v.t = C.life - C.fade; s.events.Add("springspent"); }   // all its warmth given: it ices over
            if (h.hp > hp0 && s.t >= v.healAt) { v.healAt = s.t + 0.45; addFx(s, new Fx { type = "springheal", x = h.x, y = h.y, t = 0, life = 0.8 }); }
            if (s.numbT > 0) {   // Ледяная ворожея's frost leaves the hands
              double k = Min(s.numbT, C.thaw * warm * dt);
              s.numbT -= k; s.springThaw += k;
              if (s.numbT <= 1e-9) { s.numbT = 0; s.events.Add("numbend"); }
            }
          }
          if (s.t >= v.meltAt) {   // the foes that wade in are slowed; the ice-born melt
            v.meltAt = s.t + C.tick;
            var src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
            forEnemiesNear(s, v.x, v.y, C.r + 10, e => {
              if (e.dead || e.boss || e.prop || e.sleep || e.under || T(e.illusion)) return;
              var D = ENEMIES[e.type]; var frost = Has(C.frost, e.type);
              if (!springIn(v, e.x, e.y + e.r * 0.5) || !frost && (D.@float || T(D.dive) || D.ghost)) return;   // fliers and spirits stay dry; an ice wisp melts in the steam
              if (!frost) { e.slowT = Max(Or(e.slowT, 0), C.slow); e.slowBy = "steam"; s.springSlowed++; return; }
              damageEnemy(s, e, C.melt * warm, 0, 0, 0);
              s.springMelt++;
              if (e.dead) s.springKills++;
              addFx(s, new Fx { type = "puff", x = e.x, y = e.y - 2, r = 3, t = 0, life = 0.5 });
            });
            s.dmgSrc = src;
          }
        }

        // Гейзеры (maps with `geyser`): vents crack open round the hero and blow in turn. The steam scalds and flings the foes on a
        // vent; the hero on one is thrown over the crowd (the dash's flight at the geyser's speed, untouchable) and lands with a
        // thud that knocks the foes round him back. Placed by a hash of the run's seed, not s.rng
        internal static GeyserPhase geyserPhase(Geyser v)
        {   // where a vent is in its round: k (which blow), q (s into it); tell, then blow, then rest
          var C = CONFIG.geyser; var local = v.t - v.start;
          if (local < 0) return null;
          double k = Floor(local / C.cycle); var q = local - k * C.cycle;
          if (v.start + k * C.cycle + C.tell + C.blow > C.life) return null;   // no blow that would outlast the vent
          return new GeyserPhase { k = k, q = q, tell = q < C.tell, blow = q >= C.tell && q < C.tell + C.blow };
        }
        internal static void geyserSystem(Game s, double dt)
        {
          var C = CONFIG.geyser; var h = s.hero; var foot = CONFIG.bog.foot;
          if (T(h.fly) && !h.fly.mortar && !h.fly.swap && !h.fly.rug && !h.fly.league && !h.fly.chasm && !(h.dashT > 0)) geyserLand(s);
          if (s.t >= s.geyserT) {
            s.geyserT = s.t + C.every;
            if (!(s.finale && !s.endless)) {
              var n = ++s.geyserN; Func<double, double> u = j => bogHash(s.bogSeed, 2300 + n, j); var a0 = u(0) * PI * 2; var fy = h.y + foot;
              for (int i = 0; i < C.n; i++) {
                double x = 0; double y = 0;
                for (int k = 0; k < 6; k++) {   // spread round the hero, clear of each other
                  var a = a0 + (i + u(10 + i * 8 + k) * 0.6 - 0.3) * PI * 2 / C.n; var d = C.dist[0] + u(60 + i * 8 + k) * (C.dist[1] - C.dist[0]);
                  x = h.x + Cos(a) * d; y = fy + Sin(a) * d * C.squash;
                  if (!s.geysers.Exists(o => Hypot(o.x - x, (o.y - y) / C.squash) < C.gap)) break;
                }
                s.geysers.Add(new Geyser { id = n * 8 + i, x = x, y = y, t = 0, start = C.open + i * C.cycle / C.n, blows = 0, last = -1, told = -1, flung = -1, seed = u(120 + i) });
                addFx(s, new Fx { type = "geyseropen", x = x, y = y, seed = u(130 + i), t = 0, life = C.open });
              }
              s.events.Add("geyserup");
            }
          }
          if (!T(s.geysers.Count)) return;
          var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_v, i_v) = (s.geysers, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v];
            v.t += dt;
            var P = geyserPhase(v);
            if (!T(P)) continue;
            var near = Hypot(h.x - v.x, h.y + foot - v.y) < C.near;
            if (P.tell && v.told != P.k) { v.told = P.k; if (near) s.events.Add("geysertell"); }
            if (!P.blow) continue;
            if (v.last != P.k) {   // the column goes up
              v.last = P.k; v.blows++; s.geyserBlows++;
              addFx(s, new Fx { type = "geyserjet", x = v.x, y = v.y, seed = v.seed + P.k, t = 0, life = C.blow + 0.5 });
              s.events.Add(near ? "geyserblow" : "geyserfar");
            }
            // the hero on it is thrown, once a blow (not aboard, not already in the air, not dead)
            if (v.flung != P.k && !T(h.fly) && h.hp > 0 && !s.over && !(T(s.sail) && s.sail.ride && !T(s.sail.end))
                && Hypot(h.x - v.x, (h.y + foot - v.y) / C.squash) < C.r + h.r * 0.5) {
              v.flung = P.k;
              var dx = h.moving ? h.dirX : h.x - v.x; var dy = h.moving ? h.dirY : h.y + foot - v.y; double l = Hypot(dx, dy);
              if (l < 0.01) { dx = Or(h.facing, 1); dy = 0; l = 1; }
              h.dashX = dx / l; h.dashY = dy / l; h.dashT = C.air; h.fly = new HeroFly { v = C.fly / C.air, t0 = s.t, air = C.air };
              h.iframes = Max(h.iframes, C.air + 0.05); h.snareT = 0; h.pullT = 0;
              if (Abs(h.dashX) > 0.1) h.facing = h.dashX > 0 ? 1 : -1;
              s.geyserFlights++;
              s.events.Add("geyserfly");
            }
            // the foes on it are scalded and flung out (once a blow)
            forEnemiesNear(s, v.x, v.y, C.r + 12, e => {
              if (e.dead || e.prop || e.sleep || e.under || T(e.blink) || e.riseT > 0 || T(e.illusion) || e.gyHit == v.id * 1000 + P.k) return;
              var ex = e.x - v.x; var ey = e.y + e.r * 0.5 - v.y;
              if (Hypot(ex, ey / C.squash) >= C.r + e.r * 0.6) return;
              e.gyHit = v.id * 1000 + P.k;
              var q = Or(Hypot(ex, ey), 1); var nx = q > 0.5 ? ex / q : Cos(v.seed * 9 + P.k); var ny = q > 0.5 ? ey / q : Sin(v.seed * 9 + P.k);
              damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : C.foe, nx, ny, e.boss ? 0 : C.kb);
              s.geyserScalds++;
              if (e.dead) s.geyserKills++;
              else if (!e.boss) { e.tossAt = s.t; e.tossDur = C.toss; }
            });
          }
          s.dmgSrc = src;
          if (s.geysers.Exists(v => v.t >= C.life)) {
            for (var (l_v, i_v) = (s.geysers, 0); i_v < l_v.Count; i_v++) { var v = l_v[i_v]; if (v.t >= C.life) addFx(s, new Fx { type = "geyserclose", x = v.x, y = v.y, seed = v.seed, t = 0, life = 0.8 }); }
            s.geysers = s.geysers.FindAll(v => v.t < C.life);
          }
        }
        // he comes down: a ring of ash and a thud that throws the foes round him back
        internal static void geyserLand(Game s)
        {
          var C = CONFIG.geyser; var h = s.hero; var foot = CONFIG.bog.foot; var src = s.dmgSrc;
          h.fly = null;
          s.dmgSrc = null;
          forEnemiesNear(s, h.x, h.y + foot, C.land + 10, e => {
            if (e.dead || e.prop || e.sleep || e.under || T(e.blink) || e.riseT > 0) return;
            var ex = e.x - h.x; var ey = e.y - h.y; double q = Hypot(ex, ey);
            if (q >= C.land + e.r * 0.5) return;
            damageEnemy(s, e, C.landDmg, q > 0.5 ? ex / q : 1, q > 0.5 ? ey / q : 0, e.boss ? 0 : C.landKb);
            s.geyserLandHits++;
          });
          s.dmgSrc = src;
          addFx(s, new Fx { type = "geyserland", x = h.x, y = h.y + foot, r = C.land, t = 0, life = 0.5 });
          s.events.Add("geyserland");
        }

        // Ведьмин круг (maps with `fairy`): a ring of mushrooms grows near the hero; standing in it `need` s in all lights its
        // mushrooms one by one and wakes it: spores throw the foes round it back, the hero mends, a chest lies in its middle.
        // Placed by a hash of the run's seed, not s.rng, so a run that never wakes one plays out exactly as before
    }
}
