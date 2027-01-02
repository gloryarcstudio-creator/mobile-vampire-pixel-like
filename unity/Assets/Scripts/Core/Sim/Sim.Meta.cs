// core.js 7207–7444: what lasts between runs (sr_meta in the JavaScript version): achievements, the bestiary, the armory
// and weapon mastery, the chronicle and its records, the day's errands, maps and heroes bought, the shrine.
// The JavaScript meta is a loose object that main.js fills in field by field; here it is the Meta class, its fields
// named as in sr_meta so a saved file reads the same.
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;
using static Twilight.Core.Js;

namespace Twilight.Core
{
    public sealed class Meta
    {
        public double gold = 0;
        public JsMap<double> levels = new JsMap<double>();   // shrine levels
        public double wins = 0;
        public List<string> heroes = new List<string>();      // heroes bought
        public string hero = "wanderer";
        public List<string> maps = new List<string>();        // maps bought or earned
        public string map = "forest";
        public List<string> tips;                             // tips already shown (null: never set)
        public bool tipsOff;
        public List<string> ach;                              // achievements reached (null: never set)
        public List<string> chal = new List<string>();        // trials picked for the next run
        public JsMap<double> beasts = new JsMap<double>();    // kills per foe type over all runs
        public JsMap<double> wounds = new JsMap<double>();    // health each foe took from the hero
        public JsMap<double> felled = new JsMap<double>();    // falls per foe that struck the last blow
        public JsMap<double> evs = new JsMap<double>();       // map events met
        public JsMap<double> gifts = new JsMap<double>();     // elite gifts met
        public double nightBest = 0;
        public JsMap<double> arms = new JsMap<double>();      // runs per weapon held
        public JsMap<double> armKills = new JsMap<double>();  // kills per base weapon (mastery)
        public List<ChronEntry> runs = new List<ChronEntry>();
        public Recs recs = new Recs();
        public DailyRec daily = new DailyRec();
        public QuestDay quests;
        public JsMap<bool> looks = new JsMap<bool>();         // Облик победителя picked per hero
        public AimPin aim;                                    // Цель забега: the pinned achievement
    }

    // the achievement pinned by the player and the best count reached since
    public sealed class AimPin
    {
        public string id;
        public double best = 0;
    }
    // how far a run has come to an achievement (see aimState)
    public struct AimState
    {
        public double v, goal;
        public string need;   // 'map', 'chal' or null
        public bool lost, live;
    }

    // Вызов дня: the last day played, the streak, the best time on the day bestDay
    public sealed class DailyRec
    {
        public string last;
        public double streak = 0, bestStreak = 0;
        public string bestDay;
        public double best = 0;
    }

    // one line of the chronicle (chronicleEntry)
    public sealed class ChronEntry
    {
        public string day, r, h, m;
        public double t = double.NaN, lv = double.NaN, k = double.NaN, g = double.NaN;
        public List<string> w;
        public string top;
        public List<string> c;
        public double dy = double.NaN, td = double.NaN, n = double.NaN, st = double.NaN, lords = double.NaN;
        public string by;
        public double id = double.NaN;

        public double Rec(string key)
        {
            switch (key)
            {
                case "k": return k;
                case "lv": return lv;
                case "g": return g;
                case "td": return td;
                case "n": return n;
                case "st": return st;
            }
            return double.NaN;
        }
    }

    public sealed class RunRec { public double runs = 0, wins = 0, best = 0; }
    public sealed class TopRec { public double v = double.NaN; public string h, m, day, w; }

    public sealed class Recs
    {
        public JsMap<RunRec> heroes;   // null in an older save: rebuilt from the runs it keeps
        public JsMap<TopRec> top;      // the same
        public double n = double.NaN, time = double.NaN, kills = double.NaN;
        public JsMap<RunRec> maps;
    }

    public sealed class QuestDay
    {
        public string day;
        public List<Quest> list;
        public bool bonus;
    }

    public sealed class Quest
    {
        public string k, arg;
        public double goal = double.NaN, tier = double.NaN;
        public string text;
        public double best = 0;
        public bool done;
    }

    public sealed class MasteryUp { public string id; public double rank, gold; }

    // what banking a run writes on it, kept in a saved run: a run that goes on into Вечная ночь banks a second time
    public sealed partial class Game
    {
        public double chronId = double.NaN;     // its chronicle line
        public List<string> armsBanked;
        public JsMap<double> hurtBanked;
        public double goldBanked = double.NaN;
        public JsMap<double> recBase;           // the records before the run (results screen)
        public bool banked;
    }

    public static partial class Sim
    {
        static bool HasChal(Game s, string id) => s.challenges != null && s.challenges.Contains(id);

        public static JsMap<double> runStats(Game s, Meta meta)
        {
            bool won = s.won;
            double W(bool c) => c ? 1 : 0;
            double Z(double v) => Or(v, 0);
            var st = new JsMap<double>
            {
                ["t"] = s.t, ["kills"] = s.kills, ["level"] = s.level, ["gold"] = s.gold, ["bossKills"] = s.bossKills, ["evolutions"] = s.evolutions,
                ["cleanT"] = double.IsNaN(s.firstHurt) ? s.t : s.firstHurt, ["won"] = W(won), ["night"] = s.endless ? s.t : 0,
                ["wonPass"] = W(won && s.mapId == "pass"), ["wonAsh"] = W(won && s.mapId == "ash"), ["wonMarsh"] = W(won && s.mapId == "marsh"),
                ["wonRuins"] = W(won && s.mapId == "ruins"), ["wonMines"] = W(won && s.mapId == "mines"), ["wonDunes"] = W(won && s.mapId == "dunes"), ["wonField"] = W(won && s.mapId == "field"),
                ["wonTrials"] = won ? (s.challenges?.Count ?? 0) : 0,
                ["wonDark"] = W(won && HasChal(s, "dark")), ["wonHedge"] = W(won && HasChal(s, "hedge")), ["wonPnk"] = W(won && HasChal(s, "pnk")), ["wonWrm"] = W(won && HasChal(s, "wrm")), ["wonKnt"] = W(won && HasChal(s, "knt")), ["wonCuf"] = W(won && HasChal(s, "cuf")), ["wonBelt"] = W(won && HasChal(s, "belt")), ["wonGiant"] = W(won && HasChal(s, "giant")), ["wonOdd"] = W(won && HasChal(s, "odd")), ["wonApart"] = W(won && HasChal(s, "apart")), ["wonGrief"] = W(won && HasChal(s, "grief")), ["wonChasm"] = W(won && HasChal(s, "chasm")), ["wonSpud"] = W(won && HasChal(s, "spud")), ["wonVault"] = W(won && HasChal(s, "vault")), ["wonFate"] = W(won && HasChal(s, "fate")), ["wonRestless"] = W(won && HasChal(s, "restless")), ["wonSnares"] = W(won && HasChal(s, "snares")), ["wonScars"] = W(won && HasChal(s, "scars")), ["wonShy"] = W(won && HasChal(s, "shy")), ["wonStare"] = W(won && HasChal(s, "stare")), ["wonPouch"] = W(won && HasChal(s, "pouch")),
                ["wonClosing"] = W(won && HasChal(s, "closing")), ["wonMoon"] = W(won && HasChal(s, "moon")), ["wonSeasoned"] = W(won && HasChal(s, "seasoned")),
                ["wonLone"] = W(won && HasChal(s, "lone")), ["wonPowder"] = W(won && HasChal(s, "powder")), ["wonMelt"] = W(won && HasChal(s, "melt")),
                ["wonIce"] = W(won && HasChal(s, "ice")), ["wonHeels"] = W(won && HasChal(s, "heels")), ["wonHunger"] = W(won && HasChal(s, "hunger")),
                ["beasts"] = beastsKnown(meta, s).Count, ["witnessed"] = witnessed(meta), ["evoKinds"] = evolutionsKnown(meta, s).Count,
                ["mortarBest"] = Z(s.mortarBest), ["yawnBest"] = Z(s.yawnBest), ["leagueBest"] = Z(s.leagueBest), ["clothBest"] = Z(s.clothBest), ["turBest"] = Z(s.turBest), ["phoBest"] = Z(s.phoBest), ["rodBest"] = Z(s.rodBest), ["seaBest"] = Z(s.seaBest), ["uzdBest"] = Z(s.uzdBest), ["zhmWon"] = Z(s.zhmWon), ["molAll"] = Z(s.molAll), ["papSets"] = Z(s.papSets), ["panBest"] = Z(s.panBest), ["oxoBest"] = Z(s.oxoBest), ["rshClean"] = Z(s.rshClean), ["sklFull"] = Z(s.sklFull), ["uhvFull"] = Z(s.uhvFull), ["rubBest"] = Z(s.rubBest), ["dsyKinds"] = Z(s.dsyKinds), ["slmBest"] = Z(s.slmBest), ["eglBest"] = Z(s.eglBest), ["gstBest"] = Z(s.gstBest), ["dwnBest"] = Z(s.dwnBest), ["crnBest"] = Z(s.crnBest), ["snzBest"] = Z(s.snzBest), ["kasBest"] = Z(s.kasBest), ["mlkBest"] = Z(s.mlkBest), ["dvoBest"] = Z(s.dvoBest), ["btrBest"] = Z(s.btrBest), ["kosBest"] = Z(s.kosBest), ["emlBest"] = Z(s.emlBest), ["muhBest"] = Z(s.muhBest), ["sauBest"] = Z(s.sauBest), ["fernBest"] = Z(s.fernBest), ["seineBest"] = Z(s.seineBest), ["swordBest"] = Z(s.swordBest), ["salBest"] = Z(s.salBest), ["salBirds"] = Z(s.salBirds), ["traderBuys"] = Z(s.traderBuys), ["shards"] = Z(s.shards), ["heroesWon"] = heroesWon(meta, s),
                ["magpies"] = Or(meta?.beasts?["magpie"] ?? double.NaN, 0) + Or(s.killsBy?["magpie"] ?? double.NaN, 0),
                ["vows"] = Z(s.vowsKept), ["rainsDry"] = Z(s.rainsDry), ["herdBest"] = Z(s.herdBest),
                ["thunderBest"] = Math.Max(Z(s.thunderBest), s.thunder != null && s.thunder.@out < 0 ? s.thunder.kills : 0),
                ["caveBest"] = Z(s.caveBest), ["helmBest"] = Z(s.helmBest), ["gasBest"] = Z(s.gasBest), ["veinDone"] = Z(s.veinDone), ["funnelBest"] = Z(s.funnelBest),
                ["swnBest"] = Z(s.swnBest), ["krsBest"] = Z(s.krsBest), ["jstWon"] = Z(s.jstWon), ["trlBest"] = Z(s.trlBest), ["kchSuns"] = Z(s.kchSuns), ["krvFull"] = Z(s.krvFull), ["sphRight"] = Z(s.sphRight), ["hosBest"] = Z(s.hosBest), ["mumBared"] = Z(s.mumBared), ["ermBest"] = Z(s.ermBest), ["rakShoved"] = Z(s.rakShoved), ["lodVain"] = Z(s.lodVain), ["lacCut"] = Z(s.lacCut), ["anvDone"] = Z(s.anvDone), ["castleBest"] = Z(s.castleBest), ["vlkBest"] = Z(s.vlkBest), ["jinRubs"] = Z(s.jinRubs), ["flxDone"] = Z(s.flxDone), ["mimeBroke"] = Z(s.mimeBroke), ["stoveFull"] = Z(s.stoveFull), ["gateBest"] = Z(s.gateBest), ["organFull"] = Z(s.organFull), ["fairies"] = Z(s.fairyDone), ["wispChains"] = Z(s.wispChains), ["dewBlooms"] = Z(s.dewBlooms), ["samTeas"] = Z(s.samTeas), ["sawBest"] = Z(s.sawBest), ["drakeHatched"] = Z(s.drakeHatched), ["smanBig"] = Z(s.smanBig), ["bkhRich"] = Z(s.bkhRich), ["hutSat"] = Z(s.hutSat), ["rugRides"] = Z(s.rugRides), ["gooseBest"] = Z(s.gooseBest),
                ["murkBest"] = Math.Max(Z(s.murkBest), s.murk != null ? s.murk.most : 0), ["watchHeld"] = Z(s.watchHeld),
                ["sailBest"] = Math.Max(Z(s.sailBest), s.sail != null && s.sail.ride ? s.sail.rams : 0),
                ["alarmBest"] = Math.Max(Z(s.alarmBest), s.alarmOn ? Z(s.alarmEv) : 0), ["tidesDry"] = Z(s.tidesDry), ["avalDry"] = Z(s.avalDry),
                ["windBest"] = Math.Max(Z(s.windBest), s.windOn ? Z(s.windEv) : 0), ["eliteKinds"] = s.eliteKinds?.Count ?? 0,
                ["streak"] = s.daily != null && meta?.daily != null && meta.daily.last == s.daily ? meta.daily.streak : 0,
                ["shook"] = Z(s.ticksShook), ["chainsClean"] = Z(s.chainsClean), ["songsMissed"] = Z(s.songsMissed), ["dodges"] = Z(s.dodges), ["blown"] = Z(s.blown),
                ["unpricked"] = s.mapId == "forest" && !(s.hurtBy != null && s.hurtBy["hedgehog"] > 0) ? s.t : 0,
                ["untouched"] = s.mapId == "dunes" && !(s.diveHits > 0) ? s.t : 0,
                ["quiet"] = s.mapId == "ruins" && !(s.horns > 0) ? s.t : 0,
            };
            return st;
        }

        // marks newly reached achievements in meta, pays their gold, returns their ids
        public static List<string> checkAchievements(Game s, Meta meta)
        {
            var st = runStats(s, meta);
            var fresh = new List<string>();
            meta.ach = meta.ach ?? new List<string>();
            foreach (var kv in ACHIEVEMENTS)
            {
                var a = kv.Value;
                if (meta.ach.Contains(kv.Key) || !(st[a.stat] >= a.goal)) continue;
                meta.ach.Add(kv.Key); meta.gold += a.gold; fresh.Add(kv.Key);
            }
            return fresh;
        }

        // Цель забега: one achievement the player pinned (meta.aim). How far this run has come (`v` of `goal`), what it
        // lacks for it at all (`need`), whether a slip has already `lost` it, and whether its count moves during a run
        // (`live`: a win, the streak of days or the heroes' wins do not)
        static readonly HashSet<string> AIM_STILL = new HashSet<string> { "wonTrials", "heroesWon", "streak" };
        static readonly HashSet<string> AIM_ALL = new HashSet<string> { "beasts", "witnessed", "evoKinds", "magpies" };   // added up over all runs
        public static AimState aimState(Game s, Meta meta, string id, JsMap<double> st = null)
        {
            st = st ?? runStats(s, meta);
            var a = ACHIEVEMENTS[id]; var ch = s.challenges;
            string need = a.maps != null && Array.IndexOf(a.maps, s.mapId) < 0 ? "map" : a.chal != null ? (ch.Contains(a.chal) ? null : "chal")
                : a.stat == "wonTrials" && ch.Count < a.goal ? "chal" : null;
            bool lost = need == null && (a.stat == "cleanT" ? s.firstHurt < a.goal : a.stat == "untouched" ? s.diveHits > 0
                : a.stat == "unpricked" ? s.hurtBy != null && s.hurtBy["hedgehog"] > 0 : a.stat == "quiet" && s.horns > 0);
            return new AimState { v = Math.Min(a.goal, Math.Floor(Or(st[a.stat], 0))), goal = a.goal, need = need, lost = lost, live = a.goal > 1 && !AIM_STILL.Contains(a.stat) };
        }
        // the achievement of a single run this one came nearest to without getting it (at least CONFIG.aimNear of the way), or null
        public static string aimNear(Game s, Meta meta)
        {
            var st = runStats(s, meta);
            string best = null; double bk = CONFIG.aimNear;
            foreach (var kv in ACHIEVEMENTS)
            {
                if (meta.ach != null && meta.ach.Contains(kv.Key) || AIM_ALL.Contains(kv.Value.stat)) continue;
                var A = aimState(s, meta, kv.Key, st); double k = A.v / A.goal;
                if (A.live && A.need == null && k < 1 && (best != null ? k > bk : k >= bk)) { best = kv.Key; bk = k; }
            }
            return best;
        }
        // the run is over: the pinned goal keeps the best count so far; reached, it is let go
        public static void bankAim(Game s, Meta meta)
        {
            var m = meta.aim;
            if (m == null) return;
            if (meta.ach != null && meta.ach.Contains(m.id)) { meta.aim = null; return; }
            m.best = Math.Max(Or(m.best, 0), aimState(s, meta, m.id).v);
        }

        // ---------- bestiary ----------
        // kills per enemy type across runs live in meta.beasts; a type is known after the first kill
        public static List<string> beastsKnown(Meta meta, Game s)
        {
            var b = meta?.beasts; var run = s?.killsBy;
            var out_ = new List<string>();
            foreach (var id in ENEMIES.Keys) if (T(b?[id] ?? double.NaN) || T(run?[id] ?? double.NaN)) out_.Add(id);
            return out_;
        }

        // Очевидец: the map events and elite gifts met over all runs
        public static double witnessed(Meta meta)
        {
            double n = 0;
            if (meta?.evs != null) foreach (var kv in meta.evs) if (kv.Value > 0) n++;
            if (meta?.gifts != null) foreach (var id in CONFIG.elite.traits.Keys) if (meta.gifts[id] > 0) n++;
            return n;
        }

        // ---------- Оружейная ----------
        // ids held this run; an evolution counts its base weapon too
        public static List<string> armsOfRun(Game s)
        {
            var out_ = new List<string>();
            foreach (var w in armsOf(s))
            {
                if (!out_.Contains(w.id)) out_.Add(w.id);
                var from = WEAPONS[w.id]?.from;
                if (from != null && !out_.Contains(from)) out_.Add(from);
            }
            return out_;
        }

        // banked once per weapon per run, even when Вечная ночь banks the run twice
        public static void bankArms(Game s, Meta meta)
        {
            meta.arms = meta.arms ?? new JsMap<double>();
            s.armsBanked = s.armsBanked ?? new List<string>();
            foreach (var id in armsOfRun(s))
            {
                if (!WEAPONS.Has(id) || s.armsBanked.Contains(id)) continue;
                meta.arms[id] = Or(meta.arms[id], 0) + 1; s.armsBanked.Add(id);
            }
        }

        // Мастерство оружия: a weapon's kills over all runs (its evolution's counted for it) give it ranks
        public static string armBase(string id) => WEAPONS[id]?.from ?? id;
        public static double masteryRank(double n) { double r = 0; foreach (var st in CONFIG.mastery.steps) if (n >= st) r++; return r; }

        // what each base weapon would stand at if the run were banked now
        public static JsMap<double> masteryOfRun(Game s, Meta meta)
        {
            var K = meta?.armKills; var B = s.killsWBanked; var out_ = new JsMap<double>();
            if (s.killsW != null)
                foreach (var kv in s.killsW)
                {
                    string b = armBase(kv.Key);
                    out_[b] = (out_.Has(b) ? out_[b] : Or(K?[b] ?? double.NaN, 0)) + kv.Value - Or(B?[kv.Key] ?? double.NaN, 0);
                }
            return out_;
        }

        public static List<MasteryUp> bankMastery(Game s, Meta meta)
        {
            var K = meta.armKills = meta.armKills ?? new JsMap<double>();
            var M = CONFIG.mastery; var now = masteryOfRun(s, meta); var out_ = new List<MasteryUp>();
            foreach (var kv in now)
            {
                double r0 = masteryRank(Or(K[kv.Key], 0)), r1 = masteryRank(kv.Value);
                K[kv.Key] = kv.Value;
                for (double r = r0 + 1; r <= r1; r++) { meta.gold += M.gold[(int)r - 1]; out_.Add(new MasteryUp { id = kv.Key, rank = r, gold = M.gold[(int)r - 1] }); }
            }
            s.killsWBanked = new JsMap<double>();
            if (s.killsW != null) foreach (var kv in s.killsW) s.killsWBanked[kv.Key] = kv.Value;
            return out_;
        }

        public static List<string> evolutionsKnown(Meta meta, Game s)
        {
            var a = meta?.arms; var run = s != null ? armsOfRun(s) : new List<string>();
            var out_ = new List<string>();
            foreach (var id in WEAPONS_EVOLVED.Keys) if (T(a?[id] ?? double.NaN) || run.Contains(id)) out_.Add(id);
            return out_;
        }

        // ---------- Летопись ----------
        // one entry per run; a run that goes on into Вечная ночь keeps the entry banked at the win (s.chronId) and
        // updates it when the night ends
        public static ChronEntry chronicleEntry(Game s, string result, string day, double gold)
        {
            string top = null; double most = 0;
            if (s.dmgBy != null) foreach (var kv in s.dmgBy) if (kv.Value > most) { most = kv.Value; top = kv.Key; }
            var w = new List<string>();
            foreach (var x in armsOf(s)) w.Add(x.id);
            return new ChronEntry
            {
                day = day, r = result, h = s.heroId, m = s.mapId, t = JsMath.Round(s.t), lv = s.level, k = s.kills, g = gold,
                w = w, top = top, c = s.challenges != null ? new List<string>(s.challenges) : new List<string>(), dy = s.daily != null ? 1 : 0,
                td = JsMath.Round(most), n = s.endless ? JsMath.Round(s.t - s.endlessFrom) : 0, st = Or(s.streakBest, 0), lords = Or(s.lordsDown, 0),
                by = !s.ended && (!s.won || s.endless) ? (T(s.lastHurt) ? s.lastHurt : null) : null,   // who struck the last blow of a fall
            };
        }

        // runs, wins and the longest run of each hero; an older save rebuilds them from the runs it still keeps
        public static JsMap<RunRec> heroRecs(Meta meta)
        {
            var R = meta.recs = meta.recs ?? new Recs();
            if (R.heroes == null)
            {
                R.heroes = new JsMap<RunRec>();
                foreach (var e in meta.runs ?? new List<ChronEntry>())
                {
                    var hr = R.heroes[e.h] ?? (R.heroes[e.h] = new RunRec());
                    hr.runs++; if (e.r == "win" || e.r == "night") hr.wins++; hr.best = Math.Max(hr.best, Or(e.t, 0));
                }
            }
            return R.heroes;
        }

        // how many heroes have beaten the Dusk Lord, this run's hero included once it has
        public static double heroesWon(Meta meta, Game s)
        {
            var ids = new List<string>();
            if (meta != null) foreach (var kv in heroRecs(meta)) if (HEROES.Has(kv.Key) && kv.Value.wins > 0) ids.Add(kv.Key);
            if (s != null && s.won && !ids.Contains(s.heroId)) ids.Add(s.heroId);
            return ids.Count;
        }

        // Рекорды: the best of all runs by each measure, with the hero, the map and the day
        public static readonly string[] REC_KEYS = { "k", "lv", "g", "td", "n", "st" };   // …and Серия, the most foes beaten in one streak

        public static void bankRecords(JsMap<TopRec> top, ChronEntry e)
        {
            foreach (var k in REC_KEYS)
            {
                double v = Or(e.Rec(k), 0);
                if (v > Or(top[k]?.v ?? double.NaN, 0)) top[k] = new TopRec { v = e.Rec(k), h = e.h, m = e.m, day = e.day, w = k == "td" && T(e.top) ? e.top : null };
            }
        }

        public static JsMap<TopRec> runRecords(Meta meta)
        {
            var R = meta.recs = meta.recs ?? new Recs();
            if (R.top == null)
            {
                R.top = new JsMap<TopRec>();
                var runs = meta.runs ?? new List<ChronEntry>();
                for (int i = runs.Count - 1; i >= 0; i--) bankRecords(R.top, runs[i]);
            }
            return R.top;
        }

        public static void bankChronicle(Game s, Meta meta, ChronEntry e)
        {
            var R = meta.recs = meta.recs ?? new Recs();
            R.n = Or(R.n, 0); R.time = Or(R.time, 0); R.kills = Or(R.kills, 0); R.maps = R.maps ?? new JsMap<RunRec>();
            var mr = R.maps[e.m] ?? (R.maps[e.m] = new RunRec());
            var H = heroRecs(meta); var hr = H[e.h] ?? (H[e.h] = new RunRec());
            meta.runs = meta.runs ?? new List<ChronEntry>();
            ChronEntry prev = T(s.chronId) ? meta.runs.Find(x => x.id == s.chronId) : null;
            if (prev != null)
            {   // the night after a win: one run, one line
                R.time += e.t - prev.t; R.kills += e.k - prev.k;
                double id = prev.id, g = prev.g + e.g;
                prev.day = e.day; prev.r = "night"; prev.h = e.h; prev.m = e.m; prev.t = e.t; prev.lv = e.lv; prev.k = e.k; prev.g = g;
                prev.w = e.w; prev.top = e.top; prev.c = e.c; prev.dy = e.dy; prev.td = e.td; prev.n = e.n; prev.st = e.st; prev.lords = e.lords; prev.by = e.by;
                prev.id = id;
            }
            else
            {
                R.n++; R.time += e.t; R.kills += e.k;
                mr.runs++; if (e.r == "win") mr.wins++;
                hr.runs++; if (e.r == "win") hr.wins++;
                e.id = R.n; s.chronId = e.id;
                meta.runs.Insert(0, e);
                int keep = (int)CONFIG.chronicle.keep;
                if (meta.runs.Count > keep) meta.runs.RemoveRange(keep, meta.runs.Count - keep);
            }
            mr.best = Math.Max(mr.best, e.t); hr.best = Math.Max(hr.best, e.t);
            bankRecords(runRecords(meta), prev ?? e);
        }

        public static void bankBeasts(Game s, Meta meta, bool fell = false)
        {
            meta.beasts = meta.beasts ?? new JsMap<double>();
            if (s.killsBy != null) foreach (var kv in s.killsBy) if (ENEMIES.Has(kv.Key)) meta.beasts[kv.Key] = Or(meta.beasts[kv.Key], 0) + kv.Value;
            // the health each foe took from the hero (only what is not banked yet: a night after the win banks a second
            // time), and, after a fall, who struck the last blow (map events too: their pages in the bestiary show it)
            var W = meta.wounds = meta.wounds ?? new JsMap<double>();
            var done = s.hurtBanked;
            if (s.hurtBy != null)
                foreach (var kv in s.hurtBy)
                {
                    double d = kv.Value - Or(done?[kv.Key] ?? double.NaN, 0);
                    if (d > 0) W[kv.Key] = JsMath.Round((Or(W[kv.Key], 0) + d) * 10) / 10;
                }
            s.hurtBanked = new JsMap<double>();
            if (s.hurtBy != null) foreach (var kv in s.hurtBy) s.hurtBanked[kv.Key] = kv.Value;
            if (fell && ENEMIES.Has(s.lastHurt))
            {
                var F = meta.felled = meta.felled ?? new JsMap<double>();
                F[s.lastHurt] = Or(F[s.lastHurt], 0) + 1;
            }
        }

        // maps where a type turns up: in the roster, as a swarm or as the guardian; the final boss comes everywhere
        public static List<string> beastMaps(string id)
        {
            var E = ENEMIES[id];
            if (E.egg != null) return beastMaps(E.egg.by);   // an egg turns up where the one who lays it does
            var out_ = new List<string>();
            foreach (var kv in MAPS)
            {
                var M = kv.Value;
                if (E.final || E.thief || E.mimic != null || Array.IndexOf(M.roster, id) >= 0 || Array.IndexOf(M.swarm, id) >= 0 || M.boss == id) out_.Add(kv.Key);
            }
            return out_;
        }

        // ---------- Поручения дня ----------
        public static uint strHash(string str)
        {
            int h = unchecked((int)2166136261u);
            for (int i = 0; i < str.Length; i++) { h ^= str[i]; h = unchecked(h * 16777619); }
            return unchecked((uint)h);
        }

        sealed class QuestSeed { public string k, arg, text; public double goal, tier; }

        // the day's three goals: one of each tier, of three different kinds, the same all day long
        public static QuestDay questPlan(string day, Meta meta)
        {
            var rng = makeRng(strHash("quests:" + day));
            var pool = new List<QuestSeed>(); var C = CONFIG.quests;
            foreach (var kv in QUESTS) foreach (var g in kv.Value.goals) pool.Add(new QuestSeed { k = kv.Key, goal = g._0, tier = g._1, text = g._2 });
            var maps = new List<string>(); foreach (var id in MAPS.Keys) if (id != "forest" && mapUnlocked(meta, id)) maps.Add(id);
            var heroes = new List<string>(); foreach (var id in HEROES.Keys) if (id != "wanderer" && heroUnlocked(meta, id)) heroes.Add(id);
            if (maps.Count > 0) { var id = maps[(int)Math.Floor(rng() * maps.Count)]; pool.Add(new QuestSeed { k = "map", arg = id, goal = C.map, tier = 1, text = $"Продержись 5 минут на карте «{MAPS[id].name}»" }); }
            if (heroes.Count > 0) { var id = heroes[(int)Math.Floor(rng() * heroes.Count)]; pool.Add(new QuestSeed { k = "hero", arg = id, goal = C.hero, tier = 0, text = $"Продержись 5 минут за героя «{HEROES[id].name}»" }); }
            var list = new List<Quest>();
            for (int tier = 0; tier <= 2; tier++)
            {
                var opts = pool.FindAll(q => q.tier == tier && !list.Exists(o => o.k == q.k));
                var q = opts[(int)Math.Floor(rng() * opts.Count)];
                list.Add(new Quest { k = q.k, arg = q.arg, goal = q.goal, tier = tier, text = q.text, best = 0, done = false });
            }
            return new QuestDay { day = day, list = list, bonus = false };
        }

        public static double questValue(Quest q, Game s)
        {
            var Q = QUESTS[q.k];
            switch (Q?.by)
            {
                case "kills": return s.kills;
                case "t": return s.t;
                case "level": return s.level;
                case "bossKills": return s.bossKills;
                case "evolutions": return s.evolutions;
                case "gold": return s.gold;
                case "clean": return double.IsNaN(s.firstHurt) ? s.t : s.firstHurt;
                case "traderBuys": return Or(s.traderBuys, 0);
                case "vows": return Or(s.vowsKept, 0);
                case "shards": return Or(s.shards, 0);
                case "props": return Or(s.propsBroken, 0);   // lanterns broken (a false lantern woken is not one)
                case "dodges": return Or(s.dodges, 0);       // near misses
                case "eliteKinds": return s.eliteKinds?.Count ?? 0;   // different elite gifts beaten
                case "beast": return Or(s.killsBy?[Q.type] ?? double.NaN, 0);
                case "map": return s.mapId == q.arg ? s.t : 0;
                case "hero": return s.heroId == q.arg ? s.t : 0;
            }
            return 0;
        }

        // raises the day's best values from the run, pays the goals just reached; returns them (null for the all-three bonus)
        public static List<Quest> checkQuests(Game s, Meta meta)
        {
            var Q = meta.quests; var fresh = new List<Quest>();
            if (Q?.list == null) return fresh;
            foreach (var q in Q.list)
            {
                if (q.done) continue;
                double v = questValue(q, s);
                if (v > q.best) q.best = v;
                if (v >= q.goal) { q.done = true; q.best = q.goal; meta.gold += CONFIG.quests.gold[(int)q.tier]; fresh.Add(q); }
            }
            if (!Q.bonus && Q.list.TrueForAll(q => q.done)) { Q.bonus = true; meta.gold += CONFIG.quests.bonus; fresh.Add(null); }
            return fresh;
        }

        public static bool mapUnlocked(Meta meta, string id) => MAPS[id].cost == 0 || (meta.maps != null && meta.maps.Contains(id));

        public static bool mapBuy(Meta meta, string id)
        {
            if (mapUnlocked(meta, id) || meta.gold < MAPS[id].cost) return false;
            meta.gold -= MAPS[id].cost;
            meta.maps = new List<string>(meta.maps ?? new List<string>()) { id };
            return true;
        }

        // surviving long enough on any map opens the maps that ask for it; returns the newly opened ids
        public static List<string> mapsEarned(Meta meta, double survived)
        {
            var fresh = new List<string>();
            foreach (var kv in MAPS) if (!mapUnlocked(meta, kv.Key) && T(kv.Value.unlockAt) && survived >= kv.Value.unlockAt) fresh.Add(kv.Key);
            if (fresh.Count > 0) { var m = new List<string>(meta.maps ?? new List<string>()); m.AddRange(fresh); meta.maps = m; }
            return fresh;
        }

        public static bool heroUnlocked(Meta meta, string id) => HEROES[id].cost == 0 || (meta.heroes != null && meta.heroes.Contains(id));

        public static bool heroBuy(Meta meta, string id)
        {
            if (heroUnlocked(meta, id) || meta.gold < HEROES[id].cost) return false;
            meta.gold -= HEROES[id].cost;
            meta.heroes = new List<string>(meta.heroes ?? new List<string>()) { id };
            return true;
        }

        public static bool shrineCanBuy(Meta meta, string id)
        {
            double lvl = Or(meta.levels[id], 0); var def = SHRINE[id];
            return lvl < def.max && meta.gold >= shrineCost(id, lvl + 1);
        }

        public static bool shrineBuy(Meta meta, string id)
        {
            if (!shrineCanBuy(meta, id)) return false;
            double lvl = Or(meta.levels[id], 0);
            meta.gold -= shrineCost(id, lvl + 1);
            meta.levels[id] = lvl + 1;
            return true;
        }
    }
}
