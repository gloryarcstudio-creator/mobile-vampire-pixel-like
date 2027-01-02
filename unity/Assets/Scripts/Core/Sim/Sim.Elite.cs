// core.js lines 683–1072: elites and their gifts (charm stones, the stone whirl, the shackle, the glutton, twins,
// binding chains, the shade), and spawnEnemy.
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
        public static Foe makeElite(Game s, Foe e, string force = null)
        {
            var E = CONFIG.elite; var d = ENEMIES[e.type];
            var ids = new List<string>();
            foreach (var k in E.traits.Keys)
                if ((k != "shade" || shadeable(d)) && (k != "bind" || bindable(d)) && (k != "twins" || twinnable(d)) && (k != "glutton" || gluttonable(d)) && (k != "shackle" || shackleable(d)) && (k != "hurler" || hurlerable(d)) && (k != "rewind" || rewindable(d)) && (k != "burr" || burrable(d)) && (k != "leech" || leechable(d)) && (k != "tabor" || taborable(d)) && (k != "swap" || shackleable(d)) && (k != "toy" || toyable(d)) && (k != "matry" || matryable(d)) && (k != "door" || hurlerable(d)) && (k != "lapta" || lapable(d)) && (k != "balloon" || blnable(d)) && (k != "mantle" || mantable(d)) && (k != "thimble" || thbable(d)) && (k != "stilt" || thbable(d)) && (k != "rope" || thbable(d)) && (k != "brush" || thbable(d)) && (k != "weep" || thbable(d)) && (k != "gossip" || thbable(d)) && (k != "photo" || thbable(d))) ids.Add(k);
            string id = Or(force, null) ?? ids[(int)Floor(s.rng() * ids.Count)]; var Tr = E.traits[id];
            e.elite = true; e.trait = id;
            e.hp *= E.hpMul * Or(Tr.hp, 1); e.maxHp = e.hp; e.r *= 1.6; e.xp *= E.xpMul; e.speed *= 0.85;
            if (id == "swift") e.speed = Min(e.speed * Tr.speed, CONFIG.hero.speed * Tr.cap);
            if (id == "ward") { e.wardMax = e.maxHp * Tr.ward; e.ward = e.wardMax; e.wardT = 0; }
            if (id == "leader") e.callCd = Tr.first;
            if (id == "mend") { e.mendCd = Tr.first; e.mendT = 0; }
            if (id == "shade") { e.shadeCd = Tr.first; e.blink = null; }
            if (id == "bind") { e.links = new List<FoeLink>(); e.bindCd = Tr.first; e.bindHit = -1; e.bound = 0; }
            if (id == "glutton") { e.gulpCd = Tr.first; e.meals = 0; e.mealXp = 0; e.grow = 1; e.hp0 = e.maxHp; e.r0 = e.r; e.dmg0 = e.dmg; e.gulpAt = -1e9; }
            if (id == "charm") charmRise(s, e);
            if (id == "gyre") gyreRise(s, e);
            if (id == "shackle") { e.shackCd = Tr.first; e.shackT = 0; }
            if (id == "hurler") { e.hurlCd = Tr.first; e.hurlId = 0; e.hurlHold = false; }
            if (id == "rewind") { e.backCd = Tr.first; e.backT = 0; e.rwClock = 0; e.past = new List<RewindNote>(); }
            if (id == "burr") { e.burrCd = Tr.first; e.burrT = 0; }
            if (id == "tabor") { e.tabCd = Tr.first; e.tabW = -1; }
            if (id == "toy") { e.toySt = "rest"; e.toyT = Tr.first; e.toyA = 0; e.toyB = 0; e.toyOn = false; e.toyKey = 0; e.toyLeg = 0; e.toyUx = 0; e.toyUy = 0; e.toyEnd = -1e9; }
            if (id == "thimble") { e.thbCd = Tr.first; e.thbId = 0; s.thbN++; }
            if (id == "photo") { e.phoCd = Tr.first; e.phoK = 0; s.phoN++; }
            if (id == "gossip") { e.gspCd = Tr.first; e.gspRed = 0; s.gspN++; }
            if (id == "weep") { e.wepCd = Tr.first; e.wepSt = ""; e.wepK = 0; e.wepJ = 0; e.wepNd = Tr.need; s.wepN++; }
            if (id == "brush") { e.brsCd = Tr.first; e.brsSt = ""; e.brsW = 0; e.brsK = 0; e.brsR = 0; e.brsA = 0; e.brsX = e.x; e.brsY = e.y; s.brsN++; }
            if (id == "rope") { e.skpCd = Tr.first; e.skpSt = ""; e.skpK = 0; e.skpId = 0; e.skpX = e.x; e.skpY = e.y; e.skpUx = 1; e.skpUy = 0; e.skpQ = 0; e.skpT = Tr.beat; e.skpB = 0; e.skpC = 0; e.skpSd = 0; e.skpAt = -1; e.skpHit = false; s.skpN++; }
            if (id == "stilt") { e.stlCd = Tr.first; e.stlSt = ""; e.stlK = 0; e.stlI = 0; e.stlC = 0; e.stlX = e.stlY = e.stlTx = e.stlTy = 0; e.stlUx = 1; e.stlUy = 0; e.stlF = new System.Collections.Generic.List<StlFoot> { new StlFoot { x = e.x, y = e.y }, new StlFoot { x = e.x, y = e.y } }; s.stlN++; }
            if (id == "mantle") { e.mntSt = ""; e.mntCd = Tr.first; e.mntK = 0; e.mntL = Tr.seg; e.mntUx = 1; e.mntUy = 0; e.mntIn = false; e.mntHit = false; e.mntOff = false; e.mntFell = -9; e.mntP = mntPile(Tr, e.x, e.y); s.mntN++; }
            if (id == "balloon") { e.blnK = 0; e.blnR = e.r; e.blnSt = ""; e.blnT = 0; e.blnAt = -9; e.blnFlat = -9; e.blnUx = 1; e.blnUy = 0; e.blnLeg = 0; e.blnBit = false; s.blnN++; }
            if (id == "lapta") { e.lapCd = Tr.first; e.lapK = 0; e.lapId = 0; e.lapAt = -9; s.lapN++; }
            if (id == "door") { e.dorCd = Tr.first; e.dorK = 0; e.dorId = 0; s.dorN++; }
            if (id == "matry") { e.matN = Tr.n; e.matHp = e.maxHp; e.matR = e.r; e.matSp = e.speed; e.matDmg = e.dmg; e.matT = 0; e.matX = e.matY = e.matTx = e.matTy = 0; matryDress(e, Tr); s.matN++; }
            if (id == "swap") { e.swapCd = Tr.first; e.swapT = 0; e.swapFly = false; }
            if (id == "leech") { e.sipXp = 0; e.sipIn = false; e.sipBeat = 0; }
            if (id == "twins")
            {
                e.twins = new List<double>(); e.twinRe = new List<double>();
                for (int i = 0; i < Tr.n; i++) { e.twins.Add(0); e.twinRe.Add(Tr.first); }
                e.twinSlot = Floor(Tr.n / 2); e.twinCd = Tr.every;
            }
            return e;
        }

        // Заговорённая элита: its charm stone rises behind the hero (as the elite sees him), and while it stands the elite's
        // wounds mostly glance off (damageEnemy). The stone shares the grid with the lanterns: a weapon's blow chips it, the
        // hero's touch breaks it at once; with its elite gone it crumbles
        internal static void charmRise(Game s, Foe e)
        {
            var Tr = CONFIG.elite.traits["charm"]; var h = s.hero; double away = Atan2(h.y - e.y, h.x - e.x);
            double x = h.x, y = h.y;
            for (int k = 0; k < 5; k++)
            {   // never in a mire pool (no rng spent past the first try on dry maps)
                double a = away + (s.rng() - 0.5) * Tr.spread, d = Tr.dist[0] + (Tr.dist[1] - Tr.dist[0]) * s.rng();
                x = h.x + Cos(a) * d; y = h.y + Sin(a) * d;
                if (k < 4 && (T(bogAt(s, x, y)) || T(bogAt(s, x + Tr.r, y)) || T(bogAt(s, x - Tr.r, y)))) continue;
                break;
            }
            var c = new Foe { id = s.nextId++, prop = true, charmOf = e.id, x = x, y = y, r = Tr.r, hits = Tr.hits, restAt = -1e9, t = 0, dead = false };
            s.charms.Add(c); e.charm = c.id; s.charmsUp++;
            addFx(s, new Fx { type = "charmrise", x = c.x, y = c.y, t = 0, life = 0.6 });
            s.events.Add("charmup");
        }
        internal static void charmFall(Game s, Foe c, Foe e, string how)
        {   // the stone is broken (`touch`, `chip`) or crumbles with its elite gone (`fade`)
            c.dead = true;
            if (e != null) { e.charm = 0; addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.4, c = "#7ff0c8", t = 0, life = 0.45 }); }
            if (how == "touch") s.charmsTouched++; else if (how == "chip") s.charmsChipped++; else s.charmsFaded++;
            addFx(s, new Fx { type = how == "fade" ? "charmfade" : "charmbreak", x = c.x, y = c.y, ex = e != null ? e.x : c.x, ey = e != null ? e.y : c.y, t = 0, life = 0.7 });
            s.events.Add(how == "fade" ? "charmfade" : "charmbreak");
        }
        internal static void charmChip(Game s, Foe c)
        {   // a weapon's blow chips the stone, one blow every `rest` s; the last breaks it
            var Tr = CONFIG.elite.traits["charm"];
            if (c.dead || s.t - c.restAt < Tr.rest) return;
            c.restAt = s.t;
            if (--c.hits > 0) { addFx(s, new Fx { type = "charmchip", x = c.x, y = c.y, t = 0, life = 0.35 }); s.events.Add("charmchip"); return; }
            charmFall(s, c, s.enemies.Find(o => o.id == c.charmOf && !o.dead), "chip");
        }
        // Элита в каменном вихре: its stones whirl round it in the grid beside the lanterns, so a shot that meets one is spent on
        // it and every weapon's blow chips it; broken, a stone grows back; one that sweeps into the hero strikes him
        internal static void gyrePlace(Game s, Foe e, Foe c)
        {
            var Tr = CONFIG.elite.traits["gyre"]; double a = s.t * Tr.spin + c.i / Tr.n * PI * 2, R = e.r + Tr.R;
            c.x = e.x + Cos(a) * R; c.y = e.y + Sin(a) * R * Tr.flat; c.a = a;
        }
        internal static void gyreRise(Game s, Foe e)
        {
            var Tr = CONFIG.elite.traits["gyre"];
            e.gyre = true;
            for (int i = 0; i < Tr.n; i++)
            {
                var c = new Foe { id = s.nextId++, prop = true, gyreOf = e.id, i = i, x = e.x, y = e.y, a = 0, r = Tr.r, hits = Tr.hits, restAt = -1e9, t = 0, dead = false, upAt = 0, hid = false };
                gyrePlace(s, e, c); s.gyres.Add(c);
            }
            s.gyreUp++;
            addFx(s, new Fx { type = "gyrerise", x = e.x, y = e.y, r = e.r + Tr.R, t = 0, life = 0.5 });
            s.events.Add("gyreup");
        }
        internal static void gyreChip(Game s, Foe c)
        {   // a weapon's blow (or a shot it caught) chips the stone, one blow every `rest` s; the last breaks it
            var Tr = CONFIG.elite.traits["gyre"];
            if (c.dead || c.hid || s.t - c.restAt < Tr.rest) return;
            c.restAt = s.t; s.gyreChips++;
            if (--c.hits > 0) { addFx(s, new Fx { type = "gyrechip", x = c.x, y = c.y, t = 0, life = 0.3 }); s.events.Add("gyrechip"); return; }
            c.dead = true; c.upAt = s.t + Tr.regrow; s.gyreBroken++;
            addFx(s, new Fx { type = "gyrebreak", x = c.x, y = c.y, a = c.a, t = 0, life = 0.55 });
            s.events.Add("gyrebreak");
        }
        internal static void gyreSystem(Game s, double dt)
        {
            var Tr = CONFIG.elite.traits["gyre"]; var h = s.hero; var by = new Dictionary<double, Foe>();
            for (var (l_c, i_c) = (s.gyres, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
                if (!by.TryGetValue(c.gyreOf, out var e)) { e = s.enemies.Find(o => o.id == c.gyreOf && !o.dead); by[c.gyreOf] = e; }
                if (e == null)
                {   // its elite is gone: the stones drop where they whirled
                    if (!c.gone) { c.gone = true; if (!c.dead) addFx(s, new Fx { type = "gyrefall", x = c.x, y = c.y, t = 0, life = 0.45 }); }
                    continue;
                }
                c.t += dt; c.hid = T(e.under) || T(e.blink) || e.sleep;
                gyrePlace(s, e, c);
                if (c.dead)
                {
                    if (s.t >= c.upAt && !c.hid) { c.dead = false; c.hits = Tr.hits; c.t = 0; s.gyreRegrown++; addFx(s, new Fx { type = "gyreregrow", x = c.x, y = c.y, t = 0, life = 0.4 }); s.events.Add("gyreregrow"); }
                    continue;
                }
                if (c.hid || h.fly != null || h.iframes > 0 || h.dashT > 0) continue;
                if (Hypot(c.x - h.x, c.y - h.y) < c.r + h.r && hurtHero(s, e.dmg * Tr.dmg, e.type, c.x, c.y))
                {
                    s.gyreHits++; addFx(s, new Fx { type = "gyrehit", x = (c.x + h.x) / 2, y = (c.y + h.y) / 2, t = 0, life = 0.3 }); s.events.Add("gyrehit");
                }
            }
            if (s.gyres.Exists(c => c.gone)) s.gyres = s.gyres.FindAll(c => !c.gone);
        }
        internal static void charmSystem(Game s, double dt)
        {
            var h = s.hero;
            for (var (l_c, i_c) = (s.charms, 0); i_c < l_c.Count; i_c++) { var c = l_c[i_c];
                if (c.dead) continue;
                c.t += dt;
                var e = s.enemies.Find(o => o.id == c.charmOf);
                if (e == null || e.dead) charmFall(s, c, null, "fade");
                else if (h.fly == null && Hypot(c.x - h.x, c.y - (h.y + CONFIG.bog.foot)) < c.r + h.r) charmFall(s, c, e, "touch");   // the hero's feet at its root
            }
            if (s.charms.Exists(c => c.dead)) s.charms = s.charms.FindAll(c => !c.dead);
        }

        // Кандальная элита: on screen and near, it swings its chain (`windup`), then claps the shackle on the hero if he is still
        // near and not in a dash; one chain on him at a time
        internal static void shackleStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero;
            if (s.shackle != null && s.shackle.by == e.id) return;   // it holds him: shackleHold does the rest
            if (e.shackT > 0)
            {
                if (e.fearT > 0 || e.lost != null) { e.shackT = 0; e.shackCd = Tr.every * 0.5; return; }   // scared off mid-swing, it lets the chain drop
                if ((e.shackT -= dt) > 0) return;
                double d0 = Hypot(h.x - e.x, h.y - e.y);
                if (d0 <= Tr.near * 1.15 && !(h.dashT > 0) && h.fly == null && s.shackle == null && h.hp > 0)
                {
                    s.shackle = new Shackle { by = e.id, L = Max(Tr.min, Min(Tr.len, d0 + Tr.slack)), t = Tr.hold, taut = false, tautT = 0, age = 0 };
                    s.shackles++; e.shackCd = Tr.every; s.events.Add("shackle");
                    addFx(s, new Fx { type = "shackhit", x = h.x, y = h.y, t = 0, life = 0.45 });
                }
                else { e.shackCd = Tr.every * 0.5; s.shackMiss++; s.events.Add("shackmiss"); }
                return;
            }
            if ((e.shackCd -= dt) > 0 || s.shackle != null || e.fearT > 0 || e.lost != null || T(e.under) || T(e.blink)) return;
            double dx = h.x - e.x, dy = h.y - e.y; bool seen = Abs(dx) < s.view.w / 2 - 4 && Abs(dy) < s.view.h / 2 - 4;
            if (seen && Hypot(dx, dy) < Tr.near && h.fly == null) { e.shackT = Tr.windup; s.events.Add("shackup"); }
            else e.shackCd = 0.4;
        }
        // the hero on the chain, both of them moved: past its length he gives back what the elite does not follow (keeping
        // `drag` of his way and dragging the elite as far). A dash or a geyser's throw snaps it, the elite's fall drops it,
        // and after `hold` s the shackle springs open
        internal static void shackleHold(Game s, double dt)
        {
            var c = s.shackle; var h = s.hero; var Tr = CONFIG.elite.traits["shackle"]; var e = s.enemies.Find(o => o.id == c.by);
            void free(string how)
            {
                s.shackle = null;
                if (how == "snap") s.shackSnaps++; else if (how == "open") s.shackOpen++; else s.shackFall++;
                if (e != null && !e.dead) e.shackCd = Tr.every;
                addFx(s, new Fx { type = how == "snap" ? "shacksnap" : "shackfree", x = h.x, y = h.y, ex = e != null ? e.x : h.x, ey = e != null ? e.y : h.y, t = 0, life = 0.6 });
                s.events.Add(how == "snap" ? "shacksnap" : "shackfree");
            }
            if (e == null || e.dead || h.hp <= 0 || s.over) { free("fall"); return; }
            if (h.dashT > 0 || h.fly != null) { free("snap"); return; }
            c.age += dt;
            if ((c.t -= dt) <= 0) { free("open"); return; }
            s.shackHeld += dt;
            double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1); bool was = c.taut;
            c.taut = d > c.L - 0.5;
            if (d > c.L)
            {
                double corr = d - c.L, ux = dx / d, uy = dy / d, k = e.boss || e.prop ? 0 : Tr.drag;
                h.x -= ux * corr * (1 - k); h.y -= uy * corr * (1 - k);
                e.x += ux * corr * k; e.y += uy * corr * k; s.shackDrag += corr * k;
                if (k > 0 && (c.dust = Or(c.dust, 0) - dt) <= 0) { c.dust = 0.14; addFx(s, new Fx { type = "puff", x = e.x, y = e.y + e.r * 0.6, r = 4, t = 0, life = 0.4 }); }   // dust kicked up at its dragged feet
            }
            if (c.taut) { c.tautT += dt; s.shackTaut += dt; if (!was) s.events.Add("shacktaut"); }
        }
        // Элита-метательница: on screen, the hero `near`..`far` off, it grabs the nearest plain foe at its side and heaves it up
        // (e.hurlHold: it stands still meanwhile); the foe's own step (hurlFly) does the rest. One foe at a time
        internal static void hurlerStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero;
            if (T(e.hurlId))
            {
                var o = s.enemies.Find(m => m.id == e.hurlId);
                if (o == null || o.dead || o.hurl == null || o.hurl.by != e.id) { e.hurlId = 0; e.hurlHold = false; e.hurlCd = Tr.every; }
                return;
            }
            if ((e.hurlCd -= dt) > 0 || e.fearT > 0 || e.lost != null || e.under || e.blink != null || h.hp <= 0 || s.over) return;
            double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy); bool seen = Abs(dx) < s.view.w / 2 - 4 && Abs(dy) < s.view.h / 2 - 4;
            if (!seen || d < Tr.near || d > Tr.far || h.fly != null) { e.hurlCd = Tr.retry; return; }
            Foe best = null; double bd = Tr.reach;
            forEnemiesNear(s, e.x, e.y, e.r + Tr.reach + 14, o =>
            {
                if (o == e || !hurlable(o)) return;
                double q = Hypot(o.x - e.x, o.y - e.y) - e.r - o.r;
                if (q < bd) { bd = q; best = o; }
            });
            if (best == null) { e.hurlCd = Tr.retry; return; }
            best.hurl = new Hurl { by = e.id, ph = "lift", t = 0, x0 = best.x, y0 = best.y, x1 = 0, y1 = 0, dmg = e.dmg * Tr.dmg, type = e.type };
            hurlAim(s, best.hurl, Tr, Tr.lift + Tr.air);
            best.under = true; best.kbx = best.kby = 0; best.slowT = 0;
            e.hurlId = best.id; e.hurlHold = true; s.hurlGrabs++;
            addFx(s, new Fx { type = "puff", x = best.x, y = best.y + best.r * 0.6, r = 5, t = 0, life = 0.35 });
            s.events.Add("hurlup");
        }
        // where he will be when it comes down, `left` s from now: `lead` of the way he runs meanwhile, no further than `aim`
        internal static void hurlAim(Game s, Hurl H, TraitDef Tr, double left)
        {
            var h = s.hero; double run = h.moving && !(h.snareT > 0) && !(h.dashT > 0) ? Min(Tr.aim, CONFIG.hero.speed * s.stats.speed * left * Tr.lead) : 0;
            H.x1 = h.x + h.dirX * run; H.y1 = h.y + CONFIG.bog.foot + h.dirY * run;
        }
        // the thrown foe: held up over its thrower's head for `lift` s (the mark follows the hero meanwhile), then flying `air` s
        // to where the mark stood when it let go (out of reach all the while); its thrower falling or scared off while it is
        // held drops it where they stand
        internal static void hurlFly(Game s, Foe o, double dt)
        {
            var Tr = CONFIG.elite.traits["hurler"]; var H = o.hurl; var e = s.enemies.Find(m => m.id == H.by && !m.dead);
            if (o.flash > 0) o.flash -= dt;
            if (H.ph == "lift")
            {
                if (e == null || e.fearT > 0 || e.under || e.blink != null) { hurlDrop(s, o, e); return; }
                o.x = e.x; o.y = e.y - 0.5;   // over its head (the renderer lifts it)
                if (s.freezeT > 0 && !e.boss) return;   // Ледяная печать: the heave waits
                H.t += dt; hurlAim(s, H, Tr, Max(0, Tr.lift - H.t) + Tr.air);   // the mark follows him while it heaves
                if (H.t < Tr.lift) return;
                H.ph = "air"; H.t = 0; H.x0 = o.x; H.y0 = o.y; e.hurlHold = false; s.hurls++;
                s.events.Add("hurlgo");
                return;
            }
            H.t += dt;
            double k = Min(1, H.t / Tr.air);
            o.x = H.x0 + (H.x1 - H.x0) * k; o.y = H.y0 + (H.y1 - o.r * 0.6 - H.y0) * k;
            if (k >= 1) hurlLand(s, o, e);
        }
        internal static void hurlDrop(Game s, Foe o, Foe e)
        {
            o.hurl = null; o.under = false;
            if (e != null) { e.hurlId = 0; e.hurlHold = false; e.hurlCd = CONFIG.elite.traits["hurler"].every; }
            s.hurlDrops++;
        }
        // it comes down: the hero's feet in the ring are struck (not in a dash or the air), and so is every plain foe in it
        internal static void hurlLand(Game s, Foe o, Foe e)
        {
            var Tr = CONFIG.elite.traits["hurler"]; var H = o.hurl; var h = s.hero; double fx = H.x1, fy = H.y1;
            o.hurl = null; o.under = false; o.dazeT = Tr.daze;
            if (e != null) { e.hurlId = 0; e.hurlCd = Tr.every; }
            double R = Tr.r + h.r * 0.5, qx = (h.x - fx) / R, qy = (h.y + CONFIG.bog.foot - fy) / (R * Tr.flat);
            if (qx * qx + qy * qy < 1 && h.fly == null && !(h.dashT > 0) && h.hp > 0 && !s.over && h.iframes <= 0)
            {
                if (hurtHero(s, H.dmg, H.type, fx, fy)) s.hurlHits++;
            }
            var src = s.dmgSrc; var k0 = s.kills; s.dmgSrc = null;
            damageEnemy(s, o, o.maxHp * Tr.foe, 0, 0, 0); s.hurlFoes++;   // the thrown one (not in the grid: it was up in the air)
            forEnemiesNear(s, fx, fy, Tr.r + 20, m =>
            {
                if (m == o || m.dead || m.boss || m.elite || m.prop || m.sleep || m.under || T(m.illusion) || m.blink != null) return;
                double ax = (m.x - fx) / Tr.r, ay = (m.y + m.r * 0.6 - fy) / (Tr.r * Tr.flat);
                if (ax * ax + ay * ay >= 1) return;
                damageEnemy(s, m, m.maxHp * Tr.foe, 0, 0, 0); s.hurlFoes++;
            });
            s.dmgSrc = src; s.hurlKills += s.kills - k0;
            addFx(s, new Fx { type = "hurlland", x = fx, y = fy, t = 0, life = 0.5 });
            s.events.Add("hurlland");
        }
        internal static void eliteTrait(Game s, Foe e, double dt)
        {
            var Tr = CONFIG.elite.traits[e.trait];
            if (e.trait == "ward")
            {   // the shield grows back once nothing has hit it for a while
                e.wardT += dt;
                if (e.wardT > Tr.after && e.ward < e.wardMax)
                {
                    if (e.ward <= 0) { addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2, c = "#9cc8ff", t = 0, life = 0.4 }); s.events.Add("wardup"); }
                    e.ward = Min(e.wardMax, e.ward + e.wardMax * Tr.regen * dt);
                }
            }
            else if (e.trait == "leader" && (e.callCd -= dt) <= 0)
            {   // calls its kind to its side
                e.callCd = Tr.every;
                for (int i = 0; i < Tr.n && s.enemies.Count < CONFIG.maxEnemies; i++)
                {
                    double a = (i / Tr.n + s.rng() * 0.3) * PI * 2; var m = spawnEnemy(s, e.type, e.x + Cos(a) * e.r * 1.6, e.y + Sin(a) * e.r * 1.2);
                    addFx(s, new Fx { type = "puff", x = m.x, y = m.y + m.r * 0.6, r = 6, t = 0, life = 0.4 });
                }
                addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.6, c = "#9af06c", t = 0, life = 0.5 });
                s.events.Add("call");
            }
            else if (e.trait == "mend")
            {   // gathers light, then heals every hurt foe around it
                bool mendable(Foe m) => m != e && !m.boss && !m.prop && !m.sleep && m.hp < m.maxHp;
                if (e.mendT > 0)
                {
                    if ((e.mendT -= dt) > 0) return;
                    double n = 0;
                    forEnemiesNear(s, e.x, e.y, Tr.r, m =>
                    {
                        if (!mendable(m)) return;
                        m.hp = Min(m.maxHp, m.hp + m.maxHp * Tr.heal); n++;
                        addFx(s, new Fx { type = "mend", x = m.x, y = m.y, r = m.r, t = 0, life = 0.9 });
                    });
                    addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = Tr.r, c = "#ff9ad0", t = 0, life = 0.55 });
                    e.mendCd = Tr.every; e.mended = Or(e.mended, 0) + n;
                    s.events.Add("mend");
                }
                else if ((e.mendCd -= dt) <= 0)
                {
                    bool hurt = false;
                    forEnemiesNear(s, e.x, e.y, Tr.r, m => { if (!hurt && mendable(m) && m.hp < m.maxHp * 0.9) hurt = true; });
                    if (hurt) { e.mendT = Tr.windup; s.events.Add("mendup"); } else e.mendCd = 0.5;
                }
            }
            else if (e.trait == "shade") shadeStep(s, e, Tr, dt);
            else if (e.trait == "bind") bindStep(s, e, Tr, dt);
            else if (e.trait == "twins") twinsStep(s, e, Tr, dt);
            else if (e.trait == "glutton") gluttonStep(s, e, Tr, dt);
            else if (e.trait == "shackle") shackleStep(s, e, Tr, dt);
            else if (e.trait == "hurler") hurlerStep(s, e, Tr, dt);
            else if (e.trait == "rewind") rewindStep(s, e, Tr, dt);
            else if (e.trait == "burr") burrStep(s, e, Tr, dt);
            else if (e.trait == "leech") leechStep(s, e, Tr, dt);
            else if (e.trait == "tabor") taborStep(s, e, Tr, dt);
            else if (e.trait == "swap") swapStep(s, e, Tr, dt);
            else if (e.trait == "toy") toyStep(s, e, Tr, dt);
            else if (e.trait == "door") doorStep(s, e, Tr, dt);
            else if (e.trait == "lapta") lapStep(s, e, Tr, dt);
            else if (e.trait == "balloon") blnStep(s, e, Tr, dt);
            else if (e.trait == "mantle") mntStep(s, e, Tr, dt);
            else if (e.trait == "thimble") thbStep(s, e, Tr, dt);
            else if (e.trait == "stilt") stlStep(s, e, Tr, dt);
            else if (e.trait == "rope") skpStep(s, e, Tr, dt);
            else if (e.trait == "brush") brsStep(s, e, Tr, dt);
            else if (e.trait == "weep") wepStep(s, e, Tr, dt);
            else if (e.trait == "gossip") gspStep(s, e, Tr, dt);
            else if (e.trait == "photo") phoStep(s, e, Tr, dt);
            else if (e.trait == "frost")
            {   // the hero wades slow through the frost round it
                var h = s.hero; double dx = h.x - e.x, dy = (h.y - e.y) / Tr.flat; bool inside = dx * dx + dy * dy < Tr.r * Tr.r;
                if (inside)
                {
                    h.chill = h.chillT > 0 ? Min(h.chill, Tr.slow) : Tr.slow; h.chillT = 0.25;
                    if (!e.frostIn) s.events.Add("frostin");
                }
                e.frostIn = inside;
            }
        }

        // Ненасытная элита: every `every` s it swallows the nearest edible foe that touches it (within `reach` of its edge); with
        // none near it looks again a quarter second later. A meal is no kill: the foe is gone, its experience kept in the glutton
        internal static void gluttonStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            if (e.meals >= Tr.max || (e.gulpCd -= dt) > 0) return;
            Foe best = null; double bd = Tr.reach;
            forEnemiesNear(s, e.x, e.y, e.r + Tr.reach + 14, o =>
            {
                if (o == e || !edible(o)) return;
                double d = Hypot(o.x - e.x, o.y - e.y) - e.r - o.r;
                if (d < bd) { bd = d; best = o; }
            });
            if (best == null) { e.gulpCd = 0.25; return; }
            best.dead = true; best.gulped = e.id;
            e.meals++; e.mealXp += best.xp; e.gulpCd = Tr.every; e.gulpAt = s.t;
            double add = e.hp0 * Tr.hp; e.maxHp += add; e.hp += add;
            e.grow = 1 + Tr.grow * e.meals; e.r = e.r0 * e.grow; e.dmg = e.dmg0 * (1 + Tr.dmg * e.meals);
            s.gluttonMeals++;
            addFx(s, new Fx { type = "gulp", x = best.x, y = best.y, tx = e.x, ty = e.y - e.r * 0.2, sprite = Or(best.spr, ENEMIES[best.type].sprite), flip = s.hero.x < best.x, t = 0, life = Tr.fly });
            s.events.Add("gulpfoe");
        }
        // …and falling it spills crystals for all it swallowed, in a ring round where it fell
        internal static void gluttonSpill(Game s, Foe e)
        {
            var Tr = CONFIG.elite.traits["glutton"]; double n = Min(12, 3 + e.meals), v = e.mealXp * Tr.spill / n;
            for (int i = 0; i < n; i++) { double a = i / n * PI * 2, r = e.r + 6 + (i % 3) * 5; dropGem(s, e.x + Cos(a) * r, e.y + Sin(a) * r * 0.8, v); }
            s.gluttonSpills++; s.gluttonXp += e.mealXp * Tr.spill;
            addFx(s, new Fx { type = "ring", x = e.x, y = e.y, r = e.r * 2.6, c = "#d6f04a", t = 0, life = 0.55 });
            s.events.Add("glutspill");
        }

        // Элита с бубном: e.tabCd counts down to its next beat, e.tabW is how far the last beat has run over the ground (−1: it has
        // died away). The last `hush` s before a beat the crowd in its circle holds still (o.hushT), and those the beat has not
        // reached yet hold on; the beat sends each foe it reaches bounding at the hero (o.surgeT, o.surge × its pace: enemySystem).
        // Scared, lost, sunk or with the hero far off it lowers the tambourine and starts the count again
        internal static void taborStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero;
            if (e.fearT > 0 || e.lost != null || e.under || e.blink != null || h.hp <= 0 || s.over || Hypot(h.x - e.x, h.y - e.y) > Tr.far) { e.tabCd = Max(e.tabCd, Tr.hush + 0.3); e.tabW = -1; return; }
            double was = e.tabCd;
            e.tabCd -= dt;
            if (was > Tr.hush && e.tabCd <= Tr.hush) s.events.Add("taborhush");
            if (e.tabCd <= 0) { e.tabCd += Tr.every; e.tabW = 0; s.tabBeats++; s.events.Add("taborbeat"); }
            double from = e.tabW, to = from < 0 ? -1 : from + Tr.wave * dt;
            if (from < 0 && e.tabCd > Tr.hush) return;
            forEnemiesNear(s, e.x, e.y, Tr.r + 14, (Action<Foe>)(o => {
                if (o == e || !dances(o)) return;
                double q = Hypot(o.x - e.x, (o.y - e.y) / Tr.flat);
                if (q > Tr.r) return;
                if (from >= 0 && q < to) {
                    if (q >= from) { o.hushT = 0; o.surgeT = Tr.surge; o.surge = Max(1, Min(Tr.fast, CONFIG.hero.speed * Tr.cap / o.speed)); s.tabSurged++; }
                } else o.hushT = 0.1;
            }));
            e.tabW = to > Tr.r ? -1 : to;
        }
        // …it falls, and the crowd in its circle loses the time: they stand dazed
        internal static void taborFall(Game s, Foe e)
        {
            var Tr = CONFIG.elite.traits["tabor"];
            forEnemiesNear(s, e.x, e.y, Tr.r + 14, (Action<Foe>)(o => {
                if (o == e || !dances(o) || Hypot(o.x - e.x, (o.y - e.y) / Tr.flat) > Tr.r) return;
                o.hushT = o.surgeT = 0; o.dazeT = Max(Or(o.dazeT, 0), Tr.daze); s.tabDazed++;
            }));
            s.tabFalls++;
            addFx(s, new Fx { type = "tabfall", x = e.x, y = e.y, r = e.r, t = 0, life = 0.8 });
            s.events.Add("taborfall");
        }
        // Элита-подменыш: e.swapCd counts down to its next try, e.swapT is what is left of its winding up (it stands still then:
        // enemySystem). While s.swap is on they fly past each other, both out of reach (h.fly, e.under), wherever the foes' own
        // time has got to (swapSystem)
        internal static void swapStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero; double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy);
            if (e.swapFly) return;
            if (e.swapT > 0)
            {
                if (e.fearT > 0 || e.lost != null || h.hp <= 0 || s.over) { e.swapT = 0; e.swapCd = Tr.every * 0.5; return; }   // scared off, it lets the threads go
                if (h.dashT > 0 || d > Tr.near * Tr.slip || !swapFree(s))
                {   // they break: it reels
                    e.swapT = 0; e.swapCd = Tr.every; e.dazeT = Max(Or(e.dazeT, 0), Tr.whiff); s.swapSnaps++;
                    addFx(s, new Fx { type = "swapsnap", x = h.x, y = h.y, ex = e.x, ey = e.y, t = 0, life = 0.5 });
                    s.events.Add("swapsnap");
                }
                else if ((e.swapT -= dt) <= 0)
                {
                    e.swapT = 0; e.swapCd = Tr.every; e.swapFly = e.under = true; e.kbx = e.kby = 0; e.trapT = 0;
                    s.swap = new Swap { by = e.id, x0 = h.x, y0 = h.y, x1 = e.x, y1 = e.y, t = 0 };
                    h.fly = new HeroFly { swap = true, t0 = s.t, air = Tr.air }; h.dashT = 0; h.vx = h.vy = 0; h.slip = 0; h.snareT = 0;
                    h.iframes = Max(h.iframes, Tr.air + Tr.grace);
                    if (s.latchN > 0) shakeTicks(s, false);
                    s.swaps++; s.events.Add("swapgo");
                }
                return;
            }
            if ((e.swapCd -= dt) > 0) return;
            bool seen = Abs(dx) < s.view.w / 2 - 4 && Abs(dy) < s.view.h / 2 - 4;
            if (!seen || d < Tr.min || d > Tr.near || h.dashT > 0 || h.hp <= 0 || s.over || !swapFree(s) || e.fearT > 0 || e.lost != null || e.under || T(e.state) || e.dazeT > 0 || e.trapT > 0) { e.swapCd = Tr.retry; return; }
            e.swapT = Tr.windup; s.events.Add("swapup");
        }
        internal static bool swapFree(Game s) { var h = s.hero; return h.fly == null && s.swap == null && s.shackle == null && !(h.pullT > 0) && mortarFree(s); }   // nothing holds him where he is
        internal static void swapSystem(Game s, double dt)
        {
            var w = s.swap; var h = s.hero; var Tr = CONFIG.elite.traits["swap"]; var e = s.enemies.Find(o => o.id == w.by);
            w.t += dt;
            double q = Min(1, w.t / Tr.air), k = q * q * (3 - 2 * q), o1 = Sin(q * PI) * Tr.bow, dx = w.x1 - w.x0, dy = w.y1 - w.y0;
            h.x = w.x0 + dx * k - dy * o1; h.y = w.y0 + dy * k + dx * o1;
            if (e != null) { e.x = w.x1 - dx * k + dy * o1; e.y = w.y1 - dy * k - dx * o1; }
            if (q < 1) return;
            s.swap = null; h.fly = null; s.swapAt = s.t; h.iframes = Max(h.iframes, Tr.grace);
            if (e != null) { e.swapFly = e.under = false; e.kbx = e.kby = 0; e.dazeT = Max(Or(e.dazeT, 0), Tr.daze); }
            forEnemiesNear(s, h.x, h.y, 45, (Action<Foe>)(o => { if (!o.dead && !o.prop && o != e) s.swapCrowd++; }));
            addFx(s, new Fx { type = "swapland", x = h.x, y = h.y, ex = w.x0, ey = w.y0, sprite = e != null ? ENEMIES[e.type].sprite : "slime", t = 0, life = 0.5 });
            s.events.Add("swapland");
        }
        // Элита-пиявка: while the hero stands in its ring (and it is in the open: not under the ground, not sunk in a shadow, not
        // scared off, not dead) it drinks the crystals he has gathered toward his next level, `rate` × the level's need a second,
        // never more than he has; e.sipIn says it drank this step (its stream, the green-blue fill of the bar), e.sipXp what it holds
        internal static void leechStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero; double dx = h.x - e.x, dy = (h.y - e.y) / Tr.flat;
            double v = e.under || e.blink != null || e.fearT > 0 || h.hp <= 0 || s.over || dx * dx + dy * dy >= Tr.r * Tr.r ? 0 : Min(s.xp, Tr.rate * s.xpNext * dt);
            if (!(v > 0)) { e.sipIn = false; return; }
            if (!e.sipIn) { e.sipBeat = 0; s.events.Add("leechon"); }
            e.sipIn = true; s.xp -= v; e.sipXp += v; s.leechXp += v; s.leechT += dt; s.leechAt = s.t;
            if ((e.sipBeat -= dt) <= 0) { e.sipBeat = Tr.beat; s.events.Add("leechsip"); }
        }
        // …and falling it spills all it drank, and `back` × as much, in crystals in a ring round where it fell
        internal static void leechSpill(Game s, Foe e)
        {
            var Tr = CONFIG.elite.traits["leech"]; double tot = e.sipXp * Tr.back, n = Min(12, 4 + Floor(e.sipXp / s.xpNext * 8)), v = tot / n;
            for (int i = 0; i < n; i++) { double a = i / n * PI * 2 + 0.3, r = e.r + 5 + (i % 2) * 6; dropGem(s, e.x + Cos(a) * r, e.y + Sin(a) * r * 0.8, v); }
            s.leechSpills++; s.leechBack += tot;
            addFx(s, new Fx { type = "leechspill", x = e.x, y = e.y, r = e.r, n = n, t = 0, life = 0.7 });
            s.events.Add("leechspill");
        }

        // Двоящаяся элита: e.twins holds its doubles' ids by slot (0: none yet, or burst; e.twinRe counts down to the next),
        // e.twinSlot is its own place in the line of n + 1 across its way to the hero. The doubles copy its look (frame, hurt
        // flash, health bar) and are put in their places here every step; every `every` s it takes another place (a shimmer)
        internal static void twinsStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero; double dx = h.x - e.x, dy = h.y - e.y, d = Or(Hypot(dx, dy), 1), px = -dy / d, py = dx / d;
            double off(double k) => (k - Tr.n / 2) * Tr.gap * e.r;
            var live = new List<Foe>();
            for (int i = 0; i < Tr.n; i++)
            {
                Foe m = T(e.twins[i]) ? s.enemies.Find(o => o.id == e.twins[i] && !o.dead) : null;
                if (m == null && T(e.twins[i])) { e.twins[i] = 0; e.twinRe[i] = Tr.regrow; }
                if (m == null && (e.twinRe[i] -= dt) <= 0 && !T(e.blink) && s.enemies.Count < CONFIG.maxEnemies) { m = makeTwin(s, e); e.twins[i] = m.id; s.events.Add("twinup"); }
                live.Add(m);
            }
            if ((e.twinCd -= dt) <= 0 && live.Exists(m => m != null))
            {   // all of them shimmer, and it takes another place in the line
                e.twinCd = Tr.every;
                double k = (e.twinSlot + 1 + Floor(s.rng() * Tr.n)) % (Tr.n + 1), o = off(k) - off(e.twinSlot);
                var all = new List<Foe> { e }; all.AddRange(live.FindAll(m => m != null));
                for (var (l_m, i_m) = (all, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m]; addFx(s, new Fx { type = "twinswap", x = m.x, y = m.y, r = e.r, t = 0, life = 0.4 }); }
                e.x += px * o; e.y += py * o; e.twinSlot = k; s.twinSwaps++;
                s.events.Add("twinswap");
            }
            double cx = e.x - px * off(e.twinSlot), cy = e.y - py * off(e.twinSlot);
            double j = 0;
            for (var (l_m, i_m) = (live, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
                if (j == e.twinSlot) j++;
                if (m != null) { m.x = cx + px * off(j); m.y = cy + py * off(j); m.hp = e.hp; m.maxHp = e.maxHp; m.flash = Max(m.flash, e.flash); m.phase = e.phase; m.spr = e.spr; m.state = e.state; m.cdx = e.cdx; m.cdy = e.cdy; m.slowT = e.slowT; }
                j++;
            }
        }
        // a double of the elite: its kind and size, harmless and worth nothing; it stands where the elite puts it
        internal static Foe makeTwin(Game s, Foe e)
        {
            var m = spawnEnemy(s, e.type, e.x, e.y);
            m.illusion = e.id; m.elite = true; m.trait = "twins"; m.r = e.r; m.hp = e.hp; m.maxHp = e.maxHp; m.dmg = 0; m.shotDmg = 0; m.xp = 0; m.speed = e.speed; m.phase = e.phase; m.state = null;
            addFx(s, new Fx { type = "twinswap", x = m.x, y = m.y, r = e.r, t = 0, life = 0.4 });
            return m;
        }
        internal static void twinHold(Game s, Foe m, double dt)
        {
            var e = s.enemies.Find(o => o.id == m.illusion);
            if (e == null || e.dead || T(e.blink)) { m.dead = true; addFx(s, new Fx { type = "twinpop", x = m.x, y = m.y, r = m.r, sprite = Or(m.spr, ENEMIES[m.type].sprite), flip = s.hero.x < m.x, t = 0, life = 0.45 }); return; }   // its elite is gone: so is the haze
            if (m.flash > 0) m.flash -= dt;
            if (m.orbitCd > 0) m.orbitCd -= dt;
            if (m.stepCd > 0) m.stepCd -= dt;
        }
        // a blow on a double: it bursts into lilac haze (not a kill: no crystal, no count)
        internal static void popTwin(Game s, Foe m)
        {
            m.dead = true; s.twinPops++;
            addFx(s, new Fx { type = "twinpop", x = m.x, y = m.y, r = m.r, sprite = Or(m.spr, ENEMIES[m.type].sprite), flip = s.hero.x < m.x, t = 0, life = 0.45 });
            s.events.Add("twinpop");
        }

        // Связующая элита: e.links [{id, t}] are its chains (t: when thrown). A chain snaps when the foe at its end falls,
        // goes under, rises from the mire anew or strays past `snap`; with a chain short, the nearest free foe within `r`
        // gets the next one. A chained foe is m.boundBy = the elite's id (no foe is held by two)
        internal static bool bindOk(Foe m) => !m.dead && !m.elite && !m.boss && !m.prop && !m.sleep && !T(m.under) && !T(m.blink) && !(m.riseT > 0) && !T(ENEMIES[m.type].thief);
        internal static void bindStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var L = e.links;
            for (int i = L.Count - 1; i >= 0; i--)
            {
                var m = s.enemies.Find(o => o.id == L[i].id);
                if (m != null && m.boundBy == e.id && bindOk(m) && Hypot(m.x - e.x, m.y - e.y) <= Tr.snap) continue;
                if (m != null && m.boundBy == e.id) m.boundBy = 0;
                L.RemoveAt(i);
                addFx(s, new Fx { type = "bindsnap", x = m != null ? m.x : e.x, y = m != null ? m.y : e.y, t = 0, life = 0.55 });
                s.events.Add("bindsnap"); s.bindSnaps++;
                e.bindCd = Max(e.bindCd, Tr.every);
            }
            if ((e.bindCd -= dt) > 0 || L.Count >= Tr.n || T(e.blink)) return;
            Foe best = null; double bd = Tr.r;
            forEnemiesNear(s, e.x, e.y, Tr.r, m =>
            {
                if (m == e || T(m.boundBy) || !bindOk(m)) return;
                double d = Hypot(m.x - e.x, m.y - e.y);
                if (d < bd) { bd = d; best = m; }
            });
            if (best == null) { e.bindCd = 0.5; return; }
            best.boundBy = e.id; L.Add(new FoeLink { id = best.id, t = s.t });
            e.bindCd = Tr.gap; s.bindLinks++;
            s.events.Add("bindlink");
        }
        internal static void bindFree(Game s, Foe e)
        {
            for (var (l_k, i_k) = (e.links, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k]; var m = s.enemies.Find(o => o.id == k.id); if (m != null && m.boundBy == e.id) { m.boundBy = 0; addFx(s, new Fx { type = "bindsnap", x = m.x, y = m.y, t = 0, life = 0.55 }); } }
            if (e.links.Count > 0) s.events.Add("bindsnap");
            e.links = new List<FoeLink>();
        }
        // a blow on a chained Связующая элита: each chain takes `per` of it to the foe at its end. Returns what is left for it
        internal static double bindPass(Game s, Foe e, double dmg)
        {
            var Tr = CONFIG.elite.traits["bind"]; var ends = new List<Foe>();
            for (var (l_k, i_k) = (e.links, 0); i_k < l_k.Count; i_k++) { var k = l_k[i_k]; var m = s.enemies.Find(o => o.id == k.id); if (m != null && !m.dead && m.boundBy == e.id) ends.Add(m); }
            if (ends.Count == 0) return dmg;
            double each = dmg * Tr.per;
            e.bindHit = s.t; e.bound += each * ends.Count; s.bindPassed += each * ends.Count;
            for (var (l_m, i_m) = (ends, 0); i_m < l_m.Count; i_m++) { var m = l_m[i_m];
                m.hp -= each; m.flash = 0.1; m.soft = false;
                addFx(s, new Fx { type = "num", x = m.x, y = m.y - m.r - 3, v = Max(1, Round(each)), bound = true, t = 0, life = 0.6 });
                if (m.hp <= 0) killEnemy(s, m);
            }
            return dmg - each * ends.Count;
        }

        // Возвратная элита: a note of where it is and how hurt every `tick` s; the oldest one kept, `back` s old, is its echo.
        // Hurt enough since then, it turns its glass and steps back into the echo with the health it had there. The hero's
        // touch breaks the echo (the notes start afresh); an echo left far off is let go the same way
        internal static void rewindStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero; var P = e.past;
            e.rwClock += dt;
            if (P.Count == 0 || e.rwClock - P[P.Count - 1].c >= Tr.tick - 1e-9) P.Add(new RewindNote { c = e.rwClock, x = e.x, y = e.y, hp = e.hp });
            while (P.Count > 1 && e.rwClock - P[1].c >= Tr.back) P.RemoveAt(0);
            var o = P[0]; double age = e.rwClock - o.c;
            Action afresh = () => { e.past = new List<RewindNote> { new RewindNote { c = e.rwClock, x = e.x, y = e.y, hp = e.hp } }; e.backT = 0; };
            if (Hypot(o.x - e.x, o.y - e.y) > Tr.far) { afresh(); return; }
            if (age >= Tr.young && h.hp > 0 && !s.over && Hypot(h.x - o.x, h.y - o.y) < h.r + e.r * 0.8)
            {   // the hero runs through it: it breaks
                s.rewindBroken++;
                addFx(s, new Fx { type = "rewindbreak", x = o.x, y = o.y, t = 0, life = 0.6 });
                s.events.Add("rewindbreak");
                afresh(); e.backCd = Max(e.backCd, Tr.retry);
                return;
            }
            if (e.backT > 0)
            {   // turning its glass
                if ((e.backT -= dt) > 0) return;
                double gain = Max(0, Min(e.maxHp, o.hp) - e.hp);
                addFx(s, new Fx { type = "rewind", x = e.x, y = e.y, ex = o.x, ey = o.y, t = 0, life = 0.5 });
                e.x = o.x; e.y = o.y; e.kbx = e.kby = 0; e.hp += gain;
                s.rewindN++; s.rewindHeal += gain;
                s.events.Add("rewind");
                afresh(); e.backCd = Tr.every;
                return;
            }
            if ((e.backCd -= dt) > 0) return;
            if (age < Tr.back * 0.9 || o.hp - e.hp < e.maxHp * Tr.gain || T(e.state) || e.trapT > 0 || e.under || T(e.blink)) { e.backCd = Tr.retry; return; }
            e.backT = Tr.windup; s.events.Add("rewindup");
        }

        // Репейная элита: with the hero near and in sight it bristles (e.burrT), then flings a fan of burrs at where he stands.
        // Scared, sunk, held fast or thrown, it lets the throw go and tries again a moment later
        internal static void burrStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero;
            if (e.burrT > 0)
            {
                if (e.fearT > 0 || e.under || e.blink != null || e.trapT > 0 || T(e.state)) { e.burrT = 0; e.burrCd = Tr.retry; return; }
                if ((e.burrT -= dt) > 0) return;
                e.burrT = 0; e.burrCd = Tr.every;
                burrThrow(s, e, Tr);
                return;
            }
            if ((e.burrCd -= dt) > 0 || e.fearT > 0 || e.lost != null || e.under || e.blink != null || e.trapT > 0 || T(e.state) || h.hp <= 0 || s.over) return;
            double dx = h.x - e.x, dy = h.y - e.y; bool seen = Abs(dx) < s.view.w / 2 - 4 && Abs(dy) < s.view.h / 2 - 4;
            if (!seen || dx * dx + dy * dy > Tr.near * Tr.near || h.fly != null) { e.burrCd = Tr.retry; return; }
            e.burrT = Tr.windup; s.events.Add("burrup");
        }
        internal static void burrThrow(Game s, Foe e, TraitDef Tr)
        {
            var h = s.hero; double a0 = Atan2(h.y - e.y, h.x - e.x), fly = Tr.range / Tr.speed;
            for (int i = 0; i < Tr.n; i++)
            {
                double a = a0 + (i - (Tr.n - 1) / 2) * Tr.fan, c = Cos(a), sn = Sin(a);
                s.hazards.Add(new Hazard { kind = "burr", by = e.type, src = e.id, x = e.x + c * e.r, y = e.y + sn * e.r, vx = c * Tr.speed, vy = sn * Tr.speed, r = Tr.r, dmg = 0, t = 0, fly = fly, life = fly + Tr.lie, lay = false, seed = (s.burrThrown + i) * 0.37 % 1, dead = false });
            }
            s.burrThrown += Tr.n;
            addFx(s, new Fx { type = "burrthrow", x = e.x, y = e.y, a = a0, t = 0, life = 0.4 });
            s.events.Add("burrthrow");
        }
        // a burr in flight, or lying where it fell: it sticks to the hero who meets it (not mid-dash, not up in the air)
        internal static void burrHaz(Game s, Hazard z)
        {
            var h = s.hero; var Tr = CONFIG.elite.traits["burr"];
            if (!z.lay && z.t >= z.fly) { z.lay = true; z.vx = z.vy = 0; }
            if (z.t >= z.life) { z.dead = true; return; }
            if (h.dashT > 0 || h.fly != null || h.hp <= 0 || s.over) return;
            double dx = z.x - h.x, dy = z.y - h.y, rr = h.r + (z.lay ? Tr.@catch : z.r);
            if (dx * dx + dy * dy >= rr * rr) return;
            z.dead = true;
            if (s.burrs.Count >= Tr.max) s.burrs.RemoveAt(0);   // a new one pushes the oldest off
            s.burrs.Add(new BurrOn { t = Tr.stick, spot = s.burrSpot++ % 8, src = z.src });
            s.burrStuck++; s.burrPeak = Max(s.burrPeak, s.burrs.Count);
            addFx(s, new Fx { type = "burrstick", x = h.x, y = h.y, t = 0, life = 0.35 });
            s.events.Add("burrstick");
        }
        // the burrs on the hero fall off one by one as their time runs out
        internal static void burrDrop(Game s, double dt)
        {
            foreach (var b in s.burrs) b.t -= dt;
            while (s.burrs.Count > 0 && s.burrs[0].t <= 0)
            {
                var b = s.burrs[0]; s.burrs.RemoveAt(0);
                addFx(s, new Fx { type = "burroff", x = s.hero.x, y = s.hero.y, spot = b.spot, flip = s.hero.facing < 0, t = 0, life = 0.5 });
            }
        }
        // the elite fell: its burrs on the hero wither and drop all at once, and those in flight or on the ground with them
        internal static void burrShed(Game s, Foe e)
        {
            int n = s.burrs.Count;
            s.burrs.RemoveAll(b => b.src == e.id);
            foreach (var z in s.hazards) if (z.kind == "burr" && z.src == e.id && !z.dead) { z.dead = true; addFx(s, new Fx { type = "burrwilt", x = z.x, y = z.y, t = 0, life = 0.5 }); }
            if (s.burrs.Count == n) return;
            s.burrShed += n - s.burrs.Count;
            addFx(s, new Fx { type = "burrshed", x = s.hero.x, y = s.hero.y, n = n - s.burrs.Count, flip = s.hero.facing < 0, t = 0, life = 0.6 });
            s.events.Add("burrshed");
        }

        // Теневая элита: sink (out of reach, going down) → hide (moved to the spot before the hero, a mark on the ground there)
        // → rise (back in reach, coming up; no steps, no bites till it is up). enemySystem skips its walking while e.blink is set
        internal static void shadeStep(Game s, Foe e, TraitDef Tr, double dt)
        {
            var h = s.hero; var B = e.blink;
            if (B != null)
            {
                B.t += dt;
                if (B.phase == "sink" && B.t >= Tr.sink)
                {
                    addFx(s, new Fx { type = "shadepool", x = e.x, y = e.y, sprite = ENEMIES[e.type].sprite, t = 0, life = 0.5 });   // the pool it left by closes behind it
                    B.phase = "hide"; B.t = 0; e.x = B.tx; e.y = B.ty;
                }
                else if (B.phase == "hide" && B.t >= Tr.warn)
                {
                    B.phase = "rise"; B.t = 0; e.under = false; s.events.Add("shadeup");
                }
                else if (B.phase == "rise" && B.t >= Tr.rise)
                {
                    addFx(s, new Fx { type = "shadepool", x = e.x, y = e.y, sprite = ENEMIES[e.type].sprite, t = 0, life = 0.5 });
                    e.blink = null; e.shadeCd = Tr.every;
                }
                return;
            }
            if ((e.shadeCd -= dt) > 0 || T(e.state) || e.riseT > 0) return;
            double dx = h.x - e.x, dy = h.y - e.y, d = Hypot(dx, dy);
            if (d < Tr.near || d > Tr.far) { e.shadeCd = 0.5; return; }
            double ux = h.moving ? h.dirX : -dx / d, uy = h.moving ? h.dirY : -dy / d;   // ahead of a walking hero; a still one, on its side of him
            e.blink = new FoeBlink { phase = "sink", t = 0, tx = h.x + ux * Tr.ahead, ty = h.y + uy * Tr.ahead * 0.8 };
            e.under = true; e.kbx = e.kby = 0;
            s.shadeBlinks = Or(s.shadeBlinks, 0) + 1;
            s.events.Add("shadedown");
        }

        public static Foe spawnEnemy(Game s, string type, double x = double.NaN, double y = double.NaN)
        {
            var d = ENEMIES[type]; var h = s.hero;
            if (Undef(x))
            {
                double a = s.rng() * PI * 2;
                double R = Hypot(s.view.w, s.view.h) / 2 + 10 + s.rng() * 20;
                x = h.x + Cos(a) * R; y = h.y + Sin(a) * R;
            }
            double hpMul = enemyHpMul(s), dmgMul = enemyDmgMul(s);
            var e = new Foe
            {
                id = s.nextId++, type = type, x = x, y = y, r = d.r,
                hp = d.hp * hpMul, maxHp = d.hp * hpMul,
                speed = d.speed * (0.9 + s.rng() * 0.2) * chMod(s, "enemySpeed", 1, (a, v) => a * v),
                dmg = d.dmg * dmgMul,
                xp = d.xp, boss = d.boss, kbx = 0, kby = 0, flash = 0, orbitCd = 0, dead = false,
                phase = s.rng() * 10,
                state = null, stateT = 0, cdx = 1, cdy = 0,          // ranged / charge behaviour
                actCd = 1 + s.rng() * 2,
            };
            double shot = d.ranged != null ? d.ranged.dmg : d.lord != null ? d.lord.dmg : d.quills != null ? d.quills.dmg : d.lob != null ? d.lob.dmg : d.sap != null ? d.sap.dmg : d.siege != null ? d.siege.dmg : d.lens != null ? d.lens.dmg : d.jet != null ? d.jet.dmg : d.skate != null && d.skate.spray != null ? d.skate.spray.dmg : d.toss != null ? d.toss.dmg : d.mime != null ? d.mime.shard.dmg : double.NaN;
            bool hasShot = d.ranged != null || d.lord != null || d.quills != null || d.lob != null || d.sap != null || d.siege != null || d.lens != null || d.jet != null || (d.skate != null && d.skate.spray != null) || d.toss != null || (d.mime != null && d.mime.shard != null);
            if (hasShot) e.shotDmg = shot * dmgMul;
            if (T(d.burrow)) { e.state = "under"; e.under = true; e.stateT = d.burrow.under[0]; }   // a worm arrives under the ash
            if (T(d.banner)) s.events.Add("bannerup");   // a drum: the banner is up
            if (T(d.dive)) { e.state = "sky"; e.under = true; e.diveCd = d.dive.first; }   // a vulture arrives high up
            if (T(d.shield)) e.shield = d.shield.hits;   // Ледяной щитоносец: shots left before the slab bursts
            if (T(d.egg)) e.hatchT = d.egg.hatch;   // Жаркое яйцо: seconds until it hatches
            if (T(d.rank)) s.castleSeen++;
            if (T(d.mime)) s.mimeSeen++;
            if (T(d.hose)) { s.hosSeen++; e.hosCd = d.hose.first; e.hosX = x; e.hosY = y; e.hosA = e.hosP = e.hosB = e.hosL = e.hosQ = e.hosN = e.hosH = e.hosK = e.hosF = 0; }   // Костяной пожарный: his barrel, his water, his hose
            if (T(d.wrap)) { s.mumSeen++; e.mumCd = d.wrap.first; e.mumN = e.mumU = e.mumLen = e.mumGo = 0; }   // Мумия-размотайка: how long till she may throw, turns paid out, part of the next, the bandage's length
            if (T(d.rink)) { s.ermSeen++; e.ermCd = d.rink.first; }   // Горностай-фигурист: how long till he may cut a ring
            if (T(d.whistle)) { s.rakSeen++; e.rakCd = d.whistle.first; e.rakN = 0; }   // Рак-свистун: how long till he may dig, whistles blown from this hill
            if (T(d.lace)) { s.lacSeen++; e.lacCd = d.lace.first; e.lacN = e.lacB = e.lacAll = 0; }   // Кружевница: how long till she may throw, threads snapped and jerks in this go
            if (T(d.lode)) { s.lodSeen++; e.lodCd = d.lode.first; e.lodN = 0; e.lodHad = false; }   // Железняк: how long till he may hum, pieces on him, whether his iron lies about already
            if (T(d.jinn)) { s.jinSeen++; e.jin = 0; e.jinK = 0; e.jinCd = d.jinn.first; e.spr = "genlamp"; }   // Джинн: in his lamp (0) or out of it (1), the lamp's id, how long till he acts
            if (T(d.flax)) { e.flxCd = d.flax.wrath.first; e.flxI = 0; }   // Полудница in a rage: how long till she may strike, strokes struck
            if (T(d.knife)) { s.vlkSeen++; e.vlk = 0; e.vlkK = 0; e.vlkCd = d.knife.first; e.vlkL = 0; }   // Волкодлак: a man (0) or a wolf (1), his knife's id, how long till he acts, the length of a spring
            if (T(d.stove)) { s.stoveSeen++; e.face = Atan2(s.hero.y - y, s.hero.x - x); e.fed = 0; e.fedN = 0; e.fedXp = 0; e.stoveCd = d.stove.first; e.stoveI = 0; }   // Печь-погорелица: which way her door looks, mouthfuls in her life and in this breath, the crystals she owes
            if (T(d.elk)) e.calm = true;   // Сохатый: minding nobody until something strikes it
            s.enemies.Add(e);
            return e;
        }
    }
}
