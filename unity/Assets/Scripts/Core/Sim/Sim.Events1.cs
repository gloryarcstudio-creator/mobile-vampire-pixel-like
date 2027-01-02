// core.js lines 1437–1857: map events: the bell, the herd, the tide, the blizzard, the avalanche, the rift, the dry storm, hunger, the shadow at the heels, the closing ring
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
        internal static void alarmSystem(Game s, double dt)
        {
          var A = CONFIG.alarm;
          if (!s.alarmOn && s.t >= s.alarmT) {
            s.alarmT = s.t + A.every;
            if (!(s.finale && !s.endless)) { s.alarmOn = true; s.alarmEnd = s.t + A.dur; s.tollT = s.t + A.toll; s.alarmEv = 0; s.events.Add("alarm"); }
          }
          double k = 0;
          if (s.alarmOn) {
            if (s.t >= s.alarmEnd) { s.alarmOn = false; s.alarms++; s.alarmBest = Max(s.alarmBest, s.alarmEv); s.events.Add("alarmend"); }
            else {
              k = Max(0, Min(1, (s.t - (s.alarmEnd - A.dur)) / A.ramp, (s.alarmEnd - s.t) / A.ramp));
              if (s.t >= s.tollT) { s.tollT = s.t + A.toll; s.events.Add("toll"); }
            }
          }
          s.alarm = k;
        }

        // Сумеречное стадо (maps with `herd`): every CONFIG.herd.every seconds a herd of twilight stags crosses the field
        // in a few passes. Each pass marks a horizontal lane through the hero first (s.herd.go), then the stags gallop
        // along it from off screen: foes in the way are trampled, the hero is hurt once if caught. Not during the finale.
        internal static void herdSystem(Game s, double dt)
        {
          var H = CONFIG.herd; var h = s.hero;
          if (!T(s.herdLeft) && !T(s.herd) && s.t >= s.herdT) {
            s.herdT = s.t + H.every;
            if (!(s.finale && !s.endless)) { s.herdLeft = H.waves; s.herdNext = s.t; s.herdEv = 0; s.events.Add("herd"); }
          }
          if (!T(s.herd) && s.herdLeft > 0 && s.t >= s.herdNext) {   // mark the next lane
            s.herdLeft--;
            s.herd = new Herd { id = ++s.herdN, y = h.y + (s.rng() * 2 - 1) * H.aim, dir = s.rng() < 0.5 ? -1 : 1, go = s.t + H.warn, deer = null, hit = false };
            s.events.Add("herdwarn");
          }
          var g = s.herd;
          if (!T(g) || s.t < g.go) return;
          if (!T(g.deer)) {   // the stags burst in from beyond the edge of the screen, in three loose rows
            var L = s.view.w / 2 + H.edge; var row = H.half - H.r * 0.8;
            g.x0 = h.x - g.dir * L; g.x1 = h.x + g.dir * L; g.deer = new List<HerdDeer>();
            for (int i = 0; i < H.n; i++) g.deer.Add(new HerdDeer { x = g.x0 - g.dir * (i * H.spread / H.n + s.rng() * 8), y = g.y + ((i % 3) - 1) * row + (s.rng() - 0.5) * 3, ph = s.rng() * 4 });
            s.events.Add("herdgo");
          }
          var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          double left = 0;
          for (var (l_d, i_d) = (g.deer, 0); i_d < l_d.Count; i_d++) { var d = l_d[i_d];
            d.x += g.dir * H.speed * dt;
            if (g.dir * (d.x - g.x1) > 0) continue;
            left++;
            if (!g.hit && h.iframes <= 0 && Abs(h.x - d.x) < H.r + h.r && Abs(h.y - d.y) < H.r * 0.8 + h.r) { hurtHero(s, H.hurt, "herd"); g.hit = true; }
            forEnemiesNear(s, d.x, d.y, H.r, e => {
              if (e.herdHit == g.id || (!e.prop && ENEMIES[e.type].thief)) return;
              e.herdHit = g.id;
              var dmg = e.boss ? e.maxHp * H.boss : e.elite ? e.maxHp * H.elite : e.hp * 2 + 50;
              damageEnemy(s, e, dmg, g.dir, 0, H.kb);
              if (e.dead && !e.boss && !e.elite && !e.prop) { s.trampled++; s.herdEv++; }
            });
          }
          s.dmgSrc = src;
          if (T(left)) return;
          s.herd = null; s.herdNext = s.t + H.gap;
          if (!T(s.herdLeft)) { s.herds++; s.herdBest = Max(s.herdBest, s.herdEv); s.events.Add("herdend"); }
        }

        // Прилив (maps with `tide`): every CONFIG.tide.every seconds the mire swells for a while (s.tide 0..1 scales the pools
        // in bogAt), and drowned climb out of the pools nearest the hero. Not during the Dusk Lord's finale.
        internal static void tideSystem(Game s, double dt)
        {
          var Tr = CONFIG.tide; var h = s.hero;
          if (!s.tideOn && s.t >= s.tideT) {
            s.tideT = s.t + Tr.every;
            if (!(s.finale && !s.endless)) {
              s.tideOn = true; s.tideEnd = s.t + Tr.dur; s.tideWet = !!h.wade;
              s.events.Add("tide");
              if (!MAPS[s.mapId].bog) return;   // no mire here to rise from
              var B = CONFIG.bog; double hx = Floor(h.x / B.cell); double hy = Floor(h.y / B.cell); var pools = new List<(double d, BogPool p)>();
              for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
                var p = bogPool(s, hx + i, hy + j);
                if (!T(p)) continue;
                double d = Hypot(p.x - h.x, p.y - h.y);
                if (d > Tr.near + p.r && d < Tr.far) pools.Add((d, p));
              }
              StableSort(pools, (a, b) => Cmp(a.d - b.d));
              for (int pi = 0; pi < Min(pools.Count, Tr.rise); pi++) { var p = pools[pi].p;
                var c = spawnEnemy(s, "drowned", p.x, p.y);
                c.risen = true; c.riseT = B.riseT;
              }
            }
          }
          double k = 0;
          if (s.tideOn) {
            if (s.t >= s.tideEnd) { s.tideOn = false; s.tides++; if (!s.tideWet) s.tidesDry++; s.events.Add("tideend"); }
            else { k = Max(0, Min(1, (s.t - (s.tideEnd - Tr.dur)) / Tr.ramp, (s.tideEnd - s.t) / Tr.ramp)); if (h.wade) s.tideWet = true; }   // «Сухие ноги»
          }
          s.tide = k;
        }

        // Метель (maps with `blizzard`): every CONFIG.blizzard.every seconds the wind rises for a while, left or right.
        // s.wind is its strength with sign; the hero's step adds it, loose crystals and floating enemies are carried along.
        // Not during the Dusk Lord's finale.
        internal static void blizzardSystem(Game s, double dt)
        {
          var B = CONFIG.blizzard;
          if (!s.windOn && s.t >= s.windT) {
            s.windT = s.t + B.every;
            if (!(s.finale && !s.endless)) {
              s.windOn = true; s.windEnd = s.t + B.dur; s.windDir = s.rng() < 0.5 ? -1 : 1; s.windEv = 0;
              s.events.Add("blizzard");
            }
          }
          double k = 0;
          if (s.windOn) {
            if (s.t >= s.windEnd) { s.windOn = false; s.winds++; s.windBest = Max(s.windBest, s.windEv); s.events.Add("blizzardend"); }
            else k = Max(0, Min(1, (s.t - (s.windEnd - B.dur)) / B.ramp, (s.windEnd - s.t) / B.ramp));
          }
          s.wind = k * s.windDir;
          if (!T(s.wind)) return;
          for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; if (!g.mag) g.x += s.wind * B.gems * dt; }
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e]; if (!e.boss && !e.dead && ENEMIES[e.type].@float) e.x += s.wind * B.push * B.floaters * dt; }
        }

        // Лавина (maps with `avalanche`): every CONFIG.avalanche.every seconds crags stand out of the snow round the hero, and a
        // moment later a wall of snow rolls down the whole screen; in the lee below each crag it parts. s.aval: the crags, the
        // wall's sides (x0, x1), where it starts and ends (y0, y1) and its leading edge (wy, null while it gathers).
        // Not during the Dusk Lord's finale.
        internal static void avalancheSystem(Game s, double dt)
        {
          var A = CONFIG.avalanche; var h = s.hero;
          if (!T(s.aval) && s.t >= s.avalT) {
            s.avalT = s.t + A.every;
            if (!(s.finale && !s.endless)) {
              var xs = new List<double> { h.x + (s.rng() * 2 - 1) * A.near };   // one within reach of the hero
              double spread = Min(A.spread, s.view.w / 2 - 14);   // all on the screen
              for (int tries = 0; xs.Count < A.crags && tries < 24; tries++) {
                var x = h.x + (s.rng() * 2 - 1) * spread;
                if (xs.TrueForAll(c => Abs(c - x) > A.lee * 2)) xs.Add(x);
              }
              var half = s.view.w / 2 + A.edge; var vh = s.view.h / 2 + 20;
              s.aval = new Aval { id = ++s.avalN, t = 0, x0 = h.x - half, x1 = h.x + half, y0 = h.y - vh, y1 = h.y + vh, crags = xs.ConvertAll(x => new AvalCrag { x = x, y = h.y - A.above }), wy = double.NaN, hit = false, hitT = 0, ev = 0 };
              s.events.Add("avalanche");
            }
          }
          var v = s.aval;
          if (!T(v)) return;
          v.t += dt;
          if (v.t < A.warn) return;
          if (double.IsNaN(v.wy)) { v.wy = v.y0; s.events.Add("avalgo"); }
          v.wy += A.speed * dt;
          var top = v.wy - A.depth;
          bool inWall(double x, double y) => x > v.x0 && x < v.x1 && y > top && y < v.wy && !v.crags.Exists(c => Abs(x - c.x) < A.lee / 2 && y > c.y);
          if (v.hitT > 0) { v.hitT -= dt; h.y += A.speed * dt; }   // carried down
          else if (!v.hit && h.iframes <= 0 && !(h.dashT > 0) && inWall(h.x, h.y + CONFIG.bog.foot)) {
            hurtHero(s, A.hurt, "avalanche", h.x, top); v.hit = true; v.hitT = A.carry; s.avalHits++; s.events.Add("avalhit");
          }
          for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g]; if (!g.mag && inWall(g.x, g.y)) g.y += A.speed * dt; }   // loose crystals ride down with it
          var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.under || e.sleep || e.prop || e.avalHit == v.id) continue;
            var d = ENEMIES[e.type];
            if (d.@float || d.ghost || d.thief || !inWall(e.x, e.y)) continue;   // fliers and spirits pass over it
            e.avalHit = v.id;
            damageEnemy(s, e, e.boss ? e.maxHp * A.boss : e.elite ? e.maxHp * A.elite : e.hp * 2 + 50, 0, 1, A.kb);
            if (e.dead && !e.boss && !e.elite) { s.buried++; v.ev++; }
          }
          s.dmgSrc = src;
          if (top > v.y1) for (int i = 0; i < v.crags.Count; i++) { var c = v.crags[i]; addFx(s, new Fx { type = "cragsink", x = c.x, y = c.y, v = i, t = 0, life = 0.6 }); }
          if (top > v.y1) { s.aval = null; s.avalanches++; s.avalBest = Max(s.avalBest, v.ev); if (!v.hit) s.avalDry++; s.events.Add("avalend"); }
        }

        // Разлом (maps with `rift`): a jagged crack across the screen near the hero; it glows and runs along its course, then
        // lava wells up in it. Placed by the run's bog hash (no rng), so where it opens does not reshuffle the run
        internal static double riftDist(List<double[]> pts, double x, double y)
        {   // how far a point is from the crack's line
          double best = 1e9;
          for (int i = 1; i < pts.Count; i++) {
            double ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1], vx = bx - ax, vy = by - ay, L = Or(vx * vx + vy * vy, 1);
            double k = Max(0, Min(1, ((x - ax) * vx + (y - ay) * vy) / L)); double d = Hypot(ax + vx * k - x, ay + vy * k - y);
            if (d < best) best = d;
          }
          return best;
        }
        internal static void riftSystem(Game s, double dt)
        {
          var C = CONFIG.rift; var h = s.hero;
          if (!T(s.rift)) {
            s.riftT = s.t + C.every;
            if (s.finale && !s.endless) return;
            var n = ++s.riftN; Func<double, double> u = k => bogHash(s.bogSeed, 1100 + n, k);
            var ang = u(0) * PI; double cs = Cos(ang); double sn = Sin(ang); var side = u(1) < 0.5 ? -1 : 1;
            var off = (C.near[0] + (C.near[1] - C.near[0]) * u(2)) * side; var cx = h.x - sn * off; var cy = h.y + CONFIG.bog.foot + cs * off;
            double L = Hypot(s.view.w, s.view.h) / 2 + 24; var pts = new List<double[]>();
            for (int i = 0; i <= C.segs; i++) {
              var a = -L + 2 * L * i / C.segs; var j = i == 0 || i == C.segs ? 0 : (u(3 + i) - 0.5) * 2 * C.jag;
              pts.Add(new double[] { cx + cs * a - sn * j, cy + sn * a + cs * j });
            }
            s.rift = new Rift { id = n, t = 0, pts = pts, from = u(30) < 0.5 ? 0 : 1, hit = false, open = false, acc = 0, kills = 0 };
            s.events.Add("riftcrack");
            return;
          }
          var r = s.rift;
          r.t += dt;
          if (r.t < C.warn) return;
          var end = C.warn + C.open;
          if (!r.open && r.t < end) { r.open = true; s.events.Add("riftopen"); r.acc = C.every2; }
          if (r.t < end) {
            var fd = riftDist(r.pts, h.x, h.y + CONFIG.bog.foot);
            if (fd < C.w && !(h.dashT > 0) && h.iframes <= 0 && h.hp > 0) {
              hurtHero(s, drakeShell(s, r.hit ? C.tick : C.hurt), "rift", h.x, h.y);
              if (!r.hit) { r.hit = true; s.riftHits++; }
              s.events.Add("rifthit");
              addFx(s, new Fx { type = "rifthit", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.45 });
            }
            if ((r.acc += dt) >= C.every2) {   // the seam burns what walks into it
              r.acc -= C.every2;
              var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
              s.dmgSrc = null;   // not a weapon: stays out of the damage report
              for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.under || e.sleep || e.prop) continue;
                var d = ENEMIES[e.type];
                if (d.@float || riftDist(r.pts, e.x, e.y + e.r * 0.6) > C.w + e.r * 0.5) continue;   // fliers pass over it
                s.softHit = true;
                damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, 0, 0);
                s.softHit = false;
                if (e.dead) { if (!e.boss && !e.elite) { s.riftKills++; r.kills++; } }
                else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
              }
              s.dmgSrc = src;
            }
            return;
          }
          if (r.open) {   // the lava sinks: it cools to a dark scar
            r.open = false; s.rifts++; s.riftBest = Max(s.riftBest, r.kills); if (!r.hit) s.riftDry++;
            s.events.Add("riftcool");
          }
          if (r.t >= end + C.cool) s.rift = null;
        }

        // Сухая гроза (maps with `thunder`): bolts set the grass alight and the fire runs over the ground cell by cell. Where the
        // bolts fall and how the fire runs come from the run's bog hash, not the rng (the blows on the foes still draw it, as all blows do).
        // A cell is { i, j, at, b, sp }: it burns from `at` (it may be set to catch later, and an earlier offer wins while it
        // waits) for `burn` s, then lies as ash; `b` is the bolt whose fire it is, `sp` whether it has passed the fire on
        internal static int thunderCellAt(Game s, double x, double y)
        {   // what lies on the ground at a point: 0 nothing (or not yet), 1 flames, 2 ash
          var st = s.thunder;
          if (!T(st)) return 0;
          var C = CONFIG.thunder; var c = st.cells[JsNum.ToString(Floor(x / C.cell)) + "," + JsNum.ToString(Floor(y / C.cell))];
          if (!T(c) || st.t < c.at) return 0;
          return st.t - c.at < C.burn ? 1 : 2;
        }
        internal static void thunderOffer(Game s, Thunder st, double b, double i, double j, double at, bool force)
        {   // the fire reaches a cell: it catches at `at` unless it may not burn
          var C = CONFIG.thunder; var k = JsNum.ToString(i) + "," + JsNum.ToString(j); var c = st.cells[k];
          if (T(c)) { if (st.t < c.at && at < c.at) c.at = at; return; }
          var B = st.bolts[(int)b]; Func<double, double> u = q => bogHash(s.bogSeed + 1009 * q + 7 * st.id, i, j);
          if (!T(force)) {
            if (u(1) < C.damp) return;   // damp grass: it never catches
            var dx = (i + 0.5) * C.cell - B.x; var dy = (j + 0.5) * C.cell - B.y;
            if (Hypot(dx, dy) > B.R * (0.85 + 0.3 * u(3))) return;
          }
          st.cells[k] = new ThunderCell { i = i, j = j, at = at, b = b, sp = 0 };
          st.front.Add(k);
        }
        internal static void thunderSystem(Game s, double dt)
        {
          var C = CONFIG.thunder; var h = s.hero; var foot = CONFIG.bog.foot;
          if (!T(s.thunder)) {
            if (s.t < s.thunderT) return;
            s.thunderT = s.t + C.every;
            if (s.finale && !s.endless) return;
            s.thunder = new Thunder { id = ++s.thunderN, t = 0, bolts = new List<ThunderBolt>(), cells = new JsMap<ThunderCell>(), front = new List<string>(), acc = 0, heat = 0, next = 0, hit = false, kills = 0, @out = -1 };
            s.events.Add("thunderup");
          }
          var st = s.thunder;
          st.t += dt;
          while (st.bolts.Count < C.strikes && st.t >= st.bolts.Count * C.gap) {   // the next bolt is marked: ahead of the hero, give or take
            double k = st.bolts.Count; Func<double, double> u = q => bogHash(s.bogSeed, 2900 + st.id * 8 + k, q);
            double @base = h.moving ? Atan2(h.dirY, h.dirX) : u(0) * PI * 2; double a = @base + (u(1) - 0.5) * 2.4;
            var d = C.dist[0] + (C.dist[1] - C.dist[0]) * u(2);
            st.bolts.Add(new ThunderBolt { x = h.x + Cos(a) * d, y = h.y + foot + Sin(a) * d, at = st.t + C.warn, hit = false, R = C.R[0] + (C.R[1] - C.R[0]) * u(3) });
            if (T(k)) s.events.Add("thunderwarn");
          }
          for (int b = 0; b < st.bolts.Count; b++) {   // a bolt strikes: the grass round it flares up at once
            var B = st.bolts[b];
            if (B.hit || st.t < B.at) continue;
            B.hit = true; s.thunderBolts++;
            double ci = Floor(B.x / C.cell); double cj = Floor(B.y / C.cell);
            for (int di = -1; di <= 1; di++) for (int dj = -1; dj <= 1; dj++) thunderOffer(s, st, b, ci + di, cj + dj, st.t, true);
            var src = s.dmgSrc;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
              if (e.dead || e.under || e.sleep || e.prop) continue;
              var dx = e.x - B.x; var dy = e.y + e.r * 0.6 - B.y; double d = Hypot(dx, dy);
              if (d > C.boltR + e.r) continue;
              s.softHit = true;
              damageEnemy(s, e, C.boltDmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / (Or(d, 1)), dy / (Or(d, 1)), 60);
              s.softHit = false;
              if (e.dead && !e.boss && !e.elite) { s.thunderKills++; st.kills++; }
            }
            s.dmgSrc = src;
            addFx(s, new Fx { type = "thunderbolt", x = B.x, y = B.y, t = 0, life = 0.6, seed = st.id * 8 + b });
            s.events.Add("thunderbolt");
          }
          var F = st.front;   // the fire runs on: each cell, as it catches, offers itself to its eight neighbours
          int w = 0;
          for (int q = 0; q < F.Count; q++) {
            var c = st.cells[F[q]];
            if (!T(c.sp) && st.t >= c.at) {
              c.sp = 1; s.thunderCells++;
              for (int di = -1; di <= 1; di++) for (int dj = -1; dj <= 1; dj++) {
                if (!T(di) && !T(dj)) continue;
                var ni = c.i + di; var nj = c.j + dj; var slow = 0.7 + 0.6 * bogHash(s.bogSeed + 2018 + 7 * st.id, ni, nj);
                thunderOffer(s, st, c.b, ni, nj, c.at + C.spread * slow * (T(di) && T(dj) ? 1.41 : 1), false);
              }
            }
            if (!T(c.sp) || st.t - c.at < C.burn) F[w++] = F[q];
          }
          F.RemoveRange(w, F.Count - w);
          if (T(F.Count)) {
            var inF = h.hp > 0 && !(h.dashT > 0) && !T(h.fly) && thunderCellAt(s, h.x, h.y + foot) == 1;
            if (!inF) st.heat = 0;
            else if ((st.heat += dt) >= C.grace && h.iframes <= 0 && s.t >= st.next) {   // standing in flames: a grace, then a burn now and then
              st.next = s.t + C.tick;
              hurtHero(s, C.hurt, "thunder", h.x, h.y);
              if (!st.hit) { st.hit = true; s.thunderHits++; }
              s.thunderBurns++;
              s.events.Add("thunderhit");
              addFx(s, new Fx { type = "thunderhit", x = h.x, y = h.y + foot, t = 0, life = 0.45 });
            }
            if ((st.acc += dt) >= C.every2) {   // the flames burn what walks in them
              st.acc -= C.every2;
              var src = s.dmgSrc; var dmg = C.dmg + C.perMin * s.t / 60;
              s.dmgSrc = null;
              for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.under || e.sleep || e.prop || ENEMIES[e.type].@float || e.state == "sky") continue;   // fliers pass over it
                if (thunderCellAt(s, e.x, e.y + e.r * 0.6) != 1) continue;
                s.softHit = true;
                damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, 0, 0);
                s.softHit = false;
                if (e.dead) { if (!e.boss && !e.elite) { s.thunderKills++; st.kills++; } }
                else if (!(e.burnT > 0)) { e.burnT = C.burnFoe; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
              }
              s.dmgSrc = src;
            }
          } else st.heat = 0;
          if (st.@out < 0 && st.bolts.Count >= C.strikes && st.bolts.TrueForAll(B => B.hit) && F.Count == 0) {   // the fire is out: ash is left
            st.@out = st.t; s.thunders++; s.thunderBest = Max(s.thunderBest, st.kills); if (!st.hit) s.thunderDry++;
            s.events.Add("thunderout");
          }
          if (st.@out >= 0 && st.t >= st.@out + C.scar) s.thunder = null;
        }

        // «Тень по пятам»: the path the hero walked is kept a sample every `step` s; his shadow is where he was `lag` s ago, so
        // it goes everywhere he went, at his pace, and stops where he stopped. It sets out (rises) `lag` s after the run starts,
        // or after the clock jumped (a test or a loaded run); meeting it hurts unless he is dashing. `heelWarn`: he has stood
        // still long enough that it is `warn` s from reaching him (a ring closes in at his feet, 'heelnear' once a stand)
        // Испытание «Голодный край»: fullness melts a second a second; fallen foes feed it (feedHero), less as the run goes on. Empty, hunger
        // bites the hero every `tick` s: straight off his health (no wound flash, no iframes: a ward or a dash can't turn it
        // aside), counted in «Раны» as 'hunger'
        internal static bool hungerOn(Game s) => chMod(s, "hunger", 0, MaxOf) > 0;
        // «Тяжёлая сума»: how full the pouch is (the part of the experience bar filled; 0 without the trial)
        internal static bool pouchOn(Game s) => chMod(s, "pouch", 0, MaxOf) > 0;
        internal static double pouchLoad(Game s) => pouchOn(s) && s.xpNext > 0 ? Math.Max(0, Math.Min(1, s.xp / s.xpNext)) : 0;
        internal static void feedHero(Game s, double v)
        {
          var C = CONFIG.hunger; var was = s.full;
          s.full = Min(C.max, s.full + v); s.fed += s.full - was;
          if (was <= 0 && s.full > 0) s.events.Add("sated");
        }
        internal static void hungerSystem(Game s, double dt)
        {
          if (!hungerOn(s) || s.over) return;
          var C = CONFIG.hunger; var h = s.hero;
          if (s.t < C.from) return;
          var was = s.full;
          s.full = Max(0, s.full - dt);
          if (was >= C.warn && s.full < C.warn) s.events.Add("hungerlow");
          if (s.full > 0) { s.starveT = 0; return; }
          if (was > 0) s.events.Add("starving");
          if ((s.starveT -= dt) > 0) return;
          s.starveT += C.tick;
          var d = C.starve * C.tick;
          h.hp -= d; s.hurtBy["hunger"] = Or(s.hurtBy["hunger"], 0) + d; s.lastHurt = "hunger";
          s.starveDmg += d; s.starved += C.tick;
          addFx(s, new Fx { type = "num", x = h.x, y = h.y - 14, v = d, starve = true, t = 0, life = 0.6 });
          s.events.Add("starve");
        }
        internal static void heelSystem(Game s, double dt)
        {
          var lag = heelLag(s);
          if (!T(lag)) return;
          var C = CONFIG.heels; var h = s.hero; var tr = s.trail; var last = tr.Count > 0 ? tr[tr.Count - 1] : null;
          if (!T(last) || last[0] > s.t || s.t - last[0] > 1) { s.trail = new List<double[]> { new double[] { s.t, h.x, h.y } }; s.heelFrom = s.t; s.heel = null; return; }
          if (s.t - last[0] >= C.step - 1e-9) tr.Add(new double[] { s.t, h.x, h.y });
          var Tr = s.t - lag;
          while (tr.Count > 2 && tr[1][0] <= Tr) tr.RemoveAt(0);
          if (Tr < s.heelFrom) { s.heel = null; return; }
          var a = tr[0]; var b = tr.Count > 1 ? tr[1] : a; var k = b[0] > a[0] ? Max(0, Min(1, (Tr - a[0]) / (b[0] - a[0]))) : 0;
          var x = a[1] + (b[1] - a[1]) * k; var y = a[2] + (b[2] - a[2]) * k; var o = s.heel;
          var dx = T(o) ? x - o.x : 0; bool moving = Hypot(dx, T(o) ? y - o.y : 0) > 2 * dt;
          if (!T(o)) s.events.Add("heelrise");
          s.heel = new Heel { x = x, y = y, age = Tr - s.heelFrom, face = Abs(dx) > 1e-4 ? Sign(dx) : T(o) ? o.face : 1, moving = moving };
          var still = !h.moving && !(h.dashT > 0);
          if (!still || s.stillT < lag - C.warn) s.heelWarn = false;
          else if (!s.heelWarn) { s.heelWarn = true; s.events.Add("heelnear"); }
          if (s.heel.age < C.rise || h.iframes > 0 || h.dashT > 0 || h.hp <= 0) return;
          if (Hypot(h.x - x, h.y - y) < C.r) {
            hurtHero(s, C.dmg, "heels", x, y); s.heelHits++; s.events.Add("heelhit");
            addFx(s, new Fx { type = "heelhit", x = h.x, y = h.y, t = 0, life = 0.5 });
          }
        }

        // Испытание «Око сумрака»: now and then an eye opens on the ground round the hero and looks for him. `s.stare`: st
        // "open" → "look" → "shut", t how long in it, x, y its middle (it drifts after his feet while it opens), beat the beats struck,
        // seen (it has caught him moving), lost (something carried or held him, so it has not really looked at him), cd s till it
        // strikes again. Only his own steps count, the stick or a dash: not a slide on ice, not the wind; under Шапка-невидимка
        // it does not see him at all
        internal static bool stareOn(Game s) => chMod(s, "stare", 0, Max) > 0;
        internal static bool stareIn(Stare w, double x, double y) { var C = CONFIG.stare; double q = (x - w.x) / C.r; return Abs(q) < 1 && Abs(y - w.y) < C.h * (1 - q * q); }   // between its lids
        internal static void stareSystem(Game s, double dt)
        {
            var C = CONFIG.stare; var h = s.hero; var w = s.stare; double foot = CONFIG.bog.foot; bool free = swapFree(s);
            if (w == null)
            {
                if (s.t < s.stareT || !free || h.hp <= 0) return;
                s.stare = new Stare { st = "open", t = 0, x = h.x, y = h.y + foot, beat = 0, seen = false, lost = false, cd = 0 };
                s.stareT = s.t + C.every; s.stares++;
                s.events.Add("stareopen");
                return;
            }
            w.t += dt;
            if (w.st == "open")
            {
                double k = Min(1, dt * C.follow), b = Min(C.beats - 1, Floor(w.t / C.warn * C.beats));
                w.x += (h.x - w.x) * k; w.y += (h.y + foot - w.y) * k;
                if (b > w.beat) { w.beat = b; s.events.Add("starebeat"); }
                if (w.t >= C.warn) { w.st = "look"; w.t = 0; s.events.Add("starelook"); }
            }
            else if (w.st == "look")
            {
                if (!free) w.lost = true;
                if (w.cd > 0) w.cd -= dt;
                if (free && w.t > C.grace && !(s.hatT > 0) && (h.moving || h.dashT > 0))
                {
                    if (!w.seen) { w.seen = true; s.stareSeen++; s.events.Add("stareseen"); }
                    if (!(w.cd > 0) && !(h.iframes > 0) && h.hp > 0)
                    {
                        w.cd = C.again;
                        if (hurtHero(s, C.dmg + C.perMin * s.t / 60, "stare", h.x, h.y - 40)) s.stareHits++;
                        addFx(s, new Fx { type = "starehit", x = h.x, y = h.y + foot, t = 0, life = 0.45 });
                        s.events.Add("starehit");
                    }
                }
                if (w.t < C.look) return;
                if (!w.seen && !w.lost) stareTurn(s, w);
                w.st = "shut"; w.t = 0; s.events.Add("stareshut");
            }
            else if (w.t >= C.shut) s.stare = null;
        }
        // it has not found him: the gaze turns on whoever else is between its lids
        internal static void stareTurn(Game s, Stare w)
        {
            var C = CONFIG.stare; var src = s.dmgSrc; double dmg = C.burn * enemyHpMul(s);
            int n = 0;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            forEnemiesNear(s, w.x, w.y, C.r + 12, e =>
            {
                if (e.dead || e.prop || e.sleep || e.under || e.blink != null || e.riseT > 0 || !stareIn(w, e.x, e.y + e.r * 0.5)) return;
                damageEnemy(s, e, dmg, 0, 0, 0);
                n++;
                if (e.dead) s.stareKills++;
                else if (!e.boss) e.dazeT = Max(Or(e.dazeT, 0), C.daze);
            });
            s.dmgSrc = src;
            s.stareTurns++; s.stareFoes += n;
            addFx(s, new Fx { type = "stareturn", x = w.x, y = w.y, n = n, t = 0, life = 0.5 });
            s.events.Add("stareturn");
        }

        // Испытание «Тесный круг»: the dusk closes round the spot where the run began. The next ring shows `warn` s ahead
        // ('closewarn'), then the dusk closes to it ('closeshrink' … 'closed'). Outside the ring the hero burns, a blow every
        // `tick` s once he has stayed out `grace` s (a graze of the rim while dodging costs nothing)
        internal static void closingSystem(Game s, double dt)
        {
          if (!closingOn(s)) return;
          var C = CONFIG.closing; var h = s.hero; var R = closeRing(s.t); double st = R.next != null ? R.next.i * 2 + (R.next.warn ? 1 : 2) : double.NaN;
          if (!Eq(st, s.closeStep)) {
            if (!double.IsNaN(st)) s.events.Add(T(st % 2) ? "closewarn" : "closeshrink");
            else if (!double.IsNaN(s.closeStep)) s.events.Add("closed");
            s.closeStep = st;
          }
          s.closeR = R.r;
          var dx = h.x - s.closeX; var dy = h.y - s.closeY; double d = Hypot(dx, dy);
          s.closeOut = d > R.r;
          if (!s.closeOut || h.hp <= 0) { s.closeOutRun = 0; return; }
          s.closeOutT += dt; s.closeOutRun += dt;
          if (s.closeOutRun < C.grace || s.t - s.closeBurnAt < C.tick - 1e-9 || h.iframes > 0) return;   // a graze of the rim is let off
          s.closeBurnAt = s.t;
          var o = R.r / (Or(d, 1));   // traced to the ring's edge, where the dusk reaches in from
          hurtHero(s, C.dmg + C.perMin * s.t / 60, "closing", s.closeX + dx * o, s.closeY + dy * o);
          s.closeBurns++; s.events.Add("closeburn");
          addFx(s, new Fx { type = "closeburn", x = h.x, y = h.y, t = 0, life = 0.45 });
        }

        // Огненный дождь (maps with `meteors`): a shower of burning stones every CONFIG.meteor.every seconds.
        // Each stone marks its spot first; about half aim where the hero is heading. Not during the Dusk Lord's finale.
    }
}
