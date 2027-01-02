// core.js: Рубаха наизнанку (C418): rubOn, rubFit, rubFair, rubHit, rubCuff, rubBlow, rubTurn, rubHold, rubShake, insideStep
using System;
using System.Collections.Generic;
using System.Linq;
using static Twilight.Core.Config;
using static Twilight.Core.JsMath;
using static Twilight.Core.Js;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    public static partial class Sim
    {
        // ---------- Рубаха наизнанку: he is to be beaten, but the cuffs are inside out as well ----------
        // `s.rub` (see Shirt in State.cs): st 'rest' → 'turn' (over his head) → 'on' (inside out) → 'rest'. On a foe: `e.rubT` how long it has been inside out (0: it is not), `e.rubX`, `e.rubY` where it runs, back first, `e.rubC` s till it looks anew,
        // `e.rubH` till when it is not cuffed again
        internal static bool rubOn(Game s) => s.rub != null && s.rub.st != "rest";
        internal static bool rubFit(Foe e) => combFit(e) && !(e.depT > 0) && !(e.frogT > 0) && !(e.rubT > 0);   // whom it turns inside out
        static bool rubFair(Foe e) => craneFair(e) && !(e.rubT > 0) && e.hurl == null && e.lasso == null;   // whom those cuff
        static void rubHit(Game s, Foe e, double dmg, double part, double kb, double elite, double boss, double nx, double ny) {   // one blow: not a weapon's
          var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = null;
          damageEnemy(s, e, e.boss ? e.maxHp * boss : e.elite ? e.maxHp * elite : dmg * enemyHpMul(s) + e.maxHp * part, nx, ny, e.boss ? 0 : e.elite ? kb * 0.4 : kb);
          s.dmgSrc = src; s.rubKills += s.kills - k0;
        }
        static void rubCuff(Game s, Shirt k, double x, double y) {   // a cuff: it does him good
          var C = CONFIG.omen.inside; var h = s.hero; k.n++; k.pt = s.t; s.rubCuffs++; s.rubBest = Max(s.rubBest, k.n);
          if (k.h < C.cap && h.hp < h.maxHp && chMod(s, "potions", 1, (a, v) => a * v) > 0) { double was = h.hp; h.hp = Min(h.maxHp, h.hp + Min(C.heal, C.cap - k.h)); k.h += h.hp - was; s.rubHeal += h.hp - was; }
          addFx(s, new Fx { type = "rubcuff", x = h.x, y = h.y, a = Atan2(y - h.y, x - h.x), k = k.n, t = 0, life = 0.45 });
          if (s.t - k.snd > 0.06) { k.snd = s.t; s.events.Add("rubcuff" + JsNum.ToString(k.n % 3)); }
        }
        static void rubBlow(Game s, double x, double y) {   // from hurtHero: a blow of one who stays as it is
          var k = s.rub; if (k.st != "on" || s.t - k.sl < CONFIG.omen.inside.gap) return;
          k.sl = s.t; rubCuff(s, k, double.IsNaN(x) ? s.hero.x + 1 : x, double.IsNaN(y) ? s.hero.y : y);
        }
        static void rubTurn(Game s, Shirt k, Foe e) {   // it touched him
          var h = s.hero; double dx = e.x - h.x, dy = e.y - h.y, d = Hypot(dx, dy);
          e.rubT = 1e-6; e.rubX = d > 0.5 ? dx / d : 1; e.rubY = d > 0.5 ? dy / d : 0; e.rubC = 0.12; e.state = null; e.kbx = e.kby = 0; s.rubTurned++;
          addFx(s, new Fx { type = "rubturn", x = e.x, y = e.y, r = e.r, t = 0, life = 0.35 }); rubCuff(s, k, e.x, e.y);
        }
        static void rubHold(Game s, Foe e, double dt) {   // inside out: back first at its own kind
          var C = CONFIG.omen.inside; var F = C.foe; var B = C.bash; var k = s.rub; var h = s.hero;
          if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          if (e.stepCd > 0) e.stepCd -= dt;
          if (e.jinxT > 0) e.jinxT -= dt;
          e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
          if (k == null || k.st != "on") { e.rubT = 0; return; }
          if (s.freezeT > 0) return;   // Ледяная печать
          e.rubT += dt; e.phase += dt * 9;
          if ((e.rubC -= dt) <= 0) {   // whom next?
            e.rubC = F.again; Foe b = null; double bd = F.seek;
            forEnemiesNear(s, e.x, e.y, F.seek, o => { if (o == e || !rubFair(o) || o.rubH > s.t) return; double d = Hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; b = o; } });
            if (b != null) { double q = Or(bd, 1); e.rubX = (b.x - e.x) / q; e.rubY = (b.y - e.y) / q; }
            else { double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), g = e.id % 2 != 0 ? 1 : -1, q = d > 60 ? -0.6 : 0.4; e.rubX = -dy / d * g + dx / d * q; e.rubY = dx / d * g + dy / d * q; }   // nobody: rings round him
          }
          double v = F.v * (e.elite ? 0.7 : 1) * dt; var L = new List<Foe>(); e.x += e.rubX * v; e.y += e.rubY * v;
          forEnemiesNear(s, e.x, e.y, e.r + 14, o => { if (o != e && rubFair(o) && !(o.rubH > s.t) && Hypot(o.x - e.x, o.y - e.y) < (e.r + o.r) * 0.8 + 1) L.Add(o); });
          foreach (var o in L) {
            if (o.dead) continue; o.rubH = s.t + B.every; s.rubHits++; e.rubC = Min(e.rubC, 0.1); rubHit(s, o, B.dmg, B.part, B.kb, B.elite, B.boss, e.rubX, e.rubY);
            addFx(s, new Fx { type = "rubbash", x = (e.x + o.x) / 2, y = (e.y + o.y) / 2, k = o.id % 4, t = 0, life = 0.3 }); if (s.t - k.snd > 0.06) { k.snd = s.t; s.events.Add("rubbash" + JsNum.ToString(o.id % 3)); }
          }
        }
        static void rubShake(Game s, Shirt k, CfgOmenInside C) {   // right side out again: he, they, and the dust
          var h = s.hero; bool own = k.n < C.due; double R = Min(C.crack.most, C.crack.r + C.crack.per * k.n); var L = s.enemies.Where(e => e.rubT > 0 && !e.dead).ToList(); var O = new List<Foe>();
          if (!own) forEnemiesNear(s, h.x, h.y, R + 14, e => { if (rubFair(e) && Hypot(e.x - h.x, e.y - h.y) < R + e.r * 0.5) O.Add(e); });
          k.st = "rest"; k.t = 0; k.at = s.t + C.every; k.wt = s.t; k.w = own ? 0 : R; s.rubShook += O.Count;
          if (own) { s.rubOwn++; addFx(s, new Fx { type = "rubown", x = h.x, y = h.y, k = C.due - k.n, t = 0, life = 0.7 }); s.events.Add("rubown"); hurtHero(s, C.own * (C.due - k.n), "rub", h.x, h.y - 1); }   // foretold is foretold
          else { h.iframes = Max(h.iframes, C.crack.safe); addFx(s, new Fx { type = "rubshake", x = h.x, y = h.y, r = R, k = k.n, t = 0, life = 0.6 }); s.events.Add("rubshake"); }
          foreach (var e in L) { double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1); e.rubT = 0; e.stateT = 0; e.dazeT = Max(Or(e.dazeT, 0), C.snap.daze); addFx(s, new Fx { type = "rubsnap", x = e.x, y = e.y, r = e.r, t = 0, life = 0.4 }); rubHit(s, e, C.snap.dmg, C.snap.part, C.snap.kb, C.snap.elite, 0, dx / d, dy / d); }
          foreach (var e in O) { if (e.dead) continue; double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1); rubHit(s, e, C.crack.dmg, C.crack.part, C.crack.kb, C.crack.elite, C.crack.boss, dx / d, dy / d); }
          if (L.Count > 0) s.events.Add("rubsnap");
        }
        static void insideStep(Game s, double dt) {
          var C = CONFIG.omen.inside; var k = s.rub; var h = s.hero; if (h.hp <= 0) return; k.t += dt;
          if (k.st == "rest") {
            if (s.t < k.at) return;
            int n = 0; forEnemiesNear(s, h.x, h.y, C.sees, e => { if (rubFit(e) && Hypot(e.x - h.x, e.y - h.y) < C.sees) n++; });
            if (n < C.need || slmSafe(s) || slmBusy(s)) { k.at = s.t + 0.5; return; }
            k.st = "turn"; k.t = 0; k.id++; k.n = 0; k.h = 0; s.rubN++; s.events.Add("rubturn"); return;
          }
          if (k.st == "turn") { if (k.t >= C.turn) { k.st = "on"; k.t = 0; s.events.Add("rubon"); } return; }
          if (k.t >= C.on) { rubShake(s, k, C); return; }
          if (s.freezeT > 0) return;
          var L = new List<Foe>();
          forEnemiesNear(s, h.x, h.y, C.call, e => {
            if (!rubFit(e)) return; double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy);
            if (d < e.r + h.r + C.touch) { L.Add(e); return; }
            if (!e.elite && !(e.dazeT > 0) && d < C.call) { double v = Min(d, C.rush * dt) / d; e.x += dx * v; e.y += dy * v; }   // they can't wait
          });
          if (h.fly == null) foreach (var e in L) rubTurn(s, k, e);
        }
    }
}
