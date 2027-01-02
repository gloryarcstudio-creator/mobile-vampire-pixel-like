// core.js: Аркан (C231): lassoKind, lassoable, lassoAct, lassoFly, lassoSpin (Табунщик, C232), lassoLand;
// Колдовская свирель (C254): thrallable, thrallFree, pipeAct, enthrall, thrallAct, thrallPass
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
        // Аркан: what a noose may catch: a plain foe in the open, no bigger than `big`, on the ground or flying low (a bat, a
        // wisp); not a ghost, nor one under the ground, high in the sky, on the hero, chained, singing or an egg
        static bool lassoKind(EnemyDef d) => !(T(d.burrow) || T(d.dive) || T(d.thief) || T(d.latch) || T(d.song) || T(d.chain) || T(d.egg) || T(d.ghost));
        static bool lassoable(Foe o, double big) => edible(o) && !T(o.state) && o.hurl == null && o.lasso == null && !(o.trapT > 0) && o.r <= big && lassoKind(ENEMIES[o.type]);

        // the nearest such foes within reach are roped at once, one noose each; the foe is out of reach from then on (under) till it lands
        internal static void lassoAct(Game s, Weapon w, WNums ws, double dt)
        {
            var h = s.hero; var st = s.stats;
            if ((w.cd -= dt) > 0) return;
            double R = ws.reach * st.area;
            var near = new List<(double d, Foe e)>();
            forEnemiesNear(s, h.x, h.y, R, e =>
            {
                if (!lassoable(e, ws.big) || !inSight(s, e)) return;
                double d = Hypot(e.x - h.x, e.y - h.y);
                if (d < R) near.Add((d, e));
            });
            if (near.Count == 0) { w.cd = 0.15; return; }
            near.Sort((p, q) => { double c = p.d - q.d; if (c == 0) c = p.e.id - q.e.id; return c < 0 ? -1 : c > 0 ? 1 : 0; });
            w.cd = ws.cd * st.cd;
            for (int i = 0; i < near.Count && i < ws.count; i++)
            {
                var e = near[i].e;
                double dx = e.x - h.x, dy = e.y - h.y, d = Or(Hypot(dx, dy), 1), mx = s.view.w / 2 - ws.edge, my = s.view.h / 2 - ws.edge;
                double x1 = h.x + Max(-mx, Min(mx, dx + dx / d * ws.toss)), y1 = h.y + Max(-my, Min(my, dy + dy / d * ws.toss));   // in sight
                e.lasso = new Lasso
                {
                    src = w.id, ph = "pull", t = 0, x0 = e.x, y0 = e.y, x1 = x1, y1 = y1, dmg = ws.dmg, r = ws.r * st.area, flat = ws.flat,
                    spl = ws.spl, daze = ws.daze, bind = Or(ws.bind, 0) * st.dur, pull = ws.pull, air = ws.air, seed = s.lassoN++ % 64,
                    spin = Or(st.lassoSpin, 0), toss = ws.toss, edge = ws.edge, a = 0, d = 0, dir = 0, hit = new List<double>(),   // Табунщик swings it round first
                };
                e.under = true; e.kbx = e.kby = 0; e.slowT = 0; s.lassoCaught++;
            }
            s.events.Add("lassogo");
        }

        // the rope flies out to it in `pull` s (it stands caught meanwhile), then it is swung up and flies `air` s out along the
        // line from the hero to where it was caught, `toss` further on
        internal static void lassoFly(Game s, Foe o, double dt)
        {
            var L = o.lasso;
            if (o.flash > 0) o.flash -= dt;
            if (L.ph == "knt") { if (s.knt == null || s.knt.id != L.m) o.lasso = null; return; }   // «Кто кого перетянет»: at the rope (kntSystem moves it)
            if (L.ph == "kch") { if (s.kch == null || s.kch.n != L.m) o.lasso = null; return; }   // Качели: on the plank, or thrown off it (kchSystem moves it)
            if (L.ph == "pnk") { if (s.pnk == null || s.pnk.id != L.m) o.lasso = null; return; }   // «Займи пенёк»: in the round (pnkSystem moves it)
            if (L.ph == "krv") { if (s.krv == null || s.krv.n != L.m) o.lasso = null; return; }   // Каравай: in the round (krvSystem moves it)
            if (L.ph == "vlt") { if (s.vlt == null || s.vlt.id != L.m) o.lasso = null; return; }   // «Чехарда»: in the row (vltSystem moves it)
            L.t += dt;
            if (L.ph == "skp") { if (!skpHeld(s, o, L)) skpFree(o, 0.6); return; }   // Элита со скакалкой: at the other end of her rope (skpAct moves it)
            if (L.ph == "lac") { if (o.lacI == L.m) lacFly(s, o, L, dt); else o.lasso = null; return; }   // Кружевница: jerked up on her thread
            if (L.ph == "krs") { if (s.krs == null || s.krs.n != L.m || s.krs.st == "gone") skpFree(o, 0.6); return; }   // Карусель на льду: riding in the sledge (krsSystem moves it)
            if (L.ph == "rod") { if (s.rod == null || s.rod.id != L.m) skpFree(o, 0.5); return; }   // Удочка: on the hook (rodSystem moves it)
            if (L.ph == "div") { if (s.div == null || s.div.id != L.m) skpFree(o, 0.6); return; }   // Птичница: stuck to her goose (divSystem moves it)
            if (L.ph == "scp") { scpRush(s, o, L); return; }   // Пострел: at him, and into each other
            if (L.ph == "scr") { scpStand(s, o, L); return; }   // …or in the row, hand in hand
            if (L.ph == "kol") { kolFly(s, o, L); return; }   // Колобок has knocked it over
            if (L.ph == "uzd") { if (s.uzd == null || s.uzd.id != L.m) { o.lasso = null; o.under = false; } return; }   // Уздечка: he rides it (uzdSystem moves it)
            if (L.ph == "zhm") { if (s.zhm == null || s.zhm.id != L.m) { o.lasso = null; o.under = false; } return; }   // Платок для жмурок: he is «it» (zhmSystem moves him)
            if (L.ph == "mol") { molKid(s, o, L, dt); return; }   // Молодильное яблоко: a child for a while
            if (L.ph == "butt") { goatFly(s, o, L); return; }   // Коза-дереза has tossed it
            if (L.ph == "thb") { bool on = false; foreach (var g in s.thbs) if (g.id == L.m) on = true; if (!on) thbFree(o); return; }   // Элита-напёрсточница: under one of her thimbles (it goes where that goes)
            if (L.ph == "mit") { mitHold(s, o, L); return; }   // Рукавичка: crawling into the mitten, or in it
            if (L.ph == "mitfly") { mitFly(s, o, L); return; }   // …or shaken out of it
            if (L.ph == "dvo") { if (s.dvo == null || s.dvo.id != L.m) skpFree(o, 0.6); return; }   // Двое из сумы: the ball (dvoFly moves it)
            if (L.ph == "dvofly") { dvoLand(s, o, L); return; }   // …and the last blow
            if (L.ph == "gst") {   // Упала вилка: on its tines
              if (s.guest == null || s.guest.id != L.m || (s.guest.st != "lie" && s.guest.st != "lift")) { skpFree(o, 0.6); return; }
              double q = Min(1, dt * 14); o.x += (L.x1 - o.x) * q; o.y += (L.y1 - o.y) * q; if (s.guest.st == "lift") o.under = true; return;
            }
            if (L.ph == "gstc") { if (s.guest == null || s.guest.id != L.m || s.guest.st != "sweep") skpFree(o, 0.6); return; }   // …or pushed by the guest's hand (gstSweep moves it)
            if (L.ph == "mlk") { if (!s.mlks.Exists(k => k.id == L.m)) o.lasso = null; return; }   // Крынка молока: carried off by the river (mlkSystem moves it)
            if (L.ph == "rsh") { if (!s.weapons.Exists(w => w.rsh != null && w.rsh.Exists(P => P.id == L.m))) o.lasso = null; return; }   // Решето: in it (rshAct moves it)
            if (L.ph == "rshfly") { rshLand(s, o, L); return; }   // …or tossed out of it
            if (L.ph == "skl") { if (!s.weapons.Exists(w => w.skl != null && w.skl.Exists(P => P.id == L.m))) { o.lasso = null; o.under = false; } return; }   // Скалка: wound on it (sklRun moves it)
            if (L.ph == "uhvin") { if (!s.uhvOvs.Exists(O => O.id == L.m && O.st < 2)) { o.lasso = null; o.under = false; } return; }   // Садись на лопату: in the stove
            if (L.ph == "uhv") { if (!s.weapons.Exists(w => w.uhv != null && w.uhv.id == L.m && w.uhv.st != "rest")) { o.lasso = null; o.under = false; } return; }   // Ухват: between its horns (uhvAct moves it)
            if (L.ph == "uhvfly") { uhvFly(s, o, L); return; }   // …or flung off it
            if (L.ph == "mlkfly") { mlkFly(s, o, L); return; }   // …and spat out at its mouth
            if (L.ph == "pull")
            {
                if (L.t < L.pull) return;
                if (L.spin > 0)   // Табунщик: round himself first, one way or the other
                {
                    var h = s.hero;
                    L.ph = "spin"; L.t = 0; L.a = Atan2(o.y - h.y, o.x - h.x); L.d = Hypot(o.x - h.x, o.y - h.y); L.dir = L.seed % 2 != 0 ? -1 : 1;
                    s.lassoSpins++; s.events.Add("lassospin");
                    return;
                }
                L.ph = "air"; L.t = 0; L.x0 = o.x; L.y0 = o.y;
                s.events.Add("lassothrow");
                return;
            }
            if (L.ph == "spin") { lassoSpin(s, o, L); return; }
            double k = Min(1, L.t / L.air);
            o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
            if (k >= 1) lassoLand(s, o);
        }

        // Табунщик's swing: the foe goes once round him at CONFIG.hero.spin.r, drawn in from where it was caught; each foe it meets
        // on the way is struck and knocked away from him, once a turn; at the end of the turn it is let go, flying on out from
        // the circle the way it was going (`toss` beyond it, in sight)
        static void lassoSpin(Game s, Foe o, Lasso L)
        {
            var h = s.hero; var C = CONFIG.hero.spin; double k = Min(1, L.t / L.spin), a = L.a + L.dir * k * PI * 2;
            double rr = L.d + (C.r - L.d) * Min(1, L.t / C.grow), ux = Cos(a), uy = Sin(a);
            o.x = h.x + ux * rr; o.y = h.y + uy * rr;
            var src = s.dmgSrc; s.dmgSrc = L.src;
            forEnemiesNear(s, o.x, o.y, o.r + 24, m =>
            {
                if (m == o || m.dead || m.prop || m.sleep || m.under || T(m.illusion) || m.blink != null || L.hit.Contains(m.id)) return;
                if (Hypot(m.x - o.x, m.y - o.y) >= o.r + m.r + C.pad) return;
                L.hit.Add(m.id);
                double dx = m.x - h.x, dy = m.y - h.y, d = Or(Hypot(dx, dy), 1);
                damageEnemy(s, m, L.dmg * C.dmg, dx / d, dy / d, C.kb); s.lassoSwept++;
            });
            s.dmgSrc = src;
            if (k < 1) return;
            double mx = s.view.w / 2 - L.edge, my = s.view.h / 2 - L.edge;
            L.ph = "air"; L.t = 0; L.x0 = o.x; L.y0 = o.y;
            L.x1 = h.x + Max(-mx, Min(mx, ux * (rr + L.toss))); L.y1 = h.y + Max(-my, Min(my, uy * (rr + L.toss)));
            s.events.Add("lassothrow");
        }

        // it comes down: it takes the blow, and every foe in the ring round it takes `spl` of it and is knocked out of the ring;
        // all are dazed (a guardian only wounded). Ловчий аркан: the thrown one lies bound (held as in the wolf trap's jaws)
        static void lassoLand(Game s, Foe o)
        {
            var L = o.lasso; double fx = o.x, fy = o.y;
            o.lasso = null; o.under = false; o.dazeT = Max(Or(o.dazeT, 0), L.daze);
            var src = s.dmgSrc; var k0 = s.kills; int n0 = s.gems.Count; s.dmgSrc = L.src;
            damageEnemy(s, o, L.dmg, 0, 0, 0); s.lassoHits++;
            if (L.bind > 0 && !o.dead) { o.trapT = Max(Or(o.trapT, 0), L.bind); s.lassoBound++; }
            forEnemiesNear(s, fx, fy, L.r + 20, m =>
            {
                if (m == o || m.dead || m.prop || m.sleep || m.under || T(m.illusion) || m.blink != null) return;
                double ax = (m.x - fx) / L.r, ay = (m.y - fy) / (L.r * L.flat);
                if (ax * ax + ay * ay >= 1) return;
                double d = Or(Hypot(m.x - fx, m.y - fy), 1);
                damageEnemy(s, m, L.dmg * L.spl, (m.x - fx) / d, (m.y - fy) / d, 40); s.lassoSplash++;
                if (!m.dead && !m.boss) m.dazeT = Max(Or(m.dazeT, 0), L.daze);
            });
            s.dmgSrc = src; s.lassoKills += s.kills - k0;
            for (int i = n0; i < s.gems.Count; i++) { var g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.lassoGems++; } }   // the loot of the fallen comes back along the rope
            addFx(s, new Fx { type = "lassoland", x = fx, y = fy, r = L.r, flat = L.flat, t = 0, life = 0.45, seed = L.seed });
            s.events.Add("lassoland");
        }

        // Колдовская свирель: what the tune may take: a plain foe in the open, no bigger than `big`, not at a deed of its own (as
        // for the noose), not under the spell already; `thrallFree`: one the spell-bound may go for
        static bool thrallable(Foe o, double big) => lassoable(o, big) && o.thrall == null;
        static bool thrallFree(Foe o) => !o.dead && !T(o.blnSt) && !T(o.stlSt) && !T(o.skpSt) && o.brsSt != "flat" && !wepLies(o) && !(o.turT > 0) && !(o.depT > 0) && !(o.rubT > 0) && !(o.sawI > 0) && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.prop && !o.sleep && !T(o.under) && !T(o.illusion) && o.thrall == null && !(o.riseT > 0) && o.hurl == null && o.lasso == null && o.bub == null && !o.net && !(o.pile > 0) && !T(o.blink);
        static class PIPE { public const double min = 26, scan = 0.25, daze = 0.5, kb = 25, reach = 1; }   // `min`: the slowest a spell-bound foe goes at its prey; `reach`: bite range past the two bodies

        internal static void pipeAct(Game s, Weapon w, WNums ws, double dt)
        {
            var h = s.hero; var st = s.stats;
            if ((w.cd -= dt) > 0) return;
            double R = ws.range * st.area;
            var near = new List<(double d, Foe e)>();
            forEnemiesNear(s, h.x, h.y, R, e =>
            {
                if (!thrallable(e, ws.big) || !inSight(s, e)) return;
                double d = Hypot(e.x - h.x, e.y - h.y);
                if (d < R) near.Add((d, e));
            });
            if (near.Count == 0) { w.cd = 0.15; return; }
            near.Sort((p, q) => { double c = p.d - q.d; if (c == 0) c = p.e.id - q.e.id; return c < 0 ? -1 : c > 0 ? 1 : 0; });
            w.cd = ws.cd * st.cd; s.pipeN++;
            for (int i = 0; i < near.Count && i < ws.count; i++)
            {
                var e = near[i].e;
                enthrall(s, e, w.id, ws.dmg, ws.rate, ws.seek, ws.rush, ws.big, Or(ws.spread, 0), Or(ws.cap, 0), ws.spell * st.dur);
                addFx(s, new Fx { type = "pipenote", x = h.x, y = h.y - 8, tx = e.x, ty = e.y - 8, t = 0, life = 0.4, seed = e.id % 7 });
            }
            s.events.Add("pipe");
        }

        static void enthrall(Game s, Foe e, string src, double dmg, double rate, double seek, double rush, double big, double spread, double cap, double t)
        {
            e.thrall = new Thrall { src = src, t = t, dmg = dmg, rate = rate, seek = seek, rush = rush, big = big, spread = spread, cap = cap, cd = 0, scan = 0, tid = 0, full = t };
            e.kbx = e.kby = 0; s.thralls++;
        }

        // under the spell: the nearest free foe within `seek` (looked for every PIPE.scan s) is its prey; it closes in and bites it
        // every `rate` s; with no prey it stands. Its time out, it stands dazed
        internal static (double, double) thrallAct(Game s, Foe e, double dt, double spd)
        {
            var Th = e.thrall;
            if ((Th.t -= dt) <= 0)
            {
                e.thrall = null; e.dazeT = Max(Or(e.dazeT, 0), PIPE.daze);
                addFx(s, new Fx { type = "thrallend", x = e.x, y = e.y - e.r - 4, t = 0, life = 0.5 });
                return (0, 0);
            }
            if (Th.cd > 0) Th.cd -= dt;
            if ((Th.scan -= dt) <= 0)
            {
                Th.scan = PIPE.scan;
                double best = Th.seek, id = 0;
                forEnemiesNear(s, e.x, e.y, Th.seek, o =>
                {
                    if (o == e || !thrallFree(o)) return;
                    double q = Hypot(o.x - e.x, o.y - e.y) - o.r;
                    if (q < best || q == best && o.id < id) { best = q; id = o.id; }
                });
                Th.tid = id;
            }
            Foe f = null;
            if (T(Th.tid)) foreach (var m in s.enemies) if (m.id == Th.tid) { f = m; break; }
            if (f == null || !thrallFree(f)) { Th.tid = 0; return (0, 0); }
            double dx = f.x - e.x, dy = f.y - e.y, d = Or(Hypot(dx, dy), 1);
            e.cdx = dx / d; e.cdy = dy / d;
            if (d < e.r + f.r + PIPE.reach)
            {
                if (Th.cd <= 0)
                {
                    Th.cd = Th.rate;
                    var src = s.dmgSrc; double k0 = s.kills; s.dmgSrc = Th.src;
                    damageEnemy(s, f, Th.dmg, dx / d, dy / d, PIPE.kb); s.thrallBites++; s.events.Add("thrallbite");
                    s.dmgSrc = src;
                    addFx(s, new Fx { type = "thrallbite", x = (e.x + f.x) / 2, y = (e.y + f.y) / 2 - 4, t = 0, life = 0.25 });
                    if (s.kills > k0)
                    {
                        s.thrallKills++;
                        if (s.stats.pipeFeed > 0 && Th.t < Th.full) { Th.t = Min(Th.full, Th.t + s.stats.pipeFeed); s.pipeFed++; }   // Дударь: the kill feeds the spell
                        if (T(Th.spread)) thrallPass(s, e, f);
                    }
                }
                return (0, 0);
            }
            double v = spd > 0 ? Max(spd * Th.rush, PIPE.min) : 0;
            return (dx / d * v, dy / d * v);
        }

        // Лисья свирель: the spell passes from the biter to the nearest plain foe by the one it bit to death
        static void thrallPass(Game s, Foe e, Foe o)
        {
            var Th = e.thrall;
            int n = 0; foreach (var m in s.enemies) if (!m.dead && m.thrall != null) n++;
            if (n >= Th.cap) return;
            Foe best = null; double bd = Th.seek;
            forEnemiesNear(s, o.x, o.y, Th.seek, m =>
            {
                if (m == e || !thrallable(m, Th.big)) return;
                double q = Hypot(m.x - o.x, m.y - o.y);
                if (q < bd || q == bd && best != null && m.id < best.id) { bd = q; best = m; }
            });
            if (best == null) return;
            enthrall(s, best, Th.src, Th.dmg, Th.rate, Th.seek, Th.rush, Th.big, Or(Th.spread, 0), Or(Th.cap, 0), Max(1, Th.t));
            s.thrallPassed++;
            addFx(s, new Fx { type = "pipenote", x = o.x, y = o.y - 8, tx = best.x, ty = best.y - 8, t = 0, life = 0.35, seed = best.id % 7 });
        }
    }
}
