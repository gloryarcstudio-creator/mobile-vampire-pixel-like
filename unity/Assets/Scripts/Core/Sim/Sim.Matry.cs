// core.js: Элита-матрёшка (C313): matryDress, matryOpen, matryLeap, huskFit, matrySystem, huskOn, huskWalk, huskHit, huskOff, huskBurst, matryFall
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
        // Элита-матрёшка: e.matN is how many shells she still has on. matryDress sizes her up for the doll she is down to
        static void matryDress(Foe e, TraitDef Tr)
        {
          int k = (int)(Tr.n - e.matN);
          e.hp = e.maxHp = e.matHp * Tr.part[k]; e.r = e.matR * Tr.big[k]; e.grow = Tr.big[k]; e.dmg = e.matDmg * Tr.bite[k];
          e.speed = Min(e.matSp * Tr.pace[k], CONFIG.hero.speed * Tr.cap);
        }
        // a doll down to nothing: her shell falls open where she stood and the next one leaps out of it, out of reach till she lands
        static void matryOpen(Game s, Foe e)
        {
          var Tr = CONFIG.elite.traits["matry"]; var h = s.hero; double lv = Tr.n - e.matN, dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1), L = Max(0, Min(Tr.leap, d - Tr.clear));
          s.matOpens++; e.matN--; matryDress(e, Tr);
          s.husks.Add(new Husk { id = s.nextId++, x = e.x, y = e.y, lv = lv, t = 0, of = e.id, xp = e.xp * Tr.gem, who = 0 });
          e.matT = Tr.air; e.matX = e.x; e.matY = e.y; e.matTx = e.x + dx / d * L; e.matTy = e.y + dy / d * L; e.under = true;
          e.kbx = e.kby = 0; e.state = null; e.spr = null; e.lasso = null; e.jigT = 0; e.gazeT = 0; e.quiltN = 0;   // nothing that held the shell holds her
          e.burnT = 0; e.psnT = 0; e.slowT = 0; e.trapT = 0; e.dazeT = 0; e.fearT = 0; e.lshadeT = 0; e.swimT = 0; e.jinxT = 0; e.flash = 0;
          addFx(s, new Fx { type = "matopen", x = e.x, y = e.y, lv = lv, seed = e.id % 97, t = 0, life = 0.6 });
          s.events.Add("matopen" + JsNum.ToString(lv));
        }
        static void matryLeap(Game s, Foe e, double dt)
        {
          var Tr = CONFIG.elite.traits["matry"];
          e.matT = Max(0, e.matT - dt);
          double k = 1 - e.matT / Tr.air;
          e.x = e.matX + (e.matTx - e.matX) * k; e.y = e.matY + (e.matTy - e.matY) * k; e.kbx = e.kby = 0;
          if (e.matT > 0) return;
          e.under = false;
          addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.7, r = 5, t = 0, life = 0.35 });
          s.events.Add(e.matN > 0 ? "matland" : "matlast");
        }
        // who climbs into an empty shell: a plain walker in the open with nothing else on its mind
        static bool huskFit(Foe o) => edible(o) && !T(o.state) && o.hurl == null && o.lasso == null && !T(o.ride) && o.thrall == null && o.lost == null && !o.calm && !T(o.den) && !(o.trapT > 0) && !(o.fearT > 0) && !(o.dazeT > 0) && !(o.jigT > 0) && !(o.gazeT > 0) && matryable(ENEMIES[o.type]);
        static void huskDrop(Game s)   // the shells marked `gone` go, and whoever was after one forgets it
        {
          foreach (var e in s.enemies) if (e.huskTo > 0 && s.husks.Any(k => k.gone && k.id == e.huskTo)) e.huskTo = 0;
          s.husks = s.husks.Where(k => !k.gone).ToList();
        }
        static void matrySystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["matry"]; var h = s.hero; double farX = s.view.w * 0.9, farY = s.view.h * 0.9;
          bool gone = false;
          foreach (var k in s.husks) {
            k.t += dt;
            double dx = k.x - h.x, dy = k.y - (h.y + CONFIG.bog.foot);
            if (k.t >= Tr.young && h.fly == null && Hypot(dx, dy) < h.r + Tr.tread) {   // his foot
              k.gone = gone = true; s.matFoot++;
              for (int i = 0; i < 3; i++) { double a = i / 3.0 * PI * 2 + 0.5; dropGem(s, k.x + Cos(a) * 7, k.y + Sin(a) * 5, k.xp / 3); }
              s.huskQ.Add(new HuskBurst { x = k.x, y = k.y, lv = k.lv, t = 0, how = "foot" });
              continue;
            }
            if (k.t >= Tr.lie || Abs(dx) > farX || Abs(dy) > farY) { k.gone = gone = true; if (k.t >= Tr.lie) addFx(s, new Fx { type = "matfade", x = k.x, y = k.y, lv = k.lv, t = 0, life = 0.5 }); continue; }
            if (k.t < Tr.wait || s.freezeT > 0) continue;
            var o = k.who > 0 ? s.enemies.Find(q => q.id == k.who) : null;
            if (k.who > 0 && (o == null || !huskFit(o) || Hypot(o.x - k.x, o.y - k.y) > Tr.call * 1.5)) { if (o != null) o.huskTo = 0; o = null; k.who = 0; }
            if (o == null) {
              double bd = Tr.call; Foe near = null;
              forEnemiesNear(s, k.x, k.y, Tr.call, q => { if (q.huskTo > 0 || !huskFit(q)) return true; double d = Hypot(q.x - k.x, q.y - k.y); if (d < bd) { bd = d; near = q; } return true; });
              o = near;
              if (o == null) continue;
              k.who = o.id; o.huskTo = k.id;
            }
            if (Hypot(o.x - k.x, o.y - k.y) < Tr.into) { k.gone = gone = true; huskOn(s, o, k); }
          }
          if (gone) huskDrop(s);
          if (s.huskQ.Count == 0) return;
          for (int i = 0; i < s.huskQ.Count; i++) { var q = s.huskQ[i]; if ((q.t -= dt) <= 0) { q.gone = true; huskBurst(s, q); } }
          s.huskQ = s.huskQ.Where(q => !q.gone).ToList();
        }
        static void huskOn(Game s, Foe o, Husk k)   // in it climbs, and slams the lid
        {
          var Tr = CONFIG.elite.traits["matry"]; int lv = (int)k.lv;
          o.huskTo = 0; o.huskHp = o.huskMax = o.maxHp * Tr.shell[lv]; o.huskL = k.lv; o.huskOf = k.of; o.huskR = o.r; o.r = Max(o.r, Tr.size[lv]); o.huskAt = s.t;
          o.x = k.x; o.y = k.y; o.kbx = o.kby = 0; s.matIn++;
          addFx(s, new Fx { type = "puff", x = k.x, y = k.y + 5, r = 5, t = 0, life = 0.3 });
          s.events.Add("matshut");
        }
        // making for the shell, or already inside it: it just walks, whatever else its kind can do
        static (double, double) huskWalk(Game s, Foe e, double vx, double vy, double spd)
        {
          if (!(e.huskTo > 0)) return (vx, vy);
          var k = s.husks.Find(q => q.id == e.huskTo);
          if (k == null) { e.huskTo = 0; return (vx, vy); }
          double dx = k.x - e.x, dy = k.y - e.y, d = Or(Hypot(dx, dy), 1), v = spd * CONFIG.elite.traits["matry"].rush;
          e.cdx = dx / d; e.cdy = dy / d;
          return (dx / d * v, dy / d * v);
        }
        // a blow on a foe in a shell: the wood takes it all, and breaks when it can take no more
        static void huskHit(Game s, Foe e, double dmg, double nx, double ny, double kb, bool crit)
        {
          bool tick = s.softHit;
          if (T(s.dmgSrc)) s.dmgBy[s.dmgSrc] = Or(s.dmgBy[s.dmgSrc], 0) + Min(dmg, e.huskHp);
          e.huskHp -= dmg;
          if (!tick || !(e.flash > 0)) { e.flash = 0.1; e.soft = tick; }
          if (T(kb)) { e.kbx += nx * kb * 0.5; e.kby += ny * kb * 0.5; }
          if (!tick || !tickNum(s, e, dmg, crit)) { var f = new Fx { type = "num", x = e.x, y = e.y - e.r - 6, v = dmg, crit = crit && !tick, plate = true, t = 0, life = 0.6 }; if (tick) { f.foe = e.id; f.tick = true; f.hot = 0; } addFx(s, f); }
          s.events.Add("matknock");
          if (e.huskHp <= 0) huskOff(s, e, 0);
        }
        static void huskOff(Game s, Foe e, double wait)   // the shell comes off it in splinters and it stands there dazed
        {
          e.huskHp = 0; e.r = e.huskR; e.dazeT = Max(Or(e.dazeT, 0), CONFIG.elite.traits["matry"].daze); s.matBroke++;
          s.huskQ.Add(new HuskBurst { x = e.x, y = e.y, lv = e.huskL, t = wait, how = "off", id = e.id });
        }
        static void huskBurst(Game s, HuskBurst q)   // a shell in splinters strikes everyone round it but the one it came off
        {
          var Tr = CONFIG.elite.traits["matry"]; var src = s.dmgSrc; double k0 = s.kills; var hit = new List<Foe>();
          forEnemiesNear(s, q.x, q.y, Tr.burst + 8, o => { if (o.id != q.id && toyHits(o) && !(o.huskHp > 0) && Hypot(o.x - q.x, o.y - q.y) < Tr.burst + o.r) hit.Add(o); return true; });
          s.dmgSrc = null; s.matBursts++;
          foreach (var o in hit) {
            if (o.dead) continue;
            double dx = o.x - q.x, dy = o.y - q.y, d = Or(Hypot(dx, dy), 1);
            s.matHits++; damageEnemy(s, o, Max(Tr.dmg, o.maxHp * Tr.foe), dx / d, dy / d, Tr.kb);
          }
          s.dmgSrc = src; s.matKills += s.kills - k0;
          addFx(s, new Fx { type = "matburst", x = q.x, y = q.y, lv = q.lv, r = Tr.burst, seed = Floor(Abs(q.x * 7 + q.y * 13)) % 97, t = 0, life = 0.7 });
          s.events.Add(q.how == "foot" ? "mattread" : "matburst");
        }
        static void matryFall(Game s, Foe e)   // the last of her: every shell of hers goes, one after another
        {
          var Tr = CONFIG.elite.traits["matry"];
          double n = 0;
          s.matFelled++;
          foreach (var k in s.husks) if (k.of == e.id) { k.t = Tr.lie; k.gone = true; s.huskQ.Add(new HuskBurst { x = k.x, y = k.y, lv = k.lv, t = Tr.fuse * ++n, how = "fall" }); }
          foreach (var o in s.enemies) if (!o.dead && o.huskHp > 0 && o.huskOf == e.id) huskOff(s, o, Tr.fuse * ++n);
          if (s.husks.Any(k => k.gone)) huskDrop(s);
        }
    }
}
