// core.js: Горшочек каши (C362): kasDone, kasReach, kasIn, kasFit, kasSoft, kasTake, kasStop, kasDrag, kasBoom, kasEat, kasSpill, kasSystem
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
        // ---------- Горшочек каши: a pot that cooks by itself till it is told to stop ----------
        // `s.kas`: the pots, each { id, x, y, st, t, q, R, on, blub, ate, n, seed }: st 'boil' (t s on the fire) | 'suck' (the porridge runs back into it) | 'done' (it
        // has spat; the bowl) | 'over' (it has boiled over), t how long in it, q how well done it was told to stop (0 … 1), R how far the porridge reached then,
        // on: he has been away from it, blub s to the next bubble, n foes dragged in, lureR … lured as a rune's (runeLures). `x`, `y`: its foot on the ground
        internal static double kasDone(KasPot k) => Min(1, k.t / CONFIG.props.kasha.t);   // how well done, while it boils
        internal static double kasReach(KasPot k) {   // how far its porridge lies now
          var C = CONFIG.props.kasha; var O = C.over;
          if (k.st == "boil") return C.r[0] + (C.r[1] - C.r[0]) * Sqrt(kasDone(k));
          if (k.st == "suck") return Max(0, k.R * (1 - Pow(Min(1, k.t / C.pull), 1.6)));
          if (k.st == "over") return k.t > O.t - 0.5 ? 0 : k.R + (O.r - k.R) * Min(1, k.t / 0.4);
          return 0;
        }
        internal static bool kasIn(Game s, double x, double y) { double sq = CONFIG.props.kasha.squash; foreach (var k in s.kas) { double R = kasReach(k); if (R > 4 && Hypot(x - k.x, (y - k.y) / sq) < R) return true; } return false; }
        static bool kasFit(Foe e) { if (!mitFit(e)) return false; var D = ENEMIES[e.type]; return !T(D.@float) && !T(D.wobble) && !T(D.dive) && !T(D.ghost); }   // whom it drags along: a plain foe on foot
        internal static bool kasSoft(Game s, Foe e) {   // a plain foe standing in it while it boils, or dragged along as it runs back: weapons hardly reach him
          if (e.elite || e.boss) return false;
          double sq = CONFIG.props.kasha.squash;
          foreach (var k in s.kas) if (k.st == "suck" ? e.kasId == k.id : k.st == "boil" && Hypot(e.x - k.x, (e.y + e.r * 0.6 - k.y) / sq) < kasReach(k)) return true;
          return false;
        }
        internal static void kasTake(Game s, Pickup p) {
          s.kas.Add(new KasPot { id = ++s.kasN, x = p.x, y = p.y + CONFIG.bog.foot, st = "boil", t = 0, q = 0, R = 0, on = false, blub = 0.5, ate = false, n = 0, seed = s.kasN * 37 % 97 / 97 });
          s.events.Add("kastake");
        }
        static void kasStop(Game s, KasPot k, CfgPropsKasha C) {   // «Горшочек, не вари!»
          var h = s.hero; double left = C.t - k.t;
          k.q = kasDone(k); k.R = kasReach(k); k.st = "suck"; k.t = 0;
          s.kasStops++; if (left <= C.late) s.kasLate++;
          h.iframes = Max(h.iframes, C.pull + C.safe); s.kasSafe = s.t + C.pull + C.safe;
          s.events.Add("kasstop");
        }
        static void kasDrag(Game s, KasPot k, CfgPropsKasha C, double dt) {   // the porridge runs back, and whoever stands in it with it
          forEnemiesNear(s, k.x, k.y, k.R + 12, e => {
            if (!kasFit(e)) return;
            double dx = k.x - e.x, dy = k.y - e.y - e.r * 0.6, d = Hypot(dx, dy / C.squash);
            if (d > k.R || d < C.near) return;
            if (e.kasId != k.id) { foreach (var o in s.kas) if (o.st == "suck" && o.id == e.kasId) return; e.kasId = k.id; k.n++; s.kasHeld++; }   // two pots don't tear one foe apart
            double m = Min(1 - C.near / d, C.drag * dt / d); e.x += dx * m; e.y += dy * m;
            e.dazeT = Max(Or(e.dazeT, 0), 0.15);
          });
        }
        static void kasBoom(Game s, KasPot k, CfgPropsKasha C) {   // and out again with it all
          var B = C.boom; Func<double[], double> mix = v => v[0] + (v[1] - v[0]) * k.q; var near = new List<Foe>(); var src = s.dmgSrc; double k0 = s.kills;
          forEnemiesNear(s, k.x, k.y, B.r + 14, e => { if (mitFair(e) && Hypot(e.x - k.x, (e.y + e.r * 0.6 - k.y) / C.squash) < B.r + e.r * 0.5) near.Add(e); });
          s.dmgSrc = null;   // not a weapon: stays out of the damage report
          foreach (var e in near) {
            if (e.dead) continue;
            double dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, l = Hypot(dx, dy), a = l > 2 ? 0 : e.id * 2.4, nx = l > 2 ? dx / l : Cos(a), ny = l > 2 ? dy / l : Sin(a);
            damageEnemy(s, e, e.boss ? e.maxHp * mix(B.boss) : e.elite ? e.maxHp * mix(B.elite) : mix(B.dmg) * enemyHpMul(s) + e.maxHp * mix(B.part), nx, ny, e.boss ? 0 : B.kb);
            if (!e.dead && !e.boss) e.dazeT = Max(Or(e.dazeT, 0), B.daze * (e.elite ? 0.5 : 1));
          }
          s.dmgSrc = src; s.kasHits += near.Count; s.kasKills += s.kills - k0; s.kasBest = Max(s.kasBest, k.n);
          k.st = "done"; k.t = 0;
          if (k.q >= C.ripe) for (int i = 0; i < C.coins; i++) {
            double a = (i + 0.5) / C.coins * PI * 2 + k.seed * 6, v = C.gold[0] + Floor(bogHash(s.bogSeed, 7900 + k.id, i) * (C.gold[1] - C.gold[0] + 1));
            s.pickups.Add(new Pickup { kind = "coin", x = k.x + Cos(a) * 26, y = k.y - CONFIG.bog.foot + Sin(a) * 18, v = v }); s.kasGold += v;
          }
          if (k.q >= C.ripe) for (int i = 0; i < C.seeds; i++) { double a = i / C.seeds * PI * 2 + k.seed * 6; dropGem(s, k.x + Cos(a) * 38, k.y - CONFIG.bog.foot + Sin(a) * 27, C.gem); }
          addFx(s, new Fx { type = "kasboom", x = k.x, y = k.y, r = B.r, n = near.Count, v = k.q, seed = k.id * 7 % 97, t = 0, life = 0.8 });
          s.events.Add(k.q >= C.ripe ? "kasboom1" : "kasboom0");
        }
        static void kasEat(Game s, KasPot k, CfgPropsKasha C) {   // a bowl for him
          var h = s.hero; k.ate = true;
          if (h.hp <= 0) return;
          if (chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + C.heal[0] + (C.heal[1] - C.heal[0]) * k.q); s.kasAte += h.hp - was; }   // «Без зелий» holds here too
          if (hungerOn(s)) feedHero(s, CONFIG.hut.food);
          if (k.q >= C.ripe) { s.kasMight = C.strong; recalcStats(s); }
          addFx(s, new Fx { type = "kaseat", x = h.x, y = h.y, n = k.q >= C.ripe ? 1 : 0, t = 0, life = 0.9 });
          s.events.Add(k.q >= C.ripe ? "kaseat" : "kasraw");
        }
        static void kasSpill(Game s, KasPot k, CfgPropsKasha C) {   // boiled over: they have eaten their fill
          s.kasOver++;
          forEnemiesNear(s, k.x, k.y, k.R + 12, e => { if (!kasFit(e) || !(e.hp < e.maxHp) || Hypot(e.x - k.x, (e.y + e.r * 0.6 - k.y) / C.squash) > k.R) return; e.hp = e.maxHp; s.kasFed++; addFx(s, new Fx { type = "kasfed", x = e.x, y = e.y, t = 0, life = 0.8 }); });
          s.events.Add("kasover");
        }
        internal static void kasSystem(Game s, double dt) {
          var C = CONFIG.props.kasha; var h = s.hero;
          if (s.kasMight > 0 && (s.kasMight -= dt) <= 0) { s.kasMight = 0; recalcStats(s); s.events.Add("kasweak"); }
          foreach (var k in s.kas) {
            double t0 = k.t; k.t += dt;
            if (k.st == "suck") { kasDrag(s, k, C, dt); if (k.t >= C.pull) kasBoom(s, k, C); continue; }
            if (k.st == "done") { if (!k.ate && k.t >= C.eat) kasEat(s, k, C); continue; }
            if (k.st == "over") continue;
            double d = Hypot(h.x - k.x, (h.y + CONFIG.bog.foot - k.y) / C.squash);
            if (!k.on && d > C.@out) k.on = true;
            if ((k.blub -= dt) <= 0) { k.blub = 1 - 0.6 * kasDone(k); if (d < 150) s.events.Add("kasblub" + (int)(Floor(k.t * 7) % 3)); }
            if (t0 < C.t * C.ripe && k.t >= C.t * C.ripe) s.events.Add("kasripe");
            if (k.t > C.t - C.late && Floor(t0 / 0.3) != Floor(k.t / 0.3)) s.events.Add("kaslid");   // the lid rattles
            if (k.on && k.t >= C.first && d < C.grab && h.fly == null && h.hp > 0 && !s.over) { kasStop(s, k, C); continue; }
            if (k.t >= C.t || s.over) { k.R = kasReach(k); k.q = 1; k.st = "over"; k.t = 0; if (!s.over) kasSpill(s, k, C); }
          }
          Predicate<KasPot> stays = k => k.t < (k.st == "done" ? C.done : k.st == "over" ? C.over.t : 1e9);
          if (!s.kas.TrueForAll(stays)) s.kas = s.kas.FindAll(stays);
        }
    }
}
