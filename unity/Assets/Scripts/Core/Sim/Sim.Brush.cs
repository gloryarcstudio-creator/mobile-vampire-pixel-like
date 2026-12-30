// core.js: Элита-рисовальщица (C385): brsStep, brsSystem, brsWipe, brsBlind, brsRise, brsFlatten, brsAct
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
        // Элита-рисовальщица. s.brsMen: the pictures on the ground (BrsMan in State.cs). e.brsSt: "" | "paint" while any of hers lie about | "flat" she is one herself; e.brsCd: s till she paints again; e.brsW: how many of
        // these he has smeared; e.brsK: s she lies flat yet; e.brsR: how much of her health is rubbed out, e.brsA: of it not dealt yet; e.brsX, e.brsY: where the hero was a step ago. One that got up is a skeleton with
        // e.brs: its colour + 1; one with paint in its eyes has e.brsE: s.t till when, e.brsC: which colour
        static void brsStep(Game s, Foe e, TraitDef Tr, double dt)
        {
          var h = s.hero;
          if (e.brsSt == "paint") {
            foreach (var m in s.brsMen) if (m.of == e.id) return;
            if (e.brsW >= Tr.n && !lapBusy(e) && !T(e.state)) brsFlatten(s, e, Tr); else if (e.brsW < Tr.n) { e.brsSt = ""; e.brsCd = Tr.every; }
            return;
          }
          if ((e.brsCd -= dt) > 0) return;
          if (lapBusy(e) || T(e.state) || h.hp <= 0 || T(h.fly) || s.over || Hypot(h.x - e.x, h.y - e.y) > Tr.far || !inSight(s, e) || s.brsMen.Count > 0 || brsAbout(s) + Tr.n > Tr.most) { e.brsCd = Tr.retry; return; }
          double a = Atan2(e.y - h.y, e.x - h.x), w = e.id % 2 != 0 ? 1 : -1;
          for (int i = 0; i < Tr.n; i++) { double b = a + w * (i - 1) * PI * 2 / Tr.n; s.brsMen.Add(new BrsMan { id = s.nextId++, of = e.id, n = i, k = (s.brsGo + i) % 3, x = h.x + Cos(b) * Tr.ring, y = h.y + Sin(b) * Tr.ring, t = -i * Tr.line }); }
          e.brsSt = "paint"; e.brsW = 0; s.brsGo++; s.brsMade += Tr.n;
          s.events.Add("brsgo");
        }
        static double brsAbout(Game s) { double n = 0; foreach (var o in s.enemies) if (T(o.brs) && !o.dead) n++; return n; }
        static void brsSystem(Game s, double dt)
        {
          var Tr = CONFIG.elite.traits["brush"]; var h = s.hero;
          if (s.brsFeet > 0) {   // he leaves footprints, now the left one, now the right
            double x = h.x - s.brsFx, y = h.y - s.brsFy, d = Hypot(x, y);
            if (d >= 6) { double q = s.brsFeet % 2 != 0 ? 2 : -2; if (d < 14 && !T(h.fly)) { addFx(s, new Fx { type = "brsfoot", x = h.x - y / d * q, y = h.y + x / d * q, k = s.brsFk, t = 0, life = 2.4 }); s.brsFeet--; } s.brsFx = h.x; s.brsFy = h.y; }
          }
          foreach (var m in s.brsMen) {
            Foe o = null; foreach (var e in s.enemies) if (e.id == m.of && !e.dead) { o = e; break; }
            double was = m.t;
            m.t += dt;
            if (o == null) { m.gone = true; if (m.t > 0) addFx(s, new Fx { type = "brsrun", x = m.x, y = m.y, k = m.k, r = Min(1, m.t / Tr.line), t = 0, life = 0.6 }); continue; }   // she is felled: the paint runs
            if (was <= 0 && m.t > 0) s.events.Add("brsline" + (int)(m.n % 3));
            if (m.t <= 0) continue;
            if (!T(h.fly) && h.hp > 0 && Hypot(h.x - m.x, h.y - m.y) < Tr.w) { brsWipe(s, o, Tr, m); continue; }
            if (m.t >= Tr.line + Tr.dry) brsRise(s, Tr, m);
          }
          s.brsMen = s.brsMen.FindAll(m => !m.gone);
        }
        static void brsWipe(Game s, Foe e, TraitDef Tr, BrsMan m)   // right through the wet paint
        {
          var h = s.hero;
          m.gone = true; e.brsW++; s.brsWiped++;
          addFx(s, new Fx { type = "brsblot", x = m.x, y = m.y, k = m.k, n = e.brsW, r = Tr.blot, seed = m.id % 97, t = 0, life = 0.7 });
          addFx(s, new Fx { type = "brsmark", x = m.x, y = m.y, k = m.k, seed = m.id % 97, tx = h.dirX, ty = h.dirY, t = 0, life = 4.5 });
          s.brsFeet = 10; s.brsFk = m.k; s.brsFx = h.x; s.brsFy = h.y;
          s.events.Add("brswipe" + (int)Min(2, e.brsW - 1));
          brsBlind(s, e, m.x, m.y, Tr.blot, Tr.blind, m.k);
        }
        static void brsBlind(Game s, Foe e, double x, double y, double r, double t, double c) { forEnemiesNear(s, x, y, r + 14, o => { if (o != e && toyHits(o) && Hypot(o.x - x, o.y - y) < r + o.r) { o.dazeT = Max(Or(o.dazeT, 0), t); o.brsE = s.t + t; o.brsC = c < 0 ? o.id % 3 : c; } }); }
        static void brsRise(Game s, TraitDef Tr, BrsMan m)   // dry: up he gets
        {
          m.gone = true; if (s.enemies.Count >= CONFIG.maxEnemies) return;
          var o = spawnEnemy(s, "skeleton", m.x, m.y);
          o.spr = "brsman" + (int)m.k; o.brs = m.k + 1; o.hp *= Tr.hp; o.maxHp = o.hp; o.speed = Min(o.speed * Tr.quick, CONFIG.hero.speed * 0.9); o.xp = Tr.xp; s.brsAlive++;
          addFx(s, new Fx { type = "brspop", x = m.x, y = m.y, k = m.k, t = 0, life = 0.45 });
          s.events.Add("brspop");
        }
        static void brsFlatten(Game s, Foe e, TraitDef Tr)   // the brush has done her too
        {
          var h = s.hero; e.brsSt = "flat"; e.brsK = Tr.flat; e.brsR = e.brsA = 0; e.brsX = h.x; e.brsY = h.y; e.under = true; e.kbx = e.kby = 0; s.brsFlat++;
          addFx(s, new Fx { type = "brsflat", x = e.x, y = e.y, r = Tr.spray, seed = e.id % 97, t = 0, life = 0.8 });
          s.events.Add("brsflat"); brsBlind(s, e, e.x, e.y, Tr.spray, Tr.stare, -1);
          double R = e.r + Tr.gap; forEnemiesNear(s, e.x, e.y, R + 14, o => { if (o == e || !toyHits(o)) return; double x = o.x - e.x, y = o.y - e.y, d = Or(Hypot(x, y), 1), go = R + o.r * 0.6 - d; if (go > 0) { o.kbx = x / d * go * 8.4; o.kby = y / d * go * 8.4; } });   // they step back from the picture and stand round it
        }
        static void brsAct(Game s, Foe e, double dt)   // a picture on the ground: he runs over it, to and fro
        {
          var Tr = CONFIG.elite.traits["brush"]; var h = s.hero; double go = Min(3, Hypot(h.x - e.brsX, h.y - e.brsY)), left = Tr.cut - e.brsR;
          e.kbx = e.kby = 0; if (e.flash > 0) e.flash -= dt;
          if (e.orbitCd > 0) e.orbitCd -= dt;
          e.brsX = h.x; e.brsY = h.y;
          if (!T(h.fly) && h.hp > 0 && left > 0 && Hypot(h.x - e.x, h.y - e.y) < e.r + Tr.wide) { double v = Min(left, go * Tr.per); e.brsR += v; e.brsA += v; }
          if (e.brsA >= 0.08 || (e.brsA > 0 && e.brsR >= Tr.cut - 1e-9)) {
            var src = s.dmgSrc; double v = e.maxHp * e.brsA; e.brsA = 0; s.brsRubs++;
            addFx(s, new Fx { type = "brsrub", x = h.x, y = h.y, k = s.brsRubs % 3, seed = s.brsRubs * 13 % 97, t = 0, life = 0.45 });
            s.events.Add("brsrub" + (int)(s.brsRubs % 3));
            s.dmgSrc = null; e.under = false; s.pureHit = true; damageEnemy(s, e, v, 0, 0, 0); s.dmgSrc = src;
            if (e.dead) { s.brsOut++; addFx(s, new Fx { type = "brsgone", x = e.x, y = e.y, seed = e.id % 97, t = 0, life = 0.8 }); s.events.Add("brsgone"); return; }
            e.under = true;
          }
          if ((e.brsK -= dt) <= 0 || e.brsR >= Tr.cut - 1e-9) { e.under = false; e.brsSt = ""; e.brsCd = Tr.every; e.dazeT = Max(Or(e.dazeT, 0), Tr.up); addFx(s, new Fx { type = "brsup", x = e.x, y = e.y, t = 0, life = 0.5 }); s.events.Add("brsup"); }
        }
    }
}
