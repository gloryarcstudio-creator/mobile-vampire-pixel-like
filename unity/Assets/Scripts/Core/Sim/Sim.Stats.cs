// core.js lines 147–308: the travel pack and the forge, challenge modifiers (and the trials that ride on them), the
// daily setup, weapon stats and the hero's stats.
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
        // Походный мешок (Sanctuary): past the map's title the hero opens his pack: a card choice of items he has not got (no
        // weapons, no boons), taken like a level's cards, as many times as the levels bought. Never on top of other cards
        internal static void kitSystem(Game s)
        {
            if (s.t < CONFIG.kit.at || s.kitTurn || T(s.pendingLevels) || T(s.pendingChests) || s.offer != null) return;
            s.kitLeft--; s.kitTurn = true; s.pendingLevels++; s.kitsOpened = Or(s.kitsOpened, 0) + 1;
            addFx(s, new Fx { type = "kit", x = s.hero.x, y = s.hero.y, t = 0, life = 0.9 });
            s.events.Add("kitopen");
        }

        // Кузня (Sanctuary): the hero's own weapon starts the run a level or two up, and sparks fly off the anvil as the run opens
        internal static void forgeStart(Game s)
        {
            var w = s.weapons[0];
            double up = Min(Or(s.stats.forge, 0), Or(WEAPONS[w.id].max, 1) - w.level);
            if (up <= 0) return;
            w.level += up; restat(s, w); s.buildVersion++;
            addFx(s, new Fx { type = "forge", x = s.hero.x, y = s.hero.y, t = 0, life = 1.4 + 0.36 * up, n = up, lv = w.level, icon = WEAPONS[w.id].icon });
            s.events.Add(up > 1 ? "forge2" : "forge");
        }

        // ---------- stats & build ----------

        // combined value of one challenge modifier over the run's active challenges
        public static double chMod(Game s, string key, double @base, Func<double, double, double> fold)
        {
            double v = @base;
            if (s.challenges != null)
                for (var (l_id, i_id) = (s.challenges, 0); i_id < l_id.Count; i_id++) { var id = l_id[i_id]; var m = CHALLENGES[id].mods; double x = m[key]; if (!Undef(x)) v = fold(v, x); }
            return v;
        }
        internal static readonly Func<double, double, double> MinSet = (a, v) => T(a) ? Min(a, v) : v;
        internal static readonly Func<double, double, double> MaxOf = (a, v) => Max(a, v);
        // «Тающие кристаллы»: seconds a crystal lies on the ground before it melts (0: never)
        public static double gemMelt(Game s) => chMod(s, "gemLife", 0, MinSet);
        // «Гололёд»: how fast the hero's speed eases toward the stick (0 = at once, the usual footing)
        public static double iceGrip(Game s) => chMod(s, "grip", 0, MinSet);
        // «Тень по пятам»: how many seconds behind the hero his shadow walks (0: no shadow)
        public static double heelLag(Game s) => chMod(s, "heels", 0, MinSet);
        // «Кровавая луна»: is the moon trial on this run; and where the moon stands at time t: the next (or present) rise `n`,
        // its `start`, whether it is `up` and the seconds `left` till it rises (or, while up, till it sets)
        public static bool moonTrial(Game s) => chMod(s, "moon", 0, MaxOf) > 0;
        public static MoonPhase moonPhase(double t)
        {
            var M = CONFIG.moon; double k = t - M.first;
            double n = k < 0 ? 0 : Floor(k / M.every) + (k % M.every < M.dur ? 0 : 1), start = M.first + n * M.every;
            bool up = t >= start && t < start + M.dur;
            return new MoonPhase { n = n, start = start, up = up, left = up ? start + M.dur - t : start - t };
        }
        internal static void moonSystem(Game s)
        {
            if (!moonTrial(s)) return;
            var M = CONFIG.moon; var P = moonPhase(s.t);
            if (!P.up && P.left <= M.warn && s.moonWarn != P.n) { s.moonWarn = P.n; s.events.Add("moonwarn"); }
            if (P.up != s.moonUp)
            {
                s.moonUp = P.up;
                if (P.up) { s.moons++; s.events.Add("moonrise"); addFx(s, new Fx { type = "flash", c = "200,30,60", t = 0, life = 0.9 }); } else s.events.Add("moonset");
            }
        }
        // «Матёрые»: every plain foe ages; each `every` s alive it gains a rank (up to `max`): more health (its wound kept), pace,
        // bite and crystal, all counted off what it came with
        // «Неупокоенные»: some of the fallen get up once more, as pale shades, quicker than before, that leave no crystal (CONFIG.restless)
        public static bool restlessOn(Game s) => chMod(s, "restless", 0, MaxOf) > 0;
        // «Забытые капканы»: old traps lie about the field and catch the hero and the foes alike (trapSystem, CONFIG.snares)
        public static bool snaresOn(Game s) => chMod(s, "snares", 0, MaxOf) > 0;
        internal static bool restlessOk(Foe e)
        {
            if (e.boss || e.elite || e.prop || e.restless || e.swallowed || !Undef(e.chain)) return false;
            var d = ENEMIES[e.type];
            return !(T(d.egg) || T(d.final) || T(d.chain) || T(d.rise) || T(d.thief) || T(d.song) || T(d.watch) || T(d.lord));
        }
        internal static void restlessQueue(Game s, Foe e)
        {
            var R = CONFIG.restless; double hp = e.maxHp * R.hp;
            var c = e.Clone();
            c.dead = false; c.restless = true; c.risen = true; c.hp = hp; c.maxHp = hp; c.xp = 0; c.speed = e.speed * R.speed; c.kbx = 0; c.kby = 0; c.flash = 0; c.state = null; c.stateT = 0;
            c.marked = false; c.boundBy = 0; c.gem = null; c.eatT = 0; c.burnT = 0; c.slowT = 0; c.fearT = 0; c.lost = null; c.lasso = null; c.under = false;   // whatever held it when it fell does not hold it now
            s.risers.Add(new Riser { t = R.wait, e = c });
            s.restlessDue++;
            addFx(s, new Fx { type = "restlessmark", x = e.x, y = e.y, t = 0, life = R.wait + 0.05, seed = e.id });
        }
        public static bool seasonedOn(Game s) => chMod(s, "seasoned", 0, MaxOf) > 0;
        internal static void seasonSystem(Game s, double dt)
        {
            var V = CONFIG.seasoned; double cap = CONFIG.hero.speed * V.cap;
            for (var (l_e, i_e) = (s.enemies, 0); i_e < l_e.Count; i_e++) { var e = l_e[i_e];
                if (e.dead || e.boss || e.elite || e.prop || e.sleep || T(e.illusion) || !Undef(e.chain)) continue;
                var d = ENEMIES[e.type];
                if (d.egg != null || d.final || d.chain != null) continue;
                e.age = Or(e.age, 0) + dt;
                double rank = Or(e.vet, 0);
                if (rank >= V.max || e.age < V.every * (rank + 1)) continue;
                if (e.vb == null) e.vb = new FoeVb { hp = e.maxHp, speed = e.speed, dmg = e.dmg, xp = e.xp };
                var b = e.vb; double k = rank + 1;
                e.vet = k; e.maxHp += b.hp * V.hp; e.hp += b.hp * V.hp;
                e.speed = Max(e.speed, Min(b.speed * (1 + V.speed * k), cap)); e.dmg = b.dmg * (1 + V.dmg * k); e.xp = b.xp * (1 + V.xp * k);
                s.seasonRanks++; if (k == V.max) s.seasonTop++;
                addFx(s, new Fx { type = "rankup", x = e.x, y = e.y, r = e.r, k = k, t = 0, life = 0.6 });
                s.events.Add("rankup");
            }
        }
        // «Тесный круг»: is the dusk closing in round the start this run
        public static bool closingOn(Game s) => chMod(s, "closing", 0, MaxOf) > 0;
        // the ring's radius at time t, and the ring it is closing to (with how far into its warning and shrinking we are)
        public static CloseRing closeRing(double t)
        {
            var C = CONFIG.closing;
            double r = C.r[0]; CloseNext next = null;
            for (int i = 0; i < C.at.Length; i++)
            {
                if (t < C.at[i]) break;
                double t1 = C.at[i] + C.warn, k = Max(0, Min(1, (t - t1) / C.shrink));
                double e = k * k * (3 - 2 * k);   // eased: it starts and ends gently
                r = C.r[i] + (C.r[i + 1] - C.r[i]) * e;
                next = k < 1 ? new CloseNext { r = C.r[i + 1], i = i, warn = t < t1, left = t < t1 ? t1 - t : C.shrink * (1 - k) } : null;
                if (k < 1) break;
            }
            return new CloseRing { r = r, next = next };
        }
        public static double goldMultiplier(List<string> ids)
        {
            double n = 0;
            if (ids != null) for (var (l_id, i_id) = (ids, 0); i_id < l_id.Count; i_id++) { var id = l_id[i_id]; n = n + (CHALLENGES[id] != null ? CHALLENGES[id].gold : 0); }
            return 1 + n;
        }
        // gold a run banks per coin picked up: challenges, plus the first daily run of the day
        public static double runGoldMul(Game s) => goldMultiplier(s.challenges) * (s.dailyBonus ? CONFIG.daily.bonus : 1);

        // Вызов дня: hero, map, challenge and run seed follow from the date key ('2026-12-02') alone
        public static DailySetup dailySetup(string key)
        {
            int h = unchecked((int)2166136261u);
            for (int i = 0; i < key.Length; i++) { h ^= key[i]; h = unchecked(h * 16777619); }
            h ^= (int)((uint)h >> 16); h = unchecked(h * unchecked((int)0x85ebca6b)); h ^= (int)((uint)h >> 13); h = unchecked(h * unchecked((int)0xc2b2ae35)); h ^= (int)((uint)h >> 16);   // neighbouring dates far apart
            double seed = (uint)h & 0x7fffffff; var rng = makeRng(seed);
            string pick<TV>(JsMap<TV> o) { var k = o.Keys; return k[(int)Floor(rng() * k.Count)]; }
            return new DailySetup { seed = seed, hero = pick(HEROES), map = pick(MAPS), chal = pick(CHALLENGES) };
        }

        // `extra`: Зеркало-двойник's `amount`, added to the weapon's count of arrows, blades, wolves, runes…
        public static WNums weaponStats(string id, double level, double extra = 0)
        {
            var def = WEAPONS[id];
            var st = def.@base.Clone();
            for (int i = 0; i < level - 1; i++)
            {
                var m = def.levels[i].mod;
                foreach (var k in WNums.Keys) { double v = m[k]; if (!Undef(v)) st[k] += v; }
            }
            if (T(extra) && !Undef(st.count)) st.count += extra;
            else if (T(extra) && !Undef(st.flares)) st.flares += extra;   // the holy flame has no count: the mirror gives it tongues
            else if (T(extra) && !Undef(st.rows)) st.rows += extra;   // nor has the star trail: the mirror lays another row of stars beside it
            return st;
        }
        // …plus Танцовщица клинков's own extra blade for the rune blades and their evolution, Пасечница's bee for the swarm
        public static double extraCount(Game s, string id)
        {
            var st = s.stats; string k = Or(WEAPONS[id].kind, id);
            if (st == null) return 0;
            return Or(st.amount, 0) + (k == "orbit" ? Or(st.bladeCount, 0) : 0) + (k == "bees" ? Or(st.beeCount, 0) : 0) + (k == "bubble" ? Or(st.bubbleMore, 0) : 0) + (k == "lasso" ? Or(st.lassoMore, 0) : 0) + (k == "pipe" ? Or(st.pipeMore, 0) : 0) + (k == "tumble" ? Or(st.tumbleMore, 0) : 0) + (k == "auger" ? Or(st.augerMore, 0) : 0) + (k == "domino" ? Or(st.amount, 0) : 0) + (k == "gorodki" ? Or(st.amount, 0) : 0);   // …and Пасечница's bee, Мыловарка's bubble, Дударь's tune, Дед Ковыль's bush, Рудознатец's auger
        }
        internal static void restat(Game s, Weapon w) { w.st = weaponStats(w.id, Min(w.level, Or(WEAPONS[w.id].max, w.level)), extraCount(s, w.id)); }

        public static void addWeapon(Game s, string id)
        {
            s.weapons.Add(new Weapon { id = id, level = 1, cd = 0.3, tick = 0, st = weaponStats(id, 1, extraCount(s, id)), blades = new List<WeaponBlade>(), radius = 0 });
            s.buildVersion++;
        }

        public static void recalcStats(Game s)
        {
            var st = BASE_STATS.Clone();
            foreach (var kv in s.meta) { var sh = SHRINE[kv.Key]; if (sh != null) st[sh.stat] += sh.per * Min(kv.Value, sh.max); }
            var hm = HEROES[s.heroId] != null ? HEROES[s.heroId].mods : null;
            if (hm != null) foreach (var k in Stats.Keys) { double v = hm[k]; if (!Undef(v)) st[k] += v; }
            foreach (var kv in s.passives)
            {
                var p = PASSIVES[kv.Key];
                st[p.stat] += p.per * kv.Value;
            }
            foreach (var kv in s.boons) if (T(BOONS[kv.Key].stat)) st[BOONS[kv.Key].stat] += BOONS[kv.Key].per * kv.Value;   // Сверх предела
            double omenHp = 1;   // Знамения
            for (var (l_id, i_id) = (s.omens, 0); i_id < l_id.Count; i_id++) { var id = l_id[i_id];
                var o = OMENS[id];
                if (o.mods != null) foreach (var k in Stats.Keys) { double v = o.mods[k]; if (!Undef(v)) st[k] += v; }
                omenHp *= Or(o.hpMul, 1);
            }
            if (hasOmen(s, "wrath")) { var W = CONFIG.omen.wrath; st.might += Min(W.cap, Floor(s.kills / W.per) * W.step); }
            if (hasOmen(s, "hunt")) { var H = CONFIG.omen.hunt; st.might += Min(H.cap, s.trophies) * H.step; }
            if (hasOmen(s, "thick")) st.might += s.thick * CONFIG.omen.thick.step;   // В гуще: the foes pressing round him
            if (hasOmen(s, "rush")) st.might += s.rush * CONFIG.omen.rush.step;   // Разбег: the seconds run without a stop
            if (hasOmen(s, "place") && s.placeLeft > 0) st.might += CONFIG.omen.place.might;   // Место силы: in the golden circle, and `linger` s after
            if (s.chinaGlow > 0) st.crit += s.chinaLuck;   // Посуда к счастью
            if (s.kasMight > 0) st.might += CONFIG.props.kasha.might;   // Горшочек каши: he has had a good bowl
            if (s.irisMight > 0) st.might += CONFIG.omen.iris.might;   // Радуга: he has run under it
            if (s.depGlow > 0) st.might += s.depMight;   // Присядем на дорожку: the milestones behind him…
            if (s.depart != null && s.depart.st == "go") st.speed += CONFIG.omen.depart.speed;   // …and a light step on the road
            if (hasOmen(s, "fork") && s.forkMight > 0) st.might += CONFIG.omen.fork.might.might;   // Распутье: the sword's road
            if (hasOmen(s, "year")) { var Y = CONFIG.omen.year; var n = s.yearSeason;   // Колесо года: what the season gives
              if (n == 0) st.regen += Y.regen; else if (n == 1) st.might += Y.might; else if (n == 2) st.growth += Y.growth; }
            if (hasOmen(s, "poise")) st.might += s.poise * CONFIG.omen.poise.step;   // Без царапины: the steps grown since the last wound
            st.might += chMod(s, "might", 0, (a, v) => a + v);
            st.might += Or(s.whets, 0) * CONFIG.trader.wares["whet"].per;   // Точильные камни from the merchant
            if (s.forkWeak > 0) st.might *= CONFIG.omen.fork.mend.weak;   // Распутье: the price of the heart's road
            if (s.spud != null && s.spud.st == "hands") st.might *= 1 - CONFIG.spud.weak;   // «Горячая картошка»: his hands are full
            if (s.grief != null && s.grief.st == "neck") st.might *= 1 - CONFIG.grief.weak;   // «Горе верёвочкой»: it weeps on his neck
            if (s.apartLack > 0) st.might *= 1 - CONFIG.apart.weak * s.apartLack;   // «Душа нараспашку»: a soul short of its sparks
            st.maxHp = Round(st.maxHp * chMod(s, "hpMul", 1, (a, v) => a * v) * omenHp);
            if (s.slmGrew > 0) st.maxHp += s.slmGrew;   // Летал во сне: he has grown in his sleep
            st.cd = Max(0.4, st.cd);
            s.stats = st;
            var h = s.hero;
            h.maxHp = st.maxHp - Or(s.scar, 0);   // «Шрамы»: the scars take their part off it till the next level
            h.hp = Min(h.hp, h.maxHp);
        }

        public static bool hasOmen(Game s, string id) => Has(s.omens, id);

        public static void addFx(Game s, Fx f)
        {
            if (f.type == "num" && s.fx.Count > 140) return;
            s.fx.Add(f);
        }

        public static void fxSystem(Game s, double dt)
        {
            for (var (l_f, i_f) = (s.fx, 0); i_f < l_f.Count; i_f++) { var f = l_f[i_f];
                f.t += dt;
                if (f.type == "spark") { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 120 * dt; }
                if (f.type == "num") f.y -= 14 * dt;
            }
            s.fx = s.fx.FindAll(f => f.t < f.life);
        }
    }
}
