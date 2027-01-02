// core.js lines 537–682: difficulty curves, spawning, the Lord's arrival, what foe comes next.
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
        // Difficulty curves: linear early, quadratic once dusk falls.
        public static double lateMinutes(Game s) => Max(0, s.t / 60 - CONFIG.late.from);
        // Ночь крепнет: in Вечная ночь the foes grow on top of the usual curves, by a share per minute of the night, compounding,
        // so even a build that mows the crowd down falls in the end
        public static double nightMinute(Game s) { double d = s.t - s.endlessFrom - CONFIG.endless.grow.after; return s.endless && d >= 0 ? Floor(d / 60) + 1 : 0; }   // 1 as the growth begins
        public static double nightMul(Game s, string k)
        {
            var G = CONFIG.endless.grow;
            return s.endless ? Pow(1 + (k == "hp" ? G.hp : G.dmg), Max(0, s.t - s.endlessFrom - G.after) / 60) : 1;
        }
        public static double enemyHpMul(Game s) { double m = s.t / 60, L = lateMinutes(s); return (1 + CONFIG.hpScalePerMin * m + CONFIG.late.hp * L * L) * nightMul(s, "hp"); }
        public static double enemyDmgMul(Game s) { double m = s.t / 60, L = lateMinutes(s); return (1 + CONFIG.dmgScalePerMin * m + CONFIG.late.dmg * L * L) * nightMul(s, "dmg"); }

        // The Dusk Lord's arrival scatters the small fry: ordinary foes melt into the dark (no gems, no kills).
        // Elites, guardians and the magpie stay. A wave of violet rolls out over the field.
        internal static void lordArrival(Game s)
        {
            var h = s.hero; double vw = s.view.w * 0.6, vh = s.view.h * 0.6;
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.boss || e.elite || e.prop || e.sleep || ENEMIES[e.type].thief) continue;   // a sleeping false lantern stays a lantern
                e.dead = true;
                if (Abs(e.x - h.x) < vw && Abs(e.y - h.y) < vh)
                {   // the ones in sight sink into a violet wisp
                    addFx(s, new Fx { type = "die", how = "fade", x = e.x, y = e.y, sprite = ENEMIES[e.type].sprite, flip = h.x < e.x, t = 0, life = 0.7 });
                    addFx(s, new Fx { type = "puff", x = e.x, y = e.y, r = 5, t = 0, life = 0.9, dark = true });
                }
            }
            addFx(s, new Fx { type = "ring", x = h.x, y = h.y, r = 170, c = "#8a4fd6", t = 0, life = 1.1 });
            s.events.Add("lordwave");
        }

        internal static int countAlive(Game s, string type) { int n = 0; for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (!o.dead && o.type == type) n++; } return n; }

        internal static void spawnSystem(Game s, double dt)
        {
            double minutes = s.t / 60;
            double cap = Min(CONFIG.late.spawnMax, CONFIG.spawn.max + CONFIG.late.spawnPerMin * lateMinutes(s));
            double rate = Min(cap, CONFIG.spawn.@base + CONFIG.spawn.perMin * minutes) * (s.finale && !s.endless ? CONFIG.finale.spawnMul : 1)
                * chMod(s, "spawnMul", 1, (a, v) => a * v) * (s.vow != null ? CONFIG.altar.spawnMul : 1);
            if (!s.dusk && minutes >= CONFIG.late.from) { s.dusk = true; s.events.Add("dusk"); }
            if (!s.finale && s.t >= CONFIG.finale.at)
            {
                s.finale = true;
                s.boss = spawnEnemy(s, "dusklord"); lordEnter(s, s.boss);
                s.events.Add("finale"); markRun(s, "lord");
                lordArrival(s);
            }
            s.spawnAcc += rate * dt;
            while (s.spawnAcc >= 1)
            {
                s.spawnAcc -= 1;
                if (s.enemies.Count >= (s.finale && !s.endless ? CONFIG.finale.cap : CONFIG.maxEnemies)) continue;
                string type = pickEnemyType(s);
                var D = ENEMIES[type];
                if (T(D.latch)) { tickNest(s, type); continue; }   // Лесной клещ: a clutch lies in wait in the grass ahead
                if (T(D.dive) && countAlive(s, type) >= D.dive.flock) continue;   // the sky holds so many
                if (T(D.watch) && countAlive(s, type) >= D.watch.max) continue;   // so many on the rounds at once
                if (T(D.banner) && countAlive(s, type) >= D.banner.max) continue;   // so many banners up at once
                if (T(D.lob) && countAlive(s, type) >= D.lob.max) continue;   // so many squirrels about at once
                if (T(D.sap) && countAlive(s, type) >= D.sap.max) continue;   // so many sappers about at once
                if (T(D.siege) && countAlive(s, type) >= D.siege.max) continue;   // so many crossbows on the walls at once
                if (T(D.rank) && countAlive(s, type) >= D.rank.max) continue;   // so many stone towers on the board at once
                if (T(D.stove) && countAlive(s, type) >= D.stove.max) continue;   // so many stoves out for a walk at once
                if (T(D.jinn))
                {   // Джинн: one lamp at a time, a while between them
                    if (s.t < s.jinNext || s.jins.Exists(q => q.st != "gone") || countAlive(s, type) >= D.jinn.max) continue;
                    s.jinNext = s.t + D.jinn.gap;
                }
                if (T(D.flax)) { flxCome(s, type); continue; }   // Полудница: no foe yet
                if (T(D.knife))
                {   // Волкодлак: one at a time (on his feet or lying), a while between them
                    if (s.t < s.vlkNext || s.knives.Exists(q => q.st != "gone") || countAlive(s, type) >= D.knife.max) continue;
                    s.vlkNext = s.t + D.knife.gap;
                }
                if (T(D.hose) && countAlive(s, type) >= D.hose.max) continue;   // so many firemen
                if (T(D.wrap) && countAlive(s, type) >= D.wrap.max) continue;   // so many mummies
                if (T(D.rink) && countAlive(s, type) >= D.rink.max) continue;   // so many figure skaters
                if (T(D.whistle) && countAlive(s, type) >= D.whistle.max) continue;   // so many whistling crayfish
                if (T(D.lace) && countAlive(s, type) >= D.lace.max) continue;   // so many lace-makers
                if (T(D.lode) && countAlive(s, type) >= D.lode.max) continue;   // and so many lodestone beetles
                if (T(D.mime) && countAlive(s, type) >= D.mime.max) continue;   // so many crystal dancers about at once
                if (T(D.lens) && countAlive(s, type) >= D.lens.max) continue;   // so many lenses about at once
                if (T(D.jet) && countAlive(s, type) >= D.jet.max) continue;   // so many nozzles about at once
                if (T(D.skate) && countAlive(s, type) >= D.skate.max) continue;   // so many striders on the water at once
                if (T(D.prowl) && countAlive(s, type) >= D.prowl.max) continue;   // so many snow leopards about at once
                if (T(D.howl))   // Седая волчица: one pack at a time, and a while between them
                {
                    if (s.t < s.packNext || countAlive(s, type) >= D.howl.max) continue;
                    s.packNext = s.t + D.howl.gap;
                }
                if (T(D.rides))   // Шальной ковёр: so many about at once, a while between them
                {
                    if (s.t < s.rugNext || countAlive(s, type) >= D.rides.max) continue;
                    s.rugNext = s.t + D.rides.gap;
                }
                if (T(D.hear) && countAlive(s, type) >= D.hear.max) continue;   // so many blind diggers about at once
                if (T(D.gaze) && countAlive(s, type) >= D.gaze.max) continue;   // so many scarecrows about at once
                if (T(D.jab) && countAlive(s, type) >= D.jab.max) continue;   // so many herons about at once
                if (T(D.moth) && countAlive(s, type) >= D.moth.max) continue;   // so many fire moths about at once
                if (T(D.toss) && countAlive(s, type) >= D.toss.max) continue;   // so many reapers in the rye at once
                if (T(D.plague))   // Саранча: a lot at a time, a while between them, so many about at once
                {
                    if (s.t < s.locNext || countAlive(s, type) + D.plague.lot > D.plague.max) continue;
                    s.locNext = s.t + D.plague.gap; s.locLots++;
                }
                if (T(D.gaggle))   // Гуси: a gander and his geese, a while between gaggles, so many about at once
                {
                    if (s.t < s.gooseNext || s.gaggles.Count >= D.gaggle.max) continue;
                    s.gooseNext = s.t + D.gaggle.gap; gaggleSpawn(s, type);
                    continue;
                }
                if (T(D.elk))   // so many elks in the wood at once, and one comes only so often
                {
                    if (s.t < s.elkNext || countAlive(s, type) >= D.elk.max) continue;
                    s.elkNext = s.t + D.elk.gap;
                }
                if (T(D.song))
                {   // Поющий лик: a head sunk in the sand on the hero's way, so many at once
                    if (countAlive(s, type) < D.song.max) faceSpawn(s, type);
                    continue;
                }
                if (T(D.chain))
                {   // Жильный многоног: a whole chain at once, so many chains at once
                    var chains = new HashSet<double>();
                    for (var (l_o, i_o) = (s.enemies, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if (!o.dead && T(o.chain)) chains.Add(o.chain); }
                    if (chains.Count < D.chain.max) crawlerSpawn(s, type);
                    continue;
                }
                var e = spawnEnemy(s, type); double pack = D.pack;
                // pack hunters arrive together, fanned out around the first one
                for (int i = 1; i < Or(pack, 0); i++) spawnEnemy(s, type, e.x + (s.rng() - 0.5) * 16, e.y + (s.rng() - 0.5) * 16);
                if (T(D.howl)) for (int i = 0; i < D.howl.brood; i++) spawnEnemy(s, D.howl.kin, e.x + (s.rng() - 0.5) * 30, e.y + (s.rng() - 0.5) * 30);   // her wolves
                if (T(D.plague)) for (int i = 1; i < D.plague.lot; i++) spawnEnemy(s, type, e.x + (s.rng() - 0.5) * 40, e.y + (s.rng() - 0.5) * 40);   // the rest of the lot
            }
            if (s.endless && nightMinute(s) > s.nightMin)
            {   // Ночь крепнет: it begins, then a toll at each full minute of it
                if (++s.nightMin == 1) s.events.Add("nightdeep");
                s.events.Add("nightgrow");
            }
            if (s.endless && s.t >= s.nextLord && s.boss == null)
            {   // the Lord rises again every few minutes of Вечная ночь
                s.nextLord = s.t + CONFIG.endless.lordEvery;
                s.boss = spawnEnemy(s, "dusklord"); lordEnter(s, s.boss);
                s.events.Add("lordback"); markRun(s, "lord");
            }
            if (s.risers.Count > 0)
            {   // the drowned get up again where they sank
                for (var (l_r, i_r) = (s.risers, 0); i_r < l_r.Count; i_r++) { var r = l_r[i_r];
                    r.t -= dt;
                    if (r.t > 0) continue;
                    r.e.id = s.nextId++;
                    if (r.e.restless)
                    {   // «Неупокоенные»: a pale shade climbs out of the ground
                        r.e.riseT = r.e.riseMax = CONFIG.restless.rise; s.enemies.Add(r.e); s.restlessUp++;
                        addFx(s, new Fx { type = "restless", x = r.e.x, y = r.e.y, r = r.e.r, t = 0, life = CONFIG.restless.rise + 0.2, seed = r.e.id });
                        s.events.Add("restless");
                        continue;
                    }
                    r.e.riseT = CONFIG.bog.riseT;
                    s.enemies.Add(r.e);
                    addFx(s, new Fx { type = "puff", x = r.e.x, y = r.e.y + r.e.r * 0.6, r = 7, t = 0, life = 0.45 });
                    s.events.Add("rise");
                }
                s.risers = s.risers.FindAll(r => r.t > 0);
            }
            if (s.finale && !s.endless) return;   // only the Lord and his summons from here on
            if (s.t >= s.thiefT)
            {   // a magpie lands near the hero with a hoard, then makes off with it
                s.thiefT = s.t + CONFIG.thief.every;
                double a = s.rng() * PI * 2, R = Min(s.view.w, s.view.h) * 0.3;
                var e = spawnEnemy(s, "magpie", s.hero.x + Cos(a) * R, s.hero.y + Sin(a) * R);
                e.life = CONFIG.thief.life; e.state = "perch"; e.stateT = 0.5; e.cdx = Or(Cos(a), 1);
                s.events.Add("thief");
            }
            if (s.t >= s.nextSwarm)
            {
                s.nextSwarm += CONFIG.swarmEvery;
                double n = 18 + Floor(minutes * 4);
                double R = Hypot(s.view.w, s.view.h) / 2 + 12;
                for (int i = 0; i < n; i++)
                {
                    double a = (i / n) * PI * 2;
                    spawnEnemy(s, MAPS[s.mapId].swarm[s.t > 150 ? 1 : 0], s.hero.x + Cos(a) * R, s.hero.y + Sin(a) * R);
                }
                s.events.Add("swarm");
            }
            if (s.t >= s.nextElite)
            {
                s.nextElite += CONFIG.elite.every * (hasOmen(s, "hunt") ? CONFIG.omen.hunt.every : 1);   // Охотничий азарт calls them sooner
                var et = pickEnemyType(s);
                while (T(ENEMIES[et].elk) || T(ENEMIES[et].plague) || T(ENEMIES[et].rides) || T(ENEMIES[et].gaggle) || T(ENEMIES[et].knife) || T(ENEMIES[et].jinn) || T(ENEMIES[et].flax)) et = pickEnemyType(s);   // Сохатый is no one's champion, nor is a locust, a carpet, a goose or a Волкодлак
                makeElite(s, spawnEnemy(s, et));
                s.events.Add("elite");
            }
            if (s.t >= s.nextBoss && s.boss != null && ENEMIES[s.boss.type].final) s.nextBoss = s.t + 20;   // the guardian waits for the Lord
            if (s.t >= s.nextBoss)
            {
                s.nextBoss += CONFIG.bossEvery;
                s.boss = spawnEnemy(s, MAPS[s.mapId].boss);
                s.events.Add("boss"); markRun(s, "boss", MAPS[s.mapId].boss);
            }
        }

        public static string pickEnemyType(Game s)
        {
            double total = 0;
            var opts = new List<KeyValuePair<string, double>>();
            var M = MAPS[s.mapId];
            foreach (var id in M.roster)
            {
                var d = ENEMIES[id]; double from = M.from != null && !Undef(M.from[id]) ? M.from[id] : d.from;
                if (s.t < from) continue;
                // fresh types ramp in; old types fade a little
                double age = s.t - from;
                double w = d.weight * Min(1, 0.3 + age / 60) * (age > 300 ? 0.5 : 1);
                opts.Add(new KeyValuePair<string, double>(id, w)); total += w;
            }
            double r = s.rng() * total;
            for (var (l_o, i_o) = (opts, 0); i_o < l_o.Count; i_o++) { var o = l_o[i_o]; if ((r -= o.Value) <= 0) return o.Key; }
            return opts[0].Key;
        }

        // an elite: bigger, tougher, carries a chest, and has one gift from CONFIG.elite.traits
        // `force`: this gift (tests). Теневая элита is not given to kinds that already go under or up on their own
        internal static bool shadeable(EnemyDef d) => !(T(d.burrow) || T(d.dive) || T(d.latch) || T(d.song) || T(d.chain));
        internal static bool bindable(EnemyDef d) => !(T(d.burrow) || T(d.thief));   // Связующая элита: not one that spends its life under the ash
        internal static bool twinnable(EnemyDef d) => shadeable(d) && !T(d.thief) && !T(d.rise);   // Двоящаяся элита: not one that sinks and gets up again
        internal static bool gluttonable(EnemyDef d) => !T(d.burrow) && !T(d.thief);   // Ненасытная элита: not one under the ash, not a magpie
        internal static bool hurlerable(EnemyDef d) => !(T(d.burrow) || T(d.dive) || T(d.thief) || T(d.latch) || T(d.song) || T(d.chain) || T(d.egg) || T(d.@float) || T(d.wobble) || T(d.ghost));   // Элита-метательница: one that walks the ground
        // what a hurler may grab: a plain foe in the open that walks (no burrower, diver, tick, chained crawler, singing face,
        // flier or ghost), not one already held, caught in a trap or busy with a state of its own
        internal static bool hurlable(Foe o) => edible(o) && !T(o.state) && o.hurl == null && !(o.trapT > 0) && hurlerable(ENEMIES[o.type]);
        internal static bool rewindable(EnemyDef d) => shadeable(d) && !T(d.thief) && !T(d.rise) && !T(d.egg);
        internal static bool taborable(EnemyDef d) => !(T(d.thief) || T(d.egg) || T(d.burrow) || T(d.dive) || T(d.latch) || T(d.song));   // Элита с бубном: one that stays above the ground
        // who keeps time with it: a plain foe in the open that walks at the hero of its own accord (no thief, egg, singing face, crawler, flier on the dive, elk)
        internal static bool dances(Foe o)
        {
            var d = ENEMIES[o.type];
            return !o.dead && !(o.quiltN > 0) && !o.boss && !o.elite && !o.prop && !o.sleep && !T(o.illusion) && !o.under && o.blink == null && !(o.riseT > 0) && o.thrall == null && o.hurl == null && o.lasso == null && o.bub == null && !o.net && !(o.pile > 0)
                && !T(d.thief) && !T(d.egg) && !T(d.song) && !T(d.chain) && !T(d.dive) && !T(d.elk) && !T(d.final);
        }
        internal static bool toyable(EnemyDef d) => shackleable(d) && !(T(d.charge) || T(d.@float) || T(d.ranged) || T(d.rides) || T(d.jab) || T(d.elk) || T(d.gaze) || T(d.toss) || T(d.moth) || T(d.howl) || T(d.rank) || T(d.lode) || T(d.lace) || T(d.whistle) || T(d.rink) || T(d.wrap) || T(d.hose) || T(d.mime) || T(d.stove) || T(d.knife) || T(d.jinn) || T(d.flax));   // Заводная элита: one that simply walks at the hero, so her pace is seen
        internal static bool matryable(EnemyDef d) => toyable(d) && !(T(d.rise) || T(d.split) || T(d.mimic) || T(d.gaggle) || T(d.plague));   // Элита-матрёшка: a walker that falls once and for all
        internal static bool leechable(EnemyDef d) => !(T(d.thief) || T(d.egg));   // Элита-пиявка: not a magpie or an egg
        internal static bool burrable(EnemyDef d) => !(T(d.burrow) || T(d.thief) || T(d.egg));   // Репейная элита: not one that lives under the ash, a magpie or an egg   // Возвратная элита: not one that sinks and gets up again, a magpie or an egg
        internal static bool shackleable(EnemyDef d) => !(T(d.burrow) || T(d.dive) || T(d.thief) || T(d.latch) || T(d.song) || T(d.chain) || T(d.egg));   // Кандальная элита: one that walks the ground and can be dragged
        // what a glutton may swallow: a plain foe in the open (not an elite, a guardian, a lantern, a double, one under the ground
        // or coming up out of it, one sunk in its shadow, a magpie or an egg)
        internal static bool edible(Foe o) => !o.dead && !(o.turT > 0) && !(o.depT > 0) && !(o.sawI > 0) && !(o.quiltN > 0) && !(o.huskHp > 0) && !o.elite && !o.boss && !o.prop && !o.sleep && !T(o.under) && !T(o.illusion) && !(o.riseT > 0) && !T(o.blink) && o.bub == null && !o.net && !(o.pile > 0)
            && !T(ENEMIES[o.type].thief) && !T(ENEMIES[o.type].egg) && !T(ENEMIES[o.type].final);
    }
}
