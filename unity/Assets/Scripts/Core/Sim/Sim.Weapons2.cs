// core.js lines 4943–5205: weapons: weaponSystem, the shots of every weapon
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
        internal static void weaponSystem(Game s, double dt0)
        {
          var h = s.hero; var st = s.stats;
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w];
            double dt = w.eagerT > 0 ? dt0 * CONFIG.belt.rate : dt0;   // «Дырявый пояс»: rested on the ground, it works faster
            var ws = w.st; var n0 = s.projectiles.Count;
            s.dmgSrc = w.id;
            switch (Or(WEAPONS[w.id].kind, w.id)) {
              case "bolt": {
                w.cd -= dt;
                if (w.cd > 0) break;
                var targets = nearestEnemies(s, ws.count);
                if (!T(targets.Count)) { w.cd = 0.1; break; }
                w.cd = ws.cd * st.cd;
                for (int i = 0; i < ws.count; i++) {
                  var t = targets[i % targets.Count];
                  double a = Atan2(t.y - h.y, t.x - h.x);
                  if (i >= targets.Count) a += (s.rng() - 0.5) * 0.5;
                  s.projectiles.Add(new Shot { kind = "bolt", x = h.x, y = h.y - 2, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, dmg = ws.dmg, pierce = ws.pierce, r = (T(ws.homing) ? 4 : 3) * st.area, life = T(ws.homing) ? 2.2 : 1.6, hit = new HashSet<double>(), kb = 40, homing = Or(ws.homing, 0), star = !!T(ws.homing), seek = 0 });
                }
                s.events.Add("shoot");
                break;
              }
              case "axe": {
                w.cd -= dt;
                if (w.cd > 0) break;
                w.cd = ws.cd * st.cd;
                for (int i = 0; i < ws.count; i++) {
                  var side = (i % 2 == 0 ? h.facing : -h.facing);
                  s.projectiles.Add(new Shot { kind = "axe", x = h.x, y = h.y - 4, vx = side * (25 + i * 14 + s.rng() * 20), vy = -175 - s.rng() * 35, g = 330, dmg = ws.dmg, pierce = 99, r = 5 * st.area, life = 2.4, rot = 0, spin = side * 12, hit = new HashSet<double>(), kb = 30 });
                }
                s.events.Add("throw");
                break;
              }
              case "lightning": {
                w.cd -= dt;
                if (w.cd > 0) break;
                var vis = s.enemies.FindAll(e => !e.dead && !e.under && !e.sleep && Abs(e.x - h.x) < s.view.w / 2 && Abs(e.y - h.y) < s.view.h / 2);
                if (!T(vis.Count)) { w.cd = 0.2; break; }
                w.cd = ws.cd * st.cd;
                for (int i = 0; i < ws.count && T(vis.Count); i++) {
                  var t = TakeAt(vis, Floor(s.rng() * vis.Count));
                  var tx = t.x; var ty = t.y;
                  addFx(s, new Fx { type = "zap", x = tx, y = ty, t = 0, life = 0.22, seed = Floor(s.rng() * 1e6) });
                  var struck = new HashSet<double>();
                  forEnemiesNear(s, tx, ty, ws.splash * st.area, e => { struck.Add(e.id); damageEnemy(s, e, ws.dmg, 0, 0, 0); });
                  // evolved: the bolt jumps on to nearby enemies; Заклинатель бурь's bolts jump `zapChain` more times, and harder
                  var fx = tx; var fy = ty;
                  var jumps = (Or(ws.chain, 0)) + (Or(st.zapChain, 0)); var arc = Min(1, 0.7 + (Or(st.zapArc, 0)));
                  for (int c = 0; c < jumps; c++) {
                    Foe best = null; double bd = 45;
                    forEnemiesNear(s, fx, fy, 45, e => {
                      if (e.prop || struck.Contains(e.id)) return;
                      double d = Hypot(e.x - fx, e.y - fy);
                      if (d < bd) { bd = d; best = e; }
                    });
                    if (!T(best)) break;
                    struck.Add(best.id);
                    addFx(s, new Fx { type = "zap", x = best.x, y = best.y, fromX = fx, fromY = fy, t = 0, life = 0.22, seed = Floor(s.rng() * 1e6) });
                    fx = best.x; fy = best.y;
                    damageEnemy(s, best, ws.dmg * arc, 0, 0, 0);
                  }
                }
                s.events.Add("zap");
                break;
              }
              case "orbit": {
                // Взмах: every so often the blades fling out to a wide ring and come back, cutting all the way
                var P = ORBIT.swing;
                var often = 1 + (Or(st.bladeSwing, 0));   // Танцовщица клинков: the swing comes round twice as often
                if (double.IsNaN(w.swingT)) w.swingT = P.first / often;
                double ext = 0;
                if (!double.IsNaN(w.swing)) {
                  w.swing += dt;
                  var t = w.swing;
                  ext = t < P.@out ? Sin(t / P.@out * PI / 2) : Max(0, Cos((t - P.@out) / P.back * PI / 2));
                  if (t >= P.@out + P.back) { w.swing = double.NaN; w.swingT = Max(0.1, (P.every * st.cd + P.@out + P.back) / often - P.@out - P.back); ext = 0; }
                } else if ((w.swingT -= dt) <= 0) { w.swing = 0; s.events.Add("bladeswing"); }
                w.ext = ext;
                var R0 = ws.radius * st.area; var R1 = R0 * (1 + Or(ws.reach, P.reach) * ext);
                w.blades.RemoveRange(0, w.blades.Count - 0);
                for (int i = 0; i < ws.count; i++) {   // every other blade flies out; the rest keep guarding the hero
                  var a = s.t * ws.spin + (i / ws.count) * PI * 2; var R = T(i % 2) ? R1 : R0;
                  var bx = h.x + Cos(a) * R; var by = h.y + Sin(a) * R;
                  w.blades.Add(new WeaponBlade { x = bx, y = by, a = a, r = R });
                  forEnemiesNear(s, bx, by, (T(ws.slow) ? 8 : 6) * st.area, e => {
                    if (e.orbitCd > 0) return;
                    e.orbitCd = ws.hitCd;
                    if (T(ws.slow)) { e.slowT = ws.slow; e.slowBy = "ice"; }
                    var d = Or(Hypot(e.x - h.x, e.y - h.y), 1);
                    damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, 90);
                  });
                }
                break;
              }
              case "familiar": familiarAct(s, w, ws, dt); break;
              case "bees": beesAct(s, w, ws, dt); break;
              case "spores": sporesAct(s, w, ws, dt); break;
              case "souls": soulsAct(s, w, ws, dt); break;
              case "thread": threadAct(s, w, ws, dt); break;
              case "raven": ravenAct(s, w, ws, dt); break;
              case "prism": prismAct(s, w, ws, dt); break;
              case "idol": idolPlant(s, w, ws, dt); break;
              case "trail": trailAct(s, w, ws); break;
              case "aura": {
                w.radius = ws.radius * st.area;
                if (ws.flares > 0 && (w.flareT = (Nz(w.flareT, FLARE.first)) - dt) <= 0) flareLash(s, w, ws);
                w.tick -= dt;
                if (w.tick > 0) break;
                w.tick = Max(0.15, ws.tick);
                double burned = 0;
                s.softHit = true;
                forEnemiesNear(s, h.x, h.y, w.radius, e => {
                  var d = Or(Hypot(e.x - h.x, e.y - h.y), 1);
                  damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, 25);
                  if (e.prop) return;
                  burned++;
                  if (T(ws.burn) && !e.dead) { e.burnT = ws.burn; e.burnDmg = ws.dmg * BURN.k; e.burnSrc = w.id; }   // set alight
                });
                s.softHit = false;
                if (T(ws.heal) && T(burned)) h.hp = Min(h.maxHp, h.hp + ws.heal);
                break;
              }
              case "spear": {
                w.cd -= dt;
                if (w.cd > 0) break;
                w.cd = ws.cd * st.cd;
                double @base = Atan2(h.dirY, h.dirX); var spread = ws.count > 3 ? 0.22 : 0.16;
                for (int i = 0; i < ws.count; i++) {
                  var a = @base + (i - (ws.count - 1) / 2) * spread;
                  s.projectiles.Add(new Shot { kind = "spear", x = h.x, y = h.y - 3, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, dmg = ws.dmg, pierce = 99, r = 4 * ws.size * st.area, life = 1.1, hit = new HashSet<double>(), kb = 30, slow = ws.slow, size = ws.size });
                }
                s.events.Add("shoot");
                break;
              }
              case "thorns": {
                w.cd -= dt;
                if (w.cd > 0) break;
                var near = s.enemies.FindAll(e => !e.dead && !e.under && !e.sleep && Abs(e.x - h.x) < s.view.w * 0.45 && Abs(e.y - h.y) < s.view.h * 0.4);
                if (!T(near.Count)) { w.cd = 0.2; break; }
                w.cd = ws.cd * st.cd;
                // the first thicket grows under the closest foe, the rest among the next few
                double d2(Foe e) => (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y);
                StableSort(near, (a, b) => Cmp(d2(a) - d2(b)));
                for (int i = 0; i < ws.count && T(near.Count); i++) {
                  var t = TakeAt(near, i == 0 ? 0 : Floor(s.rng() * Min(near.Count, 10)));
                  s.projectiles.Add(new Shot { kind = "thorn", x = t.x, y = t.y, vx = 0, vy = 0, dmg = ws.dmg, pierce = 1e9, r = ws.radius * st.area, life = ws.life * st.dur, maxLife = ws.life * st.dur, hitT = new Dictionary<double, /*?*/ double>(), kb = 0, root = 0.35, leech = Or(ws.leech, 0), seed = s.rng() });   // Янтарная слеза: longer
                }
                s.events.Add("thorns");
                break;
              }
              case "sickle": {
                w.cd -= dt;
                if (w.cd > 0) break;
                w.cd = ws.cd * st.cd;
                // thrown at the nearest foe (or ahead), fanned out when there are several
                var t = First(nearestEnemies(s, 1));
                var @base = T(t) ? Atan2(t.y - h.y, t.x - h.x) : Atan2(h.dirY, h.dirX); var R = ws.range * st.area;
                for (int i = 0; i < ws.count; i++) {
                  var a = @base + (i - (ws.count - 1) / 2) * 0.55;
                  s.projectiles.Add(new Shot { kind = "sickle", x = h.x, y = h.y - 3, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, acc = ws.speed * ws.speed / (2 * R), vmax = ws.speed * 1.4, back = false, dmg = ws.dmg, pierce = 1e9, r = 5 * ws.size * st.area, life = 4, rot = 0, spin = 15, hitT = new Dictionary<double, /*?*/ double>(), kb = 35, big = ws.size > 1.2, vacuum = Or(ws.vacuum, 0) });
                }
                s.events.Add("sickle");
                break;
              }
              case "disc": {   // Зеркальный диск: flung at the nearest foe (or ahead), fanned out when there are several
                w.cd -= dt;
                if (w.cd > 0) break;
                var t = First(nearestEnemies(s, 1));
                if (!T(t)) { w.cd = 0.1; break; }
                w.cd = ws.cd * st.cd;
                double @base = Atan2(t.y - h.y, t.x - h.x); var life = (ws.life + st.discLife) * st.dur;   // Скоморох's fly longer
                for (int i = 0; i < ws.count; i++) {
                  var a = @base + (i - (ws.count - 1) / 2) * DISC.fan;
                  s.projectiles.Add(new Shot { kind = "disc", x = h.x, y = h.y - 3, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, sp0 = ws.speed, dmg = ws.dmg, dmg0 = ws.dmg, edge = st.discEdge, pierce = 1e9, r = DISC.r * ws.size * st.area, life = life, maxLife = life, rot = 0, spin = 14 * (T(i % 2) ? -1 : 1), hitT = new Dictionary<double, /*?*/ double>(), kb = 30, glances = 0, flash = 0, mirror = Or(ws.mirror, 0), pearl = !!T(ws.mirror), big = ws.size > 1.2 });
                  s.discThrows++;
                }
                s.events.Add("disc");
                break;
              }
              case "hammer": {   // Боевой молот: raised for HAMMER.windup s, then brought down in front (and behind with count 2)
                w.cd -= dt;
                if (w.hswing != null) {
                  w.hswing.t += dt;
                  if (!w.hswing.hit && w.hswing.t >= HAMMER.windup) { w.hswing.hit = true; hammerStrike(s, w, ws); }
                  if (w.hswing.t >= HAMMER.windup + HAMMER.hold) w.hswing = null;
                  break;
                }
                if (w.cd > 0) break;
                var t = First(nearestEnemies(s, 1));
                if (!T(t) || Hypot(t.x - h.x, t.y - h.y) > (ws.reach + ws.radius * HAMMER.shock.r) * st.area) { w.cd = 0.1; break; }   // within the wave's reach
                w.cd = ws.cd * st.cd;
                w.hswing = new HammerSwing { t = 0, a = Atan2(t.y - h.y, t.x - h.x), hit = false };
                s.events.Add("hammerup");
                break;
              }
              case "rune": {   // Руна-ловушка: traced at the hero's feet, never on top of another one
                w.cd -= dt;
                if (w.cd > 0) break;
                var mine = s.projectiles.FindAll(p => p.kind == "rune" && p.src == w.id && p.life > 0);
                if (mine.Exists(p => Abs(p.x - h.x) < RUNE.gap && Abs(p.y - RUNE.dy - h.y) < RUNE.gap * 0.7)) { w.cd = 0.1; break; }   // standing still: one is enough
                w.cd = ws.cd * st.cd;
                if (mine.Count >= ws.count) {   // the oldest one fades so the new one can be drawn
                  var old = mine[0]; for (int k = 1; k < mine.Count; k++) if (!(old.born <= mine[k].born)) old = mine[k];   // mine.reduce(…)
                  old.life = 0; addFx(s, new Fx { type = "runefade", x = old.x, y = old.y, gold = old.gold, t = 0, life = 0.35 });
                }
                s.projectiles.Add(new Shot { kind = "rune", x = h.x, y = h.y + RUNE.dy, vx = 0, vy = 0, dmg = ws.dmg * (1 + (Or(st.runeMight, 0))), pierce = 1e9,   // Рунописец: his runes hit harder
                  r = 0, R = ws.radius * st.area, life = ws.life * st.dur, maxLife = ws.life * st.dur, arm = ws.arm, armMax = ws.arm, charges = ws.charges, rearm = Or(ws.rearm, 0), slow = Or(ws.slow, 0), gold = !!WEAPONS[w.id].evolved, born = s.t, flash = 0, seed = s.rng() });
                s.events.Add("rune");
                break;
              }
              case "sling": {   // Праща: a stone at each of the nearest foes (stoneStep hops it on from one to the next; Пастушка's hop twice more)
                w.cd -= dt;
                if (w.cd > 0) break;
                var targets = nearestEnemies(s, ws.count);
                if (!T(targets.Count)) { w.cd = 0.1; break; }
                w.cd = ws.cd * st.cd;
                for (int i = 0; i < ws.count; i++) {
                  var t = targets[i % targets.Count]; double a = Atan2(t.y - h.y, t.x - h.x);
                  s.projectiles.Add(new Shot { kind = "stone", x = h.x, y = h.y - 3, vx = Cos(a) * ws.speed, vy = Sin(a) * ws.speed, speed = ws.speed, target = t, dmg = ws.dmg, r = 2.5, life = 2, bounces = ws.bounces + st.slingHops, hop = ws.hop * st.area, ramp = Or(ws.ramp, 0), hit = new HashSet<double>(), pierce = 1e9, kb = 30, lucky = !!WEAPONS[w.id].evolved, rot = 0 });
                }
                s.events.Add("sling");
                break;
              }
              case "gust": gustAct(s, w, ws, dt); break;
              case "well": wellAct(s, w, ws, dt); break;
              case "flail": flailAct(s, w, ws, dt); break;
              case "kite": kiteAct(s, w, ws, dt); break;
              case "stakes": stakesAct(s, w, ws, dt); break;
              case "bubble": bubbleAct(s, w, ws, dt); break;
              case "lasso": lassoAct(s, w, ws, dt); break;
              case "crown": crownAct(s, w, ws, dt); break;
              case "pipe": pipeAct(s, w, ws, dt); break;
              case "tumble": tumbleAct(s, w, ws, dt); break;
              case "auger": augerAct(s, w, ws, dt); break;
              case "doll": dollAct(s, w, ws, dt); break;
              case "broom": broomAct(s, w, ws, dt); break;
              case "hare": hareAct(s, w, ws, dt); break;
              case "needle": needleAct(s, w, ws, dt); break;
              case "gusli": gusliAct(s, w, ws, dt); break;
              case "poloz": polozAct(s, w, ws, dt); break;
              case "kubar": kubarAct(s, w, ws, dt); break;
              case "uhvat": uhvAct(s, w, ws, dt); break;
              case "skalka": sklAct(s, w, ws, dt); break;
              case "resheto": rshAct(s, w, ws, dt); break;
              case "oxo": oxoAct(s, w, ws, dt); break;
              case "pan": panAct(s, w, ws, dt); break;
              case "paper": papAct(s, w, ws, dt); break;
              case "bow": bowAct(s, w, ws, dt); break;
              case "gorodki": gorodkiAct(s, w, ws, dt); break;
              case "domino": dominoAct(s, w, ws, dt); break;
              case "luchina": luchinaAct(s, w, ws, dt); break;
              case "vine": vineAct(s, w, ws, dt); break;
              case "axewhirl": {
                w.cd -= dt;
                if (w.cd > 0) break;
                w.cd = ws.cd * st.cd;
                for (int i = 0; i < ws.count; i++) {
                  s.projectiles.Add(new Shot { kind = "whirl", x = h.x, y = h.y, vx = 0, vy = 0, a0 = i / ws.count * PI * 2, age = 0, range = ws.range * st.area, life = ws.life * st.dur, maxLife = ws.life * st.dur, dmg = ws.dmg, pierce = 1e9, r = 7 * st.area, rot = 0, spin = 16, hitT = new Dictionary<double, /*?*/ double>(), kb = 60 });
                }
                s.events.Add("throw");
                break;
              }
            }
            // shots remember which weapon fired them
            for (int i = n0; i < s.projectiles.Count; i++) if (!T(s.projectiles[i].src)) s.projectiles[i].src = w.id;
          }
        }

        // Кристальная призма: the crystal hangs `lift` above the hero and loops round his head `r` wide; a beam fades out over
        // `fade` s after its sweep; `kb`: how hard it pushes. Arcs narrower than `min` are widened so a lone foe is still swept.
        // `fork` (Огранщица): `at` of the way out the beam splits, and two more rays run on to its full reach, `a` off either side
        // (half way, so the split is on screen: a phone shows only about 77 to either side of the hero and 130 up and down)
    }
}
