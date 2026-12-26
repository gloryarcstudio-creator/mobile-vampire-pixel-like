// core.js lines 3137–3934: the foes' own moves, part 2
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
        internal static (double, double) yetiAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var R = ENEMIES[e.type].roll;
          if (double.IsNaN(e.rollCd)) e.rollCd = R.first;
          if (e.state == "heave") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.state = "toss"; e.stateT = R.rest;
            var o = e.r + R.r[0];
            s.hazards.Add(new Hazard { kind = "snowball", by = e.type, x = e.x + e.cdx * o, y = e.y + e.cdy * o, vx = e.cdx * R.speed, vy = e.cdy * R.speed, r = R.r[0], t = 0, life = R.life, dmg = e.dmg * R.hit, crush = R.crush * enemyHpMul(s), from = e.id, hit = new List<double>() });
            addFx(s, new Fx { type = "puff", x = e.x + e.cdx * o, y = e.y + e.cdy * o + 3, r = 6, t = 0, life = 0.4 });
            s.events.Add("roll");
            return (0, 0);
          }
          if (e.state == "toss") { if ((e.stateT -= dt) <= 0) e.state = null; return (0, 0); }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;   // only from where the hero can see him
          if ((e.rollCd -= dt) <= 0 && d < R.range && d > R.near && seen && !(s.t - s.lastHeave < R.gap)) {
            e.state = "heave"; e.stateT = R.windup; e.cdx = dx / d; e.cdy = dy / d; s.lastHeave = s.t;
            e.rollCd = R.every * (0.85 + (e.id % 4) * 0.1);
            s.events.Add("heave");
            return (0, 0);
          }
          return (dx / d * spd, dy / d * spd);
        }

        // a snowball rolling down its lane: it grows, flattens foes (each once) and lanterns, and bursts on the hero
        internal static void rollSnowball(Game s, Hazard z)
        {
          var R = ENEMIES["yeti"].roll; var h = s.hero;
          z.r = R.r[0] + (R.r[1] - R.r[0]) * Min(1, z.t / R.grow);
          if (Floor(z.t / 0.14) != Floor((z.t - (double)1 / 60) / 0.14)) addFx(s, new Fx { type = "puff", x = z.x - z.vx * 0.12, y = z.y + z.r * 0.8, r = 1.5 + z.r * 0.15, t = 0, life = 0.35 });   // snow kicked up behind
          var vl = Or(Hypot(z.vx, z.vy), 1);
          forEnemiesNear(s, z.x, z.y, z.r, o => {
            if (o.prop) { if (o.vein) veinChip(s, o, "hit"); else if (T(o.charmOf)) charmChip(s, o); else if (T(o.gyreOf)) gyreChip(s, o); else breakProp(s, o); return; }
            if (o.id == z.from || z.hit.Contains(o.id)) return;
            z.hit.Add(o.id);
            if (o.sleep) wakeMimic(s, o);
            o.hp -= z.crush; o.flash = 0.12;
            if (!o.boss) { var sg = (o.y - z.y) * z.vx - (o.x - z.x) * z.vy >= 0 ? 1 : -1; o.kbx += -z.vy / vl * sg * 110; o.kby += z.vx / vl * sg * 110; }   // shoved aside, out of the lane
            addFx(s, new Fx { type = "num", x = o.x, y = o.y - o.r - 3, v = Round(z.crush), snow = true, t = 0, life = 0.6 });
            s.events.Add("crush");
            if (o.hp <= 0) killEnemy(s, o);
          });
          var dx = z.x - h.x; var dy = z.y - h.y; var rr = z.r + h.r;
          if (z.t >= z.life || (h.iframes <= 0 && dx * dx + dy * dy < rr * rr)) {
            var hit = z.t < z.life;
            if (hit) hurtHero(s, z.dmg, z.by, z.x - z.vx * z.t, z.y - z.vy * z.t);
            z.dead = true;
            addFx(s, new Fx { type = "puff", x = z.x, y = z.y, r = z.r * 1.3, t = 0, life = 0.5 });
            for (int i = 0; i < 10; i++) {
              var a = (double)i / 10 * PI * 2; var v = 30 + (i % 3) * 16;
              addFx(s, new Fx { type = "spark", x = z.x, y = z.y, vx = Cos(a) * v, vy = Sin(a) * v * 0.6 - 30, c = T(i % 2) ? "#ffffff" : "#b9efff", t = 0, life = 0.5 });
            }
            s.events.Add(hit ? "snowhit" : "snowburst");
          }
        }

        // Болотный удильщик: keeps at a distance like a caster; ready, on screen and no other angler just cast, he locks the line
        // toward the hero while the lure blazes ('lure', the line shows), then casts the hook down it and waits ('reel') while it is out.
        internal static (double, double) anglerAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].hook;
          if (double.IsNaN(e.hookCd)) e.hookCd = K.first;
          if (e.state == "lure") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            var (lx, ly) = lureAt(e, K);
            s.hazards.Add(new Hazard { kind = "hook", x = lx, y = ly, vx = e.cdx * K.speed, vy = e.cdy * K.speed, r = K.r, t = 0, life = 99, dmg = e.dmg * K.hit, from = e.id, mode = "out", ox = lx, oy = ly });
            e.state = "reel";
            s.events.Add("hookcast");
            return (0, 0);
          }
          if (e.state == "reel") {   // the hook is out; it clears the state when it comes back or lets go
            if (!s.hazards.Exists(z => z.kind == "hook" && z.from == e.id && !z.dead)) { e.state = null; e.hookCd = K.every * (0.85 + (e.id % 4) * 0.1); }
            return (0, 0);
          }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < K.keep * 1.15) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.hookCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastHook < K.gap)) {
            e.state = "lure"; e.stateT = K.windup; e.cdx = dx / d; e.cdy = dy / d; s.lastHook = s.t;
            s.events.Add("hookup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Кикимора: keeps at a distance like a caster; ready, on screen and no other one just threw, she gathers a clump of mire
        // over her head ('gather'), then flings it where the hero will be if he keeps going (no further than `reach` from her).
        // The clump flies as a 'muckball' hazard to its spot; a moment to straighten up ('rest'), and she shuffles on
        internal static (double, double) kikimoraAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].muck; var h = s.hero;
          if (double.IsNaN(e.muckCd)) e.muckCd = K.first;
          if (e.state == "gather") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            var go = h.moving ? CONFIG.hero.speed * s.stats.speed * (K.fly + K.lead) : 0;
            var mx = h.x + h.dirX * go - e.x; var my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;   // at his feet
            var ml = Or(Hypot(mx, my), 1);
            if (ml > K.reach) { mx *= K.reach / ml; my *= K.reach / ml; }
            var x0 = e.x + (mx < 0 ? -3 : 3); var y0 = e.y - 12;
            s.hazards.Add(new Hazard { kind = "muckball", x = e.x + mx, y = e.y + my, x0 = x0, y0 = y0, vx = 0, vy = 0, r = K.hit, dmg = K.dmg, t = 0, life = K.fly, by = e.type, seed = (e.id * 0.618) % 1 });
            e.spr = null; e.state = "rest"; e.stateT = K.rest; e.cdx = mx < 0 ? -1 : 1; e.cdy = 0;
            s.mucks++; s.events.Add("muckthrow");
            return (0, 0);
          }
          if (e.state == "rest") { if ((e.stateT -= dt) <= 0) { e.state = null; e.muckCd = K.every * (0.85 + (e.id % 4) * 0.1); } return (0, 0); }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < K.keep * 1.15) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.muckCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastMuck < K.gap)) {
            e.state = "gather"; e.spr = "kikimoraHeave"; e.stateT = K.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastMuck = s.t;
            s.events.Add("muckup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Белка-шишкомёт: keeps off the hero like a caster, strafing; ready, on screen, `near`..`range` from him and no other
        // squirrel just threw, she sits up ('situp', the squirrelAim pose) with a pine cone over her head, then lobs it at his
        // feet where he will be if he keeps going (no further than `reach`). The cone flies as a 'cone' hazard (coneLand);
        // a moment on her hind legs ('flick'), and she scampers on
        internal static (double, double) squirrelAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var L = ENEMIES[e.type].lob; var h = s.hero;
          if (double.IsNaN(e.coneCd)) e.coneCd = L.first;
          if (T(e.spr) && e.state != "situp") e.spr = null;   // knocked out of her pose by something else: down on all fours
          if (e.state == "situp") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            var go = h.moving ? CONFIG.hero.speed * s.stats.speed * L.fly * L.lead : 0;
            var mx = h.x + h.dirX * go - e.x; var my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;   // at his feet
            var ml = Or(Hypot(mx, my), 1);
            if (ml > L.reach) { mx *= L.reach / ml; my *= L.reach / ml; }
            var ll = Or(Hypot(mx, my), 1);
            s.hazards.Add(new Hazard { kind = "cone", x = e.x + mx, y = e.y + my, x0 = e.x + (mx < 0 ? -2 : 2), y0 = e.y + 4, h0 = 9, ux = mx / ll, uy = my / ll, vx = 0, vy = 0, r = L.r, dmg = e.shotDmg, t = 0, life = L.fly, hop = 0, by = e.type, seed = (e.id * 0.618 + s.cones * 0.371) % 1 });
            e.spr = null; e.state = "flick"; e.stateT = L.rest; e.cdx = mx < 0 ? -1 : 1; e.cdy = 0;
            s.cones++; s.events.Add("conethrow");
            return (0, 0);
          }
          if (e.state == "flick") { if ((e.stateT -= dt) <= 0) { e.state = null; e.coneCd = L.every * (0.85 + (e.id % 4) * 0.1); } return (0, 0); }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < L.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < L.keep * 1.15) { var sd = T(e.id % 2) ? 0.55 : -0.55; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.coneCd -= dt) <= 0 && d < L.range && d > L.near && seen && !(s.t - s.lastCone < L.gap)) {
            e.state = "situp"; e.spr = "squirrelAim"; e.stateT = L.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastCone = s.t;
            s.events.Add("coneup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Гоблин-подрывник: keeps off like a caster; ready, he lights a fuse (a spark over his head), runs in to where the hero
        // is going, crouches and sets a charge at his feet ('powder' hazard, sap: his own numbers; it smoulders, see sapWait),
        // then runs off. No rng
        internal static (double, double) sapperAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var P = ENEMIES[e.type].sap; var h = s.hero;
          if (double.IsNaN(e.sapCd)) e.sapCd = P.first;
          if (T(e.spr) && e.state != "run" && e.state != "plant" && e.state != "light") e.spr = null;   // knocked out of his business by something else
          if (e.state == "light") { e.cdx = dx < 0 ? -1 : 1; if ((e.stateT -= dt) <= 0) { e.state = "run"; e.stateT = P.dash; e.spr = "sapperCarry"; } return (0, 0); }
          if (e.state == "run") {
            e.stateT -= dt;
            var go = h.moving && !(h.dashT > 0) ? CONFIG.hero.speed * s.stats.speed * P.lead : 0;   // where the hero will be
            var tx = dx + (T(go) ? h.dirX * go : 0); var ty = dy + (T(go) ? h.dirY * go : 0); var td = Or(Hypot(tx, ty), 1);
            if (td > P.near && e.stateT > 0) { e.cdx = tx / td; e.cdy = ty / td; return (tx / td * spd * P.run, ty / td * spd * P.run); }
            e.state = "plant"; e.stateT = P.plant; e.spr = "sapperPlant"; e.cdx = dx < 0 ? -1 : 1;
            return (0, 0);
          }
          if (e.state == "plant") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            var x = e.x + (e.cdx < 0 ? -3 : 3); var y = e.y + 3;
            s.hazards.Add(new Hazard { kind = "powder", sap = true, lit = false, x = x, y = y, vx = 0, vy = 0, r = P.r, trip = P.trip, dmg = e.shotDmg, foeDmg = P.foeDmg, by = e.type, t = 0, life = P.wait });
            s.sapPlanted++;
            addFx(s, new Fx { type = "sapplant", x = x, y = y, t = 0, life = 0.35 });
            s.events.Add("sapplant");
            e.spr = null; e.state = "flee"; e.stateT = P.flee;
            return (0, 0);
          }
          if (e.state == "flee") {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.sapCd = P.every * (0.85 + (e.id % 4) * 0.1); return (0, 0); }
            e.cdx = -dx / d; e.cdy = -dy / d;
            return (-dx / d * spd * P.run, -dy / d * spd * P.run);
          }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < P.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < P.keep * 1.15) { var sd = T(e.id % 2) ? 0.55 : -0.55; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.sapCd -= dt) <= 0 && d < P.range && seen && !(s.t - s.lastSap < P.gap)) {
            e.state = "light"; e.stateT = P.light; e.spr = "sapperCarry"; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastSap = s.t;
            s.events.Add("saplit");
            return (0, 0);
          }
          return (vx, vy);
        }
        // a Гоблин-подрывник's charge smoulders where he set it: from `arm` s on, the hero stepping within `trip` (not in a
        // dash, not flung by a geyser) makes it flare, and it goes off `fuse` s later; left alone `wait` s, it catches by itself
        // and burns `burn` s, its ring reddening, before it goes off
        internal static void sapWait(Game s, Hazard z)
        {
          var P = ENEMIES[z.by].sap; var h = s.hero;
          var near = z.t >= P.arm && !(h.dashT > 0) && !T(h.fly) && Hypot(h.x - z.x, h.y - z.y) < z.trip;
          if (!near && z.t < z.life) return;
          z.lit = true; z.t = 0; z.life = near ? P.fuse : P.burn;
          if (near) { s.sapTrips++; s.events.Add("saptrip"); addFx(s, new Fx { type = "sapflare", x = z.x, y = z.y, t = 0, life = 0.3 }); }
        }
        // the cone comes down: a hero within its ring (not dashing, not just hurt) is struck and it stops there; else on the
        // first landing it bounces on `hop` along its flight and comes down once more, `bounce` s later, in a smaller ring
        internal static void coneLand(Game s, Hazard z)
        {
          var h = s.hero; var L = ENEMIES[z.by].lob;
          bool hit = false;
          if (h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
            hit = true;
            if (hurtHero(s, z.dmg, z.by, z.x0, z.y0) != false) { s.coneHits++; if (T(z.hop)) s.coneHopHits++; s.events.Add("conehit"); }
          }
          addFx(s, new Fx { type = "coneland", x = z.x, y = z.y, r = z.r, hop = z.hop, hit = hit, seed = z.seed, t = 0, life = T(z.hop) || hit ? 0.55 : 0.4 });
          if (hit || T(z.hop)) { z.dead = true; if (!hit) s.events.Add("conerest"); return; }
          z.x0 = z.x; z.y0 = z.y; z.h0 = 0; z.x += z.ux * L.hop; z.y += z.uy * L.hop; z.t = 0; z.life = L.bounce; z.r = L.r2; z.hop = 1;
          s.coneHops++; s.events.Add("conebounce");
        }
        // Бобр-запрудник: walks in like any walker; ready, on screen, `near`..`range` from the hero and no dam begun just now, he
        // stops and slaps his tail ('slap'): the dam-to-be (e.dam: middle, the way across, the logs' spots) shows on the ground.
        // Then the logs rise as heaps (s.mounds with `dam`, the id of the dam) and he gets his breath back ('rest')
        // Снежные ловчие (pass): a pair with a rope of ice between them. The first to come calls the second out of the snow at its
        // side; then each makes for its own flank of the hero, across the way the pair comes, so the rope sweeps over him. The
        // first of the two (side 1) judges the rope: a hero within `w` of it is caught. One fallen, the other walks on alone
        internal static Foe trapperMate(Game s, Foe e)
        {
          if (double.IsNaN(e.mate)) return null;
          var m = s.enemies.Find(o => o.id == e.mate);
          return T(m) && !m.dead ? m : null;
        }
        internal static (double, double) trapperAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double vx, double vy)
        {
          var K = ENEMIES[e.type].rope; var h = s.hero;
          if (double.IsNaN(e.mate) && !e.mateLost) {   // the second steps out of the snow beside it, across its way
            var qx = -dy / d; var qy = dx / d; var nm = spawnEnemy(s, e.type, e.x + qx * K.span * 0.8, e.y + qy * K.span * 0.8);
            e.mate = nm.id; nm.mate = e.id; e.side = 1; nm.side = -1; s.ropePairs++;
            addFx(s, new Fx { type = "puff", x = nm.x, y = nm.y + 4, r = 6, t = 0, life = 0.5 });
          }
          var m = trapperMate(s, e);
          if (!T(m)) {   // alone: the rope lies in the snow, it walks like anyone
            if (!double.IsNaN(e.mate)) { e.mate = double.NaN; e.mateLost = true; s.ropeDrops++; addFx(s, new Fx { type = "ropedrop", x = e.x, y = e.y, t = 0, life = 0.6 }); s.events.Add("ropedrop"); }
            return (vx, vy);
          }
          // the pair's way: from between them to the hero; the flanks lie across it
          var mx = (e.x + m.x) / 2; var my = (e.y + m.y) / 2; var ax = h.x - mx; var ay = h.y - my; var al = Or(Hypot(ax, ay), 1);
          var px = -ay / al; var py = ax / al; var side = Or(e.side, 1);
          if (e.passT > 0) {   // having swept over him, they run on past and wheel round for another go
            e.passT -= dt;
            var md0 = Or(Hypot(m.x - e.x, m.y - e.y), 1); var sp = md0 < K.span ? -0.5 : 0;   // and spread out again as they go
            vx = e.pdx * spd * K.run + (m.x - e.x) / md0 * spd * sp; vy = e.pdy * spd * K.run + (m.y - e.y) / md0 * spd * sp;
            if (Abs(vx) > 1) e.cdx = Sign(vx);
            return (vx, vy);
          }
          // which flank is ours: keep to the side we stand on, so the two never cross
          var mine = ((e.x - m.x) * px + (e.y - m.y) * py) >= 0 ? 1 : -1;
          var tx = h.x + px * mine * K.span * 0.5 + ax / al * 6; var ty = h.y + py * mine * K.span * 0.5 + ay / al * 6;
          var gx = tx - e.x; var gy = ty - e.y; var gl = Or(Hypot(gx, gy), 1);
          vx = gx / gl * spd; vy = gy / gl * spd;
          double md = Hypot(m.x - e.x, m.y - e.y);
          if (md > K.span * 1.1) { var q = K.pull * spd * Min(1, (md - K.span * 1.1) / K.span); vx += (m.x - e.x) / md * q; vy += (m.y - e.y) / md * q; }   // the rope draws them together
          if (Abs(vx) > 1) e.cdx = Sign(vx);
          if (side == 1 && md <= K.max) {   // the rope: one judge a pair
            var ex = m.x - e.x; var ey = m.y - e.y; var L2 = Or(ex * ex + ey * ey, 1); double u = Max(0, Min(1, ((h.x - e.x) * ex + (h.y - e.y) * ey) / L2));
            var cx = e.x + ex * u; var cy = e.y + ey * u; double rd = Hypot(h.x - cx, h.y - cy);
            if (!e.warned && rd < K.near && d < s.view.h) { e.warned = true; s.events.Add("ropenear"); }
            if (rd < K.w + h.r * 0.5 && u > 0.04 && u < 0.96 && md >= K.span * K.taut && !(h.dashT > 0) && h.iframes <= 0 && h.hp > 0 && !(s.t - (Nz(e.ropeAt, -1e9)) < K.gap)) {
              e.ropeAt = m.ropeAt = s.t;
              e.passT = m.passT = K.pass; e.pdx = m.pdx = ax / al; e.pdy = m.pdy = ay / al;
              if (hurtHero(s, e.dmg * K.mul, e.type, cx, cy)) { s.ropeT = Max(s.ropeT, K.t); s.ropeHits++; s.events.Add("roped"); }
              addFx(s, new Fx { type = "ropesnap", x = h.x, y = h.y + 6, t = 0, life = 0.4 });
            }
          }
          return (vx, vy);
        }

        internal static (double, double) beaverAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy)
        {
          var K = ENEMIES[e.type].dam; var h = s.hero;
          if (double.IsNaN(e.damCd)) e.damCd = K.first;
          if (e.state == "slap") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            raiseDam(s, e.dam, K);
            e.state = "rest"; e.stateT = K.rest; e.spr = null; e.dam = null;
            return (0, 0);
          }
          if (e.state == "rest") { if ((e.stateT -= dt) <= 0) { e.state = null; e.damCd = K.every * (0.85 + (e.id % 4) * 0.1); } return (0, 0); }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.damCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastDam < K.gap)) {
            var go = (h.moving ? CONFIG.hero.speed * s.stats.speed * K.windup : 0) + K.ahead; var ux = h.dirX; var uy = h.dirY;
            var cx = h.x + ux * go; var cy = h.y + CONFIG.bog.foot + uy * go; var logs = new List<FoeDamLog>();   // across his way, at his feet's level
            for (int i = 0; i < K.n; i++) { var o = (i - (K.n - 1) / 2) * K.step; logs.Add(new FoeDamLog { x = cx - uy * o, y = cy + ux * o }); }
            e.dam = new FoeDam { x = cx, y = cy, ax = -uy, ay = ux, logs = logs, id = ++s.damId };
            e.state = "slap"; e.spr = "beaverSlap"; e.stateT = K.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastDam = s.t;
            s.events.Add("damup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // the logs come up out of the mire where their shadows lay; with `max` dams standing the oldest one sinks now
        internal static void raiseDam(Game s, /*?*/ FoeDam D, /*?*/ EnemyDefDam K)
        {
          var ids = new List<double>();   // the dams standing, oldest first ([...new Set(…)])
          for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (T(m.dam) && m.t < m.life - K.sink && !ids.Contains(m.dam)) ids.Add(m.dam); }
          if (ids.Count >= K.max) for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (m.dam == ids[0]) m.t = Max(m.t, m.life - K.sink); }
          for (int i = 0; i < D.logs.Count; i++) { var g = D.logs[i];
            s.mounds.Add(new Mound { x = g.x, y = g.y, r = K.log, t = 0, life = K.life, seed = ((D.id * 0.618 + i * 0.37) % 1), dam = D.id, ax = D.ax, ay = D.ay, i = i });
            addFx(s, new Fx { type = "logsplash", x = g.x, y = g.y, t = 0, life = 0.5, seed = i });
          }
          s.dams++; s.damLogs += D.logs.Count;
          s.events.Add("dam");
        }
        // Кварцевый звонарь: keeps his distance like the kikimora; ready, he raises his fork ('tell': the openings of the ring are
        // picked now, so the lanes show), then strikes it and a 'ringwave' runs out from his feet; a moment ('rest') and on he goes
        internal static (double, double) ringerAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].ring;
          if (double.IsNaN(e.ringCd)) e.ringCd = K.first;
          if (e.state == "tell") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            s.hazards.Add(new Hazard { kind = "ringwave", x = e.x, y = e.y + CONFIG.bog.foot, vx = 0, vy = 0, r = 0, R = 0, off = e.ringOff, n = K.gaps, gw = K.gapW, band = K.band, speed = K.speed, dmg = K.hurt, t = 0, life = K.reach / K.speed, by = e.type, hitB = false, slip = false });
            e.spr = null; e.state = "rest"; e.stateT = K.rest;
            s.rings++; s.events.Add("ringwave");
            return (0, 0);
          }
          if (e.state == "rest") { if ((e.stateT -= dt) <= 0) { e.state = null; e.ringCd = K.every * (0.85 + (e.id % 4) * 0.1); } return (0, 0); }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < K.keep * 1.15) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.ringCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastRing < K.gap)) {
            e.state = "tell"; e.spr = "ringerTell"; e.stateT = K.tell; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastRing = s.t;
            e.ringOff = s.rng() * PI * 2 / K.gaps;   // where the openings will be
            s.events.Add("ringtell");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Ветродуй: keeps his distance; ready, he plants his feet and fills his cheeks (the wedge shows on the sand), then blows:
        // a hero in the wedge (not dashing) is pushed away from his mouth, hardest close by, and stung once a blast
        // Жаробрюх: walks at the hero, waddling faster once close; near him it stops and swells, its fuse burning down, then
        // bursts where it stands (a 'blast' left in the hazards, so the fire is dealt in hazardSystem, not mid-march)
        internal static (double, double) bloaterAct(Game s, Foe e, double dt, double d, double vx, double vy)
        {
          var B = ENEMIES[e.type].blast;
          if (e.state == "swell") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.dead = true; e.burst = true; s.blasts++;   // its own fire: no gem, no kill
            s.hazards.Add(new Hazard { kind = "blast", x = e.x, y = e.y, vx = 0, vy = 0, r = B.r, dmg = 0, t = 0, life = 0, safe = false });
            return (0, 0);
          }
          if (e.elite) return (vx, vy);   // an elite fights on; it bursts only when felled
          if (d < B.near) {
            e.state = "swell"; e.stateT = B.fuse; e.cdx = s.hero.x > e.x ? 1 : -1;
            s.events.Add("swellup");
            return (0, 0);
          }
          return d < B.far ? (vx * B.rush, vy * B.rush) : (vx, vy);
        }
        // the burst: the hero within `r` is burnt (unless the fuse had not caught: `safe`), and every foe within it
        internal static void blastAt(Game s, Hazard z)
        {
          var B = ENEMIES["bloater"].blast; var h = s.hero;
          if (!z.safe && h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - z.x, h.y - z.y) < B.r + h.r) {
            if (hurtHero(s, B.hurt, "bloater", z.x, z.y) != false) { s.blastHits++; s.events.Add("blasthit"); }
          }
          var k0 = s.kills; var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_o, i_o) = (new List<Foe>(s.enemies), 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o];
            if (o.dead || o.under || o.sleep || o.prop) continue;
            var ox = o.x - z.x; var oy = o.y - z.y; double q = Hypot(ox, oy);
            if (q < B.r + o.r) damageEnemy(s, o, o.boss ? B.foe * B.boss : B.foe, ox / (Or(q, 1)), oy / (Or(q, 1)), B.kb);
          }
          s.dmgSrc = src; s.blastKills += s.kills - k0;
          addFx(s, new Fx { type = "blast", x = z.x, y = z.y, r = B.r, t = 0, life = 0.55, safe = z.safe });
          s.events.Add("blast");
        }
        // Огнёвка: unlit, it flies at the nearest fire it sees (looked for every `scan` s), else at the hero, fluttering side to
        // side; touching the fire, it catches. Alight, it rushes at the hero, setting alight every foe it brushes, and bursts on
        // him, or where its fire runs out
        internal static (double, double) mothAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var M = ENEMIES[e.type].moth; var h = s.hero;
          double fl = Sin(s.t * 9 + e.phase) * M.flut;   // the flutter, across its way
          if (e.litT > 0) {
            if ((e.litT -= dt) <= 0 || d < e.r + h.r) { mothBurst(s, e, false); return (0, 0); }
            mothCatch(s, e, M);
            double v = spd * M.rush;
            e.cdx = dx / d;
            return (dx / d * v - dy / d * fl, dy / d * v + dx / d * fl);
          }
          if ((e.scanT = Or(e.scanT, 0) - dt) <= 0) { e.scanT = M.scan; mothLook(s, e, M); }
          if (e.fireR > 0) {
            double fx = e.fireX - e.x, fy = e.fireY - e.y, fd = Or(Hypot(fx, fy), 1);
            if (fd < e.fireR + e.r) {   // there: is the fire still burning where it was?
              mothLook(s, e, M);
              if (e.fireR > 0 && Hypot(e.fireX - e.x, e.fireY - e.y) < e.fireR + e.r) { mothLight(s, e, M); return (0, 0); }
            }
            if (e.fireR > 0) {
              double v = spd * M.seek;
              e.cdx = fx / fd;
              return (fx / fd * v - fy / fd * fl, fy / fd * v + fx / fd * fl);
            }
          }
          e.cdx = dx / d;
          return (dx / d * spd - dy / d * fl, dy / d * spd + dx / d * fl);
        }
        // the nearest fire within `see` (by its edge): a smouldering patch, a burning foe, a moth alight; none: fireR 0
        internal static void mothLook(Game s, Foe e, EnemyDefMoth M)
        {
          double best = M.see, bx = 0, by = 0, br = 0;
          foreach (var z in s.hazards) {
            if (z.kind != "ember" || z.dead || z.t >= z.life) continue;
            double q = Hypot(z.x - e.x, z.y - e.y) - z.r;
            if (q < best) { best = q; bx = z.x; by = z.y; br = z.r; }
          }
          forEnemiesNear(s, e.x, e.y, M.see, (Foe o) => {
            if (o == e || o.prop || o.sleep || !(o.burnT > 0 || o.litT > 0)) return;
            double q = Hypot(o.x - e.x, o.y - e.y) - o.r;
            if (q < best) { best = q; bx = o.x; by = o.y; br = o.r; }
          });
          e.fireX = bx; e.fireY = by; e.fireR = br;
        }
        internal static void mothLight(Game s, Foe e, EnemyDefMoth M)
        {
          e.litT = M.lit; e.fireR = 0; s.mothLit++;
          addFx(s, new Fx { type = "mothlight", x = e.x, y = e.y, t = 0, life = 0.35 });
          if (Abs(e.x - s.hero.x) < s.view.w / 2 && Abs(e.y - s.hero.y) < s.view.h / 2 && s.t - s.mothSndT > M.gap) { s.mothSndT = s.t; s.events.Add("mothlit"); }
        }
        // a moth alight sets alight whatever it brushes: a foe smoulders `catch` s, another moth catches
        internal static void mothCatch(Game s, Foe e, EnemyDefMoth M)
        {
          forEnemiesNear(s, e.x, e.y, e.r, (Foe o) => {
            if (o == e || o.prop || o.sleep || o.boss) return;
            if (T(ENEMIES[o.type].moth)) { if (!(o.litT > 0)) mothLight(s, o, M); return; }
            if (o.burnT > M.@catch * 0.5) return;
            o.burnT = M.@catch; o.burnDmg = M.burn * enemyHpMul(s); o.burnSrc = null; o.burnAcc = 0; s.mothCaught++;
            addFx(s, new Fx { type = "spark", x = o.x, y = o.y - 4, vx = (o.x - e.x) * 3, vy = -40, c = "#ffc54a", t = 0, life = 0.3 });
          });
        }
        // it bursts (a 'mothfire' left in the hazards, dealt in hazardSystem): flown into the hero or its fire spent (it goes with
        // it: no gem, no kill), or felled (`safe`: the hero is spared)
        internal static void mothBurst(Game s, Foe e, bool safe)
        {
          var M = ENEMIES[e.type].moth;
          if (e.burst) return;
          e.burst = true; e.litT = 0; s.mothBursts++;
          if (!e.dead) e.dead = true;
          s.hazards.Add(new Hazard { kind = "mothfire", x = e.x, y = e.y, vx = 0, vy = 0, r = M.r, dmg = 0, t = 0, life = 0, safe = safe, hurt = e.dmg * M.hurt, foe = M.foe * enemyHpMul(s), burn = M.burn * enemyHpMul(s) });
        }
        internal static void mothFire(Game s, Hazard z)
        {
          var M = ENEMIES["firemoth"].moth; var h = s.hero;
          if (!z.safe && h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - z.x, h.y - z.y) < z.r + h.r) {
            if (hurtHero(s, z.hurt, "firemoth", z.x, z.y) != false) { s.mothHits++; s.events.Add("mothhit"); }
          }
          var k0 = s.kills; var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          for (var (l_o, i_o) = (new List<Foe>(s.enemies), 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o];
            if (o.dead || o.under || o.sleep || o.prop) continue;
            var ox = o.x - z.x; var oy = o.y - z.y; double q = Hypot(ox, oy);
            if (q >= z.r + o.r) continue;
            if (T(ENEMIES[o.type].moth)) { if (!(o.litT > 0)) mothLight(s, o, M); continue; }   // a moth in the flare catches fire instead
            damageEnemy(s, o, o.boss ? z.foe * M.boss : z.foe, ox / (Or(q, 1)), oy / (Or(q, 1)), M.kb);
            if (!o.dead && !(o.burnT > M.@catch * 0.5)) { o.burnT = M.@catch; o.burnDmg = z.burn; o.burnSrc = null; o.burnAcc = 0; }
          }
          s.dmgSrc = src; s.mothKills += s.kills - k0;
          addFx(s, new Fx { type = "mothfire", x = z.x, y = z.y, r = z.r, t = 0, life = 0.45, safe = z.safe });
          if (Abs(z.x - h.x) < s.view.w / 2 + 10 && Abs(z.y - h.y) < s.view.h / 2 + 10) s.events.Add("mothfire");
        }
        // Пепельная наседка: waddles on; when due and near the hero (and fewer than `max` of her eggs lie about), she squats
        // and lays a Жаркое яйцо behind her, on the side away from him
        internal static (double, double) brooderAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var L = ENEMIES[e.type].lay;
          if (double.IsNaN(e.layCd)) e.layCd = L.first;
          if (e.state == "squat") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.state = null; e.spr = null; e.layCd = L.every;
            var egg = spawnEnemy(s, L.egg, e.x - dx / d * L.back, e.y - dy / d * L.back + 2);
            egg.mother = e.id;
            s.eggsLaid++; s.events.Add("lay");
            return (0, 0);
          }
          if ((e.layCd -= dt) <= 0) {
            if (d < L.near && s.enemies.FindAll(o => o.mother == e.id && !o.dead).Count < L.max) {
              e.state = "squat"; e.stateT = L.squat; e.spr = "brooderSquat"; e.cdx = dx > 0 ? 1 : -1;
              s.events.Add("squat");
              return (0, 0);
            }
            e.layCd = 0.5;   // too far, or her clutch is full: she looks again a little later
          }
          return (dx / d * spd, dy / d * spd);
        }
        // Жаркое яйцо: when its time is up it bursts, and `n` cinders worth `xp` each climb out round it
        internal static void eggAct(Game s, Foe e, double dt)
        {
          var E = ENEMIES[e.type].egg;
          if ((e.hatchT -= dt) > 0) return;
          e.dead = true; s.eggsHatched++;
          for (int i = 0; i < E.n; i++) {
            var a = e.phase + i / E.n * PI * 2;
            var m = spawnEnemy(s, E.into, e.x + Cos(a) * E.ring, e.y + Sin(a) * E.ring * 0.7);
            m.xp = E.xp; m.riseT = m.riseMax = E.rise; m.hatched = true;
          }
          addFx(s, new Fx { type = "egghatch", x = e.x, y = e.y, seed = e.phase, t = 0, life = 0.55 });
          s.events.Add("hatch");
        }

        internal static (double, double) blowerAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].blow; var h = s.hero;
          if (double.IsNaN(e.blowCd)) e.blowCd = K.first;
          if (e.state == "tell") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.state = "blow"; e.stateT = K.blow; e.spr = "blowerBlow"; e.blowHit = false;
            s.blows++; s.events.Add("blow");
            return (0, 0);
          }
          if (e.state == "blow") {
            var fx = h.x - e.x; var fy = h.y - e.y; var fd = Or(Hypot(fx, fy), 1);
            var da = Atan2(fy, fx) - e.blowA; da = Atan2(Sin(da), Cos(da));
            if (fd <= K.len && Abs(da) <= K.arc && !(h.dashT > 0)) {
              var k = K.push * (1 - 0.5 * fd / K.len) * dt;   // strongest close to his mouth
              h.x += fx / fd * k; h.y += fy / fd * k; s.blownBy += k; s.blownAt = s.t;
              if (!e.blowHit && h.iframes <= 0) {
                e.blowHit = true; s.blowHits++;
                hurtHero(s, e.dmg * K.sting, e.type, e.x, e.y);
                s.events.Add("blowhit");
              }
            }
            if ((e.stateT -= dt) <= 0) { e.state = "rest"; e.stateT = K.rest; e.spr = null; }
            return (0, 0);
          }
          if (e.state == "rest") { if ((e.stateT -= dt) <= 0) { e.state = null; e.blowCd = K.every * (0.85 + (e.id % 4) * 0.1); } return (0, 0); }
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < K.keep * 1.15) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.blowCd -= dt) <= 0 && d < K.range && seen && !(s.t - s.lastBlow < K.gap)) {
            e.state = "tell"; e.spr = "blowerTell"; e.stateT = K.tell; e.blowA = Atan2(dy, dx); e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastBlow = s.t;
            s.events.Add("blowtell");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Самострельщик: walks keeping his distance; near the hero (on screen, his `every` s past) he sets the crossbow on its
        // stand ('brace'), takes aim ('sight': e.aimA follows the hero at `turn` rad/s, still for the last `lock` s), looses a
        // quarrel down the line (no sooner than `gap` s after anyone's last), cranks the string back ('span') for the next of
        // his `shots`, and at last packs up ('stow') and walks on. While set he stands, turned the way he aims
        internal static (double, double) arbalistAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var P = ENEMIES[e.type].siege; var h = s.hero;
          if (double.IsNaN(e.siegeCd)) e.siegeCd = P.first;
          if (T(e.spr) && !Has(new[] { "brace", "sight", "span", "stow" }, e.state)) e.spr = null;   // knocked out of his business by something else
          void face()
          {
            e.cdx = Cos(e.aimA) < 0 ? -1 : 1;
            e.cdy = 0;
          }
          if (e.state == "brace") {
            e.aimA = Atan2(dy, dx); face();
            if ((e.stateT -= dt) <= 0) { e.state = "sight"; e.stateT = P.aim; e.aimLock = false; s.events.Add("siegeaim"); }
            return (0, 0);
          }
          if (e.state == "sight") {
            e.stateT -= dt;
            if (e.stateT > P.@lock) {   // the line follows the hero, but no faster than the heavy bow turns on its stand
              double want = Atan2(dy, dx); double da = Atan2(Sin(want - e.aimA), Cos(want - e.aimA)); var m = P.turn * dt;
              e.aimA += Max(-m, Min(m, da)); face();
            } else if (!e.aimLock) { e.aimLock = true; s.events.Add("siegelock"); }
            if (e.stateT <= 0 && s.t - s.lastQuarrel >= P.gap) {
              double ca = Cos(e.aimA); double sa = Sin(e.aimA); var ox = e.x + ca * P.nose; var oy = e.y + sa * P.nose;
              s.hazards.Add(new Hazard { kind = "quarrel", x = ox, y = oy, ox = ox, oy = oy, vx = ca * P.speed, vy = sa * P.speed, r = P.w, dmg = e.shotDmg, foeDmg = P.foe, kb = P.kb, by = e.type, from = e.id, hit = new List<double>(), t = 0, life = P.len / P.speed, dead = false });
              s.quarrelShots++; s.lastQuarrel = s.t; e.siegeShots = (Or(e.siegeShots, 0)) + 1;
              e.kbx -= ca * 40; e.kby -= sa * 40;   // the kick of the bow
              addFx(s, new Fx { type = "quarrelloose", x = ox, y = oy, a = e.aimA, t = 0, life = 0.3 });
              s.events.Add("quarrel");
              if (e.siegeShots < P.shots && d < P.near * 1.3) { e.state = "span"; e.stateT = P.reload; e.spr = "arbalistSpan"; }
              else { e.state = "stow"; e.stateT = P.pack; e.spr = "arbalistSpan"; }
            }
            return (0, 0);
          }
          if (e.state == "span") {
            if ((e.stateT -= dt) <= 0) {
              if (d < P.near * 1.3) { e.state = "sight"; e.stateT = P.aim; e.aimLock = false; e.spr = "arbalistSet"; s.events.Add("siegeaim"); }
              else { e.state = "stow"; e.stateT = P.pack; }
            }
            return (0, 0);
          }
          if (e.state == "stow") {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.spr = null; e.siegeShots = 0; e.siegeCd = P.every * (0.85 + (e.id % 4) * 0.1); }
            return (0, 0);
          }
          var vx = dx / d * spd; var vy = dy / d * spd;
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if (!seen) {}   // off screen he comes on
          else if (d < P.keep * 0.7) { vx = -vx; vy = -vy; }
          else if (d < P.keep * 1.1) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          if ((e.siegeCd -= dt) <= 0 && d < P.near && seen) {
            e.state = "brace"; e.stateT = P.set; e.spr = "arbalistSet"; e.siegeShots = 0; e.aimA = Atan2(dy, dx); face();
            s.events.Add("siegeset");
            return (0, 0);
          }
          return (vx, vy);
        }
        // a quarrel in flight: swept along its step (it outruns a radius check), it strikes the hero it crosses (not in a dash)
        // and flies on; every foe it crosses takes a blow (not the shooter, not a boss), once
        internal static void quarrelStep(Game s, Hazard z, double dt)
        {
          var h = s.hero; var ax = z.x - z.vx * dt; var ay = z.y - z.vy * dt; var v = Or(Hypot(z.vx, z.vy), 1); var nx = z.vx / v; var ny = z.vy / v;
          if (!z.struck) {
            var q = segDist(h.x, h.y, ax, ay, z.x, z.y);
            if (q < z.r + h.r && h.iframes <= 0 && !(h.dashT > 0)) {
              z.struck = true;
              if (hurtHero(s, z.dmg, z.by, z.ox, z.oy) != false) { s.quarrelHits++; s.events.Add("quarrelhit"); }
              addFx(s, new Fx { type = "quarrelhit", x = h.x, y = h.y, a = Atan2(ny, nx), t = 0, life = 0.35 });
            } else if (q < z.r + h.r + CONFIG.graze) z.close = true;
            else if (z.close && !z.grazed && (h.x - z.x) * nx + (h.y - z.y) * ny < 0) {   // it flew past within a step of him
              z.grazed = true; s.dodges++; s.quarrelGrazes++; s.events.Add("graze");
              addFx(s, new Fx { type = "graze", x = z.x, y = z.y, vx = z.vx, vy = z.vy, arrow = true, t = 0, life = 0.3 });
            }
          }
          var mx = (ax + z.x) / 2; var my = (ay + z.y) / 2; var half = v * dt / 2; var src = s.dmgSrc; var k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, mx, my, half + z.r, e => {
            if (e.id == z.from || e.boss || e.prop || e.sleep || z.hit.Contains(e.id)) return;
            if (segDist(e.x, e.y, ax, ay, z.x, z.y) >= z.r + e.r) return;
            z.hit.Add(e.id); s.quarrelFoes++;
            damageEnemy(s, e, z.foeDmg, nx, ny, z.kb);
            addFx(s, new Fx { type = "quarrelhit", x = e.x, y = e.y, a = Atan2(ny, nx), foeHit = true, t = 0, life = 0.3 });
            s.events.Add("quarrelfoe");
          });
          s.dmgSrc = src; s.quarrelKills += s.kills - k0;
          if (z.t >= z.life) { z.dead = true; addFx(s, new Fx { type = "quarrelstuck", x = z.x, y = z.y, a = Atan2(ny, nx), t = 0, life = 1.4 }); }
        }
        // Мёртвый стрелок (ranged.stick): an arrow that went into a foe on the stretch it flew this step sticks in the first of
        // them (the nearest to where it came from): not its archer, nor a flier, a ghost, a foe under the ground or up in the
        // sky, a prop or a sleeper. That foe takes `mul` × the arrow's damage, pushed along its flight
        internal static bool arrowStick(Game s, Hazard z, double dt)
        {
          double v = Or(Hypot(z.vx, z.vy), 1), nx = z.vx / v, ny = z.vy / v, ax = z.x - z.vx * dt, ay = z.y - z.vy * dt;
          Foe hit = null; double best = 1e9;
          forEnemiesNear(s, (ax + z.x) / 2, (ay + z.y) / 2, v * dt / 2 + z.r, e => {
            var d = ENEMIES[e.type];
            if (e.id == z.from || e.prop || e.sleep || e.riseT > 0 || d.@float || d.ghost || e.state == "hide" || e.state == "sky") return;
            if (segDist(e.x, e.y, ax, ay, z.x, z.y) >= z.r + e.r) return;
            double along = (e.x - ax) * nx + (e.y - ay) * ny;
            if (along < best) { best = along; hit = e; }
          });
          if (hit == null) return false;
          z.dead = true; s.arrowStuck++;
          var src = s.dmgSrc; var k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          damageEnemy(s, hit, z.dmg * z.stick.mul, nx, ny, z.stick.kb);
          s.dmgSrc = src; s.arrowKills += s.kills - k0;
          addFx(s, new Fx { type = "arrowfoe", x = hit.x - nx * hit.r * 0.6, y = hit.y - ny * hit.r * 0.6, a = Atan2(ny, nx), t = 0, life = 0.45 });
          if (Abs(hit.x - s.hero.x) < s.view.w / 2 + 10 && Abs(hit.y - s.hero.y) < s.view.h / 2 + 10) s.events.Add("arrowfoe");
          return true;
        }
        // Грач на огонёк: a rook sees a spell glowing in a caster's hand within reach and flies at it; pecking it there sets
        // the spell off (Осечка). Several rooks may go for one glow: the first there spoils it, the rest turn back
        internal static (double, double) rookPeck(Game s, Foe e, EnemyDefPeck P, double dt, double vx, double vy)
        {
          var h = s.hero;
          if (e.state != "peck")
          {
            if (e.peckCd > 0) { e.peckCd -= dt; return (vx, vy); }
            Foe best = null; double bd = P.reach * P.reach;
            forEnemiesNear(s, e.x, e.y, P.reach, o => {
              if (o.dead || o.state != "cast") return;
              var R = ENEMIES[o.type].ranged;
              if (!T(R) || R.arrow) return;
              double dd = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
              if (dd < bd) { bd = dd; best = o; }
            });
            if (best == null && P.feed != null)   // Саранча: no spell about, but a locust sitting in the rye
            {
              bd = P.feed.reach * P.feed.reach;
              forEnemiesNear(s, e.x, e.y, P.feed.reach, o => {
                if (o.dead || o.prop || !T(ENEMIES[o.type].plague) || o.state == "swarm") return;
                double dd = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
                if (dd < bd) { bd = dd; best = o; }
              });
              if (best != null) s.locHunts++;
            }
            else if (best != null) s.rookDives++;
            if (best == null) return (vx, vy);
            e.state = "peck"; e.peckId = best.id;
            if (s.t - s.rookSndT >= 0.25 && Abs(e.x - h.x) < s.view.w / 2 + 10 && Abs(e.y - h.y) < s.view.h / 2 + 10) { s.rookSndT = s.t; s.events.Add("rookdive"); }
          }
          var c = s.enemies.Find(q => q.id == e.peckId);
          bool grub = c != null && T(ENEMIES[c.type].plague);   // Саранча: it is after a locust
          if (c == null || c.dead || (grub ? c.state == "swarm" : c.state != "cast")) { e.state = null; e.peckCd = P.rest; return (vx, vy); }
          double tx = grub ? c.x : c.x + (h.x - c.x > 0 ? 5 : -5), ty = grub ? c.y : c.y - 6, gx = tx - e.x, gy = ty - e.y, gd = Or(Hypot(gx, gy), 1);
          e.cdx = gx / gd; e.cdy = gy / gd;
          if (gd > P.hit + P.dash * dt) return (gx / gd * P.dash, gy / gd * P.dash);
          if (grub)   // and swallows it: what it carried falls to the ground
          {
            e.x = tx; e.y = ty; e.state = null; e.peckCd = P.feed.rest; s.locPecked++;
            addFx(s, new Fx { type = "locpeck", x = tx, y = ty, t = 0, life = 0.45 });
            if (Abs(tx - h.x) < s.view.w / 2 + 10 && Abs(ty - h.y) < s.view.h / 2 + 10) s.events.Add("locpeck");
            var src = s.dmgSrc; s.dmgSrc = null; c.hp = 0; killEnemy(s, c); s.dmgSrc = src;
            return (0, 0);
          }
          e.x = tx; e.y = ty; e.state = null; e.peckCd = P.rest; s.rookPecks++;   // the beak finds the glow
          addFx(s, new Fx { type = "rookpeck", x = tx, y = ty, t = 0, life = 0.6 });
          if (Abs(tx - h.x) < s.view.w / 2 + 10 && Abs(ty - h.y) < s.view.h / 2 + 10) s.events.Add("rookpeck");
          misfire(s, c, ENEMIES[c.type].ranged);
          return (0, 0);
        }
        // Осечка: a caster struck while the spell glows in his hand loses it. The spell bursts at his hand (where the shot would
        // have left it) after every blow of the step: misfireSystem strikes every foe in reach, the caster too
        internal static void misfire(Game s, Foe e, EnemyDefRanged R)
        {
          double side = s.hero.x - e.x > 0 ? 1 : -1;
          e.state = null; e.stateT = 0; e.actCd = R.every;
          s.mfQ.Add(new MfBurst { x = e.x + side * 5, y = e.y - 6, dmg = e.maxHp * CONFIG.misfire.share, hex = R.hex });
          s.mfN++;
        }
        internal static void misfireSystem(Game s)
        {
          var M = CONFIG.misfire; var h = s.hero; var q = s.mfQ;
          s.mfQ = new List<MfBurst>();   // a burst that sets another caster off queues his for the next step
          foreach (var b in q)
          {
            var hit = new List<Foe>();
            forEnemiesNear(s, b.x, b.y, M.r, o => {
              if (o.dead || o.prop || o.sleep || o.under || o.riseT > 0) return;
              if (Hypot(o.x - b.x, o.y - b.y) < M.r + o.r) hit.Add(o);
            });
            var src = s.dmgSrc; var k0 = s.kills;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            foreach (var o in hit)
            {
              if (o.dead) continue;
              double dx = o.x - b.x, dy = o.y - b.y, d = Or(Hypot(dx, dy), 1);
              damageEnemy(s, o, b.dmg, dx / d, dy / d, M.kb); s.mfHits++;
            }
            s.dmgSrc = src; s.mfKills += s.kills - k0;
            addFx(s, new Fx { type = "misfire", x = b.x, y = b.y, r = M.r, hex = b.hex, t = 0, life = 0.45 });
            if (s.t - s.mfSndT >= M.gap && Abs(b.x - h.x) < s.view.w / 2 + 10 && Abs(b.y - h.y) < s.view.h / 2 + 10) { s.mfSndT = s.t; s.events.Add("misfire"); }
          }
        }
        // Солнцелов: walks keeping his distance; near the hero (on screen, his `every` s past, `gap` s after anyone's last) he
        // plants the staff and lifts the lens ('lift'), holds it up ('focus': the spot of sunlight is a hazard of its own, see
        // sunStep) and lowers it ('cool'). While the lens is up he stands, turned toward the hero
        internal static (double, double) lensmanAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var L = ENEMIES[e.type].lens; var h = s.hero;
          if (double.IsNaN(e.lensCd)) e.lensCd = L.first;
          if (T(e.spr) && !Has(new[] { "lift", "focus", "cool" }, e.state)) e.spr = null;   // knocked out of his business by something else
          if (e.state == "lift" || e.state == "focus" || e.state == "cool") {
            e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
            if ((e.stateT -= dt) > 0) return (0, 0);
            if (e.state == "lift") {   // the lens is up: the light falls on the sand short of the hero's feet, on his side
              var fy = h.y + CONFIG.bog.foot; var ux = e.x - h.x; var uy = e.y - fy; var ul = Or(Hypot(ux, uy), 1); var o = Min(L.start, ul * 0.5);
              s.hazards.Add(new Hazard { kind = "sun", x = h.x + ux / ul * o, y = fy + uy / ul * o, vx = 0, vy = 0, r = L.r0, dmg = e.shotDmg, foeDmg = L.foe,
                by = e.type, from = e.id, t = 0, life = L.hold, v = 0, inT = 0, tick = 0, ftick = L.tick * 0.5, scorch = 0, @out = -1, dead = false });
              e.state = "focus"; e.stateT = L.hold; s.lensSpots++; s.events.Add("sunlit");
            } else if (e.state == "focus") { e.state = "cool"; e.stateT = L.cool; e.spr = "lensman"; }
            else { e.state = null; e.spr = null; e.lensCd = L.every * (0.85 + (e.id % 4) * 0.1); }
            return (0, 0);
          }
          var vx = dx / d * spd; var vy = dy / d * spd;
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if (!seen) {}   // off screen he comes on
          else if (d < L.keep * 0.7) { vx = -vx; vy = -vy; }
          else if (d < L.keep * 1.1) { var sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          if ((e.lensCd -= dt) <= 0 && d < L.near && seen && s.t - s.lastLens >= L.gap) {
            e.state = "lift"; e.stateT = L.set; e.spr = "lensmanSet"; s.lastLens = s.t; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
            s.events.Add("lensup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // a spot of sunlight on the sand: it grows, creeps after the hero's feet (no farther than `reach` from the lens), burns
        // him once his feet have stood in it `grace` s, singes every foe in it; it goes out when the lens is lowered or its
        // bearer falls or runs (`out`: the moment it began to fade)
        internal static void sunStep(Game s, Hazard z, double dt)
        {
          var L = ENEMIES[z.by].lens; var h = s.hero;
          if (z.@out < 0) {
            var o = s.enemies.Find(e => e.id == z.from);
            if (o == null || o.dead || o.state != "focus") z.@out = z.t;
            else {
              z.r = L.r0 + (L.r - L.r0) * Min(1, z.t / L.grow);
              var ox = z.x - o.x; var oy = z.y - o.y; var ol = Hypot(ox, oy);
              if (ol > L.reach) { z.x = o.x + ox / ol * L.reach; z.y = o.y + oy / ol * L.reach; }   // the lens can throw it no farther
              var fx = h.x - z.x; var fy = h.y + CONFIG.bog.foot - z.y; var fl = Hypot(fx, fy);
              z.v = Min(L.speed, z.v + L.acc * dt);
              var v = Min(z.v, fl / dt);
              z.vx = fl > 0 ? fx / fl * v : 0; z.vy = fl > 0 ? fy / fl * v : 0;
            }
          }
          if (z.@out >= 0) {   // fading: it stands and dims, and burns no more
            z.vx = 0; z.vy = 0;
            if (z.t - z.@out >= 0.35) z.dead = true;
            return;
          }
          var kx = (h.x - z.x) / z.r; var ky = (h.y + CONFIG.bog.foot - z.y) / (z.r * L.sq);
          if (kx * kx + ky * ky < 1 && !(h.dashT > 0) && h.fly == null) z.inT += dt; else z.inT = 0;
          z.tick -= dt;
          if (z.inT >= L.grace && z.tick <= 0 && h.iframes <= 0) {
            z.tick = L.tick;
            if (hurtHero(s, z.dmg, z.by, z.x, z.y) != false) { s.lensBurns++; s.events.Add("sunburn"); }
            addFx(s, new Fx { type = "sunsear", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.5 });
          }
          if ((z.ftick -= dt) <= 0) {
            z.ftick = L.tick;
            var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
            double n = 0;
            forEnemiesNear(s, z.x, z.y, z.r, e => {
              if (e.id == z.from || e.boss || e.prop || e.sleep) return;
              var ex = (e.x - z.x) / (z.r + e.r * 0.5); var ey = (e.y + e.r * 0.5 - z.y) / ((z.r + e.r * 0.5) * L.sq);
              if (ex * ex + ey * ey >= 1) return;
              s.lensFoes++; n++;
              damageEnemy(s, e, z.foeDmg, 0, 0, 0);
              addFx(s, new Fx { type = "sunsear", x = e.x, y = e.y + e.r * 0.5, foeHit = true, t = 0, life = 0.4 });
            });
            s.dmgSrc = src; s.lensKills += s.kills - k0;
            if (T(n)) s.events.Add("sunfoe");
          }
          if ((z.scorch -= dt) <= 0 && z.t > L.grow * 0.5) {   // it leaves a scorched trail on the sand
            z.scorch = 0.16;
            addFx(s, new Fx { type = "sunscorch", x = z.x, y = z.y, r = z.r * 0.55, seed = (z.from * 0.618 + z.t * 3.7) % 1, t = 0, life = 2.4 });
          }
        }
        // Горнодув: walks at the hero; near him (on screen, his `every` s past, `gap` s after anyone's last) he plants his feet and
        // pumps the bellows ('pump': the fan he will sweep shows on the ground, centred on where the hero stood), sweeps the jet
        // through it ('blow': the jet is a hazard of its own, see jetStep) and lowers the nozzle ('cool'). He stands all the while
        internal static (double, double) bellowsAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var J = ENEMIES[e.type].jet;
          if (double.IsNaN(e.jetCd)) e.jetCd = J.first;
          if (T(e.spr) && !Has(new[] { "pump", "blow", "cool" }, e.state)) e.spr = null;   // knocked out of his business by something else
          if (e.state == "pump" || e.state == "blow" || e.state == "cool") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            if (e.state == "pump") {   // the fire comes out of the nozzle at the first edge of the fan
              var a0 = e.jetA - e.jetDir * J.arc / 2;
              s.hazards.Add(new Hazard { kind = "jet", x = e.x, y = e.y, vx = 0, vy = 0, r = J.len, a0 = a0, a = a0, dir = e.jetDir, dmg = e.shotDmg, foeDmg = J.foe,
                by = e.type, from = e.id, t = 0, life = J.sweep, hitHero = false, hit = new List<double>(), seed = (e.id * 0.618 + s.jetSweeps * 0.37) % 1, dead = false });
              e.state = "blow"; e.stateT = J.sweep; s.jetSweeps++; s.events.Add("jetfire");
            } else if (e.state == "blow") { e.state = "cool"; e.stateT = J.cool; e.spr = "bellows"; }
            else { e.state = null; e.spr = null; e.jetCd = J.every * (0.85 + (e.id % 4) * 0.1); }
            return (0, 0);
          }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.jetCd -= dt) <= 0 && d < J.near && seen && s.t - s.lastJet >= J.gap) {
            e.state = "pump"; e.stateT = J.set; e.spr = "bellowsSet"; s.lastJet = s.t;
            e.jetA = Atan2(dy, dx); e.jetDir = T((e.id + s.jetSweeps) % 2) ? 1 : -1; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
            s.events.Add("jetup");
            return (0, 0);
          }
          return (dx / d * spd, dy / d * spd);
        }
        // Водомерка: skates in straight runs, a push of the oars and a glide, the same way each time. It sets off (and turns
        // round once it is past an edge of the screen) on a line through where the hero stands; it bounces off the hero when it
        // runs into him. Between turns it never swerves to chase him, but once it is past him, each stroke flings water back at him
        internal static void striderAim(Game s, Foe e, EnemyDefSkate K)
        {
          var h = s.hero; double ax = h.x - e.x, ay = h.y - e.y, al = Or(Hypot(ax, ay), 1);
          e.sdx = ax / al; e.sdy = ay / al;
        }
        internal static (double, double) striderAct(Game s, Foe e, double dt, double dx, double dy, double d, double slow)
        {
          var K = ENEMIES[e.type].skate; var h = s.hero; var fy = e.y + e.r * 0.6;
          if (double.IsNaN(e.sdx)) { striderAim(s, e, K); e.skT = 0; }
          var P = K.push + K.glide; var seen = Abs(e.x - h.x) < s.view.w / 2 && Abs(e.y - h.y) < s.view.h / 2;
          if ((e.skT += dt) >= P) {   // another push of the oars: rings run out from the tips of its legs
            e.skT -= P;
            if (seen) {
              addFx(s, new Fx { type = "skate", x = e.x, y = e.y, dx = e.sdx, dy = e.sdy, wet = bogAt(s, e.x, fy) != null, t = 0, life = 0.7 }); s.events.Add("skate");
              var S = K.spray; var hd = Or(Hypot(dx, dy), 1);
              if (hd < S.near && dx * e.sdx + dy * e.sdy < 0) {   // the hero is behind it: the stroke flings a spray of water at him
                var a0 = Atan2(dy, dx);
                for (var i = 0; i < S.n; i++) {
                  var a = a0 + (i - (S.n - 1) / 2) * S.spread;
                  s.hazards.Add(new Hazard { x = e.x, y = e.y, vx = Cos(a) * S.speed, vy = Sin(a) * S.speed, r = S.r, dmg = e.shotDmg, t = 0, life = S.life, dead = false, drop = true, by = e.type });
                }
                s.skateSprays++; s.events.Add("skatespray");
              }
            }
          }
          if (seen && !e.skSeen) { e.skSeen = true; s.skateSeen++; s.events.Add("striderin"); }
          double hw = s.view.w / 2 - K.margin, hh = s.view.h / 2 - K.margin, rx = e.x - h.x, ry = e.y - h.y;
          if ((rx > hw && e.sdx > 0) || (rx < -hw && e.sdx < 0) || (ry > hh && e.sdy > 0) || (ry < -hh && e.sdy < 0)) {   // past the edge: round it turns
            striderAim(s, e, K); s.skateTurns++;
          }
          if (d < e.r + h.r && e.sdx * dx + e.sdy * dy > 0) {   // it ran into the hero (and bit him): off it goes the other way
            double nx = dx / d, ny = dy / d, p = e.sdx * nx + e.sdy * ny;
            e.sdx -= 2 * p * nx; e.sdy -= 2 * p * ny;
          }
          var u = e.skT < K.push ? e.skT / K.push : 1 - (e.skT - K.push) / K.glide;
          var v = K.speed * (K.min + (1 - K.min) * (e.skT < K.push ? u : u * u)) * slow * (bogAt(s, e.x, fy) != null ? K.pool : 1);
          e.cdx = e.sdx < 0 ? -1 : 1; e.cdy = 0;
          return (e.sdx * v, e.sdy * v);
        }
        // Снежный барс: in from afar like any walker; near, it keeps `ring` off the hero and slinks round toward his back. In
        // place (or tired of waiting) it crouches and growls, the lane locked, aimed where he will be; then it springs down it
        internal static (double, double) leopardAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double slow)
        {
          var K = ENEMIES[e.type].prowl; var h = s.hero;
          if (e.state == "crouch")
          {
            if ((e.stateT -= dt) <= 0) { e.state = "leap"; e.stateT = e.leapL / K.speed; s.leopardLeaps++; if (e.leapBack) s.leopardBack++; s.events.Add("leopardleap"); }
            return (0, 0);
          }
          if (e.state == "leap")
          {
            if (Floor(e.stateT * 20) != Floor((e.stateT - dt) * 20)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 4, y = e.y + e.r * 0.7, r = 3, t = 0, life = 0.35 });   // snow thrown up
            if ((e.stateT -= dt) <= 0) { e.state = "rest"; e.stateT = K.rest; }
            return (e.cdx * K.speed * slow, e.cdy * K.speed * slow);
          }
          if (e.state == "rest")
          {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = K.cd * (0.85 + s.rng() * 0.3); e.prowlT = 0; }
            return (0, 0);
          }
          if (d > K.ring + K.band * 2) { e.prowlT = 0; return (dx / d * spd, dy / d * spd); }   // still coming in
          double ux = -dx / d, uy = -dy / d;   // out from the hero to it
          var da = Atan2(-h.dirY, -h.dirX) - Atan2(uy, ux);   // how far round it has yet to go to his back
          while (da > PI) da -= PI * 2; while (da <= -PI) da += PI * 2;
          double tg = Max(-1, Min(1, da / 0.5)), rd = Max(-1, Min(1, (K.ring - d) / K.band));
          double vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
          var vl = Hypot(vx, vy);
          if (vl > 1) { vx /= vl; vy /= vl; }
          var v = K.run * slow * (T(s.alarm) ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1);
          vx *= v; vy *= v;
          e.prowlT = Or(e.prowlT, 0) + dt;
          var seen = Abs(e.x - h.x) < s.view.w / 2 - 6 && Abs(e.y - h.y) < s.view.h / 2 - 6;
          if (seen && (e.pawT = Or(e.pawT, 0) + dt) >= K.step)
          {   // pawprints left in the snow
            e.pawT = 0; e.pawS = !e.pawS;
            double sl = Or(Hypot(vx, vy), 1), px = -vy / sl, py = vx / sl, o = e.pawS ? 1.5 : -1.5;
            addFx(s, new Fx { type = "leopardpaw", x = e.x + px * o, y = e.y + e.r * 0.8 + py * o, dx = vx / sl, dy = vy / sl, t = 0, life = 1.4 });
          }
          var back = Abs(da) < K.behind;
          if (e.actCd <= 0 && seen && Abs(d - K.ring) < K.band && (back || e.prowlT >= K.wait))
          {   // down it goes
            double hs = h.moving ? CONFIG.hero.speed * Or(s.stats.speed, 1) : 0, t = K.crouch + K.lead;
            double ax = h.x + h.dirX * hs * t - e.x, ay = h.y + h.dirY * hs * t - e.y, al = Or(Hypot(ax, ay), 1);
            e.state = "crouch"; e.stateT = K.crouch; e.cdx = ax / al; e.cdy = ay / al; e.leapL = Min(K.far, al + K.over); e.leapBack = back;
            s.events.Add("leopardcrouch");
            return (0, 0);
          }
          return (vx, vy);
        }
        // Седая волчица (ENEMIES.shewolf.howl). A wolf may run with her: a plain snow wolf with its wits about it
        static bool packFit(Foe o, EnemyDefHowl K) => o.type == K.kin && !o.dead && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.elite && !T(o.illusion) && o.hurl == null && o.lasso == null && o.bub == null && !o.net && !(o.pile > 0) && o.blink == null && !(o.fearT > 0) && o.lost == null && o.thrall == null && !(o.riseT > 0);
        internal static bool packLed(List<Foe> leads, double den) { if (leads != null) foreach (var o in leads) if (o.id == den) return true; return false; }
        internal static void packLeave(Foe o)
        {   // on its own again
          o.den = 0;
          if (o.state == "ringset" || o.state == "ringrush" || o.state == "ringdown") o.state = null;
        }
        // before the foes move: who runs with her `L`, how evenly they stand round the hero (`ringG`: more room ahead than behind),
        // and her howl. `howlSet`: the wolves crouch, their eyes on the spot `howlX/Y`; `rushT`: they are in the air toward it
        internal static void packLead(Game s, Foe L, double dt)
        {
          var K = ENEMIES[L.type].howl; var h = s.hero; var pk = new List<Foe>();
          for (int i = 0; i < s.enemies.Count; i++) { var o = s.enemies[i]; if (o.den == L.id && !o.dead) { if (packFit(o, K)) pk.Add(o); else packLeave(o); } }
          var off = L.fearT > 0 || L.lost != null || L.thrall != null || L.dazeT > 0 || L.hurl != null || L.lasso != null || L.bub != null || L.net || L.pile > 0 || L.riseT > 0;
          if (off)
          {   // she has other cares: the howl breaks off
            if (L.state == "howl") { L.state = null; L.howlSet = false; L.howlCd = K.every * 0.5; foreach (var o in pk) if (o.state == "ringset") o.state = null; }
          }
          else if (!L.howlSet && !(L.rushT > 0))
          {
            for (int i = 0; i < s.enemies.Count; i++)
            {   // more join while there is room
              var o = s.enemies[i];
              if (pk.Count >= K.pack) break;
              if (T(o.den) || T(o.state) || !packFit(o, K) || Hypot(o.x - h.x, o.y - h.y) > K.call) continue;
              o.den = L.id; pk.Add(o);
              if (!o.led) { o.led = true; o.hp *= K.tough; o.maxHp *= K.tough; }   // at her side a wolf is bolder and harder to kill (once)
            }
          }
          var by = new List<(double a, Foe o)>(); foreach (var o in pk) by.Add((Atan2(o.y - h.y, o.x - h.x), o));
          by.Sort((a, b) => a.a != b.a ? a.a.CompareTo(b.a) : a.o.id.CompareTo(b.o.id));
          int n = by.Count; double turn = PI * 2;
          for (int i = 0; i < n; i++)
          {
            double a = by[i].a, ahead = n > 1 ? (by[(i + 1) % n].a - a + turn) % turn : 0, behind = n > 1 ? (a - by[(i + n - 1) % n].a + turn) % turn : 0;
            by[i].o.ringG = ahead - behind;
          }
          if (L.state == "howl")
          {
            L.stateT -= dt;
            if (!L.howlSet && L.stateT <= K.@lock)
            {   // the pack crouches
              L.howlSet = true; L.howlN = 0;
              foreach (var o in pk) if (!T(o.state) && Hypot(h.x - o.x, h.y - o.y) < K.ring * 1.7) { o.state = "ringset"; L.howlN++; }
              if (T(L.howlN)) s.events.Add("packset");
              L.howlX = h.x; L.howlY = h.y;
            }
            if (L.howlSet && L.stateT > K.fix)
            {   // eyes on the spot where he will be
              double hs = h.moving ? CONFIG.hero.speed * Or(s.stats.speed, 1) * K.lead : 0;
              L.howlX = h.x + h.dirX * hs; L.howlY = h.y + h.dirY * hs;
              foreach (var o in pk) if (o.state == "ringset") { o.cdx = L.howlX < o.x ? -1 : 1; o.cdy = 0; }
            }
            if (L.stateT <= 0)
            {   // and they spring, all at once
              L.state = null; L.howlSet = false; L.howlCd = K.every * (0.85 + s.rng() * 0.3);
              double k = 0;
              foreach (var o in pk)
              {
                if (o.state != "ringset") continue;
                double ox = L.howlX - o.x, oy = L.howlY - o.y, od = Or(Hypot(ox, oy), 1);
                o.state = "ringrush"; o.stateT = K.fly + K.on; o.cdx = ox / od; o.cdy = oy / od; o.ringV = od / K.fly; k++;
              }
              if (T(k)) { L.rushT = K.fly; s.packRushes++; s.packSprung += k; s.events.Add("packrush"); }
            }
          }
          else if (L.rushT > 0)
          {
            if ((L.rushT -= dt) <= 0) packMeet(s, L, K, pk.FindAll(o => o.state == "ringrush"));
          }
          else if (!off)
          {
            L.howlCd = (double.IsNaN(L.howlCd) ? K.first : L.howlCd) - dt;
            if (L.howlCd <= 0 && h.hp > 0 && Abs(L.x - h.x) < s.view.w / 2 - 6 && Abs(L.y - h.y) < s.view.h / 2 - 6
              && pk.FindAll(o => !T(o.state) && Abs(Hypot(o.x - h.x, o.y - h.y) - K.ring) < K.band).Count >= K.need)
            {
              L.state = "howl"; L.stateT = K.tell; L.howlSet = false; s.packHowls++; s.events.Add("shehowl");
            }
          }
        }
        // the pack comes together on the spot: with the hero gone from it they run into each other and lie stunned
        static void packMeet(Game s, Foe L, EnemyDefHowl K, List<Foe> rs)
        {
          var h = s.hero;
          if (Hypot(h.x - L.howlX, h.y - L.howlY) <= K.clear) return;   // on they run past him
          rs = rs.FindAll(o => Hypot(o.x - L.howlX, o.y - L.howlY) < K.clear);   // (one slowed or knocked aside never got there)
          if (rs.Count < 2) return;
          s.packCrashes++; s.packDowned += rs.Count; s.packBest = Max(s.packBest, rs.Count);
          foreach (var o in rs)
          {
            o.state = "ringdown"; o.stateT = K.daze; o.kbx = -o.cdx * 60; o.kby = -o.cdy * 60;
            s.pureHit = true; damageEnemy(s, o, o.maxHp * K.crash, -o.cdx, -o.cdy, 0);
          }
          addFx(s, new Fx { type = "puff", x = L.howlX, y = L.howlY + 4, r = 9, t = 0, life = 0.5 });
          addFx(s, new Fx { type = "packcrash", x = L.howlX, y = L.howlY, t = 0, life = 0.45 });
          s.events.Add("packcrash");
        }
        // she fell: her wolves lose heart and run
        internal static void packLost(Game s, Foe L)
        {
          var K = ENEMIES[L.type].howl;
          double n = 0;
          for (int i = 0; i < s.enemies.Count; i++) { var o = s.enemies[i]; if (o.den == L.id && !o.dead) { packLeave(o); o.fearT = Max(Or(o.fearT, 0), K.scare); n++; } }
          s.packFelled++; s.packScared += n;
          if (T(n)) s.events.Add("packlost");
        }
        // ---------- Саранча (ENEMIES.locust.plague) ----------
        // `s.plague`: the one swarm there may be: `st` stir (dark, the lane follows the hero till `lock`) or fly, `t` s left of
        // it, (x, y) its middle, (ux, uy) and `len` its lane, `n` of them, `hit`: it has struck him. Its locusts carry its id in
        // `plg`; `calmT`: spent, not to be counted. One with its wits about it can be counted:
        internal static bool plagueFit(Foe o) => !o.dead && !(o.quiltN > 0) && !T(o.illusion) && o.hurl == null && o.lasso == null && o.bub == null && !o.net && !(o.pile > 0) && o.blink == null && !(o.fearT > 0) && o.lost == null && o.thrall == null && !(o.riseT > 0) && !(o.dazeT > 0) && !(o.trapT > 0);
        internal static void plagueLeave(Game s, Foe o)   // on its own again, green and spent
        {
          var K = ENEMIES[o.type].plague;
          o.plg = 0; o.calmT = K.calm[0] + s.rng() * (K.calm[1] - K.calm[0]); o.hopT = 0; o.sitT = 0;
          if (o.state == "stir" || o.state == "swarm") o.state = null;
        }
        internal static void plagueSystem(Game s, double dt)
        {
          var h = s.hero; var K = ENEMIES["locust"].plague; var all = s.enemies.FindAll(e => !e.dead && T(ENEMIES[e.type].plague));
          var P = s.plague;
          foreach (var o in all) if (T(o.plg) && (P == null || o.plg != P.id || !plagueFit(o))) plagueLeave(s, o);
          if (P == null)
          {
            if ((s.plagueT -= dt) > 0 || s.over || h.hp <= 0) return;
            s.plagueT = 0.2;
            var free = all.FindAll(o => !(o.calmT > 0) && !T(o.state) && plagueFit(o));
            foreach (var o in free)
            {
              if (Hypot(o.x - h.x, o.y - h.y) > K.reach || free.FindAll(q => Hypot(q.x - o.x, q.y - o.y) <= K.near).Count < K.need) continue;
              var id = ++s.plagueN; var heap = free.FindAll(q => Hypot(q.x - o.x, q.y - o.y) <= K.join);
              foreach (var q in heap) { q.plg = id; q.state = "stir"; q.hopT = 0; }
              s.plague = new Plague { id = id, st = "stir", t = K.stir, x = o.x, y = o.y, ux = 0, uy = 1, len = 0, n = heap.Count, hit = false };
              plagueAim(s, s.plague, heap, K); s.locStirs++; s.events.Add("locstir");
              return;
            }
            return;
          }
          var pk = all.FindAll(o => o.plg == P.id);
          P.n = pk.Count; P.t -= dt;
          if (P.st == "stir")
          {
            if (P.n < K.least)   // too few of them left to rise
            {
              foreach (var o in pk) plagueLeave(s, o);
              s.plague = null; s.locBreaks++; s.events.Add("locbreak");
              return;
            }
            if (P.t > K.@lock) plagueAim(s, P, pk, K);
            if (P.t > 0) return;
            foreach (var o in pk) plagueSlot(P, K, o);   // up, all at once
            P.st = "fly"; P.t = P.len / K.fly; s.locFlights++; s.locBest = Max(s.locBest, P.n); s.events.Add("locfly");
            addFx(s, new Fx { type = "locrise", x = P.x, y = P.y, t = 0, life = 0.6, seed = P.id });
            return;
          }
          P.x += P.ux * K.fly * dt; P.y += P.uy * K.fly * dt;
          foreach (var o in all)   // a green one under it is swept along
          {
            if (T(o.plg) || o.calmT > 0 || !plagueFit(o) || Hypot(o.x - P.x, o.y - P.y) > K.sweep) continue;
            o.plg = P.id; o.hopT = 0; plagueSlot(P, K, o); pk.Add(o); P.n++; s.locSwept++; s.locBest = Max(s.locBest, P.n);
          }
          if (!P.hit && h.iframes <= 0 && !(h.dashT > 0) && !T(h.fly) && h.hp > 0 && !s.over) foreach (var o in pk)
          {
            if (Hypot(o.x - h.x, o.y - h.y) >= o.r + h.r) continue;
            P.hit = true;
            if (hurtHero(s, o.dmg * (K.bite + K.each * Min(K.most, P.n)), o.type, o.x, o.y)) { s.locHits++; s.events.Add("lochit"); }
            break;
          }
          if (P.t > 0 && P.n > 0) return;
          foreach (var o in pk) plagueLeave(s, o);   // down again beyond him, or none left
          if (P.n > 0) { s.events.Add("locland"); addFx(s, new Fx { type = "locrise", x = P.x, y = P.y, t = 0, life = 0.6, seed = P.id + 40 }); } else s.locFelled++;
          s.plague = null;
        }
        // its place in the swarm: where it was, drawn in to the width of the lane
        internal static void plagueSlot(Plague P, EnemyDefPlague K, Foe o)
        {
          double rx = o.x - P.x, ry = o.y - P.y;
          o.state = "swarm"; o.slA = Max(-16, Min(16, rx * P.ux + ry * P.uy)); o.slS = Max(-K.wide, Min(K.wide, ry * P.ux - rx * P.uy));
        }
        // the swarm's middle, and its lane: to where he will be when they get there, and `past` beyond
        internal static void plagueAim(Game s, Plague P, List<Foe> pk, EnemyDefPlague K)
        {
          var h = s.hero;
          double x = 0, y = 0;
          foreach (var o in pk) { x += o.x; y += o.y; }
          P.x = x / pk.Count; P.y = y / pk.Count;
          double v = h.moving ? CONFIG.hero.speed * s.stats.speed : 0;
          double tx = h.x - P.x, ty = h.y - P.y, d = Or(Hypot(tx, ty), 1);
          for (int i = 0; i < 4; i++)   // the longer the way, the farther he gets meanwhile
          {
            double run = v * (d / K.fly + K.@lock);
            tx = h.x + h.dirX * run - P.x; ty = h.y + h.dirY * run - P.y; d = Or(Hypot(tx, ty), 1);
          }
          P.ux = tx / d; P.uy = ty / d; P.len = Min(K.@long, d) + K.past;
        }
        // one of them: shivering in the heap (stir), in its place in the swarm (swarm), or hopping about on its own
        internal static (double, double) locustAct(Game s, Foe e, double dt, double dx, double dy, double d, double slow)
        {
          var K = ENEMIES[e.type].plague; var P = s.plague; var h = s.hero;
          if (e.calmT > 0) e.calmT -= dt;
          if (e.state == "stir")
          {
            double qx = P.x - e.x, qy = P.y - e.y, qd = Hypot(qx, qy), hx = h.x - P.x, hy = h.y - P.y, hd = Or(Hypot(hx, hy), 1);
            double go = P.t > K.@lock && hd > K.halt && ((K.stir - P.t) / K.step) % 1 < 0.7 ? K.march / 0.7 : 0, cr = qd > K.wide * (0.15 + 0.85 * (e.phase % 1)) ? K.creep / qd : 0;   // (some in the middle, some at the rim)
            e.cdx = P.ux; e.cdy = P.uy;
            return ((hx / hd * go + qx * cr) * slow, (hy / hd * go + qy * cr) * slow);
          }
          if (e.state == "swarm")
          {
            double sx = P.x + P.ux * e.slA - P.uy * e.slS - e.x, sy = P.y + P.uy * e.slA + P.ux * e.slS - e.y;
            e.cdx = P.ux; e.cdy = P.uy;
            return ((P.ux * K.fly + Max(-60, Min(60, sx * 5))) * slow, (P.uy * K.fly + Max(-60, Min(60, sy * 5))) * slow);
          }
          if (e.hopT > 0) { e.hopT -= dt; return (e.hopX * slow, e.hopY * slow); }
          if ((e.sitT = Or(e.sitT, 0) - dt) > 0) return (0, 0);
          double tx = 0, ty = 0, L = K.leap;
          if (d < K.shy) { tx = -dx; ty = -dy; }   // he is almost on top of it
          else if (e.calmT > 0 && d < K.keep) { double a = s.rng() * PI * 2; tx = Cos(a) - dx / d * 0.6; ty = Sin(a) - dy / d * 0.6; }   // spent: anywhere, off from him rather
          else   // to its place `keep` off him, on the side its kind are on, and towards them
          {
            double cx = 0, cy = 0; int n = 0;
            for (int i = 0; i < s.enemies.Count; i++) { var o = s.enemies[i]; if (o.type == e.type && !o.dead && !T(o.state) && !(o.calmT > 0) && Hypot(o.x - e.x, o.y - e.y) < K.herd) { cx += o.x; cy += o.y; n++; } }
            if (n > 0) { cx /= n; cy /= n; } else { cx = e.x; cy = e.y; }
            double ux = cx - h.x, uy = cy - h.y;
            if (s.view.h > s.view.w) ux *= 0.5; else uy *= 0.5;   // rather where the screen is longer
            double ul = Or(Hypot(ux, uy), 1), hw = s.view.w / 2 - K.edge, hh = s.view.h / 2 - K.edge;
            double gx = h.x + Max(-hw, Min(hw, ux / ul * K.keep)), gy = h.y + Max(-hh, Min(hh, uy / ul * K.keep));
            tx = (gx + cx) / 2 - e.x; ty = (gy + cy) / 2 - e.y;
            L = Min(K.leap, Hypot(tx, ty) + 6);
          }
          double an = Atan2(ty, tx) + (s.rng() - 0.5) * 0.9, v = L * (0.8 + s.rng() * 0.3) / K.hop;
          e.hopX = Cos(an) * v; e.hopY = Sin(an) * v; e.hopT = K.hop;
          e.sitT = d > K.keep + K.far ? 0.04 : K.rest[0] + s.rng() * (K.rest[1] - K.rest[0]);
          e.cdx = e.hopX < 0 ? -1 : 1; e.cdy = 0;
          return (e.hopX * slow, e.hopY * slow);
        }
        // she herself: in from afar at her own pace, then `keep` off him, on the side where the screen is longer
        internal static (double, double) shewolfAct(Game s, Foe e, double dx, double dy, double d, double slow)
        {
          var K = ENEMIES[e.type].howl;
          if (e.state == "howl") { e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; return (0, 0); }
          var v = K.trot * slow * (T(s.alarm) ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1);
          if (d > K.keep + K.band * 2) return (dx / d * v, dy / d * v);
          double ux = -dx / d, uy = -dy / d; var tall = s.view.h > s.view.w;
          var da = (tall ? (uy < 0 ? -PI / 2 : PI / 2) : ux < 0 ? PI : 0) - Atan2(uy, ux);
          while (da > PI) da -= PI * 2; while (da <= -PI) da += PI * 2;
          double tg = Max(-1, Min(1, da / 0.6)) * 0.6, rd = Max(-0.7, Min(1, (K.keep - d) / K.band));
          double vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
          var vl = Hypot(vx, vy);
          if (vl > 1) { vx /= vl; vy /= vl; }
          return (vx * v, vy * v);
        }
        // a wolf that runs with her: round the hero, `ring` off; crouched (ringset); springing (ringrush); stunned (ringdown)
        internal static (double, double) packAct(Game s, Foe e, double dt, double dx, double dy, double d, double slow)
        {
          var K = ENEMIES["shewolf"].howl;
          if (e.state == "ringset") return (0, 0);
          if (e.state == "ringdown") { if ((e.stateT -= dt) <= 0) e.state = null; return (0, 0); }
          if (e.state == "ringrush")
          {
            if (Floor(e.stateT * 16) != Floor((e.stateT - dt) * 16)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 4, y = e.y + e.r * 0.7, r = 3, t = 0, life = 0.3 });   // snow thrown up
            if ((e.stateT -= dt) <= 0) e.state = null;
            return (e.cdx * e.ringV * slow, e.cdy * e.ringV * slow);
          }
          double v = K.run * slow * (T(s.alarm) ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1), ux = -dx / d, uy = -dy / d;
          if (d > K.ring + K.band * 2) return (-ux * v, -uy * v);
          double tg = Max(-1, Min(1, K.spin + Or(e.ringG, 0) * K.even)), rd = Max(-1, Min(1, (K.ring - d) / K.band));
          double vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
          var vl = Hypot(vx, vy);
          if (vl > 1) { vx /= vl; vy /= vl; }
          e.cdx = vx < 0 ? -1 : 1; e.cdy = 0;
          return (vx * v, vy * v);
        }
        // Слепыш (ENEMIES.mole.hear): blind, it hunts by ear. `e.state`: null (has not heard him: walks in like any foe), "run"
        // (heard him: runs for him, or for where it last heard him, e.earX/earY), "listen" (lost him: stands and listens),
        // "sniff" (creeps from spot to spot round where it last heard him, e.sniffX/sniffY). The hero is heard while he
        // moves (not underground in a shaft), from as far as the stick is pushed (s.pace: a creeping hero is heard from
        // nearer); he is lost once he has stood still `still` s, or when it gets to where it last heard him and he is not there
        internal static (double, double) moleAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double slow)
        {
          var H = ENEMIES[e.type].hear; var h = s.hero;
          bool heard = h.hp > 0 && !s.over && h.moving && !(s.shaft != null && s.shaft.ride != null) && d < H.r * (h.dashT > 0 ? H.loud : Max(H.hush, s.pace));
          if (heard)
          {
            e.earX = h.x; e.earY = h.y;
            if (e.state != "run")
            {
              e.state = "run"; s.moleRuns++;
              if (Abs(dx) < s.view.w / 2 + 10 && Abs(dy) < s.view.h / 2 + 10) s.events.Add("molerun");
            }
            if (s.t >= s.moleRingT) { s.moleRingT = s.t + H.ring; addFx(s, new Fx { type = "molestep", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.55 }); }   // his steps ring out
          }
          if (e.state == "run")
          {
            double gx = (heard ? h.x : e.earX) - e.x, gy = (heard ? h.y : e.earY) - e.y, gd = Or(Hypot(gx, gy), 1);
            if (!heard && (s.stillT >= H.still || gd < e.r))   // he stood still, or he is not where it heard him: lost
            {
              e.state = "listen"; e.stateT = H.listen; s.moleLost++;
              return (0, 0);
            }
            e.cdx = gx / gd; e.cdy = gy / gd;
            return (gx / gd * H.run * slow, gy / gd * H.run * slow);
          }
          if (e.state == "listen")
          {
            if ((e.stateT -= dt) <= 0) moleSniff(s, e, H);
            return (0, 0);
          }
          if (e.state == "sniff")
          {
            if (d > H.r * 1.6) { e.state = null; return (dx / d * spd, dy / d * spd); }   // he got far off: it sets out again
            double sx = e.sniffX - e.x, sy = e.sniffY - e.y, sd = Hypot(sx, sy);
            if ((e.stateT -= dt) <= 0 || sd < 2) { moleSniff(s, e, H); return (0, 0); }
            e.cdx = sx / sd; e.cdy = sy / sd;
            return (sx / sd * spd * H.creep, sy / sd * spd * H.creep);
          }
          return (dx / d * spd, dy / d * spd);
        }
        static void moleSniff(Game s, Foe e, EnemyDefHear H)
        {
          double a = s.rng() * PI * 2, r = s.rng() * H.wander;
          e.state = "sniff"; e.stateT = H.sniff; e.sniffX = e.earX + Cos(a) * r; e.sniffY = e.earY + Sin(a) * r;
        }
        // Пугало (ENEMIES.scarecrow.gaze): is it in the hero's sight? He looks the way he last walked; a little behind his
        // shoulder counts too, so walking sideways keeps it in sight
        internal static bool crowSeen(Game s, Foe e)
        {
          var G = ENEMIES[e.type].gaze; var h = s.hero;
          double x = e.x - h.x, y = e.y - h.y, d = Or(Hypot(x, y), 1);
          return h.hp > 0 && d < G.far && (x * h.dirX + y * h.dirY) / d > G.cos;
        }
        // e.state: "still" (seen: stands stock-still) or "hop" (unseen: hops after him). e.hopP runs 0..1 through one hop and
        // the rest after it: in the air for the first hop / (hop + rest) of it, moving so as to make `run` on average
        internal static (double, double) crowAct(Game s, Foe e, double dt, double dx, double dy, double d, double slow)
        {
          var G = ENEMIES[e.type].gaze;
          bool onScreen = Abs(dx) < s.view.w / 2 + 10 && Abs(dy) < s.view.h / 2 + 10;
          if (crowSeen(s, e) || s.over)
          {
            if (e.state == "hop")
            {
              s.crowFreezes++;
              if (onScreen) s.events.Add("crowfreeze");   // (the sound keeps its own gap)
            }
            e.state = "still"; e.hopP = 0;
            return (0, 0);
          }
          if (e.state != "hop") { e.state = "hop"; e.hopP = 0; }
          double cyc = G.hop + G.rest, air = G.hop / cyc, was = e.hopP;
          e.hopP = (e.hopP + dt / cyc) % 1;
          if (e.hopP < was) e.hopP = 0;   // a new hop starts from the ground
          if (was == 0)
          {
            s.crowHops++;
            if (onScreen && s.t >= s.crowSndT) { s.crowSndT = s.t + 0.2; s.events.Add("crowhop"); }
          }
          if (e.hopP >= air) return (0, 0);
          e.cdx = dx / d; e.cdy = dy / d;
          double v = G.run / air * slow;
          return (dx / d * v, dy / d * v);
        }
        // Цапля (ENEMIES.heron.jab): e.state null (walks in like any foe till she finds a pool), "fly" (to the pool at
        // e.px/py, e.flyD of e.flyD0 still to go), then in the pool: "stand", "aim" (neck drawn back, the line locked in
        // e.cdx/cdy), "jab" (the beak out), "gulp" (swallowing what she speared) or "rest". In the pool she stays put
        internal static bool heronHeld(Foe e) { return T(ENEMIES[e.type].jab) && T(e.state) && e.state != "fly"; }
        // the pool nearest the spot `ahead` before the hero on his way, not nearer him than `near`, not one another heron holds
        internal static BogPool heronPool(Game s, Foe e, EnemyDefJab J)
        {
          if (!MAPS[s.mapId].bog) return null;
          var h = s.hero; var B = CONFIG.bog; double ax = h.x + h.dirX * J.ahead, ay = h.y + h.dirY * J.ahead;
          double cx = Floor(ax / B.cell), cy = Floor(ay / B.cell);
          BogPool best = null; double bd = 1e9;
          for (double i = -J.scan; i <= J.scan; i++) for (double j = -J.scan; j <= J.scan; j++)
          {
            var p = bogPool(s, cx + i, cy + j);
            if (p == null || Hypot(p.x - h.x, p.y - h.y) < J.near) continue;
            double pd = Hypot(p.x - ax, p.y - ay);
            if (pd >= bd) continue;
            bool held = false;
            foreach (var o in s.enemies) if (o != e && !o.dead && T(o.state) && o.px == p.x && o.py == p.y && T(ENEMIES[o.type].jab)) { held = true; break; }
            if (!held) { best = p; bd = pd; }
          }
          return best;
        }
        static void heronUp(Game s, Foe e, BogPool p, bool onScreen)
        {
          e.state = "fly"; e.px = p.x; e.py = p.y; e.flyD0 = e.flyD = Hypot(p.x - e.x, p.y - e.y);
          s.heronFlights++;
          if (onScreen) s.events.Add("heronup");
        }
        internal static (double, double) heronAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var J = ENEMIES[e.type].jab; var h = s.hero;
          bool onScreen = Abs(dx) < s.view.w / 2 + 10 && Abs(dy) < s.view.h / 2 + 10;
          if (e.state == "fly")
          {
            double gx = e.px - e.x, gy = e.py - e.y, gd = Hypot(gx, gy);
            e.flyD = gd;
            if (gd <= J.fly * dt)   // down into the pool
            {
              e.x = e.px; e.y = e.py; e.flyD = 0; e.kbx = e.kby = 0; e.state = "stand"; e.actCd = J.land;
              addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 4, t = 0, life = 0.35 });
              return (0, 0);
            }
            e.cdx = gx / gd; e.cdy = gy / gd;
            return (gx / gd * J.fly, gy / gd * J.fly);
          }
          if (T(e.state) && Hypot(e.x - e.px, e.y - e.py) > 4) { e.state = null; e.actCd = 0.3; }   // thrown, blown or dragged out of her pool
          if (!T(e.state))
          {
            if (e.actCd <= 0)
            {
              var p = heronPool(s, e, J);
              if (p != null) { heronUp(s, e, p, onScreen); return (0, 0); }
              e.actCd = 0.5;
            }
            return (dx / d * spd, dy / d * spd);
          }
          e.x = e.px; e.y = e.py; e.kbx = e.kby = 0;
          if (e.state == "aim")
          {
            if ((e.stateT -= dt) <= 0) heronJab(s, e, J, onScreen);
            return (0, 0);
          }
          if (e.state == "jab")
          {
            if ((e.stateT -= dt) <= 0) { e.state = "rest"; e.stateT = J.rest; }
            return (0, 0);
          }
          if (e.state == "gulp" || e.state == "rest")
          {
            if ((e.stateT -= dt) <= 0) e.state = "stand";
            return (0, 0);
          }
          if (h.hp > 0 && !s.over && d > J.leave)   // he went another way: on to a pool ahead of him
          {
            var p = heronPool(s, e, J);
            if (p != null && (p.x != e.px || p.y != e.py)) { heronUp(s, e, p, onScreen); return (0, 0); }
          }
          if (e.actCd > 0 || s.over) return (0, 0);
          if (h.hp > 0 && d < J.reach + h.r)   // the hero within reach: the neck goes back
          {
            double hs = h.moving ? CONFIG.hero.speed * Or(s.stats.speed, 1) * J.lead * J.tell : 0;   // where he will be by the strike if he keeps on
            double ax = dx + h.dirX * hs, ay = dy + h.dirY * hs, al = Or(Hypot(ax, ay), 1);
            e.state = "aim"; e.stateT = J.tell; e.cdx = ax / al; e.cdy = ay / al; e.jabId = 0;
            if (onScreen) s.events.Add("heronaim");
            return (0, 0);
          }
          Foe prey = null; double pdist = 1e9;   // or a frog in reach
          forEnemiesNear(s, e.x, e.y, J.reach + 8, o => {
            if (o == e || o.dead || o.boss || o.elite || !heronSpearable(o) || ENEMIES[o.type].hp > J.eat) return;
            double q = Hypot(o.x - e.x, o.y - e.y);
            if (q < J.reach + o.r && q < pdist && q > 0.01) { pdist = q; prey = o; }
          });
          if (prey != null)
          {
            e.state = "aim"; e.stateT = J.tell; e.cdx = (prey.x - e.x) / pdist; e.cdy = (prey.y - e.y) / pdist; e.jabId = prey.id;
            if (onScreen) s.events.Add("heronaim");
          }
          return (0, 0);
        }
        internal static bool heronSpearable(Foe o)
        {
          if (o.prop) return false;
          var od = ENEMIES[o.type];
          return !(o.sleep || o.riseT > 0 || o.under || T(o.illusion) || o.hurl != null || o.lasso != null || o.bub != null || o.net || o.pile > 0 || od.@float || od.ghost || od.wobble || T(od.dive) || T(od.jab) || o.state == "hide" || o.state == "sky");
        }
        // the strike: along the locked line, `reach` far; the first on it takes it (a foe before the hero shields him)
        // Сохатый (ENEMIES.*.elk): while calm it walks a straight way across the wood, passing the hero to one side, and once far
        // from him it is gone back into the trees. Struck (elkAnger), it lowers its antlers (`tell`, the lane following the hero
        // until `lock`), charges down the lane (`run`, goring all it meets: elkGore), snorts and charges again, `charges` times
        internal static (double, double) elkAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].elk;
          if (d > K.leave * 1.5) { e.dead = true; s.elkLeft++; return (0, 0); }   // left far behind
          if (e.state == "tell")
          {
            e.stateT -= dt;
            if (e.stateT > K.@lock) { e.cdx = dx / d; e.cdy = dy / d; }   // the antlers follow the hero until the last moment
            if (e.stateT <= 0) { e.state = "charge"; e.stateT = K.run; e.goreN = ++s.elkCharges; if (inSight(s, e)) s.events.Add("elkcharge"); }
            return (0, 0);
          }
          if (e.state == "charge")
          {
            e.stateT -= dt;
            if (Floor(e.stateT * 12) != Floor((e.stateT + dt) * 12)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 6, y = e.y + e.r * 0.7, r = 4, t = 0, life = 0.4 });   // hooves kick up the earth
            elkGore(s, e, K);
            if (e.stateT <= 0)
            {
              e.state = "snort"; e.stateT = K.snort;
              addFx(s, new Fx { type = "puff", x = e.x + e.cdx * 9, y = e.y - 4, r = 3, t = 0, life = 0.5 });   // a snort of steam
            }
            return (e.cdx * K.speed, e.cdy * K.speed);
          }
          if (e.state == "snort")
          {
            e.stateT -= dt;
            if (e.stateT <= 0)
            {
              e.state = null;
              if (--e.fury > 0) elkLower(s, e, dx, dy, d);
              else { e.calm = true; e.cdx = -dx / d; e.cdy = -dy / d; s.elkCalmed++; }   // its anger spent, it turns its back and walks off
            }
            return (0, 0);
          }
          if (e.fury > 0) { elkLower(s, e, dx, dy, d); return (0, 0); }   // still angry after being scared off or charmed
          if (!e.walk)   // its way: past a point off to one side of the hero
          {
            e.walk = true;
            double side = s.rng() < 0.5 ? -1 : 1, off = K.pass[0] + s.rng() * (K.pass[1] - K.pass[0]);
            double wx = dx - dy / d * side * off, wy = dy + dx / d * side * off, wl = Or(Hypot(wx, wy), 1);
            e.cdx = wx / wl; e.cdy = wy / wl;
          }
          if (d > K.leave && dx * e.cdx + dy * e.cdy < 0) { e.dead = true; s.elkLeft++; return (0, 0); }   // walked off: gone back into the trees
          return (e.cdx * spd, e.cdy * spd);
        }
        static void elkLower(Game s, Foe e, double dx, double dy, double d)
        {
          e.state = "tell"; e.stateT = ENEMIES[e.type].elk.tell; e.cdx = dx / d; e.cdy = dy / d;
        }
        internal static void elkAnger(Game s, Foe e)
        {
          var h = s.hero; double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1);
          e.calm = false; e.fury = ENEMIES[e.type].elk.charges; s.elkRages++;
          elkLower(s, e, dx, dy, d);
          if (inSight(s, e)) s.events.Add("elkrage");
        }
        // on the charge: every foe and lantern it runs into, once a charge, gored and thrown aside off the lane; the hero hurt
        static void elkGore(Game s, Foe e, EnemyDefElk K)
        {
          var h = s.hero; var src = s.dmgSrc;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, e.x, e.y, e.r + 8, o => {
            if (o == e || o.dead || o.goreN == e.goreN || (!o.prop && T(ENEMIES[o.type].thief))) return;
            if (Hypot(o.x - e.x, o.y - e.y) >= e.r + Or(o.r, 4) + 1) return;
            o.goreN = e.goreN;
            double side = (o.y - e.y) * e.cdx - (o.x - e.x) * e.cdy >= 0 ? 1 : -1, nx = e.cdx * 0.5 - e.cdy * side, ny = e.cdy * 0.5 + e.cdx * side, nl = Hypot(nx, ny);
            var k0 = s.kills;
            damageEnemy(s, o, o.prop ? 1 : o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.elite : K.gore + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
            if (o.prop) return;
            s.elkGored++;
            if (s.kills > k0) s.elkKills++;
            if (inSight(s, e)) s.events.Add("elkgore");
          });
          s.dmgSrc = src;
          if (h.iframes <= 0 && h.hp > 0 && Hypot(h.x - e.x, h.y - e.y) < e.r + h.r && hurtHero(s, e.dmg, e.type, e.x, e.y) != false) { s.elkHits++; s.events.Add("elkhit"); }
        }
        // ---------- Жница (ENEMIES.harvester.toss) ----------
        // `e.state` null (walks in), "wind" (stands with her sickle up; the loop's tip e.aimX/aimY follows the hero till `lock`),
        // "toss" (the sickle flies its loop while she walks on slowly; once it is back she walks in and waits `every` s)
        // A point on the loop at u (0..1): out by one side, through the tip (ax, ay) at u = 0.5, back by the other into her hand (ex, ey)
        public static (double, double) serpAt(double ox, double oy, double ax, double ay, double side, double wide, double ex, double ey, double u)
        {
          double lx = ax - ox, ly = ay - oy, L = Or(Hypot(lx, ly), 1), a = Sin(PI * u), b = Sin(2 * PI * u) * side * wide / L, q = u * u;
          return (ox + lx * a - ly * b + (ex - ox) * q, oy + ly * a + lx * b + (ey - oy) * q);
        }
        // the loop's tip: where he will be (`ahead` along his way), `min`..`reach` from her hand
        static void harvAim(Game s, Foe e, EnemyDefToss T)
        {
          var h = s.hero; double tx = h.x + (h.moving ? h.dirX * T.ahead : 0) - e.x, ty = h.y + (h.moving ? h.dirY * T.ahead : 0) - (e.y - 4);
          double td = Or(Hypot(tx, ty), 1), L = Max(T.min, Min(T.reach, td));
          e.aimX = e.x + tx / td * L; e.aimY = e.y - 4 + ty / td * L; e.cdx = tx / td; e.cdy = ty / td;
        }
        internal static (double, double) harvAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var T = ENEMIES[e.type].toss;
          if (e.state == "wind")
          {
            if (e.stateT > T.@lock) harvAim(s, e, T);   // the loop follows him till the last moment
            if ((e.stateT -= dt) <= 0) harvThrow(s, e, T);
            return (0, 0);
          }
          if (e.state == "toss")
          {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = T.every; }   // (it never came back: she gives it up)
            return (dx / d * spd * T.slow, dy / d * spd * T.slow);
          }
          if (e.actCd <= 0 && d <= T.near && Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6 && !s.over)
          {
            e.state = "wind"; e.stateT = T.windup; e.side = e.side == 1 ? -1 : 1;   // the loop turns the other way each throw
            harvAim(s, e, T); s.harvUps++;
            s.events.Add("harvup");
            return (0, 0);
          }
          return (dx / d * spd, dy / d * spd);
        }
        static void harvThrow(Game s, Foe e, EnemyDefToss T)
        {
          e.state = "toss"; e.stateT = T.fly + 1; s.harvThrows++;
          s.hazards.Add(new Hazard { kind = "serp", x = e.x, y = e.y - 4, vx = 0, vy = 0, r = T.r, dmg = e.shotDmg, t = 0, life = T.fly, by = e.type, from = e.id,
            ox = e.x, oy = e.y - 4, ax = e.aimX, ay = e.aimY, side = e.side, ex = e.x, ey = e.y - 4, hit = new List<double>(), struck = false });
          s.events.Add("harvthrow");
        }
        // the sickle on its loop: it cuts the hero once a throw, and every other foe it passes once; back in her hand it is gone
        internal static void serpStep(Game s, Hazard z)
        {
          var o = s.enemies.Find(f => f.id == z.from && !f.dead);
          if (o == null || Hypot(o.x - z.ex, o.y - 4 - z.ey) > 40) { serpFall(s, z); return; }   // she is gone, or carried off
          z.ex = o.x; z.ey = o.y - 4;
          var T = ENEMIES[z.by].toss; var h = s.hero; double u = Min(1, z.t / z.life), px = z.x, py = z.y;
          (z.x, z.y) = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, T.wide, z.ex, z.ey, u);
          double nx = z.x - px, ny = z.y - py, nl = Or(Hypot(nx, ny), 1);
          if (!z.struck && h.iframes <= 0 && !(h.dashT > 0) && h.fly == null && h.hp > 0 && !s.over && segDist(h.x, h.y, px, py, z.x, z.y) < z.r + h.r)
          {
            z.struck = true;
            if (hurtHero(s, z.dmg, z.by, px, py) != false) { s.harvHits++; s.events.Add("harvhit"); }
            addFx(s, new Fx { type = "harvcut", x = h.x, y = h.y, a = Atan2(ny, nx), t = 0, life = 0.3 });
          }
          var src = s.dmgSrc; var k0 = s.kills;
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          forEnemiesNear(s, (px + z.x) / 2, (py + z.y) / 2, nl / 2 + z.r, e => {
            if (e.prop || e.id == z.from || e.boss || e.sleep || z.hit.Contains(e.id)) return;
            if (segDist(e.x, e.y, px, py, z.x, z.y) >= z.r + e.r) return;
            z.hit.Add(e.id); s.harvCuts++;
            damageEnemy(s, e, T.cut, nx / nl, ny / nl, T.kb);
            addFx(s, new Fx { type = "harvcut", x = e.x, y = e.y, a = Atan2(ny, nx), foeHit = true, t = 0, life = 0.3 });
            s.events.Add("harvcut");
          });
          s.dmgSrc = src; s.harvKills += s.kills - k0;
          if (u >= 1) { z.dead = true; if (o.state == "toss") { o.state = null; o.actCd = T.every; } }   // back in her hand
        }
        static void serpFall(Game s, Hazard z)
        {
          z.dead = true; s.harvDrops++;
          addFx(s, new Fx { type = "serpfall", x = z.x, y = z.y, t = 0, life = 1.2 });
        }
        internal static void serpDrop(Game s, Foe e) { foreach (var z in s.hazards) if (z.kind == "serp" && z.from == e.id && !z.dead) serpFall(s, z); }
        static void heronJab(Game s, Foe e, EnemyDefJab J, bool onScreen)
        {
          var h = s.hero; double nx = e.cdx, ny = e.cdy, bx = e.x + nx * J.reach, by = e.y + ny * J.reach;
          e.state = "jab"; e.stateT = J.strike; s.heronJabs++;
          Foe hit = null; double best = 1e9;
          forEnemiesNear(s, (e.x + bx) / 2, (e.y + by) / 2, J.reach / 2 + J.w + 12, o => {
            if (o == e || o.dead || !heronSpearable(o)) return;
            if (segDist(o.x, o.y, e.x, e.y, bx, by) >= J.w + o.r) return;
            double along = (o.x - e.x) * nx + (o.y - e.y) * ny;
            if (along < best) { best = along; hit = o; }
          });
          bool heroOn = h.hp > 0 && segDist(h.x, h.y, e.x, e.y, bx, by) < J.w + h.r; double ha = (h.x - e.x) * nx + (h.y - e.y) * ny;
          bool foeFirst = hit != null && (!heroOn || best < ha);
          addFx(s, new Fx { type = "heronjab", x = e.x, y = e.y, a = Atan2(ny, nx), len = foeFirst ? Max(4, best) : J.reach, t = 0, life = 0.25 });
          if (onScreen) s.events.Add("heronjab");
          if (foeFirst)
          {
            var src = s.dmgSrc; var k0 = s.kills; bool small = ENEMIES[hit.type].hp <= J.eat && !hit.elite && !hit.boss;
            s.dmgSrc = null;   // not a weapon: stays out of the damage report
            damageEnemy(s, hit, J.foe, nx, ny, J.kb);
            s.dmgSrc = src; s.heronFoes++;
            if (s.kills > k0)
            {
              s.heronKills++;
              if (small && hit.dead) { e.state = "gulp"; e.stateT = J.gulp; s.heronGulps++; }
            }
            return;
          }
          if (heroOn && h.iframes <= 0 && hurtHero(s, J.dmg, e.type, e.x, e.y) != false) s.heronHits++;
        }
        // is a body of radius r at (x, y) in the part of the fan the jet swept this step, from angle a0 to a1?
        internal static bool jetCross(Hazard z, EnemyDefJet J, double a0, double a1, double x, double y, double r)
        {
          var rx = x - z.x; var ry = y - z.y; var rh = Hypot(rx, ry);
          if (rh > J.len + r || rh < J.start - r) return false;
          var da = Atan2(ry, rx) - a0;
          while (da > PI) da -= PI * 2;
          while (da <= -PI) da += PI * 2;
          var hw = (r + J.w / 2) / Max(rh, 1); var dd = da * z.dir; var span = (a1 - a0) * z.dir;
          return dd >= -hw && dd <= span + hw;
        }
        // the jet of flame: it turns from the fan's first edge to the other in `sweep` s; whoever it passes over burns, once a
        // sweep: the hero (not dashing or flying), every foe in its way but the smith himself. It goes out when he stops blowing
        internal static void jetStep(Game s, Hazard z, double dt)
        {
          var J = ENEMIES[z.by].jet; var h = s.hero; var o = s.enemies.Find(e => e.id == z.from);
          if (o == null || o.dead || o.state != "blow") { z.dead = true; return; }
          z.x = o.x; z.y = o.y;
          var a0 = z.a; var a1 = z.a0 + z.dir * J.arc * Min(1, z.t / z.life);
          z.a = a1;
          if (!z.hitHero && !(h.dashT > 0) && h.fly == null && h.iframes <= 0 && jetCross(z, J, a0, a1, h.x, h.y, h.r)) {
            z.hitHero = true;
            if (hurtHero(s, z.dmg, z.by, z.x, z.y) != false) { s.jetBurns++; s.events.Add("jetburn"); }
            addFx(s, new Fx { type = "sunsear", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.5 });
          }
          var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
          double n = 0;
          forEnemiesNear(s, z.x, z.y, J.len + 10, e => {
            if (e.id == z.from || e.boss || e.prop || e.sleep || z.hit.Contains(e.id) || !jetCross(z, J, a0, a1, e.x, e.y, e.r)) return;
            z.hit.Add(e.id); s.jetFoes++; n++;
            damageEnemy(s, e, z.foeDmg, 0, 0, 0);
            addFx(s, new Fx { type = "sunsear", x = e.x, y = e.y + e.r * 0.5, foeHit = true, t = 0, life = 0.4 });
          });
          s.dmgSrc = src; s.jetKills += s.kills - k0;
          if (T(n)) s.events.Add("jetfoe");
          if (z.t >= z.life) z.dead = true;
        }
        // Каторжник: the ball trails at the end of its chain; near the hero he swings it up (`wind`), whirls it round himself on an
        // oval (`spin`), striking the hero it passes over and smashing other foes in its way, then reels (`dizzy`)
        internal static (double, double) convictAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var K = ENEMIES[e.type].chainBall; var h = s.hero;
          if (double.IsNaN(e.bx)) { e.bx = e.x - K.chain * 0.8; e.by = e.y + 2; }
          if (double.IsNaN(e.whirlCd)) e.whirlCd = K.first;
          if (e.state == "wind" || e.state == "whirl") {
            var wind = e.state == "wind"; var q = wind ? 1 - e.stateT / K.wind : 1;
            e.whirlA += K.w * (wind ? 0.25 + 0.75 * q * q : 1) * dt * e.whirlDir;   // spinning up
            var r = wind ? e.whirlR0 + (K.R - e.whirlR0) * Min(1, q * 1.6) : K.R;
            e.bx = e.x + Cos(e.whirlA) * r; e.by = e.y + Sin(e.whirlA) * r * K.sq;
            if (!wind) {
              if (h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - e.bx, h.y - e.by) < K.ball + h.r) {
                s.whirlHits++; hurtHero(s, e.dmg * K.mul, e.type, e.bx, e.by); s.events.Add("whirlhit");
              }
              var src = s.dmgSrc; s.dmgSrc = null;
              forEnemiesNear(s, e.bx, e.by, K.ball, o => {
                if (o == e || o.boss || o.prop || o.sleep || e.whirlHit.Contains(o.id)) return;
                e.whirlHit.Add(o.id); s.whirlFoes++;
                var ox = o.x - e.x; var oy = o.y - e.y; var ol = Or(Hypot(ox, oy), 1);
                damageEnemy(s, o, K.foe, ox / ol, oy / ol, K.kb);
                addFx(s, new Fx { type = "ballhit", x = e.bx, y = e.by, t = 0, life = 0.3 });
                s.events.Add("whirlfoe");
              });
              s.dmgSrc = src;
              if (Floor(e.whirlA / PI) != Floor((e.whirlA - K.w * dt * e.whirlDir) / PI)) s.events.Add("whirlswish");   // a whoosh each half turn
            }
            if ((e.stateT -= dt) <= 0) {
              if (wind) { e.state = "whirl"; e.stateT = K.spin; e.whirlHit = new List<double>(); s.whirls++; s.events.Add("whirl"); }
              else { e.state = "dizzy"; e.stateT = K.dizzy; e.spr = "convictDizzy"; s.events.Add("dizzy"); }
            }
            return wind ? (0, 0) : (dx / d * spd * K.walk, dy / d * spd * K.walk);
          }
          if (e.state == "dizzy") {
            if ((e.stateT -= dt) <= 0) { e.state = null; e.spr = null; e.whirlCd = K.every * (0.85 + (e.id % 4) * 0.1); }
            return (0, 0);
          }
          var vx = dx / d * spd; var vy = dy / d * spd;
          var cx = e.bx - e.x; var cy = e.by - e.y; double cl = Hypot(cx, cy);   // the ball drags behind on its chain
          if (cl > K.chain) { e.bx = e.x + cx / cl * K.chain; e.by = e.y + cy / cl * K.chain; }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.whirlCd -= dt) <= 0 && d < K.near && seen && !(s.t - s.lastWhirl < K.gap)) {
            e.state = "wind"; e.stateT = K.wind; e.spr = "convictSpin"; s.lastWhirl = s.t;
            e.whirlA = Atan2(cy / K.sq, cx); e.whirlR0 = Min(K.R, cl); e.whirlDir = T(e.id % 2) ? 1 : -1;
            s.events.Add("whirlup");
            return (0, 0);
          }
          return (vx, vy);
        }
        // is direction `a` (from the ring's centre) inside one of its openings?
        internal static bool ringGap(Hazard z, double a)
        {
          var step = PI * 2 / z.n;
          var u = (a - z.off) % step; if (u < 0) u += step;
          return u < z.gw / 2 || u > step - z.gw / 2;
        }
        // the ring runs out; as its band crosses the hero's foot he is struck, unless he stands in an opening or is dashing
        internal static void ringStep(Game s, Hazard z)
        {
          var h = s.hero;
          z.R = Min(z.t, z.life) * z.speed;
          if (z.hitB || z.slip) return;
          var fx = h.x - z.x; var fy = h.y + CONFIG.bog.foot - z.y; double d = Hypot(fx, fy);
          if (Abs(d - z.R) > z.band / 2 + 2) return;
          if (ringGap(z, Atan2(fy, fx))) { z.slip = true; s.ringGaps++; s.events.Add("ringslip"); return; }
          if (h.iframes > 0 || h.dashT > 0) return;
          z.hitB = true; s.ringHits++;
          hurtHero(s, z.dmg, z.by, z.x, z.y);
          addFx(s, new Fx { type = "ringhit", x = h.x, y = h.y + CONFIG.bog.foot, t = 0, life = 0.4 });
          s.events.Add("ringhit");
        }
        // the clump comes down: a hero within reach of the spot (not dashing) is struck; a puddle of mire spreads where it fell
        internal static void muckLand(Game s, Hazard z)
        {
          var h = s.hero; var K = T(ENEMIES[z.by]) ? ENEMIES[z.by].muck : ENEMIES["kikimora"].muck;
          if (h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
            hurtHero(s, z.dmg, z.by, z.x0, z.y0); s.muckHits++; s.events.Add("mucked");
          }
          s.hazards.Add(new Hazard { kind = "muck", x = z.x, y = z.y, vx = 0, vy = 0, r = K.r, t = 0, life = K.life, seed = z.seed });
          addFx(s, new Fx { type = "mucksplash", x = z.x, y = z.y, t = 0, life = 0.5 });
          s.events.Add("muckland");
        }
        // a puddle of thrown mire under (x, y), once it has spread (the same oval as a pool of the mire: r across, flat)
        internal static Hazard muckAt(Game s, double x, double y)
        {
          for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
            if (z.kind != "muck" || z.dead || z.t < 0.15) continue;
            var dx = (x - z.x) / z.r; var dy = (y - z.y) / (z.r * CONFIG.bog.flat);
            if (dx * dx + dy * dy < 1) return z;
          }
          return null;
        }
        // Барханный скорпион: close to the hero he stops and rears his tail; the spot it will come down on (where the hero
        // stood, no further than `reach`) is marked on the sand. After the windup the sting falls: a hero still within `r`
        // of the spot takes `mul` times his bite. Then a moment to recover, and he crawls on.
        internal static (double, double) stingAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, double vx, double vy)
        {
          var K = ENEMIES[e.type].sting; var h = s.hero;
          if (double.IsNaN(e.stingCd)) e.stingCd = K.first;
          if (e.state == "sting") {
            if ((e.stateT -= dt) > 0) return e.stateT < K.lunge ? (e.cdx * e.lungeV, e.cdy * e.lungeV) : (0, 0);   // the last instant: a lunge to the mark
            e.state = "recoil"; e.stateT = K.rest; e.stingCd = K.every;
            if (Hypot(h.x - e.stx, h.y - e.sty) < K.r + h.r && h.iframes <= 0 && h.dashT <= 0) { hurtHero(s, e.dmg * K.mul, e.type); s.events.Add("stung"); }
            addFx(s, new Fx { type = "puff", x = e.stx, y = e.sty + 2, r = 5, t = 0, life = 0.4 });
            s.events.Add("sting");
            return (0, 0);
          }
          if (e.state == "recoil") { if ((e.stateT -= dt) <= 0) e.state = null; return (0, 0); }
          if ((e.stingCd -= dt) <= 0 && d < K.near) {
            // he aims where the hero will be if he keeps going: one who turns or stops is not there when the sting falls
            var go = h.moving ? CONFIG.hero.speed * s.stats.speed * K.windup * K.lead : 0;
            var mx = dx + h.dirX * go; var my = dy + h.dirY * go; var ml = Or(Hypot(mx, my), 1);
            if (ml > K.reach) { mx *= K.reach / ml; my *= K.reach / ml; ml = K.reach; }
            e.state = "sting"; e.stateT = K.windup; e.cdx = mx / ml; e.cdy = my / ml;
            e.stx = e.x + mx; e.sty = e.y + my; e.lungeV = Max(0, ml - K.stop) / K.lunge;
            s.events.Add("stingup");
            return (0, 0);
          }
          return (vx, vy);
        }
        internal static (double, double) lureAt(Foe e, /*?*/ EnemyDefHook K) => (e.x + (e.cdx < 0 ? -K.lure[0] : K.lure[0]), e.y + K.lure[1]);

        // the hook in flight: out down its line to `len`, then back; on the hero it holds on while he is dragged in
        internal static void hookStep(Game s, Hazard z, double dt)
        {
          var h = s.hero; var e = s.enemies.Find(o => o.id == z.from && !o.dead);
          if (!T(e)) { z.dead = true; return; }
          var K = ENEMIES[e.type].hook; var (lx, ly) = lureAt(e, K);
          if (z.mode == "out") {
            var dx = z.x - h.x; var dy = z.y - h.y; var rr = z.r + h.r;
            if (h.iframes <= 0 && h.dashT <= 0 && dx * dx + dy * dy < rr * rr) {
              z.mode = "pull"; z.vx = z.vy = 0;
              hurtHero(s, z.dmg, e.type, e.x, e.y);
              double far = Hypot(e.x - h.x, e.y - h.y);
              h.pullT = far / K.pull + 0.3; h.pullBy = e.id;
              h.iframes = Max(h.iframes, h.pullT + 0.15);   // dragged, not mauled on the way
              addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 12, c = "#eaffa8", t = 0, life = 0.35 });
              s.events.Add("hooked");
            } else if (Hypot(z.x - z.ox, z.y - z.oy) >= K.len) { z.mode = "back"; z.vx = z.vy = 0; }
            return;
          }
          if (z.mode == "pull") {
            z.x = h.x; z.y = h.y - 2;
            if (!(h.pullT > 0)) { z.mode = "back"; }
            return;
          }
          var bx = lx - z.x; var by = ly - z.y; double bd = Hypot(bx, by);   // reeling in
          if (bd < K.back * dt + 1) { z.dead = true; return; }
          z.x += bx / bd * K.back * dt; z.y += by / bd * K.back * dt;
        }

        // the priest is down: everything he raised falls apart
        internal static void crumbleRaised(Game s, Foe e)
        {
          e.runes = null;
          double n = 0;
          for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o];
            if (o.master != e.id || o.dead) continue;
            o.dead = true; n++;
            addFx(s, new Fx { type = "die", x = o.x, y = o.y, sprite = ENEMIES[o.type].sprite, flip = s.hero.x < o.x, t = 0, life = 0.3 });
          }
          addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 40, c = "#9dff6a", t = 0, life = 0.6 });
          if (T(n)) s.events.Add("crumble");
        }

        // The Dusk Lord fights in three stages by health (L.phases). Left far behind, he steps through the shadows to the hero. 1: rings of orbs and wraith summons.
        // 2: adds a rush along a lane he shows first, ending in a burst of orbs. 3 (enraged): double rings, a spinning spiral of orbs, quicker
        // summons. A stage change stops him for a roar. Returns the velocity he moves at, or null to walk as usual.
        // Явление: the Dusk Lord rises out of a pool of shadow ahead of the hero (where he is walking, or where he faces),
        // out of reach till he stands; lordAct lets him go once `arrive.time` is up
        internal static void lordEnter(Game s, Foe e)
        {
          var A = ENEMIES[e.type].lord.arrive; var h = s.hero; var a = h.moving ? Atan2(h.dirY, h.dirX) : (Or(h.facing, 1)) < 0 ? PI : 0;
          e.x = h.x + Cos(a) * A.dist; e.y = h.y + Sin(a) * A.dist * 0.7;
          e.state = "arrive"; e.stateT = A.time; e.under = true; e.actCd = Max(e.actCd, A.time + 0.8);
        }
        internal static double[] lordAct(Game s, Foe e, double dt, double ux, double uy, double d)
        {
          if (e.state == "arrive") {   // still rising out of the shadow; once he stands, the fight begins
            if ((e.stateT -= dt) <= 0) {
              e.state = null; e.under = false; s.events.Add("lordcome");
              addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 70, c = "#c58cff", t = 0, life = 0.9 });
              addFx(s, new Fx { type = "lordpool", x = e.x, y = e.y, t = 0, life = 0.7 });   // the shadow he came out of closes behind him
            }
            return new double[] { 0, 0 };
          }
          var L = ENEMIES[e.type].lord; var frac = e.hp / e.maxHp;
          var stage = frac < L.phases[1] ? 3 : frac < L.phases[0] ? 2 : 1;
          if (!T(e.stage)) e.stage = 1;
          if (stage > e.stage) {
            e.stage = stage; e.enraged = stage == 3;
            e.state = "roar"; e.stateT = L.roar; e.actCd = Min(e.actCd, 0.4);
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 60, c = stage == 3 ? "#c58cff" : "#ff5a8a", t = 0, life = 0.8 });
            s.events.Add(stage == 3 ? "enrage" : "lordrise");
          }
          var pace = L.pace[(int)e.stage - 1]; var R = L.rush; var P = L.spin;
          if (double.IsNaN(e.summonCd)) e.summonCd = L.summonEvery * 0.6;
          e.summonCd -= dt;
          if (e.summonCd <= 0 && e.state != "rush") {
            e.summonCd = L.summonEvery * (e.enraged ? 0.75 : 1);
            double have = 0; for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (o.type == L.summon && !o.dead) have++; } double n = Min(L.summonN, L.summonMax - have);
            for (int i = 0; i < n; i++) {
              var a = (i / L.summonN) * PI * 2;
              spawnEnemy(s, L.summon, e.x + Cos(a) * 20, e.y + Sin(a) * 20);
            }
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 26, c = "#9fe8ff", t = 0, life = 0.6 });
            s.events.Add("summon");
          }
          void orb(double a, double sp)
          {
            double c = Cos(a); double sn = Sin(a);
            s.hazards.Add(new Hazard { x = e.x + c * 12, y = e.y - 6 + sn * 12, vx = c * sp, vy = sn * sp, r = L.r, dmg = e.shotDmg, t = 0, life = L.life, dead = false, by = e.type });
          };
          void done()
          {
            e.state = null;
            e.actCd = L.every * pace;
          }
          var St = L.step; var h = s.hero;
          if (!T(e.state)) {   // left far behind for too long: he steps through the shadows to the hero
            e.farT = d > St.far ? (Or(e.farT, 0)) + dt : 0;
            if (e.farT > St.wait) {
              e.state = "fade"; e.stateT = St.fade; e.farT = 0; e.stepA = s.rng() * PI * 2;
              s.events.Add("lordfade");
              return new double[] { 0, 0 };
            }
          }
          if (!T(e.state)) {
            if (e.actCd > 0) return null;
            var plan = L.plans[(int)e.stage - 1];
            var act = plan[(int)((e.actN = (Or(e.actN, 0)) + 1) % plan.Length)];
            if (act == "rush" && d > R.range) act = "ring";
            if (act == "ring") { e.state = "cast"; e.stateT = L.windup; }
            else if (act == "rush") { e.state = "aim"; e.stateT = R.windup; e.cdx = ux; e.cdy = uy; s.events.Add("lordaim"); }
            else { e.state = "spin"; e.stateT = P.lead + P.dur; e.spinA = Atan2(uy, ux); e.spinDir = T(e.actN % 2) ? 1 : -1; e.spinT = 0; s.events.Add("lordspin"); }
            return new double[] { 0, 0 };
          }
          e.stateT -= dt;
          if (e.state == "roar") { if (e.stateT <= 0) e.state = null; return new double[] { 0, 0 }; }
          if (e.state == "fade") {   // the spot he will step out at is marked beside the hero (stepA) while he fades
            if (e.stateT <= 0) {
              e.x = h.x + Cos(e.stepA) * St.dist; e.y = h.y + Sin(e.stepA) * St.dist;
              e.state = "emerge"; e.stateT = St.emerge; e.actCd = Max(e.actCd, St.emerge + 0.6);
              addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 30, c = "#c58cff", t = 0, life = 0.6 });
              s.events.Add("lordstep");
            }
            return new double[] { 0, 0 };
          }
          if (e.state == "emerge") { if (e.stateT <= 0) e.state = null; return new double[] { 0, 0 }; }
          if (e.state == "cast") {
            if (e.stateT <= 0) {
              var off = s.rng() * PI * 2;
              for (int i = 0; i < L.n; i++) orb(off + (i / L.n) * PI * 2, L.speed);
              if (e.enraged) for (int i = 0; i < L.n; i++) orb(off + PI / L.n + (i / L.n) * PI * 2, L.speed * 0.7);
              s.events.Add("volley");
              done();
            }
            return new double[] { 0, 0 };
          }
          if (e.state == "aim") {   // the lane is locked when he starts to aim
            if (e.stateT <= 0) { e.state = "rush"; e.stateT = R.len / R.speed; s.events.Add("lordrush"); }
            return new double[] { 0, 0 };
          }
          if (e.state == "rush") {
            if (Floor(e.stateT * 14) != Floor((e.stateT + dt) * 14)) addFx(s, new Fx { type = "puff", x = e.x - e.cdx * 8, y = e.y + 8, r = 4, t = 0, life = 0.4 });
            if (e.stateT <= 0) {
              e.state = "rest"; e.stateT = R.rest;
              double off = Atan2(e.cdy, e.cdx) + PI / R.burst;
              for (int i = 0; i < R.burst; i++) orb(off + (i / R.burst) * PI * 2, L.speed * 0.8);
              addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 34, c = "#ff5a8a", t = 0, life = 0.5 });
              s.events.Add("volley");
            }
            return new double[] { e.cdx * R.speed, e.cdy * R.speed };
          }
          if (e.state == "rest") { if (e.stateT <= 0) done(); return new double[] { 0, 0 }; }
          if (e.state == "spin") {   // after a short lead, two arms of orbs sweep round him
            if (e.stateT < P.dur) {
              e.spinA += P.turn * e.spinDir * dt;
              if ((e.spinT -= dt) <= 0) {
                e.spinT += P.rate;
                for (int i = 0; i < P.arms; i++) orb(e.spinA + (i / P.arms) * PI * 2, P.speed);
              }
            }
            if (e.stateT <= 0) done();
            return new double[] { 0, 0 };
          }
          return null;
        }

        // `by`: who or what struck (a foe's type, or herd, meteor, cavein, funnel, ember), kept for the results.
        // `fx, fy`: where the blow came from (a shooter far off): the field marks that side of the screen for a moment
    }
}
