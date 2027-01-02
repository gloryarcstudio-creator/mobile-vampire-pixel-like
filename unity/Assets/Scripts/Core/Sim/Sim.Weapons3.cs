// core.js lines 5206–5997: weapons: the prism, orbit swing, runes, the raven, spores, souls, the thread, burns, flares, the hammer, trails, the idol, the disc; the shots in flight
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
        internal sealed class PrismForkK { public readonly double at = 0.45; public readonly double a = 0.4; }
        internal sealed class PrismK { public readonly double r = 9; public readonly double lift = 12; public readonly double spin = 1.7; public readonly double fade = 0.14; public readonly double min = 0.3; public readonly double kb = 25; public readonly PrismForkK fork = new PrismForkK(); }
        internal static readonly PrismK PRISM = new PrismK();
        // distance from (px, py) to the segment (ax, ay)–(bx, by)
        internal static double segDist(double px, double py, double ax, double ay, double bx, double by)
        {
          var vx = bx - ax; var vy = by - ay; var q = Max(0, Min(1, ((px - ax) * vx + (py - ay) * vy) / (Or(vx * vx + vy * vy, 1))));
          return Hypot(px - ax - vx * q, py - ay - vy * q);
        }
        // where a split beam breaks and the ends of its two side rays: [x, y, [[endX, endY], [endX, endY]]]
        internal static (double sx, double sy, double[][] ends) prismFork(Weapon w, double a)
        {
          var F = PRISM.fork; var sx = w.px + Cos(a) * w.L * F.at; var sy = w.py + Sin(a) * w.L * F.at; var fl = w.L * (1 - F.at);
          var ends = new double[2][];
          for (int k = 0; k < 2; k++) { double sg = k == 0 ? -1 : 1; ends[k] = new double[] { sx + Cos(a + sg * F.a) * fl, sy + Sin(a + sg * F.a) * fl }; }
          return (sx, sy, ends);
        }
        internal static double angWrap(double a) => Atan2(Sin(a), Cos(a));
        // the best arcs for `n` beams from (o.x, o.y): the window `W` wide with the most foes, then the next best among the rest;
        // with `ring` they start evenly round the circle from the best one
        internal static List<double> prismArcs(Game s, Body o, double L, double W, double n, double ring)
        {
          var ang = new List<double>(); var h = s.hero; var vw = s.view.w / 2; var vh = s.view.h / 2;   // it aims at foes on screen only (the beam hurts any it crosses)
          forEnemiesNear(s, o.x, o.y, L, e => { if (!e.sleep && !e.prop && Abs(e.x - h.x) < vw && Abs(e.y - h.y) < vh) ang.Add(Atan2(e.y - o.y, e.x - o.x)); });
          if (!T(ang.Count)) return null;
          (double mid, double lo, double hi) best(List<double> list)
          {   // a sliding window over the sorted angles, wrapping round
            var a = new List<double>(list); StableSort(a, (x, y) => Cmp(x - y)); var m = a.Count; var b = new List<double>(a); b.AddRange(a.ConvertAll(x => x + PI * 2));
            int bi = 0; double bn = 0; int bj = 0;
            for (int i = 0, j = 0; i < m; i++) {
              if (j < i) j = i;
              while (j + 1 < i + m && b[j + 1] - b[i] <= W) j++;
              if (j - i + 1 > bn) { bn = j - i + 1; bi = i; bj = j; }
            }
            return ((b[bi] + b[bj]) / 2, b[bi], b[bj]);
          };
          var @out = new List<double>(); var first = best(ang);
          @out.Add(first.mid);
          if (T(ring)) { for (int k = 1; k < n; k++) @out.Add(first.mid + k * PI * 2 / n); return @out; }
          var left = ang;
          for (int k = 1; k < n; k++) {
            var prev = @out[@out.Count - 1];
            left = left.FindAll(a => Abs(angWrap(a - prev)) > W / 2);
            @out.Add(T(left.Count) ? best(left).mid : first.mid + k * PI * 2 / n);
          }
          return @out;
        }
        internal static void prismAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats; var a0 = s.t * PRISM.spin;
          w.px = h.x + Cos(a0) * PRISM.r; w.py = h.y - PRISM.lift + Sin(a0) * PRISM.r * 0.35;
          var L = ws.len * st.area * (1 + (Or(st.beamLen, 0))); var half = ws.width * st.area / 2; double W = Max(PRISM.min, ws.sweep);   // Огранщица: longer beams
          w.L = L; w.fork = !!T(st.beamFork);
          if (!T(w.beams)) w.beams = new List<WeaponBeam>();
          void strike(WeaponBeam b, Foe e)
          {
            var dx = e.x - w.px; var dy = e.y - w.py; var d = Or(Hypot(dx, dy), 1);
            b.hit.Add(e.id); b.hits++;
            damageEnemy(s, e, ws.dmg, dx / d, dy / d, PRISM.kb);
            if (T(ws.slow) && !e.dead && !e.prop) { e.slowT = Max(Or(e.slowT, 0), ws.slow); e.slowBy = "prism"; }
            addFx(s, new Fx { type = "spark", x = e.x, y = e.y - 4, vx = dy / d * 40 * (s.rng() - 0.5), vy = -30 - s.rng() * 30, c = T(ws.ring) ? $"hsl({JsNum.ToString(Floor(s.rng() * 360))},90%,75%)" : "#d8fbff", t = 0, life = 0.35 });
          };
          for (var (l_b, i_b) = (w.beams, 0); i_b < l_b.Count; i_b++) { var b = l_b[i_b];   // sweep: everyone between where the beam was and where it is now is hit, once a sweep
            b.t += dt;
            if (b.done) continue;
            var prev = b.a; double q = Min(1, b.t / ws.dur);
            b.a = b.a0 + (b.a1 - b.a0) * q * q * (3 - 2 * q);   // eases in and out
            if (q >= 1) b.done = true;
            double lo = Min(prev, b.a); double hi = Max(prev, b.a); var mid = (lo + hi) / 2;
            forEnemiesNear(s, w.px, w.py, L, e => {
              if (b.hit.Contains(e.id)) return;
              var dx = e.x - w.px; var dy = e.y - w.py; var d = Or(Hypot(dx, dy), 1);
              var tol = Asin(Min(1, (half + e.r) / d)); var a = mid + angWrap(Atan2(dy, dx) - mid);
              if (a < lo - tol || a > hi + tol) return;
              strike(b, e);
            });
            if (w.fork) {   // the side rays sweep along with the beam
              var (sx, sy, ends) = prismFork(w, b.a);
              forEnemiesNear(s, sx, sy, L * (1 - PRISM.fork.at), e => {
                if (b.hit.Contains(e.id) || !Array.Exists(ends, p => segDist(e.x, e.y, sx, sy, p[0], p[1]) <= half + e.r)) return;
                b.forked = (Or(b.forked, 0)) + 1;
                strike(b, e);
              });
            }
          }
          w.beams = w.beams.FindAll(b => b.t < ws.dur + PRISM.fade);
          w.cd -= dt;
          if (w.cd > 0 || w.beams.Exists(b => !b.done)) return;
          var arcs = prismArcs(s, new Spot { x = w.px, y = w.py }, L, W, ws.count, ws.ring);
          if (!T(arcs)) { w.cd = 0.15; return; }
          w.cd = ws.cd * st.cd;
          w.flip = !w.flip;
          for (var (l_m, i_m) = (arcs, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
            var dir = w.flip ? 1 : -1;
            w.beams.Add(new WeaponBeam { a0 = m - dir * W / 2, a1 = m + dir * W / 2, a = m - dir * W / 2, t = 0, done = false, hit = new HashSet<double>(), hits = 0 });
          }
          s.events.Add(T(ws.ring) ? "rainbow" : "prism");
        }

        // Рунные клинки: `swing` — every other blade flies out to (1 + reach) times their ring over `out` s and back over `back` s,
        // every `every` s (Песочные часы shorten the wait)
        internal sealed class OrbitSwingK { public readonly double first = 1.5; public readonly double every = 2.4; public readonly double @out = 0.3; public readonly double back = 0.45; public readonly double reach = 1.0; }
        internal sealed class OrbitK { public readonly OrbitSwingK swing = new OrbitSwingK(); }
        internal static readonly OrbitK ORBIT = new OrbitK();

        // runes lie a little below the hero's middle (at the feet); `trigger`: how close a foe must step; `fuse`: the rune
        // flares this long before it goes off, so the ones on the first foe's heels are caught too; `gap`: no two closer.
        // `lure`: an armed rune beckons — walkers within `r` (× area) turn off their way towards it, `pull` of their step
        internal sealed class RuneLureK { public readonly double r = 50; public readonly double pull = 0.8; }
        internal sealed class RuneK { public readonly double dy = 4; public readonly double trigger = 8; public readonly double fuse = 0.3; public readonly double gap = 12; public readonly double kb = 40; public readonly RuneLureK lure = new RuneLureK(); }
        internal static readonly RuneK RUNE = new RuneK();
        // the armed runes on the ground (and Ваятель's risen idols), for enemySystem: whoever walks near one is drawn to it.
        // `lureR`: how far each one beckons from
        internal static List<LureSpot> runeLures(Game s)
        {
          List<LureSpot> @out = null;
          var st = s.stats; var runeR = RUNE.lure.r * st.area * (1 + (Or(st.runeLure, 0))); var idolR = IDOL.lure * st.area;   // Рунописец: his runes beckon from further off
          for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            if (p.kind == "idol") { if (!p.lure || p.life <= 0 || p.age < IDOL.rise) continue; p.lureR = idolR; }
            else if (p.kind != "rune" || p.life <= 0 || p.arm > 0 || !(p.charges > 0)) continue;
            else p.lureR = runeR;
            p.lured = 0;
            (@out ??= new List<LureSpot>()).Add(p);
          }
          var wf = s.watch;   // Сторожевой костёр: the dead go for the living flame
          if (T(wf) && !T(wf.end)) { wf.lureR = CONFIG.watch.lure; wf.pull = CONFIG.watch.pull; wf.lured = 0; (@out ??= new List<LureSpot>()).Add(wf); }
          var m = s.mirage;   // Морок: the hero's double beckons too, from further off and wholly
          if (T(m) && m.t > 0) { m.lureR = CONFIG.props.mirage.r; m.pull = CONFIG.props.mirage.pull; m.lured = 0; (@out ??= new List<LureSpot>()).Add(m); }
          foreach (var kp in s.kas) if (kp.st == "boil" && kp.t > 0.6) { var K = CONFIG.props.kasha; kp.lureR = K.call; kp.pull = 1; kp.stop = K.stop; kp.rush = K.rush; kp.brawl = true; kp.lured = 0; (@out ??= new List<LureSpot>()).Add(kp); }   // Горшочек каши: it smells good, and he who has smelt it has no mind for biting
          var v = s.vanka;   // Ванька-встанька: he teases them, and they go and shove him
          if (v != null && v.st == "sway") { v.lureR = CONFIG.hero.vanka.call * st.area; v.pull = 1; v.stop = CONFIG.hero.vanka.stop; v.lured = 0; (@out ??= new List<LureSpot>()).Add(v); }
          var mt = s.mitten;   // Рукавичка: warm in there, and room for everyone, the shooters too
          if (mt != null && mt.st == "open") { var K = CONFIG.hero.mitten; var o = mt.lure; o.x = mt.x + mt.dir * mitCuff(s, K, mt); o.y = mt.y; o.lureR = K.call * st.area; o.lured = 0; (@out ??= new List<LureSpot>()).Add(o); }
          var py = s.pyt;   // Неразменный пятак: everyone wants it for himself, the shooters too
          if (py != null && py.st == "hold") { var K = CONFIG.hero.pyatak; var o = py.lure; o.x = py.x; o.y = py.y; o.lureR = K.call * st.area; o.lured = 0; (@out ??= new List<LureSpot>()).Add(o); }
          var b = s.belt;   // «Дырявый пояс»: a weapon on the ground is worth a look
          if (b != null && b.st == "lie" && b.t > CONFIG.belt.gape) { b.lureR = CONFIG.belt.lure; b.pull = 1; b.stop = CONFIG.belt.stop; b.lured = 0; (@out ??= new List<LureSpot>()).Add(b); }
          var ap = s.apart;   // «Душа нараспашку»: they go for the soul
          if (ap != null && ap.st == "out") { ap.soul.lureR = CONFIG.apart.lure; ap.soul.pull = 1; ap.soul.lured = 0; (@out ??= new List<LureSpot>()).Add(ap.soul); }
          var z = s.tale;   // Сказочница's hare: they run after it
          if (z != null && z.k == "hare" && z.n > 0 && z.n < CONFIG.hero.tale.hare.beats) { z.lureR = CONFIG.hero.tale.hare.call * st.area; z.pull = 1; z.stop = CONFIG.hero.tale.hare.stop; z.lured = 0; (@out ??= new List<LureSpot>()).Add(z); }
          var sw = s.saw;   // Подкидная доска: a free seat on its low end
          if (sw != null && sw.st == "up" && sw.t >= CONFIG.seesaw.rise && sw.sl >= CONFIG.seesaw.still && sw.on < CONFIG.seesaw.seats) {
            var bt = sw.bait; bt.x = sw.x + sw.side * (CONFIG.seesaw.half - 4); bt.y = sw.y - CONFIG.bog.foot; bt.lureR = CONFIG.seesaw.call; bt.lured = 0; (@out ??= new List<LureSpot>()).Add(bt);
          }
          foreach (var P in s.piles) if (P.st == "mill" && !P.dead) { P.lureR = CONFIG.omen.salt.call; P.pull = 1; P.stop = 1; P.brawl = true; P.lured = 0; (@out ??= new List<LureSpot>()).Add(P); }   // Просыпанная соль: everyone wants to join a brawl, even the shooters
          return @out;
        }
        // the rune that draws this foe, if any: plain walkers only (not guardians, casters, burrowers, nor anyone mid-charge)
        // Болотный морок (maps with `murk`): a white murk thickens, lies and thins; while it lies a foe past the sight loses the
        // hero, walks to where it last saw him, sniffs about, guesses again, and finds him once he is within sight
        internal static void murkSystem(Game s, double dt)
        {
          var C = CONFIG.murk;
          if (!T(s.murk)) {
            if (s.t < s.murkT) return;
            s.murkT = s.t + C.every;
            if (s.finale && !s.endless) return;
            s.murk = new Murk { n = ++s.murkN, t = 0, k = 0, sight = 1e9, lost = 0, most = 0, now = 0, thin = false };
            s.events.Add("murkup");
          }
          var M = s.murk; var Tr = C.ramp + C.dur + C.fade;
          M.t += dt;
          M.k = M.t < C.ramp ? M.t / C.ramp : M.t < C.ramp + C.dur ? 1 : Max(0, (Tr - M.t) / C.fade);
          M.sight = M.k > 0.05 ? C.sight / M.k : 1e9;   // as it comes in, the sight closes from far off to `sight`
          double now = 0;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.dead && T(e.lost)) now++; }
          M.now = now; M.most = Max(M.most, now);
          if (!M.thin && M.t >= C.ramp + C.dur) { M.thin = true; s.events.Add("murkthin"); }
          if (M.t >= Tr) {
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (T(e.lost)) e.lost = null; }
            s.murks++; s.murkBest = Max(s.murkBest, M.most); s.murk = null;
            s.events.Add("murkout");
          }
        }
        internal static bool murkBlind(Foe e, EnemyDef def)
        {   // who can lose the hero in the murk
          return !e.boss && !e.elite && !e.prop && !T(def.lord) && !def.thief && !T(def.song) && !T(def.chain) && !T(def.dive) && !T(def.egg) && !T(def.watch);
        }
        internal static void murkSees(Game s, Foe e, EnemyDef def, double d)
        {
          var M = s.murk; var h = s.hero;
          if (!murkBlind(e, def)) return;
          if (d <= M.sight) {
            if (T(e.lost)) {
              e.lost = null; e.foundAt = s.t; s.murkFound++;
              if (s.t - s.murkCue >= 0.5) { s.murkCue = s.t; s.events.Add("murkfound"); }
            }
            return;
          }
          if (T(e.lost) || T(e.state) || e.fearT > 0) return;
          e.lost = new FoeLost { x = h.x, y = h.y, wait = 0 }; e.lostAt = s.t; s.murkLost++; M.lost++;
        }
        internal static (double, double) murkWander(Game s, Foe e, double dt, double spd)
        {
          var C = CONFIG.murk; var L = e.lost; var lx = L.x - e.x; var ly = L.y - e.y; double ld = Hypot(lx, ly);
          if (ld > 4) { e.cdx = lx / ld; e.cdy = ly / ld; return (lx / ld * spd * C.wander, ly / ld * spd * C.wander); }
          if ((L.wait += dt) < C.roam) {   // sniffing about the spot
            var a = s.t * 1.7 + e.phase;
            return (Cos(a) * spd * 0.15, Sin(a * 1.3) * spd * 0.15);
          }
          var h = s.hero;   // then a guess at where he went
          L.x = h.x + (s.rng() * 2 - 1) * C.guess; L.y = h.y + (s.rng() * 2 - 1) * C.guess; L.wait = 0;
          return (0, 0);
        }
        // Чёрный ворон: ravens circle over the hero; each, as soon as it is ready (`cd`, counting all the time), dives on the most
        // wounded foe in reach of the hero, pecks it and finishes a plain foe left weak enough, then goes straight on to the next
        // prey or back over the hero. The crystal a raven knocks out flies to the hero (Вещие вороны: worth twice)
        internal sealed class RavenK { public readonly double[] orbit = new double[] { 18, 8 }; public readonly double up = 30; }
        internal static readonly RavenK RAVEN = new RavenK();
        internal static double ravenGlide(WeaponRaven r, double gx, double gy, double spd, double dt)
        {
          var dx = gx - r.x; var dy = gy - r.y; double d = Hypot(dx, dy);
          if (d > 1e-6) { var m = Min(d, spd * dt); r.x += dx / d * m; r.y += dy / d * m; r.ux = dx / d; r.uy = dy / d; }
          if (Abs(dx) > 0.5) r.face = dx > 0 ? 1 : -1;
          return d;
        }
        internal static Foe ravenPrey(Game s, double range, /*?*/ HashSet<double> taken)
        {
          var h = s.hero; Foe best = null; var bs = Infinity;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.prop || e.sleep || e.under || T(e.illusion) || T(e.blink) || e.riseT > 0 || taken.Contains(e.id) || kntOwn(s, e) || krvOwn(s, e)) continue;
            double d = Hypot(e.x - h.x, e.y - h.y);
            if (d > range) continue;
            var sc = e.hp / e.maxHp + d / (range * 20);   // the most wounded; among the untouched, the nearest
            if (sc < bs) { bs = sc; best = e; }
          }
          return best;
        }
        internal static bool ravenStrike(Game s, WNums ws, Foe t, double ux, double uy)
        {
          var n0 = s.gems.Count;
          bool fin = false;
          damageEnemy(s, t, ws.dmg, ux, uy, 25); s.ravenPecks++;
          if (!t.dead && !t.boss && !t.elite && !kntOwn(s, t) && !krvOwn(s, t) && t.hp > 0 && t.hp <= t.maxHp * (ws.execute + (Or(s.stats.ravenCut, 0))) / 100) {   // weak enough: finished (Вещунья's ravens sooner)
            fin = true;
            if (T(s.dmgSrc)) s.dmgBy[s.dmgSrc] = (Or(s.dmgBy[s.dmgSrc], 0)) + t.hp;
            t.hp = 0; killEnemy(s, t); s.ravenExec++;
            addFx(s, new Fx { type = "ravenexec", x = t.x, y = t.y, t = 0, life = 0.5 });
            s.events.Add("ravenexec");
          }
          addFx(s, new Fx { type = "ravenpeck", x = t.x, y = t.y, face = ux < 0 ? -1 : 1, t = 0, life = 0.3, seed = s.ravenPecks });
          s.events.Add("ravenpeck");
          if (t.dead && s.gems.Count > n0) {   // the crystal it knocked out flies to the hero
            var g = s.gems[s.gems.Count - 1];
            if (T(ws.sage)) { s.ravenSage += g.v; g.v *= 2; }
            g.mag = true; g.age = 0; g.raven = true; s.ravenGems++;
          }
          return fin;
        }
        internal static void ravenAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var n = ws.count;
          w.ravens = (w.ravens ?? new List<WeaponRaven>());
          while (w.ravens.Count < n) w.ravens.Add(new WeaponRaven { x = h.x, y = h.y - 4, z = RAVEN.up, mode = "circle", cd = 0.4 + 0.4 * w.ravens.Count, tgt = 0, face = 1 });
          if (w.ravens.Count > n) w.ravens.RemoveRange((int)n, w.ravens.Count - (int)n);
          var taken = new HashSet<double>();
          for (var (l_r, i_r) = (w.ravens, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r]; if (r.mode == "dive") taken.Add(r.tgt); }
          for (int i = 0; i < w.ravens.Count; i++) { var r = w.ravens[i];   // w.ravens.forEach((r, i) => …)
            if (Hypot(r.x - h.x, r.y - h.y) > ws.range * 3) { r.x = h.x; r.y = h.y - 4; r.mode = "circle"; }   // lost: back over the hero
            if (r.cd > 0) r.cd -= dt;
            if (r.mode != "dive" && r.cd <= 0) {   // ready: the next prey, from wherever it is
              var t = ravenPrey(s, ws.range, taken);
              if (T(t)) { r.mode = "dive"; r.tgt = t.id; taken.Add(t.id); s.ravenDives++; s.events.Add("ravendive"); }
              else r.cd = 0.2;
            }
            if (r.mode == "circle") {
              var a = s.t * 1.8 + i / n * PI * 2;
              ravenGlide(r, h.x + Cos(a) * RAVEN.orbit[0], h.y - 4 + Sin(a) * RAVEN.orbit[1], ws.speed * 0.8, dt);
              r.z += (RAVEN.up - r.z) * Min(1, dt * 4);
            } else if (r.mode == "dive") {
              var t = s.enemies.Find(e => e.id == r.tgt);
              if (!T(t) || t.dead || t.under || t.sleep || T(t.blink)) { r.mode = "back"; continue; }
              var dx = t.x - r.x; var dy = t.y - r.y; var d = Or(Hypot(dx, dy), 1);
              r.z = Max(3, Min(r.z, d * 0.3));
              if (d > t.r + 3) { ravenGlide(r, t.x, t.y, ws.speed, dt); continue; }
              var fin = ravenStrike(s, ws, t, dx / d, dy / d);
              r.mode = "back"; r.cd = fin && T(s.stats.ravenChain) ? 0 : ws.cd * s.stats.cd;   // Вещунья's raven goes straight on after a kill
              if (fin && T(s.stats.ravenChain)) { s.ravenChains++; addFx(s, new Fx { type = "ravenchain", x = r.x, y = r.y, t = 0, life = 0.35 }); }
            } else {   // back over the hero, unless the next prey turns up first
              r.z += (RAVEN.up - r.z) * Min(1, dt * 3);
              if (ravenGlide(r, h.x, h.y - 4, ws.speed, dt) < 8) r.mode = "circle";
            }
          }
        }
        internal static LureSpot lureOf(Game s, Foe e, EnemyDef def, List<LureSpot> lures)
        {
          if (!T(lures) || e.boss || T(e.state) || T(def.lob) || T(def.sap) || T(def.siege) || T(def.rank) || T(def.lode) || T(def.lace) || T(def.whistle) || T(def.rink) || T(def.wrap) || T(def.hose) || T(def.mime) || T(def.stove) || T(def.knife) || T(def.jinn) || T(def.flax) || T(def.lens) || T(def.jet) || T(def.skate) || T(def.prowl) || T(def.hear) || T(def.gaze) || T(def.jab) || T(def.rides) || T(def.burrow) || T(def.raise) || T(def.roll) || T(def.hook) || T(def.muck) || T(def.ring) || T(def.blow) || T(def.lord) || def.thief) return null;
          LureSpot best = null; double bd = Infinity;
          for (var (l_p, i_p) = (lures, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            if (p is SawBait && (e.sawNo > s.t || !sawFit(e))) continue;   // Подкидная доска: it has only just been on it
            if (T(def.ranged) && !p.brawl) continue;   // a shooter keeps his distance from any other bait
            var dx = p.x - e.x; var dy = p.y - e.y; var d2 = dx * dx + dy * dy;
            if (d2 < bd && d2 < p.lureR * p.lureR) { bd = d2; best = p; }
          }
          return best;
        }
        // a rune on the ground: arms, flares under the first foe to step on it, bursts (Рунная печать: again after `rearm`)
        internal static void runeStep(Game s, Shot p, double dt)
        {
          var h = s.hero;
          p.life -= dt;
          if (p.flash > 0) p.flash -= dt;
          if (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h) { p.life = 0; return; }   // left far behind
          if (p.arm > 0) { p.arm -= dt; return; }
          if (!(p.fuse > 0)) {
            bool foe = false;
            forEnemiesNear(s, p.x, p.y, RUNE.trigger, e => { if (!e.prop && !e.sleep) { foe = true; return false; } return true; });   // a lantern (or a false one) sets nothing off
            if (!foe) return;
            p.fuse = RUNE.fuse; p.life = Max(p.life, RUNE.fuse + 0.05);
            return;
          }
          if ((p.fuse -= dt) > 0) return;
          p.fuse = 0;
          forEnemiesNear(s, p.x, p.y, p.R, e => {
            var dx = e.x - p.x; var dy = e.y - p.y; var d = Or(Hypot(dx, dy), 1);
            if (T(p.slow) && !e.prop) { e.slowT = Max(Or(e.slowT, 0), p.slow); e.slowBy = "rune"; }
            damageEnemy(s, e, p.dmg, dx / d, dy / d, RUNE.kb);
          });
          addFx(s, new Fx { type = "runeburst", x = p.x, y = p.y, r = p.R, gold = p.gold, t = 0, life = 0.5, seed = Floor(s.rng() * 1e6) });
          s.events.Add("runeburst");
          if (--p.charges > 0) { p.arm = p.rearm; p.flash = 0.25; } else p.life = 0;
        }

        // Праща: the stone homes on its mark (a mark that falls first leaves it flying on straight); whoever it strikes, it
        // hops on to the nearest foe within `hop` it has not struck yet, a little harder each time (`ramp`), until its hops run out
        // Ледяной щитоносец holds his slab towards the hero: a shot flying into his face (its flight within the shield's arc
        // of straight against his way to the hero) shatters on it and does nothing. Returns true when the shot was stopped
        internal static bool shieldBlocks(Game s, Foe e, double vx, double vy)
        {
          if (!(e.shield > 0) || e.dead) return false;
          var S = ENEMIES[e.type].shield; var h = s.hero;
          var fx = h.x - e.x; var fy = h.y - e.y; var fd = Or(Hypot(fx, fy), 1); var v = Or(Hypot(vx, vy), 1);
          if ((vx * fx + vy * fy) / (v * fd) > -S.arc) return false;
          e.shield--; s.blocked++;
          if (e.shield <= S.crack) e.spr = e.shield > 0 ? S.cracked : S.bare;   // drawn (and broken up on death) as it now looks
          var bx = e.x + fx / fd * 5; var by = e.y + fy / fd * 5 - 4;
          if (e.shield > 0) {
            addFx(s, new Fx { type = "iceblock", x = bx, y = by, dx = fx / fd, dy = fy / fd, seed = e.id * 7 + e.shield, t = 0, life = 0.3 });
            s.events.Add("block");
          } else {
            addFx(s, new Fx { type = "shieldbreak", x = bx, y = by, dx = fx / fd, dy = fy / fd, seed = e.id, t = 0, life = 0.6 });
            s.events.Add("shieldbreak");
          }
          return true;
        }

        internal static void stoneStep(Game s, Shot p, double dt)
        {
          var h = s.hero; var t = p.target;
          p.life -= dt;
          if (T(t) && !t.dead && !t.under) {
            var dx = t.x - p.x; var dy = t.y - p.y; var d = Or(Hypot(dx, dy), 1);
            p.vx = dx / d * p.speed; p.vy = dy / d * p.speed;
          } else p.target = null;
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 20;
          Foe hit = null;
          forEnemiesNear(s, p.x, p.y, p.r, e => { if (e.sleep || p.hit.Contains(e.id)) return true; hit = e; return false; });
          if (!T(hit)) { if (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h) p.life = 0; return; }
          p.hit.Add(hit.id);
          if (shieldBlocks(s, hit, p.vx, p.vy)) { p.life = 0; return; }   // a stone shatters on ice too
          var sp = Or(Hypot(p.vx, p.vy), 1);
          damageEnemy(s, hit, p.dmg, p.vx / sp, p.vy / sp, p.kb);
          var next = p.bounces > 0 ? nearestTo(s, p.x, p.y, p.hop, p.hit) : null;
          if (!T(next)) { p.life = 0; addFx(s, new Fx { type = "spark", x = p.x, y = p.y, vx = p.vx * 0.15, vy = -25, c = p.lucky ? "#9cf07a" : "#c8c0b4", t = 0, life = 0.3 }); return; }
          p.bounces--; p.target = next; p.dmg *= 1 + p.ramp; p.life = 2;
          addFx(s, new Fx { type = "ring", x = p.x, y = p.y, r = 6, c = p.lucky ? "#9cf07a" : "#e8e0d0", t = 0, life = 0.18 });
          s.events.Add("ricochet");
        }

        // Перекати-поле: a bush at each of the nearest foes in sight, each foe at least `apart` rad off the ways already taken (so
        // two bushes don't roll one after the other); with more bushes than such foes the rest roll `aside` rad off the first
        // one's way, by turns right and left. `scan`: how often a rolling bush looks again for the foe ahead it bends to
        internal sealed class TumbleK { public readonly double apart = 0.5; public readonly double aside = 0.5; public readonly double scan = 0.15; public readonly double edge = -6; }
        internal static readonly TumbleK TUMBLE = new TumbleK();
        static double tumbleOff(double p, double q) => Abs(((p - q + PI * 3) % (PI * 2)) - PI);
        internal static void tumbleAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero;
          if ((w.cd -= dt) > 0) return;
          var pool = nearestEnemies(s, ws.count * 4);
          if (pool.Count == 0) { w.cd = 0.1; return; }
          w.cd = ws.cd * s.stats.cd;
          var aims = new List<double>();
          foreach (var t in pool) {
            if (aims.Count >= ws.count) break;
            double a = Atan2(t.y - h.y, t.x - h.x);
            bool far = true;
            foreach (var b in aims) if (!(tumbleOff(a, b) > TUMBLE.apart)) { far = false; break; }
            if (far) aims.Add(a);
          }
          for (int j = 0; aims.Count < ws.count; j++) aims.Add(aims[0] + TUMBLE.aside * (j / 2 + 1) * (j % 2 != 0 ? -1 : 1));
          bool gold = !!WEAPONS[w.id].evolved;
          double A = s.stats.area, head = Or(s.stats.tumbleHead, 0);   // Дед Ковыль: his bushes set off grown
          foreach (var a in aims) {
            var p = new Shot { kind = "tumble", x = h.x, y = h.y + 2, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, speed = ws.speed,
              r = ws.r * A, r0 = ws.r * A, grow = ws.grow * A, dmg = ws.dmg, gain = ws.gain, cap = ws.cap, drag = ws.drag, n = 0,
              seek = ws.seek, turn = ws.turn, scan = 0, burst = ws.burst, burstPer = ws.burstPer, spray = ws.spray, kb = ws.kb,
              split = Or(ws.split, 0), splitMin = Or(ws.splitMin, 0), splitA = Or(ws.splitA, 0), splitR = Or(ws.splitR, 0), splitLife = Or(ws.splitLife, 0),
              life = ws.life, maxLife = ws.life, age = 0, rot = 0, hit = new HashSet<double>(), pierce = 1e9, gold = gold, young = false, seed = s.rng(), src = w.id };
            s.projectiles.Add(p);
            if (head > 0) { p.n = Min(p.cap, head); p.r += p.grow * p.n; }
          }
          s.tumbleN += ws.count;
          s.events.Add("tumble");
        }
        // it rolls on, bending toward the nearest foe ahead it has not taken yet; whoever it rolls over takes its blow (harder for
        // each one it took before) and makes it bigger and slower. Its time out, at the edge of the screen or on a shieldman's
        // slab, it falls apart into thorns
        internal static void tumbleStep(Game s, Shot p, double dt)
        {
          var h = s.hero;
          p.life -= dt; p.age += dt;
          if ((p.scan -= dt) <= 0) {
            p.scan = TUMBLE.scan;
            var t = nearestTo(s, p.x, p.y, p.seek, p.hit);
            bool ahead = t != null && (t.x - p.x) * p.vx + (t.y - p.y) * p.vy > 0;
            p.tx = ahead ? t.x : double.NaN; p.ty = ahead ? t.y : double.NaN;
          }
          double sp = p.speed * Max(0.3, 1 - p.drag * p.n);
          double a = Atan2(p.vy, p.vx);
          if (!double.IsNaN(p.tx)) {
            double da = Atan2(p.ty - p.y, p.tx - p.x) - a;
            while (da > PI) da -= PI * 2;
            while (da < -PI) da += PI * 2;
            a += Max(-p.turn * dt, Min(p.turn * dt, da));
          }
          p.vx = Cos(a) * sp; p.vy = Sin(a) * sp;
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.rot += sp * dt / Max(2, p.r) * (p.vx < 0 ? -1 : 1);   // it turns over as far as it rolls
          if (Abs(p.x - h.x) > s.view.w / 2 + TUMBLE.edge || Abs(p.y - h.y) > s.view.h / 2 + TUMBLE.edge) p.life = 0;
          else forEnemiesNear(s, p.x, p.y, p.r, e => {
            if (e.sleep || p.hit.Contains(e.id)) return true;
            p.hit.Add(e.id);
            if (shieldBlocks(s, e, p.vx, p.vy)) { p.life = 0; return false; }
            damageEnemy(s, e, p.dmg + p.gain * p.n, p.vx / sp, p.vy / sp, p.kb);
            if (!e.prop) { s.tumbleHits++; if (e.dead) s.tumbleKills++; }
            if (!e.prop && p.n < p.cap) { p.n++; p.r += p.grow; if (p.n > s.tumbleBest) s.tumbleBest = p.n; }
            return true;
          });
          if (p.life <= 0) tumbleBurst(s, p);
        }
        // the bush falls apart: thorns fly out on everyone within its size × `spray`, harder for each foe it took. Суховей's lets
        // go of young bushes to either side of its way; one that fell apart at the edge of the screen sends them back in, as if
        // they glanced off it (from just inside the edge, or they would fall apart there at once)
        internal static void tumbleBurst(Game s, Shot p)
        {
          double R = p.r * p.spray, dmg = p.burst + p.burstPer * p.n;
          forEnemiesNear(s, p.x, p.y, R, e => {
            if (e.sleep) return true;
            double dx = e.x - p.x, dy = e.y - p.y, d = Or(Hypot(dx, dy), 1);
            damageEnemy(s, e, dmg, dx / d, dy / d, p.kb * 0.5);
            if (e.dead && !e.prop) s.tumbleBurstKills++;
            return true;
          });
          s.tumbleBursts++;
          addFx(s, new Fx { type = "tumbleburst", x = p.x, y = p.y, r = R, n = p.n, gold = p.gold, t = 0, life = 0.45, seed = Floor(p.seed * 1e6) });
          s.events.Add("tumbleburst");
          if (p.split > 0 && p.n >= p.splitMin) {
            var h = s.hero; double W = s.view.w / 2 + TUMBLE.edge, H = s.view.h / 2 + TUMBLE.edge, dx = p.x - h.x, dy = p.y - h.y;
            double a0 = Atan2(Abs(dy) > H ? -p.vy : p.vy, Abs(dx) > W ? -p.vx : p.vx);
            double x = h.x + Max(-W + 2, Min(W - 2, dx)), y = h.y + Max(-H + 2, Min(H - 2, dy));
            for (int i = 0; i < p.split; i++) {
              double a = a0 + p.splitA * (i % 2 != 0 ? -1 : 1) * (i / 2 + 1), r = p.r0 * p.splitR;
              s.projectiles.Add(new Shot { kind = "tumble", x = x, y = y, vx = Cos(a) * p.speed, vy = Sin(a) * p.speed, speed = p.speed,
                r = r, r0 = r, grow = p.grow * p.splitR, dmg = p.dmg, gain = p.gain, cap = p.cap, drag = p.drag, n = 0,
                seek = p.seek, turn = p.turn, scan = 0, burst = p.burst, burstPer = p.burstPer, spray = p.spray, kb = p.kb,
                split = 0, splitMin = Or(p.splitMin, 0), splitA = Or(p.splitA, 0), splitR = Or(p.splitR, 0), splitLife = Or(p.splitLife, 0),
                life = p.splitLife, maxLife = p.splitLife, age = 0, rot = 0, hit = new HashSet<double>(), pierce = 1e9, gold = p.gold, young = true, seed = s.rng(), src = p.src });
            }
            s.tumbleYoung += p.split;
          }
        }

        // Гномий бурав: augers go out only while fewer than `count` are out (they come home and go again), each at its own foe:
        // the toughest in sight within `range` (most life left; of two as tough, the nearer). `home`: how close to the hero one
        // that flies home is put away, and how much faster than out it flies there
        internal sealed class AugerK { public readonly double home = 6; public readonly double back = 1.3; }
        internal static readonly AugerK AUGER = new AugerK();
        static bool augerable(Foe e) => !(e.dead || e.prop || e.under || e.sleep || e.thrall != null || e.calm);
        static Foe augerPick(Game s, double x, double y, double r, HashSet<double> taken)
        {
          Foe best = null; double bh = -1, bd = 0;
          forEnemiesNear(s, x, y, r, e => {
            if (!augerable(e) || !inSight(s, e) || (taken != null && taken.Contains(e.id))) return true;
            double d = Hypot(e.x - x, e.y - y);
            if (d > r) return true;
            if (e.hp > bh || (e.hp == bh && d < bd)) { best = e; bh = e.hp; bd = d; }
            return true;
          });
          return best;
        }
        internal static void augerAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero;
          if ((w.cd -= dt) > 0) return;
          var mine = new List<Shot>();
          for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.kind == "auger" && p.src == w.id && p.life > 0) mine.Add(p); }
          if (mine.Count >= ws.count) { w.cd = 0.1; return; }
          var taken = new HashSet<double>();
          foreach (var p in mine) if (p.st != "home") taken.Add(p.tid);
          int n = 0;
          for (double i = mine.Count; i < ws.count; i++) {
            var t = augerPick(s, h.x, h.y, ws.range * s.stats.area, taken);
            if (t == null) break;
            taken.Add(t.id); n++;
            double a = Atan2(t.y - h.y, t.x - h.x);
            s.projectiles.Add(new Shot { kind = "auger", x = h.x, y = h.y - 3, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, st = "fly", tid = t.id,
              dmg = ws.dmg, speed = ws.speed, seek = ws.seek * s.stats.area, tick = ws.tick, ramp = ws.ramp, top = ws.top, hold = ws.hold, through = ws.through * s.stats.area,
              burst = ws.burst, thru = ws.thru, carry = ws.carry, stay = Or(ws.stay, 0) != 0, r = ws.r, time = ws.life * s.stats.dur, spun = Or(s.stats.augerSpin, 0), held = 0, tk = 0, ox = 0, oy = 0, ux = Cos(a), uy = Sin(a),
              left = 0, felled = 0, life = 1, pierce = 1e9, hit = new HashSet<double>(), age = 0, rot = 0, gold = !!WEAPONS[w.id].evolved });
          }
          if (n == 0) { w.cd = 0.1; return; }
          w.cd = ws.cd * s.stats.cd;
          s.augerN += n;
          s.events.Add("auger");
        }
        static double augerSpin(Shot p) => Min(p.top, 1 + p.ramp * p.spun);
        static void augerHome(Game s, Shot p) { p.st = "home"; p.tid = double.NaN; }
        // fly at the foe (or, if it is gone, at the toughest within `seek`), bore in (spinning faster), burst out through the
        // felled one along the line, find the next; home at the end
        internal static void augerStep(Game s, Shot p, double dt)
        {
          var h = s.hero;
          p.age += dt; p.time -= dt;
          p.rot += dt * (p.st == "bore" ? 10 + 6 * augerSpin(p) : 14);
          if (p.st != "home" && p.st != "bore" && p.time <= 0) augerHome(s, p);
          if (p.st == "fly") {
            var t = s.enemies.Find(e => e.id == p.tid);
            if (t == null || !augerable(t)) {
              t = augerPick(s, p.x, p.y, p.seek, null);
              if (t == null) { augerHome(s, p); return; }
              p.tid = t.id;
            }
            double dx = t.x - p.x, dy = t.y - p.y, d = Or(Hypot(dx, dy), 1);
            p.ux = dx / d; p.uy = dy / d;
            p.vx = p.ux * p.speed; p.vy = p.uy * p.speed;
            if (d > t.r + p.r + p.speed * dt) { p.x += p.vx * dt; p.y += p.vy * dt; return; }
            if (shieldBlocks(s, t, p.vx, p.vy)) { augerHome(s, p); return; }
            p.st = "bore"; p.held = 0; p.tk = p.tick;
            p.ox = -p.ux * Max(1, t.r - 1); p.oy = -p.uy * Max(1, t.r - 1);
            p.x = t.x + p.ox; p.y = t.y + p.oy;
            s.augerBores++;
            addFx(s, new Fx { type = "augerbite", x = p.x, y = p.y, dx = -p.ux, dy = -p.uy, gold = p.gold, t = 0, life = 0.3, seed = (t.id * 13 + s.augerBores) % 97 });
            s.events.Add("augerbite");
          } else if (p.st == "bore") {
            var t = s.enemies.Find(e => e.id == p.tid);
            if (t == null || t.dead) { augerOut(s, p, t != null ? t.id : p.tid, t != null ? t.x : p.x - p.ox, t != null ? t.y : p.y - p.oy); return; }   // felled by another blow (and maybe swept away)
            if (!augerable(t)) { augerHome(s, p); return; }
            p.x = t.x + p.ox; p.y = t.y + p.oy;
            p.spun += dt; p.held += dt;
            if ((p.tk -= dt) <= 0) {
              p.tk += p.tick;
              s.softHit = true;   // boring grinds on: the foe washes pale rather than flashing white five times a second, its number grows in place
              damageEnemy(s, t, p.dmg * augerSpin(p), p.ux, p.uy, 0);
              s.softHit = false;
              if (t.dead) { s.augerKills++; p.felled++; augerOut(s, p, t.id, t.x, t.y); return; }
            }
            if (!p.stay && (p.held >= p.hold || p.time <= 0)) { s.augerPulls++; augerHome(s, p); }
          } else if (p.st == "thru") {
            double q = p.speed * p.burst * dt;
            p.x += p.ux * q; p.y += p.uy * q; p.left -= q;
            p.vx = p.ux * p.speed * p.burst; p.vy = p.uy * p.speed * p.burst;
            bool outside = Abs(p.x - h.x) > s.view.w / 2 || Abs(p.y - h.y) > s.view.h / 2;
            if (!outside) forEnemiesNear(s, p.x, p.y, p.r, e => {
              if (e.sleep || p.hit.Contains(e.id)) return true;
              p.hit.Add(e.id);
              if (shieldBlocks(s, e, p.vx, p.vy)) { p.left = 0; return false; }
              damageEnemy(s, e, p.dmg * augerSpin(p) * p.thru, p.ux, p.uy, 20);
              if (!e.prop) { s.augerLine++; if (e.dead) { s.augerLineKills++; p.felled++; } }
              return true;
            });
            if (p.felled > s.augerBest) s.augerBest = p.felled;
            if (p.left > 0 && !outside) return;
            var t = p.time > 0 ? augerPick(s, p.x, p.y, p.seek, null) : null;
            if (t == null) { augerHome(s, p); return; }
            p.st = "fly"; p.tid = t.id;
            p.spun *= p.carry;
          } else {   // home
            double dx = h.x - p.x, dy = h.y - 3 - p.y, d = Or(Hypot(dx, dy), 1), v = p.speed * AUGER.back;
            p.ux = dx / d; p.uy = dy / d; p.vx = p.ux * v; p.vy = p.uy * v;
            if (d <= AUGER.home + v * dt || p.time < -6) { p.life = 0; return; }
            p.x += p.vx * dt; p.y += p.vy * dt;
          }
        }
        // the bored foe fell: the auger bursts out of his far side and runs on along its way
        static void augerOut(Game s, Shot p, double id, double tx, double ty)
        {
          if (p.felled > s.augerBest) s.augerBest = p.felled;
          p.st = "thru"; p.left = p.through; p.tid = double.NaN;
          p.hit = new HashSet<double> { id };
          p.x = tx - p.ox; p.y = ty - p.oy;
          addFx(s, new Fx { type = "augerburst", x = p.x, y = p.y, dx = p.ux, dy = p.uy, k = (augerSpin(p) - 1) / Max(1, p.top - 1), gold = p.gold, t = 0, life = 0.4, seed = (id * 7) % 89 });
          s.events.Add("augerburst");
        }

        // Восковая кукла: the kinds of foe there are most of in sight within `r` of the hero (a tie to the kind with one nearer
        // him, then by name), at most `n` of them; then the pin: every foe of those kinds there is struck at once and goes waxen
        // (e.waxAt, drawn by the renderer); Кукловод's (`hold`) hang on its strings a while. A volley is 1 + `twice` pins `gap`
        // s apart, each choosing its kinds afresh
        static bool dollable(Foe e) => !(e.dead || e.prop || e.under || e.sleep || e.thrall != null || e.calm);
        sealed class DollKind { public string t; public double n, d; }
        static List<string> dollKinds(Game s, double r, double n)
        {
          var h = s.hero; var by = new Dictionary<string, DollKind>(); var order = new List<DollKind>();
          forEnemiesNear(s, h.x, h.y, r, e => {
            if (!dollable(e) || !inSight(s, e)) return true;
            double d = Hypot(e.x - h.x, e.y - h.y);
            if (by.TryGetValue(e.type, out var k)) { k.n++; if (d < k.d) k.d = d; }
            else { k = new DollKind { t = e.type, n = 1, d = d }; by[e.type] = k; order.Add(k); }
            return true;
          });
          order.Sort((a, b) => a.n != b.n ? b.n.CompareTo(a.n) : a.d != b.d ? a.d.CompareTo(b.d) : string.CompareOrdinal(a.t, b.t));
          var res = new List<string>();
          for (int i = 0; i < order.Count && i < n; i++) res.Add(order[i].t);
          return res;
        }
        // Свечница: the foe a pin felled melts down into a candle stub in a pool of wax
        static void stubLeave(Game s, Foe e)
        {
          var C = CONFIG.hero.stub;
          s.stubs.Add(new Stub { x = e.x, y = e.y + e.r * 0.6, t = 0, seed = (e.id * 7) % 89 });
          if (s.stubs.Count > C.max) s.stubs.RemoveAt(0);
          s.stubN++;
        }
        // the pools: a walker with its feet in one sticks (slowed) and has wax on it a while (e.waxTill, read by dollAct)
        internal static void stubSystem(Game s, double dt)
        {
          var C = CONFIG.hero.stub; double r = C.r * s.stats.area;
          bool gone = false;
          foreach (var p in s.stubs) {
            p.t += dt;
            if (p.t >= C.life) { gone = true; continue; }
            forEnemiesNear(s, p.x, p.y, r + 12, e => {
              if (!trapWalker(e, ENEMIES[e.type]) || e.thrall != null || e.calm) return true;
              double dx = (e.x - p.x) / (r + e.r * 0.5), dy = (e.y + e.r * 0.6 - p.y) / (r * C.flat + e.r * 0.5);
              if (dx * dx + dy * dy >= 1) return true;
              if (!(e.waxTill > s.t)) s.stubStuck++;
              e.waxTill = s.t + C.tag;
              if (!e.boss) { e.slowT = Max(Or(e.slowT, 0), C.slow); e.slowBy = "wax"; }
              return true;
            });
          }
          if (gone) s.stubs.RemoveAll(p => !(p.t < C.life));
        }
        internal static void dollAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero;
          if ((w.cd -= dt) > 0) return;
          double r = ws.range * s.stats.area; var kinds = dollKinds(s, r, ws.count);
          if (kinds.Count == 0) { w.cd = 0.1; w.left = 0; return; }
          if (!(w.left > 0)) w.left = 1 + Or(ws.twice, 0);   // a new volley
          var hit = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, r, e => {
            if (!dollable(e) || !inSight(s, e)) return true;
            bool own = kinds.Contains(e.type);
            if (!own && !(e.waxTill > s.t)) return true;   // Свечница: one with her wax on it is pricked too
            if (!own) s.stubPricked++;
            hit.Add(e);
            return true;
          });
          double felled = 0, stubs = s.stubN;
          foreach (var e in hit) {
            if (e.dead) continue;
            e.waxAt = s.t;
            damageEnemy(s, e, ws.dmg, 0, 0, 0);
            if (e.dead) { felled++; if (s.stats.dollMelt > 0 && !T(e.illusion)) stubLeave(s, e); }
            else if (ws.hold > 0 && !e.boss) { e.slowT = Max(Or(e.slowT, 0), ws.hold); e.slowBy = "doll"; }
          }
          w.left--;
          w.cd = w.left > 0 ? ws.gap : ws.cd * s.stats.cd;
          w.pinAt = s.t; w.pinN = Or(w.pinN, 0) + 1;
          s.dollPins++; s.dollHits += hit.Count; s.dollKills += felled; s.dollKinds += kinds.Count;
          if (hit.Count > s.dollBest) s.dollBest = hit.Count;
          s.events.Add("dollpin");
          if (s.stubN > stubs) s.events.Add("stub");
        }

        // Гриб-пылевик: a cone of spores at the nearest foe (then at the nearest outside the cones already aimed); each foe in one
        // takes the puff and a layer of poison (poisonSystem eats `tox` a layer a second). Грибница (`arc` past half a turn)
        // puffs all round, and its poison leaves a foe `frail` a layer weaker against every blow (damageEnemy)
        internal sealed class PoisonK { public readonly double every = 0.5; public readonly double near = 10; }
        internal static readonly PoisonK POISON = new PoisonK();
        internal static void sporesAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats;
          if ((w.cd -= dt) > 0) return;
          var R = ws.range * st.area * (1 + (Or(st.sporeReach, 0))); var ring = ws.arc >= PI; var first = nearestTo(s, h.x, h.y, R); var stacks = ws.stacks + (Or(st.sporeStacks, 0));   // Грибник: further, deeper
          if (!T(first)) { w.cd = 0.15; return; }
          w.cd = ws.cd * st.cd;
          var aims = new List<double> { Atan2(first.y - h.y, first.x - h.x) }; Func<double, double, double> apart = (p, q) => Abs(((p - q + PI * 3) % (PI * 2)) - PI);
          for (int i = 1; i < (ring ? 1 : ws.count); i++) {   // a second cloud goes where the first does not reach
            Foe best = null; var bd = R;
            forEnemiesNear(s, h.x, h.y, R, e => {
              if (e.prop || e.sleep) return;
              double d = Hypot(e.x - h.x, e.y - h.y);
              if (d < bd && aims.TrueForAll(a => apart(Atan2(e.y - h.y, e.x - h.x), a) > ws.arc)) { bd = d; best = e; }
            });
            if (!T(best)) break;
            aims.Add(Atan2(best.y - h.y, best.x - h.x));
          }
          var hit = new HashSet<double>();
          s.sporePuffs++; s.psnOn = true;
          for (int i = 0; i < aims.Count; i++) {
            var a = aims[i];
            addFx(s, new Fx { type = "spores", x = h.x, y = h.y, a = a, arc = ring ? PI : ws.arc, r = R, ring = ring, t = 0, life = 0.6, seed = s.sporePuffs * 7 + i });
            forEnemiesNear(s, h.x, h.y, R, e => {
              if (e.sleep || hit.Contains(e.id)) return;
              var dx = e.x - h.x; var dy = e.y - h.y; var d = Or(Hypot(dx, dy), 1);
              if (!ring && d > POISON.near + e.r && apart(Atan2(dy, dx), a) > ws.arc) return;   // close by, the cloud covers it whichever side
              hit.Add(e.id);
              if (!e.prop) {
                if (!(e.psnT > 0)) e.psn = 0;   // the old poison wore off: the layers start again
                if (e.psn < stacks) { e.psn++; s.sporeLayers++; if (e.psn == stacks) s.sporeFull++; }
                e.psnT = ws.dur; e.psnTox = ws.tox; e.psnSrc = w.id; e.psnFrail = Or(ws.frail, 0);
              }
              damageEnemy(s, e, ws.dmg, dx / d, dy / d, 20);
            });
          }
          s.events.Add("spore");
        }
        internal static void poisonSystem(Game s, double dt)
        {
          bool any = false;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!(e.psnT > 0) || e.dead) continue;
            any = true;
            e.psnT -= dt;
            if (e.under || (e.psnAcc = (Or(e.psnAcc, 0)) + dt) < POISON.every) continue;   // a worm under the ash is out of reach
            e.psnAcc -= POISON.every;
            s.dmgSrc = e.psnSrc; s.softHit = true;
            var was = e.hp;
            damageEnemy(s, e, e.psn * e.psnTox * POISON.every, 0, 0, 0);
            s.poisonDmg += Max(0, was - Max(0, e.hp));
            if (e.dead) s.poisonKills++;
          }
          s.dmgSrc = null; s.softHit = false;
          if (!any && !s.weapons.Exists(w => (Or(WEAPONS[w.id].kind, w.id)) == "spores")) s.psnOn = false;
        }

        // Фонарь душ: the lantern hangs over the hero's back shoulder (eased across when he turns, so it swings over rather than
        // jumps). A foe that falls within `reach` gives it a soul (soulCatch, from killEnemy, whatever felled it); every `cd` s,
        // once a foe is within `range`, it lets out `count` flames and all its souls, fanned out round the aim and homing in
        internal sealed class SoulsK { public readonly double side = 8; public readonly double up = 6; public readonly double ease = 9; public readonly double fan = 0.42; public readonly double life = 2.4; public readonly double seek = 0.22; public readonly double fxStep = 3; }
        internal static readonly SoulsK SOULS = new SoulsK();
        internal static void soulSpot(Game s, Weapon w, double dt)
        {
          var h = s.hero; var tx = h.x - h.facing * SOULS.side; var ty = h.y - SOULS.up;
          if (double.IsNaN(w.lx)) { w.lx = tx; w.ly = ty; }
          double k = Min(1, dt * SOULS.ease);
          w.lx += (tx - w.lx) * k; w.ly += (ty - w.ly) * k;
        }
        internal static void soulCatch(Game s, Weapon w, Foe e)
        {
          var h = s.hero; var ws = w.st;
          if ((Or(w.souls, 0)) >= ws.cap + (Or(s.stats.soulCap, 0)) || Hypot(e.x - h.x, e.y - h.y) > ws.reach * s.stats.area) return;
          w.souls = (Or(w.souls, 0)) + 1; s.soulsCaught++;
          if (s.soulFxAt != s.t) { s.soulFxAt = s.t; s.soulFxN = 0; }
          if (s.soulFxN++ < SOULS.fxStep) {   // the soul flies up to the lantern (a few a step: in a crowd it is the count that holds)
            addFx(s, new Fx { type = "soulin", x = e.x, y = e.y - e.r * 0.6, t = 0, life = 0.5, seed = e.id });
            s.events.Add("soulin");
          }
        }
        internal static void soulsAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats;
          soulSpot(s, w, dt);
          if ((w.cd -= dt) > 0) return;
          var targets = nearestEnemies(s, ws.count + (Or(w.souls, 0))).FindAll(t => Hypot(t.x - h.x, t.y - h.y) <= ws.range * st.area);
          if (!T(targets.Count)) { w.cd = 0.15; return; }
          w.cd = ws.cd * st.cd;
          var n = ws.count + (Or(w.souls, 0));
          w.souls = 0; w.fired = n; s.soulVolleys++; s.soulFlames += n;
          for (int i = 0; i < n; i++) {
            var t = targets[i % targets.Count]; double aim = Atan2(t.y - w.ly, t.x - w.lx);
            var side = T(i % 2) ? 1 : -1; var a = aim + side * SOULS.fan * (1 + Floor((double)i / 2)) * (n > 1 ? 1 : 0);   // fanned out each side, curling back in
            s.projectiles.Add(new Shot { kind = "soul", x = w.lx, y = w.ly, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, dmg = ws.dmg, pierce = ws.pierce + (Or(st.soulPierce, 0)), // Провожатая: one more
              r = 4 * st.area, life = SOULS.life, hit = new HashSet<double>(), kb = 30, homing = 1, seek = SOULS.seek, tx = t.x, ty = t.y, burn = Or(ws.burn, 0), seed = s.soulFlames - i });
          }
          addFx(s, new Fx { type = "soulburst", x = w.lx, y = w.ly, n = n, fire = !!T(ws.burn), t = 0, life = 0.35 });
          s.events.Add("soulvolley");
        }

        // Серебряная нить: pegs thrown out round the hero, tied by threads (THREAD.ring from him, `fan` rad off the nearest foe's
        // bearing, to one side and then the other, so the threads cross the way the crowd comes). A peg flies `rise` s before it
        // stands and holds its threads. A thread is `w` thick; touched by a foe, it rings: all the foes on it are struck at once
        public sealed class ThreadK { public readonly double[] ring = new double[] { 34, 62 }; public readonly double[] fan = new double[] { 0.55, 1.05 }; public readonly double rise = 0.25; public readonly double w = 5; }
        public static readonly ThreadK THREAD = new ThreadK();
        // the threads standing now, as pairs of pegs: the next one in order (and the last to the first, three standing), or for
        // the Поющая сеть every pair; none longer than `span` × area
        internal static List<(WeaponPeg a, WeaponPeg b)> threadLinks(Weapon w, WNums ws, double area)
        {
          var P = ((w.pegs ?? new List<WeaponPeg>())).FindAll(p => p.age >= THREAD.rise); var @out = new List<(WeaponPeg a, WeaponPeg b)>(); var max = ws.span * area;
          void tie(WeaponPeg a, WeaponPeg b)
          {
            if (Hypot(b.x - a.x, b.y - a.y) <= max) @out.Add(a.n < b.n ? (a, b) : (b, a));
          }
          if (T(ws.web)) { for (int i = 0; i < P.Count; i++) for (int j = i + 1; j < P.Count; j++) tie(P[i], P[j]); }
          else { for (int i = 0; i + 1 < P.Count; i++) tie(P[i], P[i + 1]); if (P.Count >= 3) tie(P[P.Count - 1], P[0]); }
          return @out;
        }
        internal static void threadAct(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats;
          if (!T(w.pegs)) { w.pegs = new List<WeaponPeg>(); w.tw = new Dictionary<string, double> { }; w.n = 0; }
          for (var (l_p, i_p) = (w.pegs, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; p.age += dt; p.life -= dt; if (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h) p.life = 0; }   // left far behind   // left far behind
          if (w.pegs.Exists(p => p.life <= 0)) {
            for (var (l_p, i_p) = (w.pegs, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p]; if (p.life <= 0) addFx(s, new Fx { type = "pegout", x = p.x, y = p.y, evo = !!T(ws.web), t = 0, life = 0.35 }); }
            w.pegs = w.pegs.FindAll(p => p.life > 0);
          }
          if ((w.cd -= dt) <= 0) {
            var t = nearestTo(s, h.x, h.y, ws.range * st.area);
            if (!T(t)) w.cd = 0.2;
            else {
              w.cd = ws.cd * st.cd;
              var side = T(w.n % 2) ? 1 : -1; var F = THREAD.fan; var R = THREAD.ring;
              double a = Atan2(t.y - h.y, t.x - h.x) + side * (F[0] + s.rng() * (F[1] - F[0])); var d = (R[0] + s.rng() * (R[1] - R[0])) * st.area;
              w.pegs.Add(new WeaponPeg { n = ++w.n, x = h.x + Cos(a) * d, y = h.y + Sin(a) * d, x0 = h.x, y0 = h.y - 6, age = 0, life = ws.life * st.dur });
              s.threadPegs++;
              while (w.pegs.Count > ws.count + (Or(st.pegMore, 0))) { var o = TakeAt(w.pegs, 0);   // Пряха keeps one more
                addFx(s, new Fx { type = "pegout", x = o.x, y = o.y, evo = !!T(ws.web), t = 0, life = 0.35 }); }
              s.events.Add("pegthrow");
            }
          }
          var links = threadLinks(w, ws, st.area); var keep = new Dictionary<string, double>();
          foreach (var (a, b) in links) {
            var key = JsNum.ToString(a.n) + ":" + JsNum.ToString(b.n); var ready = w.tw.TryGetValue(key, out var tw0) ? Nz(tw0, -1e9) : -1e9;
            keep[key] = ready;
            if (s.t < ready) continue;
            var dx = b.x - a.x; var dy = b.y - a.y; var L = Or(Hypot(dx, dy), 1); var ux = dx / L; var uy = dy / L; var on = new List<(Foe e, double side)>();
            bool wake = false;
            var TW = THREAD.w + (Or(st.threadW, 0));   // Пряха's threads catch wider
            forEnemiesNear(s, (a.x + b.x) / 2, (a.y + b.y) / 2, L / 2 + TW, e => {
              var px = e.x - a.x; var py = e.y - a.y; var u = px * ux + py * uy; var side = px * -uy + py * ux;
              if (u < 0 || u > L || Abs(side) > e.r + TW) return;
              on.Add((e, side));
              if (!e.prop && !e.sleep) wake = true;   // a lantern or a sleeping mimic does not set it ringing
            });
            if (!wake) continue;
            keep[key] = s.t + ws.twang;
            s.threadTwangs++;
            foreach (var (e, side) in on) {
              var sg = side < 0 ? -1 : 1;
              if (!e.prop && !e.boss) { e.slowT = Max(Or(e.slowT, 0), ws.slow); e.slowBy = "thread"; }
              damageEnemy(s, e, ws.dmg, -uy * sg, ux * sg, ws.kb);
              s.threadHits++;
            }
            addFx(s, new Fx { type = "twang", x = a.x, y = a.y, x2 = b.x, y2 = b.y, n = on.Count, evo = !!T(ws.web), t = 0, life = 0.3, seed = s.threadTwangs });
            s.events.Add("twang");
          }
          w.tw = keep;   // the rests of threads that are gone go with them
        }

        // Святое пламя sets foes alight: they smoulder on after leaving the circle, BURN.k of its damage every BURN.every s.
        // One that dies burning sets up to `spread` foes within `reach` alight for `spreadT` s, so fire runs through a pack
        internal sealed class BurnK { public readonly double every = 0.5; public readonly double k = 0.6; public readonly double reach = 16; public readonly double spread = 3; public readonly double spreadT = 1.6; }
        internal static readonly BurnK BURN = new BurnK();
        internal static void spreadFire(Game s, Foe e)
        {
          double n = 0;
          forEnemiesNear(s, e.x, e.y, BURN.reach, o => {
            if (o == e || o.dead || o.prop || o.sleep || o.burnT > BURN.spreadT * 0.5) return true;
            o.burnT = BURN.spreadT; o.burnDmg = e.burnDmg; o.burnSrc = e.burnSrc; o.burnAcc = 0;
            addFx(s, new Fx { type = "spark", x = o.x, y = o.y - 4, vx = (o.x - e.x) * 2, vy = -40, c = "#ffc54a", t = 0, life = 0.35 });
            if (++n >= BURN.spread) return false;
          return true; });
        }
        internal static void burnSystem(Game s, double dt)
        {
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (!(e.burnT > 0) || e.dead) continue;
            e.burnT -= dt;
            if (e.under || (e.burnAcc = (Or(e.burnAcc, 0)) + dt) < BURN.every) continue;   // a worm under the ash is out of reach
            e.burnAcc -= BURN.every;
            s.dmgSrc = e.burnSrc; s.softHit = true;
            var straw = ENEMIES[e.type].straw;   // Снопник, Соломенный страж: dry straw burns `burn` × as hard
            damageEnemy(s, e, straw != null ? e.burnDmg * straw.burn : e.burnDmg, 0, 0, 0);
            if (straw != null) s.strawBurn = Or(s.strawBurn, 0) + 1;
            if (e.dead && T(e.rickN)) s.rickKills++;   // Скирда: burnt to death after it set it alight
          }
          s.dmgSrc = null; s.softHit = false;
        }

        // Языки пламени: every `every` s (Песочные часы shorten it) the holy flame lashes `flares` tongues at the foes nearest
        // to it just outside the circle, out to `reach` times its radius: `dmg` of a tick, and they catch fire
        internal sealed class FlareK { public readonly double first = 0.6; public readonly double every = 1.0; public readonly double reach = 1.9; public readonly double dmg = 1.5; public readonly double kb = 45; }
        internal static readonly FlareK FLARE = new FlareK();
        internal static void flareLash(Game s, Weapon w, WNums ws)
        {
          var h = s.hero; var st = s.stats; var R0 = w.radius; var R1 = R0 * FLARE.reach; var list = new List<(double d, Foe e)>();
          w.flareT = FLARE.every * st.cd;
          forEnemiesNear(s, h.x, h.y, R1, e => {
            if (e.prop || e.sleep) return;
            double d = Hypot(e.x - h.x, e.y - h.y);
            if (d > R0 * 0.85 && d <= R1 + e.r) list.Add((d, e));
          });
          if (list.Count == 0) { w.flareT = 0.15; return; }
          StableSort(list, (a, b) => Cmp(a.d - b.d));
          for (int i_f = 0; i_f < list.Count && i_f < ws.flares; i_f++) { var (d, e) = list[i_f];
            var ux = (e.x - h.x) / Or(d, 1); var uy = (e.y - h.y) / Or(d, 1);
            addFx(s, new Fx { type = "tongue", x = h.x + ux * R0, y = h.y + uy * R0, tx = e.x, ty = e.y, phx = w.id == "phoenix", t = 0, life = 0.32, seed = e.id });
            damageEnemy(s, e, ws.dmg * FLARE.dmg, ux, uy, FLARE.kb);
            if (T(ws.burn) && !e.dead) { e.burnT = ws.burn; e.burnDmg = ws.dmg * BURN.k; e.burnSrc = w.id; }
          }
          s.events.Add("flare");
        }

        // `shock`: the blow's wave rolls on to `r` times the circle and hits whoever it reaches outside it for `dmg` of the blow
        internal sealed class HammerCrackK { public readonly double speed = 150; public readonly double life = 0.42; public readonly double dmg = 0.5; public readonly double spread = 0.55; }
        internal sealed class HammerShockK { public readonly double r = 1.9; public readonly double dmg = 0.45; public readonly double kb = 55; }
        internal sealed class HammerK { public readonly double windup = 0.22; public readonly double hold = 0.2; public readonly HammerCrackK crack = new HammerCrackK(); public readonly HammerShockK shock = new HammerShockK(); }
        internal static readonly HammerK HAMMER = new HammerK();
        internal static void hammerStrike(Game s, Weapon w, WNums ws)
        {
          var h = s.hero; var st = s.stats; var R = ws.radius * st.area; var D = ws.reach * st.area; var C = HAMMER.crack; var Sh = HAMMER.shock;
          for (int i = 0; i < ws.count; i++) {
            var a = w.hswing.a + i * PI * 2 / ws.count; var cx = h.x + Cos(a) * D; var cy = h.y + Sin(a) * D * 0.8;
            var hit = new HashSet<double>();
            forEnemiesNear(s, cx, cy, R, e => {
              var dx = e.x - cx; var dy = e.y - cy; var d = Or(Hypot(dx, dy), 1);
              hit.Add(e.id);
              damageEnemy(s, e, ws.dmg, dx / d, dy / d, ws.knock);
            });
            forEnemiesNear(s, cx, cy, R * Sh.r, e => {   // the wave through the ground: lighter, but it reaches further
              if (hit.Contains(e.id)) return;
              var dx = e.x - cx; var dy = e.y - cy; var d = Or(Hypot(dx, dy), 1);
              damageEnemy(s, e, ws.dmg * Sh.dmg, dx / d, dy / d, Sh.kb);
            });
            addFx(s, new Fx { type = "quake", x = cx, y = cy, r = R, a = a, t = 0, life = T(ws.cracks) ? 0.7 : 0.5, big = !!T(ws.cracks) });
            addFx(s, new Fx { type = "shock", x = cx, y = cy, r = R * Sh.r, r0 = R, big = !!T(ws.cracks), t = 0, life = 0.38 });
            for (int c = 0; c < (Or(ws.cracks, 0)); c++) {   // Раскол земли: fiery cracks run on through the ground
              var ca = a + (c - (ws.cracks - 1) / 2) * C.spread;
              s.projectiles.Add(new Shot { kind = "crack", x = cx, y = cy, ox = cx, oy = cy, vx = Cos(ca) * C.speed, vy = Sin(ca) * C.speed, dmg = ws.dmg * C.dmg, pierce = 1e9, r = 6 * st.area, life = C.life, maxLife = C.life, hit = new HashSet<double>(), kb = 30 });
            }
          }
          s.events.Add("hammer");
        }

        // Звёздная поступь: a star goes down every `gap` of the hero's way (Скиталица's burn `trailLife` longer) (several in one step if he dashed), at his feet;
        // a jump of more than `jump` (a pull, a reload) starts the trail afresh instead of strewing stars along the gap
        internal sealed class TrailK { public readonly double jump = 60; public readonly double dy = 4; public readonly double side = 1.5; }
        internal static readonly TrailK TRAIL = new TrailK();
        internal static void trailAct(Game s, Weapon w, WNums ws)
        {
          var h = s.hero; var st = s.stats;
          if (double.IsNaN(w.lx)) { w.lx = h.x; w.ly = h.y; w.n = 0; }
          var dx = h.x - w.lx; var dy = h.y - w.ly; double d = Hypot(dx, dy);
          if (d > TRAIL.jump) { w.lx = h.x; w.ly = h.y; return; }
          var rows = Or(ws.rows, 1); var R = ws.r * st.area; var life = ws.life * (1 + (Or(st.trailLife, 0))) * st.dur;
          while (d >= ws.gap) {
            var ux = dx / d; var uy = dy / d;
            w.lx += ux * ws.gap; w.ly += uy * ws.gap;
            for (int k = 0; k < rows; k++) {   // Зеркало-двойник: rows side by side across the way, `side` of the sting reach apart
              var o = (k - (rows - 1) / 2) * R * TRAIL.side;
              w.n++;
              s.projectiles.Add(new Shot { kind = "star", x = w.lx - uy * o, y = w.ly + ux * o + TRAIL.dy, vx = 0, vy = 0, r = 0, pierce = 1e9, dmg = ws.dmg, R = R, tick = ws.tick, slow = Or(ws.slow, 0), life = life, maxLife = life, gold = !!WEAPONS[w.id].evolved, seed = (w.n * 0.618034) % 1 });
            }
            dx = h.x - w.lx; dy = h.y - w.ly; d = Hypot(dx, dy);
          }
        }
        // a star stings whoever stands on it; `stepCd` on the foe keeps a crowd of stars from stinging him more than once a tick
        internal static void starStep(Game s, Shot p, double dt)
        {
          var h = s.hero;
          p.life -= dt;
          if (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h) { p.life = 0; return; }   // left far behind
          forEnemiesNear(s, p.x, p.y, p.R, e => {
            if (e.under || e.stepCd > 0) return;
            e.stepCd = p.tick;
            if (T(p.slow) && !e.prop) { e.slowT = Max(Or(e.slowT, 0), p.slow); e.slowBy = "star"; }
            s.softHit = true; damageEnemy(s, e, p.dmg, 0, 0, 0); s.softHit = false;   // a sting of the trail: a scorch, like the flame's tick
          });
        }

        // Сторожевой идол: `count` idols go down round the hero (only once a foe is near enough to be worth guarding against),
        // a little apart so they do not stand on each other; one alone goes down behind the hero, where the chase comes from
        // Ваятель (`idolLure`): his idols beckon walkers within `lure` (× area) like a rune does; every foe pressing on one
        // wears `chip` s off its time each second, so a crowded idol crumbles sooner
        internal sealed class IdolK { public readonly double gap = 16; public readonly double ring = 22; public readonly double rise = 0.35; public readonly double head = 4; public readonly double spread = 0.2; public readonly double dartLife = 1.1; public readonly double lure = 45; public readonly double chip = 0.35; public readonly double chipR = 9; }
        internal static readonly IdolK IDOL = new IdolK();
        internal static void idolPlant(Game s, Weapon w, WNums ws, double dt)
        {
          var h = s.hero; var st = s.stats;
          w.cd -= dt;
          if (w.cd > 0) return;
          if (!T(nearestTo(s, h.x, h.y, ws.range * st.area * 1.3))) { w.cd = 0.2; return; }
          w.cd = ws.cd * st.cd;
          var n = ws.count; var ring = ws.fan > 1; var R = ring ? IDOL.ring : IDOL.gap;
          var back = h.moving ? Atan2(-h.dirY, -h.dirX) : h.facing > 0 ? PI : 0;
          var a0 = ring ? s.rng() * PI * 2 : back + (n > 1 ? -PI / 2 : 0);
          for (int i = 0; i < n; i++) {
            var a = a0 + i * (ring ? PI * 2 / n : PI / Max(1, n - 1));
            s.projectiles.Add(new Shot { kind = "idol", x = h.x + Cos(a) * R, y = h.y + Sin(a) * R * 0.7, vx = 0, vy = 0, pierce = 1e9, r = 0, dmg = ws.dmg, fan = Or(ws.fan, 1), dartPierce = Or(ws.pierce, 1), rate = ws.rate, range = ws.range * st.area, speed = ws.speed, life = ws.life * (1 + (Or(st.idolLife, 0))) * st.dur, maxLife = ws.life * (1 + (Or(st.idolLife, 0))) * st.dur, age = 0, shot = IDOL.rise + i * 0.1, flash = 0, // Ваятель: his stand longer
              gold = WEAPONS[w.id].evolved, lure = !!T(st.idolLure), lured = 0, seed = s.rng() });
            var q = s.projectiles[s.projectiles.Count - 1];
            addFx(s, new Fx { type = "quake", x = q.x, y = q.y + 2.5, r = 8, a = q.seed * 6.283, t = 0, life = 0.45, big = false });   // it thuds down in a puff of dust
          }
          s.events.Add("idol");
        }
        // an idol rises out of the ground, then throws a dart (a fan of them, evolved) at the nearest foe whenever it is ready;
        // at the end of its time it cracks and crumbles
        internal static void idolStep(Game s, Shot p, double dt)
        {
          var h = s.hero;
          p.life -= dt; p.age += dt;
          if (p.flash > 0) p.flash -= dt;
          if (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h) p.life = 0;   // left far behind
          if (p.lure && p.age >= IDOL.rise) {   // foes crowding a beckoning idol chip at it
            double n = 0;
            forEnemiesNear(s, p.x, p.y, IDOL.chipR, e => { if (!e.prop && !e.sleep && !e.under) n++; });
            if (T(n)) {
              p.life -= dt * n * IDOL.chip;
              if ((p.chipT = Or(p.chipT, 0) - dt) <= 0) { p.chipT = 0.3; addFx(s, new Fx { type = "spark", x = p.x, y = p.y - 3, vx = (p.seed - 0.5) * 60, vy = -45, c = p.gold ? "#ffd54a" : "#9aa0b8", t = 0, life = 0.3 }); }
            }
          }
          if (p.life <= 0) { addFx(s, new Fx { type = "idolfall", x = p.x, y = p.y, gold = p.gold, t = 0, life = 0.45, seed = Floor(p.seed * 1e6) }); s.events.Add("idolfall"); return; }
          if ((p.shot -= dt) > 0) return;
          var hy = p.y - IDOL.head; var t = nearestTo(s, p.x, hy, p.range);
          if (!T(t)) { p.shot = 0.1; return; }
          p.shot = p.rate * s.stats.cd; p.flash = 0.14;
          double a = Atan2(t.y - hy, t.x - p.x);
          for (int i = 0; i < p.fan; i++) {
            var da = (i - (p.fan - 1) / 2) * IDOL.spread;
            s.projectiles.Add(new Shot { kind = "dart", x = p.x, y = hy, vx = Cos(a + da) * p.speed, vy = Sin(a + da) * p.speed, dmg = p.dmg, pierce = p.dartPierce, r = 3 * s.stats.area, life = IDOL.dartLife, hit = new HashSet<double>(), kb = 25, gold = p.gold, src = p.src });
          }
          s.events.Add("idolshot");
        }

        // Зеркальный диск: `r` its reach at size 1; it glances off a frame `edge` inside the view (`top` under the bar at the top
        // of the screen), each glance speeding it up by `ramp` of its first speed (up to `rampMax` times); several are fanned
        // `fan` apart; the last `fade` s it dims away (the look only). «Перламутровое зерцало» catches shots within r + `catch`
        internal sealed class DiscK { public readonly double r = 6; public readonly double edge = 8; public readonly double top = 22; public readonly double ramp = 0.12; public readonly double rampMax = 1.6; public readonly double fan = 0.5; public readonly double fade = 0.3; public readonly double @catch = 3; }
        internal static readonly DiscK DISC = new DiscK();
        internal static void discStep(Game s, Shot p, double dt)
        {
          var h = s.hero; var hw = s.view.w / 2 - DISC.edge; var top = s.view.h / 2 - DISC.top; var bot = s.view.h / 2 - DISC.edge;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.flash > 0) p.flash -= dt;
          double side = 0;   // a glance only when it is going out through the frame: a hero running at it pushes the frame over it
          if (p.x > h.x + hw && p.vx > 0) { p.vx = -p.vx; side = 1; }
          else if (p.x < h.x - hw && p.vx < 0) { p.vx = -p.vx; side = 1; }
          if (p.y > h.y + bot && p.vy > 0) { p.vy = -p.vy; side = 2; }
          else if (p.y < h.y - top && p.vy < 0) { p.vy = -p.vy; side = 2; }
          if (T(side)) {
            p.glances++; s.discGlances++; p.flash = 0.15;
            if (p.edge > 0) p.dmg = (Nz(p.dmg0, p.dmg)) * (1 + p.edge * p.glances);   // Скоморох: each glance adds to the throw
            double sp = Hypot(p.vx, p.vy); double want = Min(p.sp0 * DISC.rampMax, sp + p.sp0 * DISC.ramp);
            p.vx *= want / sp; p.vy *= want / sp;
            addFx(s, new Fx { type = "discglint", x = p.x, y = p.y, side = side, pearl = p.pearl, t = 0, life = 0.3 });
            s.events.Add("discglance");
          }
          if (T(p.mirror)) for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];   // Перламутровое зерцало: a shot it flies through goes back as a pearl
            if (!flyingShot(z) || Abs(z.x - p.x) > p.r + DISC.@catch + z.r || Abs(z.y - p.y) > p.r + DISC.@catch + z.r) continue;
            if (Hypot(z.x - p.x, z.y - p.y) > p.r + DISC.@catch + z.r) continue;
            pearlBack(s, z, p.dmg, p.src); s.discPearls++;
          }
        }

        // Вязкая элита: a shot inside its circle crawls (moves and ages at `slow`); one loosed inside the circle is free of it
        internal static double lagK(Game s, Shot p, List<Foe> lags, TraitDef V)
        {
          Foe inn = null;
          for (var (l_e, i_e) = (lags, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; double dx = p.x - e.x, dy = p.y - e.y; if (dx * dx + dy * dy < V.r * V.r) { inn = e; break; } }
          if (!p.lagSeen) { p.lagSeen = true; if (inn != null) p.lagFree = true; }
          if (inn == null || p.lagFree) { p.lag = false; return 1; }
          if (!p.lagged) {
            p.lagged = true; s.lagShots++;
            if (!T(inn.lagShots)) s.events.Add("lagfirst");   // its circle's first catch
            inn.lagShots = Or(inn.lagShots, 0) + 1;
          }
          p.lag = true;
          return V.slow;
        }

        internal static void projectileSystem(Game s, double dt)
        {
          var h = s.hero; var V = CONFIG.elite.traits["viscous"]; var lags = new List<Foe>();
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (e.trait == "viscous" && !e.dead && !e.under) lags.Add(e); }
          for (var (l_p, i_p) = (s.projectiles, 0); i_p < l_p.Count; i_p++) { var p = l_p[i_p];
            s.dmgSrc = p.src;
            double k = 1;   // the pace of this shot's time (Вязкая элита)
            if (p.kind == "rune") { runeStep(s, p, dt); continue; }
            if (p.kind == "idol") { idolStep(s, p, dt); continue; }
            if (p.kind == "star") { starStep(s, p, dt); continue; }
            if (p.kind == "stone") { stoneStep(s, p, dt); continue; }
            if (p.kind == "tumble") { tumbleStep(s, p, dt); continue; }
            if (p.kind == "auger") { augerStep(s, p, dt); continue; }
            if (p.kind == "whirl") {
              // spiral out and back around the hero
              p.age += dt;
              var kw = p.age / p.maxLife; var R = p.range * Sin(PI * Min(1, kw)); var a = p.a0 + p.age * 4.2;
              var nx = h.x + Cos(a) * R; var ny = h.y + Sin(a) * R * 0.85;
              p.vx = (nx - p.x) / dt; p.vy = (ny - p.y) / dt; p.x = nx; p.y = ny;
            } else if (p.kind == "disc") {
              discStep(s, p, dt);
            } else if (p.kind == "sickle") {
              // boomerang: slows down on the way out, turns, then homes back into the hero's hand
              var dx = h.x - p.x; var dy = h.y - 3 - p.y; var d = Or(Hypot(dx, dy), 1);
              if (!p.back) {
                p.vx += dx / d * p.acc * dt; p.vy += dy / d * p.acc * dt;
                if (p.vx * dx + p.vy * dy > 0) { p.back = true; p.hitT.Clear(); }   // on the way back it may hit everyone again
              } else {
                double sp = Min(p.vmax, Hypot(p.vx, p.vy) + p.acc * dt * 1.5);
                p.vx = dx / d * sp; p.vy = dy / d * sp;
                if (d < 6) p.life = 0;
              }
              p.x += p.vx * dt; p.y += p.vy * dt;
              if (T(p.vacuum)) {   // Затмение: crystals and coins it passes fly to the hero
                var Vv = p.vacuum;
                for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; if (!g.mag && Abs(g.x - p.x) < Vv && Abs(g.y - p.y) < Vv) { g.mag = true; g.age = 0; } }
                for (var (l_c, i_c) = (s.pickups, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (c.kind == "coin" && !c.mag && Abs(c.x - p.x) < Vv && Abs(c.y - p.y) < Vv) { c.mag = true; c.age = 0; } }
              }
            } else {
              if (T(lags.Count) && p.kind != "thorn") k = lagK(s, p, lags, V);   // a thicket stands still: it is not a shot
              if (T(p.g)) p.vy += p.g * dt * k;
              if (T(p.homing)) {
                p.seek -= dt * k;
                if (p.seek <= 0) { p.seek = 0.12; var t = nearestTo(s, p.x, p.y, 90, p.hit, true); p.tx = t != null ? t.x : double.NaN; p.ty = t != null ? t.y : double.NaN; }
                if (!double.IsNaN(p.tx)) {
                  double sp = Hypot(p.vx, p.vy); double cur = Atan2(p.vy, p.vx); double want = Atan2(p.ty - p.y, p.tx - p.x);
                  var da = want - cur; while (da > PI) da -= PI * 2; while (da < -PI) da += PI * 2;
                  var na = cur + Max(-7 * dt * k, Min(7 * dt * k, da));
                  p.vx = Cos(na) * sp; p.vy = Sin(na) * sp;
                }
              }
              p.x += p.vx * dt * k; p.y += p.vy * dt * k;
            }
            p.life -= dt * k;
            if (T(p.spin)) p.rot += p.spin * dt * k;
            forEnemiesNear(s, p.x, p.y, p.r, e => {
              if (T(p.hitT)) {   // re-hits allowed every 0.4 s
                if (p.hitT.TryGetValue(e.id, out var last) && s.t - last < 0.4) return true;
                p.hitT[e.id] = s.t;
                var d = Or(Hypot(e.x - h.x, e.y - h.y), 1);
                if (T(p.root)) { e.slowT = Max(Or(e.slowT, 0), p.root); e.slowBy = "root"; }
                if (T(p.leech) && !(s.t - Nz(p.leechT, -1) < 0.4)) { p.leechT = s.t; h.hp = Min(h.maxHp, h.hp + p.leech); }
                s.softHit = p.kind == "thorn";   // a thicket pricks whoever stands in it twice a second: a scorch; a spinning blade is a blow
                damageEnemy(s, e, p.dmg, (e.x - h.x) / d, (e.y - h.y) / d, p.kb);
                s.softHit = false;
                return true;
              }
              if (p.hit.Contains(e.id) || p.pierce <= 0) return true;
              p.hit.Add(e.id);
              if (shieldBlocks(s, e, p.vx, p.vy)) { p.pierce = 0; return false; }   // stopped dead on the slab
              var sp = Or(Hypot(p.vx, p.vy), 1);
              if (T(p.slow)) { e.slowT = Max(Or(e.slowT, 0), p.slow); e.slowBy = "ice"; }   // (the slow's kind is only for the look)
              int g0 = s.gems.Count;
              damageEnemy(s, e, p.dmg, p.vx / sp, p.vy / sp, p.kb);
              if (p.kind == "shard")   // Гранёный венец
              {
                  s.crownHits++;
                  if (e.dead)
                  {
                      s.crownKills++;
                      if (T(p.home)) for (int i = g0; i < s.gems.Count; i++) { var g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.crownHome++; } }   // Самоцветная диадема: its crystal flies home
                      if (T(p.kid)) s.crownKidKills++;
                      if (p.split > 0) crownShatter(s, p, e);   // Княжна: it bursts and flies on
                  }
                  addFx(s, new Fx { type = "shardhit", x = e.x, y = e.y - e.r * 0.5, tier = p.tier, t = 0, life = 0.25 });
              }
              if (T(p.burn) && !e.dead && !e.prop) {   // Негасимый фонарь: the flame sets it alight (or keeps it burning)
                if (!(e.burnT > 0)) { e.burnT = 0; e.burnAcc = 0; e.burnDmg = 0; e.burnSrc = p.src; }
                e.burnT = Max(e.burnT, p.burn); e.burnDmg = Max(e.burnDmg, p.dmg * BURN.k);
              }
              if (p.kind == "soul") addFx(s, new Fx { type = "soulhit", x = e.x, y = e.y - e.r * 0.5, fire = !!T(p.burn), t = 0, life = 0.3 });
              if (p.ally && e.dead) s.allyKills++;   // Пленный стрелок's arrow felled it
              p.pierce--;
              if (p.pierce <= 0 && s.stats.temper > 0 && !p.ally && (Or(p.tempered, 0)) < CONFIG.hero.temper.most && s.rng() < s.stats.temper) temperShot(s, p, e);
              if (p.pierce <= 0) return false;
            return true; });
            if (p.pierce <= 0) p.life = 0;
            if (p.kind != "whirl" && p.kind != "thorn" && p.kind != "sickle" && p.kind != "disc" && (Abs(p.x - h.x) > s.view.w || Abs(p.y - h.y) > s.view.h)) p.life = 0;
          }
          s.projectiles = s.projectiles.FindAll(p => p.life > 0);
        }

        // Калёный наконечник: the shot that would have stopped in `e` goes on through it, a step hotter (CONFIG.hero.temper)
        internal static void temperShot(Game s, Shot p, Foe e)
        {
          var Tr = CONFIG.hero.temper;
          if (!T(p.tempered)) p.dmg0 = p.dmg;
          p.pierce = 1; p.tempered = (Or(p.tempered, 0)) + 1; s.tempers++;
          p.dmg = p.dmg0 * (1 + Tr.heat * p.tempered);   // hotter each time it goes on through
          if (p.tempered > s.temperBest) s.temperBest = p.tempered;
          if (s.t - s.temperFxAt < Tr.fxGap) return;
          s.temperFxAt = s.t;
          var v = Or(Hypot(p.vx, p.vy), 1);
          addFx(s, new Fx { type = "temper", x = e.x + p.vx / v * (e.r + 1), y = e.y - e.r * 0.4 + p.vy / v * (e.r + 1), ux = p.vx / v, uy = p.vy / v, heat = p.tempered, t = 0, life = 0.4, seed = e.id + s.tempers });
          s.events.Add("temper");
        }

        // ---------- pickups ----------

    }
}
