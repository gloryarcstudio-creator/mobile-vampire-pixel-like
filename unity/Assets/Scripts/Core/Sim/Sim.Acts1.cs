// core.js lines 2612–3136: the foes' own moves, part 1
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
        internal static Gem gemTarget(Game s, Foe e, /*?*/ EnemyDefEat E, double dt)
        {
          if (T(e.gem) && (e.gem.mag || e.gem.gone || e.gem.spat)) e.gem = null;
          if ((e.eatT = (Or(e.eatT, 0)) - dt) > 0 && T(e.gem)) return e.gem;
          e.eatT = 0.3;
          Gem best = null; var bd = E.range * E.range;
          for (var (l_g, i_g) = (s.gems, 0); i_g < l_g.Count; i_g++) { var g = l_g[i_g];
            if (g.mag || g.spat) continue;
            var d2 = (g.x - e.x) * (g.x - e.x) + (g.y - e.y) * (g.y - e.y);
            if (d2 < bd) { bd = d2; best = g; }
          }
          return (e.gem = best);
        }

        // he swallows it: tougher with every point inside, and bigger past each stage
        internal static void swallowGem(Game s, Foe e, Gem g, /*?*/ EnemyDefEat E)
        {
          var i = s.gems.IndexOf(g);
          e.gem = null; e.eatT = 0;
          if (i < 0) return;
          s.gems.RemoveAt(i); g.gone = true;
          var add = Min(g.v * E.hp, E.hpMax - (Or(e.fed, 0)));   // big merged gems would make him a fortress otherwise
          e.belly = (Or(e.belly, 0)) + g.v; e.fed = (Or(e.fed, 0)) + add; e.maxHp += add; e.hp += add;
          s.gulped = (Or(s.gulped, 0)) + g.v;
          var st = E.stages[0];
          foreach (var S in E.stages) if (e.belly >= S._0) st = S;
          if (Or(e.spr, E.stages[0]._1) != st._1) {
            e.r0 = Or(e.r0, e.r); e.spr = st._1; e.r = e.r0 * st._2;
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.2, c = "#b4a6ee", t = 0, life = 0.4 });
            s.events.Add("gemgrow");
          }
          for (int k = 0; k < 3; k++) addFx(s, new Fx { type = "spark", x = e.x + (s.rng() - 0.5) * 6, y = e.y - e.r, vx = (s.rng() - 0.5) * 30, vy = -20 - s.rng() * 25, c = T(k) ? "#93d2ff" : "#b4a6ee", t = 0, life = 0.35 });
          s.events.Add("gulp");
        }

        // keeps a walker (or the hero) out of the oval of every heap of fallen rock; `foot` is how far below its centre it stands.
        // `jump`: a dashing hero goes over a beaver's logs. Says whether a log pushed it (for the counts)
        internal static bool moundPush(Game s, Body o, double foot, double pad, bool jump = false)
        {
          var q = CONFIG.cavein.squash;
          bool log = false;
          for (var (l_m, i_m) = (s.mounds, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
            if (T(m.dam) && jump || T(m.trunk) && o == s.hero) continue;   // a dash jumps a beaver's log; the hero steps over a fallen dead tree
            var R = m.r + pad; var dx = o.x - m.x; var dy = (o.y + foot - m.y) / q; var d2 = dx * dx + dy * dy;
            if (d2 >= R * R) continue;
            if (T(m.dam)) log = true;
            if (d2 < 1e-6) { o.x = m.x + R; continue; }
            var k = R / Sqrt(d2);
            o.x = m.x + dx * k; o.y = m.y - foot + dy * k * q;
          }
          return log;
        }

        // Глыба стража: the boulder leaves the guardian's hands over its head and flies at the hero's feet, `lead` of the way
        // he will go while it flies (no further than `reach`); the 'boulder' hazard comes down in boulderLand
        internal static void guardianHurl(Game s, Foe e, /*?*/ CfgGuardThrow G)
        {
          var h = s.hero; var go = h.moving ? CONFIG.hero.speed * s.stats.speed * G.fly * G.lead : 0;
          var mx = h.x + h.dirX * go - e.x; var my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;
          var ml = Or(Hypot(mx, my), 1);
          if (ml > G.reach) { mx *= G.reach / ml; my *= G.reach / ml; }
          s.hazards.Add(new Hazard { kind = "boulder", x = e.x + mx, y = e.y + my, x0 = e.x, y0 = e.y + e.r * 0.8, h0 = e.r * 2.6, vx = 0, vy = 0, r = G.r, dmg = e.dmg * G.mul, t = 0, life = G.fly, by = e.type, seed = (e.id * 0.618 + s.boulders * 0.371) % 1 });
          e.state = "hurl"; e.stateT = G.rest; e.cdx = mx < 0 ? -1 : 1;
          s.boulders++; s.events.Add("hurl");
        }
        // the boulder comes down: the hero within its ring (not dashing) is struck; it bursts into stones and dust
        internal static void boulderLand(Game s, Hazard z)
        {
          var h = s.hero;
          if (h.iframes <= 0 && !(h.dashT > 0) && Hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
            hurtHero(s, z.dmg, z.by, z.x0, z.y0); s.boulderHits++; s.events.Add("boulderhit");
          }
          addFx(s, new Fx { type = "boulderland", x = z.x, y = z.y, r = z.r, by = z.by, seed = z.seed, t = 0, life = 0.9 });
          s.events.Add("boulderland");
        }
        // A guardian's slam: hurts the hero inside the ring, then leaves ice, embers or risen drowned around it.
        internal static void guardianSlam(Game s, Foe e, /*?*/ EnemyDefSlam S)
        {
          var h = s.hero;
          if (Hypot(h.x - e.x, h.y - e.y) < S.r + h.r && h.iframes <= 0) hurtHero(s, e.dmg * S.mul, e.type);
          addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = S.r * 1.15, c = S.ring, t = 0, life = 0.55 });
          for (int i = 0; i < 8; i++) {
            var a = (double)i / 8 * PI * 2;
            addFx(s, new Fx { type = "puff", x = e.x + Cos(a) * S.r * 0.8, y = e.y + 6 + Sin(a) * S.r * 0.6, r = 5, t = 0, life = 0.45 });
          }
          var L = S.leave;
          if (T(L)) for (int i = 0; i < L.n; i++) {
            var a = (i / L.n + s.rng() * 0.2) * PI * 2; var d = S.r * (0.5 + s.rng() * 0.4);
            var x = e.x + Cos(a) * d; var y = e.y + 4 + Sin(a) * d * 0.7;
            if (L.kind == "frost") s.hazards.Add(new Hazard { kind = "frost", x = x, y = y, vx = 0, vy = 0, r = L.r, dmg = 0, t = 0, life = L.life, slow = L.slow });
            else s.hazards.Add(new Hazard { kind = "ember", x = x, y = y, vx = 0, vy = 0, r = L.r, dmg = L.dmg, t = 0, life = L.life, seed = s.rng(), by = e.type });
          }
          var RL = S.roots;
          if (T(RL)) {   // Каменный страж: cracks race out from the blow, one straight at the hero, and the roots burst along them
            double a0 = Atan2(h.y - e.y, h.x - e.x);
            for (int i = 0; i < RL.n; i++) {
              var a = a0 + i / RL.n * PI * 2;
              s.hazards.Add(new Hazard { kind = "rootline", x = e.x, y = e.y + CONFIG.bog.foot, vx = 0, vy = 0, dx = Cos(a), dy = Sin(a), r = RL.w, len = RL.len, speed = RL.speed, warn = RL.warn, up = RL.up, dmg = RL.dmg, hold = RL.hold, t = 0, life = RL.warn + RL.len / RL.speed + RL.up, seed = (e.id * 0.618 + i * 0.371) % 1, by = e.type });
            }
            s.events.Add("rootcrack");
          }
          var U = S.raise;
          if (T(U)) for (int i = 0; i < U.n; i++) {   // they climb out of the mire, and they do not get up a second time
            var a = s.rng() * PI * 2; var c = spawnEnemy(s, U.type, e.x + Cos(a) * S.r * 0.7, e.y + Sin(a) * S.r * 0.5);
            c.risen = true; c.riseT = CONFIG.bog.riseT;
          }
          s.events.Add("slam");
        }

        // Костяной жрец keeps his distance, strafing like the casters. Every `every` s near the hero he stops and lays runes
        // between himself and the hero; after `windup` s the dead climb out of them (no more than `max` of his at once).
        internal static (double, double) necroAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var R = ENEMIES[e.type].raise;
          var vx = dx / d * spd; var vy = dy / d * spd;
          if (d < R.keep * 0.75) { vx = -vx; vy = -vy; }
          else if (d < R.keep * 1.15) { double sd = T(e.id % 2) ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
          if (double.IsNaN(e.raiseCd)) e.raiseCd = R.first;
          if (e.state == "raise") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.state = null; e.raiseCd = R.every;
            for (var (l_r, i_r) = (e.runes, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r];
              var m = spawnEnemy(s, R.type, r.x, r.y);
              m.master = e.id; m.xp = R.xp; m.riseT = m.riseMax = R.rise;
            }
            e.runes = null;
            s.events.Add("raise");
            return (0, 0);
          }
          if ((e.raiseCd -= dt) <= 0 && d < R.keep * 1.8) {
            double have = 0;
            for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (o.master == e.id && !o.dead) have++; }
            double n = Min(R.n, R.max - have);
            if (n <= 0) { e.raiseCd = 1.5; return (vx, vy); }
            e.state = "raise"; e.stateT = R.windup; e.runes = new List<FoeRune>();
            double a0 = Atan2(dy, dx);
            for (int i = 0; i < n; i++) { double a = a0 + (i - (n - 1) / 2) * 0.8; e.runes.Add(new FoeRune { x = e.x + Cos(a) * R.ring, y = e.y + Sin(a) * R.ring }); }
            s.events.Add("raiseup");
            return (0, 0);
          }
          return (vx, vy);
        }

        // Лесной клещ: runs up and, touching the hero, takes hold at a spot of its own round him (by its id), then rides there;
        // s.latchN / s.latchSlow: how many cling on and how much they slow him (read by the hero's step, next frame)
        internal static (double, double) tickAct(Game s, Foe e, double dt, double dx, double dy, double d, double vx, double vy, /*?*/ EnemyDefLatch L)
        {
          var h = s.hero;
          if (e.state == "hide") {   // in the grass nothing sees or reaches it; when the hero comes near it springs out at him
            if (d < L.wake && !(h.dashT > 0)) { e.under = false; e.state = null; e.leapCd = 0; s.events.Add("tickout"); }
            else {
              if ((e.stateT -= dt) <= 0 || d > s.view.w * 1.5) e.dead = true;   // given up, or left far behind: gone back into the wood
              return (0, 0);
            }
          }
          if (e.state == "latch") {
            e.x = h.x + e.ox; e.y = h.y + e.oy; e.kbx = e.kby = 0; e.leapT = 0;
            s.latchN++; s.latchSlow += L.slow;
            var sip = L.drain * enemyDmgMul(s) * dt;   // it drinks more as the night grows
            h.hp -= sip; s.drunk = (Or(s.drunk, 0)) + sip; s.hurtBy[e.type] = (Or(s.hurtBy[e.type], 0)) + sip; s.lastHurt = e.type;
            if (double.IsNaN(s.firstHurt)) s.firstHurt = s.t;
            return (0, 0);
          }
          if (e.leapT > 0) e.leapT -= dt;
          if (e.state == "shook") { if ((e.stateT -= dt) <= 0) e.state = null; return (0, 0); }   // dazed on its back
          if (d < e.r + h.r && !(h.dashT > 0) && h.fly == null && s.latchN < L.max) {
            var a = (e.id * 2.39996) % (PI * 2);
            e.state = "latch"; e.ox = Cos(a) * h.r * 0.9; e.oy = Sin(a) * h.r * 0.8 - 3;
            s.latchN++;
            s.events.Add("latch");
            return (0, 0);
          }
          // close by, it leaps at him (no oftener than every `every` s): a quick hop through the air that a walk cannot outrun
          if (double.IsNaN(e.leapCd)) e.leapCd = L.every * 0.5;
          if (e.leapCd > 0) e.leapCd -= dt;
          else if (d < L.leap && !(h.dashT > 0)) {
            e.kbx += dx * L.jump; e.kby += dy * L.jump; e.leapCd = L.every; e.leapT = L.air;   // lands about where he stands
            s.events.Add("tickleap");
          }
          return (vx, vy);
        }
        // Пустынный гриф: 'sky' circling out of reach → 'aim' hanging still over its lane → 'dive' along it (low: it bites and
        // can be hit) → 'rise' back up → 'sky'. Returns its velocity
        // the signed difference of two angles, in −π…π
        internal static double angDiff(double a, double b)
        {
          var d = (a - b) % (PI * 2);
          if (d > PI) d -= PI * 2; else if (d < -PI) d += PI * 2;
          return d;
        }
        // Поющий лик: a statue head put down ahead of the hero (or anywhere round him if he stands), sunk in the sand like the others
        internal static Foe faceSpawn(Game s, string type)
        {
          var h = s.hero; var F = ENEMIES[type].song;
          var a = h.moving ? Atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * F.cone : s.rng() * PI * 2; var r = F.ahead * (0.85 + s.rng() * 0.3);
          var e = spawnEnemy(s, type, h.x + Cos(a) * r, h.y + Sin(a) * r);
          e.state = "idle"; e.restT = 0; e.ang = 0; e.spin = 1; e.hx = e.x; e.hy = e.y;
          return e;
        }
        // Silent, it waits; the hero near, it wakes (`wake` s: the sweep it will make shows on the sand), then its song turns through
        // `sweep` rad centred on where the hero stood; in the ray the hero is cut every `tick` s. Left far behind, it sinks away
        internal static (double, double) faceAct(Game s, Foe e, double dt, double dx, double dy, double d, /*?*/ EnemyDefSong F)
        {
          var h = s.hero;
          e.x = Nz(e.hx, e.x); e.y = Nz(e.hy, e.y); e.kbx = e.kby = 0;   // stone does not budge
          if (e.restT > 0) e.restT -= dt;
          if (e.state == "wake") {
            if ((e.stateT -= dt) <= 0) { e.state = "sing"; e.stateT = F.sweep / F.turn; e.singCd = 0; s.events.Add("sing"); }
          } else if (e.state == "sing") {
            e.ang += e.spin * F.turn * dt;
            if ((e.singCd -= dt) <= 0 && h.iframes <= 0 && d < F.len + h.r && Abs(angDiff(Atan2(dy, dx), e.ang)) < F.w + Atan2(h.r, Max(d, 1))) {
              e.singCd = F.tick;
              hurtHero(s, F.dmg * enemyDmgMul(s), e.type, e.x, e.y);
              s.songHits = (Or(s.songHits, 0)) + 1;   // counted for the balance runs
              e.songHit = true;
            }
            if ((e.stateT -= dt) <= 0) {
              e.state = "idle"; e.restT = F.rest; s.events.Add("singend");
              if (!e.songHit) s.songsMissed = (Or(s.songsMissed, 0)) + 1;   // the whole song went past the hero
              e.songHit = false;
            }
          } else if (!(e.restT > 0) && d < F.near && !(s.freezeT > 0)) {
            e.state = "wake"; e.stateT = F.wake; e.spin = s.rng() < 0.5 ? -1 : 1;
            e.ang = e.ang0 = Atan2(dy, dx) - e.spin * F.sweep / 2;   // it sweeps across where the hero stands
            s.faces = (Or(s.faces, 0)) + 1;
            s.events.Add("faceup");
          }
          if (e.state == "idle" && d > Hypot(s.view.w, s.view.h) / 2 * F.far + 40 && !e.elite) {   // far behind: the dune takes it back
            e.dead = true;
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y + 4, r = 10, t = 0, life = 0.5 });
          }
          return (0, 0);
        }

        // Жильный многоног: a head and its parts in a line behind it, away from the hero; each part knows the one ahead (`lead`)
        // by id, and all of them the chain they came in (`chain`, the first head's id)
        internal static Foe crawlerSpawn(Game s, string type)
        {
          var C = ENEMIES[type].chain; var h = s.hero; var head = spawnEnemy(s, type);
          var ox = head.x - h.x; var oy = head.y - h.y; var ol = Or(Hypot(ox, oy), 1);
          head.chain = head.id; head.head = true; head.hp = head.maxHp = head.maxHp * C.headHp; head.cdx = -ox / ol; head.cdy = -oy / ol;
          s.chains = (Or(s.chains, 0)) + 1;   // counted for the balance runs
          var lead = head;
          for (int i = 1; i < C.n; i++) {
            var e = spawnEnemy(s, type, head.x + ox / ol * C.gap * i, head.y + oy / ol * C.gap * i);
            e.chain = head.id; e.lead = lead.id; e.head = false; e.dmg *= C.bodyDmg; e.speed = head.speed;
            e.phase = head.phase + i * 0.55; e.cdx = head.cdx; e.cdy = head.cdy;   // the legs ripple down the line
            lead = e;
          }
          return head;
        }
        internal static Dictionary<double, Foe> chainParts(Game s)
        {   // (a Map in core.js: ids in the order they were set, as a Dictionary keeps them while nothing is removed)
          var m = new Dictionary<double, Foe>();
          for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (T(o.chain) && !o.dead) m[o.id] = o; }
          return m;
        }
        // The head weaves towards the hero; a part keeps `gap` behind the one ahead. A part whose front has fallen grows a head:
        // cut in the middle, the rear half hunts on its own
        internal static (double, double) crawlerAct(Game s, Foe e, double dt, double dx, double dy, double spd, /*?*/ EnemyDefChain C, /*?*/ Dictionary<double, Foe> parts)
        {
          var L = !double.IsNaN(e.lead) && parts.TryGetValue(e.lead, out var pl) ? pl : null;
          if (!T(L) || L.dead) {
            if (!double.IsNaN(e.lead)) {
              e.lead = double.NaN; e.head = true; e.dmg /= C.bodyDmg; e.flash = 0.12;
              addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.2, c = "#56d8e2", t = 0, life = 0.35 });   // the veins flare as the new head wakes
              s.events.Add("crawlcut");
              double heads = 0;
              foreach (var o in parts.Values) if (o.chain == e.chain && !o.dead && (o.head || o == e)) heads++;
              if (heads > (Or(s.crawlSplit, 0))) s.crawlSplit = heads;   // the most hunting pieces one многоног has been cut into
              if (heads > 1) foreach (var o in parts.Values) if (o.chain == e.chain) o.split = true;
            }
            e.head = true;
            double a = Atan2(dy, dx) + Sin(s.t * C.weaveF + e.phase) * C.weave;
            e.cdx = Cos(a); e.cdy = Sin(a);
            return (e.cdx * spd, e.cdy * spd);
          }
          var lx = L.x - e.x; var ly = L.y - e.y; var ld = Or(Hypot(lx, ly), 1);
          if (ld > C.gap * 5) {   // torn far apart (the head came round from behind the screen's edge): back in line behind it
            e.x = L.x - L.cdx * C.gap; e.y = L.y - L.cdy * C.gap; e.cdx = L.cdx; e.cdy = L.cdy;
            return (0, 0);
          }
          e.cdx = lx / ld; e.cdy = ly / ld;
          double v = Min(spd * C.catchup, Max(0, ld - C.gap) * C.pull);
          return (e.cdx * v, e.cdy * v);
        }

        // Мёртвый дозорный: walks his rounds in legs aimed close past the hero (`off` to one side, on `past` beyond him), turning
        // at each end; his lantern lights a cone ahead (e.cdx/e.cdy). The hero held in that light while he is on screen fills
        // his eye (e.eye); full, he stops, turns to the hero and blows his horn; done, the garrison climbs out round him and his
        // lantern is shuttered a while. dx/dy: from him to the hero
        internal static (double, double) sentryAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd, /*?*/ EnemyDefWatch W)
        {
          var h = s.hero;
          if (e.restT > 0) e.restT -= dt;
          if (e.state == "horn") {
            e.cdx = dx / d; e.cdy = dy / d;
            if ((e.stateT -= dt) > 0) return (0, 0);
            foreach (var wc in W.call) for (int i = 0; i < wc._1; i++) { var type = wc._0;
              var a = s.rng() * PI * 2; var m = spawnEnemy(s, type, e.x + Cos(a) * W.ring, e.y + Sin(a) * W.ring * 0.7);
              m.xp = W.xp; m.riseT = m.riseMax = W.rise; m.called = true;
            }
            s.horns = (Or(s.horns, 0)) + 1;
            s.events.Add("horn");
            e.state = "walk"; e.restT = W.rest; e.cdx = e.wx; e.cdy = e.wy;
            return (0, 0);
          }
          if (e.state == "leave") {   // his rounds done: off he goes, and he is gone once out of sight
            e.cdx = -dx / d; e.cdy = -dy / d;
            if (Abs(dx) > s.view.w * 0.7 || Abs(dy) > s.view.h * 0.7) e.dead = true;
            return (e.cdx * spd, e.cdy * spd);
          }
          if (!T(e.state)) { sentryLeg(s, e, dx, dy, d, W); e.legs = 0; e.state = "walk"; e.cdx = e.wx; e.cdy = e.wy; }   // just come
          double vx = 0; double vy = 0;
          if (e.state == "turn") {   // the lantern swings round to the new way
            double k = Min(1, dt * 4);
            e.cdx += (e.wx - e.cdx) * k; e.cdy += (e.wy - e.cdy) * k;
            var l = Or(Hypot(e.cdx, e.cdy), 1); e.cdx /= l; e.cdy /= l;
            if ((e.stateT -= dt) <= 0) e.state = "walk";
          } else {
            vx = e.wx * spd; vy = e.wy * spd; e.cdx = e.wx; e.cdy = e.wy;
            if ((e.legLeft -= spd * dt) <= 0) {   // end of the leg: stop and look round; the next way is chosen now
              if (++e.legs >= W.legs) { e.state = "leave"; return (0, 0); }
              e.state = "turn"; e.stateT = W.turn; sentryLeg(s, e, dx, dy, d, W);
            }
          }
          bool seen = !(e.restT > 0) && Abs(dx) < s.view.w / 2 && Abs(dy) < s.view.h / 2
            && d < W.len && (dx * e.cdx + dy * e.cdy) / d > Cos(W.cone);
          if (seen) {
            if (!(e.eye > 0)) s.events.Add("sentrylit");
            e.eye = (Or(e.eye, 0)) + dt;
            if (e.eye >= W.spot) { e.eye = 0; e.state = "horn"; e.stateT = W.horn; s.events.Add("hornup"); return (0, 0); }
          } else if (e.eye > 0) e.eye = Max(0, e.eye - dt * W.cool);
          return (vx, vy);
        }

        // the next leg of a sentry's rounds: from where he stands to `off` (at most) beside the hero, and `past` on beyond him
        internal static void sentryLeg(Game s, Foe e, double dx, double dy, double d, /*?*/ EnemyDefWatch W)
        {
          var ux = dx / d; var uy = dy / d; var o = (s.rng() * 2 - 1) * W.off;
          var tx = dx - uy * o; var ty = dy + ux * o; var tl = Or(Hypot(tx, ty), 1);
          e.wx = tx / tl; e.wy = ty / tl; e.legLeft = tl + W.past;
        }
        internal static (double, double) vultureAct(Game s, Foe e, double dt, double dx, double dy, double spd, /*?*/ EnemyDefDive V)
        {
          var h = s.hero;
          if (e.state == "sky") {
            if (double.IsNaN(e.orbA)) e.orbA = Atan2(-dy, -dx);
            if (s.carrion.Count > 0 && Or(e.dives, 0) >= CONFIG.carrion.hunt && carrionSeek(s, e)) return (0, 0);   // Падаль: after its first dives, carrion seen, down it goes
            e.orbA += spd / V.orbit * dt * (T(e.id % 2) ? 1 : -1);
            var ox = h.x + Cos(e.orbA) * V.orbit - e.x; var oy = h.y + Sin(e.orbA) * V.orbit * 0.8 - e.y; var od = Or(Hypot(ox, oy), 1);
            if ((e.diveCd -= dt) <= 0 && Abs(dx) < s.view.w / 2 - 10 && Abs(dy) < s.view.h / 2 - 10) {
              var go = h.moving ? CONFIG.hero.speed * s.stats.speed * V.lead : 0;
              var tx = h.x + h.dirX * go - e.x; var ty = h.y + h.dirY * go - e.y; var td = Or(Hypot(tx, ty), 1);
              e.state = "aim"; e.stateT = V.aim; e.cdx = tx / td; e.cdy = ty / td; e.diveLen = td + V.over;
              s.events.Add("vultureaim");
              return (0, 0);
            }
            double v = Min(spd * 1.6, od * 3);
            return (ox / od * v, oy / od * v);
          }
          if (e.state == "glide" || e.state == "feed") return carrionAct(s, e, dt, dx, dy, V);
          if (e.state == "aim") {
            if ((e.stateT -= dt) <= 0) { e.state = "dive"; e.under = false; e.stateT = e.diveT0 = e.diveLen / V.speed; s.events.Add("dive"); }
            return (0, 0);
          }
          if (e.state == "dive") {
            if ((e.stateT -= dt) <= 0) { e.state = "rise"; e.stateT = V.rise; }
            return (e.cdx * V.speed, e.cdy * V.speed);
          }
          if (e.state == "rise") {
            if ((e.stateT -= dt) <= 0) {
              e.state = (e.dives = (Or(e.dives, 0)) + 1) >= V.dives ? "leave" : "sky"; e.under = true; e.orbA = double.NaN;
              e.diveCd = V.every * (0.85 + s.rng() * 0.3);
            }
            return (e.cdx * spd * 0.6, e.cdy * spd * 0.6);
          }
          if (e.state == "leave") {   // sated: off it flies, and it is gone once out of sight
            var d = Or(Hypot(dx, dy), 1);
            e.cdx = -dx / d; e.cdy = -dy / d;
            if (Abs(dx) > s.view.w * 0.7 || Abs(dy) > s.view.h * 0.7) e.dead = true;
            return (e.cdx * spd * 1.6, e.cdy * spd * 1.6);
          }
          e.state = "sky"; e.under = true;   // knocked out of its way (a frozen one let go, say): back up
          return (0, 0);
        }

        // Падаль (maps with `carrion`): a felled troll, boar or scorpion is left on the sand (the oldest goes past `max`)
        internal static void leaveCarrion(Game s, Foe e)
        {
          var C = CONFIG.carrion; var n = ++s.carrionN;
          s.carrion.Add(new Carrion { x = e.x, y = e.y + e.r * 0.4, t = 0, n = n, eat = 0, sides = 0, seed = (n * 0.618034) % 1, big = e.elite || e.type == "troll" });
          if (s.carrion.Count > C.max) s.carrion.RemoveAt(0);
        }
        internal static void carrionSystem(Game s, double dt)
        {
          var C = CONFIG.carrion;
          foreach (var c in s.carrion) { c.t += dt; c.eat = 0; c.sides = 0; }
          s.carrion = s.carrion.FindAll(c => c.t < C.life);
          if (s.carrion.Count == 0) return;
          foreach (var e in s.enemies) if (!e.dead && T(e.carrionN) && (e.state == "glide" || e.state == "feed")) { var c = s.carrion.Find(q => q.n == e.carrionN); if (c != null) { c.eat++; c.sides = (int)c.sides | (e.carrionSide > 0 ? 1 : 2); } }   // the birds on each, and which sides they took
        }
        // a vulture up in the sky looks for a carcass near it with room for one more and time enough left to eat
        internal static bool carrionSeek(Game s, Foe e)
        {
          var C = CONFIG.carrion;
          Carrion best = null; double bd = C.see;
          foreach (var c in s.carrion) {
            if (c.eat >= C.per || c.t > C.life - C.eat - 1) continue;
            var d = Hypot(c.x - e.x, c.y - e.y);
            if (d < bd) { bd = d; best = c; }
          }
          if (best == null) return false;
          e.carrionSide = ((int)best.sides & 1) != 0 ? -1 : 1; best.sides = (int)best.sides | (e.carrionSide > 0 ? 1 : 2);   // one bird each side of it
          best.eat++; e.state = "glide"; e.carrionN = best.n; e.glideD = bd; s.carrionGlides++;
          if (Abs(e.x - s.hero.x) < s.view.w / 2 && Abs(e.y - s.hero.y) < s.view.h / 2 && s.t - s.carrionSndT > C.gap) { s.carrionSndT = s.t; s.events.Add("carrion"); }
          return true;
        }
        // gliding down to it (still high: no blade reaches it), then on the sand pecking, then off, sated
        internal static (double, double) carrionAct(Game s, Foe e, double dt, double dx, double dy, EnemyDefDive V)
        {
          var C = CONFIG.carrion; var c = s.carrion.Find(q => q.n == e.carrionN); var side = e.carrionSide;
          if (e.state == "glide") {
            if (c == null) { e.state = "sky"; e.carrionN = 0; e.orbA = double.NaN; return (0, 0); }   // gone before it got there
            var tx = c.x + side * 7 - e.x; var ty = c.y - e.y; var td = Hypot(tx, ty);
            e.glideD = td;
            if (td <= C.glide * dt + 1) {
              e.x = c.x + side * 7; e.y = c.y; e.state = "feed"; e.stateT = C.eat; e.under = false; e.cdx = -side; e.cdy = 0; e.glideD = 0;
              s.carrionFeeds++;
              addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = 6, t = 0, life = 0.4 });
              if (Abs(e.x - s.hero.x) < s.view.w / 2 && Abs(e.y - s.hero.y) < s.view.h / 2) s.events.Add("carrionland");
              return (0, 0);
            }
            e.cdx = tx / td; e.cdy = ty / td;
            return (e.cdx * C.glide, e.cdy * C.glide);
          }
          e.stateT -= dt;
          if (c == null || e.stateT <= 0) {   // eaten its fill (or nothing left): up and away
            var d = Or(Hypot(dx, dy), 1);
            e.state = "rise"; e.stateT = V.rise; e.dives = V.dives - 1; e.carrionN = 0; e.cdx = -dx / d; e.cdy = -dy / d;
            return (0, 0);
          }
          var tx2 = c.x + side * 7 - e.x; var ty2 = c.y - e.y; var td2 = Hypot(tx2, ty2);   // knocked off it: hops back
          e.cdx = -side; e.cdy = 0;
          return td2 > 1 ? (tx2 / td2 * Min(40, td2 * 6), ty2 / td2 * Min(40, td2 * 6)) : (0, 0);
        }

        // Лесной клещ: `nest` ticks hide in a clump of grass where the hero is heading, `ahead` off (anywhere round him when he
        // stands); no more than `nests` clutches lie in wait at once
        internal static void tickNest(Game s, string type)
        {
          var h = s.hero; var L = ENEMIES[type].latch;
          if (s.enemies.FindAll(e => !e.dead && e.state == "hide").Count >= L.nests * L.nest) return;   // the wood holds only so many
          var a = h.moving ? Atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * L.cone : s.rng() * PI * 2; var r = L.ahead * (0.8 + s.rng() * 0.5);
          var x = h.x + Cos(a) * r; var y = h.y + Sin(a) * r;
          for (int i = 0; i < L.nest; i++) {
            var e = spawnEnemy(s, type, x + (s.rng() - 0.5) * 16, y + (s.rng() - 0.5) * 10);
            e.under = true; e.state = "hide"; e.stateT = L.hide;
          }
          s.events.Add("ticknest");
        }
        internal static void shakeTicks(Game s, bool byDash)
        {
          var h = s.hero;
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.state != "latch") continue;
            if (T(byDash)) s.ticksShook = Or(s.ticksShook, 0) + 1;
            var L = ENEMIES[e.type].latch; var ol = Or(Hypot(e.ox, e.oy), 1);
            e.state = "shook"; e.stateT = L.stun;
            e.kbx = e.ox / ol * L.fling; e.kby = e.oy / ol * L.fling;
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y, r = 4, t = 0, life = 0.35 });
          }
          s.latchN = 0; s.latchSlow = 0;
          s.events.Add("shake");
        }

        // Корнехват: walks up; near, on screen and with no root ring in the last `gap` s, it stands and drives its roots in
        // (state 'root'); at the end of that a ring of root tips marks where the hero stands (hazard 'roots'). Returns its velocity.
        internal static (double, double) rootAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var N = ENEMIES[e.type].snare; var h = s.hero;
          if (double.IsNaN(e.rootCd)) e.rootCd = N.first;
          if (e.state == "root") {
            if ((e.stateT -= dt) > 0) return (0, 0);
            e.state = null; e.rootCd = N.every * (0.85 + s.rng() * 0.3);
            s.hazards.Add(new Hazard { kind = "roots", by = e.type, x = h.x, y = h.y + CONFIG.bog.foot, vx = 0, vy = 0, r = N.r, dmg = e.dmg * N.hit, t = 0, life = N.warn + 0.7, warn = N.warn, hold = N.hold, sprung = false, from = e.id, seed = s.rng() });   // `from`: a second `by` here once overwrote the type, so its wounds went down under the foe's id
            s.events.Add("rootwarn");
            return (0, 0);
          }
          var seen = Abs(dx) < s.view.w / 2 - 6 && Abs(dy) < s.view.h / 2 - 6;
          if ((e.rootCd -= dt) <= 0 && d < N.near && !(s.t - (Or(s.lastRoot, -99)) < N.gap) && seen) {
            e.state = "root"; e.stateT = N.windup; s.lastRoot = s.t;
            s.events.Add("rootup");
            return (0, 0);
          }
          return (dx / d * spd, dy / d * spd);
        }
        // Колючий ёж: walks up like a biter; curled (a blow set e.state 'curl', see damageEnemy) it stands still for `tell` s,
        // then fires `n` quills evenly all round, the first one at its own angle (e.phase: no rng)
        internal static (double, double) hedgehogAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var Q = ENEMIES[e.type].quills;
          if (e.quillCd > 0) e.quillCd -= dt;
          if (e.state != "curl") return (dx / d * spd, dy / d * spd);
          if ((e.stateT -= dt) > 0) return (0, 0);
          e.state = null;
          for (int i = 0; i < Q.n; i++) {
            var a = e.phase + i / Q.n * PI * 2; double c = Cos(a); double sn = Sin(a);
            s.hazards.Add(new Hazard { x = e.x + c * 5, y = e.y - 3 + sn * 5, vx = c * Q.speed, vy = sn * Q.speed, r = Q.r, dmg = e.shotDmg, t = 0, life = Q.life, dead = false, quill = true, by = e.type });
          }
          s.events.Add("quills");
          return (0, 0);
        }
        // a ring of root tips: after `warn` s the roots shoot up and hold a hero still standing in it (a dashing one slips by)
        internal static void rootsStep(Game s, Hazard z)
        {
          var h = s.hero;
          if (z.sprung || z.t < z.warn) return;
          z.sprung = true;
          var dx = h.x - z.x; var dy = h.y + CONFIG.bog.foot - z.y;
          if (dx * dx + dy * dy < (z.r + h.r * 0.5) * (z.r + h.r * 0.5) && !(h.dashT > 0)) {
            h.snareT = z.hold; h.pullT = 0;
            if (h.iframes <= 0) hurtHero(s, z.dmg, z.by);
            s.events.Add("snared");
          } else s.events.Add("rootmiss");
          addFx(s, new Fx { type = "puff", x = z.x, y = z.y, r = 8, t = 0, life = 0.45 });
        }

        // a Каменный страж's crack: its front runs out at `speed`; `warn` s behind it the roots burst and stand `up` s. The hero's
        // feet on the burst stretch (within `r` across it): hurt and held, once a crack. A dash slips through, as with the ring
        internal static void rootlineStep(Game s, Hazard z)
        {
          var h = s.hero;
          if (z.hitB || z.t < z.warn) return;
          double front = Min(z.len, (z.t - z.warn) * z.speed); double back = Max(0, (z.t - z.warn - z.up) * z.speed);
          if (front <= back) return;
          var px = h.x - z.x; var py = h.y + CONFIG.bog.foot - z.y; var along = px * z.dx + py * z.dy; double across = Abs(py * z.dx - px * z.dy);
          if (along < back - 2 || along > front + 2 || across >= z.r + h.r * 0.5 || h.dashT > 0) return;
          z.hitB = true;
          h.snareT = Max(Or(h.snareT, 0), z.hold); h.pullT = 0;
          if (h.iframes <= 0) hurtHero(s, z.dmg, z.by, z.x, z.y);
          addFx(s, new Fx { type = "puff", x = h.x, y = h.y + 6, r = 7, t = 0, life = 0.45 });
          s.events.Add("snared");
        }

        // Огненная саламандра: near the hero it swings round him in an arc (a point running ahead along a flattened ring is
        // what it chases), dropping a small flame every `every` s behind it; then it runs in to bite. Returns its velocity
        internal static (double, double) salamanderAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var Tr = ENEMIES[e.type].trail; var h = s.hero;
          if (e.state != "arc") {
            if (e.actCd <= 0 && d < Tr.near) {
              e.state = "arc"; e.stateT = Tr.lap; e.orbA = Atan2(-dy, -dx); e.orbDir = T(e.id % 2) ? 1 : -1; e.flameT = 0;
              s.events.Add("salamander");
            }
            return (dx / d * spd, dy / d * spd);
          }
          var v = spd * Tr.fast;
          e.orbA += v / Tr.orbit * dt * e.orbDir;
          var ox = h.x + Cos(e.orbA) * Tr.orbit - e.x; var oy = h.y + Sin(e.orbA) * Tr.orbit * 0.8 - e.y; var od = Or(Hypot(ox, oy), 1);
          if ((e.flameT -= dt) <= 0) {
            e.flameT += Tr.every;
            s.hazards.Add(new Hazard { kind = "ember", trail = true, x = e.x, y = e.y + 2, vx = 0, vy = 0, r = Tr.r, dmg = Tr.dmg, t = 0, life = Tr.life, seed = (e.id * 0.618 + s.t * 0.37) % 1, by = e.type });
          }
          if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = Tr.rest; }
          return (ox / od * Min(v, od * 4), oy / od * Min(v, od * 4));
        }

        // Пепельный червь: under the ash it creeps toward the hero; near, it marks where the hero stands (the mound slides
        // there), bursts out after `warn` s, stays up to be beaten, sinks and burrows again. Returns its velocity.
        internal static (double, double) wormAct(Game s, Foe e, double dt, double dx, double dy, double d, double spd)
        {
          var B = ENEMIES[e.type].burrow; var h = s.hero;
          e.stateT -= dt;
          if (e.state == "under") {
            if (e.stateT <= 0 && d < B.near) {
              e.state = "warn"; e.stateT = B.warn; e.wx = h.x; e.wy = h.y;
              s.events.Add("wormwarn");
            }
            return (dx / d * spd * B.dig, dy / d * spd * B.dig);
          }
          if (e.state == "warn") {   // the mound slides under the mark
            var mx = e.wx - e.x; var my = e.wy - e.y; double md = Hypot(mx, my);
            if (e.stateT > 0) return md > 1 ? (mx / md * Min(spd * 3, md / Max(0.05, e.stateT)), my / md * Min(spd * 3, md / Max(0.05, e.stateT))) : (0, 0);
            e.x = e.wx; e.y = e.wy; e.under = false; e.state = "up"; e.stateT = B.up;
            if (h.iframes <= 0 && Hypot(h.x - e.x, h.y - e.y) < B.r + h.r) hurtHero(s, e.dmg * B.hit, e.type);
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = B.r + 6, c = "#ff7a24", t = 0, life = 0.5 });
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y + 3, r = 10, t = 0, life = 0.6 });
            for (int i = 0; i < 12; i++) {
              var a = (double)i / 12 * PI * 2; var v = 40 + (i % 3) * 18;
              addFx(s, new Fx { type = "spark", x = e.x, y = e.y, vx = Cos(a) * v, vy = Sin(a) * v * 0.6 - 40, c = T(i % 2) ? "#ffa030" : "#ffe890", t = 0, life = 0.6 });
            }
            s.events.Add("erupt");
            return (0, 0);
          }
          if (e.state == "up") {
            if (e.stateT <= 0) { e.state = "dive"; e.stateT = B.dive; s.events.Add("wormdive"); }
            return (0, 0);
          }
          // dive: sinking back into the ash
          if (e.stateT <= 0) {
            e.state = "under"; e.under = true; e.stateT = B.under[0] + (e.id % 5) / 4 * (B.under[1] - B.under[0]);
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y + 3, r = 7, t = 0, life = 0.5 });
          }
          return (0, 0);
        }

        // Снежный йети: walks up; in range he stops, locks the lane toward the hero and heaves a snowball overhead (the lane
        // shows), then sets it rolling. The ball grows as it rolls, knocks the hero down and flattens every foe in its way.
    }
}
