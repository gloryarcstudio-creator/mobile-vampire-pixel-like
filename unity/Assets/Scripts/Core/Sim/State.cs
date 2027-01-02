// The state of a run: what createGame makes and stepGame changes, field for field as core.js has it.
// Written from the fields 56 bot runs of the JavaScript game were seen to hold (unity/Tests/Parity/js/schema.js), then
// kept by hand. A number the JavaScript code may leave unset starts as NaN (its `undefined`), see Js.cs.
using System;
using System.Collections.Generic;

#pragma warning disable IDE1006   // lower-case names, as in core.js
namespace Twilight.Core
{
    // s
    public sealed partial class Game
    {
        public double ticksShook = double.NaN;   // clinging ticks shaken off by a dash (set only then)
        public double dashMax = double.NaN, dashes = double.NaN;   // Рывок: the cooldown it started with, dashes made
        public double t = double.NaN;
        public Func<double> rng;
        public double bogSeed = double.NaN;
        public bool god;
        public string look;
        public JsMap<double> meta;
        public double gold = double.NaN;
        public double revivesUsed = double.NaN;
        public double rerollsUsed = double.NaN;
        public double banishesUsed = double.NaN;
        public List<string> banned;
        public List<Choice> offer;
        public string heroId;
        public string mapId;
        public List<string> challenges;
        public string daily;
        public bool dailyBonus;
        public View view;
        public Hero hero;
        public double level = double.NaN;
        public double xp = double.NaN;
        public double xpNext = double.NaN;
        public List<Weapon> weapons;
        public JsMap<double> passives;
        public JsMap<double> boons;
        public List<string> omens;
        public List<string> omenOffer;
        public double omenN = double.NaN;
        public double lampFinds = double.NaN;
        public double omenKills = double.NaN;
        public double stormT = double.NaN;
        public double trophies = double.NaN;
        public double poiseT = double.NaN;
        public double poise = double.NaN;
        public double poiseBest = double.NaN;
        public double poiseBreaks = double.NaN;
        public double thickT = double.NaN;
        public double thick = double.NaN;
        public double thickBest = double.NaN;
        public double thickFulls = double.NaN;
        public double thickFullAt = double.NaN;
        public double thickSum = double.NaN;
        public double thickHeld = double.NaN;
        public double rimeT = double.NaN;
        public double rimes = double.NaN;
        public double rimeSlowed = double.NaN;
        public double rushT = double.NaN;
        public double rush = double.NaN;
        public double rushBest = double.NaN;
        public double rushFulls = double.NaN;
        public double rushDrops = double.NaN;
        public double rushSum = double.NaN;
        public double rushHeld = double.NaN;
        public Place place;                                // Место силы (C226): the golden circle, or null
        public double placeAt = double.NaN;
        public bool placeIn;
        public double placeLeft = double.NaN;               // the gold on him: `linger` s once he steps out
        public double placeGold = double.NaN;
        public double placeN = double.NaN;
        public double placeTime = double.NaN;
        public double placeEnter = double.NaN;
        public List<UmbraPt> umbraPath;
        public double umbraHits = double.NaN;
        public double umbraKills = double.NaN;
        public double umbraDmg = double.NaN;
        public double umbraCue = double.NaN;
        public bool moonUp;
        public double moonWarn = double.NaN;
        public double moons = double.NaN;
        public double moonXp = double.NaN;
        public Stats stats;
        public List<Foe> enemies;
        public List<Shot> projectiles;
        public List<Hazard> hazards;
        public List<Gem> gems;
        public List<Pickup> pickups;
        public List<Fx> fx;
        public List<Riser> risers;
        public double thiefT = double.NaN;
        public double thievesCaught = double.NaN;
        public List<Foe> props;
        public double propT = double.NaN;
        public double propsBroken = double.NaN;
        public double freezeT = double.NaN;
        public double drumT = double.NaN;
        public double closeX = double.NaN;
        public double closeY = double.NaN;
        public double closeR = double.NaN;
        public double closeStep = double.NaN;   // null in JS: NaN
        public bool closeOut;
        public double closeOutT = double.NaN;
        public double closeOutRun = double.NaN;
        public double closeBurnAt = double.NaN;
        public double closeBurns = double.NaN;
        public double numbT = double.NaN;
        public double numbRate = double.NaN;
        public double numbs = double.NaN;
        public double numbTime = double.NaN;
        public double fliesT = double.NaN;
        public double fliesA = double.NaN;
        public List<double> fliesCd;
        public double flyStings = double.NaN;
        public double wardT = double.NaN;
        public double wardN = double.NaN;
        public double wardsPicked = double.NaN;
        public double wardBlocks = double.NaN;
        public Cache cache;
        public double keys = double.NaN;
        public double cachesOpened = double.NaN;
        public double cachesLost = double.NaN;
        public Chalk chalk;
        public double chalks = double.NaN;
        public double chalkFoes = double.NaN;
        public double chalkShots = double.NaN;
        public double chalkSear = double.NaN;
        public double chalkKills = double.NaN;
        public double chalkFlung = double.NaN;
        public Mirage mirage;
        public Sneeze sneeze;   // Чих к правде: the itch in his nose (null without the omen)
        public double snzN = double.NaN, snzHits = double.NaN, snzKills = double.NaN, snzF = double.NaN, snzBest = double.NaN, snzShots = double.NaN, snzBless = double.NaN, snzHeal = double.NaN, snzSafe = double.NaN, snzSnd = double.NaN;   // his sneezes, foes struck by a gust, felled, sneezes of theirs, most after one of his, shots blown away, «Будь здоров!», health from it; till when nobody can hurt him, when one of them was last heard
        public Shirt rub;   // Рубаха наизнанку (C418): the shirt now (null without the omen); times it was inside out, cuffs, the most at once, foes turned inside out, blows they gave their own, felled, health the cuffs gave, foes the dust swept off, times the shirt itself beat him
        public double rubN = double.NaN, rubCuffs = double.NaN, rubBest = double.NaN, rubTurned = double.NaN, rubHits = double.NaN, rubKills = double.NaN, rubHeal = double.NaN, rubShook = double.NaN, rubOwn = double.NaN;
        public Daisy daisy;   // Любит, не любит (C408): the daisy now (null without the omen); daisies, petals off, words chosen, words that came by themselves, different ones chosen, foes struck, felled, the most by one word, smitten, health by kisses, taken by the paw; how often each word was chosen
        public double dsyN = double.NaN, dsyPet = double.NaN, dsyHeld = double.NaN, dsyAuto = double.NaN, dsyKinds = double.NaN, dsyHits = double.NaN, dsyKills = double.NaN, dsyBest = double.NaN, dsyLove = double.NaN, dsyHeal = double.NaN, dsyTaken = double.NaN; public List<double> dsyW;
        public Slumber slumber;   // Летал во сне (C399): the dream now (null without the omen); dreams, units flown, woken by a dash, foes trampled, felled, the most in one dream, how much he has grown
        public double slmN = double.NaN, slmWay = double.NaN, slmEarly = double.NaN, slmHits = double.NaN, slmKills = double.NaN, slmBest = double.NaN, slmGrew = double.NaN;
        public Eagle eagle;   // Орёл или решка (C390): the coin now (null without the omen); coins, heads, tails, fallen by themselves, those that counted double, stoops, blows, foes caught, the most in one cage, felled
        public double eglN = double.NaN, eglHead = double.NaN, eglTail = double.NaN, eglAuto = double.NaN, eglBig = double.NaN, eglDive = double.NaN, eglHits = double.NaN, eglCaught = double.NaN, eglBest = double.NaN, eglKills = double.NaN;
        public Guest guest;   // Упала вилка (C381): what hangs or lies now (null without the omen); things fallen, of them by themselves, foes struck, felled, pinned, guests, foes swept, the most in one sweep, the most under one thing, cakes, their gold, crystals called
        public double gstN = double.NaN, gstAuto = double.NaN, gstHits = double.NaN, gstKills = double.NaN, gstPins = double.NaN, gstMeet = double.NaN, gstSwept = double.NaN, gstBest = double.NaN, gstMost = double.NaN, gstCakes = double.NaN, gstGold = double.NaN, gstGems = double.NaN;
        public Rooster rooster;   // Третьи петухи: the dawn (null without the omen)
        public double dwnN = double.NaN, dwnMet = double.NaN, dwnCaught = double.NaN, dwnHits = double.NaN, dwnPack = double.NaN, dwnKills = double.NaN, dwnBest = double.NaN, dwnShots = double.NaN, dwnGems = double.NaN, dwnSnd = double.NaN;   // dawns, third crows met in the light, foes it caught, struck by the flood, of them at the line, felled, the most by one, shots burnt up, crystals called
        public Crane crane;   // Журавлиный клин: the flock over him (null without the omen)
        public double crnN = double.NaN, crnMiss = double.NaN, crnCaught = double.NaN, crnHits = double.NaN, crnKills = double.NaN, crnShots = double.NaN, crnRoad = double.NaN, crnGems = double.NaN, crnBest = double.NaN;   // how many flocks came, passed by, wheeled with him, blows struck, foes felled, shots swept off, flung off the road, crystals sent to him, most blows by one flock
        public Depart depart;   // Присядем на дорожку: his bundle and his road (null without the omen)
        public double depN = double.NaN, depBroke = double.NaN, depSat = double.NaN, depBest = double.NaN, depShots = double.NaN, depRoads = double.NaN, depPosts = double.NaN, depFull = double.NaN, depBack = double.NaN, depHits = double.NaN, depKills = double.NaN, depGlow = double.NaN, depMight = double.NaN;
        public China china;   // Посуда к счастью: the sets of crockery (null without the omen)
        public double chinaN = double.NaN, chinaMiss = double.NaN, chinaPut = double.NaN, chinaBroke = double.NaN, chinaTouch = double.NaN, chinaSlip = double.NaN, chinaHits = double.NaN, chinaKills = double.NaN, chinaBest = double.NaN, chinaWhole = double.NaN, chinaGlow = double.NaN, chinaLuck = double.NaN;
        public Iris iris;   // Радуга: the rainbow (null without the omen)
        public double irisSeq = double.NaN, irisN = double.NaN, irisMiss = double.NaN, irisDrunk = double.NaN, irisKills = double.NaN, irisPass = double.NaN, irisBest = double.NaN, irisMight = double.NaN, frogN = double.NaN, frogKills = double.NaN, irisSnd = double.NaN, frogSnd = double.NaN;
        public System.Collections.Generic.List<KasPot> kas;   // Горшочек каши: the pots boiling now
        public MuhFly muh;   // Мухобойка (C416): the fly and the swatter; s the hero is flat; flies, blows, foes under them, felled, the most at one blow, blows he lured down, foes under those, blows he took, blows at nobody, popped back, health lost, gold
        public double muhFlat = double.NaN, muhN = double.NaN, muhSlaps = double.NaN, muhHits = double.NaN, muhKills = double.NaN, muhBest = double.NaN, muhBait = double.NaN, muhBaitHits = double.NaN, muhOwn = double.NaN, muhEmpty = double.NaN, muhPops = double.NaN, muhLost = double.NaN, muhGold = double.NaN;
        public EmlRide eml;   // Емелина печь (C407): the stove; stoves, foes run over, felled by all of it, the most on one ride, times it got hot, wishes, splashed, chopped, struck by the sledge, by the soot, loaves, health by them, wounds eased
        public double emlN = double.NaN, emlHits = double.NaN, emlKills = double.NaN, emlBest = double.NaN, emlHot = double.NaN, emlWish = double.NaN, emlPails = double.NaN, emlAxe = double.NaN, emlSled = double.NaN, emlBurst = double.NaN, emlPies = double.NaN, emlAte = double.NaN, emlEased = double.NaN;
        public KosHunt kos;   // Кощеев ларец (C398): the casket; caskets, leaps, foes marked, marks passed on, more by that, hares caught, eggs caught, smashed, needles broken, slain, struck, most on one needle, lost, gold
        public double kosN = double.NaN, kosHops = double.NaN, kosMarks = double.NaN, kosPassed = double.NaN, kosMore = double.NaN, kosHares = double.NaN, kosEggs = double.NaN, kosSplats = double.NaN, kosSnaps = double.NaN, kosKills = double.NaN, kosStruck = double.NaN, kosBest = double.NaN, kosLost = double.NaN, kosGold = double.NaN;
        public BtrSquad btr;   // Тридцать три богатыря (C389): the squad; squads, stabs, foes the wave struck, slain, most struck by one squad, men lost, shots caught, rings, men who went home as a wave
        public double btrN = double.NaN, btrHits = double.NaN, btrWashed = double.NaN, btrKills = double.NaN, btrBest = double.NaN, btrFell = double.NaN, btrShots = double.NaN, btrRings = double.NaN, btrHome = double.NaN;
        public DvoPair dvo;   // Двое из сумы (C380): the two lads; sacks, passes, foes a ball struck, struck by a cudgel, slain, most struck by one pair, balls, bursts
        public double dvoN = double.NaN, dvoPass = double.NaN, dvoHits = double.NaN, dvoBeats = double.NaN, dvoKills = double.NaN, dvoBest = double.NaN, dvoBalls = double.NaN, dvoBursts = double.NaN;
        public System.Collections.Generic.List<MilkRiver> mlks;   // Крынка молока (C371): the rivers of milk; jugs, foes carried off, blows by the spat-out, slain by them, most by one river, churned to butter, gold of it, elites struck
        public double mlkN = double.NaN, mlkHeld = double.NaN, mlkHits = double.NaN, mlkKills = double.NaN, mlkBest = double.NaN, mlkButters = double.NaN, mlkGold = double.NaN, mlkShy = double.NaN, mlkDrunk = double.NaN;
        public double kasN = double.NaN, kasStops = double.NaN, kasLate = double.NaN, kasOver = double.NaN, kasHeld = double.NaN, kasHits = double.NaN, kasKills = double.NaN, kasBest = double.NaN, kasAte = double.NaN, kasGold = double.NaN, kasFed = double.NaN, kasMight = double.NaN, kasSafe = double.NaN;   // how many he had, told to stop, in the last seconds, boiled over, foes dragged in, struck, felled, most by one, health eaten, coins, foes who ate themselves whole; s of strength left; till when no one can hurt him
        public Saucer sau;   // Яблочко на блюдечке: the saucer under his feet, the apple on it
        public double sauN = double.NaN, sauHits = double.NaN, sauKills = double.NaN, sauClangs = double.NaN, sauRang = double.NaN, sauShots = double.NaN, sauRipe = double.NaN, sauAte = double.NaN, sauSeeds = double.NaN, sauBest = double.NaN;   // how many saucers, foes struck, felled, rings of the rim, foes they struck, shots crushed, apples ripe, health eaten, crystals, most by one
        public Turnip turnip;   // Репка: the one in the ground, or in the air, or split
        public double turSeq = double.NaN, turN = double.NaN, turJoined = double.NaN, turTugs = double.NaN, turPulls = double.NaN, turSelf = double.NaN, turFell = double.NaN, turHits = double.NaN, turKills = double.NaN, turBest = double.NaN, turSlices = double.NaN, turGold = double.NaN, turChests = double.NaN, turNoAt = double.NaN;   // how many were sown, foes that took hold, his tugs before there were enough, pulled out with him, without him, toppled, struck where it fell, felled, the longest row, slices eaten, gold, chests, when he tugged last
        public Cloth cloth;   // Скатерть-самобранка: the one that lies, or rolls up, or is a knot
        public Fern fern; public System.Collections.Generic.List<FernPot> fernPots; public System.Collections.Generic.List<FernBud> fernQ;   // Цвет папоротника: the flower in his hand, the pots coming out of the earth, flowers about to burst
        public Salute salute; public System.Collections.Generic.List<SalRow> salRows;   // Потешные огни: the rockets in his hands, the rows of them on the ground
        public Sword sword;                                // Меч-кладенец: in his hands, or flying
        public Seine seine;                                // Невод: the net behind him
        public double mirages = double.NaN;
        public double mirageMost = double.NaN;
        public double mirageSlowed = double.NaN;
        public Trader trader;
        public Shop shop;
        public double traderT = double.NaN;
        public double traderN = double.NaN;
        public double traderBuys = double.NaN;
        public double whets = double.NaN;
        public double markId = double.NaN;
        public double markT = double.NaN;
        public double huntMarks = double.NaN;
        public double huntDown = double.NaN;
        public double huntHeal = double.NaN;
        public double bindLinks = double.NaN;
        public double bindSnaps = double.NaN;
        public double bindPassed = double.NaN;
        public double twinPops = double.NaN;
        public double twinSwaps = double.NaN;
        public double gluttonMeals = double.NaN;
        public double gluttonSpills = double.NaN;
        public double gluttonXp = double.NaN;
        public double lagShots = double.NaN;
        public Captive captive;
        public double captiveT = double.NaN;
        public double captiveN = double.NaN;
        public double captivesFreed = double.NaN;
        public double allyShots = double.NaN;
        public double allyKills = double.NaN;
        public double starT = double.NaN;
        public double starN = double.NaN;
        public Star star;
        public double shards = double.NaN;
        public Altar altar;
        public Vow vow;
        public double altarT = double.NaN;
        public double altarN = double.NaN;
        public double vowsKept = double.NaN;
        public double kps = double.NaN;
        public double killsSeen = double.NaN;
        public List<string> eliteKinds;
        public double alarmT = double.NaN;
        public bool alarmOn;
        public double alarmEnd = double.NaN;
        public double alarm = double.NaN;
        public double tollT = double.NaN;
        public double alarms = double.NaN;
        public double alarmEv = double.NaN;
        public double alarmBest = double.NaN;
        public double caveT = double.NaN;
        public Cave cave;
        public List<Mound> mounds;
        public double caves = double.NaN;
        public double caveEv = double.NaN;
        public double caveBest = double.NaN;
        public double caveHits = double.NaN;
        public double caveKills = double.NaN;
        public double veinT = double.NaN;
        public Foe vein;
        public double shaftT = double.NaN;                 // Старая штольня (C234)
        public Shaft shaft;
        public double shaftN = double.NaN;
        public double shaftTrips = double.NaN;
        public double shaftHits = double.NaN;
        public double shaftKills = double.NaN;
        public double shaftUnused = double.NaN;
        public double veinN = double.NaN;
        public double veinChips = double.NaN;
        public double veinDug = double.NaN;
        public double veinXp = double.NaN;
        public double veinDone = double.NaN;
        public double veinLost = double.NaN;
        public double veinBest = double.NaN;
        public double gasT = double.NaN;
        public List<GasCloud> gas;
        public double gasN = double.NaN;
        public double gasUps = double.NaN;
        public double gasBooms = double.NaN;
        public double gasEv = double.NaN;
        public double gasBest = double.NaN;
        public double gasHits = double.NaN;
        public double gasKills = double.NaN;
        public double ropeT = double.NaN;
        public double ropeHits = double.NaN;
        public double ropeTime = double.NaN;
        public double ropePairs = double.NaN;
        public double ropeDrops = double.NaN;
        public double springT = double.NaN;
        public Spring spring;
        public double springN = double.NaN;
        public double springHeal = double.NaN;
        public double springTime = double.NaN;
        public double springThaw = double.NaN;
        public double springMelt = double.NaN;
        public double springKills = double.NaN;
        public double springSlowed = double.NaN;
        public double geyserT = double.NaN;
        public List<Geyser> geysers;
        public double geyserN = double.NaN;
        public double geyserBlows = double.NaN;
        public double geyserFlights = double.NaN;
        public double geyserScalds = double.NaN;
        public double geyserKills = double.NaN;
        public double geyserLandHits = double.NaN;
        public double eggsLaid = double.NaN;
        public double eggsHatched = double.NaN;
        public double blasts = double.NaN;
        public double blastHits = double.NaN;
        public double blastsFelled = double.NaN;
        public double blastKills = double.NaN;
        public double fairyT = double.NaN;
        public Fairy fairy;
        public double fairyGrown = double.NaN;
        public double fairyDone = double.NaN;
        public double wispT = double.NaN;
        public Wisps wisps;
        public double wispN = double.NaN;
        public double wispCaught = double.NaN;
        public double wispChains = double.NaN;
        public double wispOut = double.NaN;
        public double wispBurnt = double.NaN;
        public double wispKills = double.NaN;
        public double murkT = double.NaN;
        public Murk murk;
        public double murkN = double.NaN;
        public double murks = double.NaN;
        public double murkLost = double.NaN;
        public double murkFound = double.NaN;
        public double murkBest = double.NaN;
        public double murkCue = double.NaN;
        public double ravenDives = double.NaN;
        public double ravenPecks = double.NaN;
        public double ravenExec = double.NaN;
        public double ravenGems = double.NaN;
        public double ravenSage = double.NaN;
        public double ravenChains = double.NaN;
        public double kiteCuts = double.NaN;
        public double kiteFrights = double.NaN;
        public double kiteSlowed = double.NaN;
        public List<Bubble> bubbles;                       // Зачарованные пузыри: the bubbles in the air
        public double bubbleN = double.NaN;
        public double bubbleCaught = double.NaN;
        public double bubbleBurst = double.NaN;
        public double bubbleFaded = double.NaN;
        public double bubblePops = double.NaN;
        public double bubbleSplash = double.NaN;
        public double bubbleKids = double.NaN;
        public double bubbleSqueeze = double.NaN;
        public double bubbleHeld = double.NaN;
        public double bubbleDrifted = double.NaN;          // Мыловарка: how far her captives floated
        public double crownShards = double.NaN;            // Гранёный венец: shards out, crystals that fed it, shards lost to a full queue, foes struck, felled; crystals sent home (Самоцветная диадема)
        public double crownGems = double.NaN;
        public double crownLost = double.NaN;
        public double crownHits = double.NaN;
        public double crownKills = double.NaN;
        public double crownHome = double.NaN;
        public double crownSplits = double.NaN;            // Княжна: her burst splinters, foes they felled
        public double crownKidKills = double.NaN;
        public double crownSelfN = double.NaN;             // Княжна: shards her empty crown sent out by itself
        public double lassoN = double.NaN;                 // Аркан: nooses thrown, foes caught, thrown ones landed, foes struck where they fell, felled, bound
        public double lassoCaught = double.NaN;
        public double lassoHits = double.NaN;
        public double lassoSplash = double.NaN;
        public double lassoKills = double.NaN;
        public double lassoBound = double.NaN;
        public double lassoGems = double.NaN;
        public double lassoSpins = double.NaN;
        public double lassoSwept = double.NaN;
        public List<Stake> stakes;                         // Частокол: the stakes standing
        public double stakeN = double.NaN;
        public double stakeRows = double.NaN;
        public double stakeHits = double.NaN;
        public double stakeRisen = double.NaN;
        public double stakeFoes = double.NaN;
        public double stakeBroken = double.NaN;
        public double stakeTrod = double.NaN;
        public double stakeSplint = double.NaN;
        public double stakeTwins = double.NaN;             // Порубежник's second rows
        public List<Trap> traps;                           // Волчий капкан: the traps armed and sprung
        public double trapAt = double.NaN;                 // when the next may be set
        public double trapsSet = double.NaN;
        public double trapsSprung = double.NaN;
        public double trapsHeld = double.NaN;
        public double trapsRusted = double.NaN;
        public double trapKills = double.NaN;
        public Weasel weasel;                              // Свисток ласки (C230): the weasel, or null until the whistle is taken
        public double weaselRuns = double.NaN;             // errands run, gems it sent flying, their xp
        public double weaselGems = double.NaN;
        public double weaselXp = double.NaN;
        public double stasisT = double.NaN;               // Застывший миг: how long the foes' time still stands, till it may again,
        public double stasisCd = double.NaN;              // when it began, how long it was to last; how often, how long in all
        public double stasisAt = double.NaN;
        public double stasisDur = double.NaN;
        public double stasisN = double.NaN;
        public double stasisTime = double.NaN;
        public double snaresLaid = double.NaN;             // «Забытые капканы» (C225)
        public double snaresHero = double.NaN;
        public double snaresFoes = double.NaN;
        public double snareKills = double.NaN;
        public bool snareSeen;
        public double watchT = double.NaN;
        public Watch watch;
        public double watchN = double.NaN;
        public double watchHeld = double.NaN;
        public double watchLost = double.NaN;
        public double watchBurnt = double.NaN;
        public double watchKills = double.NaN;
        public double watchWarm = double.NaN;
        public double millT = double.NaN;
        public Mill mill;
        public double millN = double.NaN;
        public double millPushes = double.NaN;
        public double millKills = double.NaN;
        public double millBest = double.NaN;
        public double millHits = double.NaN;
        public double pendT = double.NaN;
        public Pendulum pend;
        public double pendN = double.NaN;
        public double pendCuts = double.NaN;
        public double pendKills = double.NaN;
        public double pendBest = double.NaN;
        public double pendHits = double.NaN;
        public double pendHurt = double.NaN;
        public double sailT = double.NaN;
        public Sail sail;
        public double sailN = double.NaN;
        public double sailRides = double.NaN;
        public double sailRams = double.NaN;
        public double sailKills = double.NaN;
        public double sailBest = double.NaN;
        public double sailGone = double.NaN;
        public double caravanT = double.NaN;
        public Caravan caravan;
        public double caravanN = double.NaN;
        public double caravanPacks = double.NaN;
        public double caravanGold = double.NaN;
        public double caravanXp = double.NaN;
        public double caravanPotions = double.NaN;
        public double caravanLost = double.NaN;
        public double caravanBest = double.NaN;
        public double caravanFull = double.NaN;
        public double caravanHeld = double.NaN;
        public double ploughT = double.NaN;   // Обережная борозда (C246): the next, the one now, how many came, taken, left, rings closed, foes struck, felled, most felled by one ring
        public Plough plough;
        public double ploughN = double.NaN, ploughTaken = double.NaN, ploughGone = double.NaN, ploughRings = double.NaN, ploughHits = double.NaN, ploughKills = double.NaN, ploughBest = double.NaN;
        public double organT = double.NaN;   // Хрустальный орган (C333): the next, the one now, counters
        public Organ organ;
        public double organN = double.NaN, organNotes = double.NaN, organMiss = double.NaN, organBest = double.NaN, organHits = double.NaN, organKills = double.NaN, organRich = double.NaN, organFull = double.NaN, organLost = double.NaN;
        public double gateT = double.NaN;   // Ворота заставы (C324): the next, the one now, counters
        public Gate gate;
        public double gateN = double.NaN, gateRuns = double.NaN, gateSlams = double.NaN, gateCrushed = double.NaN, gateKills = double.NaN, gateBest = double.NaN, gateRich = double.NaN, gateLost = double.NaN, gateBreach = double.NaN, gateShots = double.NaN, gateStones = double.NaN, gateSndT = double.NaN;
        public double hutT = double.NaN;   // Избушка на курьих ножках (C315): the next, the one now, counters
        public Hut hut;
        public double hutN = double.NaN, hutSat = double.NaN, hutLost = double.NaN, hutTrod = double.NaN, hutKicks = double.NaN, hutThumps = double.NaN, hutKills = double.NaN, hutPies = double.NaN, hutBest = double.NaN;
        public double bkhT = double.NaN;   // Бархан (C306): the next, the dune now, counters
        public Bkh bkh;
        public double bkhN = double.NaN, bkhCuts = double.NaN, bkhHits = double.NaN, bkhKills = double.NaN, bkhBest = double.NaN, bkhGot = double.NaN, bkhWhole = double.NaN, bkhRich = double.NaN, bkhLost = double.NaN;
        public double funnelT = double.NaN;
        public Funnel funnel;
        public double funnels = double.NaN;
        public double funnelEv = double.NaN;
        public double funnelBest = double.NaN;
        public double funnelHits = double.NaN;
        public double funnelKills = double.NaN;
        public double herdT = double.NaN;
        public double herdLeft = double.NaN;
        public double herdNext = double.NaN;
        public Herd herd;
        public double herdN = double.NaN;
        public double herds = double.NaN;
        public double herdEv = double.NaN;
        public double herdBest = double.NaN;
        public double trampled = double.NaN;
        public double tideT = double.NaN;
        public bool tideOn;
        public double tideEnd = double.NaN;
        public double tide = double.NaN;
        public double tides = double.NaN;
        public bool tideWet;
        public double tidesDry = double.NaN;
        public double windT = double.NaN;
        public bool windOn;
        public double windEnd = double.NaN;
        public double windDir = double.NaN;
        public double wind = double.NaN;
        public double winds = double.NaN;
        public double windEv = double.NaN;
        public double windBest = double.NaN;
        public double avalT = double.NaN;
        public Aval aval;
        public double avalN = double.NaN;
        public double avalanches = double.NaN;
        public double avalHits = double.NaN;
        public double avalDry = double.NaN;
        public double avalBest = double.NaN;
        public double buried = double.NaN;
        public double riftT = double.NaN;
        public Rift rift;
        public double riftN = double.NaN;
        public double rifts = double.NaN;
        public double riftHits = double.NaN;
        public double riftDry = double.NaN;
        public double riftKills = double.NaN;
        public double riftBest = double.NaN;
        public double frights = double.NaN;
        public double frightCue = double.NaN;
        public double seasonRanks = double.NaN;
        public double seasonTop = double.NaN;
        public double seasonFelled = double.NaN;
        public double restlessDue = double.NaN;
        public double restlessUp = double.NaN;
        public double restlessDown = double.NaN;
        public double sapPlanted = double.NaN;
        public double sapTrips = double.NaN;
        public double sapBursts = double.NaN;
        public double sapHits = double.NaN;
        public double sapFoes = double.NaN;
        public double sapKills = double.NaN;
        public double sapGas = double.NaN;
        public double lastSap = double.NaN;
        public double quarrelShots = double.NaN;
        public double quarrelHits = double.NaN;
        public double quarrelFoes = double.NaN;
        public double quarrelKills = double.NaN;
        public double quarrelGrazes = double.NaN;
        public double lastQuarrel = double.NaN;
        public double lensSpots = double.NaN;
        public double lensBurns = double.NaN;
        public double lensFoes = double.NaN;
        public double lensKills = double.NaN;
        public double lastLens = double.NaN;
        public double jetSweeps = double.NaN;
        public double jetBurns = double.NaN;
        public double jetFoes = double.NaN;
        public double jetKills = double.NaN;
        public double lastJet = double.NaN;
        public double skateSeen = double.NaN;   // Водомерка: striders seen, bites, turns at the edge, sprays, drops on the hero
        public double skateBites = double.NaN;
        public double skateTurns = double.NaN;
        public double skateSprays = double.NaN;
        public double skateWet = double.NaN;
        public double leopardLeaps = double.NaN, leopardBack = double.NaN, leopardHits = double.NaN;   // Снежный барс: springs, from behind, landed on the hero
        public double moleRuns = double.NaN, moleBites = double.NaN, moleLost = double.NaN, moleRingT = double.NaN;   // Слепыш: heard the hero, bit at the run, lost him; the next ring of his steps
        public double strawBurn = double.NaN;   // Снопник, Соломенный страж: burning ticks on straw (each twice as hard)
        public double crowHops = double.NaN, crowFreezes = double.NaN, crowBites = double.NaN, crowSndT = double.NaN;   // Пугало: hops at his back, frozen by a look, bites; the next rustle
        public double arrowStuck = double.NaN, arrowKills = double.NaN;   // Мёртвый стрелок: arrows stuck in foes, foes they felled
        public double bankShots = double.NaN, bankSndT = double.NaN;   // Сугробы: foes' shots buried in the snow, when the last one was heard
        public double lshadeT = double.NaN;   // Долгая тень (C248): the next sunset, the one now, how many, foes held, most held by one, when a hold was last heard
        public LShade lshade;
        public double smanT = double.NaN;   // Снеговик (C297): the next, the ball or the snowman, his snowballs in flight, counters
        public Sman sman;
        public List<SmanBall> smanBalls;
        public double smanN = double.NaN, smanRolled = double.NaN, smanUp = double.NaN, smanBig = double.NaN, smanLost = double.NaN, smanShots = double.NaN, smanYeti = double.NaN, smanNudge = double.NaN, smanThrows = double.NaN, smanHits = double.NaN, smanKills = double.NaN, smanSpoilt = double.NaN, smanBest = double.NaN;
        public double drakeT = double.NaN;   // Драконье яйцо (C288): the next, the one now, how many lay, picked up, left lying, hatched, s warmed by a fire, burns that warmed it, breaths, foes burnt by them, felled, most by one dragon, fires it drank
        public List<Gaggle> gaggles;   // Гуси (C307): the gaggles about
        public double gaggleN = double.NaN, gooseNext = double.NaN, gooseLots = double.NaN, gooseChases = double.NaN, gooseBites = double.NaN, gooseScares = double.NaN, gooseHits = double.NaN, gooseKills = double.NaN, gooseBest = double.NaN;
        public Plague plague;   // Саранча (C289): the one swarm there may be
        public List<Rug> rugs;   // Шальной ковёр: the tame ones lying about
        public double rugN = double.NaN, rugNext = double.NaN, rugLoads = double.NaN, rugFlights = double.NaN, rugDrops = double.NaN, rugBrought = double.NaN, rugShot = double.NaN, rugFell = double.NaN, rugFellKills = double.NaN, rugShed = double.NaN, rugRides = double.NaN, rugLandHits = double.NaN;
        public double plagueN = double.NaN, plagueT = double.NaN, locNext = double.NaN, locLots = double.NaN, locStirs = double.NaN, locBreaks = double.NaN, locFlights = double.NaN, locHits = double.NaN, locBest = double.NaN, locFelled = double.NaN, locSwept = double.NaN, locHunts = double.NaN, locPecked = double.NaN;
        public Drake drake;
        public double drakeN = double.NaN, drakeTaken = double.NaN, drakeLost = double.NaN, drakeHatched = double.NaN, drakeWarm = double.NaN, drakeGulps = double.NaN, drakeBlows = double.NaN, drakeHits = double.NaN, drakeKills = double.NaN, drakeBest = double.NaN, drakeSips = double.NaN;
        public List<VlkKnife> knives;   // Волкодлак (C343): the stumps with a knife in them, when the next may come; how many came, turned, sprang, bit, fell (to rise), knives pulled, foes struck by them and felled, the most by one, spells run out, wolves felled for good without it
        public double knifeN = double.NaN, vlkNext = double.NaN, vlkSeen = double.NaN, vlkTurns = double.NaN, vlkLeaps = double.NaN, vlkBites = double.NaN, vlkFalls = double.NaN, vlkPulls = double.NaN, vlkCuts = double.NaN, vlkKills = double.NaN, vlkBest = double.NaN, vlkLapsed = double.NaN, vlkSpent = double.NaN;
        public List<JinLamp> jins;   // Джинн (C352): the lamps on the ground or in his service, when the next may come; how many came, got out, clapped, caught him, foes between the palms; lamps rubbed, wishes of each kind, foes under his claps and the most, health given, foes felled, lamps sunk; no wounds till when
        public double jinN = double.NaN, jinNext = double.NaN, jinSeen = double.NaN, jinOuts = double.NaN, jinClaps = double.NaN, jinHit = double.NaN, jinFoes = double.NaN, jinRubs = double.NaN, jinHeals = double.NaN, jinSmites = double.NaN, jinSmote = double.NaN, jinGifts = double.NaN, jinBest = double.NaN, jinHealed = double.NaN, jinKills = double.NaN, jinLost = double.NaN, jinSafe = double.NaN;
        public Flax flax;   // Полудница (C361): she and her tale, when the next may come; how many came, signs told, foes the flax held, tales told out, rages, foes mown down for him (struck), the most at once, felled, her strokes in a rage, on him, on foes, how often she left unfelled; the linen shirt: wounds it still takes, has taken
        public double flxNext = double.NaN, flxSeen = double.NaN, flxTold = double.NaN, flxHeld = double.NaN, flxDone = double.NaN, flxWraths = double.NaN, flxReaped = double.NaN, flxBest = double.NaN, flxKills = double.NaN, flxSlashes = double.NaN, flxHits = double.NaN, flxCuts = double.NaN, flxLeft = double.NaN, shirt = double.NaN, shirtTook = double.NaN;
        public double kchT = double.NaN, kchReel = double.NaN;   // Качели (C414): the next, till when he is dizzy, the swing now; swings, times he got on, flights in time, not, against it, over the top, leaps off, falls, foes struck, felled, most in one go, thrown off it, nobody came, harm eased, times as high as it goes
        public KchSwing kch;
        public double kchN = double.NaN, kchRides = double.NaN, kchGood = double.NaN, kchMiss = double.NaN, kchBad = double.NaN, kchSuns = double.NaN, kchLeaps = double.NaN, kchFell = double.NaN, kchHits = double.NaN, kchKills = double.NaN, kchBest = double.NaN, kchFlung = double.NaN, kchIdle = double.NaN, kchEased = double.NaN, kchTop = double.NaN;
        public double krvT = double.NaN;   // Каравай (C405): the next, the loaf now; loaves, songs begun, lines in tune, out of tune, songs without a slip, foes struck, felled by it all, most struck in one round, flung out, songs broken off, loaves nobody came to, nobody chosen, crystals and health got, shots the garland caught
        public KrvRound krv;
        public double krvN = double.NaN, krvSongs = double.NaN, krvLines = double.NaN, krvSour = double.NaN, krvFull = double.NaN, krvHits = double.NaN, krvKills = double.NaN, krvBest = double.NaN, krvFlung = double.NaN, krvOff = double.NaN, krvCold = double.NaN, krvShy = double.NaN, krvGems = double.NaN, krvMend = double.NaN, krvShots = double.NaN;
        public double trlT = double.NaN;   // Вагонетки (C396): the next, the track now; tracks, trains, his throws of the lever, foes struck, most by one train, felled by them, times he was struck, heaps smashed, crystals and gold spilt, tracks that gave no gold
        public Trolley trl;
        public double trlN = double.NaN, trlTrains = double.NaN, trlFlips = double.NaN, trlHits = double.NaN, trlBest = double.NaN, trlKills = double.NaN, trlOuch = double.NaN, trlSmash = double.NaN, trlGems = double.NaN, trlGold = double.NaN, trlEmpty = double.NaN;
        public double jstT = double.NaN;   // Призрачный турнир (C387): the next, the one now; how many came, those he mounted for, passes, blows on the shield, blows he took, passes lost far off, tourneys won, lost, won without a pass lost; foes ridden down, thrown by the blows, felled by it all, harm spared in the saddle
        public Joust jst;
        public double jstN = double.NaN, jstRode = double.NaN, jstPass = double.NaN, jstHits = double.NaN, jstOuts = double.NaN, jstMiss = double.NaN, jstWon = double.NaN, jstLost = double.NaN, jstClean = double.NaN, jstTrod = double.NaN, jstRing = double.NaN, jstKills = double.NaN, jstEased = double.NaN;
        public double krsT = double.NaN;   // Карусель на льду (C378): the next, the one now; how many came, those he pushed, whole turns, sledges let fly, those that sank unused, foes struck, felled, scooped up, most by one; bread rings eaten, health of them, till when wounds are lighter, harm spared
        public Krs krs;
        public double krsN = double.NaN, krsPushed = double.NaN, krsLaps = double.NaN, krsDone = double.NaN, krsLost = double.NaN, krsHits = double.NaN, krsKills = double.NaN, krsRid = double.NaN, krsBest = double.NaN, krsRings = double.NaN, krsAte = double.NaN, krsTmp = double.NaN, krsEased = double.NaN;
        public double sphT = double.NaN;   // Каменный сфинкс (C369): the next, the one now; how many came, riddles asked, answered right, wrong, those it gave up waiting for, visits with all of them right; foes turned to sand, to stone, most to sand at one answer, times its paw struck him
        public Sphinx sph;
        public double sphN = double.NaN, sphAsked = double.NaN, sphRight = double.NaN, sphWrong = double.NaN, sphBored = double.NaN, sphWhole = double.NaN, sphSand = double.NaN, sphStone = double.NaN, sphBest = double.NaN, sphOuch = double.NaN;
        public double swnT = double.NaN;   // Царевна-лягушка (C360): the next, the one now, her lakes and flocks of swans; how many came, arrows picked up, brought, frogs gone without; lakes, flocks, foes in the water, under the swans, of those in the water, felled, most in one dance, shots beaten down, chests
        public Swn swn;
        public List<SwnLake> swnLakes;
        public List<SwnFlock> swnFlocks;
        public double swnN = double.NaN, swnTaken = double.NaN, swnDone = double.NaN, swnLost = double.NaN, swnL = double.NaN, swnR = double.NaN, swnSoaked = double.NaN, swnHits = double.NaN, swnWet = double.NaN, swnKills = double.NaN, swnBest = double.NaN, swnShots = double.NaN, swnGifts = double.NaN;
        public double anvT = double.NaN;   // Небесная кузня (C351): the next, the one now, how many came, blows, those on the iron, keys, irons gone cold, foes under the hammer, felled, most under one blow, times the hero was, till when he is tempered, wounds it spared him
        public Anvil anv;
        public double anvN = double.NaN, anvBlows = double.NaN, anvForged = double.NaN, anvDone = double.NaN, anvLost = double.NaN, anvHits = double.NaN, anvKills = double.NaN, anvBest = double.NaN, anvHurt = double.NaN, anvTmp = double.NaN, anvEased = double.NaN, anvNails = double.NaN, anvPops = double.NaN; public Nail nail;
        public double sawT = double.NaN;   // Подкидная доска (C342): the next, the one now, how many fell, times it was slammed, foes thrown, foes they came down on, felled, most thrown at once, chests, those that fell apart, foes who got tired of sitting
        public Seesaw saw;
        public double sawN = double.NaN, sawFlips = double.NaN, sawThrown = double.NaN, sawHits = double.NaN, sawKills = double.NaN, sawBest = double.NaN, sawRich = double.NaN, sawLost = double.NaN, sawBored = double.NaN;
        public double samT = double.NaN;   // Самовар (C284): the next, the one now, how many stood, cones thrown in, boiled, gone cold, foes scalded, felled by steam, most by one, shots blown away, teas drunk; how long the tea still quickens him
        public Samovar samovar;
        public double samN = double.NaN, samCones = double.NaN, samBoils = double.NaN, samCold = double.NaN, samHits = double.NaN, samKills = double.NaN, samBest = double.NaN, samShots = double.NaN, samTeas = double.NaN, briskT = double.NaN;
        public double sundewT = double.NaN;   // Росянка (C278): the next, the one now, how many unfolded, foes eaten, elites bitten, times it stung the hero, bloomed, withered, crystals' worth given back
        public Sundew sundew;
        public double dewN = double.NaN, dewEaten = double.NaN, dewBites = double.NaN, dewHits = double.NaN, dewBlooms = double.NaN, dewWithers = double.NaN, dewXp = double.NaN;
        public double rickT = double.NaN;   // Скирда (C262): the next, the one now, how many stood, set alight (by a burning foe), blown away unlit, foes it set alight, felled burning, tufts flung, most from one
        public Foe rick;
        public double hatT = double.NaN, hatCd = double.NaN, hatX = double.NaN, hatY = double.NaN, hatFace = double.NaN, hatAt = double.NaN, hatOff = double.NaN, hatN = double.NaN, hatLost = double.NaN, hatBest = double.NaN, hatHid = double.NaN;   // Шапка-невидимка (C294): s it still hides the hero, s it rests, where they last saw him and which way he faced, when it came down and flew off; times worn, foes fooled in all and at most by one, s hidden in all
        public double cuckT = double.NaN, cuckLeft = double.NaN, cuckBeat = double.NaN, cuckRush = double.NaN, cuckTk = double.NaN, cuckAt = double.NaN, cuckN = double.NaN, cuckCalls = double.NaN;   // Часы с кукушкой (C285): s to the next hour, calls left of this one, s to the next of them, s the weapons still hurry, ticks heard, the last call's time; hours struck, calls in all
        public double hornN = double.NaN, hornAt = double.NaN, hornBlows = double.NaN, hornFoes = double.NaN, hornFrights = double.NaN, hornBest = double.NaN;   // Охотничий рог (C271): foes of this streak since the horn last sounded, when it last sounded, calls, foes thrown back, scared off, most in one call
        public double tabBeats = double.NaN, tabSurged = double.NaN, tabBites = double.NaN, tabFalls = double.NaN, tabDazed = double.NaN;   // Элита с бубном (C286): beats, foes sent bounding, bites by them in the bound, fallen, foes dazed by its fall
        public double leechXp = double.NaN, leechT = double.NaN, leechAt = double.NaN, leechSpills = double.NaN, leechBack = double.NaN;   // Элита-пиявка (C272): crystals drunk, seconds drunk from, the last sip, spills, crystals spilled back
        public double dwT = double.NaN;   // Сухостой (C270): the next, the one now, how many stood, blows on them, felled, foes under a trunk, felled there, hero under it, sunk back unfelled, most felled by one
        public Foe dw;
        public double dwN = double.NaN, dwHits = double.NaN, dwFelled = double.NaN, dwCrushed = double.NaN, dwKills = double.NaN, dwHero = double.NaN, dwGone = double.NaN, dwBest = double.NaN;
        public double rickN = double.NaN, rickLit = double.NaN, rickByFoe = double.NaN, rickGone = double.NaN, rickSet = double.NaN, rickKills = double.NaN, rickEmbers = double.NaN, rickBest = double.NaN;
        public double lshadeN = double.NaN, lshadeHeld = double.NaN, lshadeBest = double.NaN, lshadeSndT = double.NaN;
        public List<IceHole> ice;   // Тонкий лёд (C251): sheets cracking or broken, holes so far, broken, foes fallen in and drowned, when one was last heard
        public double iceN = double.NaN, iceBreaks = double.NaN, iceDunks = double.NaN, iceKills = double.NaN, iceSndT = double.NaN;
        public List<Carrion> carrion;   // Падаль: carcasses on the sand
        public double carrionN = double.NaN, carrionGlides = double.NaN, carrionFeeds = double.NaN, carrionFelled = double.NaN, carrionSndT = double.NaN;
        public double mothLit = double.NaN, mothBursts = double.NaN, mothHits = double.NaN, mothKills = double.NaN, mothCaught = double.NaN, mothSndT = double.NaN;   // Огнёвки
        public double leagueN = double.NaN, leagueSteps = double.NaN, leagueFull = double.NaN, leagueSevens = double.NaN, leagueBest = double.NaN, leagueBroke = double.NaN, leagueHits = double.NaN, leagueKills = double.NaN, leagueSolo = double.NaN, leagueSoloHits = double.NaN;   // Сапоги-скороходы
        public League league;
        public double clothSeq = double.NaN, clothN = double.NaN, clothSat = double.NaN, clothFed = double.NaN, clothAte = double.NaN, clothRolled = double.NaN, clothStruck = double.NaN, clothKills = double.NaN, clothChests = double.NaN, clothGold = double.NaN, clothBest = double.NaN, clothBare = double.NaN, clothSnd = double.NaN;   // Скатерть-самобранка
        public double fernSeq = double.NaN, fernN = double.NaN, fernTwined = double.NaN, fernBlooms = double.NaN, fernHits = double.NaN, fernKills = double.NaN, fernOuts = double.NaN, fernDug = double.NaN, fernGold = double.NaN, fernChests = double.NaN, fernBest = double.NaN, fernSnd = double.NaN;   // Цвет папоротника
        public double salSeq = double.NaN, salN = double.NaN, salSet = double.NaN, salSeen = double.NaN, salHits = double.NaN, salKills = double.NaN, salBirds = double.NaN, salBirdHits = double.NaN, salBest = double.NaN, salOoh = double.NaN;   // Потешные огни
        public double swordSeq = double.NaN, swordN = double.NaN, swordSwings = double.NaN, swordHits = double.NaN, swordFelled = double.NaN, swordShots = double.NaN, swordBest = double.NaN, swordLong = double.NaN, swordThrown = double.NaN;   // Меч-кладенец
        public double seineN = double.NaN, seineCaught = double.NaN, seineFelled = double.NaN, seineStored = double.NaN, seineGems = double.NaN, seineBest = double.NaN, seineHauls = double.NaN;   // Невод
        public double mortarN = double.NaN, mortarLands = double.NaN, mortarHits = double.NaN, mortarKills = double.NaN, mortarBest = double.NaN;   // Летучая ступа
        public double packNext = double.NaN, packHowls = double.NaN, packRushes = double.NaN, packSprung = double.NaN, packBites = double.NaN, packCrashes = double.NaN, packDowned = double.NaN, packBest = double.NaN, packFelled = double.NaN, packScared = double.NaN;   // Седая волчица: when another may come, howls, springs, wolves that sprang, bites landed, times they ran into each other, wolves stunned, the most at once, leaders felled, wolves scared off
        public double castleLast = -1e9, castleSeen = double.NaN, castleRuns = double.NaN, castleHits = double.NaN, castleTrod = double.NaN, castleKills = double.NaN, castleBest = double.NaN, castleCracks = double.NaN, castleProps = double.NaN;   // Каменная тура: when one last took aim; how many came, slides, the hero struck, foes crushed, felled by it, the most felled in one slide, cracks, lanterns broken
        public List<StoveBit> stoveAir;   // Печь-погорелица (C334): loaves and coals on their way, the hero spat out, no other opens her door before then, counters
        public GatePrize stoveSpit;
        public double stoveT = double.NaN, stoveSeen = double.NaN, stoveBreaths = double.NaN, stoveEaten = double.NaN, stoveBites = double.NaN, stoveBaked = double.NaN, stoveLoaves = double.NaN, stoveCoals = double.NaN, stoveBurns = double.NaN, stoveFull = double.NaN, stoveStruck = double.NaN, stoveKills = double.NaN, stoveHungry = double.NaN;
        public double mumOn = double.NaN, mumSw = double.NaN, mumHold = double.NaN, mumSeen = double.NaN, mumThrows = double.NaN, mumTies = double.NaN, mumMiss = double.NaN, mumCoils = double.NaN, mumHits = double.NaN, mumKills = double.NaN, mumTrips = double.NaN, mumWound = double.NaN, mumBared = double.NaN, mumLaughs = double.NaN, mumMend = double.NaN; public bool mumTaut;   // Мумия-размотайка (C406): whose bandage is on his leg (her id), how far he is wound up (0..1), s he stands wound up; how many came, throws, caught, missed, turns paid out, foes struck by them and felled, tripped, times he was wound up, mummies unwound, who laughed, health mended; is it taut
        public double hosSeen = double.NaN, hosSets = double.NaN, hosStings = double.NaN, hosShove = double.NaN, hosStands = double.NaN, hosSquirts = double.NaN, hosFlights = double.NaN, hosHits = double.NaN, hosKills = double.NaN, hosBest = double.NaN, hosIdle = double.NaN, hosQuench = double.NaN, hosWet = double.NaN, hosMend = double.NaN, hosLeaks = double.NaN, hosFull = double.NaN;   // Костяной пожарный (C415): how many came, hoses laid, times the water stung the hero, how far it shoved him, times he stood on a hose, squirts in the face, flights, foes struck in them and felled, most in one, hoses wound up with no harm done, fires put out, foes soaked, health mended, foes the leaks threw off, hoses swollen whole
        public List<ErmRing> ermR;   // Горностай-фигурист (C397): his rings on the ice; how many came, rings begun, closed, foes sunk and felled by them, the hero sunk, marks of 6,0, most in one floe, tripped, foes bowled over, most by one
        public double ermSeq = double.NaN, ermSeen = double.NaN, ermRings = double.NaN, ermShut = double.NaN, ermSunk = double.NaN, ermKills = double.NaN, ermHits = double.NaN, ermSix = double.NaN, ermBest = double.NaN, ermTrips = double.NaN, ermBowled = double.NaN, ermRoll = double.NaN;
        public List<RakHill> rakH; public List<RakWhistle> rakW; public RakPipe rakP; public double rakTill = double.NaN;   // Рак-свистун (C388): hills, whistles on their way, the hero's own; till when foes are carried; how many came, his whistles, foes carried by them, of these ran into the hero, shoved off, the hero's blasts, foes carried and felled by them, most carried by one
        public double rakSeq = double.NaN, rakSeen = double.NaN, rakBlown = double.NaN, rakSwept = double.NaN, rakHits = double.NaN, rakShoved = double.NaN, rakOwn = double.NaN, rakOwnSwept = double.NaN, rakKills = double.NaN, rakBest = double.NaN;
        public List<LaceThread> lacs;   // Кружевница (C379): her threads; how many came, casts, threads thrown and snapped, most in one go, tangles, leaps, leaps that hit him, foes felled by a snapped thread, foes that fell with her
        public double lacSeq = double.NaN, lacSeen = double.NaN, lacCasts = double.NaN, lacThreads = double.NaN, lacCut = double.NaN, lacBest = double.NaN, lacTangles = double.NaN, lacJumps = double.NaN, lacHits = double.NaN, lacKills = double.NaN, lacFell = double.NaN;
        public List<LodIron> lods;   // Железняк (C370): the old iron on the move or on the floor, how many beetles came, hums, hums in vain, casts, wounds to the hero, foes struck, slain, the most by one flight, pieces picked up, coins shed
        public double lodSeq = double.NaN, lodSeen = double.NaN, lodCalls = double.NaN, lodVain = double.NaN, lodCasts = double.NaN, lodHits = double.NaN, lodStruck = double.NaN, lodKills = double.NaN, lodBest = double.NaN, lodPicked = double.NaN, lodShed = double.NaN;
        public double mimeSeen = double.NaN, mimeDances = double.NaN, mimeCuts = double.NaN, mimeKills = double.NaN, mimeBroke = double.NaN, mimeDashed = double.NaN, mimeBumps = double.NaN, mimeBursts = double.NaN, mimeStruck = double.NaN, mimeShards = double.NaN, mimeOver = double.NaN;   // Передразница: how many came, dances, foes cut and felled, shattered on the crowd, in a dash, on him; bursts, foes they struck; splinters flung, dances danced out
        public double elkNext = double.NaN, elkRages = double.NaN, elkCharges = double.NaN, elkGored = double.NaN, elkKills = double.NaN, elkHits = double.NaN, elkLeft = double.NaN, elkCalmed = double.NaN;   // Сохатый
        public double toadSnaps = double.NaN, toadSndT = double.NaN;   // Жабий язык
        public double heronFlights = double.NaN, heronJabs = double.NaN, heronHits = double.NaN, heronFoes = double.NaN, heronKills = double.NaN, heronGulps = double.NaN;   // Цапля
        public double tumbleN = double.NaN, tumbleHits = double.NaN, tumbleKills = double.NaN, tumbleBursts = double.NaN, tumbleBurstKills = double.NaN, tumbleBest = double.NaN, tumbleYoung = double.NaN;
        public double augerN = double.NaN, augerBores = double.NaN, augerKills = double.NaN, augerLine = double.NaN, augerLineKills = double.NaN, augerPulls = double.NaN, augerBest = double.NaN;   // Гномий бурав: augers sent, foes bored into, felled by boring, struck on the way out, felled there, pulled out unfelled, most foes one auger felled   // Перекати-поле: bushes rolled, foes they struck, felled, bursts, felled by the thorns, most foes one bush took, young bushes let go (Суховей)
        public List<Helm> helms;                           // Шлем латника: the helmets of felled knights, lying, kicked or come to rest
        public double helmN = double.NaN, helmKicks = double.NaN, helmRises = double.NaN, helmHits = double.NaN, helmKills = double.NaN, helmChains = double.NaN, helmBest = double.NaN;   // …rolled aside, kicked, knights that stood again, foes struck, felled, helmets sent on by another, most foes one struck
        public List<Leaf> leaves;                         // Метельщица: heaps of smouldering leaves
        public double leafN = double.NaN, leafLit = double.NaN, leafSwept = double.NaN, leafBlazed = double.NaN;   // …how many were left, foes that caught fire stepping in one, heaps swept up again, foes set ablaze in such a pile
        public List<Stub> stubs;                           // Свечница: candle stubs burning in their pools of wax
        public double stubN = double.NaN, stubStuck = double.NaN, stubPricked = double.NaN;   // …how many were left, foes that got wax on them, foes pricked for the wax alone
        public List<Wave> waves;                           // Коромысло: the waves of dead water running
        public double yokeA = double.NaN, yokeB = double.NaN, yokeTurn = double.NaN, yokeCd = double.NaN, yokeDrinkT = double.NaN, yokeN = double.NaN, yokeHits = double.NaN, yokeKills = double.NaN, yokeBest = double.NaN, yokeDrinks = double.NaN, yokeHeal = double.NaN, yokeAtA = double.NaN, yokeAtB = double.NaN;   // crystals in the pail of dead water and of living, whose turn it is, s each rests yet, waves sent, foes struck, felled, most by one, times it healed him, health, when each was last tipped
        public List<Quilt> quilts;                         // Лоскутница: her quilts, in the air, lying and coming apart
        public double quiltT = double.NaN, scraps = double.NaN, quiltN = double.NaN, quiltScraps = double.NaN, quiltCovered = double.NaN, quiltFelled = double.NaN, quiltBest = double.NaN;   // s to the next look round, scraps in hand, quilts thrown, scraps got, foes covered, felled under one, most under one
        public List<Glass> glasses;                        // Зеркальщица: her mirrors on the ground
        public double glassT = double.NaN, glassN = double.NaN, glassEchoes = double.NaN, glassHits = double.NaN, glassKills = double.NaN, glassBroke = double.NaN;   // s to the next, how many set, reflections, foes struck by them and by splinters, felled, mirrors shattered
        public List<Bead> beads; public bool beadOff;   // Стеклянные бусы (C321): the beads on the ground, the string is not whole; s until it is, down from this string, times it snapped, foes that trod on one, all who fell, felled for good, the most down from one string, beads gathered, health they mended, harm the string took
        public double beadCd = double.NaN, beadRow = double.NaN, beadN = double.NaN, beadTrips = double.NaN, beadFell = double.NaN, beadKills = double.NaN, beadBest = double.NaN, beadGot = double.NaN, beadMend = double.NaN, beadEased = double.NaN;
        public Tale tale;   // Сказочница (C320): the beast that is out; beasts shown, the wolf's bites, foes in its jaws, the most at a bite, thrown off by the owl, foes that ran after the hare, heads knocked together, felled by them all
        public double yawnT = double.NaN, yawnW = double.NaN, yawnLeft = double.NaN, yawnRow = double.NaN, yawnF = double.NaN, yawnBest = double.NaN, napHits = double.NaN, napFelled = double.NaN, dreamN = double.NaN, dreamAt = double.NaN, dreams = double.NaN, dreamSaved = double.NaN, yawnSnd = double.NaN, napSnd = double.NaN;   // Сон-трава: s till the next yawn, which yawn it is, how many it may still catch, has caught; foes that yawned, the most at one go, blows at sleepers, felled by them; a prophetic dream is ready (since), wounds that were a dream, the harm so spared
        public CombWood comb; public double combT = double.NaN, combN = double.NaN, combHeld = double.NaN, combShots = double.NaN, combHit = double.NaN, combKills = double.NaN, combBest = double.NaN, combHid = double.NaN, combEat = double.NaN, combHeal = double.NaN, combSnd = double.NaN;   // Гребень Яги (C339): the wood that stands now, s till the next, woods grown, foes caught, shots stuck, struck by the trees, felled so, the most at one fall, s he spent among the trees, berries eaten, health from them
        public MitRun mitten; public double mitT = double.NaN, mitWarm = double.NaN, mitPads = double.NaN, mitN = double.NaN, mitIn = double.NaN, mitPuts = double.NaN, mitBursts = double.NaN, mitEmpty = double.NaN, mitMost = double.NaN, mitShots = double.NaN, mitMend = double.NaN, mitCaught = double.NaN, mitHit = double.NaN, mitKills = double.NaN, mitBest = double.NaN;   // Рукавичка
        public ClewRun clew; public double clewT = double.NaN, clewOn = double.NaN, clewN = double.NaN, clewFull = double.NaN, clewLost = double.NaN, clewWound = double.NaN, clewMend = double.NaN, clewSpared = double.NaN, clewTrips = double.NaN, clewBump = double.NaN, clewHit = double.NaN, clewKills = double.NaN, clewBest = double.NaN, clewSnd = double.NaN;   // Клубок-путеводник (C348): the ball that is out, s till the next, s he is still on the thread; balls rolled out, wound up to the end, given up, points of thread wound, health from them, blows that missed him, foes that fell over the thread, knocked aside, struck on the way back, felled by it, the most at one go
        public RodLine rod; public double rodT = double.NaN, rodGo = double.NaN, rodRow = double.NaN, rodCan = double.NaN, rodN = double.NaN, rodBites = double.NaN, rodFish = double.NaN, rodSlips = double.NaN, rodHits = double.NaN, rodKills = double.NaN, rodSoups = double.NaN, rodMend = double.NaN, rodBest = double.NaN;   // Удочка (C411)
        public SeaGame sea; public double seaT = double.NaN, seaN = double.NaN, seaWet = double.NaN, seaThrice = double.NaN, seaHits = double.NaN, seaKills = double.NaN, seaShots = double.NaN, seaMend = double.NaN, seaAll = double.NaN, seaBest = double.NaN;   // Море в бутылке (C402)
        public UzdRide uzd; public System.Collections.Generic.List<string> uzdWho; public double uzdT = double.NaN, uzdN = double.NaN, uzdTrod = double.NaN, uzdKicks = double.NaN, uzdHits = double.NaN, uzdKills = double.NaN, uzdTook = double.NaN, uzdFell = double.NaN, uzdJump = double.NaN, uzdBest = double.NaN, uzdShots = double.NaN;   // Уздечка (C393)
        public ZhmGame zhm; public double zhmT = double.NaN, zhmN = double.NaN, zhmCaught = double.NaN, zhmWon = double.NaN, zhmBest = double.NaN, zhmGot = double.NaN, zhmShots = double.NaN, zhmKills = double.NaN, zhmMend = double.NaN;   // Платок для жмурок
        public MolApple mol; public double molT = double.NaN, molYoung = double.NaN, molSnd = double.NaN, molN = double.NaN, molKids = double.NaN, molTags = double.NaN, molAll = double.NaN, molBest = double.NaN, molGrew = double.NaN, molShots = double.NaN, molMend = double.NaN;   // Молодильное яблоко
        public PytCoin pyt; public double pytT = double.NaN, pytSafe = double.NaN, pytN = double.NaN, pytSaved = double.NaN, pytFells = double.NaN, pytSlips = double.NaN, pytRolls = double.NaN, pytPicks = double.NaN, pytHits = double.NaN, pytKills = double.NaN, pytBest = double.NaN, pytMend = double.NaN, pytGold = double.NaN;   // Неразменный пятак
        public DivGoose div; public double divN = double.NaN, divStuck = double.NaN, divShots = double.NaN, divLoose = double.NaN, divShoved = double.NaN, divFlew = double.NaN, divHits = double.NaN, divKills = double.NaN, divMost = double.NaN, divBest = double.NaN, divMend = double.NaN;   // Птичница (C410)
        public Scamp scp; public ScpRow scpRow; public double scpN = double.NaN, scpHits = double.NaN, scpKills = double.NaN, scpRows = double.NaN, scpIn = double.NaN, scpPast = double.NaN, scpFull = double.NaN, scpBest = double.NaN;   // Пострел (C401)
        public Leshy lsh; public double lshSteps = double.NaN, lshHits = double.NaN, lshKills = double.NaN, lshHoots = double.NaN, lshLed = double.NaN, lshShots = double.NaN, lshOver = double.NaN, lshFull = double.NaN, lshBest = double.NaN;   // Леший (C392)
        public Crock crk; public System.Collections.Generic.List<CrkBit> crkBits; public double crkN = double.NaN, crkScare = double.NaN, crkRaps = double.NaN, crkShots = double.NaN, crkFull = double.NaN, crkHits = double.NaN, crkCuts = double.NaN, crkKills = double.NaN, crkBest = double.NaN, crkLeg = double.NaN;   // Горшеня
        public Kol kol; public double kolSlips = double.NaN, kolN = double.NaN, kolHits = double.NaN, kolBowl = double.NaN, kolKills = double.NaN, kolShots = double.NaN, kolStrikes = double.NaN, kolBest = double.NaN;   // Колобок
        public PaveWay pave; public double pavN = double.NaN, pavEnds = double.NaN, pavParted = double.NaN, pavHits = double.NaN, pavFollow = double.NaN, pavBest = double.NaN, pavShots = double.NaN, pavKills = double.NaN;   // Китоврас
        public BayunCat bayun; public double bynSongs = double.NaN, bynHits = double.NaN, bynTales = double.NaN, bynSlept = double.NaN, bynChains = double.NaN, bynStruck = double.NaN, bynBest = double.NaN, bynShots = double.NaN, bynKills = double.NaN;   // Кот учёный
        public GoatRun goat; public double goatN = double.NaN, goatFull = double.NaN, goatBig = double.NaN, goatBowl = double.NaN, goatBest = double.NaN, goatKills = double.NaN, goatShots = double.NaN, goatParry = double.NaN, goatTop = double.NaN, goatTopHits = double.NaN;   // Коза-дереза (C347): her run; butts, those after a full run, those at an elite or a guardian, foes knocked aside, the most by one, felled, shots knocked down, those by her horns, stampings, foes struck by them
        public ClackToy clack; public double clackN = double.NaN, clackFull = double.NaN, clackHits = double.NaN, clackKills = double.NaN, clackBest = double.NaN, clackTops = double.NaN, clackShots = double.NaN;   // Игрушечник (C338): his toy; its blows, those after a full run, foes struck, felled, the most at one blow, tops sent on, shots knocked down
        public GildSnake gild; public List<GildPiece> gildQ;   // Змеёвка: the snake she is now, golden foes about to fly apart
        public double gildT = double.NaN, gildN = double.NaN, gildG = double.NaN, gildBest = double.NaN, gildBroke = double.NaN, gildHit = double.NaN, gildKills = double.NaN, gildFed = double.NaN, gildMend = double.NaN, gildNear = double.NaN, gildSnd = double.NaN;   // …s till she can be one, times she slipped away, foes gilded, the most at a time, broken, struck by the pieces, felled by them, fed to the golden snake, health the gold gave her, foes about her when she is ready
        public double taleN = double.NaN, taleBites = double.NaN, taleBit = double.NaN, taleBest = double.NaN, taleBlown = double.NaN, taleLured = double.NaN, taleBonk = double.NaN, taleKills = double.NaN;
        public Vanka vanka;   // Ванька-встанька (C312): the doll out there; s to his next outing, outings, slaps that landed, foes struck, felled, the most in one outing, times the hero shoved him
        public double vankaCd = double.NaN, vankaN = double.NaN, vankaSlaps = double.NaN, vankaHits = double.NaN, vankaKills = double.NaN, vankaBest = double.NaN, vankaShoves = double.NaN;
        public double soloN = double.NaN, soloKicks = double.NaN, soloHit = double.NaN, soloKills = double.NaN, soloBest = double.NaN, soloDone = double.NaN;   // Гусляр: soloists called out, their kicks, foes kicked, felled by the kicks, the most in one kick, soloists that danced to the end
        public double papN = double.NaN, papSeq = double.NaN, papPlanes = double.NaN, papWheels = double.NaN, papCranes = double.NaN, papSets = double.NaN, papFolded = double.NaN, papHits = double.NaN, papKills = double.NaN, papDoves = double.NaN, papPecks = double.NaN, papBoats = double.NaN, papAboard = double.NaN, papBest = double.NaN;   // Чистый лист (C419): sheets, the number of the last figure, planes, pinwheels, cranes, sets of all three, foes folded, blows, felled, doves, their pecks, boats, foes aboard, most folded by one figure
        public double panN = double.NaN, panSeq = double.NaN, panUp = double.NaN, panGot = double.NaN, panMiss = double.NaN, panFull = double.NaN, panHits = double.NaN, panKnock = double.NaN, panSlapped = double.NaN, panBlind = double.NaN, panBurnt = double.NaN, panKills = double.NaN, panAte = double.NaN, panSuns = double.NaN, panMost = double.NaN, panBest = double.NaN;   // Сковорода (C409): stacks, the number of the last lump or pancake, tossed up, caught, missed, stacks caught whole, blows, by the lumps, foes under the pancakes, blinded, burns, felled, health eaten, suns, most under one, most caught running
        public double oxoN = double.NaN, oxoSeq = double.NaN, oxoX = double.NaN, oxoO = double.NaN, oxoFell = double.NaN, oxoHits = double.NaN, oxoTrod = double.NaN, oxoDust = double.NaN, oxoLined = double.NaN, oxoHeld = double.NaN, oxoKills = double.NaN, oxoWins = double.NaN, oxoTwice = double.NaN, oxoTies = double.NaN, oxoLost = double.NaN, oxoBest = double.NaN;   // Крестики-нолики (C400): games, the number of the last, crosses, noughts, crosses put by the fallen, blows, foes that trod on a cross, with chalk in their eyes, foes under the strokes, held by noughts, felled, games won, with two rows at once, not won, lost, the most won running
        public double rshN = double.NaN, rshSeq = double.NaN, rshTook = double.NaN, rshOut = double.NaN, rshShakes = double.NaN, rshOwn = double.NaN, rshHits = double.NaN, rshKills = double.NaN, rshTossed = double.NaN, rshClean = double.NaN, rshBest = double.NaN, rshGems = double.NaN, rshWon = double.NaN, rshFed = double.NaN, rshBlind = double.NaN;   // Решето (C391): throws, the number of the last sieve, foes scooped up, fallen through, shakes, of them his own, blows, foes felled, tossed, sieves sifted clean, most fallen through one, crystals sent to him, wonders, health from the pies, foes with flour in their eyes
        public System.Collections.Generic.List<RshWon> rshW;   // Чудеса в решете: the wonders on their way
        public double sklN = double.NaN, sklRolls = double.NaN, sklSeq = double.NaN, sklLeg = double.NaN, sklFlat = double.NaN, sklHits = double.NaN, sklKills = double.NaN, sklWound = double.NaN, sklFull = double.NaN, sklBest = double.NaN, sklGems = double.NaN, sklFed = double.NaN, sklHop = double.NaN;   // Скалка (C382): throws, rolls that came home with somebody on, the number of the last pin and of the last run of one, foes flattened, blows, foes felled, wound up, full rolls, most in one, crystals sent to him, health from the slices, when he last hopped over it
        public System.Collections.Generic.List<SklCut> sklCuts;   // Яблочный рулет: the slices
        public double uhvN = double.NaN, uhvSeq = double.NaN, uhvTaken = double.NaN, uhvHits = double.NaN, uhvKills = double.NaN, uhvFlung = double.NaN, uhvFull = double.NaN, uhvBest = double.NaN, uhvShots = double.NaN, uhvGems = double.NaN, uhvBaked = double.NaN, uhvOn = double.NaN, uhvOvN = double.NaN, uhvFed = double.NaN;   // Ухват (C373): jabs, the number of the last one, foes caught, blows, foes felled, flung, full forks, most flung at once, shots stopped, crystals sent to him, foes baked, till when he carries them, how many stoves, health from the loaves
        public System.Collections.Generic.List<UhvOven> uhvOvs;   // Садись на лопату: the stoves
        public double bowN = double.NaN, bowFull = double.NaN, bowGold = double.NaN, bowSeq = double.NaN, bowHits = double.NaN, bowKills = double.NaN, bowHome = double.NaN, bowBest = double.NaN, bowGems = double.NaN, bowRush = double.NaN;   // Тугой лук: shots, those drawn to the full, at the gleam, the number of the last arrow, blows, felled, arrows come back, most by one arrow, crystals sent to him, till when he is flung on
        public double grdSeq = double.NaN, grdFigs = double.NaN, grdThrows = double.NaN, grdSure = double.NaN, grdHits = double.NaN, grdKills = double.NaN, grdShots = double.NaN, grdGems = double.NaN, grdBest = double.NaN;   // Городки: the number of the next throw, figures knocked out, throws, from behind the line, blows, foes felled, shots knocked out of the air, crystals, most blows by one figure
        public double domLaid = double.NaN, domRows = double.NaN, domRings = double.NaN, domRound = double.NaN, domGems = double.NaN, domShots = double.NaN, domShort = double.NaN, domSlabs = double.NaN, domHits = double.NaN, domKills = double.NaN, domBest = double.NaN, domSlips = double.NaN;   // Каменное домино
        public double kubarSeq = double.NaN, kubarN = double.NaN, kubarLash = double.NaN, kubarHits = double.NaN, kubarGrinds = double.NaN, kubarKills = double.NaN, kubarBest = double.NaN, kubarFell = double.NaN, kubarWakes = double.NaN, kubarSnd = double.NaN;   // Кубарь: the last dash's number, tops wound up, lashed on, foes struck by the dashes, ground, felled by all of it, most lashes in a row, tops that fell, sleepers woken; when one last knocked
        public double snakeSeq = double.NaN, snakeN = double.NaN, snakeRings = double.NaN, snakeIn = double.NaN, snakeKills = double.NaN, snakeBest = double.NaN, snakeGrazed = double.NaN, snakeFlew = double.NaN, snakeSnd = double.NaN;   // Золотой полоз: the last one's number, snakes that came, rings closed, foes caught in them, felled by them, the most in one, grazed by the body, thrown by the scales
        public double luchN = double.NaN, luchCast = double.NaN, luchBeats = double.NaN, luchBit = double.NaN, luchRan = double.NaN, luchKills = double.NaN, luchBest = double.NaN, luchSnd = double.NaN;   // Лучина: times it flared, shadows thrown, beats, foes bitten, bitten by a shadow on the run, felled by them, the most in one beat
        public double gusN = double.NaN, gusStamps = double.NaN, gusDanced = double.NaN, gusHits = double.NaN, gusKills = double.NaN, gusBest = double.NaN, gusReek = double.NaN;   // Гусли-самогуды: tunes played, beats stamped, foes that danced, blows by the stamping, felled by it, the most in one ring, blows by the smoke
        public double needleN = double.NaN, needleStitch = double.NaN, needlePulls = double.NaN, needlePulled = double.NaN, needleKills = double.NaN, needleBest = double.NaN, needleHid = double.NaN;   // Портновская игла: needles thrown, stitches, threads pulled, foes dragged, felled, the most on one thread, how many lost sight of him
        public double hareN = double.NaN, hareHits = double.NaN, hareKills = double.NaN, hareBest = double.NaN;   // Солнечный зайчик: landings, foes struck, felled, most by one landing
        public double broomN = double.NaN, broomCarried = double.NaN, broomHits = double.NaN, broomKills = double.NaN, broomGems = double.NaN, broomBest = double.NaN, broomMend = double.NaN;   // Помело: sweeps, foes swept along, foes struck, felled, crystals swept in, the biggest pile, health it gave back
        public double dollPins = double.NaN, dollHits = double.NaN, dollKills = double.NaN, dollKinds = double.NaN, dollBest = double.NaN;   // Восковая кукла: pins, foes struck, felled by a pin, kinds pricked, most foes one pin struck
        public double pipeN = double.NaN, thralls = double.NaN, thrallBites = double.NaN, thrallKills = double.NaN, thrallPassed = double.NaN, pipeFed = double.NaN;   // Колдовская свирель: tunes played, foes put under the spell, their bites, foes they bit to death, spells passed on
        public double rookDives = double.NaN, rookPecks = double.NaN, rookSndT = double.NaN;   // Грач на огонёк (C250): rooks that flew at a glow, that pecked it in time, when one was last heard
        public List<MfBurst> mfQ;   // Осечка (C249): bursts due this step, casters struck mid-spell, foes the bursts struck and felled, when one was last heard
        public double mfN = double.NaN, mfHits = double.NaN, mfKills = double.NaN, mfSndT = double.NaN;
        public double pace = double.NaN;   // how far the stick is pushed (a creeping hero is heard from nearer)
        public double strewN = double.NaN, strewFoes = double.NaN, strewKills = double.NaN;   // Россыпь: flares, foes struck, felled
        public Fork fork;   // Распутье (C300): the stone with its three roads, while it stands
        public double forkAt = double.NaN, forkMight = double.NaN, forkWeak = double.NaN, forkN = double.NaN, forkTook = double.NaN, forkM = double.NaN, forkG = double.NaN, forkH = double.NaN, forkToll = double.NaN, forkHeal = double.NaN, forkCoins = double.NaN, forkHot = double.NaN;
        public Salt salt; public System.Collections.Generic.List<Pile> piles;   // Просыпанная соль (C318): the pinch (null without the omen), the free-for-alls
        public double pileSeq = double.NaN, saltN = double.NaN, saltMiss = double.NaN, saltTook = double.NaN, pileN = double.NaN, pileIn = double.NaN, pileKills = double.NaN, pileKicks = double.NaN, pileBest = double.NaN, pileDmg = double.NaN, pileBig = double.NaN, pileFelled = double.NaN, pileShots = double.NaN, pileSnd = double.NaN;   // the last one's number, pinches, on nobody, foes salted; free-for-alls, foes in them, felled there, kicks, merged, the most in one, damage, when one more was last heard
        public Comet comet;   // Хвостатая звезда (C309): or null without the omen
        public double cometN = double.NaN, cometFelled = double.NaN, cometHits = double.NaN, cometKills = double.NaN, cometBest = double.NaN, cometLit = double.NaN, cometBlows = double.NaN;   // lashes, foes felled in her light, struck and felled by the lashes, most by one, blows in her light, all blows
        public Zodiac zodiac;   // Созвездие (C291): the stars lit so far, or null without the omen
        public double zodN = double.NaN, zodStars = double.NaN, zodHits = double.NaN, zodKills = double.NaN, zodDmg = double.NaN, zodBest = double.NaN, zodGems = double.NaN;   // figures closed, stars lit, foes struck, felled, damage done, most struck by one, crystals sent to him
        public Debt debt;   // Отсрочка (C281): the wound written down, or null
        public double debtN = double.NaN, debtSum = double.NaN, debtCut = double.NaN, debtPaid = double.NaN, debtHalves = double.NaN, debtCalled = double.NaN;   // wounds put off, their sum, struck off, paid, bills cut as far as they go, called in by the next wound
        public Cat cat;   // Чёрная кошка (C260): the cat running across and her trail, or null
        public double catAt = double.NaN, catRuns = double.NaN, catTrips = double.NaN, catCrits = double.NaN, catKills = double.NaN, catSndT = double.NaN;   // when the next comes, cats, foes tripped, blows doubled by bad luck, felled while jinxed, when a stumble was last heard
        public double veilShots = double.NaN, veilHits = double.NaN;   // Туманная вуаль: shots slowed in the mist, of them struck the hero
        public List<Foe> gyres;
        public double gyreUp = double.NaN;
        public double gyreChips = double.NaN;
        public double gyreBroken = double.NaN;
        public double gyreRegrown = double.NaN;
        public double gyreHits = double.NaN;
        public double hurlGrabs = double.NaN;               // Элита-метательница (C227): foes grabbed, thrown, hits on the hero, foes struck, felled, dropped
        public double rewindN = double.NaN;                 // Возвратная элита (C241): steps back, health taken back, echoes broken by the hero
        public double rewindHeal = double.NaN;
        public double rewindBroken = double.NaN;
        public double hurls = double.NaN;
        public double hurlHits = double.NaN;
        public double hurlFoes = double.NaN;
        public double hurlKills = double.NaN;
        public double hurlDrops = double.NaN;
        public Swap swap;   // Элита-подменыш: the flight on, when he last landed, places traded, threads broken, foes round him as he landed, wounds in the second and a half after
        public List<PhoBox> phoC; public double phoDim = double.NaN, phoN = double.NaN, phoGo = double.NaN, phoShots = double.NaN, phoPosed = double.NaN, phoFaces = double.NaN, phoBest = double.NaN, phoSpoilt = double.NaN, phoSmear = double.NaN, phoBare = double.NaN, phoSelf = double.NaN, phoKills = double.NaN;   // Элита-светописец: her boxes; till when he is dazzled; see createGame in core.js for the counters
        public List<GspLine> gspL; public double gspTill = double.NaN, gspN = double.NaN, gspGo = double.NaN, gspHeard = double.NaN, gspPicks = double.NaN, gspPlucks = double.NaN, gspTwists = double.NaN, gspSpoilt = double.NaN, gspBad = double.NaN, gspMad = double.NaN, gspBites = double.NaN, gspScolds = double.NaN, gspReds = double.NaN, gspCut = double.NaN, gspBest = double.NaN, gspKills = double.NaN;   // Элита-сплетница: her strings of cans; till when somebody may be off after a word; see createGame in core.js for the counters
        public List<WepPud> wepPuds; public double wepUx = double.NaN, wepT = double.NaN, wepUy = double.NaN, wepUp = double.NaN, wepOf = double.NaN, wepTill = double.NaN, wepRow = double.NaN, wepN = double.NaN, wepGo = double.NaN, wepMade = double.NaN, wepTrips = double.NaN, wepChain = double.NaN, wepSkids = double.NaN, wepBowls = double.NaN, wepBest = double.NaN, wepFun = double.NaN, wepGiggles = double.NaN, wepCalm = double.NaN, wepWails = double.NaN, wepHits = double.NaN, wepKills = double.NaN, wepDied = double.NaN;   // Элита-несмеяна: her tears; the hero's skid; till when a foe may slide yet; see createGame in core.js for the counters
        public List<BrsMan> brsMen; public double brsFeet = double.NaN, brsFk = double.NaN, brsFx = double.NaN, brsFy = double.NaN, brsN = double.NaN, brsGo = double.NaN, brsMade = double.NaN, brsWiped = double.NaN, brsAlive = double.NaN, brsFlat = double.NaN, brsRubs = double.NaN, brsOut = double.NaN, brsKills = double.NaN;   // Элита-рисовальщица: the pictures; footprints to leave yet, their colour, where the last one is; how many came, times she painted, men painted, smeared, got up, times she was flat, blows of the rubbing, rubbed out for good, men felled
        public double skpN = double.NaN, skpTurns = double.NaN, skpBeats = double.NaN, skpHurt = double.NaN, skpJumps = double.NaN, skpKnots = double.NaN, skpHits = double.NaN, skpWhip = double.NaN, skpBest = double.NaN, skpBossed = double.NaN, skpKills = double.NaN;   // Элита со скакалкой: how many came, ropes turned, beats, of them on the hero, times he ran under, tangles, foes the ends struck, foes the beats struck, most in one tangle, guardians among them, felled
        public double stlN = double.NaN, stlUps = double.NaN, stlSteps = double.NaN, stlStomps = double.NaN, stlKicks = double.NaN, stlFalls = double.NaN, stlHits = double.NaN, stlBest = double.NaN, stlBossed = double.NaN, stlKills = double.NaN;   // Элита на ходулях: how many came, times she climbed on, steps, of them on the hero, stilts knocked out, falls, foes under her, most at once, guardians among them, felled
        public System.Collections.Generic.List<ThbGame> thbs; public double thbN = double.NaN, thbGames = double.NaN, thbWins = double.NaN, thbMiss = double.NaN, thbLate = double.NaN, thbHops = double.NaN, thbHits = double.NaN, thbBest = double.NaN, thbKills = double.NaN;   // Элита-напёрсточница: her games on the table; how many came, games played, picked right, wrong, not at all; her thimbles' landings, foes struck, most in a game, felled
        public double mntN = double.NaN, mntLays = double.NaN, mntHits = double.NaN, mntPulls = double.NaN, mntFell = double.NaN, mntBest = double.NaN, mntTrips = double.NaN, mntKills = double.NaN, mntSaved = double.NaN, mntT = double.NaN, mntL = double.NaN;   // Элита в мантии: how many came, times thrown out, wounds from it, pulled from under them, foes felled so (the most at once), slipped on his train, killed by it, harm softened; s it is his yet, how far apart its points are
        public List<MantlePoint> mntP;   // …the points, from his shoulders on
        public double blnN = double.NaN, blnFull = double.NaN, blnKicks = double.NaN, blnHits = double.NaN, blnBangs = double.NaN, blnBossed = double.NaN, blnKills = double.NaN, blnZips = double.NaN, blnBites = double.NaN;   // Надутая элита: how many came, times taut, kicked, foes struck, bursts, guardians struck, felled so, darts, wounds from them
        public System.Collections.Generic.List<LapBall> laps; public double lapN = double.NaN, lapServes = double.NaN, lapBacks = double.NaN, lapOuts = double.NaN, lapLate = double.NaN, lapWounds = double.NaN, lapHits = double.NaN, lapKills = double.NaN;   // Элита с лаптой: balls in play; such elites, balls she batted, he batted back, she missed, he let fall, that wounded him; foes the balls struck, felled
        public System.Collections.Generic.List<Doors> doors; public double dorN = double.NaN, dorOpens = double.NaN, dorIn = double.NaN, dorSlams = double.NaN, dorFalls = double.NaN, dorHits = double.NaN, dorKills = double.NaN;   // Элита-привратница (C322): her pairs of doors; such elites, pairs opened, foes gone through, slammed by the hero, by her fall, struck by a slam, felled by it
        public System.Collections.Generic.List<Husk> husks; public System.Collections.Generic.List<HuskBurst> huskQ;   // Элита-матрёшка (C313): her empty shells lying about, and those about to burst
        public double matN = double.NaN, matOpens = double.NaN, matFelled = double.NaN, matIn = double.NaN, matFoot = double.NaN, matBroke = double.NaN, matBursts = double.NaN, matHits = double.NaN, matKills = double.NaN;   // …elites, shells opened, felled for good, foes who climbed in, shells trodden on, broken off a foe, bursts, foes struck and felled by splinters
        public double toyBreaks = double.NaN, toyRuns = double.NaN, toyHits = double.NaN, toyKills = double.NaN;   // Заводная элита: springs broken, runs of the whirl, foes it struck and felled
        public double swapAt = double.NaN, swaps = double.NaN, swapSnaps = double.NaN, swapCrowd = double.NaN, swapHurts = double.NaN;
        public Shackle shackle;
        public double shackles = double.NaN;
        public double shackMiss = double.NaN;
        public double shackSnaps = double.NaN;
        public double shackOpen = double.NaN;
        public double shackFall = double.NaN;
        public double shackDrag = double.NaN;
        public double shackTaut = double.NaN;
        public double shackHeld = double.NaN;
        public List<Foe> charms;
        public double charmsUp = double.NaN;
        public double charmsTouched = double.NaN;
        public double charmsChipped = double.NaN;
        public double charmsFaded = double.NaN;
        public double charmGlances = double.NaN;
        public double charmCut = double.NaN;
        public double thunderT = double.NaN;
        public Thunder thunder;
        public double thunderN = double.NaN;
        public double thunders = double.NaN;
        public double thunderHits = double.NaN;
        public double thunderBurns = double.NaN;
        public double thunderDry = double.NaN;
        public double thunderKills = double.NaN;
        public double thunderBest = double.NaN;
        public double thunderBolts = double.NaN;
        public double thunderCells = double.NaN;
        public double rainT = double.NaN;
        public bool raining;
        public double rainEnd = double.NaN;
        public double rainAcc = double.NaN;
        public bool rainHit;
        public double rains = double.NaN;
        public double rainsDry = double.NaN;
        public double kills = double.NaN;
        public double pendingLevels = double.NaN;
        public double pendingChests = double.NaN;
        public List<string> chestQ;
        public double bossKills = double.NaN;
        public double evolutions = double.NaN;
        public double firstHurt = double.NaN;
        public HurtFrom hurtFrom;
        public double dashCd = double.NaN;
        public double dashSpare = double.NaN;
        public double spareCd = double.NaN;
        public double spareMax = double.NaN;
        public double spareUsed = double.NaN;
        public JsMap<double> hurtBy;
        public string lastHurt;
        public double dodges = double.NaN;
        public double blown = double.NaN;
        public double wellsOpened = double.NaN;
        public double abyssGems = double.NaN;
        public double wellHealed = double.NaN;
        public double rallied = double.NaN;
        public double revenges = double.NaN;
        public double revengeDmg = double.NaN;
        public double shellTurned = double.NaN;
        public double bumps = double.NaN;
        public double bumpDmg = double.NaN;
        public double bowlBest = double.NaN;
        public double beeStings = double.NaN;
        public double beeHops = double.NaN;
        public double sageDoubles = double.NaN;
        public double sageXp = double.NaN;
        public double sageFxAt = double.NaN;
        public double flintLit = double.NaN;
        public double flintFxAt = double.NaN;
        public double tempers = double.NaN;
        public double temperBest = double.NaN;
        public double temperFxAt = double.NaN;
        public double foxT = double.NaN;
        public double foxAt = double.NaN;
        public double foxSide = double.NaN;
        public double foxDodges = double.NaN;
        public double leafPool = double.NaN, leafCalm = double.NaN, leafIn = double.NaN, leafMended = double.NaN, leafMends = double.NaN;   // Подорожник: the wound waiting to mend, s unhurt, put to mend, mended, mendings
        public bool leafOn;
        public List<BurrOn> burrs;                         // Репейная элита (C264): the burrs stuck on the hero, the next spot on him,
        public double burrSpot = double.NaN, burrThrown = double.NaN, burrStuck = double.NaN, burrPeak = double.NaN, burrExtra = double.NaN, burrShed = double.NaN;   // thrown, stuck, most at once, wounds heavier by, shed by its fall
        public StumpGame pnk; public double pnkT = double.NaN, pnkId = double.NaN, pnkN = double.NaN, pnkRounds = double.NaN, pnkWon = double.NaN, pnkLost = double.NaN, pnkLeft = double.NaN, pnkOff = double.NaN, pnkEarly = double.NaN, pnkRow = double.NaN, pnkBest = double.NaN, pnkHit = double.NaN, pnkKills = double.NaN, pnkMend = double.NaN, pnkLate = double.NaN, pnkCrown = double.NaN, pnkKx = double.NaN, pnkKy = double.NaN, pnkKt = double.NaN;   // «Займи пенёк» (C413): the game, when the next may begin, its number; games, rounds won, games won, lost, run away from, broken off, kicks, won in a row, the most; struck, felled, health, s it took him to sit down in all; the crown, the shove
        public WarmSearch wrm; public double wrmT = double.NaN, wrmId = double.NaN, wrmFound = double.NaN, wrmLost = double.NaN, wrmRow = double.NaN, wrmBest = double.NaN, wrmK = double.NaN, wrmSinged = double.NaN, wrmHops = double.NaN, wrmHit = double.NaN, wrmKills = double.NaN, wrmGems = double.NaN, wrmMend = double.NaN, wrmHot = double.NaN, wrmIce = double.NaN, wrmSum = double.NaN;   // «Холодно — горячо» (C404): the search, when the next may begin, its number; found, too late, in a row, the longest row; s till the ground singes again; singed, foes that trod on a stone, struck as one burst out, felled by it all, crystals washed to him, health back; till when he is warm, numb; s spent on those found
        public KntBout knt; public double kntT = double.NaN, kntId = double.NaN, kntN = double.NaN, kntWon = double.NaN, kntLost = double.NaN, kntFew = double.NaN, kntHeaves = double.NaN, kntSat = double.NaN, kntDown = double.NaN, kntWave = double.NaN, kntKills = double.NaN, kntMud = double.NaN, kntGems = double.NaN;   // «Кто кого перетянет» (C395): the bout, when the next may begin, its number; bouts, won, lost, broken off, heaves, times they sat down, foes in the puddle, those the wave threw, felled by it all; till when he is muddy; crystals washed to him
        public CufRound cuf; public double cufT = double.NaN, cufK = double.NaN, cufId = double.NaN, cufN = double.NaN, cufWon = double.NaN, cufLost = double.NaN, cufBroke = double.NaN, cufBit = double.NaN, cufHits = double.NaN, cufBest = double.NaN, cufKills = double.NaN;   // «Цу-е-фа» (C386): the round, when the next may begin, his last sign, its number; rounds, won, lost, foes broken, bites of those that beat him, foes flicked, most at once, felled by it all
        public Hedge hdg; public double hdgT = double.NaN, hdgId = double.NaN, hdgN = double.NaN, hdgOut = double.NaN, hdgShut = double.NaN, hdgIn = double.NaN, hdgBest = double.NaN, hdgTorn = double.NaN, hdgKills = double.NaN, hdgTime = double.NaN;   // «Живая изгородь» (C377): the maze, when the next one may grow, its number; mazes so far, how often he got out, how often it closed on him, foes caught inside, most at once, hedges torn, felled by the thorns, s spent in them
        public Vault vlt; public double vltT = double.NaN, vltId = double.NaN, vltN = double.NaN, vltFoes = double.NaN, vltLeaps = double.NaN, vltOuch = double.NaN, vltMiss = double.NaN, vltTire = double.NaN, vltFew = double.NaN, vltDown = double.NaN, vltBest = double.NaN, vltKills = double.NaN;   // «Чехарда» (C368): the row, when the next one may form, its number; rows so far, foes in them, leaps, rows that struck him, that fell in a heap, that ran out of breath, that were cut down first; foes in the heaps, most in one, felled by the fall
        public Spud spud; public List<SpudBit> spudBits;   // «Горячая картошка» (C359): the potato, its pieces; when the next one comes; how many came, given away, thrown at him, caught, missed, tossed among the foes, burst in his hands, burst beside him, foes struck, felled, most at once, pieces eaten, s in his hands
        public double spudT = double.NaN, spdN = double.NaN, spdGiven = double.NaN, spdLobs = double.NaN, spdBack = double.NaN, spdMiss = double.NaN, spdHops = double.NaN, spdOuch = double.NaN, spdNear = double.NaN, spdFoes = double.NaN, spdKills = double.NaN, spdBest = double.NaN, spdEaten = double.NaN, spdHeld = double.NaN;
        public List<ChasmMark> chmP; public ChasmFall chmIn;   // «Пропасть за спиной» (C350): the marks of his feet (cracks, then pits), his own fall; untouchable by it till, when to look for crystals, the last patter and thud; pits opened, falls, foes in, dead of it, crystals down and up again, leaps over it, the dash of the last one, marks made
        public double chmSafe = double.NaN, chmSift = double.NaN, chmSnd = double.NaN, chmDunkAt = double.NaN, chmN = double.NaN, chmFalls = double.NaN, chmFoes = double.NaN, chmKills = double.NaN, chmGems = double.NaN, chmBack = double.NaN, chmLeaps = double.NaN, chmLeapt = double.NaN, chmMk = double.NaN;
        public Grief grief;   // «Горе верёвочкой» (C341): it and its rope; whirls, times it climbed on his neck, was whirled off it, s it sat there, sum of how near it was let, foes struck, felled, most in a whirl
        public double griefN = double.NaN, griefUps = double.NaN, griefOff = double.NaN, griefTime = double.NaN, griefK = double.NaN, griefHits = double.NaN, griefKills = double.NaN, griefBest = double.NaN;
        public Apart apart;   // «Душа нараспашку» (C332): the soul out of him; when it flies out next, the sparks it lacks; times out, home whole and not, sparks taken, bites it got, s apart, health the cold took, foes its homecoming struck, felled
        public double apartT = double.NaN, apartLack = double.NaN, apartN = double.NaN, apartFull = double.NaN, apartHalf = double.NaN, apartSparks = double.NaN, apartBites = double.NaN, apartTime = double.NaN, apartCold = double.NaN, apartHits = double.NaN, apartKills = double.NaN;
        public OddRoll odd;   // «Чёт и нечет» (C323): the roll of the dice now on; when the next is, when the suns and the moons last burned; rolls, doubles, fires, his burns, foes burnt, felled, the most in one fire
        public double oddT = double.NaN, oddSun = double.NaN, oddMoon = double.NaN, oddN = double.NaN, oddPairs = double.NaN, oddFires = double.NaN, oddHits = double.NaN, oddFoes = double.NaN, oddKills = double.NaN, oddBest = double.NaN;
        public Giant giant;   // «Спящий великан» (C314): how he lies now, when he stirs next, how the ground leans; times he stirred, foes set rolling, the hero run over, the most in one heap, foes felled as they rolled or lay
        public double giantT = double.NaN, leanX = double.NaN, leanY = double.NaN, giantN = double.NaN, giantRolled = double.NaN, giantBumps = double.NaN, giantBest = double.NaN, giantDown = double.NaN, giantSnd = double.NaN;
        public Belt belt;   // «Дырявый пояс» (C305): the weapon that fell, when the next one does, which fell last; falls, snatched up, foes struck and felled so, flown home, seconds without, the most gapers
        public double beltT = double.NaN, belts = double.NaN, beltGrabs = double.NaN, beltHits = double.NaN, beltKills = double.NaN, beltHome = double.NaN, beltOff = double.NaN, beltMost = double.NaN; public string beltLast;
        public Stare stare;   // «Око сумрака» (C296): the eye, when the next one opens; eyes so far, how many saw him, blows, how many turned on the foes, foes struck and felled so
        public double stareT = double.NaN, stares = double.NaN, stareSeen = double.NaN, stareHits = double.NaN, stareTurns = double.NaN, stareFoes = double.NaN, stareKills = double.NaN;
        public double shyRuns = double.NaN, shyTired = double.NaN, shyCaught = double.NaN, shySndAt = double.NaN;   // «Пугливые кристаллы» (C287): times a crystal took to its heels, ran out of breath, was caught after it; the last patter
        public double scar = double.NaN, scarSum = double.NaN, scarPeak = double.NaN, scarHeals = double.NaN;   // «Шрамы» (C273): what the scars take off the greatest health now, in all, at most, levels that healed them
        public double pouchSlow = double.NaN, pouchDrops = double.NaN;   // Тяжёлая сума (C265): pace lost (in seconds of running), pouches emptied;
        public bool pouchWarned;                                          // and whether this pouch has warned yet
        public double harvUps = double.NaN, harvThrows = double.NaN, harvHits = double.NaN, harvCuts = double.NaN, harvKills = double.NaN, harvDrops = double.NaN;   // Жница (C267): sickles raised, thrown, cuts on the hero, foes cut, felled, dropped
        public double yearT = double.NaN, yearSeason = double.NaN, yearTurns = double.NaN, yearSpring = double.NaN;   // Колесо года (C266): time since taken, the season
                                                                          // (0 spring … 3 winter, −1 without the omen), seasons turned, health spring could mend
        public double soulsCaught = double.NaN;
        public double soulVolleys = double.NaN;
        public double soulFlames = double.NaN;
        public double soulFxAt = double.NaN;
        public double soulFxN = double.NaN;
        public double threadPegs = double.NaN;
        public double threadTwangs = double.NaN;
        public double threadHits = double.NaN;
        public bool psnOn;
        public double sporePuffs = double.NaN;
        public double sporeLayers = double.NaN;
        public double sporeFull = double.NaN;
        public double poisonDmg = double.NaN;
        public double poisonKills = double.NaN;
        public double streak = double.NaN;
        public double streakAt = double.NaN;
        public double streakMark = double.NaN;
        public double streakBest = double.NaN;
        public double streakMarks = double.NaN;
        public double streaks = double.NaN;
        public double blocked = double.NaN;
        public List<Jolt> jolts;
        public double joltN = double.NaN;
        public double joltDmg = double.NaN;
        public double joltKills = double.NaN;
        public double joltLost = double.NaN;
        public double joltBest = double.NaN;
        public double joltHop = double.NaN;
        public bool pureHit;
        public bool bubSelf;                               // a bubble squeezing its own foe (any other blow bursts it)
        public double gathered = double.NaN;
        public double stillT = double.NaN;
        public bool lullOn;
        public bool beastOn;
        public double beastAt = double.NaN;
        public double beastT = double.NaN;
        public double shadeBlinks = double.NaN;
        public double cones = double.NaN;
        public double coneHops = double.NaN;
        public double coneHits = double.NaN;
        public double coneHopHits = double.NaN;
        public double lastCone = double.NaN;
        public double boulders = double.NaN;
        public double boulderHits = double.NaN;
        public double lastMuck = double.NaN;
        public double mucks = double.NaN;
        public double muckHits = double.NaN;
        public double lastDam = double.NaN;
        public double damId = double.NaN;
        public double dams = double.NaN;
        public double damLogs = double.NaN;
        public double damBumpT = double.NaN;
        public double damFoeT = double.NaN;
        public double lastRing = double.NaN;
        public double rings = double.NaN;
        public double ringHits = double.NaN;
        public double ringGaps = double.NaN;
        public double lastBlow = double.NaN;
        public double blows = double.NaN;
        public double blowHits = double.NaN;
        public double blownBy = double.NaN;
        public double blownAt = double.NaN;
        public double lastWhirl = double.NaN;
        public double whirls = double.NaN;
        public double whirlHits = double.NaN;
        public double whirlFoes = double.NaN;
        public double flailHits = double.NaN;
        public double vineLatches = double.NaN;
        public double vineSips = double.NaN;
        public double vineHealed = double.NaN;
        public double discThrows = double.NaN;
        public double discGlances = double.NaN;
        public double discPearls = double.NaN;
        public List<double[]> trail;
        public Heel heel;
        public double heelFrom = double.NaN;
        public double heelHits = double.NaN;
        public bool heelWarn;
        public double fatePick = double.NaN;   // null in JS: NaN
        public double fated = double.NaN;
        public double full = double.NaN;
        public double starveT = double.NaN;
        public double starved = double.NaN;
        public double starveDmg = double.NaN;
        public double fed = double.NaN;
        public double melted = double.NaN;
        public List<double[]> trace;
        public double traceLow = double.NaN;
        public double traceEvery = double.NaN;
        public double traceT = double.NaN;
        public List<Mark> marks;
        public double brinks = double.NaN;
        public bool brink;
        public JsMap<double> dmgBy;
        public string dmgSrc;
        public JsMap<double> killsBy;
        public JsMap<double> killsW;
        public JsMap<double> killsWBanked;
        public double spawnAcc = double.NaN;
        public double nextBoss = double.NaN;
        public double nextElite = double.NaN;
        public double nextSwarm = double.NaN;
        public bool dusk;
        public bool finale;
        public bool won;
        public bool endless;
        public double endlessFrom = double.NaN;
        public double nextLord = double.NaN;
        public double lordsDown = double.NaN;
        public double nightMin = double.NaN;
        public Foe boss;
        public bool over;
        public bool ended;   // set by the front end: the player ended the run from the pause (Завершить забег), not a fall
        public List<string> events;
        public double nextId = double.NaN;
        public double buildVersion = double.NaN;
        public Dictionary<double, List<Foe>> grid;
        public double kitLeft = double.NaN;
        public bool kitTurn;
        public double rushHoldTo = double.NaN;   // Разбег: set by the front end after a panel, a card or the pause is no stop
        public double kitsOpened = double.NaN;
        public double latchN = double.NaN;
        public double latchSlow = double.NaN;
        public bool softHit;
        public string streakCut;
        public double mimicsDown = double.NaN;
        public double chestGold = double.NaN;
        public double drunk = double.NaN;
        public double lastHeave = double.NaN;
        public double chains = double.NaN;
        public double crawlSplit = double.NaN;
        public double chainsClean = double.NaN;
        public double gulped = double.NaN;
        public double gemsBack = double.NaN;
        public double faces = double.NaN;
        public double songsMissed = double.NaN;
        public double songHits = double.NaN;
        public double diveHits = double.NaN;
        public double songsCut = double.NaN;
        public double songsNipped = double.NaN;
        public double lastHook = double.NaN;
        public double lastRoot = double.NaN;
        public double horns = double.NaN;
        public double skidAt = double.NaN;
    }

    // s.view
    public sealed partial class View
    {
        public double w = double.NaN;
        public double h = double.NaN;
    }

    // s.hero
    public sealed partial class Hero : Body
    {
        public double hp = double.NaN;
        public double maxHp = double.NaN;
        public double tumT = double.NaN, tumA = double.NaN;   // «Спящий великан»: s he rolls yet, knocked off his feet; how far he has turned over
        public double facing = double.NaN;
        public double dirX = double.NaN;
        public double dirY = double.NaN;
        public bool moving;
        public double iframes = double.NaN;
        public double hurt = double.NaN;
        public double chill = double.NaN;
        public double chillT = double.NaN;
        public double dashT = double.NaN;
        public double dashX = double.NaN;
        public double dashY = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double slip = double.NaN;
        public bool wade;
        public double snareT = double.NaN;
        public double pullT = double.NaN;
        public double pullBy = double.NaN;
        public HeroFly fly;
        public List<double> cut;            // Перо буревестника: who this dash has cut already
    }

    // s.weapons[]
    public sealed partial class Weapon
    {
        public string id;
        public double level = double.NaN;
        public double cd = double.NaN;
        public double tick = double.NaN;
        public WNums st;
        public double eagerT = double.NaN;                 // «Дырявый пояс»: rested on the ground, it works faster for so long yet
        public double selfT = double.NaN;                  // Княжна: how long her empty crown has waited
        public double left = double.NaN, pinAt = double.NaN, pinN = double.NaN;   // Восковая кукла: pins left in the volley, when the last went in, pins in all
        public List<WeaponBlade> blades;
        public double radius = double.NaN;
        public List<WeaponRaven> ravens;
        public List<WeaponWell> wells;
        public double swingT = double.NaN;
        public double ext = double.NaN;
        public double swing = double.NaN;                  // orbit blades: s into their swing out (null between swings)
        [JsName("swing")] public HammerSwing hswing;       // the war hammer: the blow being raised
        public List<WeaponPet> pets;
        public double flareT = double.NaN;
        public WeaponGust gust;
        public PaperState pap;   // Чистый лист: the sheet, the figures, the doves, the boats
        public PanState pan; public double panR = double.NaN;   // Сковорода: what goes on, how many caught in a row
        public System.Collections.Generic.List<OxoBoard> oxo; public double oxoR = double.NaN;   // Крестики-нолики: the boards, how many games won running
        public System.Collections.Generic.List<RshSieve> rsh; public RshSwing rshG; public double rshT = double.NaN;   // Решето: the sieves at work, his swings, how long it has waited for a knot
        public System.Collections.Generic.List<SklPin> skl;   // Скалка: the pins on the ground
        public Uhv uhv;      // Ухват: the fork
        public Bow bow; public List<BowArrow> arrows;      // Тугой лук: the string, the arrows about now
        public List<GrdFig> figs; public List<GrdBat> bats; public double figN = double.NaN;   // Городки: the figures about now, the bats, how many figures so far
        public List<DomRow> doms; public List<DomTip> tips;   // Каменное домино: the rows about now, those about to be knocked over
        public List<KubarTop> tops;                        // Кубарь: those about now
        public List<Snake> snakes;                         // Золотой полоз: those out now
        public double fat = double.NaN, ate = double.NaN;  // …the meals it carries, those of this ring
        public LuchFlare luch;                             // Лучина: it burns, and those are the shadows
        public List<LuchShade> shades;                     // …and Театр теней's, loose
        public JigTune tune;                               // Гусли-самогуды: the tune being played
        public List<JigSmoke> smokes;                      // …and the smoke of Дым коромыслом
        public List<Needle> needles;                       // Портновская игла
        public double sew0 = double.NaN;                   // …and the number of the first needle of the last throw
        public List<WeaponHare> hares;                     // Солнечный зайчик
        public List<WeaponHare> echoes;                    // Зеркальщица: the reflections in the air
        public List<HareSun> suns;                         // Солнцеворот: the ground still burning where they landed
        public WeaponSweep sweep;                          // Помело: the sweep under way
        public double dir = double.NaN;                    // …and the way round the last one went
        public Dictionary<double, double> hit;
        public double ang = double.NaN;
        public double far = double.NaN;
        public List<WeaponKite> kites;
        public double hitClean = double.NaN;
        public double hx = double.NaN;
        public double hy = double.NaN;
        public List<WeaponMote> motes;
        public List<WeaponBall> balls;
        public double turn = double.NaN;
        public double px = double.NaN;
        public double py = double.NaN;
        public double L = double.NaN;
        public bool fork;
        public List<WeaponBeam> beams;
        public double lx = double.NaN;
        public double ly = double.NaN;
        public bool flip;
        public double souls = double.NaN;
        public double fired = double.NaN;
        public List<WeaponPeg> pegs;
        public Dictionary<string, double> tw;
        public double n = double.NaN;
        public List<WeaponVine> vines;
        public double cup = double.NaN;
        public double healed = double.NaN;
        public bool wasHurt;
        public double rage = double.NaN;
        public List<CrownQ> q;                             // Гранёный венец: the shards waiting their turn in the crown
    }

    // s.weapons[].q[] (Гранёный венец): which way a waiting shard will fly, and the crystal's colour (0 blue, 1 green, 2 red)
    public sealed partial class CrownQ
    {
        public double a = double.NaN;
        public double tier = double.NaN;
    }

    // s.weapons[].ravens[]
    public sealed partial class WeaponRaven
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double z = double.NaN;
        public string mode;
        public double cd = double.NaN;
        public double tgt = double.NaN;
        public double face = double.NaN;
        public double ux = double.NaN;
        public double uy = double.NaN;
    }

    // s.weapons[].blades[]
    public sealed partial class WeaponBlade
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double a = double.NaN;
        public double r = double.NaN;
    }

    // s.cache
    public sealed partial class Cache
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double at = double.NaN;
    }

    // s.chalk
    public sealed partial class Chalk
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double age = double.NaN;
        public double n = double.NaN;
        public double fxAt = double.NaN;
        public double thrown = double.NaN;
    }

    // s.mirage
    public sealed partial class Mirage : LureSpot
    {
        public double t = double.NaN;
        public bool flip;
        public double most = double.NaN;
    }

    // s.sneeze: Чих к правде: 'rest' | 'itch' (the feather is on his nose) | 'blow' (thrown back by it), how long in it, when the next feather comes, which sneeze, the way he sneezed, foes who have
    // sneezed after it, who caught it, those of them who have yet to sneeze; q: those felled with the itch in their nose: where, how big, which way it was blown, how many times passed on, 1 an elite 2 a guardian
    public sealed partial class Sneeze { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, ux = double.NaN, uy = double.NaN, n = double.NaN, got = double.NaN, live = double.NaN; public System.Collections.Generic.List<SneezeLate> q; }
    public sealed partial class SneezeLate { public double x = double.NaN, y = double.NaN, r = double.NaN, a = double.NaN, g = double.NaN, k = double.NaN; }
    // s.rub: Рубаха наизнанку: 'rest' | 'turn' | 'on'; how long in it, when the next may come, which time, the cuffs he has had, the health they gave, when the last one of those who stay as they are came, when the last one of any,
    // when he shook it out, how wide, when the last sound was
    public sealed partial class Shirt { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, n = double.NaN, h = double.NaN, sl = double.NaN, pt = double.NaN, wt = double.NaN, w = double.NaN, snd = double.NaN; }
    // s.daisy: Любит, не любит: 'rest' | 'grow' | 'pick' | 'last' | 'hug'; he chose the word himself; how long in it, when the next may open, which daisy, petals it had, those off, the way since the last one, how long he has been standing, where he was,
    // the last word that came true (0 loves … 5 to the devil), when, how strongly, whom it touched, which spit; the drops in the air; those the paw is after
    public sealed partial class Daisy { public string st; public bool own; public double t = double.NaN, at = double.NaN, id = double.NaN, N = double.NaN, n = double.NaN, go = double.NaN, still = double.NaN, x = double.NaN, y = double.NaN, w = double.NaN, wt = double.NaN, q = double.NaN, got = double.NaN, sid = double.NaN; public List<DsyDrop> S; public List<DsyCatch> Q; }
    public sealed partial class DsyDrop { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, go = double.NaN; }
    public sealed partial class DsyCatch { public double id = double.NaN, t = double.NaN; }
    // s.slumber: Летал во сне: 'rest' | 'yawn' | 'dream' | 'rise' (he is up, and so is his dream) | 'walk', how long in it, when he may drop off next, which dream, where he flies (over the ground), which way, how
    // fast, what the stick and the dash ask of him, on how many foes the way lies now, till the next count, the bed, how far along the way the giant has come, where it is, which way it looks, its steps, those struck; the way
    public sealed partial class Slumber { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, v = double.NaN, ix = double.NaN, iy = double.NaN, on = double.NaN, ct = double.NaN, bx = double.NaN, by = double.NaN, gi = double.NaN, gx = double.NaN, gy = double.NaN, dir = double.NaN, feet = double.NaN, n = double.NaN; public bool dash; public List<double> px, py; }
    // s.eagle: Орёл или решка: 'rest' | 'drop' (it falls from the sky) | 'spin' | heads 'bird' | tails 'fall' | 'cage' | 'shut', how long in it, when the next may come, which coin, where it lies, the side it lands
    // with (0 heads, 1 tails), the side of the last one picked up and how many times running, it counts double, how much it counts, those struck or caught. The eagle: stoops to go, how far into this one, where it
    // began, after whom, where to, it has struck; where it is, which way it looks, its way. The cage: where, how wide, the hero is in it
    public sealed partial class Eagle { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, x = double.NaN, y = double.NaN, s0 = double.NaN, last = double.NaN, row = double.NaN, f = double.NaN, n = double.NaN, left = double.NaN, u = double.NaN, px = double.NaN, py = double.NaN, to = double.NaN, tx = double.NaN, ty = double.NaN, bx = double.NaN, by = double.NaN, bz = double.NaN, ba = double.NaN, ux = double.NaN, uy = double.NaN, cx = double.NaN, cy = double.NaN, r = double.NaN; public bool big, hit, in_; }
    // s.guest: Упала вилка: 'rest' | 'hang' (its shadow runs before him) | 'fall' | 'lie' | 'lift' (the hand picks it up) | 'come' (the guest is at the door) | 'sweep', how long in it, when the next one may come,
    // how many have hung so far, which of GST_ITEMS, how many have fallen, the ground under it, the way it lies, how long he has stood, whom it struck; the hand: which way, along which line, where its edge is, from
    // where, to where, how many it has pushed; the cake he left: from where it flies, where it lies, how long
    public sealed partial class Guest { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, i = double.NaN, n = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, still = double.NaN, hits = double.NaN, dir = double.NaN, by = double.NaN, hx = double.NaN, x0 = double.NaN, x1 = double.NaN, swept = double.NaN; public GuestCake cake; }
    public sealed partial class GuestCake { public double x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; }
    // s.rooster: Третьи петухи: 'rest' | 'crow' | 'flood' (the light runs over the field) | 'noon' | 'out', how long in it, when the next one may come, its number, the way the light goes,
    // how many crows so far, how far along that way the light reaches, to where it is running, where the line was at the third crow, how far the sun is up, how many foes stand at the line, how many the flood has struck, is the hero in the light
    public sealed partial class Rooster { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, ux = double.NaN, uy = double.NaN, n = double.NaN, p = double.NaN, to = double.NaN, p0 = double.NaN, up = double.NaN, held = double.NaN, hits = double.NaN; public bool on; }
    // s.crane: Журавлиный клин: 'rest' | 'fly' (over the field) | 'wheel' | 'form' (a wedge again) | 'road', how long in it, when the next one comes, its number, where the leader's
    // shadow is, its way, how far it has flown, where the ring stands, which way round, blows struck; the birds: where the shadow is, how high, which way it looks, where it was as this began
    public sealed partial class Crane { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, run = double.NaN, a = double.NaN, dir = double.NaN, n = double.NaN; public System.Collections.Generic.List<CraneBird> birds; }
    public sealed partial class CraneBird { public double x = double.NaN, y = double.NaN, z = double.NaN, a = double.NaN, fx = double.NaN, fy = double.NaN, fz = double.NaN; }
    // s.depart: Присядем на дорожку: 'rest' | 'ready' (his bundle is on his shoulder) | 'sit' | 'go', how long in it, when he may sit down again, which time it is, where he sat, how many
    // sat down with him, how far from there he has been, the milestones of this road, the way he has come; the milestones: where, which way the road ran there, which, since when, 0 stands | 1 falls over | 2 sinks
    public sealed partial class Depart { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, x = double.NaN, y = double.NaN, sat = double.NaN, best = double.NaN, n = double.NaN; public System.Collections.Generic.List<double> wx, wy; public System.Collections.Generic.List<DepPost> posts; }
    public sealed partial class DepPost { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, n = double.NaN, t = double.NaN, st = double.NaN; }
    // s.china: Посуда к счастью: when the next set may come, its number, the stacks of the one that is about (0: none), how many more than at first, smashed in a row, when the last of
    // them was, till when the ring goes on, how many slipped off by themselves, the smashes to come (the foe, or 0 if it has slipped, where, its size, the stack, 1 run into | 2 by the ring | 3 slipped, when)
    public sealed partial class China { public double at = double.NaN, id = double.NaN, n = double.NaN, more = double.NaN, row = double.NaN, last = double.NaN, ring = double.NaN, slip = double.NaN; public System.Collections.Generic.List<ChinaDue> q; }
    public sealed partial class ChinaDue { public double id = double.NaN, x = double.NaN, y = double.NaN, r = double.NaN, v = double.NaN, how = double.NaN, at = double.NaN; }
    // s.iris: Радуга: 'rest' | 'rise' | 'drink' | 'fade', how long in it, when the next may stand, its number, the foot that drinks, the one that pours, how many it has drunk,
    // how many of them are down, s to the next, which side of it the hero is on, has he run under
    public sealed partial class Iris { public string st; public double t = double.NaN, at = double.NaN, id = double.NaN, ax = double.NaN, ay = double.NaN, bx = double.NaN, by = double.NaN, n = double.NaN, @out = double.NaN, gulp = double.NaN, side = double.NaN; public bool passed; }

    // s.league: Сапоги-скороходы: 'worn' | 'solo' (they run on by themselves), s of wear left, strides in a row that struck a foe, the longest row, s till the next stride,
    // which boot leads (1 | -1), are the last seconds called; by themselves: where they are, in the air or not, s left of this phase, steps to go, the step's two ends
    public sealed partial class League { public string st; public double left = double.NaN, row = double.NaN, best = double.NaN, rest = double.NaN, foot = double.NaN; public bool told; public double x = double.NaN, y = double.NaN; public bool up; public double q = double.NaN, k = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN; }
    // s.turnip: Репка: its number, 'grow' | 'row' | 'heave' (he has taken hold) | 'air' | 'lie' (split where it fell), how long in it, where it sits, the way the row stands, the ids of those who hold
    // on, from the leaves to the end, how many there were when it came out, with his help or not, how many have toppled, where it comes down, the pulls so far, does another seed wait
    public sealed partial class KasPot : LureSpot { public double id = double.NaN; public string st; public double t = double.NaN, q = double.NaN, R = double.NaN, blub = double.NaN, n = double.NaN, seed = double.NaN; public bool on, ate; }   // s.kas: see Sim.Kasha.cs
    public sealed partial class MuhFly   // s.muh (Мухобойка): `st` fly, go, sit, down, aim, gone; t s in it, left s of it all, x, y the fly, fx, fy where it set off from, a its turn about him, on whose head (a foe's id, 0 the hero's, -1 nobody's), bait: the hero's,
    // sx, sy where the swatter will come down, wx, wy where it hangs, big: it has grown for him, age s since it came, n blows, last how many under the last one
    {
        public string st; public bool bait, big, told; public double id = double.NaN, t = double.NaN, left = double.NaN, x = double.NaN, y = double.NaN, fx = double.NaN, fy = double.NaN, a = double.NaN, on = double.NaN, sx = double.NaN, sy = double.NaN, wx = double.NaN, wy = double.NaN, age = double.NaN, n = double.NaN, last = double.NaN;
    }
    public sealed partial class EmlRide   // s.eml (Емелина печь): `st` rise, ride, end; t s in it, a which way it heads, v its pace (0..1), heat 0..1, hot: it glows, n foes run over on this ride, w wishes come true, say the one on its way, pails s of theirs left,
    // B where the two are, x, y where it stands at the end, way how far its logs have rolled, wk, wt the last wish and when
    {
        public string st; public bool hot, told; public double id = double.NaN, t = double.NaN, a = double.NaN, v = double.NaN, heat = double.NaN, n = double.NaN, w = double.NaN, pails = double.NaN, x = double.NaN, y = double.NaN, way = double.NaN, wk = double.NaN, wt = double.NaN;
        public EmlSay say; public System.Collections.Generic.List<EmlPail> B; public EmlAxe axe; public EmlSled sled;
    }
    public sealed partial class EmlSay { public double k = double.NaN, t = double.NaN; }   // what the pike wills: 0 pails, 1 axe, 2 sledge
    public sealed partial class EmlPail { public double x = double.NaN, y = double.NaN, g = double.NaN; }   // g: at which side
    public sealed partial class EmlAxe { public bool back; public double x = double.NaN, y = double.NaN, to = double.NaN, n = double.NaN, k = double.NaN, t = double.NaN; }   // after whom it flies, how many blows are left, which flight
    public sealed partial class EmlSled { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, go = double.NaN, k = double.NaN; }
    public sealed partial class KosHunt   // s.kos (Кощеев ларец): `st` chest, hare, duck, egg, lie (the needle on the ground), bend, snap, dug (the hare got away); t s in it, x, y the thing itself, z how high (z0: where the egg began), L the foes whose death is on
    // the needle, more: caskets still to come; the hare: x0, y0 → x1, y1 its leap, u s of it, up: in the air, n leaps, ux, uy its way; the duck: cx, cy what it circles (first where the casket stands), a, dir, r; snapping: Q who falls when, n how many there were, hit how many so far
    {
        public string st; public bool up; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, z = double.NaN, z0 = double.NaN, a = double.NaN, dir = double.NaN, n = double.NaN, more = double.NaN, ux = double.NaN, uy = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, u = double.NaN, cx = double.NaN, cy = double.NaN, r = double.NaN, hit = double.NaN;
        public System.Collections.Generic.List<KosDeath> L; public System.Collections.Generic.List<KosTurn> Q;
    }
    public sealed partial class KosDeath { public double id = double.NaN, x = double.NaN, y = double.NaN; }   // whose death is on the needle, and where he was last seen
    public sealed partial class KosTurn { public double id = double.NaN, at = double.NaN; }   // who falls, and when
    public sealed partial class BtrSquad   // s.btr (Тридцать три богатыря): `st` march, end (Chernomor calls, they turn to the crowd), wave (they go home); t s in it, a the way the wall faces, ring: shields locked round him, still how long he has stood, x, y where the
    // sea splashed, out how many are yet to come out (em: since the last), no how many came, hit foes struck, lost men, cx, cy, crun, cmv the old man, his run, whether he moves, fx the way they look, L the men, aim where they will go; the wave: wx, wy, n the men left, r how far it has run
    {
        public double id = double.NaN; public string st; public double t = double.NaN, a = double.NaN; public bool ring; public double still = double.NaN, x = double.NaN, y = double.NaN, @out = double.NaN, em = double.NaN, no = double.NaN, hit = double.NaN, lost = double.NaN;
        public double cx = double.NaN, cy = double.NaN, crun = double.NaN, cmv = double.NaN, fx = double.NaN, aim = double.NaN, wx = double.NaN, wy = double.NaN, n = double.NaN, r = double.NaN;
        public System.Collections.Generic.List<BtrMan> L;
    }
    public sealed partial class BtrMan   // hp his shields, cd till the next stab, k s left of a stab, g of a blow taken, tx, ty the way he stabs, c his file, o his place in the ring, up s till he is out of the water, run how far he has run, mv (1 while he moves), fx the way he looks
    {
        public double i = double.NaN, x = double.NaN, y = double.NaN, hp = double.NaN, cd = double.NaN, k = double.NaN, g = double.NaN, tx = double.NaN, ty = double.NaN, c = double.NaN, o = double.NaN, up = double.NaN, run = double.NaN, mv = double.NaN, fx = double.NaN;
    }
    public sealed partial class DvoPair   // s.dvo (Двое из сумы): `st` up (out of the sack), play, end (they wind up), gone (back into it), t s in it, T how long they play, a the line through him, n passes so far, hit foes struck, x, y where the sack lay
    {
        public double id = double.NaN; public string st; public double t = double.NaN, T = double.NaN, a = double.NaN, n = double.NaN, hit = double.NaN, x = double.NaN, y = double.NaN;
        public System.Collections.Generic.List<DvoLad> L;
    }
    public sealed partial class DvoLad   // k s left of the swing, cd till he may strike those about him, run how far he has run, mv (1 while he runs), w the id of the foe he runs to fetch, fx which way he faces
    {
        public double x = double.NaN, y = double.NaN, k = double.NaN, cd = double.NaN, run = double.NaN, mv = double.NaN, w = double.NaN, fx = double.NaN;
    }
    public sealed partial class MilkRiver { public double id = double.NaN; public string st; public double t = double.NaN, age = double.NaN, drunk = double.NaN; public System.Collections.Generic.List<double[]> P; public double L = double.NaN, len = double.NaN, x = double.NaN, y = double.NaN, n = double.NaN, spat = double.NaN, seed = double.NaN; public bool fat; }   // s.mlks: see Sim.Milk.cs
    public sealed partial class Saucer { public string st; public double t = double.NaN, left = double.NaN, x = double.NaN, y = double.NaN, vx = double.NaN, vy = double.NaN, tx = double.NaN, ty = double.NaN, n = double.NaN, run = double.NaN, rot = double.NaN, row = double.NaN, rowAt = double.NaN, at = double.NaN, ax = double.NaN, ay = double.NaN; public bool ripe; }   // s.sau: see Sim.Saucer.cs
    public sealed partial class Turnip { public double id = double.NaN; public string st; public double t = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN; public System.Collections.Generic.List<double> row; public double n = double.NaN; public bool own; public double fell = double.NaN, lx = double.NaN, ly = double.NaN, beat = double.NaN; public bool more; }
    // s.cloth: Скатерть-самобранка: its number, 'lay' | 'feast' | 'roll' | 'tie', how long in it, the loose end that follows him and its way, how long it is, the cloth every `step`,
    // the places, how far it is rolled up, where the roll is, how many are in it, how many ate their fill, does another one wait
    public sealed partial class Cloth { public double id = double.NaN; public string st; public double t = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, L = double.NaN; public System.Collections.Generic.List<ClothPt> pts; public System.Collections.Generic.List<ClothSeat> seats; public double at = double.NaN, bx = double.NaN, by = double.NaN, ba = double.NaN, got = double.NaN, fed = double.NaN; public bool more; }
    public sealed partial class ClothPt { public double x = double.NaN, y = double.NaN, a = double.NaN; }
    // k.seats: where a foe sits, where the dish stands, how far along, which dish, what is left of it (1 full … 0 empty), whose it is (a foe's id, 0 nobody's), has the hero had it, when it was laid
    public sealed partial class ClothSeat { public double x = double.NaN, y = double.NaN, tx = double.NaN, ty = double.NaN, d = double.NaN, dish = double.NaN, left = double.NaN, e = double.NaN; public bool ate; public double t0 = double.NaN; }

    // s.fern: Цвет папоротника, the flower in his hand: its number, how long it has burned, the way he keeps, how long he has looked back, how many the ferns have caught, how far he has run
    public sealed partial class Fern { public double id = double.NaN, t = double.NaN, dx = double.NaN, dy = double.NaN, back = double.NaN, n = double.NaN, way = double.NaN, last = double.NaN, x = double.NaN, y = double.NaN; }
    // s.fernPots: the earth opening: how long, how many coins, is there a chest, are they out
    public sealed partial class FernPot { public double x = double.NaN, y = double.NaN, t = double.NaN, n = double.NaN; public bool big, done; }
    // s.fernQ: a flower about to burst where a foe fell in the ferns
    public sealed partial class FernBud { public double x = double.NaN, y = double.NaN, t = double.NaN; }

    // s.salute: Потешные огни, the rockets he still holds: how many, how long, walked since the last was set, where he was a step ago
    public sealed partial class Salute { public double left = double.NaN, t = double.NaN, way = double.NaN, x = double.NaN, y = double.NaN; }
    // s.salRows: a row of them on the ground: how far the fire has run, how many foes have stared at it, the Firebird over it
    public sealed partial class SalRow { public double id = double.NaN, at = double.NaN, seen = double.NaN; public bool lit; public System.Collections.Generic.List<SalRocket> pts; public SalBird bird; }
    // …one of its rockets: where it stands, how far along the cord, its number, s since it went up (−1: it stands), the spot it bursts over, when it was set
    public sealed partial class SalRocket { public double x = double.NaN, y = double.NaN, d = double.NaN, k = double.NaN, t = double.NaN, bx = double.NaN, by = double.NaN, at = double.NaN; }
    // …the Firebird: the burst she flies to next, her way, s till she is gone
    public sealed partial class SalBird { public double t = double.NaN, i = double.NaN, x = double.NaN, y = double.NaN, dx = double.NaN, dy = double.NaN, end = double.NaN; public bool flip; }

    // s.sword: Меч-кладенец, the sword that hews by itself
    public sealed partial class Sword
    {
        public string st;   // up → hold → fly → stuck
        public double t = double.NaN, a = double.NaN, side = double.NaN, w = double.NaN, a0 = double.NaN, da = double.NaN, dur = double.NaN, n = double.NaN, k = double.NaN, next = double.NaN;
        public double len = double.NaN, want = double.NaN, kills = double.NaN, last = double.NaN, rune = double.NaN;
        public double x = double.NaN, y = double.NaN, dx = double.NaN, dy = double.NaN, snd = double.NaN;
        public bool told;
    }

    // s.seine: Невод, the net dragged behind the hero
    public sealed partial class Seine
    {
        public string st;   // cast → drag → haul
        public double t = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN;
        public double vx = double.NaN, vy = double.NaN, r = double.NaN, n = double.NaN, most = double.NaN, got = double.NaN, pool = double.NaN;
        public double hum = double.NaN, snd = double.NaN, grab = double.NaN, r1 = double.NaN, len = double.NaN;
        public bool taut, told;
    }

    // s.trader
    public sealed partial class Trader
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double age = double.NaN;
        public double charge = double.NaN;
        public double n = double.NaN;
    }

    // s.captive
    public sealed partial class Captive
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double cut = double.NaN;
        public string state;
        public double face = double.NaN;
        public double n = double.NaN;
        public double shotT = double.NaN;
        public double aim = double.NaN;
        public bool moving;
        public double lx = double.NaN;   // the way he leaves by
        public double ly = double.NaN;
    }

    // s.star
    public sealed partial class Star
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double at = double.NaN;
        public double n = double.NaN;
    }

    // s.altar
    public sealed partial class Altar
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double age = double.NaN;
        public double charge = double.NaN;
        public double n = double.NaN;
    }

    // s.cave
    public sealed partial class Cave
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double r = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double seed = double.NaN;
    }

    // s.enemies[]
    public sealed partial class Foe : Body
    {
        public bool gone;   // a whirl stone whose elite is gone
        public double swatT = double.NaN;   // a thief swatted off a pile
        public double ramT = double.NaN;    // when the sand yacht may ram it again
        public double id = double.NaN;
        public bool prop;
        public bool vein;
        public double n = double.NaN;
        public double t = double.NaN;
        public double left = double.NaN;
        public double chips = double.NaN;
        public double restAt = double.NaN;
        public double digT = double.NaN;
        public bool digging;
        public string end;
        public double endT = double.NaN;
        public bool dead;
        public bool hid;
        public double seed = double.NaN;
        public double stepCd = double.NaN;
        public string type;
        public double hp = double.NaN;
        public double maxHp = double.NaN;
        public double speed = double.NaN;
        public double dmg = double.NaN;
        public double xp = double.NaN;
        public bool boss;
        public double kbx = double.NaN;
        public double kby = double.NaN;
        public double flash = double.NaN;
        public double orbitCd = double.NaN;
        public double phase = double.NaN;
        public string state;
        public double stateT = double.NaN;
        public double cdx = double.NaN;
        public double cdy = double.NaN;
        public double actCd = double.NaN;
        public bool soft;
        public string kbSrc;
        public double kbHit = double.NaN;
        public double bowl = double.NaN;
        public double burnAcc = double.NaN;
        public string burnSrc;
        public double burnDmg = double.NaN;
        public double burnT = double.NaN;
        public double life = double.NaN;
        public bool elite;
        public string trait;
        public double mendCd = double.NaN;
        public double mendT = double.NaN;
        public double mended = double.NaN;
        public double shotDmg = double.NaN;
        public double coneCd = double.NaN;
        public string spr;
        public bool sleep;
        public double slamCd = double.NaN;
        public double throwCd = double.NaN;
        public double quillCd = double.NaN;
        public double slowT = double.NaN;
        public string slowBy;
        public double brN = double.NaN, brI = double.NaN, brJ = double.NaN, brR = double.NaN;   // Помело: the sweep that met it, its broom (−1: only struck), its place in the pile, its distance from the hero
        public double waxTill = double.NaN;                // Свечница: till when it has her wax on it (her pin finds it whatever its kind)
        public double waxAt = double.NaN;                  // Восковая кукла: when a pin last struck it (it goes waxen a moment)
        public bool rage;
        public List<double> twins;
        public List<double> twinRe;
        public double twinSlot = double.NaN;
        public double twinCd = double.NaN;
        public double illusion = double.NaN;
        public bool under;
        public double bumpT = double.NaN;
        public double rootCd = double.NaN;
        public double leapCd = double.NaN;
        public double leapT = double.NaN;
        public double ox = double.NaN;
        public double oy = double.NaN;
        public double wardMax = double.NaN;
        public double ward = double.NaN;
        public double wardT = double.NaN;
        public double herdHit = double.NaN;
        public double callCd = double.NaN;
        public bool gyre;
        public double gulpCd = double.NaN;
        public double meals = double.NaN;
        public double mealXp = double.NaN;
        public double grow = double.NaN;
        public double hp0 = double.NaN;
        public double r0 = double.NaN;
        public double dmg0 = double.NaN;
        public double gulpAt = double.NaN;
        public List<FoeLink> links;
        public double bindCd = double.NaN;
        public double bindHit = double.NaN;
        public double bound = double.NaN;
        public double boundBy = double.NaN;
        public double charm = double.NaN;
        public double glanceAt = double.NaN;
        public double stage = double.NaN;
        public double summonCd = double.NaN;
        public double farT = double.NaN;
        public double actN = double.NaN;
        public bool enraged;
        public double stepA = double.NaN;
        public double chalkN = double.NaN;
        public double chalkAt = double.NaN;
        public double stakeRow = double.NaN;               // Частокол: the last row it ran into
        public double stakeAt = double.NaN;                // and when the stakes may wound it again
        public double trapT = double.NaN;                  // Волчий капкан: held fast in a trap's jaws while it lasts
        public double swimT = double.NaN, iceN = double.NaN;   // Тонкий лёд: in the water while this lasts; the hole it last fell into
        public double litT = double.NaN, scanT = double.NaN, fireX = double.NaN, fireY = double.NaN, fireR = double.NaN;   // Огнёвка: alight while this lasts; the next look for fire; the fire it flies at (fireR 0: none)
        public double carrionN = double.NaN, carrionSide = double.NaN, glideD = double.NaN;   // Падаль: the carcass a vulture goes down to, its side of it, how far it still has to glide
        public double peckId = double.NaN, peckCd = double.NaN;   // Грач на огонёк: the caster whose glow it flies at; when it looks again
        public double lshadeT = double.NaN, lshadeN = double.NaN;   // Долгая тень: held on the hero's long shadow while this lasts; the sunset that last took it
        public double shackCd = double.NaN;
        public double shackT = double.NaN;
        public double hurlCd = double.NaN;                 // Элита-метательница: the next grab, the foe it holds or threw, heaving it up
        public double hurlId = double.NaN;
        public bool hurlHold;
        public Hurl hurl;                                  // a thrown foe: held up, or in the air
        public double vlk = double.NaN, vlkK = double.NaN, vlkCd = double.NaN, vlkL = double.NaN, vlkHit = double.NaN;   // Волкодлак: a man (0) or a wolf (1), his knife's id, how long till he acts, the length of a spring; …the last knife that struck this one
        public double mumCd = double.NaN, mumN = double.NaN, mumU = double.NaN, mumLen = double.NaN, mumGo = double.NaN, mumX = double.NaN, mumY = double.NaN, mumTr = double.NaN, mumHa = double.NaN; public bool mumPaid;   // Мумия-размотайка: how long till she may throw, turns paid out, part of the next, the bandage's length, s she spins on by herself, where the end falls; whoever tripped over it, till when not again; till when it laughs; has she given the hero his due
        public double hosCd = double.NaN, hosX = double.NaN, hosY = double.NaN, hosA = double.NaN, hosP = double.NaN, hosB = double.NaN, hosL = double.NaN, hosQ = double.NaN, hosN = double.NaN, hosH = double.NaN, hosK = double.NaN, hosF = double.NaN, hosG = double.NaN, hosW = double.NaN, hosZ = double.NaN, hosI = double.NaN, hosAt = double.NaN, hosBy = double.NaN; public bool hosPaid;   // Костяной пожарный: s till he may set his barrel down; where it is, which way the water goes, its strength and the hose's swelling, how far it gets, where on the hose the hero stands, foes struck in this flight, s till it stings again, till it leaks or soaks again, till he has wiped his face, till he looks for another knot, where he makes for, the number of the flight; whoever he struck: till when not again, in which flight; has he given the hero his due
        public double ermCd = double.NaN, ermX = double.NaN, ermY = double.NaN, ermDX = double.NaN, ermDY = double.NaN, ermG = double.NaN, ermN = double.NaN, ermI = double.NaN, ermB = double.NaN;   // Горностай-фигурист: how long till he may cut a ring, where he leapt from, which way he slides, how many bowled over, the slip's number; and on a foe: the last ring whose water it has been in, the last slip that hit it
        public double rakCd = double.NaN, rakN = double.NaN, rakT = double.NaN, rakL = double.NaN, rakX = double.NaN, rakY = double.NaN, rakO = double.NaN, rakI = double.NaN; public bool rakF;   // Рак-свистун: how long till he may dig, whistles blown from this hill; and on a foe carried off by a whistle: s left, of how many, which way, whose, its id, flung at the hero
        public double lacCd = double.NaN, lacN = double.NaN, lacB = double.NaN, lacAll = double.NaN, lacI = double.NaN; public string lacP;   // Кружевница: how long till she may throw, threads snapped and jerks in this go, threads thrown, 'walk' or 'jerk'; and on a foe the id of the thread it hangs on
        public double lodCd = double.NaN, lodN = double.NaN, lodAt = double.NaN; public bool lodHad;   // Железняк: how long till he may hum, pieces on him, when a piece last struck this one; his iron lies about already
        public double jin = double.NaN, jinK = double.NaN, jinCd = double.NaN; public bool jinHis;   // Джинн: a lamp (0) or out of it (1), the lamp's id, how long till he acts; the hero's now, or only a lamp: no death to be seen
        public double flxCd = double.NaN, flxI = double.NaN, flxHit = double.NaN;   // Полудница in a rage: how long till she may strike, strokes struck; …the last tale whose sickle struck this one
        public double sawI = double.NaN, sawW = double.NaN, sawAt = double.NaN, sawNo = double.NaN;   // Подкидная доска: its seat + 1, how long it has sat, when it last did, till when it won't come back
        public SawFly sawFly;                              // …thrown off it: in the air
        public double backCd = double.NaN;                 // Возвратная элита: the next step back, turning its glass, its own clock
        public double backT = double.NaN;
        public double rwClock = double.NaN;
        public List<RewindNote> past;                      // where it was and how hurt, a note every `tick` s; the first is its echo
        public double burrCd = double.NaN, burrT = double.NaN;   // Репейная элита: the next throw, bristling before it
        public double sipXp = double.NaN, sipBeat = double.NaN; public bool sipIn;   // Элита-пиявка: what it has drunk, the next sip's sound, drinking this step
        public Bubble bub;                                 // Зачарованные пузыри: hanging in a bubble
        public bool net;                                   // Невод: tangled in the hero's net
        public Lasso lasso;                                // Аркан: caught in the noose, or flying back into the crowd
        public Thrall thrall;                              // Колдовская свирель: under the spell, going for its own kind
        public double dazeT = double.NaN;                  // and dazed where it came down
        public double catN = double.NaN, jinxT = double.NaN;   // Чёрная кошка: which cat it tripped on, how long its bad luck lasts
        public bool rick, lit;   // Скирда: the rick itself (a prop): alight; its next flame tick, next tuft, tufts flung, foes it set alight, tufts in the air
        public double tick = double.NaN, emberT = double.NaN, flung = double.NaN, @set = double.NaN;
        public List<Ember> embers;
        public double rickN = double.NaN;   // a foe the rick set alight: which rick
        public double gan = double.NaN, ganI = double.NaN, gpx = double.NaN, gpy = double.NaN, gooseNo = double.NaN;   // Гуси: its gaggle, its place in the file, whom it follows (or where it runs); the flight that knocked a foe aside
        public double bkhN = double.NaN, bkhT = double.NaN;   // Бархан: the dune that has buried it; till when it is stuck
        public double smanAt = double.NaN;   // Снеговик: when the rolling ball may shove it again
        public double drakeN = double.NaN;   // Драконье яйцо: which one's fire has burnt it
        public double steamN = double.NaN;   // Самовар: which one's steam has scalded it
        public bool deadwood;   // Сухостой: the dead tree itself (a prop): standing, creaking, falling, lying; the way it falls; foes under it, felled
        public string st;
        public double stT = double.NaN, ux = double.NaN, uy = double.NaN, crushed = double.NaN, kills = double.NaN;
        public double wx = double.NaN;
        public double wy = double.NaN;
        public double legLeft = double.NaN;
        public double legs = double.NaN;
        public double bx = double.NaN;
        public double by = double.NaN;
        public double whirlCd = double.NaN;
        public double siegeCd = double.NaN;
        public double siegeShots = double.NaN;
        public double lensCd = double.NaN;
        public double jetCd = double.NaN, jetA = double.NaN, jetDir = double.NaN;   // Горнодув
        public double sdx = double.NaN, sdy = double.NaN, skT = double.NaN;   // Водомерка: its way, time into the stroke
        public bool skSeen;
        public double prowlT = double.NaN, pawT = double.NaN, leapL = double.NaN;   // Снежный барс: time prowling, to the next pawprint, length of the spring
        public double plg = double.NaN, calmT = double.NaN, hopT = double.NaN, sitT = double.NaN, hopX = double.NaN, hopY = double.NaN, slA = double.NaN, slS = double.NaN;   // Саранча: its swarm, spent for so long, left of its hop, till the next, its way, its place in the swarm
        public double den = double.NaN, ringG = double.NaN, ringV = double.NaN;   // Седая волчица: a wolf's leader (her id), more room ahead than behind in the ring, how fast it leaps
        public bool led, howlSet;   // ...it has run with her once (and is tougher for it); her wolves crouch, their spot chosen
        public double howlCd = double.NaN, howlX = double.NaN, howlY = double.NaN, howlN = double.NaN, rushT = double.NaN;   // ...till she may howl, the spot, how many crouched, till they meet on it
        public bool pawS, leapBack;   // which paw, and whether the spring began from behind the hero
        public double earX = double.NaN, earY = double.NaN, sniffX = double.NaN, sniffY = double.NaN;   // Слепыш: where it last heard the hero, the spot it sniffs toward
        public double hopP = double.NaN;   // Пугало: 0..1 through a hop and the rest after it
        public double tongueCd = double.NaN, bellyT = double.NaN;   // Жабий язык: till the toad can snap again, its belly glowing
        public double px = double.NaN, py = double.NaN, flyD = double.NaN, flyD0 = double.NaN, jabId = double.NaN;   // Цапля: her pool, how far still to fly of how far, what she aims at
        public bool calm, walk;   // Сохатый: minding nobody, its way across the wood picked
        public double fury = double.NaN, goreN = double.NaN;   // ...charges left in its anger; the charge that last gored this one
        public double caravanHeld = double.NaN;
        public double aimA = double.NaN;
        public bool aimLock;
        public double aimX = double.NaN, aimY = double.NaN;   // Жница: the tip of her sickle's loop
        public double tabCd = double.NaN, tabW = double.NaN;   // Элита с бубном: s to its next beat, how far the last one has run (−1: it has died away)
        public double matN = double.NaN, matHp = double.NaN, matR = double.NaN, matSp = double.NaN, matDmg = double.NaN, matT = double.NaN, matX = double.NaN, matY = double.NaN, matTx = double.NaN, matTy = double.NaN;   // Элита-матрёшка: shells she still has on, what she came with, s of her leap left, from where to where
        public double rankCd = double.NaN, rankN = double.NaN, rankK = double.NaN, ckT = double.NaN, ckA = double.NaN, ckV = double.NaN, lineX = double.NaN, lineY = double.NaN, lineL = double.NaN; public bool rankBit;   // Каменная тура: s to the next slide, the slide that last went over this one, foes it has felled; s to the next hop, s left in the air, its speed; where the slide began and how long it is; the hero struck
        public double face = double.NaN, fedN = double.NaN, fedXp = double.NaN, stoveCd = double.NaN, stoveI = double.NaN, stoveN = double.NaN;   // Печь-погорелица: which way her door looks, mouthfuls in her life and in this breath, the crystals she owes, what she is tossing out
        public bool baked, feast;   // eaten by her; burst, with a feast for all
        public double mimeCd = double.NaN, mx = double.NaN, my = double.NaN, mnx = double.NaN, mny = double.NaN, mimeK = double.NaN, mimeV = double.NaN, shardT = double.NaN, beatT = double.NaN, beatN = double.NaN, mimeAt = double.NaN;   // Передразница: s to the next dance, a point of the line and its normal towards the hero, foes cut, her speed, s to the next splinter and the next beat, which beat; on another foe, when she last cut it
        public double rollV = double.NaN, rollA = double.NaN, rileT = double.NaN, hotT = double.NaN, hotK = double.NaN, gateT = double.NaN, gateN = double.NaN;   // «Спящий великан»: how fast it rolls down the slope (0: on its feet), how far it has turned over, s it is angry yet
        public double pitT = double.NaN, pitAt = double.NaN, pitUp = double.NaN, pitRush = double.NaN, pitX = double.NaN, pitY = double.NaN;   // «Пропасть за спиной»: s down in the pit yet; no wound from it till, in the air till, angry till; where it sits
        public double grfN = double.NaN;   // «Горе верёвочкой»: the time round that struck it last
        public double trlAt = double.NaN;   // Вагонетки: from when it can be struck again
        public double jstAt = double.NaN;   // Призрачный турнир: till when it is not ridden down again
        public double krsAt = double.NaN, krsGot = double.NaN;   // Карусель на льду: till when it is not struck again, which carousel has struck it
        public double sphT = double.NaN;   // Каменный сфинкс: till when it is stone
        public bool pnkOut; public double pnkT = double.NaN, pnkNo = double.NaN, pnkRage = double.NaN;   // «Займи пенёк»: it makes room; till when it watches, takes no part, is angry
        public double wrmT = double.NaN;   // «Холодно — горячо»: till when it does not jump again on the hidden stone
        public double phoCd = double.NaN, phoK = double.NaN, phoT = double.NaN, phoS = double.NaN, phoW = double.NaN, phoX = double.NaN, phoY = double.NaN;   // Элита-светописец, she at her box, a foe on a picture: see Sim.Photo.cs
        public string gspSt; public double gspH = double.NaN, gspOf = double.NaN, gspT = double.NaN, gspCd = double.NaN, gspRed = double.NaN;   // Элита-сплетница, a foe with her can at its ear: see Sim.Gossip.cs
        public string wepSt; public double wepCd = double.NaN, wepK = double.NaN, wepJ = double.NaN, wepNd = double.NaN, wepS = double.NaN, wepUx = double.NaN, wepUy = double.NaN, wepG = double.NaN, wepF = double.NaN, wepOf = double.NaN, wepUp = double.NaN, wepHa = double.NaN;   // Элита-несмеяна, a foe that slipped in her tears: see Sim.Weep.cs
        public string brsSt; public double brsCd = double.NaN, brsW = double.NaN, brsK = double.NaN, brsR = double.NaN, brsA = double.NaN, brsX = double.NaN, brsY = double.NaN, brs = double.NaN, brsE = double.NaN, brsC = double.NaN;   // Элита-рисовальщица, one of her men, paint in the eyes: see Sim.Brush.cs
        public string skpSt; public bool skpHit;   // Элита со скакалкой: call, turn, knot, or nothing; the hero struck since he was last clear of the rope
        public double skpCd = double.NaN, skpK = double.NaN, skpId = double.NaN, skpX = double.NaN, skpY = double.NaN, skpUx = double.NaN, skpUy = double.NaN, skpQ = double.NaN, skpT = double.NaN, skpB = double.NaN, skpC = double.NaN, skpSd = double.NaN, skpAt = double.NaN;   // …see Sim.Rope.cs
        public string stlSt; public List<StlFoot> stlF;   // Элита на ходулях: up, lift, rest, sway, off, or nothing; where her two stilts stand
        public double stlCd = double.NaN, stlK = double.NaN, stlI = double.NaN, stlC = double.NaN, stlX = double.NaN, stlY = double.NaN, stlTx = double.NaN, stlTy = double.NaN, stlUx = double.NaN, stlUy = double.NaN;   // …s till she climbs on, s left in this, which one is in the air, steps made, from where, to where, which way she falls
        public double thbCd = double.NaN, thbId = double.NaN;   // Элита-напёрсточница: s till the next game, the game she is in
        public string mntSt;   // Элита в мантии: wind, roll, lie, or nothing: it trails after her
        public double mntCd = double.NaN, mntK = double.NaN, mntL = double.NaN, mntUx = double.NaN, mntUy = double.NaN, mntFell = double.NaN; public bool mntIn, mntHit, mntOff; public List<MantlePoint> mntP;   // …s till the next throw, s left in this, how far apart its points are, where it goes, till when she lies; the hero is on it already, it has struck him, it is off her; its points
        public double mntRush = double.NaN, mntAt = double.NaN;   // …a foe on it runs till then, when it slipped on the hero's train
        public string blnSt;   // Надутая элита: ball, kick, aim, zip, or nothing
        public double blnK = double.NaN, blnR = double.NaN, blnT = double.NaN, blnAt = double.NaN, blnFlat = double.NaN, blnUx = double.NaN, blnUy = double.NaN, blnLeg = double.NaN, blnN = double.NaN; public bool blnBit;   // …how much air, her size without it, s left, when last struck, flat till then, which way she flies, darts so far; the kick that struck it; wounded him this dart
        public double lapCd = double.NaN, lapK = double.NaN, lapId = double.NaN, lapAt = double.NaN;   // Элита с лаптой: s till the next ball, s of the throw left, her ball in play, when she last swung
        public double dorCd = double.NaN, dorK = double.NaN, dorId = double.NaN, dorTo = double.NaN, dorT = double.NaN, dorAt = double.NaN, dorX = double.NaN, dorY = double.NaN;   // Элита-привратница: s till she knocks, of the knocking left, her pair; a foe: the pair it makes for; between two doors: s left, which pair, where it comes out
        public double huskTo = double.NaN, huskHp = double.NaN, huskMax = double.NaN, huskL = double.NaN, huskOf = double.NaN, huskR = double.NaN, huskAt = double.NaN;   // …a foe: the empty shell it makes for; in one: what the shell can take yet, which it is, whose, the foe's own size, when it climbed in
        public string toySt;   // Заводная элита: what she does: rest, run, spin, done
        public double toyT = double.NaN, toyA = double.NaN, toyB = double.NaN, toyKey = double.NaN, toyLeg = double.NaN, toyUx = double.NaN, toyUy = double.NaN, toyEnd = double.NaN; public bool toyOn;   // …for how long yet, how far round her he has run, his bearing, the key's turn, runs of the whirl so far, which way this one goes, till when blows count double; he is near enough
        public double toyN = double.NaN;   // …a foe: the run of a whirl that struck it last
        public double swapCd = double.NaN, swapT = double.NaN;   // Элита-подменыш: s to its next try, what is left of its winding up
        public double swordN = double.NaN;   // Меч-кладенец: the sweep that struck it last
        public double cometN = double.NaN;   // Хвостатая звезда: the lash that struck it last
        public double pile = double.NaN, pileT = double.NaN;   // Просыпанная соль: the free-for-all it is in, since when
        public double solo = double.NaN, soloA = double.NaN;   // Гусляр: the tune it is the soloist of, which way it last hopped
        public double topT = double.NaN, topG = double.NaN, topX = double.NaN, topY = double.NaN, downT = double.NaN, downL = double.NaN, beadAt = double.NaN;   // Стеклянные бусы: s until it is knocked over, how far down the row, which way; s it lies on its back yet, of how many; when it last fell
        public double combT = double.NaN;   // Гребень Яги: s it is still caught among the trees
        public double seaI = double.NaN, seaW = double.NaN, seaC = double.NaN, seaF = double.NaN;   // Море в бутылке: the game it got wet in, in how many waves, the wave it was last in, till when it stands as a figure
        public double uzdAt = double.NaN;   // Уздечка: from when it can be trodden down again
        public double zhmC = double.NaN, zhmAt = double.NaN, zhmH = double.NaN, zhmR = double.NaN;   // Платок для жмурок: the game it was caught in and when, till when it holds its breath, till when it runs there
        public bool molHome;   // Молодильное яблоко: tagged, off home (nothing but its crystal is left)
        public double divW = double.NaN, divB = double.NaN;   // Птичница: the last shake that struck it; till when the string doesn't shove it again
        public double scpT = double.NaN;   // Пострел: till when it can't be paired again
        public double lshT = double.NaN;   // Леший: till when it is led astray
        public double crkP = double.NaN, crkAt = double.NaN, crkL = double.NaN;   // Горшеня: the time he was under the pot when it came up to the clay, its last rap, the last sherd that struck it
        public double kolC = double.NaN, kolG = double.NaN, kolAt = double.NaN, kolR = double.NaN;   // Колобок: when it was closest to him, how close, when he last got away from it, the roll that struck it
        public double pavN = double.NaN, pavW = double.NaN;   // Китоврас: the last road that moved it aside, whose wave struck it
        public double bynW = double.NaN, bynAt = double.NaN;   // Кот учёный: the last song that struck it, when his chain did
        public double yawnT = double.NaN, yawnW = double.NaN, napT = double.NaN, napD = double.NaN; public bool napF;   // Сон-трава: s of its yawn left, which yawn, s asleep yet, of how many, which way it looks
        public double gildT = double.NaN, gildD = double.NaN; public bool gildF;   // Змеёвка: s it is a golden statue yet, of how many, which way it looks
        public double papT = double.NaN, papA = double.NaN, papC = double.NaN, papS = double.NaN, papB = double.NaN;   // Чистый лист: till when it is paper, where the wind takes it, which paper, since when, the boat it is in (0: none)
        public double panT = double.NaN, panA = double.NaN, panH = double.NaN, panD = double.NaN;   // Сковорода: under a pancake till when, where it heads, when it burns next, how much
        public double oxoT = double.NaN, oxoH = double.NaN;   // Крестики-нолики: held by a nought till, till when no cross burns it
        public double rshB = double.NaN;   // Решето: till when it has flour in its eyes
        public double sklN = double.NaN, sklF = double.NaN, sklA = double.NaN;   // Скалка: the run of a pin that has met it, till when it is flat, since when
        public double cufAt = double.NaN;   // «Цу-е-фа»: s.t from which it can be broken again
        public double uhvN = double.NaN, uhvAt = double.NaN, uhvB = double.NaN;   // Ухват: the jab that has met it, when it was last rammed, till when it does not bite
        public double bowN = double.NaN, bowM = double.NaN;   // Тугой лук: the number of the arrow that struck it last, the one before
        public double grdAt = double.NaN, grdB = double.NaN;   // Городки: till when no pin strikes it again, the throw whose bat has struck it
        public double kubN = double.NaN;                   // Кубарь: the number of the dash that struck it last
        public double snakeG = double.NaN;                 // Золотой полоз: the number of the snake that grazed it last
        public double luchR = double.NaN, luchT = double.NaN;   // Театр теней: the number of the flare whose loose shadow bit it; Лучина: s it is dazzled yet
        public double jigN = double.NaN, jigT = double.NaN, jigX = double.NaN, jigY = double.NaN, jigD = double.NaN, jigA = double.NaN, jigK = double.NaN, jigS = double.NaN;   // Гусли-самогуды: the tune it dances to, s it is held yet, its hop and how long that lasts and has lasted, beats danced, the last beat that struck it
        public double snzT = double.NaN, snzD = double.NaN, snzId = double.NaN, snzG = double.NaN, snzA = double.NaN, snzAt = double.NaN, snzP = double.NaN;   // Чих к правде: s till it sneezes, of how many, the sneeze it has caught, how many times passed on, which way it was blown; till when no gust strikes it again, when it sneezed
        public double rubT = double.NaN, rubX = double.NaN, rubY = double.NaN, rubC = double.NaN, rubH = double.NaN;   // Рубаха наизнанку: how long it has been inside out; where it runs; till it looks anew; till when it is not cuffed again
        public double lovT = double.NaN, dsyS = double.NaN;   // Любит, не любит: till when it is smitten; the spit that has struck it
        public double slmI = double.NaN, slmT = double.NaN;   // Летал во сне: the dream that has trampled it; till when it stands and stares
        public double eglI = double.NaN, eglK = double.NaN, eglC = double.NaN, eglT = double.NaN;   // Орёл или решка: the coin whose eagle has struck it, how many times; the coin whose cage holds it, till when
        public double gstF = double.NaN, gstU = double.NaN;   // Упала вилка: the sweep that has struck it, till when it stares up
        public double dwnI = double.NaN, dwnC = double.NaN, dwnB = double.NaN, dwnD = double.NaN, dwnT = double.NaN, dwnH = double.NaN, dwnF = double.NaN;   // Третьи петухи: the dawn that has caught it, when it burns next, till when it is blind and for how long, till when it squints, when it last stood at the line, the flood that has struck it
        public double crnAt = double.NaN, crnId = double.NaN;   // Журавлиный клин: till when no wing strikes it again, the flock that flung it off the road
        public double depT = double.NaN, depA = double.NaN, depN = double.NaN;   // Присядем на дорожку: s it sits yet, for how long it has, which time
        public double chinaT = double.NaN, chinaA = double.NaN, chinaN = double.NaN, chinaK = double.NaN, chinaV = double.NaN, chinaC = double.NaN;   // Посуда к счастью: s it carries its stack yet, since when, the set, which in turn, which stack; till when it does not bite, the stack gone
        public double irisT = double.NaN, irisN = double.NaN, irisK = double.NaN;   // Радуга: how long on its way over, which rainbow, which in turn
        public double frogT = double.NaN, frogC = double.NaN, frogH = double.NaN, frogX = double.NaN, frogY = double.NaN;   // …and a frog: s yet, its colour, how far into a hop, where to
        public double kasId = double.NaN;   // Горшочек каши: the last pot that dragged it in
        public double muhT = double.NaN;   // Мухобойка: s it is flat
        public double emlT = double.NaN, emlP = double.NaN, emlA = double.NaN, emlS = double.NaN;   // Емелина печь: till when it can't run over it again, nor the pails splash it; the flight of the axe and the run of the sledge that have struck it
        public double kosM = double.NaN;   // Кощеев ларец: on which needle its death is
        public double btrW = double.NaN, btrAt = double.NaN;   // Тридцать три богатыря: which wave struck it, when it last broke a shield
        public double dvoAt = double.NaN;   // Двое из сумы: when a ball last struck it
        public double mlkB = double.NaN, mlkAt = double.NaN;   // Крынка молока: till when the kissel holds it, when the river last carried it
        public double sauAt = double.NaN;   // Яблочко на блюдечке: till when the apple won't strike it again
        public double turT = double.NaN, turI = double.NaN, turK = double.NaN;   // Репка: 1 running up, 2 in the row; its place there; whose row
        public double feastT = double.NaN, feastI = double.NaN, feastN = double.NaN;   // Скатерть-самобранка: 1 on its way to the table, 2 seated, 3 full, 4 rolled up; its place, the cloth
        public double fernA = double.NaN, fernN = double.NaN, fernT = double.NaN, fernD = double.NaN, fernW = double.NaN;   // Цвет папоротника: the flower it was ahead of him with, the one that has caught it, s the ferns hold it yet, of how many, when they let go
        public double gazeT = double.NaN, gazeN = double.NaN, gazeX = double.NaN, gazeY = double.NaN, gazeE = double.NaN, birdN = double.NaN;   // Потешные огни: s it stares yet, the row it stared at last, the burst it runs to and till when no other calls it away, the row whose Firebird struck it
        public double rideCd = double.NaN, pick = double.NaN, landX = double.NaN, landY = double.NaN;   // Шальной ковёр: s to its next go, whom it slides to, where it comes down
        public double ride = double.NaN, rideI = double.NaN, rideN = double.NaN, rideT = double.NaN, rideX = double.NaN, rideY = double.NaN; public string rideP;   // …and one aboard it: the carpet's id, its seat, of how many, s left of the hop, where to, which (up, on, off, fall)
        public bool swapFly;   // …it is in the air
        public double hushT = double.NaN, surgeT = double.NaN, surge = double.NaN;   // …a foe holding still before the beat, bounding on it, at how many times its pace
        public double rallyT = double.NaN;
        public double rally = double.NaN;
        public double raiseCd = double.NaN;
        public List<FoeRune> runes;
        public double master = double.NaN;
        public double riseMax = double.NaN;
        public double riseT = double.NaN;
        public double eye = double.NaN;
        public bool risen;
        public double spinA = double.NaN;
        public double spinDir = double.NaN;
        public double spinT = double.NaN;
        public double dreadAt = double.NaN;
        public double mate = double.NaN;
        [JsSave] internal bool mateLost;   // Снежные ловчие: the mate fell (JS `mate = null`, not `undefined`): no new one is called
        public double side = double.NaN;
        public bool warned;
        public double shield = double.NaN;
        public double rollCd = double.NaN;
        public double avalHit = double.NaN;
        public double fearT = double.NaN;
        public bool frostIn;
        public double psn = double.NaN;
        public double psnT = double.NaN;
        public double psnTox = double.NaN;
        public string psnSrc;
        public double psnFrail = double.NaN;
        public double psnAcc = double.NaN;
        public double shadeCd = double.NaN;
        public FoeBlink blink;
        public double sapCd = double.NaN;
        public double chain = double.NaN;
        public bool head;
        public double lead = double.NaN;
        public bool split;
        public double ringCd = double.NaN;
        public double eatT = double.NaN;
        public Gem gem;
        public double ringOff = double.NaN;
        public double belly = double.NaN;
        public double fed = double.NaN;
        public bool marked;
        public double markAt = double.NaN;
        public double orbA = double.NaN;
        public double orbDir = double.NaN;
        public double flameT = double.NaN;
        public double layCd = double.NaN;
        public double hatchT = double.NaN;
        public double mother = double.NaN;
        public bool hatched;
        public double lagShots = double.NaN;
        public double gyHit = double.NaN;
        public double tossAt = double.NaN;
        public double tossDur = double.NaN;
        public double stingCd = double.NaN;
        public double restT = double.NaN;
        public double ang = double.NaN;
        public double spin = double.NaN;
        public double hx = double.NaN;
        public double hy = double.NaN;
        public double ang0 = double.NaN;
        public double singCd = double.NaN;
        public bool songHit;
        public double blowCd = double.NaN;
        public double diveCd = double.NaN;
        public double diveLen = double.NaN;
        public double diveT0 = double.NaN;
        public double blowA = double.NaN;
        public bool blowHit;
        public double dives = double.NaN;
        public double joltT = double.NaN;
        public FoeLost lost;
        public double quiltN = double.NaN;   // Лоскутница: the quilt it lies under
        public double waveN = double.NaN;   // Коромысло: the last wave that struck it
        public double sewK = double.NaN, sewJ = double.NaN, sewT = double.NaN;   // Портновская игла: whose thread it hangs on, its place there; s it goes on looking for the hero in the wrong place
        public double lostAt = double.NaN;
        public double foundAt = double.NaN;
        public double hatN = double.NaN;   // Шапка-невидимка: which wearing of it fooled this foe
        public double damCd = double.NaN;
        public FoeDam dam;
        public double muckCd = double.NaN;
        public double hookCd = double.NaN;
        public double umbraAt = double.NaN;
        public bool called;
        public bool helmed;   // Шлем латника: a knight that has stood up again once
        public double stx = double.NaN;
        public double sty = double.NaN;
        public double lungeV = double.NaN;
        public double ropeAt = double.NaN;
        public double passT = double.NaN;
        public double pdx = double.NaN;
        public double pdy = double.NaN;
        public double age = double.NaN;
        public FoeVb vb;
        public double vet = double.NaN;
        public double whirlA = double.NaN;
        public double whirlR0 = double.NaN;
        public double whirlDir = double.NaN;
        public List<double> whirlHit;
        public bool restless;
        public double funT = double.NaN;
        public double gulped = double.NaN;
        public bool burst;
        public bool swallowed;
        public double gyreOf = double.NaN;
        public double i = double.NaN;
        public double a = double.NaN;
        public double hits = double.NaN;
        public double upAt = double.NaN;
        public double charmOf = double.NaN;
    }

    // s.spring
    public sealed partial class Spring
    {
        public double n = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double seed = double.NaN;
        public double meltAt = double.NaN;
        public bool @in;
        public double healAt = double.NaN;
        public double left = double.NaN;
    }

    // s.fairy
    public sealed partial class Fairy
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double charge = double.NaN;
        public double lit = double.NaN;
        public double seed = double.NaN;
        public string end;
        public double endT = double.NaN;
    }

    // s.wisps
    public sealed partial class Wisps
    {
        public double n = double.NaN;
        public List<WispsPt> pts;
        public double k = double.NaN;
        public double t = double.NaN;
        public double fly = double.NaN;
        public string end;
        public double endT = double.NaN;
        public WispFlare flare;
        public double seed = double.NaN;
    }

    // s.murk
    public sealed partial class Murk
    {
        public double n = double.NaN;
        public double t = double.NaN;
        public double k = double.NaN;
        public double sight = double.NaN;
        public double lost = double.NaN;
        public double most = double.NaN;
        public double now = double.NaN;
        public bool thin;
    }

    // s.watch
    public sealed partial class Watch : LureSpot
    {
        public double hp = double.NaN;
        public double t = double.NaN;
        public double n = double.NaN;
        public string end;
        public double endT = double.NaN;
        public double seed = double.NaN;
        public double hit = double.NaN;
    }

    // s.mill
    public sealed partial class Mill
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double rot = double.NaN;
        public double t = double.NaN;
        public List<double> hit;
        public double pushes = double.NaN;
        public double kills = double.NaN;
        public double run = double.NaN;
        public double dust = double.NaN;
        public double seed = double.NaN;
    }

    // s.burrs[]: a burr stuck on the hero (Репейная элита): time left, where on him, its elite
    public sealed partial class BurrOn
    {
        public double t = double.NaN;
        public double spot = double.NaN;
        public double src = double.NaN;
    }

    // foe.past: Возвратная элита's notes of itself
    public sealed partial class RewindNote
    {
        public double c = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double hp = double.NaN;
    }

    // s.pend: Маятник
    public sealed partial class Pendulum
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double ux = double.NaN;
        public double uy = double.NaN;
        public double t = double.NaN;
        public double pass = double.NaN;
        public List<double> hit;
        public double heroPass = double.NaN;
        public double cuts = double.NaN;
        public double kills = double.NaN;
        public double seed = double.NaN;
    }

    // s.caravan: Призрачный караван
    public sealed partial class Caravan
    {
        public double n = double.NaN;
        public double dir = double.NaN;
        public double x0 = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double D = double.NaN;
        public List<Camel> camels;
        public double knocked = double.NaN;
        public double total = double.NaN;
        public double brushT = double.NaN;
        public bool brushing;
        public bool end;
        public double endT = double.NaN;
        public double bellT = double.NaN;
        public double seed = double.NaN;
    }

    // one camel of s.caravan
    public sealed partial class Camel
    {
        public double i = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double packs = double.NaN;
        public double knockAt = double.NaN;
        public bool dead;
    }

    // s.shaft: Старая штольня's two mouths (a, b), and the run underground while the hero is in it
    public sealed partial class Shaft
    {
        public double n = double.NaN;
        public double ax = double.NaN;
        public double ay = double.NaN;
        public double bx = double.NaN;
        public double by = double.NaN;
        public double t = double.NaN;
        public double trips = double.NaN;
        public ShaftRide ride;
        public double cd = double.NaN;
        public bool end;
        public double endT = double.NaN;
        public double seed = double.NaN;
    }
    public sealed partial class ShaftRide
    {
        public double from = double.NaN;
        public double t = double.NaN;
        public double dur = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double x1 = double.NaN;
        public double y1 = double.NaN;
        public double dx = double.NaN;
        public double dy = double.NaN;
    }

    // s.rugs[] (Шальной ковёр shot down, tame): its number, where it lies, how long
    public sealed partial class Rug
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; public bool flip;
    }
    // s.gaggles[] (Гуси): `st` file, chase, puff, flee, rest, `t` s left of it; `nerve`, `itch`: how long he has walked at them, away
    // from them; (ux, uy) the way they flee, `no` the flight's number, `hits` knocked aside in it, `n` of them alive
    public sealed partial class Gaggle
    {
        public double id = double.NaN; public string st;
        public double t = double.NaN, nerve = double.NaN, itch = double.NaN, ux = double.NaN, uy = double.NaN, no = double.NaN, hits = double.NaN, n = double.NaN;
    }
    // s.plague (Саранча): `st` stir or fly, `t` s left of it, its middle, its lane (ux, uy, `len`), `n` of them, `hit`: it has struck him
    public sealed partial class Plague
    {
        public double id = double.NaN;
        public string st;
        public double t = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, len = double.NaN, n = double.NaN;
        public bool hit;
    }
    // s.organ (Хрустальный орган): its middle pipe's foot at x, y; `st` up, count (it calls its strings), play, coda, fall; `tune` the
    // pipe of each note (0 the deepest), one every `beat` s, `next` the note to come, `notes` those on their way; `got`, `miss`,
    // `streak` caught in a row; `lit` when each pipe last sang; `full` not one missed; `prize` the chest on its way up
    public sealed partial class Organ
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN;
        public string st;
        public double stT = double.NaN;
        public List<double> tune;
        public double beat = double.NaN, next = double.NaN;
        public List<OrganNote> notes;
        public double got = double.NaN, miss = double.NaN, streak = double.NaN;
        public List<double> lit;
        public bool full;
        public GatePrize prize;
        public double seed = double.NaN;
    }
    public sealed partial class StoveBit { public string k; public double x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, life = double.NaN, v = double.NaN, dmg = double.NaN; }   // a loaf or a coal in the air
    public sealed partial class OrganNote { public double i = double.NaN, k = double.NaN, y = double.NaN; }   // which note, on which string, how far down
    // s.gate (Ворота заставы): `st` up, stand, fall; `gs` what the portcullis does: open, arm, drop, shut, lift; `side` the hero's
    // side of the wall, `into` he is in the gateway; `runs` his runs through, `got` foes crushed; `prize` the chest on its way down
    public sealed partial class Gate
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN;
        public string st;
        public double stT = double.NaN;
        public string gs;
        public double gt = double.NaN, side = double.NaN;
        public bool into;
        public double runs = double.NaN, got = double.NaN;
        public bool rich;
        public double jolt = double.NaN;
        public GatePrize prize;
        public double seed = double.NaN;
    }
    public sealed partial class GatePrize { public double x = double.NaN, y = double.NaN, t = double.NaN; }
    // s.hut (Избушка на курьих ножках): `st` come, stand, down, sit, up, go; `a` the way its door looks; `feet` where they are
    // planted, `leg` which one is in the air (or kicked last); `spin` radians turned since the last hop; `air` pies in flight
    public sealed partial class Hut
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN;
        public string st;
        public double stT = double.NaN, ux = double.NaN, uy = double.NaN;
        public List<HutFoot> feet;
        public double leg = double.NaN, stepT = double.NaN, spin = double.NaN, kickT = double.NaN, kicked = double.NaN, kills = double.NaN, pies = double.NaN;
        public List<HutPie> air;
        public double seed = double.NaN;
    }
    public sealed partial class HutFoot { public double x = double.NaN, y = double.NaN, ox = double.NaN, oy = double.NaN, tx = double.NaN, ty = double.NaN; }
    public sealed partial class HutPie { public double x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; }
    // s.bkh (Бархан): `st` up, gone; `o` which way its hollow opens, `a` the angle of it; `down` the pieces of crest fallen,
    // `pour` the slides under way, `got` foes buried
    public sealed partial class Bkh
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, o = double.NaN, a = double.NaN, t = double.NaN;
        public string st;
        public double stT = double.NaN;
        public List<double> down;
        public List<BkhPour> pour;
        public double got = double.NaN, kills = double.NaN, seed = double.NaN;
        public string prize;   // what is coming up out of the sand
    }
    public sealed partial class BkhPour { public double i = double.NaN, t = double.NaN; public List<double> hit; }
    // s.sman (Снеговик): `st` ball, up, man, gone, lost; `q` its size 0…1, `roll` how far it has turned, `ux, uy` the way it
    // last went, `idle` s since the hero touched it, `run` how far rolled, `tr` its furrow; the snowman's `cd` to the next
    // throw, `wind` his arm back, `at` whom he throws at
    public sealed partial class Sman
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN;
        public string st;
        public double stT = double.NaN, q = double.NaN, roll = double.NaN, ux = double.NaN, uy = double.NaN;
        public bool push;
        public double idle = double.NaN, run = double.NaN, mark = double.NaN, sndT = double.NaN;
        public List<SmanTrack> tr;
        public double face = double.NaN, cd = double.NaN, wind = double.NaN, at = double.NaN, hits = double.NaN, kills = double.NaN, drip = double.NaN, seed = double.NaN;
    }
    public sealed partial class SmanTrack { public double x = double.NaN, y = double.NaN, r = double.NaN, t = double.NaN; }
    public sealed partial class SmanBall
    {
        public double x0 = double.NaN, y0 = double.NaN, up = double.NaN, x = double.NaN, y = double.NaN, at = double.NaN, q = double.NaN, n = double.NaN, t = double.NaN;
        public bool dead;
    }
    // s.drake (Драконье яйцо): `st` egg, held, hatch, fly, gone, lost; `heat` so far, `fires` near, `part` how cracked; on the
    // wing `aim` where it breathes, `a` where the breath points now, `blow` s of it left, `cd` s to the next, `sip` to the next fire
    public sealed partial class Drake
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN;
        public string st;
        public double stT = double.NaN, heat = double.NaN, fires = double.NaN, part = double.NaN, face = double.NaN, aim = double.NaN, a = double.NaN, blow = double.NaN, cd = double.NaN, tick = double.NaN, sip = double.NaN, hits = double.NaN, kills = double.NaN, seed = double.NaN;
    }
    // s.knives (Волкодлак): the stump at x, y, the knife of the foe `of`: `st` grow, in, fly, gone; `falls` how often the wolf went down; `lie` > 0: it lies at
    // bx, by for so long yet; kx, ky the knife on its way to tx, ty, `n` struck so far
    public sealed partial class VlkKnife
    {
        public double id = double.NaN, of = double.NaN, x = double.NaN, y = double.NaN;
        public string st;
        public double t = double.NaN, age = double.NaN, falls = double.NaN, lie = double.NaN, bx = double.NaN, by = double.NaN;
        public bool flip;
        public double kx = double.NaN, ky = double.NaN, tx = double.NaN, ty = double.NaN, n = double.NaN;
    }
    // s.ermR (Горностай-фигурист): a ring on the ice, `n` its number, `id` his, x, y the middle on the ground, `R` half across, `a` where the cut begins, `w` which way round, `u` how much is cut, `t` s in this stage, `dmg` the hero's
    // wound, `got` foes sunk, `st` jump | cut | crack | tip | open | freeze | heal
    public sealed partial class ErmRing { public double n = double.NaN, id = double.NaN, x = double.NaN, y = double.NaN, R = double.NaN, a = double.NaN, w = double.NaN, u = double.NaN, t = double.NaN, dmg = double.NaN, got = double.NaN; public string st; }
    // s.rakH (Рак-свистун): his hill, x, y on the ground, `st` up | gone; s.rakW: a whistle on its way, `own` 0 his, 1 the hero's, `n` which in the row, `r` how far it is, `R` how far it goes, `got` foes carried, `hot` flung at the hero;
    // s.rakP: the clay whistle in the hero's hands, `n` blasts left, `t` s to the next, `i` blown
    public sealed partial class RakHill { public double id = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; public string st; }
    public sealed partial class RakWhistle { public double id = double.NaN, own = double.NaN, n = double.NaN, x = double.NaN, y = double.NaN, r = double.NaN, R = double.NaN, t = double.NaN, got = double.NaN, hot = double.NaN; }
    public sealed partial class RakPipe { public double n = double.NaN, t = double.NaN, i = double.NaN; }
    // s.lacs (Кружевница): a thread from the spider `own` to the foe `who`: `st` fly (on its way), on, cut (snapped at `u` of its length, the ends whip back), gone (slipped off); x0, y0 her end, x1, y1 the foe's, both on the ground
    public sealed partial class LaceThread
    {
        public double id = double.NaN, own = double.NaN, who = double.NaN;
        public string st;
        public double t = double.NaN, u = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN;
    }
    // s.lods (Железняк): a piece of old iron, the `k`-th kind, of the beetle `own`: `st` lie, call (it stirs), in (on its way from x0, y0 to him), worn, aim (on him, its lane laid out
    // to x1, y1), out, gone (rusting away), got; `a` its turn, `dmg` what it does to the hero, `n` foes struck in this flight (-1: fresh out of the floor)
    public sealed partial class LodIron
    {
        public double id = double.NaN, own = double.NaN, k = double.NaN;
        public string st;
        public double t = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, a = double.NaN, dmg = double.NaN, n = double.NaN;
    }
    // s.jins (Джинн): the lamp at x, y of the genie `of`: `st` out, lie, serve, gone; `rub` how long he has rubbed it; `ct` > 0: palms up over cx, cy, together in so many
    // seconds; serving him: `n` wishes granted, `wt` s till the next, `w` the wish on its way, `sd` the side he keeps to, gx, gy where he floats
    public sealed partial class JinLamp
    {
        public double id = double.NaN, of = double.NaN, x = double.NaN, y = double.NaN;
        public string st;
        public double t = double.NaN, rub = double.NaN, ct = double.NaN, cx = double.NaN, cy = double.NaN, n = double.NaN, wt = double.NaN;
        public string w;
        public double sd = double.NaN, gx = double.NaN, gy = double.NaN;
    }
    // s.flax (Полудница): she while she is no foe. `st` 'come' (on her way to him), 'ask' (she listens: `t` s of it gone, `k` signs told, the next one on the ground at mx, my for
    // `mt` s), 'reap' (her sickle goes round him from the bearing `a`, `n` struck), 'bye' (she fades). `sd`: the side of his way she keeps to (ox, oy from him); `a`: while he
    // stands, the way the signs lead
    public sealed partial class Flax
    {
        public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, sd = double.NaN, ox = double.NaN, oy = double.NaN, a = double.NaN, k = double.NaN, mx = double.NaN, my = double.NaN, mt = double.NaN, n = double.NaN;
        public string st;
    }
    // s.kch (Качели): `x`, `y` the ground under the plank; `st` up, wait, ride, sun (over the top), fly (he has leapt off), gone, `t` s in that, `rt` on it in all, `sg` the way of the first flight, `a` where the plank is (radians from hanging, + to the right), `A` how far to each side, `ph` the phase, `w` which
    // flight, `half` s in it, `on`, `off` of them he leaned with it, against it, `q` steps up so far, `miss` in a row, `top` as high as it goes, `dir` the way it flies, `hit` whom it has struck in this flight, `now` in all, `rid` who swings there without him, `rw` s till the next one, x0…z0, x1, y1 his leap,
    // `p` how high the swing was, `sun` off the top, `z` how high he is, `eye` how far the eye has gone to the swing, `k` how he did last: 1 good, 2 not, 3 against it, `kt` s since
    public sealed partial class KchSwing
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, rt = double.NaN, sg = double.NaN, a = double.NaN, A = double.NaN, ph = double.NaN, w = double.NaN, half = double.NaN, on = double.NaN, off = double.NaN, q = double.NaN, miss = double.NaN, dir = double.NaN, now = double.NaN, rid = double.NaN, rw = double.NaN, x0 = double.NaN, y0 = double.NaN, z0 = double.NaN, x1 = double.NaN, y1 = double.NaN, p = double.NaN, z = double.NaN, eye = double.NaN, k = double.NaN, kt = double.NaN, seed = double.NaN;
        public string st;
        public bool top, sun;
        public List<double> hit;
    }
    // s.krv (Каравай): `x`, `y` the loaf, level with the middles of foes; `st` up, wait, call, song, pick, fly, gone, `t` s in that; `L` the ids of those in the round, `m` how many came, `a` where the first of them stands, `order` the four lines: 0 tall, 1 low, 2 wide, 3 narrow, `i` which of them is sung,
    // `ok` he is in tune with it, `got` lines in tune so far, `tune` 1 or 0 for each line sung, `hit` this line has struck, `now` foes struck in this round, `eaten` the loaf is gone
    public sealed partial class KrvRound
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, m = double.NaN, a = double.NaN, i = double.NaN, got = double.NaN, now = double.NaN, seed = double.NaN;
        public string st;
        public bool ok, hit, eaten;
        public List<double> L, order, tune;
    }
    // s.trl (Вагонетки): `x`, `y` the points, on the ground; `uy` 1: the trains go down the screen, -1: up; `side` the live branch (-1, 1); `st` up, calm, warn, go, tip, gone, `stT` s in that; `k` trains gone, `head` how far beyond the points the first cart is, `len` carts in this one, `flip` s.t of the last throw of the points,
    // `arm` the lever can be thrown again, `now` foes struck by this train, `got` by all, `his` he has been struck by this one, `tip` the loose cart: `f` where, `v` how fast, `q` how far over; `sum` crystals it spilt
    public sealed partial class Trolley
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, uy = double.NaN, side = double.NaN, t = double.NaN, stT = double.NaN, k = double.NaN, head = double.NaN, len = double.NaN, flip = double.NaN, now = double.NaN, got = double.NaN, sum = double.NaN, seed = double.NaN;
        public string st;
        public bool arm, his;
        public TrolleyTip tip;
    }
    public sealed partial class TrolleyTip
    {
        public double f = double.NaN, v = double.NaN, q = double.NaN;
    }
    // s.jst (Призрачный турнир): `x`, `y` the middle of the barrier, `st` up, call, set, run, turn, win, gone, `stT` s in that; `side` his end at first (-1 the left), `on` he is in the saddle, `kx` where the knight is, `kd` which way he faces, `kv` how fast he goes, `met` this pass is decided,
    // `v` how fast the hero goes along the barrier, `px` where he was, `won`, `lost` passes, `hop` s.t of the last blow, `last` how it ended (1 his, -1 the knight's, 0 missed), `till` when the horse is gone, `clop` way till the next hoofbeat, `hx`, `hy`, `hd` where his horse is and which way it faces
    public sealed partial class Joust
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, stT = double.NaN, side = double.NaN, kx = double.NaN, kd = double.NaN, kv = double.NaN, v = double.NaN, px = double.NaN, won = double.NaN, lost = double.NaN, hop = double.NaN, last = double.NaN, till = double.NaN, clop = double.NaN, hx = double.NaN, hy = double.NaN, hd = double.NaN, seed = double.NaN;
        public string st;
        public bool on, met;
    }
    // s.krs (Карусель на льду): `x`, `y` the foot of the post, `st` up, stand, loose, fly, gone, `stT` s in that; `a` where the long arm points (in the plane of the ground, `squash` as deep as wide), `w` how fast it goes round,
    // `v` the same, but heavier (what the sledge and the rope feel), `R` how far out the sledge is, `pa`, `pw` the pole's angle and speed (as `a`, `w` till the rope is off it), `a0`, `R0` where the winding began, `turn` how far
    // round it has gone, `laps` whole turns, `touch` s.t when he last pushed, `till` when it sinks, `got` foes struck, `ride` scooped up, `go` where the rope will snap, `sx`, `sy`, `ux`, `uy`, `d` the sledge flying: whence, whither, how far
    public sealed partial class Krs
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, stT = double.NaN, a = double.NaN, w = double.NaN, v = double.NaN, R = double.NaN, pa = double.NaN, pw = double.NaN, a0 = double.NaN, R0 = double.NaN, turn = double.NaN, laps = double.NaN, touch = double.NaN, till = double.NaN, got = double.NaN, ride = double.NaN, go = double.NaN, sx = double.NaN, sy = double.NaN, ux = double.NaN, uy = double.NaN, d = double.NaN, seed = double.NaN;
        public string st;
        public List<KrsRing> air;   // bread rings on their way
        public bool prize;
    }
    public sealed partial class KrsRing { public double x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; }
    // s.sph (Каменный сфинкс): `x`, `y` the middle of its base; `st` up, ask, yes, no, bow, gone; `q` which riddle, `opts` the kinds on the slabs, `right` the answer, `pick` which slab
    // (-1: none yet), `had` the riddles it has asked, `on` the slab he stands on (-1), `fill` s he has, `off` the slab he must step off first (-1), `got` right answers, `at` when it next
    // slows them, `px`, `py` where the paw comes down
    public sealed partial class Sphinx
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, stT = double.NaN, right = double.NaN, pick = double.NaN, on = double.NaN, fill = double.NaN, off = double.NaN, got = double.NaN, at = double.NaN, px = double.NaN, py = double.NaN, seed = double.NaN;
        public string st, q;
        public List<string> opts, had;
        public bool struck, prize;
    }
    // s.swn (Царевна-лягушка): `st` sit, turn, dance, bow, gone; `x`, `y` the foot of her pad, `ax`, `ay` the arrow, `px`, `py` where it was shot from; `down` it has struck,
    // `has` he carries it; `bt` s into the beat, `step` the waves done, `side` -1 left, 1 right, 0 not yet settled, `last` the one before. Her lakes slow whoever walks in every `at`; a
    // flock flies from `x`, `y` along `ux`, `uy`, `hit` the ids of those it has struck
    public sealed partial class Swn
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, ax = double.NaN, ay = double.NaN, px = double.NaN, py = double.NaN, t = double.NaN, stT = double.NaN, bt = double.NaN, step = double.NaN, side = double.NaN, last = double.NaN, hits = double.NaN, seed = double.NaN;
        public string st, prize;
        public bool down, has, @lock;
    }
    public sealed partial class SwnLake { public double x = double.NaN, y = double.NaN, t = double.NaN, seed = double.NaN, at = double.NaN; }
    public sealed partial class SwnFlock { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, t = double.NaN, n = double.NaN; public List<double> hit; }
    // s.anv (Небесная кузня): `st` up, thanks, gone; `hx`, `hy` the hammer's shadow, `bt` how far into the beat, `lock` it stands still, `at` s since the last blow (at `lx`, `ly`, `good`
    // on the iron); `step` blows on the iron, `left` blows still to come in thanks, `tx`, `ty` where the next of them goes
    // s.nail: the hammer has driven him into the ash there, `t` s ago
    public sealed partial class Nail { public double t = double.NaN, x = double.NaN, y = double.NaN; }
    public sealed partial class Anvil
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN;
        public string st, prize;
        public double stT = double.NaN, hx = double.NaN, hy = double.NaN, bt = double.NaN, at = double.NaN, lx = double.NaN, ly = double.NaN, step = double.NaN, left = double.NaN, tx = double.NaN, ty = double.NaN, kills = double.NaN, seed = double.NaN;
        public bool @lock, good;
    }
    // s.saw (Подкидная доска): `st` up, gone; `side` which end is down (1 the right one), `sl` s since it was last slammed, `pow` how hard, `was` how many
    // flew then; `seat` the ids of those who sit; `on` how many; `bait` what draws them. e.sawFly: from where to where, how long, how hard, how many eighths it turns
    public sealed partial class Seesaw
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN;
        public string st, prize;
        public double stT = double.NaN, side = double.NaN, sl = double.NaN, pow = double.NaN;
        public List<double> seat;
        public double on = double.NaN, was = double.NaN, thrown = double.NaN, kills = double.NaN, flips = double.NaN, seed = double.NaN;
        public SawBait bait;
    }
    public sealed partial class SawBait : LureSpot { public bool saw; }
    public sealed partial class SawFly { public double t = double.NaN, air = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, pow = double.NaN, spin = double.NaN; }
    // s.samovar (Самовар): `st` cold, whistle, boil, tea, gone; `a` the bearing of its first jet; `cones` round it
    public sealed partial class Samovar
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN;
        public string st;
        public double stT = double.NaN;
        public List<SamCone> cones;
        public double fed = double.NaN, a = double.NaN, tick = double.NaN, hits = double.NaN, kills = double.NaN, seed = double.NaN;
    }
    // a pine cone by the samovar: `ft` s in the air, −1 while it lies; `hx, hy` from where the hero threw it
    public sealed partial class SamCone
    {
        public double x = double.NaN, y = double.NaN, ft = double.NaN, hx = double.NaN, hy = double.NaN;
    }

    // s.sundew (Росянка): `prey` whom it leans to (−1 the hero, else a foe's id), `tx, ty` and `meal` where it last snapped and
    // the sprite of whom it swallowed there, `end` bloom or wither
    public sealed partial class Sundew
    {
        public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, cd = double.NaN, ate = double.NaN, xp = double.NaN;
        public double onHero = double.NaN, prey = double.NaN, snapAt = double.NaN, tx = double.NaN, ty = double.NaN;
        public string meal;
        public bool flip;
        public string end;
        public double endT = double.NaN, seed = double.NaN;
    }

    // s.sail
    public sealed partial class Sail
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double a = double.NaN;
        public double t = double.NaN;
        public bool ride;
        public double rt = double.NaN;
        public double rams = double.NaN;
        public double kills = double.NaN;
        public string end;
        public double endT = double.NaN;
        public double seed = double.NaN;
    }

    // s.plough (Обережная борозда): where it stands (or trails), which way it is pulled, how long it waited, held and for how long,
    // the furrow it has cut, rings closed and foes they felled, how it ended ("gone" or "dust") and how long ago
    public sealed partial class LShade
    {
        public double n = double.NaN, a0 = double.NaN, dir = double.NaN, t = double.NaN, held = double.NaN, endT = double.NaN;
        public bool end;
    }
    public sealed class ShadeLn { public double x, y, ux, uy, L, k, w0, w1; }
    public sealed partial class Plough
    {
        public double n = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double a = double.NaN;
        public double t = double.NaN;
        public bool held;
        public double ht = double.NaN;
        public List<FurrowPt> pts;
        public double rings = double.NaN;
        public double kills = double.NaN;
        public string end;
        public double endT = double.NaN;
        public double seed = double.NaN;
    }
    public sealed partial class FurrowPt
    {
        public double x = double.NaN;
        public double y = double.NaN;
    }

    // s.funnel
    public sealed partial class Funnel
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double seed = double.NaN;
        public double ev = double.NaN;
    }

    // s.herd
    public sealed partial class Herd
    {
        public double id = double.NaN;
        public double y = double.NaN;
        public double dir = double.NaN;
        public double go = double.NaN;
        public List<HerdDeer> deer;
        public bool hit;
        public double x0 = double.NaN;
        public double x1 = double.NaN;
    }

    // s.aval
    public sealed partial class Aval
    {
        public double id = double.NaN;
        public double t = double.NaN;
        public double x0 = double.NaN;
        public double x1 = double.NaN;
        public double y0 = double.NaN;
        public double y1 = double.NaN;
        public List<AvalCrag> crags;
        public double wy = double.NaN;
        public bool hit;
        public double hitT = double.NaN;
        public double ev = double.NaN;
    }

    // s.rift
    public sealed partial class Rift
    {
        public double id = double.NaN;
        public double t = double.NaN;
        public List<double[] /*num*/> pts;
        public double from = double.NaN;
        public bool hit;
        public bool open;
        public double acc = double.NaN;
        public double kills = double.NaN;
    }

    // w.swing of the war hammer
    public sealed class HammerSwing
    {
        public double t, a;
        public bool hit;
    }

    // geyserPhase(v): where a vent is in its round
    public sealed class GeyserPhase
    {
        public double k, q;
        public bool tell, blow;
    }

    // s.vanka: Ванька-встанька: st hop → sway → bow; where he hopped from, which way he leans and how far, how far through the swing, swings of the whirl left
    public sealed partial class LapBall { public double id = double.NaN, of = double.NaN, t = double.NaN, dur = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, x = double.NaN, y = double.NaN, n = double.NaN, to = double.NaN, dmg = double.NaN; public string st, by; public System.Collections.Generic.List<double> hit; public bool gone; }   // Элита с лаптой: a ball: whose, t of dur s, from, to, where now, how often he has batted it back, the next foe it glances to, those it has struck
    public sealed partial class Doors { public double id = double.NaN, of = double.NaN, ax = double.NaN, ay = double.NaN, bx = double.NaN, by = double.NaN, t = double.NaN, k = double.NaN, cd = double.NaN, n = double.NaN; public bool open, gone; }   // Элита-привратница: a pair of doors: whose, where (a: they go in, b: they come out), its age, knocks but one, s till the next one in, how many went in
    public sealed partial class StlFoot { public double x = double.NaN, y = double.NaN; }   // Элита на ходулях: one of her stilts
    public sealed partial class ThbGame { public double id = double.NaN, of = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, k = double.NaN, a = double.NaN, b = double.NaN, last = double.NaN; public string st; public System.Collections.Generic.List<double> hit; public System.Collections.Generic.List<ThbCup> cups; public bool gone; }   // Элита-напёрсточница: a game: whose, st drop | mix | ask | hop, t s in it, the middle of the row, trades made, the places now trading, which pair traded last, those struck
    public sealed partial class ThbCup { public double x = double.NaN, y = double.NaN, who = double.NaN, n = double.NaN, t = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN; public bool her; }   // …and a thimble: who sits under it, bounds left, s in this one, from, to
    public sealed partial class Husk { public double id = double.NaN, x = double.NaN, y = double.NaN, lv = double.NaN, t = double.NaN, of = double.NaN, xp = double.NaN, who = double.NaN; public bool gone; }   // Элита-матрёшка: an empty shell of hers
    public sealed partial class HuskBurst { public double x = double.NaN, y = double.NaN, lv = double.NaN, t = double.NaN, id = double.NaN; public string how; public bool gone; }   // …and one about to fly to splinters
    public sealed partial class Vanka : LureSpot
    {
        public string st;
        public double id = double.NaN, t = double.NaN, x0 = double.NaN, y0 = double.NaN, ux = double.NaN, uy = double.NaN, a = double.NaN, ph = double.NaN, n = double.NaN, felled = double.NaN, spin = double.NaN, rest = double.NaN;
        public bool hit, gone;
    }

    // s.beads: Стеклянные бусы: c the colour, t s on the ground, n feet that slipped on it, d how far it has rolled
    public sealed partial class Bead { public double id = double.NaN, c = double.NaN, x = double.NaN, y = double.NaN, vx = double.NaN, vy = double.NaN, t = double.NaN, n = double.NaN, d = double.NaN; }

    // s.tale: Сказочница: k wolf | owl | hare; how long it has been out, beats done, a shadow's bite; the wolf: which way and how far, where to next; the hare: its hop
    public sealed partial class Tale : LureSpot
    {
        public string k;
        public double id = double.NaN, t = double.NaN, n = double.NaN, dmg = double.NaN, a = double.NaN, d = double.NaN, toA = double.NaN, toD = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN;
    }

    // s.odd: «Чёт и нечет»: st roll → warn → burn; the two dice, which tiles (0 suns, 1 moons), a double's second fire to come, s of warning
    public sealed partial class OddRoll
    {
        public string st;
        public double t = double.NaN, a = double.NaN, b = double.NaN, k = double.NaN, warn = double.NaN, beat = double.NaN;
        public bool more, hit;
    }

    // s.grief: «Горе верёвочкой»: st lie → haul → neck or spin; s in it, where, how long the rope is, rad he has turned one way, the way he ran a
    // step ago, s without a turn; the whirl: where it began, which way round, how near it had been let, the rope then, foes struck
    public sealed partial class Grief
    {
        public string st;
        public bool on;
        public double t = double.NaN, x = double.NaN, y = double.NaN, rope = double.NaN, acc = double.NaN, pa = double.NaN, idle = double.NaN, a = double.NaN, dir = double.NaN, k = double.NaN, r0 = double.NaN, hit = double.NaN;
    }
    // s.apart: «Душа нараспашку»: st open → out; which side of the line it is, the line, the height the sparks hang from, the sparks {how far
    // from the line, how high, when taken}, how many it has, when it had them all, s till the next bite of the cold; the soul itself, a bait
    public sealed partial class Apart
    {
        public string st;
        public double t = double.NaN, side = double.NaN, x = double.NaN, y = double.NaN, got = double.NaN, all = double.NaN, tick = double.NaN;
        public List<ApartMark> marks;
        public Soul soul;
    }
    public sealed partial class ApartMark { public double a = double.NaN, b = double.NaN, at = double.NaN; }
    public sealed partial class Soul : LureSpot { }

    // s.pnk: «Займи пенёк»: what is on, s in that, the middle, which round, where the first dancer is and the first stump, which way round, how long the tune is, the last note, which stump is his; the stumps (by: 0 free, -1 his, else the id of who sits there; bk when it kicked), ids of the dancers
    public sealed partial class StumpGame { public string st; public List<Stump> S; public List<double> L; public bool gone; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, r = double.NaN, a = double.NaN, b = double.NaN, sg = double.NaN, T = double.NaN, i = double.NaN, sit = double.NaN; }
    public sealed partial class Stump { public double x = double.NaN, y = double.NaN, by = double.NaN, bk = double.NaN; }
    // s.wrm: «Холодно — горячо»: a search: what is on, s in that, where the stone lies, how warm he is and was a moment ago, in which band, s till the next tick, his footprints (x, y, warmth of each in a row), where the last one is, which word was said last, s since
    public sealed partial class WarmSearch { public string st; public List<double> L; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, q = double.NaN, p = double.NaN, b = double.NaN, k = double.NaN, lx = double.NaN, ly = double.NaN, w = double.NaN, wt = double.NaN; }
    // s.knt: «Кто кого перетянет»: a bout: what is on, s in that, the puddle, which way he is from it and which way they are, how far his end of the rope lets him go, the ids of those on it, heaves so far, how many came, what this heave is worth
    public sealed partial class KntBout { public double id = double.NaN; public string st; public double t = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, b = double.NaN, A = double.NaN; public List<double> L; public double n = double.NaN, m = double.NaN, d = double.NaN; }
    // s.cuf: «Цу-е-фа»: a round: what is on, s in that, his sign, points, how many he needs, which way the hand flicks, it has, where he was then
    public sealed partial class CufRound { public double id = double.NaN; public string st; public double t = double.NaN, k = double.NaN, n = double.NaN, need = double.NaN, a = double.NaN, hit = double.NaN, x = double.NaN, y = double.NaN; }
    // s.hdg: «Живая изгородь»: the maze: its corner, the hedges that lie across and those that stand upright, the ways out, how far each cell is from the hero's, that cell, whether it has stirred, foes the thorns have found
    public sealed partial class Hedge { public double id = double.NaN; public string st; public double t = double.NaN, x0 = double.NaN, y0 = double.NaN; public List<double> H, V; public List<HdgWay> ex; public List<double> D; public double c = double.NaN; public bool said; public double n = double.NaN; }
    public sealed partial class HdgWay { public double i = double.NaN, j = double.NaN, d = double.NaN; }
    // s.vlt: «Чехарда»: the row of leapers, its order, the way it goes, where its front is, leaps made, s till the next, whether they can turn no more, whether they have gone by him
    public sealed partial class Vault { public double id = double.NaN; public string st; public double t = double.NaN; public List<double> L; public double ux = double.NaN, uy = double.NaN, hx = double.NaN, hy = double.NaN, n = double.NaN, next = double.NaN; public bool @lock, miss; }
    // s.spud, s.spudBits: «Горячая картошка»: where it is and in whose hands, the throw it is in; a piece of it on the ground
    public sealed partial class Spud { public string st; public double t = double.NaN, left = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, who = double.NaN, to = double.NaN, given = double.NaN, n = double.NaN; }
    public sealed partial class SpudBit { public double x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, t = double.NaN; }
    // s.chmP, s.chmIn: «Пропасть за спиной»: a mark of his foot (s since he left it, if he has), the crystals that went down there; his own fall
    public sealed partial class ChasmMark { public double n = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; public bool go, open; public List<Gem> gems; }
    public sealed partial class ChasmFall { public double t = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN; }

    // s.giant: «Спящий великан»: st warn → lean → doze; which way the ground leans, how hard, a point of the gully's middle line
    public sealed partial class Giant
    {
        public string st;
        public double t = double.NaN, a = double.NaN, k = double.NaN, x = double.NaN, y = double.NaN, n = double.NaN;
        public bool set;
    }

    // s.belt: «Дырявый пояс»: st slip → fall → lie → home; the weapon, its slot
    public sealed partial class Belt : LureSpot
    {
        public string st;
        public double t = double.NaN, i = double.NaN, x0 = double.NaN, y0 = double.NaN;
        public Weapon w;
        public bool gaped;
    }

    // s.stare
    public sealed partial class Stare
    {
        public string st;
        public double t = double.NaN, x = double.NaN, y = double.NaN, beat = double.NaN, cd = double.NaN;
        public bool seen, lost;
    }

    // s.swap
    public sealed partial class Swap
    {
        public double by = double.NaN;
        public double x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN;
        public double t = double.NaN;
    }

    // s.shackle
    public sealed partial class Shackle
    {
        public double by = double.NaN;
        public double L = double.NaN;
        public double t = double.NaN;
        public bool taut;
        public double tautT = double.NaN;
        public double age = double.NaN;
        public double dust = double.NaN;
    }

    // s.thunder
    public sealed partial class Thunder
    {
        public double id = double.NaN;
        public double t = double.NaN;
        public List<ThunderBolt> bolts;
        public JsMap<ThunderCell> cells;
        public List<string> front;
        public double acc = double.NaN;
        public double heat = double.NaN;
        public double next = double.NaN;
        public bool hit;
        public double kills = double.NaN;
        public double @out = double.NaN;
    }

    // s.hurtFrom
    public sealed partial class HurtFrom
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
    }

    // s.heel
    public sealed partial class Heel
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double age = double.NaN;
        public double face = double.NaN;
        public bool moving;
    }

    // s.weapons[].swing
    public sealed partial class WeaponSwing
    {
        public double t = double.NaN;
        public double a = double.NaN;
        public bool hit;
    }

    // s.projectiles[]
    public sealed partial class Shot : LureSpot
    {
        public double a0 = double.NaN;   // a whirling axe's start angle
        public double chipT = double.NaN;   // a beckoning idol's chip-spark timer
        public double leechT = double.NaN;  // last time a leeching shot healed
        public bool ally;                   // an arrow of the Пленный стрелок
        public string kind;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double dmg = double.NaN;
        public double pierce = double.NaN;
        public double life = double.NaN;
        public HashSet<double> hit;
        public double kb = double.NaN;
        public double homing = double.NaN;
        public bool star;
        public double seek = double.NaN;
        public string src;
        public double tx = double.NaN;
        public double ty = double.NaN;
        public double slow = double.NaN;
        public double size = double.NaN;
        public double sp0 = double.NaN;
        public double dmg0 = double.NaN;
        public double edge = double.NaN;
        public double maxLife = double.NaN;
        public double rot = double.NaN;
        public double spin = double.NaN;
        public Dictionary<double, double> hitT;
        public double glances = double.NaN;
        public double flash = double.NaN;
        public double mirror = double.NaN;
        public bool pearl;
        public bool big;
        public double acc = double.NaN;
        public double vmax = double.NaN;
        public bool back;
        public double vacuum = double.NaN;
        public bool lagSeen;
        public bool lag;
        public double g = double.NaN;
        public double speed = double.NaN;
        public Foe target;
        public double bounces = double.NaN;
        public double hop = double.NaN;
        public double ramp = double.NaN;
        public bool lucky;
        public double root = double.NaN;
        public double leech = double.NaN;
        public double seed = double.NaN;
        public bool lagged;
        public double R = double.NaN;
        public double arm = double.NaN;
        public double armMax = double.NaN;
        public double charges = double.NaN;
        public double rearm = double.NaN;
        public bool gold;
        public double born = double.NaN;
        public double fuse = double.NaN;
        public double tempered = double.NaN;
        public double burn = double.NaN;
        public double tick = double.NaN;
        public bool lagFree;
        public double fan = double.NaN;
        public double dartPierce = double.NaN;
        public double rate = double.NaN;
        public double range = double.NaN;
        public double age = double.NaN;
        public double shot = double.NaN;
        public bool lure;
        public double ox = double.NaN;
        public double oy = double.NaN;
        public double tier = double.NaN;    // Гранёный венец: the shard's colour, its life at the start, whether its kills send their crystals home
        public double life0 = double.NaN;
        public double home = double.NaN;
        public double split = double.NaN;   // Княжна: how many splinters it bursts into when it fells a foe; whether it is one
        public double kid = double.NaN;
        // Перекати-поле: its first size, how much wider and harder it grows a foe, up to how many, how much slower; the foes it
        // took; how fast it turns to the foe ahead and when it looks again; its thorns; the young bushes it lets go (Суховей)
        public double r0 = double.NaN, grow = double.NaN, gain = double.NaN, cap = double.NaN, drag = double.NaN, n = double.NaN, turn = double.NaN, scan = double.NaN;
        public double burst = double.NaN, burstPer = double.NaN, spray = double.NaN, splitMin = double.NaN, splitA = double.NaN, splitR = double.NaN, splitLife = double.NaN;
        public bool young;
        // Гномий бурав: what it is doing ("fly", "bore", "thru", "home") and at whom; its spin (at most `top`, seconds bored),
        // how long in this foe (and at most), its blow timer; its way; how far on it bursts out (and how hard); the spin it
        // keeps; whether it never pulls out; its time out; the foes it felled
        public string st;
        public double tid = double.NaN, top = double.NaN, spun = double.NaN, held = double.NaN, hold = double.NaN, tk = double.NaN, ux = double.NaN, uy = double.NaN;
        public double through = double.NaN, thru = double.NaN, left = double.NaN, carry = double.NaN, time = double.NaN, felled = double.NaN;
        public bool stay;
    }

    // s.gems[]
    public sealed partial class Gem : Loot
    {
        public double v = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double born = double.NaN;
        public double gait = double.NaN, breath = double.NaN, pant = double.NaN; public bool run;   // «Пугливые кристаллы»: its own pace and sway, s of breath left, s it still pants, running this step
        public bool raven;
        public bool spat;
        public bool gone;
        public bool spent;   // Россыпь: it flared already
    }

    // s.fx[]
    // a burning tuft a hay rick flung, on its way to where it falls
    public sealed partial class Ember
    {
        public double x = double.NaN, y = double.NaN, tx = double.NaN, ty = double.NaN, t = double.NaN;
    }

    public sealed partial class Fx
    {
        public bool six;   // ermmarks: all three gave 6,0
        public double g = double.NaN;   // emlflat: to which side it was thrown
        public bool hex;   // Осечка: a frost hex's burst (else a goblin's or an imp's)
        public bool own;   // rshdust: he shook it himself
        public double z = double.NaN;   // eglaway: how high the eagle was
        public double ax = double.NaN, ay = double.NaN;   // anvhit: where the anvil stands
        public double spot = double.NaN;   // Репейная элита: where on the hero the burr that fell off sat
        public bool all;   // vankaslap: all round him, not one side
        public double x1 = double.NaN, y1 = double.NaN;   // mntpull: where she stood when it was pulled off her
        public bool last; public double sd = double.NaN;   // solokick: the last kick of the dance, which leg
        public double rx = double.NaN, ry = double.NaN;   // Тонкий лёд: the sheet that broke
        public double h = double.NaN;   // Леший: how tall he was at that step
        public double d = double.NaN, w = double.NaN;   // domslam: how long the fallen slab is, half its width
        public double q = double.NaN;   // skpdrop: how far round the rope was
        public double lv = double.NaN;
        public double dir = double.NaN;   // toyburst: which way round she was wound
        public bool starve;
        public string icon;
        public string id;   // beltgrab: the weapon snatched up
        public string type;
        public bool up;   // sewcut: the thread was snapped by the pull
        public string kind;   // packdrop: what the bundle held
        public List<FurrowPt> pts;   // furrowring: the ring the furrow closed
        public double x = double.NaN;
        public double y = double.NaN;
        public double v = double.NaN;
        public bool crit;
        public bool ward;
        public bool charm;
        public bool bound;
        public bool plate;
        public bool jolt;
        public double t = double.NaN;
        public double life = double.NaN;
        public string how;
        public bool apart;   // die: a knight fell apart, his helmet rolled aside
        public string sprite;
        public bool flip;
        public bool elite;
        public double r = double.NaN;
        public double flat = double.NaN;    // Аркан: the landing ring's squash
        public double vx = double.NaN;
        public double vy = double.NaN;
        public string c;
        public double face = double.NaN;
        public double seed = double.NaN;
        public bool deep;
        public double foe = double.NaN;     // the foe's id
        [JsName("foe")] public bool foeHit; // quarrelhit: the bolt struck a foe
        public bool tick;
        public double hot = double.NaN;
        public bool gold;
        public double a = double.NaN;
        public bool big;
        [JsName("big")] public double bigN = double.NaN;   // flailhit: how hard
        public double r0 = double.NaN;
        public double n = double.NaN;
        public double tier = double.NaN;
        public string trait;
        public double hop = double.NaN;
        public bool hit;
        public string by;
        public double nx = double.NaN;
        public double ny = double.NaN;
        public bool arrow;
        public bool full;
        public double ex = double.NaN;
        public double ey = double.NaN;
        public bool dark;
        public bool moon;
        public double tx = double.NaN;
        public double ty = double.NaN;
        public bool phx;
        public double dx = double.NaN;
        public double dy = double.NaN;
        public double side = double.NaN;
        public bool wet;   // skate: rings on the mire
        public bool pearl;
        public bool snow;
        public double arc = double.NaN;
        public bool ring;
        public bool dragon;
        public bool heart;
        public bool dig;
        public bool smoke;
        public bool omen;
        public double fromX = double.NaN;
        public double fromY = double.NaN;
        public bool evo;
        public bool safe;
        public bool rage;
        public double ux = double.NaN;
        public double uy = double.NaN;
        public double heat = double.NaN;
        public bool sand;
        public bool fire;
        public double x2 = double.NaN;
        public double y2 = double.NaN;
        public bool heal;
        public double k = double.NaN;
        public double len = double.NaN;   // Цапля: how far the beak struck
    }

    // s.weapons[].wells[]
    public sealed partial class WeaponWell
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double R = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double tick = double.NaN;
        public double spin = double.NaN;
    }

    // s.pickups[]
    public sealed partial class Pickup : Loot
    {
        public string kind;
        public double v = double.NaN;
        public double life = double.NaN;
        public double maxLife = double.NaN;
        public bool big;
    }

    // s.hazards[]
    public sealed partial class Hazard
    {
        public bool over;   // Леший: it has flown over him
        public string kind;
        public double x = double.NaN;
        public double y = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double h0 = double.NaN;
        public double ux = double.NaN;
        public double uy = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double r = double.NaN;
        public double dmg = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double hop = double.NaN;
        public string by;
        public double seed = double.NaN;
        public bool dead;
        public bool quill;
        public bool glass;   // Передразница: a splinter of rose quartz
        public double dx = double.NaN;
        public double dy = double.NaN;
        public double len = double.NaN;
        public double speed = double.NaN;
        public double warn = double.NaN;
        public double up = double.NaN;
        public double hold = double.NaN;
        public bool arrow;
        public bool close;
        public bool grazed;
        public double ox = double.NaN;
        public double oy = double.NaN;
        public double foeDmg = double.NaN;
        public double kb = double.NaN;
        public double from = double.NaN;
        public List<double> hit;            // ids already struck
        public double a0 = double.NaN, a = double.NaN, dir = double.NaN;   // Горнодув's jet: first edge, angle now, which way it turns
        public bool drop;   // Водомерка's spray
        public bool veiled;   // Туманная вуаль: slowed in the hero's mist
        public bool hitHero;
        [JsName("hit")] public bool hitB;   // struck the hero already
        public bool struck;
        public double slow = double.NaN;
        public EnemyDefNumb numb;
        public EnemyDefRangedStick stick;   // Мёртвый стрелок: the arrow sticks in the first foe on its line
        public double crush = double.NaN;
        public bool sap;
        public bool lit;
        public double trip = double.NaN;
        public double R = double.NaN;
        public double off = double.NaN;
        public double n = double.NaN;
        public double gw = double.NaN;
        public double band = double.NaN;
        public bool slip;
        public bool trail;
        public bool safe;
        public string mode;
        public bool sprung;
        // Солнцелов's spot of sunlight: its pace, how long the hero's feet have stood in it, the burn and singe clocks,
        // the next scorch mark, when it began to go out (-1 while it burns)
        public double v = double.NaN;
        public double inT = double.NaN;
        public double tick = double.NaN;
        public double ftick = double.NaN;
        public double scorch = double.NaN;
        public double @out = double.NaN;
        public double src = double.NaN, fly = double.NaN; public bool lay;   // Репейная элита's burr: its elite, how long it flies, lying where it fell
        public double hurt = double.NaN, foe = double.NaN, burn = double.NaN;   // Огнёвка's flare: to the hero, to foes, their smoulder a tick
        public double ax = double.NaN, ay = double.NaN, side = double.NaN, ex = double.NaN, ey = double.NaN;   // Жница's sickle: its loop's tip, which way it goes round, her hand
    }

    // s.thunder.bolts[]
    public sealed partial class ThunderBolt
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double at = double.NaN;
        public bool hit;
        public double R = double.NaN;
    }

    // s.herd.deer[]
    public sealed partial class HerdDeer
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double ph = double.NaN;
    }

    // s.enemies[].links[]
    public sealed partial class FoeLink
    {
        public double id = double.NaN;
        public double t = double.NaN;
    }

    // s.weapons[].pets[]
    public sealed partial class WeaponPet
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double cd = double.NaN;
        public double tgt = double.NaN;
        public double face = double.NaN;
        public double bite = double.NaN;
        public bool run;
        public WeaponPetLeap leap;
        public double hop = double.NaN;
        public double lcd = double.NaN;
    }

    // s.weapons[].pets[].leap
    public sealed partial class WeaponPetLeap
    {
        public double id = double.NaN;
        public double k = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double tx = double.NaN;
        public double ty = double.NaN;
    }

    // s.weapons[].hares (Солнечный зайчик): its hop from x0, y0 to x1, y1
    // s.clack: how far he has run since the last blow, where he is heading (smoothed), where he was a step ago, who strikes next (0 the peasant, 1 the bear), s till
    // it can strike again, s he has been standing, when the last blow was, till when nobody can hurt him after it
    // s.comb: the wood he has thrown: where from, its middle, the way from him to the foes, half its length across that way, half its depth along it, 'fly' | 'stand' | 'fall',
    // s in that, s it will stand, foes caught, which way the trees fall (1 on along u, −1 back, 0 both ways), whether they have struck, the strawberries left
    public sealed partial class CombWood { public double id = double.NaN, x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, hl = double.NaN, dp = double.NaN, t = double.NaN, dur = double.NaN, n = double.NaN, side = double.NaN; public string st; public bool hit; public List<CombBerry> bs; }
    public sealed partial class CombBerry { public double x = double.NaN, y = double.NaN; }
    // s.mitten: the mitten he has dropped: 'toss' | 'open' | 'full' | 'fling', s in that, where it is, whence it was thrown and where to, which way its cuff looks, places taken, the ids of those in
    // it in the order they came, s till the next may crawl in or fly out, which way the last one flew, the warm dark of its cuff that draws them
    public sealed partial class MitRun { public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, dir = double.NaN, n = double.NaN, gap = double.NaN, a = double.NaN; public string st; public List<double> @in; public MitLure lure; }
    public sealed partial class MitLure : LureSpot { }
    // s.uzd (Уздечка): the ride on: 'throw' | 'come' | 'ride' | 'run', s in that, whence the bridle flies or the foe runs, which way it goes, how near a gallop, the way since the last hoofbeat, its own pace, its weight, which of three sizes,
    // s.rod (Удочка): the line out now: 'fly' | 'wait' | 'bite' | 'yank', s in that, its id, fish pulled out at this fishing, whence it flies, the float, how far he has run away from the fish, where it is from him, which way round it swims, where he was a step ago, the way he ran as he struck
    public sealed partial class RodLine { public string st; public double id = double.NaN, t = double.NaN, k = double.NaN, x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, p = double.NaN, a = double.NaN, R = double.NaN, sg = double.NaN, hx = double.NaN, hy = double.NaN, ux = double.NaN, uy = double.NaN; }
    // s.sea (Море в бутылке): the game on: 'pour' | 'wave' | 'still', s in that, how many waves have risen, whence the last one rolls and its way, how far its crest is from there, how wide to each side, foes it has met, figures touched, figures standing, how long they will stand
    public sealed partial class SeaGame { public string st; public double id = double.NaN, t = double.NaN, i = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, f = double.NaN, w = double.NaN, wet = double.NaN, n = double.NaN, left = double.NaN, hold = double.NaN; }
    // wounds it bears yet, foes trodden and kicked, s.t of the last kick and which way it went, s.t of its last wound
    public sealed partial class UzdRide { public string st; public double id = double.NaN, t = double.NaN, x0 = double.NaN, y0 = double.NaN, a = double.NaN, gal = double.NaN, way = double.NaN, q = double.NaN, w = double.NaN, big = double.NaN, hp = double.NaN, n = double.NaN, kick = double.NaN, ka = double.NaN, hit = double.NaN; }
    // s.zhm (Платок для жмурок): the game on: 'fly' | 'spin' | 'go', s in that, whence the kerchief flew, which way he feels his way and how fast, where the hero clapped last, s to the next clap, how many are caught, s his arms are closed yet, s he staggers back
    public sealed partial class ZhmGame { public string st; public double id = double.NaN, t = double.NaN, x0 = double.NaN, y0 = double.NaN, a = double.NaN, v = double.NaN, cx = double.NaN, cy = double.NaN, ct = double.NaN, n = double.NaN, hug = double.NaN, back = double.NaN; }
    // s.mol (Молодильное яблоко): the apple and those who were under it: 'fly' | 'play', s in that, whence and where to, how many are children, how many of them still are, tagged so far
    public sealed partial class MolApple { public string st; public double id = double.NaN, t = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, n = double.NaN, left = double.NaN, tag = double.NaN; }
    // s.pyt: the coin while it is away from him: 'fly' to a foe | 'hold' in its hands | 'hop' to the next head | 'back' with the change | 'home' without | 'roll' | 'lie', s in that, where it is, whence
    // and where to it flies and for how long, the id of the foe, the wound it bought off, heads struck, their ids, the glitter that draws them
    public sealed partial class PytCoin { public string st; public double t = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, air = double.NaN, e = double.NaN, w = double.NaN, n = double.NaN; public List<double> hit; public PytLure lure; }
    public sealed partial class PytLure : LureSpot { }
    // s.clew: the ball: 'roll' | 'lie' | 'back', s in that (lying: since he last wound any), where it is, which way it rolls and wants to, how far till it looks again, how far it has rolled and will,
    // the thread behind it, how much of that is gone, points he wound, health they gave, where on the thread it rolls back, its size and blow then, whom it has struck
    public sealed partial class ClewRun { public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, to = double.NaN, ask = double.NaN, run = double.NaN, goal = double.NaN, i = double.NaN, n = double.NaN, mend = double.NaN, k = double.NaN, r = double.NaN, dmg = double.NaN; public string st; public List<ClewPoint> pts; public List<double> hit; }
    public sealed partial class MantlePoint { public double x = double.NaN, y = double.NaN; }   // Элита в мантии: a point of the train
    public sealed partial class ClewPoint { public double x = double.NaN, y = double.NaN; }
    // s.bayun: where he was a step ago, how full the right and the left half of the chain at his feet are, when the last song and tale the chain has not used yet were, what he
    // did last ('song', 'tale', 'chain') and when, s till the next one, s till the chain runs, till when nobody can hurt him, the song on its way, the chain round him
    public sealed partial class BayunCat { public double x = double.NaN, sung = double.NaN, told = double.NaN, songAt = double.NaN, taleAt = double.NaN; public string act; public double at = double.NaN, rest = double.NaN, due = double.NaN, safe = double.NaN; public BynWave wave; public BynRing ring; }
    // s.div (Птичница): 'go' | 'shake' | 'rest', s in it, the string's id, the way she has come [x, y, how far she had run], how far, the goose, how many stuck, s.t of the last and of the first, till when she is quick, flown off, the middle of the ring, struck by this shake, s till the next shove
    public sealed partial class DivGoose { public string st; public double t = double.NaN, id = double.NaN, D = double.NaN, gx = double.NaN, gy = double.NaN, n = double.NaN, at = double.NaN, since = double.NaN, go = double.NaN, k = double.NaN, cx = double.NaN, cy = double.NaN, hit = double.NaN, el = double.NaN; public bool mv; public System.Collections.Generic.List<double[]> T; }
    // s.scp (Пострел): pairs so far towards the next row, s.t of the last one, till when he is quick, the row is due but there are too few of them, where he was a step ago
    public sealed partial class Scamp { public double n = double.NaN, at = double.NaN, go = double.NaN, px = double.NaN, py = double.NaN; public bool set; }
    // s.scpRow, the «ручеёк»: id, s in it, where he was, where to, pairs, how many he has run through, when the last one, how far he has got, felled in it
    public sealed partial class ScpRow { public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, n = double.NaN, past = double.NaN, last = double.NaN, far = double.NaN, hit = double.NaN; }
    // s.lsh (Леший): how tall he is, 0…1, which of the sizes that is, since when, foes counted, s with nobody near but one at most, lower than the grass now, the way since the last step, which foot, s.t of the last step, where it
    // fell, where he was a step ago, id of the last step, the last hoot, till when they walk round him, which way round
    public sealed partial class Leshy { public double h = double.NaN, sz = double.NaN, szAt = double.NaN, n = double.NaN, low = double.NaN, way = double.NaN, foot = double.NaN, at = double.NaN, fx = double.NaN, fy = double.NaN, px = double.NaN, py = double.NaN, id = double.NaN, hoot = double.NaN, led = double.NaN, dir = double.NaN; public bool small; }
    // s.crk (Горшеня): how much of the next pot is made, s it takes, the last of its stages told of, whether he is under it, which time, for how long, raps on it, the last one, from where, s he stays at least, where the stick
    // asks to go, h.hurt a step ago, the last burst, till when nobody can hurt him, till when he is brisk; a sherd: the way it flies, how far it has, its blow, its number, foes met, which of the three, its turn
    public sealed partial class Crock { public double k = double.NaN, need = double.NaN, st = double.NaN, on = double.NaN, id = double.NaN, t = double.NaN, n = double.NaN, at = double.NaN, ra = double.NaN, least = double.NaN, wx = double.NaN, wy = double.NaN, hurt = double.NaN, from = double.NaN, safe = double.NaN, go = double.NaN; }
    public sealed partial class PhoBox { public string st; public double id = double.NaN, of = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, fx = double.NaN, fy = double.NaN, hx = double.NaN, hy = double.NaN, vx = double.NaN, vy = double.NaN, n = double.NaN, k = double.NaN; public bool me, he, sm, own, gone; }   // Элита-светописец: whose box, where, what it is at and s of it left, where its frame is, the hero a step ago and how fast he goes, pictures taken, faces in the frame; she is in it herself, the hero is, they have smiled, it is by itself
    public sealed partial class GspLine { public List<double> L, hum, sd, at; public double id = double.NaN, of = double.NaN, i = double.NaN, q = double.NaN, t = double.NaN, k = double.NaN, g = double.NaN, sx = double.NaN, sy = double.NaN, n = double.NaN, bad = double.NaN; public bool gone; }   // Элита-сплетница: ids of those on the thread, s the thread to each hums yet, on which side of it the hero was, where each was; to which of them the word runs, 0..1 of the way, s since she whispered (below 0 the cans go round yet), how many times garbled, at whose thread last, whence it runs, who heard it, of them wrong
    public sealed partial class WepPud { public double id = double.NaN, of = double.NaN, n = double.NaN, x = double.NaN, y = double.NaN, sx = double.NaN, sy = double.NaN, t = double.NaN; public bool gone; }   // Элита-несмеяна: a tear: whose, which of them, where it lies, whence it flew, s since it came down (below 0 it flies yet)
    public sealed partial class BrsMan { public double id = double.NaN, of = double.NaN, n = double.NaN, k = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN; public bool gone; }   // Элита-рисовальщица: a little man on the ground: whose, which of hers, its colour, s since the brush began it (below 0 it waits its turn)
    public sealed partial class CrkBit { public double x = double.NaN, y = double.NaN, a = double.NaN, d = double.NaN, dmg = double.NaN, leg = double.NaN, n = double.NaN, k = double.NaN, roll = double.NaN; }
    // s.kol (Колобок): lines of his song so far, more of them waiting for their beat, when the last one came, when he last rolled or rested, h.hurt and s.dodges a step ago, the roll he is in,
    // when the last one ended, till when nobody can hurt him; the roll: its id, how long, where to, s without steering, foes struck
    public sealed partial class Kol { public double n = double.NaN, q = double.NaN, at = double.NaN, cut = double.NaN, hurt = double.NaN, dod = double.NaN, from = double.NaN, safe = double.NaN; public KolRoll R; }
    public sealed partial class KolRoll { public double id = double.NaN, t = double.NaN, a = double.NaN, @lock = double.NaN, hit = double.NaN; }
    // s.pave (Китоврас): where he was a step ago, his line (smoothed), how far straight along it, how long he has been standing, when the last road began, till when nobody can hurt him; road: which one,
    // 'run' | 'blow' | 'fade', how long, where it begins and goes, how far laid, how far along it he is, hoofbeats, foes struck
    public sealed partial class PaveWay { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, run = double.NaN, idle = double.NaN, from = double.NaN, safe = double.NaN; public PaveRoad road; }
    public sealed partial class PaveRoad { public double n = double.NaN; public string ph; public double t = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, laid = double.NaN, at = double.NaN, step = double.NaN, hit = double.NaN; }
    public sealed partial class BynWave { public double n = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, t = double.NaN, R = double.NaN; }
    public sealed partial class BynRing { public double t = double.NaN, n = double.NaN; }
    // s.goat: how far she has run since the last sharp turn or butt, where she is heading (smoothed), where she was a step ago, s till she can butt again, s she has been
    // standing, when the last butt was, till when nobody can hurt her after it, butts in a row, s till the last beat of her stamping
    public sealed partial class GoatRun { public double run = double.NaN, ux = double.NaN, uy = double.NaN, x = double.NaN, y = double.NaN, rest = double.NaN, idle = double.NaN, at = double.NaN, safe = double.NaN, row = double.NaN, hoof = double.NaN; }
    public sealed partial class ClackToy { public double run = double.NaN, ux = double.NaN, uy = double.NaN, x = double.NaN, y = double.NaN, side = double.NaN, rest = double.NaN, idle = double.NaN, at = double.NaN, safe = double.NaN; }
    // s.gild: s since she turned, foes gilded, where, the last points of her way (x, y, x, y…)
    public sealed partial class GildSnake { public double t = double.NaN, n = double.NaN, x0 = double.NaN, y0 = double.NaN; public List<double> way; }
    // s.gildQ: a golden foe felled, s till it flies to pieces, how hard they strike
    public sealed partial class GildPiece { public double x = double.NaN, y = double.NaN, t = double.NaN, dmg = double.NaN; }
    // w.bow: s since the last shot, the line he runs along, how far the string is drawn (0 … 1), s since it was drawn to the full, which way he would shoot now, s till he looks round again.
    // w.arrows: 'fly' | 'stuck' | 'home' | 'gone', s in that, where, which way, how far it has flown, how far it will, half its width, how far the string was drawn, at the gleam (0 | 1), the
    // blow, the push, how many foes it goes through yet, how many it has struck
    // Ухват: st 'rest' | 'jab' | 'hold', t s in that, id the number of the jab, a which way it points, v how fast it turns (rad/s), L how far its horns are from him, n foes on it, full s since there was no more room,
    // hx, hy where he was a step ago
    // Чистый лист: st 'rest' | 'fold', t s in it, left sheets still to come, a the way he was heading when last seen going (99: not yet), mv s of this fold he was going, trn how far he has turned (signed), set which figures of the three he has (1 a plane, 2 a pinwheel, 4 a crane), big 1: the next sheet is a big one, F the figures, D the doves, B the boats
    public sealed partial class PaperState { public string st; public double t = double.NaN, left = double.NaN, a = double.NaN, mv = double.NaN, trn = double.NaN, set = double.NaN, big = double.NaN; public System.Collections.Generic.List<PaperFly> F = new System.Collections.Generic.List<PaperFly>(); public System.Collections.Generic.List<PaperDove> D = new System.Collections.Generic.List<PaperDove>(); public System.Collections.Generic.List<PaperBoat> B = new System.Collections.Generic.List<PaperBoat>(); }
    // one of the figures: k 0 a plane, 1 a pinwheel, 2 a crane, big, x0, y0 where it set off, a its heading, side which way it turns, leg 0 out 1 back, c s since the last blow or round, r, d the blow, n folded so far, hit: ids
    public sealed partial class PaperFly { public double id = double.NaN, k = double.NaN, big = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, a = double.NaN, side = double.NaN, leg = double.NaN, t = double.NaN, c = double.NaN, r = double.NaN, d = double.NaN, n = double.NaN; public System.Collections.Generic.List<double> hit = new System.Collections.Generic.List<double>(); }
    // who fell: n how many more it will strike, d the blow, to whom
    public sealed partial class PaperDove { public double id = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, t = double.NaN, n = double.NaN, d = double.NaN, to = double.NaN; public System.Collections.Generic.List<double> hit = new System.Collections.Generic.List<double>(); }
    // n aboard, c its colour
    public sealed partial class PaperBoat { public double id = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, t = double.NaN, n = double.NaN, c = double.NaN; public System.Collections.Generic.List<double> hit = new System.Collections.Generic.List<double>(); }
    // Сковорода: id of this stack, st 'rest' | 'fry' (it heats) | 'gap' | 'up' (a pancake is in the air), t s in that, left how many are still to toss, of how many there were, got how many of them he has caught, x0, y0 from where, x, y where the one in the air comes down, sp its spin,
    // L the lumps, S the thrown ones, D those that have come down
    public sealed partial class PanState { public string st; public double id = double.NaN, t = double.NaN, left = double.NaN, of = double.NaN, got = double.NaN, x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, sp = double.NaN; public System.Collections.Generic.List<PanLump> L = new System.Collections.Generic.List<PanLump>(); public System.Collections.Generic.List<PanFly> S = new System.Collections.Generic.List<PanFly>(); public System.Collections.Generic.List<PanDown> D = new System.Collections.Generic.List<PanDown>(); }
    // a lump: x0, y0, x, y from where to where the hop goes, t s in it, T how long it takes, left hops, d the blow, r, small, hit: ids it has gone for
    public sealed partial class PanLump { public double id = double.NaN, x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, T = double.NaN, left = double.NaN, d = double.NaN, r = double.NaN, small = double.NaN; public System.Collections.Generic.List<double> hit = new System.Collections.Generic.List<double>(); }
    // a thrown one: r its radius, d the blow, k how many in a row, full: the last of a whole stack, sun: of Масленица
    public sealed partial class PanFly { public double id = double.NaN, x0 = double.NaN, y0 = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, T = double.NaN, r = double.NaN, d = double.NaN, k = double.NaN, full = double.NaN, sun = double.NaN; }
    public sealed partial class PanDown { public double x = double.NaN, y = double.NaN, r = double.NaN, t = double.NaN, sun = double.NaN, n = double.NaN; }
    // Крестики-нолики: st 'play' | 'won' | 'tie' | 'lost' (it fades then), t s in that, x, y its middle, c a cell's side, m the nine cells, row by row: 0 empty, 1 a cross, 2 a nought, at: s.t of each mark, f how many have fallen in each, g: s.t when somebody last trod on each cross,
    // next: B.t of the rival's next nought, aim the cell he has hopped to, was the one before, hop when, out s he has been away, n games won running with this one, L the strokes, src
    public sealed partial class OxoBoard { public string st, src; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, c = double.NaN, next = double.NaN, hop = double.NaN, @out = double.NaN, n = double.NaN, aim = double.NaN, was = double.NaN; public double[] m = new double[9], at = new double[9], f = new double[9], g = new double[9]; public System.Collections.Generic.List<OxoStroke> L = new System.Collections.Generic.List<OxoStroke>(); }
    // its stroke: x, y the middle, a which way it runs, r half its length, w half its width, d the blow, from: when it starts, q how far it has run, 0 to 1, big: of the huge cross, hit: whom it has met
    public sealed partial class OxoStroke { public double x = double.NaN, y = double.NaN, a = double.NaN, r = double.NaN, w = double.NaN, d = double.NaN, from = double.NaN, q = double.NaN, big = double.NaN; public System.Collections.Generic.List<double> hit = new System.Collections.Generic.List<double>(); }
    // Решето: st 'fly' | 'hold' | 'gone', t s in that, id, x, y its middle on the ground, x0, y0 from where it flew, ox how far it has swayed aside, r, to the guardian it sits on (id), go it glides to gx, gy, n those it took, out those of them
    // fallen through, sh shakes so far, own of them his, gap till it shakes by itself, side which way it went last, at when
    public sealed partial class RshSieve { public string st, src; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, ox = double.NaN, r = double.NaN, to = double.NaN, go = double.NaN, gx = double.NaN, gy = double.NaN, n = double.NaN, @out = double.NaN, sh = double.NaN, own = double.NaN, gap = double.NaN, side = double.NaN, at = double.NaN; }
    // which way he ran, how far he has turned since, the farthest of it, which way
    public sealed partial class RshSwing { public double a = double.NaN, q = double.NaN, e = double.NaN, d = double.NaN; }
    // Чудеса в решете: k 0 star | 1 pie | 2 fish, from where, where to, t s, the blow, how wide, health
    public sealed partial class RshWon { public string src; public double k = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, t = double.NaN, dmg = double.NaN, r = double.NaN, heal = double.NaN; }
    // Скалка: st 'out' | 'turn' | 'back' | 'on' | 'gone', t s in that, leg the number of this run of it (a foe is met once in a run), x, y, a which way it rolls, d how far it has gone in this run, D how far it is to go,
    // n foes wound on it, N how many there were as it reached him, roll how far it has turned (rad), full, half its length
    public sealed partial class SklPin { public string st, src; public double id = double.NaN, leg = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, a = double.NaN, d = double.NaN, D = double.NaN, n = double.NaN, N = double.NaN, roll = double.NaN, full = double.NaN, half = double.NaN; }
    // Яблочный рулет: a slice, x, y, a which way it rolls, d how far it has gone, D how far it is to go, leg its number, r, dmg, kb, roll, full
    public sealed partial class SklCut { public string src; public double x = double.NaN, y = double.NaN, a = double.NaN, d = double.NaN, D = double.NaN, leg = double.NaN, r = double.NaN, dmg = double.NaN, kb = double.NaN, roll = double.NaN, full = double.NaN; }
    public sealed partial class Uhv { public string st; public double t = double.NaN, id = double.NaN, a = double.NaN, v = double.NaN, L = double.NaN, n = double.NaN, full = double.NaN, hx = double.NaN, hy = double.NaN; }
    // Садись на лопату: a stove, x, y where its mouth is, t s, n swallowed, st 0 open | 1 the shutter on | 2 it has breathed fire, dmg, r, src, full
    public sealed partial class UhvOven { public double id = double.NaN, x = double.NaN, y = double.NaN, t = double.NaN, n = double.NaN, st = double.NaN, dmg = double.NaN, r = double.NaN, full = double.NaN; public string src; }
    public sealed partial class Bow { public double t = double.NaN, ux = double.NaN, uy = double.NaN, p = double.NaN, full = double.NaN, a = double.NaN, look = double.NaN; }
    public sealed partial class BowArrow { public string st; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, run = double.NaN, len = double.NaN, r = double.NaN, p = double.NaN, gold = double.NaN, dmg = double.NaN, kb = double.NaN, left = double.NaN, n = double.NaN; }
    // w.figs: a figure of pins: id of its throw, 'set' | 'go' (its pins fly) | 'lie' | 'gone', s in that, which one (0 a star, 1 a fork, 2 an arrow, 3 a well, 4 a letter), where, pins, how far they go, the way
    // the bat struck it, from behind the line, blows by it, where its pins are. w.bats: 'fly' | 'fall' | 'home' | 'gone', s in that, where, which way, how far past its last figure, its turn
    public sealed partial class GrdFig { public string st; public double id = double.NaN, t = double.NaN, k = double.NaN, x = double.NaN, y = double.NaN, n = double.NaN, fly = double.NaN, a = double.NaN, sure = double.NaN, hits = double.NaN; public List<double> px, py; }
    public sealed partial class GrdBat { public string st; public double id = double.NaN, t = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, run = double.NaN, turn = double.NaN; }
    // w.doms: a row of slabs: 'lay' | 'wait' | 'turn' | 'fall' | 'rise' | 'lie' | 'gone', s in that, a closed ring, the second fall (2: over), how far he was from its first slab, foes struck, s to
    // the next look round. A slab: where, which way it falls, which way he ran there, s since it rose, s since it began to fall (−1: it stands), down, how far it reaches, when a shot last struck it
    public sealed partial class DomRow { public string st; public double t = double.NaN, ring = double.NaN, back = double.NaN, far = double.NaN, n = double.NaN, look = double.NaN; public List<DomSlab> L; }
    public sealed partial class DomSlab { public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, ox = double.NaN, oy = double.NaN, t = double.NaN, f = double.NaN, hit = double.NaN, d = double.NaN, hurt = double.NaN; }
    public sealed partial class DomTip { public double id = double.NaN, t = double.NaN, ux = double.NaN, uy = double.NaN; }
    // w.tops: a number, where it is, its speed, which way it curls, s it spins yet, lashes in a row, the number of this dash, s since the last lash, s to its next bite
    // (to the next puff of dust in a dash), 'spin' | 'down' | 'gone', s in that, s on the spot, 1 when Игрушечник's toy has set it jumping
    public sealed partial class KubarTop
    {
        public double id = double.NaN;
        public string st;
        public double x = double.NaN, y = double.NaN, vx = double.NaN, vy = double.NaN, dir = double.NaN, sp = double.NaN, row = double.NaN, n = double.NaN, lt = double.NaN, beat = double.NaN, t = double.NaN, zz = double.NaN, tap = double.NaN;
    }
    // w.snakes: a number, go (to the ring) → ring (laying it) → squeeze → dive, s in that; where it came out, the middle of the ring, how wide it lies, where on it the
    // head comes in, which way round, how long the way there is, how far the head has gone, how wide the ring is now, squeezes done, how many are in it
    public sealed partial class Snake
    {
        public double id = double.NaN;
        public string st;
        public double t = double.NaN, hx = double.NaN, hy = double.NaN, cx = double.NaN, cy = double.NaN, R = double.NaN, a0 = double.NaN, dir = double.NaN, len = double.NaN, d = double.NaN, rr = double.NaN, k = double.NaN, n = double.NaN;
    }
    // w.luch: its number, s since it flared, beats gone, the shadows
    public sealed partial class LuchFlare
    {
        public double id = double.NaN, t = double.NaN, k = double.NaN;
        public List<LuchShade> L;
    }
    // a shadow: its owner's id (0: fallen), where the owner stands and how big it is, the way the shadow lies, how far from the light, how long; loose: the flare's number, s
    public sealed partial class LuchShade
    {
        public double e = double.NaN, x = double.NaN, y = double.NaN, r = double.NaN;
        public string type;
        public double ux = double.NaN, uy = double.NaN, d = double.NaN, len = double.NaN, id = double.NaN, t = double.NaN;
    }
    // w.tune: its number, the beat it is at, s till that beat, which way the ring goes, dancers at the last beat
    public sealed partial class JigTune
    {
        public double id = double.NaN, k = double.NaN, t = double.NaN, dir = double.NaN, n = double.NaN;
    }
    // w.smokes: where, s it has stood, s till it chokes again, how wide, how long, the tune's number
    public sealed partial class JigSmoke
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN, tick = double.NaN, r = double.NaN, life = double.NaN, id = double.NaN;
    }
    // w.needles: its own number, where it is and flies, the foe it flies at, fly | pull | gone, its stitches, the heap to be
    public sealed partial class Needle
    {
        public double id = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, to = double.NaN, t = double.NaN, n = double.NaN, cx = double.NaN, cy = double.NaN;
        public string st;
        public List<NeedleKnot> k;
        public bool gold;
    }
    public sealed partial class NeedleKnot
    {
        public double x = double.NaN, y = double.NaN, r = double.NaN;
        public bool on;
    }

    public sealed partial class WeaponHare
    {
        public double x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, x1 = double.NaN, y1 = double.NaN, t = double.NaN;
        public bool up, flip;
    }

    // s.waves (Коромысло): where it was tipped and which way it runs, s since then, foes struck
    public sealed partial class Wave
    {
        public double id = double.NaN, x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, t = double.NaN, n = double.NaN;
    }

    // s.quilts (Лоскутница): the middle of where it is to lie, where she threw it from, s since then, how many it covered
    public sealed partial class Quilt
    {
        public double id = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, t = double.NaN, n = double.NaN, seed = double.NaN;
    }

    // s.glasses (Зеркальщица): n reflections left in it, rest before the next
    public sealed partial class Glass
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN, n = double.NaN, rest = double.NaN, seed = double.NaN;
    }

    // s.weapons[].suns (Солнцеворот)
    public sealed partial class HareSun
    {
        public double x = double.NaN, y = double.NaN, r = double.NaN, t = double.NaN, next = double.NaN;
    }

    // s.weapons[].sweep (Помело)
    public sealed partial class WeaponSweep
    {
        public double t = double.NaN, R = double.NaN, n = double.NaN, arc = double.NaN, dir = double.NaN, a0 = double.NaN, a = double.NaN, id = double.NaN;
        public List<double> got;                           // how many foes each broom has taken so far
        public List<double> leaf;                          // …and heaps of leaves (Метельщица)
        public bool done;
    }

    // s.weapons[].gust
    public sealed partial class WeaponGust
    {
        public double t = double.NaN;
        public double R = double.NaN;
        public HashSet<double> hit;
    }

    // s.enemies[].runes[]
    public sealed partial class FoeRune
    {
        public double x = double.NaN;
        public double y = double.NaN;
    }

    // s.aval.crags[]
    public sealed partial class AvalCrag
    {
        public double x = double.NaN;
        public double y = double.NaN;
    }

    // s.weapons[].kites[]
    public sealed partial class WeaponKite
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double fxT = double.NaN;
    }

    // s.enemies[].blink
    public sealed partial class FoeBlink
    {
        public string phase;
        public double t = double.NaN;
        public double tx = double.NaN;
        public double ty = double.NaN;
    }

    // s.mounds[]
    public sealed partial class Mound
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double r = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double seed = double.NaN;
        public double dam = double.NaN;
        public double trunk = double.NaN;   // Сухостой: a log of the fallen dead tree `trunk`
        public double ax = double.NaN;
        public double ay = double.NaN;
        public double i = double.NaN;
    }

    // s.traps[] (Волчий капкан)
    public sealed partial class Trap
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public bool armed;
        public double foe = double.NaN;
        public double shut = double.NaN;
        public double open = double.NaN;
        public double bites = double.NaN;
        public double dmg = double.NaN;
        public double hold = double.NaN;
        public double seed = double.NaN;
        public bool held;
        public bool dead;
        public bool wild;     // «Забытые капканы»: an old one laid by the trial
        public bool hero;     // shut on the hero's leg
    }

    // s.helms[] (Шлем латника): 'lie', 'fly', 'rest' (or 'gone'); where the plates lie (px, py); how it rolls; whom this kick
    // struck; the knight's full health and crystal
    public sealed partial class Helm
    {
        public string st, type;
        public double x = double.NaN, y = double.NaN, px = double.NaN, py = double.NaN, vx = double.NaN, vy = double.NaN;
        public double t = double.NaN, rot = double.NaN, run = double.NaN, n = double.NaN, hp = double.NaN, xp = double.NaN, seed = double.NaN;
        public List<double> hits;
    }

    // s.leaves[] (Метельщица): `dmg` a tick of its fire, `src` the weapon it counts for
    public sealed partial class Leaf
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN, dmg = double.NaN, seed = double.NaN;
        public string src;
    }

    // s.stubs[] (Свечница)
    public sealed partial class Stub
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN, seed = double.NaN;
    }

    // s.place (Место силы)
    // foe.hurl (Элита-метательница): who threw it, 'lift' or 'air', how long in it, from where to where, the blow it carries
    public sealed partial class Hurl
    {
        public double by = double.NaN;
        public string ph;
        public double t = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double x1 = double.NaN;
        public double y1 = double.NaN;
        public double dmg = double.NaN;
        public string type;
    }

    // foe.thrall (Колдовская свирель): the weapon, time left, the bite, how often, how far it looks, how fast it goes, how big a
    // foe the spell may pass to, whether it passes (Лисья свирель) and how many may be under it at once, the bite and look
    // timers, the prey's id
    public sealed partial class Thrall
    {
        public string src;
        public double t = double.NaN;
        public double dmg = double.NaN;
        public double rate = double.NaN;
        public double seek = double.NaN;
        public double rush = double.NaN;
        public double big = double.NaN;
        public double spread = double.NaN;
        public double cap = double.NaN;
        public double cd = double.NaN;
        public double scan = double.NaN;
        public double tid = double.NaN;
        public double full = double.NaN;            // Дударь: the spell's full length, what a kill may feed it back up to
    }

    // foe.lasso (Аркан): the weapon, 'pull' / 'air', how long in it, from where to where, the blow, the ring, the daze,
    // the bind (Ловчий аркан), how long each phase lasts, a seed for the look
    public sealed partial class Lasso
    {
        public bool lead;   // Пострел: it is this one that strikes the blow for both
        public double life = double.NaN;   // Молодильное яблоко: how long it is a child
        public double q = double.NaN, c = double.NaN;   // Двое из сумы: how long it has been in the air, passes of its
        public double at = double.NaN, o = double.NaN;   // Крынка молока: where along the river, how far off its middle
        public string src;
        public string ph;
        public double t = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double x1 = double.NaN;
        public double y1 = double.NaN;
        public double h = double.NaN;   // Качели: how high over the ground
        public double dmg = double.NaN;
        public double r = double.NaN;
        public double flat = double.NaN;
        public double spl = double.NaN;
        public double daze = double.NaN;
        public double bind = double.NaN;
        public double pull = double.NaN;
        public double air = double.NaN;
        public double seed = double.NaN;
        public double spin = double.NaN;            // Табунщик: how long his swing round takes (0: none)
        public double toss = double.NaN;
        public double edge = double.NaN;
        public double a = double.NaN;               // the swing: where it started, how far out, which way round, whom it struck
        public double d = double.NaN;
        public double dir = double.NaN;
        public List<double> hit;
        public double ux = double.NaN, uy = double.NaN;   // Коза-дереза: the way it was tossed
        public double m = double.NaN;   // Рукавичка: which mitten it is in
        public double v = double.NaN;   // Решето: where in it (u, v)
        public double u = double.NaN, w = double.NaN;   // Скалка: where along the pin, the turn of the pin as it was wound
        public double full = double.NaN;   // Ухват: flung off a full fork
        public double k = double.NaN, i = double.NaN;   // «Чехарда»: what it does in the row, its place in the heap
    }

    // s.fork (Распутье): the stone, the bearing of its middle road, the roads in order, the one taken (-1: none) and seconds since
    public sealed partial class Fork
    {
        public double x = double.NaN, y = double.NaN, a = double.NaN, t = double.NaN, got = double.NaN, gt = double.NaN;
        public string[] kinds;
    }

    // s.salt (Просыпанная соль): at rest, his hand up, or the pinch in the air, and how long; when he may next throw one, where it is to
    // fall, the foe there, where it left his hand
    public sealed partial class Salt { public string st; public double t = double.NaN, at = double.NaN, x = double.NaN, y = double.NaN, x0 = double.NaN, y0 = double.NaN, to = double.NaN; }
    // s.piles, the free-for-alls: they glare at each other ("spat"), then "mill"; how long, its life, how many in it now, all who ever were,
    // its size, how it rolls, when he may kick it again, till when it rolls from his kick, s to the next blows, how many so far
    public sealed partial class Pile : LureSpot { public double id = double.NaN, t = double.NaN, life = double.NaN, n = double.NaN, all = double.NaN, vx = double.NaN, vy = double.NaN, boot = double.NaN, roll = double.NaN, beat = double.NaN, low = double.NaN, hits = double.NaN; public string st; public bool dead; }

    // s.comet (Хвостатая звезда): the way her tail lies, the same as a vector, which way she turns, foes felled in the light, s till
    // the lash, s into it (−1: none), where it began, its number, kills by it, when she rose, till when no foe counts
    public sealed partial class Comet { public double a = double.NaN, ux = double.NaN, uy = double.NaN, dir = double.NaN, n = double.NaN, full = double.NaN, whip = double.NaN, a0 = double.NaN, id = double.NaN, kills = double.NaN, at = double.NaN, rest = double.NaN; }
    // s.zodiac (Созвездие): its stars in the order they were lit, when a kill may light the next, when the full figure flares (0: not full)
    public sealed partial class Zodiac
    {
        public List<ZodStar> stars;
        public double next = double.NaN, shut = double.NaN;
    }
    public sealed partial class ZodStar
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN;
    }

    // s.debt (Отсрочка): the blow, what is still owed of it, when it was written down, who struck, foes felled since
    public sealed partial class Debt
    {
        public double d = double.NaN, left = double.NaN, t0 = double.NaN, n = double.NaN;
        public string by;
    }

    // s.cat (Чёрная кошка): where she set off, which way she runs (u) and the way to the foes (n), how long her path is,
    // how far she has run, how long her trail has lain since, foes tripped
    public sealed partial class Cat
    {
        public double x = double.NaN, y = double.NaN, ux = double.NaN, uy = double.NaN, nx = double.NaN, ny = double.NaN;
        public double len = double.NaN, d = double.NaN, t = double.NaN, n = double.NaN, seed = double.NaN;
    }

    public sealed partial class Place
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double seed = double.NaN;
    }

    // s.weasel (Свисток ласки): where it is, 'home' / 'run' / 'back', time to the next errand, where it runs, which way it looks
    public sealed partial class Weasel
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public string st;
        public double cd = double.NaN;
        public double tx = double.NaN;
        public double ty = double.NaN;
        public double face = double.NaN;
        public double t = double.NaN;
    }

    // s.bubbles[] and foe.bub (Зачарованные пузыри)
    public sealed partial class Bubble
    {
        public string src;
        public double r = double.NaN;
        public double life = double.NaN;
        public double speed = double.NaN;
        public double dmg = double.NaN;
        public double big = double.NaN;
        public double hold = double.NaN;
        public double tick = double.NaN;
        public double sq = double.NaN;
        public double daze = double.NaN;
        public double splash = double.NaN;
        public double spl = double.NaN;
        public double kids = double.NaN;
        public double kidR = double.NaN;
        public double kidLife = double.NaN;
        public double kidSpeed = double.NaN;
        public double kidK = double.NaN;
        public double drift = double.NaN;               // Мыловарка: how fast her captive floats away, and which way
        public double dx = double.NaN;
        public double dy = double.NaN;
        public bool small;
        public double x = double.NaN;
        public double y = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double t = double.NaN;
        public double tgt = double.NaN;
        public double seed = double.NaN;
        public double ht = double.NaN;
        public double tk = double.NaN;
        public double px = double.NaN;
        public double py = double.NaN;
        public bool dead;
    }

    // s.stakes[] (Частокол)
    public sealed partial class Stake
    {
        public double row = double.NaN;
        public double i = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double hp = double.NaN;
        public double wear = double.NaN;
        public double dmg = double.NaN;
        public double rehit = double.NaN;
        public double kb = double.NaN;
        public string src;
        public bool hot;
        public double splinter = double.NaN;
        public double burst = double.NaN;
        public double rise = double.NaN;
        public double ux = double.NaN;
        public double uy = double.NaN;
        public bool up;
        public double lean = double.NaN;
        public double seed = double.NaN;
        public double fxAt = double.NaN;
        public bool dead;
    }

    // s.gas[]
    public sealed partial class GasCloud
    {
        public double id = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double r = double.NaN;
        public double t = double.NaN;
        public double life = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public bool lit;
        public double fuse = double.NaN;
        public double sx = double.NaN;
        public double sy = double.NaN;
        public double seed = double.NaN;
        public double fuse0 = double.NaN;
    }

    // s.weapons[].motes[]
    public sealed partial class WeaponMote
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public string st;
        public double cd = double.NaN;
        public double tgt = double.NaN;
        public double hops = double.NaN;
        public List<double> hit;
        public double face = double.NaN;
    }

    // s.geysers[]
    public sealed partial class Geyser
    {
        public double id = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double t = double.NaN;
        public double start = double.NaN;
        public double blows = double.NaN;
        public double last = double.NaN;
        public double told = double.NaN;
        public double flung = double.NaN;
        public double seed = double.NaN;
    }

    // s.weapons[].balls[]
    public sealed partial class WeaponBall
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double vx = double.NaN;
        public double vy = double.NaN;
        public double f = double.NaN;
        public double fxT = double.NaN;
    }

    // s.weapons[].beams[]
    public sealed partial class WeaponBeam
    {
        public double a0 = double.NaN;
        public double a1 = double.NaN;
        public double a = double.NaN;
        public double t = double.NaN;
        public bool done;
        public HashSet<double> hit;
        public double hits = double.NaN;
        public double forked = double.NaN;
    }

    // s.ice[]: a sheet of thin ice cracking (open false) or broken (open true)
    public sealed partial class IceHole
    {
        public double cx = double.NaN, cy = double.NaN, x = double.NaN, y = double.NaN, rx = double.NaN, ry = double.NaN, seed = double.NaN;
        public bool open;
        public double t = double.NaN, n = double.NaN;
    }

    // s.carrion[]: a carcass on the sand (Падаль)
    public sealed partial class Carrion
    {
        public double x = double.NaN, y = double.NaN, t = double.NaN, n = double.NaN, eat = double.NaN, seed = double.NaN;
        public double sides = double.NaN;   // bit 1: a bird on its right, bit 2: on its left
        public bool big;
    }

    // s.mfQ[]: an Осечка burst due at a caster's hand
    public sealed partial class MfBurst
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double dmg = double.NaN;
        public bool hex;
    }

    // s.jolts[]
    public sealed partial class Jolt
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public Foe o;
        public double dmg = double.NaN;
        public double t = double.NaN;
        public double hop = double.NaN;
        public string src;
        public double n = double.NaN;
        public bool re;
    }

    // s.risers[]
    public sealed partial class Riser
    {
        public double t = double.NaN;
        public Foe e;
    }

    // s.enemies[].lost
    public sealed partial class FoeLost
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double wait = double.NaN;
    }

    // s.enemies[].dam
    public sealed partial class FoeDam
    {
        public double x = double.NaN;
        public double y = double.NaN;
        public double ax = double.NaN;
        public double ay = double.NaN;
        public List<FoeDamLog> logs;
        public double id = double.NaN;
    }

    // s.enemies[].dam.logs[]
    public sealed partial class FoeDamLog
    {
        public double x = double.NaN;
        public double y = double.NaN;
    }

    // s.wisps.pts[]
    // s.wisps.flare: the flame running back along the path
    public sealed class WispFlare
    {
        public double d, len;
        public List<WispsPt> pts;
        public HashSet<double> hit;
    }

    public sealed partial class WispsPt
    {
        public double x = double.NaN;
        public double y = double.NaN;
    }

    // s.weapons[].pegs[]
    public sealed partial class WeaponPeg
    {
        public double n = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double x0 = double.NaN;
        public double y0 = double.NaN;
        public double age = double.NaN;
        public double life = double.NaN;
    }

    // s.weapons[].vines[]
    public sealed partial class WeaponVine
    {
        public double id = double.NaN;
        public double k = double.NaN;
        public double tick = double.NaN;
        public double sips = double.NaN;
        public double rest = double.NaN;
        public double fall = double.NaN;
        public double x = double.NaN;
        public double y = double.NaN;
        public double at = double.NaN;
        public double sipT = double.NaN;
        public double fk = double.NaN;
    }

    // s.enemies[].vb
    public sealed partial class FoeVb
    {
        public double hp = double.NaN;
        public double speed = double.NaN;
        public double dmg = double.NaN;
        public double xp = double.NaN;
    }

    // s.hero.fly
    public sealed partial class HeroFly
    {
        public bool mortar, told;   // Летучая ступа: aboard the flying mortar; the ring where it comes down has shown
        public bool swap;   // Элита-подменыш: flying to its place
        public bool rug;   // Шальной ковёр: on a tame one, he steers
        public bool chasm;   // «Пропасть за спиной»: down in it, then leaping out
        public bool league, big;   // Сапоги-скороходы: in a stride; a seven-league one
        public double end = double.NaN;   // …when it comes down
        public double v = double.NaN;
        public double t0 = double.NaN;
        public double air = double.NaN;
    }
}
