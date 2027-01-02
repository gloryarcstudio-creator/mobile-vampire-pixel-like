// core.js 7105–7206: save & resume. A run in progress is saved as JSON so a phone that kills the app does not lose it.
// Shots and effects live a second or two and are dropped; the random numbers start again from a fresh seed.
//
// The JavaScript loadRun also fills in, one by one, the fields an older save of the browser version lacked; a save
// written by this port always has every field, so only the resets that matter for any save are kept here.
using System;
using System.Collections.Generic;
using static Twilight.Core.Config;

namespace Twilight.Core
{
    public static partial class Sim
    {
        const double SAVE_VERSION = 1;
        static readonly HashSet<string> SAVE_SKIP = new HashSet<string> { "rng", "grid", "projectiles", "fx", "events", "boss" };

        public static string saveRun(Game s)
        {
            var sb = new System.Text.StringBuilder(1 << 16);
            sb.Append("{\"v\":").Append(JsNum.ToString(SAVE_VERSION)).Append(",\"s\":");
            JsJson.Write(sb, s, 0, SAVE_SKIP);
            sb.Append(",\"boss\":").Append(s.boss != null ? JsNum.ToString(s.boss.id) : "0").Append('}');
            return sb.ToString();
        }

        // the run back from saveRun's text, or null when it is not one (or a finished one, or from content that is gone)
        public static Game loadRun(string json)
        {
            JsonObj d;
            try { d = JsJson.Parse(json) as JsonObj; } catch (FormatException) { return null; }
            return loadRun(d);
        }

        // the same from the parsed text (the app keeps the run inside a larger file)
        public static Game loadRun(JsonObj d)
        {
            if (d == null || !(d["v"] is double v) || v != SAVE_VERSION || !(d["s"] is JsonObj so)) return null;
            Game s;
            try { s = JsJson.To<Game>(so); } catch (Exception) { return null; }
            if (s == null || s.over || s.heroId == null || !HEROES.Has(s.heroId) || s.mapId == null || !MAPS.Has(s.mapId) || s.hero == null || s.enemies == null) return null;
            s.rng = makeRng(((DateTime.UtcNow.Ticks / TimeSpan.TicksPerMillisecond) ^ (long)Math.Floor(s.t * 977)) & 0x7fffffff);
            s.grid = new Dictionary<double, List<Foe>>(); s.projectiles = new List<Shot>(); s.fx = new List<Fx>(); s.events = new List<string>();
            // content can change between versions: drop what no longer exists, rebuild weapon stats
            s.enemies = s.enemies.FindAll(e => e != null && e.type != null && ENEMIES.Has(e.type));
            // a Рудоед's chosen gem came back as a copy of the one on the ground: let him look again (JavaScript keeps
            // the copy, so his first bite after a resume misses)
            foreach (var e in s.enemies) e.gem = null;
            s.weapons = (s.weapons ?? new List<Weapon>()).FindAll(w => w != null && w.id != null && WEAPONS.Has(w.id));
            if (double.IsNaN(s.pnkId)) { s.pnkT = CONFIG.pnk.first; s.pnkId = 0; s.pnkN = 0; s.pnkRounds = 0; s.pnkWon = 0; s.pnkLost = 0; s.pnkLeft = 0; s.pnkOff = 0; s.pnkEarly = 0; s.pnkRow = 0; s.pnkBest = 0; s.pnkHit = 0; s.pnkKills = 0; s.pnkMend = 0; s.pnkLate = 0; s.pnkCrown = 0; s.pnkKx = 0; s.pnkKy = 0; s.pnkKt = 0; }   // saves before «Займи пенёк» (C413)
            if (double.IsNaN(s.wrmId)) { s.wrmT = CONFIG.wrm.first; s.wrmId = 0; s.wrmFound = 0; s.wrmLost = 0; s.wrmRow = 0; s.wrmBest = 0; s.wrmK = 0; s.wrmSinged = 0; s.wrmHops = 0; s.wrmHit = 0; s.wrmKills = 0; s.wrmGems = 0; s.wrmMend = 0; s.wrmHot = 0; s.wrmIce = 0; s.wrmSum = 0; }   // saves before «Холодно — горячо» (C404)
            if (double.IsNaN(s.kntN)) { s.kntT = CONFIG.knt.first; s.kntId = 0; s.kntN = 0; s.kntWon = 0; s.kntLost = 0; s.kntFew = 0; s.kntHeaves = 0; s.kntSat = 0; s.kntDown = 0; s.kntWave = 0; s.kntKills = 0; s.kntMud = 0; s.kntGems = 0; }   // saves before «Кто кого перетянет» (C395)
            if (double.IsNaN(s.cufN)) { s.cufT = CONFIG.cuf.first; s.cufK = -1; s.cufId = 0; s.cufN = 0; s.cufWon = 0; s.cufLost = 0; s.cufBroke = 0; s.cufBit = 0; s.cufHits = 0; s.cufBest = 0; s.cufKills = 0; }   // saves before «Цу-е-фа» (C386)
            if (double.IsNaN(s.hdgN)) { s.hdgT = CONFIG.hedge.first; s.hdgId = 0; s.hdgN = 0; s.hdgOut = 0; s.hdgShut = 0; s.hdgIn = 0; s.hdgBest = 0; s.hdgTorn = 0; s.hdgKills = 0; s.hdgTime = 0; }   // saves before «Живая изгородь» (C377)
            if (double.IsNaN(s.vltN)) { s.vltT = CONFIG.vault.first; s.vltId = 0; s.vltN = 0; s.vltFoes = 0; s.vltLeaps = 0; s.vltOuch = 0; s.vltMiss = 0; s.vltTire = 0; s.vltFew = 0; s.vltDown = 0; s.vltBest = 0; s.vltKills = 0; }   // saves before «Чехарда» (C368)
            s.spudBits ??= new List<SpudBit>(); if (double.IsNaN(s.spdN)) { s.spudT = CONFIG.spud.first; s.spdN = 0; s.spdGiven = 0; s.spdLobs = 0; s.spdBack = 0; s.spdMiss = 0; s.spdHops = 0; s.spdOuch = 0; s.spdNear = 0; s.spdFoes = 0; s.spdKills = 0; s.spdBest = 0; s.spdEaten = 0; s.spdHeld = 0; }   // saves before «Горячая картошка» (C359)
            s.chmP ??= new List<ChasmMark>(); if (double.IsNaN(s.chmN)) { s.chmSift = 0; s.chmSafe = -1e9; s.chmSnd = -1e9; s.chmDunkAt = -1e9; s.chmN = 0; s.chmFalls = 0; s.chmFoes = 0; s.chmKills = 0; s.chmGems = 0; s.chmBack = 0; s.chmLeaps = 0; s.chmMk = 0; s.chmLeapt = -1; }   // saves before «Пропасть за спиной» (C350)
            if (double.IsNaN(s.griefN)) { s.griefN = 0; s.griefUps = 0; s.griefOff = 0; s.griefTime = 0; s.griefK = 0; s.griefHits = 0; s.griefKills = 0; s.griefBest = 0; }   // saves before «Горе верёвочкой» (C341)
            if (double.IsNaN(s.apartT)) { s.apartT = s.t + CONFIG.apart.first; s.apartLack = 0; s.apartN = 0; s.apartFull = 0; s.apartHalf = 0; s.apartSparks = 0; s.apartBites = 0; s.apartTime = 0; s.apartCold = 0; s.apartHits = 0; s.apartKills = 0; }   // saves before «Душа нараспашку»
            if (double.IsNaN(s.oddT)) { s.oddT = s.t + CONFIG.odd.first; s.oddSun = s.oddMoon = -1e9; s.oddN = 0; s.oddPairs = 0; s.oddFires = 0; s.oddHits = 0; s.oddFoes = 0; s.oddKills = 0; s.oddBest = 0; }   // saves before «Чёт и нечет»
            if (double.IsNaN(s.giantT)) { s.giantT = s.t + CONFIG.giant.first; s.leanX = s.leanY = 0; s.hero.tumT = s.hero.tumA = 0; s.giantN = 0; s.giantRolled = 0; s.giantBumps = 0; s.giantBest = 0; s.giantDown = 0; s.giantSnd = 0; }   // saves before «Спящий великан»
            if (double.IsNaN(s.beltT)) { s.beltT = s.t + CONFIG.belt.first; s.beltLast = ""; s.belts = 0; s.beltGrabs = 0; s.beltHits = 0; s.beltKills = 0; s.beltHome = 0; s.beltOff = 0; s.beltMost = 0; }   // saves before «Дырявый пояс»
            if (s.belt != null && s.belt.w != null && !(s.belt.w.id != null && WEAPONS.Has(s.belt.w.id))) s.belt = null;
            if (s.belt != null) { s.belt.i = Math.Min(s.belt.i, s.belt.w != null ? s.weapons.Count : s.weapons.Count - 1); if (s.belt.w != null) restWeapon(s, s.belt.w); }
            foreach (var w in s.weapons)
            {
                restat(s, w);
                w.blades = new List<WeaponBlade>(); w.beams = new List<WeaponBeam>(); w.gust = null; w.sweep = null; w.hares = null; w.suns = null; w.needles = null; w.tune = null; w.smokes = null; w.luch = null; w.shades = null; w.snakes = null; w.tops = null; w.doms = null; w.tips = null; w.figs = null; w.bats = null; w.bow = null; w.arrows = null; w.uhv = null; w.skl = null; w.pap = null; w.pan = null; w.panR = 0; w.oxo = null; w.oxoR = 0; w.rsh = null; w.rshG = null; w.rshT = 0; w.echoes = null; w.wells = new List<WeaponWell>();
                w.balls = null; w.hit = null; w.hx = double.NaN; w.vines = null;
            }
            s.jolts = new List<Jolt>(); s.joltHop = 0; s.pureHit = false;   // sparks in flight are not kept
            // a save from before Солнцелов (C218) lacks his counts
            if (double.IsNaN(s.lastLens)) { s.lastLens = -1e9; s.lensSpots = 0; s.lensBurns = 0; s.lensFoes = 0; s.lensKills = 0; }
            // and before Горнодув (C220)
            if (double.IsNaN(s.lastJet)) { s.lastJet = -1e9; s.jetSweeps = 0; s.jetBurns = 0; s.jetFoes = 0; s.jetKills = 0; }
            if (double.IsNaN(s.skateSeen)) { s.skateSeen = 0; s.skateBites = 0; s.skateTurns = 0; s.skateSprays = 0; s.skateWet = 0; }
            if (double.IsNaN(s.leopardLeaps)) { s.leopardLeaps = 0; s.leopardBack = 0; s.leopardHits = 0; }   // C237
            if (double.IsNaN(s.veilShots)) { s.veilShots = 0; s.veilHits = 0; }   // C238
            if (double.IsNaN(s.strewN)) { s.strewN = 0; s.strewFoes = 0; s.strewKills = 0; }   // C239
            if (double.IsNaN(s.forkN)) { s.fork = null; s.forkAt = 0; s.forkMight = 0; s.forkWeak = 0; s.forkN = 0; s.forkTook = 0; s.forkM = 0; s.forkG = 0; s.forkH = 0; s.forkToll = 0; s.forkHeal = 0; s.forkCoins = 0; s.forkHot = 0; }   // C300
            if (s.piles == null) s.piles = new List<Pile>(); if (double.IsNaN(s.saltN)) { s.salt = null; s.pileSeq = 0; s.saltN = 0; s.saltMiss = 0; s.saltTook = 0; s.pileN = 0; s.pileIn = 0; s.pileKills = 0; s.pileKicks = 0; s.pileBest = 0; s.pileDmg = 0; s.pileBig = 0; s.pileFelled = 0; s.pileShots = 0; s.pileSnd = -9; }   // C318
            if (double.IsNaN(s.cometN)) { s.comet = null; s.cometN = 0; s.cometFelled = 0; s.cometHits = 0; s.cometKills = 0; s.cometBest = 0; s.cometLit = 0; s.cometBlows = 0; }   // C309
            if (double.IsNaN(s.zodN)) { s.zodiac = null; s.zodN = 0; s.zodStars = 0; s.zodHits = 0; s.zodKills = 0; s.zodDmg = 0; s.zodBest = 0; s.zodGems = 0; }   // C291
            if (double.IsNaN(s.debtN)) { s.debt = null; s.debtN = 0; s.debtSum = 0; s.debtCut = 0; s.debtPaid = 0; s.debtHalves = 0; s.debtCalled = 0; }   // C281
            if (double.IsNaN(s.catRuns)) { s.cat = null; s.catAt = 0; s.catRuns = 0; s.catTrips = 0; s.catCrits = 0; s.catKills = 0; s.catSndT = -1e9; }   // C260
            // and before Частокол (C222)
            if (double.IsNaN(s.stakeN)) { s.stakeN = 0; s.stakeRows = 0; s.stakeHits = 0; s.stakeRisen = 0; s.stakeFoes = 0; s.stakeBroken = 0; s.stakeTrod = 0; s.stakeSplint = 0; }
            if (s.stakes == null) s.stakes = new List<Stake>();
            if (double.IsNaN(s.stakeTwins)) s.stakeTwins = 0;   // and before Порубежник (C223)
            if (double.IsNaN(s.trapAt)) { s.trapAt = 0; s.trapsSet = 0; s.trapsSprung = 0; s.trapsHeld = 0; s.trapsRusted = 0; s.trapKills = 0; }   // and before Волчий капкан (C224)
            if (s.bubbles == null) s.bubbles = new List<Bubble>();   // and before Зачарованные пузыри (C228)
            if (double.IsNaN(s.bubbleN)) { s.bubbleN = 0; s.bubbleCaught = 0; s.bubbleBurst = 0; s.bubbleFaded = 0; s.bubblePops = 0; s.bubbleSplash = 0; s.bubbleKids = 0; s.bubbleSqueeze = 0; s.bubbleHeld = 0; }
            if (double.IsNaN(s.bubbleDrifted)) s.bubbleDrifted = 0;   // and before Мыловарка (C229)
            if (double.IsNaN(s.weaselRuns)) { s.weaselRuns = 0; s.weaselGems = 0; s.weaselXp = 0; }   // and before Свисток ласки (C230)
            if (double.IsNaN(s.stasisT)) { s.stasisT = 0; s.stasisCd = 0; s.stasisAt = 0; s.stasisDur = 0; s.stasisN = 0; s.stasisTime = 0; }   // and before Застывший миг (C233)
            if (double.IsNaN(s.lassoN)) { s.lassoN = 0; s.lassoCaught = 0; s.lassoHits = 0; s.lassoSplash = 0; s.lassoKills = 0; s.lassoBound = 0; s.lassoGems = 0; }   // and before Аркан (C231)
            if (double.IsNaN(s.crownShards)) { s.crownShards = 0; s.crownGems = 0; s.crownLost = 0; s.crownHits = 0; s.crownKills = 0; s.crownHome = 0; }   // and before Гранёный венец (C235)
            if (double.IsNaN(s.lassoSpins)) { s.lassoSpins = 0; s.lassoSwept = 0; }   // and before Табунщик (C232)
            if (double.IsNaN(s.crownSplits)) { s.crownSplits = 0; s.crownKidKills = 0; s.crownSelfN = 0; }   // and before Княжна (C236)
            if (double.IsNaN(s.placeAt)) { s.placeAt = 0; s.placeN = 0; s.placeTime = 0; s.placeEnter = 0; }   // and before Место силы (C226)
            if (double.IsNaN(s.placeLeft)) s.placeLeft = 0;
            if (double.IsNaN(s.placeGold)) s.placeGold = 0;
            if (double.IsNaN(s.rewindN)) { s.rewindN = 0; s.rewindHeal = 0; s.rewindBroken = 0; }   // and before Возвратная элита (C241)
            if (double.IsNaN(s.moleRuns)) { s.moleRuns = 0; s.moleBites = 0; s.moleLost = 0; s.moleRingT = 0; }   // and before Слепыш (C242)
            if (double.IsNaN(s.strawBurn)) s.strawBurn = 0;   // and before Закатная нива (C243)
            if (double.IsNaN(s.crowHops)) { s.crowHops = 0; s.crowFreezes = 0; s.crowBites = 0; s.crowSndT = 0; }   // and before Пугало (C244)
            if (double.IsNaN(s.arrowStuck)) { s.arrowStuck = 0; s.arrowKills = 0; }   // and before arrows stuck in foes (C245)
            if (double.IsNaN(s.bankShots)) s.bankShots = 0;
            if (double.IsNaN(s.bankSndT)) s.bankSndT = -9;   // and before the snowbanks (C247)
            if (double.IsNaN(s.lshadeT)) s.lshadeT = MAPS[s.mapId].longshade ? s.t + 30 : 1e9;
            if (double.IsNaN(s.lshadeSndT)) s.lshadeSndT = -9;   // and before the long shadow (C248)
            if (double.IsNaN(s.lshadeN)) { s.lshadeN = 0; s.lshadeHeld = 0; s.lshadeBest = 0; }
            if (double.IsNaN(s.hatCd)) s.hatCd = CONFIG.hero.hat.first;   // and before Шапка-невидимка (C294)
            if (double.IsNaN(s.hatFace) || s.hatFace == 0) s.hatFace = 1;
            if (double.IsNaN(s.hatAt)) s.hatAt = -1e9;
            if (double.IsNaN(s.hatOff)) s.hatOff = -1e9;
            if (s.phoC == null) s.phoC = new List<PhoBox>();
            if (double.IsNaN(s.phoN)) { s.phoDim = 0; s.phoN = 0; s.phoGo = 0; s.phoShots = 0; s.phoPosed = 0; s.phoFaces = 0; s.phoBest = 0; s.phoSpoilt = 0; s.phoSmear = 0; s.phoBare = 0; s.phoSelf = 0; s.phoKills = 0; }   // saves before Элита-светописец (C412)
            if (s.gspL == null) s.gspL = new List<GspLine>();
            if (double.IsNaN(s.gspN)) { s.gspTill = 0; s.gspN = 0; s.gspGo = 0; s.gspHeard = 0; s.gspPicks = 0; s.gspPlucks = 0; s.gspTwists = 0; s.gspSpoilt = 0; s.gspBad = 0; s.gspMad = 0; s.gspBites = 0; s.gspScolds = 0; s.gspReds = 0; s.gspCut = 0; s.gspBest = 0; s.gspKills = 0; }   // saves before Элита-сплетница (C403)
            if (s.wepPuds == null) s.wepPuds = new List<WepPud>();
            if (double.IsNaN(s.wepN)) { s.wepUx = 1; s.wepT = 0; s.wepUy = 0; s.wepUp = 0; s.wepOf = 0; s.wepTill = 0; s.wepRow = 0; s.wepN = 0; s.wepGo = 0; s.wepMade = 0; s.wepTrips = 0; s.wepChain = 0; s.wepSkids = 0; s.wepBowls = 0; s.wepBest = 0; s.wepFun = 0; s.wepGiggles = 0; s.wepCalm = 0; s.wepWails = 0; s.wepHits = 0; s.wepKills = 0; s.wepDied = 0; }   // saves before Элита-несмеяна (C394)
            if (s.brsMen == null) s.brsMen = new List<BrsMan>();
            if (double.IsNaN(s.brsN)) { s.brsFeet = 0; s.brsFk = 0; s.brsFx = 0; s.brsFy = 0; s.brsN = 0; s.brsGo = 0; s.brsMade = 0; s.brsWiped = 0; s.brsAlive = 0; s.brsFlat = 0; s.brsRubs = 0; s.brsOut = 0; s.brsKills = 0; }   // saves before Элита-рисовальщица (C385)
            if (double.IsNaN(s.skpN)) { s.skpN = 0; s.skpTurns = 0; s.skpBeats = 0; s.skpHurt = 0; s.skpJumps = 0; s.skpKnots = 0; s.skpHits = 0; s.skpWhip = 0; s.skpBest = 0; s.skpBossed = 0; s.skpKills = 0; }   // saves before Элита со скакалкой (C376)
            if (double.IsNaN(s.stlN)) { s.stlN = 0; s.stlUps = 0; s.stlSteps = 0; s.stlStomps = 0; s.stlKicks = 0; s.stlFalls = 0; s.stlHits = 0; s.stlBest = 0; s.stlBossed = 0; s.stlKills = 0; }   // saves before Элита на ходулях (C367)
            if (s.thbs == null) { s.thbs = new System.Collections.Generic.List<ThbGame>(); s.thbN = 0; s.thbGames = 0; s.thbWins = 0; s.thbMiss = 0; s.thbLate = 0; s.thbHops = 0; s.thbHits = 0; s.thbBest = 0; s.thbKills = 0; }   // saves before Элита-напёрсточница (C358)
            if (s.mntP == null) { s.mntP = new List<MantlePoint>(); s.mntN = 0; s.mntLays = 0; s.mntHits = 0; s.mntPulls = 0; s.mntFell = 0; s.mntBest = 0; s.mntTrips = 0; s.mntKills = 0; s.mntSaved = 0; s.mntT = 0; s.mntL = 0; }   // saves before Элита в мантии (C349)
            if (double.IsNaN(s.blnN)) { s.blnN = 0; s.blnFull = 0; s.blnKicks = 0; s.blnHits = 0; s.blnBangs = 0; s.blnBossed = 0; s.blnKills = 0; s.blnZips = 0; s.blnBites = 0; }   // saves before Надутая элита (C340)
            if (s.laps == null) { s.laps = new System.Collections.Generic.List<LapBall>(); s.lapN = 0; s.lapServes = 0; s.lapBacks = 0; s.lapOuts = 0; s.lapLate = 0; s.lapWounds = 0; s.lapHits = 0; s.lapKills = 0; }   // before Элита с лаптой (C331)
            if (s.doors == null) { s.doors = new System.Collections.Generic.List<Doors>(); s.dorN = 0; s.dorOpens = 0; s.dorIn = 0; s.dorSlams = 0; s.dorFalls = 0; s.dorHits = 0; s.dorKills = 0; }   // saves before Элита-привратница
            s.husks = s.husks ?? new System.Collections.Generic.List<Husk>(); s.huskQ = s.huskQ ?? new System.Collections.Generic.List<HuskBurst>(); if (double.IsNaN(s.matN)) { s.matN = 0; s.matOpens = 0; s.matFelled = 0; s.matIn = 0; s.matFoot = 0; s.matBroke = 0; s.matBursts = 0; s.matHits = 0; s.matKills = 0; }   // saves before Элита-матрёшка (C313)
            if (double.IsNaN(s.toyBreaks)) { s.toyBreaks = 0; s.toyRuns = 0; s.toyHits = 0; s.toyKills = 0; }   // saves before Заводная элита (C304)
            if (double.IsNaN(s.swapAt)) { s.swapAt = -1e9; s.swaps = 0; s.swapSnaps = 0; s.swapCrowd = 0; s.swapHurts = 0; }   // saves before Элита-подменыш (C295)
            if (double.IsNaN(s.hatN)) { s.hatT = 0; s.hatX = 0; s.hatY = 0; s.hatN = 0; s.hatLost = 0; s.hatBest = 0; s.hatHid = 0; }
            if (double.IsNaN(s.cuckT)) s.cuckT = CONFIG.hero.cuckoo.first;   // and before the cuckoo clock (C285)
            if (double.IsNaN(s.cuckAt)) s.cuckAt = -1e9;
            if (double.IsNaN(s.cuckN)) { s.cuckLeft = 0; s.cuckBeat = 0; s.cuckRush = 0; s.cuckTk = 0; s.cuckN = 0; s.cuckCalls = 0; }
            if (double.IsNaN(s.hornN)) { s.hornN = 0; s.hornBlows = 0; s.hornFoes = 0; s.hornFrights = 0; s.hornBest = 0; }
            if (double.IsNaN(s.hornAt)) s.hornAt = -1e9;   // and before the hunting horn (C271)
            if (double.IsNaN(s.tabBeats)) { s.tabBeats = 0; s.tabSurged = 0; s.tabBites = 0; s.tabFalls = 0; s.tabDazed = 0; }   // and before Элита с бубном (C286)
            if (double.IsNaN(s.leechXp)) { s.leechXp = 0; s.leechT = 0; s.leechSpills = 0; s.leechBack = 0; }
            if (double.IsNaN(s.leechAt)) s.leechAt = -1e9;   // and before Элита-пиявка (C272)
            if (double.IsNaN(s.dwT)) s.dwT = MAPS[s.mapId].deadwood ? s.t + 30 : 1e9;   // and before the dead trees (C270)
            if (double.IsNaN(s.dwN)) { s.dwN = 0; s.dwHits = 0; s.dwFelled = 0; s.dwCrushed = 0; s.dwKills = 0; s.dwHero = 0; s.dwGone = 0; s.dwBest = 0; }
            if (double.IsNaN(s.organT)) s.organT = MAPS[s.mapId].organ ? s.t + 30 : 1e9;   // and before the crystal organ (C333)
            if (double.IsNaN(s.organN)) { s.organN = 0; s.organNotes = 0; s.organMiss = 0; s.organBest = 0; s.organHits = 0; s.organKills = 0; s.organRich = 0; s.organFull = 0; s.organLost = 0; }
            if (double.IsNaN(s.gateT)) s.gateT = MAPS[s.mapId].gate ? s.t + 30 : 1e9;   // and before the fort's gates (C324)
            if (double.IsNaN(s.gateN)) { s.gateN = 0; s.gateRuns = 0; s.gateSlams = 0; s.gateCrushed = 0; s.gateKills = 0; s.gateBest = 0; s.gateRich = 0; s.gateLost = 0; s.gateBreach = 0; s.gateShots = 0; s.gateStones = 0; s.gateSndT = -9; }
            if (double.IsNaN(s.hutT)) s.hutT = MAPS[s.mapId].hut ? s.t + 30 : 1e9;   // and before the hut (C315)
            if (double.IsNaN(s.hutN)) { s.hutN = 0; s.hutSat = 0; s.hutLost = 0; s.hutTrod = 0; s.hutKicks = 0; s.hutThumps = 0; s.hutKills = 0; s.hutPies = 0; s.hutBest = 0; }
            if (double.IsNaN(s.bkhT)) s.bkhT = MAPS[s.mapId].barkhan ? s.t + 30 : 1e9;   // and before the barkhan (C306)
            if (double.IsNaN(s.bkhN)) { s.bkhN = 0; s.bkhCuts = 0; s.bkhHits = 0; s.bkhKills = 0; s.bkhBest = 0; s.bkhGot = 0; s.bkhWhole = 0; s.bkhRich = 0; s.bkhLost = 0; }
            if (double.IsNaN(s.smanT)) s.smanT = MAPS[s.mapId].snowman ? s.t + 30 : 1e9;   // and before the snowman (C297)
            s.smanBalls = s.smanBalls ?? new List<SmanBall>();
            if (double.IsNaN(s.smanN)) { s.smanN = 0; s.smanRolled = 0; s.smanUp = 0; s.smanBig = 0; s.smanLost = 0; s.smanShots = 0; s.smanYeti = 0; s.smanNudge = 0; s.smanThrows = 0; s.smanHits = 0; s.smanKills = 0; s.smanSpoilt = 0; s.smanBest = 0; }
            if (double.IsNaN(s.kchT)) s.kchT = MAPS[s.mapId].swing ? s.t + 30 : 1e9;   // before Качели (C414)
            if (double.IsNaN(s.kchN)) { s.kchReel = 0; s.kchN = 0; s.kchRides = 0; s.kchGood = 0; s.kchMiss = 0; s.kchBad = 0; s.kchSuns = 0; s.kchLeaps = 0; s.kchFell = 0; s.kchHits = 0; s.kchKills = 0; s.kchBest = 0; s.kchFlung = 0; s.kchIdle = 0; s.kchEased = 0; s.kchTop = 0; }
            if (double.IsNaN(s.krvT)) s.krvT = MAPS[s.mapId].karavay ? s.t + 30 : 1e9;   // before Каравай (C405)
            if (double.IsNaN(s.krvN)) { s.krvN = 0; s.krvSongs = 0; s.krvLines = 0; s.krvSour = 0; s.krvFull = 0; s.krvHits = 0; s.krvKills = 0; s.krvBest = 0; s.krvFlung = 0; s.krvOff = 0; s.krvCold = 0; s.krvShy = 0; s.krvGems = 0; s.krvMend = 0; s.krvShots = 0; }
            if (double.IsNaN(s.trlT)) s.trlT = MAPS[s.mapId].trolley ? s.t + 30 : 1e9;   // before Вагонетки (C396)
            if (double.IsNaN(s.trlN)) { s.trlN = 0; s.trlTrains = 0; s.trlFlips = 0; s.trlHits = 0; s.trlBest = 0; s.trlKills = 0; s.trlOuch = 0; s.trlSmash = 0; s.trlGems = 0; s.trlGold = 0; s.trlEmpty = 0; }
            if (double.IsNaN(s.jstT)) s.jstT = MAPS[s.mapId].joust ? s.t + 30 : 1e9;   // before Призрачный турнир (C387)
            if (double.IsNaN(s.jstN)) { s.jstN = 0; s.jstRode = 0; s.jstPass = 0; s.jstHits = 0; s.jstOuts = 0; s.jstMiss = 0; s.jstWon = 0; s.jstLost = 0; s.jstClean = 0; s.jstTrod = 0; s.jstRing = 0; s.jstKills = 0; s.jstEased = 0; }
            if (double.IsNaN(s.krsT)) s.krsT = MAPS[s.mapId].carousel ? s.t + 30 : 1e9;   // and before Карусель на льду (C378)
            if (double.IsNaN(s.krsN)) { s.krsN = 0; s.krsPushed = 0; s.krsLaps = 0; s.krsDone = 0; s.krsLost = 0; s.krsHits = 0; s.krsKills = 0; s.krsRid = 0; s.krsBest = 0; s.krsRings = 0; s.krsAte = 0; s.krsTmp = 0; s.krsEased = 0; }
            if (double.IsNaN(s.sphT)) s.sphT = MAPS[s.mapId].sphinx ? s.t + 30 : 1e9;   // and before the sphinx (C369)
            if (double.IsNaN(s.sphN)) { s.sphN = 0; s.sphAsked = 0; s.sphRight = 0; s.sphWrong = 0; s.sphBored = 0; s.sphWhole = 0; s.sphSand = 0; s.sphStone = 0; s.sphBest = 0; s.sphOuch = 0; }
            if (double.IsNaN(s.swnT)) s.swnT = MAPS[s.mapId].swans ? s.t + 30 : 1e9;   // and before the frog tsarevna (C360)
            s.swnLakes ??= new List<SwnLake>(); s.swnFlocks ??= new List<SwnFlock>();
            if (double.IsNaN(s.swnN)) { s.swnN = 0; s.swnTaken = 0; s.swnDone = 0; s.swnLost = 0; s.swnL = 0; s.swnR = 0; s.swnSoaked = 0; s.swnHits = 0; s.swnWet = 0; s.swnKills = 0; s.swnBest = 0; s.swnShots = 0; s.swnGifts = 0; }
            if (double.IsNaN(s.anvT)) s.anvT = MAPS[s.mapId].anvil ? s.t + 30 : 1e9;   // and before the sky forge (C351)
            if (double.IsNaN(s.anvNails)) { s.anvNails = 0; s.anvPops = 0; }
            if (double.IsNaN(s.anvN)) { s.anvN = 0; s.anvBlows = 0; s.anvForged = 0; s.anvDone = 0; s.anvLost = 0; s.anvHits = 0; s.anvKills = 0; s.anvBest = 0; s.anvHurt = 0; s.anvTmp = 0; s.anvEased = 0; }
            if (double.IsNaN(s.drakeT)) s.drakeT = MAPS[s.mapId].drake ? s.t + 30 : 1e9;   // and before the dragon's egg (C288)
            if (double.IsNaN(s.drakeN)) { s.drakeN = 0; s.drakeTaken = 0; s.drakeLost = 0; s.drakeHatched = 0; s.drakeWarm = 0; s.drakeGulps = 0; s.drakeBlows = 0; s.drakeHits = 0; s.drakeKills = 0; s.drakeBest = 0; s.drakeSips = 0; }
            if (double.IsNaN(s.flxNext)) { s.flxNext = 0; s.flxSeen = 0; s.flxTold = 0; s.flxHeld = 0; s.flxDone = 0; s.flxWraths = 0; s.flxReaped = 0; s.flxBest = 0; s.flxKills = 0; s.flxSlashes = 0; s.flxHits = 0; s.flxCuts = 0; s.flxLeft = 0; s.shirt = 0; s.shirtTook = 0; }   // and before Полудница (C361)
            s.jins = s.jins ?? new List<JinLamp>(); if (double.IsNaN(s.jinSafe)) s.jinSafe = -9;   // and before Джинн (C352)
            if (double.IsNaN(s.jinN)) { s.jinN = 0; s.jinNext = 0; s.jinSeen = 0; s.jinOuts = 0; s.jinClaps = 0; s.jinHit = 0; s.jinFoes = 0; s.jinRubs = 0; s.jinHeals = 0; s.jinSmites = 0; s.jinSmote = 0; s.jinGifts = 0; s.jinBest = 0; s.jinHealed = 0; s.jinKills = 0; s.jinLost = 0; }
            s.knives = s.knives ?? new List<VlkKnife>();   // and before Волкодлак (C343)
            if (double.IsNaN(s.knifeN)) { s.knifeN = 0; s.vlkNext = 0; s.vlkSeen = 0; s.vlkTurns = 0; s.vlkLeaps = 0; s.vlkBites = 0; s.vlkFalls = 0; s.vlkPulls = 0; s.vlkCuts = 0; s.vlkKills = 0; s.vlkBest = 0; s.vlkLapsed = 0; s.vlkSpent = 0; }
            if (double.IsNaN(s.sawT)) s.sawT = MAPS[s.mapId].seesaw ? s.t + 30 : 1e9;   // and before the plank (C342)
            if (double.IsNaN(s.sawN)) { s.sawN = 0; s.sawFlips = 0; s.sawThrown = 0; s.sawHits = 0; s.sawKills = 0; s.sawBest = 0; s.sawRich = 0; s.sawLost = 0; s.sawBored = 0; }
            if (double.IsNaN(s.samT)) s.samT = MAPS[s.mapId].samovar ? s.t + 30 : 1e9;   // and before the samovar (C284)
            if (double.IsNaN(s.samN)) { s.samN = 0; s.samCones = 0; s.samBoils = 0; s.samCold = 0; s.samHits = 0; s.samKills = 0; s.samBest = 0; s.samShots = 0; s.samTeas = 0; s.briskT = 0; }
            if (double.IsNaN(s.sundewT)) s.sundewT = MAPS[s.mapId].sundew ? s.t + 30 : 1e9;   // and before the sundew (C278)
            if (double.IsNaN(s.dewN)) { s.dewN = 0; s.dewEaten = 0; s.dewBites = 0; s.dewHits = 0; s.dewBlooms = 0; s.dewWithers = 0; s.dewXp = 0; }
            if (double.IsNaN(s.rickT)) s.rickT = MAPS[s.mapId].rick ? s.t + 30 : 1e9;   // and before the hay rick (C262)
            if (double.IsNaN(s.rickN)) { s.rickN = 0; s.rickLit = 0; s.rickByFoe = 0; s.rickGone = 0; s.rickSet = 0; s.rickKills = 0; s.rickEmbers = 0; s.rickBest = 0; }
            if (double.IsNaN(s.leafPool)) { s.leafPool = 0; s.leafCalm = 0; s.leafIn = 0; s.leafMended = 0; s.leafMends = 0; }   // and before Подорожник (C263)
            s.burrs = s.burrs ?? new List<BurrOn>();   // and before Репейная элита (C264)
            if (double.IsNaN(s.burrSpot)) { s.burrSpot = 0; s.burrThrown = 0; s.burrStuck = 0; s.burrPeak = 0; s.burrExtra = 0; s.burrShed = 0; }
            if (double.IsNaN(s.pouchSlow)) { s.pouchSlow = 0; s.pouchDrops = 0; }   // and before Тяжёлая сума (C265)
            if (double.IsNaN(s.stareT)) { s.stareT = s.t + CONFIG.stare.first; s.stares = 0; s.stareSeen = 0; s.stareHits = 0; s.stareTurns = 0; s.stareFoes = 0; s.stareKills = 0; }   // saves before «Око сумрака» (C296)
            if (double.IsNaN(s.shyRuns)) { s.shyRuns = 0; s.shyTired = 0; s.shyCaught = 0; s.shySndAt = -1e9; }   // and before «Пугливые кристаллы» (C287)
            if (double.IsNaN(s.scar)) { s.scar = 0; s.scarSum = 0; s.scarPeak = 0; s.scarHeals = 0; }   // and before «Шрамы» (C273)
            if (double.IsNaN(s.yearT)) { s.yearT = 0; s.yearSeason = -1; s.yearTurns = 0; s.yearSpring = 0; }   // and before Колесо года (C266)
            if (double.IsNaN(s.harvUps)) { s.harvUps = 0; s.harvThrows = 0; s.harvHits = 0; s.harvCuts = 0; s.harvKills = 0; s.harvDrops = 0; }   // and before Жница (C267)
            s.ice = s.ice ?? new List<IceHole>(); if (double.IsNaN(s.iceSndT)) s.iceSndT = -9;   // and before the thin ice (C251)
            if (double.IsNaN(s.iceN)) { s.iceN = 0; s.iceBreaks = 0; s.iceDunks = 0; s.iceKills = 0; }
            s.carrion = s.carrion ?? new List<Carrion>(); if (double.IsNaN(s.carrionSndT)) s.carrionSndT = -9;   // and before the carrion (C252)
            if (double.IsNaN(s.carrionN)) { s.carrionN = 0; s.carrionGlides = 0; s.carrionFeeds = 0; s.carrionFelled = 0; }
            if (double.IsNaN(s.mothSndT)) s.mothSndT = -9; if (double.IsNaN(s.mothLit)) { s.mothLit = 0; s.mothBursts = 0; s.mothHits = 0; s.mothKills = 0; s.mothCaught = 0; }   // and before the fire moths (C253)
            if (double.IsNaN(s.pipeN)) { s.pipeN = 0; s.thralls = 0; s.thrallBites = 0; s.thrallKills = 0; s.thrallPassed = 0; }   // and before the pipe (C254)
            if (double.IsNaN(s.tumbleN)) { s.tumbleN = 0; s.tumbleHits = 0; s.tumbleKills = 0; s.tumbleBursts = 0; s.tumbleBurstKills = 0; s.tumbleBest = 0; s.tumbleYoung = 0; }   // and before the tumbleweed (C259)
            if (double.IsNaN(s.augerN)) { s.augerN = 0; s.augerBores = 0; s.augerKills = 0; s.augerLine = 0; s.augerLineKills = 0; s.augerPulls = 0; s.augerBest = 0; }   // and before the auger (C268)
            if (s.helms == null) s.helms = new List<Helm>(); if (double.IsNaN(s.helmN)) s.helmN = 0; if (double.IsNaN(s.helmKicks)) s.helmKicks = 0; if (double.IsNaN(s.helmRises)) s.helmRises = 0; if (double.IsNaN(s.helmHits)) s.helmHits = 0; if (double.IsNaN(s.helmKills)) s.helmKills = 0; if (double.IsNaN(s.helmChains)) s.helmChains = 0; if (double.IsNaN(s.helmBest)) s.helmBest = 0;   // and before the knight's helmet (C276)
            if (s.leaves == null) s.leaves = new List<Leaf>(); if (double.IsNaN(s.leafN)) s.leafN = 0; if (double.IsNaN(s.leafLit)) s.leafLit = 0; if (double.IsNaN(s.leafSwept)) s.leafSwept = 0; if (double.IsNaN(s.leafBlazed)) s.leafBlazed = 0;   // and before Метельщица (C283)
            if (s.stubs == null) s.stubs = new List<Stub>(); if (double.IsNaN(s.stubN)) s.stubN = 0; if (double.IsNaN(s.stubStuck)) s.stubStuck = 0; if (double.IsNaN(s.stubPricked)) s.stubPricked = 0;   // and before Свечница (C275)
            if (s.waves == null) s.waves = new List<Wave>(); if (double.IsNaN(s.yokeA)) { s.yokeA = 0; s.yokeB = 0; s.yokeTurn = 0; s.yokeCd = 0; s.yokeDrinkT = 0; s.yokeN = 0; s.yokeHits = 0; s.yokeKills = 0; s.yokeBest = 0; s.yokeDrinks = 0; s.yokeHeal = 0; s.yokeAtA = s.yokeAtB = -1e9; }   // and before Коромысло (C303)
            if (s.quilts == null) s.quilts = new List<Quilt>(); if (double.IsNaN(s.quiltT)) { s.quiltT = 0; s.scraps = 0; s.quiltN = 0; s.quiltScraps = 0; s.quiltCovered = 0; s.quiltFelled = 0; s.quiltBest = 0; }   // and before Лоскутница (C302)
            if (s.glasses == null) s.glasses = new List<Glass>(); if (double.IsNaN(s.glassT)) s.glassT = 1; if (double.IsNaN(s.glassN)) s.glassN = 0; if (double.IsNaN(s.glassEchoes)) s.glassEchoes = 0; if (double.IsNaN(s.glassHits)) s.glassHits = 0; if (double.IsNaN(s.glassKills)) s.glassKills = 0; if (double.IsNaN(s.glassBroke)) s.glassBroke = 0;   // and before Зеркальщица (C293)
            if (double.IsNaN(s.papN)) { s.papN = 0; s.papSeq = 0; s.papPlanes = 0; s.papWheels = 0; s.papCranes = 0; s.papSets = 0; s.papFolded = 0; s.papHits = 0; s.papKills = 0; s.papDoves = 0; s.papPecks = 0; s.papBoats = 0; s.papAboard = 0; s.papBest = 0; }   // before Чистый лист (C419)
            if (double.IsNaN(s.panN)) { s.panN = 0; s.panSeq = 0; s.panUp = 0; s.panGot = 0; s.panMiss = 0; s.panFull = 0; s.panHits = 0; s.panKnock = 0; s.panSlapped = 0; s.panBlind = 0; s.panBurnt = 0; s.panKills = 0; s.panAte = 0; s.panSuns = 0; s.panMost = 0; s.panBest = 0; }   // before Сковорода (C409)
            if (double.IsNaN(s.oxoN)) { s.oxoN = 0; s.oxoSeq = 0; s.oxoX = 0; s.oxoO = 0; s.oxoFell = 0; s.oxoHits = 0; s.oxoTrod = 0; s.oxoDust = 0; s.oxoLined = 0; s.oxoHeld = 0; s.oxoKills = 0; s.oxoWins = 0; s.oxoTwice = 0; s.oxoTies = 0; s.oxoLost = 0; s.oxoBest = 0; }   // before Крестики-нолики (C400)
            if (double.IsNaN(s.rshN)) { s.rshN = 0; s.rshSeq = 0; s.rshTook = 0; s.rshOut = 0; s.rshShakes = 0; s.rshOwn = 0; s.rshHits = 0; s.rshKills = 0; s.rshTossed = 0; s.rshClean = 0; s.rshBest = 0; s.rshGems = 0; s.rshWon = 0; s.rshFed = 0; s.rshBlind = 0; } if (s.rshW == null) s.rshW = new List<RshWon>();   // before Решето (C391)
            if (double.IsNaN(s.sklN)) { s.sklN = 0; s.sklRolls = 0; s.sklSeq = 0; s.sklLeg = 0; s.sklFlat = 0; s.sklHits = 0; s.sklKills = 0; s.sklWound = 0; s.sklFull = 0; s.sklBest = 0; s.sklGems = 0; s.sklFed = 0; } if (s.sklCuts == null) s.sklCuts = new List<SklCut>(); if (double.IsNaN(s.sklHop)) s.sklHop = -9;   // before Скалка (C382)
            if (double.IsNaN(s.uhvN)) { s.uhvN = 0; s.uhvSeq = 0; s.uhvTaken = 0; s.uhvHits = 0; s.uhvKills = 0; s.uhvFlung = 0; s.uhvFull = 0; s.uhvBest = 0; s.uhvShots = 0; s.uhvGems = 0; s.uhvBaked = 0; s.uhvOn = 0; s.uhvOvN = 0; s.uhvFed = 0; } if (s.uhvOvs == null) s.uhvOvs = new List<UhvOven>();   // before Ухват (C373)
            if (double.IsNaN(s.bowN)) { s.bowN = 0; s.bowFull = 0; s.bowGold = 0; s.bowSeq = 0; s.bowHits = 0; s.bowKills = 0; s.bowHome = 0; s.bowBest = 0; s.bowGems = 0; s.bowRush = 0; }   // before Тугой лук (C364)
            if (double.IsNaN(s.grdSeq)) { s.grdSeq = 0; s.grdFigs = 0; s.grdThrows = 0; s.grdSure = 0; s.grdHits = 0; s.grdKills = 0; s.grdShots = 0; s.grdGems = 0; s.grdBest = 0; }   // before Городки (C355)
            if (double.IsNaN(s.domLaid)) { s.domLaid = 0; s.domRows = 0; s.domRings = 0; s.domRound = 0; s.domGems = 0; s.domShots = 0; s.domShort = 0; s.domSlabs = 0; s.domHits = 0; s.domKills = 0; s.domBest = 0; s.domSlips = 0; }   // before the stone dominoes (C346)
            if (double.IsNaN(s.kubarN)) { s.kubarSeq = 0; s.kubarN = 0; s.kubarLash = 0; s.kubarHits = 0; s.kubarGrinds = 0; s.kubarKills = 0; s.kubarBest = 0; s.kubarFell = 0; s.kubarWakes = 0; s.kubarSnd = -9; }   // before the whipped top (C337)
            if (double.IsNaN(s.snakeN)) { s.snakeSeq = 0; s.snakeN = 0; s.snakeRings = 0; s.snakeIn = 0; s.snakeKills = 0; s.snakeBest = 0; s.snakeGrazed = 0; s.snakeFlew = 0; s.snakeSnd = -9; }   // before the golden snake (C328)
            if (double.IsNaN(s.luchN)) { s.luchN = 0; s.luchCast = 0; s.luchBeats = 0; s.luchBit = 0; s.luchRan = 0; s.luchKills = 0; s.luchBest = 0; s.luchSnd = -9; }   // before the splinter (C319)
            if (double.IsNaN(s.gusN)) { s.gusN = 0; s.gusStamps = 0; s.gusDanced = 0; s.gusHits = 0; s.gusKills = 0; s.gusBest = 0; s.gusReek = 0; }   // saves from before the psaltery (C310)
            if (double.IsNaN(s.vankaCd)) { s.vankaCd = CONFIG.hero.vanka.first; s.vankaN = 0; s.vankaSlaps = 0; s.vankaHits = 0; s.vankaKills = 0; s.vankaBest = 0; s.vankaShoves = 0; }   // …and from before Ванька-встанька (C312)
            if (s.beads == null) { s.beads = new List<Bead>(); s.beadCd = 0; s.beadRow = 0; s.beadN = 0; s.beadTrips = 0; s.beadFell = 0; s.beadKills = 0; s.beadBest = 0; s.beadGot = 0; s.beadMend = 0; s.beadEased = 0; }   // before Стеклянные бусы (C321)
            if (double.IsNaN(s.yawnT)) s.yawnT = CONFIG.hero.yawn.first; if (double.IsNaN(s.yawnSnd)) s.yawnSnd = -9; if (double.IsNaN(s.napSnd)) s.napSnd = -9;   // before Сон-трава (C330)
            if (double.IsNaN(s.yawnW)) { s.yawnW = 0; s.yawnLeft = 0; s.yawnRow = 0; s.yawnF = 0; s.yawnBest = 0; s.napHits = 0; s.napFelled = 0; }
            if (double.IsNaN(s.dreamN)) { s.dreamN = 0; s.dreamAt = -9; s.dreams = 0; s.dreamSaved = 0; }
            if (double.IsNaN(s.rodN)) { s.rodT = CONFIG.hero.rod.first; s.rodGo = 0; s.rodRow = 0; s.rodCan = 0; s.rodN = 0; s.rodBites = 0; s.rodFish = 0; s.rodSlips = 0; s.rodHits = 0; s.rodKills = 0; s.rodSoups = 0; s.rodMend = 0; s.rodBest = 0; }   // before Удочка (C411)
            if (double.IsNaN(s.seaN)) { s.seaT = CONFIG.hero.sea.first; s.seaN = 0; s.seaWet = 0; s.seaThrice = 0; s.seaHits = 0; s.seaKills = 0; s.seaShots = 0; s.seaMend = 0; s.seaAll = 0; s.seaBest = 0; }   // before Море в бутылке (C402)
            s.uzdWho ??= new System.Collections.Generic.List<string>(); if (double.IsNaN(s.uzdN)) { s.uzdT = CONFIG.hero.uzda.first; s.uzdN = 0; s.uzdTrod = 0; s.uzdKicks = 0; s.uzdHits = 0; s.uzdKills = 0; s.uzdTook = 0; s.uzdFell = 0; s.uzdJump = 0; s.uzdBest = 0; s.uzdShots = 0; }   // before Уздечка (C393)
            if (double.IsNaN(s.zhmN)) { s.zhmT = CONFIG.hero.zhmur.first; s.zhmN = 0; s.zhmCaught = 0; s.zhmWon = 0; s.zhmBest = 0; s.zhmGot = 0; s.zhmShots = 0; s.zhmKills = 0; s.zhmMend = 0; }   // before Платок для жмурок (C384)
            if (double.IsNaN(s.molN)) { s.molT = CONFIG.hero.apple.first; s.molYoung = -9; s.molSnd = -9; s.molN = 0; s.molKids = 0; s.molTags = 0; s.molAll = 0; s.molBest = 0; s.molGrew = 0; s.molShots = 0; s.molMend = 0; }   // before Молодильное яблоко (C375)
            if (double.IsNaN(s.pytN)) { s.pytT = CONFIG.hero.pyatak.first; s.pytSafe = -9; s.pytN = 0; s.pytSaved = 0; s.pytFells = 0; s.pytSlips = 0; s.pytRolls = 0; s.pytPicks = 0; s.pytHits = 0; s.pytKills = 0; s.pytBest = 0; s.pytMend = 0; s.pytGold = 0; }   // before Неразменный пятак (C366)
            if (double.IsNaN(s.mitN)) { s.mitT = CONFIG.hero.mitten.first; s.mitWarm = 0; s.mitPads = 0; s.mitN = 0; s.mitIn = 0; s.mitPuts = 0; s.mitBursts = 0; s.mitEmpty = 0; s.mitMost = 0; s.mitShots = 0; s.mitMend = 0; s.mitCaught = 0; s.mitHit = 0; s.mitKills = 0; s.mitBest = 0; }   // before Рукавичка (C357)
            if (double.IsNaN(s.clewN)) { s.clewT = CONFIG.hero.clew.first; s.clewSnd = -9; s.clewOn = 0; s.clewN = 0; s.clewFull = 0; s.clewLost = 0; s.clewWound = 0; s.clewMend = 0; s.clewSpared = 0; s.clewTrips = 0; s.clewBump = 0; s.clewHit = 0; s.clewKills = 0; s.clewBest = 0; }   // before Клубок-путеводник (C348)
            if (double.IsNaN(s.combN)) { s.combN = 0; s.combHeld = 0; s.combShots = 0; s.combHit = 0; s.combKills = 0; s.combBest = 0; s.combHid = 0; s.combEat = 0; s.combHeal = 0; }   // before Гребень Яги (C339)
            if (double.IsNaN(s.combT)) s.combT = CONFIG.hero.comb.first; if (double.IsNaN(s.combSnd)) s.combSnd = -9;
            if (double.IsNaN(s.divN)) { s.divN = 0; s.divStuck = 0; s.divShots = 0; s.divLoose = 0; s.divShoved = 0; s.divFlew = 0; s.divHits = 0; s.divKills = 0; s.divMost = 0; s.divBest = 0; s.divMend = 0; }   // before Птичница (C410)
            if (double.IsNaN(s.scpN)) { s.scpN = 0; s.scpHits = 0; s.scpKills = 0; s.scpRows = 0; s.scpIn = 0; s.scpPast = 0; s.scpFull = 0; s.scpBest = 0; }   // before Пострел (C401)
            if (double.IsNaN(s.lshSteps)) { s.lshSteps = 0; s.lshHits = 0; s.lshKills = 0; s.lshHoots = 0; s.lshLed = 0; s.lshShots = 0; s.lshOver = 0; s.lshFull = 0; s.lshBest = 0; }   // before Леший (C392)
            if (double.IsNaN(s.crkN)) { s.crkN = 0; s.crkScare = 0; s.crkRaps = 0; s.crkShots = 0; s.crkFull = 0; s.crkHits = 0; s.crkCuts = 0; s.crkKills = 0; s.crkBest = 0; s.crkLeg = 0; } if (s.crkBits == null) s.crkBits = new List<CrkBit>();   // before Горшеня (C383)
            if (double.IsNaN(s.kolN)) { s.kolSlips = 0; s.kolN = 0; s.kolHits = 0; s.kolBowl = 0; s.kolKills = 0; s.kolShots = 0; s.kolStrikes = 0; s.kolBest = 0; }   // before Колобок (C374)
            if (double.IsNaN(s.pavN)) { s.pavN = 0; s.pavEnds = 0; s.pavParted = 0; s.pavHits = 0; s.pavFollow = 0; s.pavBest = 0; s.pavShots = 0; s.pavKills = 0; }   // before Китоврас (C365)
            if (double.IsNaN(s.bynSongs)) { s.bynSongs = 0; s.bynHits = 0; s.bynTales = 0; s.bynSlept = 0; s.bynChains = 0; s.bynStruck = 0; s.bynBest = 0; s.bynShots = 0; s.bynKills = 0; }   // before Кот учёный (C356)
            if (double.IsNaN(s.goatN)) { s.goatN = 0; s.goatFull = 0; s.goatBig = 0; s.goatBowl = 0; s.goatBest = 0; s.goatKills = 0; s.goatShots = 0; s.goatParry = 0; s.goatTop = 0; s.goatTopHits = 0; }   // before Коза-дереза (C347)
            if (double.IsNaN(s.clackN)) { s.clackN = 0; s.clackFull = 0; s.clackHits = 0; s.clackKills = 0; s.clackBest = 0; s.clackTops = 0; s.clackShots = 0; }   // before Игрушечник (C338)
            if (s.gildQ == null) s.gildQ = new List<GildPiece>();   // before Змеёвка (C329)
            if (double.IsNaN(s.gildN)) { s.gildT = CONFIG.hero.gild.first; s.gildN = 0; s.gildG = 0; s.gildBest = 0; s.gildBroke = 0; s.gildHit = 0; s.gildKills = 0; s.gildFed = 0; s.gildMend = 0; s.gildNear = 0; s.gildSnd = -9; }
            if (double.IsNaN(s.taleN)) { s.taleN = 0; s.taleBites = 0; s.taleBit = 0; s.taleBest = 0; s.taleBlown = 0; s.taleLured = 0; s.taleBonk = 0; s.taleKills = 0; }   // before Сказочница (C320)
            if (double.IsNaN(s.soloN)) { s.soloN = 0; s.soloKicks = 0; s.soloHit = 0; s.soloKills = 0; s.soloBest = 0; s.soloDone = 0; }   // …and from before Гусляр (C311)
            if (double.IsNaN(s.needleN)) { s.needleN = 0; s.needleStitch = 0; s.needlePulls = 0; s.needlePulled = 0; s.needleKills = 0; s.needleBest = 0; s.needleHid = 0; }   // saves from before the needle (C301)
            if (double.IsNaN(s.hareN)) s.hareN = 0; if (double.IsNaN(s.hareHits)) s.hareHits = 0; if (double.IsNaN(s.hareKills)) s.hareKills = 0; if (double.IsNaN(s.hareBest)) s.hareBest = 0;   // and before the sun's hare (C292)
            if (double.IsNaN(s.broomN)) s.broomN = 0; if (double.IsNaN(s.broomCarried)) s.broomCarried = 0; if (double.IsNaN(s.broomHits)) s.broomHits = 0; if (double.IsNaN(s.broomKills)) s.broomKills = 0; if (double.IsNaN(s.broomGems)) s.broomGems = 0; if (double.IsNaN(s.broomBest)) s.broomBest = 0; if (double.IsNaN(s.broomMend)) s.broomMend = 0;   // and before the besom (C282)
            if (double.IsNaN(s.dollPins)) s.dollPins = 0; if (double.IsNaN(s.dollHits)) s.dollHits = 0; if (double.IsNaN(s.dollKills)) s.dollKills = 0; if (double.IsNaN(s.dollKinds)) s.dollKinds = 0; if (double.IsNaN(s.dollBest)) s.dollBest = 0;   // and before the wax doll (C274)
            if (double.IsNaN(s.pipeFed)) s.pipeFed = 0;   // and before Дударь (C255)
            if (double.IsNaN(s.toadSnaps)) s.toadSnaps = 0;
            if (double.IsNaN(s.toadSndT)) s.toadSndT = -9;   // and before the toads' tongues (C257)
            if (double.IsNaN(s.snzN)) { s.sneeze = null; s.snzSafe = -9; s.snzSnd = -9; s.snzN = 0; s.snzHits = 0; s.snzKills = 0; s.snzF = 0; s.snzBest = 0; s.snzShots = 0; s.snzBless = 0; s.snzHeal = 0; }   // C363
            if (double.IsNaN(s.rubN)) { s.rub = null; s.rubN = 0; s.rubCuffs = 0; s.rubBest = 0; s.rubTurned = 0; s.rubHits = 0; s.rubKills = 0; s.rubHeal = 0; s.rubShook = 0; s.rubOwn = 0; }   // before Рубаха наизнанку (C418)
            if (double.IsNaN(s.dsyN)) { s.daisy = null; s.dsyN = 0; s.dsyPet = 0; s.dsyHeld = 0; s.dsyAuto = 0; s.dsyKinds = 0; s.dsyHits = 0; s.dsyKills = 0; s.dsyBest = 0; s.dsyLove = 0; s.dsyHeal = 0; s.dsyTaken = 0; }   // before Любит, не любит (C408)
            s.dsyW ??= new List<double> { 0, 0, 0, 0, 0, 0 };
            if (double.IsNaN(s.slmN)) { s.slumber = null; s.slmN = 0; s.slmWay = 0; s.slmEarly = 0; s.slmHits = 0; s.slmKills = 0; s.slmBest = 0; s.slmGrew = 0; }   // before Летал во сне (C399)
            if (double.IsNaN(s.eglN)) { s.eagle = null; s.eglN = 0; s.eglHead = 0; s.eglTail = 0; s.eglAuto = 0; s.eglBig = 0; s.eglDive = 0; s.eglHits = 0; s.eglCaught = 0; s.eglBest = 0; s.eglKills = 0; }   // before Орёл или решка (C390)
            if (double.IsNaN(s.gstN)) { s.guest = null; s.gstN = 0; s.gstAuto = 0; s.gstHits = 0; s.gstKills = 0; s.gstPins = 0; s.gstMeet = 0; s.gstSwept = 0; s.gstBest = 0; s.gstMost = 0; s.gstCakes = 0; s.gstGold = 0; s.gstGems = 0; }   // before Упала вилка (C381)
            if (double.IsNaN(s.dwnN)) { s.rooster = null; s.dwnSnd = -9; s.dwnN = 0; s.dwnMet = 0; s.dwnCaught = 0; s.dwnHits = 0; s.dwnPack = 0; s.dwnKills = 0; s.dwnBest = 0; s.dwnShots = 0; s.dwnGems = 0; }   // C372
            if (double.IsNaN(s.crnN)) { s.crane = null; s.crnN = 0; s.crnMiss = 0; s.crnCaught = 0; s.crnHits = 0; s.crnKills = 0; s.crnShots = 0; s.crnRoad = 0; s.crnGems = 0; s.crnBest = 0; }   // C354
            if (double.IsNaN(s.depN)) { s.depart = null; s.depN = 0; s.depBroke = 0; s.depSat = 0; s.depBest = 0; s.depShots = 0; s.depRoads = 0; s.depPosts = 0; s.depFull = 0; s.depBack = 0; s.depHits = 0; s.depKills = 0; s.depGlow = 0; s.depMight = 0; }   // C345
            if (double.IsNaN(s.chinaN)) { s.china = null; s.chinaN = 0; s.chinaMiss = 0; s.chinaPut = 0; s.chinaBroke = 0; s.chinaTouch = 0; s.chinaSlip = 0; s.chinaHits = 0; s.chinaKills = 0; s.chinaBest = 0; s.chinaWhole = 0; s.chinaGlow = 0; s.chinaLuck = 0; }   // C336
            if (double.IsNaN(s.irisSnd)) { s.iris = null; s.irisSnd = -9; s.frogSnd = -9; s.irisSeq = 0; s.irisN = 0; s.irisMiss = 0; s.irisDrunk = 0; s.irisKills = 0; s.irisPass = 0; s.irisBest = 0; s.irisMight = 0; s.frogN = 0; s.frogKills = 0; }   // C327
            if (double.IsNaN(s.leagueN)) { s.leagueN = 0; s.leagueSteps = 0; s.leagueFull = 0; s.leagueSevens = 0; s.leagueBest = 0; s.leagueBroke = 0; s.leagueHits = 0; s.leagueKills = 0; s.leagueSolo = 0; s.leagueSoloHits = 0; }   // C335
            if (s.kas == null) s.kas = new List<KasPot>(); if (double.IsNaN(s.kasSafe)) s.kasSafe = -9; if (double.IsNaN(s.kasN)) { s.kasN = 0; s.kasStops = 0; s.kasLate = 0; s.kasOver = 0; s.kasHeld = 0; s.kasHits = 0; s.kasKills = 0; s.kasBest = 0; s.kasAte = 0; s.kasGold = 0; s.kasFed = 0; s.kasMight = 0; }   // C362
            if (double.IsNaN(s.muhN)) { s.muhFlat = 0; s.muhN = 0; s.muhSlaps = 0; s.muhHits = 0; s.muhKills = 0; s.muhBest = 0; s.muhBait = 0; s.muhBaitHits = 0; s.muhOwn = 0; s.muhEmpty = 0; s.muhPops = 0; s.muhLost = 0; s.muhGold = 0; }   // saves before Мухобойка (C416)
            if (double.IsNaN(s.emlN)) { s.emlN = 0; s.emlHits = 0; s.emlKills = 0; s.emlBest = 0; s.emlHot = 0; s.emlWish = 0; s.emlPails = 0; s.emlAxe = 0; s.emlSled = 0; s.emlBurst = 0; s.emlPies = 0; s.emlAte = 0; s.emlEased = 0; }   // saves before Емелина печь (C407)
            if (double.IsNaN(s.kosN)) { s.kosN = 0; s.kosHops = 0; s.kosMarks = 0; s.kosPassed = 0; s.kosMore = 0; s.kosHares = 0; s.kosEggs = 0; s.kosSplats = 0; s.kosSnaps = 0; s.kosKills = 0; s.kosStruck = 0; s.kosBest = 0; s.kosLost = 0; s.kosGold = 0; }   // saves before Кощеев ларец (C398)
            if (double.IsNaN(s.btrN)) { s.btrN = 0; s.btrHits = 0; s.btrWashed = 0; s.btrKills = 0; s.btrBest = 0; s.btrFell = 0; s.btrShots = 0; s.btrRings = 0; s.btrHome = 0; }   // saves before Тридцать три богатыря (C389)
            if (double.IsNaN(s.dvoN)) { s.dvoN = 0; s.dvoPass = 0; s.dvoHits = 0; s.dvoBeats = 0; s.dvoKills = 0; s.dvoBest = 0; s.dvoBalls = 0; s.dvoBursts = 0; }   // and before Двое из сумы (C380)
            if (s.mlks == null) s.mlks = new List<MilkRiver>(); if (double.IsNaN(s.mlkN)) s.mlkN = 0; if (double.IsNaN(s.mlkHeld)) s.mlkHeld = 0; if (double.IsNaN(s.mlkHits)) s.mlkHits = 0; if (double.IsNaN(s.mlkKills)) s.mlkKills = 0; if (double.IsNaN(s.mlkBest)) s.mlkBest = 0; if (double.IsNaN(s.mlkButters)) s.mlkButters = 0; if (double.IsNaN(s.mlkGold)) s.mlkGold = 0; if (double.IsNaN(s.mlkShy)) s.mlkShy = 0; if (double.IsNaN(s.mlkDrunk)) s.mlkDrunk = 0;   // and before Крынка молока (C371)
            if (double.IsNaN(s.sauN)) { s.sauN = 0; s.sauHits = 0; s.sauKills = 0; s.sauClangs = 0; s.sauRang = 0; s.sauShots = 0; s.sauRipe = 0; s.sauAte = 0; s.sauSeeds = 0; s.sauBest = 0; }   // C353
            if (double.IsNaN(s.turNoAt)) s.turNoAt = -9; if (double.IsNaN(s.turSeq)) { s.turSeq = 0; s.turN = 0; s.turJoined = 0; s.turTugs = 0; s.turPulls = 0; s.turSelf = 0; s.turFell = 0; s.turHits = 0; s.turKills = 0; s.turBest = 0; s.turSlices = 0; s.turGold = 0; s.turChests = 0; }   // C344
            if (double.IsNaN(s.clothSnd)) s.clothSnd = -9; if (double.IsNaN(s.clothSeq)) { s.clothSeq = 0; s.clothN = 0; s.clothSat = 0; s.clothFed = 0; s.clothAte = 0; s.clothRolled = 0; s.clothStruck = 0; s.clothKills = 0; s.clothChests = 0; s.clothGold = 0; s.clothBest = 0; s.clothBare = 0; }   // C326
            if (s.fernPots == null) s.fernPots = new List<FernPot>(); if (s.fernQ == null) s.fernQ = new List<FernBud>(); if (double.IsNaN(s.fernSnd)) s.fernSnd = -9; if (double.IsNaN(s.fernSeq)) { s.fernSeq = 0; s.fernN = 0; s.fernTwined = 0; s.fernBlooms = 0; s.fernHits = 0; s.fernKills = 0; s.fernOuts = 0; s.fernDug = 0; s.fernGold = 0; s.fernChests = 0; s.fernBest = 0; }   // C317
            if (s.salRows == null) s.salRows = new List<SalRow>(); if (double.IsNaN(s.salOoh)) s.salOoh = -9; if (double.IsNaN(s.salSeq)) { s.salSeq = 0; s.salN = 0; s.salSet = 0; s.salSeen = 0; s.salHits = 0; s.salKills = 0; s.salBirds = 0; s.salBirdHits = 0; s.salBest = 0; }   // C308
            if (double.IsNaN(s.swordSeq)) { s.swordSeq = 0; s.swordN = 0; s.swordSwings = 0; s.swordHits = 0; s.swordFelled = 0; s.swordShots = 0; s.swordBest = 0; s.swordLong = 0; s.swordThrown = 0; }   // C299
            if (double.IsNaN(s.seineN)) { s.seineN = 0; s.seineCaught = 0; s.seineFelled = 0; s.seineStored = 0; s.seineGems = 0; s.seineBest = 0; s.seineHauls = 0; }   // C290
            if (double.IsNaN(s.mortarN)) { s.mortarN = 0; s.mortarLands = 0; s.mortarHits = 0; s.mortarKills = 0; s.mortarBest = 0; }   // C280
            s.rugs = s.rugs ?? new List<Rug>();   // and before Шальной ковёр (C298)
            if (double.IsNaN(s.rugN)) { s.rugN = 0; s.rugNext = 0; s.rugLoads = 0; s.rugFlights = 0; s.rugDrops = 0; s.rugBrought = 0; s.rugShot = 0; s.rugFell = 0; s.rugFellKills = 0; s.rugShed = 0; s.rugRides = 0; s.rugLandHits = 0; }
            s.gaggles = s.gaggles ?? new List<Gaggle>();   // and before Гуси (C307)
            if (double.IsNaN(s.gaggleN)) { s.gaggleN = 0; s.gooseNext = 0; s.gooseLots = 0; s.gooseChases = 0; s.gooseBites = 0; s.gooseScares = 0; s.gooseHits = 0; s.gooseKills = 0; s.gooseBest = 0; }
            if (double.IsNaN(s.plagueN)) { s.plagueN = 0; s.plagueT = 0; s.locNext = 0; s.locLots = 0; s.locStirs = 0; s.locBreaks = 0; s.locFlights = 0; s.locHits = 0; s.locBest = 0; s.locFelled = 0; s.locSwept = 0; s.locHunts = 0; s.locPecked = 0; }   // C289
            if (double.IsNaN(s.packNext)) { s.packNext = 0; s.packHowls = 0; s.packRushes = 0; s.packSprung = 0; s.packBites = 0; s.packCrashes = 0; s.packDowned = 0; s.packBest = 0; s.packFelled = 0; s.packScared = 0; }   // C279
            if (double.IsNaN(s.castleLast)) s.castleLast = -1e9; if (double.IsNaN(s.castleSeen)) { s.castleSeen = 0; s.castleRuns = 0; s.castleHits = 0; s.castleTrod = 0; s.castleKills = 0; s.castleBest = 0; s.castleCracks = 0; s.castleProps = 0; }   // and before Каменная тура (C316)
            if (s.stoveAir == null) s.stoveAir = new List<StoveBit>();   // and before the stove (C334)
            if (double.IsNaN(s.stoveSeen)) { s.stoveT = 0; s.stoveSeen = 0; s.stoveBreaths = 0; s.stoveEaten = 0; s.stoveBites = 0; s.stoveBaked = 0; s.stoveLoaves = 0; s.stoveCoals = 0; s.stoveBurns = 0; s.stoveFull = 0; s.stoveStruck = 0; s.stoveKills = 0; s.stoveHungry = 0; }
            if (double.IsNaN(s.mumSeen)) { s.mumOn = 0; s.mumSw = 0; s.mumHold = 0; s.mumSeen = 0; s.mumThrows = 0; s.mumTies = 0; s.mumMiss = 0; s.mumCoils = 0; s.mumHits = 0; s.mumKills = 0; s.mumTrips = 0; s.mumWound = 0; s.mumBared = 0; s.mumLaughs = 0; s.mumMend = 0; }   // and before Мумия-размотайка (C406)
            if (double.IsNaN(s.hosSeen)) { s.hosSeen = 0; s.hosSets = 0; s.hosStings = 0; s.hosShove = 0; s.hosStands = 0; s.hosSquirts = 0; s.hosFlights = 0; s.hosHits = 0; s.hosKills = 0; s.hosBest = 0; s.hosIdle = 0; s.hosQuench = 0; s.hosWet = 0; s.hosMend = 0; s.hosLeaks = 0; s.hosFull = 0; }   // and before Костяной пожарный (C415)
            s.ermR = s.ermR ?? new List<ErmRing>(); if (double.IsNaN(s.ermSeq)) { s.ermSeq = 0; s.ermSeen = 0; s.ermRings = 0; s.ermShut = 0; s.ermSunk = 0; s.ermKills = 0; s.ermHits = 0; s.ermSix = 0; s.ermBest = 0; s.ermTrips = 0; s.ermBowled = 0; s.ermRoll = 0; }   // and before Горностай-фигурист (C397)
            s.rakH = s.rakH ?? new List<RakHill>(); s.rakW = s.rakW ?? new List<RakWhistle>(); if (double.IsNaN(s.rakTill)) s.rakTill = -1; if (double.IsNaN(s.rakSeq)) { s.rakSeq = 0; s.rakSeen = 0; s.rakBlown = 0; s.rakSwept = 0; s.rakHits = 0; s.rakShoved = 0; s.rakOwn = 0; s.rakOwnSwept = 0; s.rakKills = 0; s.rakBest = 0; }   // and before Рак-свистун (C388)
            s.lacs = s.lacs ?? new List<LaceThread>(); if (double.IsNaN(s.lacSeq)) { s.lacSeq = 0; s.lacSeen = 0; s.lacCasts = 0; s.lacThreads = 0; s.lacCut = 0; s.lacBest = 0; s.lacTangles = 0; s.lacJumps = 0; s.lacHits = 0; s.lacKills = 0; s.lacFell = 0; }   // and before Кружевница (C379)
            s.lods = s.lods ?? new List<LodIron>(); if (double.IsNaN(s.lodSeq)) { s.lodSeq = 0; s.lodSeen = 0; s.lodCalls = 0; s.lodVain = 0; s.lodCasts = 0; s.lodHits = 0; s.lodStruck = 0; s.lodKills = 0; s.lodBest = 0; s.lodPicked = 0; s.lodShed = 0; }   // and before Железняк (C370)
            if (double.IsNaN(s.mimeSeen)) { s.mimeSeen = 0; s.mimeDances = 0; s.mimeCuts = 0; s.mimeKills = 0; s.mimeBroke = 0; s.mimeDashed = 0; s.mimeBumps = 0; s.mimeBursts = 0; s.mimeStruck = 0; s.mimeShards = 0; s.mimeOver = 0; }   // and before Передразница (C325)
            if (double.IsNaN(s.elkNext)) s.elkNext = 0; if (double.IsNaN(s.elkRages)) s.elkRages = 0; if (double.IsNaN(s.elkCharges)) s.elkCharges = 0; if (double.IsNaN(s.elkGored)) s.elkGored = 0;
            if (double.IsNaN(s.elkKills)) s.elkKills = 0; if (double.IsNaN(s.elkHits)) s.elkHits = 0; if (double.IsNaN(s.elkLeft)) s.elkLeft = 0; if (double.IsNaN(s.elkCalmed)) s.elkCalmed = 0;   // and before Сохатый (C258)
            if (double.IsNaN(s.heronFlights)) { s.heronFlights = 0; s.heronJabs = 0; s.heronHits = 0; s.heronFoes = 0; s.heronKills = 0; s.heronGulps = 0; }   // and before Цапля (C256)
            if (double.IsNaN(s.rookDives)) { s.rookDives = 0; s.rookPecks = 0; }
            if (double.IsNaN(s.rookSndT)) s.rookSndT = -9;   // and before the rooks at the glow (C250)
            s.mfQ ??= new List<MfBurst>(); if (double.IsNaN(s.mfSndT)) s.mfSndT = -9;   // and before the misfire (C249)
            if (double.IsNaN(s.mfN)) { s.mfN = 0; s.mfHits = 0; s.mfKills = 0; }
            if (double.IsNaN(s.ploughT)) { s.ploughT = MAPS[s.mapId].plough ? s.t + 30 : 1e9; s.ploughN = 0; s.ploughTaken = 0; s.ploughGone = 0; s.ploughRings = 0; s.ploughHits = 0; s.ploughKills = 0; s.ploughBest = 0; }   // and before the ghost plough (C246)
            if (double.IsNaN(s.pace)) s.pace = 0;
            if (double.IsNaN(s.hurlGrabs)) { s.hurlGrabs = 0; s.hurls = 0; s.hurlHits = 0; s.hurlFoes = 0; s.hurlKills = 0; s.hurlDrops = 0; }   // and before Элита-метательница (C227)
            if (double.IsNaN(s.snaresLaid)) { s.snaresLaid = 0; s.snaresHero = 0; s.snaresFoes = 0; s.snareKills = 0; }   // and before «Забытые капканы» (C225)
            if (s.traps == null) s.traps = new List<Trap>();
            if (double.IsNaN(s.shaftT)) { s.shaftT = MAPS[s.mapId].shaft ? s.t + 30 : 1e9; s.shaftN = 0; s.shaftTrips = 0; s.shaftHits = 0; s.shaftKills = 0; s.shaftUnused = 0; }   // and before Старая штольня (C234)
            if (double.IsNaN(s.pendT)) { s.pendT = MAPS[s.mapId].pendulum ? s.t + 30 : 1e9; s.pendN = 0; s.pendCuts = 0; s.pendKills = 0; s.pendBest = 0; s.pendHits = 0; s.pendHurt = 0; }   // and before Маятник (C240)
            // and before Призрачный караван (C219)
            if (double.IsNaN(s.caravanT)) {
                s.caravanT = MAPS[s.mapId].caravan ? s.t + 30 : 1e9;
                s.caravanN = 0; s.caravanPacks = 0; s.caravanGold = 0; s.caravanXp = 0; s.caravanPotions = 0; s.caravanLost = 0; s.caravanBest = 0; s.caravanFull = 0; s.caravanHeld = 0;
            }
            if (s.passives != null) foreach (var id in new List<string>(s.passives.Keys)) if (!PASSIVES.Has(id)) s.passives.Remove(id);
            s.boons = s.boons ?? new JsMap<double>();
            foreach (var id in new List<string>(s.boons.Keys)) if (!BOONS.Has(id)) s.boons.Remove(id);
            s.omens = (s.omens ?? new List<string>()).FindAll(id => OMENS.Has(id));
            s.omenOffer = s.omenOffer != null && s.omenOffer.TrueForAll(id => OMENS.Has(id)) ? s.omenOffer : null;
            double bossId = d["boss"] is double b ? b : 0;
            s.boss = s.enemies.Find(e => e.id == bossId);
            s.props = (s.props ?? new List<Foe>()).FindAll(p => !p.dead);
            s.risers = (s.risers ?? new List<Riser>()).FindAll(r => r.e != null && ENEMIES.Has(r.e.type));
            if (!inMortar(s) && s.swap == null) s.hero.fly = null;
            s.hero.dashT = 0;
            if (s.wisps != null && s.wisps.flare != null) s.wisps = null;
            s.murkCue = -1e9;
            s.killsSeen = s.kills;
            if (s.trader == null) s.shop = null;
            if (s.altar == null) s.vow = null;
            s.challenges = (s.challenges ?? new List<string>()).FindAll(id => CHALLENGES.Has(id));
            recalcStats(s);
            s.buildVersion++;
            return s;
        }
    }
}
