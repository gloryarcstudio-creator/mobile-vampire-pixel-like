// core.js lines 3935–4410: the hero hurt, blows on the foes, the vial spark, kills, the win and the endless night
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
        internal static bool hurtHero(Game s, double dmg, string by, double fx = double.NaN, double fy = double.NaN)
        {
          if (s.shaft != null && s.shaft.ride != null) return false;   // Старая штольня: underground, out of reach of every blow
          if (s.chmIn != null) return false;   // «Пропасть за спиной»: down there, or in the leap
          if (slmSafe(s)) return false;   // Летал во сне: asleep, he is as safe as at home
          if (uzdOn(s) && T(ENEMIES[by])) { uzdHurt(s); return false; }   // Уздечка: the mount takes it
          if (inMortar(s) || s.swap != null) return false;   // Летучая ступа: and so high up; Элита-подменыш: and as they fly past each other
          if (rubOn(s) && T(ENEMIES[by])) { rubBlow(s, fx, fy); return false; }   // Рубаха наизнанку: a cuff does him good
          if (s.lsh != null && T(ENEMIES[by])) dmg *= 1 - CONFIG.hero.leshy.bark * s.lsh.h;   // Леший: his bark
          if (s.moonUp && T(ENEMIES[by])) dmg *= CONFIG.moon.dmg;   // «Кровавая луна»: under it the foes bite harder
          if (s.clewOn > 0 && T(ENEMIES[by])) { clewMiss(s, fx, fy); return false; }   // Клубок-путеводник: on the thread nothing touches him
          if (s.mitPads > 0 && s.mitWarm > 0 && T(ENEMIES[by])) { mitWard(s, fx, fy); return false; }   // Рукавичка: the warm mitten wards it off
          if (s.stats.evade > 0 && T(ENEMIES[by]) && s.rng() < s.stats.evade) { foxDodge(s, fx); return false; }   // Лисий хвост
          var h = s.hero; double d = Max(1, dmg - s.stats.armor);
          if (emlUp(s)) { double x = d * CONFIG.props.emelya.soft; d -= x; s.emlEased += x; }   // Емелина печь: high up on the stove
          if (jstOn(s)) { double x = d * (1 - CONFIG.joust.soft); d -= x; s.jstEased += x; }   // Призрачный турнир: high up in the saddle
          if (kchOn(s)) { double x = d * (1 - CONFIG.swing.soft); d -= x; s.kchEased += x; }   // Качели: high up, and off again
          if (s.t < s.krsTmp) { double x = d * (1 - CONFIG.carousel.soft); d -= x; s.krsEased += x; }   // Карусель на льду: behind the pole
          if (s.t < s.anvTmp) { double x = d * CONFIG.anvil.soft; d -= x; s.anvEased += x; }   // Небесная кузня: tempered in its sparks
          if (s.mntT > 0 && T(ENEMIES[by])) { double x = d * CONFIG.elite.traits["mantle"].soft; d -= x; s.mntSaved += x; }   // Элита в мантии: velvet and ermine soften the blow
          if (s.wardN > 0 && s.wardT > 0) {   // Рябиновый оберег: a berry pops and the blow goes aside
            var (bx, by2, _) = wardPos(s, --s.wardN);
            h.iframes = Max(h.iframes, CONFIG.props.ward.iframes); s.wardBlocks++;
            addFx(s, new Fx { type = "wardpop", x = bx, y = by2, t = 0, life = 0.45 });
            if (!T(s.wardN)) s.wardT = 0;
            s.events.Add(T(s.wardN) ? "wardblock" : "wardgone");
            return false;
          }
          if (s.shirt > 0 && T(ENEMIES[by])) {   // Полудница's linen shirt takes it on itself while it lasts
            double x = Min(d, s.shirt); s.shirt -= x; s.shirtTook += x; d -= x;
            addFx(s, new Fx { type = "shirthit", x = h.x, y = h.y, n = s.shirt > 0 ? 0 : 1, t = 0, life = 0.5 });
            s.events.Add(s.shirt > 0 ? "shirthit" : "shirttear");
            if (d <= 0) { h.iframes = Max(h.iframes, CONFIG.hero.iframes); return false; }
          }
          if (s.dreamN > 0 && T(ENEMIES[by])) { dreamTrue(s, d, by, fx, fy); return false; }   // Сон-трава: that was only a dream
          if (s.stats.hat > 0 && T(ENEMIES[by]) && !(s.hatT > 0) && !(s.hatCd > 0) && !T(h.fly)) { hatOn(s); return false; }   // Шапка-невидимка: there is nobody there
          if (s.stats.pyatak > 0 && T(ENEMIES[by]) && s.pyt == null && !(s.pytT > 0) && !T(h.fly)) { pytPay(s, d, by, fx, fy); return false; }   // Неразменный пятак: bought off
          if (s.burrs.Count > 0) { double x = d * CONFIG.elite.traits["burr"].frail * s.burrs.Count; d += x; s.burrExtra += x; }   // Репейная элита: every burr on him makes it heavier
          if (!double.IsNaN(fx)) s.hurtFrom = new HurtFrom { x = fx, y = fy, t = s.t };
          h.iframes = CONFIG.hero.iframes + (Or(s.stats.grace, 0)); h.hurt = 0.2;   // Медный колокольчик holds it longer
          if (s.stats.beads > 0 && !s.beadOff) { double x = d * CONFIG.hero.beads.soft; d -= x; s.beadEased += x; }   // Стеклянные бусы: the string takes a part of the blow
          if (hasOmen(s, "debt")) debtOpen(s, d, by); else takeWound(s, d, by);
          if (double.IsNaN(s.firstHurt)) s.firstHurt = s.t;
          if (s.t - s.swapAt < 1.5) s.swapHurts++;   // Элита-подменыш: thrown into the crowd
          if (hasOmen(s, "poise")) poiseBreak(s);
          if (T(s.streak)) streakEnd(s, true);   // Серия: a wound cuts it short
          s.events.Add("hurt");
          if (s.stats.grace > 0) s.events.Add("chime");
          if (s.stats.revenge > 0) revengeBurst(s);
          if (s.stats.beads > 0 && !s.beadOff) beadSnap(s);   // Стеклянные бусы
          for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (T(w.st.alarm) && T(w.motes)) {   // Гнев улья: the whole hive flies at them
            double n = 0;
            for (var (l_m, i_m) = (w.motes, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; if (m.st == "ring") { m.cd = 0; n++; } }
            if (T(n)) s.events.Add("hiveup");
          } }
          return true;
        }
        // the wound comes off his health (`by` as in hurtHero)
        static void takeWound(Game s, double d, string by)
        {
            if (T(by)) { s.hurtBy[by] = Or(s.hurtBy[by], 0) + d; s.lastHurt = by; }
            s.hero.hp -= d;
            if (chMod(s, "scars", 0, MaxOf) > 0) scarWound(s, d);   // «Шрамы»
            if (s.stats.plantain > 0) leafWound(s, d);   // Подорожник: part of the wound waits to mend
        }
        // Отсрочка (CONFIG.omen.debt): the wound is written down, due in `t` s; one still owed is called in first
        static void debtOpen(Game s, double d, string by)
        {
            if (s.debt != null) debtPay(s, true);
            s.debt = new Debt { d = d, left = d, t0 = s.t, by = T(by) ? by : null, n = 0 };
            s.debtN++; s.debtSum += d;
            s.events.Add("debt");
        }
        // a foe felled strikes off a part of it, until `share` of the blow is gone
        static void debtKill(Game s)
        {
            var B = CONFIG.omen.debt; var b = s.debt; double floor = b.d * (1 - B.share);
            if (b.left <= floor) return;
            double x = Min(b.d * B.per, b.left - floor);
            b.left -= x; b.n++; s.debtCut += x;
            addFx(s, new Fx { type = "debtcut", x = s.hero.x, y = s.hero.y, n = b.n, t = 0, life = 0.4 });
            if (b.left - floor < 1e-6) { b.left = floor; s.debtHalves++; s.events.Add("debthalf"); addFx(s, new Fx { type = "debthalf", x = s.hero.x, y = s.hero.y, t = 0, life = 0.6 }); }
        }
        // it falls due (or a new wound calls it in): what is left of it comes off his health
        internal static void debtPay(Game s, bool called)
        {
            var b = s.debt; var h = s.hero;
            s.debt = null; s.debtPaid += b.left; if (called) s.debtCalled++;
            takeWound(s, b.left, b.by);
            h.hurt = Max(h.hurt, 0.12);
            addFx(s, new Fx { type = "debtpay", x = h.x, y = h.y, n = Max(1, Round(b.left)), t = 0, life = 0.7 });
            if (!called) s.events.Add("debtpay");
        }
        // Подорожник: share + sharePer × (level − 1) of a wound goes into the pool, which never holds more than `cap` of the
        // hero's health or more than he is missing; the wound stops any mending and starts the wait again
        // «Шрамы»: `share` × the wound comes off the greatest health as well, the scars together never more than `cap` of it;
        // the next level heals them all (gainXp)
        static void scarWound(Game s, double d)
        {
            var C = CONFIG.scars; var h = s.hero; double x = Min(d * C.share, s.stats.maxHp * C.cap - s.scar);
            if (!(x > 0) || h.hp <= 0) return;
            s.scar += x; s.scarSum += x; s.scarPeak = Max(s.scarPeak, s.scar);
            h.maxHp = s.stats.maxHp - s.scar; h.hp = Min(h.hp, h.maxHp);
            s.events.Add("scar");
        }
        internal static void scarHeal(Game s)
        {
            var h = s.hero;
            addFx(s, new Fx { type = "scarheal", x = h.x, y = h.y, v = s.scar / s.stats.maxHp, t = 0, life = 0.9 });
            s.scar = 0; s.scarHeals++; h.maxHp = s.stats.maxHp;
            s.events.Add("scarheal");
        }
        static void leafWound(Game s, double d)
        {
          var h = s.hero; var C = CONFIG.hero.plantain;
          if (h.hp <= 0) return;
          var add = Min(d * (C.share + C.sharePer * (s.stats.plantain - 1)), Min(C.cap * h.maxHp - s.leafPool, h.maxHp - h.hp - s.leafPool));
          if (add > 0) { s.leafPool += add; s.leafIn += add; }
          s.leafCalm = 0; s.leafOn = false;
        }
        // unhurt for `wait` s, the pool mends back at `rate` a second; whatever else healed him has filled the gap first
        internal static void leafMend(Game s, double dt)
        {
          var h = s.hero; var C = CONFIG.hero.plantain;
          s.leafPool = Min(s.leafPool, Max(0, h.maxHp - h.hp));
          if (s.leafPool <= 0 || h.hp <= 0) { s.leafPool = 0; s.leafOn = false; return; }
          if ((s.leafCalm += dt) < C.wait) return;
          if (!s.leafOn) { s.leafOn = true; s.leafMends++; addFx(s, new Fx { type = "leafmend", x = h.x, y = h.y, t = 0, life = 0.7, seed = s.leafMends * 0.37 % 1 }); s.events.Add("leafmend"); }
          var q = Min(s.leafPool, C.rate * dt);
          h.hp += q; s.leafPool -= q; s.leafMended += q;
          if (s.leafPool <= 1e-9) { s.leafPool = 0; s.leafOn = false; }
        }
        // Лисий хвост: the blow misses: the hero whisks aside (away from where it came from, or back from where he faces), is out
        // of reach a moment and runs faster a moment
        internal static void foxDodge(Game s, double fx)
        {
          var h = s.hero; var F = CONFIG.hero.fox; var side = !double.IsNaN(fx) && fx != h.x ? Sign(h.x - fx) : -h.facing;
          h.iframes = Max(h.iframes, F.iframes); s.foxT = F.t; s.foxAt = s.t; s.foxSide = side; s.foxDodges++;
          addFx(s, new Fx { type = "foxdodge", x = h.x, y = h.y, side = side, flip = h.facing < 0, t = 0, life = 0.45 });
          s.events.Add("foxdodge");
        }
        // Ледяная ворожея: a hex of frost has touched the hero: his hands are numb, every weapon runs slow for a while
        // (a second hex starts the time again)
        internal static void numbHero(Game s, /*?*/ EnemyDefNumb N)
        {
          var h = s.hero;
          s.numbT = Max(s.numbT, N.t); s.numbRate = N.rate; s.numbs++;
          addFx(s, new Fx { type = "numb", x = h.x, y = h.y, t = 0, life = 0.6 });
          s.events.Add("numbed");
        }
        // Медальон возмездия: the wound strikes back, a ring round the hero hurts and throws back every foe in it. Not a weapon:
        // it stays out of the damage report and is counted on its own (s.revengeDmg, s.revenges)
        internal static void revengeBurst(Game s)
        {
          var h = s.hero; var V = CONFIG.hero.revenge; var L = s.stats.revenge; var R = (V.r + V.rPer * L) * s.stats.area; var src = s.dmgSrc;
          s.dmgSrc = null;
          var hit = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, R, e => { if (!e.prop && !e.sleep && !e.dead) hit.Add(e); });
          for (var (l_e, i_e) = (hit, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            var dx = e.x - h.x; var dy = e.y - h.y; var d = Or(Hypot(dx, dy), 1); var hp = e.hp;
            damageEnemy(s, e, V.dmg * L, dx / d, dy / d, V.kb);
            s.revengeDmg += Max(0, hp - Max(0, e.hp));
          }
          s.dmgSrc = src;
          s.revenges++;
          addFx(s, new Fx { type = "revenge", x = h.x, y = h.y, r = R, n = hit.Count, t = 0, life = 0.45 });
          s.events.Add("revenge");
        }

        // ---------- enemy projectiles ----------

        internal static void hazardSystem(Game s, double dt)
        {
          var h = s.hero; var banks = MAPS[s.mapId].banks; bool tongues = false;
          foreach (var t in MAPS[s.mapId].roster) if (T(ENEMIES[t].tongue)) { tongues = true; break; }
          for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
            if (z.dead) continue;
            var k = s.stats.veil > 0 && !T(z.kind) ? veilK(s, z) : 1;   // Туманная вуаль: a shot in the mist flies slower
            z.t += dt; z.x += z.vx * dt * k; z.y += z.vy * dt * k;
            if (z.kind == "meteor") { if (z.t >= z.life) { z.dead = true; meteorLand(s, z); } continue; }   // still falling
            if (z.kind == "snowball") { if (!(s.sman != null && smanCatch(s, z))) rollSnowball(s, z); continue; }
            if (z.kind == "hook") { hookStep(s, z, dt); continue; }
            if (z.kind == "quarrel") { if (s.gate != null && gateStops(s, z)) continue; quarrelStep(s, z, dt); continue; }   // Самострельщик's quarrel, through everyone on its line
            if (z.kind == "sun") { sunStep(s, z, dt); continue; }   // Солнцелов's spot of sunlight, creeping after the hero
            if (z.kind == "jet") { jetStep(s, z, dt); continue; }   // Горнодув's jet of flame, sweeping its fan
            if (z.kind == "roots") { rootsStep(s, z); if (z.t >= z.life) z.dead = true; continue; }
            if (z.kind == "rootline") { rootlineStep(s, z); if (z.t >= z.life) z.dead = true; continue; }
            if (z.kind == "powder") { if (z.sap && !z.lit) sapWait(s, z); else if (z.t >= z.life) { z.dead = true; powderBurst(s, z); } continue; }   // the fuse still burns
            if (z.kind == "blast") { if (z.t >= z.life) { z.dead = true; blastAt(s, z); } continue; }   // Жаробрюх bursting
            if (z.kind == "mothfire") { if (z.t >= z.life) { z.dead = true; mothFire(s, z); } continue; }   // an Огнёвка flaring up
            if (z.kind == "muckball") { if (z.t >= z.life) { z.dead = true; muckLand(s, z); } continue; }   // a clump of mire in flight
            if (z.kind == "boulder") { if (z.t >= z.life) { z.dead = true; boulderLand(s, z); } continue; }   // Глыба стража in flight
            if (z.kind == "cone") { if (z.t >= z.life) coneLand(s, z); continue; }   // Белка-шишкомёт: a pine cone in flight (or bouncing on)
            if (z.kind == "burr") { burrHaz(s, z); continue; }   // Репейная элита: a burr in flight or on the ground
            if (z.kind == "serp") { serpStep(s, z); continue; }   // Жница's sickle on its loop
            if (z.kind == "ringwave") { ringStep(s, z); if (z.t >= z.life + 0.25) z.dead = true; continue; }   // a ring of sound running out (it fades a moment at its reach)
            if (z.t >= z.life) { z.dead = true; continue; }
            if (banks && !T(z.kind) && (T(z.vx) || T(z.vy)) && bankAt(s, z.x, z.y + CONFIG.bog.foot) != null) { buryShot(s, z); continue; }   // Сугробы: buried in the snow
            if (s.sman != null && !T(z.kind) && (T(z.vx) || T(z.vy)) && smanStops(s, z)) { buryShot(s, z, true); continue; }   // Снеговик: buried in the ball or in him
            if (s.gate != null && !T(z.kind) && (T(z.vx) || T(z.vy)) && gateStops(s, z)) continue;   // Ворота заставы: broken on the wall
            if (z.stick != null && arrowStick(s, z, dt * k)) continue;   // Мёртвый стрелок: it stuck in a foe on its way
            if (tongues && !T(z.kind) && !z.arrow && !z.quill && !z.drop && (T(z.vx) || T(z.vy)) && toadSnap(s, z)) continue;   // Жабий язык: a toad snapped it up
            var dx = z.x - h.x; var dy = z.y - h.y; var rr = z.r + h.r;
            if (z.kind == "muck") continue;   // a puddle of mire: the hero wades in it (muckAt)
            if (z.kind == "frost") {   // ice slick: no damage, slows while the hero stands on it
              if (dx * dx + dy * dy < z.r * z.r) { h.chill = z.slow; h.chillT = 0.25; }
              continue;
            }
            if (z.kind == "ember") {   // smouldering patch: burns while the hero stands in it (hurt frames pace the ticks)
              if (z.t > 0.3 && h.iframes <= 0 && dx * dx + dy * dy < z.r * z.r) hurtHero(s, drakeShell(s, z.dmg), Or(z.by, "ember"));
              continue;
            }
            if (h.iframes <= 0 && dx * dx + dy * dy < rr * rr) {
              if (s.lsh != null && s.lsh.small && flyingShot(z)) { if (!z.over) { z.over = true; s.lshOver++; s.events.Add("lshover"); addFx(s, new Fx { type = "lshover", x = h.x, y = h.y, t = 0, life = 0.4 }); } continue; }   // Леший: over his head
              if (s.stats.shell > 0 && flyingShot(z) && shellTurn(s, z)) continue;   // Перламутровая раковина: it glances off
              z.dead = true;
              var hit = hurtHero(s, z.dmg, z.by, z.x - z.vx * z.t, z.y - z.vy * z.t);   // traced back to where it was shot from
              if (hit && T(z.numb)) numbHero(s, z.numb);
              if (hit && z.drop) s.skateWet++;
              if (hit && z.veiled) s.veilHits++;
              addFx(s, new Fx { type = "puff", x = z.x, y = z.y, r = 4, t = 0, life = 0.3 });
            } else if (!T(z.kind) && !z.grazed) {   // a near miss: it came within a step of him (not while he blinks after a blow; a dash counts)
              var g = rr + CONFIG.graze;          // and has flown on past him
              if (dx * dx + dy * dy < g * g) { if (h.iframes <= 0 || h.dashT > 0) z.close = true; }
              else if (z.close && dx * z.vx + dy * z.vy > 0) {
                z.grazed = true; s.dodges++; s.events.Add("graze");
                addFx(s, new Fx { type = "graze", x = z.x, y = z.y, vx = z.vx, vy = z.vy, arrow = !!z.arrow, t = 0, life = 0.3 });
              }
            }
          }
        }

        // Пороховая ночь: a charge left by a fallen foe goes off. The hero in the ring is hurt, and every foe in it takes a
        // blow (crits and might as any weapon's), so a burst in a crowd can fell the next ones and set off their charges
        // A Гоблин-подрывник's charge (z.sap) goes off the same way with its own numbers, and lights any cloud of gas it touches
        internal static void powderBurst(Game s, Hazard z)
        {
          var h = s.hero; var P = CONFIG.powder;
          if (h.iframes <= 0 && !(z.sap && h.dashT > 0) && Hypot(h.x - z.x, h.y - z.y) < z.r + h.r) {
            if (hurtHero(s, z.sap ? z.dmg : P.dmg, z.sap ? z.by : "powder", z.x, z.y) != false && z.sap) { s.sapHits++; s.events.Add("saphit"); }
          }
          var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;
          for (var (l_e, i_e) = (new List<Foe>(s.enemies), 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e.dead || e.under || e.sleep) continue;
            var dx = e.x - z.x; var dy = e.y - z.y; double d = Hypot(dx, dy);
            if (d < z.r + e.r) { if (z.sap) s.sapFoes++; damageEnemy(s, e, z.sap ? z.foeDmg : P.foeDmg, dx / (Or(d, 1)), dy / (Or(d, 1)), 60); }
          }
          s.dmgSrc = src;
          if (z.sap) {
            s.sapBursts++; s.sapKills += s.kills - k0;
            var C = CONFIG.gas;
            for (var (l_c, i_c) = (s.gas, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c]; if (!c.lit && c.t >= C.rise * 0.5 && gasInside(c, z.x, z.y, z.r * 0.5)) { c.lit = true; c.fuse = c.fuse0 = C.chain; c.sx = z.x; c.sy = z.y; s.sapGas++; s.events.Add("gaslit"); } }
          }
          if (z.sap) addFx(s, new Fx { type = "blast", x = z.x, y = z.y, r = z.r, t = 0, life = 0.5 });   // a goblin's charge: a fireball, flames round its ring
          else addFx(s, new Fx { type = "ring", x = z.x, y = z.y, r = z.r * 1.2, c = "#ffb04a", t = 0, life = 0.4 });
          addFx(s, new Fx { type = "puff", x = z.x, y = z.y, r = z.r * 0.7, t = 0, life = 0.45 });
          for (int i = 0; i < 6; i++) {
            var a = (double)i / 6 * PI * 2;
            addFx(s, new Fx { type = "spark", x = z.x, y = z.y - 2, vx = Cos(a) * 60, vy = Sin(a) * 40 - 25, c = T(i % 2) ? "#ffe890" : "#ff7a3a", t = 0, life = 0.35 });
          }
          s.events.Add("powder");
        }

        internal static void clearHazards(Game s, double x, double y, double r)
        {
          for (var (l_z, i_z) = (s.hazards, 0); i_z < l_z.Count; i_z++) { var z = l_z[i_z];
            if (z.dead || z.kind == "meteor" || z.kind == "blast" || z.kind == "mothfire" || Hypot(z.x - x, z.y - y) > r) continue;   // a falling stone (or a bursting belly) cannot be stopped
            z.dead = true;
            if (z.kind == "hook" && z.mode == "pull") s.hero.pullT = 0;   // the line snaps
            addFx(s, new Fx { type = "puff", x = z.x, y = z.y, r = 3, t = 0, life = 0.3 });
          }
        }

        internal static void damageEnemy(Game s, Foe e, double dmg, double nx, double ny, double kb)
        {
          if (e.dead || e.under) return;   // under the ash, hidden in the grass: out of reach
          if (e.prop) { if (e.vein) veinChip(s, e, "hit"); else if (e.rick) rickHit(s, e); else if (e.deadwood) dwHit(s, e, nx, ny); else if (T(e.charmOf)) charmChip(s, e); else if (T(e.gyreOf)) gyreChip(s, e); else breakProp(s, e); return; }   // a lantern breaks; a charm stone or a whirling stone chips
          if (T(e.illusion)) { popTwin(s, e); return; }   // Двоящаяся элита: the blow finds only haze
          if (e.bub != null && !s.bubSelf) e.bub.ht = Max(e.bub.ht, e.bub.hold);   // Зачарованные пузыри: a blow on the bubble bursts it (in the foe's next step)
          if (e.sleep) wakeMimic(s, e);   // a weapon found the Фонарь-обманка out
          if (e.calm) elkAnger(s, e);   // Сохатый: struck, it turns on the hero
          var pure = s.pureHit; s.pureHit = false;   // Искра в склянке: the spark carries a blow already counted with might and crits
          var roll = !pure && s.rng() < CONFIG.critChance + s.stats.crit; var jinx = !pure && e.jinxT > 0; var crit = roll || jinx; var raw = dmg;   // Чёрная кошка: a jinxed foe takes every blow double
          if (jinx && !roll) s.catCrits++;
          dmg = pure ? Max(1, Round(dmg)) : Round(dmg * s.stats.might * (s.dusk ? 1 + s.stats.duskMight : 1) * (T(s.stats.bigMight) && (e.elite || e.boss) ? 1 + s.stats.bigMight : 1)   // Кузнец: big game
            * (s.beastOn ? 1 + CONFIG.omen.beast.might : 1)   // Загнанный зверь
            * (s.comet != null ? cometMight(s, e) : 1)   // Хвостатая звезда: in the light of her tail
            * (e.marked ? 1 + markMight(s) : 1)   // Знак ловчего
            * (e.rollV > 0 ? CONFIG.giant.glance : 1)   // «Спящий великан»: hard to hit as it bowls along
            * (e.trapT > 0 ? 1 + CONFIG.hero.trap.frail : 1)   // Волчий капкан: held fast, it can't twist away from the blow
            * (e.quiltN > 0 ? 1 + CONFIG.hero.quilt.frail : 1)   // Лоскутница: under her quilt it can't see the blow coming
            * (e.seaF > s.t ? CONFIG.hero.sea.shell : 1)   // Море в бутылке: a figure of the sea has a hard shell
            * (e.toyEnd > s.t ? 1 + CONFIG.elite.traits["toy"].frail : 1)   // Заводная элита: her spring broken, she's helpless
            * (e.phoS > s.t ? 1 + CONFIG.elite.traits["photo"].frail : 1)   // Элита-светописец: brown as an old photograph
            * (e.gspRed > 0 ? 1 + CONFIG.elite.traits["gossip"].frail : 1)   // Элита-сплетница: she could sink through the ground
            * (e.wepSt == "fun" ? 1 + CONFIG.elite.traits["weep"].frail : 1)   // Элита-несмеяна: helpless with laughter
            * (e.frogT > 0 ? 1 + CONFIG.omen.iris.frail : 1)   // Радуга: a frog
            * (e.eglT > s.t ? 1 + CONFIG.omen.eagle.cage.frail : 1)   // Орёл или решка: in the cage
            * (e.gildT > 0 ? 1 + CONFIG.hero.gild.frail : 1)   // Змеёвка: gold is soft
            * (e.napT > 0 && !s.softHit ? 1 + napDeep(s) : 1)   // Сон-трава: asleep
            * (e.psnFrail > 0 && e.psnT > 0 ? 1 + e.psnFrail * e.psn : 1)   // Грибница: the poison leaves it weaker
            * (e.state == "dizzy" && T(ENEMIES[e.type].chainBall) ? ENEMIES[e.type].chainBall.frail : 1)   // Каторжник reeling after a whirl
            * (e.state == "rankjam" ? ENEMIES[e.type].rank.frail : 1)   // Каменная тура stuck askew at the end of her slide
            * (e.state == "stovepull" ? ENEMIES[e.type].stove.opened : 1)   // Печь-погорелица: straight into the fire
            * (e.state == "mimetired" ? ENEMIES[e.type].mime.frail : 1)   // Передразница out of breath after the dance
            * (e.state == "mumbare" || e.state == "mumdress" ? ENEMIES[e.type].wrap.frail : e.state == "mumtied" && s.mumTaut ? ENEMIES[e.type].wrap.guard : 1)   // Мумия-размотайка: bare bones; spinning she is hard to hit
            * (T(ENEMIES[e.type].hose) && T(e.state) ? e.state == "hossit" ? ENEMIES[e.type].hose.frail : ENEMIES[e.type].hose.guard : 1)   // Костяной пожарный: at his work, and sitting in a puddle
            * (e.state == "ermslip" || e.state == "ermdown" ? ENEMIES[e.type].rink.frail : e.state == "ermcut" || e.state == "ermjump" ? ENEMIES[e.type].rink.guard : 1)   // Горностай-фигурист: off his feet; at full tilt hard to hit
            * (e.state == "rakback" ? ENEMIES[e.type].whistle.frail : 1)   // Рак-свистун on his back
            * (e.state == "lactangle" ? ENEMIES[e.type].lace.frail : 1)   // Кружевница in her own lace
            * (e.state == "lodbare" ? ENEMIES[e.type].lode.frail : 1)   // Железняк spent, his belly bare
            * (0.9 + s.rng() * 0.2) * (crit ? CONFIG.critMult : 1));
          if (e.net && s.seine != null) { seineStore(s, e, dmg); return; }   // Невод: the strands take the blow and keep it
          if (e.huskHp > 0) { huskHit(s, e, dmg, nx, ny, kb, crit); return; }   // Элита-матрёшка: the shell it sits in takes the blow
          var armor = ENEMIES[e.type].armor;
          if (T(armor)) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, dmg - armor); }   // Ржавый латник: the plate soaks part of every hit
          bool cased = e.toySt == "run" || e.toySt == "rest";   // Заводная элита: with the key in, her brass case takes half of it
          if (cased) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * CONFIG.elite.traits["toy"].cut)); }
          if ((e.lapK > 0 || e.lapId > 0) && T(s.dmgSrc)) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * CONFIG.elite.traits["lapta"].guard)); }   // Элита с лаптой: she fends it off with the bat
          if (s.cuf != null && T(s.dmgSrc) && !e.elite && !e.boss && !(e.cufAt > s.t) && cufWeak(s, e)) dmg = Max(1, Round(dmg * CONFIG.cuf.left));   // «Цу-е-фа»: those he beats are left to himself
          bool taut = (e.blnSt == "ball" || e.blnSt == "kick") && T(s.dmgSrc);   // Надутая элита: blows bounce off her
          if (taut) { if (dmg > 1) s.events.Add("blntap"); dmg = Max(1, Round(dmg * CONFIG.elite.traits["balloon"].guard)); }
          bool high = T(e.stlSt) && e.stlSt != "sway" && T(s.dmgSrc);   // Элита на ходулях: most of it goes into the wood under her
          if (krvOwn(s, e) && e.lasso.k != 3) dmg = Max(0, Min(Round(dmg * CONFIG.karavay.guard), Ceil(e.hp) - 1));   // Каравай: in the round they hardly feel it, and none lets go
          if (kntOwn(s, e) && s.knt.st != "lie") dmg = Max(0, Min(Round(dmg * CONFIG.knt.guard), Ceil(e.hp) - 1));   // «Кто кого перетянет»: at the rope they hardly feel it, and none lets go
          double inRow = e.lasso != null && e.lasso.ph == "vlt" && T(s.dmgSrc) ? e.lasso.k : -1; bool backs = inRow >= 0 && inRow < 3;   // «Чехарда»: hard backs in the row, soft bellies in the heap
          if (inRow >= 0) dmg = Max(1, Round(dmg * (backs ? CONFIG.vault.guard : CONFIG.vault.soft)));
          if (high) { if (dmg > 1) s.events.Add("stlwood"); dmg = Max(1, Round(dmg * CONFIG.elite.traits["stilt"].guard)); }
          bool velvet = e.trait == "mantle" && !e.mntOff && T(s.dmgSrc);   // Элита в мантии: blows sink into the folds
          if (velvet) { if (dmg > 1) s.events.Add("mntsoft"); dmg = Max(1, Round(dmg * CONFIG.elite.traits["mantle"].guard)); }
          bool stony = T(ENEMIES[e.type].rank) && e.state != "rankjam" && T(s.dmgSrc);   // Каменная тура: whole, she is stone all round
          if (stony) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * ENEMIES[e.type].rank.cut)); }
          bool bricky = T(ENEMIES[e.type].stove) && e.state != "stovepull" && e.state != "stovefull" && T(s.dmgSrc);   // Печь-погорелица, her door shut: brick all round
          if (bricky) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * ENEMIES[e.type].stove.closed)); }
          bool glassy = e.state == "mime" && T(s.dmgSrc);   // Передразница in the dance: blows glance off the crystal
          if (glassy) { if (dmg > 1) s.events.Add("mimeting"); dmg = Max(1, Round(dmg * ENEMIES[e.type].mime.guard)); }
          bool ironed = e.lodN > 0 && T(s.dmgSrc);   // Железняк with the iron on
          if (ironed) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * ENEMIES[e.type].lode.guard)); }
          bool muddy = T(ENEMIES[e.type].whistle) && T(e.state) && e.state != "rakback" && T(s.dmgSrc);   // Рак-свистун on his hill: shell and claws before him
          if (muddy) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * ENEMIES[e.type].whistle.guard)); }
          if (e.lacI > 0 && T(s.dmgSrc)) dmg = Max(1, Round(dmg * ENEMIES["lacer"].lace.guard));   // Кружевница: she twitches him out of the way
          bool guarded = e.gateT > 0 && T(s.dmgSrc);   // Ворота заставы: the garrison at the run, shields up
          if (guarded) { if (dmg > 1) s.events.Add("clank"); dmg = Max(1, Round(dmg * CONFIG.gate.guard)); }
          if (s.kas.Count > 0 && T(s.dmgSrc) && kasSoft(s, e)) dmg = Max(1, Round(dmg * CONFIG.props.kasha.soft));   // Горшочек каши: blows sink into the porridge
          if (e.turT > 0 && T(s.dmgSrc)) dmg = Max(1, Round(dmg * CONFIG.props.turnip.guard));   // Репка: busy pulling, and of more use to him alive
          if (e.sawI > 0 && T(s.dmgSrc)) dmg = Max(1, Round(dmg * CONFIG.seesaw.guard));   // Подкидная доска: out of harm's way till it flies
          var charmed = e.charm > 0;   // Заговорённая элита: while its stone stands the blow mostly glances off
          if (charmed) {
            var kept = dmg - Max(1, Round(dmg * CONFIG.elite.traits["charm"].cut));
            dmg -= kept; s.charmCut += kept;
            if (!(s.t - (Nz(e.glanceAt, -1)) < 0.15)) { e.glanceAt = s.t; s.charmGlances++; addFx(s, new Fx { type = "charmglance", x = e.x, y = e.y, r = e.r, t = 0, life = 0.3 }); s.events.Add("charmglance"); }
          }
          if (T(s.dmgSrc)) s.dmgBy[s.dmgSrc] = (Or(s.dmgBy[s.dmgSrc], 0)) + Min(dmg, Max(0, e.hp + (Or(e.ward, 0))));
          var full = dmg;
          var bnd = e.trait == "bind" && e.links.Count > 0;
          if (bnd) dmg = bindPass(s, e, dmg);   // Связующая элита: its chains carry part of the blow away
          if (e.trait == "ward") {   // the shield soaks the hit first
            e.wardT = 0;
            if (e.ward > 0) {
              double a = Min(e.ward, dmg);
              e.ward -= a; dmg -= a;
              if (e.ward <= 0) { e.ward = 0; addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.4, c = "#9cc8ff", t = 0, life = 0.45 }); s.events.Add("wardbreak"); }
            }
          }
          var hp0 = e.hp;
          e.hp -= dmg;
          if (e.napT > 0 && !s.softHit) napWake(s, e);   // Сон-трава
          if (s.stats.ignite > 0 && !s.softHit && s.rng() < s.stats.ignite) flintCatch(s, e, full);   // Огниво: the blow strikes a spark
          if (T(s.gas.Count)) gasSpark(s, e);   // Гремучий газ: the blow lights the cloud the foe stands in
          if (!s.softHit || !(e.flash > 0)) { e.flash = 0.1; e.soft = !!s.softHit; }   // a scorch (flame tick, burn) only washes pale; a blow still flashes white
          if (T(kb) && !e.boss) {
            var k = (crit ? kb * 1.8 : kb) * (e.elite ? 0.3 : 1) * (T(ENEMIES[e.type].stove) ? 0.15 : 1) * (1 + CONFIG.hero.paw.kb * s.stats.shove);   // Медвежья лапа throws harder
            e.kbx += nx * k; e.kby += ny * k; e.kbSrc = s.dmgSrc; e.kbHit = raw; e.bowl = 0;   // whose blow sent it flying, and how hard: what it knocks over counts for that weapon
          }
          var tick = !!s.softHit;   // a scorch adds to the number already floating over the foe (a double one only warms it)
          var shown = bnd ? Max(1, Round(dmg)) : full; var wd = !bnd && dmg < full;   // chained: the number is what it kept
          if (tick) { if (!tickNum(s, e, shown, crit)) addFx(s, new Fx { type = "num", x = e.x, y = e.y - e.r - 3, v = shown, ward = wd, charm = charmed, bound = bnd, plate = T(armor) || cased || taut || high || backs || velvet || stony || glassy || bricky, t = 0, life = 0.6, foe = e.id, tick = true, hot = crit ? s.t + 0.25 : 0 }); }
          else addFx(s, new Fx { type = "num", x = e.x, y = e.y - e.r - 3, v = shown, crit = crit, ward = wd, charm = charmed, bound = bnd, plate = T(armor) || cased || taut || high || backs || velvet || stony || glassy || bricky, jolt = pure, t = 0, life = crit ? 0.8 : 0.6 });
          s.events.Add(crit && !tick ? "crithit" : "hit");   // a double blow has its own crack; a scorch that crits only warms its number
          var rg = ENEMIES[e.type].ranged;
          if (T(rg) && !rg.arrow && e.state == "cast" && !tick) misfire(s, e, rg);   // Осечка: struck mid-spell, the caster loses it
          if (e.hp < 0 && hp0 > 0 && s.stats.spill > 0) spillSpark(s, e, -e.hp);   // Искра в склянке: what was left over jumps on
          if (e.trait == "balloon" && e.hp > 0 && !T(e.blnSt)) blnBlow(s, e, dmg);
          if (e.hp <= 0) killEnemy(s, e);
          else if (T(ENEMIES[e.type].quills) && !T(e.state) && !(e.quillCd > 0) && !(s.freezeT > 0 && !e.boss)) {   // Колючий ёж: struck, it curls up
            e.state = "curl"; e.stateT = ENEMIES[e.type].quills.tell; e.quillCd = ENEMIES[e.type].quills.every;
            s.events.Add("bristle");
          }
        }

        // Искра в склянке: a felling blow with `over` to spare throws a share of it at the nearest other foe in reach that no
        // spark is flying at yet; a spark that fells its foe throws one on, up to CONFIG.hero.spill.hops in a chain
        internal static void spillSpark(Game s, Foe e, double over)
        {
          var P = CONFIG.hero.spill; var hop = s.joltHop + 1; var dmg = over * s.stats.spill;
          if (hop > P.hops || dmg < P.min) return;
          Foe best = null; double bd = Infinity;
          forEnemiesNear(s, e.x, e.y, P.r, o => {
            if (o == e || o.prop || o.sleep || T(o.illusion) || o.hid || o.riseT > 0 || o.hp <= 0 || o.joltT > s.t) return;
            var d = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
            if (d < bd) { bd = d; best = o; }
          });
          if (!T(best)) return;
          best.joltT = s.t + P.fly + 0.05;
          s.jolts.Add(new Jolt { x = e.x, y = e.y - e.r * 0.4, o = best, dmg = dmg, t = 0, hop = hop, src = s.dmgSrc, n = ++s.joltN });
          s.events.Add("jolt");
        }
        // the sparks fly; one whose foe fell (or slipped out of reach under the ash) before it came fizzles out
        internal static void joltSystem(Game s, double dt)
        {
          var P = CONFIG.hero.spill;
          for (int i = 0; i < s.jolts.Count; i++) {
            var k = s.jolts[i]; var o = k.o;
            k.t += dt;
            if (k.t < P.fly && !o.dead) continue;
            if (o.dead || o.under || o.hid) {   // its foe fell first: once, it turns to the nearest other one round that spot
              double f = Min(1, k.t / P.fly); var x = k.x + (o.x - k.x) * f; var y = k.y + (o.y - o.r * 0.4 - k.y) * f;
              Foe best = null; double bd = Infinity;
              if (!k.re) forEnemiesNear(s, o.x, o.y, P.r * 0.6, q => {
                if (q == o || q.prop || q.sleep || T(q.illusion) || q.hid || q.riseT > 0 || q.hp <= 0 || q.joltT > s.t) return;
                var d = (q.x - o.x) * (q.x - o.x) + (q.y - o.y) * (q.y - o.y);
                if (d < bd) { bd = d; best = q; }
              });
              if (T(best)) { k.o = best; k.re = true; k.x = x; k.y = y; k.t = 0; best.joltT = s.t + P.fly + 0.05; continue; }
              s.jolts.RemoveAt(i--); s.joltLost++;
              addFx(s, new Fx { type = "joltfizz", x = x, y = y, t = 0, life = 0.25, seed = k.n });
              continue;
            }
            s.jolts.RemoveAt(i--);
            var hp0 = Max(0, o.hp + (Or(o.ward, 0))); var ty = o.y - o.r * 0.4; var d = Or(Hypot(o.x - k.x, ty - k.y), 1);
            var src = s.dmgSrc; var soft = s.softHit; var hop = s.joltHop;
            s.dmgSrc = k.src; s.softHit = false; s.pureHit = true; s.joltHop = k.hop;
            damageEnemy(s, o, k.dmg, (o.x - k.x) / d, (ty - k.y) / d, P.kb);
            s.dmgSrc = src; s.softHit = soft; s.pureHit = false; s.joltHop = hop;
            s.joltDmg += Min(Round(k.dmg), hp0);
            if (o.dead || o.hp <= 0) s.joltKills++;
            if (k.hop > s.joltBest) s.joltBest = k.hop;
            addFx(s, new Fx { type = "joltarc", x = k.x, y = k.y, tx = o.x, ty = ty, hop = k.hop, t = 0, life = 0.22, seed = k.n });
          }
        }

        // Огниво: the blow sets the foe alight for CONFIG.hero.flint.t s at `k` of the blow a tick (for the weapon that struck,
        // so the burn shows in its damage row). A stronger fire it already has, with half its time or more to run, is kept; a
        // weaker one is fanned up. Dying alight it sets its neighbours alight (spreadFire in killEnemy)
        internal static void flintCatch(Game s, Foe e, double hit)
        {
          var F = CONFIG.hero.flint; var b = hit * F.k; var lit = e.burnT > 0;
          if (lit && e.burnDmg >= b && e.burnT >= F.t * 0.5) return;
          if (!lit) { e.burnAcc = 0; e.burnSrc = s.dmgSrc; }
          e.burnDmg = lit ? Max(e.burnDmg, b) : b; e.burnT = Max(lit ? e.burnT : 0, F.t);
          s.flintLit++;
          if (s.t - s.flintFxAt >= F.fxGap) { s.flintFxAt = s.t; addFx(s, new Fx { type = "flint", x = e.x, y = e.y - e.r * 0.6, t = 0, life = 0.4, seed = e.id + s.flintLit }); s.events.Add("flint"); }
        }

        // Медвежья лапа: a foe sent flying crashes into the first one ahead of it that it touches and knocks it over: a blow of its
        // own (for the weapon that threw the flyer, so it shows in the damage list there), and the struck one flies on along the
        // same line at `pass` of the speed, so a pack goes over like skittles. The flyer is checked into a stop (`keep`)
        internal static void pawBowl(Game s, Foe e)
        {
          var P = CONFIG.hero.paw; double sp = Hypot(e.kbx, e.kby); var nx = e.kbx / sp; var ny = e.kby / sp; var src = s.dmgSrc; var soft = s.softHit;
          forEnemiesNear(s, e.x, e.y, e.r, o => {
            if (o == e || o.prop || o.sleep || o.boss || T(o.blink) || o.riseT > 0 || o.bumpT > s.t) return true;
            var dx = o.x - e.x; var dy = o.y - e.y;
            if (dx * nx + dy * ny <= 0) return true;   // only what it flies into, not what it leaves behind
            o.bumpT = s.t + P.cool;
            var d = Or(Hypot(dx, dy), 1); var hp0 = o.hp + (Or(o.ward, 0)); var at = sp * P.pass * (o.elite ? 0.3 : 1); var lv = s.stats.shove;
            var hit = Max(P.dmg + P.dmgPer * lv, (Or(e.kbHit, 0)) * (P.share + P.sharePer * lv)) * Min(P.cap, sp / P.@ref);   // a share of the blow that threw it
            s.dmgSrc = e.kbSrc; s.softHit = false;
            damageEnemy(s, o, hit, 0, 0, 0);
            o.kbx += nx * at; o.kby += ny * at; o.kbSrc = e.kbSrc; o.kbHit = hit; o.bowl = (Or(e.bowl, 0)) + 1;
            e.kbx *= P.keep; e.kby *= P.keep;
            s.bumps++; s.bumpDmg += Max(0, hp0 - Max(0, o.hp + (Or(o.ward, 0))));
            if (o.bowl > s.bowlBest) s.bowlBest = o.bowl;
            addFx(s, new Fx { type = "bump", x = e.x + dx / d * e.r, y = e.y + dy / d * e.r, nx = nx, ny = ny, n = o.bowl, t = 0, life = 0.45 });
            s.events.Add(o.bowl > 2 ? "bumpbig" : "bump");
            return false;   // one at a time: slowed by the crash, it may knock the next over a step later
          });
          s.dmgSrc = src; s.softHit = soft;
        }

        // The holy flame and burns tick every foe in the ring twice a second; a fresh number for each tick piled a cloud of
        // small digits round the hero (and, capped, crowded out the numbers of real blows). A tick adds to the number still
        // floating over that foe instead: it climbs back to the head and keeps counting while the foe keeps burning
        internal static bool tickNum(Game s, Foe e, double v, bool crit)
        {
          for (int i = s.fx.Count - 1, n = 0; i >= 0 && n < 300; i--, n++) {
            var f = s.fx[i];
            if (f.type != "num" || f.foe != e.id || !f.tick) continue;
            f.v += v; f.t = Min(f.t, 0.1); f.x = e.x; f.y = e.y - e.r - 3;   // fading or not, it lights up again
            if (crit) f.hot = s.t + 0.25;
            return true;
          }
          return false;
        }

        // Серия: foes beaten less than CONFIG.streak.gap s apart run on as one streak, until a pause or a wound ends it; each
        // mark it reaches flares once. Only counted (no rng, no change to the fight)
        internal static void streakKill(Game s)
        {
          var K = CONFIG.streak;
          if (s.t - s.streakAt > K.gap) streakEnd(s);
          s.streak++; s.streakAt = s.t;
          if (s.streak > s.streakBest) s.streakBest = s.streak;
          if (s.stats.horn > 0 && ++s.hornN >= hornNeed(s) && s.t - s.hornAt >= hornRest(s)) hornBlow(s);   // Охотничий рог
          if (s.streak == At(K.marks, s.streakMark)) {
            s.streakMark++; s.streakMarks++;
            addFx(s, new Fx { type = "streak", n = s.streak, tier = s.streakMark, x = s.hero.x, y = s.hero.y, t = 0, life = 1.4 });
            s.events.Add("streakmark");
          }
        }
        internal static void streakEnd(Game s, bool hurt = false)
        {
          if (s.streak >= CONFIG.streak.show) { s.streaks++; s.streakCut = T(hurt) ? "hurt" : "gap"; s.events.Add(T(hurt) ? "streakcut" : "streakend"); }
          s.streak = 0; s.streakMark = 0; s.hornN = 0;
        }
        // Охотничий рог: how many foes of one streak sound the horn at the hero's level, and how long it rests after a call
        internal static double hornNeed(Game s) { var H = CONFIG.hero.horn; return Max(1, H.need + H.needPer * (s.stats.horn - 1)); }
        internal static double hornRest(Game s) { var H = CONFIG.hero.horn; return Max(0, H.rest + H.restPer * (s.stats.horn - 1)); }
        // the horn sounds: every foe in reach is thrown back from the hero (not a blow: no damage, no number, no flash; elites
        // a third as far, guardians not at all) and a plain one runs off scared for `fear` s, as from Страшная личина. It comes
        // out of killEnemy, so it only touches what the foes keep (kb, fear) and draws no rng
        internal static void hornBlow(Game s)
        {
          var h = s.hero; var H = CONFIG.hero.horn; var R = (H.r + H.rPer * s.stats.horn) * s.stats.area;
          s.hornN = 0; s.hornAt = s.t; s.hornBlows++;
          double n = 0;
          forEnemiesNear(s, h.x, h.y, R, e => {
            if (e.dead || e.prop || e.sleep || T(e.under) || T(e.illusion) || e.boss) return;
            var dx = e.x - h.x; var dy = e.y - h.y; var d = Hypot(dx, dy);
            if (d >= R + e.r) return;
            var nx = d > 1e-6 ? dx / d : 1; var ny = d > 1e-6 ? dy / d : 0; var k = H.kb * (e.elite ? 0.3 : 1) * (1 - 0.5 * Min(1, d / R));
            e.kbx += nx * k; e.kby += ny * k; e.kbSrc = null; e.kbHit = 0; e.bowl = 0;
            n++;
            if (!(e.fearT > 0) && dreadable(e, ENEMIES[e.type])) { e.fearT = H.fear; e.dreadAt = s.t + H.fear + CONFIG.hero.dread.rest; s.hornFrights++; }
          });
          s.hornFoes += n; if (n > s.hornBest) s.hornBest = n;
          addFx(s, new Fx { type = "hornblow", x = h.x, y = h.y, r = R, n = n, flip = h.facing < 0, t = 0, life = 0.8 });
          s.events.Add("hornblow");
        }

        internal static void killEnemy(Game s, Foe e)
        {
          if (e.net) { e.net = false; s.seineFelled++; }   // Невод: felled in the net
          if (e.pile > 0) { e.pile = 0; s.pileKills++; }   // Просыпанная соль: felled in the free-for-all
          if (e.bub != null) { var B = e.bub; e.bub = null; bubblePop(s, e.x, e.y, B, e); }   // Зачарованные пузыри: felled in its bubble: it bursts
          if (T(e.illusion)) { popTwin(s, e); return; }   // Двоящаяся элита: whatever got a double, only haze was there
          if (s.giant != null && (e.rollV > 0 || (s.giant.st == "doze" && e.dazeT > 0))) { s.giantDown++; e.rollV = 0; }   // «Спящий великан»: rolling, or laid out after it
          if (e.gildT > 0) gildCrack(s, e);   // Змеёвка: a golden one flies to pieces
          if (e.fernT > 0) { e.fernT = 0; s.fernQ.Add(new FernBud { x = e.x, y = e.y, t = CONFIG.props.fern.fuse }); }   // Цвет папоротника: felled in the ferns, the flower bursts all the same
          if (T(e.blnSt)) { double bk0 = s.kills; blnBang(s, e); s.blnKills += s.kills - bk0; }   // Надутая элита: felled taut, she bursts
          if (e.wepSt == "fun") { s.wepDied++; s.events.Add("wepdie"); }   // Элита-несмеяна: laughed to death
          if (T(e.brs)) s.brsKills++;   // Элита-рисовальщица: one of her men
          if (T(e.skpSt)) skpOff(s, e, CONFIG.elite.traits["rope"]);   // Элита со скакалкой: felled, the rope falls
          if (T(e.stlSt)) stlFelled(s, e);   // Элита на ходулях: felled up there, she comes down on the crowd all the same
          if (e.trait == "mantle" && !e.mntOff) addFx(s, new Fx { type = "mntdrop", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.8 });   // Элита в мантии: it goes with her
          if (e.trait == "matry" && e.matN > 0) { matryOpen(s, e); return; }   // Элита-матрёшка: only a shell of hers
          if (T(ENEMIES[e.type].jinn)) jinLeft(s, e);   // Джинн: his lamp is left lying
          if (T(e.vlkK) && vlkFall(s, e)) return;   // Волкодлак: with his knife in the stump the wolf only lies down
          var rise = ENEMIES[e.type].rise;
          if (T(rise) && !e.risen) {   // Утопленник: sinks into the mire, gets up once more, weaker
            e.dead = true;
            if (e.trait == "bind") bindFree(s, e);
            var c = e.Clone(); c.dead = false; c.risen = true; c.hp = e.maxHp * rise.hp; c.kbx = 0; c.kby = 0; c.flash = 0; c.state = null; c.stateT = 0; c.marked = false; c.boundBy = 0; c.lasso = null; c.under = false;   // { ...e, … }
            s.risers.Add(new Riser { t = rise.delay, e = c });
            addFx(s, new Fx { type = "die", how = "sink", x = e.x, y = e.y, sprite = ENEMIES[e.type].sprite, flip = s.hero.x < e.x, t = 0, life = 0.4 });
            addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = e.r * 1.4, t = 0, life = 0.4 });
            s.events.Add("sink");
            return;
          }
          e.dead = true; s.kills++; s.killsBy[e.type] = (Or(s.killsBy[e.type], 0)) + 1;
          if (e.frogT > 0) s.frogKills++;   // Радуга: felled as a frog
          if (e.jinxT > 0) s.catKills++;   // Чёрная кошка: felled while its luck was out
          if (MAPS[s.mapId].carrion) {   // Падаль: a beast felled on the sands is left for the vultures; a vulture felled at its meal is counted
            if (!e.boss && !e.prop && Array.IndexOf(CONFIG.carrion.from, e.type) >= 0) leaveCarrion(s, e);
            else if (T(ENEMIES[e.type].dive) && e.state == "feed") s.carrionFelled++;
          }
          if (T(e.vet)) s.seasonFelled++;   // «Матёрые»: a ranked foe felled
          if (s.stats.quilt > 0 && !e.prop && ((e.sewK > 0 && e.sewJ >= 0) || e.quiltN > 0)) quiltScrap(s, e);   // Лоскутница
          streakKill(s);
          if (T(ENEMIES[e.type].moth) && e.litT > 0) mothBurst(s, e, ENEMIES[e.type].moth.spare);   // Огнёвка felled alight: it flares all the same (sparing the hero if `spare`)
          if (T(ENEMIES[e.type].blast) && !e.burst) {   // Жаробрюх felled: it bursts all the same, a moment later, but spares the hero
            e.burst = true; s.blastsFelled++;
            s.hazards.Add(new Hazard { kind = "blast", x = e.x, y = e.y, vx = 0, vy = 0, r = ENEMIES[e.type].blast.r, dmg = 0, t = 0, life = ENEMIES[e.type].blast.late, safe = true });
          }
          if (hungerOn(s)) feedHero(s, e.boss ? CONFIG.hunger.boss : e.elite ? CONFIG.hunger.elite : CONFIG.hunger.kill / Max(1, s.t / CONFIG.hunger.fade));   // «Голодный край»
          if (T(s.dmgSrc) && T(WEAPONS[s.dmgSrc])) s.killsW[s.dmgSrc] = (Or(s.killsW[s.dmgSrc], 0)) + 1;   // Мастерство оружия
          if (!e.prop) for (var (l_w, i_w) = (s.weapons, 0); i_w < l_w.Count; i_w++) { var w = l_w[i_w]; if (WEAPONS[w.id].kind == "souls") soulCatch(s, w, e); else if (w.oxo != null) oxoFall(w, e); }   // Фонарь душ, Крестики-нолики
          if (s.alarmOn) s.alarmEv++;   // «Под набат»
          if (T(s.omens.Count)) omenKill(s, e);
          if (T(e.trait)) {
            if (!s.eliteKinds.Contains(e.trait)) s.eliteKinds.Add(e.trait);
            if (e.trait == "bind") bindFree(s, e);   // its chains fall slack with it
            if (e.trait == "volatile") {   // bursts into a ring of slow orbs
              var Tr = CONFIG.elite.traits["volatile"]; var off = s.rng() * PI * 2;
              for (int i = 0; i < Tr.orbs; i++) {
                var a = off + i / Tr.orbs * PI * 2;
                s.hazards.Add(new Hazard { by = e.type, x = e.x + Cos(a) * 6, y = e.y + Sin(a) * 6, vx = Cos(a) * Tr.speed, vy = Sin(a) * Tr.speed, r = Tr.r, dmg = Round(e.dmg * Tr.dmg), t = 0, life = Tr.life, dead = false });
              }
              addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 30, c = "#ff6e5e", t = 0, life = 0.5 });
              s.events.Add("burst");
            }
          }
          if (T(ENEMIES[e.type].raise)) crumbleRaised(s, e);
          if (T(ENEMIES[e.type].stove)) stoveSpill(s, e);   // Печь-погорелица broken up: what she has eaten comes out baked
          if (T(ENEMIES[e.type].wrap)) mumDrop(s, e);   // Мумия-размотайка: the bandage falls off his leg
          if (T(ENEMIES[e.type].hose)) hosDrop(s, e);   // Костяной пожарный: the hose falls
          if (T(ENEMIES[e.type].rink)) ermDrop(s, e);   // Горностай-фигурист: his ring stays uncut
          if (T(ENEMIES[e.type].whistle)) rakDrop(s, e);   // Рак-свистун: his hill sinks
          if (T(ENEMIES[e.type].lace)) lacFall(s, e);   // Кружевница: whoever hung on her threads comes down
          if (T(ENEMIES[e.type].lode)) lodShed(s, e);   // Железняк: the iron falls off him
          if (T(ENEMIES[e.type].mime) && e.state == "mime") mimeBurst(s, e);   // Передразница felled in the dance: she bursts all the same
          if (e.trait == "burr") burrShed(s, e);
          if (T(ENEMIES[e.type].howl)) packLost(s, e);   // Седая волчица: her pack scatters
          if (T(ENEMIES[e.type].toss)) serpDrop(s, e);   // Жница: her sickle in the air drops where it is
          bool tame = T(ENEMIES[e.type].rides) && rideDown(s, e);   // Шальной ковёр shot down with its riders on
          if (e.state == "horn") s.events.Add("hornstop");   // Мёртвый дозорный cut down mid-blast: nobody comes
          if (!double.IsNaN(e.chain) && !e.split && !s.enemies.Exists(o => o != e && !o.dead && o.chain == e.chain)) s.chainsClean = (Or(s.chainsClean, 0)) + 1;   // a многоног cut down from the head, never in two
          if (T(ENEMIES[e.type].song) && (e.state == "wake" || e.state == "sing")) {   // Поющий лик broken before its song was done
            s.songsCut = (Or(s.songsCut, 0)) + 1;
            if (e.state == "wake") s.songsNipped = (Or(s.songsNipped, 0)) + 1;   // not a note sung
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 26, c = "#ffd36a", t = 0, life = 0.45 });
            s.events.Add("songcut");
            if (!s.enemies.Exists(o => o != e && !o.dead && o.state == "sing" && T(ENEMIES[o.type].song))) s.events.Add("songhush");
          }
          if (e.huskHp > 0) huskOff(s, e, 0);   // Элита-матрёшка: felled in one of her shells without a blow on it
          if (e.burnT > 0) spreadFire(s, e);
          if (ENEMIES[e.type].final) { winRun(s, e); return; }
          var marked = e.marked;
          if (marked) markFell(s, e);
          if (!e.restless && !e.baked) dropGem(s, e.x, e.y, (s.alarmOn ? e.xp * CONFIG.alarm.xp : e.xp) * (marked ? 1 + CONFIG.hero.mark.xp : 1));   // Знак ловчего: twice the crystals; «Неупокоенные»: a shade leaves none
          var eat = ENEMIES[e.type].eat;
          if (T(eat) && e.belly > 0) {   // Рудоед bursts: all he swallowed comes back, and more, scattered round him
            var tot = e.belly * eat.back; double n = Min(8, Max(2, Ceil(e.belly / 3)));
            for (int i = 0; i < n; i++) {
              var a = i / n * PI * 2 + s.rng(); var d = 6 + s.rng() * 10;
              dropGem(s, e.x + Cos(a) * d, e.y + Sin(a) * d * 0.8, tot / n).spat = true;   // no other glutton will touch these
            }
            s.gemsBack = (Or(s.gemsBack, 0)) + tot;
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = 26, c = "#93d2ff", t = 0, life = 0.45 });
            for (int k = 0; k < 8; k++) { var a = (double)k / 8 * PI * 2; addFx(s, new Fx { type = "spark", x = e.x, y = e.y - 3, vx = Cos(a) * 55, vy = Sin(a) * 40 - 30, c = new[] { "#93d2ff", "#8af06c", "#ff6e5e", "#b4a6ee" }[k % 4], t = 0, life = 0.5 }); }
            s.events.Add("gemburst");
          }
          bool home = e.molHome; var sp = home ? null : ENEMIES[e.type].split; var fr = home ? null : ENEMIES[e.type].frost; var bu = home ? null : ENEMIES[e.type].burn;   // (Молодильное яблоко: a child gone home leaves nothing but its crystal)
          if (T(fr)) s.hazards.Add(new Hazard { kind = "frost", x = e.x, y = e.y + 2, vx = 0, vy = 0, r = fr.r, dmg = 0, t = 0, life = fr.life, slow = fr.slow });
          if (T(bu) && !e.baked) s.hazards.Add(new Hazard { kind = "ember", x = e.x, y = e.y + 2, vx = 0, vy = 0, r = bu.r, dmg = bu.dmg, t = 0, life = bu.life, seed = s.rng(), by = e.type });
          if (T(sp)) for (int i = 0; i < sp.n; i++) {
            var a = (i / sp.n) * PI * 2 + s.rng(); var c = spawnEnemy(s, sp.into, e.x + Cos(a) * 3, e.y + Sin(a) * 3);
            c.kbx = Cos(a) * 140; c.kby = Sin(a) * 140; c.flash = 0.15;
          }
          var mi = ENEMIES[e.type].mimic;
          if (T(mi)) {   // the false lantern spills its gold
            for (int i = 0; i < mi.coins; i++) {
              var a = (i / mi.coins) * PI * 2 + s.rng();
              s.pickups.Add(new Pickup { kind = "coin", x = e.x + Cos(a) * 7, y = e.y + Sin(a) * 7, v = mi.coin[0] + Floor(s.rng() * (mi.coin[1] - mi.coin[0] + 1)) });
            }
            propFind(s, e.x, e.y - 4);   // and whatever the lantern it pretended to be would have held
            s.mimicsDown = (Or(s.mimicsDown, 0)) + 1;
          }
          if (ENEMIES[e.type].thief) {   // the hoard spills out
            var Tr = CONFIG.thief;
            for (int i = 0; i < Tr.coins; i++) {
              var a = (i / Tr.coins) * PI * 2 + s.rng();
              s.pickups.Add(new Pickup { kind = "coin", x = e.x + Cos(a) * 7, y = e.y + Sin(a) * 7, v = Tr.coin[0] + Floor(s.rng() * (Tr.coin[1] - Tr.coin[0] + 1)) });
            }
            s.thievesCaught++;
            s.events.Add("thiefdown");
          }
          var G = CONFIG.gold;
          if (e.boss || e.elite) s.pickups.Add(new Pickup { kind = "coin", x = e.x + 8, y = e.y + 4, v = e.boss ? G.boss : G.elite });
          else if (s.rng() < G.coinChance) s.pickups.Add(new Pickup { kind = "coin", x = e.x + 3, y = e.y, v = G.coinMin + Floor(s.rng() * (G.coinMax - G.coinMin + 1)) });
          if (e.boss || e.elite) {
            s.pickups.Add(e.boss ? new Pickup { kind = "chest", big = true, x = e.x, y = e.y } : new Pickup { kind = "chest", x = e.x, y = e.y });   // a guardian's is the big one
            s.events.Add(e.boss ? "bossdown" : "elitedown");
            if (e.elite && !e.boss && hasOmen(s, "hunt")) huntTrophy(s, e);
            if (e.trait == "glutton" && e.meals > 0) gluttonSpill(s, e);   // Ненасытная элита: what it swallowed spills out
            if (e.trait == "door") doorFall(s, e);   // Элита-привратница: her doors slam after her
            if (e.trait == "matry") matryFall(s, e);   // Элита-матрёшка: the last of her
            if (e.trait == "tabor") taborFall(s, e);   // Элита с бубном: the crowd loses the time
            if (e.trait == "leech" && e.sipXp > 0) leechSpill(s, e);   // Элита-пиявка: what it drank spills out, and more
            if (e.boss) { s.bossKills++; markRun(s, "down"); }
          } else if (s.rng() < CONFIG.potionChance * chMod(s, "potions", 1, (a, v) => a * v)) {
            s.pickups.Add(new Pickup { kind = "potion", x = e.x, y = e.y });
          } else if (s.rng() < CONFIG.magnetChance) {
            s.pickups.Add(new Pickup { kind = "magnet", x = e.x, y = e.y });
          }
          bool apart = ENEMIES[e.type].plates && helmFall(s, e);   // Ржавый латник: falls apart, his helmet rolls aside
          if (!tame && !e.baked && !e.jinHis && !home) addFx(s, new Fx { type = "die", how = e.swallowed ? "sink" : null, apart = apart, x = e.x, y = e.y, sprite = T(mi) ? mimicSprite(s) : Or(e.spr, ENEMIES[e.type].sprite), flip = s.hero.x < e.x, t = 0, life = e.boss ? 0.8 : e.swallowed ? 0.4 : 0.3, elite = e.elite });   // a funnel's catch goes under
          if (e.elite) addFx(s, new Fx { type = "crown", x = e.x, y = e.y, sprite = Or(e.spr, ENEMIES[e.type].sprite), trait = e.trait, t = 0, life = 0.9 });   // its crown pops off
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = e.r * (e.boss ? 2.5 : 1.4), t = 0, life = e.boss ? 0.7 : 0.4 });
          if (e.boss) {   // a guardian falls: light breaks out of it in its own colour, and the screen flashes
            addFx(s, new Fx { type = "fall", x = e.x, y = e.y, c = Or(ENEMIES[e.type].slam?.ring, "#ffd27a"), t = 0, life = 1.4 });
            addFx(s, new Fx { type = "flash", c = "255,246,220", t = 0, life = 0.08 });
          }
          var col = ENEMY_BLOOD.TryGetValue(e.type, out var bc) ? bc : "#fff";
          for (int i = 0; i < (e.boss ? 24 : 5); i++) {
            var a = s.rng() * PI * 2; var v = 20 + s.rng() * 50;
            addFx(s, new Fx { type = "spark", x = e.x, y = e.y, vx = Cos(a) * v, vy = Sin(a) * v - 20, c = col, t = 0, life = 0.4 + s.rng() * 0.3 });
          }
          var pw = chMod(s, "powder", 0, (a, v) => Max(a, v));   // Пороховая ночь: some of the fallen leave a lit charge
          if (pw > 0 && !e.boss && !e.swallowed && s.rng() < pw) s.hazards.Add(new Hazard { kind = "powder", x = e.x, y = e.y, vx = 0, vy = 0, r = CONFIG.powder.r, dmg = 0, t = 0, life = CONFIG.powder.fuse });
          if (e.restless) s.restlessDown++;   // «Неупокоенные»: a shade laid to rest for good
          else if (!apart && T(s.challenges.Count) && !s.won && restlessOn(s) && restlessOk(e) && s.rng() < CONFIG.restless.chance) restlessQueue(s, e);
          s.events.Add("kill");
        }

        // Beating the Dusk Lord: dawn breaks, every remaining foe fades, bonus gold.
        internal static void winRun(Game s, Foe lord)
        {
          var again = s.won;   // in Вечная ночь the Lord comes back; beating him again clears the field but the night goes on
          s.won = true;
          if (again) s.lordsDown++;
          addGold(s, CONFIG.finale.gold);
          clearHazards(s, s.hero.x, s.hero.y, 1e9);
          s.risers = new List<Riser>(); s.helms = new List<Helm>();
          for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
            if (e == lord || e.dead) continue;
            e.dead = true;
            if (Abs(e.x - s.hero.x) < s.view.w && Abs(e.y - s.hero.y) < s.view.h)
              addFx(s, new Fx { type = "die", how = "fade", x = e.x, y = e.y, sprite = T(ENEMIES[e.type].mimic) ? mimicSprite(s) : ENEMIES[e.type].sprite, flip = s.hero.x < e.x, t = 0, life = 0.6 });
          }
          addFx(s, new Fx { type = "die", x = lord.x, y = lord.y, sprite = ENEMIES[lord.type].sprite, flip = s.hero.x < lord.x, t = 0, life = 1.2 });
          addFx(s, new Fx { type = "ring", x = lord.x, y = lord.y, r = 120, c = "#ffe48a", t = 0, life = 1.2 });
          for (int i = 0; i < 40; i++) {
            var a = s.rng() * PI * 2; var v = 30 + s.rng() * 90;
            addFx(s, new Fx { type = "spark", x = lord.x, y = lord.y, vx = Cos(a) * v, vy = Sin(a) * v - 30, c = T(i % 2) ? "#ffe48a" : "#c58cff", t = 0, life = 0.8 + s.rng() * 0.6 });
          }
          s.events.Add(again ? "lorddown" : "victory"); markRun(s, "lorddown");
        }

        // the colour of a foe's sparks as it falls
        internal static readonly Dictionary<string, string> ENEMY_BLOOD = new Dictionary<string, string> { ["fireman"] = "#f0e8d4", ["mummy"] = "#e8dcc0", ["ermine"] = "#f4f6ff", ["cray"] = "#e8663a", ["lacer"] = "#c9a8dc", ["lode"] = "#8c98b8", ["genie"] = "#b48cf0", ["noon"] = "#ffe08a", ["volkodlak"] = "#b8433a", ["stove"] = "#c8674a", ["mime"] = "#b9d4ff", ["castle"] = "#b8ae98", ["carpet"] = "#e0b04a",
            ["convict"] = "#c9bfa6", ["brooder"] = "#ff7a24", ["bloater"] = "#ff8a3a", ["emberEgg"] = "#ff9a40", ["ringer"] = "#9a72e8",
            ["blower"] = "#d8b06a", ["kikimora"] = "#6f7a3e", ["beaver"] = "#8a5a34", ["bannerman"] = "#f6f0e1", ["shieldman"] = "#bfe8ff",
            ["slime"] = "#7be37f", ["bat"] = "#b07cff", ["skeleton"] = "#f6f0e1", ["wraith"] = "#9fe8ff", ["troll"] = "#9aa85a",
            ["golem"] = "#b8b8c8", ["ooze"] = "#c58cff", ["shaman"] = "#8fd16a", ["boar"] = "#b07a4a", ["frostling"] = "#e6f2ff",
            ["wolf"] = "#c0c8de", ["wisp"] = "#9fe8ff", ["icegolem"] = "#b9efff", ["cinder"] = "#ffa030", ["beetle"] = "#ff7a24",
            ["imp"] = "#d24434", ["ashgolem"] = "#ffb24a", ["magpie"] = "#e8eef8", ["mudling"] = "#8a9a4a", ["gnat"] = "#c8c8a0",
            ["toad"] = "#9ac45a", ["drowned"] = "#7aa890", ["boggolem"] = "#6a8a3a", ["rootling"] = "#b88a5c", ["sandling"] = "#d0aa6e",
            ["scorpion"] = "#c0a040", ["sandgolem"] = "#e0b870", ["vole"] = "#9a7a5a", ["goose"] = "#f4f0e4", ["locust"] = "#a8c850", ["rook"] = "#3a3440", ["sheafman"] = "#e0c060", ["strawgolem"] = "#e8c870", ["shardling"] = "#c8a8ff", ["gemeater"] = "#93d2ff", ["miner"] = "#f6f0e1",
            ["crystalgolem"] = "#c8a8ff", ["rat"] = "#8a6a5a", ["archer"] = "#f6f0e1", ["armored"] = "#c8b8a0", ["irongolem"] = "#c8d0e4",
            ["necro"] = "#9dff6a", ["worm"] = "#ff7a24", ["yeti"] = "#dde7f6", ["angler"] = "#4a7462", ["mimic"] = "#ffd27a"
        };
        internal const double Infinity = double.PositiveInfinity;

        // Вечная ночь: after the win the player may stay. The night turns crimson, swarms, elites and guardians
        // come back, everything keeps growing on the same curves, and the Lord returns every CONFIG.endless.lordEvery.
        public static bool enterEndless(Game s)
        {
          if (!s.won || s.endless) return false;
          s.endless = true; s.over = false; s.endlessFrom = s.t;
          s.nextSwarm = s.t + CONFIG.endless.swarmIn; s.nextElite = s.t + CONFIG.endless.eliteIn;
          s.nextBoss = s.t + CONFIG.endless.bossIn; s.nextLord = s.t + CONFIG.endless.lordEvery;
          s.events.Add("endless");
          return true;
        }

    }
}
