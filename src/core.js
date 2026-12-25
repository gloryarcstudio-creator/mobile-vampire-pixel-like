// core.js — the whole simulation. Pure logic: no DOM, no canvas, no audio.
// Renderer reads `state`; input is a plain {x, y} vector; side effects go to state.events.
// Port target: this file maps 1:1 to a GameState + systems in any engine.

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

const GRID_CELL = 20;

function createGame(seed, opts = {}) {
  const sd = seed ?? (Date.now() & 0x7fffffff);
  const s = {
    t: 0,
    rng: makeRng(sd),
    bogSeed: sd % 1000003,             // lays out the mire pools of Туманная топь
    god: !!opts.god,
    look: opts.look === 'alt' ? 'alt' : null,   // Облик победителя: only how the hero is drawn
    meta: opts.meta || {},             // shrine levels bought between runs
    gold: 0, revivesUsed: 0,
    rerollsUsed: 0, banishesUsed: 0, banned: [], offer: null,   // Переброс / Изгнание on the level-up cards
    heroId: HEROES[opts.hero] ? opts.hero : 'wanderer',
    mapId: MAPS[opts.map] ? opts.map : 'forest',
    challenges: (opts.challenges || []).filter(id => CHALLENGES[id]),
    daily: opts.daily || null, dailyBonus: !!opts.dailyBonus,   // date key of a Вызов дня run, first run of that day
    view: { w: 220, h: 400 },          // set by the renderer, in world units
    hero: { x: 0, y: 0, r: CONFIG.hero.radius, hp: CONFIG.hero.maxHp, maxHp: CONFIG.hero.maxHp,
            facing: 1, dirX: 1, dirY: 0, moving: false, iframes: 0, hurt: 0, chill: 0, chillT: 0, dashT: 0, dashX: 1, dashY: 0, vx: 0, vy: 0, slip: 0, tumT: 0, tumA: 0 },
    level: 1, xp: 0, xpNext: CONFIG.xpForLevel(1),
    weapons: [], passives: {}, boons: {}, omens: [], omenOffer: null, omenN: 0, lampFinds: 0, omenKills: 0, stormT: 0, trophies: 0, poiseT: 0, poise: 0, poiseBest: 0, poiseBreaks: 0, thickT: 0, thick: 0, thickBest: 0, thickFulls: 0, thickFullAt: -1e9, thickSum: 0, thickHeld: 0, rimeT: 0, rimes: 0, rimeSlowed: 0, rushT: 0, rush: 0, rushBest: 0, rushFulls: 0, rushDrops: 0, rushSum: 0, rushHeld: 0, place: null, placeAt: 0, placeIn: false, placeLeft: 0, placeGold: 0, placeN: 0, placeTime: 0, placeEnter: 0, debt: null, salt: null, piles: [], pileSeq: 0, saltN: 0, saltMiss: 0, saltTook: 0, pileN: 0, pileIn: 0, pileKills: 0, pileKicks: 0, pileBest: 0, pileDmg: 0, pileBig: 0, pileFelled: 0, pileShots: 0, pileSnd: -9, comet: null, cometN: 0, cometFelled: 0, cometHits: 0, cometKills: 0, cometBest: 0, cometLit: 0, cometBlows: 0, fork: null, forkAt: 0, forkMight: 0, forkWeak: 0, forkN: 0, forkTook: 0, forkM: 0, forkG: 0, forkH: 0, forkToll: 0, forkHeal: 0, forkCoins: 0, forkHot: 0, zodiac: null, zodN: 0, zodStars: 0, zodHits: 0, zodKills: 0, zodDmg: 0, zodBest: 0, zodGems: 0, debtN: 0, debtSum: 0, debtCut: 0, debtPaid: 0, debtHalves: 0, debtCalled: 0, umbraPath: [], umbraHits: 0, umbraKills: 0, umbraDmg: 0, umbraCue: -1e9, moonUp: false, moonWarn: -1, moons: 0, moonXp: 0, stats: { ...BASE_STATS },
    enemies: [], projectiles: [], hazards: [], gems: [], pickups: [], fx: [],
    risers: [],                        // beaten drowned, about to get up again
    thiefT: CONFIG.thief.first, thievesCaught: 0,   // Сорока-воровка
    props: [], propT: CONFIG.props.first, propsBroken: 0, freezeT: 0, drumT: 0, closeX: 0, closeY: 0, closeR: 0, closeStep: null, closeOut: false, closeOutT: 0, closeOutRun: 0, closeBurnAt: -1e9, closeBurns: 0, numbT: 0, numbRate: 1, numbs: 0, numbTime: 0, fliesT: 0, fliesA: 0, fliesCd: [], flyStings: 0, wardT: 0, wardN: 0, wardsPicked: 0, wardBlocks: 0, cache: null, keys: 0, cachesOpened: 0, cachesLost: 0, chalk: null, chalks: 0, chalkFoes: 0, chalkShots: 0, chalkSear: 0, chalkKills: 0, chalkFlung: 0, mirage: null, mirages: 0, mirageMost: 0, mirageSlowed: 0,   // breakable lanterns, Ледяная печать, Боевой барабан, Банка светлячков
    trader: null, shop: null, traderT: CONFIG.trader.first, traderN: 0, traderBuys: 0, whets: 0,   // Странствующий торговец
    markId: null, markT: 0, huntMarks: 0, huntDown: 0, huntHeal: 0,
    bindLinks: 0, bindSnaps: 0, bindPassed: 0,   // Связующая элита: chains thrown, chains snapped, damage they carried off
    twinPops: 0, twinSwaps: 0,   // Двоящаяся элита: doubles burst, places swapped
    gluttonMeals: 0, gluttonSpills: 0, gluttonXp: 0,   // Ненасытная элита: foes swallowed, spills, the crystals' worth
    apart: null, apartT: CONFIG.apart.first, apartLack: 0, apartN: 0, apartFull: 0, apartHalf: 0, apartSparks: 0, apartBites: 0, apartTime: 0, apartCold: 0, apartHits: 0, apartKills: 0,   // «Душа нараспашку»: the soul out of him, when it flies out next, the sparks it lacks; times it flew out, came home whole and not, sparks taken, bites it got, s apart, health the cold took, foes its homecoming struck and felled
    odd: null, oddT: CONFIG.odd.first, oddSun: -1e9, oddMoon: -1e9, oddN: 0, oddPairs: 0, oddFires: 0, oddHits: 0, oddFoes: 0, oddKills: 0, oddBest: 0,   // «Чёт и нечет»: the roll of the dice now on, when the suns and the moons last burned, rolls, doubles, fires, his burns, foes burnt, felled, the most in one fire
    giant: null, giantT: CONFIG.giant.first, leanX: 0, leanY: 0, giantN: 0, giantRolled: 0, giantBumps: 0, giantBest: 0, giantDown: 0, giantSnd: 0,   // «Спящий великан»: how he lies now, when he stirs next, how the ground leans; times he stirred, foes set rolling, the hero run over, the most in one heap, foes felled as they rolled or lay
    belt: null, beltT: CONFIG.belt.first, beltLast: '', belts: 0, beltGrabs: 0, beltHits: 0, beltKills: 0, beltHome: 0, beltOff: 0, beltMost: 0,   // «Дырявый пояс»: the weapon on the ground, when the next one falls, which fell last; falls, snatched up, foes struck and felled doing so, flown home by themselves, seconds without them, the most gapers
    stare: null, stareT: CONFIG.stare.first, stares: 0, stareSeen: 0, stareHits: 0, stareTurns: 0, stareFoes: 0, stareKills: 0,   // «Око сумрака»: the eye, when the next one opens; eyes so far, how many saw him, blows, how many turned on the foes, foes struck and felled so
    shyRuns: 0, shyTired: 0, shyCaught: 0, shySndAt: -1e9,   // «Пугливые кристаллы»: times a crystal took to its heels, ran out of breath, was caught after it; the last patter
    scar: 0, scarSum: 0, scarPeak: 0, scarHeals: 0,   // «Шрамы»: what the scars take off the greatest health now, in all, at most, levels that healed them
    tabBeats: 0, tabSurged: 0, tabBites: 0, tabFalls: 0, tabDazed: 0,   // Элита с бубном: beats, foes sent bounding, bites by them in the bound, fallen, foes dazed by its fall
    leechXp: 0, leechT: 0, leechAt: -1e9, leechSpills: 0, leechBack: 0,   // Элита-пиявка: crystals drunk, seconds drunk from, the last sip, spills, crystals spilled back
    lagShots: 0,   // Вязкая элита: the hero's shots its circle caught   // Знак ловчего: the marked foe's id, when the next mark may come, marks set, marked foes struck down, health they gave back
    captive: null, captiveT: CONFIG.captive.first, captiveN: 0, captivesFreed: 0, allyShots: 0, allyKills: 0,   // Пленный стрелок: him, when the next comes, how many came, freed, his arrows and kills
    starT: CONFIG.starfall.first, starN: 0, star: null, shards: 0,   // Падающая звезда
    altar: null, vow: null, altarT: CONFIG.altar.first, altarN: 0, vowsKept: 0, kps: 0, killsSeen: 0,   // Алтарь обета
    eliteKinds: [],                    // elite gifts beaten this run
    alarmT: 1e9, alarmOn: false, alarmEnd: 0, alarm: 0, tollT: 0, alarms: 0, alarmEv: 0, alarmBest: 0,   // Набат (foes beaten in one, the most)
    caveT: 1e9, cave: null, mounds: [], caves: 0, caveEv: 0, caveBest: 0, caveHits: 0, caveKills: 0,   // Обвал
    veinT: 1e9, vein: null, veinN: 0, veinChips: 0, veinDug: 0, veinXp: 0, veinDone: 0, veinLost: 0, veinBest: 0,   // Самоцветная жила
    shaftT: 1e9, shaft: null, shaftN: 0, shaftTrips: 0, shaftHits: 0, shaftKills: 0, shaftUnused: 0,   // Старая штольня
    gasT: 1e9, gas: [], gasN: 0, gasUps: 0, gasBooms: 0, gasEv: 0, gasBest: 0, gasHits: 0, gasKills: 0,   // Гремучий газ
    ropeT: 0, ropeHits: 0, ropeTime: 0, ropePairs: 0, ropeDrops: 0,   // Снежные ловчие: the hero's feet tangled (s left), times caught, pairs met, ropes dropped
    springT: 1e9, spring: null, springN: 0, springHeal: 0, springTime: 0, springThaw: 0, springMelt: 0, springKills: 0, springSlowed: 0,   // Горячий источник
    geyserT: 1e9, geysers: [], geyserN: 0, geyserBlows: 0, geyserFlights: 0, geyserScalds: 0, geyserKills: 0, geyserLandHits: 0,   // Гейзеры
    eggsLaid: 0, eggsHatched: 0,   // Пепельная наседка
    blasts: 0, blastHits: 0, blastsFelled: 0, blastKills: 0,   // Жаробрюх: burst by its own fuse, of them on the hero; felled first; foes the fire killed
    fairyT: 1e9, fairy: null, fairyGrown: 0, fairyDone: 0,   // Ведьмин круг
    wispT: 1e9, wisps: null, wispN: 0, wispCaught: 0, wispChains: 0, wispOut: 0, wispBurnt: 0, wispKills: 0,   // Болотные огни
    murkT: 1e9, murk: null, murkN: 0, murks: 0, murkLost: 0, murkFound: 0, murkBest: 0, murkCue: -1e9,   // Болотный морок
    ravenDives: 0, ravenPecks: 0, ravenExec: 0, ravenGems: 0, ravenSage: 0, ravenChains: 0,   // Чёрный ворон (chains: Вещунья's)
    kiteCuts: 0, kiteFrights: 0, kiteSlowed: 0,   // Воздушный змей: cuts by its strings and kites, foes the dragon kites scared off, foes Летунья's slowed
    bubbles: [], bubbleN: 0, bubbleCaught: 0, bubbleBurst: 0, bubbleFaded: 0, bubblePops: 0, bubbleSplash: 0, bubbleKids: 0, bubbleSqueeze: 0, bubbleHeld: 0, bubbleDrifted: 0,   // Зачарованные пузыри: in the air; blown, caught, burst on a big one, faded, burst, splashed, small ones, squeezes, seconds held
    crownShards: 0, crownGems: 0, crownLost: 0, crownHits: 0, crownKills: 0, crownHome: 0, crownSplits: 0, crownKidKills: 0, crownSelfN: 0,   // Гранёный венец: shards out, crystals that fed it, shards lost to a full queue, foes struck, felled; crystals sent home (Самоцветная диадема); Княжна's burst shards, foes they felled, shards her crown sent out by itself
    lassoN: 0, lassoCaught: 0, lassoHits: 0, lassoSplash: 0, lassoKills: 0, lassoBound: 0, lassoGems: 0, lassoSpins: 0, lassoSwept: 0,   // Аркан: nooses thrown, foes caught, thrown ones landed, foes struck where they fell, foes felled, bound (Ловчий аркан), crystals sent to the hero; Табунщик's swings, foes the swung one struck
    stakes: [], stakeN: 0, stakeRows: 0, stakeHits: 0, stakeRisen: 0, stakeFoes: 0, stakeBroken: 0, stakeTrod: 0, stakeSplint: 0, stakeTwins: 0, traps: [], trapAt: 0, trapsSet: 0, trapsSprung: 0, trapsHeld: 0, trapsRusted: 0, trapKills: 0, weasel: null, weaselRuns: 0, weaselGems: 0, weaselXp: 0, stasisT: 0, stasisCd: 0, stasisAt: 0, stasisDur: 0, stasisN: 0, stasisTime: 0, snaresLaid: 0, snaresHero: 0, snaresFoes: 0, snareKills: 0, snareSeen: false,   // Волчий капкан: armed and sprung traps, when the next may be set, how many were set, sprung, held a foe, rusted away, foes they felled; Частокол: the stakes standing, rows planted, wounds, foes stopped, stakes broken (by a guardian), splinter wounds, Порубежник's second rows
    watchT: 1e9, watch: null, watchN: 0, watchHeld: 0, watchLost: 0, watchBurnt: 0, watchKills: 0, watchWarm: 0,   // Сторожевой костёр
    millT: 1e9, mill: null, millN: 0, millPushes: 0, millKills: 0, millBest: 0, millHits: 0,   // Жернов: pushes, foes crushed (the most by one stone), elites and guardians struck
    pendT: 1e9, pend: null, pendN: 0, pendCuts: 0, pendKills: 0, pendBest: 0, pendHits: 0, pendHurt: 0,   // Маятник: foes cut (slain, the most by one blade), elites and guardians struck, the hero cut
    sailT: 1e9, sail: null, sailN: 0, sailRides: 0, sailRams: 0, sailKills: 0, sailBest: 0, sailGone: 0,   // Песчаная ладья: the next, the one now, how many came, boarded, rammed, rammed down, most in a ride, left to the wind
    caravanT: 1e9, caravan: null, caravanN: 0, caravanPacks: 0, caravanGold: 0, caravanXp: 0, caravanPotions: 0,   // Призрачный караван: the next, the one now, how many came, bundles knocked off, what they gave,
    caravanLost: 0, caravanBest: 0, caravanFull: 0, caravanHeld: 0,   // left on the camels, most off one, emptied, foes held up
    bankShots: 0, bankSndT: -9,
    ice: [], iceN: 0, iceBreaks: 0, iceDunks: 0, iceKills: 0, iceSndT: -9,
    carrion: [], carrionN: 0, carrionGlides: 0, carrionFeeds: 0, carrionFelled: 0, carrionSndT: -9,   // Падаль: carcasses on the sand, carcasses so far, vultures that went down to one, that landed, that were felled there, when one last cried   // Тонкий лёд: sheets cracking or broken, holes so far, broken, foes fallen in and drowned, when one was last heard
    mothLit: 0, mothBursts: 0, mothHits: 0, mothKills: 0, mothCaught: 0, mothSndT: -9,   // Огнёвки: moths that caught fire, bursts, bursts on the hero, foes the bursts felled, foes a moth set alight
    packNext: 0, packHowls: 0, packRushes: 0, packSprung: 0, packBites: 0, packCrashes: 0, packDowned: 0, packBest: 0, packFelled: 0, packScared: 0,   // Седая волчица: when another may come, howls, springs, wolves that sprang, bites landed, times they ran into each other, wolves stunned, the most at once, leaders felled, wolves scared off
    stoveAir: [], stoveSpit: null, stoveT: 0,   // Печь-погорелица: loaves and coals on their way {k, x0, y0, x, y, t, life, v}, the hero spat out {x, y, t}, no other opens her door before then
    stoveSeen: 0, stoveBreaths: 0, stoveEaten: 0, stoveBites: 0, stoveBaked: 0, stoveLoaves: 0, stoveCoals: 0, stoveBurns: 0, stoveFull: 0, stoveStruck: 0, stoveKills: 0, stoveHungry: 0,
    mimeSeen: 0, mimeDances: 0, mimeCuts: 0, mimeKills: 0, mimeBroke: 0, mimeDashed: 0, mimeBumps: 0, mimeBursts: 0, mimeStruck: 0, mimeShards: 0, mimeOver: 0,   // Передразница: how many came, dances, foes cut and felled, shattered on the crowd, in a dash, on him; bursts, foes they struck; splinters flung, dances danced out
    castleLast: -1e9, castleSeen: 0, castleRuns: 0, castleHits: 0, castleTrod: 0, castleKills: 0, castleBest: 0, castleCracks: 0, castleProps: 0,   // Каменная тура: when one last took aim; how many came, slides, the hero struck, foes crushed, felled by it, the most felled in one slide, cracks, lanterns broken
    elkNext: 0, elkRages: 0, elkCharges: 0, elkGored: 0, elkKills: 0, elkHits: 0, elkLeft: 0, elkCalmed: 0,   // Сохатый: angered, charges, foes gored, felled by it, hero hit, gone off, calmed down
    toadSnaps: 0, toadSndT: -9,   // Жабий язык: shots snapped up by toads, when one was last heard
    heronFlights: 0, heronJabs: 0, heronHits: 0, heronFoes: 0, heronKills: 0, heronGulps: 0,   // Цапля: flights to a pool, strikes, strikes on the hero, on foes, foes felled, swallowed
    tumbleN: 0, tumbleHits: 0, tumbleKills: 0, tumbleBursts: 0, tumbleBurstKills: 0, tumbleBest: 0, tumbleYoung: 0,
    iris: null, irisSeq: 0, irisN: 0, irisMiss: 0, irisDrunk: 0, irisKills: 0, irisPass: 0, irisBest: 0, irisMight: 0, frogN: 0, frogKills: 0, irisSnd: -9, frogSnd: -9,   // Радуга (OMENS): the rainbow (see irisStep), how many stood, looked and found nobody, foes drunk up, felled by the fall, times he ran under one, the most drunk by one, s his blows are heavier yet, frogs made, frogs felled; when one last fell, last croaked
    cloth: null, clothSeq: 0, clothN: 0, clothSat: 0, clothFed: 0, clothAte: 0, clothRolled: 0, clothStruck: 0, clothKills: 0, clothChests: 0, clothGold: 0, clothBest: 0, clothBare: 0, clothSnd: -9,   // Скатерть-самобранка: the one that lies (see clothSystem), how many were laid, foes seated, fed their fill, dishes he ate himself, foes rolled up, struck as they were shaken out, felled, chests, gold, the most fed at one, how many ended with every dish empty, when one last sat down
    fern: null, fernPots: [], fernQ: [], fernSeq: 0, fernN: 0, fernTwined: 0, fernBlooms: 0, fernHits: 0, fernKills: 0, fernOuts: 0, fernDug: 0, fernGold: 0, fernChests: 0, fernBest: 0, fernSnd: -9,   // Цвет папоротника: the flower in his hand, the pots coming out of the earth, flowers about to burst on the felled, its number, flowers picked, foes caught by the ferns, flowers of fire, struck by them, felled, times he looked back, pots, gold in them, chests, the most caught with one flower, when the ferns last rustled
    salute: null, salRows: [], salSeq: 0, salN: 0, salSet: 0, salSeen: 0, salHits: 0, salKills: 0, salBirds: 0, salBirdHits: 0, salBest: 0, salOoh: -9,   // Потешные огни: the rockets in his hands, the rows of them on the ground, rows so far, bundles picked, rockets set, foes that stared, struck by sparks, felled, Firebirds called, struck by her, the most that stared at one row, when they last gasped
    sword: null, swordSeq: 0, swordN: 0, swordSwings: 0, swordHits: 0, swordFelled: 0, swordShots: 0, swordBest: 0, swordLong: 0, swordThrown: 0,   // Меч-кладенец: in his hands or flying, swords drawn, sweeps, blows, felled by it, shots cut, the most one felled, the longest blade, struck by the last flight
    seine: null, seineN: 0, seineCaught: 0, seineFelled: 0, seineStored: 0, seineGems: 0, seineBest: 0, seineHauls: 0,   // Невод: the net behind him, nets cast, foes tangled, felled in it, damage its strands have stored, crystals swept up, the most held at once, nets hauled in
    mortarN: 0, mortarLands: 0, mortarHits: 0, mortarKills: 0, mortarBest: 0,   // Летучая ступа: mortars climbed into, landings, foes struck by them, felled, the most at one landing
    helms: [], helmN: 0, helmKicks: 0, helmRises: 0, helmHits: 0, helmKills: 0, helmChains: 0, helmBest: 0,   // Шлем латника: helmets that rolled aside, kicked, knights that stood again, foes struck by a helmet, felled, helmets sent on by another, most foes one struck
    leaves: [], leafN: 0, leafLit: 0, leafSwept: 0, leafBlazed: 0,   // Метельщица: heaps of smouldering leaves, how many were left, foes that caught fire stepping in one, heaps swept up again, foes set ablaze in such a pile
    stubs: [], stubN: 0, stubStuck: 0, stubPricked: 0,   // Свечница: candle stubs in their pools of wax, how many were left, foes that got wax on them, foes pricked for the wax alone
    dollPins: 0, dollHits: 0, dollKills: 0, dollKinds: 0, dollBest: 0,   // Восковая кукла: pins, foes struck, felled by a pin, kinds pricked, most foes one pin struck
    laps: [], lapN: 0, lapServes: 0, lapBacks: 0, lapOuts: 0, lapLate: 0, lapWounds: 0, lapHits: 0, lapKills: 0,   // Элита с лаптой: balls in play ({id, of: whose, st: 'out' at the hero, 'hop' past the ring, 'back' at her, 'pin' through the crowd, t of dur s, x0, y0 → x1, y1, x, y now, n returns, to, hit}); such elites, balls she batted, he batted back, she missed, he let fall, that wounded him; foes the balls struck, felled
    doors: [], dorN: 0, dorOpens: 0, dorIn: 0, dorSlams: 0, dorFalls: 0, dorHits: 0, dorKills: 0,   // Элита-привратница: her pairs of doors ({id, of: whose, ax, ay by the crowd, bx, by before the hero, t, k knocks but one, open, cd s till the next one in, n gone in}); such elites, pairs opened, foes gone through, slammed by the hero, by her fall, struck by a slam, felled by it
    husks: [], huskQ: [], matN: 0, matOpens: 0, matFelled: 0, matIn: 0, matFoot: 0, matBroke: 0, matBursts: 0, matHits: 0, matKills: 0,   // Элита-матрёшка: her empty shells lying about ({id, x, y, lv, t, of, xp, who}) and those about to burst ({x, y, lv, t, how}); elites, shells opened, felled for good, foes who climbed in, shells trodden on, broken off a foe, bursts, foes struck and felled by splinters
    toyBreaks: 0, toyRuns: 0, toyHits: 0, toyKills: 0,   // Заводная элита: springs broken, runs of the whirl, foes it struck and felled
    waves: [], yokeA: 0, yokeB: 0, yokeTurn: 0, yokeCd: 0, yokeDrinkT: 0, yokeAtA: -1e9, yokeAtB: -1e9, yokeN: 0, yokeHits: 0, yokeKills: 0, yokeBest: 0, yokeDrinks: 0, yokeHeal: 0,   // Коромысло: waves running, crystals in the pail of dead water and of living, whose turn it is, s each rests yet, when each was last tipped, waves sent, foes struck, felled, most by one, times it healed him, health
    vanka: null, vankaCd: CONFIG.hero.vanka.first, vankaN: 0, vankaSlaps: 0, vankaHits: 0, vankaKills: 0, vankaBest: 0, vankaShoves: 0,   // Ванька-встанька: the doll out there, s to his next outing, outings, slaps that landed, foes struck, felled, the most in one outing, times the hero shoved him
    quilts: [], quiltT: 0, scraps: 0, quiltN: 0, quiltScraps: 0, quiltCovered: 0, quiltFelled: 0, quiltBest: 0,   // Лоскутница: her quilts, s to the next look round, scraps in hand, quilts thrown, scraps got, foes covered, felled under one, most under one
    glasses: [], glassT: 1, glassN: 0, glassEchoes: 0, glassHits: 0, glassKills: 0, glassBroke: 0,   // Зеркальщица: her mirrors on the ground, s to the next, how many set, reflections, foes struck by them and by splinters, felled, mirrors shattered
    beads: [], beadCd: 0, beadRow: 0, beadOff: false, beadN: 0, beadTrips: 0, beadFell: 0, beadKills: 0, beadBest: 0, beadGot: 0, beadMend: 0, beadEased: 0,   // Стеклянные бусы: the beads on the ground, s until the string is whole, it is not; down from this string; times it snapped, foes that trod on one, all who fell, felled for good, the most down from one string, beads gathered, health they mended
    yawnT: CONFIG.hero.yawn.first, yawnW: 0, yawnLeft: 0, yawnRow: 0, yawnF: 0, yawnBest: 0, napHits: 0, napFelled: 0, dreamN: 0, dreamAt: -9, dreams: 0, dreamSaved: 0, yawnSnd: -9, napSnd: -9,   // Сон-трава: s till the next yawn, which yawn it is, how many it may still catch, has caught; foes that yawned, the most at one go, blows at sleepers, felled by them
    gild: null, gildT: CONFIG.hero.gild.first, gildQ: [], gildN: 0, gildG: 0, gildBest: 0, gildBroke: 0, gildHit: 0, gildKills: 0, gildFed: 0, gildMend: 0, gildNear: 0, gildSnd: -9,   // Змеёвка: the snake she is now, s till she can be one, golden foes about to fly apart, times she slipped away, foes gilded, the most at a time, broken, struck by the pieces, felled by them, fed to the golden snake, health the gold gave her, foes about her when she is ready
    tale: null, taleN: 0, taleBites: 0, taleBit: 0, taleBest: 0, taleBlown: 0, taleLured: 0, taleBonk: 0, taleKills: 0,   // Сказочница: the beast that is out, beasts shown, the wolf's bites, foes in its jaws, the most at a bite, thrown off by the owl, foes that ran after the hare, heads knocked together, felled by them all
    soloN: 0, soloKicks: 0, soloHit: 0, soloKills: 0, soloBest: 0, soloDone: 0,   // Гусляр: soloists called out, their kicks, foes kicked, felled by the kicks, the most in one kick, soloists that danced to the end
    snakeSeq: 0, snakeN: 0, snakeRings: 0, snakeIn: 0, snakeKills: 0, snakeBest: 0, snakeGrazed: 0, snakeFlew: 0, snakeSnd: -9,   // Золотой полоз: the last one's number, snakes that came, rings closed, foes caught in them, felled by them, the most in one, grazed, struck by the scales
    luchN: 0, luchCast: 0, luchBeats: 0, luchBit: 0, luchRan: 0, luchKills: 0, luchBest: 0, luchSnd: -9,   // Лучина: times it flared, shadows thrown, beats, foes bitten, bitten by a shadow on the run, felled by them, the most in one beat
    gusN: 0, gusStamps: 0, gusDanced: 0, gusHits: 0, gusKills: 0, gusBest: 0, gusReek: 0,   // Гусли-самогуды: tunes played, beats stamped, foes that danced, blows by the stamping, felled by it, the most in one ring, blows by the smoke
    needleN: 0, needleStitch: 0, needlePulls: 0, needlePulled: 0, needleKills: 0, needleBest: 0, needleHid: 0,   // Портновская игла: needles thrown, stitches, threads pulled tight, foes dragged by them, felled, the most on one thread, how many lost sight of him
    hareN: 0, hareHits: 0, hareKills: 0, hareBest: 0,   // Солнечный зайчик: landings, foes struck, felled, most by one landing
    broomN: 0, broomCarried: 0, broomHits: 0, broomKills: 0, broomGems: 0, broomBest: 0, broomMend: 0,   // Помело: sweeps, foes swept along, foes struck, felled, crystals swept in, the biggest pile, health it gave back
    augerN: 0, augerBores: 0, augerKills: 0, augerLine: 0, augerLineKills: 0, augerPulls: 0, augerBest: 0,   // Гномий бурав: augers sent, foes bored into, felled by boring, struck on the way out, felled there, pulled out unfelled, most foes one auger felled   // Перекати-поле: bushes rolled, foes they struck, felled, bursts, felled by the thorns, most foes one took, young bushes let go (Суховей)
    pipeN: 0, thralls: 0, thrallBites: 0, thrallKills: 0, thrallPassed: 0, pipeFed: 0,   // Колдовская свирель: tunes played, foes put under the spell, their bites, foes they bit to death, spells passed on
    rugs: [], rugN: 0, rugNext: 0, rugLoads: 0, rugFlights: 0, rugDrops: 0, rugBrought: 0, rugShot: 0, rugFell: 0, rugFellKills: 0, rugShed: 0, rugRides: 0, rugLandHits: 0,   // Шальной ковёр: the tame ones lying about, their number, when the next may come; times one took riders on, rose, set them down, how many it brought, shot down loaded, riders who fell, who died of it, let go; the hero's rides, foes thrown back where he landed
    gaggles: [], gaggleN: 0, gooseNext: 0, gooseLots: 0, gooseChases: 0, gooseBites: 0, gooseScares: 0, gooseHits: 0, gooseKills: 0, gooseBest: 0,   // Гуси: the gaggles about, their number, when the next may come; chases, bites, scares, foes they knocked aside in flight (killed; most in one)
    plague: null, plagueN: 0, plagueT: 0, locNext: 0, locLots: 0, locStirs: 0, locBreaks: 0, locFlights: 0, locHits: 0, locBest: 0, locFelled: 0, locSwept: 0, locHunts: 0, locPecked: 0,   // Саранча: the swarm there is, its number, when to look for one, when another lot may come; lots, times they darkened, lost heart, rose, struck him, the most at once, swarms felled to the last, swept along, rooks after one, rooks that got one
    rookDives: 0, rookPecks: 0, rookSndT: -9,   // Грач на огонёк: rooks that flew at a glowing spell, that pecked it in time, when one was last heard
    mfQ: [], mfN: 0, mfHits: 0, mfKills: 0, mfSndT: -9,   // Осечка: bursts due this step, casters struck mid-spell, foes the bursts struck and felled, when one was last heard
    lshadeT: 1e9, lshade: null, lshadeN: 0, lshadeHeld: 0, lshadeBest: 0, lshadeSndT: -9,   // Долгая тень: the next sunset, the one now, how many, foes held, most held by one, when a hold was last heard   // Сугробы: foes' shots buried in the snow, when the last one was heard
    hatT: 0, hatCd: CONFIG.hero.hat.first, hatX: 0, hatY: 0, hatFace: 1, hatAt: -1e9, hatOff: -1e9, hatN: 0, hatLost: 0, hatBest: 0, hatHid: 0,   // Шапка-невидимка: s it still hides the hero, s it rests, where they last saw him and which way he faced, when it came down and flew off; times worn, foes fooled in all and at most by one, s hidden in all
    cuckT: CONFIG.hero.cuckoo.first, cuckLeft: 0, cuckBeat: 0, cuckRush: 0, cuckTk: 0, cuckAt: -1e9, cuckN: 0, cuckCalls: 0,   // Часы с кукушкой: s to the next hour, calls left of this one, s to the next of them, s the weapons still hurry, ticks heard, the last call's time; hours struck, calls in all
    hornN: 0, hornAt: -1e9, hornBlows: 0, hornFoes: 0, hornFrights: 0, hornBest: 0,   // Охотничий рог: foes of this streak since the horn last sounded, when it last sounded, how often it sounded, foes it threw back, foes it scared off, most in one blow
    dwT: 1e9, dw: null, dwN: 0, dwHits: 0, dwFelled: 0, dwCrushed: 0, dwKills: 0, dwHero: 0, dwGone: 0, dwBest: 0,   // Сухостой: the next, the one now, how many stood, blows on them, felled, foes under a trunk, felled there, hero under it, sunk back unfelled, most felled by one
    organT: 1e9, organ: null, organN: 0, organNotes: 0, organMiss: 0, organBest: 0, organHits: 0, organKills: 0, organRich: 0, organFull: 0, organLost: 0,   // Хрустальный орган: the next, the one now, how many grew, notes caught and missed, the most in a row, foes struck by the notes, felled, chests, tunes without a miss, left unheard
    gateT: 1e9, gate: null, gateN: 0, gateRuns: 0, gateSlams: 0, gateCrushed: 0, gateKills: 0, gateBest: 0, gateRich: 0, gateLost: 0, gateBreach: 0, gateShots: 0, gateStones: 0, gateSndT: -9,   // Ворота заставы: the next, the one now, how many stood, the hero's runs through, drops of the portcullis, foes under it, felled by it, the most at once, chests, never run through, broken by a guardian, shots stopped, foes struck by the falling stones, when a shot was last heard on it
    hutT: 1e9, hut: null, hutN: 0, hutSat: 0, hutLost: 0, hutTrod: 0, hutKicks: 0, hutThumps: 0, hutKills: 0, hutPies: 0, hutBest: 0,   // Избушка на курьих ножках: the next, the one now, how many came, how many he got before the door of, how many left unfaced; foes trodden on, kicked, struck by the thump, felled; pies eaten, the most foes one has kicked
    bkhT: 1e9, bkh: null, bkhN: 0, bkhCuts: 0, bkhHits: 0, bkhKills: 0, bkhBest: 0, bkhGot: 0, bkhWhole: 0, bkhRich: 0, bkhLost: 0,   // Бархан: the next, the one now, how many came, pieces of crest brought down, blows dealt, foes felled, most felled by one, foes struck, whole crests down, chests, blown away
    smanT: 1e9, sman: null, smanBalls: [], smanN: 0, smanRolled: 0, smanUp: 0, smanBig: 0, smanLost: 0, smanShots: 0, smanYeti: 0, smanNudge: 0, smanThrows: 0, smanHits: 0, smanKills: 0, smanSpoilt: 0, smanBest: 0,   // Снеговик: the next, the ball or the snowman, his snowballs in flight; how many lay, how far rolled, stood up, of them full size, left; shots buried, yetis' balls stuck on, foes shoved; thrown, struck, felled, casters put off, the most felled by one
    drakeT: 1e9, drake: null, drakeN: 0, drakeTaken: 0, drakeLost: 0, drakeHatched: 0, drakeWarm: 0, drakeGulps: 0, drakeBlows: 0, drakeHits: 0, drakeKills: 0, drakeBest: 0, drakeSips: 0,   // Драконье яйцо: the next, the one now, how many lay, picked up, left lying, hatched, s warmed by a fire, burns that warmed it, breaths, foes burnt by them, felled, most by one dragon, fires it drank
    samT: 1e9, samovar: null, samN: 0, samCones: 0, samBoils: 0, samCold: 0, samHits: 0, samKills: 0, samBest: 0, samShots: 0, samTeas: 0, briskT: 0,   // Самовар: the next, the one now, how many stood, cones thrown in, boiled, gone cold, foes scalded, felled by steam, most by one, shots blown away, teas drunk; how long the tea still quickens him
    sundewT: 1e9, sundew: null, dewN: 0, dewEaten: 0, dewBites: 0, dewHits: 0, dewBlooms: 0, dewWithers: 0, dewXp: 0,   // Росянка: the next, the one now, how many unfolded, foes eaten, elites bitten, times it stung the hero, bloomed, withered, crystals' worth given back
    rickT: 1e9, rick: null, rickN: 0, rickLit: 0, rickByFoe: 0, rickGone: 0, rickSet: 0, rickKills: 0, rickEmbers: 0, rickBest: 0,   // Скирда: the next, the one now, how many stood, set alight (by a burning foe), blown away unlit, foes it set alight, felled burning, tufts flung, most from one
    ploughT: 1e9, plough: null, ploughN: 0, ploughTaken: 0, ploughGone: 0, ploughRings: 0, ploughHits: 0, ploughKills: 0, ploughBest: 0,   // Обережная борозда: the next, the one now, how many came, taken, left, rings closed, foes struck, felled, most felled by one ring
    funnelT: 1e9, funnel: null, funnels: 0, funnelEv: 0, funnelBest: 0, funnelHits: 0, funnelKills: 0,   // Воронка
    herdT: 1e9, herdLeft: 0, herdNext: 0, herd: null, herdN: 0, herds: 0, herdEv: 0, herdBest: 0, trampled: 0,   // Сумеречное стадо
    tideT: 1e9, tideOn: false, tideEnd: 0, tide: 0, tides: 0, tideWet: false, tidesDry: 0,   // Прилив (and the ones the hero kept out of the mire)
    windT: 1e9, windOn: false, windEnd: 0, windDir: 1, wind: 0, winds: 0, windEv: 0, windBest: 0,   // Метель (crystals picked up in one, the most)
    avalT: 1e9, aval: null, avalN: 0, avalanches: 0, avalHits: 0, avalDry: 0, avalBest: 0, buried: 0,   // Лавина (foes buried in one, the most)
    riftT: 1e9, rift: null, riftN: 0, rifts: 0, riftHits: 0, riftDry: 0, riftKills: 0, riftBest: 0,   // Разлом: the next, the open one, how many came, hero burnt (at the opening), dry ones, foes it burnt
    frights: 0, frightCue: -1e9,   // Страшная личина: foes scared off, when the last cry sounded
    seasonRanks: 0, seasonTop: 0, seasonFelled: 0, restlessDue: 0, restlessUp: 0, restlessDown: 0, sapPlanted: 0, sapTrips: 0, sapBursts: 0, sapHits: 0, sapFoes: 0, sapKills: 0, sapGas: 0, lastSap: -1e9, quarrelShots: 0, quarrelHits: 0, quarrelFoes: 0, quarrelKills: 0, quarrelGrazes: 0, lastQuarrel: -1e9, lensSpots: 0, lensBurns: 0, lensFoes: 0, lensKills: 0, lastLens: -1e9, jetSweeps: 0, jetBurns: 0, jetFoes: 0, jetKills: 0, lastJet: -1e9, skateSeen: 0, skateBites: 0, skateTurns: 0, skateSprays: 0, skateWet: 0, leopardLeaps: 0, leopardBack: 0, leopardHits: 0, moleRuns: 0, moleBites: 0, moleLost: 0, moleRingT: 0, pace: 0, strawBurn: 0, crowHops: 0, crowFreezes: 0, crowBites: 0, crowSndT: 0, arrowStuck: 0, arrowKills: 0, veilShots: 0, veilHits: 0, strewN: 0, strewFoes: 0, strewKills: 0, cat: null, catAt: 0, catRuns: 0, catTrips: 0, catCrits: 0, catKills: 0, catSndT: -1e9,   // «Матёрые»: ranks gained, foes at the top rank, ranked foes felled
    gyres: [], gyreUp: 0, gyreChips: 0, gyreBroken: 0, gyreRegrown: 0, gyreHits: 0,   // Элита в каменном вихре: its whirling stones; elites, blows taken, broken, grown back, strikes on the hero
    hurlGrabs: 0, hurls: 0, hurlHits: 0, hurlFoes: 0, hurlKills: 0, hurlDrops: 0, rewindN: 0, rewindHeal: 0, rewindBroken: 0, pouchSlow: 0, pouchDrops: 0, pouchWarned: false, yearT: 0, yearSeason: -1, yearTurns: 0, yearSpring: 0, harvUps: 0, harvThrows: 0, harvHits: 0, harvCuts: 0, harvKills: 0, harvDrops: 0, burrs: [], burrSpot: 0, burrThrown: 0, burrStuck: 0, burrPeak: 0, burrExtra: 0, burrShed: 0, swap: null, swapAt: -1e9, swaps: 0, swapSnaps: 0, swapCrowd: 0, swapHurts: 0,   // Элита-подменыш: the flight on, when he last landed, places traded, threads broken, foes round him as he landed, wounds in the second and a half after
    shackle: null, shackles: 0, shackMiss: 0, shackSnaps: 0, shackOpen: 0, shackFall: 0, shackDrag: 0, shackTaut: 0, shackHeld: 0, charms: [], charmsUp: 0, charmsTouched: 0, charmsChipped: 0, charmsFaded: 0, charmGlances: 0, charmCut: 0,   // Заговорённая элита: the stones standing; raised, broken by a touch, by weapons, crumbled with their elite; blows glanced, harm held back
    thunderT: 1e9, thunder: null, thunderN: 0, thunders: 0, thunderHits: 0, thunderBurns: 0, thunderDry: 0, thunderKills: 0, thunderBest: 0, thunderBolts: 0, thunderCells: 0,   // Сухая гроза: the next, the one on, how many came, burnt the hero (storms, burns), dry ones, foes it burnt, bolts, cells that burnt
    rainT: 1e9, raining: false, rainEnd: 0, rainAcc: 0, rainHit: false, rains: 0, rainsDry: 0,   // Огненный дождь
    kills: 0, pendingLevels: 0, pendingChests: 0, chestQ: [], bossKills: 0, evolutions: 0, firstHurt: null, hurtFrom: null, dashCd: 0, dashSpare: 0, spareCd: 0, spareMax: 0, spareUsed: 0,
    hurtBy: {}, lastHurt: null,        // health lost per source (a foe's type or a map event), and the last one: «Раны» in the results
    dodges: 0,                         // foes' shots that grazed past the hero (CONFIG.graze)
    blown: 0,                          // foes' shots the Ветряной оберег blew away
    wellsOpened: 0, abyssGems: 0, wellHealed: 0,   // pools the Сумеречный омут opened; crystals the Бездна sent to the hero; what Перевозчица's bursts mended
    rallied: 0,                        // foes a fallen standard-bearer's banner sped up (each time it took one in)
    revenges: 0, revengeDmg: 0, shellTurned: 0, bumps: 0, bumpDmg: 0, bowlBest: 0, beeStings: 0, beeHops: 0, sageDoubles: 0, sageXp: 0, sageFxAt: -1e9, flintLit: 0, flintFxAt: -1e9, tempers: 0, temperBest: 0, temperFxAt: -1e9, foxT: 0, foxAt: -1e9, foxSide: 1, foxDodges: 0, leafPool: 0, leafCalm: 0, leafOn: false, leafIn: 0, leafMended: 0, leafMends: 0, soulsCaught: 0, soulVolleys: 0, soulFlames: 0, soulFxAt: -1e9, soulFxN: 0, threadPegs: 0, threadTwangs: 0, threadHits: 0, psnOn: false, sporePuffs: 0, sporeLayers: 0, sporeFull: 0, poisonDmg: 0, poisonKills: 0, streak: 0, streakAt: -1e9, streakMark: 0, streakBest: 0, streakMarks: 0, streaks: 0,   // …Серия: foes in a row now, when the last fell, the next mark, the best, marks reached, streaks shown; Медвежья лапа: foes knocked over by flying ones, what that dealt, the longest run of skittles
           // Медальон возмездия: the rings its wounds struck back with, and what they dealt
    blocked: 0,   // shots that shattered on a Ледяной щитоносец's slab
    jolts: [], joltN: 0, joltDmg: 0, joltKills: 0, joltLost: 0, joltBest: 0, joltHop: 0, pureHit: false,   // Искра в склянке: sparks in flight, thrown, what they dealt and felled, ones whose foe fell first, the longest chain
    gathered: 0,                       // crystals Мельник's wind carried to him
    stillT: 0, lullOn: false,          // how long the hero has stood still; Затишье is speeding his weapons
    beastOn: false, beastAt: -9, beastT: 0,   // Загнанный зверь: on now; when it last growled; seconds spent enraged
    shadeBlinks: 0,                    // Теневая элита: times one went into its shadow
    cones: 0, coneHops: 0, coneHits: 0, coneHopHits: 0, lastCone: -1e9,   // Белка-шишкомёт: cones thrown, bounced on, struck the hero (of them on the bounce)
    boulders: 0, boulderHits: 0,   // Глыба стража: boulders hurled, the ones that struck the hero
    lastMuck: -9, mucks: 0, muckHits: 0,   // Кикимора: when one last threw, clumps thrown, the ones that struck the hero
    lastDam: -9, damId: 0, dams: 0, damLogs: 0, damBumpT: 0, damFoeT: 0,   // Бобр-запрудник: when one last slapped, dams raised, logs, seconds the hero / foes leant on a log
    lastRing: -9, rings: 0, ringHits: 0, ringGaps: 0,   // Кварцевый звонарь: when one last rang, rings rung, rings that struck the hero, rings he let by through an opening
    lastBlow: -1e9, blows: 0, blowHits: 0, blownBy: 0, blownAt: -1e9,
    lastWhirl: -1e9, whirls: 0, whirlHits: 0, whirlFoes: 0,   // Каторжник: when one last swung his ball up, whirls, blows on the hero, foes it smashed
      // Ветродуй: when one last blew, blasts, blasts that caught the hero, how far they pushed him, when last
    flailHits: 0,                      // Цепной кистень: blows its balls struck
    vineLatches: 0, vineSips: 0, vineHealed: 0,   // Жадная лоза: foes its shoots caught, sips they drank, health they gave back
    discThrows: 0, discGlances: 0, discPearls: 0,   // Зеркальный диск: discs flung, glances off the edges of the view, shots its evolution turned back
    trail: [], heel: null, heelFrom: 0, heelHits: 0, heelWarn: false,   // «Тень по пятам»: the hero's path [t, x, y], his shadow on it, when it set out, its blows, the warning given
    fatePick: null, fated: 0,         // «Жребий»: the card the run drew for the cards now dealt, cards it gave this run
    full: CONFIG.hunger.max, starveT: 0, starved: 0, starveDmg: 0, fed: 0,   // «Голодный край»: fullness, the next bite of hunger, seconds and health lost starving, fullness eaten
    melted: 0,                         // crystals that melted away on the ground («Тающие кристаллы»)
    trace: [], traceLow: 1, traceEvery: CONFIG.trace.every, traceT: CONFIG.trace.every,   // Ход забега: [time, lowest health %] per stretch
    marks: [], brinks: 0, brink: false,   // and its turning points [time, kind, id]; times the hero came back from the brink
    dmgBy: {}, dmgSrc: null,           // damage dealt per weapon id, for the run summary
    killsBy: {},                       // kills per enemy type, banked into the bestiary
    killsW: {}, killsWBanked: {},      // Мастерство оружия: kills per weapon id (the blow that beat the foe), and what is banked of it
    spawnAcc: 0, nextBoss: CONFIG.bossEvery, nextElite: CONFIG.elite.first, nextSwarm: CONFIG.swarmEvery,
    dusk: false,                       // late game has begun (minute CONFIG.late.from)
    finale: false, won: false,         // the Dusk Lord has come / has been beaten
    endless: false, endlessFrom: 0, nextLord: 0, lordsDown: 0, nightMin: 0,   // Вечная ночь: the run goes on after the win
    boss: null, over: false, events: [], nextId: 1, buildVersion: 0,
    grid: new Map(),
  };
  if (MAPS[s.mapId].meteors) s.rainT = CONFIG.meteor.first;
  if (MAPS[s.mapId].rift) s.riftT = CONFIG.rift.first;
  if (MAPS[s.mapId].thunder) s.thunderT = CONFIG.thunder.first;
  if (MAPS[s.mapId].blizzard) s.windT = CONFIG.blizzard.first;
  if (MAPS[s.mapId].avalanche) s.avalT = CONFIG.avalanche.first;
  if (MAPS[s.mapId].tide) s.tideT = CONFIG.tide.first;
  if (MAPS[s.mapId].herd) s.herdT = CONFIG.herd.first;
  if (MAPS[s.mapId].alarm) s.alarmT = CONFIG.alarm.first;
  if (MAPS[s.mapId].watch) s.watchT = CONFIG.watch.first;
  if (MAPS[s.mapId].mill) s.millT = CONFIG.mill.first;
  if (MAPS[s.mapId].pendulum) s.pendT = CONFIG.pendulum.first;
  if (MAPS[s.mapId].gate) s.gateT = CONFIG.gate.first;
  if (MAPS[s.mapId].sail) s.sailT = CONFIG.sail.first;
  if (MAPS[s.mapId].caravan) s.caravanT = CONFIG.caravan.first;
  if (MAPS[s.mapId].plough) s.ploughT = CONFIG.plough.first;
  if (MAPS[s.mapId].longshade) s.lshadeT = CONFIG.longshade.first;
  if (MAPS[s.mapId].rick) s.rickT = CONFIG.rick.first;
  if (MAPS[s.mapId].samovar) s.samT = CONFIG.samovar.first;
  if (MAPS[s.mapId].drake) s.drakeT = CONFIG.drake.first;
  if (MAPS[s.mapId].snowman) s.smanT = CONFIG.snowman.first;
  if (MAPS[s.mapId].barkhan) s.bkhT = CONFIG.barkhan.first;
  if (MAPS[s.mapId].hut) s.hutT = CONFIG.hut.first;
  if (MAPS[s.mapId].sundew) s.sundewT = CONFIG.sundew.first;
  if (MAPS[s.mapId].deadwood) s.dwT = CONFIG.deadwood.first;
  if (MAPS[s.mapId].cavein) s.caveT = CONFIG.cavein.first;
  if (MAPS[s.mapId].gas) s.gasT = CONFIG.gas.first;
  if (MAPS[s.mapId].vein) s.veinT = CONFIG.vein.first;
  if (MAPS[s.mapId].shaft) s.shaftT = CONFIG.shaft.first;
  if (MAPS[s.mapId].organ) s.organT = CONFIG.organ.first;
  if (MAPS[s.mapId].geyser) s.geyserT = CONFIG.geyser.first;
  if (MAPS[s.mapId].hotspring) s.springT = CONFIG.hotspring.first;
  if (MAPS[s.mapId].funnel) s.funnelT = CONFIG.funnel.first;
  if (MAPS[s.mapId].fairy) s.fairyT = CONFIG.fairy.first;
  if (MAPS[s.mapId].wisps) s.wispT = CONFIG.wisps.first;
  if (MAPS[s.mapId].murk) s.murkT = CONFIG.murk.first;
  recalcStats(s);   // first, so the hero's own extra blade is in the starting weapon
  s.dashSpare = s.stats.dashMore;   // Ветер в сапогах: the second dash is ready from the start
  s.kitLeft = s.stats.kit || 0; s.kitTurn = false; s.kitsOpened = 0;   // Походный мешок: item choices yet to come at CONFIG.kit.at
  addWeapon(s, HEROES[s.heroId].weapon);
  forgeStart(s);
  s.hero.hp = s.hero.maxHp;
  return s;
}

// Походный мешок (Sanctuary): past the map's title the hero opens his pack: a card choice of items he has not got (no
// weapons, no boons), taken like a level's cards, as many times as the levels bought. Never on top of other cards
function kitSystem(s) {
  if (s.t < CONFIG.kit.at || s.kitTurn || s.pendingLevels || s.pendingChests || s.offer) return;
  s.kitLeft--; s.kitTurn = true; s.pendingLevels++; s.kitsOpened = (s.kitsOpened || 0) + 1;
  addFx(s, { type: 'kit', x: s.hero.x, y: s.hero.y, t: 0, life: 0.9 });
  s.events.push('kitopen');
}

// Кузня (Sanctuary): the hero's own weapon starts the run a level or two up, and sparks fly off the anvil as the run opens
function forgeStart(s) {
  const w = s.weapons[0], up = Math.min(s.stats.forge || 0, (WEAPONS[w.id].max || 1) - w.level);
  if (up <= 0) return;
  w.level += up; restat(s, w); s.buildVersion++;
  addFx(s, { type: 'forge', x: s.hero.x, y: s.hero.y, t: 0, life: 1.4 + 0.36 * up, n: up, lv: w.level, icon: WEAPONS[w.id].icon });
  s.events.push(up > 1 ? 'forge2' : 'forge');
}

// ---------- stats & build ----------

// combined value of one challenge modifier over the run's active challenges
function chMod(s, key, base, fold) {
  let v = base;
  for (const id of s.challenges || []) { const m = CHALLENGES[id].mods; if (m[key] !== undefined) v = fold(v, m[key]); }
  return v;
}
// «Тающие кристаллы»: seconds a crystal lies on the ground before it melts (0: never)
function gemMelt(s) { return chMod(s, 'gemLife', 0, (a, v) => a ? Math.min(a, v) : v); }
// «Гололёд»: how fast the hero's speed eases toward the stick (0 = at once, the usual footing)
function iceGrip(s) { return chMod(s, 'grip', 0, (a, v) => a ? Math.min(a, v) : v); }
// «Тень по пятам»: how many seconds behind the hero his shadow walks (0: no shadow)
function heelLag(s) { return chMod(s, 'heels', 0, (a, v) => a ? Math.min(a, v) : v); }
// «Кровавая луна»: is the moon trial on this run; and where the moon stands at time t: the next (or present) rise `n`,
// its `start`, whether it is `up` and the seconds `left` till it rises (or, while up, till it sets)
function moonTrial(s) { return chMod(s, 'moon', 0, (a, v) => Math.max(a, v)) > 0; }
function moonPhase(t) {
  const M = CONFIG.moon, k = t - M.first;
  const n = k < 0 ? 0 : Math.floor(k / M.every) + (k % M.every < M.dur ? 0 : 1), start = M.first + n * M.every, up = t >= start && t < start + M.dur;
  return { n, start, up, left: up ? start + M.dur - t : start - t };
}
function moonSystem(s) {
  if (!moonTrial(s)) return;
  const M = CONFIG.moon, P = moonPhase(s.t);
  if (!P.up && P.left <= M.warn && s.moonWarn !== P.n) { s.moonWarn = P.n; s.events.push('moonwarn'); }
  if (P.up !== !!s.moonUp) {
    s.moonUp = P.up;
    if (P.up) { s.moons++; s.events.push('moonrise'); addFx(s, { type: 'flash', c: '200,30,60', t: 0, life: 0.9 }); } else s.events.push('moonset');
  }
}
// «Матёрые»: every plain foe ages; each `every` s alive it gains a rank (up to `max`): more health (its wound kept), pace,
// bite and crystal, all counted off what it came with
// «Неупокоенные»: some of the fallen get up once more, as pale shades, quicker than before, that leave no crystal (CONFIG.restless)
function restlessOn(s) { return chMod(s, 'restless', 0, (a, v) => Math.max(a, v)) > 0; }
// «Забытые капканы»: old traps lie about the field and catch the hero and the foes alike (trapSystem, CONFIG.snares)
function snaresOn(s) { return chMod(s, 'snares', 0, (a, v) => Math.max(a, v)) > 0; }
function restlessOk(e) {
  if (e.boss || e.elite || e.prop || e.restless || e.swallowed || e.chain != null) return false;
  const d = ENEMIES[e.type];
  return !(d.egg || d.final || d.chain || d.rise || d.thief || d.song || d.watch || d.lord);
}
function restlessQueue(s, e) {
  const R = CONFIG.restless, hp = e.maxHp * R.hp;
  s.risers.push({ t: R.wait, e: { ...e, dead: false, restless: true, risen: true, hp, maxHp: hp, xp: 0, speed: e.speed * R.speed, kbx: 0, kby: 0, flash: 0, state: null, stateT: 0,
    marked: false, boundBy: 0, gem: null, eatT: 0, burnT: 0, slowT: 0, fearT: 0, lost: null } });
  s.restlessDue++;
  addFx(s, { type: 'restlessmark', x: e.x, y: e.y, t: 0, life: R.wait + 0.05, seed: e.id });
}
function seasonedOn(s) { return chMod(s, 'seasoned', 0, (a, v) => Math.max(a, v)) > 0; }
function seasonSystem(s, dt) {
  const V = CONFIG.seasoned, cap = CONFIG.hero.speed * V.cap;
  for (const e of s.enemies) {
    if (e.dead || e.boss || e.elite || e.prop || e.sleep || e.illusion || e.chain != null) continue;
    const d = ENEMIES[e.type];
    if (d.egg || d.final || d.chain) continue;
    e.age = (e.age || 0) + dt;
    const rank = (e.vet || 0);
    if (rank >= V.max || e.age < V.every * (rank + 1)) continue;
    if (!e.vb) e.vb = { hp: e.maxHp, speed: e.speed, dmg: e.dmg, xp: e.xp };
    const b = e.vb, k = rank + 1;
    e.vet = k; e.maxHp += b.hp * V.hp; e.hp += b.hp * V.hp;
    e.speed = Math.max(e.speed, Math.min(b.speed * (1 + V.speed * k), cap)); e.dmg = b.dmg * (1 + V.dmg * k); e.xp = b.xp * (1 + V.xp * k);
    s.seasonRanks++; if (k === V.max) s.seasonTop++;
    addFx(s, { type: 'rankup', x: e.x, y: e.y, r: e.r, k, t: 0, life: 0.6 });
    s.events.push('rankup');
  }
}
// «Тесный круг»: is the dusk closing in round the start this run
function closingOn(s) { return chMod(s, 'closing', 0, (a, v) => Math.max(a, v)) > 0; }
// the ring's radius at time t, and the ring it is closing to (with how far into its warning and shrinking we are)
function closeRing(t) {
  const C = CONFIG.closing;
  let r = C.r[0], next = null;
  for (let i = 0; i < C.at.length; i++) {
    if (t < C.at[i]) break;
    const t1 = C.at[i] + C.warn, k = Math.max(0, Math.min(1, (t - t1) / C.shrink));
    const e = k * k * (3 - 2 * k);   // eased: it starts and ends gently
    r = C.r[i] + (C.r[i + 1] - C.r[i]) * e;
    next = k < 1 ? { r: C.r[i + 1], i, warn: t < t1, left: t < t1 ? t1 - t : C.shrink * (1 - k) } : null;
    if (k < 1) break;
  }
  return { r, next };
}
function goldMultiplier(ids) { return 1 + (ids || []).reduce((n, id) => n + (CHALLENGES[id] ? CHALLENGES[id].gold : 0), 0); }
// gold a run banks per coin picked up: challenges, plus the first daily run of the day
function runGoldMul(s) { return goldMultiplier(s.challenges) * (s.dailyBonus ? CONFIG.daily.bonus : 1); }

// Вызов дня: hero, map, challenge and run seed follow from the date key ('2026-12-02') alone
function dailySetup(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;   // neighbouring dates far apart
  const seed = (h >>> 0) & 0x7fffffff, rng = makeRng(seed);
  const pick = o => { const k = Object.keys(o); return k[Math.floor(rng() * k.length)]; };
  return { seed, hero: pick(HEROES), map: pick(MAPS), chal: pick(CHALLENGES) };
}

// `extra`: Зеркало-двойник's `amount`, added to the weapon's count of arrows, blades, wolves, runes…
function weaponStats(id, level, extra = 0) {
  const def = WEAPONS[id];
  const st = { ...def.base };
  for (let i = 0; i < level - 1; i++) {
    const m = def.levels[i].mod;
    for (const k in m) st[k] += m[k];
  }
  if (extra && st.count !== undefined) st.count += extra;
  else if (extra && st.flares !== undefined) st.flares += extra;   // the holy flame has no count: the mirror gives it tongues
  else if (extra && st.rows !== undefined) st.rows += extra;   // nor has the star trail: the mirror lays another row of stars beside it
  return st;
}
// …plus Танцовщица клинков's own extra blade for the rune blades and their evolution, Пасечница's bee for the swarm
const extraCount = (s, id) => { const st = s.stats || {}, k = WEAPONS[id].kind || id; return (st.amount || 0) + (k === 'orbit' ? st.bladeCount || 0 : 0) + (k === 'bees' ? st.beeCount || 0 : 0) + (k === 'bubble' ? st.bubbleMore || 0 : 0) + (k === 'lasso' ? st.lassoMore || 0 : 0) + (k === 'pipe' ? st.pipeMore || 0 : 0) + (k === 'tumble' ? st.tumbleMore || 0 : 0) + (k === 'auger' ? st.augerMore || 0 : 0); };   // …and Пасечница's bee, Мыловарка's bubble, Табунщик's noose, Дударь's tune, Дед Ковыль's bush, Рудознатец's auger
const restat = (s, w) => { w.st = weaponStats(w.id, Math.min(w.level, WEAPONS[w.id].max || w.level), extraCount(s, w.id)); };

function addWeapon(s, id) {
  s.weapons.push({ id, level: 1, cd: 0.3, tick: 0, st: weaponStats(id, 1, extraCount(s, id)), blades: [], radius: 0 });
  s.buildVersion++;
}

function recalcStats(s) {
  const st = { ...BASE_STATS };
  for (const id in s.meta) if (SHRINE[id]) st[SHRINE[id].stat] += SHRINE[id].per * Math.min(s.meta[id], SHRINE[id].max);
  const hm = HEROES[s.heroId] ? HEROES[s.heroId].mods : {};
  for (const k in hm) st[k] += hm[k];
  for (const id in s.passives) {
    const p = PASSIVES[id];
    st[p.stat] += p.per * s.passives[id];
  }
  for (const id in s.boons) if (BOONS[id].stat) st[BOONS[id].stat] += BOONS[id].per * s.boons[id];   // Сверх предела
  let omenHp = 1;   // Знамения
  for (const id of s.omens) { const o = OMENS[id]; if (o.mods) for (const k in o.mods) st[k] += o.mods[k]; omenHp *= o.hpMul || 1; }
  if (hasOmen(s, 'wrath')) { const W = CONFIG.omen.wrath; st.might += Math.min(W.cap, Math.floor(s.kills / W.per) * W.step); }
  if (hasOmen(s, 'hunt')) { const H = CONFIG.omen.hunt; st.might += Math.min(H.cap, s.trophies) * H.step; }
  if (hasOmen(s, 'thick')) st.might += s.thick * CONFIG.omen.thick.step;   // В гуще: the foes pressing round him
  if (hasOmen(s, 'rush')) st.might += s.rush * CONFIG.omen.rush.step;   // Разбег: the seconds run without a stop
  if (hasOmen(s, 'place') && s.placeLeft > 0) st.might += CONFIG.omen.place.might;   // Место силы: in the golden circle, and `linger` s after
  if (s.irisMight > 0) st.might += CONFIG.omen.iris.might;   // Радуга: he has run under it
  if (hasOmen(s, 'fork') && s.forkMight > 0) st.might += CONFIG.omen.fork.might.might;   // Распутье: the sword's road
  if (hasOmen(s, 'year')) { const Y = CONFIG.omen.year, n = s.yearSeason;   // Колесо года: what the season gives
    if (n === 0) st.regen += Y.regen; else if (n === 1) st.might += Y.might; else if (n === 2) st.growth += Y.growth; }
  if (hasOmen(s, 'poise')) st.might += s.poise * CONFIG.omen.poise.step;   // Без царапины: the steps grown since the last wound   // Охотничий азарт: the elites felled since
  st.might += chMod(s, 'might', 0, (a, v) => a + v);
  st.might += (s.whets || 0) * CONFIG.trader.wares.whet.per;   // Точильные камни from the merchant
  if (s.forkWeak > 0) st.might *= CONFIG.omen.fork.mend.weak;   // Распутье: the price of the heart's road
  if (s.apartLack > 0) st.might *= 1 - CONFIG.apart.weak * s.apartLack;   // «Душа нараспашку»: a soul short of its sparks
  st.maxHp = Math.round(st.maxHp * chMod(s, 'hpMul', 1, (a, v) => a * v) * omenHp);
  st.cd = Math.max(0.4, st.cd);
  s.stats = st;
  const h = s.hero;
  h.maxHp = st.maxHp - (s.scar || 0);   // «Шрамы»: the scars take their part off it till the next level
  h.hp = Math.min(h.hp, h.maxHp);
}

// Перо буревестника: a dash cuts each foe it passes once, and throws it aside, away from its line
function dashCut(s, h) {
  const F = CONFIG.dash.feather, cut = h.cut || (h.cut = []), src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, h.x, h.y, F.r, e => {
    if (e.prop || cut.includes(e.id)) return;
    cut.push(e.id);
    const side = (e.x - h.x) * -h.dashY + (e.y - h.y) * h.dashX >= 0 ? 1 : -1;
    damageEnemy(s, e, F.cut * s.stats.feather, -h.dashY * side, h.dashX * side, F.kb);
    for (let i = 0; i < 3; i++) addFx(s, { type: 'spark', x: e.x, y: e.y - 2, vx: (h.dashX * 60 + (s.rng() - 0.5) * 40), vy: (h.dashY * 60 - 20 + (s.rng() - 0.5) * 30), c: i ? '#d6deef' : '#ffffff', t: 0, life: 0.3 });
    s.events.push('cut');
  });
  s.dmgSrc = src;
}

// Рывок: a short dash along the stick, or where the hero faces when it is let go; the hero cannot be hurt meanwhile
function dashHero(s, ix, iy) {
  const h = s.hero, D = CONFIG.dash, spare = s.dashCd > 0 && s.dashSpare > 0;   // Ветер в сапогах: the dash held in store
  if ((s.dashCd > 0 && !spare) || h.dashT > 0) return false;
  let l = Math.hypot(ix, iy);
  if (l < 0.2) { ix = h.moving ? h.dirX : h.facing || 1; iy = h.moving ? h.dirY : 0; l = Math.hypot(ix, iy) || 1; }
  h.dashX = ix / l; h.dashY = iy / l; h.dashT = D.dur;
  h.iframes = Math.max(h.iframes, D.iframes);
  const cd = D.cd * (1 - D.feather.cd * s.stats.feather);
  if (spare) { s.dashSpare--; s.spareUsed = (s.spareUsed || 0) + 1; if (!(s.spareCd > 0)) s.spareCd = s.spareMax = cd; }   // it comes back on its own
  else s.dashCd = s.dashMax = cd;
  s.dashes = (s.dashes || 0) + 1;
  h.cut = [];   // Перо буревестника: who this dash has cut already
  if (Math.abs(h.dashX) > 0.1) h.facing = h.dashX > 0 ? 1 : -1;
  addFx(s, { type: 'puff', x: h.x, y: h.y + 8, r: 4, t: 0, life: 0.35 });
  s.events.push(spare ? 'dash2' : 'dash');
  return true;
}

// ---------- main step ----------

function stepGame(s, dt, input) {
  if (s.over) return;
  s.t += dt;
  if (s.streak && s.t - s.streakAt > CONFIG.streak.gap) streakEnd(s);
  const h = s.hero, st = s.stats;

  // hero movement
  let ix = input.x || 0, iy = input.y || 0;
  const il = Math.hypot(ix, iy);
  if (il > 1) { ix /= il; iy /= il; }
  s.pace = Math.min(1, il);   // how far the stick is pushed: a hero who creeps is heard from nearer (Слепыш)
  if (h.chillT > 0) h.chillT -= dt;
  const air = inMortar(s);   // Летучая ступа: up in the air nothing on the ground holds him
  h.wade = !air && (!!bogAt(s, h.x, h.y + CONFIG.bog.foot) || (s.hazards.length > 0 && !!muckAt(s, h.x, h.y + CONFIG.bog.foot)) || iceOpenAt(s, h.x, h.y + CONFIG.bog.foot));   // knee-deep in the mire (or in a puddle a Кикимора threw)
  const B = CONFIG.omen.beast, beast = hasOmen(s, 'beast') && h.hp > 0 && h.hp < h.maxHp * B.below;   // Загнанный зверь: wounded below half, he fights harder
  if (beast && !s.beastOn && !(s.t - s.beastAt < B.cue)) { s.beastAt = s.t; s.events.push('beast'); }   // the growl, not again while health hovers at the line
  s.beastOn = beast;
  if (beast) s.beastT += dt;
  const load = pouchLoad(s);   // «Тяжёлая сума»: the crystals toward the next level weigh him down
  if (load > 0) {
    s.pouchSlow += CONFIG.pouch.slow * load * dt;
    if (load >= CONFIG.pouch.warn && !s.pouchWarned) { s.pouchWarned = true; s.events.push('pouchheavy'); }
  }
  const sp = CONFIG.hero.speed * (1 - CONFIG.pouch.slow * load) * st.speed * (h.chillT > 0 ? h.chill : 1) * (h.wade ? CONFIG.bog.slow : 1) * (1 - (s.latchSlow || 0))   // Лесной клещ: ticks weigh him down
    * (beast ? 1 + B.speed : 1) * (s.ropeT > 0 ? ENEMIES.trapper.rope.slow : 1) * (s.foxT > 0 ? CONFIG.hero.fox.speed : 1)   // Снежные ловчие: feet tangled in the rope; Лисий хвост: off after a dodge
    * (s.plough && s.plough.held ? CONFIG.plough.slow : 1)   // Обережная борозда: dragging the plough
    * (s.briskT > 0 ? CONFIG.samovar.speed : 1)   // Самовар: hot tea in him
    * (s.sman && s.sman.push ? 1 - CONFIG.snowman.heavy * s.sman.q : 1)   // Снеговик: rolling the ball
    * (s.gild ? CONFIG.hero.gild.speed : 1)   // Змеёвка: a little snake
    * (air ? CONFIG.props.mortar.speed : 1);
  if (s.dashCd > 0) s.dashCd -= dt;
  if (s.spareCd > 0 && (s.spareCd -= dt) <= 0 && s.dashSpare < st.dashMore) {   // Ветер в сапогах: a stored dash is back
    s.dashSpare++; s.events.push('dashback');
    if (s.dashSpare < st.dashMore) s.spareCd += s.spareMax;   // and the next one starts to fill (two in store: the herald with the boots)
  }
  const grip = air ? 0 : iceGrip(s);
  let puller = null;
  if (h.pullT > 0) {   // on a marsh angler's line: a dash tears free, and so does his death
    puller = s.enemies.find(e => e.id === h.pullBy && !e.dead);
    if (!puller || (input.dash && (s.dashCd <= 0 || s.dashSpare > 0) && h.dashT <= 0)) { h.pullT = 0; puller = null; s.events.push('unhook'); }
  }
  const riding = !!(s.sail && s.sail.ride && !s.sail.end);   // Песчаная ладья: aboard, the yacht steers and the dash waits
  const under = !!(s.shaft && s.shaft.ride);   // Старая штольня: underground (carried along in shaftSystem), the stick and the dash wait
  if (input.dash && !riding && !under && !s.swap) dashHero(s, ix, iy);
  if (h.dashT > 0) h.tumT = 0;
  if (h.dashT > 0 && s.latchN) shakeTicks(s, true);   // a dash shakes off the ticks (counted for «Отряхнулся»)
  if (h.snareT > 0) {   // held by a Корнехват's roots: a dash tears free
    if (h.dashT > 0) { h.snareT = 0; s.events.push('unroot'); addFx(s, { type: 'puff', x: h.x, y: h.y + 8, r: 6, t: 0, life: 0.4 }); }
    else h.snareT -= dt;
  }
  if (riding) sailMove(s, h, ix, iy, dt);
  else if (under) { if (grip) h.vx = h.vy = h.slip = 0; }
  else if (puller) {   // dragged through the mire to his maw; the stick, the mire and the wind do not count
    const P = ENEMIES[puller.type].hook, px = puller.x - h.x, py = puller.y - h.y, pd = Math.hypot(px, py) || 1;
    const step = Math.min(P.pull * dt, Math.max(0, pd - P.to));
    h.x += px / pd * step; h.y += py / pd * step; h.pullT -= dt;
    if (Math.abs(px) > 1) h.facing = px > 0 ? 1 : -1;
    if (pd - step <= P.to + 0.5) h.pullT = 0;
    if (Math.floor(h.pullT / 0.06) !== Math.floor((h.pullT + dt) / 0.06)) addFx(s, { type: 'puff', x: h.x, y: h.y + 8, r: 3, t: 0, life: 0.35 });
    if (grip) h.vx = h.vy = h.slip = 0;
  } else if (h.tumT > 0 && !(h.dashT > 0)) {   // «Спящий великан»: knocked off his feet, he rolls down the slope (a dash gets him up)
    const G = s.giant, v = CONFIG.giant.knock * Math.min(1, h.tumT / 0.2);
    if (G) { h.x += Math.cos(G.a) * v * dt; h.y += Math.sin(G.a) * v * dt; h.tumA += v * dt / 7 * (Math.cos(G.a) < -0.1 ? -1 : 1); }
    h.tumT = G ? Math.max(0, h.tumT - dt) : 0;
  } else if (h.dashT > 0) {   // mid-dash the stick, the mire and the wind do not count
    const D = CONFIG.dash, k = Math.min(dt, h.dashT), v = h.fly && !air ? h.fly.v : D.dist / D.dur;   // Гейзеры: thrown by the steam, slower and longer
    h.x += h.dashX * v * k; h.y += h.dashY * v * k; h.dashT -= dt;
    if (grip) { h.vx = h.dashX * sp; h.vy = h.dashY * sp; h.slip = 0; }   // on ice the dash goes on as a skid
    if (s.stats.feather > 0 && !h.fly) dashCut(s, h);
    if (!h.fly && Math.floor(h.dashT / 0.04) !== Math.floor((h.dashT + dt) / 0.04)) addFx(s, { type: 'dashGhost', x: h.x, y: h.y, flip: h.dashX < 0, t: 0, life: 0.25 });
  } else if (!(h.snareT > 0)) {
    let vx = ix * sp, vy = iy * sp;
    if (grip) {   // «Гололёд»: the speed eases toward the stick; `slip` is how hard he skids (fast, and not where he is steered)
      const go = vx * h.vx + vy * h.vy >= h.vx * h.vx + h.vy * h.vy;   // the stick asks for more of the same way
      const k = 1 - Math.exp(-(go ? chMod(s, 'gripGo', grip, Math.max) : grip) * dt), base = CONFIG.hero.speed * st.speed;
      h.vx += (vx - h.vx) * k; h.vy += (vy - h.vy) * k;
      h.slip = Math.min(Math.hypot(h.vx, h.vy), Math.hypot(h.vx - vx, h.vy - vy)) / base;
      if (h.slip > 0.5 && !(s.t - (s.skidAt ?? -9) < 1)) { s.skidAt = s.t; s.events.push('skid'); }
      vx = h.vx; vy = h.vy;
    }
    h.x += vx * dt + (s.wind || 0) * CONFIG.blizzard.push * dt + s.leanX * CONFIG.giant.hero * dt; h.y += vy * dt + s.leanY * CONFIG.giant.hero * dt;   // Метель blows the hero along
  } else if (grip) { h.vx = h.vy = 0; h.slip = 0; }   // held by roots: the ice does not carry him off
  if (s.gate && !under && !air) gatePush(s, h, CONFIG.bog.foot, h.r, dt);   // Ворота заставы: solid wall, not even a dash goes through it
  if (s.hut && !under && !air && !riding) hutPush(s, h, CONFIG.bog.foot, h.r, dt);   // Избушка на курьих ножках: round it, not through it
  if (s.mounds.length && !under && !air && moundPush(s, h, CONFIG.bog.foot, h.r, h.dashT > 0) && !riding) s.damBumpT += dt;   // nothing, not even a dash, goes through fallen rock; a dash jumps a beaver's log
  if (s.organ && !under && !air) organPush(s, h, CONFIG.bog.foot, h.r, dt);   // Хрустальный орган: between its pipes, not through them
  if (s.vein && !under && !air) veinPush(s, h, CONFIG.bog.foot, h.r);   // Самоцветная жила: solid rock
  h.moving = il > 0.05 || riding || under;
  s.stillT = h.moving || h.dashT > 0 || (grip && Math.hypot(h.vx, h.vy) > 5) ? 0 : (s.stillT || 0) + dt;   // Затишье: how long the hero has stood still (a slide on ice is no rest)
  const lull = hasOmen(s, 'lull') && s.stillT >= CONFIG.omen.lull.still;
  if (lull && !s.lullOn) s.events.push('lull');
  s.lullOn = lull;
  if (riding) { h.dirX = Math.cos(s.sail.a); h.dirY = Math.sin(s.sail.a); if (Math.abs(h.dirX) > 0.1) h.facing = h.dirX > 0 ? 1 : -1; }
  else if (under) { const R = s.shaft.ride; h.dirX = R.dx; h.dirY = R.dy; if (Math.abs(R.dx) > 0.1) h.facing = R.dx > 0 ? 1 : -1; }
  else {
    if (h.moving) { h.dirX = ix / Math.max(il, 1e-6); h.dirY = iy / Math.max(il, 1e-6); }
    if (Math.abs(ix) > 0.1) h.facing = ix > 0 ? 1 : -1;
  }
  if (h.iframes > 0) h.iframes -= dt;
  if (h.hurt > 0) h.hurt -= dt;
  if (st.regen > 0) h.hp = Math.min(h.maxHp, h.hp + st.regen * dt);
  if (s.leafPool > 0) leafMend(s, dt);   // Подорожник: the wound mends once he is clear of the foes a moment
  if (s.burrs.length) burrDrop(s, dt);   // Репейная элита: the burrs on him fall off in time
  if (s.freezeT > 0) s.freezeT = Math.max(0, s.freezeT - dt);
  if (s.drumT > 0 && (s.drumT = Math.max(0, s.drumT - dt)) === 0) s.events.push('drumend');
  if (s.foxT > 0) s.foxT = Math.max(0, s.foxT - dt);
  if (s.briskT > 0) s.briskT = Math.max(0, s.briskT - dt);   // Самовар: the tea wears off
  if (s.ropeT > 0) { s.ropeTime += Math.min(dt, s.ropeT); if ((s.ropeT = Math.max(0, s.ropeT - dt)) === 0) s.events.push('ropefree'); }
  if (s.numbT > 0) { s.numbTime += Math.min(dt, s.numbT); if ((s.numbT = Math.max(0, s.numbT - dt)) === 0) s.events.push('numbend'); }   // Ледяная ворожея: the hands thaw
  if (s.wardT > 0 && (s.wardT = Math.max(0, s.wardT - dt)) === 0) { if (s.wardN) s.events.push('wardend'); s.wardN = 0; }

  heelSystem(s, dt);
  closingSystem(s, dt);
  moonSystem(s);
  if (stareOn(s)) stareSystem(s, dt);   // «Око сумрака»
  if (beltOn(s)) beltSystem(s, dt);   // «Дырявый пояс»
  if (giantOn(s)) giantSystem(s, dt);   // «Спящий великан»
  if (oddOn(s)) oddSystem(s, dt);   // «Чёт и нечет»
  if (apartOn(s)) apartSystem(s, dt);   // «Душа нараспашку»
  if (s.challenges.length && seasonedOn(s)) seasonSystem(s, dt);
  hungerSystem(s, dt);
  if (s.kitLeft > 0) kitSystem(s);
  spawnSystem(s, dt);
  propSystem(s, dt);
  if (s.charms.length) charmSystem(s, dt);
  if (s.gyres.length) gyreSystem(s, dt);
  if (s.laps.length && !(s.freezeT > 0)) lapsSystem(s, dt);   // Элита с лаптой: the balls in play
  if (s.doors.length && !(s.freezeT > 0)) doorsSystem(s, dt);   // Элита-привратница: her two doors
  if (s.husks.length || s.huskQ.length) matrySystem(s, dt);   // Элита-матрёшка: her empty shells
  altarSystem(s, dt);
  omenSystem(s, dt);
  traderSystem(s, dt);
  starfallSystem(s, dt);
  meteorSystem(s, dt);
  if (s.rift || s.t >= s.riftT) riftSystem(s, dt);
  if (s.thunder || s.t >= s.thunderT) thunderSystem(s, dt);
  blizzardSystem(s, dt);
  avalancheSystem(s, dt);
  tideSystem(s, dt);
  if (s.murk || s.t >= s.murkT) murkSystem(s, dt);
  alarmSystem(s, dt);
  buildGrid(s);
  herdSystem(s, dt);
  caveSystem(s, dt);
  if (s.gas.length || s.t >= s.gasT) gasSystem(s, dt);
  if (s.vein || s.t >= s.veinT) veinSystem(s, dt);
  if (s.organ || s.t >= s.organT) organSystem(s, dt);   // Хрустальный орган
  if (s.shaft || s.t >= s.shaftT) shaftSystem(s, dt);
  if (inMortar(s)) mortarSystem(s);   // Летучая ступа
  if (s.swap) swapSystem(s, dt);   // Элита-подменыш: they fly past each other
  if (s.geysers.length || s.t >= s.geyserT || s.hero.fly) geyserSystem(s, dt);
  if (s.spring || s.t >= s.springT) springSystem(s, dt);
  funnelSystem(s, dt);
  if (s.sail || s.t >= s.sailT) sailSystem(s, dt);
  if (s.caravan || s.t >= s.caravanT) caravanSystem(s, dt);
  if (s.plough || s.t >= s.ploughT) ploughSystem(s, dt);
  if (s.lshade || s.t >= s.lshadeT) longshadeSystem(s, dt);
  if (s.rick || s.t >= s.rickT) rickSystem(s, dt);   // Скирда
  if (s.samovar || s.t >= s.samT) samovarSystem(s, dt);   // Самовар
  if (s.drake || s.t >= s.drakeT) drakeSystem(s, dt);   // Драконье яйцо
  if (s.sman || s.smanBalls.length || s.t >= s.smanT) smanSystem(s, dt);   // Снеговик
  if (s.bkh || s.t >= s.bkhT) bkhSystem(s, dt);   // Бархан
  if (s.gate || s.t >= s.gateT) gateSystem(s, dt);   // Ворота заставы
  if (s.stoveAir.length || s.stoveSpit) stoveSystem(s, dt);   // Печь-погорелица: what she has tossed out
  if (s.hut || s.t >= s.hutT) hutSystem(s, dt);   // Избушка на курьих ножках
  if (s.dw || s.t >= s.dwT) dwSystem(s, dt);   // Сухостой
  if (s.sundew || s.t >= s.sundewT) sundewSystem(s, dt);   // Росянка
  if (MAPS[s.mapId].thinice) iceSystem(s, dt);   // Тонкий лёд
  if (s.carrion.length) carrionSystem(s, dt);   // Падаль
  if (s.rugs.length || (s.hero.fly && s.hero.fly.rug)) rugSystem(s, dt);   // Шальной ковёр: shot down, it serves the hero
  fairySystem(s, dt);
  wispSystem(s, dt);
  if (s.watch || s.t >= s.watchT) watchSystem(s, dt);
  if (s.stats.dread > 0) dreadSystem(s);
  if (s.stakes.length) stakeSystem(s, dt);   // Частокол
  if (s.stubs.length) stubSystem(s, dt);   // Свечница's pools of wax
  if (s.leaves.length) leafSystem(s, dt);   // Метельщица's smouldering leaves
  if (s.stats.yoke > 0 || s.waves.length) yokeSystem(s, dt);   // Коромысло
  if (s.stats.vanka > 0 || s.vanka) vankaSystem(s, dt);   // Ванька-встанька
  if (s.stats.quilt > 0 || s.quilts.length) quiltSystem(s, dt);   // Лоскутница
  if (s.stats.yawn > 0) yawnSystem(s, dt);   // Сон-трава
  if (s.stats.gild > 0 || s.gild || s.gildQ.length) gildSystem(s, dt);   // Змеёвка
  if (s.tale) taleSystem(s, dt);   // Сказочница
  if (s.beadOff || s.beads.length) beadSystem(s, dt);   // Стеклянные бусы
  if (s.stats.trap > 0 || s.traps.length || snaresOn(s)) trapSystem(s, dt);   // Волчий капкан, «Забытые капканы»
  if (s.stats.hat > 0 || s.hatT > 0) hatSystem(s, dt);   // Шапка-невидимка
  const fdt = s.stats.stasis > 0 || s.stasisT > 0 ? stasisSystem(s, dt) : dt;   // Застывший миг: the foes' own step
  enemySystem(s, fdt);
  if (s.shackle) shackleHold(s, dt);   // Кандальная элита: the hero on its chain
  if (s.chalk) chalkSystem(s, dt);
  if (s.mill || s.t >= s.millT) millSystem(s, dt);
  if (s.helms.length) helmSystem(s, dt);   // Шлем латника
  if (s.pend || s.t >= s.pendT) pendSystem(s, dt);
  if (s.mirage) mirageSystem(s, dt);
  if (s.seine) seineSystem(s, dt);   // Невод
  if (s.sword) swordSystem(s, dt);   // Меч-кладенец
  if (s.salute || s.salRows.length) saluteSystem(s, dt);   // Потешные огни
  if (s.cloth) clothSystem(s, dt);   // Скатерть-самобранка
  if (s.fern || s.fernPots.length || s.fernQ.length) fernSystem(s, dt);   // Цвет папоротника
  if (st.mark > 0 || s.markId != null) markSystem(s);
  const wdt = dt * (s.drumT > 0 ? CONFIG.props.drum.rate : 1) * (s.lullOn ? CONFIG.omen.lull.rate : 1) * (s.numbT > 0 ? s.numbRate : 1) * (inMortar(s) ? CONFIG.props.mortar.arms : 1);   // Боевой барабан and Затишье: the weapons' clocks run faster; numb hands, slower
  weaponSystem(s, wdt);
  if (st.cuckoo > 0 && cuckooSystem(s, dt)) for (let i = 0; i < CONFIG.hero.cuckoo.extra; i++) weaponSystem(s, wdt);   // Часы с кукушкой
  if (s.fliesT > 0) fliesSystem(s, dt);
  if (s.cache) cacheSystem(s, dt);
  captiveSystem(s, dt);
  projectileSystem(s, dt);
  if (s.bubbles.length) bubbleSystem(s, dt);   // Зачарованные пузыри
  if (s.jolts.length) joltSystem(s, dt);   // Искра в склянке
  burnSystem(s, dt);
  if (s.psnOn) poisonSystem(s, dt);
  hazardSystem(s, fdt);
  if (s.stats.weasel > 0) weaselSystem(s, dt);   // Свисток ласки
  if (s.mfQ.length) misfireSystem(s);   // Осечка: after every blow of the step
  if (chMod(s, 'shy', 0, Math.max) > 0) shySystem(s, dt);   // «Пугливые кристаллы»
  pickupSystem(s, dt);
  if (hasOmen(s, 'strew') && !s.over) strewStep(s);   // Россыпь: after the pickups, so a crystal taken this step never flares
  fxSystem(s, dt);
  traceRun(s);

  // cleanup
  if (s.enemies.some(e => e.dead)) s.enemies = s.enemies.filter(e => !e.dead);
  if (s.hazards.some(z => z.dead)) s.hazards = s.hazards.filter(z => !z.dead);
  if (s.boss && s.boss.dead) s.boss = null;
  if (s.won && !s.endless) { s.over = true; return; }

  if (s.god) h.hp = h.maxHp;
  if (h.hp <= 0 && s.revivesUsed < s.stats.revives) {
    s.revivesUsed++; s.debt = null;   // (Отсрочка: death wipes the debt)
    h.hp = h.maxHp * 0.5; h.iframes = 2.5;
    for (const e of s.enemies) {
      if (e.boss || e.sleep) continue;
      const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
      if (d < 90) { e.kbx += dx / d * 420; e.kby += dy / d * 420; }
    }
    addFx(s, { type: 'ring', x: h.x, y: h.y, r: 90, c: '#ffffff', t: 0, life: 0.7 });
    clearHazards(s, h.x, h.y, 90);
    s.events.push('revive'); markRun(s, 'revive'); s.brink = false;
  }
  if (h.hp <= 0) {
    h.hp = 0; s.over = true; s.events.push('gameover');
    clearHazards(s, h.x, h.y, 1e9);
    for (let i = 0; i < 30; i++) {
      const a = s.rng() * Math.PI * 2, v = 20 + s.rng() * 70;
      addFx(s, { type: 'spark', x: h.x, y: h.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: i % 3 ? '#e0433f' : '#4b84e6', t: 0, life: 0.6 + s.rng() * 0.6 });
    }
  }
}

// Ход забега, for the chart in the results: the lowest share of health in each stretch of CONFIG.trace.every
// seconds (a long night halves the detail), and how many times the hero fell below the brink and got back
function traceRun(s) {
  const h = s.hero, T = CONFIG.trace, pct = Math.max(0, h.hp) / h.maxHp;
  if (pct < s.traceLow) s.traceLow = pct;
  if (!s.brink && pct < T.brink) s.brink = true;
  else if (s.brink && pct >= T.safe) { s.brink = false; s.brinks++; }
  if (s.t < s.traceT) return;
  s.trace.push([Math.round(s.t), Math.round(s.traceLow * 100)]);
  s.traceLow = pct; s.traceT += s.traceEvery;
  if (s.trace.length >= T.max) {
    const out = [];
    for (let i = 0; i < s.trace.length; i += 2) { const a = s.trace[i], b = s.trace[i + 1]; out.push(b ? [b[0], Math.min(a[1], b[1])] : a); }
    s.trace = out; s.traceEvery *= 2; s.traceT = s.trace[s.trace.length - 1][0] + s.traceEvery;
  }
}
// its turning points: a guardian wakes ('boss', with its type) and falls ('down'), the Lord comes and falls,
// a weapon evolves (with the new id), the hero rises again
function markRun(s, k, id) {
  if (s.marks.length < CONFIG.trace.marks) s.marks.push(id ? [Math.round(s.t), k, id] : [Math.round(s.t), k]);
}

// ---------- spawning ----------

// Difficulty curves: linear early, quadratic once dusk falls.
function lateMinutes(s) { return Math.max(0, s.t / 60 - CONFIG.late.from); }
// Ночь крепнет: in Вечная ночь the foes grow on top of the usual curves, by a share per minute of the night, compounding,
// so even a build that mows the crowd down falls in the end
function nightMinute(s) { const d = s.t - s.endlessFrom - CONFIG.endless.grow.after; return s.endless && d >= 0 ? Math.floor(d / 60) + 1 : 0; }   // 1 as the growth begins
function nightMul(s, k) { const G = CONFIG.endless.grow; return s.endless ? Math.pow(1 + G[k], Math.max(0, s.t - s.endlessFrom - G.after) / 60) : 1; }
function enemyHpMul(s) { const m = s.t / 60, L = lateMinutes(s); return (1 + CONFIG.hpScalePerMin * m + CONFIG.late.hp * L * L) * nightMul(s, 'hp'); }
function enemyDmgMul(s) { const m = s.t / 60, L = lateMinutes(s); return (1 + CONFIG.dmgScalePerMin * m + CONFIG.late.dmg * L * L) * nightMul(s, 'dmg'); }

// The Dusk Lord's arrival scatters the small fry: ordinary foes melt into the dark (no gems, no kills).
// Elites, guardians and the magpie stay. A wave of violet rolls out over the field.
function lordArrival(s) {
  const h = s.hero, vw = s.view.w * 0.6, vh = s.view.h * 0.6;
  for (const e of s.enemies) {
    if (e.dead || e.boss || e.elite || e.prop || e.sleep || ENEMIES[e.type].thief) continue;   // a sleeping false lantern stays a lantern
    e.dead = true;
    if (Math.abs(e.x - h.x) < vw && Math.abs(e.y - h.y) < vh) {   // the ones in sight sink into a violet wisp
      addFx(s, { type: 'die', how: 'fade', x: e.x, y: e.y, sprite: ENEMIES[e.type].sprite, flip: h.x < e.x, t: 0, life: 0.7 });
      addFx(s, { type: 'puff', x: e.x, y: e.y, r: 5, t: 0, life: 0.9, dark: true });
    }
  }
  addFx(s, { type: 'ring', x: h.x, y: h.y, r: 170, c: '#8a4fd6', t: 0, life: 1.1 });
  s.events.push('lordwave');
}

function spawnSystem(s, dt) {
  const minutes = s.t / 60;
  const cap = Math.min(CONFIG.late.spawnMax, CONFIG.spawn.max + CONFIG.late.spawnPerMin * lateMinutes(s));
  const rate = Math.min(cap, CONFIG.spawn.base + CONFIG.spawn.perMin * minutes) * (s.finale && !s.endless ? CONFIG.finale.spawnMul : 1)
    * chMod(s, 'spawnMul', 1, (a, v) => a * v) * (s.vow ? CONFIG.altar.spawnMul : 1);
  if (!s.dusk && minutes >= CONFIG.late.from) { s.dusk = true; s.events.push('dusk'); }
  if (!s.finale && s.t >= CONFIG.finale.at) {
    s.finale = true;
    s.boss = spawnEnemy(s, 'dusklord'); lordEnter(s, s.boss);
    s.events.push('finale'); markRun(s, 'lord');
    lordArrival(s);
  }
  s.spawnAcc += rate * dt;
  while (s.spawnAcc >= 1) {
    s.spawnAcc -= 1;
    if (s.enemies.length >= (s.finale && !s.endless ? CONFIG.finale.cap : CONFIG.maxEnemies)) continue;
    const type = pickEnemyType(s);
    if (ENEMIES[type].latch) { tickNest(s, type); continue; }   // Лесной клещ: a clutch lies in wait in the grass ahead
    if (ENEMIES[type].dive && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].dive.flock) continue;   // the sky holds so many
    if (ENEMIES[type].watch && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].watch.max) continue;   // so many on the rounds at once
    if (ENEMIES[type].banner && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].banner.max) continue;   // so many banners up at once
    if (ENEMIES[type].lob && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].lob.max) continue;   // so many squirrels about at once
    if (ENEMIES[type].sap && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].sap.max) continue;   // so many sappers about at once
    if (ENEMIES[type].siege && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].siege.max) continue;   // so many crossbows on the walls at once
    if (ENEMIES[type].rank && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].rank.max) continue;   // so many stone towers on the board at once
    if (ENEMIES[type].stove && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].stove.max) continue;   // so many stoves out for a walk at once
    if (ENEMIES[type].mime && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].mime.max) continue;   // so many crystal dancers about at once
    if (ENEMIES[type].lens && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].lens.max) continue;   // so many lenses about at once
    if (ENEMIES[type].jet && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].jet.max) continue;   // so many nozzles about at once
    if (ENEMIES[type].skate && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].skate.max) continue;   // so many striders on the water at once
    if (ENEMIES[type].prowl && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].prowl.max) continue;   // so many snow leopards about at once
    if (ENEMIES[type].howl) {   // Седая волчица: one pack at a time, and a while between them
      if (s.t < s.packNext || s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].howl.max) continue;
      s.packNext = s.t + ENEMIES[type].howl.gap;
    }
    if (ENEMIES[type].rides) {   // Шальной ковёр: so many about at once, a while between them
      if (s.t < s.rugNext || s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].rides.max) continue;
      s.rugNext = s.t + ENEMIES[type].rides.gap;
    }
    if (ENEMIES[type].hear && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].hear.max) continue;   // so many blind diggers about at once
    if (ENEMIES[type].gaze && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].gaze.max) continue;   // so many scarecrows about at once
    if (ENEMIES[type].jab && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].jab.max) continue;   // so many herons about at once
    if (ENEMIES[type].moth && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].moth.max) continue;   // so many fire moths about at once
    if (ENEMIES[type].toss && s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].toss.max) continue;   // so many reapers in the rye at once
    if (ENEMIES[type].plague) {   // Саранча: a lot at a time, a while between them, so many about at once
      if (s.t < s.locNext || s.enemies.filter(o => !o.dead && o.type === type).length + ENEMIES[type].plague.lot > ENEMIES[type].plague.max) continue;
      s.locNext = s.t + ENEMIES[type].plague.gap; s.locLots++;
    }
    if (ENEMIES[type].gaggle) {   // Гуси: a gander and his geese, a while between gaggles, so many about at once
      if (s.t < s.gooseNext || s.gaggles.length >= ENEMIES[type].gaggle.max) continue;
      s.gooseNext = s.t + ENEMIES[type].gaggle.gap; gaggleSpawn(s, type);
      continue;
    }
    if (ENEMIES[type].elk) {   // so many elks in the wood at once, and one comes only so often
      if (s.t < s.elkNext || s.enemies.filter(o => !o.dead && o.type === type).length >= ENEMIES[type].elk.max) continue;
      s.elkNext = s.t + ENEMIES[type].elk.gap;
    }
    if (ENEMIES[type].song) {   // Поющий лик: a head sunk in the sand on the hero's way, so many at once
      if (s.enemies.filter(o => !o.dead && o.type === type).length < ENEMIES[type].song.max) faceSpawn(s, type);
      continue;
    }
    if (ENEMIES[type].chain) {   // Жильный многоног: a whole chain at once, so many chains at once
      if (new Set(s.enemies.filter(o => !o.dead && o.chain).map(o => o.chain)).size < ENEMIES[type].chain.max) crawlerSpawn(s, type);
      continue;
    }
    const e = spawnEnemy(s, type), pack = ENEMIES[type].pack;
    // pack hunters arrive together, fanned out around the first one
    for (let i = 1; i < (pack || 0); i++) spawnEnemy(s, type, e.x + (s.rng() - 0.5) * 16, e.y + (s.rng() - 0.5) * 16);
    if (ENEMIES[type].howl) for (let i = 0; i < ENEMIES[type].howl.brood; i++) spawnEnemy(s, ENEMIES[type].howl.kin, e.x + (s.rng() - 0.5) * 30, e.y + (s.rng() - 0.5) * 30);   // her wolves
    if (ENEMIES[type].plague) for (let i = 1; i < ENEMIES[type].plague.lot; i++) spawnEnemy(s, type, e.x + (s.rng() - 0.5) * 40, e.y + (s.rng() - 0.5) * 40);   // the rest of the lot
  }
  if (s.endless && nightMinute(s) > s.nightMin) {   // Ночь крепнет: it begins, then a toll at each full minute of it
    if (++s.nightMin === 1) s.events.push('nightdeep');
    s.events.push('nightgrow');
  }
  if (s.endless && s.t >= s.nextLord && !s.boss) {   // the Lord rises again every few minutes of Вечная ночь
    s.nextLord = s.t + CONFIG.endless.lordEvery;
    s.boss = spawnEnemy(s, 'dusklord'); lordEnter(s, s.boss);
    s.events.push('lordback'); markRun(s, 'lord');
  }
  if (s.risers.length) {   // the drowned get up again where they sank
    for (const r of s.risers) {
      r.t -= dt;
      if (r.t > 0) continue;
      r.e.id = s.nextId++;
      if (r.e.restless) {   // «Неупокоенные»: a pale shade climbs out of the ground
        r.e.riseT = r.e.riseMax = CONFIG.restless.rise; s.enemies.push(r.e); s.restlessUp++;
        addFx(s, { type: 'restless', x: r.e.x, y: r.e.y, r: r.e.r, t: 0, life: CONFIG.restless.rise + 0.2, seed: r.e.id });
        s.events.push('restless');
        continue;
      }
      r.e.riseT = CONFIG.bog.riseT;
      s.enemies.push(r.e);
      addFx(s, { type: 'puff', x: r.e.x, y: r.e.y + r.e.r * 0.6, r: 7, t: 0, life: 0.45 });
      s.events.push('rise');
    }
    s.risers = s.risers.filter(r => r.t > 0);
  }
  if (s.finale && !s.endless) return;   // only the Lord and his summons from here on
  if (s.t >= s.thiefT) {   // a magpie lands near the hero with a hoard, then makes off with it
    s.thiefT = s.t + CONFIG.thief.every;
    const a = s.rng() * Math.PI * 2, R = Math.min(s.view.w, s.view.h) * 0.3;
    const e = spawnEnemy(s, 'magpie', s.hero.x + Math.cos(a) * R, s.hero.y + Math.sin(a) * R);
    e.life = CONFIG.thief.life; e.state = 'perch'; e.stateT = 0.5; e.cdx = Math.cos(a) || 1;
    s.events.push('thief');
  }
  if (s.t >= s.nextSwarm) {
    s.nextSwarm += CONFIG.swarmEvery;
    const n = 18 + Math.floor(minutes * 4);
    const R = Math.hypot(s.view.w, s.view.h) / 2 + 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      spawnEnemy(s, MAPS[s.mapId].swarm[s.t > 150 ? 1 : 0], s.hero.x + Math.cos(a) * R, s.hero.y + Math.sin(a) * R);
    }
    s.events.push('swarm');
  }
  if (s.t >= s.nextElite) {
    s.nextElite += CONFIG.elite.every * (hasOmen(s, 'hunt') ? CONFIG.omen.hunt.every : 1);   // Охотничий азарт calls them sooner
    let et = pickEnemyType(s);
    while (ENEMIES[et].elk || ENEMIES[et].plague || ENEMIES[et].rides || ENEMIES[et].gaggle) et = pickEnemyType(s);   // Сохатый is no one's champion, nor is a locust, a carpet or a goose
    makeElite(s, spawnEnemy(s, et));
    s.events.push('elite');
  }
  if (s.t >= s.nextBoss && s.boss && ENEMIES[s.boss.type].final) s.nextBoss = s.t + 20;   // the guardian waits for the Lord
  if (s.t >= s.nextBoss) {
    s.nextBoss += CONFIG.bossEvery;
    s.boss = spawnEnemy(s, MAPS[s.mapId].boss);
    s.events.push('boss'); markRun(s, 'boss', MAPS[s.mapId].boss);
  }
}

function pickEnemyType(s) {
  let total = 0;
  const opts = [];
  const M = MAPS[s.mapId];
  for (const id of M.roster) {
    const d = ENEMIES[id], from = M.from && M.from[id] !== undefined ? M.from[id] : d.from;
    if (s.t < from) continue;
    // fresh types ramp in; old types fade a little
    const age = s.t - from;
    const w = d.weight * Math.min(1, 0.3 + age / 60) * (age > 300 ? 0.5 : 1);
    opts.push([id, w]); total += w;
  }
  let r = s.rng() * total;
  for (const [id, w] of opts) { if ((r -= w) <= 0) return id; }
  return opts[0][0];
}

// an elite: bigger, tougher, carries a chest, and has one gift from CONFIG.elite.traits
// `force`: this gift (tests). Теневая элита is not given to kinds that already go under or up on their own
const shadeable = d => !(d.burrow || d.dive || d.latch || d.song || d.chain);
const bindable = d => !(d.burrow || d.thief);   // Связующая элита: not one that spends its life under the ash
const twinnable = d => shadeable(d) && !d.thief && !d.rise;   // Двоящаяся элита: not one that sinks and gets up again
const gluttonable = d => !d.burrow && !d.thief;
const shackleable = d => !(d.burrow || d.dive || d.thief || d.latch || d.song || d.chain || d.egg);   // Кандальная элита: one that walks the ground and can be dragged   // Ненасытная элита: not one under the ash, not a magpie
const rewindable = d => shadeable(d) && !d.thief && !d.rise && !d.egg;
const taborable = d => !(d.thief || d.egg || d.burrow || d.dive || d.latch || d.song);   // Элита с бубном: one that stays above the ground
// who keeps time with it: a plain foe in the open that walks at the hero of its own accord (no thief, egg, singing face, crawler, flier on the dive, elk)
const dances = o => { const d = ENEMIES[o.type]; return !o.dead && !(o.quiltN > 0) && !o.boss && !o.elite && !o.prop && !o.sleep && !o.illusion && !o.under && !o.blink && !(o.riseT > 0) && !o.thrall && !o.hurl && !o.lasso && !o.bub && !o.net && !o.pile
  && !d.thief && !d.egg && !d.song && !d.chain && !d.dive && !d.elk && !d.final; };
const toyable = d => shackleable(d) && !(d.charge || d.float || d.ranged || d.rides || d.jab || d.elk || d.gaze || d.toss || d.moth || d.howl || d.rank || d.mime || d.stove);   // Заводная элита: one that simply walks at the hero, so her pace is seen
const matryable = d => toyable(d) && !(d.rise || d.split || d.mimic || d.gaggle || d.plague);   // Элита-матрёшка: a walker that falls once and for all
const leechable = d => !(d.thief || d.egg);   // Элита-пиявка: not a magpie or an egg
const burrable = d => !(d.burrow || d.thief || d.egg);   // Репейная элита: not one that lives under the ash, a magpie or an egg   // Возвратная элита: not one that sinks and gets up again, a magpie or an egg
const lapable = d => hurlerable(d);   // Элита с лаптой: one that stands on the ground, with something to swing a bat with
const hurlerable = d => !(d.burrow || d.dive || d.thief || d.latch || d.song || d.chain || d.egg || d.float || d.wobble || d.ghost);   // Элита-метательница: one that walks the ground
// what a hurler may grab: a plain foe in the open that walks (no burrower, diver, tick, chained crawler, singing face,
// flier or ghost), not one already held, caught in a trap or busy with a state of its own
const hurlable = o => edible(o) && !o.state && !o.hurl && !(o.trapT > 0) && hurlerable(ENEMIES[o.type]);
// what a glutton may swallow: a plain foe in the open (not an elite, a guardian, a lantern, a double, one under the ground
// or coming up out of it, one sunk in its shadow, a magpie or an egg)
const edible = o => !o.dead && !(o.quiltN > 0) && !(o.huskHp > 0) && !o.elite && !o.boss && !o.prop && !o.sleep && !o.under && !o.illusion && !(o.riseT > 0) && !o.blink && !o.bub && !o.net && !o.pile
  && !ENEMIES[o.type].thief && !ENEMIES[o.type].egg && !ENEMIES[o.type].final;
function makeElite(s, e, force) {
  const E = CONFIG.elite, d = ENEMIES[e.type], ids = Object.keys(E.traits).filter(k => (k !== 'shade' || shadeable(d)) && (k !== 'bind' || bindable(d)) && (k !== 'twins' || twinnable(d)) && (k !== 'glutton' || gluttonable(d)) && (k !== 'shackle' || shackleable(d)) && (k !== 'hurler' || hurlerable(d)) && (k !== 'rewind' || rewindable(d)) && (k !== 'burr' || burrable(d)) && (k !== 'leech' || leechable(d)) && (k !== 'tabor' || taborable(d)) && (k !== 'swap' || shackleable(d)) && (k !== 'toy' || toyable(d)) && (k !== 'matry' || matryable(d)) && (k !== 'door' || hurlerable(d)) && (k !== 'lapta' || lapable(d)));
  const id = force || ids[Math.floor(s.rng() * ids.length)], T = E.traits[id];
  e.elite = true; e.trait = id;
  e.hp *= E.hpMul * (T.hp || 1); e.maxHp = e.hp; e.r *= 1.6; e.xp *= E.xpMul; e.speed *= 0.85;
  if (id === 'swift') e.speed = Math.min(e.speed * T.speed, CONFIG.hero.speed * T.cap);
  if (id === 'ward') { e.wardMax = e.maxHp * T.ward; e.ward = e.wardMax; e.wardT = 0; }
  if (id === 'leader') e.callCd = T.first;
  if (id === 'mend') { e.mendCd = T.first; e.mendT = 0; }
  if (id === 'shade') { e.shadeCd = T.first; e.blink = null; }
  if (id === 'bind') { e.links = []; e.bindCd = T.first; e.bindHit = -1; e.bound = 0; }
  if (id === 'glutton') { e.gulpCd = T.first; e.meals = 0; e.mealXp = 0; e.grow = 1; e.hp0 = e.maxHp; e.r0 = e.r; e.dmg0 = e.dmg; e.gulpAt = -1e9; }
  if (id === 'charm') charmRise(s, e);
  if (id === 'gyre') gyreRise(s, e);
  if (id === 'shackle') { e.shackCd = T.first; e.shackT = 0; }
  if (id === 'hurler') { e.hurlCd = T.first; e.hurlId = 0; e.hurlHold = false; }
  if (id === 'rewind') { e.backCd = T.first; e.backT = 0; e.rwClock = 0; e.past = []; }
  if (id === 'burr') { e.burrCd = T.first; e.burrT = 0; }
  if (id === 'tabor') { e.tabCd = T.first; e.tabW = -1; }
  if (id === 'swap') { e.swapCd = T.first; e.swapT = 0; e.swapFly = false; }
  if (id === 'toy') { e.toySt = 'rest'; e.toyT = T.first; e.toyA = 0; e.toyB = 0; e.toyOn = false; e.toyKey = 0; e.toyLeg = 0; e.toyUx = 0; e.toyUy = 0; e.toyEnd = -1e9; }
  if (id === 'matry') { e.matN = T.n; e.matHp = e.maxHp; e.matR = e.r; e.matSp = e.speed; e.matDmg = e.dmg; e.matT = 0; e.matX = e.matY = e.matTx = e.matTy = 0; matryDress(e, T); s.matN++; }
  if (id === 'door') { e.dorCd = T.first; e.dorK = 0; e.dorId = 0; s.dorN++; }
  if (id === 'lapta') { e.lapCd = T.first; e.lapK = 0; e.lapId = 0; e.lapAt = -9; s.lapN++; }
  if (id === 'leech') { e.sipXp = 0; e.sipIn = false; e.sipBeat = 0; }
  if (id === 'twins') { e.twins = new Array(T.n).fill(0); e.twinRe = new Array(T.n).fill(T.first); e.twinSlot = Math.floor(T.n / 2); e.twinCd = T.every; }
  return e;
}

// Заговорённая элита: its charm stone rises behind the hero (as the elite sees him), and while it stands the elite's
// wounds mostly glance off (damageEnemy). The stone shares the grid with the lanterns: a weapon's blow chips it, the
// hero's touch breaks it at once; with its elite gone it crumbles
function charmRise(s, e) {
  const T = CONFIG.elite.traits.charm, h = s.hero, away = Math.atan2(h.y - e.y, h.x - e.x);
  let x = h.x, y = h.y;
  for (let k = 0; k < 5; k++) {   // never in a mire pool (no rng spent past the first try on dry maps)
    const a = away + (s.rng() - 0.5) * T.spread, d = T.dist[0] + (T.dist[1] - T.dist[0]) * s.rng();
    x = h.x + Math.cos(a) * d; y = h.y + Math.sin(a) * d;
    if (k < 4 && (bogAt(s, x, y) || bogAt(s, x + T.r, y) || bogAt(s, x - T.r, y))) continue;
    break;
  }
  const c = { id: s.nextId++, prop: true, charmOf: e.id, x, y, r: T.r, hits: T.hits, restAt: -1e9, t: 0, dead: false };
  s.charms.push(c); e.charm = c.id; s.charmsUp++;
  addFx(s, { type: 'charmrise', x: c.x, y: c.y, t: 0, life: 0.6 });
  s.events.push('charmup');
}
function charmFall(s, c, e, how) {   // the stone is broken (`touch`, `chip`) or crumbles with its elite gone (`fade`)
  c.dead = true;
  if (e) { e.charm = 0; addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.4, c: '#7ff0c8', t: 0, life: 0.45 }); }
  if (how === 'touch') s.charmsTouched++; else if (how === 'chip') s.charmsChipped++; else s.charmsFaded++;
  addFx(s, { type: how === 'fade' ? 'charmfade' : 'charmbreak', x: c.x, y: c.y, ex: e ? e.x : c.x, ey: e ? e.y : c.y, t: 0, life: 0.7 });
  s.events.push(how === 'fade' ? 'charmfade' : 'charmbreak');
}
function charmChip(s, c) {   // a weapon's blow chips the stone, one blow every `rest` s; the last breaks it
  const T = CONFIG.elite.traits.charm;
  if (c.dead || s.t - c.restAt < T.rest) return;
  c.restAt = s.t;
  if (--c.hits > 0) { addFx(s, { type: 'charmchip', x: c.x, y: c.y, t: 0, life: 0.35 }); s.events.push('charmchip'); return; }
  charmFall(s, c, s.enemies.find(o => o.id === c.charmOf && !o.dead) || null, 'chip');
}
// Элита в каменном вихре: its stones whirl round it in the grid beside the lanterns, so a shot that meets one is spent on
// it and every weapon's blow chips it; broken, a stone grows back; one that sweeps into the hero strikes him
function gyrePlace(s, e, c) {
  const T = CONFIG.elite.traits.gyre, a = s.t * T.spin + c.i / T.n * Math.PI * 2, R = e.r + T.R;
  c.x = e.x + Math.cos(a) * R; c.y = e.y + Math.sin(a) * R * T.flat; c.a = a;
}
function gyreRise(s, e) {
  const T = CONFIG.elite.traits.gyre;
  e.gyre = true;
  for (let i = 0; i < T.n; i++) {
    const c = { id: s.nextId++, prop: true, gyreOf: e.id, i, x: e.x, y: e.y, a: 0, r: T.r, hits: T.hits, restAt: -1e9, t: 0, dead: false, upAt: 0, hid: false };
    gyrePlace(s, e, c); s.gyres.push(c);
  }
  s.gyreUp++;
  addFx(s, { type: 'gyrerise', x: e.x, y: e.y, r: e.r + T.R, t: 0, life: 0.5 });
  s.events.push('gyreup');
}
function gyreChip(s, c) {   // a weapon's blow (or a shot it caught) chips the stone, one blow every `rest` s; the last breaks it
  const T = CONFIG.elite.traits.gyre;
  if (c.dead || c.hid || s.t - c.restAt < T.rest) return;
  c.restAt = s.t; s.gyreChips++;
  if (--c.hits > 0) { addFx(s, { type: 'gyrechip', x: c.x, y: c.y, t: 0, life: 0.3 }); s.events.push('gyrechip'); return; }
  c.dead = true; c.upAt = s.t + T.regrow; s.gyreBroken++;
  addFx(s, { type: 'gyrebreak', x: c.x, y: c.y, a: c.a, t: 0, life: 0.55 });
  s.events.push('gyrebreak');
}
function gyreSystem(s, dt) {
  const T = CONFIG.elite.traits.gyre, h = s.hero, by = new Map();
  for (const c of s.gyres) {
    let e = by.get(c.gyreOf);
    if (e === undefined) { e = s.enemies.find(o => o.id === c.gyreOf && !o.dead) || null; by.set(c.gyreOf, e); }
    if (!e) {   // its elite is gone: the stones drop where they whirled
      if (!c.gone) { c.gone = true; if (!c.dead) addFx(s, { type: 'gyrefall', x: c.x, y: c.y, t: 0, life: 0.45 }); }
      continue;
    }
    c.t += dt; c.hid = !!(e.under || e.blink || e.sleep);
    gyrePlace(s, e, c);
    if (c.dead) {
      if (s.t >= c.upAt && !c.hid) { c.dead = false; c.hits = T.hits; c.t = 0; s.gyreRegrown++; addFx(s, { type: 'gyreregrow', x: c.x, y: c.y, t: 0, life: 0.4 }); s.events.push('gyreregrow'); }
      continue;
    }
    if (c.hid || h.fly || h.iframes > 0 || h.dashT > 0) continue;
    if (Math.hypot(c.x - h.x, c.y - h.y) < c.r + h.r && hurtHero(s, e.dmg * T.dmg, e.type, c.x, c.y)) {
      s.gyreHits++; addFx(s, { type: 'gyrehit', x: (c.x + h.x) / 2, y: (c.y + h.y) / 2, t: 0, life: 0.3 }); s.events.push('gyrehit');
    }
  }
  if (s.gyres.some(c => c.gone)) s.gyres = s.gyres.filter(c => !c.gone);
}
function charmSystem(s, dt) {
  const h = s.hero;
  for (const c of s.charms) {
    if (c.dead) continue;
    c.t += dt;
    const e = s.enemies.find(o => o.id === c.charmOf);
    if (!e || e.dead) charmFall(s, c, null, 'fade');
    else if (!h.fly && Math.hypot(c.x - h.x, c.y - (h.y + CONFIG.bog.foot)) < c.r + h.r) charmFall(s, c, e, 'touch');   // the hero's feet at its root
  }
  if (s.charms.some(c => c.dead)) s.charms = s.charms.filter(c => !c.dead);
}

// Кандальная элита: on screen and near, it swings its chain (`windup`), then claps the shackle on the hero if he is still
// near and not in a dash; one chain on him at a time
function shackleStep(s, e, T, dt) {
  const h = s.hero;
  if (s.shackle && s.shackle.by === e.id) return;   // it holds him: shackleHold does the rest
  if (e.shackT > 0) {
    if (e.fearT > 0 || e.lost) { e.shackT = 0; e.shackCd = T.every * 0.5; return; }   // scared off mid-swing, it lets the chain drop
    if ((e.shackT -= dt) > 0) return;
    const d = Math.hypot(h.x - e.x, h.y - e.y);
    if (d <= T.near * 1.15 && !(h.dashT > 0) && !h.fly && !s.shackle && h.hp > 0) {
      s.shackle = { by: e.id, L: Math.max(T.min, Math.min(T.len, d + T.slack)), t: T.hold, taut: false, tautT: 0, age: 0 };
      s.shackles++; e.shackCd = T.every; s.events.push('shackle');
      addFx(s, { type: 'shackhit', x: h.x, y: h.y, t: 0, life: 0.45 });
    } else { e.shackCd = T.every * 0.5; s.shackMiss++; s.events.push('shackmiss'); }
    return;
  }
  if ((e.shackCd -= dt) > 0 || s.shackle || e.fearT > 0 || e.lost || e.under || e.blink) return;
  const dx = h.x - e.x, dy = h.y - e.y, seen = Math.abs(dx) < s.view.w / 2 - 4 && Math.abs(dy) < s.view.h / 2 - 4;
  if (seen && Math.hypot(dx, dy) < T.near && !h.fly) { e.shackT = T.windup; s.events.push('shackup'); }
  else e.shackCd = 0.4;
}
// the hero on the chain, both of them moved: past its length he gives back what the elite does not follow (keeping
// `drag` of his way and dragging the elite as far). A dash or a geyser's throw snaps it, the elite's fall drops it,
// and after `hold` s the shackle springs open
function shackleHold(s, dt) {
  const c = s.shackle, h = s.hero, T = CONFIG.elite.traits.shackle, e = s.enemies.find(o => o.id === c.by);
  const free = how => {
    s.shackle = null;
    if (how === 'snap') s.shackSnaps++; else if (how === 'open') s.shackOpen++; else s.shackFall++;
    if (e && !e.dead) e.shackCd = T.every;
    addFx(s, { type: how === 'snap' ? 'shacksnap' : 'shackfree', x: h.x, y: h.y, ex: e ? e.x : h.x, ey: e ? e.y : h.y, t: 0, life: 0.6 });
    s.events.push(how === 'snap' ? 'shacksnap' : 'shackfree');
  };
  if (!e || e.dead || h.hp <= 0 || s.over) return free('fall');
  if (h.dashT > 0 || h.fly) return free('snap');
  c.age += dt;
  if ((c.t -= dt) <= 0) return free('open');
  s.shackHeld += dt;
  const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, was = c.taut;
  c.taut = d > c.L - 0.5;
  if (d > c.L) {
    const corr = d - c.L, ux = dx / d, uy = dy / d, k = e.boss || e.prop ? 0 : T.drag;
    h.x -= ux * corr * (1 - k); h.y -= uy * corr * (1 - k);
    e.x += ux * corr * k; e.y += uy * corr * k; s.shackDrag += corr * k;
    if (k > 0 && (c.dust = (c.dust || 0) - dt) <= 0) { c.dust = 0.14; addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.6, r: 4, t: 0, life: 0.4 }); }   // dust kicked up at its dragged feet
  }
  if (c.taut) { c.tautT += dt; s.shackTaut += dt; if (!was) s.events.push('shacktaut'); }
}
// Элита-метательница: on screen, the hero `near`..`far` off, it grabs the nearest plain foe at its side and heaves it up
// (e.hurlHold: it stands still meanwhile); the foe's own step (hurlFly) does the rest. One foe at a time
function hurlerStep(s, e, T, dt) {
  const h = s.hero;
  if (e.hurlId) {
    const o = s.enemies.find(m => m.id === e.hurlId);
    if (!o || o.dead || !o.hurl || o.hurl.by !== e.id) { e.hurlId = 0; e.hurlHold = false; e.hurlCd = T.every; }
    return;
  }
  if ((e.hurlCd -= dt) > 0 || e.fearT > 0 || e.lost || e.under || e.blink || h.hp <= 0 || s.over) return;
  const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy), seen = Math.abs(dx) < s.view.w / 2 - 4 && Math.abs(dy) < s.view.h / 2 - 4;
  if (!seen || d < T.near || d > T.far || h.fly) { e.hurlCd = T.retry; return; }
  let best = null, bd = T.reach;
  forEnemiesNear(s, e.x, e.y, e.r + T.reach + 14, o => {
    if (o === e || !hurlable(o)) return;
    const q = Math.hypot(o.x - e.x, o.y - e.y) - e.r - o.r;
    if (q < bd) { bd = q; best = o; }
  });
  if (!best) { e.hurlCd = T.retry; return; }
  best.hurl = { by: e.id, ph: 'lift', t: 0, x0: best.x, y0: best.y, x1: 0, y1: 0, dmg: e.dmg * T.dmg, type: e.type };
  hurlAim(s, best.hurl, T, T.lift + T.air);
  best.under = true; best.kbx = best.kby = 0; best.slowT = 0;
  e.hurlId = best.id; e.hurlHold = true; s.hurlGrabs++;
  addFx(s, { type: 'puff', x: best.x, y: best.y + best.r * 0.6, r: 5, t: 0, life: 0.35 });
  s.events.push('hurlup');
}
// where he will be when it comes down, `left` s from now: `lead` of the way he runs meanwhile, no further than `aim`
function hurlAim(s, H, T, left) {
  const h = s.hero, run = h.moving && !(h.snareT > 0) && !(h.dashT > 0) ? Math.min(T.aim, CONFIG.hero.speed * s.stats.speed * left * T.lead) : 0;
  H.x1 = h.x + h.dirX * run; H.y1 = h.y + CONFIG.bog.foot + h.dirY * run;
}
// the thrown foe: held up over its thrower's head for `lift` s (the mark follows the hero meanwhile), then flying `air` s
// to where the mark stood when it let go (out of reach all the while); its thrower falling or scared off while it is
// held drops it where they stand
function hurlFly(s, o, dt) {
  const T = CONFIG.elite.traits.hurler, H = o.hurl, e = s.enemies.find(m => m.id === H.by && !m.dead) || null;
  if (o.flash > 0) o.flash -= dt;
  if (H.ph === 'lift') {
    if (!e || e.fearT > 0 || e.under || e.blink) { hurlDrop(s, o, e); return; }
    o.x = e.x; o.y = e.y - 0.5;   // over its head (the renderer lifts it)
    if (s.freezeT > 0 && !e.boss) return;   // Ледяная печать: the heave waits
    H.t += dt; hurlAim(s, H, T, Math.max(0, T.lift - H.t) + T.air);   // the mark follows him while it heaves
    if (H.t < T.lift) return;
    H.ph = 'air'; H.t = 0; H.x0 = o.x; H.y0 = o.y; e.hurlHold = false; s.hurls++;
    s.events.push('hurlgo');
    return;
  }
  H.t += dt;
  const k = Math.min(1, H.t / T.air);
  o.x = H.x0 + (H.x1 - H.x0) * k; o.y = H.y0 + (H.y1 - o.r * 0.6 - H.y0) * k;
  if (k >= 1) hurlLand(s, o, e);
}
function hurlDrop(s, o, e) {
  o.hurl = null; o.under = false;
  if (e) { e.hurlId = 0; e.hurlHold = false; e.hurlCd = CONFIG.elite.traits.hurler.every; }
  s.hurlDrops++;
}
// it comes down: the hero's feet in the ring are struck (not in a dash or the air), and so is every plain foe in it
function hurlLand(s, o, e) {
  const T = CONFIG.elite.traits.hurler, H = o.hurl, h = s.hero, fx = H.x1, fy = H.y1;
  o.hurl = null; o.under = false; o.dazeT = T.daze;
  if (e) { e.hurlId = 0; e.hurlCd = T.every; }
  const R = T.r + h.r * 0.5, qx = (h.x - fx) / R, qy = (h.y + CONFIG.bog.foot - fy) / (R * T.flat);
  if (qx * qx + qy * qy < 1 && !h.fly && !(h.dashT > 0) && h.hp > 0 && !s.over && h.iframes <= 0) {
    if (hurtHero(s, H.dmg, H.type, fx, fy) !== false) s.hurlHits++;
  }
  const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = null;
  damageEnemy(s, o, o.maxHp * T.foe, 0, 0, 0); s.hurlFoes++;   // the thrown one (not in the grid: it was up in the air)
  forEnemiesNear(s, fx, fy, T.r + 20, m => {
    if (m === o || m.dead || m.boss || m.elite || m.prop || m.sleep || m.under || m.illusion || m.blink) return;
    const ax = (m.x - fx) / T.r, ay = (m.y + m.r * 0.6 - fy) / (T.r * T.flat);
    if (ax * ax + ay * ay >= 1) return;
    damageEnemy(s, m, m.maxHp * T.foe, 0, 0, 0); s.hurlFoes++;
  });
  s.dmgSrc = src; s.hurlKills += s.kills - k0;
  addFx(s, { type: 'hurlland', x: fx, y: fy, t: 0, life: 0.5 });
  s.events.push('hurlland');
}
function eliteTrait(s, e, dt) {
  const T = CONFIG.elite.traits[e.trait];
  if (e.trait === 'ward') {   // the shield grows back once nothing has hit it for a while
    e.wardT += dt;
    if (e.wardT > T.after && e.ward < e.wardMax) {
      if (e.ward <= 0) { addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2, c: '#9cc8ff', t: 0, life: 0.4 }); s.events.push('wardup'); }
      e.ward = Math.min(e.wardMax, e.ward + e.wardMax * T.regen * dt);
    }
  } else if (e.trait === 'leader' && (e.callCd -= dt) <= 0) {   // calls its kind to its side
    e.callCd = T.every;
    for (let i = 0; i < T.n && s.enemies.length < CONFIG.maxEnemies; i++) {
      const a = (i / T.n + s.rng() * 0.3) * Math.PI * 2, m = spawnEnemy(s, e.type, e.x + Math.cos(a) * e.r * 1.6, e.y + Math.sin(a) * e.r * 1.2);
      addFx(s, { type: 'puff', x: m.x, y: m.y + m.r * 0.6, r: 6, t: 0, life: 0.4 });
    }
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.6, c: '#9af06c', t: 0, life: 0.5 });
    s.events.push('call');
  } else if (e.trait === 'mend') {   // gathers light, then heals every hurt foe around it
    const mendable = m => m !== e && !m.boss && !m.prop && !m.sleep && m.hp < m.maxHp;
    if (e.mendT > 0) {
      if ((e.mendT -= dt) > 0) return;
      let n = 0;
      forEnemiesNear(s, e.x, e.y, T.r, m => {
        if (!mendable(m)) return;
        m.hp = Math.min(m.maxHp, m.hp + m.maxHp * T.heal); n++;
        addFx(s, { type: 'mend', x: m.x, y: m.y, r: m.r, t: 0, life: 0.9 });
      });
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: T.r, c: '#ff9ad0', t: 0, life: 0.55 });
      e.mendCd = T.every; e.mended = (e.mended || 0) + n;
      s.events.push('mend');
    } else if ((e.mendCd -= dt) <= 0) {
      let hurt = false;
      forEnemiesNear(s, e.x, e.y, T.r, m => { if (!hurt && mendable(m) && m.hp < m.maxHp * 0.9) hurt = true; });
      if (hurt) { e.mendT = T.windup; s.events.push('mendup'); } else e.mendCd = 0.5;
    }
  } else if (e.trait === 'shade') shadeStep(s, e, T, dt);
  else if (e.trait === 'bind') bindStep(s, e, T, dt);
  else if (e.trait === 'twins') twinsStep(s, e, T, dt);
  else if (e.trait === 'glutton') gluttonStep(s, e, T, dt);
  else if (e.trait === 'shackle') shackleStep(s, e, T, dt);
  else if (e.trait === 'hurler') hurlerStep(s, e, T, dt);
  else if (e.trait === 'rewind') rewindStep(s, e, T, dt);
  else if (e.trait === 'burr') burrStep(s, e, T, dt);
  else if (e.trait === 'leech') leechStep(s, e, T, dt);
  else if (e.trait === 'tabor') taborStep(s, e, T, dt);
  else if (e.trait === 'swap') swapStep(s, e, T, dt);
  else if (e.trait === 'toy') toyStep(s, e, T, dt);
  else if (e.trait === 'door') doorStep(s, e, T, dt);
  else if (e.trait === 'lapta') lapStep(s, e, T, dt);
  else if (e.trait === 'frost') {   // the hero wades slow through the frost round it
    const h = s.hero, dx = h.x - e.x, dy = (h.y - e.y) / T.flat, inside = dx * dx + dy * dy < T.r * T.r;
    if (inside) {
      h.chill = h.chillT > 0 ? Math.min(h.chill, T.slow) : T.slow; h.chillT = 0.25;
      if (!e.frostIn) s.events.push('frostin');
    }
    e.frostIn = inside;
  }
}

// Ненасытная элита: every `every` s it swallows the nearest edible foe that touches it (within `reach` of its edge); with
// none near it looks again a quarter second later. A meal is no kill: the foe is gone, its experience kept in the glutton
function gluttonStep(s, e, T, dt) {
  if (e.meals >= T.max || (e.gulpCd -= dt) > 0) return;
  let best = null, bd = T.reach;
  forEnemiesNear(s, e.x, e.y, e.r + T.reach + 14, o => {
    if (o === e || !edible(o)) return;
    const d = Math.hypot(o.x - e.x, o.y - e.y) - e.r - o.r;
    if (d < bd) { bd = d; best = o; }
  });
  if (!best) { e.gulpCd = 0.25; return; }
  best.dead = true; best.gulped = e.id;
  e.meals++; e.mealXp += best.xp; e.gulpCd = T.every; e.gulpAt = s.t;
  const add = e.hp0 * T.hp; e.maxHp += add; e.hp += add;
  e.grow = 1 + T.grow * e.meals; e.r = e.r0 * e.grow; e.dmg = e.dmg0 * (1 + T.dmg * e.meals);
  s.gluttonMeals++;
  addFx(s, { type: 'gulp', x: best.x, y: best.y, tx: e.x, ty: e.y - e.r * 0.2, sprite: best.spr || ENEMIES[best.type].sprite, flip: s.hero.x < best.x, t: 0, life: T.fly });
  s.events.push('gulpfoe');
}
// …and falling it spills crystals for all it swallowed, in a ring round where it fell
function gluttonSpill(s, e) {
  const T = CONFIG.elite.traits.glutton, n = Math.min(12, 3 + e.meals), v = e.mealXp * T.spill / n;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = e.r + 6 + (i % 3) * 5; dropGem(s, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.8, v); }
  s.gluttonSpills++; s.gluttonXp += e.mealXp * T.spill;
  addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.6, c: '#d6f04a', t: 0, life: 0.55 });
  s.events.push('glutspill');
}

// Двоящаяся элита: e.twins holds its doubles' ids by slot (0: none yet, or burst; e.twinRe counts down to the next),
// e.twinSlot is its own place in the line of n + 1 across its way to the hero. The doubles copy its look (frame, hurt
// flash, health bar) and are put in their places here every step; every `every` s it takes another place (a shimmer)
function twinsStep(s, e, T, dt) {
  const h = s.hero, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, px = -dy / d, py = dx / d;
  const off = k => (k - T.n / 2) * T.gap * e.r, live = [];
  for (let i = 0; i < T.n; i++) {
    let m = e.twins[i] ? s.enemies.find(o => o.id === e.twins[i] && !o.dead) : null;
    if (!m && e.twins[i]) { e.twins[i] = 0; e.twinRe[i] = T.regrow; }
    if (!m && (e.twinRe[i] -= dt) <= 0 && !e.blink && s.enemies.length < CONFIG.maxEnemies) { m = makeTwin(s, e); e.twins[i] = m.id; s.events.push('twinup'); }
    live.push(m);
  }
  if ((e.twinCd -= dt) <= 0 && live.some(Boolean)) {   // all of them shimmer, and it takes another place in the line
    e.twinCd = T.every;
    const k = (e.twinSlot + 1 + Math.floor(s.rng() * T.n)) % (T.n + 1), o = off(k) - off(e.twinSlot);
    for (const m of [e, ...live.filter(Boolean)]) addFx(s, { type: 'twinswap', x: m.x, y: m.y, r: e.r, t: 0, life: 0.4 });
    e.x += px * o; e.y += py * o; e.twinSlot = k; s.twinSwaps++;
    s.events.push('twinswap');
  }
  const cx = e.x - px * off(e.twinSlot), cy = e.y - py * off(e.twinSlot);
  let j = 0;
  for (const m of live) {
    if (j === e.twinSlot) j++;
    if (m) { m.x = cx + px * off(j); m.y = cy + py * off(j); m.hp = e.hp; m.maxHp = e.maxHp; m.flash = Math.max(m.flash, e.flash); m.phase = e.phase; m.spr = e.spr; m.state = e.state; m.cdx = e.cdx; m.cdy = e.cdy; m.slowT = e.slowT; }
    j++;
  }
}
// a double of the elite: its kind and size, harmless and worth nothing; it stands where the elite puts it
function makeTwin(s, e) {
  const m = spawnEnemy(s, e.type, e.x, e.y);
  Object.assign(m, { illusion: e.id, elite: true, trait: 'twins', r: e.r, hp: e.hp, maxHp: e.maxHp, dmg: 0, shotDmg: 0, xp: 0, speed: e.speed, phase: e.phase, state: null });
  addFx(s, { type: 'twinswap', x: m.x, y: m.y, r: e.r, t: 0, life: 0.4 });
  return m;
}
function twinHold(s, m, dt) {
  const e = s.enemies.find(o => o.id === m.illusion);
  if (!e || e.dead || e.blink) { m.dead = true; addFx(s, { type: 'twinpop', x: m.x, y: m.y, r: m.r, sprite: m.spr || ENEMIES[m.type].sprite, flip: s.hero.x < m.x, t: 0, life: 0.45 }); return; }   // its elite is gone: so is the haze
  if (m.flash > 0) m.flash -= dt;
  if (m.orbitCd > 0) m.orbitCd -= dt;
  if (m.stepCd > 0) m.stepCd -= dt;
}
// a blow on a double: it bursts into lilac haze (not a kill: no crystal, no count)
function popTwin(s, m) {
  m.dead = true; s.twinPops++;
  addFx(s, { type: 'twinpop', x: m.x, y: m.y, r: m.r, sprite: m.spr || ENEMIES[m.type].sprite, flip: s.hero.x < m.x, t: 0, life: 0.45 });
  s.events.push('twinpop');
}

// Связующая элита: e.links [{id, t}] are its chains (t: when thrown). A chain snaps when the foe at its end falls,
// goes under, rises from the mire anew or strays past `snap`; with a chain short, the nearest free foe within `r`
// gets the next one. A chained foe is m.boundBy = the elite's id (no foe is held by two)
const bindOk = m => !m.dead && !m.elite && !m.boss && !m.prop && !m.sleep && !m.under && !m.blink && !(m.riseT > 0) && !ENEMIES[m.type].thief;
function bindStep(s, e, T, dt) {
  const L = e.links;
  for (let i = L.length - 1; i >= 0; i--) {
    const m = s.enemies.find(o => o.id === L[i].id);
    if (m && m.boundBy === e.id && bindOk(m) && Math.hypot(m.x - e.x, m.y - e.y) <= T.snap) continue;
    if (m && m.boundBy === e.id) m.boundBy = 0;
    L.splice(i, 1);
    addFx(s, { type: 'bindsnap', x: m ? m.x : e.x, y: m ? m.y : e.y, t: 0, life: 0.55 });
    s.events.push('bindsnap'); s.bindSnaps++;
    e.bindCd = Math.max(e.bindCd, T.every);
  }
  if ((e.bindCd -= dt) > 0 || L.length >= T.n || e.blink) return;
  let best = null, bd = T.r;
  forEnemiesNear(s, e.x, e.y, T.r, m => {
    if (m === e || m.boundBy || !bindOk(m)) return;
    const d = Math.hypot(m.x - e.x, m.y - e.y);
    if (d < bd) { bd = d; best = m; }
  });
  if (!best) { e.bindCd = 0.5; return; }
  best.boundBy = e.id; L.push({ id: best.id, t: s.t });
  e.bindCd = T.gap; s.bindLinks++;
  s.events.push('bindlink');
}
function bindFree(s, e) {
  for (const k of e.links) { const m = s.enemies.find(o => o.id === k.id); if (m && m.boundBy === e.id) { m.boundBy = 0; addFx(s, { type: 'bindsnap', x: m.x, y: m.y, t: 0, life: 0.55 }); } }
  if (e.links.length) s.events.push('bindsnap');
  e.links = [];
}
// a blow on a chained Связующая элита: each chain takes `per` of it to the foe at its end. Returns what is left for it
function bindPass(s, e, dmg) {
  const T = CONFIG.elite.traits.bind, ends = [];
  for (const k of e.links) { const m = s.enemies.find(o => o.id === k.id); if (m && !m.dead && m.boundBy === e.id) ends.push(m); }
  if (!ends.length) return dmg;
  const each = dmg * T.per;
  e.bindHit = s.t; e.bound += each * ends.length; s.bindPassed += each * ends.length;
  for (const m of ends) {
    m.hp -= each; m.flash = 0.1; m.soft = false;
    addFx(s, { type: 'num', x: m.x, y: m.y - m.r - 3, v: Math.max(1, Math.round(each)), bound: true, t: 0, life: 0.6 });
    if (m.hp <= 0) killEnemy(s, m);
  }
  return dmg - each * ends.length;
}

// Возвратная элита: a note of where it is and how hurt every `tick` s; the oldest one kept, `back` s old, is its echo.
// Hurt enough since then, it turns its glass and steps back into the echo with the health it had there. The hero's
// touch breaks the echo (the notes start afresh); an echo left far off is let go the same way
function rewindStep(s, e, T, dt) {
  const h = s.hero, P = e.past;
  e.rwClock += dt;
  if (!P.length || e.rwClock - P[P.length - 1].c >= T.tick - 1e-9) P.push({ c: e.rwClock, x: e.x, y: e.y, hp: e.hp });
  while (P.length > 1 && e.rwClock - P[1].c >= T.back) P.shift();
  const o = P[0], age = e.rwClock - o.c, afresh = () => { e.past = [{ c: e.rwClock, x: e.x, y: e.y, hp: e.hp }]; e.backT = 0; };
  if (Math.hypot(o.x - e.x, o.y - e.y) > T.far) { afresh(); return; }
  if (age >= T.young && h.hp > 0 && !s.over && Math.hypot(h.x - o.x, h.y - o.y) < h.r + e.r * 0.8) {   // the hero runs through it: it breaks
    s.rewindBroken++;
    addFx(s, { type: 'rewindbreak', x: o.x, y: o.y, t: 0, life: 0.6 });
    s.events.push('rewindbreak');
    afresh(); e.backCd = Math.max(e.backCd, T.retry);
    return;
  }
  if (e.backT > 0) {   // turning its glass
    if ((e.backT -= dt) > 0) return;
    const gain = Math.max(0, Math.min(e.maxHp, o.hp) - e.hp);
    addFx(s, { type: 'rewind', x: e.x, y: e.y, ex: o.x, ey: o.y, t: 0, life: 0.5 });
    e.x = o.x; e.y = o.y; e.kbx = e.kby = 0; e.hp += gain;
    s.rewindN++; s.rewindHeal += gain;
    s.events.push('rewind');
    afresh(); e.backCd = T.every;
    return;
  }
  if ((e.backCd -= dt) > 0) return;
  if (age < T.back * 0.9 || o.hp - e.hp < e.maxHp * T.gain || e.state || e.trapT > 0 || e.under || e.blink) { e.backCd = T.retry; return; }
  e.backT = T.windup; s.events.push('rewindup');
}

// Элита с бубном: e.tabCd counts down to its next beat, e.tabW is how far the last beat has run over the ground (−1: it has
// died away). The last `hush` s before a beat the crowd in its circle holds still (o.hushT), and those the beat has not
// reached yet hold on; the beat sends each foe it reaches bounding at the hero (o.surgeT, o.surge × its pace: enemySystem).
// Scared, lost, sunk or with the hero far off it lowers the tambourine and starts the count again
function taborStep(s, e, T, dt) {
  const h = s.hero;
  if (e.fearT > 0 || e.lost || e.under || e.blink || h.hp <= 0 || s.over || Math.hypot(h.x - e.x, h.y - e.y) > T.far) { e.tabCd = Math.max(e.tabCd, T.hush + 0.3); e.tabW = -1; return; }
  const was = e.tabCd;
  e.tabCd -= dt;
  if (was > T.hush && e.tabCd <= T.hush) s.events.push('taborhush');
  if (e.tabCd <= 0) { e.tabCd += T.every; e.tabW = 0; s.tabBeats++; s.events.push('taborbeat'); }
  const from = e.tabW, to = from < 0 ? -1 : from + T.wave * dt;
  if (from < 0 && e.tabCd > T.hush) return;
  forEnemiesNear(s, e.x, e.y, T.r + 14, o => {
    if (o === e || !dances(o)) return;
    const q = Math.hypot(o.x - e.x, (o.y - e.y) / T.flat);
    if (q > T.r) return;
    if (from >= 0 && q < to) {
      if (q >= from) { o.hushT = 0; o.surgeT = T.surge; o.surge = Math.max(1, Math.min(T.fast, CONFIG.hero.speed * T.cap / o.speed)); s.tabSurged++; }
    } else o.hushT = 0.1;
  });
  e.tabW = to > T.r ? -1 : to;
}
// …it falls, and the crowd in its circle loses the time: they stand dazed
function taborFall(s, e) {
  const T = CONFIG.elite.traits.tabor;
  forEnemiesNear(s, e.x, e.y, T.r + 14, o => {
    if (o === e || !dances(o) || Math.hypot(o.x - e.x, (o.y - e.y) / T.flat) > T.r) return;
    o.hushT = o.surgeT = 0; o.dazeT = Math.max(o.dazeT || 0, T.daze); s.tabDazed++;
  });
  s.tabFalls++;
  addFx(s, { type: 'tabfall', x: e.x, y: e.y, r: e.r, t: 0, life: 0.8 });
  s.events.push('taborfall');
}
// Элита-подменыш: e.swapCd counts down to its next try, e.swapT is what is left of its winding up (it stands still then:
// enemySystem). While s.swap is on they fly past each other, both out of reach (h.fly, e.under), wherever the foes' own
// time has got to (swapSystem)
function swapStep(s, e, T, dt) {
  const h = s.hero, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy);
  if (e.swapFly) return;
  if (e.swapT > 0) {
    if (e.fearT > 0 || e.lost || h.hp <= 0 || s.over) { e.swapT = 0; e.swapCd = T.every * 0.5; return; }   // scared off, it lets the threads go
    if (h.dashT > 0 || d > T.near * T.slip || !swapFree(s)) {   // they break: it reels
      e.swapT = 0; e.swapCd = T.every; e.dazeT = Math.max(e.dazeT || 0, T.whiff); s.swapSnaps++;
      addFx(s, { type: 'swapsnap', x: h.x, y: h.y, ex: e.x, ey: e.y, t: 0, life: 0.5 });
      s.events.push('swapsnap');
    } else if ((e.swapT -= dt) <= 0) {
      e.swapT = 0; e.swapCd = T.every; e.swapFly = e.under = true; e.kbx = e.kby = 0; e.trapT = 0;
      s.swap = { by: e.id, x0: h.x, y0: h.y, x1: e.x, y1: e.y, t: 0 };
      h.fly = { swap: true, t0: s.t, air: T.air }; h.dashT = 0; h.vx = h.vy = 0; h.slip = 0; h.snareT = 0;
      h.iframes = Math.max(h.iframes, T.air + T.grace);
      if (s.latchN) shakeTicks(s);
      s.swaps++; s.events.push('swapgo');
    }
    return;
  }
  if ((e.swapCd -= dt) > 0) return;
  const seen = Math.abs(dx) < s.view.w / 2 - 4 && Math.abs(dy) < s.view.h / 2 - 4;
  if (!seen || d < T.min || d > T.near || h.dashT > 0 || h.hp <= 0 || s.over || !swapFree(s) || e.fearT > 0 || e.lost || e.under || e.state || e.dazeT > 0 || e.trapT > 0) { e.swapCd = T.retry; return; }
  e.swapT = T.windup; s.events.push('swapup');
}
function swapFree(s) { const h = s.hero; return !h.fly && !s.swap && !s.shackle && !(h.pullT > 0) && mortarFree(s); }   // nothing holds him where he is
function swapSystem(s, dt) {
  const w = s.swap, h = s.hero, T = CONFIG.elite.traits.swap, e = s.enemies.find(o => o.id === w.by);
  w.t += dt;
  const q = Math.min(1, w.t / T.air), k = q * q * (3 - 2 * q), o = Math.sin(q * Math.PI) * T.bow, dx = w.x1 - w.x0, dy = w.y1 - w.y0;
  h.x = w.x0 + dx * k - dy * o; h.y = w.y0 + dy * k + dx * o;
  if (e) { e.x = w.x1 - dx * k + dy * o; e.y = w.y1 - dy * k - dx * o; }
  if (q < 1) return;
  s.swap = null; h.fly = null; s.swapAt = s.t; h.iframes = Math.max(h.iframes, T.grace);
  if (e) { e.swapFly = e.under = false; e.kbx = e.kby = 0; e.dazeT = Math.max(e.dazeT || 0, T.daze); }
  forEnemiesNear(s, h.x, h.y, 45, o => { if (!o.dead && !o.prop && o !== e) s.swapCrowd++; });
  addFx(s, { type: 'swapland', x: h.x, y: h.y, ex: w.x0, ey: w.y0, sprite: e ? ENEMIES[e.type].sprite : 'slime', t: 0, life: 0.5 });
  s.events.push('swapland');
}
// Заводная элита: e.toySt says what she does ('run' while the spring drives her, 'rest' while the key winds itself up, 'spin'
// with the spring broken, 'done' after), e.toyT how long yet, e.toyKey how far the key has turned (for the eye). e.toyA is how
// far round her the hero has run (radians, the sign says which way), e.toyB the bearing from her to him where that turn ends
function toyPace(e) {
  const T = CONFIG.elite.traits.toy;
  if (e.toySt === 'done') return 1;
  if (e.toySt !== 'run') return 0;
  return Math.min(T.slow + (T.fast - T.slow) * e.toyT / T.run, CONFIG.hero.speed * T.cap / e.speed);
}
function toyStep(s, e, T, dt) {
  if (e.toySt === 'spin' || e.toySt === 'done') return;
  const h = s.hero, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy), was = Math.abs(e.toyA);
  if (!(e.dazeT > 0) && !(e.trapT > 0)) {   // held fast, the spring holds too
    e.toyKey += dt * (e.toySt === 'run' ? -2.4 * (0.4 + e.toyT / T.run) : 9);
    if ((e.toyT -= dt) <= 0) {
      e.toySt = e.toySt === 'run' ? 'rest' : 'run'; e.toyT = e.toySt === 'run' ? T.run : T.rest;
      if (inSight(s, e)) s.events.push(e.toySt === 'run' ? 'toygo' : 'toywind');
    }
  }
  const on = d < T.near && d > e.r + T.touch && h.hp > 0 && !s.over && !h.fly && !e.under && !e.blink && inSight(s, e);
  if (on) {
    const b = Math.atan2(dy, dx);
    if (e.toyOn) {
      let da = b - e.toyB;
      if (da > Math.PI) da -= Math.PI * 2; else if (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.35) { e.toyA += da; e.toyKey += da * 2; }
    }
    e.toyB = b;
  } else if (e.toyA !== 0) e.toyA -= Math.sign(e.toyA) * Math.min(was, T.back * dt);
  e.toyOn = on;
  const full = T.turns * Math.PI * 2, now = Math.abs(e.toyA), q = Math.floor(now / full * 4);
  if (now >= full) { toyBreak(s, e, T); return; }
  if (q > Math.floor(was / full * 4)) s.events.push('toyk' + q);   // a quarter of the way: a click, each higher than the last
}
function toyBreak(s, e, T) {
  e.toySt = 'spin'; e.toyLeg = 0; e.toyT = 0; e.toyOn = false; e.kbx = e.kby = 0; e.state = null; e.spr = null;
  e.toyEnd = s.t + T.legs * T.leg + T.daze; s.toyBreaks++;
  addFx(s, { type: 'toyburst', x: e.x, y: e.y, r: e.r, dir: e.toyA > 0 ? 1 : -1, seed: e.id % 97, t: 0, life: 1.1 });
  s.events.push('toyburst');
}
// whom her whirl strikes: a plain foe in the open
const toyHits = o => !o.dead && !o.boss && !o.elite && !o.prop && !o.sleep && !o.illusion && !o.under && !o.thrall && !o.calm && !o.hurl && !o.net && !o.pile && !o.bub;
// which way (of 16) the most of them stand; she stays on the screen
function toyAim(s, e, T) {
  const h = s.hero, len = T.speed * T.leg * 0.7, near = [];
  forEnemiesNear(s, e.x, e.y, len + e.r, o => { if (o !== e && toyHits(o)) near.push(o); });
  let best = Math.atan2(h.y - e.y, h.x - e.x), top = -1;   // nobody anywhere: past the hero
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
    if (Math.abs(e.x + ux * len - h.x) > s.view.w / 2 - 6 || Math.abs(e.y + uy * len - h.y) > s.view.h / 2 - 6) continue;
    let n = 0;
    for (const o of near) { const dx = o.x - e.x, dy = o.y - e.y, al = dx * ux + dy * uy; if (al > 0 && al < len + e.r && Math.abs(dy * ux - dx * uy) < e.r + o.r + 2) n++; }
    if (n > top) { top = n; best = a; }
  }
  return best;
}
function toySpin(s, e, dt) {
  const T = CONFIG.elite.traits.toy;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (e.toyT <= 0) {
    if (e.toyLeg >= T.legs) {   // run out: she topples over
      e.toySt = 'done'; e.dazeT = Math.max(e.dazeT || 0, T.daze);
      addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.7, r: 7, t: 0, life: 0.45 });
      s.events.push('toystop');
      return;
    }
    const a = toyAim(s, e, T);
    e.toyLeg++; e.toyT = T.leg; e.toyUx = Math.cos(a); e.toyUy = Math.sin(a); s.toyRuns++;
    s.events.push('toyspin');
  }
  e.toyT -= dt;
  const v = T.speed * (0.4 + 0.6 * Math.max(0, e.toyT) / T.leg), src = s.dmgSrc, k0 = s.kills, hit = [];
  e.x += e.toyUx * v * dt; e.y += e.toyUy * v * dt;
  forEnemiesNear(s, e.x, e.y, e.r + 14, o => {
    if (o === e || !toyHits(o) || o.toyN === s.toyRuns) return;
    if (Math.hypot(o.x - e.x, o.y - e.y) < e.r + o.r + 2) hit.push(o);
  });
  if (!hit.length) return;
  s.dmgSrc = null;
  for (const o of hit) {
    const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1;
    o.toyN = s.toyRuns; s.toyHits++;
    damageEnemy(s, o, Math.max(T.dmg, o.maxHp * T.foe), dx / d, dy / d, T.kb);
  }
  s.dmgSrc = src; s.toyKills += s.kills - k0;
  s.events.push('toybump');
}
// Элита-матрёшка: e.matN is how many shells she still has on. matryDress sizes her up for the doll she is down to
function matryDress(e, T) {
  const k = T.n - e.matN;
  e.hp = e.maxHp = e.matHp * T.part[k]; e.r = e.matR * T.big[k]; e.grow = T.big[k]; e.dmg = e.matDmg * T.bite[k];
  e.speed = Math.min(e.matSp * T.pace[k], CONFIG.hero.speed * T.cap);
}
// a doll down to nothing: her shell falls open where she stood and the next one leaps out of it, out of reach till she lands
function matryOpen(s, e) {
  const T = CONFIG.elite.traits.matry, h = s.hero, lv = T.n - e.matN, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.max(0, Math.min(T.leap, d - T.clear));
  s.matOpens++; e.matN--; matryDress(e, T);
  s.husks.push({ id: s.nextId++, x: e.x, y: e.y, lv, t: 0, of: e.id, xp: e.xp * T.gem, who: 0 });
  e.matT = T.air; e.matX = e.x; e.matY = e.y; e.matTx = e.x + dx / d * L; e.matTy = e.y + dy / d * L; e.under = true;
  e.kbx = e.kby = 0; e.state = null; e.spr = null; e.lasso = null; e.jigT = 0; e.gazeT = 0; e.quiltN = 0;   // nothing that held the shell holds her
  e.burnT = 0; e.psnT = 0; e.slowT = 0; e.trapT = 0; e.dazeT = 0; e.fearT = 0; e.lshadeT = 0; e.swimT = 0; e.jinxT = 0; e.flash = 0;
  addFx(s, { type: 'matopen', x: e.x, y: e.y, lv, seed: e.id % 97, t: 0, life: 0.6 });
  s.events.push('matopen' + lv);
}
function matryLeap(s, e, dt) {
  const T = CONFIG.elite.traits.matry;
  e.matT = Math.max(0, e.matT - dt);
  const k = 1 - e.matT / T.air;
  e.x = e.matX + (e.matTx - e.matX) * k; e.y = e.matY + (e.matTy - e.matY) * k; e.kbx = e.kby = 0;
  if (e.matT > 0) return;
  e.under = false;
  addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.7, r: 5, t: 0, life: 0.35 });
  s.events.push(e.matN > 0 ? 'matland' : 'matlast');
}
// who climbs into an empty shell: a plain walker in the open with nothing else on its mind
const huskFit = o => edible(o) && !o.state && !o.hurl && !o.lasso && !o.ride && !o.thrall && !o.lost && !o.calm && !o.den && !(o.trapT > 0) && !(o.fearT > 0) && !(o.dazeT > 0) && !(o.jigT > 0) && !(o.gazeT > 0) && matryable(ENEMIES[o.type]);
function matrySystem(s, dt) {
  const T = CONFIG.elite.traits.matry, h = s.hero, farX = s.view.w * 0.9, farY = s.view.h * 0.9;
  let gone = false;
  for (const k of s.husks) {
    k.t += dt;
    const dx = k.x - h.x, dy = k.y - (h.y + CONFIG.bog.foot);
    if (k.t >= T.young && !h.fly && Math.hypot(dx, dy) < h.r + T.tread) {   // his foot
      k.gone = gone = true; s.matFoot++;
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; dropGem(s, k.x + Math.cos(a) * 7, k.y + Math.sin(a) * 5, k.xp / 3); }
      s.huskQ.push({ x: k.x, y: k.y, lv: k.lv, t: 0, how: 'foot' });
      continue;
    }
    if (k.t >= T.lie || Math.abs(dx) > farX || Math.abs(dy) > farY) { k.gone = gone = true; if (k.t >= T.lie) addFx(s, { type: 'matfade', x: k.x, y: k.y, lv: k.lv, t: 0, life: 0.5 }); continue; }
    if (k.t < T.wait || s.freezeT > 0) continue;
    let o = k.who ? s.enemies.find(q => q.id === k.who) : null;
    if (k.who && (!o || !huskFit(o) || Math.hypot(o.x - k.x, o.y - k.y) > T.call * 1.5)) { if (o) o.huskTo = 0; o = null; k.who = 0; }
    if (!o) {
      let bd = T.call;
      forEnemiesNear(s, k.x, k.y, T.call, q => { if (q.huskTo > 0 || !huskFit(q)) return; const d = Math.hypot(q.x - k.x, q.y - k.y); if (d < bd) { bd = d; o = q; } });
      if (!o) continue;
      k.who = o.id; o.huskTo = k.id;
    }
    if (Math.hypot(o.x - k.x, o.y - k.y) < T.into) { k.gone = gone = true; huskOn(s, o, k); }
  }
  if (gone) { for (const e of s.enemies) if (e.huskTo > 0 && s.husks.some(k => k.gone && k.id === e.huskTo)) e.huskTo = 0; s.husks = s.husks.filter(k => !k.gone); }
  if (!s.huskQ.length) return;
  for (const q of s.huskQ) if ((q.t -= dt) <= 0) { q.gone = true; huskBurst(s, q); }
  s.huskQ = s.huskQ.filter(q => !q.gone);
}
function huskOn(s, o, k) {   // in it climbs, and slams the lid
  const T = CONFIG.elite.traits.matry;
  o.huskTo = 0; o.huskHp = o.huskMax = o.maxHp * T.shell[k.lv]; o.huskL = k.lv; o.huskOf = k.of; o.huskR = o.r; o.r = Math.max(o.r, T.size[k.lv]); o.huskAt = s.t;
  o.x = k.x; o.y = k.y; o.kbx = o.kby = 0; s.matIn++;
  addFx(s, { type: 'puff', x: k.x, y: k.y + 5, r: 5, t: 0, life: 0.3 });
  s.events.push('matshut');
}
// making for the shell, or already inside it: it just walks, whatever else its kind can do
function huskWalk(s, e, vx, vy, spd) {
  if (!(e.huskTo > 0)) return [vx, vy];
  const k = s.husks.find(q => q.id === e.huskTo);
  if (!k) { e.huskTo = 0; return [vx, vy]; }
  const dx = k.x - e.x, dy = k.y - e.y, d = Math.hypot(dx, dy) || 1, v = spd * CONFIG.elite.traits.matry.rush;
  e.cdx = dx / d; e.cdy = dy / d;
  return [dx / d * v, dy / d * v];
}
// a blow on a foe in a shell: the wood takes it all, and breaks when it can take no more
function huskHit(s, e, dmg, nx, ny, kb, crit) {
  const tick = !!s.softHit;
  if (s.dmgSrc) s.dmgBy[s.dmgSrc] = (s.dmgBy[s.dmgSrc] || 0) + Math.min(dmg, e.huskHp);
  e.huskHp -= dmg;
  if (!tick || !(e.flash > 0)) { e.flash = 0.1; e.soft = tick; }
  if (kb) { e.kbx += nx * kb * 0.5; e.kby += ny * kb * 0.5; }
  if (!tick || !tickNum(s, e, dmg, crit)) addFx(s, { type: 'num', x: e.x, y: e.y - e.r - 6, v: dmg, crit: crit && !tick, plate: true, t: 0, life: 0.6, ...(tick ? { foe: e.id, tick: true, hot: 0 } : {}) });
  s.events.push('matknock');
  if (e.huskHp <= 0) huskOff(s, e, 0);
}
function huskOff(s, e, wait) {   // the shell comes off it in splinters and it stands there dazed
  e.huskHp = 0; e.r = e.huskR; e.dazeT = Math.max(e.dazeT || 0, CONFIG.elite.traits.matry.daze); s.matBroke++;
  s.huskQ.push({ x: e.x, y: e.y, lv: e.huskL, t: wait, how: 'off', id: e.id });
}
function huskBurst(s, q) {   // a shell in splinters strikes everyone round it but the one it came off
  const T = CONFIG.elite.traits.matry, src = s.dmgSrc, k0 = s.kills, hit = [];
  forEnemiesNear(s, q.x, q.y, T.burst + 8, o => { if (o.id !== q.id && toyHits(o) && !(o.huskHp > 0) && Math.hypot(o.x - q.x, o.y - q.y) < T.burst + o.r) hit.push(o); });
  s.dmgSrc = null; s.matBursts++;
  for (const o of hit) {
    if (o.dead) continue;
    const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy) || 1;
    s.matHits++; damageEnemy(s, o, Math.max(T.dmg, o.maxHp * T.foe), dx / d, dy / d, T.kb);
  }
  s.dmgSrc = src; s.matKills += s.kills - k0;
  addFx(s, { type: 'matburst', x: q.x, y: q.y, lv: q.lv, r: T.burst, seed: Math.floor(Math.abs(q.x * 7 + q.y * 13)) % 97, t: 0, life: 0.7 });
  s.events.push(q.how === 'foot' ? 'mattread' : 'matburst');
}
function matryFall(s, e) {   // the last of her: every shell of hers goes, one after another
  const T = CONFIG.elite.traits.matry;
  let n = 0;
  s.matFelled++;
  for (const k of s.husks) if (k.of === e.id) { k.t = T.lie; k.gone = true; s.huskQ.push({ x: k.x, y: k.y, lv: k.lv, t: T.fuse * ++n, how: 'fall' }); }
  for (const o of s.enemies) if (!o.dead && o.huskHp > 0 && o.huskOf === e.id) huskOff(s, o, T.fuse * ++n);
  if (s.husks.some(k => k.gone)) { for (const o of s.enemies) if (o.huskTo > 0 && s.husks.some(k => k.gone && k.id === o.huskTo)) o.huskTo = 0; s.husks = s.husks.filter(k => !k.gone); }
}
// Элита-привратница. She stands and knocks (e.dorK s left); her pair of doors (s.doors) keeps its own time. Scared off, stunned or
// sunk before the third knock, she loses it: the chalk fades
function doorStep(s, e, T, dt) {
  const h = s.hero, busy = e.fearT > 0 || !!e.lost || e.under || !!e.blink || e.dazeT > 0 || e.trapT > 0;
  if (e.dorK > 0) {
    if (!busy) { e.dorK = Math.max(0, e.dorK - dt); return; }
    const k = s.doors.find(q => q.id === e.dorId);
    e.dorK = 0; e.dorId = 0; e.dorCd = T.every / 2;
    if (k && !k.open) { s.doors = s.doors.filter(q => q !== k); doorFade(s, k); }
    return;
  }
  if (e.dorId) { if (s.doors.some(q => q.id === e.dorId)) return; e.dorId = 0; e.dorCd = T.every; }
  if ((e.dorCd -= dt) > 0) return;
  const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
  let n = 0; forEnemiesNear(s, e.x, e.y, T.call, o => { if (doorFit(o)) n++; });
  if (busy || e.state || h.hp <= 0 || h.fly || s.over || d < T.near || d > T.far || n < T.min) { e.dorCd = T.retry; return; }
  let ax = e.x, ay = e.y, best = -1;   // by her, where the crowd is thickest
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = e.x + Math.cos(a) * T.beside, y = e.y + Math.sin(a) * T.beside; let m = 0;
    forEnemiesNear(s, x, y, 45, o => { if (doorFit(o)) m++; });
    if (m > best) { best = m; ax = x; ay = y; }
  }
  const id = s.nextId++, a = (h.moving ? Math.atan2(h.dirY, h.dirX) : Math.atan2(dy, dx)) + (id % 2 ? T.side : -T.side), wx = s.view.w / 2 - T.edge[0], wy = s.view.h / 2 - T.edge[1];
  const bx = h.x + Math.max(-wx, Math.min(wx, Math.cos(a) * T.ahead)), by = h.y + Math.max(-wy, Math.min(wy, Math.sin(a) * T.ahead));
  s.doors.push({ id, of: e.id, ax, ay, bx, by, t: 0, k: -1, open: false, cd: 0, n: 0 });
  e.dorId = id; e.dorK = T.knock;
}
// who goes in: a plain walker in the open with nothing else on its mind
const doorFit = o => huskFit(o) && !(o.huskTo > 0) && !(o.downT > 0);
function doorsSystem(s, dt) {
  const T = CONFIG.elite.traits.door, h = s.hero;
  for (const k of s.doors.slice()) {
    if (k.gone) continue;
    k.t += dt;
    if (k.t < T.knock) {
      const n = Math.min(2, Math.floor(k.t / T.knock * 3));
      if (n > k.k) { k.k = n; addFx(s, { type: 'doorknock', x: k.ax, y: k.ay, k: n, t: 0, life: 0.3 }); addFx(s, { type: 'doorknock', x: k.bx, y: k.by, k: n, t: 0, life: 0.3 }); s.events.push('doorknock' + n); }
      continue;
    }
    if (!k.open) { k.open = true; s.dorOpens++; s.events.push('dooropen'); }
    const u = k.t - T.knock, foot = h.y + CONFIG.bog.foot, R = h.r + T.touch;
    if (u >= T.young && !h.fly && h.hp > 0 && (Math.hypot(k.ax - h.x, k.ay - foot) < R || Math.hypot(k.bx - h.x, k.by - foot) < R)) { s.dorSlams++; doorSlam(s, k); continue; }   // his hand
    if (u >= T.open) { k.gone = true; doorFade(s, k); s.events.push('doorshut'); continue; }
    k.cd -= dt;
    let n = 0, o = null, bd = 1e9;
    for (const q of s.enemies) {
      if (q.dorTo !== k.id) continue;
      const d = Math.hypot(q.x - k.ax, q.y - k.ay) - q.r;
      if (!doorFit(q) || d > T.call * 1.5) { q.dorTo = 0; continue; }
      n++; if (d < bd) { bd = d; o = q; }
    }
    if (o && k.cd <= 0 && bd < T.into) { doorIn(s, o, k); k.cd = T.gap; n--; }
    if (k.n + n >= T.max) continue;
    let c = null, cd = T.call;   // one more is called, the nearest to it
    forEnemiesNear(s, k.ax, k.ay, T.call, q => { if (q.dorTo > 0 || !doorFit(q)) return; const d = Math.hypot(q.x - k.ax, q.y - k.ay); if (d < cd) { cd = d; c = q; } });
    if (c) c.dorTo = k.id;
  }
  if (!s.doors.some(k => k.gone)) return;
  for (const e of s.enemies) if (e.dorTo > 0 && s.doors.some(k => k.gone && k.id === e.dorTo)) e.dorTo = 0;
  s.doors = s.doors.filter(k => !k.gone);
}
function doorWalk(s, e, vx, vy, spd) {
  const k = s.doors.find(q => q.id === e.dorTo);
  if (!k) { e.dorTo = 0; return [vx, vy]; }
  const dx = k.ax - e.x, dy = k.ay - e.y, d = Math.hypot(dx, dy) || 1, v = spd * CONFIG.elite.traits.door.rush;
  e.cdx = dx / d; e.cdy = dy / d;
  return [dx / d * v, dy / d * v];
}
function doorIn(s, o, k) {   // over the threshold
  o.dorTo = 0; o.dorT = CONFIG.elite.traits.door.pass; o.dorAt = k.id; o.dorX = k.bx; o.dorY = k.by; o.under = true; o.kbx = o.kby = 0;
  k.n++; s.dorIn++;
  addFx(s, { type: 'doorgo', x: k.ax, y: k.ay, sprite: ENEMIES[o.type].sprite, k: 0, t: 0, life: 0.25 });
  s.events.push('doorin');
}
function doorPass(s, e, dt) {
  if ((e.dorT -= dt) > 0) return;
  const h = s.hero, T = CONFIG.elite.traits.door, dx = h.x - e.dorX, dy = h.y - e.dorY, d = Math.hypot(dx, dy) || 1;
  doorOut(s, e, e.dorX + (e.id % 3 - 1) * 4, e.dorY + 3);
  e.kbx = dx / d * T.push; e.kby = dy / d * T.push;
  addFx(s, { type: 'doorgo', x: e.dorX, y: e.dorY, sprite: ENEMIES[e.type].sprite, k: 1, t: 0, life: 0.25 });
  s.events.push('doorout');
}
function doorOut(s, e, x, y) { e.dorT = 0; e.dorAt = 0; e.under = false; e.x = x; e.y = y; }
function doorFade(s, k) { for (let i = 0; i < 2; i++) addFx(s, { type: 'doorfade', x: i ? k.bx : k.ax, y: i ? k.by : k.ay, k: i, n: k.open ? 1 : 0, t: 0, life: 0.4 }); }
function doorSlam(s, k) {   // both at once, with a bang
  const T = CONFIG.elite.traits.door, src = s.dmgSrc, k0 = s.kills, hit = [], own = s.enemies.find(q => q.id === k.of && !q.dead);
  k.gone = true; s.dmgSrc = null;
  for (const o of s.enemies) if (o.dorT > 0 && o.dorAt === k.id) doorOut(s, o, k.ax + (o.id % 3 - 1) * 5, k.ay + 4);   // whoever was between them
  for (let i = 0; i < 2; i++) {
    const x = i ? k.bx : k.ax, y = i ? k.by : k.ay;
    for (const o of s.enemies) if (toyHits(o) && !(o.huskHp > 0) && Math.hypot(o.x - x, o.y - y) < T.bang + o.r && !hit.some(q => q.o === o)) hit.push({ o, x, y });
    addFx(s, { type: 'doorbang', x, y, k: i, r: T.bang, seed: (k.id * 7 + i * 31) % 97, t: 0, life: 0.6 });
  }
  if (own && !own.under && Math.hypot(own.x - k.ax, own.y - k.ay) < T.bang + own.r) hit.push({ o: own, x: k.ax, y: k.ay });
  for (const { o, x, y } of hit) {
    if (o.dead) continue;
    const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1;
    if (o !== own) s.dorHits++;
    o.dazeT = Math.max(o.dazeT || 0, T.daze);
    damageEnemy(s, o, o === own ? o.maxHp * T.own : Math.max(T.dmg, o.maxHp * T.foe), dx / d, dy / d, o === own ? 0 : T.kb);
  }
  s.dmgSrc = src; s.dorKills += s.kills - k0;
  s.events.push('doorslam');
}
function doorFall(s, e) {   // the last thing she does: her open doors slam; chalk just fades
  const k = s.doors.find(q => q.of === e.id && !q.gone);
  if (!k) return;
  if (k.open) { s.dorFalls++; doorSlam(s, k); } else { k.gone = true; doorFade(s, k); }
}
// Элита с лаптой. She throws the ball up (e.lapK s left) and bats it; the ball (s.laps) then keeps its own time, and she stands till it
// is gone (e.lapId). Scared off, stunned or sunk before the blow she drops it; when it comes back to her so, she misses it
const lapBusy = e => e.fearT > 0 || !!e.lost || e.under || !!e.blink || e.dazeT > 0 || e.trapT > 0 || e.gildT > 0 || e.yawnT > 0 || e.napT > 0 || e.frogT > 0 || e.irisT > 0 || e.jigT > 0 || e.gazeT > 0 || e.quiltN > 0 || e.feastT > 0 || !!e.net || !!e.pile || !!e.bub;
function lapStep(s, e, T, dt) {
  const h = s.hero, busy = lapBusy(e);
  if (e.lapId) { if (s.laps.some(k => k.id === e.lapId)) return; e.lapId = 0; e.lapCd = T.every; }
  if (e.lapK > 0) {
    if (busy || h.hp <= 0 || s.over) { e.lapK = 0; e.lapCd = T.every / 2; return; }
    if ((e.lapK -= dt) > 0) return;
    e.lapK = 0;
    const k = { id: s.nextId++, of: e.id, st: 'out', t: 0, dur: 0, x0: 0, y0: 0, x1: 0, y1: 0, x: e.x, y: e.y, n: 0, to: 0, dmg: e.dmg, by: e.type, hit: [], gone: false };
    s.laps.push(k); e.lapId = k.id; lapBat(s, e, k);
    return;
  }
  if ((e.lapCd -= dt) > 0) return;
  const d = Math.hypot(h.x - e.x, h.y - e.y);
  if (busy || e.state || h.hp <= 0 || h.fly || s.over || d < T.near || d > T.far || !inSight(s, e)) { e.lapCd = T.retry; return; }
  e.lapK = T.toss; s.events.push('laptoss');
}
function lapBat(s, e, k) {   // crack: off it goes, and the ring lights up ahead of the hero
  const T = CONFIG.elite.traits.lapta, h = s.hero, q = Math.pow(T.faster, k.n), wx = s.view.w / 2 - T.edge[0], wy = s.view.h / 2 - T.edge[1];
  const a = (h.moving ? Math.atan2(h.dirY, h.dirX) : Math.atan2(h.y - e.y, h.x - e.x)) + ((k.id + k.n) % 2 ? T.side : -T.side);
  k.st = 'out'; k.t = 0; k.dur = T.fly * q; k.x0 = e.x; k.y0 = e.y; k.hit = []; k.to = 0;
  k.x1 = h.x + Math.max(-wx, Math.min(wx, Math.cos(a) * T.lead * q)); k.y1 = h.y + Math.max(-wy, Math.min(wy, Math.sin(a) * T.lead * q));
  const ex = k.x1 - e.x, ey = k.y1 - e.y, ed = Math.hypot(ex, ey);
  if (ed > T.span) { k.x1 = e.x + ex / ed * T.span; k.y1 = e.y + ey / ed * T.span; }   // no further from her than that, or they lose sight of each other
  e.lapAt = s.t; s.lapServes++;
  addFx(s, { type: 'lapbat', x: e.x, y: e.y, r: e.r, flip: h.x < e.x, t: 0, life: 0.3 });
  s.events.push('lapbat' + Math.min(1, k.n));
}
function lapsSystem(s, dt) {
  const T = CONFIG.elite.traits.lapta, h = s.hero;
  for (const k of s.laps.slice()) {
    const own = s.enemies.find(q => q.id === k.of && !q.dead);
    k.t += dt;
    if (k.st === 'back' && own) { k.x1 = own.x; k.y1 = own.y; }
    if (k.st === 'pin') { const o = s.enemies.find(q => q.id === k.to && !q.dead); if (o) { k.x1 = o.x; k.y1 = o.y; } }
    const q = Math.min(1, k.t / k.dur);
    k.x = k.x0 + (k.x1 - k.x0) * q; k.y = k.y0 + (k.y1 - k.y0) * q;
    if (k.st === 'back') for (const o of lapNear(s, k, T.cut)) if (o !== own) lapHit(s, k, o, T.foe);
    if (q < 1) continue;
    if (k.st === 'out') {
      if (!h.fly && h.hp > 0 && Math.hypot(k.x1 - h.x, (k.y1 - h.y) / T.flat) < T.catch + h.r) { lapReturn(s, k, own); continue; }
      const dx = h.x - k.x1, dy = h.y - k.y1, d = Math.hypot(dx, dy) || 1, far = Math.min(d, T.hopFar);   // he let it fall: it hops on at him
      s.lapLate++; k.st = 'hop'; k.t = 0; k.dur = T.hop; k.x0 = k.x1; k.y0 = k.y1; k.x1 += dx / d * far; k.y1 += dy / d * far;
      addFx(s, { type: 'lapland', x: k.x0, y: k.y0, k: 0, t: 0, life: 0.4 }); s.events.push('lapland');
    } else if (k.st === 'hop') {
      if (Math.hypot(k.x1 - h.x, k.y1 - h.y) < T.hopR + h.r && !h.fly && h.iframes <= 0 && h.hp > 0 && hurtHero(s, k.dmg * T.hurt, k.by, k.x0, k.y0)) s.lapWounds++;
      lapEnd(s, k);
    } else if (k.st === 'back') {
      if (own && k.n < T.need && !lapBusy(own)) { lapBat(s, own, k); continue; }
      if (own) {   // a miss: right on the nose
        s.lapOuts++; own.lapId = 0; own.lapCd = T.every; own.dazeT = Math.max(own.dazeT || 0, T.daze);
        addFx(s, { type: 'lapout', x: own.x, y: own.y, r: own.r, t: 0, life: 0.8 }); s.events.push('lapout');
        lapBlow(s, own, own.maxHp * T.own, k.x1 - k.x0, k.y1 - k.y0, 0);
      }
      lapPin(s, k);
    } else {   // 'pin'
      const o = s.enemies.find(q => q.id === k.to && !q.dead);
      if (o) lapHit(s, k, o, T.foe);
      lapPin(s, k);
    }
  }
  if (s.laps.some(k => k.gone)) s.laps = s.laps.filter(k => !k.gone);
}
function lapNear(s, k, R) { const L = []; forEnemiesNear(s, k.x, k.y, R + 14, o => { if (toyHits(o) && !(o.huskHp > 0) && !k.hit.includes(o.id) && Math.hypot(o.x - k.x, o.y - k.y) < R + o.r) L.push(o); }); return L.sort((p, q) => p.id - q.id); }
function lapBlow(s, o, dmg, dx, dy, kb) { const src = s.dmgSrc, k0 = s.kills, d = Math.hypot(dx, dy) || 1; s.dmgSrc = null; damageEnemy(s, o, dmg, dx / d, dy / d, kb); s.dmgSrc = src; s.lapKills += s.kills - k0; }
function lapHit(s, k, o, share) {
  const T = CONFIG.elite.traits.lapta;
  k.hit.push(o.id); s.lapHits++;
  addFx(s, { type: 'laphit', x: o.x, y: o.y, k: k.hit.length, t: 0, life: 0.35 });
  s.events.push('laphit' + Math.min(3, Math.floor((k.hit.length - 1) / 2)));
  lapBlow(s, o, Math.max(T.dmg, o.maxHp * share), k.x1 - k.x0, k.y1 - k.y0, T.kb);
}
function lapReturn(s, k, own) {   // the hero bats it back; if she is gone it flies straight into her crowd
  const T = CONFIG.elite.traits.lapta, h = s.hero;
  k.n++; k.hit = []; s.lapBacks++;
  addFx(s, { type: 'lapswing', x: h.x, y: h.y, k: k.n, flip: (own ? own.x : k.x0) < h.x, t: 0, life: 0.45 });
  s.events.push('lapback' + Math.min(1, k.n - 1));
  k.x = k.x1; k.y = k.y1;
  if (!own) { lapPin(s, k); return; }
  k.st = 'back'; k.t = 0; k.x0 = k.x; k.y0 = k.y; k.x1 = own.x; k.y1 = own.y; k.dur = Math.max(0.22, Math.hypot(k.x1 - k.x0, k.y1 - k.y0) / T.back);
}
function lapPin(s, k) {   // on to the nearest it has not struck yet
  const T = CONFIG.elite.traits.lapta;
  if (k.st !== 'pin') { k.hit = []; k.st = 'pin'; }
  let o = null, bd = T.pinFar;
  if (k.hit.length < T.pin) forEnemiesNear(s, k.x, k.y, T.pinFar + 14, q => { if (!toyHits(q) || q.huskHp > 0 || k.hit.includes(q.id)) return; const d = Math.hypot(q.x - k.x, q.y - k.y); if (d < bd) { bd = d; o = q; } });
  if (!o) { lapEnd(s, k); return; }
  k.to = o.id; k.t = 0; k.x0 = k.x; k.y0 = k.y; k.x1 = o.x; k.y1 = o.y; k.dur = Math.max(0.05, bd / T.pinV);
}
function lapEnd(s, k) { k.gone = true; addFx(s, { type: 'lapend', x: k.x, y: k.y, k: 0, t: 0, life: 0.7 }); }
// Элита-пиявка: while the hero stands in its ring (and it is in the open: not under the ground, not sunk in a shadow, not
// scared off, not dead) it drinks the crystals he has gathered toward his next level, `rate` × the level's need a second,
// never more than he has; e.sipIn says it drank this step (its stream, the green-blue fill of the bar), e.sipXp what it holds
function leechStep(s, e, T, dt) {
  const h = s.hero, dx = h.x - e.x, dy = (h.y - e.y) / T.flat;
  const v = e.under || e.blink || e.fearT > 0 || h.hp <= 0 || s.over || dx * dx + dy * dy >= T.r * T.r ? 0 : Math.min(s.xp, T.rate * s.xpNext * dt);
  if (!(v > 0)) { e.sipIn = false; return; }
  if (!e.sipIn) { e.sipBeat = 0; s.events.push('leechon'); }
  e.sipIn = true; s.xp -= v; e.sipXp += v; s.leechXp += v; s.leechT += dt; s.leechAt = s.t;
  if ((e.sipBeat -= dt) <= 0) { e.sipBeat = T.beat; s.events.push('leechsip'); }
}
// …and falling it spills all it drank, and `back` × as much, in crystals in a ring round where it fell
function leechSpill(s, e) {
  const T = CONFIG.elite.traits.leech, tot = e.sipXp * T.back, n = Math.min(12, 4 + Math.floor(e.sipXp / s.xpNext * 8)), v = tot / n;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3, r = e.r + 5 + (i % 2) * 6; dropGem(s, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.8, v); }
  s.leechSpills++; s.leechBack += tot;
  addFx(s, { type: 'leechspill', x: e.x, y: e.y, r: e.r, n, t: 0, life: 0.7 });
  s.events.push('leechspill');
}

// Репейная элита: with the hero near and in sight it bristles (e.burrT), then flings a fan of burrs at where he stands.
// Scared, sunk, held fast or thrown, it lets the throw go and tries again a moment later
function burrStep(s, e, T, dt) {
  const h = s.hero;
  if (e.burrT > 0) {
    if (e.fearT > 0 || e.under || e.blink || e.trapT > 0 || e.state) { e.burrT = 0; e.burrCd = T.retry; return; }
    if ((e.burrT -= dt) > 0) return;
    e.burrT = 0; e.burrCd = T.every;
    burrThrow(s, e, T);
    return;
  }
  if ((e.burrCd -= dt) > 0 || e.fearT > 0 || e.lost || e.under || e.blink || e.trapT > 0 || e.state || h.hp <= 0 || s.over) return;
  const dx = h.x - e.x, dy = h.y - e.y, seen = Math.abs(dx) < s.view.w / 2 - 4 && Math.abs(dy) < s.view.h / 2 - 4;
  if (!seen || dx * dx + dy * dy > T.near * T.near || h.fly) { e.burrCd = T.retry; return; }
  e.burrT = T.windup; s.events.push('burrup');
}
function burrThrow(s, e, T) {
  const h = s.hero, a0 = Math.atan2(h.y - e.y, h.x - e.x), fly = T.range / T.speed;
  for (let i = 0; i < T.n; i++) {
    const a = a0 + (i - (T.n - 1) / 2) * T.fan, c = Math.cos(a), sn = Math.sin(a);
    s.hazards.push({ kind: 'burr', by: e.type, src: e.id, x: e.x + c * e.r, y: e.y + sn * e.r, vx: c * T.speed, vy: sn * T.speed, r: T.r, dmg: 0, t: 0, fly, life: fly + T.lie, lay: false, seed: (s.burrThrown + i) * 0.37 % 1, dead: false });
  }
  s.burrThrown += T.n;
  addFx(s, { type: 'burrthrow', x: e.x, y: e.y, a: a0, t: 0, life: 0.4 });
  s.events.push('burrthrow');
}
// a burr in flight, or lying where it fell: it sticks to the hero who meets it (not mid-dash, not up in the air)
function burrHaz(s, z) {
  const h = s.hero, T = CONFIG.elite.traits.burr;
  if (!z.lay && z.t >= z.fly) { z.lay = true; z.vx = z.vy = 0; }
  if (z.t >= z.life) { z.dead = true; return; }
  if (h.dashT > 0 || h.fly || h.hp <= 0 || s.over) return;
  const dx = z.x - h.x, dy = z.y - h.y, rr = h.r + (z.lay ? T.catch : z.r);
  if (dx * dx + dy * dy >= rr * rr) return;
  z.dead = true;
  if (s.burrs.length >= T.max) s.burrs.shift();   // a new one pushes the oldest off
  s.burrs.push({ t: T.stick, spot: s.burrSpot++ % 8, src: z.src });
  s.burrStuck++; s.burrPeak = Math.max(s.burrPeak, s.burrs.length);
  addFx(s, { type: 'burrstick', x: h.x, y: h.y, t: 0, life: 0.35 });
  s.events.push('burrstick');
}
// the burrs on the hero fall off one by one as their time runs out
function burrDrop(s, dt) {
  for (const b of s.burrs) b.t -= dt;
  while (s.burrs.length && s.burrs[0].t <= 0) {
    const b = s.burrs.shift();
    addFx(s, { type: 'burroff', x: s.hero.x, y: s.hero.y, spot: b.spot, flip: s.hero.facing < 0, t: 0, life: 0.5 });
  }
}
// the elite fell: its burrs on the hero wither and drop all at once, and those in flight or on the ground with them
function burrShed(s, e) {
  const n = s.burrs.length;
  s.burrs = s.burrs.filter(b => b.src !== e.id);
  for (const z of s.hazards) if (z.kind === 'burr' && z.src === e.id && !z.dead) { z.dead = true; addFx(s, { type: 'burrwilt', x: z.x, y: z.y, t: 0, life: 0.5 }); }
  if (s.burrs.length === n) return;
  s.burrShed += n - s.burrs.length;
  addFx(s, { type: 'burrshed', x: s.hero.x, y: s.hero.y, n: n - s.burrs.length, flip: s.hero.facing < 0, t: 0, life: 0.6 });
  s.events.push('burrshed');
}

// Теневая элита: sink (out of reach, going down) → hide (moved to the spot before the hero, a mark on the ground there)
// → rise (back in reach, coming up; no steps, no bites till it is up). enemySystem skips its walking while e.blink is set
function shadeStep(s, e, T, dt) {
  const h = s.hero, B = e.blink;
  if (B) {
    B.t += dt;
    if (B.phase === 'sink' && B.t >= T.sink) {
      addFx(s, { type: 'shadepool', x: e.x, y: e.y, sprite: ENEMIES[e.type].sprite, t: 0, life: 0.5 });   // the pool it left by closes behind it
      B.phase = 'hide'; B.t = 0; e.x = B.tx; e.y = B.ty;
    } else if (B.phase === 'hide' && B.t >= T.warn) {
      B.phase = 'rise'; B.t = 0; e.under = false; s.events.push('shadeup');
    } else if (B.phase === 'rise' && B.t >= T.rise) {
      addFx(s, { type: 'shadepool', x: e.x, y: e.y, sprite: ENEMIES[e.type].sprite, t: 0, life: 0.5 });
      e.blink = null; e.shadeCd = T.every;
    }
    return;
  }
  if ((e.shadeCd -= dt) > 0 || e.state || e.riseT > 0) return;
  const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy);
  if (d < T.near || d > T.far) { e.shadeCd = 0.5; return; }
  const ux = h.moving ? h.dirX : -dx / d, uy = h.moving ? h.dirY : -dy / d;   // ahead of a walking hero; a still one, on its side of him
  e.blink = { phase: 'sink', t: 0, tx: h.x + ux * T.ahead, ty: h.y + uy * T.ahead * 0.8 };
  e.under = true; e.kbx = e.kby = 0;
  s.shadeBlinks = (s.shadeBlinks || 0) + 1;
  s.events.push('shadedown');
}

function spawnEnemy(s, type, x, y) {
  const d = ENEMIES[type], h = s.hero;
  if (x === undefined) {
    const a = s.rng() * Math.PI * 2;
    const R = Math.hypot(s.view.w, s.view.h) / 2 + 10 + s.rng() * 20;
    x = h.x + Math.cos(a) * R; y = h.y + Math.sin(a) * R;
  }
  const hpMul = enemyHpMul(s), dmgMul = enemyDmgMul(s);
  const e = {
    id: s.nextId++, type, x, y, r: d.r,
    hp: d.hp * hpMul, maxHp: d.hp * hpMul,
    speed: d.speed * (0.9 + s.rng() * 0.2) * chMod(s, 'enemySpeed', 1, (a, v) => a * v),
    dmg: d.dmg * dmgMul,
    xp: d.xp, boss: !!d.boss, kbx: 0, kby: 0, flash: 0, orbitCd: 0, dead: false,
    phase: s.rng() * 10,
    state: null, stateT: 0, cdx: 1, cdy: 0,          // ranged / charge behaviour
    actCd: 1 + s.rng() * 2,
  };
  const shot = d.ranged || d.lord || d.quills || d.lob || d.sap || d.siege || d.lens || d.jet || (d.skate && d.skate.spray) || d.toss || (d.mime && d.mime.shard);
  if (shot) e.shotDmg = shot.dmg * dmgMul;
  if (d.burrow) { e.state = 'under'; e.under = true; e.stateT = d.burrow.under[0]; }   // a worm arrives under the ash
  if (d.banner) s.events.push('bannerup');   // a drum: the banner is up
  if (d.dive) { e.state = 'sky'; e.under = true; e.diveCd = d.dive.first; }   // a vulture arrives high up
  if (d.shield) e.shield = d.shield.hits;   // Ледяной щитоносец: shots left before the slab bursts
  if (d.egg) e.hatchT = d.egg.hatch;   // Жаркое яйцо: seconds until it hatches
  if (d.rank) s.castleSeen++;
  if (d.mime) s.mimeSeen++;
  if (d.stove) { s.stoveSeen++; e.face = Math.atan2(s.hero.y - y, s.hero.x - x); e.fed = 0; e.fedN = 0; e.fedXp = 0; e.stoveCd = d.stove.first; e.stoveI = 0; }   // Печь-погорелица: which way her door looks, mouthfuls in her life and in this breath, the crystals she owes
  if (d.elk) e.calm = true;   // Сохатый: minding nobody until something strikes it
  s.enemies.push(e);
  return e;
}

// ---------- mire (Туманная топь) ----------

// Pools of mire are fixed for the run: at most one per cell of CONFIG.bog.cell, kept inside its cell,
// none near the starting point. The hero wades through them slowly; the locals do not care.
function bogHash(a, b, c) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function bogPool(s, cx, cy) {
  const B = CONFIG.bog, k = s.bogSeed | 0;
  if (bogHash(cx, cy, k) >= B.chance) return null;
  const r = B.r[0] + bogHash(cy, cx, k + 1) * (B.r[1] - B.r[0]);
  const x = cx * B.cell + r + bogHash(cx + 7, cy, k) * (B.cell - 2 * r);
  const y = cy * B.cell + r + bogHash(cx, cy + 7, k) * (B.cell - 2 * r);
  if (Math.hypot(x, y) < B.safe + r) return null;
  return { x, y, r, seed: bogHash(cx, cy, k + 2) };
}
function bogAt(s, x, y) {
  if (!MAPS[s.mapId].bog) return null;
  const B = CONFIG.bog, cx = Math.floor(x / B.cell), cy = Math.floor(y / B.cell), m = 1 + CONFIG.tide.grow * (s.tide || 0);
  const n = m > 1 ? 1 : 0;   // a swollen pool can spill over into the next cell
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const p = bogPool(s, cx + i, cy + j);
    if (!p) continue;
    const dx = (x - p.x) / (p.r * m), dy = (y - p.y) / (p.r * m * B.flat);
    if (dx * dx + dy * dy < 1) return p;
  }
  return null;
}

// Сугробы (Снежный перевал): banks of deep snow, laid out like the pools of mire (by the run's seed, at most one per
// cell, none near the start). Everyone wades over them; a foe's shot that flies into one is buried in the snow
function snowBank(s, cx, cy) {
  const B = CONFIG.snowbank, k = (s.bogSeed | 0) + 21;
  if (bogHash(cx, cy, k) >= B.chance) return null;
  const rx = B.rx[0] + bogHash(cy, cx, k + 1) * (B.rx[1] - B.rx[0]), ry = rx * B.flat;
  const x = cx * B.cell + rx + bogHash(cx + 7, cy, k) * (B.cell - 2 * rx);
  const y = cy * B.cell + ry + bogHash(cx, cy + 7, k) * (B.cell - 2 * ry);
  if (Math.hypot(x, y) < B.safe + rx) return null;
  return { x, y, rx, ry, seed: bogHash(cx, cy, k + 2) };
}
function bankAt(s, x, y) {
  if (!MAPS[s.mapId].banks) return null;
  const B = CONFIG.snowbank, b = snowBank(s, Math.floor(x / B.cell), Math.floor(y / B.cell));
  if (!b) return null;
  const dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
  return dx * dx + dy * dy < 1 ? b : null;
}
// Тонкий лёд: a sheet in a cell of the banks' grid that holds no bank; the ones cracking or broken are in s.ice
function iceSheet(s, cx, cy) {
  const B = CONFIG.thinice, cell = CONFIG.snowbank.cell, k = (s.bogSeed | 0) + 33;
  if (MAPS[s.mapId].banks && snowBank(s, cx, cy)) return null;   // a cell holds a bank or a sheet, never both
  if (bogHash(cx, cy, k) >= B.chance) return null;
  const rx = B.rx[0] + bogHash(cy, cx, k + 1) * (B.rx[1] - B.rx[0]), ry = rx * B.flat;
  const x = cx * cell + rx + bogHash(cx + 7, cy, k) * (cell - 2 * rx);
  const y = cy * cell + ry + bogHash(cx, cy + 7, k) * (cell - 2 * ry);
  if (Math.hypot(x, y) < B.safe + rx) return null;
  return { cx, cy, x, y, rx, ry, seed: bogHash(cx, cy, k + 2) };
}
function iceAt(s, x, y) {
  if (!MAPS[s.mapId].thinice) return null;
  const cell = CONFIG.snowbank.cell, b = iceSheet(s, Math.floor(x / cell), Math.floor(y / cell));
  if (!b) return null;
  const dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry;
  return dx * dx + dy * dy < 1 ? b : null;
}
function iceHole(s, b) { return s.ice.find(o => o.cx === b.cx && o.cy === b.cy) || null; }
function iceOpenAt(s, x, y) {   // open water under this point
  if (!s.ice.length) return false;
  const b = iceAt(s, x, y), o = b && iceHole(s, b);
  return !!o && o.open;
}
// A heavy walker on a sheet cracks it; it breaks `crack` s later. Every walker in an open hole falls in, once a hole:
// held while it swims, and the cold takes a share of its health. A hole freezes over after `open` s
function iceSystem(s, dt) {
  const C = CONFIG.thinice, h = s.hero, seen = (x, y) => Math.abs(x - h.x) < s.view.w / 2 + 10 && Math.abs(y - h.y) < s.view.h / 2 + 10;
  for (const o of s.ice) {
    o.t += dt;
    if (!o.open && o.t >= C.crack) {   // it gives way
      o.open = true; o.t = 0; s.iceBreaks++;
      addFx(s, { type: 'icebreak', x: o.x, y: o.y, rx: o.rx, ry: o.ry, t: 0, life: 0.7 });
      if (seen(o.x, o.y)) s.events.push('icebreak');
    }
  }
  if (s.ice.some(o => o.open && o.t >= C.open)) s.ice = s.ice.filter(o => !(o.open && o.t >= C.open));   // frozen over again
  for (const e of s.enemies) {
    if (e.dead || e.boss || e.prop || e.sleep || e.illusion || e.under || e.riseT > 0 || e.hurl || e.lasso || e.bub || e.net || e.pile || e.swimT > 0) continue;
    const d = ENEMIES[e.type];
    if (d.float || d.wobble || d.ghost || d.dive) continue;
    const b = iceAt(s, e.x, e.y + e.r * 0.6);
    if (!b) continue;
    const o = iceHole(s, b);
    if (!o) {   // a heavy one cracks it
      if (d.hp >= C.heavy) { s.ice.push({ cx: b.cx, cy: b.cy, x: b.x, y: b.y, rx: b.rx, ry: b.ry, seed: b.seed, open: false, t: 0, n: ++s.iceN }); if (seen(b.x, b.y)) s.events.push('icecrack'); }
      continue;
    }
    if (!o.open || e.iceN === o.n) continue;
    e.iceN = o.n; e.swimT = C.swim; s.iceDunks++;   // into the water
    const src = s.dmgSrc, k0 = s.kills;
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    damageEnemy(s, e, e.maxHp * C.dmg * (e.elite ? 0.5 : 1), 0, 0, 0);
    s.dmgSrc = src; s.iceKills += s.kills - k0;
    addFx(s, { type: 'icedunk', x: e.x, y: e.y + e.r * 0.6, r: e.r, t: 0, life: 0.6 });
    if (seen(e.x, e.y) && !(s.t - s.iceSndT < C.gap)) { s.iceSndT = s.t; s.events.push('icedunk'); }
  }
}
// a foe's shot flew into a bank: it is buried in the snow with a puff
// Жабий язык (ENEMIES.*.tongue): the nearest toad sitting between leaps, ready, with the shot within reach of its mouth
// (a little ahead of it on the shot's side) snaps it up
let TONGUE_R = -1;
function toadSnap(s, z) {
  if (TONGUE_R < 0) { TONGUE_R = 0; for (const d of Object.values(ENEMIES)) if (d.tongue) TONGUE_R = Math.max(TONGUE_R, d.tongue.reach); }
  let best = null, bd = 1e9;
  forEnemiesNear(s, z.x, z.y, TONGUE_R + 4, e => {
    if (e.prop || e.dead) return;
    const T = ENEMIES[e.type].tongue;
    if (!T || e.state || e.tongueCd > 0 || e.riseT > 0 || e.fearT > 0 || e.lost || e.thrall || e.under || e.sleep || e.hurl || e.lasso || e.bub || e.net || e.pile || e.swimT > 0) return;
    const q = Math.hypot(z.x - (e.x + (z.x > e.x ? 3 : -3)), z.y - (e.y - 2));
    if (q < T.reach && q < bd) { bd = q; best = e; }
  });
  if (!best) return false;
  const T = ENEMIES[best.type].tongue, h = s.hero, mx = best.x + (z.x > best.x ? 3 : -3), my = best.y - 2;
  z.dead = true; s.toadSnaps++;
  best.tongueCd = T.cd; best.bellyT = T.glow; best.actCd = Math.max(best.actCd, T.sit); best.cdx = z.x > best.x ? 1 : -1; best.cdy = 0;
  addFx(s, { type: 'toadtongue', x: mx, y: my, tx: z.x, ty: z.y, t: 0, life: 0.2 });
  if (Math.abs(best.x - h.x) < s.view.w / 2 + 10 && Math.abs(best.y - h.y) < s.view.h / 2 + 10 && s.t - s.toadSndT >= T.gap) { s.toadSndT = s.t; s.events.push('toadsnap'); }
  return true;
}
function buryShot(s, z, man) {   // `man`: in the snowman or his ball (Снеговик), not in a bank
  const C = CONFIG.snowbank, h = s.hero, fy = z.y + CONFIG.bog.foot;
  z.dead = true; if (man) s.smanShots++; else s.bankShots++;
  addFx(s, { type: 'bankpuff', x: z.x, y: fy, t: 0, life: 0.6 });
  if (Math.abs(z.x - h.x) < s.view.w / 2 + 10 && Math.abs(z.y - h.y) < s.view.h / 2 + 10 && !(s.t - s.bankSndT < C.gap)) { s.bankSndT = s.t; s.events.push(man ? 'smanbury' : 'bankshot'); }
}

// ---------- spatial grid ----------

function gkey(cx, cy) { return (cx + 32768) * 65536 + (cy + 32768); }

function buildGrid(s) {
  const g = s.grid;
  g.clear();
  for (const e of s.enemies) {
    if (e.under) continue;   // a worm under the ash: nothing can reach it
    const k = gkey(Math.floor(e.x / GRID_CELL), Math.floor(e.y / GRID_CELL));
    let a = g.get(k);
    if (!a) { a = []; g.set(k, a); }
    a.push(e);
  }
  // lanterns share the grid, so every weapon that hits enemies can break them too (and chip a charm stone)
  for (const p of s.charms.length || s.gyres.length || s.vein || s.rick || s.dw ? s.props.concat(s.charms, s.gyres, s.vein ? [s.vein] : [], s.rick ? [s.rick] : [], s.dw ? [s.dw] : []) : s.props) {
    if (p.dead || p.hid) continue;
    const k = gkey(Math.floor(p.x / GRID_CELL), Math.floor(p.y / GRID_CELL));
    let a = g.get(k);
    if (!a) { a = []; g.set(k, a); }
    a.push(p);
  }
}

function forEnemiesNear(s, x, y, r, cb) {
  const c0x = Math.floor((x - r - 12) / GRID_CELL), c1x = Math.floor((x + r + 12) / GRID_CELL);
  const c0y = Math.floor((y - r - 12) / GRID_CELL), c1y = Math.floor((y + r + 12) / GRID_CELL);
  for (let cx = c0x; cx <= c1x; cx++) for (let cy = c0y; cy <= c1y; cy++) {
    const a = s.grid.get(gkey(cx, cy));
    if (!a) continue;
    for (const e of a) {
      if (e.dead || e.under) continue;   // a worm that went under since the grid was built
      const rr = r + e.r;
      const dx = e.x - x, dy = e.y - y;
      if (dx * dx + dy * dy <= rr * rr) { if (cb(e) === false) return; }
    }
  }
}

// ---------- enemies ----------

// Павший знаменосец: every foe within his banner's reach (not a guardian, a false lantern or another bannerman) is
// rallied for a moment, and marches `speed` times as fast while it lasts (enemySystem); s.rallied counts the moments
function rally(s, b) {
  const B = ENEMIES[b.type].banner;
  forEnemiesNear(s, b.x, b.y, B.r, o => {
    if (o === b || o.boss || o.prop || o.sleep || ENEMIES[o.type].banner) return;
    const ex = (o.x - b.x) / B.r, ey = (o.y - b.y) / (B.r * B.flat);
    if (ex * ex + ey * ey > 1) return;   // the ellipse the render draws on the ground
    if (!(o.rallyT > 0)) s.rallied++;
    o.rallyT = 0.25; o.rally = B.speed;
  });
}
// Страшная личина: a plain foe that has come right up to the hero may take fright (one try every `every` s while it is that
// near; rng only when the item is held): it runs from him for `t` s (enemySystem) and cannot be scared again for `rest` s
const dreadable = (e, d) => !e.dead && !e.boss && !e.elite && !e.prop && !e.sleep && !e.illusion && !e.under && !e.blink && !(e.riseT > 0)
  && !e.state && e.chain == null && !d.thief && !d.song && !d.egg && !d.chain && !d.final && !d.watch;
function dreadSystem(s) {
  const D = CONFIG.hero.dread, h = s.hero, p = s.stats.dread;
  for (const e of s.enemies) {
    if (e.fearT > 0 || (e.dreadAt || 0) > s.t) continue;
    const d = ENEMIES[e.type];
    if (!dreadable(e, d) || Math.hypot(h.x - e.x, h.y - e.y) >= e.r + h.r + D.reach) continue;
    if (s.rng() < p) {
      e.fearT = D.t; e.dreadAt = s.t + D.t + D.rest; s.frights++;
      addFx(s, { type: 'fright', x: e.x, y: e.y, r: e.r, foe: e.id, t: 0, life: 0.5 });
      if (!(s.t - s.frightCue < 0.25)) { s.frightCue = s.t; s.events.push('fright'); }
    } else e.dreadAt = s.t + D.every;
  }
}

// Волчий капкан: a trap is set behind the running hero now and then; a walker stepping on an armed one springs it, is
// wounded (not through a weapon: stays out of the damage report) and held fast (enemySystem: no steps while e.trapT
// lasts; a guardian only wounded). A sprung trap stays shut on its foe and opens once the foe is free, fallen or knocked out
const trapWalker = (e, d) => !e.dead && !e.prop && !e.sleep && !e.under && !e.illusion && !e.blink && !e.bub && !e.net && !e.pile && !(e.riseT > 0) && !d.float && !d.wobble && !d.ghost && !d.dive && !d.egg;
function trapSystem(s, dt) {
  const C = CONFIG.hero.trap, S = CONFIG.snares, h = s.hero, lv = s.stats.trap, fy = h.y + CONFIG.bog.foot;
  if (lv > 0 && h.moving && !h.fly && s.t >= s.trapAt) {
    const x = h.x - h.dirX * C.back, y = fy - h.dirY * C.back;
    if (s.traps.some(k => k.armed && !k.wild && Math.hypot(k.x - x, k.y - y) < C.gap)) s.trapAt = s.t + 0.25;   // one lies here already: a little further on
    else {
      s.trapAt = s.t + C.every + C.everyPer * (lv - 1);
      s.traps.push({ x, y, t: 0, armed: true, foe: null, shut: 0, open: 0, bites: 0, dmg: C.dmg + C.dmgPer * (lv - 1), hold: C.hold + C.holdPer * (lv - 1), seed: s.rng() });
      s.trapsSet++; s.events.push('trapset');
      const armed = s.traps.filter(k => k.armed && !k.wild);
      if (armed.length > C.max) armed[0].dead = true;   // the oldest is gone
    }
  }
  const wild = snaresOn(s), R0 = Math.hypot(s.view.w, s.view.h) / 2 + S.edge, R1 = R0 + S.ring;
  if (wild) {   // «Забытые капканы»: one more old trap out of sight while too few lie round about
    let n = 0;
    for (const k of s.traps) if (k.wild && k.armed && !k.dead) n++;
    if (n < S.n) {
      const a = s.rng() * Math.PI * 2, r = Math.sqrt(R0 * R0 + s.rng() * (R1 * R1 - R0 * R0)), x = h.x + Math.cos(a) * r, y = fy + Math.sin(a) * r;
      if (!s.traps.some(k => !k.dead && Math.hypot(k.x - x, k.y - y) < S.gap)) {
        s.traps.push({ x, y, t: 0, armed: true, wild: true, foe: null, shut: 0, open: 0, bites: 0, dmg: S.foeDmg, hold: S.foeHold, seed: s.rng() });
        s.snaresLaid++;
      }
    }
  }
  let gone = false;
  for (const k of s.traps) {
    if (k.dead) { gone = true; continue; }
    k.t += dt;
    if (k.wild) {
      const dx = k.x - h.x, dy = k.y - fy;
      if (dx * dx + dy * dy > (R1 + S.drop) * (R1 + S.drop)) { k.dead = true; gone = true; continue; }   // left far behind
      if (!s.snareSeen && Math.abs(dx) < s.view.w / 2 - 8 && Math.abs(k.y - h.y) < s.view.h / 2 - 8) { s.snareSeen = true; s.events.push('snaresee'); }
      if (k.armed && !h.fly && !(h.dashT > 0) && Math.hypot(dx, dy) < S.r + h.r * 0.5) {   // the hero has stepped on it: held fast, hurt
        k.armed = false; k.shut = s.t; k.hero = true; k.x = h.x; k.y = fy; s.snaresHero++;   // the jaws shut on his leg
        h.snareT = Math.max(h.snareT || 0, S.hold); h.pullT = 0;
        if (h.iframes <= 0) hurtHero(s, S.dmg, 'snares', k.x, k.y);
        addFx(s, { type: 'trapsnap', x: k.x, y: k.y, t: 0, life: 0.35, seed: k.seed });
        s.events.push('snarehero');
        continue;
      }
    }
    if (k.armed) {
      if (!k.wild && k.t >= C.life) { k.dead = true; gone = true; s.trapsRusted++; continue; }
      let hit = null, best = 1e9;
      forEnemiesNear(s, k.x, k.y, C.r + 12, e => {
        if (!trapWalker(e, ENEMIES[e.type])) return;
        const d = Math.hypot(e.x - k.x, e.y + e.r * 0.6 - k.y);
        if (d < (k.wild ? S.r : C.r) + e.r * 0.6 && d < best) { best = d; hit = e; }
      });
      if (!hit) continue;
      k.armed = false; k.shut = s.t; k.foe = hit.id; k.x = hit.x; k.y = hit.y + hit.r * 0.6;   // the jaws shut on its feet (a big one slipped out at once before)
      if (k.wild) s.snaresFoes++; else s.trapsSprung++;
      const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
      damageEnemy(s, hit, k.dmg, 0, 0, 0);
      s.dmgSrc = src;
      if (k.wild) s.snareKills += s.kills - k0; else s.trapKills += s.kills - k0;
      if (!hit.boss && !hit.dead && k.hold > 0) { hit.trapT = Math.max(hit.trapT || 0, k.hold); k.held = true; if (!k.wild) s.trapsHeld++; }   // then held fast
      addFx(s, { type: 'trapsnap', x: k.x, y: k.y, t: 0, life: 0.35, seed: k.seed });
      s.events.push('trapsnap');
    } else if (!k.open) {   // shut on its catch: opens once it is free, fallen or out of its jaws (the hero: once he is loose)
      if (k.hero) { if (!(h.snareT > 0)) k.open = s.t; continue; }
      const e = s.enemies.find(o => o.id === k.foe);
      if (!e || e.dead || !(e.trapT > 0) || Math.hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) > C.slip) { k.open = s.t; if (e && !e.dead) e.trapT = 0; }
    } else if (k.wild) { if (s.t - k.open >= S.open) { k.dead = true; gone = true; } }   // an old one is spent: it lies shut a moment and is gone
    else if (s.t - k.open >= C.open) {   // open again: set once more while it has bites left, else gone
      if (++k.bites < C.bites) { k.armed = true; k.foe = null; k.shut = 0; k.open = 0; k.held = false; k.t = Math.min(k.t, C.life - C.reset); }
      else { k.dead = true; gone = true; }
    }
  }
  if (gone) s.traps = s.traps.filter(k => !k.dead);
}

function enemySystem(s, dt) {
  const h = s.hero;
  const farX = s.view.w * 0.85, farY = s.view.h * 0.85;
  const lures = runeLures(s);   // Руна-ловушка: armed runes draw walkers off their way
  s.latchN = 0; s.latchSlow = 0;   // Лесной клещ: counted afresh as they cling on
  let parts = null;   // Жильный многоног: its parts by id, gathered once the first one moves
  for (const e of s.enemies) if (!e.dead && ENEMIES[e.type].banner && !(s.freezeT > 0)) rally(s, e);   // Павший знаменосец
  const leads = s.enemies.filter(e => !e.dead && !e.illusion && ENEMIES[e.type].howl);   // Седая волчица: the leaders about, each with her pack
  if (!(s.freezeT > 0)) for (const e of leads) packLead(s, e, dt);
  if (s.gaggles.length && !(s.freezeT > 0)) gaggleSystem(s, dt, farX, farY);   // Гуси: walk, chase or flee
  if (MAPS[s.mapId].roster.includes('locust') && !(s.freezeT > 0)) plagueSystem(s, dt);   // Саранча: do they swarm?
  for (const e of s.enemies) {
    if (e.dead) continue;
    if (e.sleep) { mimicSleep(s, e); continue; }   // a lantern like any other, as far as anyone can tell
    if (e.matT > 0 && !(s.freezeT > 0)) { matryLeap(s, e, dt); continue; }   // Элита-матрёшка: leaping out of her shell
    if (e.dorT > 0 && !(s.freezeT > 0)) { doorPass(s, e, dt); continue; }   // Элита-привратница: between her two doors
    if (e.illusion) { twinHold(s, e, dt); continue; }   // Двоящаяся элита: a double goes where its elite puts it
    if (e.hurl) { hurlFly(s, e, dt); continue; }   // Элита-метательница: held up over its head, or flying at the hero
    if (e.lasso) { lassoFly(s, e, dt); continue; }   // Аркан: caught in the hero's noose, or flying back into the crowd
    if (e.bub) { bubbleHold(s, e, dt); continue; }   // Зачарованные пузыри: caught in a bubble
    if (e.net) { seineHold(s, e, dt); continue; }   // Невод: tangled in the net
    if (e.pile) { pileHold(s, e, dt); continue; }   // Просыпанная соль: in a free-for-all
    if (e.ride) { if (e.flash > 0) e.flash -= dt; continue; }   // Шальной ковёр: aboard one (rideSystem moves it)
    if (e.quiltN > 0 && quiltHold(s, e, dt)) continue;   // Лоскутница: under her quilt
    if (e.irisT > 0) { irisRide(s, e, dt); continue; }   // Радуга: on its way over
    if (e.gildT > 0) { gildHold(s, e, dt); continue; }   // Змеёвка: a golden statue for a while
    if (e.yawnT > 0 || e.napT > 0) { napHold(s, e, dt); continue; }   // Сон-трава: yawning, or fast asleep
    if (e.frogT > 0) { frogHold(s, e, dt); continue; }   // Радуга: a frog for a while
    if (e.feastT > 0) { feastHold(s, e, dt); continue; }   // Скатерть-самобранка: at the table, or on the way to it
    if (e.fernT > 0) { fernHold(s, e, dt); continue; }   // Цвет папоротника: caught by the ferns
    if (e.gazeT > 0) { gazeHold(e, dt); continue; }   // Потешные огни: staring at the sky
    if (e.jigT > 0) { jigHold(e, dt); continue; }   // Гусли-самогуды: dancing
    if (s.freezeT > 0 && !e.boss) {   // Ледяная печать: no steps, no casts, no bites; knockback still slides them
      if (e.state === 'latch') e.state = null;   // a frozen tick lets go
      e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
      if (e.flash > 0) e.flash -= dt;
      if (e.orbitCd > 0) e.orbitCd -= dt;
      if (e.stepCd > 0) e.stepCd -= dt;
      continue;
    }
    if (e.riseT > 0) {   // climbing out of the mire: no steps, no bite yet
      e.riseT -= dt;
      if (e.flash > 0) e.flash -= dt;
      continue;
    }
    if (e.trait) eliteTrait(s, e, dt);
    if (e.luchT > 0) e.luchT -= dt;   // Лучина: it looks into the light
    if (e.downT > 0) e.downT -= dt;   // Стеклянные бусы: flat on its back
    if (e.dazeT > 0) e.dazeT -= dt;   // thrown by a hurler: it lies dazed a moment where it came down
    if (e.jinxT > 0) e.jinxT -= dt;   // Чёрная кошка: the bad luck wears off
    if (e.swapT > 0 || e.swapFly) {   // Элита-подменыш winding up: no steps, no bites, though a blow still slides it; or in the air
      if (!e.swapFly) { e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86; }
      if (e.flash > 0) e.flash -= dt;
      if (e.orbitCd > 0) e.orbitCd -= dt;
      if (e.stepCd > 0) e.stepCd -= dt;
      continue;
    }
    if (e.toySt === 'spin') { toySpin(s, e, dt); continue; }   // Заводная элита with her spring broken: whirling through the crowd
    if (e.blink) { if (e.flash > 0) e.flash -= dt; continue; }   // Теневая элита in its shadow, or coming up out of it: no steps, no bites
    if (ENEMIES[e.type].egg) { if (e.flash > 0) e.flash -= dt; eggAct(s, e, dt); continue; }   // Жаркое яйцо: lies still, harmless, then hatches
    let dx = h.x - e.x, dy = h.y - e.y;
    // enemies left far behind wrap around to the front
    if (!e.boss && !ENEMIES[e.type].thief && !ENEMIES[e.type].song && !ENEMIES[e.type].elk && !e.plg && !e.gan && !(e.lapId > 0) && !(ENEMIES[e.type].rides && e.state) && !(ENEMIES[e.type].rank && e.state) && !(ENEMIES[e.type].mime && e.state) && !(ENEMIES[e.type].stove && e.state) && (Math.abs(dx) > farX || Math.abs(dy) > farY)) {   // (a statue head stays put; an elk goes its own way, a gaggle comes round as one)
      e.x = h.x + dx * 0.9; e.y = h.y + dy * 0.9;
      dx = h.x - e.x; dy = h.y - e.y;
    }
    const d = Math.hypot(dx, dy) || 1;
    const def = ENEMIES[e.type];
    if (s.hatT > 0 && hatFools(s, e, def)) { /* Шапка-невидимка: it has no idea where he is */ }
    else if (e.sewT > 0) e.sewT -= dt;   // Шито-крыто: fresh out of the heap, it looks for him in the wrong place
    else if (s.murk) murkSees(s, e, def, d); else if (e.lost) e.lost = null;   // Болотный морок: past the sight it loses the hero
    const slow = e.trapT > 0 || e.dazeT > 0 || e.luchT > 0 || e.hurlHold || e.dorK > 0 || e.lapK > 0 || (e.lapId > 0 && d < CONFIG.elite.traits.lapta.keep) || e.lshadeT > 0 || e.swimT > 0 ? 0 : e.slowT > 0 ? 0.45 : 1;   // in a trap's jaws it doesn't step (nor dazed, nor heaving a foe up, nor standing on the hero's long shadow)
    const spd = e.speed * slow * (s.alarm && !e.boss ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1)   // Набат: they rush
      * (def.shield && e.shield <= 0 ? def.shield.fast : 1)   // a shieldman with his slab gone runs
      * (e.rallyT > 0 ? e.rally : 1)   // by a fallen standard-bearer's banner they march faster
      * (e.surgeT > 0 ? e.surge : e.hushT > 0 ? CONFIG.elite.traits.tabor.still : 1)   // Элита с бубном: bounding on its beat, or holding still before it
      * (e.rileT > 0 ? CONFIG.giant.mad : 1)   // «Спящий великан»: up again after the tumble, and angry
      * (e.hotT > 0 ? CONFIG.odd.rush : 1)   // «Чёт и нечет»: its heels are on fire
      * (e.gateT > 0 ? CONFIG.gate.run : 1)   // Ворота заставы: the garrison at the double
      * (e.huskHp > 0 ? CONFIG.elite.traits.matry.trot : 1)   // Элита-матрёшка: a foe in one of her shells
      * (e.trait === 'toy' ? toyPace(e) : 1)   // Заводная элита: as fast as her spring is wound
      * (s.moonUp && !e.boss ? CONFIG.moon.speed : 1)   // «Кровавая луна»: under the moon they run
      * (s.rick && rickSlows(s, e, def) ? CONFIG.rick.slow : 1)   // Скирда: wading through the hay
      * (s.organ && s.organ.streak > 0 ? organLull(s, e) : 1)   // Хрустальный орган: they listen
      * (s.bkh && bkhSlows(s, e, def) ? CONFIG.barkhan.slow : 1)   // Бархан: wading through the loose sand of its hollow
      * (s.yearSeason === 3 && !e.boss ? CONFIG.omen.year.chill : 1);   // Колесо года: winter holds them back
    if (e.slowT > 0) e.slowT -= dt;
    if (e.trapT > 0) e.trapT -= dt;
    if (e.lshadeT > 0) e.lshadeT -= dt;
    if (e.swimT > 0) e.swimT -= dt;   // Тонкий лёд: in the water
    if (e.rallyT > 0) e.rallyT -= dt;
    if (e.hushT > 0) e.hushT -= dt;
    if (e.surgeT > 0) e.surgeT -= dt;
    if (e.rileT > 0) e.rileT -= dt;
    if (e.hotT > 0) e.hotT -= dt;
    if (e.gateT > 0) e.gateT -= dt;
    let vx = dx / d * spd, vy = dy / d * spd;
    const lure = lureOf(s, e, def, lures);
    if (lure) {   // turned aside towards the glowing rune
      const lx = lure.x - e.x, ly = lure.y - e.y, ld = Math.hypot(lx, ly) || 1, P = lure.pull || RUNE.lure.pull;
      const ux = dx / d * (1 - P) + lx / ld * P, uy = dy / d * (1 - P) + ly / ld * P, ul = Math.hypot(ux, uy) || 1;
      vx = ux / ul * spd; vy = uy / ul * spd;
      if (P >= 1 && ld < (lure.stop || e.r + 4)) { vx = 0; vy = 0; }   // at the double: it claws at the haze
      lure.lured++;
    }
    if (def.eat) {   // Рудоед: a gem lying about is worth more to him than the hero
      const G = gemTarget(s, e, def.eat, dt);
      if (G) {
        const gx = G.x - e.x, gy = G.y - e.y, gd = Math.hypot(gx, gy) || 1;
        vx = gx / gd * spd * def.eat.rush; vy = gy / gd * spd * def.eat.rush; e.cdx = gx / gd; e.cdy = gy / gd;   // and faces it
        if (gd < e.r + 3) swallowGem(s, e, G, def.eat);
      }
    }
    if (def.wobble) {
      const w = Math.sin(s.t * 6 + e.phase) * 18;
      vx += -dy / d * w; vy += dx / d * w;
    }
    if (e.actCd > 0) e.actCd -= dt;
    if (def.tongue) { if (e.tongueCd > 0) e.tongueCd -= dt; if (e.bellyT > 0) e.bellyT -= dt; }   // Жабий язык
    if ((e.fearT > 0 || e.lost) && def.siege && e.state) { e.state = null; e.spr = null; e.siegeCd = def.siege.every; }   // a crossbowman scared off (or lost) leaves his stand
    if ((e.fearT > 0 || e.lost) && def.lens && e.state) { e.state = null; e.spr = null; e.lensCd = def.lens.every; }   // a lens-bearer scared off (or lost) drops the light
    if ((e.fearT > 0 || e.lost) && def.jet && e.state) { e.state = null; e.spr = null; e.jetCd = def.jet.every; }   // so does a smith his nozzle
    if ((e.fearT > 0 || e.lost) && def.prowl && e.state) { e.state = null; e.actCd = def.prowl.cd; }   // and a snow leopard its spring
    if ((e.fearT > 0 || e.lost) && def.hear && e.state) e.state = null;   // a blind digger forgets what it heard
    if ((e.fearT > 0 || e.lost) && def.gaze && e.state) { e.state = null; e.hopP = 0; }   // a scarecrow scared off (or lost) just walks
    if ((e.fearT > 0 || e.lost || e.thrall) && def.jab && e.state) { e.state = null; e.actCd = 0.5; }   // a heron scared off, lost or charmed leaves her pool
    if ((e.fearT > 0 || e.lost || e.thrall) && def.elk && e.state) e.state = null;   // an elk scared off or charmed forgets its charge (not its anger)
    if ((e.fearT > 0 || e.lost || e.thrall) && def.rank && e.state) { e.state = null; e.ckA = 0; e.rankCd = def.rank.every; }   // a stone tower scared off, lost or charmed leaves its line
    if ((e.fearT > 0 || e.lost || e.thrall) && def.stove && e.state && e.state !== 'stovefull') { e.state = null; e.stoveCd = def.stove.every; }   // a stove scared off, lost or charmed shuts her door (choking, she has other cares)
    if ((e.fearT > 0 || e.lost || e.thrall) && def.mime && e.state) { e.state = null; e.mimeCd = def.mime.every; }   // a crystal dancer scared off, lost or charmed forgets the dance
    if ((e.fearT > 0 || e.lost || e.thrall) && def.toss && e.state === 'wind') { e.state = null; e.actCd = 0.5; }   // a reaper scared off, lost or charmed lowers her sickle
    if ((e.fearT > 0 || e.lost || e.thrall) && def.rides && e.state) { e.state = null; e.rideCd = def.rides.every * 0.5; }   // a carpet scared off, lost or charmed lets its riders go
    if (e.den && !leads.some(o => o.id === e.den)) packLeave(e);   // its leader is gone
    if (def.peck && !(e.fearT > 0) && !e.lost && !e.thrall) [vx, vy] = rookPeck(s, e, def.peck, dt, vx, vy);   // Грач на огонёк
    if (e.rollV > 0) {   // «Спящий великан»: head over heels down the slope
      [vx, vy] = giantRoll(s, e, dt);
    } else if (e.downT > 0) {   // Стеклянные бусы: flat on its back, it does nothing at all
      vx = vy = 0;
    } else if (e.thrall) {   // Колдовская свирель: under the spell it goes for its own kind and does nothing else
      [vx, vy] = thrallAct(s, e, dt, spd);
    } else if (e.fearT > 0) {   // Страшная личина: scared, it runs from the hero and does nothing else
      e.fearT -= dt; vx = -dx / d * spd * CONFIG.hero.dread.run; vy = -dy / d * spd * CONFIG.hero.dread.run; e.cdx = -dx / d; e.cdy = -dy / d;
    } else if (e.lost) {   // Болотный морок: lost in the murk, it goes where it last saw the hero and does nothing else
      [vx, vy] = s.hatT > 0 && e.hatN === s.hatN ? hatRush(s, e, spd) : murkWander(s, e, dt, spd);   // (or under Шапка-невидимка)
    } else if (e.huskTo > 0 || e.huskHp > 0) {   // Элита-матрёшка: after an empty shell, or in one
      [vx, vy] = huskWalk(s, e, vx, vy, spd);
    } else if (e.dorTo > 0) {   // Элита-привратница: making for her door
      [vx, vy] = doorWalk(s, e, vx, vy, spd);
    } else if (def.moth) {
      [vx, vy] = mothAct(s, e, dt, dx, dy, d, spd);
      if (e.dead) continue;
    } else if (def.ranged && !lure) {
      // keep at range, strafe, stop to cast an orb aimed where the hero stands
      const R = def.ranged;
      if (d < R.keep * 0.75) { vx = -vx; vy = -vy; }
      else if (d < R.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
      if (e.state === 'cast') {
        vx = vy = 0; e.stateT -= dt;
        if (e.stateT <= 0) {
          e.state = null; e.actCd = R.every * (0.85 + s.rng() * 0.3);
          const ox = e.x + (dx > 0 ? 5 : -5), oy = e.y - 6;
          const ax = h.x - ox, ay = h.y - oy, al = Math.hypot(ax, ay) || 1;
          s.hazards.push({ x: ox, y: oy, vx: ax / al * R.speed, vy: ay / al * R.speed, r: R.r, dmg: e.shotDmg, t: 0, life: R.life, dead: false, arrow: !!R.arrow, by: e.type,
            ...(def.numb ? { numb: def.numb } : {}), ...(R.stick ? { stick: R.stick, from: e.id } : {}) });   // Ледяная ворожея: a hex of frost that numbs the hero's hands
          s.events.push(R.arrow ? 'loose' : R.hex ? 'hex' : 'cast');   // a bowstring's twang, or a hex flung
        }
      } else if (e.actCd <= 0 && d < R.keep * 1.6) {   // the windup is heard too: a shot is coming, step aside
        e.state = 'cast'; e.stateT = R.windup; s.events.push(R.arrow ? 'draw' : R.hex ? 'hexup' : 'castup');
      }
    } else if (def.banner) {   // Павший знаменосец: holds back behind the crowd, the banner up
      const K = def.banner;
      if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
      else if (d < K.keep * 1.15) { vx *= 0.15; vy *= 0.15; }
    } else if (def.quills) {
      [vx, vy] = hedgehogAct(s, e, dt, dx, dy, d, spd);
    } else if (def.burrow) {
      [vx, vy] = wormAct(s, e, dt, dx, dy, d, spd);
    } else if (def.trail) {
      [vx, vy] = salamanderAct(s, e, dt, dx, dy, d, spd);
    } else if (def.raise) {
      [vx, vy] = necroAct(s, e, dt, dx, dy, d, spd);
    } else if (def.roll) {
      [vx, vy] = yetiAct(s, e, dt, dx, dy, d, spd);
    } else if (def.muck) {
      [vx, vy] = kikimoraAct(s, e, dt, dx, dy, d, spd);
    } else if (def.lob) {
      [vx, vy] = squirrelAct(s, e, dt, dx, dy, d, spd);
    } else if (def.sap) {
      [vx, vy] = sapperAct(s, e, dt, dx, dy, d, spd);
    } else if (def.dam) {
      [vx, vy] = beaverAct(s, e, dt, dx, dy, d, vx, vy);
    } else if (def.rope) {
      [vx, vy] = trapperAct(s, e, dt, dx, dy, d, spd, vx, vy);
    } else if (def.ring) {
      [vx, vy] = ringerAct(s, e, dt, dx, dy, d, spd);
    } else if (def.blow) {
      [vx, vy] = blowerAct(s, e, dt, dx, dy, d, spd);
    } else if (def.lay) {
      [vx, vy] = brooderAct(s, e, dt, dx, dy, d, spd);
    } else if (def.blast) {
      [vx, vy] = bloaterAct(s, e, dt, d, vx, vy);
      if (e.dead) continue;
    } else if (def.chainBall) {
      [vx, vy] = convictAct(s, e, dt, dx, dy, d, spd);
    } else if (def.rank) {
      [vx, vy] = castleAct(s, e, dt, spd, slow);
      if (e.dead) continue;   // split against another tower
    } else if (def.mime) {
      [vx, vy] = mimeAct(s, e, dt, dx, dy, d, vx, vy, slow);
      if (e.dead) continue;   // shattered
    } else if (def.stove) {
      [vx, vy] = stoveAct(s, e, dt, dx, dy, d, spd);
      if (e.dead) continue;   // burst
    } else if (def.siege) {
      [vx, vy] = arbalistAct(s, e, dt, dx, dy, d, spd);
    } else if (def.lens) {
      [vx, vy] = lensmanAct(s, e, dt, dx, dy, d, spd);
    } else if (def.jet) {
      [vx, vy] = bellowsAct(s, e, dt, dx, dy, d, spd);
    } else if (def.skate) {
      [vx, vy] = striderAct(s, e, dt, dx, dy, d, slow);
    } else if (def.prowl) {
      [vx, vy] = leopardAct(s, e, dt, dx, dy, d, spd, slow);
    } else if (def.howl) {
      [vx, vy] = shewolfAct(s, e, dx, dy, d, slow);
    } else if (e.den && !lure) {   // a wolf that runs with her
      [vx, vy] = packAct(s, e, dt, dx, dy, d, slow);
    } else if (def.gaggle) {
      if (e.gan && (!lure || e.state)) [vx, vy] = gooseAct(s, e, dx, dy, d, spd, slow);
    } else if (def.plague) {
      [vx, vy] = locustAct(s, e, dt, dx, dy, d, slow);
    } else if (def.hear) {
      [vx, vy] = moleAct(s, e, dt, dx, dy, d, spd, slow);
    } else if (def.gaze) {
      [vx, vy] = crowAct(s, e, dt, dx, dy, d, slow);
    } else if (def.toss) {
      [vx, vy] = harvAct(s, e, dt, dx, dy, d, spd);
    } else if (def.rides) {
      [vx, vy] = carpetAct(s, e, dt, dx, dy, d, spd, slow);
    } else if (def.jab) {
      [vx, vy] = heronAct(s, e, dt, dx, dy, d, spd);
    } else if (def.elk) {
      [vx, vy] = elkAct(s, e, dt, dx, dy, d, spd);
      if (e.dead) continue;   // gone back into the trees
    } else if (def.hook) {
      [vx, vy] = anglerAct(s, e, dt, dx, dy, d, spd);
    } else if (def.sting) {
      [vx, vy] = stingAct(s, e, dt, dx, dy, d, spd, vx, vy);
    } else if (def.snare) {
      [vx, vy] = rootAct(s, e, dt, dx, dy, d, spd);
    } else if (def.dive) {
      [vx, vy] = vultureAct(s, e, dt, dx, dy, spd, def.dive);
    } else if (def.watch) {
      [vx, vy] = sentryAct(s, e, dt, dx, dy, d, spd, def.watch);
    } else if (def.song) {
      [vx, vy] = faceAct(s, e, dt, dx, dy, d, def.song);
      if (e.dead) continue;
    } else if (def.chain) {
      parts = parts || chainParts(s);
      [vx, vy] = crawlerAct(s, e, dt, dx, dy, spd, def.chain, parts);
    } else if (def.latch) {
      [vx, vy] = tickAct(s, e, dt, dx, dy, d, vx, vy, def.latch);
      if (e.state === 'latch') {   // it rides on the hero: no steps, no jostling
        if (e.flash > 0) e.flash -= dt;
        if (e.orbitCd > 0) e.orbitCd -= dt;
        if (e.stepCd > 0) e.stepCd -= dt;
        continue;
      }
    } else if (def.mimic && e.state === 'wake') {   // springing up on its legs, then a pounce
      vx = vy = 0;
      if ((e.stateT -= dt) <= 0) { e.state = null; e.kbx += e.cdx * def.mimic.pounce; e.kby += e.cdy * def.mimic.pounce; }
    } else if (def.lord) {
      const mv = lordAct(s, e, dt, dx / d, dy / d, d);
      if (mv) { vx = mv[0]; vy = mv[1]; }
    } else if (def.thief) {
      // flies off in bursts away from the hero, perches to rest; slower once well away so it stays in sight
      const T = CONFIG.thief;
      e.life -= dt; e.stateT -= dt;
      if (e.state === 'perch') { vx = vy = 0; if (e.stateT <= 0) { e.state = 'fly'; e.stateT = T.fly * (0.8 + s.rng() * 0.4); } }
      else {
        // once well away it stops gaining distance and circles, so it stays on screen
        const away = d > Math.min(s.view.w, s.view.h) * T.far ? 0 : 1, w = Math.sin(s.t * 5 + e.phase) * 14 + (1 - away) * spd * 0.5;
        vx = -dx / d * spd * away - dy / d * w; vy = -dy / d * spd * away + dx / d * w;
        if (Math.abs(vx) > 1) e.cdx = Math.sign(vx);
        if (e.stateT <= 0) { e.state = 'perch'; e.stateT = T.perch; }
      }
      if (e.life <= 0) {   // gone with the hoard
        e.dead = true;
        addFx(s, { type: 'puff', x: e.x, y: e.y, r: 8, t: 0, life: 0.5 });
        s.events.push('thiefgone');
        continue;
      }
    } else if (def.slam) {
      // a guardian near the hero raises its fists, then slams the ground
      const S = def.slam, R = CONFIG.guardRage;
      if (e.slamCd === undefined) e.slamCd = S.first;
      if (!e.rage && e.hp <= e.maxHp * R.at) {   // Страж в ярости: wounded deep, it walks faster and slams more often
        e.rage = true; e.speed *= R.speed; e.slamCd = Math.min(e.slamCd, R.soon);
        addFx(s, { type: 'ring', x: e.x, y: e.y, r: 26, c: '#ff5a3a', t: 0, life: 0.6 });
        s.events.push('guardrage');
      }
      const G = CONFIG.guardThrow;
      if (e.throwCd === undefined) e.throwCd = G.first;
      if (e.state === 'slam') {
        vx = vy = 0; e.stateT -= dt;
        if (e.stateT <= 0) { e.state = null; e.slamCd = S.every * (e.rage ? R.every : 1); guardianSlam(s, e, S); }
      } else if (e.state === 'heft') {   // Глыба стража: tearing a boulder out of the ground, then away it goes
        vx = vy = 0;
        if ((e.stateT -= dt) <= 0) guardianHurl(s, e, G);
      } else if (e.state === 'hurl') {
        vx = vy = 0;
        if ((e.stateT -= dt) <= 0) { e.state = null; e.throwCd = G.every * (e.rage ? R.every : 1); }
      } else if ((e.slamCd -= dt) <= 0 && d < S.r * 1.3) {
        e.state = 'slam'; e.stateT = S.windup;
        s.events.push('slamup');
      } else if ((e.throwCd -= dt) <= 0 && d > G.far && d < G.range && Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6) {
        e.state = 'heft'; e.stateT = G.heft; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
        s.events.push('heft');
      }
    } else if (def.charge) {
      // telegraphed dash along a lane locked at the start of the wind-up
      const C = def.charge;
      if (e.state === 'windup') {
        vx = vy = 0; e.stateT -= dt;
        if (e.stateT <= 0) { e.state = 'dash'; e.stateT = C.dash; if (!C.hop) s.events.push('charge'); }
      } else if (e.state === 'dash') {
        vx = e.cdx * C.speed * slow; vy = e.cdy * C.speed * slow; e.stateT -= dt;
        if (!C.hop && Math.floor(e.stateT * 16) !== Math.floor((e.stateT + dt) * 16)) addFx(s, { type: 'puff', x: e.x - e.cdx * 4, y: e.y + e.r * 0.7, r: 3, t: 0, life: 0.35 });
        if (e.stateT <= 0) {
          e.state = 'rest'; e.stateT = C.rest;
          if (C.hop) addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.7, r: 3, t: 0, life: 0.3 });   // a plop on landing
        }
      } else if (e.state === 'rest') {
        vx *= 0.2; vy *= 0.2; e.stateT -= dt;
        if (e.stateT <= 0) { e.state = null; e.actCd = C.cd * (0.85 + s.rng() * 0.3); }
      } else if (e.actCd <= 0 && d < C.range) {
        e.state = 'windup'; e.stateT = C.windup; e.cdx = dx / d; e.cdy = dy / d;
      }
    }
    if (s.gate && !lure && !def.float && !def.wobble && !def.ghost && !e.boss && !def.rank && !(e.fearT > 0) && !e.lost && !e.thrall && !(def.charge && e.state === 'dash')) [vx, vy] = gateWay(s, e, vx, vy);   // Ворота заставы: for the gateway, or round the wall
    e.x += (vx + e.kbx) * dt; e.y += (vy + e.kby) * dt;
    e.kbx *= 0.86; e.kby *= 0.86;
    if (s.stats.shove > 0 && !e.boss && !e.dead && e.kbx * e.kbx + e.kby * e.kby > CONFIG.hero.paw.min * CONFIG.hero.paw.min) {   // Медвежья лапа
      if (Math.floor(s.t * 24) !== Math.floor((s.t - dt) * 24)) addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.7, r: 2.5, t: 0, life: 0.4 });   // dust kicked up where it flies
      pawBowl(s, e);
    }
    if (e.flash > 0) e.flash -= dt;
    if (e.orbitCd > 0) e.orbitCd -= dt;
    if (e.stepCd > 0) e.stepCd -= dt;

    if (e.under) continue;   // under the ash it neither jostles nor bites
    // separation from neighbours (cheap, same-cell-ish)
    const k = gkey(Math.floor(e.x / GRID_CELL), Math.floor(e.y / GRID_CELL));
    const a = s.grid.get(k);
    if (a) for (const o of a) {
      if (o === e || o.prop || o.sleep || o.illusion || o.hurl || o.lasso || o.bub || o.net || o.pile || (e.chain && o.chain === e.chain) || e.state === 'mime' || o.state === 'mime' || (e.state === 'swarm') !== (o.state === 'swarm')) continue;   // a crawler's parts don't shove each other; a double is haze; a thrown foe is up in the air, and so is a swarm
      const ox = e.x - o.x, oy = e.y - o.y;
      const rr = e.r + o.r - 1;
      const dd = ox * ox + oy * oy;
      if (dd < rr * rr && dd > 0.0001) {
        const dl = Math.sqrt(dd), push = (rr - dl) * 0.5;
        const wE = o.boss || ENEMIES[o.type].song || ENEMIES[o.type].elk || ENEMIES[o.type].rank || ENEMIES[o.type].stove || heronHeld(o) ? 1 : (e.boss || def.song || def.elk || def.rank || def.stove || heronHeld(e) ? 0 : 0.5);   // a guardian, a statue head, an elk and a heron in her pool stand their ground
        e.x += ox / dl * push * wE * 2; e.y += oy / dl * push * wE * 2;
      }
    }
    if (s.gate && !def.float && !def.wobble && !def.ghost && !e.prop) gateFoe(s, e, def, dt);   // Ворота заставы
    if (s.hut && !def.float && !def.wobble && !def.ghost && !e.boss) hutPush(s, e, e.r * 0.6, e.r * 0.6, dt);   // Избушка на курьих ножках
    if (s.mounds.length && !def.float && !def.wobble && !def.ghost && moundPush(s, e, e.r * 0.6, e.r * 0.6)) s.damFoeT += dt;   // walkers go round a heap of fallen rock (or a log); bats, gnats and spirits pass over
    if (s.organ && !def.float && !def.wobble && !def.ghost && !e.boss) organPush(s, e, e.r * 0.6, e.r * 0.6, dt);   // round the pipes of a crystal organ
    if (s.vein && !def.float && !def.wobble && !def.ghost) veinPush(s, e, e.r * 0.6, e.r * 0.6);   // and round a crystal vein
    if (s.caravan && !s.caravan.end && !def.float && !def.wobble && !def.ghost && !def.dive && !e.boss && caravanPush(s, e, e.r * 0.6, e.r * 0.6) && e.caravanHeld !== s.caravan.n) { e.caravanHeld = s.caravan.n; s.caravanHeld++; }   // and round a ghost camel
    if (s.chalk && !e.boss && !def.thief && chalkPush(s, e) && e.dead) continue;
    if (s.stakes.length && !def.float && !def.wobble && !def.ghost && !def.dive && !e.prop && stakePush(s, e) && e.dead) continue;   // Частокол: walkers go round it   // Обережный мел: none but a guardian or the Lord steps over the line (it sears)

    // contact damage
    if (def.thief) {   // a hand on the magpie: every touch knocks a third of its strength out of it
      if (e.swatT > 0) e.swatT -= dt;
      else if (Math.hypot(h.x - e.x, h.y - e.y) < e.r + h.r + 3) {
        e.swatT = 0.4; e.hp -= e.maxHp * CONFIG.thief.swat; e.flash = 0.1;
        addFx(s, { type: 'puff', x: e.x, y: e.y, r: 5, t: 0, life: 0.3 });
        if (e.hp <= 0) killEnemy(s, e);
      }
    } else if (e.dmg > 0 && h.iframes <= 0 && !(lure && lure.brawl) && !(s.hatT > 0 && e.lost) && !(e.fearT > 0) && !(e.luchT > 0) && !(e.downT > 0) && !(def.dive && e.state === 'feed') && !(def.moth && e.litT > 0) && !e.thrall && !(def.jab && e.state === 'fly') && !def.elk && !def.plague && !(def.rank && (e.state === 'rankrun' || e.state === 'rankjam')) && !(def.gaggle && (e.state === 'flee' || e.state === 'rest')) && e.state !== 'ringdown' && !(e.state === 'ringrush' && e.stateT > ENEMIES.shewolf.howl.on + ENEMIES.shewolf.howl.fly * ENEMIES.shewolf.howl.land) && Math.hypot(h.x - e.x, h.y - e.y) < e.r + h.r) {   // a vulture at its meal bites nobody; a moth alight bursts instead; one under the spell bites its own
      const leap = def.prowl && e.state === 'leap';   // Снежный барс: the spring bites harder, and ends where it lands on him
      const run = def.hear && e.state === 'run';   // Слепыш: so does a blind digger's at the run
      const spring = e.state === 'ringrush';   // Седая волчица: and a wolf's when the pack springs at her howl (her doing, so hers in the tally)
      if (hurtHero(s, leap ? e.dmg * def.prowl.bite : run ? e.dmg * def.hear.bite : spring ? e.dmg * ENEMIES.shewolf.howl.bite : e.rollV > 0 ? e.dmg * CONFIG.giant.bite : e.rileT > 0 ? e.dmg * CONFIG.giant.madBite : e.dmg, spring ? 'shewolf' : e.type) !== false) {
        if (spring) { s.packBites++; s.events.push('packbite'); }
        if (run) { s.moleBites++; s.events.push('molebite'); }
        if (e.rollV > 0) giantKnock(s, e);   // «Спящий великан»
        if (e.surgeT > 0) s.tabBites++;
        if (def.gaggle) { s.gooseBites++; s.events.push('goosebite'); }
        if (def.gaze) s.crowBites++;
        if (def.skate) s.skateBites++;
        if (leap) { s.leopardHits++; s.events.push('leopardhit'); }
      }
      if (leap) { e.state = 'rest'; e.stateT = def.prowl.rest; }
      if (e.state === 'dive') s.diveHits = (s.diveHits || 0) + 1;   // Пустынный гриф: counted for the balance runs and «Песчаный вихрь»
    }
  }
  if (MAPS[s.mapId].roster.includes('carpet')) rideSystem(s, dt);   // Шальной ковёр: those aboard one
}

// Набат (maps with `alarm`): every CONFIG.alarm.every seconds the outpost's bell tolls for a while. Foes run faster
// (s.alarm 0..1 eases it in and out) but every gem they drop is worth CONFIG.alarm.xp times more. Not during the finale.
function alarmSystem(s, dt) {
  const A = CONFIG.alarm;
  if (!s.alarmOn && s.t >= s.alarmT) {
    s.alarmT = s.t + A.every;
    if (!(s.finale && !s.endless)) { s.alarmOn = true; s.alarmEnd = s.t + A.dur; s.tollT = s.t + A.toll; s.alarmEv = 0; s.events.push('alarm'); }
  }
  let k = 0;
  if (s.alarmOn) {
    if (s.t >= s.alarmEnd) { s.alarmOn = false; s.alarms++; s.alarmBest = Math.max(s.alarmBest, s.alarmEv); s.events.push('alarmend'); }
    else {
      k = Math.max(0, Math.min(1, (s.t - (s.alarmEnd - A.dur)) / A.ramp, (s.alarmEnd - s.t) / A.ramp));
      if (s.t >= s.tollT) { s.tollT = s.t + A.toll; s.events.push('toll'); }
    }
  }
  s.alarm = k;
}

// Сумеречное стадо (maps with `herd`): every CONFIG.herd.every seconds a herd of twilight stags crosses the field
// in a few passes. Each pass marks a horizontal lane through the hero first (s.herd.go), then the stags gallop
// along it from off screen: foes in the way are trampled, the hero is hurt once if caught. Not during the finale.
function herdSystem(s, dt) {
  const H = CONFIG.herd, h = s.hero;
  if (!s.herdLeft && !s.herd && s.t >= s.herdT) {
    s.herdT = s.t + H.every;
    if (!(s.finale && !s.endless)) { s.herdLeft = H.waves; s.herdNext = s.t; s.herdEv = 0; s.events.push('herd'); }
  }
  if (!s.herd && s.herdLeft > 0 && s.t >= s.herdNext) {   // mark the next lane
    s.herdLeft--;
    s.herd = { id: ++s.herdN, y: h.y + (s.rng() * 2 - 1) * H.aim, dir: s.rng() < 0.5 ? -1 : 1, go: s.t + H.warn, deer: null, hit: false };
    s.events.push('herdwarn');
  }
  const g = s.herd;
  if (!g || s.t < g.go) return;
  if (!g.deer) {   // the stags burst in from beyond the edge of the screen, in three loose rows
    const L = s.view.w / 2 + H.edge, row = H.half - H.r * 0.8;
    g.x0 = h.x - g.dir * L; g.x1 = h.x + g.dir * L; g.deer = [];
    for (let i = 0; i < H.n; i++) g.deer.push({ x: g.x0 - g.dir * (i * H.spread / H.n + s.rng() * 8), y: g.y + ((i % 3) - 1) * row + (s.rng() - 0.5) * 3, ph: s.rng() * 4 });
    s.events.push('herdgo');
  }
  const src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  let left = 0;
  for (const d of g.deer) {
    d.x += g.dir * H.speed * dt;
    if (g.dir * (d.x - g.x1) > 0) continue;
    left++;
    if (!g.hit && h.iframes <= 0 && Math.abs(h.x - d.x) < H.r + h.r && Math.abs(h.y - d.y) < H.r * 0.8 + h.r) { hurtHero(s, H.hurt, 'herd'); g.hit = true; }
    forEnemiesNear(s, d.x, d.y, H.r, e => {
      if (e.herdHit === g.id || (!e.prop && ENEMIES[e.type].thief)) return;
      e.herdHit = g.id;
      const dmg = e.boss ? e.maxHp * H.boss : e.elite ? e.maxHp * H.elite : e.hp * 2 + 50;
      damageEnemy(s, e, dmg, g.dir, 0, H.kb);
      if (e.dead && !e.boss && !e.elite && !e.prop) { s.trampled++; s.herdEv++; }
    });
  }
  s.dmgSrc = src;
  if (left) return;
  s.herd = null; s.herdNext = s.t + H.gap;
  if (!s.herdLeft) { s.herds++; s.herdBest = Math.max(s.herdBest, s.herdEv); s.events.push('herdend'); }
}

// Прилив (maps with `tide`): every CONFIG.tide.every seconds the mire swells for a while (s.tide 0..1 scales the pools
// in bogAt), and drowned climb out of the pools nearest the hero. Not during the Dusk Lord's finale.
function tideSystem(s, dt) {
  const T = CONFIG.tide, h = s.hero;
  if (!s.tideOn && s.t >= s.tideT) {
    s.tideT = s.t + T.every;
    if (!(s.finale && !s.endless)) {
      s.tideOn = true; s.tideEnd = s.t + T.dur; s.tideWet = !!h.wade;
      s.events.push('tide');
      if (!MAPS[s.mapId].bog) return;   // no mire here to rise from
      const B = CONFIG.bog, hx = Math.floor(h.x / B.cell), hy = Math.floor(h.y / B.cell), pools = [];
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const p = bogPool(s, hx + i, hy + j);
        if (!p) continue;
        const d = Math.hypot(p.x - h.x, p.y - h.y);
        if (d > T.near + p.r && d < T.far) pools.push([d, p]);
      }
      pools.sort((a, b) => a[0] - b[0]);
      for (const [, p] of pools.slice(0, T.rise)) {
        const c = spawnEnemy(s, 'drowned', p.x, p.y);
        c.risen = true; c.riseT = B.riseT;
      }
    }
  }
  let k = 0;
  if (s.tideOn) {
    if (s.t >= s.tideEnd) { s.tideOn = false; s.tides++; if (!s.tideWet) s.tidesDry++; s.events.push('tideend'); }
    else { k = Math.max(0, Math.min(1, (s.t - (s.tideEnd - T.dur)) / T.ramp, (s.tideEnd - s.t) / T.ramp)); if (h.wade) s.tideWet = true; }   // «Сухие ноги»
  }
  s.tide = k;
}

// Метель (maps with `blizzard`): every CONFIG.blizzard.every seconds the wind rises for a while, left or right.
// s.wind is its strength with sign; the hero's step adds it, loose crystals and floating enemies are carried along.
// Not during the Dusk Lord's finale.
function blizzardSystem(s, dt) {
  const B = CONFIG.blizzard;
  if (!s.windOn && s.t >= s.windT) {
    s.windT = s.t + B.every;
    if (!(s.finale && !s.endless)) {
      s.windOn = true; s.windEnd = s.t + B.dur; s.windDir = s.rng() < 0.5 ? -1 : 1; s.windEv = 0;
      s.events.push('blizzard');
    }
  }
  let k = 0;
  if (s.windOn) {
    if (s.t >= s.windEnd) { s.windOn = false; s.winds++; s.windBest = Math.max(s.windBest, s.windEv); s.events.push('blizzardend'); }
    else k = Math.max(0, Math.min(1, (s.t - (s.windEnd - B.dur)) / B.ramp, (s.windEnd - s.t) / B.ramp));
  }
  s.wind = k * s.windDir;
  if (!s.wind) return;
  for (const g of s.gems) if (!g.mag) g.x += s.wind * B.gems * dt;
  for (const e of s.enemies) if (!e.boss && !e.dead && ENEMIES[e.type].float) e.x += s.wind * B.push * B.floaters * dt;
}

// Лавина (maps with `avalanche`): every CONFIG.avalanche.every seconds crags stand out of the snow round the hero, and a
// moment later a wall of snow rolls down the whole screen; in the lee below each crag it parts. s.aval: the crags, the
// wall's sides (x0, x1), where it starts and ends (y0, y1) and its leading edge (wy, null while it gathers).
// Not during the Dusk Lord's finale.
function avalancheSystem(s, dt) {
  const A = CONFIG.avalanche, h = s.hero;
  if (!s.aval && s.t >= s.avalT) {
    s.avalT = s.t + A.every;
    if (!(s.finale && !s.endless)) {
      const xs = [h.x + (s.rng() * 2 - 1) * A.near];   // one within reach of the hero
      const spread = Math.min(A.spread, s.view.w / 2 - 14);   // all on the screen
      for (let tries = 0; xs.length < A.crags && tries < 24; tries++) {
        const x = h.x + (s.rng() * 2 - 1) * spread;
        if (xs.every(c => Math.abs(c - x) > A.lee * 2)) xs.push(x);
      }
      const half = s.view.w / 2 + A.edge, vh = s.view.h / 2 + 20;
      s.aval = { id: ++s.avalN, t: 0, x0: h.x - half, x1: h.x + half, y0: h.y - vh, y1: h.y + vh, crags: xs.map(x => ({ x, y: h.y - A.above })), wy: null, hit: false, hitT: 0, ev: 0 };
      s.events.push('avalanche');
    }
  }
  const v = s.aval;
  if (!v) return;
  v.t += dt;
  if (v.t < A.warn) return;
  if (v.wy === null) { v.wy = v.y0; s.events.push('avalgo'); }
  v.wy += A.speed * dt;
  const top = v.wy - A.depth;
  const inWall = (x, y) => x > v.x0 && x < v.x1 && y > top && y < v.wy && !v.crags.some(c => Math.abs(x - c.x) < A.lee / 2 && y > c.y);
  if (v.hitT > 0) { v.hitT -= dt; h.y += A.speed * dt; }   // carried down
  else if (!v.hit && h.iframes <= 0 && !(h.dashT > 0) && inWall(h.x, h.y + CONFIG.bog.foot)) {
    hurtHero(s, A.hurt, 'avalanche', h.x, top); v.hit = true; v.hitT = A.carry; s.avalHits++; s.events.push('avalhit');
  }
  for (const g of s.gems) if (!g.mag && inWall(g.x, g.y)) g.y += A.speed * dt;   // loose crystals ride down with it
  const src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of s.enemies) {
    if (e.dead || e.under || e.sleep || e.prop || e.avalHit === v.id) continue;
    const d = ENEMIES[e.type];
    if (d.float || d.ghost || d.thief || !inWall(e.x, e.y)) continue;   // fliers and spirits pass over it
    e.avalHit = v.id;
    damageEnemy(s, e, e.boss ? e.maxHp * A.boss : e.elite ? e.maxHp * A.elite : e.hp * 2 + 50, 0, 1, A.kb);
    if (e.dead && !e.boss && !e.elite) { s.buried++; v.ev++; }
  }
  s.dmgSrc = src;
  if (top > v.y1) v.crags.forEach((c, i) => addFx(s, { type: 'cragsink', x: c.x, y: c.y, v: i, t: 0, life: 0.6 }));
  if (top > v.y1) { s.aval = null; s.avalanches++; s.avalBest = Math.max(s.avalBest, v.ev); if (!v.hit) s.avalDry++; s.events.push('avalend'); }
}

// Разлом (maps with `rift`): a jagged crack across the screen near the hero; it glows and runs along its course, then
// lava wells up in it. Placed by the run's bog hash (no rng), so where it opens does not reshuffle the run
function riftDist(pts, x, y) {   // how far a point is from the crack's line
  let best = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1;
    const k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / L)), d = Math.hypot(ax + vx * k - x, ay + vy * k - y);
    if (d < best) best = d;
  }
  return best;
}
function riftSystem(s, dt) {
  const C = CONFIG.rift, h = s.hero;
  if (!s.rift) {
    s.riftT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.riftN, u = k => bogHash(s.bogSeed, 1100 + n, k);
    const ang = u(0) * Math.PI, cs = Math.cos(ang), sn = Math.sin(ang), side = u(1) < 0.5 ? -1 : 1;
    const off = (C.near[0] + (C.near[1] - C.near[0]) * u(2)) * side, cx = h.x - sn * off, cy = h.y + CONFIG.bog.foot + cs * off;
    const L = Math.hypot(s.view.w, s.view.h) / 2 + 24, pts = [];
    for (let i = 0; i <= C.segs; i++) {
      const a = -L + 2 * L * i / C.segs, j = i === 0 || i === C.segs ? 0 : (u(3 + i) - 0.5) * 2 * C.jag;
      pts.push([cx + cs * a - sn * j, cy + sn * a + cs * j]);
    }
    s.rift = { id: n, t: 0, pts, from: u(30) < 0.5 ? 0 : 1, hit: false, open: false, acc: 0, kills: 0 };
    s.events.push('riftcrack');
    return;
  }
  const r = s.rift;
  r.t += dt;
  if (r.t < C.warn) return;
  const end = C.warn + C.open;
  if (!r.open && r.t < end) { r.open = true; s.events.push('riftopen'); r.acc = C.every2; }
  if (r.t < end) {
    const fd = riftDist(r.pts, h.x, h.y + CONFIG.bog.foot);
    if (fd < C.w && !(h.dashT > 0) && h.iframes <= 0 && h.hp > 0) {
      hurtHero(s, drakeShell(s, r.hit ? C.tick : C.hurt), 'rift', h.x, h.y);
      if (!r.hit) { r.hit = true; s.riftHits++; }
      s.events.push('rifthit');
      addFx(s, { type: 'rifthit', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.45 });
    }
    if ((r.acc += dt) >= C.every2) {   // the seam burns what walks into it
      r.acc -= C.every2;
      const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
      s.dmgSrc = null;   // not a weapon: stays out of the damage report
      for (const e of s.enemies) {
        if (e.dead || e.under || e.sleep || e.prop) continue;
        const d = ENEMIES[e.type];
        if (d.float || riftDist(r.pts, e.x, e.y + e.r * 0.6) > C.w + e.r * 0.5) continue;   // fliers pass over it
        s.softHit = true;
        damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, 0, 0);
        s.softHit = false;
        if (e.dead) { if (!e.boss && !e.elite) { s.riftKills++; r.kills++; } }
        else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
      }
      s.dmgSrc = src;
    }
    return;
  }
  if (r.open) {   // the lava sinks: it cools to a dark scar
    r.open = false; s.rifts++; s.riftBest = Math.max(s.riftBest, r.kills); if (!r.hit) s.riftDry++;
    s.events.push('riftcool');
  }
  if (r.t >= end + C.cool) s.rift = null;
}

// Сухая гроза (maps with `thunder`): bolts set the grass alight and the fire runs over the ground cell by cell. Where the
// bolts fall and how the fire runs come from the run's bog hash, not the rng (the blows on the foes still draw it, as all blows do).
// A cell is { i, j, at, b, sp }: it burns from `at` (it may be set to catch later, and an earlier offer wins while it
// waits) for `burn` s, then lies as ash; `b` is the bolt whose fire it is, `sp` whether it has passed the fire on
function thunderCellAt(s, x, y) {   // what lies on the ground at a point: 0 nothing (or not yet), 1 flames, 2 ash
  const st = s.thunder;
  if (!st) return 0;
  const C = CONFIG.thunder, c = st.cells[Math.floor(x / C.cell) + ',' + Math.floor(y / C.cell)];
  if (!c || st.t < c.at) return 0;
  return st.t - c.at < C.burn ? 1 : 2;
}
function thunderOffer(s, st, b, i, j, at, force) {   // the fire reaches a cell: it catches at `at` unless it may not burn
  const C = CONFIG.thunder, k = i + ',' + j, c = st.cells[k];
  if (c) { if (st.t < c.at && at < c.at) c.at = at; return; }
  const B = st.bolts[b], u = q => bogHash(s.bogSeed + 1009 * q + 7 * st.id, i, j);
  if (!force) {
    if (u(1) < C.damp) return;   // damp grass: it never catches
    const dx = (i + 0.5) * C.cell - B.x, dy = (j + 0.5) * C.cell - B.y;
    if (Math.hypot(dx, dy) > B.R * (0.85 + 0.3 * u(3))) return;
  }
  st.cells[k] = { i, j, at, b, sp: 0 };
  st.front.push(k);
}
function thunderSystem(s, dt) {
  const C = CONFIG.thunder, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.thunder) {
    if (s.t < s.thunderT) return;
    s.thunderT = s.t + C.every;
    if (s.finale && !s.endless) return;
    s.thunder = { id: ++s.thunderN, t: 0, bolts: [], cells: {}, front: [], acc: 0, heat: 0, next: 0, hit: false, kills: 0, out: -1 };
    s.events.push('thunderup');
  }
  const st = s.thunder;
  st.t += dt;
  while (st.bolts.length < C.strikes && st.t >= st.bolts.length * C.gap) {   // the next bolt is marked: ahead of the hero, give or take
    const k = st.bolts.length, u = q => bogHash(s.bogSeed, 2900 + st.id * 8 + k, q);
    const base = h.moving ? Math.atan2(h.dirY, h.dirX) : u(0) * Math.PI * 2, a = base + (u(1) - 0.5) * 2.4;
    const d = C.dist[0] + (C.dist[1] - C.dist[0]) * u(2);
    st.bolts.push({ x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d, at: st.t + C.warn, hit: false, R: C.R[0] + (C.R[1] - C.R[0]) * u(3) });
    if (k) s.events.push('thunderwarn');
  }
  for (let b = 0; b < st.bolts.length; b++) {   // a bolt strikes: the grass round it flares up at once
    const B = st.bolts[b];
    if (B.hit || st.t < B.at) continue;
    B.hit = true; s.thunderBolts++;
    const ci = Math.floor(B.x / C.cell), cj = Math.floor(B.y / C.cell);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) thunderOffer(s, st, b, ci + di, cj + dj, st.t, true);
    const src = s.dmgSrc;
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    for (const e of s.enemies) {
      if (e.dead || e.under || e.sleep || e.prop) continue;
      const dx = e.x - B.x, dy = e.y + e.r * 0.6 - B.y, d = Math.hypot(dx, dy);
      if (d > C.boltR + e.r) continue;
      s.softHit = true;
      damageEnemy(s, e, C.boltDmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / (d || 1), dy / (d || 1), 60);
      s.softHit = false;
      if (e.dead && !e.boss && !e.elite) { s.thunderKills++; st.kills++; }
    }
    s.dmgSrc = src;
    addFx(s, { type: 'thunderbolt', x: B.x, y: B.y, t: 0, life: 0.6, seed: st.id * 8 + b });
    s.events.push('thunderbolt');
  }
  const F = st.front;   // the fire runs on: each cell, as it catches, offers itself to its eight neighbours
  let w = 0;
  for (let q = 0; q < F.length; q++) {
    const c = st.cells[F[q]];
    if (!c.sp && st.t >= c.at) {
      c.sp = 1; s.thunderCells++;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = c.i + di, nj = c.j + dj, slow = 0.7 + 0.6 * bogHash(s.bogSeed + 2018 + 7 * st.id, ni, nj);
        thunderOffer(s, st, c.b, ni, nj, c.at + C.spread * slow * (di && dj ? 1.41 : 1), false);
      }
    }
    if (!c.sp || st.t - c.at < C.burn) F[w++] = F[q];
  }
  F.length = w;
  if (F.length) {
    const inF = h.hp > 0 && !(h.dashT > 0) && !h.fly && thunderCellAt(s, h.x, h.y + foot) === 1;
    if (!inF) st.heat = 0;
    else if ((st.heat += dt) >= C.grace && h.iframes <= 0 && s.t >= st.next) {   // standing in flames: a grace, then a burn now and then
      st.next = s.t + C.tick;
      hurtHero(s, C.hurt, 'thunder', h.x, h.y);
      if (!st.hit) { st.hit = true; s.thunderHits++; }
      s.thunderBurns++;
      s.events.push('thunderhit');
      addFx(s, { type: 'thunderhit', x: h.x, y: h.y + foot, t: 0, life: 0.45 });
    }
    if ((st.acc += dt) >= C.every2) {   // the flames burn what walks in them
      st.acc -= C.every2;
      const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
      s.dmgSrc = null;
      for (const e of s.enemies) {
        if (e.dead || e.under || e.sleep || e.prop || ENEMIES[e.type].float || e.state === 'sky') continue;   // fliers pass over it
        if (thunderCellAt(s, e.x, e.y + e.r * 0.6) !== 1) continue;
        s.softHit = true;
        damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, 0, 0);
        s.softHit = false;
        if (e.dead) { if (!e.boss && !e.elite) { s.thunderKills++; st.kills++; } }
        else if (!(e.burnT > 0)) { e.burnT = C.burnFoe; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
      }
      s.dmgSrc = src;
    }
  } else st.heat = 0;
  if (st.out < 0 && st.bolts.length >= C.strikes && st.bolts.every(B => B.hit) && !F.length) {   // the fire is out: ash is left
    st.out = st.t; s.thunders++; s.thunderBest = Math.max(s.thunderBest, st.kills); if (!st.hit) s.thunderDry++;
    s.events.push('thunderout');
  }
  if (st.out >= 0 && st.t >= st.out + C.scar) s.thunder = null;
}

// «Тень по пятам»: the path the hero walked is kept a sample every `step` s; his shadow is where he was `lag` s ago, so
// it goes everywhere he went, at his pace, and stops where he stopped. It sets out (rises) `lag` s after the run starts,
// or after the clock jumped (a test or a loaded run); meeting it hurts unless he is dashing. `heelWarn`: he has stood
// still long enough that it is `warn` s from reaching him (a ring closes in at his feet, 'heelnear' once a stand)
// Испытание «Голодный край»: fullness melts a second a second; fallen foes feed it (feedHero), less as the run goes on. Empty, hunger
// bites the hero every `tick` s: straight off his health (no wound flash, no iframes: a ward or a dash can't turn it
// aside), counted in «Раны» as 'hunger'
const hungerOn = s => chMod(s, 'hunger', 0, Math.max) > 0;
// «Тяжёлая сума»: how full the pouch is (the part of the experience bar filled; 0 without the trial)
const pouchOn = s => chMod(s, 'pouch', 0, Math.max) > 0;
const pouchLoad = s => pouchOn(s) && s.xpNext > 0 ? Math.max(0, Math.min(1, s.xp / s.xpNext)) : 0;
function feedHero(s, v) {
  const C = CONFIG.hunger, was = s.full;
  s.full = Math.min(C.max, s.full + v); s.fed += s.full - was;
  if (was <= 0 && s.full > 0) s.events.push('sated');
}
function hungerSystem(s, dt) {
  if (!hungerOn(s) || s.over) return;
  const C = CONFIG.hunger, h = s.hero;
  if (s.t < C.from) return;
  const was = s.full;
  s.full = Math.max(0, s.full - dt);
  if (was >= C.warn && s.full < C.warn) s.events.push('hungerlow');
  if (s.full > 0) { s.starveT = 0; return; }
  if (was > 0) s.events.push('starving');
  if ((s.starveT -= dt) > 0) return;
  s.starveT += C.tick;
  const d = C.starve * C.tick;
  h.hp -= d; s.hurtBy.hunger = (s.hurtBy.hunger || 0) + d; s.lastHurt = 'hunger';
  s.starveDmg += d; s.starved += C.tick;
  addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: d, starve: true, t: 0, life: 0.6 });
  s.events.push('starve');
}
function heelSystem(s, dt) {
  const lag = heelLag(s);
  if (!lag) return;
  const C = CONFIG.heels, h = s.hero, tr = s.trail, last = tr[tr.length - 1];
  if (!last || last[0] > s.t || s.t - last[0] > 1) { s.trail = [[s.t, h.x, h.y]]; s.heelFrom = s.t; s.heel = null; return; }
  if (s.t - last[0] >= C.step - 1e-9) tr.push([s.t, h.x, h.y]);
  const T = s.t - lag;
  while (tr.length > 2 && tr[1][0] <= T) tr.shift();
  if (T < s.heelFrom) { s.heel = null; return; }
  const a = tr[0], b = tr[1] || a, k = b[0] > a[0] ? Math.max(0, Math.min(1, (T - a[0]) / (b[0] - a[0]))) : 0;
  const x = a[1] + (b[1] - a[1]) * k, y = a[2] + (b[2] - a[2]) * k, o = s.heel;
  const dx = o ? x - o.x : 0, moving = Math.hypot(dx, o ? y - o.y : 0) > 2 * dt;
  if (!o) s.events.push('heelrise');
  s.heel = { x, y, age: T - s.heelFrom, face: Math.abs(dx) > 1e-4 ? Math.sign(dx) : o ? o.face : 1, moving };
  const still = !h.moving && !(h.dashT > 0);
  if (!still || s.stillT < lag - C.warn) s.heelWarn = false;
  else if (!s.heelWarn) { s.heelWarn = true; s.events.push('heelnear'); }
  if (s.heel.age < C.rise || h.iframes > 0 || h.dashT > 0 || h.hp <= 0) return;
  if (Math.hypot(h.x - x, h.y - y) < C.r) {
    hurtHero(s, C.dmg, 'heels', x, y); s.heelHits++; s.events.push('heelhit');
    addFx(s, { type: 'heelhit', x: h.x, y: h.y, t: 0, life: 0.5 });
  }
}

// Испытание «Око сумрака»: now and then an eye opens on the ground round the hero and looks for him. `s.stare`: st
// 'open' → 'look' → 'shut', t how long in it, x, y its middle (it drifts after his feet while it opens), beat the beats struck,
// seen (it has caught him moving), lost (something carried or held him, so it has not really looked at him), cd s till it
// strikes again. Only his own steps count, the stick or a dash: not a slide on ice, not the wind; under Шапка-невидимка
// it does not see him at all
const stareOn = s => chMod(s, 'stare', 0, Math.max) > 0;
function stareIn(w, x, y) { const C = CONFIG.stare, q = (x - w.x) / C.r; return Math.abs(q) < 1 && Math.abs(y - w.y) < C.h * (1 - q * q); }   // between its lids
function stareSystem(s, dt) {
  const C = CONFIG.stare, h = s.hero, w = s.stare, foot = CONFIG.bog.foot, free = swapFree(s);
  if (!w) {
    if (s.t < s.stareT || !free || h.hp <= 0) return;
    s.stare = { st: 'open', t: 0, x: h.x, y: h.y + foot, beat: 0, seen: false, lost: false, cd: 0 };
    s.stareT = s.t + C.every; s.stares++;
    s.events.push('stareopen');
    return;
  }
  w.t += dt;
  if (w.st === 'open') {
    const k = Math.min(1, dt * C.follow), b = Math.min(C.beats - 1, Math.floor(w.t / C.warn * C.beats));
    w.x += (h.x - w.x) * k; w.y += (h.y + foot - w.y) * k;
    if (b > w.beat) { w.beat = b; s.events.push('starebeat'); }
    if (w.t >= C.warn) { w.st = 'look'; w.t = 0; s.events.push('starelook'); }
  } else if (w.st === 'look') {
    if (!free) w.lost = true;
    if (w.cd > 0) w.cd -= dt;
    if (free && w.t > C.grace && !(s.hatT > 0) && (h.moving || h.dashT > 0)) {
      if (!w.seen) { w.seen = true; s.stareSeen++; s.events.push('stareseen'); }
      if (!(w.cd > 0) && !(h.iframes > 0) && h.hp > 0) {
        w.cd = C.again;
        if (hurtHero(s, C.dmg + C.perMin * s.t / 60, 'stare', h.x, h.y - 40)) s.stareHits++;
        addFx(s, { type: 'starehit', x: h.x, y: h.y + foot, t: 0, life: 0.45 });
        s.events.push('starehit');
      }
    }
    if (w.t < C.look) return;
    if (!w.seen && !w.lost) stareTurn(s, w);
    w.st = 'shut'; w.t = 0; s.events.push('stareshut');
  } else if (w.t >= C.shut) s.stare = null;
}
// it has not found him: the gaze turns on whoever else is between its lids
function stareTurn(s, w) {
  const C = CONFIG.stare, src = s.dmgSrc, dmg = C.burn * enemyHpMul(s);
  let n = 0;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, w.x, w.y, C.r + 12, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0 || !stareIn(w, e.x, e.y + e.r * 0.5)) return;
    damageEnemy(s, e, dmg, 0, 0, 0);
    n++;
    if (e.dead) s.stareKills++;
    else if (!e.boss) e.dazeT = Math.max(e.dazeT || 0, C.daze);
  });
  s.dmgSrc = src;
  s.stareTurns++; s.stareFoes += n;
  addFx(s, { type: 'stareturn', x: w.x, y: w.y, n, t: 0, life: 0.5 });
  s.events.push('stareturn');
}

// Испытание «Дырявый пояс»: `s.belt` {st, t, w, i, x, y, x0, y0}: st 'slip' (the weapon dangles at the hero's hip), 'fall'
// (in the air), 'lie' (sticks in the ground), 'home' (flies back). From the fall on the weapon `w` is out of s.weapons,
// so nothing of it strikes or is drawn; `i` is the slot it goes back to. `armsOf`: all he owns, the fallen one in its slot
const beltOn = s => chMod(s, 'belt', 0, Math.max) > 0;
function armsOf(s) {
  const b = s.belt;
  if (!b || b.st === 'slip') return s.weapons;
  const a = s.weapons.slice(); a.splice(b.i, 0, b.w);
  return a;
}
// a weapon laid aside, or read from a save: what it had in the air is gone
function restWeapon(s, w) { restat(s, w); w.blades = []; w.beams = []; w.gust = null; w.sweep = null; w.hares = null; w.suns = null; w.needles = null; w.tune = null; w.smokes = null; w.luch = null; w.shades = null; w.snakes = null; w.echoes = null; w.wells = []; w.balls = null; w.hit = null; w.hx = undefined; w.vines = null; }
function beltSystem(s, dt) {
  const C = CONFIG.belt, h = s.hero;
  for (const w of s.weapons) if (w.eagerT > 0 && (w.eagerT -= dt) <= 0) { w.eagerT = 0; s.buildVersion++; s.events.push('beltend'); }
  const b = s.belt;
  if (!b) {
    if (s.t < s.beltT || !swapFree(s) || h.hp <= 0 || !s.weapons.length) return;
    let i = Math.floor(s.rng() * s.weapons.length);
    if (s.weapons.length > 1 && s.weapons[i].id === s.beltLast) i = (i + 1) % s.weapons.length;   // not the same one twice running
    s.beltLast = s.weapons[i].id;
    s.belt = { st: 'slip', t: 0, w: null, i, x: h.x, y: h.y, x0: h.x, y0: h.y, lured: 0, gaped: false };
    s.events.push('beltslip');
    return;
  }
  b.t += dt;
  if (b.st === 'slip') {
    if (b.t < C.slip || !swapFree(s)) return;
    b.w = s.weapons.splice(b.i, 1)[0]; restWeapon(s, b.w); b.w.eagerT = 0;
    b.st = 'fall'; b.t = 0; b.x0 = h.x; b.y0 = h.y; b.x = h.x - h.dirX * C.drop; b.y = h.y - h.dirY * C.drop;
    s.buildVersion++; s.belts++;
    s.events.push('beltfall');
    return;
  }
  s.beltOff += dt;
  if (b.st === 'fall') {
    if (b.t < C.fall) return;
    b.st = 'lie'; b.t = 0;
    addFx(s, { type: 'beltland', x: b.x, y: b.y, t: 0, life: 0.5 });
    s.events.push('beltland');
  } else if (b.st === 'lie') {
    s.beltMost = Math.max(s.beltMost, b.lured || 0);
    if (!b.gaped && b.lured >= 4) { b.gaped = true; s.events.push('beltgape'); }
    const dx = b.x - h.x, dy = b.y - h.y;
    if (dx * dx + dy * dy < C.reach * C.reach && h.hp > 0 && !h.fly && mortarFree(s)) beltGrab(s, b);
    else if (b.t >= (s.weapons.length ? C.wait : C.alone)) { b.st = 'home'; b.t = 0; b.x0 = b.x; b.y0 = b.y; s.events.push('beltback'); }
  } else {
    const k = Math.min(1, b.t / C.home), q = k * k;
    b.x = b.x0 + (h.x - b.x0) * q; b.y = b.y0 + (h.y - b.y0) * q;
    if (k >= 1) { s.beltHome++; beltIn(s, b); s.events.push('beltin'); }
  }
}
// back in its slot
function beltIn(s, b) {
  s.weapons.splice(b.i, 0, b.w); b.w.cd = Math.min(b.w.cd || 0, 0.2);
  s.belt = null; s.beltT = s.t + CONFIG.belt.every; s.buildVersion++;
}
// he snatches it up with a swing right round: those who gaped at it fly aside, dazed
function beltGrab(s, b) {
  const C = CONFIG.belt, src = s.dmgSrc, dmg = C.dmg * enemyHpMul(s);
  let n = 0;
  s.dmgSrc = b.w.id;
  forEnemiesNear(s, b.x, b.y, C.r, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg, dx / d, dy / d, C.kb);
    n++;
    if (e.dead) s.beltKills++;
    else if (!e.boss) e.dazeT = Math.max(e.dazeT || 0, C.daze);
  });
  s.dmgSrc = src;
  s.beltGrabs++; s.beltHits += n; b.w.eagerT = C.eager;
  addFx(s, { type: 'beltgrab', x: b.x, y: b.y, n, id: b.w.id, t: 0, life: 0.6 });
  beltIn(s, b);
  s.events.push('beltgrab');
}

// Испытание «Спящий великан»: `s.giant` {st, t, a, k, x, y, set, n}: st 'warn' (he groans; `a` is the way the ground will lean, x, y
// a point of the gully's middle line, `set` once it follows the hero no more), 'lean', 'doze' (he has settled, the rollers lie dazed).
// `s.leanX/Y`: the slope just now, 0..1 along `a`; the hero's step adds it. A foe that has lost its feet has `rollV` > 0, its speed,
// and `rollA`, how far it has turned over; the hero, `h.tumT` s left to roll and `h.tumA`
const giantOn = s => chMod(s, 'giant', 0, Math.max) > 0;
const rollable = d => !(d.float || d.wobble || d.ghost || d.dive || d.chain || d.song || d.elk || d.thief || d.egg || d.final || d.latch || d.rides || d.moth || d.gaggle || d.plague || d.jab || d.rank || d.mime || d.stove);
const rollFit = o => quiltFit(o) && !o.elite && !o.state && !(o.huskTo > 0) && !(o.trapT > 0) && !(o.swimT > 0) && !(o.jigT > 0) && !(o.gazeT > 0) && rollable(ENEMIES[o.type]);
// how far down the slope from the hero the screen reaches
function leanReach(s, ux, uy) { return Math.min(s.view.w / 2 / Math.max(0.001, Math.abs(ux)), s.view.h / 2 / Math.max(0.001, Math.abs(uy))); }
function giantSystem(s, dt) {
  const C = CONFIG.giant, h = s.hero, G = s.giant;
  if (!G) {
    if (s.t < s.giantT || !swapFree(s) || h.hp <= 0) return;
    s.giant = { st: 'warn', t: 0, a: Math.floor(s.rng() * 8) * Math.PI / 4, k: 0, x: h.x, y: h.y, set: false, n: 0 };
    s.giantN++; s.events.push('giantup');
    return;
  }
  G.t += dt;
  if (G.st === 'warn') {
    if (!G.set) {
      G.x = h.x; G.y = h.y;
      if (G.t >= C.warn - C.set) { G.set = true; s.events.push('giantset'); }
    }
    if (G.t >= C.warn) { G.st = 'lean'; G.t = 0; s.events.push('giantlean'); }
    return;
  }
  if (G.st === 'doze') {
    if (G.t >= C.doze) { s.giant = null; s.giantT = s.t + C.every; addFx(s, { type: 'giantzz', x: h.x, y: h.y, t: 0, life: 2.2 }); s.events.push('giantsnore'); }
    return;
  }
  const ux = Math.cos(G.a), uy = Math.sin(G.a), end = G.t >= C.lean, k = end ? 0 : Math.min(1, G.t / C.ramp, (C.lean - G.t) / C.ramp + 0.25);
  G.k = k; s.leanX = ux * k; s.leanY = uy * k;
  if (end) {   // he lies still again: the thump lays out all who rolled
    let n = 0;
    for (const e of s.enemies) if (e.rollV > 0) { e.rollV = 0; if (e.dead) continue; n++; e.dazeT = Math.max(e.dazeT || 0, C.daze); e.rileT = C.daze + C.madT; e.kbx = e.kby = 0; }
    G.st = 'doze'; G.t = 0; s.giantBest = Math.max(s.giantBest, n);
    addFx(s, { type: 'giantthud', x: h.x, y: h.y, a: G.a, t: 0, life: 0.9 });
    s.events.push('giantthud');
    return;
  }
  const E = leanReach(s, ux, uy) - C.edge;
  const slide = (o, v) => {   // a loose thing rolls down and into the gully, no further than the rim of the screen
    if ((o.x - h.x) * ux + (o.y - h.y) * uy >= E) return;
    const la = (o.x - G.x) * -uy + (o.y - G.y) * ux, m = Math.abs(la) > C.half * 0.6 ? -Math.sign(la) * Math.min(C.drawMax, Math.abs(la) * C.draw) * 0.6 : 0;
    o.x += (ux * v - uy * m) * k * dt; o.y += (uy * v + ux * m) * k * dt;
  };
  for (const g of s.gems) if (!g.mag) slide(g, C.gem);
  for (const p of s.pickups) if (!p.mag && p.kind !== 'chest') slide(p, C.loot);
  if (s.freezeT > 0) return;
  let n = 0;
  for (const e of s.enemies) {
    if (e.dead) continue;
    if (e.rollV > 0) { n++; continue; }
    const d = ENEMIES[e.type];
    if (e.r <= C.big && rollFit(e) && (e.x - h.x) * ux + (e.y - h.y) * uy < 0) {   // those above him lose their feet, those below climb on
      if (G.t < C.trip * (e.phase * 7 % 1)) continue;
      e.rollV = 1; e.rollA = 0; G.n++; s.giantRolled++; n++;
    } else if (!e.boss && !e.prop && !e.sleep && !e.under && !e.blink && !e.ride && !(e.riseT > 0) && !e.hurl && !e.lasso && !e.bub && !(d.float || d.wobble || d.ghost || d.dive || d.chain || d.song || d.egg || d.thief)) { e.x += s.leanX * C.heavy * dt; e.y += s.leanY * C.heavy * dt; }
  }
  if (n >= 3 && s.t - s.giantSnd >= 0.5) { s.giantSnd = s.t; s.events.push('giantroll'); }
}
// a foe head over heels: down the slope and into its own place in the gully's width
function giantRoll(s, e, dt) {
  const C = CONFIG.giant, h = s.hero, G = s.giant;
  if (!G || G.st !== 'lean' || e.trapT > 0 || e.swimT > 0) { e.rollV = 0; return [0, 0]; }
  const ux = Math.cos(G.a), uy = Math.sin(G.a), far = (e.x - h.x) * ux + (e.y - h.y) * uy > C.past * (e.phase * 11 % 1);
  const v = far ? 1 : C.roll * G.k * (1 - C.spread / 2 + C.spread * (e.phase * 3 % 1));
  e.rollV = Math.max(1, e.rollV + (v - e.rollV) * Math.min(1, dt * (far ? 12 : C.gather)));
  if (e.rollV > 4) e.rollA += e.rollV * dt / (e.r * 1.2) * (ux < -0.1 ? -1 : 1);
  const la = (e.x - G.x) * -uy + (e.y - G.y) * ux - (e.phase * 5 % 1 * 2 - 1) * C.half * 0.8, m = far ? 0 : -Math.sign(la) * Math.min(C.drawMax, Math.abs(la) * C.draw) * Math.min(1, e.rollV / 30);
  return [ux * e.rollV - uy * m, uy * e.rollV + ux * m];
}
// a roller has run into the hero: off his feet, down the gully with it
function giantKnock(s, e) {
  const C = CONFIG.giant, h = s.hero;
  s.giantBumps++; s.events.push('giantbump');
  if (h.hp <= 0 || !swapFree(s) || h.dashT > 0) return;
  h.tumT = C.tumble; h.tumA = 0; h.iframes = Math.max(h.iframes, C.grace); h.snareT = 0; h.vx = h.vy = 0;
}

// Испытание «Чёт и нечет»: `s.odd` {st, t, a, b, k, more, warn, beat, hit}: st 'roll' (the dice `a` and `b` tumble), 'warn' (the
// tiles of kind `k` light up, `warn` s of it), 'burn'; k 0 the suns, 1 the moons; `more`: a double, the moons burn next; `hit`: he
// has been burnt by this fire
const oddOn = s => chMod(s, 'odd', 0, Math.max) > 0;
function oddCell(x, y) { const [w, h] = CONFIG.odd.cell; return (Math.floor(x / w) + Math.floor(y / h)) & 1; }   // 0 a sun, 1 a moon
function oddDeep(x, y) {   // how far it is to the nearest rim of the tile
  const [w, h] = CONFIG.odd.cell, u = x - Math.floor(x / w) * w, v = y - Math.floor(y / h) * h;
  return Math.min(u, w - u, v, h - v);
}
function oddSystem(s, dt) {
  const C = CONFIG.odd, h = s.hero, w = s.odd, late = Math.min(1, s.t / C.late);
  if (!w) {
    if (s.t < s.oddT || !swapFree(s) || h.hp <= 0) return;
    const a = 1 + Math.floor(s.rng() * 6), b = 1 + Math.floor(s.rng() * 6);
    s.odd = { st: 'roll', t: 0, a, b, k: (a + b) & 1, more: a === b, warn: C.warn + (C.warnLate - C.warn) * late, beat: 0, hit: false };
    s.oddN++;
    s.events.push('oddroll');
    return;
  }
  w.t += dt;
  if (w.st === 'roll') {
    if (w.t < C.roll) return;
    w.st = 'warn'; w.t = 0; if (w.more) s.oddPairs++;
    s.events.push(w.more ? 'oddpair' : w.k ? 'oddmoon' : 'oddsun');
  } else if (w.st === 'warn') {
    const b = Math.min(2, Math.floor(w.t / w.warn * 3));
    if (b > w.beat) { w.beat = b; s.events.push('oddbeat' + b); }
    if (w.t >= w.warn) oddFire(s, w);
  } else {
    const y = h.y + CONFIG.bog.foot;
    if (!w.hit && swapFree(s) && !(h.iframes > 0) && !(h.dashT > 0) && h.hp > 0 && oddCell(h.x, y) === w.k && oddDeep(h.x, y) > C.edge) {
      w.hit = true;
      if (hurtHero(s, C.dmg + C.perMin * s.t / 60, 'odd')) s.oddHits++;
      addFx(s, { type: 'oddhit', x: h.x, y, k: w.k, t: 0, life: 0.5 });
      s.events.push('oddhit');
    }
    if (w.t < C.burn) return;
    if (w.more) { w.more = false; w.k = 1; w.st = 'warn'; w.t = 0; w.warn = C.second; w.beat = 0; w.hit = false; s.events.push('oddmoon'); }
    else { s.odd = null; s.oddT = s.t + C.every + (C.everyLate - C.every) * late; }
  }
}
// the tiles flare up: every foe in sight that stands on one is burnt
function oddFire(s, w) {
  const C = CONFIG.odd, h = s.hero, src = s.dmgSrc, W = s.view.w / 2 + C.pad, H = s.view.h / 2 + C.pad;
  let n = 0;
  w.st = 'burn'; w.t = 0; s.oddFires++;
  if (w.k) s.oddMoon = s.t; else s.oddSun = s.t;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (let i = 0, m = s.enemies.length; i < m; i++) {
    const e = s.enemies[i];
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0 || Math.abs(e.x - h.x) > W || Math.abs(e.y - h.y) > H || oddCell(e.x, e.y + e.r * 0.5) !== w.k) continue;
    s.pureHit = true;
    damageEnemy(s, e, e.maxHp * (e.boss ? C.boss : e.elite ? C.elite : C.foe), 0, 0, 0);
    n++;
    if (e.dead) s.oddKills++;
    else if (!e.boss) { e.dazeT = Math.max(e.dazeT || 0, C.hop); e.hotT = C.hop + C.hot; e.hotK = w.k; }
  }
  s.dmgSrc = src;
  s.oddFoes += n; s.oddBest = Math.max(s.oddBest, n);
  s.events.push(w.k ? 'oddburn1' : 'oddburn0');
}

// Испытание «Душа нараспашку»: `s.apart` {st, t, side, x, y, marks, got, all, tick, soul}: st 'open' (his breast opens), 'out' (the soul
// is his reflection in the line at `x`, on its `side`); `marks`: the sparks {a, b, at}, `a` from the line, `b` from the height `y`, `at` when
// it was taken (0: it lies there yet); `got` of them, `all` when the last was; `tick` s till the next bite of the cold; `soul` {x, y}
const apartOn = s => chMod(s, 'apart', 0, Math.max) > 0;
const apartBiter = e => e.dmg > 0 && !e.dead && !e.prop && !e.sleep && !e.illusion && !e.calm && !e.thrall && !e.hurl && !e.blink && !(e.riseT > 0) && !(e.downT > 0) && !lapBusy(e);   // who can bite it
function apartSystem(s, dt) {
  const C = CONFIG.apart, h = s.hero, w = s.apart;
  if (!w) {
    if (s.t < s.apartT || !swapFree(s) || h.hp <= 0) return;
    s.apart = { st: 'open', t: 0, side: s.rng() < 0.5 ? -1 : 1, x: h.x, y: h.y, marks: [], got: 0, all: 0, tick: 0, soul: { x: h.x, y: h.y, lureR: 0, pull: 1, lured: 0 } };
    s.events.push('aptopen');
    return;
  }
  const o = w.soul;
  w.t += dt;
  if (w.st === 'open') {
    o.x = h.x; o.y = h.y;
    if (w.t < C.open || !swapFree(s)) return;
    w.st = 'out'; w.t = 0; w.x = h.x + w.side * C.line; w.y = h.y;
    for (let i = 0; i < C.n; i++) w.marks.push({ a: C.near + s.rng() * (C.far - C.near), b: (i - (C.n - 1) / 2) * C.step + (s.rng() * 2 - 1) * C.sway, at: 0 });
    s.apartN++; s.apartLack = C.n; recalcStats(s);
    s.events.push('aptout');
    return;
  }
  s.apartTime += dt;
  if (h.fly || s.swap || !mortarFree(s) || h.hp <= 0) { apartBack(s); return; }   // he is carried off: it hurries back into him, whole
  if ((w.x - h.x) * w.side > C.rope) w.x = h.x + w.side * C.rope;   // the line and the sparks come along with him
  w.y = Math.max(h.y - C.tall, Math.min(h.y + C.tall, w.y));
  const q = Math.min(1, w.t / C.out), k = q * q * (3 - 2 * q);
  o.x = h.x + 2 * (w.x - h.x) * k; o.y = h.y;
  if (q < 1) return;
  for (const m of w.marks) {
    if (m.at || Math.hypot(w.x + w.side * m.a - o.x, w.y + m.b - o.y) > C.get) continue;
    m.at = s.t; s.apartSparks++; s.apartLack = Math.max(0, s.apartLack - 1); recalcStats(s);
    addFx(s, { type: 'aptget', x: o.x, y: o.y, k: w.marks.indexOf(m), t: 0, life: 0.45 });
    s.events.push('aptspark' + Math.min(2, w.got));
    if (++w.got === C.n) { w.all = s.t; s.events.push('aptready'); }
  }
  if (h.iframes <= 0) {
    let by = null;
    forEnemiesNear(s, o.x, o.y, C.touch + 20, e => { if (!by && apartBiter(e) && Math.hypot(e.x - o.x, e.y - o.y) < e.r + C.touch) by = e; });
    if (by && hurtHero(s, by.dmg * C.bite, by.type, h.x + (o.x - by.x), h.y + by.y - o.y)) {
      s.apartBites++;
      addFx(s, { type: 'aptbite', x: o.x, y: o.y, t: 0, life: 0.4 });
      s.events.push('aptbite');
    }
  }
  if (w.t > C.cold && (w.tick -= dt) <= 0) {
    const d = Math.max(1, Math.round(h.maxHp * C.chill));
    w.tick += C.tick;
    h.hp -= d; s.hurtBy.apart = (s.hurtBy.apart || 0) + d; s.lastHurt = 'apart'; s.apartCold += d;
    addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: d, starve: true, t: 0, life: 0.6 });
    s.events.push('aptcold');
  }
  if ((w.x - h.x) * w.side <= C.join && h.hp > 0) apartHome(s, w);
}
function apartBack(s) {
  s.apart = null; s.apartT = s.t + CONFIG.apart.every; s.apartLack = 0; recalcStats(s);
  s.events.push('aptback');
}
function apartHome(s, w) {   // the two are one again
  const C = CONFIG.apart, h = s.hero, full = w.got === C.n, src = s.dmgSrc, dmg = C.dmg * enemyHpMul(s);
  s.apart = null; s.apartT = s.t + C.every;
  addFx(s, { type: 'apthome', x: h.x, y: h.y, n: w.got, k: full ? 1 : 0, t: 0, life: full ? 0.9 : 0.6 });
  s.events.push(full ? 'apthome' : 'apthalf');
  if (!full) { s.apartHalf++; return; }
  s.apartFull++;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, h.x, h.y, C.r, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg, dx / d, dy / d, C.kb);
    s.apartHits++;
    if (e.dead) s.apartKills++;
    else if (!e.boss) e.dazeT = Math.max(e.dazeT || 0, C.daze);
  });
  s.dmgSrc = src;
}

// Испытание «Тесный круг»: the dusk closes round the spot where the run began. The next ring shows `warn` s ahead
// ('closewarn'), then the dusk closes to it ('closeshrink' … 'closed'). Outside the ring the hero burns, a blow every
// `tick` s once he has stayed out `grace` s (a graze of the rim while dodging costs nothing)
function closingSystem(s, dt) {
  if (!closingOn(s)) return;
  const C = CONFIG.closing, h = s.hero, R = closeRing(s.t), st = R.next ? R.next.i * 2 + (R.next.warn ? 1 : 2) : null;
  if (st !== s.closeStep) {
    if (st !== null) s.events.push(st % 2 ? 'closewarn' : 'closeshrink');
    else if (s.closeStep !== null && s.closeStep !== undefined) s.events.push('closed');
    s.closeStep = st;
  }
  s.closeR = R.r;
  const dx = h.x - s.closeX, dy = h.y - s.closeY, d = Math.hypot(dx, dy);
  s.closeOut = d > R.r;
  if (!s.closeOut || h.hp <= 0) { s.closeOutRun = 0; return; }
  s.closeOutT += dt; s.closeOutRun += dt;
  if (s.closeOutRun < C.grace || s.t - s.closeBurnAt < C.tick - 1e-9 || h.iframes > 0) return;   // a graze of the rim is let off
  s.closeBurnAt = s.t;
  const o = R.r / (d || 1);   // traced to the ring's edge, where the dusk reaches in from
  hurtHero(s, C.dmg + C.perMin * s.t / 60, 'closing', s.closeX + dx * o, s.closeY + dy * o);
  s.closeBurns++; s.events.push('closeburn');
  addFx(s, { type: 'closeburn', x: h.x, y: h.y, t: 0, life: 0.45 });
}

// Огненный дождь (maps with `meteors`): a shower of burning stones every CONFIG.meteor.every seconds.
// Each stone marks its spot first; about half aim where the hero is heading. Not during the Dusk Lord's finale.
function meteorSystem(s, dt) {
  const M = CONFIG.meteor, h = s.hero;
  if (!s.raining && s.t >= s.rainT) {
    s.rainT = s.t + M.every;
    if (s.finale && !s.endless) return;
    s.raining = true; s.rainEnd = s.t + M.dur; s.rainAcc = 0.6; s.rainHit = false;
    s.events.push('rain');
  }
  if (!s.raining) return;
  if (s.t >= s.rainEnd) {
    s.raining = false; s.rains++;
    if (!s.rainHit) s.rainsDry++;
    s.events.push('rainend');
    return;
  }
  s.rainAcc += dt * M.rate;
  while (s.rainAcc >= 1) {
    s.rainAcc -= 1;
    let x, y;
    const fy = h.y + CONFIG.bog.foot;   // stones land where the feet are
    if (s.rng() < M.aim) {
      const go = h.moving ? CONFIG.hero.speed * s.stats.speed * M.lead : 0;
      x = h.x + h.dirX * go + (s.rng() - 0.5) * 18; y = fy + h.dirY * go + (s.rng() - 0.5) * 12;
    } else {
      const a = s.rng() * Math.PI * 2, d = 18 + s.rng() * M.spread;
      x = h.x + Math.cos(a) * d; y = fy + Math.sin(a) * d * 0.8;
    }
    s.hazards.push({ kind: 'meteor', x, y, vx: 0, vy: 0, r: M.r, dmg: M.hurt, t: 0, life: M.fall, seed: s.rng() });
  }
}

// a stone lands: hurts whoever stands inside the marked oval, then smoulders
function meteorLand(s, z) {
  const M = CONFIG.meteor, h = s.hero;
  const dx = (h.x - z.x) / (z.r + h.r * 0.5), dy = (h.y + CONFIG.bog.foot - z.y) / ((z.r + h.r * 0.5) * 0.62);
  if (dx * dx + dy * dy < 1 && h.iframes <= 0) { hurtHero(s, drakeShell(s, z.dmg), 'meteor'); s.rainHit = true; }
  const src = s.dmgSrc;
  s.dmgSrc = null;                              // not a weapon: stays out of the damage report
  forEnemiesNear(s, z.x, z.y, z.r, e => {
    const q = Math.hypot(e.x - z.x, e.y - z.y) || 1;
    damageEnemy(s, e, M.foe, (e.x - z.x) / q, (e.y - z.y) / q, 70);
  });
  s.dmgSrc = src;
  s.hazards.push({ kind: 'ember', x: z.x, y: z.y, vx: 0, vy: 0, r: M.ember.r, dmg: M.ember.dmg, t: 0, life: M.ember.life, seed: z.seed, by: 'meteor' });
  addFx(s, { type: 'ring', x: z.x, y: z.y, r: z.r * 1.1, c: '#ffa030', t: 0, life: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + z.seed * 6, v = 30 + s.rng() * 40;
    addFx(s, { type: 'spark', x: z.x, y: z.y - 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 35, c: i % 2 ? '#ffa030' : '#ffe890', t: 0, life: 0.45 + s.rng() * 0.3 });
  }
  s.events.push(Math.hypot(h.x - z.x, h.y - z.y) < M.near ? 'meteornear' : 'meteor');
}

// Обвал (maps with `cavein`): the roof cracks over where the hero is heading, then comes down on whoever is still there
// and leaves a heap of rock to go round. Not during the Dusk Lord's finale.
function caveSystem(s, dt) {
  const C = CONFIG.cavein, h = s.hero;
  if (s.mounds.length) {
    for (const m of s.mounds) m.t += dt;
    if (s.mounds.some(m => m.t >= m.life)) s.mounds = s.mounds.filter(m => m.t < m.life);
  }
  if (!s.cave && s.t >= s.caveT) {
    s.caveT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const go = h.moving ? CONFIG.hero.speed * s.stats.speed * C.lead : 0, a = s.rng() * Math.PI * 2, o = s.rng() * C.off;
    s.cave = { x: h.x + h.dirX * go + Math.cos(a) * o, y: h.y + CONFIG.bog.foot + h.dirY * go + Math.sin(a) * o * C.squash, r: C.r, t: 0, life: C.warn, seed: s.rng() };
    s.events.push('caveup');
  }
  const c = s.cave;
  if (!c) return;
  c.t += dt;
  if (c.t >= c.life) { s.cave = null; caveLand(s, c); }
}

// the roof comes down: hurts the hero and crushes the foes inside the oval, then the heap settles there
function caveLand(s, c) {
  const C = CONFIG.cavein, h = s.hero;
  const inside = (x, y, pad) => { const dx = (x - c.x) / (c.r + pad), dy = (y - c.y) / ((c.r + pad) * C.squash); return dx * dx + dy * dy < 1; };
  if (inside(h.x, h.y + CONFIG.bog.foot, h.r * 0.5) && h.iframes <= 0) { hurtHero(s, C.hurt, 'cavein'); s.caveHits++; }
  const k0 = s.kills, src = s.dmgSrc;
  s.dmgSrc = null;                              // not a weapon: stays out of the damage report
  forEnemiesNear(s, c.x, c.y, c.r, e => {
    if (!inside(e.x, e.y, e.r * 0.5)) return;
    const q = Math.hypot(e.x - c.x, e.y - c.y) || 1;
    damageEnemy(s, e, C.foe, (e.x - c.x) / q, (e.y - c.y) / q, 90);
  });
  s.dmgSrc = src;
  s.caves++; s.caveEv = s.kills - k0; s.caveKills += s.caveEv; s.caveBest = Math.max(s.caveBest, s.caveEv);
  s.mounds.push({ x: c.x, y: c.y, r: C.mound.r, t: 0, life: C.mound.life, seed: c.seed });
  addFx(s, { type: 'ring', x: c.x, y: c.y, r: c.r * 1.05, c: '#c8b8e8', t: 0, life: 0.5 });
  for (let i = 0; i < 10; i++) {   // a cloud of dust over the whole oval
    const a = i / 10 * Math.PI * 2 + c.seed * 6, d = c.r * (0.25 + 0.6 * ((i * 7) % 10) / 10);
    addFx(s, { type: 'puff', x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * C.squash, r: 7 + (i % 3) * 2, t: 0, life: 0.6 + (i % 4) * 0.1 });
  }
  for (let i = 0; i < 10; i++) {   // and chips of rock and crystal flying off the heap
    const a = i / 10 * Math.PI * 2 + c.seed * 3, v = 40 + s.rng() * 50;
    addFx(s, { type: 'spark', x: c.x, y: c.y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 40, c: i % 3 ? '#6a6480' : '#c8a8ff', t: 0, life: 0.5 + s.rng() * 0.3 });
  }
  s.events.push(Math.hypot(h.x - c.x, h.y - c.y) < C.near ? 'cavein' : 'caveinfar');
}

// Гремучий газ (maps with `gas`): clouds of firedamp seep up round the hero and drift. A blow on a foe standing in
// one lights it (gasSpark, from damageEnemy); the flame runs through it and it bursts (gasBoom). Not during the finale.
function gasInside(c, x, y, pad) {
  const C = CONFIG.gas, R = c.r * C.reach + pad, dx = (x - c.x) / R, dy = (y - c.y) / (R * C.squash);
  return dx * dx + dy * dy < 1;
}
function gasSystem(s, dt) {
  const C = CONFIG.gas, h = s.hero;
  if (s.t >= s.gasT) {
    s.gasT = s.t + C.every;
    if (!(s.finale && !s.endless)) {
      const a0 = s.rng() * Math.PI * 2, fy = h.y + CONFIG.bog.foot;
      for (let i = 0; i < C.n; i++) {
        let x = 0, y = 0;
        for (let k = 0; k < 6; k++) {   // spread round the hero, clear of the other clouds
          const a = a0 + (i + s.rng() * 0.6 - 0.3) * Math.PI * 2 / C.n, d = C.dist[0] + s.rng() * (C.dist[1] - C.dist[0]);
          x = h.x + Math.cos(a) * d; y = fy + Math.sin(a) * d * C.squash;
          if (!s.gas.some(o => Math.hypot(o.x - x, (o.y - y) / C.squash) < C.gap)) break;
        }
        const da = s.rng() * Math.PI * 2;
        s.gas.push({ id: ++s.gasN, x, y, r: C.r, t: 0, life: C.life, vx: Math.cos(da) * C.drift, vy: Math.sin(da) * C.drift * C.squash, lit: false, fuse: 0, sx: x, sy: y, seed: s.rng() });
      }
      s.gasUps++;
      s.events.push('gasup');
    }
  }
  if (!s.gas.length) return;
  for (const c of s.gas) {
    c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.lit) c.fuse -= dt;
  }
  for (const c of s.gas.slice()) if (c.lit && c.fuse <= 0) gasBoom(s, c);
  if (s.gas.some(c => c.t >= c.life && !c.lit)) s.gas = s.gas.filter(c => c.t < c.life || c.lit);
}
// a blow lands on a foe: a cloud it stands in catches (once grown in, not while thinning away)
function gasSpark(s, e) {
  const C = CONFIG.gas;
  for (const c of s.gas) {
    if (c.lit || c.t < C.rise * 0.5 || c.t > c.life - C.fade * 0.5 || !gasInside(c, e.x, e.y, 0)) continue;
    c.lit = true; c.fuse = c.fuse0 = C.fuse; c.sx = e.x; c.sy = e.y;
    s.events.push('gaslit');
  }
}
// the burst: hurts the hero if he is still inside, throws out and wounds every foe in it, lights the clouds it touches
function gasBoom(s, c) {
  const C = CONFIG.gas, h = s.hero;
  s.gas = s.gas.filter(o => o !== c);
  if (gasInside(c, h.x, h.y + CONFIG.bog.foot, h.r * 0.5) && h.iframes <= 0 && !(h.dashT > 0)) { hurtHero(s, C.hurt, 'gas'); s.gasHits++; s.events.push('gashit'); }
  const k0 = s.kills, src = s.dmgSrc;
  s.dmgSrc = null;                              // not a weapon: stays out of the damage report
  forEnemiesNear(s, c.x, c.y, c.r * C.reach + 8, e => {
    if (!gasInside(c, e.x, e.y, e.r * 0.5)) return;
    const q = Math.hypot(e.x - c.x, e.y - c.y) || 1;
    damageEnemy(s, e, C.foe, (e.x - c.x) / q, (e.y - c.y) / q, C.kb);
  });
  s.dmgSrc = src;
  for (const o of s.gas) if (!o.lit && Math.hypot(o.x - c.x, (o.y - c.y) / C.squash) < (o.r + c.r) * 0.95) {   // the fire leaps on
    const q = c.r / (o.r + c.r);
    o.lit = true; o.fuse = o.fuse0 = C.chain; o.sx = c.x + (o.x - c.x) * q; o.sy = c.y + (o.y - c.y) * q;
  }
  s.gasBooms++; s.gasEv = s.kills - k0; s.gasKills += s.gasEv; s.gasBest = Math.max(s.gasBest, s.gasEv);
  addFx(s, { type: 'gasboom', x: c.x, y: c.y, r: c.r * C.reach, seed: c.seed, t: 0, life: 0.55 });
  for (let i = 0; i < 8; i++) {   // smoke rolling off it
    const a = i / 8 * Math.PI * 2 + c.seed * 6, d = c.r * (0.3 + 0.5 * ((i * 5) % 8) / 8);
    addFx(s, { type: 'puff', x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * C.squash, r: 6 + (i % 3) * 2, t: 0, life: 0.7 + (i % 4) * 0.1, smoke: true });
  }
  for (let i = 0; i < 12; i++) {   // and burning flecks flung out
    const a = i / 12 * Math.PI * 2 + c.seed * 3, v = 50 + ((i * 7) % 12) * 5;
    addFx(s, { type: 'spark', x: c.x, y: c.y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, c: i % 3 ? '#ffb040' : '#fff0a0', t: 0, life: 0.45 + ((i * 3) % 5) * 0.06 });
  }
  s.events.push(Math.hypot(h.x - c.x, h.y + CONFIG.bog.foot - c.y) < C.near ? 'gasboom' : 'gasboomfar');
}

// Самоцветная жила (maps with `vein`): a crystal vein pushes up out of the floor near the hero. It is solid; it lies in the
// grid beside the lanterns, so a weapon's blow knocks a crystal out of it (one every `rest` s), and so does the hero
// standing against it, one every `dig` s. The last crystal is its heart. After `life` s it sinks with what is left
function veinIn(v, x, y, pad) { const C = CONFIG.vein; return Math.hypot(x - v.x, (y - v.y) / C.squash) < C.r + pad; }
function veinPush(s, o, foot, pad) {
  const v = s.vein, C = CONFIG.vein;
  if (!v || v.dead || v.t < C.rise * 0.5) return false;
  const R = C.r + pad, dx = o.x - v.x, dy = (o.y + foot - v.y) / C.squash, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return false;
  if (d2 < 1e-6) { o.x = v.x + R; return true; }
  const k = R / Math.sqrt(d2);
  o.x = v.x + dx * k; o.y = v.y - foot + dy * k * C.squash;
  return true;
}
function veinChip(s, v, how) {   // `how`: 'hit' (a weapon's blow) or 'dig' (the hero against it)
  const C = CONFIG.vein;
  if (v.dead || v.left <= 0 || v.t < C.rise) return;
  if (how === 'hit') { if (s.t - v.restAt < C.rest) return; v.restAt = s.t; }
  v.left--; v.chips++; s.veinChips++;
  if (how === 'dig') s.veinDug++;
  const heart = v.left === 0, base = Math.max(1, Math.round(CONFIG.xpForLevel(s.level) * C.xp)), val = heart ? base * C.heart : base;
  const u = k => bogHash(s.bogSeed, 3100 + v.n * 61 + v.chips, k), a = u(0) * Math.PI * 2, d = C.r + C.fling[0] + u(1) * (C.fling[1] - C.fling[0]);
  const gx = v.x + Math.cos(a) * d, gy = v.y + Math.sin(a) * d * C.squash;
  dropGem(s, gx, gy, val); s.veinXp += val;
  addFx(s, { type: 'veinchip', x: v.x, y: v.y, tx: gx, ty: gy, heart, dig: how === 'dig', t: 0, life: heart ? 0.6 : 0.35 });
  if (heart) {   // its heart out: the vein crumbles
    v.dead = true; v.end = 'done'; s.veinDone++; s.veinBest = Math.max(s.veinBest, v.chips);
    addFx(s, { type: 'veinheart', x: v.x, y: v.y, seed: v.seed, t: 0, life: C.sink });
    s.events.push('veinheart');
  } else s.events.push('veinchip');
}
function veinSystem(s, dt) {
  const C = CONFIG.vein, h = s.hero, foot = CONFIG.bog.foot;
  if (s.t >= s.veinT) {
    s.veinT = s.t + C.every;
    if (!(s.finale && !s.endless) && !s.vein) {
      const n = ++s.veinN;
      let x = h.x, y = h.y + foot;
      for (let j = 0; j < 6; j++) {   // a spot clear of fallen rock
        const u = k => bogHash(s.bogSeed, 3000 + n * 7 + j, k), a = u(0) * Math.PI * 2, d = C.dist[0] + u(1) * (C.dist[1] - C.dist[0]);
        x = h.x + Math.cos(a) * d; y = h.y + foot + Math.sin(a) * d * C.squash;
        if (!s.mounds.some(m => Math.hypot(x - m.x, (y - m.y) / C.squash) < m.r + C.r + 8)) break;
      }
      s.vein = { id: s.nextId++, prop: true, vein: true, n, x, y, r: C.r, t: 0, left: C.n, chips: 0, restAt: -1e9, digT: 0, digging: false, end: null, endT: 0, dead: false, hid: true, seed: bogHash(s.bogSeed, 3000 + n * 7, 5) };
      addFx(s, { type: 'veinrise', x, y, seed: s.vein.seed, t: 0, life: C.rise + 0.5 });
      s.events.push('veinup');
    }
  }
  const v = s.vein;
  if (!v) return;
  v.t += dt; v.hid = v.t < C.rise * 0.5;   // not in the grid till it is half out of the floor
  if (v.end) { if ((v.endT += dt) >= C.sink) s.vein = null; return; }
  if (v.t >= C.life) {   // it sinks back with what is left in it
    v.dead = true; v.end = 'sink'; s.veinLost += v.left; s.veinBest = Math.max(s.veinBest, v.chips);
    addFx(s, { type: 'veinsink', x: v.x, y: v.y, t: 0, life: C.sink });
    s.events.push('veingone');
    return;
  }
  v.digging = v.t >= C.rise && h.hp > 0 && !s.over && !(h.dashT > 0) && !h.fly && veinIn(v, h.x, h.y + foot, h.r + C.reach);
  if (v.digging) { if ((v.digT += dt) >= C.dig) { v.digT -= C.dig; veinChip(s, v, 'dig'); } }
  else v.digT = 0;
}
// Старая штольня (maps with `shaft`): two old shaft mouths break open, one near the hero, the other well beyond it, away
// from the crowd round him. A hero whose feet reach a mouth drops in and runs underground to the other (out of reach of
// every blow, the stick and the dash waiting), climbs out beyond it and rock bursts out after him. Placed by a hash of the
// run's seed, not s.rng: a run that never steps in plays as before
function shaftIn(x0, y0, x, y, pad) { const C = CONFIG.shaft; return Math.hypot(x - x0, (y - y0) / C.squash) < C.r + pad; }
function shaftFall(s, m) {   // the timbers give and both mouths fall in
  m.end = true; m.endT = 0;
  if (!m.trips) s.shaftUnused++;
  addFx(s, { type: 'shaftfall', x: m.ax, y: m.ay, seed: m.seed, t: 0, life: CONFIG.shaft.fall + 0.4 });
  addFx(s, { type: 'shaftfall', x: m.bx, y: m.by, seed: (m.seed + 0.5) % 1, t: 0, life: CONFIG.shaft.fall + 0.4 });
  s.events.push('shaftfall');
}
function shaftBurst(s, m, x, y) {   // rock bursts out of the mouth he climbed from: every foe near it struck and thrown off
  const C = CONFIG.shaft, cx = x, cy = y - CONFIG.bog.foot, hit = [];
  forEnemiesNear(s, cx, cy, C.burst, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && !e.blink) hit.push(e); });
  const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of hit) {
    const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
    s.shaftHits++;
    if (e.dead) s.shaftKills++;
  }
  s.dmgSrc = src;
  addFx(s, { type: 'shaftburst', x, y, seed: (m.seed + m.trips * 0.37) % 1, t: 0, life: 0.6 });
}
function shaftSystem(s, dt) {
  const C = CONFIG.shaft, h = s.hero, foot = CONFIG.bog.foot;
  if (s.t >= s.shaftT) {
    s.shaftT = s.t + C.every;
    if (!(s.finale && !s.endless) && !s.shaft) {
      const n = ++s.shaftN, u = j => bogHash(s.bogSeed, 3400 + n * 11, j);
      let cx = 0, cy = 0, k = 0;   // the far mouth lies the way from the middle of the crowd to the hero, turned a little
      forEnemiesNear(s, h.x, h.y, C.crowd, e => { if (!e.prop && !e.sleep) { cx += e.x; cy += e.y; k++; } });
      const away = k && Math.hypot(h.x - cx / k, h.y - cy / k) > 1 ? Math.atan2(h.y - cy / k, h.x - cx / k) : u(0) * Math.PI * 2;
      const a0 = u(1) * Math.PI * 2, d0 = C.near[0] + u(2) * (C.near[1] - C.near[0]);
      const ax = h.x + Math.cos(a0) * d0, ay = h.y + foot + Math.sin(a0) * d0 * C.squash;
      const a1 = away + (u(3) - 0.5) * 2 * C.turn, d1 = C.far[0] + u(4) * (C.far[1] - C.far[0]);
      s.shaft = { n, ax, ay, bx: ax + Math.cos(a1) * d1, by: ay + Math.sin(a1) * d1, t: 0, trips: 0, ride: null, cd: 0, end: false, endT: 0, seed: u(5) };
      addFx(s, { type: 'shaftopen', x: ax, y: ay, seed: s.shaft.seed, t: 0, life: C.rise + 0.5 });
      addFx(s, { type: 'shaftopen', x: s.shaft.bx, y: s.shaft.by, seed: (s.shaft.seed + 0.5) % 1, t: 0, life: C.rise + 0.5 });
      s.events.push('shaftup');
    }
  }
  const m = s.shaft;
  if (!m) return;
  m.t += dt;
  if (m.end) { if ((m.endT += dt) >= C.fall) s.shaft = null; return; }
  if (m.cd > 0) m.cd -= dt;
  const R = m.ride;
  if (R) {   // underground: carried straight on to the other mouth
    R.t += dt;
    const q = Math.min(1, R.t / R.dur);
    h.x = R.x0 + (R.x1 - R.x0) * q; h.y = R.y0 + (R.y1 - R.y0) * q - foot;
    if (q < 1) return;
    h.x = R.x1 + R.dx * C.step; h.y = R.y1 + R.dy * C.step - foot;   // he climbs out a step beyond the mouth
    m.ride = null; m.cd = C.again; m.trips++; s.shaftTrips++;
    shaftBurst(s, m, R.x1, R.y1);
    s.events.push('shaftout');
    if (m.trips >= C.trips) shaftFall(s, m);
    return;
  }
  if (m.t >= C.life) { shaftFall(s, m); return; }
  if (m.t < C.rise || m.cd > 0 || h.hp <= 0 || s.over || h.fly || s.shackle || h.pullT > 0 || h.snareT > 0 || s.ropeT > 0) return;
  const fy = h.y + foot, i = shaftIn(m.ax, m.ay, h.x, fy, 0) ? 0 : shaftIn(m.bx, m.by, h.x, fy, 0) ? 1 : -1;
  if (i < 0) return;
  const x0 = i ? m.bx : m.ax, y0 = i ? m.by : m.ay, x1 = i ? m.ax : m.bx, y1 = i ? m.ay : m.by, D = Math.hypot(x1 - x0, y1 - y0) || 1;
  m.ride = { from: i, t: 0, dur: D / C.speed, x0, y0, x1, y1, dx: (x1 - x0) / D, dy: (y1 - y0) / D };
  h.x = x0; h.y = y0 - foot; h.dashT = 0; h.vx = h.vy = 0; h.slip = 0;
  addFx(s, { type: 'shaftdive', x: x0, y: y0, t: 0, life: 0.45 });
  s.events.push('shaftin');
}
// Хрустальный орган (maps with `organ`): `s.organ` {n, x, y (the foot of its middle pipe), st: 'up', 'count' (it calls its
// strings), 'play', 'coda', 'fall', stT, tune: the pipe of each note (0 the deepest), beat, next: the note to come, notes: those
// on their way down {i, k: its string, y}, got, miss, streak: caught in a row, lit: when each pipe last sang (run seconds), prize: the chest, seed}.
// Notes run down five strings of light and the hero catches them by standing on the string: each rings out in a wave round him
const organX = (o, k) => o.x + (k - 2) * CONFIG.organ.lane;
function organPush(s, z, foot, pad, dt) {   // keeps `z` (its feet `foot` below its middle, `pad` across) out of the five pipes
  const o = s.organ, C = CONFIG.organ;
  if (o.st === 'fall' || (o.st === 'up' && o.stT < C.rise * 0.3)) return;
  const R = C.r + pad, dy = (z.y + foot - o.y) / C.squash;
  if (Math.abs(dy) >= R || Math.abs(z.x - o.x) >= C.lane * 2 + R) return;
  const px = organX(o, Math.max(0, Math.min(4, Math.round((z.x - o.x) / C.lane) + 2))), dx = z.x - px, d = Math.hypot(dx, dy);
  if (d >= R) return;
  const m = Math.min(R - d, o.st === 'up' ? 130 * dt : 1e9), ux = d > 1e-3 ? dx / d : 0, uy = d > 1e-3 ? dy / d : 1;   // growing, a pipe nudges them aside
  z.x += ux * m; z.y += uy * m * C.squash;
}
function organLull(s, e) {   // the crowd listens while he misses nothing
  const C = CONFIG.organ;
  return e.boss || Math.hypot(e.x - s.hero.x, e.y - s.hero.y) > C.hear ? 1 : 1 - Math.min(C.lullMost, C.lull * s.organ.streak);
}
function organTune(n, len, u) {   // a phrase of four steps, its answer upside down, and so on; the last note is the golden one
  const steps = [-1, 1, 2, -2, 1, -1, 0], m = [0, 1, 2, 3].map(j => steps[Math.floor(u(10 + j) * steps.length)]), tune = [];
  for (let i = 0, p = Math.floor(u(9) * 3) + 1; i < len; i++) {
    tune.push(p);
    let d = m[i % 4] * (Math.floor(i / 4) % 2 ? -1 : 1);
    if (i % 4 === 3 && !d) d = p < 2 ? 1 : -1;
    if (p + d < 0 || p + d > 4) d = -d;
    p += d;
  }
  return tune;
}
function organClear(s, x, y) {   // is the floor under its strings free of rock, pits and gas?
  const C = CONFIG.organ, by = (z, r) => Math.abs(z.x - x) < C.lane * 2.5 + r && z.y > y - 14 - r && z.y < y + C.len + r;
  return !(s.cave && by(s.cave, CONFIG.cavein.r)) && !s.mounds.some(m => by(m, m.r)) && !(s.vein && by(s.vein, CONFIG.vein.r)) && !s.gas.some(c => by(c, c.r))
    && !(s.shaft && (by({ x: s.shaft.ax, y: s.shaft.ay }, CONFIG.shaft.r) || by({ x: s.shaft.bx, y: s.shaft.by }, CONFIG.shaft.r)));
}
function organWave(s, x, y, r, dmg) {   // a note rings out: every foe in the wave struck and thrown off
  const C = CONFIG.organ, hit = [], src = s.dmgSrc; let n = 0;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, x, y, r + 8, e => { if (smanPrey(e) && Math.hypot(e.x - x, e.y - y) < r + e.r * 0.5) hit.push(e); });
  for (const e of hit) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
    n++; s.organHits++;
    damageEnemy(s, e, dmg * (e.boss ? C.boss : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
    if (e.dead && !e.illusion) s.organKills++;
  }
  s.dmgSrc = src;
  return n;
}
function organCatch(s, o, z) {
  const C = CONFIG.organ, h = s.hero, gold = z.i === o.tune.length - 1;
  const r = gold ? C.gold : Math.min(C.wide, C.ring + C.grow * o.streak), dmg = (C.dmg + C.per * o.streak + C.perMin * s.t / 60) * (gold ? C.loud : 1);
  o.got++; o.streak++; o.lit[z.k] = s.t; s.organNotes++; s.organBest = Math.max(s.organBest, o.streak);
  const n = organWave(s, h.x, h.y, r, dmg);
  dropGem(s, organX(o, z.k), z.y - CONFIG.bog.foot, Math.max(1, Math.round(CONFIG.xpForLevel(s.level) * C.xp)));
  addFx(s, { type: 'orgring', x: h.x, y: h.y, r, k: gold ? 5 : z.k, n, t: 0, life: gold ? 0.75 : 0.5 });
  s.events.push(gold ? 'orggold' : 'orgn' + z.k);
}
function organEnd(s, o) {   // the last note is gone: what was his playing worth?
  const C = CONFIG.organ, full = o.miss === 0, rich = o.got >= Math.ceil(o.tune.length * C.need);
  o.st = 'coda'; o.stT = 0; o.full = full;
  if (rich) { s.organRich++; o.prize = { x: o.x, y: o.y + 20 - CONFIG.bog.foot, t: 0 }; }
  if (full) {   // all five pipes sing out at once
    s.organFull++;
    for (let k = 0; k < 5; k++) o.lit[k] = s.t;
    organWave(s, s.hero.x, s.hero.y, C.full, C.fullDmg + C.fullMin * s.t / 60);
    addFx(s, { type: 'orgfull', x: s.hero.x, y: s.hero.y, r: C.full, t: 0, life: 1.1 });
  }
  s.events.push(full ? 'orgfull' : rich ? 'orgend' : 'orgpoor');
}
function organSystem(s, dt) {
  const C = CONFIG.organ, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.organ && s.t >= s.organT) {
    s.organT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const x = h.x, y = h.y + foot - C.up;
    if (!organClear(s, x, y)) { s.organT = s.t + 1; organHold(s, 1.1); return; }   // it waits for room
    const n = ++s.organN, u = j => bogHash(s.bogSeed, 5900 + n, j), len = Math.min(C.most, C.n + (n - 1) * C.more);
    s.organ = { n, x, y, st: 'up', stT: 0, tune: organTune(n, len, u), beat: Math.max(C.least, C.beat - (n - 1) * C.quick), next: 0, notes: [], got: 0, miss: 0, streak: 0, lit: [-9, -9, -9, -9, -9], full: false, prize: null, seed: u(0) };
    s.events.push('orgup');
  }
  const o = s.organ;
  if (!o) return;
  o.stT += dt;
  if (o.prize && (o.prize.t += dt) >= C.show) { s.pickups.push({ kind: 'chest', x: o.prize.x, y: o.prize.y }); o.prize = null; }
  if (o.st === 'fall') { if (o.stT >= C.fall && !o.prize) s.organ = null; return; }
  organHold(s, 0.5);
  if (o.st !== 'coda' && Math.hypot(h.x - o.x, h.y + foot - o.y - C.up) > C.far) { s.organLost++; o.st = 'fall'; o.stT = 0; o.notes = []; o.streak = 0; s.events.push('orghush'); return; }   // nobody listens
  if (o.st === 'up') { if (o.stT >= C.rise) { o.st = 'count'; o.stT = 0; } return; }
  if (o.st === 'count') {   // it calls its strings, from the deepest to the highest
    const k = Math.floor(o.stT / C.count * 5), was = Math.floor((o.stT - dt) / C.count * 5);
    if ((k !== was || o.stT <= dt) && k < 5) { o.lit[k] = s.t; s.events.push('orgcall' + k); }
    if (o.stT >= C.count) { o.st = 'play'; o.stT = 0; }
    return;
  }
  if (o.st === 'coda') { if (o.stT >= C.coda) { o.st = 'fall'; o.stT = 0; o.streak = 0; s.events.push('orgfall'); } return; }
  if (o.next < o.tune.length && o.stT >= (o.next + 1) * o.beat) {   // a pipe breathes out its note
    const k = o.tune[o.next];
    o.notes.push({ i: o.next++, k, y: o.y + C.mouth }); o.lit[k] = s.t; s.events.push('orgpuff');
  }
  const deaf = h.hp <= 0 || s.over || !!h.fly || !!(s.shaft && s.shaft.ride);
  for (const z of o.notes.slice()) {
    z.y += C.speed * dt;
    if (!deaf && Math.abs(h.x - organX(o, z.k)) < C.grab && Math.abs(h.y + foot - z.y) < C.reach) { o.notes.splice(o.notes.indexOf(z), 1); organCatch(s, o, z); }
    else if (z.y >= o.y + C.len) {   // past him: it breaks, and the crowd shakes itself awake
      o.notes.splice(o.notes.indexOf(z), 1); o.miss++; o.streak = 0; s.organMiss++;
      addFx(s, { type: 'orgmiss', x: organX(o, z.k), y: z.y, k: z.i === o.tune.length - 1 ? 5 : z.k, t: 0, life: 0.6 });
      s.events.push('orgmiss');
    }
  }
  if (o.next >= o.tune.length && !o.notes.length) organEnd(s, o);
}
function organHold(s, t) {   // the map's other events wait for the end of the music, and then come one after another
  s.caveT = Math.max(s.caveT, s.t + t); s.veinT = Math.max(s.veinT, s.t + t + 3); s.gasT = Math.max(s.gasT, s.t + t + 7); s.shaftT = Math.max(s.shaftT, s.t + t + 11);
}
// Призрачный караван (maps with `caravan`): a ghost caravan walks past the hero on a level lane, from beyond one edge of
// the view to beyond the other. The ghosts let the hero through but not the crowd. The hero walking into a laden camel
// knocks a bundle off it, one every `brush` s; weapons pass through ghosts. Placed, and its loot drawn, by a hash of the
// run's seed, not s.rng
function caravanIn(c, x, y, pad) { const C = CONFIG.caravan; return Math.hypot(x - c.x, (y - c.y) / C.squash) < C.r + pad; }
function caravanPush(s, o, foot, pad) {   // the camels and the halter ropes between them make one wall along the lane:
  // a band as tall as a camel from the first to the last, rounded off by their ellipses at the two ends
  const C = CONFIG.caravan, v = s.caravan, a = v.camels[0], b = v.camels[v.camels.length - 1];
  const lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x), R = C.r + pad, dy = (o.y + foot - v.y) / C.squash;
  if (o.x >= lo && o.x <= hi) {
    if (Math.abs(dy) >= R) return false;
    o.y = v.y + (dy < 0 ? -R : R) * C.squash - foot;
    return true;
  }
  const c = (o.x < lo) === (a.x < b.x) ? a : b, dx = o.x - c.x, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return false;
  const k = R / Math.sqrt(d2);
  o.x = c.x + dx * k; o.y = v.y + dy * k * C.squash - foot;
  return true;
}
function caravanKnock(s, c) {   // the hero walked into it: a bundle falls off
  const C = CONFIG.caravan, v = s.caravan;
  if (!v || v.end || c.packs <= 0) return;
  c.packs--; v.knocked++; s.caravanPacks++; c.knockAt = s.t;
  const u = k => bogHash(s.bogSeed, 3300 + v.n * 97 + v.knocked, k), a = u(0) * Math.PI * 2, d = C.r + C.fling[0] + u(1) * (C.fling[1] - C.fling[0]);
  const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * C.squash, foot = CONFIG.bog.foot;
  let r = u(2) * C.loot.reduce((n, l) => n + l[1], 0), kind = C.loot[0][0];
  for (const l of C.loot) { if ((r -= l[1]) < 0) { kind = l[0]; break; } }
  if (kind === 'gem') { const val = Math.max(1, Math.round(CONFIG.xpForLevel(s.level) * C.gem)); dropGem(s, x, y - foot, val); s.caravanXp += val; }
  else if (kind === 'coin') { const g = C.coin[0] + Math.floor(u(3) * (C.coin[1] - C.coin[0] + 1)); s.pickups.push({ kind: 'coin', x, y: y - foot, v: g }); s.caravanGold += g; }
  else { s.pickups.push({ kind: 'potion', x, y: y - foot }); s.caravanPotions++; }
  addFx(s, { type: 'packdrop', x: c.x, y: c.y, tx: x, ty: y, kind, seed: u(4), t: 0, life: 0.45 });
  if (v.knocked >= v.total) { s.caravanFull++; s.events.push('caravanfull'); } else s.events.push('caravanpack');
}
function caravanSystem(s, dt) {
  const C = CONFIG.caravan, h = s.hero, foot = CONFIG.bog.foot;
  if (s.t >= s.caravanT) {
    s.caravanT = s.t + C.every;
    if (!(s.finale && !s.endless) && !s.caravan) {
      const n = ++s.caravanN, u = k => bogHash(s.bogSeed, 3200 + n * 13, k);
      const dir = u(0) < 0.5 ? 1 : -1, side = (u(1) < 0.5 ? -1 : 1) * (C.side[0] + u(2) * (C.side[1] - C.side[0]));
      const x0 = h.x - dir * (s.view.w / 2 + C.out), y = h.y + foot + side, camels = [];
      for (let i = 0; i < C.n; i++) camels.push({ i, x: x0 - dir * i * C.gap, y, packs: C.packs, knockAt: -1e9, dead: false });
      s.caravan = { n, dir, x0, y, t: 0, D: s.view.w + 2 * C.out + (C.n - 1) * C.gap, camels, knocked: 0, total: C.n * C.packs, brushT: 0, brushing: false, end: false, endT: 0, bellT: 0, seed: u(3) };
      s.events.push('caravanup');
    }
  }
  const v = s.caravan;
  if (!v) return;
  v.t += dt;
  if (v.end) { if ((v.endT += dt) >= C.fade) s.caravan = null; return; }
  const lead = v.x0 + v.dir * C.speed * v.t;
  for (const c of v.camels) c.x = lead - v.dir * c.i * C.gap;
  if (C.speed * v.t >= v.D) {   // past the far edge: the ghosts fade with what they still carry
    v.end = true;
    for (const c of v.camels) { c.dead = true; s.caravanLost += c.packs; }
    s.caravanBest = Math.max(s.caravanBest, v.knocked);
    s.events.push('caravangone');
    return;
  }
  let at = null;   // the hero walking into a camel knocks a bundle off it
  if (h.hp > 0 && !s.over && !(h.dashT > 0) && !h.fly) for (const c of v.camels) if (c.packs > 0 && caravanIn(c, h.x, h.y + foot, h.r + C.reach)) { at = c; break; }
  v.brushing = !!at;
  if (at) { if ((v.brushT += dt) >= C.brush) { v.brushT -= C.brush; caravanKnock(s, at); } }
  else v.brushT = 0;
  if ((v.bellT -= dt) <= 0) {   // the lead camel's bell, while some camel is in view
    v.bellT = C.bell;
    if (v.camels.some(c => Math.abs(c.x - h.x) < s.view.w / 2 + 10 && Math.abs(c.y - h.y) < s.view.h / 2 + 10)) s.events.push('caravanbell');
  }
}
// Горячий источник (maps with `hotspring`): a hot spring breaks out of the snow near the hero, steams a while and ices
// over. The hero standing in it heals and his frozen hands thaw; ice-born foes that wade in melt. Placed by a hash of the
// run's seed, not s.rng
function springIn(v, x, y) { const C = CONFIG.hotspring; return Math.hypot(x - v.x, (y - v.y) / C.squash) < C.r; }
function springWarm(v) { const C = CONFIG.hotspring; return v.t < C.open ? 0 : v.t > C.life - C.fade ? Math.max(0, (C.life - v.t) / C.fade) : 1; }
function springSystem(s, dt) {
  const C = CONFIG.hotspring, h = s.hero, foot = CONFIG.bog.foot;
  if (s.t >= s.springT) {
    s.springT = s.t + C.every;
    if (!(s.finale && !s.endless) && !s.spring) {
      const n = ++s.springN, u = j => bogHash(s.bogSeed, 2700 + n, j), a = u(0) * Math.PI * 2, d = C.dist[0] + u(1) * (C.dist[1] - C.dist[0]);
      s.spring = { n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * C.squash, t: 0, seed: u(2), meltAt: 0, in: false, healAt: 0, left: C.pool };
      addFx(s, { type: 'springopen', x: s.spring.x, y: s.spring.y, seed: s.spring.seed, t: 0, life: C.open });
      s.events.push('springup');
    }
  }
  const v = s.spring;
  if (!v) return;
  v.t += dt;
  if (v.t >= C.life) {   // iced over: gone
    addFx(s, { type: 'springfreeze', x: v.x, y: v.y, seed: v.seed, t: 0, life: 0.9 });
    s.spring = null; s.events.push('springgone');
    return;
  }
  const warm = springWarm(v);
  if (warm <= 0) return;
  const inside = h.hp > 0 && !s.over && !h.fly && springIn(v, h.x, h.y + foot);
  if (inside && !v.in) { s.events.push('springin'); addFx(s, { type: 'springsplash', x: h.x, y: h.y + foot, t: 0, life: 0.5 }); }
  v.in = inside;
  if (inside) {
    const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + Math.min(v.left, C.heal * warm * dt));
    v.left -= h.hp - hp0; s.springHeal += h.hp - hp0; s.springTime += dt;
    if (v.left <= 1e-6 && v.t < C.life - C.fade) { v.left = 0; v.t = C.life - C.fade; s.events.push('springspent'); }   // all its warmth given: it ices over
    if (h.hp > hp0 && s.t >= v.healAt) { v.healAt = s.t + 0.45; addFx(s, { type: 'springheal', x: h.x, y: h.y, t: 0, life: 0.8 }); }
    if (s.numbT > 0) {   // Ледяная ворожея's frost leaves the hands
      const k = Math.min(s.numbT, C.thaw * warm * dt);
      s.numbT -= k; s.springThaw += k;
      if (s.numbT <= 1e-9) { s.numbT = 0; s.events.push('numbend'); }
    }
  }
  if (s.t >= v.meltAt) {   // the foes that wade in are slowed; the ice-born melt
    v.meltAt = s.t + C.tick;
    const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
    forEnemiesNear(s, v.x, v.y, C.r + 10, e => {
      if (e.dead || e.boss || e.prop || e.sleep || e.under || e.illusion) return;
      const D = ENEMIES[e.type], frost = C.frost.includes(e.type);
      if (!springIn(v, e.x, e.y + e.r * 0.5) || !frost && (D.float || D.dive || D.ghost)) return;   // fliers and spirits stay dry; an ice wisp melts in the steam
      if (!frost) { e.slowT = Math.max(e.slowT || 0, C.slow); e.slowBy = 'steam'; s.springSlowed++; return; }
      damageEnemy(s, e, C.melt * warm, 0, 0, 0);
      s.springMelt++;
      if (e.dead) s.springKills++;
      addFx(s, { type: 'puff', x: e.x, y: e.y - 2, r: 3, t: 0, life: 0.5 });
    });
    s.dmgSrc = src;
  }
}

// Гейзеры (maps with `geyser`): vents crack open round the hero and blow in turn. The steam scalds and flings the foes on a
// vent; the hero on one is thrown over the crowd (the dash's flight at the geyser's speed, untouchable) and lands with a
// thud that knocks the foes round him back. Placed by a hash of the run's seed, not s.rng
function geyserPhase(v) {   // where a vent is in its round: k (which blow), q (s into it); tell, then blow, then rest
  const C = CONFIG.geyser, local = v.t - v.start;
  if (local < 0) return null;
  const k = Math.floor(local / C.cycle), q = local - k * C.cycle;
  if (v.start + k * C.cycle + C.tell + C.blow > C.life) return null;   // no blow that would outlast the vent
  return { k, q, tell: q < C.tell, blow: q >= C.tell && q < C.tell + C.blow };
}
function geyserSystem(s, dt) {
  const C = CONFIG.geyser, h = s.hero, foot = CONFIG.bog.foot;
  if (h.fly && !h.fly.mortar && !h.fly.swap && !h.fly.rug && !(h.dashT > 0)) geyserLand(s);
  if (s.t >= s.geyserT) {
    s.geyserT = s.t + C.every;
    if (!(s.finale && !s.endless)) {
      const n = ++s.geyserN, u = j => bogHash(s.bogSeed, 2300 + n, j), a0 = u(0) * Math.PI * 2, fy = h.y + foot;
      for (let i = 0; i < C.n; i++) {
        let x = 0, y = 0;
        for (let k = 0; k < 6; k++) {   // spread round the hero, clear of each other
          const a = a0 + (i + u(10 + i * 8 + k) * 0.6 - 0.3) * Math.PI * 2 / C.n, d = C.dist[0] + u(60 + i * 8 + k) * (C.dist[1] - C.dist[0]);
          x = h.x + Math.cos(a) * d; y = fy + Math.sin(a) * d * C.squash;
          if (!s.geysers.some(o => Math.hypot(o.x - x, (o.y - y) / C.squash) < C.gap)) break;
        }
        s.geysers.push({ id: n * 8 + i, x, y, t: 0, start: C.open + i * C.cycle / C.n, blows: 0, last: -1, told: -1, flung: -1, seed: u(120 + i) });
        addFx(s, { type: 'geyseropen', x, y, seed: u(130 + i), t: 0, life: C.open });
      }
      s.events.push('geyserup');
    }
  }
  if (!s.geysers.length) return;
  const src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const v of s.geysers) {
    v.t += dt;
    const P = geyserPhase(v);
    if (!P) continue;
    const near = Math.hypot(h.x - v.x, h.y + foot - v.y) < C.near;
    if (P.tell && v.told !== P.k) { v.told = P.k; if (near) s.events.push('geysertell'); }
    if (!P.blow) continue;
    if (v.last !== P.k) {   // the column goes up
      v.last = P.k; v.blows++; s.geyserBlows++;
      addFx(s, { type: 'geyserjet', x: v.x, y: v.y, seed: v.seed + P.k, t: 0, life: C.blow + 0.5 });
      s.events.push(near ? 'geyserblow' : 'geyserfar');
    }
    // the hero on it is thrown, once a blow (not aboard, not already in the air, not dead)
    if (v.flung !== P.k && !h.fly && h.hp > 0 && !s.over && !(s.sail && s.sail.ride && !s.sail.end)
        && Math.hypot(h.x - v.x, (h.y + foot - v.y) / C.squash) < C.r + h.r * 0.5) {
      v.flung = P.k;
      let dx = h.moving ? h.dirX : h.x - v.x, dy = h.moving ? h.dirY : h.y + foot - v.y, l = Math.hypot(dx, dy);
      if (l < 0.01) { dx = h.facing || 1; dy = 0; l = 1; }
      h.dashX = dx / l; h.dashY = dy / l; h.dashT = C.air; h.fly = { v: C.fly / C.air, t0: s.t, air: C.air };
      h.iframes = Math.max(h.iframes, C.air + 0.05); h.snareT = 0; h.pullT = 0;
      if (Math.abs(h.dashX) > 0.1) h.facing = h.dashX > 0 ? 1 : -1;
      s.geyserFlights++;
      s.events.push('geyserfly');
    }
    // the foes on it are scalded and flung out (once a blow)
    forEnemiesNear(s, v.x, v.y, C.r + 12, e => {
      if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0 || e.illusion || e.gyHit === v.id * 1000 + P.k) return;
      const ex = e.x - v.x, ey = e.y + e.r * 0.5 - v.y;
      if (Math.hypot(ex, ey / C.squash) >= C.r + e.r * 0.6) return;
      e.gyHit = v.id * 1000 + P.k;
      const q = Math.hypot(ex, ey) || 1, nx = q > 0.5 ? ex / q : Math.cos(v.seed * 9 + P.k), ny = q > 0.5 ? ey / q : Math.sin(v.seed * 9 + P.k);
      damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : C.foe, nx, ny, e.boss ? 0 : C.kb);
      s.geyserScalds++;
      if (e.dead) s.geyserKills++;
      else if (!e.boss) { e.tossAt = s.t; e.tossDur = C.toss; }
    });
  }
  s.dmgSrc = src;
  if (s.geysers.some(v => v.t >= C.life)) {
    for (const v of s.geysers) if (v.t >= C.life) addFx(s, { type: 'geyserclose', x: v.x, y: v.y, seed: v.seed, t: 0, life: 0.8 });
    s.geysers = s.geysers.filter(v => v.t < C.life);
  }
}
// he comes down: a ring of ash and a thud that throws the foes round him back
function geyserLand(s) {
  const C = CONFIG.geyser, h = s.hero, foot = CONFIG.bog.foot, src = s.dmgSrc;
  h.fly = null;
  s.dmgSrc = null;
  forEnemiesNear(s, h.x, h.y + foot, C.land + 10, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const ex = e.x - h.x, ey = e.y - h.y, q = Math.hypot(ex, ey);
    if (q >= C.land + e.r * 0.5) return;
    damageEnemy(s, e, C.landDmg, q > 0.5 ? ex / q : 1, q > 0.5 ? ey / q : 0, e.boss ? 0 : C.landKb);
    s.geyserLandHits++;
  });
  s.dmgSrc = src;
  addFx(s, { type: 'geyserland', x: h.x, y: h.y + foot, r: C.land, t: 0, life: 0.5 });
  s.events.push('geyserland');
}

// Ведьмин круг (maps with `fairy`): a ring of mushrooms grows near the hero; standing in it `need` s in all lights its
// mushrooms one by one and wakes it: spores throw the foes round it back, the hero mends, a chest lies in its middle.
// Placed by a hash of the run's seed, not s.rng, so a run that never wakes one plays out exactly as before
function fairySystem(s, dt) {
  const C = CONFIG.fairy, h = s.hero;
  if (!s.fairy && s.t >= s.fairyT) {
    s.fairyT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.fairyGrown, u = j => bogHash(s.bogSeed, 900 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.fairy = { x: h.x + Math.cos(a) * d, y: h.y + CONFIG.bog.foot + Math.sin(a) * d * 0.8, t: 0, charge: 0, lit: 0, seed: u(3), end: null, endT: 0 };
    s.events.push('fairyup');
  }
  const f = s.fairy;
  if (!f) return;
  f.t += dt;
  if (f.end) { if ((f.endT += dt) >= C.wither) s.fairy = null; return; }
  if (f.t >= C.life) { f.end = 'gone'; s.events.push('fairygone'); return; }
  const qx = (h.x - f.x) / C.r, qy = (h.y + CONFIG.bog.foot - f.y) / (C.r * C.flat);
  if (qx * qx + qy * qy >= 1) return;
  f.charge += dt;
  const lit = Math.min(C.n, Math.floor(f.charge / C.need * C.n));
  if (lit > f.lit) { f.lit = lit; s.events.push('fairylit'); }   // one more mushroom lights up
  if (f.charge < C.need) return;
  f.end = 'done'; s.fairyDone++;
  s.events.push('fairydone');
  addFx(s, { type: 'fairyburst', x: f.x, y: f.y, r: C.burst, seed: f.seed, t: 0, life: 0.9 });
  const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, f.x, f.y, C.burst, e => {
    if (e.boss || e.prop || e.sleep || e.dead) return;
    const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1;
    if (d < C.burst) damageEnemy(s, e, C.dmg, dx / d, dy / d, C.kb);
  });
  s.dmgSrc = src;
  const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + C.heal);
  if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
  s.pickups.push({ kind: 'chest', x: f.x, y: f.y - CONFIG.bog.foot });
}

// Сторожевой костёр (maps with `watch`): the outpost's old watch fire flares up near the hero, and the dead are drawn to it
// (a lure like a rune's, see runeLures). Each foe at the fire tramples it; the hero by it is warmed. Kept burning `hold` s
// it flares up: the foes round it are burnt and thrown back and a chest is left; trampled out it is gone. Placed by a hash
// of the run's seed, not s.rng, so the dice of the rest of the run do not shift
function watchSystem(s, dt) {
  const C = CONFIG.watch, h = s.hero;
  if (!s.watch && s.t >= s.watchT) {
    s.watchT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.watchN, u = j => bogHash(s.bogSeed, 1700 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.watch = { x: h.x + Math.cos(a) * d, y: h.y + CONFIG.bog.foot + Math.sin(a) * d * 0.8, hp: C.hp, t: 0, n: 0, end: null, endT: 0, seed: u(3), hit: 0 };
    s.events.push('watchup');
  }
  const f = s.watch;
  if (!f) return;
  if (f.end) { if ((f.endT += dt) >= C.fade) s.watch = null; return; }
  f.t += dt;
  let n = 0;   // the dead at the fire, stamping on it
  forEnemiesNear(s, f.x, f.y, C.r + C.touch + 20, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.boss) return;
    if (Math.hypot(e.x - f.x, e.y + e.r * 0.5 - f.y) < C.r + e.r + C.touch) n++;
  });
  f.n = n;
  if (n) { f.hp -= C.bite * n * dt; if ((f.hit -= dt) <= 0) { f.hit = 0.45; s.events.push('watchbite'); } }
  if (f.hp <= 0) {   // trampled out
    f.hp = 0; f.end = 'out'; s.watchLost++;
    addFx(s, { type: 'watchout', x: f.x, y: f.y, seed: f.seed, t: 0, life: 1.2 });
    s.events.push('watchout');
    return;
  }
  if (h.hp > 0 && h.hp < h.maxHp && Math.hypot(h.x - f.x, (h.y + CONFIG.bog.foot - f.y) / 0.8) < C.warm) {   // warmed by it
    const gain = Math.min(h.maxHp - h.hp, C.heal * dt);
    h.hp += gain; s.watchWarm += gain;
  }
  if (f.t < C.hold) return;
  f.end = 'held'; s.watchHeld++;   // it held: the signal fire flares up
  s.events.push('watchheld');
  addFx(s, { type: 'watchflare', x: f.x, y: f.y, r: C.burst, seed: f.seed, t: 0, life: 1 });
  const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  const hit = [];
  forEnemiesNear(s, f.x, f.y, C.burst, e => { if (!e.prop && !e.sleep && !e.dead && !e.under && Math.hypot(e.x - f.x, e.y - f.y) < C.burst) hit.push(e); });
  for (const e of hit) {
    const dx = e.x - f.x, dy = e.y - f.y, dd = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / dd, dy / dd, e.boss ? 0 : C.kb);
    s.watchBurnt++;
    if (e.dead) { if (!e.boss && !e.elite) s.watchKills++; }
    else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
  }
  s.dmgSrc = src;
  s.pickups.push({ kind: 'chest', x: f.x + 10, y: f.y - CONFIG.bog.foot + 2 });
}

// Шлем латника (CONFIG.helm): a felled knight's helmet that rolls aside, the ember in it alive
function helmFall(s, e) {
  const C = CONFIG.helm;
  if (e.helmed || e.boss || e.elite || e.restless || e.swallowed || s.helms.length >= C.max || (s.finale && !s.endless) || s.rng() >= C.chance) return false;
  const a = Math.atan2(e.y - s.hero.y, e.x - s.hero.x) + (s.rng() - 0.5) * 2, y = e.y + e.r * 0.6;   // more or less away from the hero
  s.helms.push({ st: 'lie', type: e.type, x: e.x, y, px: e.x, py: y, vx: Math.cos(a) * C.roll, vy: Math.sin(a) * C.roll * 0.7, t: 0, rot: 0, run: 0, n: 0, hits: [], hp: e.maxHp, xp: e.xp, seed: (e.id * 13) % 97 });
  s.helmN++; s.events.push('helmfall');
  return true;
}
// a walker a helmet can strike: nobody in the air or out of reach, nor one on the hero's side
const helmTarget = e => trapWalker(e, ENEMIES[e.type]) && !e.thrall && !e.calm;
// off it goes along (ux, uy) at v, turned to the nearest walker close to that way; the knight stays down
function helmKick(s, m, ux, uy, v) {
  const C = CONFIG.helm;
  let bx = ux, by = uy, bd = C.aim;
  forEnemiesNear(s, m.x, m.y, C.aim, e => {
    if (!helmTarget(e)) return;
    const dx = e.x - m.x, dy = e.y + e.r * 0.5 - m.y, d = Math.hypot(dx, dy) || 0.01;
    if (d < bd && (dx * ux + dy * uy) / d > C.cone) { bd = d; bx = dx / d; by = dy / d; }
  });
  m.st = 'fly'; m.t = 0; m.vx = bx * v; m.vy = by * v; m.n = 0; m.hits = [];
  dropGem(s, m.px, m.py, m.xp * C.xp);
  addFx(s, { type: 'helmkick', x: m.x, y: m.y, dx: bx, dy: by, t: 0, life: 0.3 });
  s.helmKicks++; s.events.push('helmkick');
}
function helmSystem(s, dt) {
  const C = CONFIG.helm, h = s.hero, hx = h.x, hy = h.y + CONFIG.bog.foot, src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  let gone = false;
  for (let i = 0, n = s.helms.length; i < n; i++) {   // (one felled by a helmet may add another)
    const m = s.helms[i];
    m.t += dt;
    let v = Math.hypot(m.vx, m.vy);
    if (v > 0) {
      m.x += m.vx * dt; m.y += m.vy * dt; m.run += v * dt; m.rot += v * dt / C.r * (m.vx < 0 ? -1 : 1);
      const f = Math.exp(-(m.st === 'fly' ? C.drag : C.settle) * dt); m.vx *= f; m.vy *= f; v *= f;
      if (v < (m.st === 'fly' ? C.min : 4)) { m.vx = m.vy = 0; v = 0; }
    }
    if (m.st === 'lie') {
      const dx = m.x - hx, dy = m.y - hy, d = Math.hypot(dx, dy);
      if (d > C.far) { m.st = 'gone'; gone = true; }
      else if (m.t > C.wait && h.moving && h.hp > 0 && !s.over && d < C.r + h.r) {   // the hero runs into it: mostly the way he runs, a little the way it lies
        const ux = h.dirX + (d > 0.01 ? dx / d : 0) * 0.5, uy = h.dirY + (d > 0.01 ? dy / d : 0) * 0.5, u = Math.hypot(ux, uy) || 1;
        helmKick(s, m, ux / u, uy / u, C.speed * (h.dashT > 0 ? C.dash : 1));
      } else if (m.t >= C.gather) {   // the plates have crept together: he stands again
        const e = spawnEnemy(s, m.type, m.x, m.y - ENEMIES[m.type].r * 0.6);
        e.hp = e.maxHp * C.back; e.xp = m.xp * C.xp; e.helmed = true; e.riseT = e.riseMax = C.rise;
        addFx(s, { type: 'helmrise', x: m.x, y: m.y, t: 0, life: 0.7, seed: m.seed });
        s.helmRises++; s.events.push('helmrise');
        m.st = 'gone'; gone = true;
      }
    } else if (m.st === 'fly') {
      if (v > 0) forEnemiesNear(s, m.x, m.y, C.wide + 10, e => {
        if (!(v > 0) || !helmTarget(e) || m.hits.includes(e.id)) return;
        const ex = e.x - m.x, ey = e.y + e.r * 0.5 - m.y;
        if (Math.hypot(ex, ey) >= C.wide + e.r * 0.8) return;
        m.hits.push(e.id); m.n++; s.helmHits++;
        const side = ex * m.vy - ey * m.vx >= 0 ? 1 : -1, nx = -m.vy / v * side * 0.6 + m.vx / v * 0.8, ny = m.vx / v * side * 0.6 + m.vy / v * 0.8;
        damageEnemy(s, e, m.hp * C.dmg, nx, ny, e.boss ? 0 : C.kb);
        if (e.dead) s.helmKills++;
        const k = e.boss ? C.stop : C.keep;
        m.vx *= k; m.vy *= k; v *= k;
        addFx(s, { type: 'helmhit', x: (m.x + e.x) / 2, y: (m.y + e.y) / 2, t: 0, life: 0.22, n: m.n });
        s.events.push('helmhit');
      });
      if (v > 0) for (let j = 0; j < n; j++) {   // another helmet lying in the way goes on with it
        const o = s.helms[j];
        if (o === m || o.st !== 'lie' || o.t <= C.wait) continue;
        const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy) || 0.01;
        if (d >= C.r * 2.4) continue;
        const ux = m.vx / v + dx / d * 0.5, uy = m.vy / v + dy / d * 0.5, u = Math.hypot(ux, uy) || 1;
        helmKick(s, o, ux / u, uy / u, v * C.pass); s.helmChains++;
        m.vx *= 0.7; m.vy *= 0.7; v *= 0.7;
      }
      if (m.n > s.helmBest) s.helmBest = m.n;
      if (!(v > 0)) {
        m.st = 'rest'; m.t = 0;
        if (m.n > 2) addFx(s, { type: 'helmcount', x: m.x, y: m.y, n: m.n, t: 0, life: 1.1 });
      }
    } else if (m.t >= C.fade) { m.st = 'gone'; gone = true; }
  }
  s.dmgSrc = src;
  if (gone) s.helms = s.helms.filter(m => m.st !== 'gone');
}

// Жернов (maps with `mill`): an old millstone comes to rest on its edge near the hero. m.x, m.y is where it stands on the
// ground (level with the hero's feet). The hero walking (or dashing) into it pushes it off; it rolls, slowing, and crushes
// the walkers it runs into while it is fast. Placed by a hash of the run's seed (no s.rng)
function millSystem(s, dt) {
  const C = CONFIG.mill, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.mill && s.t >= s.millT) {
    s.millT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.millN, u = j => bogHash(s.bogSeed, 2100 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.mill = { x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, vx: 0, vy: 0, rot: 0, t: 0, hit: [], pushes: 0, kills: 0, run: 0, dust: 0, seed: u(3) };
    addFx(s, { type: 'millland', x: s.mill.x, y: s.mill.y, t: 0, life: 0.5 });
    s.events.push('millup');
  }
  const m = s.mill;
  if (!m) return;
  m.t += dt;
  const hx = h.x, hy = h.y + foot;
  if (m.t >= C.life || Math.hypot(m.x - hx, m.y - hy) > C.far) {   // it cracks apart (or is left far behind)
    if (m.t >= C.life) { addFx(s, { type: 'millbreak', x: m.x, y: m.y, seed: m.seed, t: 0, life: 0.9 }); s.events.push('millbreak'); }
    s.millBest = Math.max(s.millBest, m.kills); s.mill = null;
    return;
  }
  // the hero against it: he stands at its edge; walking into it pushes it off, unless it is already running away from him
  const R = C.r + h.r, dx = m.x - hx, dy = m.y - hy, d = Math.hypot(dx, dy);
  if (d < R && h.hp > 0 && !s.over) {
    const nx = d > 0.01 ? dx / d : 1, ny = d > 0.01 ? dy / d : 0;
    h.x = m.x - nx * R; h.y = m.y - ny * R - foot;
    if (m.vx * nx + m.vy * ny < C.kick * 0.5) {
      const k = C.kick * (h.dashT > 0 ? C.dash : 1);
      m.vx = nx * k; m.vy = ny * k; m.hit = []; m.pushes++; s.millPushes++;
      addFx(s, { type: 'puff', x: m.x - nx * C.r, y: m.y, r: h.dashT > 0 ? 7 : 5, t: 0, life: 0.4 });
      s.events.push(h.dashT > 0 ? 'millkickbig' : 'millkick');
    }
  }
  let v = Math.hypot(m.vx, m.vy);
  if (v > 0) {   // it rolls on, slowing; dust kicked up behind it
    m.x += m.vx * dt; m.y += m.vy * dt; m.run += v * dt;
    m.rot += v * dt / C.r * (m.vx < 0 ? -1 : 1);
    const f = Math.exp(-C.drag * dt); m.vx *= f; m.vy *= f;
    if ((m.dust += v * dt) > 9) { m.dust = 0; addFx(s, { type: 'puff', x: m.x - m.vx / v * C.r * 0.8, y: m.y + 1, r: 2 + v / 60, t: 0, life: 0.4 }); }
    v = Math.hypot(m.vx, m.vy);
    if (v < C.min) { m.vx = m.vy = 0; v = 0; }
  }
  // walkers: crushed while it is fast; else they go round it. Bats and spirits fly over
  const src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, m.x, m.y, C.r + 6, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const D = ENEMIES[e.type];
    if (D.float || D.wobble || D.ghost || e.state === 'sky') return;
    const ex = e.x - m.x, ey = e.y + e.r * 0.5 - m.y, ed = Math.hypot(ex, ey) || 0.01, rr = C.r + e.r * 0.8;
    if (ed >= rr) return;
    if (v >= C.crush && !m.hit.includes(e.id)) {
      m.hit.push(e.id);
      const side = ex * m.vy - ey * m.vx >= 0 ? 1 : -1, nx = (-m.vy / v) * side * 0.8 + m.vx / v * 0.6, ny = (m.vx / v) * side * 0.8 + m.vy / v * 0.6;
      damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, nx, ny, e.boss ? 0 : C.kb);
      const k = e.boss ? 0 : e.elite ? C.eslow : C.slow;
      m.vx *= k; m.vy *= k; v *= k;
      if (e.boss || e.elite) s.millHits++;
      if (e.dead && !e.illusion) { m.kills++; s.millKills++; }
      addFx(s, { type: 'millcrush', x: e.x, y: e.y + e.r * 0.5, t: 0, life: 0.35 });
      s.events.push(e.boss || e.elite ? 'millthud' : 'millcrush');
      if (v < C.min) { m.vx = m.vy = 0; v = 0; }
    } else if (!e.dead) { e.x = m.x + ex / ed * rr; e.y = m.y + ey / ed * rr - e.r * 0.5; }   // round it, not through it
  });
  s.dmgSrc = src;
}

// Маятник (maps with `pendulum`): a great blade on a chain swings along a line across the hero's way. p.x, p.y: the
// middle of its swing on the ground (level with the feet), p.ux, p.uy: the line's way. Hung at one end, it swings from
// there: the blade at p + u·amp·cos θ, θ = 2π·(t − warn)/period; each pass (end to end) it cuts a foe or the hero once.
// Placed by a hash of the run's seed (no s.rng)
function pendSystem(s, dt) {
  const C = CONFIG.pendulum, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.pend && s.t >= s.pendT) {
    s.pendT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.pendN, u = j => bogHash(s.bogSeed, 3700 + n * 7, j);
    const way = h.moving ? Math.atan2(h.dirY, h.dirX) : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    const a = way + Math.PI / 2 + (u(3) - 0.5) * 2 * C.turn;
    s.pend = { x: h.x + Math.cos(way) * d, y: h.y + foot + Math.sin(way) * d, ux: Math.cos(a), uy: Math.sin(a), t: 0, pass: -1, hit: [], heroPass: -1, cuts: 0, kills: 0, seed: u(4) };
    s.events.push('pendup');
  }
  const p = s.pend;
  if (!p) return;
  p.t += dt;
  if (p.t >= C.warn + C.life + C.rise || Math.hypot(p.x - h.x, p.y - h.y - foot) > C.far) {
    s.pendBest = Math.max(s.pendBest, p.kills); s.pend = null;
    return;
  }
  if (p.t < C.warn || p.t >= C.warn + C.life) return;   // coming down, or rising away: it does no harm
  const th = 2 * Math.PI * (p.t - C.warn) / C.period, pass = Math.floor(th / Math.PI), sn = -Math.sin(th);
  if (pass !== p.pass) {   // at an end: a new pass, the whoosh as it sets off
    p.pass = pass; p.hit = [];
    if (Math.hypot(p.x - h.x, p.y - h.y - foot) < 150) s.events.push('pendswing');
  }
  if (Math.abs(sn) < C.fast) return;   // slow near the ends: it only nudges
  const bx = p.x + p.ux * C.amp * Math.cos(th), by = p.y + p.uy * C.amp * Math.cos(th), mx = p.ux * Math.sign(sn), my = p.uy * Math.sign(sn);
  const src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, bx, by, C.r + 8, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0 || p.hit.includes(e.id)) return;
    if (Math.hypot(e.x - bx, e.y + e.r * 0.5 - by) >= C.r + e.r * 0.8) return;
    p.hit.push(e.id); s.pendCuts++;
    damageEnemy(s, e, e.boss ? e.maxHp * C.boss : e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, mx, my, e.boss ? 0 : C.kb);
    if (e.boss || e.elite) s.pendHits++;
    if (e.dead && !e.illusion) { p.kills++; s.pendKills++; }
    addFx(s, { type: 'pendcut', x: e.x, y: e.y, dx: mx, dy: my, t: 0, life: 0.3 });
    s.events.push(e.boss || e.elite ? 'pendthud' : 'pendcut');
  });
  s.dmgSrc = src;
  if (p.heroPass !== pass && h.hp > 0 && !s.over && h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - bx, h.y + foot - by) < C.r + h.r) {
    p.heroPass = pass;
    if (hurtHero(s, C.hurt, 'pendulum', bx - mx * 20, by - foot - my * 20) !== false) {
      s.pendHurt++;
      addFx(s, { type: 'pendcut', x: h.x, y: h.y, dx: mx, dy: my, t: 0, life: 0.3 });
      s.events.push('pendhurt');
    }
  }
}

// Ворота заставы (maps with `gate`): `s.gate` {n, x, y (the middle of the gateway on the ground), st: 'up', 'stand', 'fall', stT, gs: what
// the portcullis does ('open', 'arm' it shudders, 'drop', 'shut', 'lift'), gt, side: which side of the wall the hero is on (-1
// above it), into: he is in the gateway, runs, got: foes crushed, jolt: seconds since it struck, prize: the chest off the tower, seed}
const gateShut = k => k.gs === 'shut' || (k.gs === 'lift' && k.gt < CONFIG.gate.lift * 0.6);
const gateDown = k => k.st === 'fall' && k.stT > CONFIG.gate.fall * 0.6;   // a heap by now: it stops nobody
// keeps `o` (its feet `foot` below its middle, `pad` across) out of the wall, by the shortest way; true if it leant on it
function gatePush(s, o, foot, pad, dt) {
  const k = s.gate, C = CONFIG.gate;
  if (gateDown(k)) return false;
  const dx = o.x - k.x, dy = o.y + foot - k.y, ax = Math.abs(dx), py = C.deep + pad - Math.abs(dy), px = C.half + pad - ax;
  if (py <= 0 || px <= 0) return false;
  const pin = gateShut(k) ? 1e9 : ax - C.open + pad;   // how far it is into the gatepost
  if (pin <= 0) return false;   // in the gateway
  const m = k.st === 'up' ? 130 * dt : 1e9;   // coming up, the wall nudges them aside
  if (pin < py && pin < px) o.x -= (dx < 0 ? -1 : 1) * Math.min(pin, m);
  else if (px < py) o.x += (dx < 0 ? -1 : 1) * Math.min(px, m);
  else o.y += (dy < 0 ? -1 : 1) * Math.min(py, m);
  return true;
}
function gateFoe(s, e, def, dt) {
  const k = s.gate, C = CONFIG.gate;
  if (e.boss) {   // no wall holds a guardian: it comes down where he walks into it
    if (k.st === 'stand' && Math.abs(e.x - k.x) < C.half + e.r * 0.6 && Math.abs(e.y + e.r * 0.6 - k.y) < C.deep + e.r * 0.6) { s.gateBreach++; gateFall(s, k); s.events.push('gatebreach'); }
    return;
  }
  if (!gatePush(s, e, e.r * 0.6, e.r * 0.6, dt)) return;
  if (def.rank && e.state === 'rankrun') castleJam(s, e, def.rank);   // a stone tower on its line runs into it
  else if (def.charge && e.state === 'dash') { e.state = 'rest'; e.stateT = def.charge.rest; e.dazeT = Math.max(e.dazeT || 0, C.daze); addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.6, r: 5, t: 0, life: 0.4 }); s.events.push('gatebonk'); }   // a boar at the charge too
}
// a walker whose way to the hero lies through the wall: for the gateway, or round one of its ends, whichever is shorter
function gateWay(s, e, vx, vy) {
  const k = s.gate, C = CONFIG.gate, h = s.hero, dy = e.y + e.r * 0.6 - k.y, hy = h.y + CONFIG.bog.foot - k.y;
  if (dy * hy >= 0 || vy * dy >= 0 || Math.abs(dy) > C.steer || k.st === 'fall') return [vx, vy];
  const dx = e.x - k.x, hx = h.x - k.x, cx = dx + (hx - dx) * dy / (dy - hy), shut = gateShut(k), w = C.open - e.r * 0.6;
  if (Math.abs(cx) > C.half + e.r || (!shut && Math.abs(cx) < w && Math.abs(dx) < w)) return [vx, vy];   // clear of it already
  const out = C.half + e.r + 3, gx = Math.max(-w, Math.min(w, dx));
  const a = e.gateT > 0 && !shut ? 0 : Math.hypot(gx - dx, dy) + Math.hypot(hx - gx, hy) + (shut ? C.bars : 0), b = Math.hypot(-out - dx, dy) + Math.hypot(hx + out, hy), c = Math.hypot(out - dx, dy) + Math.hypot(hx - out, hy);
  const ux = (a <= b && a <= c ? gx : b < c ? -out : out) - dx, ul = Math.hypot(ux, dy) || 1, v = Math.hypot(vx, vy);
  return [ux / ul * v, -dy / ul * v];
}
function gateStops(s, z) {   // a foe's shot against the wall (or the bars)
  const k = s.gate, C = CONFIG.gate, fy = z.y + CONFIG.bog.foot, ax = Math.abs(z.x - k.x);
  if (k.st !== 'stand' || Math.abs(fy - k.y) > C.deep + 1 || ax > C.half || (!gateShut(k) && ax < C.open - z.r)) return false;
  z.dead = true; s.gateShots++;
  addFx(s, { type: 'gatechip', x: z.x, y: z.y, a: Math.atan2(-z.vy, -z.vx), t: 0, life: 0.35 });
  if (inSight(s, z) && !(s.t - s.gateSndT < 0.12)) { s.gateSndT = s.t; s.events.push('gatechip'); }
  return true;
}
function gateFall(s, k) {   // it begins to crumble
  if (!k.runs) s.gateLost++;
  k.st = 'fall'; k.stT = 0;
}
function gateSlam(s, k) {
  const C = CONFIG.gate, src = s.dmgSrc, near = []; let n = 0;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, k.x, k.y, C.boom + 8, e => { const D = ENEMIES[e.type]; if (smanPrey(e) && !e.boss && !D.float && !D.ghost && !D.wobble) near.push(e); });
  for (const e of near) {
    if (e.dead) continue;
    const dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, d = Math.hypot(dx, dy) || 1, sy = dy < 0 ? -1 : 1;
    if (Math.abs(dx) < C.open + e.r * 0.3 && Math.abs(dy) < C.reach) {
      n++; s.gateCrushed++;
      damageEnemy(s, e, e.elite ? e.maxHp * C.elite : e.hp * 2 + 50, 0, sy, C.kb);
      if (e.dead) { if (!e.illusion) s.gateKills++; continue; }
    } else if (d > C.boom + e.r * 0.5) continue;
    e.dazeT = Math.max(e.dazeT || 0, C.daze * (e.elite ? 0.5 : 1)); e.kby += sy * C.kb * 0.5;
  }
  s.dmgSrc = src;
  k.gs = 'shut'; k.gt = 0; k.jolt = 0; k.got += n; s.gateSlams++; s.gateBest = Math.max(s.gateBest, n);
  addFx(s, { type: 'gateslam', x: k.x, y: k.y, r: C.boom, n, t: 0, life: 0.7 });
  s.events.push(n ? 'gateslam' : 'gateshut');
  if (k.got >= C.need && !k.rich) {   // the garrison's chest comes off the tower, on his side
    k.rich = true; s.gateRich++;
    k.prize = { x: k.x + (s.hero.x < k.x ? -1 : 1) * (C.open + 9), y: k.y + k.side * 20 - CONFIG.bog.foot, t: 0 };
    s.events.push('gatechest');
  }
}
function gateChase(s, k) {   // the dead garrison climbs out of the ground in rows on the side he came from, and runs for the gateway
  const C = CONFIG.gate, n = Math.min(C.most, Math.floor(C.squad + C.perMin * s.t / 60));
  for (let i = 0; i < n; i++) {
    const e = spawnEnemy(s, 'skeleton', k.x + (i % C.abreast - (C.abreast - 1) / 2) * C.gap, k.y - k.side * (C.from + Math.floor(i / C.abreast) * C.gap) - 3);
    e.riseT = e.riseMax = C.climb; e.gateN = k.n; e.gateT = C.chase;
  }
}
function gateSystem(s, dt) {
  const C = CONFIG.gate, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.gate && s.t >= s.gateT) {
    s.gateT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.gateN, u = j => bogHash(s.bogSeed, 5800 + n, j), d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    let more = 0;   // walkers below him over walkers above him
    for (const e of s.enemies) if (!e.dead && !e.prop && Math.abs(e.x - h.x) < 90 && Math.abs(e.y - h.y) < 120) more += e.y > h.y ? 1 : -1;
    let way = h.moving && Math.abs(h.dirY) > 0.4 ? h.dirY : more || u(1) - 0.5; way = way < 0 ? -1 : 1;
    if (!(h.moving && Math.abs(h.dirY) > 0.4) && more) way = -way;
    const x = h.x + (u(3) - 0.5) * 2 * C.side;
    if (s.watch && Math.abs(s.watch.x - x) < C.half + 14 && Math.abs(s.watch.y - (h.y + foot + way * d)) < 26) way = -way;   // not over the watch fire
    s.gate = { n, x, y: h.y + foot + way * d, st: 'up', stT: 0, gs: 'open', gt: 0, side: -way, into: false, runs: 0, got: 0, rich: false, jolt: 9, prize: null, seed: u(0) };
    s.events.push('gateup');
  }
  const k = s.gate;
  if (!k) return;
  k.stT += dt; k.gt += dt; k.jolt += dt;
  if (k.prize && (k.prize.t += dt) >= C.show) { s.pickups.push({ kind: 'chest', x: k.prize.x, y: k.prize.y }); k.prize = null; }
  if (k.st === 'up') { if (k.stT >= C.rise) { k.st = 'stand'; k.stT = 0; s.events.push('gatestand'); } return; }
  if (k.st === 'fall') {
    if (k.stT >= C.fall * 0.5 && k.stT - dt < C.fall * 0.5) {   // the stones come down on whoever hugs the wall
      const src = s.dmgSrc, near = []; s.dmgSrc = null;
      forEnemiesNear(s, k.x, k.y, C.half + C.near + 8, e => { if (smanPrey(e) && !e.boss && Math.abs(e.x - k.x) < C.half + C.near * 0.5 && Math.abs(e.y + e.r * 0.6 - k.y) < C.near + e.r * 0.6) near.push(e); });
      for (const e of near) if (!e.dead) {
        s.gateStones++; damageEnemy(s, e, C.stone * enemyHpMul(s) * (e.elite ? 0.6 : 1), 0, e.y < k.y ? -1 : 1, C.kb);
        if (!e.dead) e.dazeT = Math.max(e.dazeT || 0, C.stun * (e.elite ? 0.5 : 1));
      }
      s.dmgSrc = src; s.events.push('gatefall');
    }
    if (k.stT >= C.fall && !k.prize) s.gate = null;
    return;
  }
  const dx = h.x - k.x, dy = h.y + foot - k.y, side = dy < 0 ? -1 : 1, away = Math.hypot(dx, dy) > C.far;
  if (away || (k.stT >= C.life && (k.gs === 'open' || k.gs === 'shut'))) { gateFall(s, k); if (!away) s.events.push('gatecrumble'); return; }
  if (Math.abs(dy) < C.deep + 2 && Math.abs(dx) < C.open) k.into = true;   // the hero in the gateway
  else if (Math.abs(dy) >= C.clear || Math.abs(dx) > C.open + 6) {
    if (k.into && side !== k.side && k.gs === 'open') { k.gs = 'arm'; k.gt = 0; k.runs++; s.gateRuns++; k.side = side; gateChase(s, k); s.events.push('gatearm'); }   // through it: the garrison is after him, the old chain gives
    k.into = false; k.side = side;
  }
  if (k.gs === 'arm') {
    let n = 0;
    forEnemiesNear(s, k.x, k.y, C.open + 10, e => { const D = ENEMIES[e.type]; if (smanPrey(e) && !D.float && !D.ghost && !D.wobble && Math.abs(e.x - k.x) < C.open && Math.abs(e.y + e.r * 0.6 - k.y) < C.reach) n++; });
    if ((n >= (k.gt < C.wait ? C.full * 2 : k.gt < C.late ? C.full : 1) || k.gt >= C.hold) && !k.into) { k.gs = 'drop'; k.gt = 0; }
  } else if (k.gs === 'drop') { if (k.gt >= C.drop) gateSlam(s, k); }
  else if (k.gs === 'shut') { if (k.gt >= C.shut) { k.gs = 'lift'; k.gt = 0; s.events.push('gatelift'); } }
  else if (k.gs === 'lift' && k.gt >= C.lift) { k.gs = 'open'; k.gt = 0; }
}

// Обережная борозда (maps with `plough`): a ghost plough stands in the rye near the hero; taking its handles, he drags it
// behind him and its share cuts a furrow. Where the share crosses its own furrow, the ring it closed flares and burns the
// foes inside. Placed by a hash of the run's seed (no s.rng), so a run that never takes one plays out exactly as before
function ploughSystem(s, dt) {
  const C = CONFIG.plough, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.plough && s.t >= s.ploughT) {
    s.ploughT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.ploughN, u = j => bogHash(s.bogSeed, 3700 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.6 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.plough = { n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, a: u(3) < 0.5 ? 0 : Math.PI, t: 0, held: false, ht: 0,
      pts: [], rings: 0, kills: 0, end: null, endT: 0, seed: u(4) };
    s.events.push('ploughup');
  }
  const p = s.plough;
  if (!p) return;
  if (p.end) { if ((p.endT += dt) >= C.fade) s.plough = null; return; }
  p.t += dt;
  if (!p.held) {
    if (h.hp > 0 && !s.over && !h.fly && Math.hypot(h.x - p.x, (h.y + foot - p.y) / 0.8) < C.take) {   // he takes its handles
      p.held = true; p.ht = 0; s.ploughTaken++;
      p.pts.push({ x: p.x, y: p.y });
      addFx(s, { type: 'puff', x: p.x, y: p.y, r: 6, t: 0, life: 0.45 });
      s.events.push('ploughtake');
    } else if (p.t >= C.wait) { p.end = 'gone'; s.ploughGone++; s.events.push('ploughgone'); }
    return;
  }
  p.ht += dt;
  const fx = h.x, fy = h.y + foot, dx = fx - p.x, dy = fy - p.y, d = Math.hypot(dx, dy);
  if (d > C.back) { p.x = fx - dx / d * C.back; p.y = fy - dy / d * C.back; }   // dragged on its traces
  if (d > 0.5) p.a = Math.atan2(dy, dx);
  ploughCut(s, p);
  if (p.ht >= C.dur || h.hp <= 0) {   // the plough falls to dust; the furrow fades
    p.end = 'dust'; p.held = false;
    addFx(s, { type: 'ploughdust', x: p.x, y: p.y, a: p.a, t: 0, life: 0.9 });
    s.events.push('ploughend');
  }
}
// Скирда (maps with `rick`): a hay rick stands up out of the rye near the hero. Walkers wading through its hay are slowed;
// the hero's blows (it lies in the grid beside the lanterns) or a burning foe wading in set it alight, and while it burns
// it sets alight every foe round it and flings burning tufts at those further off. Placed by a hash of the run's seed
function rickIn(k, x, y, pad) { const C = CONFIG.rick; return Math.hypot(x - k.x, (y - k.y) / C.squash) < C.r + pad; }
function rickSlows(s, e, def) {   // a walker wading through the loose hay of a rick not yet alight
  const k = s.rick;
  return !k.lit && !k.end && k.t >= CONFIG.rick.rise && !e.boss && !def.float && !def.ghost && !def.wobble && rickIn(k, e.x, e.y + e.r * 0.6, e.r * 0.6);
}
function rickCatch(s, o, k) {   // a foe catches fire from the rick
  const C = CONFIG.rick;
  if (o.dead || o.prop || o.under || o.sleep || o.boss) return false;
  if (!(o.burnT > 0)) { o.burnT = 0; o.burnAcc = 0; o.burnDmg = 0; o.burnSrc = null; }
  o.burnT = Math.max(o.burnT, C.catch); o.burnDmg = Math.max(o.burnDmg, C.fire * enemyHpMul(s));
  if (o.rickN !== k.n) { o.rickN = k.n; k.set++; s.rickSet++; }
  return true;
}
function rickLight(s, k, how) {
  const C = CONFIG.rick;
  k.lit = true; k.litT = 0; k.tick = C.tick; k.emberT = C.ember * 0.5;
  s.rickLit++; if (how === 'foe') s.rickByFoe++;
  addFx(s, { type: 'ricklit', x: k.x, y: k.y, t: 0, life: 0.6 });
  s.events.push('ricklit');
}
function rickHit(s, k) {   // a weapon's blow on the rick (damageEnemy): straw flies; the `hits`-th sets it alight
  const C = CONFIG.rick;
  if (k.lit || k.end || k.t < C.rise || s.t - k.restAt < C.rest) return;
  k.restAt = s.t; k.hits++;
  addFx(s, { type: 'rickhit', x: k.x, y: k.y, seed: (k.seed + k.hits * 0.29) % 1, t: 0, life: 0.4 });
  if (k.hits >= C.hits) rickLight(s, k, 'hit'); else s.events.push('rickhit');
}
function rickSystem(s, dt) {
  const C = CONFIG.rick, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.rick && s.t >= s.rickT) {
    s.rickT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.rickN, u = j => bogHash(s.bogSeed, 4100 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.rick = { id: s.nextId++, prop: true, rick: true, n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, r: C.r, t: 0, hits: 0, restAt: -1e9,
      lit: false, litT: 0, tick: 0, emberT: 0, embers: [], flung: 0, set: 0, end: null, endT: 0, dead: false, hid: true, seed: u(3) };
    addFx(s, { type: 'rickup', x: s.rick.x, y: s.rick.y, seed: s.rick.seed, t: 0, life: C.rise + 0.4 });
    s.events.push('rickup');
  }
  const k = s.rick;
  if (!k) return;
  k.t += dt; k.hid = k.t < C.rise * 0.5 || !!k.end;   // not in the grid till it stands half up
  for (const m of k.embers) m.t += dt;
  while (k.embers.length && k.embers[0].t >= C.fly) {   // a burning tuft falls: all round where it lands catch fire
    const m = k.embers.shift();
    forEnemiesNear(s, m.tx, m.ty, C.land, o => { if (Math.hypot(o.x - m.tx, o.y - m.ty) < C.land + (o.r || 0)) rickCatch(s, o, k); });
    addFx(s, { type: 'rickland', x: m.tx, y: m.ty, t: 0, life: 0.4 });
  }
  if (k.end) { if ((k.endT += dt) >= C.fade && !k.embers.length) s.rick = null; return; }
  if (!k.lit) {
    if (k.t >= C.life) { k.end = 'gone'; k.dead = true; s.rickGone++; addFx(s, { type: 'rickgone', x: k.x, y: k.y, seed: k.seed, t: 0, life: C.fade }); s.events.push('rickgone'); return; }
    if (k.t < C.rise) return;
    let lit = false;   // a foe alight wading into the hay
    forEnemiesNear(s, k.x, k.y, C.r + 8, e => { if (!lit && !e.prop && !e.dead && e.burnT > 0 && rickIn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) lit = true; });
    if (lit) rickLight(s, k, 'foe');
    return;
  }
  k.litT += dt;
  if (k.litT >= C.burn) {   // it falls in
    k.end = 'out'; k.dead = true; s.rickBest = Math.max(s.rickBest, k.set);
    addFx(s, { type: 'rickout', x: k.x, y: k.y, seed: k.seed, t: 0, life: C.fade });
    s.events.push('rickout');
    return;
  }
  if ((k.tick += dt) >= C.tick) {   // the flames take all round it
    k.tick -= C.tick;
    forEnemiesNear(s, k.x, k.y, C.R + 6, o => { if (!o.prop && rickIn(k, o.x, o.y + o.r * 0.6, C.R - C.r + o.r * 0.6)) rickCatch(s, o, k); });
  }
  if ((k.emberT -= dt) <= 0) {   // a burning tuft flies off to a foe further out, not yet alight
    k.emberT += C.ember;
    const far = [];
    forEnemiesNear(s, k.x, k.y, C.emberR, o => { if (!o.prop && !o.dead && !o.under && !o.sleep && !o.boss && !(o.burnT > 0) && !rickIn(k, o.x, o.y + o.r * 0.6, C.R - C.r + o.r * 0.6) && Math.hypot(o.x - k.x, o.y - k.y) < C.emberR) far.push(o); });
    if (far.length) {
      const o = far[Math.floor(bogHash(s.bogSeed, 4200 + k.n * 131 + k.flung, 0) * far.length)];
      k.flung++; s.rickEmbers++;
      k.embers.push({ x: k.x, y: k.y - 10, tx: o.x, ty: o.y, t: 0 });
    }
  }
}
// Самовар (maps with `samovar`): the mowers' samovar stands in the rye near the hero, pine cones spilled round it. A cone he
// runs over flies into its pipe; all of them in, it boils and jets of steam go round it, scalding the foes they pass; then
// he may drink its tea. Placed by a hash of the run's seed (no s.rng), so a run that never goes near one plays out as before
function samJet(k, x, y, pad) {   // is this spot in a jet of steam? (in the plane of the ground, `squash` as deep as wide)
  const C = CONFIG.samovar, dx = x - k.x, dy = (y - k.y) / C.squash;
  for (let i = 0; i < C.jets; i++) {
    const a = k.a + i * Math.PI * 2 / C.jets, on = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
    if (on > 0 && on < C.len + pad && off < C.w * (0.35 + 0.65 * Math.min(1, on / C.len)) + pad) return true;
  }
  return false;
}
function samSet(s, k, st, ev) { k.st = st; k.stT = 0; s.events.push(ev); }
function samovarSystem(s, dt) {
  const C = CONFIG.samovar, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.samovar && s.t >= s.samT) {
    s.samT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.samN, u = j => bogHash(s.bogSeed, 4700 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), x = h.x + Math.cos(a) * d, y = h.y + foot + Math.sin(a) * d * 0.8, cones = [];
    for (let i = 0; i < C.cones; i++) {
      const b = (i + 0.6 * u(10 + i)) / C.cones * Math.PI * 2 + u(3) * 6, r = C.ring[0] + u(20 + i) * (C.ring[1] - C.ring[0]);
      cones.push({ x: x + Math.cos(b) * r, y: y + Math.sin(b) * r * C.squash, ft: -1, hx: 0, hy: 0 });   // `ft`: s in the air, −1 while it lies; from where the hero threw it
    }
    s.samovar = { n, x, y, t: 0, st: 'cold', stT: 0, cones, fed: 0, a: u(4) * Math.PI * 2, tick: 0, hits: 0, kills: 0, seed: u(0) };
    s.events.push('samup');
  }
  const k = s.samovar;
  if (!k) return;
  k.t += dt; k.stT += dt;
  if (k.st === 'gone') { if (k.stT >= C.fade) s.samovar = null; return; }
  if (k.st === 'cold') {
    for (const c of k.cones) {
      if (c.ft < 0) {
        if (k.t < C.rise || h.hp <= 0 || s.over || h.fly || Math.hypot(h.x - c.x, (h.y + foot - c.y) / C.squash) >= C.take) continue;
        c.ft = 0; c.hx = h.x; c.hy = h.y; s.samCones++; s.events.push('samcone');   // he scoops it up and throws it
      } else if (c.ft < C.fly && (c.ft += dt) >= C.fly) {   // into the pipe
        k.fed++;
        addFx(s, { type: 'samfuel', x: k.x, y: k.y, seed: (k.seed + k.fed * 0.31) % 1, t: 0, life: 0.6 });
        s.events.push('samfuel');
      }
    }
    if (k.fed >= C.cones) samSet(s, k, 'whistle', 'samwhistle');
    else if (k.t >= C.life && !k.cones.some(c => c.ft >= 0 && c.ft < C.fly)) { s.samCold++; samSet(s, k, 'gone', 'samcold'); }
    return;
  }
  if (k.st === 'whistle') { if (k.stT >= C.whistle) { k.tick = 0; s.samBoils++; samSet(s, k, 'boil', 'samboil'); } return; }
  if (k.st === 'boil') {
    k.a += C.spin * dt;
    for (const z of s.hazards) if (flyingShot(z) && samJet(k, z.x, z.y + foot, z.r || 0)) {   // a shot that flies into the steam
      z.dead = true; s.samShots++; s.events.push('blowoff'); addFx(s, { type: 'blown', x: z.x, y: z.y, vx: z.x - k.x, vy: z.y + foot - k.y, t: 0, life: 0.3 });
    }
    if ((k.tick -= dt) <= 0) {
      k.tick += C.tick;
      const src = s.dmgSrc, dmg = C.dmg * enemyHpMul(s); s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
      forEnemiesNear(s, k.x, k.y, C.len + 12, e => {
        if (e.prop || e.dead || e.under || e.sleep || e.thrall || e.calm || !samJet(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) return;
        const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1;
        if (e.steamN !== k.n) { e.steamN = k.n; k.hits++; s.samHits++; }
        damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : C.kb);
        if (e.dead && !e.illusion) { k.kills++; s.samKills++; }
      });
      s.softHit = false; s.dmgSrc = src;
    }
    if (k.stT >= C.boil) { s.samBest = Math.max(s.samBest, k.kills); samSet(s, k, 'tea', 'samtea'); }
    return;
  }
  if (h.hp > 0 && !s.over && !h.fly && Math.hypot(h.x - k.x, (h.y + foot - k.y) / C.squash) < C.cup) {   // he drinks
    const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + C.heal); s.briskT = C.brisk; s.samTeas++;
    if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
    addFx(s, { type: 'samcup', x: h.x, y: h.y, t: 0, life: 0.9 });
    samSet(s, k, 'gone', 'samcup');
  } else if (k.stT >= C.tea) samSet(s, k, 'gone', 'samcool');
}
// Драконье яйцо (maps with `drake`): an egg in a nest near the hero. He picks it up and warms it, the faster the more fires
// burn about him; it hatches, and the little dragon flies with him a while, breathing blue fire where the crowd is thickest
// and drinking up the burning ground. Placed by a hash of the run's seed (no s.rng), so a run that never picks one up plays
// out as before
// the open pools of lava within `r` of a spot, as [x, y] (none but on Пепельная пустошь). They lie where the renderer lays its
// ground patches: at most one to a cell of 120 px, by the same hash (its `hash(x, y)` is bogHash with 0 for the third key);
// those with q under 0.3 are crusted over
function lavaPools(s, x, y, r) {
  const out = [], C = 120 / CONFIG.pixelsPerUnit;
  if (MAPS[s.mapId].look.patch !== 'lavaPool') return out;
  for (let cx = Math.floor((x - r) / C); cx <= Math.floor((x + r) / C); cx++) for (let cy = Math.floor((y - r) / C); cy <= Math.floor((y + r) / C); cy++) {
    const q = bogHash(cx * 3 + 1, cy * 5 + 2, 0);
    if (q < 0.3 || q >= 0.55) continue;
    const px = (cx + bogHash(cx, cy + 7, 0)) * C, py = (cy + bogHash(cx + 3, cy, 0)) * C;
    if (Math.hypot(px - x, (py - y) / CONFIG.drake.squash) < r) out.push([px, py]);
  }
  return out;
}
function drakeFires(s) {   // how many fires are near enough to warm the egg
  const C = CONFIG.drake, h = s.hero, fy = h.y + CONFIG.bog.foot;
  let n = lavaPools(s, h.x, fy, C.pool + C.near).length;
  for (const z of s.hazards) if (z.kind === 'ember' && !z.dead && Math.hypot(z.x - h.x, z.y - h.y) < z.r + C.near) n++;
  if (s.rift && s.rift.open && riftDist(s.rift.pts, h.x, fy) < CONFIG.rift.w + C.near) n++;
  for (const v of s.geysers) { const P = geyserPhase(v); if (P && P.blow && Math.hypot(v.x - h.x, v.y - fy) < CONFIG.geyser.r + C.near) n++; }
  return n;
}
function drakeShell(s, dmg) {   // fire that burns the hero while he holds the egg: half of the heat goes into the shell
  const k = s.drake;
  if (!k || k.st !== 'held') return dmg;
  k.heat += CONFIG.drake.gulp; s.drakeGulps++;
  return dmg * CONFIG.drake.cool;
}
function drakeIn(k, a, e) {   // does the breath, blown toward `a`, reach this foe?
  const C = CONFIG.drake, r = e.r * 0.6, dx = e.x - k.x, dy = e.y + r - k.y, on = dx * Math.cos(a) + dy * Math.sin(a);
  return on > -6 && on < C.len + r && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < 5 + Math.max(0, on) * C.flare + r;
}
const drakePrey = e => !(e.prop || e.dead || e.under || e.sleep || e.thrall || e.calm);
function drakeAim(s, k) {   // the way where the breath reaches most foes (an elite counts for three, a guardian for six); null: nobody
  const C = CONFIG.drake, near = [];
  forEnemiesNear(s, k.x, k.y, C.len + 14, e => { if (drakePrey(e)) near.push(e); });
  let best = 0, at = null;
  if (near.length) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    let n = 0;
    for (const e of near) if (drakeIn(k, a, e)) n += e.boss ? 6 : e.elite ? 3 : 1;
    if (n > best) { best = n; at = a; }
  }
  return at;
}
function drakeBurn(s, k, dmg, pick, kb) {   // the hatching burst or a lick of its breath: every foe `pick` takes in is struck
  const C = CONFIG.drake, src = s.dmgSrc; s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, k.x, k.y, C.len + 14, e => {
    if (!drakePrey(e) || !pick(e)) return;
    const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1, hit = dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1);
    if (e.drakeN !== k.n) { e.drakeN = k.n; k.hits++; s.drakeHits++; }
    damageEnemy(s, e, hit, dx / d, dy / d, e.boss ? 0 : kb);
    if (e.dead) { if (!e.illusion) { k.kills++; s.drakeKills++; } }
    else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = hit * 0.5; e.burnSrc = null; e.burnAcc = 0; }
  });
  s.softHit = false; s.dmgSrc = src;
}
function drakeSystem(s, dt) {
  const C = CONFIG.drake, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.drake) {
    s.drakeT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.drakeN, u = j => bogHash(s.bogSeed, 4900 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.drake = { n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, t: 0, st: 'egg', stT: 0, heat: 0, fires: 0, part: 0, face: 1, aim: 0, a: 0, blow: 0, cd: 0, tick: 0, sip: 0, hits: 0, kills: 0, seed: u(0) };
    s.events.push('drakeup');
  }
  const k = s.drake;
  k.t += dt; k.stT += dt;
  if (k.st === 'gone' || k.st === 'lost') { if (k.stT >= C.fade) s.drake = null; return; }
  if (k.st === 'egg') {
    if (k.t >= C.rise && h.hp > 0 && !s.over && !h.fly && Math.hypot(h.x - k.x, (h.y + foot - k.y) / C.squash) < C.take) { k.st = 'held'; k.stT = 0; s.drakeTaken++; s.events.push('draketake'); }
    else if (k.t >= C.life) { k.st = 'lost'; k.stT = 0; s.drakeLost++; s.events.push('drakecold'); }
    return;
  }
  if (k.st === 'held') {
    k.fires = Math.min(C.most, drakeFires(s));
    if (k.fires) s.drakeWarm += dt;
    k.heat += (C.base + C.warm * k.fires) * dt;
    const part = Math.min(3, Math.floor(k.heat / C.need * 4));
    if (k.heat >= C.need) {   // it leaps out of his hands
      k.st = 'hatch'; k.stT = 0; k.part = 3; k.face = h.facing || 1; k.x = h.x + k.face * C.side; k.y = h.y + foot; s.events.push('drakewake');
    } else if (part > k.part) { k.part = part; s.events.push('drakecrack'); addFx(s, { type: 'drakechip', x: h.x, y: h.y, seed: (k.seed + part * 0.31) % 1, t: 0, life: 0.5 }); }
    return;
  }
  if (k.st === 'hatch') {
    if (k.stT < C.hatch) return;
    k.st = 'fly'; k.stT = 0; k.cd = 1.1; k.sip = 0.8; s.drakeHatched++;
    drakeBurn(s, k, C.burstDmg, e => Math.hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) < C.burst + e.r * 0.6, C.kb);
    addFx(s, { type: 'drakehatch', x: k.x, y: k.y, r: C.burst, seed: k.seed, t: 0, life: 0.9 });
    s.events.push('drakehatch');
    return;
  }
  // it flies behind his shoulder, and before him on the side where it breathes
  const on = k.blow > 0, tx = on ? h.x + Math.cos(k.aim) * C.side : h.x - (h.facing || 1) * C.side, ty = h.y + foot + (on ? Math.sin(k.aim) * C.side * C.squash : 0), g = Math.min(1, 6 * dt);
  k.x += (tx - k.x) * g; k.y += (ty - k.y) * g;
  if (!on) k.face = h.facing || 1;
  if ((k.sip -= dt) <= 0) {   // burning ground near him: it drinks up the fire
    let at = null, bd = C.sip;
    for (const z of s.hazards) if (z.kind === 'ember' && !z.dead) { const d = Math.hypot(z.x - h.x, z.y - h.y) - z.r; if (d < bd) { bd = d; at = z; } }
    if (at) {
      at.dead = true; k.sip = C.sipGap; k.cd -= C.quick; s.drakeSips++;
      addFx(s, { type: 'drakesip', x: at.x, y: at.y, seed: (at.x * 0.37 + at.y * 0.61) % 1, t: 0, life: 0.45 });
      s.events.push('drakesip');
    }
  }
  if (on) {
    k.a = k.aim + Math.sin((1 - k.blow / C.blow) * Math.PI * 2) * C.sway;
    if ((k.tick -= dt) <= 0) { k.tick += C.tick; drakeBurn(s, k, C.dmg, e => drakeIn(k, k.a, e), 30); }
    if ((k.blow -= dt) <= 0) { k.blow = 0; k.cd = C.gap; }
  } else if (k.stT >= C.dur) {
    s.drakeBest = Math.max(s.drakeBest, k.kills); k.st = 'gone'; k.stT = 0;
    s.pickups.push({ kind: 'coin', x: k.x, y: k.y - foot, v: C.gold });
    s.events.push('drakebye');
  } else if ((k.cd -= dt) <= 0) {
    const a = drakeAim(s, k);
    if (a === null) k.cd = 0.3;
    else { k.aim = k.a = a; k.blow = C.blow; k.tick = 0.1; k.face = Math.cos(a) < -0.01 ? -1 : 1; s.drakeBlows++; s.events.push('drakefire'); }
  }
}
// Снеговик (maps with `snowman`): a ball of snow the hero rolls before him till it is big enough, then leaves: it stands up as
// a snowman and pelts the foes, casters first. Placed by a hash of the run's seed
const smanK = (pair, q) => pair[0] + (pair[1] - pair[0]) * q;
const smanSolid = k => k.st === 'ball' || k.st === 'up' || k.st === 'man';
function smanStops(s, z) { const k = s.sman; return smanSolid(k) && Math.hypot(z.x - k.x, z.y + CONFIG.bog.foot - k.y) < smanK(CONFIG.snowman.r, k.q) + z.r * 0.5; }
function smanCatch(s, z) {   // a yeti's ball runs into it: it sticks to the ball, on the snowman it breaks up
  const C = CONFIG.snowman, k = s.sman;
  if (!smanSolid(k) || Math.hypot(z.x - k.x, z.y + CONFIG.bog.foot - k.y) >= smanK(C.r, k.q) + z.r) return false;
  z.dead = true; s.smanYeti++;
  addFx(s, { type: 'smanhit', x: k.x, y: k.y, r: smanK(C.r, k.q) + 6, seed: k.seed, t: 0, life: 0.5 });
  s.events.push('smanstick');
  if (k.st === 'ball') { k.idle = 0; smanGrow(s, k, C.yeti); }
  return true;
}
function smanGrow(s, k, dq) {
  const a = Math.floor(k.q * 4);
  k.q = Math.min(1, k.q + dq);
  const b = Math.floor(k.q * 4);
  if (b > a) { addFx(s, { type: 'smangrow', x: k.x, y: k.y, r: smanK(CONFIG.snowman.r, k.q), t: 0, life: 0.45 }); if (b < 4) s.events.push('smangrow' + b); }
}
const smanPrey = e => !(e.prop || e.dead || e.under || e.sleep || e.thrall || e.calm || e.riseT > 0);
function smanAim(s, k) {   // a caster with a spell in his hand, else any foe that shoots, else the one nearest the hero
  const h = s.hero; let best = null, bw = -1, bd = 0;
  const reach = smanK(CONFIG.snowman.reach, k.q);
  forEnemiesNear(s, k.x, k.y, reach, e => {
    if (!smanPrey(e) || Math.hypot(e.x - k.x, e.y - k.y) > reach) return;
    const R = ENEMIES[e.type].ranged, w = R ? e.state === 'cast' ? 2 : 1 : 0, d = Math.hypot(e.x - h.x, e.y - h.y);
    if (w > bw || w === bw && d < bd) { best = e; bw = w; bd = d; }
  });
  return best;
}
function smanStrike(s, e, dmg, nx, ny, kb) {
  const C = CONFIG.snowman, D = ENEMIES[e.type], cast = e.state === 'cast' && D.ranged && !D.ranged.arrow;
  damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : kb);
  if (cast && e.state !== 'cast') s.smanSpoilt++;
  if (e.dead) return !e.illusion;
  if (!e.boss) { e.slowT = Math.max(e.slowT || 0, C.chill); e.slowBy = 'ice'; }
  return false;
}
function smanRoll(s, k, dt) {   // the hero against the ball: walking he rolls it before him, it swings round to his way
  const C = CONFIG.snowman, h = s.hero, foot = CONFIG.bog.foot, R = smanK(C.r, k.q) + h.r, dx = k.x - h.x, dy = k.y - h.y - foot, d = Math.hypot(dx, dy);
  k.push = false;
  if (!(h.hp > 0) || s.over || h.fly || inMortar(s) || d >= R + 1) return;
  const dash = h.dashT > 0, ux = dash ? h.dashX : h.dirX, uy = dash ? h.dashY : h.dirY, go = (dash || h.moving) && dx * ux + dy * uy > -0.3 * d;
  if (!go && d >= R) return;
  let a = d > 0.01 ? Math.atan2(dy, dx) : 0;
  if (go) {
    let da = Math.atan2(uy, ux) - a;
    if (da > Math.PI) da -= Math.PI * 2; else if (da < -Math.PI) da += Math.PI * 2;
    const st = C.steer * dt; a += Math.max(-st, Math.min(st, da));
  }
  const nx = h.x + Math.cos(a) * R, ny = h.y + foot + Math.sin(a) * R, mx = nx - k.x, my = ny - k.y, run = Math.hypot(mx, my);
  k.x = nx; k.y = ny;
  if (!go || run < 1e-6) return;
  k.push = true; k.idle = 0; k.ux = mx / run; k.uy = my / run; k.roll += run / smanK(C.r, k.q); k.run += run; s.smanRolled += run;
  if (k.run - k.mark >= 4) { k.mark = k.run; k.tr.push({ x: k.x, y: k.y, r: smanK(C.r, k.q), t: s.t }); if (k.tr.length > 70) k.tr.shift(); }
  if (s.t >= k.sndT) { k.sndT = s.t + 0.24; s.events.push('smanroll'); }
  smanGrow(s, k, run / C.full * (bankAt(s, k.x, k.y) ? C.bank : 1) * (s.wind ? C.gale : 1));
  const m = run / dt;   // walkers in its way are shoved aside
  if (m < 15) return;
  const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, k.x, k.y, R, e => {
    if (!smanPrey(e) || e.blink || s.t < (e.smanAt || 0)) return;
    const D = ENEMIES[e.type]; if (D.float || D.ghost || D.wobble) return;
    const ex = e.x - k.x, ey = e.y + e.r * 0.5 - k.y, ed = Math.hypot(ex, ey) || 0.01;
    if (ed >= smanK(C.r, k.q) + e.r) return;
    e.smanAt = s.t + C.again; s.smanNudge++;
    const side = ex * k.uy - ey * k.ux >= 0 ? 1 : -1, px = k.uy * side * 0.8 + k.ux * 0.6, py = -k.ux * side * 0.8 + k.uy * 0.6;
    if (smanStrike(s, e, C.nudge, px, py, C.shove)) { k.kills++; s.smanKills++; }
    addFx(s, { type: 'smanhit', x: e.x, y: e.y + e.r * 0.5, r: 7, seed: 0.3, t: 0, life: 0.35 });
    s.events.push('smanbump');
  });
  s.dmgSrc = src;
}
function smanSystem(s, dt) {
  const C = CONFIG.snowman, h = s.hero, foot = CONFIG.bog.foot;
  if (s.smanBalls.length) smanFly(s, dt);
  if (!s.sman && s.t >= s.smanT) {
    s.smanT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.smanN, u = j => bogHash(s.bogSeed, 5100 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.sman = { n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, t: 0, st: 'ball', stT: 0, q: 0, roll: u(3) * 6, ux: 1, uy: 0, push: false, idle: 0, run: 0, mark: 0, sndT: 0, tr: [], face: 1, cd: 0, wind: 0, at: 0, hits: 0, kills: 0, drip: 0, seed: u(0) };
    s.events.push('smanfound');
  }
  const k = s.sman;
  if (!k) return;
  k.t += dt; k.stT += dt;
  while (k.tr.length && s.t - k.tr[0].t > 5) k.tr.shift();
  if (k.st === 'gone' || k.st === 'lost') { if (k.stT >= C.fade) s.sman = null; return; }
  const v = s.spring, hot = v && springWarm(v) > 0 && springIn(v, k.x, k.y);   // Горячий источник: it melts
  if (hot && s.t >= k.drip) { k.drip = s.t + 0.3; addFx(s, { type: 'puff', x: k.x, y: k.y - 6, r: 4, t: 0, life: 0.6 }); }
  if (k.st === 'ball') {
    if (k.t < C.rise) return;
    k.idle += dt;
    smanRoll(s, k, dt);
    if (hot) k.q = Math.max(0, k.q - C.melt * dt);
    if (k.q >= 1 || k.q >= C.least && k.idle >= C.leave) {
      k.st = 'up'; k.stT = 0; k.push = false; k.face = h.x < k.x ? -1 : 1; s.smanUp++; if (k.q >= 1) s.smanBig++;
      s.events.push('smanup');
    } else if (k.idle >= C.life) { k.st = 'lost'; k.stT = 0; s.smanLost++; s.events.push('smanlost'); }
    return;
  }
  smanWall(s, k);
  if (k.st === 'up') {
    if (k.stT < C.up) return;
    k.st = 'man'; k.stT = 0; k.cd = 0.25;
    addFx(s, { type: 'smanup', x: k.x, y: k.y, r: smanK(C.r, k.q), seed: k.seed, t: 0, life: 0.7 });
    s.events.push('smanstand');
    return;
  }
  if (hot) k.stT += dt * (C.thaw - 1);
  if (k.wind > 0) {
    const e = s.enemies.find(o => o.id === k.at && !o.dead);
    if (e) k.face = e.x < k.x ? -1 : 1;
    if ((k.wind -= dt) <= 0) {
      k.wind = 0; k.cd = smanK(C.gap, k.q) - C.windup;
      if (e) {
        s.smanThrows++;
        s.smanBalls.push({ x0: k.x + k.face * (6 + 7 * k.q), y0: k.y, up: 9 + 13 * k.q, x: e.x, y: e.y + e.r * 0.5, at: e.id, q: k.q, n: k.n, t: 0 });
        s.events.push('smanthrow');
      }
    }
  } else if (k.stT >= smanK(C.dur, k.q)) {
    s.smanBest = Math.max(s.smanBest, k.kills); k.st = 'gone'; k.stT = 0;
    s.pickups.push({ kind: 'coin', x: k.x, y: k.y - foot, v: Math.round(smanK(C.gold, k.q)) });
    s.events.push('smanbye');
  } else if ((k.cd -= dt) <= 0) {
    const e = smanAim(s, k);
    if (!e) k.cd = 0.2; else { k.at = e.id; k.wind = C.windup; k.face = e.x < k.x ? -1 : 1; }
  }
}
function smanWall(s, k) {   // walkers go round him
  const r = smanK(CONFIG.snowman.r, k.q);
  forEnemiesNear(s, k.x, k.y, r + 8, e => {
    if (e.dead || e.boss || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const D = ENEMIES[e.type]; if (D.float || D.wobble || D.ghost || e.state === 'sky') return;
    const ex = e.x - k.x, ey = e.y + e.r * 0.5 - k.y, ed = Math.hypot(ex, ey) || 0.01, rr = r + e.r * 0.7;
    if (ed < rr) { e.x = k.x + ex / ed * rr; e.y = k.y + ey / ed * rr - e.r * 0.5; }
  });
}
function smanFly(s, dt) {   // his snowballs, each after its foe
  const C = CONFIG.snowman, src = s.dmgSrc;
  for (const b of s.smanBalls) {
    b.t += dt;
    const e = s.enemies.find(o => o.id === b.at && !o.dead);
    if (e) { b.x = e.x; b.y = e.y + e.r * 0.5; }
    if (b.t < C.fly) continue;
    b.dead = true;
    const r = smanK(C.splash, b.q), hit = [];
    forEnemiesNear(s, b.x, b.y, r + 10, o => { if (smanPrey(o) && Math.hypot(o.x - b.x, o.y + o.r * 0.5 - b.y) < r + o.r * 0.5) hit.push(o); });
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    for (const o of hit) {
      if (o.dead) continue;
      const dx = o.x - b.x0, dy = o.y - b.y0, d = Math.hypot(dx, dy) || 1, k = s.sman && s.sman.n === b.n ? s.sman : null;
      s.smanHits++; if (k) k.hits++;
      if (smanStrike(s, o, smanK(C.dmg, b.q), dx / d, dy / d, C.kb)) { s.smanKills++; if (k) k.kills++; }
    }
    s.dmgSrc = src;
    addFx(s, { type: 'smanhit', x: b.x, y: b.y, r, seed: b.t + b.x * 0.01, t: 0, life: 0.4 });
    s.events.push('smanhit');
  }
  s.smanBalls = s.smanBalls.filter(b => !b.dead);
}
// Росянка (maps with `sundew`): a giant sundew unfolds near the hero and every beat snaps at whoever is nearest to it, foe
// or hero. Fed in time it blooms and gives the hero twice what it ate; not fed it withers. Placed by a hash of the run's seed
const dewDist = (k, x, y) => Math.hypot(x - k.x, (y - k.y) / CONFIG.sundew.squash);
const dewable = e => !e.prop && !e.boss && !ENEMIES[e.type].ghost && (e.elite ? !e.dead && !e.sleep && !e.under && !e.illusion && !(e.riseT > 0) && !e.blink && !e.bub : edible(e));
function dewPrey(s, k) {   // whom it leans to: the nearest within reach, a foe or 'hero' (never one in the air on a geyser's steam)
  const C = CONFIG.sundew, h = s.hero;
  let best = null, bd = C.reach;
  forEnemiesNear(s, k.x, k.y, C.reach, e => {
    if (!dewable(e)) return;
    const d = dewDist(k, e.x, e.y + e.r * 0.6);
    if (d < bd) { bd = d; best = e; }
  });
  return !h.fly && dewDist(k, h.x, h.y + CONFIG.bog.foot) < bd ? 'hero' : best;
}
// it gives back what it ate: in bloom it comes flying to the hero, `spill` × its worth, and he mends; withering it drops it
function dewSpill(s, k) {
  const C = CONFIG.sundew, h = s.hero, up = k.end === 'bloom', n = up ? C.gems : Math.min(6, k.ate), v = k.xp * (up ? C.spill : 1) / Math.max(1, n);
  if (v > 0) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + k.seed * 6, r = up ? 12 + (i % 3) * 5 : 7 + (i % 2) * 4, g = dropGem(s, k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * C.squash, v);
    if (up) { g.mag = true; g.age = -0.15 - (i % 4) * 0.08; }   // out first, then home to him
  }
  if (v > 0) s.dewXp += v * n;
  if (up) {
    const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + C.heal); s.dewBlooms++;
    if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
  } else s.dewWithers++;
  s.events.push(up ? 'dewbloom' : 'dewgone');
}
function sundewSystem(s, dt) {
  const C = CONFIG.sundew, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.sundew && s.t >= s.sundewT) {
    s.sundewT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.dewN, u = j => bogHash(s.bogSeed, 4500 + n, j);
    let x = 0, y = 0;
    for (let j = 0; j < 8; j++) {   // on firm ground
      const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(j * 2 + 1) - 0.5) * (1.4 + j * 0.6) : u(j * 2 + 1) * Math.PI * 2, d = C.dist[0] + u(j * 2 + 2) * (C.dist[1] - C.dist[0]);
      x = h.x + Math.cos(a) * d; y = h.y + foot + Math.sin(a) * d * 0.9;
      if (!bogAt(s, x, y) && !bogAt(s, x - 12, y) && !bogAt(s, x + 12, y)) break;
    }
    s.sundew = { n, x, y, t: 0, cd: C.gap, ate: 0, xp: 0, onHero: 0, prey: 0, snapAt: -1e9, tx: 0, ty: 0, meal: null, flip: false, end: null, endT: 0, seed: u(0) };
    s.events.push('dewup');
  }
  const k = s.sundew;
  if (!k) return;
  k.t += dt;
  if (k.end) {
    const was = k.endT; k.endT += dt;
    if (k.end === 'bloom' && was < C.swell && k.endT >= C.swell) dewSpill(s, k);   // the flower opens
    if (k.endT >= C[k.end]) s.sundew = null;
    return;
  }
  if (k.t < C.rise) return;
  if (k.t >= C.life) { k.end = 'wither'; k.prey = 0; dewSpill(s, k); return; }
  k.cd -= dt;
  if (k.cd >= C.wind) { k.prey = 0; k.onHero = 0; return; }
  const prey = dewPrey(s, k), me = prey === 'hero';
  k.prey = me ? -1 : prey ? prey.id : 0;   // whom it leans to: −1 the hero, else the foe's id
  k.onHero = me ? k.onHero + dt : 0;
  if (!prey) { k.cd = Math.max(k.cd, C.look); return; }
  if (k.cd > 0 || (me && (k.onHero < C.wind || h.iframes > 0 || h.dashT > 0))) return;
  k.cd = C.gap; k.snapAt = s.t; k.onHero = 0;
  k.tx = prey === 'hero' ? h.x : prey.x; k.ty = prey === 'hero' ? h.y : prey.y; k.meal = null;
  if (me) { if (hurtHero(s, C.hurt, 'sundew', k.x, k.y)) s.dewHits++; s.events.push('dewbite'); return; }
  if (prey.elite) {   // a mouthful of an elite
    s.dewBites++; k.xp += prey.xp * C.bite;
    const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
    damageEnemy(s, prey, prey.maxHp * C.bite, 0, 0, 0);
    s.dmgSrc = src;
  } else {   // gone whole: it counts as felled, its crystals stay in the flower
    prey.dead = true; k.meal = prey.spr || ENEMIES[prey.type].sprite; k.flip = h.x < prey.x;
    k.xp += prey.xp; s.kills++; s.killsBy[prey.type] = (s.killsBy[prey.type] || 0) + 1; s.dewEaten++;
  }
  k.ate++;
  s.events.push('dewsnap');
  if (k.ate >= C.need) { k.end = 'bloom'; k.prey = 0; s.events.push('dewfed'); }
}
// Сухостой (maps with `deadwood`): a dead tree comes out of the mist near the hero. The hero's blows (it lies in the grid
// beside the lanterns) fell it away from the blow that does it: it creaks, then comes down on all under its trunk, and the
// trunk lies there as a row of logs (s.mounds with `trunk`) walkers must go round. Placed by a hash of the run's seed
function dwDir(s, k, nx, ny) {   // the way it falls: of the sixteen ways round, the one with the most foes under the trunk, never one
  // that would come down on the hero where he stands; on a tie the nearest to away from the blow (or from the hero)
  const h = s.hero, C = CONFIG.deadwood, step = Math.PI / 8;
  const a0 = Math.round((Math.hypot(nx, ny) > 0.1 ? Math.atan2(ny, nx) : Math.atan2(k.y - h.y - CONFIG.bog.foot, k.x - h.x)) / step) * step;
  let best = -1, ba = a0;
  for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * step;   // 0, −1, +1, −2, +2 … sixteenths from away
    k.ux = Math.cos(a); k.uy = Math.sin(a);
    if (dwOn(k, h.x, h.y + CONFIG.bog.foot, h.r + 4)) continue;
    let n = 0;
    forEnemiesNear(s, k.x + k.ux * C.len / 2, k.y + k.uy * C.len / 2, C.len / 2 + C.wide, e => { if (!e.prop && !e.dead && !e.under && dwOn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) n++; });
    if (n > best) { best = n; ba = a; }
  }
  k.ux = Math.cos(ba); k.uy = Math.sin(ba);
}
function dwOn(k, x, y, pad) {   // whether a point lies under the fallen trunk (within `wide` + pad of it, from its foot to its crown)
  const C = CONFIG.deadwood, dx = x - k.x, dy = y - k.y, t = dx * k.ux + dy * k.uy;
  return t >= 0 && t <= C.len && Math.abs(dx * k.uy - dy * k.ux) < C.wide + pad;
}
function dwHit(s, k, nx, ny) {   // a weapon's blow on the tree (damageEnemy): chips fly; the `hits`-th fells it
  const C = CONFIG.deadwood;
  if (k.st !== 'stand' || k.t < C.rise || s.t - k.restAt < C.rest) return;
  k.restAt = s.t; k.hits++; s.dwHits++;
  addFx(s, { type: 'dwhit', x: k.x, y: k.y, seed: (k.seed + k.hits * 0.29) % 1, t: 0, life: 0.4 });
  if (k.hits < C.hits) { s.events.push('dwhit'); return; }
  dwDir(s, k, nx, ny);
  k.st = 'creak'; k.stT = 0; k.hid = true; s.dwFelled++;
  s.events.push('dwcreak');
}
function dwFall(s, k) {   // the trunk comes down: foes under it are struck and thrown aside, the hero under it hurt; it lies as logs
  const C = CONFIG.deadwood, h = s.hero, mul = enemyHpMul(s), src = s.dmgSrc;
  s.dmgSrc = null;
  forEnemiesNear(s, k.x + k.ux * C.len / 2, k.y + k.uy * C.len / 2, C.len / 2 + C.wide, e => {
    if (e.prop || e.dead || e.under || !dwOn(k, e.x, e.y + e.r * 0.6, e.r * 0.6)) return;
    const side = (e.x - k.x) * k.uy - (e.y - k.y) * k.ux >= 0 ? 1 : -1;
    k.crushed++; s.dwCrushed++;
    damageEnemy(s, e, C.dmg * mul * (e.boss ? C.boss : 1), k.uy * side, -k.ux * side, C.kb);
    if (e.dead) { k.kills++; s.dwKills++; }
  });
  s.dmgSrc = src;
  if (!(h.dashT > 0) && h.iframes <= 0 && dwOn(k, h.x, h.y + CONFIG.bog.foot, h.r * 0.5)) { hurtHero(s, C.hero, 'deadwood', k.x, k.y); s.dwHero++; }
  s.dwBest = Math.max(s.dwBest, k.kills);
  const q = CONFIG.cavein.squash, seg = 1.6 * C.lr / Math.sqrt(k.ux * k.ux + (k.uy / q) * (k.uy / q)), n = Math.ceil((C.len - 2 * C.lr) / seg) + 1;
  for (let i = 0; i < n; i++) {
    const t = C.lr + (C.len - 2 * C.lr) * i / (n - 1);
    s.mounds.push({ x: k.x + k.ux * t, y: k.y + k.uy * t, r: C.lr, t: 0, life: C.log, seed: k.seed, trunk: k.n });
  }
  addFx(s, { type: 'dwfall', x: k.x, y: k.y, dx: k.ux, dy: k.uy, seed: k.seed, t: 0, life: 0.7 });
  s.events.push('dwfall');
}
function dwSystem(s, dt) {
  const C = CONFIG.deadwood, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.dw && s.t >= s.dwT) {
    s.dwT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.dwN, u = j => bogHash(s.bogSeed, 4300 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.4 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.dw = { id: s.nextId++, prop: true, deadwood: true, n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, r: C.r, t: 0, st: 'stand', stT: 0,
      hits: 0, restAt: -1e9, ux: 0, uy: 0, crushed: 0, kills: 0, dead: false, hid: true, seed: u(3) };
    addFx(s, { type: 'dwup', x: s.dw.x, y: s.dw.y, seed: s.dw.seed, t: 0, life: C.rise + 0.4 });
    s.events.push('dwup');
  }
  const k = s.dw;
  if (!k) return;
  k.t += dt; k.stT += dt;
  if (k.st === 'stand') {
    k.hid = k.t < C.rise * 0.5;   // not in the grid till it is half out of the mist
    if (k.t >= C.life) { k.st = 'gone'; k.stT = 0; k.hid = true; k.dead = true; s.dwGone++; s.events.push('dwgone'); }
  } else if (k.st === 'creak') { if (k.stT >= C.creak) { k.st = 'drop'; k.stT = 0; } }
  else if (k.st === 'drop') { if (k.stT >= C.drop) { k.st = 'log'; k.stT = 0; k.dead = true; dwFall(s, k); } }
  else if (k.stT >= (k.st === 'log' ? C.log : C.fade)) s.dw = null;   // the logs crumble away; one that sank back is gone
}
// Долгая тень (maps with `longshade`): the sun sinks to the rim of the field and the hero's shadow stretches away east
// over the rye; walkers that set foot on it are held fast. Its bearing comes from a hash of the run's seed (no s.rng)
function shadeLine(s) {   // the shadow now: from the hero's feet, its unit bearing, length and widths (null while there is none)
  const C = CONFIG.longshade, v = s.lshade, h = s.hero;
  if (!v) return null;
  const k = Math.min(1, v.t / C.grow, v.end ? Math.max(0, 1 - v.endT / C.fade) : 1), a = v.a0 + v.dir * C.turn * v.t;
  const L = (C.len[0] + (C.len[1] - C.len[0]) * Math.min(1, v.t / C.dur)) * k;
  return { x: h.x, y: h.y + CONFIG.bog.foot, ux: Math.cos(a), uy: Math.sin(a), L, k, w0: C.w[0], w1: C.w[1] };
}
function onShade(S, x, y, pad) {   // feet at (x, y) on the shadow S (pad: half the walker's footing)
  const vx = x - S.x, vy = y - S.y, along = vx * S.ux + vy * S.uy;
  if (along < 0 || along > S.L) return false;
  const half = (S.w0 + (S.w1 - S.w0) * along / (S.L || 1)) / 2 + pad;
  return Math.abs(vx * S.uy - vy * S.ux) < half;
}
function longshadeSystem(s, dt) {
  const C = CONFIG.longshade, h = s.hero;
  if (!s.lshade && s.t >= s.lshadeT) {
    s.lshadeT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.lshadeN, u = j => bogHash(s.bogSeed, 3900 + n, j);
    s.lshade = { n, a0: (u(0) * 2 - 1) * C.bear, dir: u(1) < 0.5 ? 1 : -1, t: 0, held: 0, end: false, endT: 0 };
    s.events.push('lshadeup');
  }
  const v = s.lshade;
  if (!v) return;
  v.t += dt;
  if (v.end) { if ((v.endT += dt) >= C.fade) s.lshade = null; }
  else if (v.t >= C.dur || h.hp <= 0) {   // the sun is down: the shadow fades into the dusk
    v.end = true; s.lshadeBest = Math.max(s.lshadeBest, v.held);
    s.events.push('lshadeend');
  }
  const S = shadeLine(s);
  if (!S || S.L < 2 || h.fly || !(h.hp > 0)) return;
  const x0 = Math.min(S.x, S.x + S.ux * S.L) - 12, x1 = Math.max(S.x, S.x + S.ux * S.L) + 12, y0 = Math.min(S.y, S.y + S.uy * S.L) - 12, y1 = Math.max(S.y, S.y + S.uy * S.L) + 12;
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.sleep || e.illusion || e.under || e.hurl || e.lasso || e.bub || e.net || e.pile || e.riseT > 0) continue;
    const def = ENEMIES[e.type], fy = e.y + e.r * 0.6;
    if (def.float || def.wobble || def.ghost || def.dive || e.x < x0 || e.x > x1 || fy < y0 || fy > y1) continue;   // bats, gnats and spirits have no feet on the ground
    if (!onShade(S, e.x, fy, e.r * 0.4)) continue;
    if (e.boss) { e.slowT = Math.max(e.slowT || 0, 0.2); e.slowBy = 'dusk'; continue; }   // a guardian only wades through it
    e.lshadeT = C.hold;
    if (e.lshadeN !== v.n) {
      e.lshadeN = v.n; v.held++; s.lshadeHeld++;
      if (s.t - s.lshadeSndT >= C.gap && Math.abs(e.x - h.x) < s.view.w / 2 + 10 && Math.abs(e.y - h.y) < s.view.h / 2 + 10) {
        s.lshadeSndT = s.t; s.events.push('lshadehold');
        addFx(s, { type: 'shadehold', x: e.x, y: fy, t: 0, life: 0.5 });
      }
    }
  }
}
// the share has gone `step` on: a new stretch of furrow; where it crosses an older one (the latest first), a ring is closed
function ploughCut(s, p) {
  const C = CONFIG.plough, pts = p.pts, a = pts[pts.length - 1], x = p.x, y = p.y;
  if (Math.hypot(x - a.x, y - a.y) < C.step) return;
  for (let i = pts.length - 3; i >= 0; i--) {
    const b = pts[i], c = pts[i + 1], ex = x - a.x, ey = y - a.y, fx = c.x - b.x, fy = c.y - b.y, den = ex * fy - ey * fx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((b.x - a.x) * fy - (b.y - a.y) * fx) / den, v = ((b.x - a.x) * ey - (b.y - a.y) * ex) / den;
    if (t <= 0 || t > 1 || v < 0 || v > 1) continue;
    const P = { x: a.x + ex * t, y: a.y + ey * t }, ring = [P, ...pts.slice(i + 1)];
    let area = 0;
    for (let j = 0; j < ring.length; j++) { const q = ring[j], r = ring[(j + 1) % ring.length]; area += q.x * r.y - r.x * q.y; }
    if (Math.abs(area) / 2 >= C.area) { ploughRing(s, p, ring); pts.length = i + 1; pts.push(P); }   // the ring burns out of the furrow
    break;   // a small loop (a wiggle) is left be, and so is any older crossing behind it
  }
  pts.push({ x, y });
}
// the ring flares: every foe whose feet stand inside it is burnt
function ploughRing(s, p, ring) {
  const C = CONFIG.plough;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const q of ring) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  const hit = [], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  forEnemiesNear(s, cx, cy, Math.hypot(x1 - x0, y1 - y0) / 2 + 16, e => {
    if (e.dead || e.prop || e.riseT > 0 || e.under) return;
    const fx = e.x, fy = e.y + e.r * 0.6;
    let inside = false;
    for (let j = 0, k = ring.length - 1; j < ring.length; k = j++) {
      const A = ring[j], B = ring[k];
      if ((A.y > fy) !== (B.y > fy) && fx < (B.x - A.x) * (fy - A.y) / (B.y - A.y) + A.x) inside = !inside;
    }
    if (inside) hit.push(e);
  });
  p.rings++; s.ploughRings++;
  const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  let kills = 0;
  for (const e of hit) {
    damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), 0, -1, 0);
    s.ploughHits++;
    if (e.dead) kills++;
  }
  s.dmgSrc = src;
  for (let j = 0; j < hit.length && j < C.sparks; j++) addFx(s, { type: 'furrowhit', x: hit[j].x, y: hit[j].y, t: 0, life: 0.6 });
  p.kills += kills; s.ploughKills += kills; s.ploughBest = Math.max(s.ploughBest, kills);
  addFx(s, { type: 'furrowring', pts: ring.map(q => ({ x: q.x, y: q.y })), n: hit.length, t: 0, life: 0.9 });
  s.events.push(hit.length >= 8 ? 'ploughringbig' : 'ploughring');
}

// Песчаная ладья (maps with `sail`): the wind beaches a sand yacht near the hero; stepping aboard, it carries him fast on
// its own course, turning toward the stick, and its bow rams the foes in its way. Then the sail tears. Placed by a hash of
// the run's seed (no s.rng), so a run that never boards one plays out exactly as before
function sailSystem(s, dt) {
  const C = CONFIG.sail, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.sail && s.t >= s.sailT) {
    s.sailT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.sailN, u = j => bogHash(s.bogSeed, 1900 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.6 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    s.sail = { x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d * 0.8, a: u(3) < 0.5 ? 0 : Math.PI, t: 0, ride: false, rt: 0, rams: 0, kills: 0, end: null, endT: 0, seed: u(4) };
    s.events.push('sailup');
  }
  const b = s.sail;
  if (!b) return;
  if (b.end) { if ((b.endT += dt) >= C.fade) s.sail = null; return; }
  b.t += dt;
  if (!b.ride) {
    if (h.hp > 0 && !s.over && !h.fly && Math.hypot(h.x - b.x, (h.y + foot - b.y) / 0.8) < C.board) {   // aboard: she sets off the way he was going
      b.ride = true; b.rt = 0; s.sailRides++;
      if (h.moving) b.a = Math.atan2(h.dirY, h.dirX);
      h.x = b.x; h.y = b.y - foot; h.dashT = 0; h.snareT = 0; h.vx = h.vy = 0;
      addFx(s, { type: 'puff', x: b.x, y: b.y, r: 10, sand: true, t: 0, life: 0.5 });
      s.events.push('sailboard');
    } else if (b.t >= C.wait) { b.end = 'gone'; s.sailGone++; s.events.push('sailgone'); }
    return;
  }
  b.x = h.x; b.y = h.y + foot;
  const was = b.rt;
  b.rt += dt;
  if (Math.floor(b.rt / C.spray) !== Math.floor(was / C.spray))   // sand thrown up behind the runners
    addFx(s, { type: 'puff', x: h.x - Math.cos(b.a) * 12, y: h.y + foot + 2 - Math.sin(b.a) * 8, r: 3 + 2 * Math.min(1, b.rt / C.hoist), sand: true, t: 0, life: 0.45 });
  if (b.rt >= C.hoist * 0.4) sailRam(s, b);
  if (b.rt >= C.ride || h.hp <= 0) {   // the sail tears and she falls to planks; he lands on his feet
    b.end = 'wreck'; b.ride = false;
    s.sailBest = Math.max(s.sailBest, b.rams);
    addFx(s, { type: 'sailwreck', x: h.x, y: h.y + foot, a: b.a, seed: b.seed, t: 0, life: 1.1 });
    s.events.push('sailend');
  }
}
// aboard: the course turns toward the stick (no stick: straight on) and she runs at full sail once it fills
function sailMove(s, h, ix, iy, dt) {
  const C = CONFIG.sail, b = s.sail, il = Math.hypot(ix, iy);
  if (il > 0.2) {
    const d = Math.atan2(Math.sin(Math.atan2(iy, ix) - b.a), Math.cos(Math.atan2(iy, ix) - b.a)), m = C.turn * dt;
    b.a += Math.max(-m, Math.min(m, d));
  }
  const v = C.speed * (0.35 + 0.65 * Math.min(1, b.rt / C.hoist));
  h.x += Math.cos(b.a) * v * dt; h.y += Math.sin(b.a) * v * dt;
}
// the bow: every foe close ahead is struck and thrown off to the side it stood on, a little forward
function sailRam(s, b) {
  const C = CONFIG.sail, h = s.hero, ca = Math.cos(b.a), sa = Math.sin(b.a), fx = h.x + ca * C.front, fy = h.y + sa * C.front;
  const hit = [];
  forEnemiesNear(s, fx, fy, C.reach + 12, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.ramT > s.t) return;
    if (Math.hypot(e.x - fx, e.y - fy) < C.reach + e.r) hit.push(e);
  });
  if (!hit.length) return;
  const src = s.dmgSrc, dmg = C.dmg + C.perMin * s.t / 60;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of hit) {
    e.ramT = s.t + C.again;
    const side = (e.y - h.y) * ca - (e.x - h.x) * sa >= 0 ? 1 : -1, nx = ca * 0.55 - sa * side * 0.85, ny = sa * 0.55 + ca * side * 0.85;
    damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : C.kb);
    b.rams++; s.sailRams++;
    if (e.dead) { b.kills++; s.sailKills++; }
    addFx(s, { type: 'ram', x: e.x, y: e.y, nx, ny, t: 0, life: 0.35 });
  }
  s.dmgSrc = src;
  s.events.push(hit.length > 2 ? 'rambig' : 'ram');
}

// Болотные огни (maps with `wisps`): a pale light kindles near the hero; reaching it catches it (a coin) and it flits on,
// most often into the mire. The n-th light sets the whole path alight: the flame starts at the hero and runs back over
// the way he came, burning whatever followed him along it. Placed by a hash of the run's seed, not s.rng, so a run that never
// catches one plays out exactly as before
function wispSpot(s, w, k) {   // where light k kindles: `dist` on from the last one, along its course; the mire first
  const C = CONFIG.wisps, h = s.hero, u = j => bogHash(s.bogSeed, 1300 + w.n * 16 + k, j);
  const from = k ? w.pts[k - 1] : { x: h.x, y: h.y + CONFIG.bog.foot };
  const base = k > 1 ? Math.atan2(w.pts[k - 1].y - w.pts[k - 2].y, w.pts[k - 1].x - w.pts[k - 2].x)
    : k === 1 ? Math.atan2(w.pts[0].y - (h.y + CONFIG.bog.foot), w.pts[0].x - h.x)
    : h.moving ? Math.atan2(h.dirY, h.dirX) : u(0) * Math.PI * 2;
  let spot = null;
  for (let i = 0; i < C.tries; i++) {
    const a = base + (u(1 + i * 2) - 0.5) * 2 * C.turn, d = C.dist[0] + u(2 + i * 2) * (C.dist[1] - C.dist[0]);
    spot = { x: from.x + Math.cos(a) * d, y: from.y + Math.sin(a) * d * 0.8 };
    if (bogAt(s, spot.x, spot.y)) break;
  }
  return spot;
}
function wispSystem(s, dt) {
  const C = CONFIG.wisps, h = s.hero;
  if (!s.wisps && s.t >= s.wispT) {
    s.wispT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const w = { n: ++s.wispN, pts: [], k: 0, t: 0, fly: 0, end: null, endT: 0, flare: null, seed: bogHash(s.bogSeed, 1299, s.wispN) };
    w.pts.push(wispSpot(s, w, 0));
    s.wisps = w;
    s.events.push('wispup');
  }
  const w = s.wisps;
  if (!w) return;
  if (w.flare) {   // the gas along the path burns: the flame's front runs from the first light to the last
    const F = C.flare, fl = w.flare, d0 = fl.d;
    fl.d += F.speed * dt;
    if (fl.d - fl.len < F.glow * F.speed) {
      const src = s.dmgSrc, dmg = F.dmg + F.perMin * s.t / 60;
      s.dmgSrc = null;   // not a weapon: stays out of the damage report
      for (let d = d0; d < Math.min(fl.d, fl.len) + 0.01; d += 4) {
        const p = wispAlong(fl.pts, Math.min(d, fl.len));
        forEnemiesNear(s, p.x, p.y, F.w + 8, e => {
          if (e.dead || e.prop || e.sleep || e.under || fl.hit.has(e.id)) return;
          if (Math.hypot(e.x - p.x, e.y + e.r * 0.6 - p.y) > F.w + e.r * 0.5) return;
          fl.hit.add(e.id); s.wispBurnt++;
          s.softHit = true;
          damageEnemy(s, e, dmg * (e.boss ? F.boss : e.elite ? F.elite : 1), 0, 0, 0);
          s.softHit = false;
          if (e.dead) { if (!e.boss && !e.elite) s.wispKills++; }
          else if (!(e.burnT > 0)) { e.burnT = F.burn; e.burnDmg = dmg * 0.3; e.burnSrc = null; e.burnAcc = 0; }
        });
      }
      s.dmgSrc = src;
      return;
    }
    s.wisps = null;
    return;
  }
  w.t += dt;
  if (w.end) { if ((w.endT += dt) >= C.fade) s.wisps = null; return; }
  if (w.fly > 0) { w.fly = Math.max(0, w.fly - dt); return; }   // still flitting to its new spot
  const p = w.pts[w.k];
  if (Math.hypot(h.x - p.x, (h.y + CONFIG.bog.foot - p.y) / 0.8) < C.r && h.hp > 0) {   // caught
    s.wispCaught++;
    s.pickups.push({ kind: 'coin', x: p.x, y: p.y - CONFIG.bog.foot, v: C.gold + C.goldStep * w.k });
    addFx(s, { type: 'wispcatch', x: p.x, y: p.y - C.hover, seed: w.seed + w.k, t: 0, life: 0.6 });
    if (w.k + 1 >= C.n) {   // the last one: the path goes up in flame, a chest is left where it burnt out
      s.wispChains++;
      s.events.push('wispdone');
      const pts = w.pts.slice().reverse();   // it catches at the last light, by the hero, and runs back the way he came
      w.flare = { d: 0, len: wispLen(pts), pts, hit: new Set() };
      s.pickups.push({ kind: 'chest', x: p.x, y: p.y - CONFIG.bog.foot });
      return;
    }
    s.events.push('wispcatch');
    w.k++; w.t = 0; w.fly = C.fly;
    w.pts.push(wispSpot(s, w, w.k));
    return;
  }
  if (w.t >= C.wait) { w.end = 'gone'; s.wispOut++; s.events.push('wispgone'); }
}
function wispLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return L; }
function wispAlong(pts, d) {   // the point `d` along the path through pts
  for (let i = 1; i < pts.length; i++) {
    const L = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (d <= L || i === pts.length - 1) { const q = L ? Math.min(1, d / L) : 0; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * q, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * q }; }
    d -= L;
  }
  return { x: pts[0].x, y: pts[0].y };
}

// Избушка на курьих ножках (maps with `hut`): `s.hut` {n, x, y, a, st, stT, ux, uy, feet, leg, stepT, spin, kickT, kicked, kills, pies,
// air}: st 'come' (it strides up), 'stand' (it turns its door, which looks along `a`, away from the hero), 'down', 'sit' (the door
// open, pies flying: `air`), 'up', 'go'. `feet`: where each foot is planted (x, y) and, for `leg`, the one in the air, where it
// is bound for (tx, ty). Placed by a hash of the run's seed
const hutSolid = k => k.st !== 'come' && k.st !== 'go';
function hutPush(s, o, foot, pad, dt) {
  const k = s.hut;
  if (!hutSolid(k)) return;
  const R = CONFIG.hut.r + pad, dx = o.x - k.x, dy = o.y + foot - k.y, d = Math.hypot(dx, dy);
  if (d >= R) return;
  const m = k.st === 'stand' && k.stT < 0.6 ? Math.min(R - d, 130 * dt) : R - d, q = d < 0.01 ? 0 : 1 / d;   // just come to a stop, it nudges aside whoever is under it
  o.x += (q ? dx * q : 1) * m; o.y += dy * q * m;
}
function hutHurt(s, k, list, dmg, x, y, kb, still) {
  const C = CONFIG.hut, src = s.dmgSrc; let n = 0;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of list) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
    n++; damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / d, dy / d, e.boss ? 0 : kb);
    if (e.dead) { if (!e.illusion) { s.hutKills++; k.kills++; } } else if (still && !e.boss) e.dazeT = Math.max(e.dazeT || 0, still * (e.elite ? 0.5 : 1));
  }
  s.dmgSrc = src;
  return n;
}
function hutNear(s, x, y, r) { const near = []; forEnemiesNear(s, x, y, r + 8, e => { if (smanPrey(e) && Math.hypot(e.x - x, e.y + e.r * 0.6 - y) < r + e.r * 0.5) near.push(e); }); return near; }
function hutPlant(k) {   // both feet under it, either side of the way the door looks (ox, oy: where each stood till now)
  const C = CONFIG.hut, px = -Math.sin(k.a) * C.side, py = Math.cos(k.a) * C.side, F = k.feet || [{ x: k.x - px, y: k.y - py }, { x: k.x + px, y: k.y + py }];
  k.feet = [{ x: k.x - px, y: k.y - py, ox: F[0].x, oy: F[0].y }, { x: k.x + px, y: k.y + py, ox: F[1].x, oy: F[1].y }];
}
function hutStride(k) {   // the foot in the air: where it will come down
  const C = CONFIG.hut, L = C.pace * C.step * 1.5, sd = k.leg ? C.side : -C.side, f = k.feet[k.leg];
  f.tx = k.x + k.ux * L - k.uy * sd; f.ty = k.y + k.uy * L + k.ux * sd;
}
function hutWalk(s, k, dt) {
  const C = CONFIG.hut;
  k.x += k.ux * C.pace * dt; k.y += k.uy * C.pace * dt; k.stepT += dt;
  if (k.stepT < C.step) return;
  const f = k.feet[k.leg]; k.stepT -= C.step; f.x = f.tx; f.y = f.ty;
  s.hutTrod += hutHurt(s, k, hutNear(s, f.x, f.y, C.foot), C.stamp, f.x, f.y, 40, 0.4);
  addFx(s, { type: 'hutstep', x: f.x, y: f.y, t: 0, life: 0.45 });
  s.events.push('hutstep');
  k.leg = 1 - k.leg; hutStride(k);
}
function hutLeave(s, k) {   // off over the thickest of the crowd
  const C = CONFIG.hut; let best = -1, a = 0;
  for (let i = 0; i < 16; i++) {
    const b = i * Math.PI / 8, x = Math.cos(b), y = Math.sin(b); let n = 0;
    for (const e of s.enemies) { if (!smanPrey(e)) continue; const dx = e.x - k.x, dy = e.y - k.y, u = dx * x + dy * y; if (u > 0 && u < C.look && Math.abs(dy * x - dx * y) < C.lane) n++; }
    if (n > best) { best = n; a = b; }
  }
  k.st = 'go'; k.stT = 0; k.ux = Math.cos(a); k.uy = Math.sin(a); k.stepT = 0; k.leg = 0; hutPlant(k); hutStride(k);
  s.hutBest = Math.max(s.hutBest, k.kicked); s.events.push('hutgo');
}
const hutPies = k => Math.min(CONFIG.hut.pies[1], CONFIG.hut.pies[0] + Math.floor(k.kicked / CONFIG.hut.per));   // how many it has in the oven by now
function hutSystem(s, dt) {
  const C = CONFIG.hut, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.hut && s.t >= s.hutT) {
    s.hutT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.hutN, u = j => bogHash(s.bogSeed, 5600 + n, j), d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]);
    let a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * Math.PI * 2;
    if (s.dw) for (let i = 0; i < 6 && Math.hypot(h.x + Math.cos(a) * d - s.dw.x, h.y + Math.sin(a) * d - s.dw.y) < 60; i++) a += Math.PI / 3;   // not where the dead tree stands
    const x = h.x + Math.cos(a) * (d + C.from), y = h.y + foot + Math.sin(a) * (d + C.from);
    const k = s.hut = { n, x, y, a, st: 'come', stT: 0, ux: -Math.cos(a), uy: -Math.sin(a), feet: null, leg: 0, stepT: 0, spin: 0, kickT: 0, kicked: 0, kills: 0, pies: 0, air: [], seed: u(0) };
    hutPlant(k); hutStride(k);
    s.events.push('hutup');
  }
  const k = s.hut;
  if (!k) return;
  k.stT += dt; if (k.kickT > 0) k.kickT = Math.max(0, k.kickT - dt);
  for (const p of k.air) { p.t += dt; if (p.t >= C.fly) s.pickups.push({ kind: 'pie', x: p.x, y: p.y }); }
  if (k.air.length) k.air = k.air.filter(p => p.t < C.fly);
  const away = Math.atan2(k.y - h.y - foot, k.x - h.x), turn = v => { const d = angDiff(away, k.a), m = Math.max(-v * dt, Math.min(v * dt, d)); k.a += m; return Math.abs(m); };
  if (k.st === 'come') {
    turn(4); hutWalk(s, k, dt);
    if (k.stT >= C.from / C.pace) { k.st = 'stand'; k.stT = 0; hutPlant(k); s.events.push('hutstand'); }
  } else if (k.st === 'stand') {
    k.spin += turn(C.turn);
    if (k.spin >= C.hop) {   // it shifts its feet, raking the ground with its claws
      k.spin -= C.hop; k.leg = 1 - k.leg; k.kickT = 0.34; hutPlant(k);
      const m = hutHurt(s, k, hutNear(s, k.x, k.y, C.kick), C.claw, k.x, k.y, C.kb, 0.3);
      k.kicked += m; s.hutKicks += m;
      addFx(s, { type: 'hutkick', x: k.x, y: k.y, a: k.a, n: m, t: 0, life: 0.4 });
      s.events.push(m ? 'hutkick' : 'huthop');
    }
    if (h.hp > 0 && k.stT > 0.6 && Math.hypot(h.x - k.x, h.y + foot - k.y) < C.near && Math.abs(angDiff(away + Math.PI, k.a)) < C.face) { k.st = 'down'; k.stT = 0; k.kickT = 0; hutPlant(k); s.events.push('hutface'); }
    else if (k.stT >= C.stand) { s.hutLost++; hutLeave(s, k); }
  } else if (k.st === 'down') {
    if (k.stT < C.down) return;
    k.st = 'sit'; k.stT = 0; k.pies = hutPies(k); s.hutSat++;
    s.hutThumps += hutHurt(s, k, hutNear(s, k.x, k.y, C.boomR), C.boom, k.x, k.y, 60, C.daze);
    addFx(s, { type: 'hutsit', x: k.x, y: k.y, r: C.boomR, t: 0, life: 0.8 });
    s.events.push('hutsit');
  } else if (k.st === 'sit') {
    const out = Math.min(k.pies, Math.floor((k.stT - C.open) / C.gap) + 1), was = Math.min(k.pies, Math.floor((k.stT - dt - C.open) / C.gap) + 1);
    for (let i = Math.max(0, was); i < out; i++) {   // one more pie, in an arc
      const u = j => bogHash(s.bogSeed, 5600 + k.n, 10 + i * 2 + j), b = k.a + (u(0) - 0.5) * 1.5, d = C.r + 10 + u(1) * 22;
      k.air.push({ x0: k.x + Math.cos(k.a) * 12, y0: k.y + Math.sin(k.a) * 8 - foot - 4, x: k.x + Math.cos(b) * d, y: k.y - foot + Math.sin(b) * d, t: 0 });
      s.events.push('hutpie');
    }
    if (k.stT >= C.sit) { k.st = 'up'; k.stT = 0; s.events.push('hutrise'); }
  } else if (k.st === 'up') { if (k.stT >= C.up) hutLeave(s, k); }
  else {
    const d = angDiff(Math.atan2(k.uy, k.ux), k.a); k.a += Math.max(-4 * dt, Math.min(4 * dt, d));
    hutWalk(s, k, dt);
    if (Math.hypot(k.x - h.x, k.y - h.y) > C.gone && k.stT > 2 || k.stT > 12) s.hut = null;
  }
}

// Бархан (maps with `barkhan`): a crescent dune heaves up near the hero. Where he runs along its crest the sand gives way and
// slides down the steep side into the hollow, burying the foes there; the whole crest down, the dune sings, and if it has
// buried six a chest comes out of the sand. Placed by a hash of the run's seed
const BKH_OPEN = [0.5, 0.25, 0.75, 0, 1];   // which way the hollow opens, in half turns: down, down right, down left, right, left
function bkhAng(k, i) { const C = CONFIG.barkhan; return k.a + Math.PI + ((i + 0.5) / C.n - 0.5) * C.span; }   // where the middle of piece i lies, seen from the middle of the dune
function bkhSeg(k, x, y) {   // the piece of crest under this point, or -1
  const C = CONFIG.barkhan, dx = x - k.x, dy = y - k.y;
  if (Math.abs(Math.hypot(dx, dy) - C.r) > C.near) return -1;
  let a = Math.atan2(dy, dx) - k.a - Math.PI;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  const i = Math.floor((a / C.span + 0.5) * C.n);
  return i >= 0 && i < C.n ? i : -1;
}
function bkhPrey(e) {   // sand takes whoever walks; fliers and spirits are over it
  const def = ENEMIES[e.type];
  return smanPrey(e) && !def.float && !def.ghost && !(def.wobble && !def.whirl);
}
function bkhSlows(s, e, def) {
  const k = s.bkh;
  return k.st === 'up' && k.t >= CONFIG.barkhan.rise && !e.boss && !def.float && !def.ghost && !(def.wobble && !def.whirl) && Math.hypot(e.x - k.x, e.y + e.r * 0.6 - k.y) < CONFIG.barkhan.r;
}
function bkhStrike(s, k, e, dmg, nx, ny, kb, still) {
  const C = CONFIG.barkhan;
  s.bkhHits++; if (k.st === 'up' && e.bkhN !== k.n && !e.illusion) { e.bkhN = k.n; k.got++; s.bkhGot++; }
  damageEnemy(s, e, dmg * enemyHpMul(s) * (e.boss ? C.boss : e.elite ? C.elite : 1), nx, ny, e.boss ? 0 : kb);
  if (e.dead) { if (!e.illusion) { s.bkhKills++; k.kills++; } return; }
  if (!e.boss) e.dazeT = Math.max(e.dazeT || 0, still * (e.elite ? 0.5 : 1));
}
function bkhPour(s, k, z, dt) {   // a slide on its way down: whoever stands in its lane as the front goes by
  const C = CONFIG.barkhan, a = bkhAng(k, z.i), ux = Math.cos(a), uy = Math.sin(a), lane = C.r * C.span / C.n / 2, hit = [];
  z.t += dt;
  const lo = C.r * (1 - Math.min(1, z.t / C.run));
  forEnemiesNear(s, k.x, k.y, C.r + C.back + 6, e => {
    if (!bkhPrey(e)) return;
    const dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, u = dx * ux + dy * uy;
    if (z.hit.includes(e.id)) {   // already in it: carried along
      if (!e.boss && z.t < C.run && u > 6) { const m = C.r / C.run * C.carry * (e.elite ? 0.5 : 1) * dt; e.x -= ux * m; e.y -= uy * m; }
      return;
    }
    if (u < lo - e.r * 0.5 || u > C.r + C.back || Math.abs(dy * ux - dx * uy) > Math.max(C.lane, lane * u / C.r) + e.r * 0.5) return;
    hit.push(e);
  });
  for (const g of s.gems) {   // loose crystals ride before it
    if (g.mag || g.gone) continue;
    const dx = g.x - k.x, dy = g.y - k.y, u = dx * ux + dy * uy;
    if (u <= Math.max(lo, 4) || u > C.r + 4 || Math.abs(dy * ux - dx * uy) > Math.max(C.lane, lane * u / C.r)) continue;
    const m = u - Math.max(lo, 4); g.x -= ux * m; g.y -= uy * m;
  }
  const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of hit) {
    if (e.dead) continue;
    z.hit.push(e.id);
    bkhStrike(s, k, e, C.dmg, -ux, -uy, C.kb, C.bury);
    if (!e.dead && !e.boss) e.bkhT = s.t + C.bury * (e.elite ? 0.5 : 1);   // (drawn to the waist in sand)
    s.events.push('bkhhit');
  }
  s.dmgSrc = src;
}
function bkhSystem(s, dt) {
  const C = CONFIG.barkhan, h = s.hero, foot = CONFIG.bog.foot;
  if (!s.bkh && !s.funnel && s.t >= s.bkhT) {
    s.bkhT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const n = ++s.bkhN, u = j => bogHash(s.bogSeed, 5400 + n, j);
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (u(1) - 0.5) * 1.2 : u(1) * Math.PI * 2, d = C.dist[0] + u(2) * (C.dist[1] - C.dist[0]), o = Math.floor(u(3) * BKH_OPEN.length);
    s.bkh = { n, x: h.x + Math.cos(a) * d, y: h.y + foot + Math.sin(a) * d, o, a: BKH_OPEN[o] * Math.PI, t: 0, st: 'up', stT: 0, down: [], pour: [], got: 0, kills: 0, prize: null, seed: u(0) };
    s.events.push('bkhup');
  }
  const k = s.bkh;
  if (!k) return;
  k.t += dt; k.stT += dt;
  if (k.st === 'gone') {
    if (k.prize && k.stT >= C.show) { s.pickups.push({ kind: k.prize, x: k.x, y: k.y - foot, v: C.coin }); k.prize = null; }   // up out of the sand
    if (k.stT >= C.fade) s.bkh = null;
    return;
  }
  if (k.t < C.rise) return;
  const i = h.fly || inMortar(s) || h.hp <= 0 ? -1 : bkhSeg(k, h.x, h.y + foot);
  if (i >= 0 && !k.down.includes(i)) {   // the crest gives way under him
    k.down.push(i); k.pour.push({ i, t: 0, hit: [] }); s.bkhCuts++;
    s.events.push('bkhslide' + Math.min(4, Math.floor((k.down.length - 1) * 5 / C.n)));
  }
  for (const z of k.pour) bkhPour(s, k, z, dt);
  k.pour = k.pour.filter(z => z.t < C.run + 0.25);   // (a moment longer, for the sand to settle)
  if (k.down.length >= C.n && !k.pour.length) {   // all of it down: the dune sings
    const src = s.dmgSrc, near = [], rich = k.got >= C.need; s.dmgSrc = null; k.st = 'gone'; k.stT = 0;
    forEnemiesNear(s, k.x, k.y, C.sing, e => { if (smanPrey(e) && Math.hypot(e.x - k.x, e.y - k.y) < C.sing) near.push(e); });
    for (const e of near) if (!e.dead) { const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1; bkhStrike(s, k, e, C.boom, dx / d, dy / d, C.kb, C.awe); }
    s.dmgSrc = src;
    k.prize = rich ? 'chest' : 'coin';
    addFx(s, { type: 'bkhsong', x: k.x, y: k.y, r: C.sing, seed: k.seed, t: 0, life: 1.4 });
    s.bkhWhole++; if (rich) s.bkhRich++; s.bkhBest = Math.max(s.bkhBest, k.kills);
    s.events.push(rich ? 'bkhsong' : 'bkhsing');
  } else if (k.t >= C.rise + C.life && !k.pour.length) {   // the wind takes it
    s.bkhLost++; s.bkhBest = Math.max(s.bkhBest, k.kills); k.st = 'gone'; k.stT = 0;
    s.events.push('bkhgone');
  }
}
// Воронка (maps with `funnel`): the sand sings, then a funnel opens near the hero and drags walkers to its middle,
// where common foes go under whole, elites are bitten and the hero burns. Not during the Dusk Lord's finale.
function funnelSystem(s, dt) {
  const C = CONFIG.funnel, h = s.hero;
  if (!s.funnel && !s.bkh && s.t >= s.funnelT) {   // (never while a barkhan stands)
    s.funnelT = s.t + C.every;
    if (s.finale && !s.endless) return;
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 1.2 : s.rng() * Math.PI * 2;
    const d = C.dist[0] + s.rng() * (C.dist[1] - C.dist[0]);
    s.funnel = { x: h.x + Math.cos(a) * d, y: h.y + CONFIG.bog.foot + Math.sin(a) * d, t: 0, seed: s.rng(), ev: 0 };
    s.events.push('funnelup');
  }
  const f = s.funnel;
  if (!f) return;
  const was = f.t, T = (f.t += dt) - C.warn;   // T: how long it has been open
  if (was < C.warn && T >= 0) s.events.push('funnel');
  if (T >= C.dur) {   // filled in: the sand lies still again
    s.funnel = null; s.funnels++; s.funnelEv = f.ev; s.funnelKills += f.ev; s.funnelBest = Math.max(s.funnelBest, f.ev);
    s.events.push('funnelshut');
    return;
  }
  if (T < 0) return;
  const k = Math.min(1, T / C.ramp, (C.dur - T) / C.fade), drag = (d, v) => v * k * (C.edge + (1 - C.edge) * (1 - d / C.r));
  if (h.dashT <= 0) {   // a dash skims over it
    const dx = f.x - h.x, dy = f.y - h.y - CONFIG.bog.foot, d = Math.hypot(dx, dy);
    if (d < C.r && d > 0.5) { const m = Math.min(drag(d, C.pull) * dt, d); h.x += dx / d * m; h.y += dy / d * m; }
    if (d < C.core && k > 0.5 && h.iframes <= 0) { hurtHero(s, C.hurt, 'funnel'); s.funnelHits++; s.events.push('funnelburn'); }
  }
  forEnemiesNear(s, f.x, f.y, C.r, e => {
    const def = ENEMIES[e.type];
    if (e.boss || e.prop || e.sleep || def.float || def.ghost || def.song || (def.wobble && !def.whirl)) return;   // (stone heads stay)
    const dx = f.x - e.x, dy = f.y - e.y - e.r * 0.6, d = Math.hypot(dx, dy);
    if (d >= C.r) return;
    if (d > 0.5) { const m = Math.min(drag(d, C.foe) * dt, d); e.x += dx / d * m; e.y += dy / d * m; }
    if (d >= C.core || k < 0.5) return;
    if (!e.elite) { e.swallowed = true; f.ev++; killEnemy(s, e); s.events.push('swallow'); return; }
    if ((e.funT = (e.funT || 0) - dt) > 0) return;
    e.funT = C.tick;
    const src = s.dmgSrc; s.dmgSrc = null;   // not a weapon: stays out of the damage report
    damageEnemy(s, e, C.bite, 0, 0, 0);
    s.dmgSrc = src;
    if (e.dead) { f.ev++; s.events.push('swallow'); }
  });
}

// Рудоед: the nearest gem within reach that the hero is not already pulling in; looked for again every 0.3 s
function gemTarget(s, e, E, dt) {
  if (e.gem && (e.gem.mag || e.gem.gone || e.gem.spat)) e.gem = null;
  if ((e.eatT = (e.eatT || 0) - dt) > 0 && e.gem) return e.gem;
  e.eatT = 0.3;
  let best = null, bd = E.range * E.range;
  for (const g of s.gems) {
    if (g.mag || g.spat) continue;
    const d2 = (g.x - e.x) * (g.x - e.x) + (g.y - e.y) * (g.y - e.y);
    if (d2 < bd) { bd = d2; best = g; }
  }
  return (e.gem = best);
}

// he swallows it: tougher with every point inside, and bigger past each stage
function swallowGem(s, e, g, E) {
  const i = s.gems.indexOf(g);
  e.gem = null; e.eatT = 0;
  if (i < 0) return;
  s.gems.splice(i, 1); g.gone = true;
  const add = Math.min(g.v * E.hp, E.hpMax - (e.fed || 0));   // big merged gems would make him a fortress otherwise
  e.belly = (e.belly || 0) + g.v; e.fed = (e.fed || 0) + add; e.maxHp += add; e.hp += add;
  s.gulped = (s.gulped || 0) + g.v;
  let st = E.stages[0];
  for (const S of E.stages) if (e.belly >= S[0]) st = S;
  if ((e.spr || E.stages[0][1]) !== st[1]) {
    e.r0 = e.r0 || e.r; e.spr = st[1]; e.r = e.r0 * st[2];
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.2, c: '#b4a6ee', t: 0, life: 0.4 });
    s.events.push('gemgrow');
  }
  for (let k = 0; k < 3; k++) addFx(s, { type: 'spark', x: e.x + (s.rng() - 0.5) * 6, y: e.y - e.r, vx: (s.rng() - 0.5) * 30, vy: -20 - s.rng() * 25, c: k ? '#93d2ff' : '#b4a6ee', t: 0, life: 0.35 });
  s.events.push('gulp');
}

// keeps a walker (or the hero) out of the oval of every heap of fallen rock; `foot` is how far below its centre it stands.
// `jump`: a dashing hero goes over a beaver's logs. Says whether a log pushed it (for the counts)
function moundPush(s, o, foot, pad, jump) {
  const q = CONFIG.cavein.squash;
  let log = false;
  for (const m of s.mounds) {
    if (m.dam && jump || m.trunk && o === s.hero) continue;   // a dash jumps a beaver's log; the hero steps over a fallen dead tree
    const R = m.r + pad, dx = o.x - m.x, dy = (o.y + foot - m.y) / q, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) continue;
    if (m.dam) log = true;
    if (d2 < 1e-6) { o.x = m.x + R; continue; }
    const k = R / Math.sqrt(d2);
    o.x = m.x + dx * k; o.y = m.y - foot + dy * k * q;
  }
  return log;
}

// Глыба стража: the boulder leaves the guardian's hands over its head and flies at the hero's feet, `lead` of the way
// he will go while it flies (no further than `reach`); the 'boulder' hazard comes down in boulderLand
function guardianHurl(s, e, G) {
  const h = s.hero, go = h.moving ? CONFIG.hero.speed * s.stats.speed * G.fly * G.lead : 0;
  let mx = h.x + h.dirX * go - e.x, my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;
  const ml = Math.hypot(mx, my) || 1;
  if (ml > G.reach) { mx *= G.reach / ml; my *= G.reach / ml; }
  s.hazards.push({ kind: 'boulder', x: e.x + mx, y: e.y + my, x0: e.x, y0: e.y + e.r * 0.8, h0: e.r * 2.6, vx: 0, vy: 0, r: G.r, dmg: e.dmg * G.mul,
    t: 0, life: G.fly, by: e.type, seed: (e.id * 0.618 + s.boulders * 0.371) % 1 });
  e.state = 'hurl'; e.stateT = G.rest; e.cdx = mx < 0 ? -1 : 1;
  s.boulders++; s.events.push('hurl');
}
// the boulder comes down: the hero within its ring (not dashing) is struck; it bursts into stones and dust
function boulderLand(s, z) {
  const h = s.hero;
  if (h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
    hurtHero(s, z.dmg, z.by, z.x0, z.y0); s.boulderHits++; s.events.push('boulderhit');
  }
  addFx(s, { type: 'boulderland', x: z.x, y: z.y, r: z.r, by: z.by, seed: z.seed, t: 0, life: 0.9 });
  s.events.push('boulderland');
}
// A guardian's slam: hurts the hero inside the ring, then leaves ice, embers or risen drowned around it.
function guardianSlam(s, e, S) {
  const h = s.hero;
  if (Math.hypot(h.x - e.x, h.y - e.y) < S.r + h.r && h.iframes <= 0) hurtHero(s, e.dmg * S.mul, e.type);
  addFx(s, { type: 'ring', x: e.x, y: e.y, r: S.r * 1.15, c: S.ring, t: 0, life: 0.55 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    addFx(s, { type: 'puff', x: e.x + Math.cos(a) * S.r * 0.8, y: e.y + 6 + Math.sin(a) * S.r * 0.6, r: 5, t: 0, life: 0.45 });
  }
  const L = S.leave;
  if (L) for (let i = 0; i < L.n; i++) {
    const a = (i / L.n + s.rng() * 0.2) * Math.PI * 2, d = S.r * (0.5 + s.rng() * 0.4);
    const x = e.x + Math.cos(a) * d, y = e.y + 4 + Math.sin(a) * d * 0.7;
    if (L.kind === 'frost') s.hazards.push({ kind: 'frost', x, y, vx: 0, vy: 0, r: L.r, dmg: 0, t: 0, life: L.life, slow: L.slow });
    else s.hazards.push({ kind: 'ember', x, y, vx: 0, vy: 0, r: L.r, dmg: L.dmg, t: 0, life: L.life, seed: s.rng(), by: e.type });
  }
  const RL = S.roots;
  if (RL) {   // Каменный страж: cracks race out from the blow, one straight at the hero, and the roots burst along them
    const a0 = Math.atan2(h.y - e.y, h.x - e.x);
    for (let i = 0; i < RL.n; i++) {
      const a = a0 + i / RL.n * Math.PI * 2;
      s.hazards.push({ kind: 'rootline', x: e.x, y: e.y + CONFIG.bog.foot, vx: 0, vy: 0, dx: Math.cos(a), dy: Math.sin(a), r: RL.w, len: RL.len, speed: RL.speed,
        warn: RL.warn, up: RL.up, dmg: RL.dmg, hold: RL.hold, t: 0, life: RL.warn + RL.len / RL.speed + RL.up, seed: (e.id * 0.618 + i * 0.371) % 1, by: e.type });
    }
    s.events.push('rootcrack');
  }
  const U = S.raise;
  if (U) for (let i = 0; i < U.n; i++) {   // they climb out of the mire, and they do not get up a second time
    const a = s.rng() * Math.PI * 2, c = spawnEnemy(s, U.type, e.x + Math.cos(a) * S.r * 0.7, e.y + Math.sin(a) * S.r * 0.5);
    c.risen = true; c.riseT = CONFIG.bog.riseT;
  }
  s.events.push('slam');
}

// Костяной жрец keeps his distance, strafing like the casters. Every `every` s near the hero he stops and lays runes
// between himself and the hero; after `windup` s the dead climb out of them (no more than `max` of his at once).
function necroAct(s, e, dt, dx, dy, d, spd) {
  const R = ENEMIES[e.type].raise;
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < R.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < R.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  if (e.raiseCd === undefined) e.raiseCd = R.first;
  if (e.state === 'raise') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.state = null; e.raiseCd = R.every;
    for (const r of e.runes) {
      const m = spawnEnemy(s, R.type, r.x, r.y);
      m.master = e.id; m.xp = R.xp; m.riseT = m.riseMax = R.rise;
    }
    e.runes = null;
    s.events.push('raise');
    return [0, 0];
  }
  if ((e.raiseCd -= dt) <= 0 && d < R.keep * 1.8) {
    let have = 0;
    for (const o of s.enemies) if (o.master === e.id && !o.dead) have++;
    const n = Math.min(R.n, R.max - have);
    if (n <= 0) { e.raiseCd = 1.5; return [vx, vy]; }
    e.state = 'raise'; e.stateT = R.windup; e.runes = [];
    const a0 = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.8; e.runes.push({ x: e.x + Math.cos(a) * R.ring, y: e.y + Math.sin(a) * R.ring }); }
    s.events.push('raiseup');
    return [0, 0];
  }
  return [vx, vy];
}

// Лесной клещ: runs up and, touching the hero, takes hold at a spot of its own round him (by its id), then rides there;
// s.latchN / s.latchSlow: how many cling on and how much they slow him (read by the hero's step, next frame)
function tickAct(s, e, dt, dx, dy, d, vx, vy, L) {
  const h = s.hero;
  if (e.state === 'hide') {   // in the grass nothing sees or reaches it; when the hero comes near it springs out at him
    if (d < L.wake && !(h.dashT > 0)) { e.under = false; e.state = null; e.leapCd = 0; s.events.push('tickout'); }
    else {
      if ((e.stateT -= dt) <= 0 || d > s.view.w * 1.5) e.dead = true;   // given up, or left far behind: gone back into the wood
      return [0, 0];
    }
  }
  if (e.state === 'latch') {
    e.x = h.x + e.ox; e.y = h.y + e.oy; e.kbx = e.kby = 0; e.leapT = 0;
    s.latchN++; s.latchSlow += L.slow;
    const sip = L.drain * enemyDmgMul(s) * dt;   // it drinks more as the night grows
    h.hp -= sip; s.drunk = (s.drunk || 0) + sip; s.hurtBy[e.type] = (s.hurtBy[e.type] || 0) + sip; s.lastHurt = e.type;
    if (s.firstHurt === null) s.firstHurt = s.t;
    return [0, 0];
  }
  if (e.leapT > 0) e.leapT -= dt;
  if (e.state === 'shook') { if ((e.stateT -= dt) <= 0) e.state = null; return [0, 0]; }   // dazed on its back
  if (d < e.r + h.r && !(h.dashT > 0) && !h.fly && s.latchN < L.max) {
    const a = (e.id * 2.39996) % (Math.PI * 2);
    e.state = 'latch'; e.ox = Math.cos(a) * h.r * 0.9; e.oy = Math.sin(a) * h.r * 0.8 - 3;
    s.latchN++;
    s.events.push('latch');
    return [0, 0];
  }
  // close by, it leaps at him (no oftener than every `every` s): a quick hop through the air that a walk cannot outrun
  if (e.leapCd === undefined) e.leapCd = L.every * 0.5;
  if (e.leapCd > 0) e.leapCd -= dt;
  else if (d < L.leap && !(h.dashT > 0)) {
    e.kbx += dx * L.jump; e.kby += dy * L.jump; e.leapCd = L.every; e.leapT = L.air;   // lands about where he stands
    s.events.push('tickleap');
  }
  return [vx, vy];
}
// Пустынный гриф: 'sky' circling out of reach → 'aim' hanging still over its lane → 'dive' along it (low: it bites and
// can be hit) → 'rise' back up → 'sky'. Returns its velocity
// the signed difference of two angles, in −π…π
function angDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
// Поющий лик: a statue head put down ahead of the hero (or anywhere round him if he stands), sunk in the sand like the others
function faceSpawn(s, type) {
  const h = s.hero, F = ENEMIES[type].song;
  const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * F.cone : s.rng() * Math.PI * 2, r = F.ahead * (0.85 + s.rng() * 0.3);
  const e = spawnEnemy(s, type, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r);
  e.state = 'idle'; e.restT = 0; e.ang = 0; e.spin = 1; e.hx = e.x; e.hy = e.y;
  return e;
}
// Silent, it waits; the hero near, it wakes (`wake` s: the sweep it will make shows on the sand), then its song turns through
// `sweep` rad centred on where the hero stood; in the ray the hero is cut every `tick` s. Left far behind, it sinks away
function faceAct(s, e, dt, dx, dy, d, F) {
  const h = s.hero;
  e.x = e.hx ?? e.x; e.y = e.hy ?? e.y; e.kbx = e.kby = 0;   // stone does not budge
  if (e.restT > 0) e.restT -= dt;
  if (e.state === 'wake') {
    if ((e.stateT -= dt) <= 0) { e.state = 'sing'; e.stateT = F.sweep / F.turn; e.singCd = 0; s.events.push('sing'); }
  } else if (e.state === 'sing') {
    e.ang += e.spin * F.turn * dt;
    if ((e.singCd -= dt) <= 0 && h.iframes <= 0 && d < F.len + h.r && Math.abs(angDiff(Math.atan2(dy, dx), e.ang)) < F.w + Math.atan2(h.r, Math.max(d, 1))) {
      e.singCd = F.tick;
      hurtHero(s, F.dmg * enemyDmgMul(s), e.type, e.x, e.y);
      s.songHits = (s.songHits || 0) + 1;   // counted for the balance runs
      e.songHit = true;
    }
    if ((e.stateT -= dt) <= 0) {
      e.state = 'idle'; e.restT = F.rest; s.events.push('singend');
      if (!e.songHit) s.songsMissed = (s.songsMissed || 0) + 1;   // the whole song went past the hero
      e.songHit = false;
    }
  } else if (!(e.restT > 0) && d < F.near && !(s.freezeT > 0)) {
    e.state = 'wake'; e.stateT = F.wake; e.spin = s.rng() < 0.5 ? -1 : 1;
    e.ang = e.ang0 = Math.atan2(dy, dx) - e.spin * F.sweep / 2;   // it sweeps across where the hero stands
    s.faces = (s.faces || 0) + 1;
    s.events.push('faceup');
  }
  if (e.state === 'idle' && d > Math.hypot(s.view.w, s.view.h) / 2 * F.far + 40 && !e.elite) {   // far behind: the dune takes it back
    e.dead = true;
    addFx(s, { type: 'puff', x: e.x, y: e.y + 4, r: 10, t: 0, life: 0.5 });
  }
  return [0, 0];
}

// Жильный многоног: a head and its parts in a line behind it, away from the hero; each part knows the one ahead (`lead`)
// by id, and all of them the chain they came in (`chain`, the first head's id)
function crawlerSpawn(s, type) {
  const C = ENEMIES[type].chain, h = s.hero, head = spawnEnemy(s, type);
  const ox = head.x - h.x, oy = head.y - h.y, ol = Math.hypot(ox, oy) || 1;
  head.chain = head.id; head.head = true; head.hp = head.maxHp = head.maxHp * C.headHp; head.cdx = -ox / ol; head.cdy = -oy / ol;
  s.chains = (s.chains || 0) + 1;   // counted for the balance runs
  let lead = head;
  for (let i = 1; i < C.n; i++) {
    const e = spawnEnemy(s, type, head.x + ox / ol * C.gap * i, head.y + oy / ol * C.gap * i);
    e.chain = head.id; e.lead = lead.id; e.head = false; e.dmg *= C.bodyDmg; e.speed = head.speed;
    e.phase = head.phase + i * 0.55; e.cdx = head.cdx; e.cdy = head.cdy;   // the legs ripple down the line
    lead = e;
  }
  return head;
}
function chainParts(s) {
  const m = new Map();
  for (const o of s.enemies) if (o.chain && !o.dead) m.set(o.id, o);
  return m;
}
// The head weaves towards the hero; a part keeps `gap` behind the one ahead. A part whose front has fallen grows a head:
// cut in the middle, the rear half hunts on its own
function crawlerAct(s, e, dt, dx, dy, spd, C, parts) {
  const L = e.lead != null ? parts.get(e.lead) : null;
  if (!L || L.dead) {
    if (e.lead != null) {
      e.lead = null; e.head = true; e.dmg /= C.bodyDmg; e.flash = 0.12;
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.2, c: '#56d8e2', t: 0, life: 0.35 });   // the veins flare as the new head wakes
      s.events.push('crawlcut');
      let heads = 0;
      for (const o of parts.values()) if (o.chain === e.chain && !o.dead && (o.head || o === e)) heads++;
      if (heads > (s.crawlSplit || 0)) s.crawlSplit = heads;   // the most hunting pieces one многоног has been cut into
      if (heads > 1) for (const o of parts.values()) if (o.chain === e.chain) o.split = true;
    }
    e.head = true;
    const a = Math.atan2(dy, dx) + Math.sin(s.t * C.weaveF + e.phase) * C.weave;
    e.cdx = Math.cos(a); e.cdy = Math.sin(a);
    return [e.cdx * spd, e.cdy * spd];
  }
  const lx = L.x - e.x, ly = L.y - e.y, ld = Math.hypot(lx, ly) || 1;
  if (ld > C.gap * 5) {   // torn far apart (the head came round from behind the screen's edge): back in line behind it
    e.x = L.x - L.cdx * C.gap; e.y = L.y - L.cdy * C.gap; e.cdx = L.cdx; e.cdy = L.cdy;
    return [0, 0];
  }
  e.cdx = lx / ld; e.cdy = ly / ld;
  const v = Math.min(spd * C.catchup, Math.max(0, ld - C.gap) * C.pull);
  return [e.cdx * v, e.cdy * v];
}

// Мёртвый дозорный: walks his rounds in legs aimed close past the hero (`off` to one side, on `past` beyond him), turning
// at each end; his lantern lights a cone ahead (e.cdx/e.cdy). The hero held in that light while he is on screen fills
// his eye (e.eye); full, he stops, turns to the hero and blows his horn; done, the garrison climbs out round him and his
// lantern is shuttered a while. dx/dy: from him to the hero
function sentryAct(s, e, dt, dx, dy, d, spd, W) {
  const h = s.hero;
  if (e.restT > 0) e.restT -= dt;
  if (e.state === 'horn') {
    e.cdx = dx / d; e.cdy = dy / d;
    if ((e.stateT -= dt) > 0) return [0, 0];
    for (const [type, n] of W.call) for (let i = 0; i < n; i++) {
      const a = s.rng() * Math.PI * 2, m = spawnEnemy(s, type, e.x + Math.cos(a) * W.ring, e.y + Math.sin(a) * W.ring * 0.7);
      m.xp = W.xp; m.riseT = m.riseMax = W.rise; m.called = true;
    }
    s.horns = (s.horns || 0) + 1;
    s.events.push('horn');
    e.state = 'walk'; e.restT = W.rest; e.cdx = e.wx; e.cdy = e.wy;
    return [0, 0];
  }
  if (e.state === 'leave') {   // his rounds done: off he goes, and he is gone once out of sight
    e.cdx = -dx / d; e.cdy = -dy / d;
    if (Math.abs(dx) > s.view.w * 0.7 || Math.abs(dy) > s.view.h * 0.7) e.dead = true;
    return [e.cdx * spd, e.cdy * spd];
  }
  if (!e.state) { sentryLeg(s, e, dx, dy, d, W); e.legs = 0; e.state = 'walk'; e.cdx = e.wx; e.cdy = e.wy; }   // just come
  let vx = 0, vy = 0;
  if (e.state === 'turn') {   // the lantern swings round to the new way
    const k = Math.min(1, dt * 4);
    e.cdx += (e.wx - e.cdx) * k; e.cdy += (e.wy - e.cdy) * k;
    const l = Math.hypot(e.cdx, e.cdy) || 1; e.cdx /= l; e.cdy /= l;
    if ((e.stateT -= dt) <= 0) e.state = 'walk';
  } else {
    vx = e.wx * spd; vy = e.wy * spd; e.cdx = e.wx; e.cdy = e.wy;
    if ((e.legLeft -= spd * dt) <= 0) {   // end of the leg: stop and look round; the next way is chosen now
      if (++e.legs >= W.legs) { e.state = 'leave'; return [0, 0]; }
      e.state = 'turn'; e.stateT = W.turn; sentryLeg(s, e, dx, dy, d, W);
    }
  }
  const seen = !(e.restT > 0) && Math.abs(dx) < s.view.w / 2 && Math.abs(dy) < s.view.h / 2
    && d < W.len && (dx * e.cdx + dy * e.cdy) / d > Math.cos(W.cone);
  if (seen) {
    if (!(e.eye > 0)) s.events.push('sentrylit');
    e.eye = (e.eye || 0) + dt;
    if (e.eye >= W.spot) { e.eye = 0; e.state = 'horn'; e.stateT = W.horn; s.events.push('hornup'); return [0, 0]; }
  } else if (e.eye > 0) e.eye = Math.max(0, e.eye - dt * W.cool);
  return [vx, vy];
}

// the next leg of a sentry's rounds: from where he stands to `off` (at most) beside the hero, and `past` on beyond him
function sentryLeg(s, e, dx, dy, d, W) {
  const ux = dx / d, uy = dy / d, o = (s.rng() * 2 - 1) * W.off;
  const tx = dx - uy * o, ty = dy + ux * o, tl = Math.hypot(tx, ty) || 1;
  e.wx = tx / tl; e.wy = ty / tl; e.legLeft = tl + W.past;
}
function vultureAct(s, e, dt, dx, dy, spd, V) {
  const h = s.hero;
  if (e.state === 'sky') {
    if (e.orbA === undefined) e.orbA = Math.atan2(-dy, -dx);
    if (s.carrion.length && (e.dives || 0) >= CONFIG.carrion.hunt && carrionSeek(s, e)) return [0, 0];   // Падаль: after its first dives, carrion seen, down it goes
    e.orbA += spd / V.orbit * dt * (e.id % 2 ? 1 : -1);
    const ox = h.x + Math.cos(e.orbA) * V.orbit - e.x, oy = h.y + Math.sin(e.orbA) * V.orbit * 0.8 - e.y, od = Math.hypot(ox, oy) || 1;
    if ((e.diveCd -= dt) <= 0 && Math.abs(dx) < s.view.w / 2 - 10 && Math.abs(dy) < s.view.h / 2 - 10) {
      const go = h.moving ? CONFIG.hero.speed * s.stats.speed * V.lead : 0;
      const tx = h.x + h.dirX * go - e.x, ty = h.y + h.dirY * go - e.y, td = Math.hypot(tx, ty) || 1;
      e.state = 'aim'; e.stateT = V.aim; e.cdx = tx / td; e.cdy = ty / td; e.diveLen = td + V.over;
      s.events.push('vultureaim');
      return [0, 0];
    }
    const v = Math.min(spd * 1.6, od * 3);
    return [ox / od * v, oy / od * v];
  }
  if (e.state === 'glide' || e.state === 'feed') return carrionAct(s, e, dt, dx, dy, V);
  if (e.state === 'aim') {
    if ((e.stateT -= dt) <= 0) { e.state = 'dive'; e.under = false; e.stateT = e.diveT0 = e.diveLen / V.speed; s.events.push('dive'); }
    return [0, 0];
  }
  if (e.state === 'dive') {
    if ((e.stateT -= dt) <= 0) { e.state = 'rise'; e.stateT = V.rise; }
    return [e.cdx * V.speed, e.cdy * V.speed];
  }
  if (e.state === 'rise') {
    if ((e.stateT -= dt) <= 0) {
      e.state = (e.dives = (e.dives || 0) + 1) >= V.dives ? 'leave' : 'sky'; e.under = true; e.orbA = undefined;
      e.diveCd = V.every * (0.85 + s.rng() * 0.3);
    }
    return [e.cdx * spd * 0.6, e.cdy * spd * 0.6];
  }
  if (e.state === 'leave') {   // sated: off it flies, and it is gone once out of sight
    const d = Math.hypot(dx, dy) || 1;
    e.cdx = -dx / d; e.cdy = -dy / d;
    if (Math.abs(dx) > s.view.w * 0.7 || Math.abs(dy) > s.view.h * 0.7) e.dead = true;
    return [e.cdx * spd * 1.6, e.cdy * spd * 1.6];
  }
  e.state = 'sky'; e.under = true;   // knocked out of its way (a frozen one let go, say): back up
  return [0, 0];
}

// Падаль (maps with `carrion`): a felled troll, boar or scorpion is left on the sand (the oldest goes past `max`)
function leaveCarrion(s, e) {
  const C = CONFIG.carrion, n = ++s.carrionN;
  s.carrion.push({ x: e.x, y: e.y + e.r * 0.4, t: 0, n, eat: 0, sides: 0, seed: (n * 0.618034) % 1, big: e.elite || e.type === 'troll' });
  if (s.carrion.length > C.max) s.carrion.shift();
}
function carrionSystem(s, dt) {
  const C = CONFIG.carrion;
  for (const c of s.carrion) { c.t += dt; c.eat = 0; c.sides = 0; }
  s.carrion = s.carrion.filter(c => c.t < C.life);
  if (!s.carrion.length) return;
  for (const e of s.enemies) if (!e.dead && e.carrionN && (e.state === 'glide' || e.state === 'feed')) { const c = s.carrion.find(q => q.n === e.carrionN); if (c) { c.eat++; c.sides |= e.carrionSide > 0 ? 1 : 2; } }   // the birds on each, and which sides they took
}
// a vulture up in the sky looks for a carcass near it with room for one more and time enough left to eat
function carrionSeek(s, e) {
  const C = CONFIG.carrion;
  let best = null, bd = C.see;
  for (const c of s.carrion) {
    if (c.eat >= C.per || c.t > C.life - C.eat - 1) continue;
    const d = Math.hypot(c.x - e.x, c.y - e.y);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) return false;
  e.carrionSide = best.sides & 1 ? -1 : 1; best.sides |= e.carrionSide > 0 ? 1 : 2;   // one bird each side of it
  best.eat++; e.state = 'glide'; e.carrionN = best.n; e.glideD = bd; s.carrionGlides++;
  if (Math.abs(e.x - s.hero.x) < s.view.w / 2 && Math.abs(e.y - s.hero.y) < s.view.h / 2 && s.t - s.carrionSndT > C.gap) { s.carrionSndT = s.t; s.events.push('carrion'); }
  return true;
}
// gliding down to it (still high: no blade reaches it), then on the sand pecking, then off, sated
function carrionAct(s, e, dt, dx, dy, V) {
  const C = CONFIG.carrion, c = s.carrion.find(q => q.n === e.carrionN), side = e.carrionSide;
  if (e.state === 'glide') {
    if (!c) { e.state = 'sky'; e.carrionN = 0; e.orbA = undefined; return [0, 0]; }   // gone before it got there
    const tx = c.x + side * 7 - e.x, ty = c.y - e.y, td = Math.hypot(tx, ty);
    e.glideD = td;
    if (td <= C.glide * dt + 1) {
      e.x = c.x + side * 7; e.y = c.y; e.state = 'feed'; e.stateT = C.eat; e.under = false; e.cdx = -side; e.cdy = 0; e.glideD = 0;
      s.carrionFeeds++;
      addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.6, r: 6, t: 0, life: 0.4 });
      if (Math.abs(e.x - s.hero.x) < s.view.w / 2 && Math.abs(e.y - s.hero.y) < s.view.h / 2) s.events.push('carrionland');
      return [0, 0];
    }
    e.cdx = tx / td; e.cdy = ty / td;
    return [e.cdx * C.glide, e.cdy * C.glide];
  }
  e.stateT -= dt;
  if (!c || e.stateT <= 0) {   // eaten its fill (or nothing left): up and away
    const d = Math.hypot(dx, dy) || 1;
    e.state = 'rise'; e.stateT = V.rise; e.dives = V.dives - 1; e.carrionN = 0; e.cdx = -dx / d; e.cdy = -dy / d;
    return [0, 0];
  }
  const tx = c.x + side * 7 - e.x, ty = c.y - e.y, td = Math.hypot(tx, ty);   // knocked off it: hops back
  e.cdx = -side; e.cdy = 0;
  return td > 1 ? [tx / td * Math.min(40, td * 6), ty / td * Math.min(40, td * 6)] : [0, 0];
}

// Лесной клещ: `nest` ticks hide in a clump of grass where the hero is heading, `ahead` off (anywhere round him when he
// stands); no more than `nests` clutches lie in wait at once
function tickNest(s, type) {
  const h = s.hero, L = ENEMIES[type].latch;
  if (s.enemies.filter(e => !e.dead && e.state === 'hide').length >= L.nests * L.nest) return;   // the wood holds only so many
  const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * L.cone : s.rng() * Math.PI * 2, r = L.ahead * (0.8 + s.rng() * 0.5);
  const x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r;
  for (let i = 0; i < L.nest; i++) {
    const e = spawnEnemy(s, type, x + (s.rng() - 0.5) * 16, y + (s.rng() - 0.5) * 10);
    e.under = true; e.state = 'hide'; e.stateT = L.hide;
  }
  s.events.push('ticknest');
}
function shakeTicks(s, byDash) {
  const h = s.hero;
  for (const e of s.enemies) {
    if (e.dead || e.state !== 'latch') continue;
    if (byDash) s.ticksShook = (s.ticksShook || 0) + 1;
    const L = ENEMIES[e.type].latch, ol = Math.hypot(e.ox, e.oy) || 1;
    e.state = 'shook'; e.stateT = L.stun;
    e.kbx = e.ox / ol * L.fling; e.kby = e.oy / ol * L.fling;
    addFx(s, { type: 'puff', x: e.x, y: e.y, r: 4, t: 0, life: 0.35 });
  }
  s.latchN = 0; s.latchSlow = 0;
  s.events.push('shake');
}

// Корнехват: walks up; near, on screen and with no root ring in the last `gap` s, it stands and drives its roots in
// (state 'root'); at the end of that a ring of root tips marks where the hero stands (hazard 'roots'). Returns its velocity.
function rootAct(s, e, dt, dx, dy, d, spd) {
  const N = ENEMIES[e.type].snare, h = s.hero;
  if (e.rootCd === undefined) e.rootCd = N.first;
  if (e.state === 'root') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.state = null; e.rootCd = N.every * (0.85 + s.rng() * 0.3);
    s.hazards.push({ kind: 'roots', by: e.type, x: h.x, y: h.y + CONFIG.bog.foot, vx: 0, vy: 0, r: N.r, dmg: e.dmg * N.hit, t: 0, life: N.warn + 0.7,
      warn: N.warn, hold: N.hold, sprung: false, from: e.id, seed: s.rng() });   // `from`: a second `by` here once overwrote the type, so its wounds went down under the foe's id
    s.events.push('rootwarn');
    return [0, 0];
  }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.rootCd -= dt) <= 0 && d < N.near && !(s.t - (s.lastRoot || -99) < N.gap) && seen) {
    e.state = 'root'; e.stateT = N.windup; s.lastRoot = s.t;
    s.events.push('rootup');
    return [0, 0];
  }
  return [dx / d * spd, dy / d * spd];
}
// Колючий ёж: walks up like a biter; curled (a blow set e.state 'curl', see damageEnemy) it stands still for `tell` s,
// then fires `n` quills evenly all round, the first one at its own angle (e.phase: no rng)
function hedgehogAct(s, e, dt, dx, dy, d, spd) {
  const Q = ENEMIES[e.type].quills;
  if (e.quillCd > 0) e.quillCd -= dt;
  if (e.state !== 'curl') return [dx / d * spd, dy / d * spd];
  if ((e.stateT -= dt) > 0) return [0, 0];
  e.state = null;
  for (let i = 0; i < Q.n; i++) {
    const a = e.phase + i / Q.n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    s.hazards.push({ x: e.x + c * 5, y: e.y - 3 + sn * 5, vx: c * Q.speed, vy: sn * Q.speed, r: Q.r, dmg: e.shotDmg, t: 0, life: Q.life, dead: false, quill: true, by: e.type });
  }
  s.events.push('quills');
  return [0, 0];
}
// a ring of root tips: after `warn` s the roots shoot up and hold a hero still standing in it (a dashing one slips by)
function rootsStep(s, z) {
  const h = s.hero;
  if (z.sprung || z.t < z.warn) return;
  z.sprung = true;
  const dx = h.x - z.x, dy = h.y + CONFIG.bog.foot - z.y;
  if (dx * dx + dy * dy < (z.r + h.r * 0.5) * (z.r + h.r * 0.5) && !(h.dashT > 0)) {
    h.snareT = z.hold; h.pullT = 0;
    if (h.iframes <= 0) hurtHero(s, z.dmg, z.by);
    s.events.push('snared');
  } else s.events.push('rootmiss');
  addFx(s, { type: 'puff', x: z.x, y: z.y, r: 8, t: 0, life: 0.45 });
}

// a Каменный страж's crack: its front runs out at `speed`; `warn` s behind it the roots burst and stand `up` s. The hero's
// feet on the burst stretch (within `r` across it): hurt and held, once a crack. A dash slips through, as with the ring
function rootlineStep(s, z) {
  const h = s.hero;
  if (z.hit || z.t < z.warn) return;
  const front = Math.min(z.len, (z.t - z.warn) * z.speed), back = Math.max(0, (z.t - z.warn - z.up) * z.speed);
  if (front <= back) return;
  const px = h.x - z.x, py = h.y + CONFIG.bog.foot - z.y, along = px * z.dx + py * z.dy, across = Math.abs(py * z.dx - px * z.dy);
  if (along < back - 2 || along > front + 2 || across >= z.r + h.r * 0.5 || h.dashT > 0) return;
  z.hit = true;
  h.snareT = Math.max(h.snareT || 0, z.hold); h.pullT = 0;
  if (h.iframes <= 0) hurtHero(s, z.dmg, z.by, z.x, z.y);
  addFx(s, { type: 'puff', x: h.x, y: h.y + 6, r: 7, t: 0, life: 0.45 });
  s.events.push('snared');
}

// Огненная саламандра: near the hero it swings round him in an arc (a point running ahead along a flattened ring is
// what it chases), dropping a small flame every `every` s behind it; then it runs in to bite. Returns its velocity
function salamanderAct(s, e, dt, dx, dy, d, spd) {
  const T = ENEMIES[e.type].trail, h = s.hero;
  if (e.state !== 'arc') {
    if (e.actCd <= 0 && d < T.near) {
      e.state = 'arc'; e.stateT = T.lap; e.orbA = Math.atan2(-dy, -dx); e.orbDir = e.id % 2 ? 1 : -1; e.flameT = 0;
      s.events.push('salamander');
    }
    return [dx / d * spd, dy / d * spd];
  }
  const v = spd * T.fast;
  e.orbA += v / T.orbit * dt * e.orbDir;
  const ox = h.x + Math.cos(e.orbA) * T.orbit - e.x, oy = h.y + Math.sin(e.orbA) * T.orbit * 0.8 - e.y, od = Math.hypot(ox, oy) || 1;
  if ((e.flameT -= dt) <= 0) {
    e.flameT += T.every;
    s.hazards.push({ kind: 'ember', trail: true, x: e.x, y: e.y + 2, vx: 0, vy: 0, r: T.r, dmg: T.dmg, t: 0, life: T.life, seed: (e.id * 0.618 + s.t * 0.37) % 1, by: e.type });
  }
  if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = T.rest; }
  return [ox / od * Math.min(v, od * 4), oy / od * Math.min(v, od * 4)];
}

// Пепельный червь: under the ash it creeps toward the hero; near, it marks where the hero stands (the mound slides
// there), bursts out after `warn` s, stays up to be beaten, sinks and burrows again. Returns its velocity.
function wormAct(s, e, dt, dx, dy, d, spd) {
  const B = ENEMIES[e.type].burrow, h = s.hero;
  e.stateT -= dt;
  if (e.state === 'under') {
    if (e.stateT <= 0 && d < B.near) {
      e.state = 'warn'; e.stateT = B.warn; e.wx = h.x; e.wy = h.y;
      s.events.push('wormwarn');
    }
    return [dx / d * spd * B.dig, dy / d * spd * B.dig];
  }
  if (e.state === 'warn') {   // the mound slides under the mark
    const mx = e.wx - e.x, my = e.wy - e.y, md = Math.hypot(mx, my);
    if (e.stateT > 0) return md > 1 ? [mx / md * Math.min(spd * 3, md / Math.max(0.05, e.stateT)), my / md * Math.min(spd * 3, md / Math.max(0.05, e.stateT))] : [0, 0];
    e.x = e.wx; e.y = e.wy; e.under = false; e.state = 'up'; e.stateT = B.up;
    if (h.iframes <= 0 && Math.hypot(h.x - e.x, h.y - e.y) < B.r + h.r) hurtHero(s, e.dmg * B.hit, e.type);
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: B.r + 6, c: '#ff7a24', t: 0, life: 0.5 });
    addFx(s, { type: 'puff', x: e.x, y: e.y + 3, r: 10, t: 0, life: 0.6 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, v = 40 + (i % 3) * 18;
      addFx(s, { type: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 40, c: i % 2 ? '#ffa030' : '#ffe890', t: 0, life: 0.6 });
    }
    s.events.push('erupt');
    return [0, 0];
  }
  if (e.state === 'up') {
    if (e.stateT <= 0) { e.state = 'dive'; e.stateT = B.dive; s.events.push('wormdive'); }
    return [0, 0];
  }
  // dive: sinking back into the ash
  if (e.stateT <= 0) {
    e.state = 'under'; e.under = true; e.stateT = B.under[0] + (e.id % 5) / 4 * (B.under[1] - B.under[0]);
    addFx(s, { type: 'puff', x: e.x, y: e.y + 3, r: 7, t: 0, life: 0.5 });
  }
  return [0, 0];
}

// Снежный йети: walks up; in range he stops, locks the lane toward the hero and heaves a snowball overhead (the lane
// shows), then sets it rolling. The ball grows as it rolls, knocks the hero down and flattens every foe in its way.
function yetiAct(s, e, dt, dx, dy, d, spd) {
  const R = ENEMIES[e.type].roll;
  if (e.rollCd === undefined) e.rollCd = R.first;
  if (e.state === 'heave') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.state = 'toss'; e.stateT = R.rest;
    const o = e.r + R.r[0];
    s.hazards.push({ kind: 'snowball', by: e.type, x: e.x + e.cdx * o, y: e.y + e.cdy * o, vx: e.cdx * R.speed, vy: e.cdy * R.speed, r: R.r[0], t: 0, life: R.life,
      dmg: e.dmg * R.hit, crush: R.crush * enemyHpMul(s), from: e.id, hit: [] });
    addFx(s, { type: 'puff', x: e.x + e.cdx * o, y: e.y + e.cdy * o + 3, r: 6, t: 0, life: 0.4 });
    s.events.push('roll');
    return [0, 0];
  }
  if (e.state === 'toss') { if ((e.stateT -= dt) <= 0) e.state = null; return [0, 0]; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;   // only from where the hero can see him
  if ((e.rollCd -= dt) <= 0 && d < R.range && d > R.near && seen && !(s.t - s.lastHeave < R.gap)) {
    e.state = 'heave'; e.stateT = R.windup; e.cdx = dx / d; e.cdy = dy / d; s.lastHeave = s.t;
    e.rollCd = R.every * (0.85 + (e.id % 4) * 0.1);
    s.events.push('heave');
    return [0, 0];
  }
  return [dx / d * spd, dy / d * spd];
}

// a snowball rolling down its lane: it grows, flattens foes (each once) and lanterns, and bursts on the hero
function rollSnowball(s, z) {
  const R = ENEMIES.yeti.roll, h = s.hero;
  z.r = R.r[0] + (R.r[1] - R.r[0]) * Math.min(1, z.t / R.grow);
  if (Math.floor(z.t / 0.14) !== Math.floor((z.t - 1 / 60) / 0.14)) addFx(s, { type: 'puff', x: z.x - z.vx * 0.12, y: z.y + z.r * 0.8, r: 1.5 + z.r * 0.15, t: 0, life: 0.35 });   // snow kicked up behind
  const vl = Math.hypot(z.vx, z.vy) || 1;
  forEnemiesNear(s, z.x, z.y, z.r, o => {
    if (o.prop) { if (o.vein) veinChip(s, o, 'hit'); else if (o.charmOf) charmChip(s, o); else if (o.gyreOf) gyreChip(s, o); else breakProp(s, o); return; }
    if (o.id === z.from || z.hit.includes(o.id)) return;
    z.hit.push(o.id);
    if (o.sleep) wakeMimic(s, o);
    o.hp -= z.crush; o.flash = 0.12;
    if (!o.boss) { const sg = (o.y - z.y) * z.vx - (o.x - z.x) * z.vy >= 0 ? 1 : -1; o.kbx += -z.vy / vl * sg * 110; o.kby += z.vx / vl * sg * 110; }   // shoved aside, out of the lane
    addFx(s, { type: 'num', x: o.x, y: o.y - o.r - 3, v: Math.round(z.crush), snow: true, t: 0, life: 0.6 });
    s.events.push('crush');
    if (o.hp <= 0) killEnemy(s, o);
  });
  const dx = z.x - h.x, dy = z.y - h.y, rr = z.r + h.r;
  if (z.t >= z.life || (h.iframes <= 0 && dx * dx + dy * dy < rr * rr)) {
    const hit = z.t < z.life;
    if (hit) hurtHero(s, z.dmg, z.by, z.x - z.vx * z.t, z.y - z.vy * z.t);
    z.dead = true;
    addFx(s, { type: 'puff', x: z.x, y: z.y, r: z.r * 1.3, t: 0, life: 0.5 });
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, v = 30 + (i % 3) * 16;
      addFx(s, { type: 'spark', x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 30, c: i % 2 ? '#ffffff' : '#b9efff', t: 0, life: 0.5 });
    }
    s.events.push(hit ? 'snowhit' : 'snowburst');
  }
}

// Болотный удильщик: keeps at a distance like a caster; ready, on screen and no other angler just cast, he locks the line
// toward the hero while the lure blazes ('lure', the line shows), then casts the hook down it and waits ('reel') while it is out.
function anglerAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].hook;
  if (e.hookCd === undefined) e.hookCd = K.first;
  if (e.state === 'lure') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    const [lx, ly] = lureAt(e, K);
    s.hazards.push({ kind: 'hook', x: lx, y: ly, vx: e.cdx * K.speed, vy: e.cdy * K.speed, r: K.r, t: 0, life: 99, dmg: e.dmg * K.hit, from: e.id, mode: 'out', ox: lx, oy: ly });
    e.state = 'reel';
    s.events.push('hookcast');
    return [0, 0];
  }
  if (e.state === 'reel') {   // the hook is out; it clears the state when it comes back or lets go
    if (!s.hazards.some(z => z.kind === 'hook' && z.from === e.id && !z.dead)) { e.state = null; e.hookCd = K.every * (0.85 + (e.id % 4) * 0.1); }
    return [0, 0];
  }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < K.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.hookCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastHook < K.gap)) {
    e.state = 'lure'; e.stateT = K.windup; e.cdx = dx / d; e.cdy = dy / d; s.lastHook = s.t;
    s.events.push('hookup');
    return [0, 0];
  }
  return [vx, vy];
}
// Кикимора: keeps at a distance like a caster; ready, on screen and no other one just threw, she gathers a clump of mire
// over her head ('gather'), then flings it where the hero will be if he keeps going (no further than `reach` from her).
// The clump flies as a 'muckball' hazard to its spot; a moment to straighten up ('rest'), and she shuffles on
function kikimoraAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].muck, h = s.hero;
  if (e.muckCd === undefined) e.muckCd = K.first;
  if (e.state === 'gather') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    const go = h.moving ? CONFIG.hero.speed * s.stats.speed * (K.fly + K.lead) : 0;
    let mx = h.x + h.dirX * go - e.x, my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;   // at his feet
    const ml = Math.hypot(mx, my) || 1;
    if (ml > K.reach) { mx *= K.reach / ml; my *= K.reach / ml; }
    const x0 = e.x + (mx < 0 ? -3 : 3), y0 = e.y - 12;
    s.hazards.push({ kind: 'muckball', x: e.x + mx, y: e.y + my, x0, y0, vx: 0, vy: 0, r: K.hit, dmg: K.dmg, t: 0, life: K.fly, by: e.type, seed: (e.id * 0.618) % 1 });
    e.spr = null; e.state = 'rest'; e.stateT = K.rest; e.cdx = mx < 0 ? -1 : 1; e.cdy = 0;
    s.mucks++; s.events.push('muckthrow');
    return [0, 0];
  }
  if (e.state === 'rest') { if ((e.stateT -= dt) <= 0) { e.state = null; e.muckCd = K.every * (0.85 + (e.id % 4) * 0.1); } return [0, 0]; }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < K.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.muckCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastMuck < K.gap)) {
    e.state = 'gather'; e.spr = 'kikimoraHeave'; e.stateT = K.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastMuck = s.t;
    s.events.push('muckup');
    return [0, 0];
  }
  return [vx, vy];
}
// Белка-шишкомёт: keeps off the hero like a caster, strafing; ready, on screen, `near`..`range` from him and no other
// squirrel just threw, she sits up ('situp', the squirrelAim pose) with a pine cone over her head, then lobs it at his
// feet where he will be if he keeps going (no further than `reach`). The cone flies as a 'cone' hazard (coneLand);
// a moment on her hind legs ('flick'), and she scampers on
function squirrelAct(s, e, dt, dx, dy, d, spd) {
  const L = ENEMIES[e.type].lob, h = s.hero;
  if (e.coneCd === undefined) e.coneCd = L.first;
  if (e.spr && e.state !== 'situp') e.spr = null;   // knocked out of her pose by something else: down on all fours
  if (e.state === 'situp') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    const go = h.moving ? CONFIG.hero.speed * s.stats.speed * L.fly * L.lead : 0;
    let mx = h.x + h.dirX * go - e.x, my = h.y + CONFIG.bog.foot + h.dirY * go - e.y;   // at his feet
    const ml = Math.hypot(mx, my) || 1;
    if (ml > L.reach) { mx *= L.reach / ml; my *= L.reach / ml; }
    const ll = Math.hypot(mx, my) || 1;
    s.hazards.push({ kind: 'cone', x: e.x + mx, y: e.y + my, x0: e.x + (mx < 0 ? -2 : 2), y0: e.y + 4, h0: 9, ux: mx / ll, uy: my / ll, vx: 0, vy: 0,
      r: L.r, dmg: e.shotDmg, t: 0, life: L.fly, hop: 0, by: e.type, seed: (e.id * 0.618 + s.cones * 0.371) % 1 });
    e.spr = null; e.state = 'flick'; e.stateT = L.rest; e.cdx = mx < 0 ? -1 : 1; e.cdy = 0;
    s.cones++; s.events.push('conethrow');
    return [0, 0];
  }
  if (e.state === 'flick') { if ((e.stateT -= dt) <= 0) { e.state = null; e.coneCd = L.every * (0.85 + (e.id % 4) * 0.1); } return [0, 0]; }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < L.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < L.keep * 1.15) { const sd = e.id % 2 ? 0.55 : -0.55; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.coneCd -= dt) <= 0 && d < L.range && d > L.near && seen && !(s.t - s.lastCone < L.gap)) {
    e.state = 'situp'; e.spr = 'squirrelAim'; e.stateT = L.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastCone = s.t;
    s.events.push('coneup');
    return [0, 0];
  }
  return [vx, vy];
}
// Гоблин-подрывник: keeps off like a caster; ready, he lights a fuse (a spark over his head), runs in to where the hero
// is going, crouches and sets a charge at his feet ('powder' hazard, sap: his own numbers; it smoulders, see sapWait),
// then runs off. No rng
function sapperAct(s, e, dt, dx, dy, d, spd) {
  const P = ENEMIES[e.type].sap, h = s.hero;
  if (e.sapCd === undefined) e.sapCd = P.first;
  if (e.spr && e.state !== 'run' && e.state !== 'plant' && e.state !== 'light') e.spr = null;   // knocked out of his business by something else
  if (e.state === 'light') { e.cdx = dx < 0 ? -1 : 1; if ((e.stateT -= dt) <= 0) { e.state = 'run'; e.stateT = P.dash; e.spr = 'sapperCarry'; } return [0, 0]; }
  if (e.state === 'run') {
    e.stateT -= dt;
    const go = h.moving && !(h.dashT > 0) ? CONFIG.hero.speed * s.stats.speed * P.lead : 0;   // where the hero will be
    const tx = dx + (go ? h.dirX * go : 0), ty = dy + (go ? h.dirY * go : 0), td = Math.hypot(tx, ty) || 1;
    if (td > P.near && e.stateT > 0) { e.cdx = tx / td; e.cdy = ty / td; return [tx / td * spd * P.run, ty / td * spd * P.run]; }
    e.state = 'plant'; e.stateT = P.plant; e.spr = 'sapperPlant'; e.cdx = dx < 0 ? -1 : 1;
    return [0, 0];
  }
  if (e.state === 'plant') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    const x = e.x + (e.cdx < 0 ? -3 : 3), y = e.y + 3;
    s.hazards.push({ kind: 'powder', sap: true, lit: false, x, y, vx: 0, vy: 0, r: P.r, trip: P.trip, dmg: e.shotDmg, foeDmg: P.foeDmg, by: e.type, t: 0, life: P.wait });
    s.sapPlanted++;
    addFx(s, { type: 'sapplant', x, y, t: 0, life: 0.35 });
    s.events.push('sapplant');
    e.spr = null; e.state = 'flee'; e.stateT = P.flee;
    return [0, 0];
  }
  if (e.state === 'flee') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.sapCd = P.every * (0.85 + (e.id % 4) * 0.1); return [0, 0]; }
    e.cdx = -dx / d; e.cdy = -dy / d;
    return [-dx / d * spd * P.run, -dy / d * spd * P.run];
  }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < P.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < P.keep * 1.15) { const sd = e.id % 2 ? 0.55 : -0.55; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.sapCd -= dt) <= 0 && d < P.range && seen && !(s.t - s.lastSap < P.gap)) {
    e.state = 'light'; e.stateT = P.light; e.spr = 'sapperCarry'; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastSap = s.t;
    s.events.push('saplit');
    return [0, 0];
  }
  return [vx, vy];
}
// a Гоблин-подрывник's charge smoulders where he set it: from `arm` s on, the hero stepping within `trip` (not in a
// dash, not flung by a geyser) makes it flare, and it goes off `fuse` s later; left alone `wait` s, it catches by itself
// and burns `burn` s, its ring reddening, before it goes off
function sapWait(s, z) {
  const P = ENEMIES[z.by].sap, h = s.hero;
  const near = z.t >= P.arm && !(h.dashT > 0) && !h.fly && Math.hypot(h.x - z.x, h.y - z.y) < z.trip;
  if (!near && z.t < z.life) return;
  z.lit = true; z.t = 0; z.life = near ? P.fuse : P.burn;
  if (near) { s.sapTrips++; s.events.push('saptrip'); addFx(s, { type: 'sapflare', x: z.x, y: z.y, t: 0, life: 0.3 }); }
}
// the cone comes down: a hero within its ring (not dashing, not just hurt) is struck and it stops there; else on the
// first landing it bounces on `hop` along its flight and comes down once more, `bounce` s later, in a smaller ring
function coneLand(s, z) {
  const h = s.hero, L = ENEMIES[z.by].lob;
  let hit = false;
  if (h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
    hit = true;
    if (hurtHero(s, z.dmg, z.by, z.x0, z.y0) !== false) { s.coneHits++; if (z.hop) s.coneHopHits++; s.events.push('conehit'); }
  }
  addFx(s, { type: 'coneland', x: z.x, y: z.y, r: z.r, hop: z.hop, hit, seed: z.seed, t: 0, life: z.hop || hit ? 0.55 : 0.4 });
  if (hit || z.hop) { z.dead = true; if (!hit) s.events.push('conerest'); return; }
  z.x0 = z.x; z.y0 = z.y; z.h0 = 0; z.x += z.ux * L.hop; z.y += z.uy * L.hop; z.t = 0; z.life = L.bounce; z.r = L.r2; z.hop = 1;
  s.coneHops++; s.events.push('conebounce');
}
// Бобр-запрудник: walks in like any walker; ready, on screen, `near`..`range` from the hero and no dam begun just now, he
// stops and slaps his tail ('slap'): the dam-to-be (e.dam: middle, the way across, the logs' spots) shows on the ground.
// Then the logs rise as heaps (s.mounds with `dam`, the id of the dam) and he gets his breath back ('rest')
// Снежные ловчие (pass): a pair with a rope of ice between them. The first to come calls the second out of the snow at its
// side; then each makes for its own flank of the hero, across the way the pair comes, so the rope sweeps over him. The
// first of the two (side 1) judges the rope: a hero within `w` of it is caught. One fallen, the other walks on alone
function trapperMate(s, e) {
  if (e.mate == null) return null;
  const m = s.enemies.find(o => o.id === e.mate);
  return m && !m.dead ? m : null;
}
function trapperAct(s, e, dt, dx, dy, d, spd, vx, vy) {
  const K = ENEMIES[e.type].rope, h = s.hero;
  if (e.mate === undefined) {   // the second steps out of the snow beside it, across its way
    const px = -dy / d, py = dx / d, m = spawnEnemy(s, e.type, e.x + px * K.span * 0.8, e.y + py * K.span * 0.8);
    e.mate = m.id; m.mate = e.id; e.side = 1; m.side = -1; s.ropePairs++;
    addFx(s, { type: 'puff', x: m.x, y: m.y + 4, r: 6, t: 0, life: 0.5 });
  }
  const m = trapperMate(s, e);
  if (!m) {   // alone: the rope lies in the snow, it walks like anyone
    if (e.mate != null) { e.mate = null; s.ropeDrops++; addFx(s, { type: 'ropedrop', x: e.x, y: e.y, t: 0, life: 0.6 }); s.events.push('ropedrop'); }
    return [vx, vy];
  }
  // the pair's way: from between them to the hero; the flanks lie across it
  const mx = (e.x + m.x) / 2, my = (e.y + m.y) / 2, ax = h.x - mx, ay = h.y - my, al = Math.hypot(ax, ay) || 1;
  const px = -ay / al, py = ax / al, side = e.side || 1;
  if (e.passT > 0) {   // having swept over him, they run on past and wheel round for another go
    e.passT -= dt;
    const md0 = Math.hypot(m.x - e.x, m.y - e.y) || 1, sp = md0 < K.span ? -0.5 : 0;   // and spread out again as they go
    vx = e.pdx * spd * K.run + (m.x - e.x) / md0 * spd * sp; vy = e.pdy * spd * K.run + (m.y - e.y) / md0 * spd * sp;
    if (Math.abs(vx) > 1) e.cdx = Math.sign(vx);
    return [vx, vy];
  }
  // which flank is ours: keep to the side we stand on, so the two never cross
  const mine = ((e.x - m.x) * px + (e.y - m.y) * py) >= 0 ? 1 : -1;
  const tx = h.x + px * mine * K.span * 0.5 + ax / al * 6, ty = h.y + py * mine * K.span * 0.5 + ay / al * 6;
  let gx = tx - e.x, gy = ty - e.y, gl = Math.hypot(gx, gy) || 1;
  vx = gx / gl * spd; vy = gy / gl * spd;
  const md = Math.hypot(m.x - e.x, m.y - e.y);
  if (md > K.span * 1.1) { const q = K.pull * spd * Math.min(1, (md - K.span * 1.1) / K.span); vx += (m.x - e.x) / md * q; vy += (m.y - e.y) / md * q; }   // the rope draws them together
  if (Math.abs(vx) > 1) e.cdx = Math.sign(vx);
  if (side === 1 && md <= K.max) {   // the rope: one judge a pair
    const ex = m.x - e.x, ey = m.y - e.y, L2 = ex * ex + ey * ey || 1, u = Math.max(0, Math.min(1, ((h.x - e.x) * ex + (h.y - e.y) * ey) / L2));
    const cx = e.x + ex * u, cy = e.y + ey * u, rd = Math.hypot(h.x - cx, h.y - cy);
    if (!e.warned && rd < K.near && d < s.view.h) { e.warned = true; s.events.push('ropenear'); }
    if (rd < K.w + h.r * 0.5 && u > 0.04 && u < 0.96 && md >= K.span * K.taut && !(h.dashT > 0) && h.iframes <= 0 && h.hp > 0 && !(s.t - (e.ropeAt ?? -1e9) < K.gap)) {
      e.ropeAt = m.ropeAt = s.t;
      e.passT = m.passT = K.pass; e.pdx = m.pdx = ax / al; e.pdy = m.pdy = ay / al;
      if (hurtHero(s, e.dmg * K.mul, e.type, cx, cy)) { s.ropeT = Math.max(s.ropeT, K.t); s.ropeHits++; s.events.push('roped'); }
      addFx(s, { type: 'ropesnap', x: h.x, y: h.y + 6, t: 0, life: 0.4 });
    }
  }
  return [vx, vy];
}

function beaverAct(s, e, dt, dx, dy, d, vx, vy) {
  const K = ENEMIES[e.type].dam, h = s.hero;
  if (e.damCd === undefined) e.damCd = K.first;
  if (e.state === 'slap') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    raiseDam(s, e.dam, K);
    e.state = 'rest'; e.stateT = K.rest; e.spr = null; e.dam = null;
    return [0, 0];
  }
  if (e.state === 'rest') { if ((e.stateT -= dt) <= 0) { e.state = null; e.damCd = K.every * (0.85 + (e.id % 4) * 0.1); } return [0, 0]; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.damCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastDam < K.gap)) {
    const go = (h.moving ? CONFIG.hero.speed * s.stats.speed * K.windup : 0) + K.ahead, ux = h.dirX, uy = h.dirY;
    const cx = h.x + ux * go, cy = h.y + CONFIG.bog.foot + uy * go, logs = [];   // across his way, at his feet's level
    for (let i = 0; i < K.n; i++) { const o = (i - (K.n - 1) / 2) * K.step; logs.push({ x: cx - uy * o, y: cy + ux * o }); }
    e.dam = { x: cx, y: cy, ax: -uy, ay: ux, logs, id: ++s.damId };
    e.state = 'slap'; e.spr = 'beaverSlap'; e.stateT = K.windup; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastDam = s.t;
    s.events.push('damup');
    return [0, 0];
  }
  return [vx, vy];
}
// the logs come up out of the mire where their shadows lay; with `max` dams standing the oldest one sinks now
function raiseDam(s, D, K) {
  const ids = [...new Set(s.mounds.filter(m => m.dam && m.t < m.life - K.sink).map(m => m.dam))];
  if (ids.length >= K.max) for (const m of s.mounds) if (m.dam === ids[0]) m.t = Math.max(m.t, m.life - K.sink);
  D.logs.forEach((g, i) => {
    s.mounds.push({ x: g.x, y: g.y, r: K.log, t: 0, life: K.life, seed: ((D.id * 0.618 + i * 0.37) % 1), dam: D.id, ax: D.ax, ay: D.ay, i });
    addFx(s, { type: 'logsplash', x: g.x, y: g.y, t: 0, life: 0.5, seed: i });
  });
  s.dams++; s.damLogs += D.logs.length;
  s.events.push('dam');
}
// Кварцевый звонарь: keeps his distance like the kikimora; ready, he raises his fork ('tell': the openings of the ring are
// picked now, so the lanes show), then strikes it and a 'ringwave' runs out from his feet; a moment ('rest') and on he goes
function ringerAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].ring;
  if (e.ringCd === undefined) e.ringCd = K.first;
  if (e.state === 'tell') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    s.hazards.push({ kind: 'ringwave', x: e.x, y: e.y + CONFIG.bog.foot, vx: 0, vy: 0, r: 0, R: 0, off: e.ringOff, n: K.gaps, gw: K.gapW, band: K.band,
      speed: K.speed, dmg: K.hurt, t: 0, life: K.reach / K.speed, by: e.type, hit: false, slip: false });
    e.spr = null; e.state = 'rest'; e.stateT = K.rest;
    s.rings++; s.events.push('ringwave');
    return [0, 0];
  }
  if (e.state === 'rest') { if ((e.stateT -= dt) <= 0) { e.state = null; e.ringCd = K.every * (0.85 + (e.id % 4) * 0.1); } return [0, 0]; }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < K.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.ringCd -= dt) <= 0 && d < K.range && d > K.near && seen && !(s.t - s.lastRing < K.gap)) {
    e.state = 'tell'; e.spr = 'ringerTell'; e.stateT = K.tell; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastRing = s.t;
    e.ringOff = s.rng() * Math.PI * 2 / K.gaps;   // where the openings will be
    s.events.push('ringtell');
    return [0, 0];
  }
  return [vx, vy];
}
// Ветродуй: keeps his distance; ready, he plants his feet and fills his cheeks (the wedge shows on the sand), then blows:
// a hero in the wedge (not dashing) is pushed away from his mouth, hardest close by, and stung once a blast
// Жаробрюх: walks at the hero, waddling faster once close; near him it stops and swells, its fuse burning down, then
// bursts where it stands (a 'blast' left in the hazards, so the fire is dealt in hazardSystem, not mid-march)
function bloaterAct(s, e, dt, d, vx, vy) {
  const B = ENEMIES[e.type].blast;
  if (e.state === 'swell') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.dead = true; e.burst = true; s.blasts++;   // its own fire: no gem, no kill
    s.hazards.push({ kind: 'blast', x: e.x, y: e.y, vx: 0, vy: 0, r: B.r, dmg: 0, t: 0, life: 0, safe: false });
    return [0, 0];
  }
  if (e.elite) return [vx, vy];   // an elite fights on; it bursts only when felled
  if (d < B.near) {
    e.state = 'swell'; e.stateT = B.fuse; e.cdx = s.hero.x > e.x ? 1 : -1;
    s.events.push('swellup');
    return [0, 0];
  }
  return d < B.far ? [vx * B.rush, vy * B.rush] : [vx, vy];
}
// the burst: the hero within `r` is burnt (unless the fuse had not caught: `safe`), and every foe within it
function blastAt(s, z) {
  const B = ENEMIES.bloater.blast, h = s.hero;
  if (!z.safe && h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - z.x, h.y - z.y) < B.r + h.r) {
    if (hurtHero(s, B.hurt, 'bloater', z.x, z.y) !== false) { s.blastHits++; s.events.push('blasthit'); }
  }
  const k0 = s.kills, src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const o of s.enemies.slice()) {
    if (o.dead || o.under || o.sleep || o.prop) continue;
    const ox = o.x - z.x, oy = o.y - z.y, q = Math.hypot(ox, oy);
    if (q < B.r + o.r) damageEnemy(s, o, o.boss ? B.foe * B.boss : B.foe, ox / (q || 1), oy / (q || 1), B.kb);
  }
  s.dmgSrc = src; s.blastKills += s.kills - k0;
  addFx(s, { type: 'blast', x: z.x, y: z.y, r: B.r, t: 0, life: 0.55, safe: z.safe });
  s.events.push('blast');
}
// Огнёвка: unlit, it flies at the nearest fire it sees (looked for every `scan` s), else at the hero, fluttering side to
// side; touching the fire, it catches. Alight, it rushes at the hero, setting alight every foe it brushes, and bursts on
// him, or where its fire runs out
function mothAct(s, e, dt, dx, dy, d, spd) {
  const M = ENEMIES[e.type].moth, h = s.hero;
  const fl = Math.sin(s.t * 9 + e.phase) * M.flut;   // the flutter, across its way
  if (e.litT > 0) {
    if ((e.litT -= dt) <= 0 || d < e.r + h.r) { mothBurst(s, e, false); return [0, 0]; }
    mothCatch(s, e, M);
    const v = spd * M.rush;
    e.cdx = dx / d;
    return [dx / d * v - dy / d * fl, dy / d * v + dx / d * fl];
  }
  if ((e.scanT = (e.scanT || 0) - dt) <= 0) { e.scanT = M.scan; mothLook(s, e, M); }
  if (e.fireR > 0) {
    const fx = e.fireX - e.x, fy = e.fireY - e.y, fd = Math.hypot(fx, fy) || 1;
    if (fd < e.fireR + e.r) {   // there: is the fire still burning where it was?
      mothLook(s, e, M);
      if (e.fireR > 0 && Math.hypot(e.fireX - e.x, e.fireY - e.y) < e.fireR + e.r) { mothLight(s, e, M); return [0, 0]; }
    }
    if (e.fireR > 0) {
      const v = spd * M.seek;
      e.cdx = fx / fd;
      return [fx / fd * v - fy / fd * fl, fy / fd * v + fx / fd * fl];
    }
  }
  e.cdx = dx / d;
  return [dx / d * spd - dy / d * fl, dy / d * spd + dx / d * fl];
}
// the nearest fire within `see` (by its edge): a smouldering patch, a burning foe, a moth alight; none: fireR 0
function mothLook(s, e, M) {
  let best = M.see, bx = 0, by = 0, br = 0;
  for (const z of s.hazards) {
    if (z.kind !== 'ember' || z.dead || z.t >= z.life) continue;
    const q = Math.hypot(z.x - e.x, z.y - e.y) - z.r;
    if (q < best) { best = q; bx = z.x; by = z.y; br = z.r; }
  }
  forEnemiesNear(s, e.x, e.y, M.see, o => {
    if (o === e || o.prop || o.sleep || !(o.burnT > 0 || o.litT > 0)) return;
    const q = Math.hypot(o.x - e.x, o.y - e.y) - o.r;
    if (q < best) { best = q; bx = o.x; by = o.y; br = o.r; }
  });
  e.fireX = bx; e.fireY = by; e.fireR = br;
}
function mothLight(s, e, M) {
  e.litT = M.lit; e.fireR = 0; s.mothLit++;
  addFx(s, { type: 'mothlight', x: e.x, y: e.y, t: 0, life: 0.35 });
  if (Math.abs(e.x - s.hero.x) < s.view.w / 2 && Math.abs(e.y - s.hero.y) < s.view.h / 2 && s.t - s.mothSndT > M.gap) { s.mothSndT = s.t; s.events.push('mothlit'); }
}
// a moth alight sets alight whatever it brushes: a foe smoulders `catch` s, another moth catches
function mothCatch(s, e, M) {
  forEnemiesNear(s, e.x, e.y, e.r, o => {
    if (o === e || o.prop || o.sleep || o.boss) return;
    if (ENEMIES[o.type].moth) { if (!(o.litT > 0)) mothLight(s, o, M); return; }
    if (o.burnT > M.catch * 0.5) return;
    o.burnT = M.catch; o.burnDmg = M.burn * enemyHpMul(s); o.burnSrc = null; o.burnAcc = 0; s.mothCaught++;
    addFx(s, { type: 'spark', x: o.x, y: o.y - 4, vx: (o.x - e.x) * 3, vy: -40, c: '#ffc54a', t: 0, life: 0.3 });
  });
}
// it bursts (a 'mothfire' left in the hazards, dealt in hazardSystem): flown into the hero or its fire spent (it goes with
// it: no gem, no kill), or felled (`safe`: the hero is spared)
function mothBurst(s, e, safe) {
  const M = ENEMIES[e.type].moth;
  if (e.burst) return;
  e.burst = true; e.litT = 0; s.mothBursts++;
  if (!e.dead) e.dead = true;
  s.hazards.push({ kind: 'mothfire', x: e.x, y: e.y, vx: 0, vy: 0, r: M.r, dmg: 0, t: 0, life: 0, safe, hurt: e.dmg * M.hurt, foe: M.foe * enemyHpMul(s), burn: M.burn * enemyHpMul(s) });
}
function mothFire(s, z) {
  const M = ENEMIES.firemoth.moth, h = s.hero;
  if (!z.safe && h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - z.x, h.y - z.y) < z.r + h.r) {
    if (hurtHero(s, z.hurt, 'firemoth', z.x, z.y) !== false) { s.mothHits++; s.events.push('mothhit'); }
  }
  const k0 = s.kills, src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const o of s.enemies.slice()) {
    if (o.dead || o.under || o.sleep || o.prop) continue;
    const ox = o.x - z.x, oy = o.y - z.y, q = Math.hypot(ox, oy);
    if (q >= z.r + o.r) continue;
    if (ENEMIES[o.type].moth) { if (!(o.litT > 0)) mothLight(s, o, M); continue; }   // a moth in the flare catches fire instead
    damageEnemy(s, o, o.boss ? z.foe * M.boss : z.foe, ox / (q || 1), oy / (q || 1), M.kb);
    if (!o.dead && !(o.burnT > M.catch * 0.5)) { o.burnT = M.catch; o.burnDmg = z.burn; o.burnSrc = null; o.burnAcc = 0; }
  }
  s.dmgSrc = src; s.mothKills += s.kills - k0;
  addFx(s, { type: 'mothfire', x: z.x, y: z.y, r: z.r, t: 0, life: 0.45, safe: z.safe });
  if (Math.abs(z.x - h.x) < s.view.w / 2 + 10 && Math.abs(z.y - h.y) < s.view.h / 2 + 10) s.events.push('mothfire');
}
// Пепельная наседка: waddles on; when due and near the hero (and fewer than `max` of her eggs lie about), she squats
// and lays a Жаркое яйцо behind her, on the side away from him
function brooderAct(s, e, dt, dx, dy, d, spd) {
  const L = ENEMIES[e.type].lay;
  if (e.layCd === undefined) e.layCd = L.first;
  if (e.state === 'squat') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.state = null; e.spr = null; e.layCd = L.every;
    const egg = spawnEnemy(s, L.egg, e.x - dx / d * L.back, e.y - dy / d * L.back + 2);
    egg.mother = e.id;
    s.eggsLaid++; s.events.push('lay');
    return [0, 0];
  }
  if ((e.layCd -= dt) <= 0) {
    if (d < L.near && s.enemies.filter(o => o.mother === e.id && !o.dead).length < L.max) {
      e.state = 'squat'; e.stateT = L.squat; e.spr = 'brooderSquat'; e.cdx = dx > 0 ? 1 : -1;
      s.events.push('squat');
      return [0, 0];
    }
    e.layCd = 0.5;   // too far, or her clutch is full: she looks again a little later
  }
  return [dx / d * spd, dy / d * spd];
}
// Жаркое яйцо: when its time is up it bursts, and `n` cinders worth `xp` each climb out round it
function eggAct(s, e, dt) {
  const E = ENEMIES[e.type].egg;
  if ((e.hatchT -= dt) > 0) return;
  e.dead = true; s.eggsHatched++;
  for (let i = 0; i < E.n; i++) {
    const a = e.phase + i / E.n * Math.PI * 2;
    const m = spawnEnemy(s, E.into, e.x + Math.cos(a) * E.ring, e.y + Math.sin(a) * E.ring * 0.7);
    m.xp = E.xp; m.riseT = m.riseMax = E.rise; m.hatched = true;
  }
  addFx(s, { type: 'egghatch', x: e.x, y: e.y, seed: e.phase, t: 0, life: 0.55 });
  s.events.push('hatch');
}

function blowerAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].blow, h = s.hero;
  if (e.blowCd === undefined) e.blowCd = K.first;
  if (e.state === 'tell') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    e.state = 'blow'; e.stateT = K.blow; e.spr = 'blowerBlow'; e.blowHit = false;
    s.blows++; s.events.push('blow');
    return [0, 0];
  }
  if (e.state === 'blow') {
    const fx = h.x - e.x, fy = h.y - e.y, fd = Math.hypot(fx, fy) || 1;
    let da = Math.atan2(fy, fx) - e.blowA; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (fd <= K.len && Math.abs(da) <= K.arc && !(h.dashT > 0)) {
      const k = K.push * (1 - 0.5 * fd / K.len) * dt;   // strongest close to his mouth
      h.x += fx / fd * k; h.y += fy / fd * k; s.blownBy += k; s.blownAt = s.t;
      if (!e.blowHit && h.iframes <= 0) {
        e.blowHit = true; s.blowHits++;
        hurtHero(s, e.dmg * K.sting, e.type, e.x, e.y);
        s.events.push('blowhit');
      }
    }
    if ((e.stateT -= dt) <= 0) { e.state = 'rest'; e.stateT = K.rest; e.spr = null; }
    return [0, 0];
  }
  if (e.state === 'rest') { if ((e.stateT -= dt) <= 0) { e.state = null; e.blowCd = K.every * (0.85 + (e.id % 4) * 0.1); } return [0, 0]; }
  let vx = dx / d * spd, vy = dy / d * spd;
  if (d < K.keep * 0.75) { vx = -vx; vy = -vy; }
  else if (d < K.keep * 1.15) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.blowCd -= dt) <= 0 && d < K.range && seen && !(s.t - s.lastBlow < K.gap)) {
    e.state = 'tell'; e.spr = 'blowerTell'; e.stateT = K.tell; e.blowA = Math.atan2(dy, dx); e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; s.lastBlow = s.t;
    s.events.push('blowtell');
    return [0, 0];
  }
  return [vx, vy];
}
// Самострельщик: walks keeping his distance; near the hero (on screen, his `every` s past) he sets the crossbow on its
// stand ('brace'), takes aim ('sight': e.aimA follows the hero at `turn` rad/s, still for the last `lock` s), looses a
// quarrel down the line (no sooner than `gap` s after anyone's last), cranks the string back ('span') for the next of
// his `shots`, and at last packs up ('stow') and walks on. While set he stands, turned the way he aims
function arbalistAct(s, e, dt, dx, dy, d, spd) {
  const P = ENEMIES[e.type].siege, h = s.hero;
  if (e.siegeCd === undefined) e.siegeCd = P.first;
  if (e.spr && !['brace', 'sight', 'span', 'stow'].includes(e.state)) e.spr = null;   // knocked out of his business by something else
  const face = () => { e.cdx = Math.cos(e.aimA) < 0 ? -1 : 1; e.cdy = 0; };
  if (e.state === 'brace') {
    e.aimA = Math.atan2(dy, dx); face();
    if ((e.stateT -= dt) <= 0) { e.state = 'sight'; e.stateT = P.aim; e.aimLock = false; s.events.push('siegeaim'); }
    return [0, 0];
  }
  if (e.state === 'sight') {
    e.stateT -= dt;
    if (e.stateT > P.lock) {   // the line follows the hero, but no faster than the heavy bow turns on its stand
      const want = Math.atan2(dy, dx), da = Math.atan2(Math.sin(want - e.aimA), Math.cos(want - e.aimA)), m = P.turn * dt;
      e.aimA += Math.max(-m, Math.min(m, da)); face();
    } else if (!e.aimLock) { e.aimLock = true; s.events.push('siegelock'); }
    if (e.stateT <= 0 && s.t - s.lastQuarrel >= P.gap) {
      const ca = Math.cos(e.aimA), sa = Math.sin(e.aimA), ox = e.x + ca * P.nose, oy = e.y + sa * P.nose;
      s.hazards.push({ kind: 'quarrel', x: ox, y: oy, ox, oy, vx: ca * P.speed, vy: sa * P.speed, r: P.w, dmg: e.shotDmg, foeDmg: P.foe, kb: P.kb,
        by: e.type, from: e.id, hit: [], t: 0, life: P.len / P.speed, dead: false });
      s.quarrelShots++; s.lastQuarrel = s.t; e.siegeShots = (e.siegeShots || 0) + 1;
      e.kbx -= ca * 40; e.kby -= sa * 40;   // the kick of the bow
      addFx(s, { type: 'quarrelloose', x: ox, y: oy, a: e.aimA, t: 0, life: 0.3 });
      s.events.push('quarrel');
      if (e.siegeShots < P.shots && d < P.near * 1.3) { e.state = 'span'; e.stateT = P.reload; e.spr = 'arbalistSpan'; }
      else { e.state = 'stow'; e.stateT = P.pack; e.spr = 'arbalistSpan'; }
    }
    return [0, 0];
  }
  if (e.state === 'span') {
    if ((e.stateT -= dt) <= 0) {
      if (d < P.near * 1.3) { e.state = 'sight'; e.stateT = P.aim; e.aimLock = false; e.spr = 'arbalistSet'; s.events.push('siegeaim'); }
      else { e.state = 'stow'; e.stateT = P.pack; }
    }
    return [0, 0];
  }
  if (e.state === 'stow') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.spr = null; e.siegeShots = 0; e.siegeCd = P.every * (0.85 + (e.id % 4) * 0.1); }
    return [0, 0];
  }
  let vx = dx / d * spd, vy = dy / d * spd;
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if (!seen) {}   // off screen he comes on
  else if (d < P.keep * 0.7) { vx = -vx; vy = -vy; }
  else if (d < P.keep * 1.1) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  if ((e.siegeCd -= dt) <= 0 && d < P.near && seen) {
    e.state = 'brace'; e.stateT = P.set; e.spr = 'arbalistSet'; e.siegeShots = 0; e.aimA = Math.atan2(dy, dx); face();
    s.events.push('siegeset');
    return [0, 0];
  }
  return [vx, vy];
}
// a quarrel in flight: swept along its step (it outruns a radius check), it strikes the hero it crosses (not in a dash)
// and flies on; every foe it crosses takes a blow (not the shooter, not a boss), once
function quarrelStep(s, z, dt) {
  const h = s.hero, ax = z.x - z.vx * dt, ay = z.y - z.vy * dt, v = Math.hypot(z.vx, z.vy) || 1, nx = z.vx / v, ny = z.vy / v;
  if (!z.struck) {
    const q = segDist(h.x, h.y, ax, ay, z.x, z.y);
    if (q < z.r + h.r && h.iframes <= 0 && !(h.dashT > 0)) {
      z.struck = true;
      if (hurtHero(s, z.dmg, z.by, z.ox, z.oy) !== false) { s.quarrelHits++; s.events.push('quarrelhit'); }
      addFx(s, { type: 'quarrelhit', x: h.x, y: h.y, a: Math.atan2(ny, nx), t: 0, life: 0.35 });
    } else if (q < z.r + h.r + CONFIG.graze) z.close = true;
    else if (z.close && !z.grazed && (h.x - z.x) * nx + (h.y - z.y) * ny < 0) {   // it flew past within a step of him
      z.grazed = true; s.dodges++; s.quarrelGrazes++; s.events.push('graze');
      addFx(s, { type: 'graze', x: z.x, y: z.y, vx: z.vx, vy: z.vy, arrow: true, t: 0, life: 0.3 });
    }
  }
  const mx = (ax + z.x) / 2, my = (ay + z.y) / 2, half = v * dt / 2, src = s.dmgSrc, k0 = s.kills;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, mx, my, half + z.r, e => {
    if (e.id === z.from || e.boss || e.prop || e.sleep || z.hit.includes(e.id)) return;
    if (segDist(e.x, e.y, ax, ay, z.x, z.y) >= z.r + e.r) return;
    z.hit.push(e.id); s.quarrelFoes++;
    damageEnemy(s, e, z.foeDmg, nx, ny, z.kb);
    addFx(s, { type: 'quarrelhit', x: e.x, y: e.y, a: Math.atan2(ny, nx), foe: true, t: 0, life: 0.3 });
    s.events.push('quarrelfoe');
  });
  s.dmgSrc = src; s.quarrelKills += s.kills - k0;
  if (z.t >= z.life) { z.dead = true; addFx(s, { type: 'quarrelstuck', x: z.x, y: z.y, a: Math.atan2(ny, nx), t: 0, life: 1.4 }); }
}
// Солнцелов: walks keeping his distance; near the hero (on screen, his `every` s past, `gap` s after anyone's last) he
// plants the staff and lifts the lens ('lift'), holds it up ('focus': the spot of sunlight is a hazard of its own, see
// sunStep) and lowers it ('cool'). While the lens is up he stands, turned toward the hero
function lensmanAct(s, e, dt, dx, dy, d, spd) {
  const L = ENEMIES[e.type].lens, h = s.hero;
  if (e.lensCd === undefined) e.lensCd = L.first;
  if (e.spr && !['lift', 'focus', 'cool'].includes(e.state)) e.spr = null;   // knocked out of his business by something else
  if (e.state === 'lift' || e.state === 'focus' || e.state === 'cool') {
    e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
    if ((e.stateT -= dt) > 0) return [0, 0];
    if (e.state === 'lift') {   // the lens is up: the light falls on the sand short of the hero's feet, on his side
      const fy = h.y + CONFIG.bog.foot, ux = e.x - h.x, uy = e.y - fy, ul = Math.hypot(ux, uy) || 1, o = Math.min(L.start, ul * 0.5);
      s.hazards.push({ kind: 'sun', x: h.x + ux / ul * o, y: fy + uy / ul * o, vx: 0, vy: 0, r: L.r0, dmg: e.shotDmg, foeDmg: L.foe,
        by: e.type, from: e.id, t: 0, life: L.hold, v: 0, inT: 0, tick: 0, ftick: L.tick * 0.5, scorch: 0, out: -1, dead: false });
      e.state = 'focus'; e.stateT = L.hold; s.lensSpots++; s.events.push('sunlit');
    } else if (e.state === 'focus') { e.state = 'cool'; e.stateT = L.cool; e.spr = 'lensman'; }
    else { e.state = null; e.spr = null; e.lensCd = L.every * (0.85 + (e.id % 4) * 0.1); }
    return [0, 0];
  }
  let vx = dx / d * spd, vy = dy / d * spd;
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if (!seen) {}   // off screen he comes on
  else if (d < L.keep * 0.7) { vx = -vx; vy = -vy; }
  else if (d < L.keep * 1.1) { const sd = e.id % 2 ? 0.5 : -0.5; vx = -dy / d * spd * sd; vy = dx / d * spd * sd; }
  if ((e.lensCd -= dt) <= 0 && d < L.near && seen && s.t - s.lastLens >= L.gap) {
    e.state = 'lift'; e.stateT = L.set; e.spr = 'lensmanSet'; s.lastLens = s.t; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
    s.events.push('lensup');
    return [0, 0];
  }
  return [vx, vy];
}
// a spot of sunlight on the sand: it grows, creeps after the hero's feet (no farther than `reach` from the lens), burns
// him once his feet have stood in it `grace` s, singes every foe in it; it goes out when the lens is lowered or its
// bearer falls or runs (`out`: the moment it began to fade)
function sunStep(s, z, dt) {
  const L = ENEMIES[z.by].lens, h = s.hero;
  if (z.out < 0) {
    const o = s.enemies.find(e => e.id === z.from);
    if (!o || o.dead || o.state !== 'focus') z.out = z.t;
    else {
      z.r = L.r0 + (L.r - L.r0) * Math.min(1, z.t / L.grow);
      const ox = z.x - o.x, oy = z.y - o.y, ol = Math.hypot(ox, oy);
      if (ol > L.reach) { z.x = o.x + ox / ol * L.reach; z.y = o.y + oy / ol * L.reach; }   // the lens can throw it no farther
      const fx = h.x - z.x, fy = h.y + CONFIG.bog.foot - z.y, fl = Math.hypot(fx, fy);
      z.v = Math.min(L.speed, z.v + L.acc * dt);
      const v = Math.min(z.v, fl / dt);
      z.vx = fl > 0 ? fx / fl * v : 0; z.vy = fl > 0 ? fy / fl * v : 0;
    }
  }
  if (z.out >= 0) {   // fading: it stands and dims, and burns no more
    z.vx = 0; z.vy = 0;
    if (z.t - z.out >= 0.35) z.dead = true;
    return;
  }
  const kx = (h.x - z.x) / z.r, ky = (h.y + CONFIG.bog.foot - z.y) / (z.r * L.sq);
  if (kx * kx + ky * ky < 1 && !(h.dashT > 0) && !h.fly) z.inT += dt; else z.inT = 0;
  z.tick -= dt;
  if (z.inT >= L.grace && z.tick <= 0 && h.iframes <= 0) {
    z.tick = L.tick;
    if (hurtHero(s, z.dmg, z.by, z.x, z.y) !== false) { s.lensBurns++; s.events.push('sunburn'); }
    addFx(s, { type: 'sunsear', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.5 });
  }
  if ((z.ftick -= dt) <= 0) {
    z.ftick = L.tick;
    const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
    let n = 0;
    forEnemiesNear(s, z.x, z.y, z.r, e => {
      if (e.id === z.from || e.boss || e.prop || e.sleep) return;
      const ex = (e.x - z.x) / (z.r + e.r * 0.5), ey = (e.y + e.r * 0.5 - z.y) / ((z.r + e.r * 0.5) * L.sq);
      if (ex * ex + ey * ey >= 1) return;
      s.lensFoes++; n++;
      damageEnemy(s, e, z.foeDmg, 0, 0, 0);
      addFx(s, { type: 'sunsear', x: e.x, y: e.y + e.r * 0.5, foe: true, t: 0, life: 0.4 });
    });
    s.dmgSrc = src; s.lensKills += s.kills - k0;
    if (n) s.events.push('sunfoe');
  }
  if ((z.scorch -= dt) <= 0 && z.t > L.grow * 0.5) {   // it leaves a scorched trail on the sand
    z.scorch = 0.16;
    addFx(s, { type: 'sunscorch', x: z.x, y: z.y, r: z.r * 0.55, seed: (z.from * 0.618 + z.t * 3.7) % 1, t: 0, life: 2.4 });
  }
}
// Горнодув: walks at the hero; near him (on screen, his `every` s past, `gap` s after anyone's last) he plants his feet and
// pumps the bellows ('pump': the fan he will sweep shows on the ground, centred on where the hero stood), sweeps the jet
// through it ('blow': the jet is a hazard of its own, see jetStep) and lowers the nozzle ('cool'). He stands all the while
function bellowsAct(s, e, dt, dx, dy, d, spd) {
  const J = ENEMIES[e.type].jet;
  if (e.jetCd === undefined) e.jetCd = J.first;
  if (e.spr && !['pump', 'blow', 'cool'].includes(e.state)) e.spr = null;   // knocked out of his business by something else
  if (e.state === 'pump' || e.state === 'blow' || e.state === 'cool') {
    if ((e.stateT -= dt) > 0) return [0, 0];
    if (e.state === 'pump') {   // the fire comes out of the nozzle at the first edge of the fan
      const a0 = e.jetA - e.jetDir * J.arc / 2;
      s.hazards.push({ kind: 'jet', x: e.x, y: e.y, vx: 0, vy: 0, r: J.len, a0, a: a0, dir: e.jetDir, dmg: e.shotDmg, foeDmg: J.foe,
        by: e.type, from: e.id, t: 0, life: J.sweep, hitHero: false, hit: [], seed: (e.id * 0.618 + s.jetSweeps * 0.37) % 1, dead: false });
      e.state = 'blow'; e.stateT = J.sweep; s.jetSweeps++; s.events.push('jetfire');
    } else if (e.state === 'blow') { e.state = 'cool'; e.stateT = J.cool; e.spr = 'bellows'; }
    else { e.state = null; e.spr = null; e.jetCd = J.every * (0.85 + (e.id % 4) * 0.1); }
    return [0, 0];
  }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.jetCd -= dt) <= 0 && d < J.near && seen && s.t - s.lastJet >= J.gap) {
    e.state = 'pump'; e.stateT = J.set; e.spr = 'bellowsSet'; s.lastJet = s.t;
    e.jetA = Math.atan2(dy, dx); e.jetDir = (e.id + s.jetSweeps) % 2 ? 1 : -1; e.cdx = dx < 0 ? -1 : 1; e.cdy = 0;
    s.events.push('jetup');
    return [0, 0];
  }
  return [dx / d * spd, dy / d * spd];
}
// is a body of radius r at (x, y) in the part of the fan the jet swept this step, from angle a0 to a1?
function jetCross(z, J, a0, a1, x, y, r) {
  const rx = x - z.x, ry = y - z.y, rh = Math.hypot(rx, ry);
  if (rh > J.len + r || rh < J.start - r) return false;
  let da = Math.atan2(ry, rx) - a0;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da <= -Math.PI) da += Math.PI * 2;
  const hw = (r + J.w / 2) / Math.max(rh, 1), d = da * z.dir, span = (a1 - a0) * z.dir;
  return d >= -hw && d <= span + hw;
}
// the jet of flame: it turns from the fan's first edge to the other in `sweep` s; whoever it passes over burns, once a
// sweep: the hero (not dashing or flying), every foe in its way but the smith himself. It goes out when he stops blowing
function jetStep(s, z, dt) {
  const J = ENEMIES[z.by].jet, h = s.hero, o = s.enemies.find(e => e.id === z.from);
  if (!o || o.dead || o.state !== 'blow') { z.dead = true; return; }
  z.x = o.x; z.y = o.y;
  const a0 = z.a, a1 = z.a0 + z.dir * J.arc * Math.min(1, z.t / z.life);
  z.a = a1;
  if (!z.hitHero && !(h.dashT > 0) && !h.fly && h.iframes <= 0 && jetCross(z, J, a0, a1, h.x, h.y, h.r)) {
    z.hitHero = true;
    if (hurtHero(s, z.dmg, z.by, z.x, z.y) !== false) { s.jetBurns++; s.events.push('jetburn'); }
    addFx(s, { type: 'sunsear', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.5 });
  }
  const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = null;   // not a weapon: stays out of the damage report
  let n = 0;
  forEnemiesNear(s, z.x, z.y, J.len + 10, e => {
    if (e.id === z.from || e.boss || e.prop || e.sleep || z.hit.includes(e.id) || !jetCross(z, J, a0, a1, e.x, e.y, e.r)) return;
    z.hit.push(e.id); s.jetFoes++; n++;
    damageEnemy(s, e, z.foeDmg, 0, 0, 0);
    addFx(s, { type: 'sunsear', x: e.x, y: e.y + e.r * 0.5, foe: true, t: 0, life: 0.4 });
  });
  s.dmgSrc = src; s.jetKills += s.kills - k0;
  if (n) s.events.push('jetfoe');
  if (z.t >= z.life) z.dead = true;
}
// Водомерка: skates in straight runs, a push of the oars and a glide, the same way each time. It sets off (and turns
// round once it is past an edge of the screen) on a line through where the hero stands; it bounces off the hero when it
// runs into him. Between turns it never swerves to chase him, but once it is past him, each stroke flings water back at him
function striderAim(s, e, K) {
  const h = s.hero, ax = h.x - e.x, ay = h.y - e.y, al = Math.hypot(ax, ay) || 1;
  e.sdx = ax / al; e.sdy = ay / al;
}
function striderAct(s, e, dt, dx, dy, d, slow) {
  const K = ENEMIES[e.type].skate, h = s.hero, fy = e.y + e.r * 0.6;
  if (e.sdx === undefined) { striderAim(s, e, K); e.skT = 0; }
  const P = K.push + K.glide, seen = Math.abs(e.x - h.x) < s.view.w / 2 && Math.abs(e.y - h.y) < s.view.h / 2;
  if ((e.skT += dt) >= P) {   // another push of the oars: rings run out from the tips of its legs
    e.skT -= P;
    if (seen) {
      addFx(s, { type: 'skate', x: e.x, y: e.y, dx: e.sdx, dy: e.sdy, wet: !!bogAt(s, e.x, fy), t: 0, life: 0.7 }); s.events.push('skate');
      const S = K.spray, hd = Math.hypot(dx, dy) || 1;
      if (hd < S.near && dx * e.sdx + dy * e.sdy < 0) {   // the hero is behind it: the stroke flings a spray of water at him
        const a0 = Math.atan2(dy, dx);
        for (let i = 0; i < S.n; i++) {
          const a = a0 + (i - (S.n - 1) / 2) * S.spread;
          s.hazards.push({ x: e.x, y: e.y, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, r: S.r, dmg: e.shotDmg, t: 0, life: S.life, dead: false, drop: true, by: e.type });
        }
        s.skateSprays++; s.events.push('skatespray');
      }
    }
  }
  if (seen && !e.skSeen) { e.skSeen = true; s.skateSeen++; s.events.push('striderin'); }
  const hw = s.view.w / 2 - K.margin, hh = s.view.h / 2 - K.margin, rx = e.x - h.x, ry = e.y - h.y;
  if ((rx > hw && e.sdx > 0) || (rx < -hw && e.sdx < 0) || (ry > hh && e.sdy > 0) || (ry < -hh && e.sdy < 0)) {   // past the edge: round it turns
    striderAim(s, e, K); s.skateTurns++;
  }
  if (d < e.r + h.r && e.sdx * dx + e.sdy * dy > 0) {   // it ran into the hero (and bit him): off it goes the other way
    const nx = dx / d, ny = dy / d, p = e.sdx * nx + e.sdy * ny;
    e.sdx -= 2 * p * nx; e.sdy -= 2 * p * ny;
  }
  const u = e.skT < K.push ? e.skT / K.push : 1 - (e.skT - K.push) / K.glide;
  const v = K.speed * (K.min + (1 - K.min) * (e.skT < K.push ? u : u * u)) * slow * (bogAt(s, e.x, fy) ? K.pool : 1);
  e.cdx = e.sdx < 0 ? -1 : 1; e.cdy = 0;
  return [e.sdx * v, e.sdy * v];
}
// Снежный барс: in from afar like any walker; near, it keeps `ring` off the hero and slinks round toward his back. In
// place (or tired of waiting) it crouches and growls, the lane locked, aimed where he will be; then it springs down it
function leopardAct(s, e, dt, dx, dy, d, spd, slow) {
  const K = ENEMIES[e.type].prowl, h = s.hero;
  if (e.state === 'crouch') {
    if ((e.stateT -= dt) <= 0) { e.state = 'leap'; e.stateT = e.leapL / K.speed; s.leopardLeaps++; if (e.leapBack) s.leopardBack++; s.events.push('leopardleap'); }
    return [0, 0];
  }
  if (e.state === 'leap') {
    if (Math.floor(e.stateT * 20) !== Math.floor((e.stateT - dt) * 20)) addFx(s, { type: 'puff', x: e.x - e.cdx * 4, y: e.y + e.r * 0.7, r: 3, t: 0, life: 0.35 });   // snow thrown up
    if ((e.stateT -= dt) <= 0) { e.state = 'rest'; e.stateT = K.rest; }
    return [e.cdx * K.speed * slow, e.cdy * K.speed * slow];
  }
  if (e.state === 'rest') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = K.cd * (0.85 + s.rng() * 0.3); e.prowlT = 0; }
    return [0, 0];
  }
  if (d > K.ring + K.band * 2) { e.prowlT = 0; return [dx / d * spd, dy / d * spd]; }   // still coming in
  const ux = -dx / d, uy = -dy / d;   // out from the hero to it
  let da = Math.atan2(-h.dirY, -h.dirX) - Math.atan2(uy, ux);   // how far round it has yet to go to his back
  while (da > Math.PI) da -= Math.PI * 2; while (da <= -Math.PI) da += Math.PI * 2;
  const tg = Math.max(-1, Math.min(1, da / 0.5)), rd = Math.max(-1, Math.min(1, (K.ring - d) / K.band));
  let vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
  const vl = Math.hypot(vx, vy);
  if (vl > 1) { vx /= vl; vy /= vl; }
  const v = K.run * slow * (s.alarm ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1);
  vx *= v; vy *= v;
  e.prowlT = (e.prowlT || 0) + dt;
  const seen = Math.abs(e.x - h.x) < s.view.w / 2 - 6 && Math.abs(e.y - h.y) < s.view.h / 2 - 6;
  if (seen && (e.pawT = (e.pawT || 0) + dt) >= K.step) {   // pawprints left in the snow
    e.pawT = 0; e.pawS = !e.pawS;
    const sl = Math.hypot(vx, vy) || 1, px = -vy / sl, py = vx / sl, o = e.pawS ? 1.5 : -1.5;
    addFx(s, { type: 'leopardpaw', x: e.x + px * o, y: e.y + e.r * 0.8 + py * o, dx: vx / sl, dy: vy / sl, t: 0, life: 1.4 });
  }
  const back = Math.abs(da) < K.behind;
  if (e.actCd <= 0 && seen && Math.abs(d - K.ring) < K.band && (back || e.prowlT >= K.wait)) {   // down it goes
    const hs = h.moving ? CONFIG.hero.speed * (s.stats.speed || 1) : 0, t = K.crouch + K.lead;
    const ax = h.x + h.dirX * hs * t - e.x, ay = h.y + h.dirY * hs * t - e.y, al = Math.hypot(ax, ay) || 1;
    e.state = 'crouch'; e.stateT = K.crouch; e.cdx = ax / al; e.cdy = ay / al; e.leapL = Math.min(K.far, al + K.over); e.leapBack = back;
    s.events.push('leopardcrouch');
    return [0, 0];
  }
  return [vx, vy];
}
// Седая волчица (ENEMIES.shewolf.howl). A wolf may run with her: a plain snow wolf with its wits about it
const packFit = (o, K) => o.type === K.kin && !o.dead && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.elite && !o.illusion && !o.hurl && !o.lasso && !o.bub && !o.net && !o.pile && !o.blink && !(o.fearT > 0) && !o.lost && !o.thrall && !(o.riseT > 0);
function packLeave(o) {   // on its own again
  o.den = 0;
  if (o.state === 'ringset' || o.state === 'ringrush' || o.state === 'ringdown') o.state = null;
}
// before the foes move: who runs with her `L`, how evenly they stand round the hero (`ringG`: more room ahead than behind),
// and her howl. `howlSet`: the wolves crouch, their eyes on the spot `howlX/Y`; `rushT`: they are in the air toward it
function packLead(s, L, dt) {
  const K = ENEMIES[L.type].howl, h = s.hero, pk = [];
  for (const o of s.enemies) if (o.den === L.id && !o.dead) { if (packFit(o, K)) pk.push(o); else packLeave(o); }
  const off = L.fearT > 0 || !!L.lost || !!L.thrall || L.dazeT > 0 || !!L.hurl || !!L.lasso || !!L.bub || !!L.net || !!L.pile || L.riseT > 0;
  if (off) {   // she has other cares: the howl breaks off
    if (L.state === 'howl') { L.state = null; L.howlSet = false; L.howlCd = K.every * 0.5; for (const o of pk) if (o.state === 'ringset') o.state = null; }
  } else if (!L.howlSet && !(L.rushT > 0)) {
    for (const o of s.enemies) {   // more join while there is room
      if (pk.length >= K.pack) break;
      if (o.den || o.state || !packFit(o, K) || Math.hypot(o.x - h.x, o.y - h.y) > K.call) continue;
      o.den = L.id; pk.push(o);
      if (!o.led) { o.led = true; o.hp *= K.tough; o.maxHp *= K.tough; }   // at her side a wolf is bolder and harder to kill (once)
    }
  }
  const by = pk.map(o => [Math.atan2(o.y - h.y, o.x - h.x), o]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id), n = by.length, turn = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = by[i][0], ahead = n > 1 ? (by[(i + 1) % n][0] - a + turn) % turn : 0, behind = n > 1 ? (a - by[(i + n - 1) % n][0] + turn) % turn : 0;
    by[i][1].ringG = ahead - behind;
  }
  if (L.state === 'howl') {
    L.stateT -= dt;
    if (!L.howlSet && L.stateT <= K.lock) {   // the pack crouches
      L.howlSet = true; L.howlN = 0;
      for (const o of pk) if (!o.state && Math.hypot(h.x - o.x, h.y - o.y) < K.ring * 1.7) { o.state = 'ringset'; L.howlN++; }
      if (L.howlN) s.events.push('packset');
      L.howlX = h.x; L.howlY = h.y;
    }
    if (L.howlSet && L.stateT > K.fix) {   // eyes on the spot where he will be
      const hs = h.moving ? CONFIG.hero.speed * (s.stats.speed || 1) * K.lead : 0;
      L.howlX = h.x + h.dirX * hs; L.howlY = h.y + h.dirY * hs;
      for (const o of pk) if (o.state === 'ringset') { o.cdx = L.howlX < o.x ? -1 : 1; o.cdy = 0; }
    }
    if (L.stateT <= 0) {   // and they spring, all at once
      L.state = null; L.howlSet = false; L.howlCd = K.every * (0.85 + s.rng() * 0.3);
      let k = 0;
      for (const o of pk) {
        if (o.state !== 'ringset') continue;
        const ox = L.howlX - o.x, oy = L.howlY - o.y, od = Math.hypot(ox, oy) || 1;
        o.state = 'ringrush'; o.stateT = K.fly + K.on; o.cdx = ox / od; o.cdy = oy / od; o.ringV = od / K.fly; k++;
      }
      if (k) { L.rushT = K.fly; s.packRushes++; s.packSprung += k; s.events.push('packrush'); }
    }
  } else if (L.rushT > 0) {
    if ((L.rushT -= dt) <= 0) packMeet(s, L, K, pk.filter(o => o.state === 'ringrush'));
  } else if (!off) {
    L.howlCd = (L.howlCd ?? K.first) - dt;
    if (L.howlCd <= 0 && h.hp > 0 && Math.abs(L.x - h.x) < s.view.w / 2 - 6 && Math.abs(L.y - h.y) < s.view.h / 2 - 6
      && pk.filter(o => !o.state && Math.abs(Math.hypot(o.x - h.x, o.y - h.y) - K.ring) < K.band).length >= K.need) {
      L.state = 'howl'; L.stateT = K.tell; L.howlSet = false; s.packHowls++; s.events.push('shehowl');
    }
  }
}
// the pack comes together on the spot: with the hero gone from it they run into each other and lie stunned
function packMeet(s, L, K, rs) {
  const h = s.hero;
  if (Math.hypot(h.x - L.howlX, h.y - L.howlY) <= K.clear) return;   // on they run past him
  rs = rs.filter(o => Math.hypot(o.x - L.howlX, o.y - L.howlY) < K.clear);   // (one slowed or knocked aside never got there)
  if (rs.length < 2) return;
  s.packCrashes++; s.packDowned += rs.length; s.packBest = Math.max(s.packBest, rs.length);
  for (const o of rs) {
    o.state = 'ringdown'; o.stateT = K.daze; o.kbx = -o.cdx * 60; o.kby = -o.cdy * 60;
    s.pureHit = true; damageEnemy(s, o, o.maxHp * K.crash, -o.cdx, -o.cdy, 0);
  }
  addFx(s, { type: 'puff', x: L.howlX, y: L.howlY + 4, r: 9, t: 0, life: 0.5 });
  addFx(s, { type: 'packcrash', x: L.howlX, y: L.howlY, t: 0, life: 0.45 });
  s.events.push('packcrash');
}
// she fell: her wolves lose heart and run
function packLost(s, L) {
  const K = ENEMIES[L.type].howl;
  let n = 0;
  for (const o of s.enemies) if (o.den === L.id && !o.dead) { packLeave(o); o.fearT = Math.max(o.fearT || 0, K.scare); n++; }
  s.packFelled++; s.packScared += n;
  if (n) s.events.push('packlost');
}
// she herself: in from afar at her own pace, then `keep` off him, on the side where the screen is longer
function shewolfAct(s, e, dx, dy, d, slow) {
  const K = ENEMIES[e.type].howl;
  if (e.state === 'howl') { e.cdx = dx < 0 ? -1 : 1; e.cdy = 0; return [0, 0]; }
  const v = K.trot * slow * (s.alarm ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1);
  if (d > K.keep + K.band * 2) return [dx / d * v, dy / d * v];
  const ux = -dx / d, uy = -dy / d, tall = s.view.h > s.view.w;
  let da = (tall ? (uy < 0 ? -Math.PI / 2 : Math.PI / 2) : ux < 0 ? Math.PI : 0) - Math.atan2(uy, ux);
  while (da > Math.PI) da -= Math.PI * 2; while (da <= -Math.PI) da += Math.PI * 2;
  const tg = Math.max(-1, Math.min(1, da / 0.6)) * 0.6, rd = Math.max(-0.7, Math.min(1, (K.keep - d) / K.band));
  let vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
  const vl = Math.hypot(vx, vy);
  if (vl > 1) { vx /= vl; vy /= vl; }
  return [vx * v, vy * v];
}
// a wolf that runs with her: round the hero, `ring` off; crouched (ringset); springing (ringrush); stunned (ringdown)
function packAct(s, e, dt, dx, dy, d, slow) {
  const K = ENEMIES.shewolf.howl;
  if (e.state === 'ringset') return [0, 0];
  if (e.state === 'ringdown') { if ((e.stateT -= dt) <= 0) e.state = null; return [0, 0]; }
  if (e.state === 'ringrush') {
    if (Math.floor(e.stateT * 16) !== Math.floor((e.stateT - dt) * 16)) addFx(s, { type: 'puff', x: e.x - e.cdx * 4, y: e.y + e.r * 0.7, r: 3, t: 0, life: 0.3 });   // snow thrown up
    if ((e.stateT -= dt) <= 0) e.state = null;
    return [e.cdx * e.ringV * slow, e.cdy * e.ringV * slow];
  }
  const v = K.run * slow * (s.alarm ? 1 + (CONFIG.alarm.speed - 1) * s.alarm : 1), ux = -dx / d, uy = -dy / d;
  if (d > K.ring + K.band * 2) return [-ux * v, -uy * v];
  const tg = Math.max(-1, Math.min(1, K.spin + (e.ringG || 0) * K.even)), rd = Math.max(-1, Math.min(1, (K.ring - d) / K.band));
  let vx = -uy * tg + ux * rd, vy = ux * tg + uy * rd;
  const vl = Math.hypot(vx, vy);
  if (vl > 1) { vx /= vl; vy /= vl; }
  e.cdx = vx < 0 ? -1 : 1; e.cdy = 0;
  return [vx * v, vy * v];
}
// ---------- Саранча (ENEMIES.locust.plague) ----------
// `s.plague`: the one swarm there may be: `st` 'stir' (dark, shivering, the lane follows the hero till `lock`) or 'fly', `t` s
// left of it, (x, y) its middle, (ux, uy) and `len` its lane, `n` of them, `hit`: it has struck him. Its locusts carry its
// id in `plg`; `calmT`: spent, not to be counted. One with its wits about it can be counted:
const plagueFit = o => !o.dead && !(o.quiltN > 0) && !o.illusion && !o.hurl && !o.lasso && !o.bub && !o.net && !o.pile && !o.blink && !(o.fearT > 0) && !o.lost && !o.thrall && !(o.riseT > 0) && !(o.dazeT > 0) && !(o.trapT > 0);
function plagueLeave(s, o) {   // on its own again, green and spent
  const K = ENEMIES[o.type].plague;
  o.plg = 0; o.calmT = K.calm[0] + s.rng() * (K.calm[1] - K.calm[0]); o.hopT = 0; o.sitT = 0;
  if (o.state === 'stir' || o.state === 'swarm') o.state = null;
}
function plagueSystem(s, dt) {
  const h = s.hero, K = ENEMIES.locust.plague, all = s.enemies.filter(e => !e.dead && ENEMIES[e.type].plague);
  const P = s.plague;
  for (const o of all) if (o.plg && (!P || o.plg !== P.id || !plagueFit(o))) plagueLeave(s, o);
  if (!P) {
    if ((s.plagueT -= dt) > 0 || s.over || h.hp <= 0) return;
    s.plagueT = 0.2;
    const free = all.filter(o => !(o.calmT > 0) && !o.state && plagueFit(o));
    for (const o of free) {
      if (Math.hypot(o.x - h.x, o.y - h.y) > K.reach || free.filter(q => Math.hypot(q.x - o.x, q.y - o.y) <= K.near).length < K.need) continue;
      const id = ++s.plagueN, pk = free.filter(q => Math.hypot(q.x - o.x, q.y - o.y) <= K.join);
      for (const q of pk) { q.plg = id; q.state = 'stir'; q.hopT = 0; }
      s.plague = { id, st: 'stir', t: K.stir, x: o.x, y: o.y, ux: 0, uy: 1, len: 0, n: pk.length, hit: false };
      plagueAim(s, s.plague, pk, K); s.locStirs++; s.events.push('locstir');
      return;
    }
    return;
  }
  const pk = all.filter(o => o.plg === P.id);
  P.n = pk.length; P.t -= dt;
  if (P.st === 'stir') {
    if (P.n < K.least) {   // too few of them left to rise
      for (const o of pk) plagueLeave(s, o);
      s.plague = null; s.locBreaks++; s.events.push('locbreak');
      return;
    }
    if (P.t > K.lock) plagueAim(s, P, pk, K);
    if (P.t > 0) return;
    for (const o of pk) plagueSlot(P, K, o);   // up, all at once
    P.st = 'fly'; P.t = P.len / K.fly; s.locFlights++; s.locBest = Math.max(s.locBest, P.n); s.events.push('locfly');
    addFx(s, { type: 'locrise', x: P.x, y: P.y, t: 0, life: 0.6, seed: P.id });
    return;
  }
  P.x += P.ux * K.fly * dt; P.y += P.uy * K.fly * dt;
  for (const o of all) {   // a green one under it is swept along
    if (o.plg || o.calmT > 0 || !plagueFit(o) || Math.hypot(o.x - P.x, o.y - P.y) > K.sweep) continue;
    o.plg = P.id; o.hopT = 0; plagueSlot(P, K, o); pk.push(o); P.n++; s.locSwept++; s.locBest = Math.max(s.locBest, P.n);
  }
  if (!P.hit && h.iframes <= 0 && !(h.dashT > 0) && !h.fly && h.hp > 0 && !s.over) for (const o of pk) {
    if (Math.hypot(o.x - h.x, o.y - h.y) >= o.r + h.r) continue;
    P.hit = true;
    if (hurtHero(s, o.dmg * (K.bite + K.each * Math.min(K.most, P.n)), o.type, o.x, o.y) !== false) { s.locHits++; s.events.push('lochit'); }
    break;
  }
  if (P.t > 0 && P.n) return;
  for (const o of pk) plagueLeave(s, o);   // down again beyond him, or none left
  if (P.n) { s.events.push('locland'); addFx(s, { type: 'locrise', x: P.x, y: P.y, t: 0, life: 0.6, seed: P.id + 40 }); } else s.locFelled++;
  s.plague = null;
}
// its place in the swarm: where it was, drawn in to the width of the lane
function plagueSlot(P, K, o) {
  const rx = o.x - P.x, ry = o.y - P.y;
  o.state = 'swarm'; o.slA = Math.max(-16, Math.min(16, rx * P.ux + ry * P.uy)); o.slS = Math.max(-K.wide, Math.min(K.wide, ry * P.ux - rx * P.uy));
}
// the swarm's middle, and its lane: to where he will be when they get there, and `past` beyond
function plagueAim(s, P, pk, K) {
  const h = s.hero;
  let x = 0, y = 0;
  for (const o of pk) { x += o.x; y += o.y; }
  P.x = x / pk.length; P.y = y / pk.length;
  const v = h.moving ? CONFIG.hero.speed * s.stats.speed : 0;
  let tx = h.x - P.x, ty = h.y - P.y, d = Math.hypot(tx, ty) || 1;
  for (let i = 0; i < 4; i++) {   // the longer the way, the farther he gets meanwhile
    const run = v * (d / K.fly + K.lock);
    tx = h.x + h.dirX * run - P.x; ty = h.y + h.dirY * run - P.y; d = Math.hypot(tx, ty) || 1;
  }
  P.ux = tx / d; P.uy = ty / d; P.len = Math.min(K.long, d) + K.past;
}
// one of them: shivering in the heap (stir), in its place in the swarm (swarm), or hopping about on its own
function locustAct(s, e, dt, dx, dy, d, slow) {
  const K = ENEMIES[e.type].plague, P = s.plague, h = s.hero;
  if (e.calmT > 0) e.calmT -= dt;
  if (e.state === 'stir') {
    const gx = P.x - e.x, gy = P.y - e.y, gd = Math.hypot(gx, gy), hx = h.x - P.x, hy = h.y - P.y, hd = Math.hypot(hx, hy) || 1;
    const go = P.t > K.lock && hd > K.halt && ((K.stir - P.t) / K.step) % 1 < 0.7 ? K.march / 0.7 : 0, cr = gd > K.wide * (0.15 + 0.85 * (e.phase % 1)) ? K.creep / gd : 0;   // (some in the middle, some at the rim)
    e.cdx = P.ux; e.cdy = P.uy;
    return [(hx / hd * go + gx * cr) * slow, (hy / hd * go + gy * cr) * slow];
  }
  if (e.state === 'swarm') {
    const tx = P.x + P.ux * e.slA - P.uy * e.slS - e.x, ty = P.y + P.uy * e.slA + P.ux * e.slS - e.y;
    e.cdx = P.ux; e.cdy = P.uy;
    return [(P.ux * K.fly + Math.max(-60, Math.min(60, tx * 5))) * slow, (P.uy * K.fly + Math.max(-60, Math.min(60, ty * 5))) * slow];
  }
  if (e.hopT > 0) { e.hopT -= dt; return [e.hopX * slow, e.hopY * slow]; }
  if ((e.sitT = (e.sitT || 0) - dt) > 0) return [0, 0];
  let tx = 0, ty = 0, a = 0, L = K.leap;
  if (d < K.shy) { tx = -dx; ty = -dy; }   // he is almost on top of it
  else if (e.calmT > 0 && d < K.keep) { a = s.rng() * Math.PI * 2; tx = Math.cos(a) - dx / d * 0.6; ty = Math.sin(a) - dy / d * 0.6; }   // spent: anywhere, off from him rather
  else {   // to its place `keep` off him, on the side its kind are on, and towards them
    let cx = 0, cy = 0, n = 0;
    for (const o of s.enemies) if (o.type === e.type && !o.dead && !o.state && !(o.calmT > 0) && Math.hypot(o.x - e.x, o.y - e.y) < K.herd) { cx += o.x; cy += o.y; n++; }
    if (n) { cx /= n; cy /= n; } else { cx = e.x; cy = e.y; }
    let ux = cx - h.x, uy = cy - h.y;
    if (s.view.h > s.view.w) ux *= 0.5; else uy *= 0.5;   // rather where the screen is longer
    const ul = Math.hypot(ux, uy) || 1, hw = s.view.w / 2 - K.edge, hh = s.view.h / 2 - K.edge;
    const gx = h.x + Math.max(-hw, Math.min(hw, ux / ul * K.keep)), gy = h.y + Math.max(-hh, Math.min(hh, uy / ul * K.keep));
    tx = (gx + cx) / 2 - e.x; ty = (gy + cy) / 2 - e.y;
    L = Math.min(K.leap, Math.hypot(tx, ty) + 6);
  }
  const an = Math.atan2(ty, tx) + (s.rng() - 0.5) * 0.9, v = L * (0.8 + s.rng() * 0.3) / K.hop;
  e.hopX = Math.cos(an) * v; e.hopY = Math.sin(an) * v; e.hopT = K.hop;
  e.sitT = d > K.keep + K.far ? 0.04 : K.rest[0] + s.rng() * (K.rest[1] - K.rest[0]);
  e.cdx = e.hopX < 0 ? -1 : 1; e.cdy = 0;
  return [e.hopX * slow, e.hopY * slow];
}
// ---------- Гуси (ENEMIES.goose.gaggle) ----------
// `s.gaggles`: each { id, st, t, nerve, itch, ux, uy, no, hits, n }: `st` 'file' (in single file at the hero), 'chase', 'puff'
// (getting their breath back), 'flee' (along (ux, uy), flight number `no`, `hits` knocked aside in it) or 'rest'; `nerve`: s the hero has
// been walking at them, `itch`: away from them. A goose carries its gaggle's id in `gan`; the first of them alive leads. Those
// with their wits about them have `state` = `st` (null in file); `gpx`, `gpy`: whom each follows, or where it runs
function gaggleSpawn(s, type) {
  const K = ENEMIES[type].gaggle, h = s.hero, L = spawnEnemy(s, type), id = ++s.gaggleN;
  let ux = L.x - h.x, uy = L.y - h.y;
  const l = Math.hypot(ux, uy) || 1;
  ux /= l; uy /= l;
  L.hp *= K.lead; L.maxHp = L.hp; L.r += 1; L.xp *= 2; L.spr = 'gander'; L.gan = id;
  for (let i = 1; i < K.n; i++) spawnEnemy(s, type, L.x + ux * K.step * i, L.y + uy * K.step * i).gan = id;
  s.gaggles.push({ id, st: 'file', t: 0, nerve: 0, itch: 0, ux: 0, uy: 1, no: 0, hits: 0, n: K.n });
  s.gooseLots++;
}
function gaggleSystem(s, dt, farX, farY) {
  const K = ENEMIES.goose.gaggle, h = s.hero, walk = h.moving && h.hp > 0 && !s.over && !h.fly;
  for (const G of s.gaggles) {
    const all = s.enemies.filter(o => o.gan === G.id && !o.dead), own = all.filter(plagueFit);
    G.n = all.length;
    for (const o of all) if (!own.includes(o)) o.state = null;
    if (!own.length) continue;
    const L = own[0];
    if (G.st !== 'flee' && (Math.abs(h.x - L.x) > farX || Math.abs(h.y - L.y) > farY)) {   // left far behind: round to the front, the whole file
      const x = h.x + (h.x - L.x) * 0.9, y = h.y + (h.y - L.y) * 0.9, lx = L.x, ly = L.y;
      for (const o of own) { o.x = x - (o.x - lx); o.y = y - (o.y - ly); }
    }
    let press = false;   // is he walking straight at one of them?
    if (walk) for (const o of own) {
      const x = o.x - h.x, y = o.y - h.y, d = Math.hypot(x, y) || 1;
      if (d < K.near && (x * h.dirX + y * h.dirY) / d >= K.at) { press = true; break; }
    }
    G.nerve = press ? G.nerve + dt : Math.max(0, G.nerve - dt * 2);
    if (G.st === 'flee') {
      gooseBowl(s, G, own, K);
      if ((G.t -= dt) <= 0) { G.st = 'rest'; G.t = K.rest; s.events.push('gooserest'); }
    } else if (G.st === 'rest') {
      if ((G.t -= dt) <= 0) { G.st = 'file'; G.nerve = 0; G.itch = 0; }
    } else if (press && (G.nerve >= K.dare || h.dashT > 0)) gooseScare(s, G, own, K);
    else if (G.st === 'file') {
      const x = h.x - L.x, y = h.y - L.y, d = Math.hypot(x, y) || 1;
      G.itch = walk && d < K.see && (x * h.dirX + y * h.dirY) / d >= K.away ? G.itch + dt : Math.max(0, G.itch - dt);
      if (G.itch >= K.itch) { G.st = 'chase'; G.t = K.long; G.itch = 0; s.gooseChases++; s.events.push('goosehiss'); }
    } else if ((G.t -= dt) <= 0) {
      if (G.st === 'chase') { G.st = 'puff'; G.t = K.puff; } else { G.st = 'file'; G.itch = 0; }
    }
    own.forEach((o, i) => {
      o.state = G.st === 'file' ? null : G.st;
      const m = i - (own.length - 1) / 2;
      if (G.st === 'flee') {
        const c = Math.cos(m * K.fan), q = Math.sin(m * K.fan);
        o.gpx = G.ux * c - G.uy * q; o.gpy = G.uy * c + G.ux * q;
      } else if (G.st === 'chase') {   // shoulder to shoulder, closing in as they get to him
        const x = h.x - L.x, y = h.y - L.y, d = Math.hypot(x, y) || 1, w = m * K.wide * Math.min(1, d / 40);
        o.gpx = h.x - y / d * w; o.gpy = h.y + x / d * w;
      } else if (i) { o.gpx = own[i - 1].x; o.gpy = own[i - 1].y; }
      o.ganI = i;
    });
  }
  if (s.gaggles.some(G => !G.n)) s.gaggles = s.gaggles.filter(G => G.n);
}
// they lose their nerve: off the way he was going, and rather away from him
function gooseScare(s, G, own, K) {
  const h = s.hero;
  let x = 0, y = 0;
  for (const o of own) { x += o.x; y += o.y; }
  x = x / own.length - h.x; y = y / own.length - h.y;
  const d = Math.hypot(x, y) || 1, ux = h.dirX * 0.75 + x / d * 0.25, uy = h.dirY * 0.75 + y / d * 0.25, l = Math.hypot(ux, uy) || 1;
  G.ux = ux / l; G.uy = uy / l; G.st = 'flee'; G.t = K.run; G.no = ++s.gooseScares; G.hits = 0; G.nerve = 0;
  for (const o of own) addFx(s, { type: 'gfeather', x: o.x, y: o.y, t: 0, life: 1.4, seed: o.id, n: 6 });
  s.events.push('goosescare');
}
// whoever stands in their way is knocked aside, once a flight
function gooseBowl(s, G, own, K) {
  const src = s.dmgSrc;
  s.dmgSrc = null;
  for (const o of own) forEnemiesNear(s, o.x, o.y, o.r + K.hit, q => {
    if (q.dead || q.gan || q.boss || q.prop || q.sleep || q.illusion || q.blink || q.riseT > 0 || q.gooseNo === G.no) return;
    const sg = (q.x - o.x) * -G.uy + (q.y - o.y) * G.ux < 0 ? -1 : 1, kx = G.ux * 0.45 - G.uy * sg * 0.9, ky = G.uy * 0.45 + G.ux * sg * 0.9;
    q.gooseNo = G.no; s.gooseHits++; G.hits++; s.gooseBest = Math.max(s.gooseBest, G.hits);
    damageEnemy(s, q, q.maxHp * (q.elite ? K.elite : K.cut), kx, ky, q.elite ? 0 : K.kb);
    if (q.dead) s.gooseKills++; else if (!q.elite) q.dazeT = Math.max(q.dazeT || 0, K.daze);
    addFx(s, { type: 'gfeather', x: (q.x + o.x) / 2, y: (q.y + o.y) / 2, t: 0, life: 0.9, seed: q.id, n: 2 });
    s.events.push('goosehit');
  });
  s.dmgSrc = src;
}
function gooseAct(s, e, dx, dy, d, spd, slow) {
  const K = ENEMIES[e.type].gaggle;
  if (e.state === 'rest') return [0, 0];
  if (e.state === 'flee') { e.cdx = e.gpx; e.cdy = e.gpy; return [e.gpx * K.flee * slow, e.gpy * K.flee * slow]; }
  if (e.state === 'chase') {
    const x = e.gpx - e.x, y = e.gpy - e.y, l = Math.hypot(x, y) || 1;
    e.cdx = x / l; e.cdy = y / l;
    return [e.cdx * K.rush * slow, e.cdy * K.rush * slow];
  }
  const v = e.state === 'puff' ? spd * K.slow : spd;
  if (!e.ganI) {   // the first in the file, waddling from side to side
    const a = Math.sin(s.t * 1.3 + e.phase) * K.sway, c = Math.cos(a), q = Math.sin(a);
    e.cdx = (dx * c - dy * q) / d; e.cdy = (dy * c + dx * q) / d;
    return [e.cdx * v, e.cdy * v];
  }
  const x = e.gpx - e.x, y = e.gpy - e.y, l = Math.hypot(x, y) || 1, w = Math.max(0, Math.min(v * K.haul, (l - K.step) * 8));
  e.cdx = x / l; e.cdy = y / l;
  return [e.cdx * w, e.cdy * w];
}
// Слепыш (ENEMIES.mole.hear): blind, it hunts by ear. `e.state`: null (has not heard him: walks in like any foe), 'run'
// (heard him: runs for him, or for where it last heard him, `e.earX/earY`), 'listen' (lost him: stands and listens),
// 'sniff' (creeps from spot to spot round where it last heard him, `e.sniffX/sniffY`). The hero is heard while he
// moves (not underground in a shaft), from as far as the stick is pushed (`s.pace`: a creeping hero is heard from
// nearer); he is lost once he has stood still `still` s, or when it gets to where it last heard him and he is not there
function moleAct(s, e, dt, dx, dy, d, spd, slow) {
  const H = ENEMIES[e.type].hear, h = s.hero;
  const heard = h.hp > 0 && !s.over && h.moving && !(s.shaft && s.shaft.ride) && d < H.r * (h.dashT > 0 ? H.loud : Math.max(H.hush, s.pace));
  if (heard) {
    e.earX = h.x; e.earY = h.y;
    if (e.state !== 'run') {
      e.state = 'run'; s.moleRuns++;
      if (Math.abs(dx) < s.view.w / 2 + 10 && Math.abs(dy) < s.view.h / 2 + 10) s.events.push('molerun');
    }
    if (s.t >= s.moleRingT) { s.moleRingT = s.t + H.ring; addFx(s, { type: 'molestep', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.55 }); }   // his steps ring out
  }
  if (e.state === 'run') {
    const gx = (heard ? h.x : e.earX) - e.x, gy = (heard ? h.y : e.earY) - e.y, gd = Math.hypot(gx, gy) || 1;
    if (!heard && (s.stillT >= H.still || gd < e.r)) {   // he stood still, or he is not where it heard him: lost
      e.state = 'listen'; e.stateT = H.listen; s.moleLost++;
      return [0, 0];
    }
    e.cdx = gx / gd; e.cdy = gy / gd;
    return [gx / gd * H.run * slow, gy / gd * H.run * slow];
  }
  if (e.state === 'listen') {
    if ((e.stateT -= dt) <= 0) moleSniff(s, e, H);
    return [0, 0];
  }
  if (e.state === 'sniff') {
    if (d > H.r * 1.6) { e.state = null; return [dx / d * spd, dy / d * spd]; }   // he got far off: it sets out again
    const gx = e.sniffX - e.x, gy = e.sniffY - e.y, gd = Math.hypot(gx, gy);
    if ((e.stateT -= dt) <= 0 || gd < 2) { moleSniff(s, e, H); return [0, 0]; }
    e.cdx = gx / gd; e.cdy = gy / gd;
    return [gx / gd * spd * H.creep, gy / gd * spd * H.creep];
  }
  return [dx / d * spd, dy / d * spd];
}
function moleSniff(s, e, H) {
  const a = s.rng() * Math.PI * 2, r = s.rng() * H.wander;
  e.state = 'sniff'; e.stateT = H.sniff; e.sniffX = e.earX + Math.cos(a) * r; e.sniffY = e.earY + Math.sin(a) * r;
}
// Пугало (ENEMIES.scarecrow.gaze): is it in the hero's sight? He looks the way he last walked; a little behind his shoulder
// counts too, so walking sideways keeps it in sight
function crowSeen(s, e) {
  const G = ENEMIES[e.type].gaze, h = s.hero, x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y) || 1;
  return h.hp > 0 && d < G.far && (x * h.dirX + y * h.dirY) / d > G.cos;
}
// `e.state`: 'still' (seen: stands stock-still) or 'hop' (unseen: hops after him). `e.hopP` runs 0..1 through one hop and
// the rest after it: in the air for the first hop / (hop + rest) of it, moving so as to make `run` on average
function crowAct(s, e, dt, dx, dy, d, slow) {
  const G = ENEMIES[e.type].gaze, h = s.hero;
  const onScreen = Math.abs(dx) < s.view.w / 2 + 10 && Math.abs(dy) < s.view.h / 2 + 10;
  if (crowSeen(s, e) || s.over) {
    if (e.state === 'hop') {
      s.crowFreezes++;
      if (onScreen) s.events.push('crowfreeze');   // (the sound keeps its own gap)
    }
    e.state = 'still'; e.hopP = 0;
    return [0, 0];
  }
  if (e.state !== 'hop') { e.state = 'hop'; e.hopP = 0; }
  const T = G.hop + G.rest, air = G.hop / T, was = e.hopP;
  e.hopP = (e.hopP + dt / T) % 1;
  if (e.hopP < was) e.hopP = 0;   // a new hop starts from the ground
  if (was === 0) {
    s.crowHops++;
    if (onScreen && s.t >= s.crowSndT) { s.crowSndT = s.t + 0.2; s.events.push('crowhop'); }
  }
  if (e.hopP >= air) return [0, 0];
  e.cdx = dx / d; e.cdy = dy / d;
  const v = G.run / air * slow;
  return [dx / d * v, dy / d * v];
}
// Цапля (ENEMIES.heron.jab): `e.state` null (walks in like any foe till she finds a pool), 'fly' (to the pool at
// `e.px/py`, `e.flyD` of `e.flyD0` still to go), then in the pool: 'stand', 'aim' (neck drawn back, the line locked in
// `e.cdx/cdy`), 'jab' (the beak out), 'gulp' (swallowing what she speared) or 'rest'. In the pool she stays put
function heronHeld(e) { return !!ENEMIES[e.type].jab && !!e.state && e.state !== 'fly'; }
// the pool nearest the spot `ahead` before the hero on his way, not nearer him than `near`, not one another heron holds
function heronPool(s, e, J) {
  if (!MAPS[s.mapId].bog) return null;
  const h = s.hero, B = CONFIG.bog, ax = h.x + h.dirX * J.ahead, ay = h.y + h.dirY * J.ahead;
  const cx = Math.floor(ax / B.cell), cy = Math.floor(ay / B.cell);
  let best = null, bd = 1e9;
  for (let i = -J.scan; i <= J.scan; i++) for (let j = -J.scan; j <= J.scan; j++) {
    const p = bogPool(s, cx + i, cy + j);
    if (!p || Math.hypot(p.x - h.x, p.y - h.y) < J.near) continue;
    const pd = Math.hypot(p.x - ax, p.y - ay);
    if (pd >= bd) continue;
    let held = false;
    for (const o of s.enemies) if (o !== e && !o.dead && o.state && o.px === p.x && o.py === p.y && ENEMIES[o.type].jab) { held = true; break; }
    if (!held) { best = p; bd = pd; }
  }
  return best;
}
function heronUp(s, e, p, onScreen) {
  e.state = 'fly'; e.px = p.x; e.py = p.y; e.flyD0 = e.flyD = Math.hypot(p.x - e.x, p.y - e.y);
  s.heronFlights++;
  if (onScreen) s.events.push('heronup');
}
function heronAct(s, e, dt, dx, dy, d, spd) {
  const J = ENEMIES[e.type].jab, h = s.hero;
  const onScreen = Math.abs(dx) < s.view.w / 2 + 10 && Math.abs(dy) < s.view.h / 2 + 10;
  if (e.state === 'fly') {
    const gx = e.px - e.x, gy = e.py - e.y, gd = Math.hypot(gx, gy);
    e.flyD = gd;
    if (gd <= J.fly * dt) {   // down into the pool
      e.x = e.px; e.y = e.py; e.flyD = 0; e.kbx = e.kby = 0; e.state = 'stand'; e.actCd = J.land;
      addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.7, r: 4, t: 0, life: 0.35 });
      return [0, 0];
    }
    e.cdx = gx / gd; e.cdy = gy / gd;
    return [gx / gd * J.fly, gy / gd * J.fly];
  }
  if (e.state && Math.hypot(e.x - e.px, e.y - e.py) > 4) { e.state = null; e.actCd = 0.3; }   // thrown, blown or dragged out of her pool
  if (!e.state) {
    if (e.actCd <= 0) {
      const p = heronPool(s, e, J);
      if (p) { heronUp(s, e, p, onScreen); return [0, 0]; }
      e.actCd = 0.5;
    }
    return [dx / d * spd, dy / d * spd];
  }
  e.x = e.px; e.y = e.py; e.kbx = e.kby = 0;
  if (e.state === 'aim') {
    if ((e.stateT -= dt) <= 0) heronJab(s, e, J, onScreen);
    return [0, 0];
  }
  if (e.state === 'jab') {
    if ((e.stateT -= dt) <= 0) { e.state = 'rest'; e.stateT = J.rest; }
    return [0, 0];
  }
  if (e.state === 'gulp' || e.state === 'rest') {
    if ((e.stateT -= dt) <= 0) e.state = 'stand';
    return [0, 0];
  }
  if (h.hp > 0 && !s.over && d > J.leave) {   // he went another way: on to a pool ahead of him
    const p = heronPool(s, e, J);
    if (p && (p.x !== e.px || p.y !== e.py)) { heronUp(s, e, p, onScreen); return [0, 0]; }
  }
  if (e.actCd > 0 || s.over) return [0, 0];
  if (h.hp > 0 && d < J.reach + h.r) {   // the hero within reach: the neck goes back
    const hs = h.moving ? CONFIG.hero.speed * (s.stats.speed || 1) * J.lead * J.tell : 0;   // where he will be by the strike if he keeps on
    const ax = dx + h.dirX * hs, ay = dy + h.dirY * hs, al = Math.hypot(ax, ay) || 1;
    e.state = 'aim'; e.stateT = J.tell; e.cdx = ax / al; e.cdy = ay / al; e.jabId = 0;
    if (onScreen) s.events.push('heronaim');
    return [0, 0];
  }
  let prey = null, pd = 1e9;   // or a frog in reach
  forEnemiesNear(s, e.x, e.y, J.reach + 8, o => {
    if (o === e || o.dead || o.boss || o.elite || !heronSpearable(o) || ENEMIES[o.type].hp > J.eat) return;
    const q = Math.hypot(o.x - e.x, o.y - e.y);
    if (q < J.reach + o.r && q < pd && q > 0.01) { pd = q; prey = o; }
  });
  if (prey) {
    e.state = 'aim'; e.stateT = J.tell; e.cdx = (prey.x - e.x) / pd; e.cdy = (prey.y - e.y) / pd; e.jabId = prey.id;
    if (onScreen) s.events.push('heronaim');
  }
  return [0, 0];
}
function heronSpearable(o) {
  if (o.prop) return false;
  const od = ENEMIES[o.type];
  return !(o.sleep || o.riseT > 0 || o.under || o.illusion || o.hurl || o.lasso || o.bub || o.net || o.pile || od.float || od.ghost || od.wobble || od.dive || od.jab || o.state === 'hide' || o.state === 'sky');
}
// ---------- Шальной ковёр (ENEMIES.carpet.rides) ----------
// The carpet: `state` null (hovers round the hero, `rideCd` s to its next go), 'seek' (slides to the foe `pick`), 'load', 'fly',
// 'land' (the place `landX`, `landY` is set) or 'off' (they hop down). A foe it has taken: `ride` (the carpet's id), `rideP`
// 'up' (hopping on), 'on', 'off' (hopping down) or 'fall' (it was shot down under them), `rideT` s left of that, its seat
// `rideI` of `rideN`, and `rideX`, `rideY` where it will stand. All that while it is `under`: out of reach and of the crowd
const rideFit = (o, K) => !!K.kin[o.type] && !o.dead && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.elite && !o.sleep && !o.illusion && !o.under && !o.blink && !o.state && !o.ride && !o.hurl && !o.lasso && !o.bub && !o.net && !o.pile && !o.thrall && !o.lost
  && !(o.fearT > 0) && !(o.riseT > 0) && !(o.dazeT > 0) && !(o.trapT > 0);
const rideSeat = o => (o.rideI - (o.rideN - 1) / 2) * (o.rideN === 2 ? 11 : 8.5);
// the knot of walkers it goes for: the most seats filled, those behind the hero's back first, then the nearest to it
function ridePick(s, e, K) {
  const h = s.hero;
  let best = null, bs = -Infinity;
  for (const o of s.enemies) {
    if (!rideFit(o, K)) continue;
    const ox = o.x - h.x, oy = o.y - h.y, od = Math.hypot(ox, oy);
    if (od < K.see[0] || od > K.see[1]) continue;
    let n = 0;
    forEnemiesNear(s, o.x, o.y, K.gather - 4, q => { if (rideFit(q, K)) n += K.kin[q.type]; });
    if (n < K.least) continue;
    const v = Math.min(n, K.seats) * 60 - Math.hypot(o.x - e.x, o.y - e.y) * 0.4 - (h.moving ? (ox * h.dirX + oy * h.dirY) / od * 30 : 0);
    if (v > bs) { bs = v; best = o; }
  }
  return best;
}
// those at hand hop on, the heaviest first, then the nearest, while there are seats
function rideBoard(s, e, K) {
  const by = [];
  for (const o of s.enemies) if (rideFit(o, K) && Math.hypot(o.x - e.x, o.y - e.y) <= K.gather) by.push(o);
  by.sort((a, b) => K.kin[b.type] - K.kin[a.type] || Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));
  let left = K.seats;
  const own = by.filter(o => { if (K.kin[o.type] > left) return false; left -= K.kin[o.type]; return true; });
  if (!own.length) return false;
  own.sort((a, b) => a.x - b.x);   // each to the seat on its own side
  own.forEach((o, i) => { o.ride = e.id; o.rideI = i; o.rideN = own.length; o.rideP = 'up'; o.rideT = K.load; o.rideX = o.x; o.rideY = o.y; o.under = true; o.kbx = o.kby = 0; });
  e.state = 'load'; e.stateT = K.load; s.rugLoads++; s.events.push('rugload');
  return true;
}
function rideFree(o) { o.ride = 0; o.rideP = null; o.under = false; }
function rideSystem(s, dt) {
  const K = ENEMIES.carpet.rides, ice = s.freezeT > 0;
  for (const o of s.enemies) {
    if (!o.ride || o.dead) continue;
    if (o.rideP === 'up' || o.rideP === 'on') {
      const c = s.enemies.find(q => q.id === o.ride && !q.dead);
      if (!c || !c.state || c.hurl || c.lasso || c.bub || c.net || c.pile) { rideFree(o); s.rugShed++; continue; }   // it let them go
      if (ice) continue;
      const tx = c.x + rideSeat(o), ty = c.y + 0.5;
      if (o.rideP === 'on') { o.x = tx; o.y = ty; continue; }
      const k = Math.min(1, dt / Math.max(o.rideT, dt));
      o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
      if ((o.rideT -= dt) <= 0) o.rideP = 'on';
      continue;
    }
    if (ice) continue;
    const k = Math.min(1, dt / Math.max(o.rideT, dt));
    o.x += (o.rideX - o.x) * k; o.y += (o.rideY - o.y) * k;
    if ((o.rideT -= dt) > 0) continue;
    const fell = o.rideP === 'fall';
    rideFree(o);
    if (!fell) continue;
    const src = s.dmgSrc;
    s.dmgSrc = null; s.rugFell++;
    addFx(s, { type: 'puff', x: o.x, y: o.y + o.r * 0.6, r: o.r * 1.6, t: 0, life: 0.45 });
    damageEnemy(s, o, o.maxHp * K.fall, 0, 0, 0);
    if (o.dead) s.rugFellKills++; else o.dazeT = Math.max(o.dazeT || 0, K.daze);
    s.dmgSrc = src;
    s.events.push('rugthud');
  }
}
function carpetAct(s, e, dt, dx, dy, d, spd, slow) {
  const h = s.hero, K = ENEMIES[e.type].rides;
  if (e.rideCd === undefined) e.rideCd = K.first;
  if (e.state === 'seek') {
    const P = s.enemies.find(o => o.id === e.pick);
    if (!P || !rideFit(P, K) || (e.stateT -= dt) <= 0) { e.state = null; e.rideCd = K.retry; return [0, 0]; }
    const px = P.x - e.x, py = P.y - e.y, pd = Math.hypot(px, py) || 1;
    if (pd < K.near) { if (!rideBoard(s, e, K)) { e.state = null; e.rideCd = K.retry; } return [0, 0]; }
    e.cdx = px / pd; e.cdy = py / pd;
    return [e.cdx * K.slip * slow, e.cdy * K.slip * slow];
  }
  if (e.state === 'load') {
    if (slow > 0 && (e.stateT -= dt) <= 0) { e.state = 'fly'; e.stateT = K.long; e.cdx = dx / d; e.cdy = dy / d; s.rugFlights++; s.events.push('rugup'); }
    return [0, 0];
  }
  if (e.state === 'fly') {
    if (slow > 0) e.stateT -= dt;
    const a = h.moving ? K.ahead : K.beside, tx = h.x + (h.moving ? h.dirX : e.cdx) * a - e.x, ty = h.y + (h.moving ? h.dirY : e.cdy) * a - e.y, L = Math.hypot(tx, ty) || 1, near = K.fly * K.lock;
    if (L <= near || e.stateT <= 0) {   // from here on the place stays where it is
      const q = Math.min(1, near / L);
      e.landX = e.x + tx * q; e.landY = e.y + ty * q; e.state = 'land'; e.stateT = K.lock;
      s.events.push('ruglock');
      return [0, 0];
    }
    return [tx / L * K.fly * slow, ty / L * K.fly * slow];
  }
  if (e.state === 'land') {
    if (!(slow > 0)) return [0, 0];   // dazed: it hangs where it is
    const k = 1 / Math.max(e.stateT, dt);
    if ((e.stateT -= dt) <= 0) rideDrop(s, e, K);
    return [(e.landX - e.x) * k, (e.landY - e.y) * k];
  }
  if (e.state === 'off') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.rideCd = K.every * (0.85 + s.rng() * 0.3); }
    return [0, 0];
  }
  if (slow > 0 && (e.rideCd -= dt) <= 0) {
    const P = h.hp > 0 && !s.over ? ridePick(s, e, K) : null;
    if (P) { e.state = 'seek'; e.pick = P.id; e.stateT = K.give; return [0, 0]; }
    e.rideCd = K.retry;
  }
  // idle: round the hero at `keep`, never at him
  const q = d < K.keep * 0.85 ? -1 : d > K.keep * 1.2 ? 1 : 0, sd = (e.id % 2 ? 0.6 : -0.6) * (q ? 0.5 : 1);
  e.cdx = dx / d * q - dy / d * sd; e.cdy = dy / d * q + dx / d * sd;
  return [e.cdx * spd, e.cdy * spd];
}
// down: they hop off, spread out before it
function rideDrop(s, e, K) {
  let n = 0;
  for (const o of s.enemies) {
    if (o.dead || o.ride !== e.id || (o.rideP !== 'up' && o.rideP !== 'on')) continue;
    o.rideP = 'off'; o.rideT = K.hop; o.rideX = e.x + rideSeat(o) * 1.5; o.rideY = e.y + (o.rideI % 2 ? 9 : 5); n++;
  }
  e.state = 'off'; e.stateT = K.hop; s.rugDrops++; s.rugBrought += n;
  addFx(s, { type: 'rugland', x: e.x, y: e.y, t: 0, life: 0.45 });
  s.events.push('rugland');
}
// felled: in the air with riders on, they fall, and it comes down tame (true: it is not gone, so it leaves no body)
function rideDown(s, e) {
  const K = ENEMIES[e.type].rides, own = s.enemies.filter(o => !o.dead && o.ride === e.id && (o.rideP === 'up' || o.rideP === 'on'));
  if (!own.length) return false;
  if (e.state !== 'fly' && e.state !== 'land') { for (const o of own) { rideFree(o); s.rugShed++; } return false; }
  for (const o of own) { o.rideP = 'fall'; o.rideT = K.drop; o.rideX = e.x + rideSeat(o) * 2.6; o.rideY = e.y + (o.rideN === 1 ? 20 : o.rideI % 2 ? 19 : 5); }
  s.rugShot++;
  s.rugs.push({ n: ++s.rugN, x: e.x, y: e.y + CONFIG.bog.foot, t: 0, flip: e.cdx < 0 });
  s.events.push('rugfall');
  return true;
}
// the tame ones on the ground, and the hero's flight on one: `h.fly` is { rug, v, t0, air }, like the flight off a geyser, but he steers
function rugSystem(s, dt) {
  const R = ENEMIES.carpet.rides.rug, h = s.hero, foot = CONFIG.bog.foot;
  if (h.fly && h.fly.rug) {
    if (!(h.dashT > 0)) rugLand(s, R);
    else if (h.moving) {
      const a = Math.atan2(h.dashY, h.dashX);
      let w = Math.atan2(h.dirY, h.dirX) - a;
      if (w > Math.PI) w -= Math.PI * 2; else if (w < -Math.PI) w += Math.PI * 2;
      const b = a + Math.max(-R.steer * dt, Math.min(R.steer * dt, w));
      h.dashX = Math.cos(b); h.dashY = Math.sin(b);
    }
  }
  for (const r of s.rugs) {
    r.t += dt;
    if (r.t < ENEMIES.carpet.rides.drop || h.fly || h.dashT > 0 || h.hp <= 0 || s.over || (s.sail && s.sail.ride && !s.sail.end) || Math.hypot(h.x - r.x, (h.y + foot - r.y) / 0.7) >= R.take) continue;
    let dx = h.moving ? h.dirX : h.facing || 1, dy = h.moving ? h.dirY : 0;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    h.dashX = dx; h.dashY = dy; h.dashT = R.air; h.fly = { rug: true, v: R.v, t0: s.t, air: R.air };
    h.iframes = Math.max(h.iframes, R.air + 0.1); h.snareT = 0; h.pullT = 0;
    if (Math.abs(dx) > 0.1) h.facing = dx > 0 ? 1 : -1;
    r.t = 1e9; s.rugRides++;
    s.events.push('rugride');
  }
  if (s.rugs.some(r => r.t >= R.life)) {
    for (const r of s.rugs) if (r.t >= R.life && r.t < 1e9) addFx(s, { type: 'rugfade', x: r.x, y: r.y, flip: r.flip, t: 0, life: 0.7 });
    s.rugs = s.rugs.filter(r => r.t < R.life);
  }
}
function rugLand(s, R) {
  const h = s.hero, foot = CONFIG.bog.foot, src = s.dmgSrc;
  h.fly = null;
  s.dmgSrc = null;
  forEnemiesNear(s, h.x, h.y + foot, R.land + 10, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.blink || e.riseT > 0) return;
    const ex = e.x - h.x, ey = e.y - h.y, q = Math.hypot(ex, ey);
    if (q >= R.land + e.r * 0.5) return;
    damageEnemy(s, e, R.dmg, q > 0.5 ? ex / q : 1, q > 0.5 ? ey / q : 0, e.boss ? 0 : R.kb);
    s.rugLandHits++;
  });
  s.dmgSrc = src;
  addFx(s, { type: 'rugfade', x: h.x, y: h.y + foot, flip: h.dashX < 0, t: 0, life: 0.7 });
  addFx(s, { type: 'rugland', x: h.x, y: h.y, t: 0, life: 0.45 });
  s.events.push('rugend');
}

// ---------- Жница (ENEMIES.harvester.toss) ----------
// `e.state` null (walks in), 'wind' (stands with her sickle up; the loop's tip e.aimX/aimY follows the hero till `lock`),
// 'toss' (the sickle flies its loop while she walks on slowly; once it is back she walks in and waits `every` s)
// A point on the loop at u (0..1): out by one side, through the tip (ax, ay) at u = 0.5, back by the other into her hand (ex, ey)
function serpAt(ox, oy, ax, ay, side, wide, ex, ey, u) {
  const lx = ax - ox, ly = ay - oy, L = Math.hypot(lx, ly) || 1, a = Math.sin(Math.PI * u), b = Math.sin(2 * Math.PI * u) * side * wide / L, q = u * u;
  return [ox + lx * a - ly * b + (ex - ox) * q, oy + ly * a + lx * b + (ey - oy) * q];
}
// the loop's tip: where he will be (`ahead` along his way), `min`..`reach` from her hand
function harvAim(s, e, T) {
  const h = s.hero, tx = h.x + (h.moving ? h.dirX * T.ahead : 0) - e.x, ty = h.y + (h.moving ? h.dirY * T.ahead : 0) - (e.y - 4);
  const td = Math.hypot(tx, ty) || 1, L = Math.max(T.min, Math.min(T.reach, td));
  e.aimX = e.x + tx / td * L; e.aimY = e.y - 4 + ty / td * L; e.cdx = tx / td; e.cdy = ty / td;
}
function harvAct(s, e, dt, dx, dy, d, spd) {
  const T = ENEMIES[e.type].toss;
  if (e.state === 'wind') {
    if (e.stateT > T.lock) harvAim(s, e, T);   // the loop follows him till the last moment
    if ((e.stateT -= dt) <= 0) harvThrow(s, e, T);
    return [0, 0];
  }
  if (e.state === 'toss') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.actCd = T.every; }   // (it never came back: she gives it up)
    return [dx / d * spd * T.slow, dy / d * spd * T.slow];
  }
  if (e.actCd <= 0 && d <= T.near && Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6 && !s.over) {
    e.state = 'wind'; e.stateT = T.windup; e.side = e.side === 1 ? -1 : 1;   // the loop turns the other way each throw
    harvAim(s, e, T); s.harvUps++;
    s.events.push('harvup');
    return [0, 0];
  }
  return [dx / d * spd, dy / d * spd];
}
function harvThrow(s, e, T) {
  e.state = 'toss'; e.stateT = T.fly + 1; s.harvThrows++;
  s.hazards.push({ kind: 'serp', x: e.x, y: e.y - 4, vx: 0, vy: 0, r: T.r, dmg: e.shotDmg, t: 0, life: T.fly, by: e.type, from: e.id,
    ox: e.x, oy: e.y - 4, ax: e.aimX, ay: e.aimY, side: e.side, ex: e.x, ey: e.y - 4, hit: [], struck: false });
  s.events.push('harvthrow');
}
// the sickle on its loop: it cuts the hero once a throw, and every other foe it passes once; back in her hand it is gone
function serpStep(s, z) {
  const o = s.enemies.find(f => f.id === z.from && !f.dead);
  if (!o || Math.hypot(o.x - z.ex, o.y - 4 - z.ey) > 40) { serpFall(s, z); return; }   // she is gone, or carried off
  z.ex = o.x; z.ey = o.y - 4;
  const T = ENEMIES[z.by].toss, h = s.hero, u = Math.min(1, z.t / z.life), px = z.x, py = z.y;
  [z.x, z.y] = serpAt(z.ox, z.oy, z.ax, z.ay, z.side, T.wide, z.ex, z.ey, u);
  const nx = z.x - px, ny = z.y - py, nl = Math.hypot(nx, ny) || 1;
  if (!z.struck && h.iframes <= 0 && !(h.dashT > 0) && !h.fly && h.hp > 0 && !s.over && segDist(h.x, h.y, px, py, z.x, z.y) < z.r + h.r) {
    z.struck = true;
    if (hurtHero(s, z.dmg, z.by, px, py) !== false) { s.harvHits++; s.events.push('harvhit'); }
    addFx(s, { type: 'harvcut', x: h.x, y: h.y, a: Math.atan2(ny, nx), t: 0, life: 0.3 });
  }
  const src = s.dmgSrc, k0 = s.kills;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, (px + z.x) / 2, (py + z.y) / 2, nl / 2 + z.r, e => {
    if (e.prop || e.id === z.from || e.boss || e.sleep || z.hit.includes(e.id)) return;
    if (segDist(e.x, e.y, px, py, z.x, z.y) >= z.r + e.r) return;
    z.hit.push(e.id); s.harvCuts++;
    damageEnemy(s, e, T.cut, nx / nl, ny / nl, T.kb);
    addFx(s, { type: 'harvcut', x: e.x, y: e.y, a: Math.atan2(ny, nx), foe: true, t: 0, life: 0.3 });
    s.events.push('harvcut');
  });
  s.dmgSrc = src; s.harvKills += s.kills - k0;
  if (u >= 1) { z.dead = true; if (o.state === 'toss') { o.state = null; o.actCd = T.every; } }   // back in her hand
}
function serpFall(s, z) {
  z.dead = true; s.harvDrops++;
  addFx(s, { type: 'serpfall', x: z.x, y: z.y, t: 0, life: 1.2 });
}
function serpDrop(s, e) { for (const z of s.hazards) if (z.kind === 'serp' && z.from === e.id && !z.dead) serpFall(s, z); }
// the strike: along the locked line, `reach` far; the first on it takes it (a foe before the hero shields him)
function heronJab(s, e, J, onScreen) {
  const h = s.hero, nx = e.cdx, ny = e.cdy, bx = e.x + nx * J.reach, by = e.y + ny * J.reach;
  e.state = 'jab'; e.stateT = J.strike; s.heronJabs++;
  let hit = null, best = 1e9;
  forEnemiesNear(s, (e.x + bx) / 2, (e.y + by) / 2, J.reach / 2 + J.w + 12, o => {
    if (o === e || o.dead || !heronSpearable(o)) return;
    if (segDist(o.x, o.y, e.x, e.y, bx, by) >= J.w + o.r) return;
    const along = (o.x - e.x) * nx + (o.y - e.y) * ny;
    if (along < best) { best = along; hit = o; }
  });
  const heroOn = h.hp > 0 && segDist(h.x, h.y, e.x, e.y, bx, by) < J.w + h.r, ha = (h.x - e.x) * nx + (h.y - e.y) * ny;
  const foeFirst = hit && (!heroOn || best < ha);
  addFx(s, { type: 'heronjab', x: e.x, y: e.y, a: Math.atan2(ny, nx), len: foeFirst ? Math.max(4, best) : J.reach, t: 0, life: 0.25 });
  if (onScreen) s.events.push('heronjab');
  if (foeFirst) {
    const src = s.dmgSrc, k0 = s.kills, small = ENEMIES[hit.type].hp <= J.eat && !hit.elite && !hit.boss;
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    damageEnemy(s, hit, J.foe, nx, ny, J.kb);
    s.dmgSrc = src; s.heronFoes++;
    if (s.kills > k0) {
      s.heronKills++;
      if (small && hit.dead) { e.state = 'gulp'; e.stateT = J.gulp; s.heronGulps++; }
    }
    return;
  }
  if (heroOn && h.iframes <= 0 && hurtHero(s, J.dmg, e.type, e.x, e.y) !== false) s.heronHits++;
}
// Сохатый (ENEMIES.*.elk): while calm it walks a straight way across the wood, passing the hero to one side, and once far
// from him it is gone back into the trees. Struck (elkAnger), it lowers its antlers (`tell`, the lane locked on the hero),
// charges down the lane (`run`, goring all it meets: elkGore), snorts and charges again, `charges` times; then calm again
function elkAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].elk;
  if (d > K.leave * 1.5) { e.dead = true; s.elkLeft++; return [0, 0]; }   // left far behind
  if (e.state === 'tell') {
    e.stateT -= dt;
    if (e.stateT > K.lock) { e.cdx = dx / d; e.cdy = dy / d; }   // the antlers follow the hero until the last moment
    if (e.stateT <= 0) { e.state = 'charge'; e.stateT = K.run; e.goreN = ++s.elkCharges; if (inSight(s, e)) s.events.push('elkcharge'); }
    return [0, 0];
  }
  if (e.state === 'charge') {
    e.stateT -= dt;
    if (Math.floor(e.stateT * 12) !== Math.floor((e.stateT + dt) * 12)) addFx(s, { type: 'puff', x: e.x - e.cdx * 6, y: e.y + e.r * 0.7, r: 4, t: 0, life: 0.4 });   // hooves kick up the earth
    elkGore(s, e, K);
    if (e.stateT <= 0) {
      e.state = 'snort'; e.stateT = K.snort;
      addFx(s, { type: 'puff', x: e.x + e.cdx * 9, y: e.y - 4, r: 3, t: 0, life: 0.5 });   // a snort of steam
    }
    return [e.cdx * K.speed, e.cdy * K.speed];
  }
  if (e.state === 'snort') {
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = null;
      if (--e.fury > 0) elkLower(s, e, dx, dy, d);
      else { e.calm = true; e.cdx = -dx / d; e.cdy = -dy / d; s.elkCalmed++; }   // its anger spent, it turns its back and walks off
    }
    return [0, 0];
  }
  if (e.fury > 0) { elkLower(s, e, dx, dy, d); return [0, 0]; }   // still angry after being scared off or charmed
  if (!e.walk) {   // its way: past a point off to one side of the hero
    e.walk = true;
    const side = s.rng() < 0.5 ? -1 : 1, off = K.pass[0] + s.rng() * (K.pass[1] - K.pass[0]);
    const wx = dx - dy / d * side * off, wy = dy + dx / d * side * off, wl = Math.hypot(wx, wy) || 1;
    e.cdx = wx / wl; e.cdy = wy / wl;
  }
  if (d > K.leave && dx * e.cdx + dy * e.cdy < 0) { e.dead = true; s.elkLeft++; return [0, 0]; }   // walked off: gone back into the trees
  return [e.cdx * spd, e.cdy * spd];
}
function elkLower(s, e, dx, dy, d) {
  e.state = 'tell'; e.stateT = ENEMIES[e.type].elk.tell; e.cdx = dx / d; e.cdy = dy / d;
}
function elkAnger(s, e) {
  const h = s.hero, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.calm = false; e.fury = ENEMIES[e.type].elk.charges; s.elkRages++;
  elkLower(s, e, dx, dy, d);
  if (inSight(s, e)) s.events.push('elkrage');
}
// on the charge: every foe and lantern it runs into, once a charge, gored and thrown aside off the lane; the hero hurt
function elkGore(s, e, K) {
  const h = s.hero, src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, e.x, e.y, e.r + 8, o => {
    if (o === e || o.dead || o.goreN === e.goreN || (!o.prop && ENEMIES[o.type].thief)) return;
    if (Math.hypot(o.x - e.x, o.y - e.y) >= e.r + (o.r || 4) + 1) return;
    o.goreN = e.goreN;
    const side = (o.y - e.y) * e.cdx - (o.x - e.x) * e.cdy >= 0 ? 1 : -1, nx = e.cdx * 0.5 - e.cdy * side, ny = e.cdy * 0.5 + e.cdx * side, nl = Math.hypot(nx, ny);
    const k0 = s.kills;
    damageEnemy(s, o, o.prop ? 1 : o.boss ? o.maxHp * K.boss : o.elite ? o.maxHp * K.elite : K.gore + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
    if (o.prop) return;
    s.elkGored++;
    if (s.kills > k0) s.elkKills++;
    if (inSight(s, e)) s.events.push('elkgore');
  });
  s.dmgSrc = src;
  if (h.iframes <= 0 && h.hp > 0 && Math.hypot(h.x - e.x, h.y - e.y) < e.r + h.r && hurtHero(s, e.dmg, e.type, e.x, e.y) !== false) { s.elkHits++; s.events.push('elkhit'); }
}
// Каторжник: the ball trails at the end of its chain; near the hero he swings it up (`wind`), whirls it round himself on an
// oval (`spin`), striking the hero it passes over and smashing other foes in its way, then reels (`dizzy`)
function convictAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].chainBall, h = s.hero;
  if (e.bx === undefined) { e.bx = e.x - K.chain * 0.8; e.by = e.y + 2; }
  if (e.whirlCd === undefined) e.whirlCd = K.first;
  if (e.state === 'wind' || e.state === 'whirl') {
    const wind = e.state === 'wind', q = wind ? 1 - e.stateT / K.wind : 1;
    e.whirlA += K.w * (wind ? 0.25 + 0.75 * q * q : 1) * dt * e.whirlDir;   // spinning up
    const r = wind ? e.whirlR0 + (K.R - e.whirlR0) * Math.min(1, q * 1.6) : K.R;
    e.bx = e.x + Math.cos(e.whirlA) * r; e.by = e.y + Math.sin(e.whirlA) * r * K.sq;
    if (!wind) {
      if (h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - e.bx, h.y - e.by) < K.ball + h.r) {
        s.whirlHits++; hurtHero(s, e.dmg * K.mul, e.type, e.bx, e.by); s.events.push('whirlhit');
      }
      const src = s.dmgSrc; s.dmgSrc = null;
      forEnemiesNear(s, e.bx, e.by, K.ball, o => {
        if (o === e || o.boss || o.prop || o.sleep || e.whirlHit.includes(o.id)) return;
        e.whirlHit.push(o.id); s.whirlFoes++;
        const ox = o.x - e.x, oy = o.y - e.y, ol = Math.hypot(ox, oy) || 1;
        damageEnemy(s, o, K.foe, ox / ol, oy / ol, K.kb);
        addFx(s, { type: 'ballhit', x: e.bx, y: e.by, t: 0, life: 0.3 });
        s.events.push('whirlfoe');
      });
      s.dmgSrc = src;
      if (Math.floor(e.whirlA / Math.PI) !== Math.floor((e.whirlA - K.w * dt * e.whirlDir) / Math.PI)) s.events.push('whirlswish');   // a whoosh each half turn
    }
    if ((e.stateT -= dt) <= 0) {
      if (wind) { e.state = 'whirl'; e.stateT = K.spin; e.whirlHit = []; s.whirls++; s.events.push('whirl'); }
      else { e.state = 'dizzy'; e.stateT = K.dizzy; e.spr = 'convictDizzy'; s.events.push('dizzy'); }
    }
    return wind ? [0, 0] : [dx / d * spd * K.walk, dy / d * spd * K.walk];
  }
  if (e.state === 'dizzy') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.spr = null; e.whirlCd = K.every * (0.85 + (e.id % 4) * 0.1); }
    return [0, 0];
  }
  const vx = dx / d * spd, vy = dy / d * spd;
  const cx = e.bx - e.x, cy = e.by - e.y, cl = Math.hypot(cx, cy);   // the ball drags behind on its chain
  if (cl > K.chain) { e.bx = e.x + cx / cl * K.chain; e.by = e.y + cy / cl * K.chain; }
  const seen = Math.abs(dx) < s.view.w / 2 - 6 && Math.abs(dy) < s.view.h / 2 - 6;
  if ((e.whirlCd -= dt) <= 0 && d < K.near && seen && !(s.t - s.lastWhirl < K.gap)) {
    e.state = 'wind'; e.stateT = K.wind; e.spr = 'convictSpin'; s.lastWhirl = s.t;
    e.whirlA = Math.atan2(cy / K.sq, cx); e.whirlR0 = Math.min(K.R, cl); e.whirlDir = e.id % 2 ? 1 : -1;
    s.events.push('whirlup');
    return [0, 0];
  }
  return [vx, vy];
}
// Каменная тура (ENEMIES.castle.rank): she hops a square at a time along a row or a column until the hero stands on her line, takes
// aim (`rankset`), slides down it (`rankrun`) and sticks fast at the end (`rankjam`)
function castleAct(s, e, dt, spd, slow) {
  const def = ENEMIES[e.type], K = def.rank, h = s.hero;
  e.kbx = e.kby = 0;   // no blow moves stone
  if (e.rankCd === undefined) { e.rankCd = K.first; e.ckT = K.hop * (e.phase % 1); e.ckA = 0; e.ckV = 0; }
  if (e.rankCd > 0) e.rankCd -= dt;
  if (e.state === 'rankjam') {
    if ((e.stateT -= dt) <= 0) { e.state = null; e.rankCd = K.every; e.ckT = K.hop * 0.5; if (inSight(s, e)) s.events.push('castleup'); }
    return [0, 0];
  }
  if (e.state) {
    const gone = (e.x - e.lineX) * e.cdx + (e.y - e.lineY) * e.cdy, off = Math.abs((e.x - e.lineX) * e.cdy - (e.y - e.lineY) * e.cdx);
    if (e.state === 'rankset') {
      if (off > 3 || Math.abs(gone) > 3) { e.state = null; e.rankCd = K.every; return [0, 0]; }   // something has carried it off its square
      if ((e.stateT -= dt) <= 0) { e.state = 'rankrun'; e.rankN = ++s.castleRuns; e.rankK = 0; e.rankBit = false; if (inSight(s, e)) s.events.push('castlerun'); }
      return [0, 0];
    }
    if (!slow || off > 3 || gone >= e.lineL) { castleJam(s, e, K); return [0, 0]; }
    castleCrush(s, e, K);
    if (e.state !== 'rankrun') return [0, 0];
    if (Math.floor(gone / 9) !== Math.floor((gone - K.speed * dt) / 9)) addFx(s, { type: 'puff', x: e.x - e.cdx * 5 + (e.cdy ? (Math.floor(gone / 9) % 2 ? 9 : -9) : 0), y: e.y + e.r * 0.7, r: 3.5, t: 0, life: 0.45 });   // dust ground up, behind her or to both sides
    const v = K.speed * slow * Math.min(1, 0.3 + (e.lineL - gone) / 26);   // it grinds to a stop
    return [e.cdx * v, e.cdy * v];
  }
  if (e.ckA > 0) {   // in the air
    if ((e.ckA -= dt) > 0) return [e.cdx * e.ckV, e.cdy * e.ckV];
    e.ckA = 0;
    addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.8, r: 3, t: 0, life: 0.3 });
    if (inSight(s, e)) s.events.push('castlehop');
    return [0, 0];
  }
  const ahead = h.moving ? CONFIG.hero.speed * (s.stats.speed || 1) * K.lead : 0;
  const px = h.x + h.dirX * ahead - e.x, py = h.y + h.dirY * ahead - e.y, ax = Math.abs(px), ay = Math.abs(py), off = Math.min(ax, ay), far = Math.max(ax, ay);
  const seen = Math.abs(h.x - e.x) < s.view.w / 2 - 4 && Math.abs(h.y - e.y) < s.view.h / 2 - 4;
  if (e.rankCd <= 0 && slow && seen && off < K.lane && far < K.near && !(s.t - s.castleLast < K.gap)) {
    const hor = ax >= ay;
    e.cdx = hor ? (px < 0 ? -1 : 1) : 0; e.cdy = hor ? 0 : (py < 0 ? -1 : 1);
    e.state = 'rankset'; e.stateT = K.tell; e.lineX = e.x; e.lineY = e.y; e.lineL = Math.min(K.far, Math.max(K.min, far + K.past));
    s.castleLast = s.t;
    s.events.push('castleset');
    return [0, 0];
  }
  if ((e.ckT -= dt * spd / def.speed) <= 0) {   // a hop: from afar along the longer way, near by onto his row or column, and once on it along it
    const hor = far > K.near || off < K.lane ? ax >= ay : ax < ay, q = hor ? px : py;
    e.cdx = hor ? (q < 0 ? -1 : 1) : 0; e.cdy = hor ? 0 : (q < 0 ? -1 : 1);
    e.ckA = K.air; e.ckV = Math.min(K.cell, Math.abs(q)) / K.air; e.ckT = K.hop;
  }
  return [0, 0];
}
function castleJam(s, e, K) {   // the end of the slide: a jolt, and it stands askew, stuck between the flagstones
  e.state = 'rankjam'; e.stateT = K.jam;
  s.castleBest = Math.max(s.castleBest, e.rankK);
  addFx(s, { type: 'puff', x: e.x + e.cdx * 6, y: e.y + e.r * 0.8 + e.cdy * 6, r: 6, t: 0, life: 0.5 });
  if (inSight(s, e)) s.events.push('castlejam');
}
// on the slide: every foe and lantern in the way, once a slide, crushed and thrown aside; a guardian or another tower stops it
function castleCrush(s, e, K) {
  const h = s.hero, src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  let wall = null;
  forEnemiesNear(s, e.x, e.y, e.r + 12, o => {
    if (o === e || o.dead || o.under || o.rankN === e.rankN || (!o.prop && ENEMIES[o.type].thief)) return;
    const ox = o.x - e.x, oy = o.y - e.y, or = o.r || 4;
    if (Math.hypot(ox, oy) >= e.r + or + 1) return;
    if (!o.prop && (o.boss || ENEMIES[o.type].rank)) { if (ox * e.cdx + oy * e.cdy > 0) wall = wall || o; return; }
    o.rankN = e.rankN;
    if (o.prop) { s.castleProps++; damageEnemy(s, o, 1, e.cdx, e.cdy, 0); return; }
    const side = ox * -e.cdy + oy * e.cdx >= 0 ? 1 : -1, nx = e.cdx * 0.5 - e.cdy * side, ny = e.cdy * 0.5 + e.cdx * side, nl = Math.hypot(nx, ny), k0 = s.kills;
    damageEnemy(s, o, o.elite ? o.maxHp * K.elite : K.foe + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
    addFx(s, { type: 'ballhit', x: o.x, y: o.y + 4, t: 0, life: 0.3 });
    s.castleTrod++;
    if (s.kills > k0) { s.castleKills++; e.rankK++; }
    if (inSight(s, e)) s.events.push('castlecrush');
  });
  if (wall) {   // stopped dead: it cracks, and so does the other one if it is a tower too
    s.castleCracks++;
    addFx(s, { type: 'castlecrack', x: (e.x + wall.x) / 2, y: (e.y + wall.y) / 2, t: 0, life: 0.6 });
    s.events.push('castlecrack');
    if (ENEMIES[wall.type].rank) {
      damageEnemy(s, wall, wall.maxHp * K.crack, 0, 0, 0);
      if (!wall.dead && wall.state !== 'rankjam') { wall.ckA = 0; wall.cdx = -e.cdx; wall.cdy = -e.cdy; wall.rankK = 0; wall.lineL = 0; castleJam(s, wall, K); }
    }
    damageEnemy(s, e, e.maxHp * K.crack, 0, 0, 0);
    if (!e.dead) castleJam(s, e, K); else s.castleBest = Math.max(s.castleBest, e.rankK);
  }
  s.dmgSrc = src;
  if (!e.rankBit && h.iframes <= 0 && h.hp > 0 && Math.hypot(h.x - e.x, h.y - e.y) < e.r + h.r && hurtHero(s, e.dmg * K.bite, e.type, e.x, e.y) !== false) { e.rankBit = true; s.castleHits++; s.events.push('castlehit'); }
}
// Печь-погорелица (ENEMIES.stove.stove): she plods after the hero, `e.face` the way her door looks, opens it (`stovetell`), draws in all that
// is before her (`stovepull`), shuts it and bakes (`stovebake`), then tosses out the loaves (`stovegive`) or, hungry, spits coals
// (`stovecoal`); fed up to the chimney she chokes (`stovefull`) and bursts
function stoveAct(s, e, dt, dx, dy, d, spd) {
  const K = ENEMIES[e.type].stove, h = s.hero, to = Math.atan2(dy, dx), turn = v => { const a = angDiff(to, e.face); e.face += Math.max(-v * dt, Math.min(v * dt, a)); };
  if (!e.state) {
    turn(K.look);
    if ((e.stoveCd -= dt) <= 0 && s.t >= s.stoveT && d < K.near && d > K.least && h.hp > 0 && inSight(s, e) && Math.abs(angDiff(to, e.face)) < 0.5 && !s.enemies.some(o => o !== e && !o.dead && (o.state === 'stovetell' || o.state === 'stovepull'))) {
      e.state = 'stovetell'; e.stateT = K.tell; s.events.push('stoveopen');
      return [0, 0];
    }
    return [Math.cos(e.face) * spd, Math.sin(e.face) * spd];
  }
  e.stateT -= dt;
  if (e.state === 'stovetell') {
    turn(K.look);
    if (e.stateT <= 0) { e.state = 'stovepull'; e.stateT = K.draw; e.fedN = 0; s.stoveBreaths++; s.events.push('stovedraw'); }
  } else if (e.state === 'stovepull') {
    turn(K.turn); stoveDraw(s, e, K, dt);
    if (e.state === 'stovepull' && e.stateT <= 0) stoveShut(s, e, K);
  } else if (e.state === 'stovebake') {
    if (e.stateT > 0) return [0, 0];
    e.stoveI = 0;
    if (e.fedN > 0) { e.state = 'stovegive'; e.stoveN = Math.min(K.loaves, Math.ceil(e.fedN / K.per)); e.stateT = e.stoveN * K.toss + 0.4; }
    else { e.state = 'stovecoal'; e.stoveN = K.coal.n; e.stateT = e.stoveN * K.coal.gap + 0.4; s.stoveHungry++; }
  } else if (e.state === 'stovegive' || e.state === 'stovecoal') {
    const give = e.state === 'stovegive', gap = give ? K.toss : K.coal.gap;
    turn(K.look);
    while (e.stoveI < e.stoveN && e.stateT <= (e.stoveN - 1 - e.stoveI) * gap + 0.4) {
      if (give) stoveToss(s, e, K, e.face + (stoveU(s, e, 0) - 0.5) * 1.5, e.fedXp / (e.stoveN - e.stoveI)); else stoveCoal(s, e, K);
      e.stoveI++;
    }
    if (e.stateT <= 0) { e.state = null; e.fedN = 0; e.stoveCd = K.every; s.stoveT = s.t + K.gap; }
  } else if (e.state === 'stovefull' && e.stateT <= 0) stoveBurst(s, e, K);
  return [0, 0];
}
const stoveU = (s, e, j) => bogHash(s.bogSeed, 6100 + e.id, e.stoveI * 7 + e.fed * 31 + j);
function stoveShut(s, e, K) { e.state = 'stovebake'; e.stateT = K.bake; s.events.push('stoveshut'); }
function stoveSees(e, K, x, y, pad) {   // before her open door?
  const rx = x - e.x, ry = y - e.y, r = Math.hypot(rx, ry);
  return r < K.len + pad && (r < e.r + pad || Math.abs(angDiff(Math.atan2(ry, rx), e.face)) < K.half + pad / r);
}
function stoveDraw(s, e, K, dt) {   // the draught: whatever is before her is on its way into the fire
  const h = s.hero, mx = e.x + Math.cos(e.face) * K.mouth, my = e.y + Math.sin(e.face) * K.mouth, w = Math.max(0, Math.min(1, (K.draw - e.stateT) / K.ramp, e.stateT / 0.25)), near = [];
  const suck = (z, v) => { const gx = mx - z.x, gy = my - z.y, g = Math.hypot(gx, gy) || 1, m = Math.min(g, v * w * dt); z.x += gx / g * m; z.y += gy / g * m; return g - m; };
  forEnemiesNear(s, e.x, e.y, K.len + 10, o => { if (o !== e && edible(o) && !o.hurl && !o.lasso && !o.thrall && !ENEMIES[o.type].stove && stoveSees(e, K, o.x, o.y, o.r * 0.5)) near.push(o); });
  for (const o of near) {
    if (o.dead) continue;
    const g = suck(o, K.foe[0] + (K.foe[1] - K.foe[0]) * (1 - Math.min(1, Math.hypot(o.x - e.x, o.y - e.y) / K.len)));
    if (g < K.grab + o.r * 0.5) { stoveEat(s, e, K, o); if (e.state !== 'stovepull') return; }
  }
  if (h.hp <= 0 || h.fly || h.dashT > 0 || inMortar(s) || s.swap || (s.shaft && s.shaft.ride) || !stoveSees(e, K, h.x, h.y, 0)) return;
  if (suck(h, K.pull[0] + (K.pull[1] - K.pull[0]) * (1 - Math.min(1, Math.hypot(h.x - e.x, h.y - e.y) / K.len))) < K.grab + h.r && h.iframes <= 0) {   // too close: she burns her tongue on him
    if (hurtHero(s, e.dmg * K.bite, e.type, e.x, e.y) !== false) { s.stoveBites++; s.events.push('stovebite'); }
    s.stoveSpit = { x: Math.cos(e.face), y: Math.sin(e.face), t: K.spit };
    stoveShut(s, e, K);
  }
}
function stoveEat(s, e, K, o) {
  const src = s.dmgSrc, was = e.fed;
  e.fed += o.r >= K.big ? 2 : 1; e.fedN += e.fed - was; e.fedXp += o.xp * K.back; s.stoveEaten++;
  o.baked = true; o.swallowed = true; o.burst = true;   // no crystal, no blast: it all goes into the dough
  addFx(s, { type: 'stovegulp', x: o.x, y: o.y, tx: e.x + Math.cos(e.face) * 8, ty: e.y + 2.5 + Math.sin(e.face) * 4.5, sprite: o.spr || ENEMIES[o.type].sprite, flip: s.hero.x < o.x, t: 0, life: 0.24 });
  s.events.push('stovegulp' + Math.min(3, Math.floor(e.fed / K.need * 4)));
  s.dmgSrc = null; killEnemy(s, o); s.dmgSrc = src;
  if (e.fed >= K.need) { e.state = 'stovefull'; e.stateT = K.choke; s.events.push('stovefull'); }
}
function stoveToss(s, e, K, a, v) {   // a loaf, hot from the oven, and the crystals baked into it
  const d = K.land[0] + stoveU(s, e, 1) * (K.land[1] - K.land[0]);
  e.fedXp = Math.max(0, e.fedXp - v); s.stoveBaked++;
  s.stoveAir.push({ k: 'loaf', x0: e.x + Math.cos(e.face) * 8, y0: e.y - 5, x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, t: 0, life: K.fly, v, dmg: 0 });
  s.events.push('stoveloaf');
}
function stoveCoal(s, e, K) {   // nothing to eat: a hot coal at him, the first where he stands, the rest about him
  const C = K.coal, h = s.hero, a = stoveU(s, e, 2) * Math.PI * 2, d = e.stoveI ? C.wide * (0.5 + 0.5 * stoveU(s, e, 3)) : 0;
  s.stoveCoals++;
  s.stoveAir.push({ k: 'coal', x0: e.x + Math.cos(e.face) * 8, y0: e.y - 5, x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, t: 0, life: C.fly, v: 0, dmg: C.dmg * (e.dmg / ENEMIES[e.type].dmg) });
  s.events.push('stovespit');
}
function stoveSpill(s, e) {   // felled, or burst: loaves for all that is still in her, or a feast
  const K = ENEMIES[e.type].stove, n = e.feast ? K.feast : Math.min(K.loaves, Math.ceil(e.fedXp > 0 ? e.fedN / K.per : 0)) || (e.fedXp > 0 ? 1 : 0);
  for (e.stoveI = 0; e.stoveI < n; e.stoveI++) stoveToss(s, e, K, e.face + e.stoveI / n * Math.PI * 2, e.fedXp / (n - e.stoveI));
}
function stoveBurst(s, e, K) {   // brick from brick
  const h = s.hero, src = s.dmgSrc, near = [];
  s.stoveFull++; s.dmgSrc = null;
  forEnemiesNear(s, e.x, e.y, K.boomR + 10, o => { if (o !== e && !o.illusion && smanPrey(o) && Math.hypot(o.x - e.x, o.y - e.y) < K.boomR + o.r * 0.5) near.push(o); });
  for (const o of near) {
    if (o.dead) continue;
    const ox = o.x - e.x, oy = o.y - e.y, ol = Math.hypot(ox, oy) || 1, k0 = s.kills;
    s.stoveStruck++; damageEnemy(s, o, K.boom * enemyHpMul(s) * (o.boss ? 0.3 : o.elite ? 0.6 : 1), ox / ol, oy / ol, o.boss ? 0 : K.boomKb);
    if (s.kills > k0) s.stoveKills++;
  }
  if (h.hp > 0 && h.iframes <= 0 && !h.fly && !(h.dashT > 0) && Math.hypot(h.x - e.x, h.y - e.y) < K.boomR) { if (hurtHero(s, e.dmg * K.hurt, e.type, e.x, e.y) !== false) s.stoveBurns++; }
  addFx(s, { type: 'stoveburst', x: e.x, y: e.y, r: K.boomR, n: near.length, t: 0, life: 0.9 });
  s.events.push('stoveburst');
  if (e.elite) { stoveSpill(s, e); e.fed = 0; e.fedN = 0; e.state = null; e.stoveCd = K.every; s.stoveT = s.t + K.gap; e.hp -= e.maxHp * K.whole; e.flash = 0.12; if (e.hp > 0) { s.dmgSrc = src; return; } }
  e.feast = !e.elite; e.hp = 0; killEnemy(s, e);
  s.dmgSrc = src;
}
function stoveSystem(s, dt) {
  const h = s.hero, K = ENEMIES.stove.stove, C = K.coal;
  if (s.stoveSpit) {   // out he flies
    const p = s.stoveSpit, m = Math.min(dt, p.t) / K.spit * K.far;
    if (!h.fly) { h.x += p.x * m; h.y += p.y * m; }
    if ((p.t -= dt) <= 0) s.stoveSpit = null;
  }
  for (const p of s.stoveAir) {
    if ((p.t += dt) < p.life) continue;
    if (p.k === 'loaf') { s.pickups.push({ kind: 'loaf', x: p.x, y: p.y }); if (p.v > 0) dropGem(s, p.x + 7, p.y + 2, p.v); s.events.push('loafland'); continue; }
    const src = s.dmgSrc, near = [];
    if (h.hp > 0 && h.iframes <= 0 && !h.fly && !(h.dashT > 0) && Math.hypot(h.x - p.x, h.y - p.y) < C.r + h.r * 0.6) { if (hurtHero(s, p.dmg, 'stove', p.x, p.y) !== false) s.stoveBurns++; }
    forEnemiesNear(s, p.x, p.y, C.r + 10, o => { if (!o.illusion && !ENEMIES[o.type].stove && smanPrey(o) && Math.hypot(o.x - p.x, o.y - p.y) < C.r + o.r * 0.5) near.push(o); });
    s.dmgSrc = null;
    for (const o of near) if (!o.dead) damageEnemy(s, o, C.foe * enemyHpMul(s) * (o.boss ? 0.3 : 1), 0, 0, 0);
    s.dmgSrc = src;
    addFx(s, { type: 'stovecinder', x: p.x, y: p.y, r: C.r, t: 0, life: 0.5 });
    s.events.push('coalhit');
  }
  s.stoveAir = s.stoveAir.filter(p => p.t < p.life);
}
// Передразница (ENEMIES.mime.mime): she walks up, curtsies (`mimebow`: the line between them turns after him till she is up again), dances
// (`mime`: his reflection across the line through mx, my, square to mnx, mny, which points at his side of it) and then stands out
// of breath (`mimetired`). mimeK: foes cut in this dance, each a crack
function mimeAct(s, e, dt, dx, dy, d, vx, vy, slow) {
  const def = ENEMIES[e.type], K = def.mime, h = s.hero;
  if (e.mimeCd === undefined) e.mimeCd = K.first;
  if (e.mimeCd > 0) e.mimeCd -= dt;
  if (!e.state) {
    if (e.mimeCd <= 0 && slow && d < K.near && d > 24 && h.hp > 0 && inSight(s, e) && !s.enemies.some(o => o !== e && !o.dead && (o.state === 'mime' || o.state === 'mimebow'))) {
      e.state = 'mimebow'; e.stateT = K.bow; mimeLine(e, dx, dy, d); s.events.push('mimebow');
      return [0, 0];
    }
    return [vx, vy];
  }
  e.kbx = e.kby = 0;   // no blow moves her in the dance
  e.stateT -= dt;
  if (e.state === 'mimetired') { if (e.stateT <= 0) { e.state = null; e.mimeCd = K.every; } return [0, 0]; }
  if (e.state === 'mimebow') {
    if (d > K.far) { e.state = null; e.mimeCd = 2; return [0, 0]; }   // he is gone: no partner
    mimeLine(e, dx, dy, d);
    if (e.stateT <= 0) { e.state = 'mime'; e.stateT = K.dur; e.mimeK = 0; e.shardT = K.shard.first; e.mimeV = 0; e.beatT = 0; e.beatN = 0; s.mimeDances++; s.events.push('mimestart'); }
    return [0, 0];
  }
  let off = (h.x - e.mx) * e.mnx + (h.y - e.my) * e.mny;   // how far he is from the line
  if (off > K.lead) { e.mx += e.mnx * (off - K.lead); e.my += e.mny * (off - K.lead); off = K.lead; }
  if (off < (e.r + h.r) * 0.5 && h.hp > 0) {   // face to face
    if (h.fly || (s.shaft && s.shaft.ride)) { mimeTire(s, e, K); return [0, 0]; }   // over her head (or under her feet)
    if (h.iframes > 0) s.mimeDashed++;
    else { s.mimeBumps++; hurtHero(s, e.dmg * K.bump, e.type, e.x, e.y); }
    mimeShatter(s, e, K, 'mimebump');
    return [0, 0];
  }
  if (e.stateT <= 0) { s.mimeOver++; mimeTire(s, e, K); return [0, 0]; }
  if (slow) {
    const tx = h.x - 2 * off * e.mnx - e.x, ty = h.y - 2 * off * e.mny - e.y, l = Math.hypot(tx, ty), m = Math.min(l, K.pace * dt);
    if (m > 0.001) { e.x += tx / l * m; e.y += ty / l * m; e.cdx = tx / l; e.cdy = ty / l; }
    e.mimeV = m / dt;
    if (e.mimeV >= K.min) {
      if ((e.beatT -= dt) <= 0) { e.beatT = K.beat; s.events.push('mimewaltz' + e.beatN % 3); e.beatN++; }   // one, two, three
      mimeCut(s, e, K);
    }
    if (e.dead || e.state !== 'mime') return [0, 0];
  } else e.mimeV = 0;
  if ((e.shardT -= dt) <= 0) {   // a splinter straight across the line
    const S = K.shard, ax = h.x - e.x, ay = h.y - e.y, al = Math.hypot(ax, ay) || 1;
    e.shardT = S.every; s.mimeShards++;
    s.hazards.push({ x: e.x + ax / al * 6, y: e.y + ay / al * 6, vx: ax / al * S.speed, vy: ay / al * S.speed, r: S.r, dmg: e.shotDmg, t: 0, life: S.life, dead: false, glass: true, by: e.type });
    s.events.push('mimeshard');
  }
  return [0, 0];
}
function mimeLine(e, dx, dy, d) { const g = Math.max(d / 2, ENEMIES[e.type].mime.gap); e.mnx = dx / d; e.mny = dy / d; e.mx = e.x + dx - e.mnx * g; e.my = e.y + dy - e.mny * g; }   // midway between them, but never at his very feet
function mimeTire(s, e, K) { e.state = 'mimetired'; e.stateT = K.tired; if (inSight(s, e)) s.events.push('mimetired'); }
function mimeCut(s, e, K) {   // whoever is in her way
  const src = s.dmgSrc, near = [];
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, e.x, e.y, e.r + 14, o => { if (o !== e && !o.boss && smanPrey(o) && !ENEMIES[o.type].thief && !(s.t - o.mimeAt < K.again) && Math.hypot(o.x - e.x, o.y - e.y) < e.r + o.r + 2) near.push(o); });
  for (const o of near) {
    if (o.dead) continue;
    const ox = o.x - e.x, oy = o.y - e.y, sd = ox * -e.cdy + oy * e.cdx >= 0 ? 1 : -1, nx = e.cdx * 0.4 - e.cdy * sd, ny = e.cdy * 0.4 + e.cdx * sd, nl = Math.hypot(nx, ny), k0 = s.kills;
    o.mimeAt = s.t; e.mimeK++; s.mimeCuts++;
    damageEnemy(s, o, o.elite ? o.maxHp * K.elite : K.foe + o.maxHp * K.part, nx / nl, ny / nl, K.kb);
    if (s.kills > k0) s.mimeKills++;
    addFx(s, { type: 'mimecut', x: o.x, y: o.y, a: Math.atan2(e.cdy, e.cdx), n: e.mimeK, t: 0, life: 0.3 });
    if (inSight(s, o)) s.events.push('mimecut');
  }
  s.dmgSrc = src;
  if (near.length && e.mimeK >= K.need) { s.mimeBroke++; mimeShatter(s, e, K, 'mimebreak'); }
}
function mimeShatter(s, e, K, ev) {   // on the crowd, or on him
  s.events.push(ev);
  if (e.elite && e.hp > e.maxHp * K.whole) {   // an elite stands it: a third of her health gone, out of breath
    mimeBurst(s, e); e.hp -= e.maxHp * K.whole; e.flash = 0.12; mimeTire(s, e, K);
    return;
  }
  if (ev === 'mimebreak') for (let i = 0; i < K.gems; i++) { const a = i / K.gems * Math.PI * 2 + e.phase; dropGem(s, e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 9, 2); }
  e.hp = 0; killEnemy(s, e);
}
function mimeBurst(s, e) {   // splinters all round
  const K = ENEMIES[e.type].mime, src = s.dmgSrc, near = [];
  s.dmgSrc = null; s.mimeBursts++;
  forEnemiesNear(s, e.x, e.y, K.boomR + 12, o => { if (o !== e && smanPrey(o) && !ENEMIES[o.type].thief && Math.hypot(o.x - e.x, o.y - e.y) < K.boomR + o.r * 0.5) near.push(o); });
  for (const o of near) {
    if (o.dead) continue;
    const ox = o.x - e.x, oy = o.y - e.y, ol = Math.hypot(ox, oy) || 1;
    s.mimeStruck++; damageEnemy(s, o, K.boom * enemyHpMul(s) * (o.boss ? 0.3 : o.elite ? 0.6 : 1), ox / ol, oy / ol, o.boss ? 0 : K.boomKb);
  }
  s.dmgSrc = src;
  addFx(s, { type: 'mimeburst', x: e.x, y: e.y, r: K.boomR, n: near.length, t: 0, life: 0.7 });
  s.events.push('mimeburst');
}
// is direction `a` (from the ring's centre) inside one of its openings?
function ringGap(z, a) {
  const step = Math.PI * 2 / z.n;
  let u = (a - z.off) % step; if (u < 0) u += step;
  return u < z.gw / 2 || u > step - z.gw / 2;
}
// the ring runs out; as its band crosses the hero's foot he is struck, unless he stands in an opening or is dashing
function ringStep(s, z) {
  const h = s.hero;
  z.R = Math.min(z.t, z.life) * z.speed;
  if (z.hit || z.slip) return;
  const fx = h.x - z.x, fy = h.y + CONFIG.bog.foot - z.y, d = Math.hypot(fx, fy);
  if (Math.abs(d - z.R) > z.band / 2 + 2) return;
  if (ringGap(z, Math.atan2(fy, fx))) { z.slip = true; s.ringGaps++; s.events.push('ringslip'); return; }
  if (h.iframes > 0 || h.dashT > 0) return;
  z.hit = true; s.ringHits++;
  hurtHero(s, z.dmg, z.by, z.x, z.y);
  addFx(s, { type: 'ringhit', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.4 });
  s.events.push('ringhit');
}
// the clump comes down: a hero within reach of the spot (not dashing) is struck; a puddle of mire spreads where it fell
function muckLand(s, z) {
  const h = s.hero, K = ENEMIES[z.by] ? ENEMIES[z.by].muck : ENEMIES.kikimora.muck;
  if (h.iframes <= 0 && !(h.dashT > 0) && Math.hypot(h.x - z.x, h.y + CONFIG.bog.foot - z.y) < z.r + h.r) {
    hurtHero(s, z.dmg, z.by, z.x0, z.y0); s.muckHits++; s.events.push('mucked');
  }
  s.hazards.push({ kind: 'muck', x: z.x, y: z.y, vx: 0, vy: 0, r: K.r, t: 0, life: K.life, seed: z.seed });
  addFx(s, { type: 'mucksplash', x: z.x, y: z.y, t: 0, life: 0.5 });
  s.events.push('muckland');
}
// a puddle of thrown mire under (x, y), once it has spread (the same oval as a pool of the mire: r across, flat)
function muckAt(s, x, y) {
  for (const z of s.hazards) {
    if (z.kind !== 'muck' || z.dead || z.t < 0.15) continue;
    const dx = (x - z.x) / z.r, dy = (y - z.y) / (z.r * CONFIG.bog.flat);
    if (dx * dx + dy * dy < 1) return z;
  }
  return null;
}
// Барханный скорпион: close to the hero he stops and rears his tail; the spot it will come down on (where the hero
// stood, no further than `reach`) is marked on the sand. After the windup the sting falls: a hero still within `r`
// of the spot takes `mul` times his bite. Then a moment to recover, and he crawls on.
function stingAct(s, e, dt, dx, dy, d, spd, vx, vy) {
  const K = ENEMIES[e.type].sting, h = s.hero;
  if (e.stingCd === undefined) e.stingCd = K.first;
  if (e.state === 'sting') {
    if ((e.stateT -= dt) > 0) return e.stateT < K.lunge ? [e.cdx * e.lungeV, e.cdy * e.lungeV] : [0, 0];   // the last instant: a lunge to the mark
    e.state = 'recoil'; e.stateT = K.rest; e.stingCd = K.every;
    if (Math.hypot(h.x - e.stx, h.y - e.sty) < K.r + h.r && h.iframes <= 0 && h.dashT <= 0) { hurtHero(s, e.dmg * K.mul, e.type); s.events.push('stung'); }
    addFx(s, { type: 'puff', x: e.stx, y: e.sty + 2, r: 5, t: 0, life: 0.4 });
    s.events.push('sting');
    return [0, 0];
  }
  if (e.state === 'recoil') { if ((e.stateT -= dt) <= 0) e.state = null; return [0, 0]; }
  if ((e.stingCd -= dt) <= 0 && d < K.near) {
    // he aims where the hero will be if he keeps going: one who turns or stops is not there when the sting falls
    const go = h.moving ? CONFIG.hero.speed * s.stats.speed * K.windup * K.lead : 0;
    let mx = dx + h.dirX * go, my = dy + h.dirY * go, ml = Math.hypot(mx, my) || 1;
    if (ml > K.reach) { mx *= K.reach / ml; my *= K.reach / ml; ml = K.reach; }
    e.state = 'sting'; e.stateT = K.windup; e.cdx = mx / ml; e.cdy = my / ml;
    e.stx = e.x + mx; e.sty = e.y + my; e.lungeV = Math.max(0, ml - K.stop) / K.lunge;
    s.events.push('stingup');
    return [0, 0];
  }
  return [vx, vy];
}
const lureAt = (e, K) => [e.x + (e.cdx < 0 ? -K.lure[0] : K.lure[0]), e.y + K.lure[1]];

// the hook in flight: out down its line to `len`, then back; on the hero it holds on while he is dragged in
function hookStep(s, z, dt) {
  const h = s.hero, e = s.enemies.find(o => o.id === z.from && !o.dead);
  if (!e) { z.dead = true; return; }
  const K = ENEMIES[e.type].hook, [lx, ly] = lureAt(e, K);
  if (z.mode === 'out') {
    const dx = z.x - h.x, dy = z.y - h.y, rr = z.r + h.r;
    if (h.iframes <= 0 && h.dashT <= 0 && dx * dx + dy * dy < rr * rr) {
      z.mode = 'pull'; z.vx = z.vy = 0;
      hurtHero(s, z.dmg, e.type, e.x, e.y);
      const far = Math.hypot(e.x - h.x, e.y - h.y);
      h.pullT = far / K.pull + 0.3; h.pullBy = e.id;
      h.iframes = Math.max(h.iframes, h.pullT + 0.15);   // dragged, not mauled on the way
      addFx(s, { type: 'ring', x: h.x, y: h.y, r: 12, c: '#eaffa8', t: 0, life: 0.35 });
      s.events.push('hooked');
    } else if (Math.hypot(z.x - z.ox, z.y - z.oy) >= K.len) { z.mode = 'back'; z.vx = z.vy = 0; }
    return;
  }
  if (z.mode === 'pull') {
    z.x = h.x; z.y = h.y - 2;
    if (!(h.pullT > 0)) { z.mode = 'back'; }
    return;
  }
  const bx = lx - z.x, by = ly - z.y, bd = Math.hypot(bx, by);   // reeling in
  if (bd < K.back * dt + 1) { z.dead = true; return; }
  z.x += bx / bd * K.back * dt; z.y += by / bd * K.back * dt;
}

// the priest is down: everything he raised falls apart
function crumbleRaised(s, e) {
  e.runes = null;
  let n = 0;
  for (const o of s.enemies) {
    if (o.master !== e.id || o.dead) continue;
    o.dead = true; n++;
    addFx(s, { type: 'die', x: o.x, y: o.y, sprite: ENEMIES[o.type].sprite, flip: s.hero.x < o.x, t: 0, life: 0.3 });
  }
  addFx(s, { type: 'ring', x: e.x, y: e.y, r: 40, c: '#9dff6a', t: 0, life: 0.6 });
  if (n) s.events.push('crumble');
}

// The Dusk Lord fights in three stages by health (L.phases). Left far behind, he steps through the shadows to the hero. 1: rings of orbs and wraith summons.
// 2: adds a rush along a lane he shows first, ending in a burst of orbs. 3 (enraged): double rings, a spinning spiral of orbs, quicker
// summons. A stage change stops him for a roar. Returns the velocity he moves at, or null to walk as usual.
// Явление: the Dusk Lord rises out of a pool of shadow ahead of the hero (where he is walking, or where he faces),
// out of reach till he stands; lordAct lets him go once `arrive.time` is up
function lordEnter(s, e) {
  const A = ENEMIES[e.type].lord.arrive, h = s.hero, a = h.moving ? Math.atan2(h.dirY, h.dirX) : (h.facing || 1) < 0 ? Math.PI : 0;
  e.x = h.x + Math.cos(a) * A.dist; e.y = h.y + Math.sin(a) * A.dist * 0.7;
  e.state = 'arrive'; e.stateT = A.time; e.under = true; e.actCd = Math.max(e.actCd, A.time + 0.8);
}
function lordAct(s, e, dt, ux, uy, d) {
  if (e.state === 'arrive') {   // still rising out of the shadow; once he stands, the fight begins
    if ((e.stateT -= dt) <= 0) {
      e.state = null; e.under = false; s.events.push('lordcome');
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: 70, c: '#c58cff', t: 0, life: 0.9 });
      addFx(s, { type: 'lordpool', x: e.x, y: e.y, t: 0, life: 0.7 });   // the shadow he came out of closes behind him
    }
    return [0, 0];
  }
  const L = ENEMIES[e.type].lord, frac = e.hp / e.maxHp;
  const stage = frac < L.phases[1] ? 3 : frac < L.phases[0] ? 2 : 1;
  if (!e.stage) e.stage = 1;
  if (stage > e.stage) {
    e.stage = stage; e.enraged = stage === 3;
    e.state = 'roar'; e.stateT = L.roar; e.actCd = Math.min(e.actCd, 0.4);
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: 60, c: stage === 3 ? '#c58cff' : '#ff5a8a', t: 0, life: 0.8 });
    s.events.push(stage === 3 ? 'enrage' : 'lordrise');
  }
  const pace = L.pace[e.stage - 1], R = L.rush, P = L.spin;
  if (e.summonCd === undefined) e.summonCd = L.summonEvery * 0.6;
  e.summonCd -= dt;
  if (e.summonCd <= 0 && e.state !== 'rush') {
    e.summonCd = L.summonEvery * (e.enraged ? 0.75 : 1);
    const have = s.enemies.reduce((n, o) => n + (o.type === L.summon && !o.dead ? 1 : 0), 0), n = Math.min(L.summonN, L.summonMax - have);
    for (let i = 0; i < n; i++) {
      const a = (i / L.summonN) * Math.PI * 2;
      spawnEnemy(s, L.summon, e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20);
    }
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: 26, c: '#9fe8ff', t: 0, life: 0.6 });
    s.events.push('summon');
  }
  const orb = (a, sp) => {
    const c = Math.cos(a), sn = Math.sin(a);
    s.hazards.push({ x: e.x + c * 12, y: e.y - 6 + sn * 12, vx: c * sp, vy: sn * sp, r: L.r, dmg: e.shotDmg, t: 0, life: L.life, dead: false, by: e.type });
  };
  const done = () => { e.state = null; e.actCd = L.every * pace; };
  const St = L.step, h = s.hero;
  if (!e.state) {   // left far behind for too long: he steps through the shadows to the hero
    e.farT = d > St.far ? (e.farT || 0) + dt : 0;
    if (e.farT > St.wait) {
      e.state = 'fade'; e.stateT = St.fade; e.farT = 0; e.stepA = s.rng() * Math.PI * 2;
      s.events.push('lordfade');
      return [0, 0];
    }
  }
  if (!e.state) {
    if (e.actCd > 0) return null;
    const plan = L.plans[e.stage - 1];
    let act = plan[(e.actN = (e.actN || 0) + 1) % plan.length];
    if (act === 'rush' && d > R.range) act = 'ring';
    if (act === 'ring') { e.state = 'cast'; e.stateT = L.windup; }
    else if (act === 'rush') { e.state = 'aim'; e.stateT = R.windup; e.cdx = ux; e.cdy = uy; s.events.push('lordaim'); }
    else { e.state = 'spin'; e.stateT = P.lead + P.dur; e.spinA = Math.atan2(uy, ux); e.spinDir = e.actN % 2 ? 1 : -1; e.spinT = 0; s.events.push('lordspin'); }
    return [0, 0];
  }
  e.stateT -= dt;
  if (e.state === 'roar') { if (e.stateT <= 0) e.state = null; return [0, 0]; }
  if (e.state === 'fade') {   // the spot he will step out at is marked beside the hero (stepA) while he fades
    if (e.stateT <= 0) {
      e.x = h.x + Math.cos(e.stepA) * St.dist; e.y = h.y + Math.sin(e.stepA) * St.dist;
      e.state = 'emerge'; e.stateT = St.emerge; e.actCd = Math.max(e.actCd, St.emerge + 0.6);
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: 30, c: '#c58cff', t: 0, life: 0.6 });
      s.events.push('lordstep');
    }
    return [0, 0];
  }
  if (e.state === 'emerge') { if (e.stateT <= 0) e.state = null; return [0, 0]; }
  if (e.state === 'cast') {
    if (e.stateT <= 0) {
      const off = s.rng() * Math.PI * 2;
      for (let i = 0; i < L.n; i++) orb(off + (i / L.n) * Math.PI * 2, L.speed);
      if (e.enraged) for (let i = 0; i < L.n; i++) orb(off + Math.PI / L.n + (i / L.n) * Math.PI * 2, L.speed * 0.7);
      s.events.push('volley');
      done();
    }
    return [0, 0];
  }
  if (e.state === 'aim') {   // the lane is locked when he starts to aim
    if (e.stateT <= 0) { e.state = 'rush'; e.stateT = R.len / R.speed; s.events.push('lordrush'); }
    return [0, 0];
  }
  if (e.state === 'rush') {
    if (Math.floor(e.stateT * 14) !== Math.floor((e.stateT + dt) * 14)) addFx(s, { type: 'puff', x: e.x - e.cdx * 8, y: e.y + 8, r: 4, t: 0, life: 0.4 });
    if (e.stateT <= 0) {
      e.state = 'rest'; e.stateT = R.rest;
      const off = Math.atan2(e.cdy, e.cdx) + Math.PI / R.burst;
      for (let i = 0; i < R.burst; i++) orb(off + (i / R.burst) * Math.PI * 2, L.speed * 0.8);
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: 34, c: '#ff5a8a', t: 0, life: 0.5 });
      s.events.push('volley');
    }
    return [e.cdx * R.speed, e.cdy * R.speed];
  }
  if (e.state === 'rest') { if (e.stateT <= 0) done(); return [0, 0]; }
  if (e.state === 'spin') {   // after a short lead, two arms of orbs sweep round him
    if (e.stateT < P.dur) {
      e.spinA += P.turn * e.spinDir * dt;
      if ((e.spinT -= dt) <= 0) {
        e.spinT += P.rate;
        for (let i = 0; i < P.arms; i++) orb(e.spinA + (i / P.arms) * Math.PI * 2, P.speed);
      }
    }
    if (e.stateT <= 0) done();
    return [0, 0];
  }
  return null;
}

// `by`: who or what struck (a foe's type, or herd, meteor, cavein, funnel, ember), kept for the results.
// `fx, fy`: where the blow came from (a shooter far off): the field marks that side of the screen for a moment
function hurtHero(s, dmg, by, fx, fy) {
  if (s.shaft && s.shaft.ride) return false;   // Старая штольня: underground, out of reach of every blow
  if (inMortar(s) || s.swap) return false;   // Летучая ступа: and so high up; Элита-подменыш: and as they fly past each other
  if (s.moonUp && ENEMIES[by]) dmg *= CONFIG.moon.dmg;   // «Кровавая луна»: under it the foes bite harder
  if (s.stats.evade > 0 && ENEMIES[by] && s.rng() < s.stats.evade) { foxDodge(s, fx); return false; }   // Лисий хвост
  const h = s.hero;
  let d = Math.max(1, dmg - s.stats.armor);
  if (s.wardN > 0 && s.wardT > 0) {   // Рябиновый оберег: a berry pops and the blow goes aside
    const [bx, by2] = wardPos(s, --s.wardN);
    h.iframes = Math.max(h.iframes, CONFIG.props.ward.iframes); s.wardBlocks++;
    addFx(s, { type: 'wardpop', x: bx, y: by2, t: 0, life: 0.45 });
    if (!s.wardN) s.wardT = 0;
    s.events.push(s.wardN ? 'wardblock' : 'wardgone');
    return false;
  }
  if (s.dreamN > 0 && ENEMIES[by]) { dreamTrue(s, d, by, fx, fy); return false; }   // Сон-трава: that was only a dream
  if (s.stats.hat > 0 && ENEMIES[by] && !(s.hatT > 0) && !(s.hatCd > 0) && !h.fly) { hatOn(s); return false; }   // Шапка-невидимка: there is nobody there
  if (s.burrs.length) { const x = d * CONFIG.elite.traits.burr.frail * s.burrs.length; d += x; s.burrExtra += x; }   // Репейная элита: every burr on him makes it heavier
  if (fx !== undefined) s.hurtFrom = { x: fx, y: fy, t: s.t };
  h.iframes = CONFIG.hero.iframes + (s.stats.grace || 0); h.hurt = 0.2;   // Медный колокольчик holds it longer
  if (s.stats.beads > 0 && !s.beadOff) { const x = d * CONFIG.hero.beads.soft; d -= x; s.beadEased += x; }   // Стеклянные бусы: the string takes a part of the blow
  if (hasOmen(s, 'debt')) debtOpen(s, d, by); else takeWound(s, d, by);
  if (s.firstHurt === null) s.firstHurt = s.t;
  if (s.t - s.swapAt < 1.5) s.swapHurts++;   // Элита-подменыш: thrown into the crowd
  if (hasOmen(s, 'poise')) poiseBreak(s);
  if (s.streak) streakEnd(s, true);   // Серия: a wound cuts it short
  s.events.push('hurt');
  if (s.stats.grace > 0) s.events.push('chime');
  if (s.stats.revenge > 0) revengeBurst(s);
  if (s.stats.beads > 0 && !s.beadOff) beadSnap(s);   // Стеклянные бусы
  for (const w of s.weapons) if (w.st.alarm && w.motes) {   // Гнев улья: the whole hive flies at them
    let n = 0;
    for (const m of w.motes) if (m.st === 'ring') { m.cd = 0; n++; }
    if (n) s.events.push('hiveup');
  }
  return true;
}
// the wound comes off his health (`by` as in hurtHero)
function takeWound(s, d, by) {
  if (by) { s.hurtBy[by] = (s.hurtBy[by] || 0) + d; s.lastHurt = by; }
  s.hero.hp -= d;
  if (chMod(s, 'scars', 0, Math.max) > 0) scarWound(s, d);   // «Шрамы»
  if (s.stats.plantain > 0) leafWound(s, d);   // Подорожник: part of the wound waits to mend
}
// Отсрочка (CONFIG.omen.debt): the wound is written down, due in `t` s; one still owed is called in first
function debtOpen(s, d, by) {
  if (s.debt) debtPay(s, true);
  s.debt = { d, left: d, t0: s.t, by: by || null, n: 0 };
  s.debtN++; s.debtSum += d;
  s.events.push('debt');
}
// a foe felled strikes off a part of it, until `share` of the blow is gone
function debtKill(s) {
  const B = CONFIG.omen.debt, b = s.debt, floor = b.d * (1 - B.share);
  if (b.left <= floor) return;
  const x = Math.min(b.d * B.per, b.left - floor);
  b.left -= x; b.n++; s.debtCut += x;
  addFx(s, { type: 'debtcut', x: s.hero.x, y: s.hero.y, n: b.n, t: 0, life: 0.4 });
  if (b.left - floor < 1e-6) { b.left = floor; s.debtHalves++; s.events.push('debthalf'); addFx(s, { type: 'debthalf', x: s.hero.x, y: s.hero.y, t: 0, life: 0.6 }); }
}
// it falls due (or a new wound calls it in): what is left of it comes off his health
function debtPay(s, called) {
  const b = s.debt, h = s.hero;
  s.debt = null; s.debtPaid += b.left; if (called) s.debtCalled++;
  takeWound(s, b.left, b.by);
  h.hurt = Math.max(h.hurt, 0.12);
  addFx(s, { type: 'debtpay', x: h.x, y: h.y, n: Math.max(1, Math.round(b.left)), t: 0, life: 0.7 });
  if (!called) s.events.push('debtpay');
}
// «Шрамы»: `share` × the wound comes off the greatest health as well, the scars together never more than `cap` of it;
// the next level heals them all (gainXp)
function scarWound(s, d) {
  const C = CONFIG.scars, h = s.hero, x = Math.min(d * C.share, s.stats.maxHp * C.cap - s.scar);
  if (!(x > 0) || h.hp <= 0) return;
  s.scar += x; s.scarSum += x; s.scarPeak = Math.max(s.scarPeak, s.scar);
  h.maxHp = s.stats.maxHp - s.scar; h.hp = Math.min(h.hp, h.maxHp);
  s.events.push('scar');
}
function scarHeal(s) {
  const h = s.hero;
  addFx(s, { type: 'scarheal', x: h.x, y: h.y, v: s.scar / s.stats.maxHp, t: 0, life: 0.9 });
  s.scar = 0; s.scarHeals++; h.maxHp = s.stats.maxHp;
  s.events.push('scarheal');
}
// Подорожник: share + sharePer × (level − 1) of a wound goes into the pool, which never holds more than `cap` of the
// hero's health or more than he is missing; the wound stops any mending and starts the wait again
function leafWound(s, d) {
  const h = s.hero, C = CONFIG.hero.plantain;
  if (h.hp <= 0) return;
  const add = Math.min(d * (C.share + C.sharePer * (s.stats.plantain - 1)), C.cap * h.maxHp - s.leafPool, h.maxHp - h.hp - s.leafPool);
  if (add > 0) { s.leafPool += add; s.leafIn += add; }
  s.leafCalm = 0; s.leafOn = false;
}
// unhurt for `wait` s, the pool mends back at `rate` a second; whatever else healed him has filled the gap first
function leafMend(s, dt) {
  const h = s.hero, C = CONFIG.hero.plantain;
  s.leafPool = Math.min(s.leafPool, Math.max(0, h.maxHp - h.hp));
  if (s.leafPool <= 0 || h.hp <= 0) { s.leafPool = 0; s.leafOn = false; return; }
  if ((s.leafCalm += dt) < C.wait) return;
  if (!s.leafOn) { s.leafOn = true; s.leafMends++; addFx(s, { type: 'leafmend', x: h.x, y: h.y, t: 0, life: 0.7, seed: s.leafMends * 0.37 % 1 }); s.events.push('leafmend'); }
  const q = Math.min(s.leafPool, C.rate * dt);
  h.hp += q; s.leafPool -= q; s.leafMended += q;
  if (s.leafPool <= 1e-9) { s.leafPool = 0; s.leafOn = false; }
}
// Лисий хвост: the blow misses: the hero whisks aside (away from where it came from, or back from where he faces), is out
// of reach a moment and runs faster a moment
function foxDodge(s, fx) {
  const h = s.hero, F = CONFIG.hero.fox, side = fx !== undefined && fx !== h.x ? Math.sign(h.x - fx) : -h.facing;
  h.iframes = Math.max(h.iframes, F.iframes); s.foxT = F.t; s.foxAt = s.t; s.foxSide = side; s.foxDodges++;
  addFx(s, { type: 'foxdodge', x: h.x, y: h.y, side, flip: h.facing < 0, t: 0, life: 0.45 });
  s.events.push('foxdodge');
}
// Ледяная ворожея: a hex of frost has touched the hero: his hands are numb, every weapon runs slow for a while
// (a second hex starts the time again)
function numbHero(s, N) {
  const h = s.hero;
  s.numbT = Math.max(s.numbT, N.t); s.numbRate = N.rate; s.numbs++;
  addFx(s, { type: 'numb', x: h.x, y: h.y, t: 0, life: 0.6 });
  s.events.push('numbed');
}
// Медальон возмездия: the wound strikes back, a ring round the hero hurts and throws back every foe in it. Not a weapon:
// it stays out of the damage report and is counted on its own (s.revengeDmg, s.revenges)
function revengeBurst(s) {
  const h = s.hero, V = CONFIG.hero.revenge, L = s.stats.revenge, R = (V.r + V.rPer * L) * s.stats.area, src = s.dmgSrc;
  s.dmgSrc = null;
  const hit = [];
  forEnemiesNear(s, h.x, h.y, R, e => { if (!e.prop && !e.sleep && !e.dead) hit.push(e); });
  for (const e of hit) {
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, hp = e.hp;
    damageEnemy(s, e, V.dmg * L, dx / d, dy / d, V.kb);
    s.revengeDmg += Math.max(0, hp - Math.max(0, e.hp));
  }
  s.dmgSrc = src;
  s.revenges++;
  addFx(s, { type: 'revenge', x: h.x, y: h.y, r: R, n: hit.length, t: 0, life: 0.45 });
  s.events.push('revenge');
}

// ---------- enemy projectiles ----------

function hazardSystem(s, dt) {
  const h = s.hero, banks = !!MAPS[s.mapId].banks, tongues = MAPS[s.mapId].roster.some(t => ENEMIES[t].tongue);
  for (const z of s.hazards) {
    if (z.dead) continue;
    const k = s.stats.veil > 0 && !z.kind ? veilK(s, z) : 1;   // Туманная вуаль: a shot in the mist flies slower
    z.t += dt; z.x += z.vx * dt * k; z.y += z.vy * dt * k;
    if (z.kind === 'meteor') { if (z.t >= z.life) { z.dead = true; meteorLand(s, z); } continue; }   // still falling
    if (z.kind === 'snowball') { if (!(s.sman && smanCatch(s, z))) rollSnowball(s, z); continue; }
    if (z.kind === 'hook') { hookStep(s, z, dt); continue; }
    if (z.kind === 'quarrel') { if (s.gate && gateStops(s, z)) continue; quarrelStep(s, z, dt); continue; }   // Самострельщик's quarrel, through everyone on its line
    if (z.kind === 'sun') { sunStep(s, z, dt); continue; }   // Солнцелов's spot of sunlight, creeping after the hero
    if (z.kind === 'jet') { jetStep(s, z, dt); continue; }   // Горнодув's jet of flame, sweeping its fan
    if (z.kind === 'roots') { rootsStep(s, z); if (z.t >= z.life) z.dead = true; continue; }
    if (z.kind === 'rootline') { rootlineStep(s, z); if (z.t >= z.life) z.dead = true; continue; }
    if (z.kind === 'powder') { if (z.sap && !z.lit) sapWait(s, z); else if (z.t >= z.life) { z.dead = true; powderBurst(s, z); } continue; }   // the fuse still burns
    if (z.kind === 'blast') { if (z.t >= z.life) { z.dead = true; blastAt(s, z); } continue; }   // Жаробрюх bursting
    if (z.kind === 'mothfire') { if (z.t >= z.life) { z.dead = true; mothFire(s, z); } continue; }   // an Огнёвка flaring up
    if (z.kind === 'muckball') { if (z.t >= z.life) { z.dead = true; muckLand(s, z); } continue; }   // a clump of mire in flight
    if (z.kind === 'boulder') { if (z.t >= z.life) { z.dead = true; boulderLand(s, z); } continue; }   // Глыба стража in flight
    if (z.kind === 'cone') { if (z.t >= z.life) coneLand(s, z); continue; }   // Белка-шишкомёт: a pine cone in flight (or bouncing on)
    if (z.kind === 'ringwave') { ringStep(s, z); if (z.t >= z.life + 0.25) z.dead = true; continue; }   // a ring of sound running out (it fades a moment at its reach)
    if (z.kind === 'burr') { burrHaz(s, z); continue; }   // Репейная элита: a burr in flight or on the ground
    if (z.kind === 'serp') { serpStep(s, z); continue; }   // Жница's sickle on its loop
    if (z.t >= z.life) { z.dead = true; continue; }
    if (banks && !z.kind && (z.vx || z.vy) && bankAt(s, z.x, z.y + CONFIG.bog.foot)) { buryShot(s, z); continue; }   // Сугробы: buried in the snow
    if (s.sman && !z.kind && (z.vx || z.vy) && smanStops(s, z)) { buryShot(s, z, true); continue; }   // Снеговик: buried in the ball or in him
    if (s.gate && !z.kind && (z.vx || z.vy) && gateStops(s, z)) continue;   // Ворота заставы: broken on the wall
    if (z.stick && arrowStick(s, z, dt * k)) continue;   // Мёртвый стрелок: it stuck in a foe on its way
    if (tongues && !z.kind && !z.arrow && !z.quill && !z.drop && (z.vx || z.vy) && toadSnap(s, z)) continue;   // Жабий язык: a toad snapped it up
    const dx = z.x - h.x, dy = z.y - h.y, rr = z.r + h.r;
    if (z.kind === 'muck') continue;   // a puddle of mire: the hero wades in it (muckAt)
    if (z.kind === 'frost') {   // ice slick: no damage, slows while the hero stands on it
      if (dx * dx + dy * dy < z.r * z.r) { h.chill = z.slow; h.chillT = 0.25; }
      continue;
    }
    if (z.kind === 'ember') {   // smouldering patch: burns while the hero stands in it (hurt frames pace the ticks)
      if (z.t > 0.3 && h.iframes <= 0 && dx * dx + dy * dy < z.r * z.r) hurtHero(s, drakeShell(s, z.dmg), z.by || 'ember');
      continue;
    }
    if (h.iframes <= 0 && dx * dx + dy * dy < rr * rr) {
      if (s.stats.shell > 0 && flyingShot(z) && shellTurn(s, z)) continue;   // Перламутровая раковина: it glances off
      z.dead = true;
      const hit = hurtHero(s, z.dmg, z.by, z.x - z.vx * z.t, z.y - z.vy * z.t);   // traced back to where it was shot from
      if (hit && z.numb) numbHero(s, z.numb);
      if (hit !== false && z.drop) s.skateWet++;
      if (hit !== false && z.veiled) s.veilHits++;
      addFx(s, { type: 'puff', x: z.x, y: z.y, r: 4, t: 0, life: 0.3 });
    } else if (!z.kind && !z.grazed) {   // a near miss: it came within a step of him (not while he blinks after a blow; a dash counts)
      const g = rr + CONFIG.graze;          // and has flown on past him
      if (dx * dx + dy * dy < g * g) { if (h.iframes <= 0 || h.dashT > 0) z.close = true; }
      else if (z.close && dx * z.vx + dy * z.vy > 0) {
        z.grazed = true; s.dodges++; s.events.push('graze');
        addFx(s, { type: 'graze', x: z.x, y: z.y, vx: z.vx, vy: z.vy, arrow: !!z.arrow, t: 0, life: 0.3 });
      }
    }
  }
}

// Мёртвый стрелок (ranged.stick): an arrow that went into a foe on the stretch it flew this step sticks in the first of them
// (the nearest to where it came from): not its archer, nor a flier, a ghost, a foe under the ground or up in the sky, a
// prop or a sleeper. That foe takes `mul` × the arrow's damage, pushed along its flight
function arrowStick(s, z, dt) {
  const v = Math.hypot(z.vx, z.vy) || 1, nx = z.vx / v, ny = z.vy / v, ax = z.x - z.vx * dt, ay = z.y - z.vy * dt;
  let hit = null, best = 1e9;
  forEnemiesNear(s, (ax + z.x) / 2, (ay + z.y) / 2, v * dt / 2 + z.r, e => {
    const d = ENEMIES[e.type];
    if (e.id === z.from || e.prop || e.sleep || e.riseT > 0 || d.float || d.ghost || e.state === 'hide' || e.state === 'sky') return;
    if (segDist(e.x, e.y, ax, ay, z.x, z.y) >= z.r + e.r) return;
    const along = (e.x - ax) * nx + (e.y - ay) * ny;
    if (along < best) { best = along; hit = e; }
  });
  if (!hit) return false;
  z.dead = true; s.arrowStuck++;
  const src = s.dmgSrc, k0 = s.kills;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  damageEnemy(s, hit, z.dmg * z.stick.mul, nx, ny, z.stick.kb);
  s.dmgSrc = src; s.arrowKills += s.kills - k0;
  addFx(s, { type: 'arrowfoe', x: hit.x - nx * hit.r * 0.6, y: hit.y - ny * hit.r * 0.6, a: Math.atan2(ny, nx), t: 0, life: 0.45 });
  if (Math.abs(hit.x - s.hero.x) < s.view.w / 2 + 10 && Math.abs(hit.y - s.hero.y) < s.view.h / 2 + 10) s.events.push('arrowfoe');
  return true;
}
// Пороховая ночь: a charge left by a fallen foe goes off. The hero in the ring is hurt, and every foe in it takes a
// blow (crits and might as any weapon's), so a burst in a crowd can fell the next ones and set off their charges
// A Гоблин-подрывник's charge (z.sap) goes off the same way with its own numbers, and lights any cloud of gas it touches
function powderBurst(s, z) {
  const h = s.hero, P = CONFIG.powder;
  if (h.iframes <= 0 && !(z.sap && h.dashT > 0) && Math.hypot(h.x - z.x, h.y - z.y) < z.r + h.r) {
    if (hurtHero(s, z.sap ? z.dmg : P.dmg, z.sap ? z.by : 'powder', z.x, z.y) !== false && z.sap) { s.sapHits++; s.events.push('saphit'); }
  }
  const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = null;
  for (const e of s.enemies.slice()) {
    if (e.dead || e.under || e.sleep) continue;
    const dx = e.x - z.x, dy = e.y - z.y, d = Math.hypot(dx, dy);
    if (d < z.r + e.r) { if (z.sap) s.sapFoes++; damageEnemy(s, e, z.sap ? z.foeDmg : P.foeDmg, dx / (d || 1), dy / (d || 1), 60); }
  }
  s.dmgSrc = src;
  if (z.sap) {
    s.sapBursts++; s.sapKills += s.kills - k0;
    const C = CONFIG.gas;
    for (const c of s.gas) if (!c.lit && c.t >= C.rise * 0.5 && gasInside(c, z.x, z.y, z.r * 0.5)) { c.lit = true; c.fuse = c.fuse0 = C.chain; c.sx = z.x; c.sy = z.y; s.sapGas++; s.events.push('gaslit'); }
  }
  if (z.sap) addFx(s, { type: 'blast', x: z.x, y: z.y, r: z.r, t: 0, life: 0.5 });   // a goblin's charge: a fireball, flames round its ring
  else addFx(s, { type: 'ring', x: z.x, y: z.y, r: z.r * 1.2, c: '#ffb04a', t: 0, life: 0.4 });
  addFx(s, { type: 'puff', x: z.x, y: z.y, r: z.r * 0.7, t: 0, life: 0.45 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    addFx(s, { type: 'spark', x: z.x, y: z.y - 2, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40 - 25, c: i % 2 ? '#ffe890' : '#ff7a3a', t: 0, life: 0.35 });
  }
  s.events.push('powder');
}

function clearHazards(s, x, y, r) {
  for (const z of s.hazards) {
    if (z.dead || z.kind === 'meteor' || z.kind === 'blast' || z.kind === 'mothfire' || Math.hypot(z.x - x, z.y - y) > r) continue;   // a falling stone (or a bursting belly, or a moth's flare) cannot be stopped
    z.dead = true;
    if (z.kind === 'hook' && z.mode === 'pull') s.hero.pullT = 0;   // the line snaps
    addFx(s, { type: 'puff', x: z.x, y: z.y, r: 3, t: 0, life: 0.3 });
  }
}

function damageEnemy(s, e, dmg, nx, ny, kb) {
  if (e.dead || e.under) return;   // under the ash, hidden in the grass: out of reach
  if (e.prop) { if (e.vein) veinChip(s, e, 'hit'); else if (e.rick) rickHit(s, e); else if (e.deadwood) dwHit(s, e, nx, ny); else if (e.charmOf) charmChip(s, e); else if (e.gyreOf) gyreChip(s, e); else breakProp(s, e); return; }   // a lantern breaks; a charm stone or a whirling stone chips
  if (e.illusion) { popTwin(s, e); return; }   // Двоящаяся элита: the blow finds only haze
  if (e.bub && !s.bubSelf) e.bub.ht = Math.max(e.bub.ht, e.bub.hold);   // Зачарованные пузыри: a blow on the bubble bursts it (in the foe's next step)
  if (e.sleep) wakeMimic(s, e);   // a weapon found the Фонарь-обманка out
  if (e.calm) elkAnger(s, e);   // Сохатый: struck, it turns on the hero
  const pure = s.pureHit; s.pureHit = false;   // Искра в склянке: the spark carries a blow already counted with might and crits
  const roll = !pure && s.rng() < CONFIG.critChance + s.stats.crit, jinx = !pure && e.jinxT > 0, crit = roll || jinx, raw = dmg;   // Чёрная кошка: a jinxed foe takes every blow double
  if (jinx && !roll) s.catCrits++;
  dmg = pure ? Math.max(1, Math.round(dmg)) : Math.round(dmg * s.stats.might * (s.dusk ? 1 + s.stats.duskMight : 1) * (s.stats.bigMight && (e.elite || e.boss) ? 1 + s.stats.bigMight : 1)   // Кузнец: big game
    * (s.beastOn ? 1 + CONFIG.omen.beast.might : 1)   // Загнанный зверь
    * (s.comet ? cometMight(s, e) : 1)   // Хвостатая звезда: in the light of her tail
    * (e.marked ? 1 + markMight(s) : 1)   // Знак ловчего
    * (e.rollV > 0 ? CONFIG.giant.glance : 1)   // «Спящий великан»: hard to hit as it bowls along
    * (e.trapT > 0 ? 1 + CONFIG.hero.trap.frail : 1)   // Волчий капкан: held fast, it can't twist away from the blow
    * (e.quiltN > 0 ? 1 + CONFIG.hero.quilt.frail : 1)   // Лоскутница: under her quilt it can't see the blow coming
    * (e.toyEnd > s.t ? 1 + CONFIG.elite.traits.toy.frail : 1)   // Заводная элита: her spring broken, she's helpless
    * (e.frogT > 0 ? 1 + CONFIG.omen.iris.frail : 1)   // Радуга: a frog
    * (e.gildT > 0 ? 1 + CONFIG.hero.gild.frail : 1)   // Змеёвка: gold is soft
    * (e.napT > 0 && !s.softHit ? 1 + napDeep(s) : 1)   // Сон-трава: asleep
    * (e.psnFrail > 0 && e.psnT > 0 ? 1 + e.psnFrail * e.psn : 1)   // Грибница: the poison leaves it weaker
    * (e.state === 'dizzy' && ENEMIES[e.type].chainBall ? ENEMIES[e.type].chainBall.frail : 1)   // Каторжник reeling after a whirl
    * (e.state === 'stovepull' ? ENEMIES[e.type].stove.opened : 1)   // Печь-погорелица: straight into the fire
    * (e.state === 'mimetired' ? ENEMIES[e.type].mime.frail : 1)   // Передразница out of breath after the dance
    * (e.state === 'rankjam' ? ENEMIES[e.type].rank.frail : 1)   // Каменная тура stuck askew at the end of her slide
    * (0.9 + s.rng() * 0.2) * (crit ? CONFIG.critMult : 1));
  if (e.net && s.seine) { seineStore(s, e, dmg); return; }   // Невод: the strands take the blow and keep it
  if (e.huskHp > 0) { huskHit(s, e, dmg, nx, ny, kb, crit); return; }   // Элита-матрёшка: the shell it sits in takes the blow
  const armor = ENEMIES[e.type].armor;
  if (armor) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, dmg - armor); }   // Ржавый латник: the plate soaks part of every hit
  const cased = e.toySt === 'run' || e.toySt === 'rest';   // Заводная элита: with the key in, her brass case takes half of it
  if (cased) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, Math.round(dmg * CONFIG.elite.traits.toy.cut)); }
  if ((e.lapK > 0 || e.lapId > 0) && s.dmgSrc) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, Math.round(dmg * CONFIG.elite.traits.lapta.guard)); }   // Элита с лаптой: she fends it off with the bat
  const stony = !!ENEMIES[e.type].rank && e.state !== 'rankjam' && s.dmgSrc;   // Каменная тура: whole, she is stone all round
  if (stony) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, Math.round(dmg * ENEMIES[e.type].rank.cut)); }
  const bricky = !!ENEMIES[e.type].stove && e.state !== 'stovepull' && e.state !== 'stovefull' && !!s.dmgSrc;   // Печь-погорелица, her door shut: brick all round
  if (bricky) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, Math.round(dmg * ENEMIES[e.type].stove.closed)); }
  const glassy = e.state === 'mime' && !!s.dmgSrc;   // Передразница in the dance: blows glance off the crystal
  if (glassy) { if (dmg > 1) s.events.push('mimeting'); dmg = Math.max(1, Math.round(dmg * ENEMIES[e.type].mime.guard)); }
  const guarded = e.gateT > 0 && !!s.dmgSrc;   // Ворота заставы: the garrison at the run, shields up
  if (guarded) { if (dmg > 1) s.events.push('clank'); dmg = Math.max(1, Math.round(dmg * CONFIG.gate.guard)); }
  const charmed = e.charm > 0;   // Заговорённая элита: while its stone stands the blow mostly glances off
  if (charmed) {
    const kept = dmg - Math.max(1, Math.round(dmg * CONFIG.elite.traits.charm.cut));
    dmg -= kept; s.charmCut += kept;
    if (!(s.t - (e.glanceAt ?? -1) < 0.15)) { e.glanceAt = s.t; s.charmGlances++; addFx(s, { type: 'charmglance', x: e.x, y: e.y, r: e.r, t: 0, life: 0.3 }); s.events.push('charmglance'); }
  }
  if (s.dmgSrc) s.dmgBy[s.dmgSrc] = (s.dmgBy[s.dmgSrc] || 0) + Math.min(dmg, Math.max(0, e.hp + (e.ward || 0)));
  const full = dmg;
  const bnd = e.trait === 'bind' && e.links.length > 0;
  if (bnd) dmg = bindPass(s, e, dmg);   // Связующая элита: its chains carry part of the blow away
  if (e.trait === 'ward') {   // the shield soaks the hit first
    e.wardT = 0;
    if (e.ward > 0) {
      const a = Math.min(e.ward, dmg);
      e.ward -= a; dmg -= a;
      if (e.ward <= 0) { e.ward = 0; addFx(s, { type: 'ring', x: e.x, y: e.y, r: e.r * 2.4, c: '#9cc8ff', t: 0, life: 0.45 }); s.events.push('wardbreak'); }
    }
  }
  const hp0 = e.hp;
  e.hp -= dmg;
  if (e.napT > 0 && !s.softHit) napWake(s, e);   // Сон-трава
  if (s.stats.ignite > 0 && !s.softHit && s.rng() < s.stats.ignite) flintCatch(s, e, full);   // Огниво: the blow strikes a spark
  if (s.gas.length) gasSpark(s, e);   // Гремучий газ: the blow lights the cloud the foe stands in
  if (!s.softHit || !(e.flash > 0)) { e.flash = 0.1; e.soft = !!s.softHit; }   // a scorch (flame tick, burn) only washes pale; a blow still flashes white
  if (kb && !e.boss) {
    const k = (crit ? kb * 1.8 : kb) * (e.elite ? 0.3 : 1) * (ENEMIES[e.type].stove ? 0.15 : 1) * (1 + CONFIG.hero.paw.kb * s.stats.shove);   // Медвежья лапа throws harder
    e.kbx += nx * k; e.kby += ny * k; e.kbSrc = s.dmgSrc; e.kbHit = raw; e.bowl = 0;   // whose blow sent it flying, and how hard: what it knocks over counts for that weapon
  }
  const tick = !!s.softHit;   // a scorch adds to the number already floating over the foe (a double one only warms it)
  const shown = bnd ? Math.max(1, Math.round(dmg)) : full, wd = !bnd && dmg < full;   // chained: the number is what it kept
  if (tick) { if (!tickNum(s, e, shown, crit)) addFx(s, { type: 'num', x: e.x, y: e.y - e.r - 3, v: shown, ward: wd, charm: charmed, bound: bnd, plate: !!armor || cased || !!stony || glassy || bricky, t: 0, life: 0.6, foe: e.id, tick: true, hot: crit ? s.t + 0.25 : 0 }); }
  else addFx(s, { type: 'num', x: e.x, y: e.y - e.r - 3, v: shown, crit, ward: wd, charm: charmed, bound: bnd, plate: !!armor || cased || !!stony || glassy || bricky, jolt: pure, t: 0, life: crit ? 0.8 : 0.6 });
  s.events.push(crit && !tick ? 'crithit' : 'hit');   // a double blow has its own crack; a scorch that crits only warms its number
  const rg = ENEMIES[e.type].ranged;
  if (rg && !rg.arrow && e.state === 'cast' && !tick) misfire(s, e, rg);   // Осечка: struck mid-spell, the caster loses it
  if (e.hp < 0 && hp0 > 0 && s.stats.spill > 0) spillSpark(s, e, -e.hp);   // Искра в склянке: what was left over jumps on
  if (e.hp <= 0) killEnemy(s, e);
  else if (ENEMIES[e.type].quills && !e.state && !(e.quillCd > 0) && !(s.freezeT > 0 && !e.boss)) {   // Колючий ёж: struck, it curls up
    e.state = 'curl'; e.stateT = ENEMIES[e.type].quills.tell; e.quillCd = ENEMIES[e.type].quills.every;
    s.events.push('bristle');
  }
}

// Грач на огонёк: a rook sees a spell glowing in a caster's hand within reach and flies at it; pecking it there sets
// the spell off (Осечка). Several rooks may go for one glow: the first there spoils it, the rest turn back
function rookPeck(s, e, P, dt, vx, vy) {
  const h = s.hero;
  if (e.state !== 'peck') {
    if (e.peckCd > 0) { e.peckCd -= dt; return [vx, vy]; }
    let best = null, bd = P.reach * P.reach;
    forEnemiesNear(s, e.x, e.y, P.reach, o => {
      if (o.dead || o.state !== 'cast') return;
      const R = ENEMIES[o.type].ranged;
      if (!R || R.arrow) return;
      const dd = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
      if (dd < bd) { bd = dd; best = o; }
    });
    if (!best && P.feed) {   // Саранча: no spell about, but a locust sitting in the rye
      bd = P.feed.reach * P.feed.reach;
      forEnemiesNear(s, e.x, e.y, P.feed.reach, o => {
        if (o.dead || o.prop || !ENEMIES[o.type].plague || o.state === 'swarm') return;
        const dd = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
        if (dd < bd) { bd = dd; best = o; }
      });
      if (best) s.locHunts++;
    } else if (best) s.rookDives++;
    if (!best) return [vx, vy];
    e.state = 'peck'; e.peckId = best.id;
    if (s.t - s.rookSndT >= 0.25 && Math.abs(e.x - h.x) < s.view.w / 2 + 10 && Math.abs(e.y - h.y) < s.view.h / 2 + 10) { s.rookSndT = s.t; s.events.push('rookdive'); }
  }
  const o = s.enemies.find(q => q.id === e.peckId);
  const grub = !!o && !!ENEMIES[o.type].plague;   // Саранча: it is after a locust
  if (!o || o.dead || (grub ? o.state === 'swarm' : o.state !== 'cast')) { e.state = null; e.peckCd = P.rest; return [vx, vy]; }
  const tx = grub ? o.x : o.x + (h.x - o.x > 0 ? 5 : -5), ty = grub ? o.y : o.y - 6, gx = tx - e.x, gy = ty - e.y, gd = Math.hypot(gx, gy) || 1;
  e.cdx = gx / gd; e.cdy = gy / gd;
  if (gd > P.hit + P.dash * dt) return [gx / gd * P.dash, gy / gd * P.dash];
  if (grub) {   // and swallows it: what it carried falls to the ground
    e.x = tx; e.y = ty; e.state = null; e.peckCd = P.feed.rest; s.locPecked++;
    addFx(s, { type: 'locpeck', x: tx, y: ty, t: 0, life: 0.45 });
    if (Math.abs(tx - h.x) < s.view.w / 2 + 10 && Math.abs(ty - h.y) < s.view.h / 2 + 10) s.events.push('locpeck');
    const src = s.dmgSrc; s.dmgSrc = null; o.hp = 0; killEnemy(s, o); s.dmgSrc = src;
    return [0, 0];
  }
  e.x = tx; e.y = ty; e.state = null; e.peckCd = P.rest; s.rookPecks++;   // the beak finds the glow
  addFx(s, { type: 'rookpeck', x: tx, y: ty, t: 0, life: 0.6 });
  if (Math.abs(tx - h.x) < s.view.w / 2 + 10 && Math.abs(ty - h.y) < s.view.h / 2 + 10) s.events.push('rookpeck');
  misfire(s, o, ENEMIES[o.type].ranged);
  return [0, 0];
}
// Осечка: a caster struck while the spell glows in his hand loses it. The spell bursts at his hand (where the shot would
// have left it) after every blow of the step: misfireSystem strikes every foe in reach, the caster too
function misfire(s, e, R) {
  const side = s.hero.x - e.x > 0 ? 1 : -1;
  e.state = null; e.stateT = 0; e.actCd = R.every;
  s.mfQ.push({ x: e.x + side * 5, y: e.y - 6, dmg: e.maxHp * CONFIG.misfire.share, hex: !!R.hex });
  s.mfN++;
}
function misfireSystem(s) {
  const M = CONFIG.misfire, h = s.hero, q = s.mfQ;
  s.mfQ = [];   // a burst that sets another caster off queues his for the next step
  for (const b of q) {
    const hit = [];
    forEnemiesNear(s, b.x, b.y, M.r, o => {
      if (o.dead || o.prop || o.sleep || o.under || o.riseT > 0) return;
      if (Math.hypot(o.x - b.x, o.y - b.y) < M.r + o.r) hit.push(o);
    });
    const src = s.dmgSrc, k0 = s.kills;
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    for (const o of hit) {
      if (o.dead) continue;
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1;
      damageEnemy(s, o, b.dmg, dx / d, dy / d, M.kb); s.mfHits++;
    }
    s.dmgSrc = src; s.mfKills += s.kills - k0;
    addFx(s, { type: 'misfire', x: b.x, y: b.y, r: M.r, hex: b.hex, t: 0, life: 0.45 });
    if (s.t - s.mfSndT >= M.gap && Math.abs(b.x - h.x) < s.view.w / 2 + 10 && Math.abs(b.y - h.y) < s.view.h / 2 + 10) { s.mfSndT = s.t; s.events.push('misfire'); }
  }
}

// Искра в склянке: a felling blow with `over` to spare throws a share of it at the nearest other foe in reach that no
// spark is flying at yet; a spark that fells its foe throws one on, up to CONFIG.hero.spill.hops in a chain
function spillSpark(s, e, over) {
  const P = CONFIG.hero.spill, hop = s.joltHop + 1, dmg = over * s.stats.spill;
  if (hop > P.hops || dmg < P.min) return;
  let best = null, bd = Infinity;
  forEnemiesNear(s, e.x, e.y, P.r, o => {
    if (o === e || o.prop || o.sleep || o.illusion || o.hid || o.riseT > 0 || o.hp <= 0 || o.joltT > s.t) return;
    const d = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
    if (d < bd) { bd = d; best = o; }
  });
  if (!best) return;
  best.joltT = s.t + P.fly + 0.05;
  s.jolts.push({ x: e.x, y: e.y - e.r * 0.4, o: best, dmg, t: 0, hop, src: s.dmgSrc || null, n: ++s.joltN });
  s.events.push('jolt');
}
// the sparks fly; one whose foe fell (or slipped out of reach under the ash) before it came fizzles out
function joltSystem(s, dt) {
  const P = CONFIG.hero.spill;
  for (let i = 0; i < s.jolts.length; i++) {
    const k = s.jolts[i], o = k.o;
    k.t += dt;
    if (k.t < P.fly && !o.dead) continue;
    if (o.dead || o.under || o.hid) {   // its foe fell first: once, it turns to the nearest other one round that spot
      const f = Math.min(1, k.t / P.fly), x = k.x + (o.x - k.x) * f, y = k.y + (o.y - o.r * 0.4 - k.y) * f;
      let best = null, bd = Infinity;
      if (!k.re) forEnemiesNear(s, o.x, o.y, P.r * 0.6, q => {
        if (q === o || q.prop || q.sleep || q.illusion || q.hid || q.riseT > 0 || q.hp <= 0 || q.joltT > s.t) return;
        const d = (q.x - o.x) * (q.x - o.x) + (q.y - o.y) * (q.y - o.y);
        if (d < bd) { bd = d; best = q; }
      });
      if (best) { k.o = best; k.re = true; k.x = x; k.y = y; k.t = 0; best.joltT = s.t + P.fly + 0.05; continue; }
      s.jolts.splice(i--, 1); s.joltLost++;
      addFx(s, { type: 'joltfizz', x, y, t: 0, life: 0.25, seed: k.n });
      continue;
    }
    s.jolts.splice(i--, 1);
    const hp0 = Math.max(0, o.hp + (o.ward || 0)), ty = o.y - o.r * 0.4, d = Math.hypot(o.x - k.x, ty - k.y) || 1;
    const src = s.dmgSrc, soft = s.softHit, hop = s.joltHop;
    s.dmgSrc = k.src; s.softHit = false; s.pureHit = true; s.joltHop = k.hop;
    damageEnemy(s, o, k.dmg, (o.x - k.x) / d, (ty - k.y) / d, P.kb);
    s.dmgSrc = src; s.softHit = soft; s.pureHit = false; s.joltHop = hop;
    s.joltDmg += Math.min(Math.round(k.dmg), hp0);
    if (o.dead || o.hp <= 0) s.joltKills++;
    if (k.hop > s.joltBest) s.joltBest = k.hop;
    addFx(s, { type: 'joltarc', x: k.x, y: k.y, tx: o.x, ty, hop: k.hop, t: 0, life: 0.22, seed: k.n });
  }
}

// Огниво: the blow sets the foe alight for CONFIG.hero.flint.t s at `k` of the blow a tick (for the weapon that struck,
// so the burn shows in its damage row). A stronger fire it already has, with half its time or more to run, is kept; a
// weaker one is fanned up. Dying alight it sets its neighbours alight (spreadFire in killEnemy)
function flintCatch(s, e, hit) {
  const F = CONFIG.hero.flint, b = hit * F.k, lit = e.burnT > 0;
  if (lit && e.burnDmg >= b && e.burnT >= F.t * 0.5) return;
  if (!lit) { e.burnAcc = 0; e.burnSrc = s.dmgSrc || null; }
  e.burnDmg = lit ? Math.max(e.burnDmg, b) : b; e.burnT = Math.max(lit ? e.burnT : 0, F.t);
  s.flintLit++;
  if (s.t - s.flintFxAt >= F.fxGap) { s.flintFxAt = s.t; addFx(s, { type: 'flint', x: e.x, y: e.y - e.r * 0.6, t: 0, life: 0.4, seed: e.id + s.flintLit }); s.events.push('flint'); }
}

// Медвежья лапа: a foe sent flying crashes into the first one ahead of it that it touches and knocks it over: a blow of its
// own (for the weapon that threw the flyer, so it shows in the damage list there), and the struck one flies on along the
// same line at `pass` of the speed, so a pack goes over like skittles. The flyer is checked into a stop (`keep`)
function pawBowl(s, e) {
  const P = CONFIG.hero.paw, sp = Math.hypot(e.kbx, e.kby), nx = e.kbx / sp, ny = e.kby / sp, src = s.dmgSrc, soft = s.softHit;
  forEnemiesNear(s, e.x, e.y, e.r, o => {
    if (o === e || o.prop || o.sleep || o.boss || o.blink || o.riseT > 0 || o.bumpT > s.t) return;
    const dx = o.x - e.x, dy = o.y - e.y;
    if (dx * nx + dy * ny <= 0) return;   // only what it flies into, not what it leaves behind
    o.bumpT = s.t + P.cool;
    const d = Math.hypot(dx, dy) || 1, hp0 = o.hp + (o.ward || 0), at = sp * P.pass * (o.elite ? 0.3 : 1), lv = s.stats.shove;
    const hit = Math.max(P.dmg + P.dmgPer * lv, (e.kbHit || 0) * (P.share + P.sharePer * lv)) * Math.min(P.cap, sp / P.ref);   // a share of the blow that threw it
    s.dmgSrc = e.kbSrc || null; s.softHit = false;
    damageEnemy(s, o, hit, 0, 0, 0);
    o.kbx += nx * at; o.kby += ny * at; o.kbSrc = e.kbSrc; o.kbHit = hit; o.bowl = (e.bowl || 0) + 1;
    e.kbx *= P.keep; e.kby *= P.keep;
    s.bumps++; s.bumpDmg += Math.max(0, hp0 - Math.max(0, o.hp + (o.ward || 0)));
    if (o.bowl > s.bowlBest) s.bowlBest = o.bowl;
    addFx(s, { type: 'bump', x: e.x + dx / d * e.r, y: e.y + dy / d * e.r, nx, ny, n: o.bowl, t: 0, life: 0.45 });
    s.events.push(o.bowl > 2 ? 'bumpbig' : 'bump');
    return false;   // one at a time: slowed by the crash, it may knock the next over a step later
  });
  s.dmgSrc = src; s.softHit = soft;
}

// The holy flame and burns tick every foe in the ring twice a second; a fresh number for each tick piled a cloud of
// small digits round the hero (and, capped, crowded out the numbers of real blows). A tick adds to the number still
// floating over that foe instead: it climbs back to the head and keeps counting while the foe keeps burning
function tickNum(s, e, v, crit) {
  for (let i = s.fx.length - 1, n = 0; i >= 0 && n < 300; i--, n++) {
    const f = s.fx[i];
    if (f.type !== 'num' || f.foe !== e.id || !f.tick) continue;
    f.v += v; f.t = Math.min(f.t, 0.1); f.x = e.x; f.y = e.y - e.r - 3;   // fading or not, it lights up again
    if (crit) f.hot = s.t + 0.25;
    return true;
  }
  return false;
}

// Серия: foes beaten less than CONFIG.streak.gap s apart run on as one streak, until a pause or a wound ends it; each
// mark it reaches flares once. Only counted (no rng, no change to the fight)
function streakKill(s) {
  const K = CONFIG.streak;
  if (s.t - s.streakAt > K.gap) streakEnd(s);
  s.streak++; s.streakAt = s.t;
  if (s.streak > s.streakBest) s.streakBest = s.streak;
  if (s.stats.horn > 0 && ++s.hornN >= hornNeed(s) && s.t - s.hornAt >= hornRest(s)) hornBlow(s);   // Охотничий рог
  if (s.streak === K.marks[s.streakMark]) {
    s.streakMark++; s.streakMarks++;
    addFx(s, { type: 'streak', n: s.streak, tier: s.streakMark, x: s.hero.x, y: s.hero.y, t: 0, life: 1.4 });
    s.events.push('streakmark');
  }
}
function streakEnd(s, hurt) {
  if (s.streak >= CONFIG.streak.show) { s.streaks++; s.streakCut = hurt ? 'hurt' : 'gap'; s.events.push(hurt ? 'streakcut' : 'streakend'); }
  s.streak = 0; s.streakMark = 0; s.hornN = 0;
}
// Охотничий рог: how many foes of one streak sound the horn at the hero's level, and how long it rests after a call
const hornNeed = s => { const H = CONFIG.hero.horn; return Math.max(1, H.need + H.needPer * (s.stats.horn - 1)); };
const hornRest = s => { const H = CONFIG.hero.horn; return Math.max(0, H.rest + H.restPer * (s.stats.horn - 1)); };
// the horn sounds: every foe in reach is thrown back from the hero (not a blow: no damage, no number, no flash; elites
// a third as far, guardians not at all) and a plain one runs off scared for `fear` s, as from Страшная личина. It comes
// out of killEnemy, so it only touches what the foes keep (kb, fear) and draws no rng
function hornBlow(s) {
  const h = s.hero, H = CONFIG.hero.horn, R = (H.r + H.rPer * s.stats.horn) * s.stats.area;
  s.hornN = 0; s.hornAt = s.t; s.hornBlows++;
  let n = 0;
  forEnemiesNear(s, h.x, h.y, R, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.illusion || e.boss) return;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy);
    if (d >= R + e.r) return;
    const nx = d > 1e-6 ? dx / d : 1, ny = d > 1e-6 ? dy / d : 0, k = H.kb * (e.elite ? 0.3 : 1) * (1 - 0.5 * Math.min(1, d / R));
    e.kbx += nx * k; e.kby += ny * k; e.kbSrc = null; e.kbHit = 0; e.bowl = 0;
    n++;
    if (!(e.fearT > 0) && dreadable(e, ENEMIES[e.type])) { e.fearT = H.fear; e.dreadAt = s.t + H.fear + CONFIG.hero.dread.rest; s.hornFrights++; }
  });
  s.hornFoes += n; if (n > s.hornBest) s.hornBest = n;
  addFx(s, { type: 'hornblow', x: h.x, y: h.y, r: R, n, flip: h.facing < 0, t: 0, life: 0.8 });
  s.events.push('hornblow');
}

function killEnemy(s, e) {
  if (e.net) { e.net = false; s.seineFelled++; }   // Невод: felled in the net
  if (e.pile) { e.pile = 0; s.pileKills++; }   // Просыпанная соль: felled in the free-for-all
  if (e.bub) { const B = e.bub; e.bub = null; bubblePop(s, e.x, e.y, B, e); }   // Зачарованные пузыри: felled in its bubble: it bursts
  if (e.illusion) { popTwin(s, e); return; }   // Двоящаяся элита: whatever got a double, only haze was there
  if (s.giant && (e.rollV > 0 || (s.giant.st === 'doze' && e.dazeT > 0))) { s.giantDown++; e.rollV = 0; }   // «Спящий великан»: rolling, or laid out after it
  if (e.gildT > 0) gildCrack(s, e);   // Змеёвка: a golden one flies to pieces
  if (e.fernT > 0) { e.fernT = 0; s.fernQ.push({ x: e.x, y: e.y, t: CONFIG.props.fern.fuse }); }   // Цвет папоротника: felled in the ferns, the flower bursts all the same
  if (e.trait === 'matry' && e.matN > 0) { matryOpen(s, e); return; }   // Элита-матрёшка: only a shell of hers
  const rise = ENEMIES[e.type].rise;
  if (rise && !e.risen) {   // Утопленник: sinks into the mire, gets up once more, weaker
    e.dead = true;
    if (e.trait === 'bind') bindFree(s, e);
    s.risers.push({ t: rise.delay, e: { ...e, dead: false, risen: true, hp: e.maxHp * rise.hp, kbx: 0, kby: 0, flash: 0, state: null, stateT: 0, marked: false, boundBy: 0 } });
    addFx(s, { type: 'die', how: 'sink', x: e.x, y: e.y, sprite: ENEMIES[e.type].sprite, flip: s.hero.x < e.x, t: 0, life: 0.4 });
    addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.6, r: e.r * 1.4, t: 0, life: 0.4 });
    s.events.push('sink');
    return;
  }
  e.dead = true; s.kills++; s.killsBy[e.type] = (s.killsBy[e.type] || 0) + 1;
  if (e.frogT > 0) s.frogKills++;   // Радуга: felled as a frog
  if (e.jinxT > 0) s.catKills++;   // Чёрная кошка: felled while its luck was out
  if (MAPS[s.mapId].carrion) {   // Падаль: a beast felled on the sands is left for the vultures; a vulture felled at its meal is counted
    if (!e.boss && !e.prop && CONFIG.carrion.from.includes(e.type)) leaveCarrion(s, e);
    else if (ENEMIES[e.type].dive && e.state === 'feed') s.carrionFelled++;
  }
  if (e.vet) s.seasonFelled++;   // «Матёрые»: a ranked foe felled
  if (s.stats.quilt > 0 && !e.prop && ((e.sewK > 0 && e.sewJ >= 0) || e.quiltN > 0)) quiltScrap(s, e);   // Лоскутница
  streakKill(s);
  if (ENEMIES[e.type].moth && e.litT > 0) mothBurst(s, e, ENEMIES[e.type].moth.spare);   // Огнёвка felled alight: it flares all the same (sparing the hero if `spare`)
  if (ENEMIES[e.type].blast && !e.burst) {   // Жаробрюх felled: it bursts all the same, a moment later, but spares the hero
    e.burst = true; s.blastsFelled++;
    s.hazards.push({ kind: 'blast', x: e.x, y: e.y, vx: 0, vy: 0, r: ENEMIES[e.type].blast.r, dmg: 0, t: 0, life: ENEMIES[e.type].blast.late, safe: true });
  }
  if (hungerOn(s)) feedHero(s, e.boss ? CONFIG.hunger.boss : e.elite ? CONFIG.hunger.elite : CONFIG.hunger.kill / Math.max(1, s.t / CONFIG.hunger.fade));   // «Голодный край»
  if (s.dmgSrc && WEAPONS[s.dmgSrc]) s.killsW[s.dmgSrc] = (s.killsW[s.dmgSrc] || 0) + 1;   // Мастерство оружия
  if (!e.prop) for (const w of s.weapons) if (WEAPONS[w.id].kind === 'souls') soulCatch(s, w, e);   // Фонарь душ
  if (s.alarmOn) s.alarmEv++;   // «Под набат»
  if (s.omens.length) omenKill(s, e);
  if (e.trait) {
    if (!s.eliteKinds.includes(e.trait)) s.eliteKinds.push(e.trait);
    if (e.trait === 'bind') bindFree(s, e);   // its chains fall slack with it
    if (e.trait === 'volatile') {   // bursts into a ring of slow orbs
      const T = CONFIG.elite.traits.volatile, off = s.rng() * Math.PI * 2;
      for (let i = 0; i < T.orbs; i++) {
        const a = off + i / T.orbs * Math.PI * 2;
        s.hazards.push({ by: e.type, x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 6, vx: Math.cos(a) * T.speed, vy: Math.sin(a) * T.speed, r: T.r, dmg: Math.round(e.dmg * T.dmg), t: 0, life: T.life, dead: false });
      }
      addFx(s, { type: 'ring', x: e.x, y: e.y, r: 30, c: '#ff6e5e', t: 0, life: 0.5 });
      s.events.push('burst');
    }
  }
  if (ENEMIES[e.type].raise) crumbleRaised(s, e);
  if (ENEMIES[e.type].stove) stoveSpill(s, e);   // Печь-погорелица broken up: what she has eaten comes out baked
  if (ENEMIES[e.type].mime && e.state === 'mime') mimeBurst(s, e);   // Передразница felled in the dance: she bursts all the same
  if (e.trait === 'burr') burrShed(s, e);
  if (ENEMIES[e.type].howl) packLost(s, e);   // Седая волчица: her pack scatters
  if (ENEMIES[e.type].toss) serpDrop(s, e);   // Жница: her sickle in the air drops where it is
  const tame = ENEMIES[e.type].rides && rideDown(s, e);   // Шальной ковёр shot down with its riders on
  if (e.state === 'horn') s.events.push('hornstop');   // Мёртвый дозорный cut down mid-blast: nobody comes
  if (e.chain != null && !e.split && !s.enemies.some(o => o !== e && !o.dead && o.chain === e.chain)) s.chainsClean = (s.chainsClean || 0) + 1;   // a многоног cut down from the head, never in two
  if (ENEMIES[e.type].song && (e.state === 'wake' || e.state === 'sing')) {   // Поющий лик broken before its song was done
    s.songsCut = (s.songsCut || 0) + 1;
    if (e.state === 'wake') s.songsNipped = (s.songsNipped || 0) + 1;   // not a note sung
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: 26, c: '#ffd36a', t: 0, life: 0.45 });
    s.events.push('songcut');
    if (!s.enemies.some(o => o !== e && !o.dead && o.state === 'sing' && ENEMIES[o.type].song)) s.events.push('songhush');
  }
  if (e.huskHp > 0) huskOff(s, e, 0);   // Элита-матрёшка: felled in one of her shells without a blow on it
  if (e.burnT > 0) spreadFire(s, e);
  if (ENEMIES[e.type].final) { winRun(s, e); return; }
  const marked = e.marked;
  if (marked) markFell(s, e);
  if (!e.restless && !e.baked) dropGem(s, e.x, e.y, (s.alarmOn ? e.xp * CONFIG.alarm.xp : e.xp) * (marked ? 1 + CONFIG.hero.mark.xp : 1));   // Знак ловчего: twice the crystals; «Неупокоенные»: a shade leaves none
  const eat = ENEMIES[e.type].eat;
  if (eat && e.belly > 0) {   // Рудоед bursts: all he swallowed comes back, and more, scattered round him
    const tot = e.belly * eat.back, n = Math.min(8, Math.max(2, Math.ceil(e.belly / 3)));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + s.rng(), d = 6 + s.rng() * 10;
      dropGem(s, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.8, tot / n).spat = true;   // no other glutton will touch these
    }
    s.gemsBack = (s.gemsBack || 0) + tot;
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: 26, c: '#93d2ff', t: 0, life: 0.45 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; addFx(s, { type: 'spark', x: e.x, y: e.y - 3, vx: Math.cos(a) * 55, vy: Math.sin(a) * 40 - 30, c: ['#93d2ff', '#8af06c', '#ff6e5e', '#b4a6ee'][k % 4], t: 0, life: 0.5 }); }
    s.events.push('gemburst');
  }
  const sp = ENEMIES[e.type].split, fr = ENEMIES[e.type].frost, bu = ENEMIES[e.type].burn;
  if (fr) s.hazards.push({ kind: 'frost', x: e.x, y: e.y + 2, vx: 0, vy: 0, r: fr.r, dmg: 0, t: 0, life: fr.life, slow: fr.slow });
  if (bu && !e.baked) s.hazards.push({ kind: 'ember', x: e.x, y: e.y + 2, vx: 0, vy: 0, r: bu.r, dmg: bu.dmg, t: 0, life: bu.life, seed: s.rng(), by: e.type });
  if (sp) for (let i = 0; i < sp.n; i++) {
    const a = (i / sp.n) * Math.PI * 2 + s.rng(), c = spawnEnemy(s, sp.into, e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3);
    c.kbx = Math.cos(a) * 140; c.kby = Math.sin(a) * 140; c.flash = 0.15;
  }
  const mi = ENEMIES[e.type].mimic;
  if (mi) {   // the false lantern spills its gold
    for (let i = 0; i < mi.coins; i++) {
      const a = (i / mi.coins) * Math.PI * 2 + s.rng();
      s.pickups.push({ kind: 'coin', x: e.x + Math.cos(a) * 7, y: e.y + Math.sin(a) * 7, v: mi.coin[0] + Math.floor(s.rng() * (mi.coin[1] - mi.coin[0] + 1)) });
    }
    propFind(s, e.x, e.y - 4);   // and whatever the lantern it pretended to be would have held
    s.mimicsDown = (s.mimicsDown || 0) + 1;
  }
  if (ENEMIES[e.type].thief) {   // the hoard spills out
    const T = CONFIG.thief;
    for (let i = 0; i < T.coins; i++) {
      const a = (i / T.coins) * Math.PI * 2 + s.rng();
      s.pickups.push({ kind: 'coin', x: e.x + Math.cos(a) * 7, y: e.y + Math.sin(a) * 7, v: T.coin[0] + Math.floor(s.rng() * (T.coin[1] - T.coin[0] + 1)) });
    }
    s.thievesCaught++;
    s.events.push('thiefdown');
  }
  const G = CONFIG.gold;
  if (e.boss || e.elite) s.pickups.push({ kind: 'coin', x: e.x + 8, y: e.y + 4, v: e.boss ? G.boss : G.elite });
  else if (s.rng() < G.coinChance) s.pickups.push({ kind: 'coin', x: e.x + 3, y: e.y, v: G.coinMin + Math.floor(s.rng() * (G.coinMax - G.coinMin + 1)) });
  if (e.boss || e.elite) {
    s.pickups.push(e.boss ? { kind: 'chest', big: true, x: e.x, y: e.y } : { kind: 'chest', x: e.x, y: e.y });   // a guardian's is the big one
    s.events.push(e.boss ? 'bossdown' : 'elitedown');
    if (e.elite && !e.boss && hasOmen(s, 'hunt')) huntTrophy(s, e);
    if (e.trait === 'glutton' && e.meals > 0) gluttonSpill(s, e);   // Ненасытная элита: what it swallowed spills out
    if (e.trait === 'door') doorFall(s, e);   // Элита-привратница: her doors slam after her
    if (e.trait === 'matry') matryFall(s, e);   // Элита-матрёшка: the last of her
    if (e.trait === 'tabor') taborFall(s, e);   // Элита с бубном: the crowd loses the time
    if (e.trait === 'leech' && e.sipXp > 0) leechSpill(s, e);   // Элита-пиявка: what it drank spills out, and more
    if (e.boss) { s.bossKills++; markRun(s, 'down'); }
  } else if (s.rng() < CONFIG.potionChance * chMod(s, 'potions', 1, (a, v) => a * v)) {
    s.pickups.push({ kind: 'potion', x: e.x, y: e.y });
  } else if (s.rng() < CONFIG.magnetChance) {
    s.pickups.push({ kind: 'magnet', x: e.x, y: e.y });
  }
  const apart = ENEMIES[e.type].plates && helmFall(s, e);   // Ржавый латник: falls apart, his helmet rolls aside
  if (!tame && !e.baked) addFx(s, { type: 'die', how: e.swallowed ? 'sink' : undefined, apart: apart || undefined, x: e.x, y: e.y, sprite: mi ? mimicSprite(s) : e.spr || ENEMIES[e.type].sprite, flip: s.hero.x < e.x, t: 0, life: e.boss ? 0.8 : e.swallowed ? 0.4 : 0.3, elite: e.elite || undefined });   // a funnel's catch goes under
  if (e.elite) addFx(s, { type: 'crown', x: e.x, y: e.y, sprite: e.spr || ENEMIES[e.type].sprite, trait: e.trait, t: 0, life: 0.9 });   // its crown pops off
  addFx(s, { type: 'puff', x: e.x, y: e.y + e.r * 0.6, r: e.r * (e.boss ? 2.5 : 1.4), t: 0, life: e.boss ? 0.7 : 0.4 });
  if (e.boss) {   // a guardian falls: light breaks out of it in its own colour, and the screen flashes
    addFx(s, { type: 'fall', x: e.x, y: e.y, c: (ENEMIES[e.type].slam || {}).ring || '#ffd27a', t: 0, life: 1.4 });
    addFx(s, { type: 'flash', c: '255,246,220', t: 0, life: 0.08 });
  }
  const col = ENEMY_BLOOD[e.type] || '#fff';
  for (let i = 0; i < (e.boss ? 24 : 5); i++) {
    const a = s.rng() * Math.PI * 2, v = 20 + s.rng() * 50;
    addFx(s, { type: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, c: col, t: 0, life: 0.4 + s.rng() * 0.3 });
  }
  const pw = chMod(s, 'powder', 0, (a, v) => Math.max(a, v));   // Пороховая ночь: some of the fallen leave a lit charge
  if (pw > 0 && !e.boss && !e.swallowed && s.rng() < pw) s.hazards.push({ kind: 'powder', x: e.x, y: e.y, vx: 0, vy: 0, r: CONFIG.powder.r, dmg: 0, t: 0, life: CONFIG.powder.fuse });
  if (e.restless) s.restlessDown++;   // «Неупокоенные»: a shade laid to rest for good
  else if (!apart && s.challenges.length && !s.won && restlessOn(s) && restlessOk(e) && s.rng() < CONFIG.restless.chance) restlessQueue(s, e);
  s.events.push('kill');
}

// Beating the Dusk Lord: dawn breaks, every remaining foe fades, bonus gold.
function winRun(s, lord) {
  const again = s.won;   // in Вечная ночь the Lord comes back; beating him again clears the field but the night goes on
  s.won = true;
  if (again) s.lordsDown++;
  addGold(s, CONFIG.finale.gold);
  clearHazards(s, s.hero.x, s.hero.y, 1e9);
  s.risers = []; s.helms = [];
  for (const e of s.enemies) {
    if (e === lord || e.dead) continue;
    e.dead = true;
    if (Math.abs(e.x - s.hero.x) < s.view.w && Math.abs(e.y - s.hero.y) < s.view.h)
      addFx(s, { type: 'die', how: 'fade', x: e.x, y: e.y, sprite: ENEMIES[e.type].mimic ? mimicSprite(s) : ENEMIES[e.type].sprite, flip: s.hero.x < e.x, t: 0, life: 0.6 });
  }
  addFx(s, { type: 'die', x: lord.x, y: lord.y, sprite: ENEMIES[lord.type].sprite, flip: s.hero.x < lord.x, t: 0, life: 1.2 });
  addFx(s, { type: 'ring', x: lord.x, y: lord.y, r: 120, c: '#ffe48a', t: 0, life: 1.2 });
  for (let i = 0; i < 40; i++) {
    const a = s.rng() * Math.PI * 2, v = 30 + s.rng() * 90;
    addFx(s, { type: 'spark', x: lord.x, y: lord.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: i % 2 ? '#ffe48a' : '#c58cff', t: 0, life: 0.8 + s.rng() * 0.6 });
  }
  s.events.push(again ? 'lorddown' : 'victory'); markRun(s, 'lorddown');
}

// Вечная ночь: after the win the player may stay. The night turns crimson, swarms, elites and guardians
// come back, everything keeps growing on the same curves, and the Lord returns every CONFIG.endless.lordEvery.
function enterEndless(s) {
  if (!s.won || s.endless) return false;
  s.endless = true; s.over = false; s.endlessFrom = s.t;
  s.nextSwarm = s.t + CONFIG.endless.swarmIn; s.nextElite = s.t + CONFIG.endless.eliteIn;
  s.nextBoss = s.t + CONFIG.endless.bossIn; s.nextLord = s.t + CONFIG.endless.lordEvery;
  s.events.push('endless');
  return true;
}

const ENEMY_BLOOD = { stove: '#c8674a', mime: '#b9d4ff', castle: '#b8ae98', carpet: '#e0b04a', convict: '#c9bfa6', brooder: '#ff7a24', bloater: '#ff8a3a', emberEgg: '#ff9a40', ringer: '#9a72e8', blower: '#d8b06a', kikimora: '#6f7a3e', beaver: '#8a5a34', bannerman: '#f6f0e1', shieldman: '#bfe8ff', slime: '#7be37f', bat: '#b07cff', skeleton: '#f6f0e1', wraith: '#9fe8ff', troll: '#9aa85a', golem: '#b8b8c8',
  ooze: '#c58cff', shaman: '#8fd16a', boar: '#b07a4a', frostling: '#e6f2ff', wolf: '#c0c8de', wisp: '#9fe8ff', icegolem: '#b9efff',
  cinder: '#ffa030', beetle: '#ff7a24', imp: '#d24434', ashgolem: '#ffb24a', magpie: '#e8eef8',
  mudling: '#8a9a4a', gnat: '#c8c8a0', toad: '#9ac45a', drowned: '#7aa890', boggolem: '#6a8a3a',
  rootling: '#b88a5c', sandling: '#d0aa6e', scorpion: '#c0a040', sandgolem: '#e0b870', vole: '#9a7a5a', goose: '#f4f0e4', locust: '#a8c850', rook: '#3a3440', sheafman: '#e0c060', strawgolem: '#e8c870', shardling: '#c8a8ff', gemeater: '#93d2ff', miner: '#f6f0e1', crystalgolem: '#c8a8ff', rat: '#8a6a5a', archer: '#f6f0e1', armored: '#c8b8a0', irongolem: '#c8d0e4', necro: '#9dff6a', worm: '#ff7a24', yeti: '#dde7f6', angler: '#4a7462', mimic: '#ffd27a' };

// ---------- weapons ----------

// Дух-волк: each wolf picks an enemy within `range` of the hero, the ones closest to the hero first (no two on one prey),
// runs it down and bites every `cd` seconds; the evolved pack's bites also tear at whoever stands close.
// Прыжок: a wolf whose prey is `min`..`max` away springs onto it over `t` s (it homes on the prey in the air) and
// the landing hits everyone within `r` for `dmg` × a bite; then it waits `cd` s (Песочные часы shorten it)
const WOLF = { leap: { min: 18, max: 60, t: 0.26, cd: 2.2, r: 13, dmg: 1.5, kb: 70 } };
function familiarAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, n = ws.count, leash = ws.range;
  w.pets = w.pets || [];
  while (w.pets.length < n) w.pets.push({ x: h.x - h.facing * 8, y: h.y + 4, cd: 0.25 * w.pets.length, tgt: 0, face: h.facing, bite: 0, run: false });
  if (w.pets.length > n) w.pets.length = n;
  const taken = new Set();
  for (let i = 0; i < n; i++) {
    const p = w.pets[i];
    if (p.cd > 0) p.cd -= dt;
    if (p.bite > 0) p.bite -= dt;
    if (p.lcd > 0) p.lcd -= dt;
    if (p.leap) { leapStep(s, p, ws, dt); if (p.leap) { taken.add(p.leap.id); continue; } }
    if (Math.hypot(p.x - h.x, p.y - h.y) > leash * 3) { p.x = h.x - h.facing * 8; p.y = h.y + 4; p.tgt = 0; }   // lost: back at heel
    let t = p.tgt ? s.enemies.find(e => e.id === p.tgt && !e.dead && !e.under && !e.sleep) : null;
    if (t && (taken.has(t.id) || Math.hypot(t.x - h.x, t.y - h.y) > leash * 1.3)) t = null;
    if (!t) {
      let bd = 1e9;
      for (const e of s.enemies) {
        if (e.dead || e.under || e.sleep || taken.has(e.id) || e.riseT > 0) continue;
        const dh = Math.hypot(e.x - h.x, e.y - h.y);
        if (dh > leash) continue;
        const d = dh + Math.hypot(e.x - p.x, e.y - p.y) * 0.35;   // guard the hero first, then what is close at paw
        if (d < bd) { bd = d; t = e; }
      }
      p.tgt = t ? t.id : 0;
    }
    let gx, gy, spd = ws.speed;
    if (t) { taken.add(t.id); gx = t.x; gy = t.y; }
    else {   // nothing to hunt: trot at the hero's side
      const a = (i / n) * Math.PI * 2 + s.t * 0.5;
      gx = h.x - h.facing * 10 + Math.cos(a) * 7; gy = h.y + 5 + Math.sin(a) * 4;
    }
    const dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy) || 1, reach = t ? t.r + 3 : 1.5;
    const L = WOLF.leap;
    if (t && !(p.lcd > 0) && d >= L.min && d <= L.max) {   // spring onto the prey
      p.leap = { id: t.id, k: 0, x0: p.x, y0: p.y, tx: t.x, ty: t.y };
      p.face = dx > 0 ? 1 : -1; p.run = true;
      s.events.push('leap');
      continue;
    }
    p.run = d > reach;
    if (p.run) {
      const m = Math.min(d - reach * 0.6, spd * dt);
      p.x += dx / d * m; p.y += dy / d * m;
      if (Math.abs(dx) > 0.5) p.face = dx > 0 ? 1 : -1;
    }
    if (t && d <= reach + 1.5 && p.cd <= 0) {
      p.cd = ws.cd * st.cd; p.bite = 0.16;
      const dmg = ws.dmg * (1 + st.petMight);   // Хозяйка стаи: wolves bite harder
      damageEnemy(s, t, dmg, dx / d, dy / d, 55);
      if (ws.cleave) forEnemiesNear(s, t.x, t.y, ws.cleave * st.area, e => {
        if (e === t) return;
        const q = Math.hypot(e.x - t.x, e.y - t.y) || 1;
        damageEnemy(s, e, dmg * 0.6, (e.x - t.x) / q, (e.y - t.y) / q, 30);
      });
      s.events.push('bite');
    }
  }
}

// Пчелиный рой: the bees hover round the hero on a loose ring, each on its own wobble. One whose cooldown is up darts
// at the foe nearest to it within `range` of the hero (two never on one), stings it and flies back to the ring; the
// evolved hive's sting leaps on to `hop` more foes within `hopR` first. A bee left far behind is back at once.
// No rng: the wobble and the order come from the bee's index and the clock
const BEES = { follow: 9, reach: 2.5, kb: 18, lost: 3, rise: 6 };
function beePos(s, ws, i, n) {   // where bee i hangs on the ring now
  const h = s.hero, a = (i / n) * Math.PI * 2 + s.t * 1.3, R = ws.ring * (1 + 0.22 * Math.sin(s.t * 2.3 + i * 1.7));
  return [h.x + Math.cos(a) * R, h.y - BEES.rise + Math.sin(a) * R * 0.6 + Math.sin(s.t * 3.1 + i * 2.3) * 2];
}
function beesAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, n = ws.count, range = ws.range * st.area;
  w.motes = w.motes || [];
  while (w.motes.length < n) { const [x, y] = beePos(s, ws, w.motes.length, n); w.motes.push({ x, y, st: 'ring', cd: 0.2 + 0.25 * w.motes.length, tgt: 0, hops: 0, hit: [], face: 1 }); }
  if (w.motes.length > n) w.motes.length = n;
  const taken = new Set();
  for (const m of w.motes) if (m.st === 'go' && m.tgt) taken.add(m.tgt);
  for (let i = 0; i < n; i++) {
    const m = w.motes[i];
    if (Math.hypot(m.x - h.x, m.y - h.y) > range * BEES.lost) { [m.x, m.y] = beePos(s, ws, i, n); m.st = 'ring'; m.tgt = 0; }
    if (m.st === 'ring') {
      const [gx, gy] = beePos(s, ws, i, n), k = Math.min(1, BEES.follow * dt);
      m.x += (gx - m.x) * k; m.y += (gy - m.y) * k;
      if ((m.cd -= dt) > 0) continue;
      let t = null, bd = 1e9;
      for (const e of s.enemies) {
        if (e.dead || e.under || e.sleep || e.riseT > 0 || taken.has(e.id)) continue;
        if (Math.hypot(e.x - h.x, e.y - h.y) > range) continue;
        const d = Math.hypot(e.x - m.x, e.y - m.y);
        if (d < bd) { bd = d; t = e; }
      }
      if (!t) { m.cd = 0.1; continue; }
      m.st = 'go'; m.tgt = t.id; m.hops = (ws.hop || 0) + (st.beeHop || 0); m.hit = []; taken.add(t.id);
      s.events.push('beego');
    }
    if (m.st === 'go') {
      const t = s.enemies.find(e => e.id === m.tgt && !e.dead && !e.under);
      if (!t) { m.st = 'back'; m.tgt = 0; continue; }
      const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy) || 1, step = ws.speed * dt;
      if (Math.abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
      if (d > t.r + BEES.reach + step) { m.x += dx / d * step; m.y += dy / d * step; continue; }
      m.x = t.x - dx / d * (t.r + 1); m.y = t.y - dy / d * (t.r + 1);
      damageEnemy(s, t, ws.dmg, dx / d, dy / d, BEES.kb);
      m.hit.push(t.id); s.beeStings++;
      addFx(s, { type: 'bsting', x: m.x, y: m.y, t: 0, life: 0.25, evo: !!ws.alarm });
      s.events.push('bsting');
      let next = null;
      if (m.hops > 0) {   // the evolved sting leaps on to the nearest foe it has not struck yet
        let nd = 1e9;
        for (const e of s.enemies) {
          if (e.dead || e.under || e.sleep || e.riseT > 0 || m.hit.includes(e.id) || taken.has(e.id)) continue;
          const q = Math.hypot(e.x - t.x, e.y - t.y);
          if (q <= ws.hopR * st.area && q < nd) { nd = q; next = e; }
        }
      }
      if (next) { m.hops--; m.tgt = next.id; taken.add(next.id); s.beeHops++; }
      else { m.st = 'back'; m.tgt = 0; }
      continue;
    }
    if (m.st === 'back') {
      const [gx, gy] = beePos(s, ws, i, n), dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) || 1, step = ws.speed * dt;
      if (Math.abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
      if (d > step + 1) { m.x += dx / d * step; m.y += dy / d * step; }
      else { m.x = gx; m.y = gy; m.st = 'ring'; m.cd = ws.cd * st.cd; }
    }
  }
}

// a wolf in mid-leap: it flies on an arc towards its prey (following it if it moves) and lands with a blow
function leapStep(s, p, ws, dt) {
  const L = WOLF.leap, J = p.leap, st = s.stats;
  const t = s.enemies.find(e => e.id === J.id && !e.dead);
  if (t) { J.tx = t.x; J.ty = t.y; }   // a prey that died mid-leap: land where it was
  J.k = Math.min(1, J.k + dt / L.t);
  const k = J.k, q = 1 - (1 - k) * (1 - k);   // fast off the ground, settling at the end
  p.x = J.x0 + (J.tx - J.x0) * q; p.y = J.y0 + (J.ty - J.y0) * q;
  p.hop = Math.sin(Math.PI * k) * 10;
  if (Math.abs(J.tx - J.x0) > 0.5) p.face = J.tx > J.x0 ? 1 : -1;
  if (k < 1) return;
  p.leap = null; p.hop = 0; p.run = false; p.bite = 0.16;
  p.lcd = L.cd * st.cd; p.cd = Math.min(p.cd, ws.cd * st.cd * 0.5);
  if (t) p.tgt = t.id;
  const dmg = ws.dmg * (1 + st.petMight) * L.dmg, R = L.r * st.area;
  forEnemiesNear(s, p.x, p.y, R, e => {
    if (e.sleep || e.under) return;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg, dx / d, dy / d, L.kb);
  });
  addFx(s, { type: 'pounce', x: p.x, y: p.y, r: R, moon: !!ws.cleave, t: 0, life: 0.34 });
  s.events.push('pounce');
}

// Aimed weapons pick from the foes the player can see (the view, and a sliver past its edge where a foe is half in).
// They aimed at the whole circle round the view: on a narrow phone screen that reaches far past its sides, so a bolt
// flew off at nothing to be seen while a foe came on in plain sight, and the crowd was shot down before it showed up
const AIM_EDGE = 8;
function inSight(s, e) { return Math.abs(e.x - s.hero.x) <= s.view.w / 2 + AIM_EDGE && Math.abs(e.y - s.hero.y) <= s.view.h / 2 + AIM_EDGE; }
function nearestEnemies(s, n) {
  const h = s.hero, list = [];
  for (const e of s.enemies) {
    if (e.dead || e.under || e.sleep || e.thrall || e.calm || !inSight(s, e)) continue;   // a worm under the ash, a false lantern asleep, one under the pipe's spell (it fights for the hero), a calm elk
    list.push([Math.hypot(e.x - h.x, e.y - h.y), e]);
  }
  list.sort((a, b) => a[0] - b[0]);
  return list.slice(0, n).map(p => p[1]);
}

// Перламутровая раковина: the shot that would wound the hero glances off (with the shell's chance) and flies straight
// back at whoever shot it (the foe nearest to where it was shot from), or back the way it came; no wound. Returns whether it did
function shellTurn(s, z) {
  const S = CONFIG.hero.shell, lv = s.stats.shell;
  if (s.rng() >= S.chance + S.chancePer * lv) return false;
  s.shellTurned++;
  pearlBack(s, z, (S.dmg + S.dmgPer * lv) * s.stats.might);
  return true;
}
// a foe's shot turned back as a pearl: straight at the nearest foe to where it came from (no homing: it went to the
// nearest foe to the hero, a slime, rather than the shooter), else back the way it came. `src`: the weapon credited
function pearlBack(s, z, dmg, src) {
  const S = CONFIG.hero.shell;
  z.dead = true;
  const t = nearestTo(s, z.x - z.vx * z.t, z.y - z.vy * z.t, S.seek), a = t ? Math.atan2(t.y - z.y, t.x - z.x) : Math.atan2(-z.vy, -z.vx);
  s.projectiles.push({ kind: 'gale', pearl: true, x: z.x, y: z.y, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, dmg,
    pierce: 1, r: 3, life: 1.2, hit: new Set(), kb: 40, ...(src ? { src } : {}) });
  addFx(s, { type: 'glance', x: z.x, y: z.y, a, t: 0, life: 0.35 });
  s.events.push('glance');
}
// Ветряной оберег: a foe's shot in flight (a plain one: arrows, fire, quills, orbs; not a ground patch or a rolling snowball)
const flyingShot = z => !z.dead && !z.kind && (z.vx || z.vy);
// Туманная вуаль: how fast a plain shot flies this step (1 outside the mist round the hero); the first time it is in the
// mist it is marked and counted
function veilK(s, z) {
  if (!(z.vx || z.vy)) return 1;
  const C = CONFIG.hero.veil, L = s.stats.veil, R = (C.r + C.rPer * L) * s.stats.area + z.r, dx = z.x - s.hero.x, dy = z.y - s.hero.y;
  if (dx * dx + dy * dy >= R * R) return 1;
  if (!z.veiled) { z.veiled = true; s.veilShots++; s.events.push('veil'); }
  return 1 - (C.slow + C.slowPer * L);
}
const GUST_FADE = 0.12;   // s the ring lingers at its full size after it has run out (no new blows then)

function gustAct(s, w, ws, dt) {   // a ring of wind runs out from the hero: blows the foes' shots away, strikes and pushes each foe once
  const h = s.hero, g = w.gust;
  w.cd -= dt;
  if (g) {
    g.t += dt;
    if (g.t >= ws.dur + GUST_FADE) { w.gust = null; return; }
    if (g.t > ws.dur) return;
    const rr = g.R * Math.min(1, g.t / ws.dur);
    forEnemiesNear(s, h.x, h.y, rr, e => {
      if (g.hit.has(e.id)) return;
      g.hit.add(e.id);
      const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
      damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, ws.kb);
    });
    if (s.stats.gustGather > 0) for (const gm of s.gems) {   // Мельник: the wind carries the crystals it passes over to him
      if (gm.mag) continue;
      const dx = gm.x - h.x, dy = gm.y - h.y;
      if (dx * dx + dy * dy < rr * rr) { gm.mag = true; gm.age = 0; s.gathered++; }
    }
    for (const z of s.hazards) {
      if (!flyingShot(z)) continue;
      const dx = z.x - h.x, dy = z.y - h.y, rz = rr + z.r;
      if (dx * dx + dy * dy > rz * rz) continue;
      z.dead = true; s.blown++; s.events.push('blowoff');
      addFx(s, { type: 'blown', x: z.x, y: z.y, vx: dx, vy: dy, t: 0, life: 0.3 });
      const back = (ws.reflect || 0) + (s.stats.gustBack || 0);
      if (back > 0) {   // Око бури (and Мельник's own wind): the shot flies back, at the nearest foe
        const t = nearestTo(s, z.x, z.y, 140), a = t ? Math.atan2(t.y - z.y, t.x - z.x) : Math.atan2(dy, dx);
        s.projectiles.push({ kind: 'gale', x: z.x, y: z.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, dmg: back, pierce: 1, r: 3, life: 1.2,
          hit: new Set(), kb: 40, homing: 1, seek: 0 });
      }
    }
    return;
  }
  if (w.cd > 0) return;
  const R = ws.r * s.stats.area;
  if (!nearestTo(s, h.x, h.y, R) && !s.hazards.some(z => flyingShot(z) && Math.hypot(z.x - h.x, z.y - h.y) < R * 1.6)) { w.cd = 0.1; return; }
  w.cd = ws.cd * s.stats.cd;
  w.gust = { t: 0, R, hit: new Set() };
  s.events.push('gust');
}

// Цепной кистень: each ball flies on its chain like a real flail. Seen from the hero, a drive (`drive` a second) keeps it
// running round him at spin × len; the chain is slack inside its length and stops it there (the ball's pull outward is
// taken up, `give` of it bounced back in). The hero's own steps drag it, and the ball keeps the speed it has, so when he
// starts, stops, turns or dashes it swings out and whips round. A strike hurts by the ball's speed over the ground
// against its speed round a still hero (`lo` to `hi` of the damage and the push); a foe is struck again no sooner than
// `rehit` s. Balls after the first are drawn (`share`) toward their even part of the circle. `lift`: how high it flies
// over the ground (for the look). `wrath`: Цепь возмездия's rage after a wound, for `t` s. Кочевница (st.flailRun):
// what speed adds to the blow counts (1 + flailRun) times, and the cap rises by `run` a step of it
const FLAIL = { drive: 6, give: 0.2, lo: 0.6, hi: 1.6, run: 0.6, rehit: 0.45, share: 0.8, lift: 3, wrath: { t: 3, spin: 1.5, len: 1.25, dmg: 1.5 } };
function flailAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, W = FLAIL.wrath, n = Math.max(1, ws.count);
  if (ws.wrath) {   // Цепь возмездия: a fresh wound sets the balls raging
    const hurt = h.hurt > 0;
    if (hurt && !w.wasHurt) { w.rage = W.t; s.events.push('flailrage'); }
    w.wasHurt = hurt;
    if (w.rage > 0) w.rage = Math.max(0, w.rage - dt);
  }
  const rage = w.rage > 0, L = (ws.len + st.flailLen) * st.area * (rage ? W.len : 1), om = ws.spin / st.cd * (rage ? W.spin : 1), vt = om * L;
  if (w.hx === undefined || Math.hypot(h.x - w.hx, h.y - w.hy) > 30) { w.balls = null; w.hx = h.x; w.hy = h.y; }   // a jump: afresh
  const hvx = (h.x - w.hx) / dt, hvy = (h.y - w.hy) / dt;
  if (!w.balls) w.balls = [];
  if (!w.hit) w.hit = new Map();
  const a0 = w.balls.length ? Math.atan2(w.balls[0].y - h.y, w.balls[0].x - h.x) : 0;
  while (w.balls.length < n) {   // a new ball comes in on its share of the circle
    const a = a0 + w.balls.length / n * Math.PI * 2;
    w.balls.push({ x: h.x + Math.cos(a) * L, y: h.y + Math.sin(a) * L, vx: hvx - Math.sin(a) * vt, vy: hvy + Math.cos(a) * vt, f: 1 });
  }
  if (w.balls.length > n) w.balls.length = n;
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const b = w.balls[i];
    let dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy) || 1;
    const tx = -dy / d, ty = dx / d;   // the way round
    let want = vt;
    if (i > 0) {   // keep to its share of the circle behind the first ball
      let e = a0 + i / n * Math.PI * 2 - Math.atan2(dy, dx);
      e = Math.atan2(Math.sin(e), Math.cos(e));
      want *= 1 + FLAIL.share * Math.max(-0.5, Math.min(0.5, e));
    }
    const rvx = b.vx - hvx, rvy = b.vy - hvy, rt = rvx * tx + rvy * ty, k = Math.min(1, FLAIL.drive * dt);
    b.vx += tx * (want - rt) * k; b.vy += ty * (want - rt) * k;
    b.x += b.vx * dt; b.y += b.vy * dt;
    dx = b.x - h.x; dy = b.y - h.y; d = Math.hypot(dx, dy) || 1;
    if (d > L) {   // the chain goes taut
      const ux = dx / d, uy = dy / d, out = (b.vx - hvx) * ux + (b.vy - hvy) * uy;
      b.x = h.x + ux * L; b.y = h.y + uy * L;
      if (out > 0) { b.vx -= ux * out * (1 + FLAIL.give); b.vy -= uy * out * (1 + FLAIL.give); }
    }
    const sp = Math.hypot(b.vx, b.vy), raw = sp / (vt || 1), run = st.flailRun, f = b.f = Math.max(FLAIL.lo, Math.min(FLAIL.hi + FLAIL.run * run, raw > 1 ? 1 + (raw - 1) * (1 + run) : raw)), kx = sp ? b.vx / sp : 0, ky = sp ? b.vy / sp : 0;
    forEnemiesNear(s, b.x, b.y, ws.r * st.area, e => {
      if ((w.hit.get(e.id) || 0) > s.t) return;
      w.hit.set(e.id, s.t + FLAIL.rehit);
      const ex = e.x - h.x, ey = e.y - h.y, ed = Math.hypot(ex, ey) || 1, px = kx + ex / ed * 0.6, py = ky + ey / ed * 0.6, pd = Math.hypot(px, py) || 1;
      damageEnemy(s, e, ws.dmg * f * (rage ? W.dmg : 1), px / pd, py / pd, ws.kb * f);
      hits++;
      if (f >= 1.2 && !(b.fxT > s.t)) { b.fxT = s.t + 0.12; addFx(s, { type: 'flailhit', x: b.x, y: b.y, vx: kx, vy: ky, big: f, rage, t: 0, life: 0.3 }); }
    });
  }
  if (hits) { s.flailHits += hits; s.events.push(rage ? 'flailhitr' : 'flailhit'); }
  w.turn = (w.turn || 0) + om * dt;
  if (w.turn >= Math.PI * 2) { w.turn -= Math.PI * 2; s.events.push('flailswish'); }
  if (s.t >= (w.hitClean || 0)) { for (const [id, t] of w.hit) if (t <= s.t) w.hit.delete(id); w.hitClean = s.t + 2; }
  w.hx = h.x; w.hy = h.y;
}

// Воздушный змей: each kite flies on its string as in a steady wind. Its base heading turns at `turn` a second toward the
// nearest foe within `reach` × the string, and the kite goes out to `over` past that foe (no nearer than `near` of the
// string, no further than all of it); with nobody near, it trails behind the running hero at `trail` of the string, and
// over a standing hero the wind carries it round at `still` rad/s. Kites after the first fly fanned `fan` apart, and each
// sways `sway` either side at `swayF` rad/s, so the string sweeps across the crowd. The kite drifts toward its place at
// `follow` a second and never flies further out than its string. A foe within `line` of the string (from `from` of the
// way out, past the hand and the hero's own feet, to the kite) or within `r` of the kite is cut: `dmg`, pushed `kb`
// straight away from the hero, and not cut again by that weapon for `rehit` s (× the cooldown stat). `fear` (Драконий
// змей): the cut foe takes fright for that long, as from Страшная личина (dreadable, then rests `CONFIG.hero.dread.rest`)
const KITE = { follow: 3, turn: 3, still: 0.9, sway: 0.9, swayF: 2, fan: 0.75, reach: 1.35, over: 12, near: 0.45, trail: 0.8, r: 7, line: 3.5, from: 0.15, lift: 6, fxGap: 0.08 };
function kiteAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, n = Math.max(1, ws.count), L = ws.len * st.area * (1 + (st.kiteLen || 0));   // Летунья: longer strings
  if (!w.hit) w.hit = new Map();
  if (w.ang === undefined) w.ang = Math.atan2(-h.dirY, -h.dirX);
  if (!(w.far >= 0)) w.far = L * KITE.trail;
  const tgt = nearestTo(s, h.x, h.y, L * KITE.reach);
  let want = null, far = L * KITE.trail;
  if (tgt) { want = Math.atan2(tgt.y - h.y, tgt.x - h.x); far = Math.max(L * KITE.near, Math.min(L, Math.hypot(tgt.x - h.x, tgt.y - h.y) + KITE.over)); }
  else if (h.moving) want = Math.atan2(-h.dirY, -h.dirX);   // towed: out the way he came
  if (want !== null) {
    let e = want - w.ang;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    w.ang += e * Math.min(1, KITE.turn * dt);
  } else w.ang += KITE.still * dt;   // standing alone: the wind takes it round
  w.far += (far - w.far) * Math.min(1, KITE.follow * dt);
  const R = Math.min(L, w.far);
  const place = i => {
    const a = w.ang + (i - (n - 1) / 2) * KITE.fan + Math.sin(s.t * KITE.swayF + i * 1.7) * KITE.sway;
    return [h.x + Math.cos(a) * R, h.y + Math.sin(a) * R];
  };
  if (!w.kites || w.hx === undefined || Math.hypot(h.x - w.hx, h.y - w.hy) > 30) {   // new, or the hero jumped: up in its place
    w.kites = [];
  }
  while (w.kites.length < n) { const [x, y] = place(w.kites.length); w.kites.push({ x, y, fxT: 0 }); }
  if (w.kites.length > n) w.kites.length = n;
  let cuts = 0;
  for (let i = 0; i < n; i++) {
    const k = w.kites[i], [px, py] = place(i), f = Math.min(1, KITE.follow * dt);
    k.x += (px - k.x) * f; k.y += (py - k.y) * f;
    let dx = k.x - h.x, dy = k.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (d > L) { k.x = h.x + dx / d * L; k.y = h.y + dy / d * L; dx = k.x - h.x; dy = k.y - h.y; d = L; }
    const ux = dx / d, uy = dy / d, a0 = d * KITE.from;
    forEnemiesNear(s, h.x + dx * 0.6, h.y + dy * 0.6, d * 0.42 + KITE.r, e => {
      if (e.dead || (w.hit.get(e.id) || 0) > s.t) return;
      const ex = e.x - h.x, ey = e.y - h.y, along = ex * ux + ey * uy, across = Math.abs(ex * uy - ey * ux);
      const onKite = Math.hypot(e.x - k.x, e.y - k.y) < KITE.r + e.r, onLine = along > a0 && along < d && across < KITE.line + e.r;
      if (!onKite && !onLine) return;
      w.hit.set(e.id, s.t + ws.rehit * st.cd);
      const ed = Math.hypot(ex, ey) || 1;
      damageEnemy(s, e, ws.dmg, ex / ed, ey / ed, ws.kb);
      cuts++;
      if (st.kiteSlow > 0 && !e.dead && !e.boss && !e.prop) { e.slowT = Math.max(e.slowT || 0, st.kiteSlow); e.slowBy = 'kite'; s.kiteSlowed++; }   // Летунья: the cut one is slowed
      if (ws.fear && !e.dead && !(e.fearT > 0) && !((e.dreadAt || 0) > s.t) && dreadable(e, ENEMIES[e.type])) {
        e.fearT = ws.fear; e.dreadAt = s.t + ws.fear + CONFIG.hero.dread.rest; s.kiteFrights++;
        addFx(s, { type: 'fright', x: e.x, y: e.y, r: e.r, foe: e.id, t: 0, life: 0.5 });
        if (!(s.t - s.frightCue < 0.25)) { s.frightCue = s.t; s.events.push('fright'); }
      }
      if (!(k.fxT > s.t)) {   // a spark where it bit: on the kite, or the point of the string over the foe
        k.fxT = s.t + KITE.fxGap;
        const cx = onKite ? k.x : h.x + ux * Math.min(d, Math.max(a0, along)), cy = onKite ? k.y : h.y + uy * Math.min(d, Math.max(a0, along));
        addFx(s, { type: 'kitecut', x: cx, y: cy, vx: -uy, vy: ux, dragon: !!ws.fear, t: 0, life: 0.28 });
      }
    });
  }
  if (cuts) { s.kiteCuts += cuts; s.events.push('kitecut'); }
  if (s.t >= (w.hitClean || 0)) { for (const [id, t] of w.hit) if (t <= s.t) w.hit.delete(id); w.hitClean = s.t + 2; }
  w.hx = h.x; w.hy = h.y;
}

// Частокол: a stake is a post `r` thick at its foot. Stakes of one row stand in order (`i`), so two standing side by side
// make a wall between them: a foe's feet (a circle `e.r` × 0.6) are set back out of the stake or the wall between two,
// along the way out, and it slides along the row to its end. A stake comes up `lag` s after the one before it and blocks
// from then on. At most `rows` rows stand: a new one pulls up the oldest. A stake wounds a pressing foe through its
// weapon's damage (`dmgSrc` the weapon); `fxGap` s apart at most it throws chips. In its last `sink` s it sinks back.
// A row comes up no nearer the hero than `near`; Калёный острог's arc spans no more than `arc` radians. Порубежник's
// second row goes under a walker at least `twinGap` beyond the first row's end from the first one's (`rows` doubles)
const STAKE = { r: 2.5, lag: 0.05, rows: 4, sink: 0.35, fxGap: 0.12, burstFx: 0.3, near: 10, arc: 3.5, twinGap: 8 };
function stakesAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, fy = h.y + CONFIG.bog.foot;
  w.cd -= dt;
  if (w.cd > 0) return;
  if (h.fly) { w.cd = 0.1; return; }   // not from the air
  let tgt = null, td = ws.reach * st.area;   // the nearest walker: the stakes come up in its way
  forEnemiesNear(s, h.x, fy, td, e => {
    const def = ENEMIES[e.type];
    if (e.dead || e.prop || e.sleep || e.under || e.boss || e.illusion || def.float || def.wobble || def.ghost || def.dive) return;
    const d = Math.hypot(e.x - h.x, e.y + e.r * 0.6 - fy);
    if (d < td) { td = d; tgt = e; }
  });
  if (!tgt && !h.moving) { w.cd = 0.1; return; }   // nobody near and standing: wait
  w.cd = ws.cd * st.cd;
  let ux = -h.dirX, uy = -h.dirY, D = ws.back * st.area;   // nobody near: behind him, the way he came
  if (tgt && td > 0) { ux = (tgt.x - h.x) / td; uy = (tgt.y + tgt.r * 0.6 - fy) / td; D = Math.max(STAKE.near, td); }   // up through its feet
  const n = Math.max(1, Math.round(ws.count) + (st.stakeMore || 0)), gap = ws.gap * st.area;   // Порубежник: more stakes a row
  stakePlant(s, w, ws, ux, uy, D, n, gap);
  if (st.stakeTwin > 0 && tgt) {   // Порубежник: a second row under the nearest walker the first row doesn't reach
    const tx = tgt.x, ty = tgt.y + tgt.r * 0.6, clear = n * gap / 2 + STAKE.twinGap;
    let t2 = null, d2 = ws.reach * st.area;
    forEnemiesNear(s, h.x, fy, d2, e => {
      const def = ENEMIES[e.type];
      if (e === tgt || e.dead || e.prop || e.sleep || e.under || e.boss || e.illusion || def.float || def.wobble || def.ghost || def.dive) return;
      const ey = e.y + e.r * 0.6;
      if (Math.hypot(e.x - tx, ey - ty) < clear) return;
      const d = Math.hypot(e.x - h.x, ey - fy);
      if (d < d2) { d2 = d; t2 = e; }
    });
    if (t2 && d2 > 0) { stakePlant(s, w, ws, (t2.x - h.x) / d2, (t2.y + t2.r * 0.6 - fy) / d2, Math.max(STAKE.near, d2), n, gap); s.stakeTwins++; }
  }
  const keep = STAKE.rows * (1 + (st.stakeTwin > 0 ? 1 : 0));
  if (s.stakes[0].row <= s.stakeN - keep) s.stakes = s.stakes.filter(k => k.row > s.stakeN - keep);
  s.events.push('stakeup');
}
// one row of `n` stakes `gap` apart, `D` out from the hero's feet along (ux, uy), square across that way (Калёный
// острог's: on an arc round him)
function stakePlant(s, w, ws, ux, uy, D, n, gap) {
  const h = s.hero, st = s.stats, fy = h.y + CONFIG.bog.foot, row = ++s.stakeN, a0 = Math.atan2(uy, ux), da = Math.min(gap / D, STAKE.arc / Math.max(1, n - 1));
  for (let i = 0; i < n; i++) {
    const o = i - (n - 1) / 2, a = a0 + o * da, kx = ws.arc ? Math.cos(a) : ux, ky = ws.arc ? Math.sin(a) : uy;   // which way is out
    const x = ws.arc ? h.x + kx * D : h.x + ux * D - uy * o * gap;
    const y = ws.arc ? fy + ky * D : fy + uy * D + ux * o * gap;
    s.stakes.push({ row, i, x, y, t: -i * STAKE.lag, life: ws.life * st.dur, hp: ws.wear, wear: ws.wear, dmg: ws.dmg, rehit: ws.rehit * st.cd, kb: ws.kb,
      src: w.id, hot: !!ws.arc, splinter: ws.splinter || 0, burst: (ws.burst || 0) * st.area, rise: ws.rise || 1, ux: kx, uy: ky, up: false, lean: kx < 0 ? -1 : 1, seed: s.rng(), fxAt: 0, dead: false });
  }
  s.stakeRows++;
}
// their time: a stake that has stood its `life` is gone, and so is a broken one
function stakeSystem(s, dt) {
  let gone = false;
  for (const k of s.stakes) {
    if (k.dead) { gone = true; continue; }
    k.t += dt;
    if (k.t >= k.life) { k.dead = true; gone = true; }
    else if (!k.up && k.t >= 0) stakeRise(s, k);
  }
  if (gone) s.stakes = s.stakes.filter(k => !k.dead);
}
// a stake bursts up: every walker standing on it is run through (`rise` × its damage) and thrown out on the far side
// of the row from the hero
function stakeRise(s, k) {
  k.up = true;
  const src = s.dmgSrc; s.dmgSrc = k.src;
  forEnemiesNear(s, k.x, k.y, STAKE.r + 16, e => {
    const def = ENEMIES[e.type];
    if (e.dead || e.prop || e.sleep || e.under || e.boss || e.illusion || def.float || def.wobble || def.ghost || def.dive) return;
    const foot = e.r * 0.6, R = STAKE.r + foot, fx = e.x - k.x, fy = e.y + foot - k.y;
    if (fx * fx + fy * fy >= R * R) return;
    const along = fx * k.ux + fy * k.uy;
    if (along < R) { e.x += k.ux * (R - along); e.y += k.uy * (R - along); }
    e.stakeAt = s.t + k.rehit; s.stakeRisen++;
    if (e.stakeRow !== k.row) { e.stakeRow = k.row; s.stakeFoes++; }
    damageEnemy(s, e, k.dmg * k.rise, k.ux, k.uy, k.kb * 2);
  });
  s.dmgSrc = src;
}
// one foe against the stakes: set back out of the nearest it overlaps (a post, or the wall between two side by side),
// wounded by that stake now and then. A guardian or the Lord doesn't stop: the stake under his feet breaks
function stakePush(s, e) {
  const S = s.stakes, foot = e.r * 0.6, R = STAKE.r + foot;
  let hit = null;
  for (let j = 0; j < S.length; j++) {
    const a = S[j];
    if (a.dead || a.t < 0) continue;
    const b = S[j + 1], wall = b && b.row === a.row && b.i === a.i + 1 && !b.dead && b.t >= 0;
    const fx = e.x, fy = e.y + foot, ex = wall ? b.x - a.x : 0, ey = wall ? b.y - a.y : 0, L2 = ex * ex + ey * ey;
    const u = L2 > 1e-9 ? Math.max(0, Math.min(1, ((fx - a.x) * ex + (fy - a.y) * ey) / L2)) : 0;
    const px = a.x + ex * u, py = a.y + ey * u, dx = fx - px, dy = fy - py, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) continue;
    const k = wall && u > 0.5 ? b : a;
    if (e.boss) { stakeBreak(s, k, true); continue; }
    const d = Math.sqrt(d2);
    let nx, ny;
    if (d > 1e-6) { nx = dx / d; ny = dy / d; }
    else { const h = s.hero; nx = wall ? -ey : 1; ny = wall ? ex : 0; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if ((h.x - px) * nx + (h.y + CONFIG.bog.foot - py) * ny > 0) { nx = -nx; ny = -ny; } }   // right on it: out on the far side from the hero
    e.x = px + nx * R; e.y = py + ny * R - foot;
    if (e.kbx * nx + e.kby * ny < 0) { e.kbx = 0; e.kby = 0; }   // a blow that would knock it through spends itself on the stakes
    hit = { k, nx, ny };
  }
  if (!hit || e.boss) return false;
  const k = hit.k;
  if (e.stakeRow !== k.row) { e.stakeRow = k.row; s.stakeFoes++; }
  if (s.t < (e.stakeAt || 0) || k.dead) return true;
  e.stakeAt = s.t + k.rehit;
  const src = s.dmgSrc; s.dmgSrc = k.src;
  damageEnemy(s, e, k.dmg, hit.nx, hit.ny, k.kb);
  s.dmgSrc = src;
  s.stakeHits++;
  if (s.t >= k.fxAt) { k.fxAt = s.t + STAKE.fxGap; addFx(s, { type: 'stakehit', x: k.x + hit.nx * STAKE.r, y: k.y + hit.ny * STAKE.r, fire: k.hot, t: 0, life: 0.3 }); s.events.push('stakehit'); }
  if (--k.hp <= 0) stakeBreak(s, k, false);
  return true;
}
// a stake breaks: chips fly, and a red-hot one (Калёный острог) bursts, wounding all round it
function stakeBreak(s, k, trod) {
  if (k.dead) return;
  k.dead = true; s.stakeBroken++; if (trod) s.stakeTrod++;
  addFx(s, { type: 'stakebreak', x: k.x, y: k.y, fire: k.hot, side: k.lean, seed: k.seed, t: 0, life: 0.5 });
  s.events.push('stakebreak');
  if (!k.splinter) return;
  const src = s.dmgSrc; s.dmgSrc = k.src;
  forEnemiesNear(s, k.x, k.y, k.burst + 8, e => {
    if (e.dead || e.prop || e.sleep || e.under) return;
    const dx = e.x - k.x, dy = e.y + e.r * 0.6 - k.y, d = Math.hypot(dx, dy);
    if (d > k.burst + e.r * 0.6) return;
    damageEnemy(s, e, k.dmg * k.splinter, dx / (d || 1), dy / (d || 1), k.kb * 2);
    s.stakeSplint++;
  });
  s.dmgSrc = src;
  addFx(s, { type: 'splinters', x: k.x, y: k.y, r: k.burst, seed: k.seed, t: 0, life: STAKE.burstFx });
  s.events.push('splinter');
}

// Сумеречный омут: `open` s to open fully; at the rim it drags `edge` of its pull, an elite `elite` of it; the burst throws
// the foes out `kb`; `picks`: at most this many foes are weighed as the spot to open on
const WELL = { open: 0.25, edge: 0.45, elite: 0.5, kb: 50, picks: 24, healMax: 3 };   // `healMax`: the most Перевозчица mends a burst
// where a pool opens: on a foe on screen within `range` of the hero with the most others within reach of it (the nearer
// of two alike), not on a pool already open (`avoid`)
function wellSpot(s, R, range, avoid) {
  const h = s.hero, cand = [];
  for (const e of s.enemies) {
    if (e.dead || e.under || e.sleep || e.prop || !inSight(s, e)) continue;
    const dx = e.x - h.x, dy = e.y - h.y;
    if (dx * dx + dy * dy > range * range || avoid.some(p => Math.hypot(p.x - e.x, p.y - e.y) < R * 1.2)) continue;
    cand.push(e);
  }
  const step = Math.max(1, Math.ceil(cand.length / WELL.picks));
  let best = null, bn = -1, bd = 0;
  for (let i = 0; i < cand.length; i += step) {
    const e = cand[i], d = Math.hypot(e.x - h.x, e.y - h.y);
    let n = 0;
    forEnemiesNear(s, e.x, e.y, R * 0.8, o => { if (!o.prop && !o.sleep) n++; });
    if (n > bn || (n === bn && d < bd)) { best = e; bn = n; bd = d; }
  }
  return best;
}
function wellAct(s, w, ws, dt) {
  const st = s.stats;
  if (!w.wells) w.wells = [];
  for (let i = w.wells.length - 1; i >= 0; i--) {
    const p = w.wells[i], k = Math.min(1, (p.t += dt) / WELL.open);
    if (p.t >= p.life) {   // it closes: a burst on everyone in it
      let caught = 0;
      forEnemiesNear(s, p.x, p.y, p.R, e => {
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        damageEnemy(s, e, ws.burst, dx / d, dy / d, WELL.kb);
        if (e.prop) return;
        caught++;
        if (st.wellSlow > 0 && !e.dead) { e.slowT = Math.max(e.slowT || 0, st.wellSlow); e.slowBy = 'dusk'; }   // Перевозчица: wet through, they wade
      });
      if (st.wellHeal > 0 && caught) {   // Перевозчица: the dark water gives back a little
        const h = s.hero, hp0 = h.hp;
        h.hp = Math.min(h.maxHp, h.hp + Math.min(WELL.healMax, caught * st.wellHeal));
        if (h.hp > hp0) { s.wellHealed += h.hp - hp0; if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 }); }
      }
      if (ws.gems) for (const g of s.gems) if (!g.mag && Math.hypot(g.x - p.x, g.y - p.y) < p.R * 1.2) { g.mag = true; g.age = 0; s.abyssGems++; }   // Бездна
      addFx(s, { type: 'wellburst', x: p.x, y: p.y, r: p.R, t: 0, life: 0.45, deep: !!ws.gems, seed: Math.floor(s.rng() * 1e6) });
      s.events.push('wellburst');
      w.wells.splice(i, 1);
      continue;
    }
    forEnemiesNear(s, p.x, p.y, p.R, e => {   // the pull
      if (e.prop || e.sleep || e.boss || ENEMIES[e.type].song) return;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
      if (d < 1.5) return;
      const v = ws.pull * k * (WELL.edge + (1 - WELL.edge) * Math.max(0, 1 - d / p.R)) * (e.elite ? WELL.elite : 1);
      const m = Math.min(v * dt, d - 1);
      e.x += dx / d * m; e.y += dy / d * m;
    });
    if ((p.tick -= dt) <= 0) {   // the sting, a scorch like the holy flame's: it adds to the number over the foe
      p.tick += ws.tick;
      s.softHit = true;
      forEnemiesNear(s, p.x, p.y, p.R, e => damageEnemy(s, e, ws.dmg, 0, 0, 0));
      s.softHit = false;
    }
  }
  if ((w.cd -= dt) > 0) return;
  const R = ws.r * st.area, n0 = w.wells.length;
  for (let i = 0; i < ws.count; i++) {
    const e = wellSpot(s, R, ws.range, w.wells);
    if (!e) break;
    w.wells.push({ x: e.x, y: e.y, R, t: 0, life: ws.life * st.dur, tick: ws.tick, spin: i % 2 ? -1 : 1 });
  }
  if (w.wells.length === n0) { w.cd = 0.2; return; }
  w.cd = ws.cd * st.cd;
  s.wellsOpened += w.wells.length - n0;
  s.events.push('wellopen');
}

// Жадная лоза: each shoot {id, k, tick, sips, rest, fall, x, y} holds one foe by its id. `k` grows 0 → 1 as it reaches
// out, then it drinks every tick; let go, it withers back (`fall`) and grows again after `rest`. The hero heals from a
// cup that refills at `cap` a second, so many shoots drink harder but heal no faster than that
const VINE = { hold: 0.3, fall: 0.3, num: 2, first: 0.1, hand: [3, -2] };
function vineOk(e) { return !e.dead && !e.prop && !e.sleep && !e.under && !e.blink && !(e.riseT > 0); }
function vinePick(s, x, y, R, held) {
  let best = null, bd = Infinity;
  for (const free of [true, false]) {   // a free foe first; a big one may take a second shoot when nobody else is near
    forEnemiesNear(s, x, y, R, e => {
      if (!vineOk(e) || free && held.has(e.id)) return;
      const d = Math.hypot(e.x - x, e.y - y) - (e.marked ? 1e3 : 0);   // Знак ловчего's quarry first
      if (d < bd) { bd = d; best = e; }
    });
    if (best) return best;
  }
  return null;
}
function vineAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, R = ws.range * st.area, snap = ws.snap * st.area;
  const hx = h.x + h.facing * VINE.hand[0], hy = h.y + VINE.hand[1];
  if (!w.vines) w.vines = [];
  while (w.vines.length < ws.count) w.vines.push({ id: 0, k: 0, tick: 0, sips: 0, rest: w.vines.length * 0.15, fall: 0, x: hx, y: hy });
  const cap = ws.cap * (1 + st.vineSip), jump = ws.jump || st.vineJump;   // Травница: drinks more, leaps on
  w.cup = Math.min(cap, (w.cup ?? cap) + cap * dt);
  const held = new Set();
  for (const v of w.vines) if (v.id) held.add(v.id);
  let sips = 0, heal = 0;
  for (const v of w.vines) {
    if (v.fall > 0) v.fall = Math.max(0, v.fall - dt);
    let e = v.id ? s.enemies.find(o => o.id === v.id) : null;
    if (v.id && (!e || !vineOk(e) || Math.hypot(e.x - hx, e.y - hy) > snap)) {   // it lets go: its foe fell, hid or tore free
      const fell = !e || e.dead;
      held.delete(v.id);
      if (e) { v.x = e.x; v.y = e.y; }
      v.id = 0; v.fall = VINE.fall; v.fk = v.k; v.sips = 0; v.k = 0;
      v.rest = fell && jump ? 0 : ws.rest;
      if (!fell) s.events.push('vinesnap');
      e = null;
    }
    if (!v.id) {
      if ((v.rest -= dt) > 0) continue;
      e = vinePick(s, hx, hy, R, held);
      if (!e) { v.rest = 0.2; continue; }
      v.id = e.id; v.k = v.fall > 0 && jump ? 0.5 : 0; v.tick = VINE.first; v.sips = 0; v.at = s.t;
      held.add(e.id); s.vineLatches++;
      s.events.push('vinelatch');
    }
    v.x = e.x; v.y = e.y;
    if (v.k < 1) { v.k = Math.min(1, v.k + dt / ws.grow); continue; }
    if (!e.boss) { e.slowT = Math.max(e.slowT || 0, VINE.hold); e.slowBy = 'vine'; }
    if ((v.tick -= dt) > 0) continue;
    v.tick += ws.tick * st.cd;
    const ramp = ws.ramp ? Math.min(ws.rampMax, 1 + ws.ramp * v.sips) : 1;
    v.sips++; v.sipT = s.t; sips++;
    const gain = h.hp > 0 ? Math.max(0, Math.min(ws.sip * (1 + st.vineSip), w.cup, h.maxHp - h.hp)) : 0;   // a fallen hero drinks nothing back (it held off his death)
    if (gain > 0) { h.hp += gain; w.cup -= gain; heal += gain; }
    s.softHit = true; damageEnemy(s, e, ws.dmg * ramp, 0, 0, 0); s.softHit = false;   // a sip: a scorch, its number adds up over the foe
  }
  if (!sips) return;
  s.vineSips += sips; s.vineHealed += heal;
  s.events.push('vinesip');
  if ((w.healed = (w.healed || 0) + heal) >= VINE.num) {   // the health it gave back floats up over the hero now and then
    addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.floor(w.healed), heal: true, t: 0, life: 0.7 });
    w.healed -= Math.floor(w.healed);
  }
}

// Зачарованные пузыри: how fast a bubble turns after its foe (rad/s); `near`: how far a small bubble of the evolved
// bubble looks for a foe of its own
const BUBBLE = { turn: 2.6, near: 90 };
// what a bubble can catch: a plain foe in the open, on its feet, no bigger than `big` (no crawler's part, no singing face)
const bubbleable = (o, big) => edible(o) && !o.state && !o.hurl && !(o.trapT > 0) && o.r <= big && !ENEMIES[o.type].chain && !ENEMIES[o.type].song;
function bubbleAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if ((w.cd -= dt) > 0) return;
  const R = ws.range * st.area, prey = nearestEnemies(s, ws.count + 6).filter(e => !e.prop && !e.bub && Math.hypot(e.x - h.x, e.y - h.y) < R);
  if (!prey.length) { w.cd = 0.15; return; }
  w.cd = ws.cd * st.cd;
  for (let i = 0; i < ws.count; i++) {
    const e = prey[i % prey.length], a = Math.atan2(e.y - h.y, e.x - h.x) + (i >= prey.length ? (i - prey.length + 1) * 0.6 * (i % 2 ? 1 : -1) : 0);
    bubbleBlow(s, h.x + Math.cos(a) * 4, h.y - 3 + Math.sin(a) * 4, a, e.id, {
      src: w.id, r: ws.r * st.area, life: ws.life, speed: ws.speed, dmg: ws.dmg, big: ws.big, hold: ws.hold * st.dur, tick: ws.tick, sq: ws.sq,
      daze: ws.daze, splash: ws.splash * st.area, spl: ws.spl, kids: ws.kids || 0, kidR: (ws.kidR || 0) * st.area, kidLife: ws.kidLife || 0, kidSpeed: ws.kidSpeed || 0, kidK: ws.kidK || 0,
      drift: st.bubbleDrift || 0 });   // Мыловарка: her captives float away
  }
  s.events.push('bubble');
}
function bubbleBlow(s, x, y, a, tgt, o) {
  s.bubbles.push({ ...o, small: !!o.small, x, y, vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, t: 0, tgt, seed: s.bubbleN++ % 64, ht: 0, tk: 0 });
}
// the bubbles in the air: steer after their foe, catch the first that touches one (a guardian, an elite, a big foe or a
// prop bursts it), fade away at the end of their life
function bubbleSystem(s, dt) {
  let gone = false;
  for (const b of s.bubbles) {
    if (b.dead) { gone = true; continue; }
    if ((b.t += dt) >= b.life) {
      b.dead = gone = true; s.bubbleFaded++;
      addFx(s, { type: 'bubblefade', x: b.x, y: b.y, r: b.r, t: 0, life: 0.3 });
      continue;
    }
    const e = b.tgt ? s.enemies.find(m => m.id === b.tgt) : null;
    if (e && !e.dead && !e.under && !e.bub) {
      const a = Math.atan2(b.vy, b.vx), da = ((Math.atan2(e.y - b.y, e.x - b.x) - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI, turn = BUBBLE.turn * dt;
      const na = a + Math.max(-turn, Math.min(turn, da));
      b.vx = Math.cos(na) * b.speed; b.vy = Math.sin(na) * b.speed;
    } else {   // its foe is gone or caught: it turns after the nearest free one near it
      let best = null, bd = BUBBLE.near;
      forEnemiesNear(s, b.x, b.y, BUBBLE.near, m => {
        if (m.dead || m.prop || m.sleep || m.blink || m.bub) return;
        const d = Math.hypot(m.x - b.x, m.y - b.y);
        if (d < bd) { bd = d; best = m; }
      });
      b.tgt = best ? best.id : 0;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    let hit = null, hd = Infinity;
    forEnemiesNear(s, b.x, b.y, b.r + 16, m => {
      if (m.dead || m.sleep || m.blink || m.bub) return;
      const d = Math.hypot(m.x - b.x, m.y - b.y);
      if (d < b.r + m.r && d < hd) { hd = d; hit = m; }
    });
    if (!hit) continue;
    b.dead = gone = true;
    if (bubbleable(hit, b.big)) {   // caught: it hangs in the bubble, out of the fight
      hit.bub = b; b.ht = 0; b.tk = b.tick; b.px = hit.x; b.py = hit.y; hit.kbx = hit.kby = 0; hit.slowT = 0;
      if (b.drift > 0) { const h = s.hero, dx = hit.x - h.x, dy = hit.y - h.y, d = Math.hypot(dx, dy) || 1; b.dx = dx / d; b.dy = dy / d; }   // Мыловарка: away from where she stands
      s.bubbleCaught++; s.events.push('bubcatch');
      addFx(s, { type: 'bubcatch', x: hit.x, y: hit.y, r: hit.r, t: 0, life: 0.3 });
    } else {   // too big, or not to be held: it bursts on it
      const src = s.dmgSrc; s.dmgSrc = b.src;
      damageEnemy(s, hit, b.dmg, b.vx / b.speed, b.vy / b.speed, 20); s.dmgSrc = src;
      s.bubbleBurst++; bubblePop(s, b.x, b.y, b, hit);
    }
  }
  if (gone) s.bubbles = s.bubbles.filter(b => !b.dead);
}
// a caught foe, in its step: it hangs where it was caught; every `tick` s the bubble squeezes it; after `hold` s (or
// at once once any blow has hit the bubble) it bursts and the foe drops dazed. Felled in it, it bursts too (killEnemy)
function bubbleHold(s, e, dt) {
  const B = e.bub;
  if (e.flash > 0) e.flash -= dt;
  if (B.drift > 0) { B.px += B.dx * B.drift * dt; B.py += B.dy * B.drift * dt; s.bubbleDrifted += B.drift * dt; }   // Мыловарка: it floats away from her
  e.x = B.px; e.y = B.py; e.kbx = e.kby = 0;
  B.ht += dt; s.bubbleHeld += dt;
  if (B.ht < B.hold && (B.tk -= dt) <= 0) {
    B.tk += B.tick;
    const src = s.dmgSrc; s.dmgSrc = B.src; s.bubSelf = true;
    damageEnemy(s, e, B.dmg * B.sq, 0, 0, 0);
    s.dmgSrc = src; s.bubSelf = false; s.bubbleSqueeze++;
    if (!e.bub) return;   // squeezed to death: it burst as it fell
  }
  if (B.ht < B.hold) return;
  e.bub = null; e.dazeT = B.daze;
  const src = s.dmgSrc; s.dmgSrc = B.src;
  damageEnemy(s, e, B.dmg, 0, 0, 0); s.dmgSrc = src;
  bubblePop(s, e.x, e.y, B, e);
}
// it bursts at (x, y): the splash wounds every plain foe near (not `e`, the one it held or burst on); the evolved
// bubble throws out its small bubbles
function bubblePop(s, x, y, B, e) {
  const src = s.dmgSrc, self = s.bubSelf; s.dmgSrc = B.src; s.bubSelf = false;   // its splash bursts the bubbles it reaches
  forEnemiesNear(s, x, y, B.splash + 14, m => {
    if (m === e || m.dead || m.prop || m.sleep || m.under || m.illusion || m.blink) return;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d >= B.splash + m.r) return;
    damageEnemy(s, m, B.dmg * B.spl, (m.x - x) / (d || 1), (m.y - y) / (d || 1), 20); s.bubbleSplash++;
  });
  s.dmgSrc = src; s.bubSelf = self;
  if (B.kids > 0) {
    const near = [];
    forEnemiesNear(s, x, y, BUBBLE.near, m => { if (m !== e && !m.prop && !m.sleep) near.push([Math.hypot(m.x - x, m.y - y), m]); });
    near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id);
    for (let i = 0; i < B.kids; i++) {
      const m = near[i] ? near[i][1] : null, a = m ? Math.atan2(m.y - y, m.x - x) : (i / B.kids + B.seed * 0.13) * Math.PI * 2;
      bubbleBlow(s, x + Math.cos(a) * 3, y + Math.sin(a) * 3, a, m ? m.id : 0, {
        src: B.src, r: B.kidR, life: B.kidLife, speed: B.kidSpeed, dmg: B.dmg * B.kidK, big: B.big, hold: B.hold * B.kidK, tick: B.tick, sq: B.sq,
        daze: B.daze, splash: B.splash * 0.6, spl: B.spl, kids: 0, kidR: 0, kidLife: 0, kidSpeed: 0, kidK: 0, drift: B.drift, small: true });
      s.bubbleKids++;
    }
  }
  addFx(s, { type: 'bubblepop', x, y, r: B.r, t: 0, life: 0.4, seed: B.seed });
  s.bubblePops++; s.events.push('bubpop');
}

// Аркан: what a noose may catch: a plain foe in the open, no bigger than `big`, on the ground or flying low (a bat, a
// wisp); not a ghost, nor one under the ground, high in the sky, on the hero, chained, singing or an egg
const lassoKind = d => !(d.burrow || d.dive || d.thief || d.latch || d.song || d.chain || d.egg || d.ghost);
const lassoable = (o, big) => edible(o) && !o.state && !o.hurl && !o.lasso && !(o.trapT > 0) && o.r <= big && lassoKind(ENEMIES[o.type]);
// the nearest such foes within reach are roped at once, one noose each; the foe is out of reach from then on (under) till it lands
// Гранёный венец: a crystal the hero picks up is queued in every crown he wears as `count` shards (+1 for a green one, +2
// for a red one), fanned `spread` apart round the way it came in (from the hero to where it was when he took it)
const CROWN = { lift: 11, drop: 0.12, kb: 20, r: 3, cone: 0.6 };   // `lift`: the crown over the hero's middle; a shard is drawn dropping from it to the foes' height over `drop` s;
// `cone`: how far it may turn off its way out towards a foe
function crownFeed(s, g) {
  const h = s.hero;
  for (const w of s.weapons) {
    if (WEAPONS[w.id].kind !== 'crown') continue;
    const ws = w.st, q = w.q || (w.q = []), tier = g.v >= 10 ? 2 : g.v >= 3 ? 1 : 0, n = ws.count + tier;
    const dx = g.x - h.x, dy = g.y - h.y, a = Math.hypot(dx, dy) > 0.5 ? Math.atan2(dy, dx) : (s.crownGems % 8) * Math.PI / 4;
    s.crownGems++;
    for (let i = 0; i < n; i++) {
      if (q.length >= ws.queue) { s.crownLost += n - i; break; }
      q.push({ a: a + (i - (n - 1) / 2) * ws.spread, tier });
    }
  }
}
// the shards leave the crown one every `gap` s (Песочные часы make it shorter), straight out for `range`, turned to a foe near
// that way if there is one
function crownAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if (st.crownSelf > 0 && !(w.q && w.q.length)) crownSelf(s, w, ws, dt);
  const q = w.q;
  if (!q || !q.length) { w.cd = Math.max(0, w.cd - dt); return; }
  w.cd -= dt;
  let shot = 0;
  const R = ws.range * st.area, aimed = new Set();
  while (q.length && w.cd <= 0) {
    const o = q.shift(), sp = ws.speed;
    let a = o.a, best = null, bd = 1e9;   // it turns to the nearest foe within `cone` of its way out, one not aimed at yet if it can
    forEnemiesNear(s, h.x, h.y, R, e => {
      if (e.prop || e.sleep || e.under) return;
      let da = Math.atan2(e.y - h.y, e.x - h.x) - o.a;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) > CROWN.cone) return;
      const d = Math.hypot(e.x - h.x, e.y - h.y) + (aimed.has(e.id) ? R : 0);
      if (d < bd) { bd = d; best = e; }
    });
    if (best) { a = Math.atan2(best.y - h.y, best.x - h.x); aimed.add(best.id); }
    const life = R / sp;   // (it flies at the height of the foes; it is drawn dropping from the crown at first)
    s.projectiles.push({ kind: 'shard', x: h.x, y: h.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: ws.dmg, pierce: ws.pierce,
      r: CROWN.r * st.area, life, life0: life, hit: new Set(), kb: CROWN.kb, tier: o.tier, home: ws.home || 0, split: st.crownSplit || 0, kid: 0 });
    w.cd += ws.gap * st.cd; s.crownShards++; shot++;
  }
  if (shot) s.events.push('crownshot');
}

// Княжна: while her crown holds no shards, it sends one out by itself every `crownSelf` s at the nearest foe in its reach
// (it waits, ready, while there is none)
function crownSelf(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  w.selfT = Math.min(st.crownSelf, (w.selfT || 0) + dt);
  if (w.selfT < st.crownSelf) return;
  const R = ws.range * st.area;
  let best = null, bd = R;
  forEnemiesNear(s, h.x, h.y, R, e => {
    if (e.prop || e.sleep || e.under) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d < bd) { bd = d; best = e; }
  });
  if (!best) return;
  w.selfT = 0; (w.q || (w.q = [])).push({ a: Math.atan2(best.y - h.y, best.x - h.x), tier: 0 }); s.crownSelfN++;
}
// Княжна: the shard that felled `e` bursts there into `split` smaller ones (CONFIG.hero.shatter), fanned either side of its
// way on; they stop in the first foe they meet and do not burst again
function crownShatter(s, p, e) {
  const C = CONFIG.hero.shatter, n = p.split, sp = Math.hypot(p.vx, p.vy) || 1, a0 = Math.atan2(p.vy, p.vx), life = p.life0 * C.life;
  for (let i = 0; i < n; i++) {
    const a = a0 + (n > 1 ? (i / (n - 1) * 2 - 1) * C.a : 0);
    s.projectiles.push({ kind: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: p.dmg * C.dmg, pierce: 1,
      r: p.r, life, life0: life, hit: new Set([e.id]), kb: p.kb, tier: p.tier, home: p.home, split: 0, kid: 1, src: p.src });
  }
  s.crownSplits += n;
  addFx(s, { type: 'shardburst', x: e.x, y: e.y - e.r * 0.5, tier: p.tier, t: 0, life: 0.3 });
  s.events.push('crownsplit');
}

function lassoAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if ((w.cd -= dt) > 0) return;
  const R = ws.reach * st.area, near = [];
  forEnemiesNear(s, h.x, h.y, R, e => {
    if (!lassoable(e, ws.big) || !inSight(s, e)) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d < R) near.push([d, e]);
  });
  if (!near.length) { w.cd = 0.15; return; }
  near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id);
  w.cd = ws.cd * st.cd;
  for (const [, e] of near.slice(0, ws.count)) {
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, mx = s.view.w / 2 - ws.edge, my = s.view.h / 2 - ws.edge;
    const x1 = h.x + Math.max(-mx, Math.min(mx, dx + dx / d * ws.toss)), y1 = h.y + Math.max(-my, Math.min(my, dy + dy / d * ws.toss));   // in sight
    e.lasso = { src: w.id, ph: 'pull', t: 0, x0: e.x, y0: e.y, x1, y1, dmg: ws.dmg, r: ws.r * st.area, flat: ws.flat,
      spl: ws.spl, daze: ws.daze, bind: (ws.bind || 0) * st.dur, pull: ws.pull, air: ws.air, seed: s.lassoN++ % 64,
      spin: st.lassoSpin || 0, toss: ws.toss, edge: ws.edge, a: 0, d: 0, dir: 0, hit: [] };   // Табунщик swings it round first
    e.under = true; e.kbx = e.kby = 0; e.slowT = 0; s.lassoCaught++;
  }
  s.events.push('lassogo');
}
// the rope flies out to it in `pull` s (it stands caught meanwhile), then it is swung up and flies `air` s out along the
// line from the hero to where it was caught, `toss` further on
function lassoFly(s, o, dt) {
  const L = o.lasso;
  if (o.flash > 0) o.flash -= dt;
  L.t += dt;
  if (L.ph === 'pull') {
    if (L.t < L.pull) return;
    if (L.spin > 0) {   // Табунщик: round himself first, one way or the other
      const h = s.hero;
      L.ph = 'spin'; L.t = 0; L.a = Math.atan2(o.y - h.y, o.x - h.x); L.d = Math.hypot(o.x - h.x, o.y - h.y); L.dir = L.seed % 2 ? -1 : 1;
      s.lassoSpins++; s.events.push('lassospin');
      return;
    }
    L.ph = 'air'; L.t = 0; L.x0 = o.x; L.y0 = o.y;
    s.events.push('lassothrow');
    return;
  }
  if (L.ph === 'spin') { lassoSpin(s, o, L); return; }
  const k = Math.min(1, L.t / L.air);
  o.x = L.x0 + (L.x1 - L.x0) * k; o.y = L.y0 + (L.y1 - L.y0) * k;
  if (k >= 1) lassoLand(s, o);
}
// Табунщик's swing: the foe goes once round him at CONFIG.hero.spin.r, drawn in from where it was caught; each foe it meets
// on the way is struck and knocked away from him, once a turn; at the end of the turn it is let go, flying on out from
// the circle the way it was going (`toss` beyond it, in sight)
function lassoSpin(s, o, L) {
  const h = s.hero, C = CONFIG.hero.spin, k = Math.min(1, L.t / L.spin), a = L.a + L.dir * k * Math.PI * 2;
  const rr = L.d + (C.r - L.d) * Math.min(1, L.t / C.grow), ux = Math.cos(a), uy = Math.sin(a);
  o.x = h.x + ux * rr; o.y = h.y + uy * rr;
  const src = s.dmgSrc; s.dmgSrc = L.src;
  forEnemiesNear(s, o.x, o.y, o.r + 24, m => {
    if (m === o || m.dead || m.prop || m.sleep || m.under || m.illusion || m.blink || L.hit.includes(m.id)) return;
    if (Math.hypot(m.x - o.x, m.y - o.y) >= o.r + m.r + C.pad) return;
    L.hit.push(m.id);
    const dx = m.x - h.x, dy = m.y - h.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, m, L.dmg * C.dmg, dx / d, dy / d, C.kb); s.lassoSwept++;
  });
  s.dmgSrc = src;
  if (k < 1) return;
  const mx = s.view.w / 2 - L.edge, my = s.view.h / 2 - L.edge;
  L.ph = 'air'; L.t = 0; L.x0 = o.x; L.y0 = o.y;
  L.x1 = h.x + Math.max(-mx, Math.min(mx, ux * (rr + L.toss))); L.y1 = h.y + Math.max(-my, Math.min(my, uy * (rr + L.toss)));
  s.events.push('lassothrow');
}
// it comes down: it takes the blow, and every foe in the ring round it takes `spl` of it and is knocked out of the ring;
// all are dazed (a guardian only wounded). Ловчий аркан: the thrown one lies bound (held as in the wolf trap's jaws)
function lassoLand(s, o) {
  const L = o.lasso, fx = o.x, fy = o.y;
  o.lasso = null; o.under = false; o.dazeT = Math.max(o.dazeT || 0, L.daze);
  const src = s.dmgSrc, k0 = s.kills, n0 = s.gems.length; s.dmgSrc = L.src;
  damageEnemy(s, o, L.dmg, 0, 0, 0); s.lassoHits++;
  if (L.bind > 0 && !o.dead) { o.trapT = Math.max(o.trapT || 0, L.bind); s.lassoBound++; }
  forEnemiesNear(s, fx, fy, L.r + 20, m => {
    if (m === o || m.dead || m.prop || m.sleep || m.under || m.illusion || m.blink) return;
    const ax = (m.x - fx) / L.r, ay = (m.y - fy) / (L.r * L.flat);
    if (ax * ax + ay * ay >= 1) return;
    const d = Math.hypot(m.x - fx, m.y - fy) || 1;
    damageEnemy(s, m, L.dmg * L.spl, (m.x - fx) / d, (m.y - fy) / d, 40); s.lassoSplash++;
    if (!m.dead && !m.boss) m.dazeT = Math.max(m.dazeT || 0, L.daze);
  });
  s.dmgSrc = src; s.lassoKills += s.kills - k0;
  for (let i = n0; i < s.gems.length; i++) { const g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.lassoGems++; } }   // the loot of the fallen comes back along the rope
  addFx(s, { type: 'lassoland', x: fx, y: fy, r: L.r, flat: L.flat, t: 0, life: 0.45, seed: L.seed });
  s.events.push('lassoland');
}

// Колдовская свирель: what the tune may take: a plain foe in the open, no bigger than `big`, not at a deed of its own (as
// for the noose), not under the spell already; `thrallFree`: one the spell-bound may go for
const thrallable = (o, big) => lassoable(o, big) && !o.thrall;
const thrallFree = o => !o.dead && !(o.huskHp > 0) && !(o.quiltN > 0) && !o.prop && !o.sleep && !o.under && !o.illusion && !o.thrall && !(o.riseT > 0) && !o.hurl && !o.lasso && !o.bub && !o.net && !o.pile && !o.blink;
const PIPE = { min: 26, scan: 0.25, daze: 0.5, kb: 25, reach: 1 };   // `min`: the slowest a spell-bound foe goes at its prey; `reach`: bite range past the two bodies
function pipeAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if ((w.cd -= dt) > 0) return;
  const R = ws.range * st.area, near = [];
  forEnemiesNear(s, h.x, h.y, R, e => {
    if (!thrallable(e, ws.big) || !inSight(s, e)) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d < R) near.push([d, e]);
  });
  if (!near.length) { w.cd = 0.15; return; }
  near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id);
  w.cd = ws.cd * st.cd; s.pipeN++;
  for (const [, e] of near.slice(0, ws.count)) {
    enthrall(s, e, w.id, ws, ws.spell * st.dur);
    addFx(s, { type: 'pipenote', x: h.x, y: h.y - 8, tx: e.x, ty: e.y - 8, t: 0, life: 0.4, seed: e.id % 7 });
  }
  s.events.push('pipe');
}
function enthrall(s, e, src, ws, t) {
  e.thrall = { src, t, dmg: ws.dmg, rate: ws.rate, seek: ws.seek, rush: ws.rush, big: ws.big, spread: ws.spread || 0, cap: ws.cap || 0, cd: 0, scan: 0, tid: 0, full: t };
  e.kbx = e.kby = 0; s.thralls++;
}
// under the spell: the nearest free foe within `seek` (looked for every PIPE.scan s) is its prey; it closes in and bites it
// every `rate` s; with no prey it stands. Its time out, it stands dazed
function thrallAct(s, e, dt, spd) {
  const T = e.thrall;
  if ((T.t -= dt) <= 0) {
    e.thrall = null; e.dazeT = Math.max(e.dazeT || 0, PIPE.daze);
    addFx(s, { type: 'thrallend', x: e.x, y: e.y - e.r - 4, t: 0, life: 0.5 });
    return [0, 0];
  }
  if (T.cd > 0) T.cd -= dt;
  if ((T.scan -= dt) <= 0) {
    T.scan = PIPE.scan;
    let best = T.seek, id = 0;
    forEnemiesNear(s, e.x, e.y, T.seek, o => {
      if (o === e || !thrallFree(o)) return;
      const q = Math.hypot(o.x - e.x, o.y - e.y) - o.r;
      if (q < best || q === best && o.id < id) { best = q; id = o.id; }
    });
    T.tid = id;
  }
  const o = T.tid ? s.enemies.find(m => m.id === T.tid) : null;
  if (!o || !thrallFree(o)) { T.tid = 0; return [0, 0]; }
  const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.cdx = dx / d; e.cdy = dy / d;
  if (d < e.r + o.r + PIPE.reach) {
    if (T.cd <= 0) {
      T.cd = T.rate;
      const src = s.dmgSrc, k0 = s.kills; s.dmgSrc = T.src;
      damageEnemy(s, o, T.dmg, dx / d, dy / d, PIPE.kb); s.thrallBites++; s.events.push('thrallbite');
      s.dmgSrc = src;
      addFx(s, { type: 'thrallbite', x: (e.x + o.x) / 2, y: (e.y + o.y) / 2 - 4, t: 0, life: 0.25 });
      if (s.kills > k0) {
        s.thrallKills++;
        if (s.stats.pipeFeed > 0 && T.t < T.full) { T.t = Math.min(T.full, T.t + s.stats.pipeFeed); s.pipeFed++; }   // Дударь: the kill feeds the spell
        if (T.spread) thrallPass(s, e, o);
      }
    }
    return [0, 0];
  }
  const v = spd > 0 ? Math.max(spd * T.rush, PIPE.min) : 0;
  return [dx / d * v, dy / d * v];
}
// Лисья свирель: the spell passes from the biter to the nearest plain foe by the one it bit to death
function thrallPass(s, e, o) {
  const T = e.thrall;
  if (s.enemies.filter(m => !m.dead && m.thrall).length >= T.cap) return;
  let best = null, bd = T.seek;
  forEnemiesNear(s, o.x, o.y, T.seek, m => {
    if (m === e || !thrallable(m, T.big)) return;
    const q = Math.hypot(m.x - o.x, m.y - o.y);
    if (q < bd || q === bd && best && m.id < best.id) { bd = q; best = m; }
  });
  if (!best) return;
  enthrall(s, best, T.src, T, Math.max(1, T.t));
  s.thrallPassed++;
  addFx(s, { type: 'pipenote', x: o.x, y: o.y - 8, tx: best.x, ty: best.y - 8, t: 0, life: 0.35, seed: best.id % 7 });
}

function nearestTo(s, x, y, r, skip, seen) {
  let best = null, bd = r;
  forEnemiesNear(s, x, y, r, e => {
    if (e.prop || e.sleep || e.thrall || e.calm || (skip && skip.has(e.id)) || (seen && !inSight(s, e))) return;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bd) { bd = d; best = e; }
  });
  return best;
}

function weaponSystem(s, dt0) {
  const h = s.hero, st = s.stats;
  for (const w of s.weapons) {
    const dt = w.eagerT > 0 ? dt0 * CONFIG.belt.rate : dt0;   // «Дырявый пояс»: rested on the ground, it works faster
    const ws = w.st, n0 = s.projectiles.length;
    s.dmgSrc = w.id;
    switch (WEAPONS[w.id].kind || w.id) {
      case 'bolt': {
        w.cd -= dt;
        if (w.cd > 0) break;
        const targets = nearestEnemies(s, ws.count);
        if (!targets.length) { w.cd = 0.1; break; }
        w.cd = ws.cd * st.cd;
        for (let i = 0; i < ws.count; i++) {
          const t = targets[i % targets.length];
          let a = Math.atan2(t.y - h.y, t.x - h.x);
          if (i >= targets.length) a += (s.rng() - 0.5) * 0.5;
          s.projectiles.push({ kind: 'bolt', x: h.x, y: h.y - 2, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed,
            dmg: ws.dmg, pierce: ws.pierce, r: (ws.homing ? 4 : 3) * st.area, life: ws.homing ? 2.2 : 1.6, hit: new Set(), kb: 40,
            homing: ws.homing || 0, star: !!ws.homing, seek: 0 });
        }
        s.events.push('shoot');
        break;
      }
      case 'axe': {
        w.cd -= dt;
        if (w.cd > 0) break;
        w.cd = ws.cd * st.cd;
        for (let i = 0; i < ws.count; i++) {
          const side = (i % 2 === 0 ? h.facing : -h.facing);
          s.projectiles.push({ kind: 'axe', x: h.x, y: h.y - 4,
            vx: side * (25 + i * 14 + s.rng() * 20), vy: -175 - s.rng() * 35, g: 330,
            dmg: ws.dmg, pierce: 99, r: 5 * st.area, life: 2.4, rot: 0, spin: side * 12, hit: new Set(), kb: 30 });
        }
        s.events.push('throw');
        break;
      }
      case 'lightning': {
        w.cd -= dt;
        if (w.cd > 0) break;
        const vis = s.enemies.filter(e => !e.dead && !e.under && !e.sleep && Math.abs(e.x - h.x) < s.view.w / 2 && Math.abs(e.y - h.y) < s.view.h / 2);
        if (!vis.length) { w.cd = 0.2; break; }
        w.cd = ws.cd * st.cd;
        for (let i = 0; i < ws.count && vis.length; i++) {
          const t = vis.splice(Math.floor(s.rng() * vis.length), 1)[0];
          const tx = t.x, ty = t.y;
          addFx(s, { type: 'zap', x: tx, y: ty, t: 0, life: 0.22, seed: Math.floor(s.rng() * 1e6) });
          const struck = new Set();
          forEnemiesNear(s, tx, ty, ws.splash * st.area, e => { struck.add(e.id); damageEnemy(s, e, ws.dmg, 0, 0, 0); });
          // evolved: the bolt jumps on to nearby enemies; Заклинатель бурь's bolts jump `zapChain` more times, and harder
          let fx = tx, fy = ty;
          const jumps = (ws.chain || 0) + (st.zapChain || 0), arc = Math.min(1, 0.7 + (st.zapArc || 0));
          for (let c = 0; c < jumps; c++) {
            let best = null, bd = 45;
            forEnemiesNear(s, fx, fy, 45, e => {
              if (e.prop || struck.has(e.id)) return;
              const d = Math.hypot(e.x - fx, e.y - fy);
              if (d < bd) { bd = d; best = e; }
            });
            if (!best) break;
            struck.add(best.id);
            addFx(s, { type: 'zap', x: best.x, y: best.y, fromX: fx, fromY: fy, t: 0, life: 0.22, seed: Math.floor(s.rng() * 1e6) });
            fx = best.x; fy = best.y;
            damageEnemy(s, best, ws.dmg * arc, 0, 0, 0);
          }
        }
        s.events.push('zap');
        break;
      }
      case 'orbit': {
        // Взмах: every so often the blades fling out to a wide ring and come back, cutting all the way
        const P = ORBIT.swing;
        const often = 1 + (st.bladeSwing || 0);   // Танцовщица клинков: the swing comes round twice as often
        if (w.swingT === undefined) w.swingT = P.first / often;
        let ext = 0;
        if (w.swing !== undefined && w.swing !== null) {
          w.swing += dt;
          const t = w.swing;
          ext = t < P.out ? Math.sin(t / P.out * Math.PI / 2) : Math.max(0, Math.cos((t - P.out) / P.back * Math.PI / 2));
          if (t >= P.out + P.back) { w.swing = null; w.swingT = Math.max(0.1, (P.every * st.cd + P.out + P.back) / often - P.out - P.back); ext = 0; }
        } else if ((w.swingT -= dt) <= 0) { w.swing = 0; s.events.push('bladeswing'); }
        w.ext = ext;
        const R0 = ws.radius * st.area, R1 = R0 * (1 + (ws.reach || P.reach) * ext);
        w.blades.length = 0;
        for (let i = 0; i < ws.count; i++) {   // every other blade flies out; the rest keep guarding the hero
          const a = s.t * ws.spin + (i / ws.count) * Math.PI * 2, R = i % 2 ? R1 : R0;
          const bx = h.x + Math.cos(a) * R, by = h.y + Math.sin(a) * R;
          w.blades.push({ x: bx, y: by, a, r: R });
          forEnemiesNear(s, bx, by, (ws.slow ? 8 : 6) * st.area, e => {
            if (e.orbitCd > 0) return;
            e.orbitCd = ws.hitCd;
            if (ws.slow) { e.slowT = ws.slow; e.slowBy = 'ice'; }
            const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
            damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, 90);
          });
        }
        break;
      }
      case 'familiar': familiarAct(s, w, ws, dt); break;
      case 'bees': beesAct(s, w, ws, dt); break;
      case 'spores': sporesAct(s, w, ws, dt); break;
      case 'souls': soulsAct(s, w, ws, dt); break;
      case 'thread': threadAct(s, w, ws, dt); break;
      case 'raven': ravenAct(s, w, ws, dt); break;
      case 'prism': prismAct(s, w, ws, dt); break;
      case 'idol': idolPlant(s, w, ws, dt); break;
      case 'trail': trailAct(s, w, ws); break;
      case 'aura': {
        w.radius = ws.radius * st.area;
        if (ws.flares > 0 && (w.flareT = (w.flareT ?? FLARE.first) - dt) <= 0) flareLash(s, w, ws);
        w.tick -= dt;
        if (w.tick > 0) break;
        w.tick = Math.max(0.15, ws.tick);
        let burned = 0;
        s.softHit = true;
        forEnemiesNear(s, h.x, h.y, w.radius, e => {
          const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
          damageEnemy(s, e, ws.dmg, (e.x - h.x) / d, (e.y - h.y) / d, 25);
          if (e.prop) return;
          burned++;
          if (ws.burn && !e.dead) { e.burnT = ws.burn; e.burnDmg = ws.dmg * BURN.k; e.burnSrc = w.id; }   // set alight
        });
        s.softHit = false;
        if (ws.heal && burned) h.hp = Math.min(h.maxHp, h.hp + ws.heal);
        break;
      }
      case 'spear': {
        w.cd -= dt;
        if (w.cd > 0) break;
        w.cd = ws.cd * st.cd;
        const base = Math.atan2(h.dirY, h.dirX), spread = ws.count > 3 ? 0.22 : 0.16;
        for (let i = 0; i < ws.count; i++) {
          const a = base + (i - (ws.count - 1) / 2) * spread;
          s.projectiles.push({ kind: 'spear', x: h.x, y: h.y - 3, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed,
            dmg: ws.dmg, pierce: 99, r: 4 * ws.size * st.area, life: 1.1, hit: new Set(), kb: 30, slow: ws.slow, size: ws.size });
        }
        s.events.push('shoot');
        break;
      }
      case 'thorns': {
        w.cd -= dt;
        if (w.cd > 0) break;
        const near = s.enemies.filter(e => !e.dead && !e.under && !e.sleep && Math.abs(e.x - h.x) < s.view.w * 0.45 && Math.abs(e.y - h.y) < s.view.h * 0.4);
        if (!near.length) { w.cd = 0.2; break; }
        w.cd = ws.cd * st.cd;
        // the first thicket grows under the closest foe, the rest among the next few
        const d2 = e => (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y);
        near.sort((a, b) => d2(a) - d2(b));
        for (let i = 0; i < ws.count && near.length; i++) {
          const t = near.splice(i === 0 ? 0 : Math.floor(s.rng() * Math.min(near.length, 10)), 1)[0];
          s.projectiles.push({ kind: 'thorn', x: t.x, y: t.y, vx: 0, vy: 0, dmg: ws.dmg, pierce: 1e9, r: ws.radius * st.area,
            life: ws.life * st.dur, maxLife: ws.life * st.dur, hitT: new Map(), kb: 0, root: 0.35, leech: ws.leech || 0, seed: s.rng() });   // Янтарная слеза: longer
        }
        s.events.push('thorns');
        break;
      }
      case 'sickle': {
        w.cd -= dt;
        if (w.cd > 0) break;
        w.cd = ws.cd * st.cd;
        // thrown at the nearest foe (or ahead), fanned out when there are several
        const t = nearestEnemies(s, 1)[0];
        const base = t ? Math.atan2(t.y - h.y, t.x - h.x) : Math.atan2(h.dirY, h.dirX), R = ws.range * st.area;
        for (let i = 0; i < ws.count; i++) {
          const a = base + (i - (ws.count - 1) / 2) * 0.55;
          s.projectiles.push({ kind: 'sickle', x: h.x, y: h.y - 3, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed,
            acc: ws.speed * ws.speed / (2 * R), vmax: ws.speed * 1.4, back: false, dmg: ws.dmg, pierce: 1e9,
            r: 5 * ws.size * st.area, life: 4, rot: 0, spin: 15, hitT: new Map(), kb: 35, big: ws.size > 1.2, vacuum: ws.vacuum || 0 });
        }
        s.events.push('sickle');
        break;
      }
      case 'disc': {   // Зеркальный диск: flung at the nearest foe (or ahead), fanned out when there are several
        w.cd -= dt;
        if (w.cd > 0) break;
        const t = nearestEnemies(s, 1)[0];
        if (!t) { w.cd = 0.1; break; }
        w.cd = ws.cd * st.cd;
        const base = Math.atan2(t.y - h.y, t.x - h.x), life = (ws.life + st.discLife) * st.dur;   // Скоморох's fly longer
        for (let i = 0; i < ws.count; i++) {
          const a = base + (i - (ws.count - 1) / 2) * DISC.fan;
          s.projectiles.push({ kind: 'disc', x: h.x, y: h.y - 3, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed, sp0: ws.speed,
            dmg: ws.dmg, dmg0: ws.dmg, edge: st.discEdge, pierce: 1e9, r: DISC.r * ws.size * st.area, life, maxLife: life, rot: 0, spin: 14 * (i % 2 ? -1 : 1), hitT: new Map(), kb: 30,
            glances: 0, flash: 0, mirror: ws.mirror || 0, pearl: !!ws.mirror, big: ws.size > 1.2 });
          s.discThrows++;
        }
        s.events.push('disc');
        break;
      }
      case 'hammer': {   // Боевой молот: raised for HAMMER.windup s, then brought down in front (and behind with count 2)
        w.cd -= dt;
        if (w.swing) {
          w.swing.t += dt;
          if (!w.swing.hit && w.swing.t >= HAMMER.windup) { w.swing.hit = true; hammerStrike(s, w, ws); }
          if (w.swing.t >= HAMMER.windup + HAMMER.hold) w.swing = null;
          break;
        }
        if (w.cd > 0) break;
        const t = nearestEnemies(s, 1)[0];
        if (!t || Math.hypot(t.x - h.x, t.y - h.y) > (ws.reach + ws.radius * HAMMER.shock.r) * st.area) { w.cd = 0.1; break; }   // within the wave's reach
        w.cd = ws.cd * st.cd;
        w.swing = { t: 0, a: Math.atan2(t.y - h.y, t.x - h.x), hit: false };
        s.events.push('hammerup');
        break;
      }
      case 'rune': {   // Руна-ловушка: traced at the hero's feet, never on top of another one
        w.cd -= dt;
        if (w.cd > 0) break;
        const mine = s.projectiles.filter(p => p.kind === 'rune' && p.src === w.id && p.life > 0);
        if (mine.some(p => Math.abs(p.x - h.x) < RUNE.gap && Math.abs(p.y - RUNE.dy - h.y) < RUNE.gap * 0.7)) { w.cd = 0.1; break; }   // standing still: one is enough
        w.cd = ws.cd * st.cd;
        if (mine.length >= ws.count) {   // the oldest one fades so the new one can be drawn
          const old = mine.reduce((a, b) => (a.born <= b.born ? a : b));
          old.life = 0; addFx(s, { type: 'runefade', x: old.x, y: old.y, gold: old.gold, t: 0, life: 0.35 });
        }
        s.projectiles.push({ kind: 'rune', x: h.x, y: h.y + RUNE.dy, vx: 0, vy: 0, dmg: ws.dmg * (1 + (st.runeMight || 0)), pierce: 1e9,   // Рунописец: his runes hit harder
          r: 0, R: ws.radius * st.area,
          life: ws.life * st.dur, maxLife: ws.life * st.dur, arm: ws.arm, armMax: ws.arm, charges: ws.charges, rearm: ws.rearm || 0, slow: ws.slow || 0,
          gold: !!WEAPONS[w.id].evolved, born: s.t, flash: 0, seed: s.rng() });
        s.events.push('rune');
        break;
      }
      case 'sling': {   // Праща: a stone at each of the nearest foes (stoneStep hops it on from one to the next; Пастушка's hop twice more)
        w.cd -= dt;
        if (w.cd > 0) break;
        const targets = nearestEnemies(s, ws.count);
        if (!targets.length) { w.cd = 0.1; break; }
        w.cd = ws.cd * st.cd;
        for (let i = 0; i < ws.count; i++) {
          const t = targets[i % targets.length], a = Math.atan2(t.y - h.y, t.x - h.x);
          s.projectiles.push({ kind: 'stone', x: h.x, y: h.y - 3, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed, speed: ws.speed, target: t,
            dmg: ws.dmg, r: 2.5, life: 2, bounces: ws.bounces + st.slingHops, hop: ws.hop * st.area, ramp: ws.ramp || 0, hit: new Set(), pierce: 1e9, kb: 30,
            lucky: !!WEAPONS[w.id].evolved, rot: 0 });
        }
        s.events.push('sling');
        break;
      }
      case 'gust': gustAct(s, w, ws, dt); break;
      case 'well': wellAct(s, w, ws, dt); break;
      case 'flail': flailAct(s, w, ws, dt); break;
      case 'kite': kiteAct(s, w, ws, dt); break;
      case 'stakes': stakesAct(s, w, ws, dt); break;
      case 'bubble': bubbleAct(s, w, ws, dt); break;
      case 'lasso': lassoAct(s, w, ws, dt); break;
      case 'crown': crownAct(s, w, ws, dt); break;
      case 'pipe': pipeAct(s, w, ws, dt); break;
      case 'tumble': tumbleAct(s, w, ws, dt); break;
      case 'auger': augerAct(s, w, ws, dt); break;
      case 'doll': dollAct(s, w, ws, dt); break;
      case 'broom': broomAct(s, w, ws, dt); break;
      case 'hare': hareAct(s, w, ws, dt); break;
      case 'needle': needleAct(s, w, ws, dt); break;
      case 'gusli': gusliAct(s, w, ws, dt); break;
      case 'luchina': luchinaAct(s, w, ws, dt); break;
      case 'poloz': polozAct(s, w, ws, dt); break;
      case 'vine': vineAct(s, w, ws, dt); break;
      case 'axewhirl': {
        w.cd -= dt;
        if (w.cd > 0) break;
        w.cd = ws.cd * st.cd;
        for (let i = 0; i < ws.count; i++) {
          s.projectiles.push({ kind: 'whirl', x: h.x, y: h.y, vx: 0, vy: 0, a0: i / ws.count * Math.PI * 2, age: 0,
            range: ws.range * st.area, life: ws.life * st.dur, maxLife: ws.life * st.dur, dmg: ws.dmg, pierce: 1e9, r: 7 * st.area,
            rot: 0, spin: 16, hitT: new Map(), kb: 60 });
        }
        s.events.push('throw');
        break;
      }
    }
    // shots remember which weapon fired them
    for (let i = n0; i < s.projectiles.length; i++) if (!s.projectiles[i].src) s.projectiles[i].src = w.id;
  }
}

// Кристальная призма: the crystal hangs `lift` above the hero and loops round his head `r` wide; a beam fades out over
// `fade` s after its sweep; `kb`: how hard it pushes. Arcs narrower than `min` are widened so a lone foe is still swept.
// `fork` (Огранщица): `at` of the way out the beam splits, and two more rays run on to its full reach, `a` off either side
// (half way, so the split is on screen: a phone shows only about 77 to either side of the hero and 130 up and down)
const PRISM = { r: 9, lift: 12, spin: 1.7, fade: 0.14, min: 0.3, kb: 25, fork: { at: 0.45, a: 0.4 } };
// distance from (px, py) to the segment (ax, ay)–(bx, by)
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, q = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - ax - vx * q, py - ay - vy * q);
}
// where a split beam breaks and the ends of its two side rays: [x, y, [[endX, endY], [endX, endY]]]
function prismFork(w, a) {
  const F = PRISM.fork, sx = w.px + Math.cos(a) * w.L * F.at, sy = w.py + Math.sin(a) * w.L * F.at, fl = w.L * (1 - F.at);
  return [sx, sy, [-1, 1].map(sg => [sx + Math.cos(a + sg * F.a) * fl, sy + Math.sin(a + sg * F.a) * fl])];
}
const angWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// the best arcs for `n` beams from (o.x, o.y): the window `W` wide with the most foes, then the next best among the rest;
// with `ring` they start evenly round the circle from the best one
function prismArcs(s, o, L, W, n, ring) {
  const ang = [], h = s.hero, vw = s.view.w / 2, vh = s.view.h / 2;   // it aims at foes on screen only (the beam hurts any it crosses)
  forEnemiesNear(s, o.x, o.y, L, e => { if (!e.sleep && !e.prop && Math.abs(e.x - h.x) < vw && Math.abs(e.y - h.y) < vh) ang.push(Math.atan2(e.y - o.y, e.x - o.x)); });
  if (!ang.length) return null;
  const best = list => {   // a sliding window over the sorted angles, wrapping round
    const a = [...list].sort((x, y) => x - y), m = a.length, b = a.concat(a.map(x => x + Math.PI * 2));
    let bi = 0, bn = 0, bj = 0;
    for (let i = 0, j = 0; i < m; i++) {
      if (j < i) j = i;
      while (j + 1 < i + m && b[j + 1] - b[i] <= W) j++;
      if (j - i + 1 > bn) { bn = j - i + 1; bi = i; bj = j; }
    }
    return { mid: (b[bi] + b[bj]) / 2, lo: b[bi], hi: b[bj] };
  };
  const out = [], first = best(ang);
  out.push(first.mid);
  if (ring) { for (let k = 1; k < n; k++) out.push(first.mid + k * Math.PI * 2 / n); return out; }
  let left = ang;
  for (let k = 1; k < n; k++) {
    const prev = out[out.length - 1];
    left = left.filter(a => Math.abs(angWrap(a - prev)) > W / 2);
    out.push(left.length ? best(left).mid : first.mid + k * Math.PI * 2 / n);
  }
  return out;
}
function prismAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats, a0 = s.t * PRISM.spin;
  w.px = h.x + Math.cos(a0) * PRISM.r; w.py = h.y - PRISM.lift + Math.sin(a0) * PRISM.r * 0.35;
  const L = ws.len * st.area * (1 + (st.beamLen || 0)), half = ws.width * st.area / 2, W = Math.max(PRISM.min, ws.sweep);   // Огранщица: longer beams
  w.L = L; w.fork = !!st.beamFork;
  if (!w.beams) w.beams = [];
  const strike = (b, e) => {
    const dx = e.x - w.px, dy = e.y - w.py, d = Math.hypot(dx, dy) || 1;
    b.hit.add(e.id); b.hits++;
    damageEnemy(s, e, ws.dmg, dx / d, dy / d, PRISM.kb);
    if (ws.slow && !e.dead && !e.prop) { e.slowT = Math.max(e.slowT || 0, ws.slow); e.slowBy = 'prism'; }
    addFx(s, { type: 'spark', x: e.x, y: e.y - 4, vx: dy / d * 40 * (s.rng() - 0.5), vy: -30 - s.rng() * 30, c: ws.ring ? `hsl(${Math.floor(s.rng() * 360)},90%,75%)` : '#d8fbff', t: 0, life: 0.35 });
  };
  for (const b of w.beams) {   // sweep: everyone between where the beam was and where it is now is hit, once a sweep
    b.t += dt;
    if (b.done) continue;
    const prev = b.a, q = Math.min(1, b.t / ws.dur);
    b.a = b.a0 + (b.a1 - b.a0) * q * q * (3 - 2 * q);   // eases in and out
    if (q >= 1) b.done = true;
    const lo = Math.min(prev, b.a), hi = Math.max(prev, b.a), mid = (lo + hi) / 2;
    forEnemiesNear(s, w.px, w.py, L, e => {
      if (b.hit.has(e.id)) return;
      const dx = e.x - w.px, dy = e.y - w.py, d = Math.hypot(dx, dy) || 1;
      const tol = Math.asin(Math.min(1, (half + e.r) / d)), a = mid + angWrap(Math.atan2(dy, dx) - mid);
      if (a < lo - tol || a > hi + tol) return;
      strike(b, e);
    });
    if (w.fork) {   // the side rays sweep along with the beam
      const [sx, sy, ends] = prismFork(w, b.a);
      forEnemiesNear(s, sx, sy, L * (1 - PRISM.fork.at), e => {
        if (b.hit.has(e.id) || !ends.some(([ex, ey]) => segDist(e.x, e.y, sx, sy, ex, ey) <= half + e.r)) return;
        b.forked = (b.forked || 0) + 1;
        strike(b, e);
      });
    }
  }
  w.beams = w.beams.filter(b => b.t < ws.dur + PRISM.fade);
  w.cd -= dt;
  if (w.cd > 0 || w.beams.some(b => !b.done)) return;
  const arcs = prismArcs(s, { x: w.px, y: w.py }, L, W, ws.count, ws.ring);
  if (!arcs) { w.cd = 0.15; return; }
  w.cd = ws.cd * st.cd;
  w.flip = !w.flip;
  for (const m of arcs) {
    const dir = w.flip ? 1 : -1;
    w.beams.push({ a0: m - dir * W / 2, a1: m + dir * W / 2, a: m - dir * W / 2, t: 0, done: false, hit: new Set(), hits: 0 });
  }
  s.events.push(ws.ring ? 'rainbow' : 'prism');
}

// Рунные клинки: `swing` — every other blade flies out to (1 + reach) times their ring over `out` s and back over `back` s,
// every `every` s (Песочные часы shorten the wait)
const ORBIT = { swing: { first: 1.5, every: 2.4, out: 0.3, back: 0.45, reach: 1.0 } };

// runes lie a little below the hero's middle (at the feet); `trigger`: how close a foe must step; `fuse`: the rune
// flares this long before it goes off, so the ones on the first foe's heels are caught too; `gap`: no two closer.
// `lure`: an armed rune beckons — walkers within `r` (× area) turn off their way towards it, `pull` of their step
const RUNE = { dy: 4, trigger: 8, fuse: 0.3, gap: 12, kb: 40, lure: { r: 50, pull: 0.8 } };
// the armed runes on the ground (and Ваятель's risen idols), for enemySystem: whoever walks near one is drawn to it.
// `lureR`: how far each one beckons from
function runeLures(s) {
  let out = null;
  const st = s.stats, runeR = RUNE.lure.r * st.area * (1 + (st.runeLure || 0)), idolR = IDOL.lure * st.area;   // Рунописец: his runes beckon from further off
  for (const p of s.projectiles) {
    if (p.kind === 'idol') { if (!p.lure || p.life <= 0 || p.age < IDOL.rise) continue; p.lureR = idolR; }
    else if (p.kind !== 'rune' || p.life <= 0 || p.arm > 0 || !(p.charges > 0)) continue;
    else p.lureR = runeR;
    p.lured = 0;
    (out || (out = [])).push(p);
  }
  const wf = s.watch;   // Сторожевой костёр: the dead go for the living flame
  if (wf && !wf.end) { wf.lureR = CONFIG.watch.lure; wf.pull = CONFIG.watch.pull; wf.lured = 0; (out || (out = [])).push(wf); }
  const m = s.mirage;   // Морок: the hero's double beckons too, from further off and wholly
  if (m && m.t > 0) { m.lureR = CONFIG.props.mirage.r; m.pull = CONFIG.props.mirage.pull; m.lured = 0; (out || (out = [])).push(m); }
  const v = s.vanka;   // Ванька-встанька: he teases them, and they go and shove him
  if (v && v.st === 'sway') { v.lureR = CONFIG.hero.vanka.call * st.area; v.pull = 1; v.stop = CONFIG.hero.vanka.stop; v.lured = 0; (out || (out = [])).push(v); }
  const b = s.belt;   // «Дырявый пояс»: a weapon on the ground is worth a look
  if (b && b.st === 'lie' && b.t > CONFIG.belt.gape) { b.lureR = CONFIG.belt.lure; b.pull = 1; b.stop = CONFIG.belt.stop; b.lured = 0; (out || (out = [])).push(b); }
  const a = s.apart;   // «Душа нараспашку»: they go for the soul
  if (a && a.st === 'out') { a.soul.lureR = CONFIG.apart.lure; a.soul.pull = 1; a.soul.lured = 0; (out || (out = [])).push(a.soul); }
  const z = s.tale;   // Сказочница's hare: they run after it
  if (z && z.k === 'hare' && z.n > 0 && z.n < CONFIG.hero.tale.hare.beats) { z.lureR = CONFIG.hero.tale.hare.call * st.area; z.pull = 1; z.stop = CONFIG.hero.tale.hare.stop; z.lured = 0; (out || (out = [])).push(z); }
  for (const P of s.piles) if (P.st === 'mill' && !P.dead) { P.lureR = CONFIG.omen.salt.call; P.pull = 1; P.stop = 1; P.brawl = true; P.lured = 0; (out || (out = [])).push(P); }   // Просыпанная соль: everyone wants to join a brawl, even the shooters
  return out;
}
// the rune that draws this foe, if any: plain walkers only (not guardians, casters, burrowers, nor anyone mid-charge)
// Болотный морок (maps with `murk`): a white murk thickens, lies and thins; while it lies a foe past the sight loses the
// hero, walks to where it last saw him, sniffs about, guesses again, and finds him once he is within sight
function murkSystem(s, dt) {
  const C = CONFIG.murk;
  if (!s.murk) {
    if (s.t < s.murkT) return;
    s.murkT = s.t + C.every;
    if (s.finale && !s.endless) return;
    s.murk = { n: ++s.murkN, t: 0, k: 0, sight: 1e9, lost: 0, most: 0, now: 0, thin: false };
    s.events.push('murkup');
  }
  const M = s.murk, T = C.ramp + C.dur + C.fade;
  M.t += dt;
  M.k = M.t < C.ramp ? M.t / C.ramp : M.t < C.ramp + C.dur ? 1 : Math.max(0, (T - M.t) / C.fade);
  M.sight = M.k > 0.05 ? C.sight / M.k : 1e9;   // as it comes in, the sight closes from far off to `sight`
  let now = 0;
  for (const e of s.enemies) if (!e.dead && e.lost) now++;
  M.now = now; M.most = Math.max(M.most, now);
  if (!M.thin && M.t >= C.ramp + C.dur) { M.thin = true; s.events.push('murkthin'); }
  if (M.t >= T) {
    for (const e of s.enemies) if (e.lost) e.lost = null;
    s.murks++; s.murkBest = Math.max(s.murkBest, M.most); s.murk = null;
    s.events.push('murkout');
  }
}
function murkBlind(e, def) {   // who can lose the hero in the murk
  return !e.boss && !e.elite && !e.prop && !def.lord && !def.thief && !def.song && !def.chain && !def.dive && !def.egg && !def.watch;
}
function murkSees(s, e, def, d) {
  const M = s.murk, h = s.hero;
  if (!murkBlind(e, def)) return;
  if (d <= M.sight) {
    if (e.lost) {
      e.lost = null; e.foundAt = s.t; s.murkFound++;
      if (s.t - s.murkCue >= 0.5) { s.murkCue = s.t; s.events.push('murkfound'); }
    }
    return;
  }
  if (e.lost || e.state || e.fearT > 0) return;
  e.lost = { x: h.x, y: h.y, wait: 0 }; e.lostAt = s.t; s.murkLost++; M.lost++;
}
function murkWander(s, e, dt, spd) {
  const C = CONFIG.murk, L = e.lost, lx = L.x - e.x, ly = L.y - e.y, ld = Math.hypot(lx, ly);
  if (ld > 4) { e.cdx = lx / ld; e.cdy = ly / ld; return [lx / ld * spd * C.wander, ly / ld * spd * C.wander]; }
  if ((L.wait += dt) < C.roam) {   // sniffing about the spot
    const a = s.t * 1.7 + e.phase;
    return [Math.cos(a) * spd * 0.15, Math.sin(a * 1.3) * spd * 0.15];
  }
  const h = s.hero;   // then a guess at where he went
  L.x = h.x + (s.rng() * 2 - 1) * C.guess; L.y = h.y + (s.rng() * 2 - 1) * C.guess; L.wait = 0;
  return [0, 0];
}
// Чёрный ворон: ravens circle over the hero; each, as soon as it is ready (`cd`, counting all the time), dives on the most
// wounded foe in reach of the hero, pecks it and finishes a plain foe left weak enough, then goes straight on to the next
// prey or back over the hero. The crystal a raven knocks out flies to the hero (Вещие вороны: worth twice)
const RAVEN = { orbit: [18, 8], up: 30 };
function ravenGlide(r, gx, gy, spd, dt) {
  const dx = gx - r.x, dy = gy - r.y, d = Math.hypot(dx, dy);
  if (d > 1e-6) { const m = Math.min(d, spd * dt); r.x += dx / d * m; r.y += dy / d * m; r.ux = dx / d; r.uy = dy / d; }
  if (Math.abs(dx) > 0.5) r.face = dx > 0 ? 1 : -1;
  return d;
}
function ravenPrey(s, range, taken) {
  const h = s.hero; let best = null, bs = Infinity;
  for (const e of s.enemies) {
    if (e.dead || e.prop || e.sleep || e.under || e.illusion || e.blink || e.riseT > 0 || taken.has(e.id)) continue;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d > range) continue;
    const sc = e.hp / e.maxHp + d / (range * 20);   // the most wounded; among the untouched, the nearest
    if (sc < bs) { bs = sc; best = e; }
  }
  return best;
}
function ravenStrike(s, ws, t, ux, uy) {
  const n0 = s.gems.length;
  let fin = false;
  damageEnemy(s, t, ws.dmg, ux, uy, 25); s.ravenPecks++;
  if (!t.dead && !t.boss && !t.elite && t.hp > 0 && t.hp <= t.maxHp * (ws.execute + (s.stats.ravenCut || 0)) / 100) {   // weak enough: finished (Вещунья's ravens sooner)
    fin = true;
    if (s.dmgSrc) s.dmgBy[s.dmgSrc] = (s.dmgBy[s.dmgSrc] || 0) + t.hp;
    t.hp = 0; killEnemy(s, t); s.ravenExec++;
    addFx(s, { type: 'ravenexec', x: t.x, y: t.y, t: 0, life: 0.5 });
    s.events.push('ravenexec');
  }
  addFx(s, { type: 'ravenpeck', x: t.x, y: t.y, face: ux < 0 ? -1 : 1, t: 0, life: 0.3, seed: s.ravenPecks });
  s.events.push('ravenpeck');
  if (t.dead && s.gems.length > n0) {   // the crystal it knocked out flies to the hero
    const g = s.gems[s.gems.length - 1];
    if (ws.sage) { s.ravenSage += g.v; g.v *= 2; }
    g.mag = true; g.age = 0; g.raven = true; s.ravenGems++;
  }
  return fin;
}
function ravenAct(s, w, ws, dt) {
  const h = s.hero, n = ws.count;
  w.ravens = w.ravens || [];
  while (w.ravens.length < n) w.ravens.push({ x: h.x, y: h.y - 4, z: RAVEN.up, mode: 'circle', cd: 0.4 + 0.4 * w.ravens.length, tgt: 0, face: 1 });
  if (w.ravens.length > n) w.ravens.length = n;
  const taken = new Set();
  for (const r of w.ravens) if (r.mode === 'dive') taken.add(r.tgt);
  w.ravens.forEach((r, i) => {
    if (Math.hypot(r.x - h.x, r.y - h.y) > ws.range * 3) { r.x = h.x; r.y = h.y - 4; r.mode = 'circle'; }   // lost: back over the hero
    if (r.cd > 0) r.cd -= dt;
    if (r.mode !== 'dive' && r.cd <= 0) {   // ready: the next prey, from wherever it is
      const t = ravenPrey(s, ws.range, taken);
      if (t) { r.mode = 'dive'; r.tgt = t.id; taken.add(t.id); s.ravenDives++; s.events.push('ravendive'); }
      else r.cd = 0.2;
    }
    if (r.mode === 'circle') {
      const a = s.t * 1.8 + i / n * Math.PI * 2;
      ravenGlide(r, h.x + Math.cos(a) * RAVEN.orbit[0], h.y - 4 + Math.sin(a) * RAVEN.orbit[1], ws.speed * 0.8, dt);
      r.z += (RAVEN.up - r.z) * Math.min(1, dt * 4);
    } else if (r.mode === 'dive') {
      const t = s.enemies.find(e => e.id === r.tgt);
      if (!t || t.dead || t.under || t.sleep || t.blink) { r.mode = 'back'; return; }
      const dx = t.x - r.x, dy = t.y - r.y, d = Math.hypot(dx, dy) || 1;
      r.z = Math.max(3, Math.min(r.z, d * 0.3));
      if (d > t.r + 3) { ravenGlide(r, t.x, t.y, ws.speed, dt); return; }
      const fin = ravenStrike(s, ws, t, dx / d, dy / d);
      r.mode = 'back'; r.cd = fin && s.stats.ravenChain ? 0 : ws.cd * s.stats.cd;   // Вещунья's raven goes straight on after a kill
      if (fin && s.stats.ravenChain) { s.ravenChains++; addFx(s, { type: 'ravenchain', x: r.x, y: r.y, t: 0, life: 0.35 }); }
    } else {   // back over the hero, unless the next prey turns up first
      r.z += (RAVEN.up - r.z) * Math.min(1, dt * 3);
      if (ravenGlide(r, h.x, h.y - 4, ws.speed, dt) < 8) r.mode = 'circle';
    }
  });
}
function lureOf(s, e, def, lures) {
  if (!lures || e.boss || e.state || def.lob || def.sap || def.siege || def.rank || def.mime || def.stove || def.lens || def.jet || def.skate || def.prowl || def.hear || def.gaze || def.jab || def.rides || def.burrow || def.raise || def.roll || def.hook || def.muck || def.ring || def.blow || def.lord || def.thief) return null;
  let best = null, bd = Infinity;
  for (const p of lures) {
    if (def.ranged && !p.brawl) continue;   // a shooter keeps his distance from any other bait
    const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy;
    if (d2 < bd && d2 < p.lureR * p.lureR) { bd = d2; best = p; }
  }
  return best;
}
// a rune on the ground: arms, flares under the first foe to step on it, bursts (Рунная печать: again after `rearm`)
function runeStep(s, p, dt) {
  const h = s.hero;
  p.life -= dt;
  if (p.flash > 0) p.flash -= dt;
  if (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h) { p.life = 0; return; }   // left far behind
  if (p.arm > 0) { p.arm -= dt; return; }
  if (!(p.fuse > 0)) {
    let foe = false;
    forEnemiesNear(s, p.x, p.y, RUNE.trigger, e => { if (!e.prop && !e.sleep) { foe = true; return false; } });   // a lantern (or a false one) sets nothing off
    if (!foe) return;
    p.fuse = RUNE.fuse; p.life = Math.max(p.life, RUNE.fuse + 0.05);
    return;
  }
  if ((p.fuse -= dt) > 0) return;
  p.fuse = 0;
  forEnemiesNear(s, p.x, p.y, p.R, e => {
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (p.slow && !e.prop) { e.slowT = Math.max(e.slowT || 0, p.slow); e.slowBy = 'rune'; }
    damageEnemy(s, e, p.dmg, dx / d, dy / d, RUNE.kb);
  });
  addFx(s, { type: 'runeburst', x: p.x, y: p.y, r: p.R, gold: p.gold, t: 0, life: 0.5, seed: Math.floor(s.rng() * 1e6) });
  s.events.push('runeburst');
  if (--p.charges > 0) { p.arm = p.rearm; p.flash = 0.25; } else p.life = 0;
}

// Праща: the stone homes on its mark (a mark that falls first leaves it flying on straight); whoever it strikes, it
// hops on to the nearest foe within `hop` it has not struck yet, a little harder each time (`ramp`), until its hops run out
// Ледяной щитоносец holds his slab towards the hero: a shot flying into his face (its flight within the shield's arc
// of straight against his way to the hero) shatters on it and does nothing. Returns true when the shot was stopped
function shieldBlocks(s, e, vx, vy) {
  if (!(e.shield > 0) || e.dead) return false;
  const S = ENEMIES[e.type].shield, h = s.hero;
  const fx = h.x - e.x, fy = h.y - e.y, fd = Math.hypot(fx, fy) || 1, v = Math.hypot(vx, vy) || 1;
  if ((vx * fx + vy * fy) / (v * fd) > -S.arc) return false;
  e.shield--; s.blocked++;
  if (e.shield <= S.crack) e.spr = e.shield > 0 ? S.cracked : S.bare;   // drawn (and broken up on death) as it now looks
  const bx = e.x + fx / fd * 5, by = e.y + fy / fd * 5 - 4;
  if (e.shield > 0) {
    addFx(s, { type: 'iceblock', x: bx, y: by, dx: fx / fd, dy: fy / fd, seed: e.id * 7 + e.shield, t: 0, life: 0.3 });
    s.events.push('block');
  } else {
    addFx(s, { type: 'shieldbreak', x: bx, y: by, dx: fx / fd, dy: fy / fd, seed: e.id, t: 0, life: 0.6 });
    s.events.push('shieldbreak');
  }
  return true;
}

function stoneStep(s, p, dt) {
  const h = s.hero, t = p.target;
  p.life -= dt;
  if (t && !t.dead && !t.under) {
    const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1;
    p.vx = dx / d * p.speed; p.vy = dy / d * p.speed;
  } else p.target = null;
  p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 20;
  let hit = null;
  forEnemiesNear(s, p.x, p.y, p.r, e => { if (e.sleep || p.hit.has(e.id)) return; hit = e; return false; });
  if (!hit) { if (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h) p.life = 0; return; }
  p.hit.add(hit.id);
  if (shieldBlocks(s, hit, p.vx, p.vy)) { p.life = 0; return; }   // a stone shatters on ice too
  const sp = Math.hypot(p.vx, p.vy) || 1;
  damageEnemy(s, hit, p.dmg, p.vx / sp, p.vy / sp, p.kb);
  const next = p.bounces > 0 ? nearestTo(s, p.x, p.y, p.hop, p.hit) : null;
  if (!next) { p.life = 0; addFx(s, { type: 'spark', x: p.x, y: p.y, vx: p.vx * 0.15, vy: -25, c: p.lucky ? '#9cf07a' : '#c8c0b4', t: 0, life: 0.3 }); return; }
  p.bounces--; p.target = next; p.dmg *= 1 + p.ramp; p.life = 2;
  addFx(s, { type: 'ring', x: p.x, y: p.y, r: 6, c: p.lucky ? '#9cf07a' : '#e8e0d0', t: 0, life: 0.18 });
  s.events.push('ricochet');
}

// Перекати-поле: a bush at each of the nearest foes in sight, each foe at least `apart` rad off the ways already taken (so
// two bushes don't roll one after the other); with more bushes than such foes the rest roll `aside` rad off the first
// one's way, by turns right and left. `scan`: how often a rolling bush looks again for the foe ahead it bends to; `edge`:
// how far from the edge of the screen it falls apart when it gets there (inside it, so its thorns are seen)
const TUMBLE = { apart: 0.5, aside: 0.5, scan: 0.15, edge: -6 };
function tumbleAct(s, w, ws, dt) {
  const h = s.hero;
  if ((w.cd -= dt) > 0) return;
  const pool = nearestEnemies(s, ws.count * 4);
  if (!pool.length) { w.cd = 0.1; return; }
  w.cd = ws.cd * s.stats.cd;
  const aims = [], off = (p, q) => Math.abs(((p - q + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  for (const t of pool) {
    if (aims.length >= ws.count) break;
    const a = Math.atan2(t.y - h.y, t.x - h.x);
    if (aims.every(b => off(a, b) > TUMBLE.apart)) aims.push(a);
  }
  for (let j = 0; aims.length < ws.count; j++) aims.push(aims[0] + TUMBLE.aside * (Math.floor(j / 2) + 1) * (j % 2 ? -1 : 1));
  const gold = !!WEAPONS[w.id].evolved;
  const head = s.stats.tumbleHead || 0;   // Дед Ковыль: his bushes set off grown
  for (const a of aims) {
    tumbleRoll(s, h.x, h.y + 2, a, ws, ws.r * s.stats.area, ws.grow * s.stats.area, ws.life, ws.split || 0, false, gold, w.id);
    if (head > 0) { const p = s.projectiles[s.projectiles.length - 1]; p.n = Math.min(p.cap, head); p.r += p.grow * p.n; }
  }
  s.tumbleN += ws.count;
  s.events.push('tumble');
}
// one bush set rolling along `a`, `r` wide, growing `grow` a foe, for `life` s; `q` (the weapon's numbers, or the bush a
// young one comes of) gives the rest. `split` young ones when it falls apart (Суховей); a young one splits no more
function tumbleRoll(s, x, y, a, q, r, grow, life, split, young, gold, src) {
  s.projectiles.push({ kind: 'tumble', x, y, vx: Math.cos(a) * q.speed, vy: Math.sin(a) * q.speed, speed: q.speed,
    r, r0: r, grow, dmg: q.dmg, gain: q.gain, cap: q.cap, drag: q.drag, n: 0,
    seek: q.seek, turn: q.turn, scan: 0, tx: null, ty: null, burst: q.burst, burstPer: q.burstPer, spray: q.spray, kb: q.kb,
    split, splitMin: q.splitMin || 0, splitA: q.splitA || 0, splitR: q.splitR || 0, splitLife: q.splitLife || 0,
    life, maxLife: life, age: 0, rot: 0, hit: new Set(), pierce: 1e9, gold, young, seed: s.rng(), src });
}
// it rolls on, bending toward the nearest foe ahead it has not taken yet; whoever it rolls over takes its blow (harder for
// each one it took before) and makes it bigger and slower. Its time out, at the edge of the screen or on a shieldman's
// slab, it falls apart into thorns
function tumbleStep(s, p, dt) {
  const h = s.hero;
  p.life -= dt; p.age += dt;
  if ((p.scan -= dt) <= 0) {
    p.scan = TUMBLE.scan;
    const t = nearestTo(s, p.x, p.y, p.seek, p.hit);
    const ahead = t && (t.x - p.x) * p.vx + (t.y - p.y) * p.vy > 0;
    p.tx = ahead ? t.x : null; p.ty = ahead ? t.y : null;
  }
  const sp = p.speed * Math.max(0.3, 1 - p.drag * p.n);
  let a = Math.atan2(p.vy, p.vx);
  if (p.tx !== null) {
    let da = Math.atan2(p.ty - p.y, p.tx - p.x) - a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    a += Math.max(-p.turn * dt, Math.min(p.turn * dt, da));
  }
  p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.rot += sp * dt / Math.max(2, p.r) * (p.vx < 0 ? -1 : 1);   // it turns over as far as it rolls
  if (Math.abs(p.x - h.x) > s.view.w / 2 + TUMBLE.edge || Math.abs(p.y - h.y) > s.view.h / 2 + TUMBLE.edge) p.life = 0;
  else forEnemiesNear(s, p.x, p.y, p.r, e => {
    if (e.sleep || p.hit.has(e.id)) return;
    p.hit.add(e.id);
    if (shieldBlocks(s, e, p.vx, p.vy)) { p.life = 0; return false; }
    damageEnemy(s, e, p.dmg + p.gain * p.n, p.vx / sp, p.vy / sp, p.kb);
    if (!e.prop) { s.tumbleHits++; if (e.dead) s.tumbleKills++; }
    if (!e.prop && p.n < p.cap) { p.n++; p.r += p.grow; if (p.n > s.tumbleBest) s.tumbleBest = p.n; }
  });
  if (p.life <= 0) tumbleBurst(s, p);
}
// the bush falls apart: thorns fly out on everyone within its size × `spray`, harder for each foe it took. Суховей's lets
// go of young bushes to either side of its way; one that fell apart at the edge of the screen sends them back in, as if
// they glanced off it (from just inside the edge, or they would fall apart there at once)
function tumbleBurst(s, p) {
  const R = p.r * p.spray, dmg = p.burst + p.burstPer * p.n;
  forEnemiesNear(s, p.x, p.y, R, e => {
    if (e.sleep) return;
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg, dx / d, dy / d, p.kb * 0.5);
    if (e.dead && !e.prop) s.tumbleBurstKills++;
  });
  s.tumbleBursts++;
  addFx(s, { type: 'tumbleburst', x: p.x, y: p.y, r: R, n: p.n, gold: p.gold, t: 0, life: 0.45, seed: Math.floor(p.seed * 1e6) });
  s.events.push('tumbleburst');
  if (p.split > 0 && p.n >= p.splitMin) {
    const h = s.hero, W = s.view.w / 2 + TUMBLE.edge, H = s.view.h / 2 + TUMBLE.edge, dx = p.x - h.x, dy = p.y - h.y;
    const a = Math.atan2(Math.abs(dy) > H ? -p.vy : p.vy, Math.abs(dx) > W ? -p.vx : p.vx);
    const x = h.x + Math.max(-W + 2, Math.min(W - 2, dx)), y = h.y + Math.max(-H + 2, Math.min(H - 2, dy));
    for (let i = 0; i < p.split; i++) tumbleRoll(s, x, y, a + p.splitA * (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1), p, p.r0 * p.splitR, p.grow * p.splitR, p.splitLife, 0, true, p.gold, p.src);
    s.tumbleYoung += p.split;
  }
}

// Гномий бурав: augers go out only while fewer than `count` are out (they come home and go again), each at its own foe:
// the toughest in sight within `range` (most life left; of two as tough, the nearer). `home`: how close to the hero one
// that flies home is put away, and how much faster than out it flies there
const AUGER = { home: 6, back: 1.3 };
const augerable = e => !(e.dead || e.prop || e.under || e.sleep || e.thrall || e.calm);
function augerPick(s, x, y, r, taken) {
  let best = null, bh = -1, bd = 0;
  forEnemiesNear(s, x, y, r, e => {
    if (!augerable(e) || !inSight(s, e) || (taken && taken.has(e.id))) return;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > r) return;
    if (e.hp > bh || (e.hp === bh && d < bd)) { best = e; bh = e.hp; bd = d; }
  });
  return best;
}
function augerAct(s, w, ws, dt) {
  const h = s.hero;
  if ((w.cd -= dt) > 0) return;
  const mine = s.projectiles.filter(p => p.kind === 'auger' && p.src === w.id && p.life > 0);
  if (mine.length >= ws.count) { w.cd = 0.1; return; }
  const taken = new Set(mine.filter(p => p.st !== 'home').map(p => p.tid));
  let n = 0;
  for (let i = mine.length; i < ws.count; i++) {
    const t = augerPick(s, h.x, h.y, ws.range * s.stats.area, taken);
    if (!t) break;
    taken.add(t.id); n++;
    const a = Math.atan2(t.y - h.y, t.x - h.x);
    s.projectiles.push({ kind: 'auger', x: h.x, y: h.y - 3, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed, st: 'fly', tid: t.id,
      dmg: ws.dmg, speed: ws.speed, seek: ws.seek * s.stats.area, tick: ws.tick, ramp: ws.ramp, top: ws.top, hold: ws.hold, through: ws.through * s.stats.area,
      burst: ws.burst, thru: ws.thru, carry: ws.carry, stay: !!ws.stay, r: ws.r, time: ws.life * s.stats.dur, spun: s.stats.augerSpin || 0, held: 0, tk: 0, ox: 0, oy: 0, ux: Math.cos(a), uy: Math.sin(a),
      left: 0, felled: 0, life: 1, pierce: 1e9, hit: new Set(), age: 0, rot: 0, gold: !!WEAPONS[w.id].evolved });
  }
  if (!n) { w.cd = 0.1; return; }
  w.cd = ws.cd * s.stats.cd;
  s.augerN += n;
  s.events.push('auger');
}
const augerSpin = p => Math.min(p.top, 1 + p.ramp * p.spun);
function augerHome(s, p) { p.st = 'home'; p.tid = null; }
// fly at the foe (or, if it is gone, at the toughest within `seek`), bore in (spinning faster), burst out through the
// felled one along the line, find the next; home at the end
function augerStep(s, p, dt) {
  const h = s.hero;
  p.age += dt; p.time -= dt;
  p.rot += dt * (p.st === 'bore' ? 10 + 6 * augerSpin(p) : 14);
  if (p.st !== 'home' && p.st !== 'bore' && p.time <= 0) augerHome(s, p);
  if (p.st === 'fly') {
    let t = s.enemies.find(e => e.id === p.tid);
    if (!t || !augerable(t)) {
      t = augerPick(s, p.x, p.y, p.seek, null);
      if (!t) { augerHome(s, p); return; }
      p.tid = t.id;
    }
    const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy) || 1;
    p.ux = dx / d; p.uy = dy / d;
    p.vx = p.ux * p.speed; p.vy = p.uy * p.speed;
    if (d > t.r + p.r + p.speed * dt) { p.x += p.vx * dt; p.y += p.vy * dt; return; }
    if (shieldBlocks(s, t, p.vx, p.vy)) { augerHome(s, p); return; }
    p.st = 'bore'; p.held = 0; p.tk = p.tick;
    p.ox = -p.ux * Math.max(1, t.r - 1); p.oy = -p.uy * Math.max(1, t.r - 1);
    p.x = t.x + p.ox; p.y = t.y + p.oy;
    s.augerBores++;
    addFx(s, { type: 'augerbite', x: p.x, y: p.y, dx: -p.ux, dy: -p.uy, gold: p.gold, t: 0, life: 0.3, seed: (t.id * 13 + s.augerBores) % 97 });
    s.events.push('augerbite');
  } else if (p.st === 'bore') {
    const t = s.enemies.find(e => e.id === p.tid);
    if (!t || t.dead) { augerOut(s, p, t || { id: p.tid, x: p.x - p.ox, y: p.y - p.oy }); return; }   // felled by another blow (and maybe swept away)
    if (!augerable(t)) { augerHome(s, p); return; }
    p.x = t.x + p.ox; p.y = t.y + p.oy;
    p.spun += dt; p.held += dt;
    if ((p.tk -= dt) <= 0) {
      p.tk += p.tick;
      s.softHit = true;   // boring grinds on: the foe washes pale rather than flashing white five times a second, its number grows in place
      damageEnemy(s, t, p.dmg * augerSpin(p), p.ux, p.uy, 0);
      s.softHit = false;
      if (t.dead) { s.augerKills++; p.felled++; augerOut(s, p, t); return; }
    }
    if (!p.stay && (p.held >= p.hold || p.time <= 0)) { s.augerPulls++; augerHome(s, p); }
  } else if (p.st === 'thru') {
    const q = p.speed * p.burst * dt;
    p.x += p.ux * q; p.y += p.uy * q; p.left -= q;
    p.vx = p.ux * p.speed * p.burst; p.vy = p.uy * p.speed * p.burst;
    const out = Math.abs(p.x - h.x) > s.view.w / 2 || Math.abs(p.y - h.y) > s.view.h / 2;
    if (!out) forEnemiesNear(s, p.x, p.y, p.r, e => {
      if (e.sleep || p.hit.has(e.id)) return;
      p.hit.add(e.id);
      if (shieldBlocks(s, e, p.vx, p.vy)) { p.left = 0; return false; }
      damageEnemy(s, e, p.dmg * augerSpin(p) * p.thru, p.ux, p.uy, 20);
      if (!e.prop) { s.augerLine++; if (e.dead) { s.augerLineKills++; p.felled++; } }
    });
    if (p.felled > s.augerBest) s.augerBest = p.felled;
    if (p.left > 0 && !out) return;
    const t = p.time > 0 ? augerPick(s, p.x, p.y, p.seek, null) : null;
    if (!t) { augerHome(s, p); return; }
    p.st = 'fly'; p.tid = t.id;
    p.spun *= p.carry;
  } else {   // home
    const dx = h.x - p.x, dy = h.y - 3 - p.y, d = Math.hypot(dx, dy) || 1, v = p.speed * AUGER.back;
    p.ux = dx / d; p.uy = dy / d; p.vx = p.ux * v; p.vy = p.uy * v;
    if (d <= AUGER.home + v * dt || p.time < -6) { p.life = 0; return; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
// the bored foe fell: the auger bursts out of his far side and runs on along its way
function augerOut(s, p, t) {
  if (p.felled > s.augerBest) s.augerBest = p.felled;
  p.st = 'thru'; p.left = p.through; p.tid = null;
  p.hit = new Set([t.id]);
  p.x = t.x - p.ox; p.y = t.y - p.oy;
  addFx(s, { type: 'augerburst', x: p.x, y: p.y, dx: p.ux, dy: p.uy, k: (augerSpin(p) - 1) / Math.max(1, p.top - 1), gold: p.gold, t: 0, life: 0.4, seed: (t.id * 7) % 89 });
  s.events.push('augerburst');
}

// Восковая кукла: the kinds of foe there are most of in sight within `r` of the hero (a tie to the kind with one nearer
// him, then by name), at most `n` of them; then the pin: every foe of those kinds there is struck at once and goes waxen
// (e.waxAt, drawn by the renderer); Кукловод's (`hold`) hang on its strings a while. A volley is 1 + `twice` pins `gap`
// s apart, each choosing its kinds afresh
const dollable = e => !(e.dead || e.prop || e.under || e.sleep || e.thrall || e.calm);
function dollKinds(s, r, n) {
  const h = s.hero, by = new Map();
  forEnemiesNear(s, h.x, h.y, r, e => {
    if (!dollable(e) || !inSight(s, e)) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y), k = by.get(e.type);
    if (k) { k.n++; if (d < k.d) k.d = d; } else by.set(e.type, { t: e.type, n: 1, d });
  });
  return [...by.values()].sort((a, b) => b.n - a.n || a.d - b.d || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0)).slice(0, n).map(k => k.t);
}
// Свечница: the foe a pin felled melts down into a candle stub in a pool of wax
function stubLeave(s, e) {
  const C = CONFIG.hero.stub;
  s.stubs.push({ x: e.x, y: e.y + e.r * 0.6, t: 0, seed: (e.id * 7) % 89 });
  if (s.stubs.length > C.max) s.stubs.shift();
  s.stubN++;
}
// the pools: a walker with its feet in one sticks (slowed) and has wax on it a while (e.waxTill, read by dollAct)
function stubSystem(s, dt) {
  const C = CONFIG.hero.stub, r = C.r * s.stats.area;
  let gone = false;
  for (const p of s.stubs) {
    p.t += dt;
    if (p.t >= C.life) { gone = true; continue; }
    forEnemiesNear(s, p.x, p.y, r + 12, e => {
      if (!trapWalker(e, ENEMIES[e.type]) || e.thrall || e.calm) return;
      const dx = (e.x - p.x) / (r + e.r * 0.5), dy = (e.y + e.r * 0.6 - p.y) / (r * C.flat + e.r * 0.5);
      if (dx * dx + dy * dy >= 1) return;
      if (!(e.waxTill > s.t)) s.stubStuck++;
      e.waxTill = s.t + C.tag;
      if (!e.boss) { e.slowT = Math.max(e.slowT || 0, C.slow); e.slowBy = 'wax'; }
    });
  }
  if (gone) s.stubs = s.stubs.filter(p => p.t < C.life);
}
function dollAct(s, w, ws, dt) {
  const h = s.hero;
  if ((w.cd -= dt) > 0) return;
  const r = ws.range * s.stats.area, kinds = dollKinds(s, r, ws.count);
  if (!kinds.length) { w.cd = 0.1; w.left = 0; return; }
  if (!(w.left > 0)) w.left = 1 + (ws.twice || 0);   // a new volley
  const hit = [];
  forEnemiesNear(s, h.x, h.y, r, e => {
    if (!dollable(e) || !inSight(s, e)) return;
    const own = kinds.includes(e.type);
    if (!own && !(e.waxTill > s.t)) return;   // Свечница: one with her wax on it is pricked too
    if (!own) s.stubPricked++;
    hit.push(e);
  });
  let felled = 0; const stubs = s.stubN;
  for (const e of hit) {
    if (e.dead) continue;
    e.waxAt = s.t;
    damageEnemy(s, e, ws.dmg, 0, 0, 0);
    if (e.dead) { felled++; if (s.stats.dollMelt > 0 && !e.illusion) stubLeave(s, e); }
    else if (ws.hold > 0 && !e.boss) { e.slowT = Math.max(e.slowT || 0, ws.hold); e.slowBy = 'doll'; }
  }
  w.left--;
  w.cd = w.left > 0 ? ws.gap : ws.cd * s.stats.cd;
  w.pinAt = s.t; w.pinN = (w.pinN || 0) + 1;
  s.dollPins++; s.dollHits += hit.length; s.dollKills += felled; s.dollKinds += kinds.length;
  if (hit.length > s.dollBest) s.dollBest = hit.length;
  s.events.push('dollpin');
  if (s.stubN > stubs) s.events.push('stub');
}

// Портновская игла: w.needles, each {id its own number, x, y, ux, uy its heading, to the foe it flies at, st 'fly' | 'pull',
// t since the throw (or the pull), k its stitches {x, y, r, on: the foe still stands}, gold}. A foe it has sewn carries the
// needle's number (e.sewK) and its place on the thread (e.sewJ; −1: its slab turned the needle aside). `tight`: s the pull
// lasts; `slack`: how far apart the dragged come to lie; `grip`: s a sewn foe is slowed at a time; `off`: how near the hero
// the middle of the heap may be; `far`: how far from the first needle's foe the next needle would rather start; `over`: a needle still flying after so long pulls what it has
const SEW = { tight: 0.24, slack: 4.5, grip: 0.12, off: 34, far: 45, over: 2.5, elite: 0.5 };
function needleAct(s, w, ws, dt) {
  const h = s.hero, L = w.needles || (w.needles = []);
  w.cd -= dt;
  for (const c of L) needleStep(s, w, ws, c, dt);
  if (L.some(c => c.st === 'gone')) w.needles = L.filter(c => c.st !== 'gone');
  if (w.cd > 0 || w.needles.length) return;
  w.sew0 = s.needleN + 1;   // whoever carries this number or a later one is taken by this throw
  const R = ws.range * s.stats.area;
  let first = null;
  for (let i = 0; i < ws.count; i++) {
    const e = first && needleNext(s, w, h.x, h.y, R, first) || needleNext(s, w, h.x, h.y, R, null, first);
    if (!e) break;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    w.needles.push({ id: ++s.needleN, x: h.x, y: h.y, ux: dx / d, uy: dy / d, to: e.id, st: 'fly', t: 0, k: [], n: 0, cx: 0, cy: 0, gold: !!WEAPONS[w.id].evolved });
    first = first || e;
  }
  if (!first) { w.cd = 0.1; return; }
  w.cd = ws.cd * s.stats.cd;
  s.events.push('needle');
}
const sewable = e => !(e.dead || e.prop || e.sleep || e.thrall || e.calm || e.under);
// the nearest foe in sight within R of the spot that this throw has not taken yet; `off`: not within SEW.far of this one,
// `but`: nor this one itself
function needleNext(s, w, x, y, R, off, but) {
  let best = null, bd = R;
  forEnemiesNear(s, x, y, R, e => {
    if (!sewable(e) || e === but || e.sewK >= w.sew0 || !inSight(s, e)) return;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bd && !(off && Math.hypot(e.x - off.x, e.y - off.y) < SEW.far)) { bd = d; best = e; }
  });
  return best;
}
// how much of the way the thread drags a foe
const sewDrag = e => e.boss ? 0 : e.elite ? (e.state || e.trapT > 0 ? 0 : SEW.elite) : lassoable(e, 99) ? 1 : 0;
function needleStep(s, w, ws, c, dt) {
  const h = s.hero, sewn = [];
  c.t += dt;
  for (const p of c.k) p.on = false;
  for (const e of s.enemies) if (e.sewK === c.id && e.sewJ >= 0 && sewable(e)) {
    const p = c.k[e.sewJ];
    p.x = e.x; p.y = e.y; p.on = true; sewn.push(e);
    if (!e.boss) { e.slowT = Math.max(e.slowT || 0, SEW.grip); e.slowBy = 'needle'; }
  }
  if (c.st === 'pull') { needlePull(s, w, ws, c, sewn, dt); return; }
  let e = s.enemies.find(o => o.id === c.to);
  if (!e || !sewable(e) || e.sewK >= w.sew0) e = needleNext(s, w, c.x, c.y, c.k.length ? ws.reach * s.stats.area : ws.range * s.stats.area);
  if (e && c.t < SEW.over) {
    const dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy) || 1, go = ws.speed * dt;
    c.to = e.id; c.ux = dx / d; c.uy = dy / d;
    if (d > go + e.r * 0.4) { c.x += c.ux * go; c.y += c.uy * go; return; }
    c.x = e.x; c.y = e.y; e.sewK = c.id; e.sewJ = -1;
    if (!shieldBlocks(s, e, c.ux, c.uy)) {
      const k0 = s.kills;
      e.sewJ = c.k.length; c.k.push({ x: e.x, y: e.y, r: e.r, on: true });
      damageEnemy(s, e, ws.dmg, c.ux, c.uy, 0);
      s.needleStitch++; s.needleKills += s.kills - k0;
      addFx(s, { type: 'stitch', x: e.x, y: e.y, ux: c.ux, uy: c.uy, gold: c.gold, t: 0, life: 0.22 });
      s.events.push('needlein');
      if (!e.dead) sewn.push(e);
    }
    if (c.k.length < ws.stitch && (e = needleNext(s, w, c.x, c.y, ws.reach * s.stats.area))) { c.to = e.id; return; }
  }
  if (!sewn.length) { c.st = 'gone'; if (c.k.length) addFx(s, needleCut(c, false)); return; }
  needleTight(s, c, sewn);
}
// the thread is about to be pulled: where the heap is to be. In the middle of the sewn (a guardian among them: at him), but
// not on top of the hero
function needleTight(s, c, sewn) {
  const h = s.hero, big = sewn.find(e => e.boss);
  let x = 0, y = 0, m = 0;
  for (const e of sewn) { const q = e.elite ? 3 : 1; x += e.x * q; y += e.y * q; m += q; }
  c.cx = big ? big.x : x / m; c.cy = big ? big.y : y / m;
  const dx = c.cx - h.x, dy = c.cy - h.y, d = Math.hypot(dx, dy);
  if (!big && d < SEW.off) {
    const ux = d > 3 ? dx / d : -h.dirX, uy = d > 3 ? dy / d : -h.dirY;
    c.cx = h.x + ux * SEW.off; c.cy = h.y + uy * SEW.off;
  }
  c.st = 'pull'; c.t = 0; c.n = sewn.length;
  s.events.push('needletight');
}
function needlePull(s, w, ws, c, sewn, dt) {
  const h = s.hero, ease = t => { const q = Math.min(1, t / SEW.tight); return q * q; };
  const a = ease(c.t - dt), b = ease(c.t);
  for (const e of sewn) {
    const m = sewDrag(e);
    if (!m) continue;
    const k = m * (b - a) / (1 - m * a);   // of what is left of its way
    const a1 = e.sewJ * 2.4, r = SEW.slack * Math.sqrt(e.sewJ);
    e.x += (c.cx + Math.cos(a1) * r - e.x) * k; e.y += (c.cy + Math.sin(a1) * r - e.y) * k; e.kbx = e.kby = 0;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, near = e.r + h.r + 2;
    if (d < near) { e.x = h.x + dx / d * near; e.y = h.y + dy / d * near; }   // it slides round him
  }
  if (c.t < SEW.tight) return;
  const k0 = s.kills, n = sewn.length;
  for (const e of sewn) {
    if (ws.hide && murkBlind(e, ENEMIES[e.type]) && !e.state && !(e.fearT > 0)) { e.lost = { x: c.cx, y: c.cy, wait: 0 }; e.lostAt = s.t; e.sewT = ws.hide; s.needleHid++; }
    damageEnemy(s, e, ws.pull * c.k.length, 0, 0, 0);
  }
  c.st = 'gone';
  if (n) {
    s.needlePulls++; s.needlePulled += n; s.needleKills += s.kills - k0; s.needleBest = Math.max(s.needleBest, n);
    addFx(s, { type: 'sewheap', x: c.cx, y: c.cy, n, gold: c.gold, t: 0, life: 0.5, seed: c.id % 97 });
    s.events.push(n >= 6 ? 'needlebig' : 'needleheap');
  }
  addFx(s, needleCut(c, n > 0));
}
// the thread left behind, falling (`up`: snapped by the pull)
const needleCut = (c, up) => ({ type: 'sewcut', x: c.x, y: c.y, pts: c.k.filter(p => !up || p.on).map(p => ({ x: p.x, y: p.y })), up, gold: c.gold, t: 0, life: 0.35, seed: c.id % 97 });

// Золотой полоз: w.snakes, those out now; w.fat how many meals it carries. A snake {id, st 'go' (to the ring) → 'ring' (laying it) → 'squeeze' →
// 'dive', t s in that, hx, hy where it came out, cx, cy the middle of the ring, R how wide it lies, a0 where on it the head comes in, dir which way
// round, len how long the way there is, d how far the head has gone, rr how wide the ring is now, k squeezes done, n how many are in it}. The way
// there is a curve that runs into the ring along it (snakeWay), so the whole body is known from `d` alone. A foe a snake has grazed carries its
// number (e.snakeG); one held or charmed stands dazzled (e.luchT). `half`: how thick the body is; `turn`: the head comes in so many rad before the
// side towards the hero; `look`: so many of the nearest are tried as the middle; `tight`: how wide the last coil is, `room` for each caught
const SNAKE = { half: 4, turn: 0.9, look: 20, tight: 8, room: 1.6, dive: 0.45, bite: 9 };
const snakeFair = o => swordFair(o) && !o.prop && o.state !== 'hide' && o.state !== 'sky';
const snakeWide = (s, w, ws) => (ws.r + Math.min(ws.cap, (w.fat || 0) * ws.grow)) * s.stats.area;
function snakeWay(S, d) {   // where on its way it is after `d`
  if (d < S.len) {
    const q = Math.max(0, d / S.len), p = 1 - q, ex = S.cx + Math.cos(S.a0) * S.R, ey = S.cy + Math.sin(S.a0) * S.R, k = S.R * 1.25, mx = ex + Math.sin(S.a0) * S.dir * k, my = ey - Math.cos(S.a0) * S.dir * k;
    return [p * p * S.hx + 2 * p * q * mx + q * q * ex, p * p * S.hy + 2 * p * q * my + q * q * ey];
  }
  const a = S.a0 + S.dir * (d - S.len) / S.R;
  return [S.cx + Math.cos(a) * S.R, S.cy + Math.sin(a) * S.R];
}
function polozAct(s, w, ws, dt) {
  if (w.snakes) {
    for (const S of w.snakes) snakeStep(s, w, ws, S, dt);
    w.snakes = w.snakes.filter(S => S.st !== 'gone');
    if (!w.snakes.length) { w.snakes = null; w.cd = ws.cd * s.stats.cd; }
    return;
  }
  if ((w.cd -= dt) > 0) return;
  const L = snakePick(s, w, ws), h = s.hero;
  if (!L.length) { w.cd = 0.15; return; }
  w.snakes = L.map(([cx, cy], i) => {
    const id = ++s.snakeSeq, dir = id % 2 ? 1 : -1, R = snakeWide(s, w, ws), a0 = Math.atan2(h.y - cy, h.x - cx) - dir * SNAKE.turn;
    const S = { id, st: 'go', t: 0, hx: h.x, hy: h.y, cx, cy, R, a0, dir, len: 1, d: 0, rr: R, k: 0, n: 0 };
    let [x, y] = [h.x, h.y], sum = 0;
    for (let q = 1; q <= 8; q++) { S.len = 1; const [X, Y] = snakeWay(S, q / 8 - 1e-9); sum += Math.hypot(X - x, Y - y); x = X; y = Y; }
    S.len = Math.max(10, sum); s.snakeN++;
    return S;
  });
  s.events.push('snakeout');
}
// the middle of the ring: where it would hold the most (a guardian counts for three), and of two alike the nearer
function snakePick(s, w, ws) {
  const h = s.hero, R = snakeWide(s, w, ws), near = [], all = [], L = [];
  forEnemiesNear(s, h.x, h.y, ws.reach * s.stats.area + R, e => { if (!snakeFair(e)) return; all.push(e); const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < ws.reach * s.stats.area && inSight(s, e)) near.push([d, e]); });
  near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id);
  while (L.length < ws.count) {
    let best = -1e9, bx = 0, by = 0;
    for (const [d, c] of near.slice(0, SNAKE.look)) {
      let n = 0, x = 0, y = 0;
      for (const o of all) if (Math.hypot(o.x - c.x, o.y - c.y) < R * 0.9 && !L.some(p => Math.hypot(o.x - p[0], o.y - p[1]) < R)) { n++; x += o.x; y += o.y; }
      if (!n || L.some(p => Math.hypot(c.x - p[0], c.y - p[1]) < R * 1.6)) continue;
      const v = n + (c.boss ? 3 : 0) - d * 0.02;
      if (v > best) { best = v; bx = x / n; by = y / n; }
    }
    if (best === -1e9) break;
    const dx = h.x - bx, dy = h.y - by, d = Math.hypot(dx, dy) || 1, m = Math.min(10, d * 0.2);   // a little ahead of them: they are after him
    L.push([bx + dx / d * m, by + dy / d * m]);
  }
  return L;
}
function snakeStep(s, w, ws, S, dt) {
  S.t += dt;
  if (S.st === 'go' || S.st === 'ring') {
    S.d += ws.speed * dt;
    const round = Math.min(Math.PI * 2, (S.d - S.len) / S.R), [x, y] = snakeWay(S, Math.min(S.d, S.len + Math.PI * 2 * S.R));
    if (S.st === 'go' && round > 0) { S.st = 'ring'; S.t = 0; s.events.push('snakering'); }
    forEnemiesNear(s, x, y, SNAKE.bite + 12, e => { if (snakeFair(e) && Math.hypot(e.x - x, e.y - y) < SNAKE.bite + e.r) snakeGraze(s, ws, S, e); });
    if (S.st === 'go') return;
    S.n = 0;
    forEnemiesNear(s, S.cx, S.cy, S.R + 26, e => {
      if (!snakeFair(e)) return;
      const ex = e.x - S.cx, ey = e.y - S.cy, d = Math.hypot(ex, ey) || 1, in_ = d < S.R;
      if (in_) { S.n++; snakeHold(e, ws.charm); }
      const a = ((Math.atan2(ey, ex) - S.a0) * S.dir % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2);
      if (a > round) return;   // not laid there yet
      const lim = in_ ? S.R - e.r * 0.7 - SNAKE.half : S.R + e.r * 0.7 + SNAKE.half;
      if (in_ ? d <= lim : d >= lim) return;
      if (!e.boss) { const m = Math.max(1, lim) / d; e.x = S.cx + ex * m; e.y = S.cy + ey * m; }
      snakeGraze(s, ws, S, e);
    });
    if (round < Math.PI * 2) return;
    S.t = 0; s.snakeRings++; s.snakeIn += S.n; s.snakeBest = Math.max(s.snakeBest, S.n);
    if (S.n) { S.st = 'squeeze'; s.events.push('snakebite'); } else snakeOff(s, w, ws, S);   // they have all slipped out: it goes hungry
    return;
  }
  if (S.st === 'squeeze') {
    const j = Math.min(ws.squeeze, S.t / ws.beat), q = Math.min(1, (j - Math.floor(j)) * 2.2), u = (Math.min(ws.squeeze, Math.floor(j)) + q * q * (3 - 2 * q)) / ws.squeeze;   // it tightens by jerks
    const end = Math.min(S.R * 0.7, SNAKE.tight + SNAKE.room * Math.sqrt(S.n) * 2), L = [];
    S.rr = S.R + (end - S.R) * Math.min(1, u);
    forEnemiesNear(s, S.cx, S.cy, S.R + 10, e => {
      if (!snakeFair(e)) return;
      const ex = e.x - S.cx, ey = e.y - S.cy, d = Math.hypot(ex, ey) || 1, lim = Math.max(1, S.rr - e.r * 0.5);
      if (d > S.R + (e.boss ? e.r : 0)) return;
      L.push(e);
      if (e.boss) return;
      snakeHold(e, true);
      if (d > lim) { e.x = S.cx + ex / d * lim; e.y = S.cy + ey / d * lim; }
    });
    S.n = L.length;
    if (S.t < ws.beat * (S.k + 1)) return;
    S.k++;
    const k0 = s.kills, dmg = ws.dmg * (1 + ws.each * Math.min(ws.crowd, Math.max(0, L.length - 1))), gold = L.filter(e => e.gildT > 0);
    for (const e of L) damageEnemy(s, e, dmg, 0, 0, 0);
    const got = s.kills - k0;
    const rich = gold.filter(e => e.dead).length;   // Змеёвка: a golden one is two meals
    s.snakeKills += got; w.ate = (w.ate || 0) + got + rich; s.gildFed += rich;
    addFx(s, { type: 'snakesqueeze', x: S.cx, y: S.cy, r: S.rr, n: S.k, t: 0, life: 0.3 });
    s.events.push('snakecrunch' + (S.k - 1) % 3);
    if (S.k >= ws.squeeze || L.length === got) snakeOff(s, w, ws, S);
    return;
  }
  if (S.t >= SNAKE.dive) S.st = 'gone';
}
function snakeHold(e, still) {   // `still`: it stands and bites nobody; while the ring is being laid those inside only wade
  if (e.boss) return;
  if (still) e.luchT = 0.1;
  e.slowT = Math.max(e.slowT || 0, 0.1); e.slowBy = 'coil';
}
function snakeGraze(s, ws, S, e) {   // once by each snake
  if (e.snakeG === S.id) return;
  e.snakeG = S.id; s.snakeGrazed++;
  damageEnemy(s, e, ws.dmg * ws.graze, 0, 0, 0);
  if (s.t - s.snakeSnd > 0.09) { s.snakeSnd = s.t; s.events.push('snakegraze'); }
}
function snakeOff(s, w, ws, S) {   // back into the ground, fed or not
  const ate = w.ate || 0, top = Math.ceil(ws.cap / ws.grow), fat = w.fat || 0;
  S.st = 'dive'; S.t = 0; w.ate = 0;
  w.fat = ate ? Math.min(top, fat + ate) : Math.max(0, fat - ws.thin);
  s.events.push(w.fat > fat ? 'snakefed' : 'snakedive');
  if (!ws.burst) return;
  const k0 = s.kills, B = ws.burst * s.stats.area;
  forEnemiesNear(s, S.cx, S.cy, B + 10, e => { if (snakeFair(e) && Math.hypot(e.x - S.cx, e.y - S.cy) < B + e.r) { const x = e.x - S.cx, y = e.y - S.cy, d = Math.hypot(x, y) || 1; s.snakeFlew++; damageEnemy(s, e, ws.dmg * ws.scale, x / d, y / d, 60); } });
  s.snakeKills += s.kills - k0;
  addFx(s, { type: 'snakescales', x: S.cx, y: S.cy, r: B, t: 0, life: 0.5 });
  s.events.push('snakeburst');
}

// Лучина: w.luch {id, t s since it flared, k beats gone, L the shadows}, a shadow {e its owner's id (0: it has fallen and the shadow
// stays), x, y, r, type, ux, uy the way it lies, d how far from the light, len}; w.shades (Театр теней): those on the run, the
// same and {id, t}, going round him. A foe bitten by one of them carries the flare's number (e.luchR); one that throws a shadow is
// dazzled (e.luchT, renewed on each step): it neither steps nor bites.
// `near`: no foe counts as nearer the light than that; `look`: so many of the nearest are tried; `apart`: rad between two owners;
// `pad`: how much wider than its owner a shadow begins; `wide`: at most so many times as wide at its end
const LUCH = { near: 26, look: 16, apart: 0.35, pad: 3, wide: 3.2 };
const luchFit = o => swordFair(o) && !o.prop && o.state !== 'hide' && o.state !== 'sky';
function shadeLie(s, ws, c) {   // away from the light, and it is in his hand
  const dx = c.x - s.hero.x, dy = c.y - s.hero.y, d = Math.hypot(dx, dy) || 1;
  c.ux = dx / d; c.uy = dy / d; c.d = Math.max(LUCH.near, d); c.len = ws.len * s.stats.area * (0.75 + c.r / 20);
}
const shadeHalf = (c, a) => (c.r + LUCH.pad) * Math.min(LUCH.wide, 1 + a / c.d);
function inShade(c, o) {
  const x = o.x - c.x, y = o.y - c.y, a = x * c.ux + y * c.uy;
  return a > 0 && a < c.len + o.r * 0.5 && Math.abs(y * c.ux - x * c.uy) < shadeHalf(c, a) + o.r * 0.5;
}
function luchinaAct(s, w, ws, dt) {
  const F = w.luch;
  if (w.shades) shadesRun(s, w, ws, dt);
  if (!F) {
    if ((w.cd -= dt) > 0) return;
    const L = luchPick(s, ws);
    if (!L.length) { w.cd = 0.15; return; }
    w.luch = { id: ++s.luchN, t: 0, k: 0, L }; s.luchCast += L.length;
    if (s.stats.tale > 0 && !s.tale) taleCall(s, ws);   // Сказочница
    s.events.push('luch');
    return;
  }
  F.t += dt;
  for (const c of F.L) {
    const e = c.e ? s.enemies.find(o => o.id === c.e) : null;
    if (e && luchFit(e)) { c.x = e.x; c.y = e.y; c.r = e.r; if (!e.boss) { e.luchT = 0.1; e.slowT = Math.max(e.slowT || 0, 0.1); e.slowBy = 'dazzle'; } } else c.e = 0;
    shadeLie(s, ws, c);
  }
  if (F.t < ws.beat * (F.k + 1)) return;
  luchBite(s, ws, F);
  if (F.k < ws.bites) return;
  w.luch = null; w.cd = ws.cd * s.stats.cd;
  if (ws.walk) { w.shades = (w.shades || []).concat(F.L.map(c => ({ ...c, id: F.id, t: 0 }))); s.events.push('luchrun'); } else s.events.push('luchout');
}
// who is to throw a shadow: of the nearest, those whose shadows cover the most others, no two of them side by side
function luchPick(s, ws) {
  const h = s.hero, A = s.stats.area, near = [], all = [], L = [];
  forEnemiesNear(s, h.x, h.y, (ws.reach + ws.len * 1.5) * A, e => { if (!luchFit(e)) return; all.push(e); const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < ws.reach * A && inSight(s, e)) near.push([d, e]); });
  near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id);
  const T = near.slice(0, LUCH.look).map(([, e]) => {
    const c = { e: e.id, x: e.x, y: e.y, r: e.r, type: e.type, ux: 0, uy: 0, d: 0, len: 0 };
    shadeLie(s, ws, c);
    let n = e.boss ? 3 : 0;   // a guardian's own share is worth three
    for (const o of all) if (o !== e && inShade(c, o)) n++;
    return [n, c];
  });
  while (L.length < ws.count) {
    let best = null;
    for (const p of T) if ((!best || p[0] > best[0]) && !L.some(c => c.ux * p[1].ux + c.uy * p[1].uy > Math.cos(LUCH.apart))) best = p;
    if (!best) break;
    L.push(best[1]);
  }
  return L;
}
function luchBite(s, ws, F) {
  const h = s.hero, k0 = s.kills, hit = [], own = [];
  F.k++; s.luchBeats++;
  forEnemiesNear(s, h.x, h.y, (ws.reach + ws.len * 1.5) * s.stats.area + 30, e => {
    if (!luchFit(e)) return;
    if (F.L.some(c => c.e !== e.id && inShade(c, e))) hit.push(e); else if (F.L.some(c => c.e === e.id)) own.push(e);
  });
  for (const e of hit) { damageEnemy(s, e, ws.dmg, 0, 0, 0); shadeGrip(s, ws, e); }
  for (const e of own) damageEnemy(s, e, ws.dmg * ws.own, 0, 0, 0);
  s.luchBit += hit.length; s.luchBest = Math.max(s.luchBest, hit.length); s.luchKills += s.kills - k0;
  s.events.push(hit.length ? 'luchbite' + F.k % 3 : 'luchtick');
}
function shadeGrip(s, ws, e) {   // claws out of the ground
  if (!e.dead && !e.boss) { e.slowT = Math.max(e.slowT || 0, ws.grip); e.slowBy = 'shade'; }
  if (s.fx.length < 220) addFx(s, { type: 'luchbite', x: e.x, y: e.y, r: e.r, k: e.id % 4, t: 0, life: 0.28 });
}
function shadesRun(s, w, ws, dt) {   // Театр теней: loose, they go round him and bite each foe once
  const k0 = s.kills;
  let n = 0;
  for (const c of w.shades) {
    const v = (c.id % 2 ? 1 : -1) * Math.PI / 2 * ws.turn / ws.walk * Math.sin(Math.PI * Math.min(1, c.t / ws.walk)) * dt, ux = c.ux - c.uy * v, uy = c.uy + c.ux * v, m = Math.hypot(ux, uy);   // slowly, faster, slowly
    c.t += dt; c.d = Math.max(LUCH.near, c.d - ws.pull * dt); c.ux = ux / m; c.uy = uy / m; c.x = s.hero.x + c.ux * c.d; c.y = s.hero.y + c.uy * c.d;
    forEnemiesNear(s, c.x + c.ux * c.len * 0.5, c.y + c.uy * c.len * 0.5, c.len * 0.5 + 34, e => {
      if (e.luchR === c.id || !luchFit(e) || !inShade(c, e)) return;
      e.luchR = c.id; n++;
      damageEnemy(s, e, ws.dmg, c.ux, c.uy, 0); shadeGrip(s, ws, e);
    });
  }
  if (n) { s.luchRan += n; s.luchKills += s.kills - k0; if (s.t - s.luchSnd > 0.12) { s.luchSnd = s.t; s.events.push('luchsnap'); } }
  w.shades = w.shades.filter(c => c.t < ws.walk);
  if (!w.shades.length) w.shades = null;
}

// Стеклянные бусы: a bead {id, c its colour, x, y, vx, vy, t s on the ground, n feet that slipped on it, d how far it has rolled};
// one about to be knocked over: e.topT s left, e.topG how far down the row, e.topX, e.topY the way; e.downT s it lies yet, of e.downL;
// e.beadAt: when it last fell
const beadFit = e => swordFair(e) && !e.prop && !e.boss && (!e.state || (e.state === 'cast' && !!ENEMIES[e.type].ranged)) && !e.hurl && !e.lasso && !e.bub && !e.net && !e.pile && !(e.downT > 0) && !(e.yawnT > 0) && !(e.napT > 0) && !ENEMIES[e.type].float && !CONFIG.hero.beads.over.includes(e.type);
function beadSnap(s) {
  const C = CONFIG.hero.beads, h = s.hero, lv = s.stats.beads, n = C.n + C.nPer * (lv - 1), a0 = ++s.beadN * 0.9;
  s.beadOff = true; s.beadCd = C.every + C.everyPer * (lv - 1); s.beadRow = 0;
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * Math.PI * 2, v = (C.v[0] + (C.v[1] - C.v[0]) * (i * 0.618 % 1)) * s.stats.area;
    s.beads.push({ id: s.beadN * 100 + i, c: i % 6, x: h.x + Math.cos(a) * 3, y: h.y + 4 + Math.sin(a) * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, n: 0, d: i });
  }
  addFx(s, { type: 'beadsnap', x: h.x, y: h.y, t: 0, life: 0.5, seed: s.beadN % 97 });
  s.events.push('beadsnap');
}
function beadSystem(s, dt) {
  const C = CONFIG.hero.beads, h = s.hero, drag = Math.exp(-C.fric * dt), k0 = s.kills;
  let gone = false, got = 0;
  for (const b of s.beads) {
    b.t += dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.d += Math.hypot(b.vx, b.vy) * dt; b.vx *= drag; b.vy *= drag;
    if (b.t > C.wait && h.hp > 0 && Math.hypot(b.x - h.x, b.y - h.y - 4) < C.pick) { b.n = 99; got++; gone = true; addFx(s, { type: 'beadget', x: b.x, y: b.y, k: b.c, t: 0, life: 0.35 }); continue; }
    if (b.t >= C.life) { gone = true; continue; }
    let e = null, near = 1e9;
    forEnemiesNear(s, b.x, b.y - 4, 2, o => { const d = Math.hypot(o.x - b.x, o.y - b.y + 4); if (d < near && !(o.topT > 0) && !(s.t - o.beadAt < C.again + C.down) && beadFit(o)) { near = d; e = o; } });
    if (!e) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, a = b.id * 2.4 + b.n * 1.9;
    beadFall(s, e, dx / d, dy / d, 0); s.beadTrips++;
    b.vx = Math.cos(a) * C.kick; b.vy = Math.sin(a) * C.kick;
    if (++b.n >= C.trips) { gone = true; addFx(s, { type: 'beadcrack', x: b.x, y: b.y, k: b.c, t: 0, life: 0.3 }); }
  }
  if (got) {
    const hp = Math.min(h.maxHp, h.hp + got * C.mend);
    s.beadGot += got; s.beadMend += hp - h.hp; h.hp = hp; s.beadCd -= got * C.quick;
    s.events.push('beadget' + s.beadGot % 3);
  }
  if (gone) s.beads = s.beads.filter(b => b.t < C.life && b.n < C.trips);
  for (const e of s.enemies) if (e.topT > 0 && (e.topT -= dt) <= 0) { e.topT = 0; if (beadFit(e)) beadFall(s, e, e.topX, e.topY, e.topG); }
  s.beadKills += s.kills - k0;
  if (s.beadOff && (s.beadCd -= dt) <= 0) {
    s.beadOff = false; s.beadCd = 0;
    if (s.stats.beads > 0) { addFx(s, { type: 'beadset', x: h.x, y: h.y, t: 0, life: 0.6 }); s.events.push('beadset'); }
  }
}
// over it goes, and takes those behind it along; `g`: how many fell before it in the row
function beadFall(s, e, ux, uy, g) {
  const C = CONFIG.hero.beads, x = e.x + ux * 9, y = e.y + uy * 9, L = [];
  e.beadAt = s.t;
  e.dazeT = Math.max(e.dazeT || 0, e.elite ? C.down / 2 : C.down);
  if (!e.elite) e.downT = e.downL = C.down;
  s.beadFell++; s.beadBest = Math.max(s.beadBest, ++s.beadRow);
  addFx(s, { type: 'beadslip', x: e.x, y: e.y, ux, uy, t: 0, life: 0.35 });
  s.events.push('beadslip' + Math.min(2, g));
  damageEnemy(s, e, (C.dmg + C.dmgPer * (Math.max(1, s.stats.beads) - 1)) * (g ? C.share : 1), ux, uy, C.kb);
  if (e.state === 'cast') { e.state = null; e.actCd = ENEMIES[e.type].ranged.every / 2; }   // the shot is lost
  if (g >= C.chain) return;
  forEnemiesNear(s, x, y, C.reach, o => { if (o !== e && !(o.topT > 0) && !(s.t - o.beadAt < C.again + C.down) && beadFit(o)) L.push(o); });
  L.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y) || p.id - q.id);
  for (const o of L.slice(0, C.fan)) { o.topT = C.step; o.topG = g + 1; o.topX = ux; o.topY = uy; }
}

// Сказочница: s.tale {id, k wolf | owl | hare, t s it has been out, n beats done, dmg of a shadow's bite, x, y where it is (the wolf's
// jaws, the hare's paws); the wolf: a, d which way and how far, toA, toD where to next; the hare: a, x0, y0, x1, y1 its hop}
const TALE_BEASTS = ['wolf', 'owl', 'hare'];
const taleEnd = (C, K) => C.lead + K.beat * (K.beats - 1) + C.out;
function taleCall(s, ws) {
  const C = CONFIG.hero.tale, h = s.hero, k = TALE_BEASTS[s.taleN % 3];
  const B = s.tale = { id: ++s.taleN, k, t: 0, n: 0, dmg: ws.dmg, x: h.x, y: h.y, a: 0, d: 0, toA: 0, toD: 0, x0: h.x, y0: h.y, x1: h.x, y1: h.y };
  if (k === 'wolf') { taleAim(s, B, Math.atan2(h.dirY || 0, h.dirX || h.facing), Math.PI); B.a = B.toA; B.d = B.toD; taleWolfAt(s, B); }
  if (k === 'hare') { if (h.moving) B.a = Math.atan2(-h.dirY, -h.dirX); else { taleAim(s, B, h.facing < 0 ? Math.PI : 0, Math.PI); B.a = B.toA; } }   // off behind her, or, if she stands, into the thick of them
  s.events.push('tale' + k);
}
// where the wolf is to snap next: of 24 ways round and two ranges, where the most stand; the nearest to `a0` if it is all the same
function taleAim(s, B, a0, swing) {
  const K = CONFIG.hero.tale.wolf, h = s.hero, A = s.stats.area;
  let bn = -1;
  for (let i = 0; i < 24; i++) {
    const q = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;
    if (Math.abs(q) > swing) continue;
    for (const d of [K.near, K.far]) {
      let n = 0;
      forEnemiesNear(s, h.x + Math.cos(a0 + q) * d * A, h.y + Math.sin(a0 + q) * d * A, K.r * A, e => { if (luchFit(e)) n += e.boss ? 3 : 1; });
      if (n > bn) { bn = n; B.toA = a0 + q; B.toD = d; }
    }
  }
}
function taleWolfAt(s, B) { const A = s.stats.area; B.x = s.hero.x + Math.cos(B.a) * B.d * A; B.y = s.hero.y + Math.sin(B.a) * B.d * A; }
// Сон-трава: s.yawnW counts the yawns that ran through a crowd. A foe has e.yawnT s of its yawn left, then e.napT of e.napD asleep;
// e.yawnW: the last one it caught, so none yawns twice at one go
const yawnFit = o => thrallFree(o) && !o.boss && !o.ride && !o.calm && !o.den && !(o.huskTo > 0) && !(o.feastT > 0) && !(o.frogT > 0) && !(o.irisT > 0) && !(o.gildT > 0) && !(o.gazeT > 0) && !(o.jigT > 0) && !(o.fernT > 0) && !(o.swapT > 0) && !(o.downT > 0) && !(o.yawnT > 0) && !(o.napT > 0) && o.toySt !== 'spin' && !ENEMIES[o.type].egg && !ENEMIES[o.type].thief && (!o.state || (o.state === 'cast' && !!ENEMIES[o.type].ranged));
function napDeep(s) { const K = CONFIG.hero.yawn; return K.deep + K.deepPer * (Math.max(1, s.stats.yawn) - 1); }
function yawnSystem(s, dt) {
  const K = CONFIG.hero.yawn, h = s.hero, lv = s.stats.yawn;
  if (s.yawnT > 0) { s.yawnT -= dt; if (s.yawnT > 0) return; s.yawnT = 0; s.events.push('yawnready'); }
  if (h.hp <= 0 || s.over) return;
  let a = null, n = 0, near = K.at;
  const far = e => Math.hypot(e.x - h.x, e.y - h.y), L = [];
  forEnemiesNear(s, h.x, h.y, K.sees + 20, e => { const d = far(e); if (d >= K.sees || !yawnFit(e)) return; if (ENEMIES[e.type].ranged) L.push(e); if (d >= K.at) return; n++; if (d < near) { near = d; a = e; } });
  if (n < K.need) return;
  s.yawnT = K.every + K.everyPer * (lv - 1); s.yawnW++; s.yawnRow = 0; s.yawnLeft = K.most + K.mostPer * (lv - 1);
  s.events.push('yawnpuff');
  for (const e of [a, ...L.filter(e => e !== a).sort((p, q) => far(p) - far(q) || p.id - q.id).slice(0, K.casters)]) {   // the nearest, and those who shoot from afar
    addFx(s, { type: 'yawnpuff', x: h.x, y: h.y, ux: e.x - h.x, uy: e.y - h.y, t: 0, life: 0.6 });
    yawnStart(s, e);
  }
}
function yawnStart(s, e) {
  const R = ENEMIES[e.type].ranged; if (R) e.actCd = Math.max(e.actCd || 0, R.every / 2);   // the spell is yawned away
  e.state = null; e.yawnT = CONFIG.hero.yawn.yawn; e.yawnW = s.yawnW; e.kbx = e.kby = 0; e.napF = s.hero.x < e.x;
  s.yawnLeft--; s.yawnF++; s.yawnBest = Math.max(s.yawnBest, ++s.yawnRow);
  if (s.yawnRow === CONFIG.hero.yawn.dream && !s.dreamN) { s.dreamN = 1; s.dreamAt = s.t; s.events.push('dreamup'); }   // a prophetic dream comes
  if (s.t - s.yawnSnd > 0.11) { s.yawnSnd = s.t; s.events.push('yawn' + (e.r > 8 ? 2 : e.r < 5 ? 0 : 1)); }
}
function yawnPass(s, e) {   // it catches
  const K = CONFIG.hero.yawn, L = [], far = o => Math.hypot(o.x - e.x, o.y - e.y) - (ENEMIES[o.type].ranged ? K.keen : 0);
  forEnemiesNear(s, e.x, e.y, K.reach + K.keen, o => { if (o !== e && o.yawnW !== s.yawnW && yawnFit(o) && far(o) < K.reach) L.push(o); });
  L.sort((p, q) => far(p) - far(q) || p.id - q.id);
  for (const o of L.slice(0, K.fan)) if (s.yawnLeft > 0) yawnStart(s, o);
}
function dreamTrue(s, d, by, fx, fy) {   // the prophetic dream comes true: he saw the blow (`by`, from `fx, fy`) coming, and whoever dealt it falls asleep
  const K = CONFIG.hero.yawn, h = s.hero, px = fx ?? h.x, py = fy ?? h.y; let a = null, near = K.sees;
  s.dreamN = 0; s.dreams++; s.dreamSaved += d; h.iframes = Math.max(h.iframes, K.awake);
  addFx(s, { type: 'dreamed', x: h.x, y: h.y, flip: h.facing < 0, t: 0, life: 0.9 });
  s.events.push('dreamed');
  forEnemiesNear(s, px, py, near, e => { if (e.type !== by || !yawnFit(e)) return; const q = Math.hypot(e.x - px, e.y - py); if (q < near) { near = q; a = e; } });
  if (!a) return;
  addFx(s, { type: 'yawnpuff', x: h.x, y: h.y, ux: a.x - h.x, uy: a.y - h.y, t: 0, life: 0.6 });
  s.yawnLeft = Math.max(1, s.yawnLeft); yawnStart(s, a);
}
function napHold(s, e, dt) {   // no steps, no bites, no spells
  const K = CONFIG.hero.yawn;
  e.kbx = e.kby = 0;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (s.freezeT > 0) return;   // Ледяная печать
  if (e.yawnT > 0) {
    const t0 = K.yawn - e.yawnT; e.yawnT -= dt;
    if (t0 < K.gap && K.yawn - e.yawnT >= K.gap && e.yawnW === s.yawnW) yawnPass(s, e);
    if (e.yawnT > 0) return;
    e.yawnT = 0; e.napT = e.napD = (K.nap + K.napPer * (Math.max(1, s.stats.yawn) - 1)) * (e.elite ? K.elite : 1);
    if (s.t - s.napSnd > 0.5) { s.napSnd = s.t; s.events.push('nap' + e.id % 2); }
  } else if ((e.napT -= dt) <= 0) { e.napT = 0; e.stateT = 0; addFx(s, { type: 'napoff', x: e.x, y: e.y, r: e.r, k: e.id % 3, t: 0, life: 0.45 }); }   // slept its fill
}
function napWake(s, e) {   // struck in its sleep
  e.napT = 0; e.stateT = 0; e.dazeT = Math.max(e.dazeT || 0, CONFIG.hero.yawn.groggy); s.napHits++; if (e.hp <= 0) s.napFelled++;
  addFx(s, { type: 'napwake', x: e.x, y: e.y, r: e.r, k: e.id % 3, flip: s.hero.x < e.x, t: 0, life: 0.6 });
  if (s.t - s.yawnSnd > 0.06) { s.yawnSnd = s.t; s.events.push('napwake'); }
}
// Змеёвка: s.gild, the little snake she is now {t s since she turned, n foes gilded, x0, y0 where, way the last points of her way, x, y, x, y…}; s.gildT
// s till she can again. A golden foe has e.gildT s left of gildD: a statue. Felled, it lies in s.gildQ {x, y, t, dmg} till it flies to pieces, so one
// sets off the next
const gildFit = o => irisFit(o) && !(o.gildT > 0);
const gildBusy = s => { const h = s.hero; return h.hp <= 0 || s.over || h.dashT > 0 || h.fly || h.pullT > 0 || h.tumT > 0 || s.swap || (s.sail && s.sail.ride && !s.sail.end) || (s.shaft && s.shaft.ride); };
function gildSystem(s, dt) {
  const K = CONFIG.hero.gild, h = s.hero;
  for (const q of s.gildQ) if ((q.t -= dt) <= 0) gildBurst(s, q);
  if (s.gildQ.some(q => q.t <= 0)) s.gildQ = s.gildQ.filter(q => q.t > 0);
  const G = s.gild;
  if (!G) {
    if (s.gildT > 0) { s.gildT -= dt; if (s.gildT <= 0) s.events.push('gildready'); return; }
    if (!(s.stats.gild > 0) || gildBusy(s)) return;
    let n = 0;
    forEnemiesNear(s, h.x, h.y, K.near + 20, e => { if (swordFair(e) && !e.prop && !e.illusion && e.dmg > 0 && !(e.gildT > 0) && Math.hypot(e.x - h.x, e.y - h.y) < K.near + e.r) n++; });
    s.gildNear = n;
    if (n < K.need && !(h.hurt > 0)) return;   // three about her, or a wound
    s.gildNear = 0; s.gild = { t: 0, n: 0, x0: h.x, y0: h.y, way: [h.x, h.y] }; s.gildN++; h.iframes = Math.max(h.iframes, 0.1); h.snareT = 0;
    addFx(s, { type: 'gildslip', x: h.x, y: h.y, flip: h.facing < 0, t: 0, life: 0.45 });
    s.events.push('gildslip');
    gildSweep(s, s.gild, h.x, h.y, K.near);   // those who pressed her, all at once
    return;
  }
  G.t += dt; h.iframes = Math.max(h.iframes, 0.1);
  const W = G.way, l = W.length;
  if (Math.hypot(h.x - W[l - 2], h.y - W[l - 1]) > 1) { W.push(h.x, h.y); if (l > 80) W.splice(0, 2); }
  gildSweep(s, G, h.x, h.y, K.r);
  for (let i = W.length - 12; i >= 0 && i >= W.length - 44; i -= 10) gildSweep(s, G, W[i], W[i + 1], K.r);   // …and all along her tail
  if (G.t < K.t) return;
  s.gild = null; s.gildT = K.every; s.gildBest = Math.max(s.gildBest, G.n); h.iframes = Math.max(h.iframes, K.after);
  addFx(s, { type: 'gildup', x: h.x, y: h.y, t: 0, life: 0.4 });
  s.events.push('gildup');
}
function gildSweep(s, G, x, y, r) { forEnemiesNear(s, x, y, r + 20, e => { if (Math.hypot(e.x - x, e.y - y) < r + e.r && gildFit(e)) gildTouch(s, G, e); }); }
function gildTouch(s, G, e) {
  const K = CONFIG.hero.gild;
  e.gildD = e.gildT = K.hold * (e.elite ? K.elite : 1); e.state = null; e.kbx = e.kby = 0; e.gildF = s.hero.x < e.x;
  G.n++; s.gildG++;
  addFx(s, { type: 'gildtouch', x: e.x, y: e.y, r: e.r, t: 0, life: 0.35 });
  if (s.t - s.gildSnd > 0.07) { s.gildSnd = s.t; s.events.push('gildtouch' + s.gildG % 3); }
}
function gildHold(s, e, dt) {   // no steps, no bites, no spells; gold is heavy, no blow moves it
  e.kbx = e.kby = 0;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (s.freezeT > 0) return;   // Ледяная печать
  if ((e.gildT -= dt) <= 0) { e.gildT = 0; e.stateT = 0; addFx(s, { type: 'gildoff', x: e.x, y: e.y, r: e.r, t: 0, life: 0.4 }); if (s.t - s.gildSnd > 0.07) { s.gildSnd = s.t; s.events.push('gildoff'); } }
}
function gildCrack(s, e) {   // felled
  const K = CONFIG.hero.gild, h = s.hero, hp0 = h.hp;
  e.gildT = 0; s.gildBroke++;
  if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + K.mend);
  if (h.hp > hp0) { s.gildMend += h.hp - hp0; addFx(s, { type: 'gildmend', x: e.x, y: e.y, k: s.gildBroke % 7, t: 0, life: 0.55 }); }
  s.gildQ.push({ x: e.x, y: e.y, t: K.fuse, dmg: K.dmg + e.maxHp * K.share });
  if (s.gildBroke % K.coin === 0) s.pickups.push({ kind: 'coin', x: e.x, y: e.y, v: 1 });
}
function gildBurst(s, q) {
  const K = CONFIG.hero.gild, k0 = s.kills, src = s.dmgSrc; let n = 0;
  s.dmgSrc = null;
  forEnemiesNear(s, q.x, q.y, K.burst + 20, e => {
    if (!swordFair(e) || e.prop || e.state === 'hide' || e.state === 'sky') return;
    const x = e.x - q.x, y = e.y - q.y, d = Math.hypot(x, y) || 1;
    if (d >= K.burst + e.r) return;
    n++; damageEnemy(s, e, q.dmg, x / d, y / d, K.kb);
  });
  s.dmgSrc = src; s.gildHit += n; s.gildKills += s.kills - k0;
  addFx(s, { type: 'gildburst', x: q.x, y: q.y, r: K.burst, k: s.gildBroke % 7, t: 0, life: 0.45 });
  if (s.t - s.gildSnd > 0.05) { s.gildSnd = s.t; s.events.push('gildburst' + s.gildBroke % 3); }
}
function taleSystem(s, dt) {
  const C = CONFIG.hero.tale, B = s.tale, K = C[B.k], h = s.hero, A = s.stats.area;
  B.t += dt;
  if (B.k === 'wolf') {
    const look = C.lead + K.beat * (B.n - 1) + K.look;
    if (B.n > 0 && B.n < K.beats && B.t >= look && B.t - dt < look) taleAim(s, B, B.a, K.swing);
    B.a += Math.max(-K.turn * dt, Math.min(K.turn * dt, B.toA - B.a)); B.d += Math.max(-K.ease * dt, Math.min(K.ease * dt, B.toD - B.d));
    taleWolfAt(s, B);
  } else if (B.k === 'owl') { B.x = h.x; B.y = h.y; } else { const q = Math.min(1, Math.max(0, (B.t - C.lead - K.beat * (B.n - 1)) / K.beat)); if (B.n > 0) { B.x = B.x0 + (B.x1 - B.x0) * q; B.y = B.y0 + (B.y1 - B.y0) * q; } else { B.x = h.x; B.y = h.y; } }
  if (B.n < K.beats && B.t >= C.lead + K.beat * B.n) {
    const last = ++B.n >= K.beats, k0 = s.kills;
    if (B.k === 'wolf') taleBite(s, B, K, K.r * A); else if (B.k === 'owl') taleFlap(s, B, K, K.r * A, last); else taleHop(s, B, K, K.r * A, last);
    s.taleKills += s.kills - k0;
  }
  if (B.t >= taleEnd(C, K)) s.tale = null;
}
function taleNear(s, x, y, R) { const L = []; forEnemiesNear(s, x, y, R, e => { if (luchFit(e)) L.push(e); }); return L; }
function taleBite(s, B, K, R) {
  const L = taleNear(s, B.x, B.y, R);
  s.taleBites++; s.taleBit += L.length; s.taleBest = Math.max(s.taleBest, L.length);
  for (const e of L) { if (e.dead) continue; damageEnemy(s, e, B.dmg * K.dmg, 0, 0, 0); if (!e.dead && !e.boss) e.dazeT = Math.max(e.dazeT || 0, K.daze); }
  addFx(s, { type: 'talebite', x: B.x, y: B.y, r: R, n: L.length, t: 0, life: 0.25 });
  s.events.push(L.length ? 'talebite' : 'talesnap');
}
function taleFlap(s, B, K, R, last) {
  const L = taleNear(s, B.x, B.y, R);
  s.taleBlown += L.length;
  for (const e of L) {
    if (e.dead) continue;
    const dx = e.x - B.x, dy = e.y - B.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, B.dmg * K.dmg, dx / d, dy / d, K.kb);
    if (last && !e.dead && !e.boss) e.dazeT = Math.max(e.dazeT || 0, K.daze);
  }
  addFx(s, { type: 'taleflap', x: B.x, y: B.y, r: R, last, t: 0, life: 0.4 });
  s.events.push('taleflap');
}
function taleHop(s, B, K, R, last) {
  if (B.lured > 0) s.taleLured = Math.max(s.taleLured, B.lured);
  if (last) {
    const L = taleNear(s, B.x, B.y, R);
    s.taleBonk += L.length;
    for (const e of L) { if (e.dead) continue; damageEnemy(s, e, B.dmg * K.dmg, 0, 0, 0); if (!e.dead && !e.boss) e.dazeT = Math.max(e.dazeT || 0, K.daze); }
    addFx(s, { type: 'talebonk', x: B.x, y: B.y, r: R, n: L.length, t: 0, life: 0.45 });
    s.events.push(L.length ? 'talebonk' : 'talegone');
    return;
  }
  const go = B.n <= K.run;
  B.x0 = B.x; B.y0 = B.y; B.x1 = B.x + (go ? Math.cos(B.a) * K.step : 0); B.y1 = B.y + (go ? Math.sin(B.a) * K.step : 0);
  if (go || B.n % 2) s.events.push('talehop');
}

// Гусли-самогуды: w.tune {id, k the beat it is at, t s till that beat, dir which way the ring goes, n dancers at the last beat},
// w.smokes {x, y, t, tick, r, life, id}. A dancer carries the tune's number (e.jigN), how long it is held yet (e.jigT, renewed on each
// beat), its hop (e.jigX, e.jigY steps a second for e.jigD s, e.jigA s since it left the ground) and the beats it has danced
// (e.jigK). `lead`: s before the first beat; `air`: the share of a beat a hop lasts; `near`, `far`: how near and far from the hero
// the ring goes; `elite`: how much of a hop an elite makes; `lag`: s a dancer is held past the beat
const JIG = { lead: 0.3, air: 0.7, near: 32, far: 62, elite: 0.5, lag: 0.12 };
const jigFit = o => quiltFit(o) && !ENEMIES[o.type].egg && !(o.toySt === 'spin') && !(o.swapT > 0) && !(o.gazeT > 0) && !(o.quiltN > 0);
function gusliAct(s, w, ws, dt) {
  const h = s.hero, T = w.tune;
  if (w.smokes) gusliReek(s, w, ws, dt);
  if (!T) {
    if ((w.cd -= dt) > 0) return;
    const near = gusliNear(s, ws);
    if (!near.length && !gusliBosses(s, ws).length) { w.cd = 0.15; return; }
    w.tune = { id: ++s.gusN, k: 0, t: JIG.lead, dir: s.gusN % 2 ? 1 : -1, n: 0 };
    if (s.stats.solo > 0) soloCall(s, w.tune, JIG.lead);   // Гусляр: the hardiest goes first, the ring makes do with the rest
    for (const e of near.filter(e => !(e.jigT > 0)).slice(0, ws.count)) jigTake(s, w.tune, ws, e, JIG.lead);
    s.events.push('gusli');
    return;
  }
  if ((T.t -= dt) <= 0) gusliBeat(s, w, ws, T);
}
// the foes within earshot who could dance and do not yet, the nearest first
function gusliNear(s, ws) {
  const h = s.hero, R = ws.range * s.stats.area, near = [];
  forEnemiesNear(s, h.x, h.y, R, e => { if (!(e.jigT > 0) && jigFit(e) && inSight(s, e)) near.push([Math.hypot(e.x - h.x, e.y - h.y), e]); });
  return near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id).map(p => p[1]);
}
function gusliBosses(s, ws) {
  const L = [];
  forEnemiesNear(s, s.hero.x, s.hero.y, ws.range * s.stats.area, e => { if (e.boss && swordFair(e)) L.push(e); });
  return L;
}
function jigTake(s, T, ws, e, t) { e.jigN = T.id; e.jigK = 0; e.state = null; e.kbx = e.kby = 0; s.gusDanced++; jigHop(s, T, ws, e, t); }
// one hop on, round the hero, and in or out into the ring
function jigHop(s, T, ws, e, t) {
  const h = s.hero, dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, R = Math.max(JIG.near + e.r, Math.min(JIG.far, d));
  const hop = ws.hop * (e.elite ? JIG.elite : 1), a = hop / R * T.dir, c = Math.cos(a), n = Math.sin(a), ux = dx / d, uy = dy / d;
  let mx = h.x + (ux * c - uy * n) * R - e.x, my = h.y + (ux * n + uy * c) * R - e.y;
  const l = Math.hypot(mx, my) || 1, q = Math.min(1, hop * 1.3 / l);
  e.jigD = t * JIG.air; e.jigX = mx * q / e.jigD; e.jigY = my * q / e.jigD; e.jigA = 0; e.jigT = t + JIG.lag; e.jigK++;
}
function jigHold(e, dt) {   // in the ring: no bites, no spells, though a blow still shoves it
  e.jigT -= dt;
  if (e.jigA < e.jigD) { const q = Math.min(dt, e.jigD - e.jigA); e.x += e.jigX * q; e.y += e.jigY * q; }
  e.jigA += dt;
  e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
}
// all the dancers come down at once
function gusliBeat(s, w, ws, T) {
  const last = T.k >= ws.beats - 1, blow = ws.dmg * (1 + ws.rise * T.k) * (last ? ws.fin : 1), R = ws.r * s.stats.area, k0 = s.kills, mark = ++s.gusStamps;
  const D = s.enemies.filter(e => e.jigT > 0 && e.jigN === T.id && jigFit(e)), L = D.filter(e => e.solo !== T.id), star = D.find(e => e.solo === T.id), side = gusliBosses(s, ws);
  if (star) star.jigS = mark;   // Гусляр's soloist: nobody stamps on its toes
  for (const e of L) e.jigS = mark;
  for (const e of side) e.jigS = mark;
  for (const e of L) forEnemiesNear(s, e.x, e.y, R, o => { if (o.jigS !== mark && !o.prop && swordFair(o)) { o.jigS = mark; side.push(o); } });
  T.n = L.length; s.gusHits += L.length + side.length; s.gusBest = Math.max(s.gusBest, L.length);
  for (const e of L) damageEnemy(s, e, blow, 0, 0, 0);
  for (const e of side) if (!e.dead) damageEnemy(s, e, blow * (e.boss ? 1 : ws.spl), 0, 0, 0);
  s.gusKills += s.kills - k0;
  const on = L.filter(e => !e.dead && jigFit(e));
  s.events.push(last ? 'jigend' : 'jig' + T.k % 8);
  if (star) soloKick(s, T, ws, star, last);
  if (last) {
    for (const e of on) { e.jigT = 0; e.dazeT = Math.max(e.dazeT || 0, ws.daze); }
    if (ws.smoke) { (w.smokes || (w.smokes = [])).push({ x: s.hero.x, y: s.hero.y, t: 0, tick: 0, r: ws.reek * s.stats.area, life: ws.smoke, id: T.id }); s.events.push('jigsmoke'); }
    w.tune = null; w.cd = ws.cd * s.stats.cd;
    return;
  }
  for (const e of on) jigHop(s, T, ws, e, ws.beat);
  let n = on.length;
  for (const e of side) if (n < ws.most && !e.dead && !(e.jigT > 0) && jigFit(e)) { jigTake(s, T, ws, e, ws.beat); n++; }
  if (n < ws.count) for (const e of gusliNear(s, ws)) { if (n >= ws.count) break; jigTake(s, T, ws, e, ws.beat); n++; }   // the ring has thinned out: others are called in
  if (s.stats.solo > 0 && T.k < ws.beats - 2 && !(star && !star.dead && star.jigT > 0)) soloCall(s, T, ws.beat);   // Гусляр: the soloist fell, another takes its place
  T.k++; T.t += ws.beat;
}
// Гусляр: the soloist. It wears the tune's number twice (e.jigN and e.solo) and is held as the ring is, but goes its own way (e.soloA)
function soloCall(s, T, t) {
  const h = s.hero, K = CONFIG.hero.solo;
  let b = null, bd = 0;
  forEnemiesNear(s, h.x, h.y, K.call, e => {
    if (e.jigT > 0 || !jigFit(e) || !inSight(s, e)) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (!b || e.maxHp > b.maxHp || (e.maxHp === b.maxHp && (d < bd || (d === bd && e.id < b.id)))) { b = e; bd = d; }
  });
  if (!b) return;
  b.jigN = b.solo = T.id; b.jigK = 0; b.state = null; b.kbx = b.kby = 0; b.soloA = Math.atan2(b.y - h.y, b.x - h.x);
  s.soloN++; soloHop(s, T, b, t);
  s.events.push('solo');
}
// a hop on to where the foes stand thickest, straight ahead if it is all the same
function soloHop(s, T, e, t) {
  const h = s.hero, K = CONFIG.hero.solo;
  let a = null, bn = -1;
  for (let i = 0; i < 12; i++) {
    const q = e.soloA + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, x = e.x + Math.cos(q) * K.step, y = e.y + Math.sin(q) * K.step, d = Math.hypot(x - h.x, y - h.y);
    if (d < K.near || d > K.call || Math.abs(x - h.x) > s.view.w / 2 - 12 || Math.abs(y - h.y) > s.view.h / 2 - 16) continue;   // it stays where he can see it
    let n = 0;
    forEnemiesNear(s, x, y, K.r, o => { if (o !== e && !o.prop && swordFair(o) && !(o.jigT > 0 && o.jigN === T.id)) n++; });
    if (n > bn) { bn = n; a = q; }
  }
  if (a === null) a = Math.hypot(e.x - h.x, e.y - h.y) < K.near ? Math.atan2(e.y - h.y, e.x - h.x) : Math.atan2(h.y - e.y, h.x - e.x);   // too near, or left behind: out, or back in
  e.soloA = a; e.jigD = t * JIG.air; e.jigX = Math.cos(a) * K.step / e.jigD; e.jigY = Math.sin(a) * K.step / e.jigD; e.jigA = 0; e.jigT = t + JIG.lag; e.jigK++;
}
function soloKick(s, T, ws, e, last) {
  const K = CONFIG.hero.solo, R = K.r * s.stats.area * (last ? K.wide : 1), blow = ws.dmg * K.dmg * (1 + ws.rise * T.k) * (last ? K.fin : 1) * (e.elite ? K.elite : 1), k0 = s.kills, L = [];
  forEnemiesNear(s, e.x, e.y, R, o => { if (o !== e && !o.prop && swordFair(o) && !(o.jigT > 0 && o.jigN === T.id)) L.push(o); });
  s.soloKicks++; s.soloHit += L.length; s.soloBest = Math.max(s.soloBest, L.length);
  addFx(s, { type: 'solokick', x: e.x, y: e.y + e.r * 0.6, r: R, last, sd: e.jigK % 2 ? 1 : -1, t: 0, life: last ? 0.45 : 0.3 });
  s.events.push(last ? 'soloend' : 'solokick');
  for (const o of L) {
    if (o.dead) continue;
    const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 1;
    damageEnemy(s, o, blow, dx / d, dy / d, K.kb);
  }
  if (last) {   // danced off its feet
    s.soloDone++; e.jigT = 0; e.dazeT = Math.max(e.dazeT || 0, K.daze);
    if (!e.dead) { s.pureHit = true; damageEnemy(s, e, e.maxHp * (e.elite ? K.wornE : K.worn), 0, 0, 0); s.pureHit = false; }
  } else soloHop(s, T, e, ws.beat);
  s.soloKills += s.kills - k0;
}
function gusliReek(s, w, ws, dt) {   // Дым коромыслом
  for (const c of w.smokes) {
    c.t += dt;
    if ((c.tick -= dt) > 0 || c.t >= ws.smoke) continue;
    c.tick += ws.tick;
    const k0 = s.kills, L = [];
    forEnemiesNear(s, c.x, c.y, c.r, e => { if (!e.prop && swordFair(e)) L.push(e); });
    for (const e of L) {
      if (e.dead) continue;
      if (!e.boss) { e.slowT = Math.max(e.slowT || 0, ws.tick + 0.1); e.slowBy = 'reek'; }
      const fl = e.flash; damageEnemy(s, e, ws.choke, 0, 0, 0); s.gusReek++;
      e.flash = fl;   // it chokes, nothing strikes it: no white flash
    }
    s.gusKills += s.kills - k0;
  }
  if (w.smokes.some(c => c.t >= ws.smoke)) w.smokes = w.smokes.filter(c => c.t < ws.smoke);
}

// Лоскутница: s.quilts, each {id, x, y the middle of where it is to lie, x0, y0 where she threw it from, t since then, n how
// many it covered, seed}. A foe under one carries its id (e.quiltN) and is held till it comes apart
const quiltFit = o => thrallFree(o) && !o.boss && !o.ride && !(o.feastT > 0) && !(o.frogT > 0) && !(o.irisT > 0) && !(o.gildT > 0) && !(o.yawnT > 0) && !(o.napT > 0) && (!o.state || o.state === 'latch');
function quiltSystem(s, dt) {
  const Q = CONFIG.hero.quilt, h = s.hero, end = Q.fly + Q.lie;
  for (const q of s.quilts) {
    const t0 = q.t;
    q.t += dt;
    if (t0 < Q.fly && q.t >= Q.fly) quiltLand(s, q);
    if (t0 < end && q.t >= end) s.events.push('quiltoff');
  }
  if (s.quilts.some(q => q.t >= end + Q.off)) s.quilts = s.quilts.filter(q => q.t < end + Q.off);
  s.quiltT -= dt;
  if (!(s.stats.quilt > 0) || s.scraps < Q.need || s.quiltT > 0 || h.hp <= 0) return;
  const p = quiltSpot(s);
  if (!p) { s.quiltT = 0.2; return; }
  s.quiltT = Q.gap; s.scraps -= Q.need;
  s.quilts.push({ id: ++s.quiltN, x: p.x, y: p.y, x0: h.x, y0: h.y, t: 0, n: 0, seed: s.quiltN * 5 % 83 });
  s.events.push('quilt');
}
// the middle of the foes a quilt would cover, laid where it covers the most; null: too few anywhere
function quiltSpot(s) {
  const Q = CONFIG.hero.quilt, h = s.hero, far = Math.hypot(Q.hw, Q.hh);
  let best = null, top = Q.min - 1, bd = 1e9;
  forEnemiesNear(s, h.x, h.y, Q.range, e => {
    if (!quiltFit(e) || !inSight(s, e)) return;
    let n = 0, x = 0, y = 0;
    forEnemiesNear(s, e.x, e.y, far, o => { if (quiltFit(o) && Math.abs(o.x - e.x) < Q.hw && Math.abs(o.y - e.y) < Q.hh) { n++; x += o.x; y += o.y; } });
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (n > top || (n === top && d < bd && best)) { best = { x: x / n, y: y / n }; top = n; bd = d; }
  });
  if (!best) return null;
  const dx = h.x - best.x, dy = h.y - best.y, d = Math.hypot(dx, dy) || 1, k = Math.min(Q.lead, d) / d;   // they walk on at her while it flies
  best.x += dx * k; best.y += dy * k;
  return best;
}
function quiltLand(s, q) {
  const Q = CONFIG.hero.quilt;
  forEnemiesNear(s, q.x, q.y, Math.hypot(Q.hw, Q.hh), e => {
    if (!quiltFit(e) || Math.abs(e.x - q.x) >= Q.hw || Math.abs(e.y - q.y) >= Q.hh) return;
    e.quiltN = q.id; e.state = null; e.kbx = e.kby = 0; q.n++;
  });
  s.quiltCovered += q.n; s.quiltBest = Math.max(s.quiltBest, q.n);
  s.events.push('quiltland');
}
// one under a quilt: no steps, no bites, no spells, though a blow still shoves it a little. False: it is free again
function quiltHold(s, e, dt) {
  const Q = CONFIG.hero.quilt, q = s.quilts.find(o => o.id === e.quiltN);
  if (!q || q.t >= Q.fly + Q.lie * (e.elite ? Q.elite : 1) || Math.abs(e.x - q.x) > Q.hw + 4 || Math.abs(e.y - q.y) > Q.hh + 4) { e.quiltN = 0; return false; }
  e.x += e.kbx * dt * 0.3; e.y += e.kby * dt * 0.3; e.kbx *= 0.86; e.kby *= 0.86;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  return true;
}
function quiltScrap(s, e) {   // a scrap of cloth flies to her
  s.scraps = Math.min(s.scraps + 1, CONFIG.hero.quilt.need * 2); s.quiltScraps++;
  if (e.quiltN > 0) s.quiltFelled++;
  addFx(s, { type: 'scrap', x: e.x, y: e.y, t: 0, life: 0.5, seed: s.quiltScraps % 97 });
  s.events.push('scrap');
}

// Солнечный зайчик: w.hares, each {x, y where it is, x0, y0 → x1, y1 its hop, t since the hop began (it lands at `fly` s and
// sits until `cd`), up in the air, flip facing left}. `fan`: rad between two hares; `seek`: how far from the hero it looks for
// foes, `side`: how squarely across from his way (the cosine); `far`: how far it hops at a time; `leash`: further than that
// from the hero it leaps all the way
const HARE = { fly: 0.26, fan: 0.95, seek: 105, side: 0.25, far: 110, leash: 150, start: 0.15 };
function hareAct(s, w, ws, dt) {
  const h = s.hero, H = HARE, L = w.hares || (w.hares = []), cd = Math.max(H.fly + 0.04, ws.cd * s.stats.cd), R = ws.r * s.stats.area;
  while (L.length < ws.count) L.push({ x: h.x, y: h.y, x0: h.x, y0: h.y, x1: h.x, y1: h.y, t: cd - H.start - cd * L.length / ws.count, up: false, flip: h.facing > 0 });
  if (L.length > ws.count) L.length = ws.count;
  for (let i = 0; i < L.length; i++) {
    const c = L[i];
    c.t += dt;
    if (c.up) {
      const k = Math.min(1, c.t / H.fly);
      c.x = c.x0 + (c.x1 - c.x0) * k; c.y = c.y0 + (c.y1 - c.y0) * k;
      if (k >= 1) { c.up = false; hareLand(s, w, ws, c, R); }
    } else if (c.t >= cd) hareHop(s, w, ws, c, i, R);
  }
  if (w.suns) hareGlow(s, w, ws, dt);
  if (s.stats.glass > 0 || s.glasses.length || w.echoes) glassSystem(s, w, ws, dt, R);
}
// the foe with the most others round it (within `R`), of those within `H.seek` of the hero that lie on the bearing (ux, uy),
// `side` the cosine it may be off by, and where no other hare is bound; null: nobody there
function hareAim(s, w, c, ux, uy, R, side) {
  const h = s.hero, H = HARE;
  let best = null, top = 0, bd = 1e9;
  forEnemiesNear(s, h.x, h.y, H.seek, e => {
    if (e.dead || e.prop || e.sleep || e.thrall || e.calm || e.under || !inSight(s, e)) return;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (d > H.seek || dx * ux + dy * uy < side * d) return;
    for (const o of w.hares) if (o !== c && Math.hypot(o.x1 - e.x, o.y1 - e.y) < R) return;
    let n = 0;
    forEnemiesNear(s, e.x, e.y, R, o => { if (!o.dead && !o.prop && Math.hypot(o.x - e.x, o.y - e.y) < R + o.r) n++; });
    if (n > top || (n === top && d < bd)) { best = e; top = n; bd = d; }
  });
  return best;
}
// where to: across from where the hero runs (each hare on its own bearing), into the thickest of the foes there; if there is
// nobody, to the empty spot `range` off. While he stands, to the thickest place about him
function hareHop(s, w, ws, c, i, R) {
  const h = s.hero, H = HARE, off = ws.cross ? i * Math.PI * 2 / ws.count : (i - (ws.count - 1) / 2) * H.fan;
  const a = (h.moving ? Math.atan2(-h.dirY, -h.dirX) : h.facing > 0 ? Math.PI : 0) + off, ux = Math.cos(a), uy = Math.sin(a);
  const e = h.moving || ws.cross ? hareAim(s, w, c, ux, uy, R, H.side) : hareAim(s, w, c, 0, 0, R, -1);
  let x = h.x + ux * ws.range, y = h.y + uy * ws.range;
  if (e) { x = e.x; y = e.y; } else if (!h.moving && !ws.cross) { x = c.x; y = c.y; }
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy), k = d > H.far && Math.hypot(c.x - h.x, c.y - h.y) < H.leash ? H.far / d : 1;
  c.x0 = c.x; c.y0 = c.y; c.x1 = c.x + dx * k; c.y1 = c.y + dy * k; c.t = 0; c.up = true;
  if (Math.abs(dx) > 2) c.flip = dx < 0;
}
function hareLand(s, w, ws, c, R) {
  const k0 = s.kills, n = hareBurn(s, c.x, c.y, R, ws.dmg, ws.kb);
  s.hareN++; s.hareHits += n; s.hareKills += s.kills - k0; s.hareBest = Math.max(s.hareBest, n);
  addFx(s, { type: 'hareland', x: c.x, y: c.y, r: R, n, t: 0, life: 0.4 });
  if (n) s.events.push(n >= 6 ? 'harebig' : 'harehit');
  if (ws.glow) (w.suns || (w.suns = [])).push({ x: c.x, y: c.y, r: R, t: 0, next: ws.tick });
  if (s.glasses.length) glassEcho(s, w, c, R);
}
// every foe within R of the spot takes `dmg`; how many there were
function hareBurn(s, x, y, R, dmg, kb) {
  let n = 0;
  forEnemiesNear(s, x, y, R + 12, e => {
    if (e.dead || e.sleep || e.thrall || e.calm || e.under) return;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d >= R + e.r) return;
    if (!e.prop) n++;
    damageEnemy(s, e, dmg, dx / (d || 1), dy / (d || 1), kb);
  });
  return n;
}
// Зеркальщица: her mirrors stand in s.glasses, each {x, y, t it has stood, n reflections left in it, rest before the next};
// the reflections in the air are w.echoes, each a hop from x0, y0 (the glass) to x1, y1
function glassSystem(s, w, ws, dt, R) {
  const G = CONFIG.hero.glass, h = s.hero;
  if (s.stats.glass > 0) {
    s.glassT -= dt;
    const x = h.x - h.dirX * 14, y = h.y - h.dirY * 14;
    if (s.glassT <= 0 && !s.glasses.some(p => Math.hypot(p.x - x, p.y - y) < G.apart)) {
      s.glassT = G.every * s.stats.cd;
      if (s.glasses.length >= G.max) glassBreak(s, ws, s.glasses.shift());
      s.glasses.push({ x, y, t: 0, n: G.uses, rest: 0, seed: ++s.glassN * 7 % 89 });
      s.events.push('glassset');
    }
  }
  let gone = false;
  for (const p of s.glasses) {
    p.t += dt; p.rest -= dt;
    if (p.t >= G.life || (p.n <= 0 && p.rest <= 0)) { p.t = 1e9; gone = true; glassBreak(s, ws, p); }
  }
  if (gone) s.glasses = s.glasses.filter(p => p.t < 1e9);
  if (!w.echoes) return;
  for (const c of w.echoes) {
    c.t += dt;
    const k = Math.min(1, c.t / HARE.fly);
    c.x = c.x0 + (c.x1 - c.x0) * k; c.y = c.y0 + (c.y1 - c.y0) * k;
    if (k < 1 || !c.up) continue;
    c.up = false;
    const k0 = s.kills, n = hareBurn(s, c.x, c.y, R, ws.dmg * G.share, ws.kb);
    s.glassHits += n; s.glassKills += s.kills - k0;
    addFx(s, { type: 'hareland', x: c.x, y: c.y, r: R, n, moon: true, t: 0, life: 0.4 });
    if (n) s.events.push('glasshit');
  }
  w.echoes = w.echoes.filter(c => c.t < HARE.fly + 0.3);
}
// a hare has landed: its reflection leaps out of every mirror near enough, to the spot across, if there is anybody to burn
function glassEcho(s, w, c, R) {
  const G = CONFIG.hero.glass;
  for (const p of s.glasses) {
    if (p.t < G.open || p.rest > 0 || p.n <= 0 || Math.hypot(p.x - c.x, p.y - c.y) > G.reach) continue;
    const x = 2 * p.x - c.x, y = 2 * p.y - c.y;
    let best = null, top = 0, bd = 1e9;
    forEnemiesNear(s, x, y, G.aim, e => {
      if (e.dead || e.prop || e.sleep || e.thrall || e.calm || e.under) return;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d > G.aim) return;
      let n = 0;
      forEnemiesNear(s, e.x, e.y, R, o => { if (!o.dead && !o.prop && Math.hypot(o.x - e.x, o.y - e.y) < R + o.r) n++; });
      if (n > top || (n === top && d < bd)) { best = e; top = n; bd = d; }
    });
    if (!best) continue;
    p.n--; p.rest = G.gap; s.glassEchoes++;
    (w.echoes || (w.echoes = [])).push({ x: p.x, y: p.y, x0: p.x, y0: p.y, x1: best.x, y1: best.y, t: 0, up: true, flip: best.x < p.x });
    s.events.push('glassjump');
  }
}
// a mirror shatters: its splinters strike all round it
function glassBreak(s, ws, p) {
  const G = CONFIG.hero.glass, k0 = s.kills, r = G.burst * s.stats.area;
  s.glassHits += hareBurn(s, p.x, p.y, r, ws.dmg * G.burstK, ws.kb); s.glassKills += s.kills - k0; s.glassBroke++;
  addFx(s, { type: 'glassbreak', x: p.x, y: p.y, r, seed: p.seed, t: 0, life: 0.7 });
  s.events.push('glassbreak');
}
// Солнцеворот: the lit ground burns on
function hareGlow(s, w, ws, dt) {
  const k0 = s.kills;
  for (const p of w.suns) {
    p.t += dt;
    if (p.t < p.next) continue;
    p.next += ws.tick;
    forEnemiesNear(s, p.x, p.y, p.r + 12, e => {
      if (e.dead || e.prop || e.sleep || e.thrall || e.calm || e.under || Math.hypot(e.x - p.x, e.y - p.y) >= p.r + e.r) return;
      s.softHit = true; damageEnemy(s, e, ws.dmg * ws.after, 0, 0, 0); s.softHit = false;
    });
  }
  w.suns = w.suns.filter(p => p.t < ws.glow);
  s.hareKills += s.kills - k0;
}
// Помело: the sweep under way is w.sweep: `a0` where it began, `dir` its way round, `a` how far it has come, `got` how many
// each broom has taken so far. A foe it has met carries the sweep's number (e.brN), its broom (e.brI, −1: only struck), its
// place in the pile (e.brJ) and its distance from the hero (e.brR). The pile stands in rows of `row` across the twigs, `gap`
// apart, its middle at `mid` of the reach; a foe is drawn to its row at `draw` a second. `ease`: the swing starts and
// ends gently. `fade`: s the broom is still seen after the sweep
const BROOM = { row: 4, gap: 9, deep: 8, rows: 5, mid: 0.72, near: 14, draw: 9, fade: 0.18, on: 0.8 };
const broomEase = k => k * k * (3 - 2 * k);
function broomAct(s, w, ws, dt) {
  const h = s.hero, b = w.sweep;
  w.cd -= dt;
  if (b) {
    b.t += dt;
    if (b.t < ws.dur || !b.done) broomSweep(s, w, ws, b, dt);
    else if (b.t >= ws.dur + BROOM.fade) w.sweep = null;
    return;
  }
  if (w.cd > 0) return;
  const R = ws.range * s.stats.area, e = nearestTo(s, h.x, h.y, R, null, true);
  if (!e) { w.cd = 0.1; return; }
  w.cd = ws.cd * s.stats.cd;
  w.dir = w.dir === 1 ? -1 : 1;
  w.sweep = { t: 0, R, n: ws.count, arc: ws.arc, dir: w.dir, a0: Math.atan2(e.y - h.y, e.x - h.x) - w.dir * ws.arc / 2, a: 0, got: new Array(ws.count).fill(0), leaf: new Array(ws.count).fill(0), done: false, id: ++s.broomN };
  s.events.push('broom');
}
// which broom passed over the bearing `a` this step (from `a0` to `a1` of the sweep, `pad` wide of it), −1 for none
function broomOver(b, a, a0, a1, pad) {
  const T = Math.PI * 2;
  for (let i = 0; i < b.n; i++) {
    let q = (b.dir * (a - b.a0) - i * T / b.n) % T;
    if (q < -pad) q += T; else if (q >= T - pad) q -= T;
    if (q >= a0 - pad && q <= a1 + pad) return i;
  }
  return -1;
}
const broomable = (o, big) => lassoable(o, big) && !o.thrall;
function broomSweep(s, w, ws, b, dt) {
  const h = s.hero, prev = b.a, B = BROOM, T = Math.PI * 2;
  b.a = b.arc * broomEase(Math.min(1, b.t / ws.dur));
  const at = i => b.a0 + b.dir * (b.a + i * T / b.n);
  const k0 = s.kills;
  forEnemiesNear(s, h.x, h.y, b.R, e => {
    if (e.sleep || e.thrall || e.calm) return;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (e.brN !== b.id) {   // not met yet
      const i = broomOver(b, Math.atan2(dy, dx), prev, b.a, Math.min(0.5, e.r / d));
      if (i < 0) return;
      e.brN = b.id;
      if (!broomable(e, ws.big)) {   // it stands fast, and is struck in passing
        const a = at(i);
        e.brI = -1; s.broomHits++;
        damageEnemy(s, e, ws.dmg, -Math.sin(a) * b.dir, Math.cos(a) * b.dir, ws.kb * 0.4);
        return;
      }
      e.brI = i; e.brJ = b.got[i]++; e.brR = Math.min(d, b.R); s.broomCarried++;
    }
    if (e.brI < 0 || !broomable(e, ws.big)) return;
    const row = Math.min(B.rows, Math.floor(e.brJ / B.row)), want = Math.max(B.near + e.r, b.R * B.mid + (e.brJ % B.row - (B.row - 1) / 2) * B.gap);
    e.brR += (want - e.brR) * Math.min(1, B.draw * dt);
    const a = at(e.brI) + b.dir * (e.r + 2 + row * B.deep) / Math.max(B.near, e.brR);
    e.x = h.x + Math.cos(a) * e.brR; e.y = h.y + Math.sin(a) * e.brR; e.kbx = e.kby = 0;
  });
  const by = (o, z) => { const dx = o.x - h.x, dy = o.y - h.y, r = b.R + (z || 0); return dx * dx + dy * dy < r * r ? broomOver(b, Math.atan2(dy, dx), prev, b.a, 0.05) : -1; }, swept = (o, z) => by(o, z) >= 0;
  if (s.leaves.length) {   // Метельщица: a heap of leaves goes along with the pile
    let took = 0;
    for (const p of s.leaves) { const i = by(p); if (i >= 0) { b.leaf[i]++; p.t = 1e9; took++; } }
    if (took) { s.leafSwept += took; s.leaves = s.leaves.filter(p => p.t < 1e9); s.events.push('leafup'); }
  }
  for (const g of s.gems) if (!g.mag && swept(g)) { g.mag = true; g.age = 0; s.broomGems++; }
  for (const c of s.pickups) if (c.kind === 'coin' && !c.mag && swept(c)) { c.mag = true; c.age = 0; }
  if (ws.clean) for (const z of s.hazards) if (flyingShot(z) && swept(z, z.r)) {
    z.dead = true; s.blown++; s.events.push('blowoff');
    addFx(s, { type: 'blown', x: z.x, y: z.y, vx: z.x - h.x, vy: z.y - h.y, t: 0, life: 0.3 });
  }
  if (b.t >= ws.dur) { b.done = true; for (let i = 0; i < b.n; i++) broomHeap(s, w, ws, b, i, at(i)); }
  s.broomKills += s.kills - k0;
}
// the end of the sweep: the pile before broom `i` is struck and flung on, the way it was going and out from the hero
function broomHeap(s, w, ws, b, i, a) {
  const h = s.hero, B = BROOM, r = b.R * B.mid, a1 = a + b.dir * 10 / r, px = h.x + Math.cos(a1) * r, py = h.y + Math.sin(a1) * r, R = ws.r * s.stats.area, hit = [];
  let n = 0;
  forEnemiesNear(s, h.x, h.y, b.R + 24, e => {
    if (e.sleep || e.thrall || e.calm) return;
    const mine = e.brN === b.id && e.brI === i;
    if (mine) n++;
    if (mine || (!(e.brN === b.id && e.brI >= 0) && Math.hypot(e.x - px, e.y - py) < R + e.r)) hit.push(e);
  });
  const L = CONFIG.hero.leaf, lv = b.leaf[i], m = n + lv * L.as, heat = ws.dmg * L.k;   // Метельщица: the leaves in it count too, and set it ablaze
  if (s.stats.leafHeap > 0 && (n >= L.min || lv > 0)) leafLeave(s, px, py, heat, w.id);
  if (!hit.length) return;
  if (lv > 0) { for (const e of hit) if (leafBurn(s, e, heat, w.id)) s.leafBlazed++; addFx(s, { type: 'leafblaze', x: px, y: py, t: 0, life: 0.5, seed: b.id % 83 }); s.events.push('leafblaze'); }
  const dmg = ws.dmg + ws.heap * Math.min(ws.cap, Math.max(0, m - 1)), ux = Math.cos(a) * B.on - Math.sin(a) * b.dir, uy = Math.sin(a) * B.on + Math.cos(a) * b.dir, u = Math.hypot(ux, uy);
  for (const e of hit) if (!e.dead) { damageEnemy(s, e, dmg, ux / u, uy / u, ws.kb); s.broomHits++; }
  if (n > s.broomBest) s.broomBest = n;
  if (ws.mendAt && n >= ws.mendAt && h.hp > 0) {
    const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + ws.mend); s.broomMend += h.hp - hp0;
    if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
  }
  addFx(s, { type: 'broomheap', x: px, y: py, a: Math.atan2(uy, ux), n: m, t: 0, life: 0.6, seed: b.id % 97 + i * 7 });
  s.events.push(n >= 5 ? 'broomheapbig' : 'broomheap');
}

// Метельщица: a heap of leaves is left where the pile was struck (`dmg`: what its fire deals a tick, for the weapon `src`)
function leafLeave(s, x, y, dmg, src) {
  s.leaves.push({ x, y: y + 3, t: 0, dmg, src, seed: ++s.leafN * 7 % 89 });
  if (s.leaves.length > CONFIG.hero.leaf.max) s.leaves.shift();
  s.events.push('leafheap');
}
// a foe catches fire from the leaves (a hotter fire on it already stays); true if it was not burning before
function leafBurn(s, e, dmg, src) {
  if (e.dead || e.prop) return false;
  const lit = e.burnT > 0;
  if (!lit) e.burnAcc = 0;
  if (!lit || e.burnDmg < dmg) { e.burnDmg = dmg; e.burnSrc = src; }
  e.burnT = Math.max(lit ? e.burnT : 0, CONFIG.hero.leaf.burn);
  return !lit;
}
// the heaps smoulder: a walker with its feet in one catches fire
function leafSystem(s, dt) {
  const C = CONFIG.hero.leaf, r = C.r * s.stats.area;
  let gone = false;
  for (const p of s.leaves) {
    p.t += dt;
    if (p.t >= C.life) { gone = true; continue; }
    forEnemiesNear(s, p.x, p.y, r + 12, e => {
      if (!trapWalker(e, ENEMIES[e.type]) || e.thrall || e.calm) return;
      const dx = (e.x - p.x) / (r + e.r * 0.5), dy = (e.y + e.r * 0.6 - p.y) / (r * C.flat + e.r * 0.5);
      if (dx * dx + dy * dy < 1 && leafBurn(s, e, p.dmg, p.src)) s.leafLit++;
    });
  }
  if (gone) s.leaves = s.leaves.filter(p => p.t < C.life);
}

// Гриб-пылевик: a cone of spores at the nearest foe (then at the nearest outside the cones already aimed); each foe in one
// takes the puff and a layer of poison (poisonSystem eats `tox` a layer a second). Грибница (`arc` past half a turn)
// puffs all round, and its poison leaves a foe `frail` a layer weaker against every blow (damageEnemy)
const POISON = { every: 0.5, near: 10 };
function sporesAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if ((w.cd -= dt) > 0) return;
  const R = ws.range * st.area * (1 + (st.sporeReach || 0)), ring = ws.arc >= Math.PI, first = nearestTo(s, h.x, h.y, R), stacks = ws.stacks + (st.sporeStacks || 0);   // Грибник: further, deeper
  if (!first) { w.cd = 0.15; return; }
  w.cd = ws.cd * st.cd;
  const aims = [Math.atan2(first.y - h.y, first.x - h.x)], apart = (p, q) => Math.abs(((p - q + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  for (let i = 1; i < (ring ? 1 : ws.count); i++) {   // a second cloud goes where the first does not reach
    let best = null, bd = R;
    forEnemiesNear(s, h.x, h.y, R, e => {
      if (e.prop || e.sleep) return;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < bd && aims.every(a => apart(Math.atan2(e.y - h.y, e.x - h.x), a) > ws.arc)) { bd = d; best = e; }
    });
    if (!best) break;
    aims.push(Math.atan2(best.y - h.y, best.x - h.x));
  }
  const hit = new Set();
  s.sporePuffs++; s.psnOn = true;
  for (let i = 0; i < aims.length; i++) {
    const a = aims[i];
    addFx(s, { type: 'spores', x: h.x, y: h.y, a, arc: ring ? Math.PI : ws.arc, r: R, ring, t: 0, life: 0.6, seed: s.sporePuffs * 7 + i });
    forEnemiesNear(s, h.x, h.y, R, e => {
      if (e.sleep || hit.has(e.id)) return;
      const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
      if (!ring && d > POISON.near + e.r && apart(Math.atan2(dy, dx), a) > ws.arc) return;   // close by, the cloud covers it whichever side
      hit.add(e.id);
      if (!e.prop) {
        if (!(e.psnT > 0)) e.psn = 0;   // the old poison wore off: the layers start again
        if (e.psn < stacks) { e.psn++; s.sporeLayers++; if (e.psn === stacks) s.sporeFull++; }
        e.psnT = ws.dur; e.psnTox = ws.tox; e.psnSrc = w.id; e.psnFrail = ws.frail || 0;
      }
      damageEnemy(s, e, ws.dmg, dx / d, dy / d, 20);
    });
  }
  s.events.push('spore');
}
function poisonSystem(s, dt) {
  let any = false;
  for (const e of s.enemies) {
    if (!(e.psnT > 0) || e.dead) continue;
    any = true;
    e.psnT -= dt;
    if (e.under || (e.psnAcc = (e.psnAcc || 0) + dt) < POISON.every) continue;   // a worm under the ash is out of reach
    e.psnAcc -= POISON.every;
    s.dmgSrc = e.psnSrc || null; s.softHit = true;
    const was = e.hp;
    damageEnemy(s, e, e.psn * e.psnTox * POISON.every, 0, 0, 0);
    s.poisonDmg += Math.max(0, was - Math.max(0, e.hp));
    if (e.dead) s.poisonKills++;
  }
  s.dmgSrc = null; s.softHit = false;
  if (!any && !s.weapons.some(w => (WEAPONS[w.id].kind || w.id) === 'spores')) s.psnOn = false;
}

// Фонарь душ: the lantern hangs over the hero's back shoulder (eased across when he turns, so it swings over rather than
// jumps). A foe that falls within `reach` gives it a soul (soulCatch, from killEnemy, whatever felled it); every `cd` s,
// once a foe is within `range`, it lets out `count` flames and all its souls, fanned out round the aim and homing in
const SOULS = { side: 8, up: 6, ease: 9, fan: 0.42, life: 2.4, seek: 0.22, fxStep: 3 };
function soulSpot(s, w, dt) {
  const h = s.hero, tx = h.x - h.facing * SOULS.side, ty = h.y - SOULS.up;
  if (w.lx === undefined) { w.lx = tx; w.ly = ty; }
  const k = Math.min(1, dt * SOULS.ease);
  w.lx += (tx - w.lx) * k; w.ly += (ty - w.ly) * k;
}
function soulCatch(s, w, e) {
  const h = s.hero, ws = w.st;
  if ((w.souls || 0) >= ws.cap + (s.stats.soulCap || 0) || Math.hypot(e.x - h.x, e.y - h.y) > ws.reach * s.stats.area) return;
  w.souls = (w.souls || 0) + 1; s.soulsCaught++;
  if (s.soulFxAt !== s.t) { s.soulFxAt = s.t; s.soulFxN = 0; }
  if (s.soulFxN++ < SOULS.fxStep) {   // the soul flies up to the lantern (a few a step: in a crowd it is the count that holds)
    addFx(s, { type: 'soulin', x: e.x, y: e.y - e.r * 0.6, t: 0, life: 0.5, seed: e.id });
    s.events.push('soulin');
  }
}
function soulsAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  soulSpot(s, w, dt);
  if ((w.cd -= dt) > 0) return;
  const targets = nearestEnemies(s, ws.count + (w.souls || 0)).filter(t => Math.hypot(t.x - h.x, t.y - h.y) <= ws.range * st.area);
  if (!targets.length) { w.cd = 0.15; return; }
  w.cd = ws.cd * st.cd;
  const n = ws.count + (w.souls || 0);
  w.souls = 0; w.fired = n; s.soulVolleys++; s.soulFlames += n;
  for (let i = 0; i < n; i++) {
    const t = targets[i % targets.length], aim = Math.atan2(t.y - w.ly, t.x - w.lx);
    const side = i % 2 ? 1 : -1, a = aim + side * SOULS.fan * (1 + Math.floor(i / 2)) * (n > 1 ? 1 : 0);   // fanned out each side, curling back in
    s.projectiles.push({ kind: 'soul', x: w.lx, y: w.ly, vx: Math.cos(a) * ws.speed, vy: Math.sin(a) * ws.speed, dmg: ws.dmg, pierce: ws.pierce + (st.soulPierce || 0),   // Провожатая: one more
      r: 4 * st.area, life: SOULS.life, hit: new Set(), kb: 30, homing: 1, seek: SOULS.seek, tx: t.x, ty: t.y, burn: ws.burn || 0, seed: s.soulFlames - i });
  }
  addFx(s, { type: 'soulburst', x: w.lx, y: w.ly, n, fire: !!ws.burn, t: 0, life: 0.35 });
  s.events.push('soulvolley');
}

// Серебряная нить: pegs thrown out round the hero, tied by threads (THREAD.ring from him, `fan` rad off the nearest foe's
// bearing, to one side and then the other, so the threads cross the way the crowd comes). A peg flies `rise` s before it
// stands and holds its threads. A thread is `w` thick; touched by a foe, it rings: all the foes on it are struck at once
const THREAD = { ring: [34, 62], fan: [0.55, 1.05], rise: 0.25, w: 5 };
// the threads standing now, as pairs of pegs: the next one in order (and the last to the first, three standing), or for
// the Поющая сеть every pair; none longer than `span` × area
function threadLinks(w, ws, area) {
  const P = (w.pegs || []).filter(p => p.age >= THREAD.rise), out = [], max = ws.span * area;
  const tie = (a, b) => { if (Math.hypot(b.x - a.x, b.y - a.y) <= max) out.push(a.n < b.n ? [a, b] : [b, a]); };
  if (ws.web) { for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) tie(P[i], P[j]); }
  else { for (let i = 0; i + 1 < P.length; i++) tie(P[i], P[i + 1]); if (P.length >= 3) tie(P[P.length - 1], P[0]); }
  return out;
}
function threadAct(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  if (!w.pegs) { w.pegs = []; w.tw = {}; w.n = 0; }
  for (const p of w.pegs) { p.age += dt; p.life -= dt; if (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h) p.life = 0; }   // left far behind
  if (w.pegs.some(p => p.life <= 0)) {
    for (const p of w.pegs) if (p.life <= 0) addFx(s, { type: 'pegout', x: p.x, y: p.y, evo: !!ws.web, t: 0, life: 0.35 });
    w.pegs = w.pegs.filter(p => p.life > 0);
  }
  if ((w.cd -= dt) <= 0) {
    const t = nearestTo(s, h.x, h.y, ws.range * st.area);
    if (!t) w.cd = 0.2;
    else {
      w.cd = ws.cd * st.cd;
      const side = w.n % 2 ? 1 : -1, F = THREAD.fan, R = THREAD.ring;
      const a = Math.atan2(t.y - h.y, t.x - h.x) + side * (F[0] + s.rng() * (F[1] - F[0])), d = (R[0] + s.rng() * (R[1] - R[0])) * st.area;
      w.pegs.push({ n: ++w.n, x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, x0: h.x, y0: h.y - 6, age: 0, life: ws.life * st.dur });
      s.threadPegs++;
      while (w.pegs.length > ws.count + (st.pegMore || 0)) { const o = w.pegs.shift();   // Пряха keeps one more
        addFx(s, { type: 'pegout', x: o.x, y: o.y, evo: !!ws.web, t: 0, life: 0.35 }); }
      s.events.push('pegthrow');
    }
  }
  const links = threadLinks(w, ws, st.area), keep = {};
  for (const [a, b] of links) {
    const key = a.n + ':' + b.n, ready = w.tw[key] ?? -1e9;
    keep[key] = ready;
    if (s.t < ready) continue;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, on = [];
    let wake = false;
    const TW = THREAD.w + (st.threadW || 0);   // Пряха's threads catch wider
    forEnemiesNear(s, (a.x + b.x) / 2, (a.y + b.y) / 2, L / 2 + TW, e => {
      const px = e.x - a.x, py = e.y - a.y, u = px * ux + py * uy, side = px * -uy + py * ux;
      if (u < 0 || u > L || Math.abs(side) > e.r + TW) return;
      on.push([e, side]);
      if (!e.prop && !e.sleep) wake = true;   // a lantern or a sleeping mimic does not set it ringing
    });
    if (!wake) continue;
    keep[key] = s.t + ws.twang;
    s.threadTwangs++;
    for (const [e, side] of on) {
      const sg = side < 0 ? -1 : 1;
      if (!e.prop && !e.boss) { e.slowT = Math.max(e.slowT || 0, ws.slow); e.slowBy = 'thread'; }
      damageEnemy(s, e, ws.dmg, -uy * sg, ux * sg, ws.kb);
      s.threadHits++;
    }
    addFx(s, { type: 'twang', x: a.x, y: a.y, x2: b.x, y2: b.y, n: on.length, evo: !!ws.web, t: 0, life: 0.3, seed: s.threadTwangs });
    s.events.push('twang');
  }
  w.tw = keep;   // the rests of threads that are gone go with them
}

// Святое пламя sets foes alight: they smoulder on after leaving the circle, BURN.k of its damage every BURN.every s.
// One that dies burning sets up to `spread` foes within `reach` alight for `spreadT` s, so fire runs through a pack
const BURN = { every: 0.5, k: 0.6, reach: 16, spread: 3, spreadT: 1.6 };
function spreadFire(s, e) {
  let n = 0;
  forEnemiesNear(s, e.x, e.y, BURN.reach, o => {
    if (o === e || o.dead || o.prop || o.sleep || o.burnT > BURN.spreadT * 0.5) return;
    o.burnT = BURN.spreadT; o.burnDmg = e.burnDmg; o.burnSrc = e.burnSrc; o.burnAcc = 0;
    addFx(s, { type: 'spark', x: o.x, y: o.y - 4, vx: (o.x - e.x) * 2, vy: -40, c: '#ffc54a', t: 0, life: 0.35 });
    if (++n >= BURN.spread) return false;
  });
}
function burnSystem(s, dt) {
  for (const e of s.enemies) {
    if (!(e.burnT > 0) || e.dead) continue;
    e.burnT -= dt;
    if (e.under || (e.burnAcc = (e.burnAcc || 0) + dt) < BURN.every) continue;   // a worm under the ash is out of reach
    e.burnAcc -= BURN.every;
    s.dmgSrc = e.burnSrc || null; s.softHit = true;
    const straw = ENEMIES[e.type].straw;   // Снопник, Соломенный страж: dry straw burns `burn` × as hard
    damageEnemy(s, e, straw ? e.burnDmg * straw.burn : e.burnDmg, 0, 0, 0);
    if (straw) s.strawBurn = (s.strawBurn || 0) + 1;
    if (e.dead && e.rickN) s.rickKills++;   // Скирда: burnt to death after it set it alight
  }
  s.dmgSrc = null; s.softHit = false;
}

// Языки пламени: every `every` s (Песочные часы shorten it) the holy flame lashes `flares` tongues at the foes nearest
// to it just outside the circle, out to `reach` times its radius: `dmg` of a tick, and they catch fire
const FLARE = { first: 0.6, every: 1.0, reach: 1.9, dmg: 1.5, kb: 45 };
function flareLash(s, w, ws) {
  const h = s.hero, st = s.stats, R0 = w.radius, R1 = R0 * FLARE.reach, list = [];
  w.flareT = FLARE.every * st.cd;
  forEnemiesNear(s, h.x, h.y, R1, e => {
    if (e.prop || e.sleep) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y);
    if (d > R0 * 0.85 && d <= R1 + e.r) list.push([d, e]);
  });
  if (!list.length) { w.flareT = 0.15; return; }
  list.sort((a, b) => a[0] - b[0]);
  for (const [d, e] of list.slice(0, ws.flares)) {
    const ux = (e.x - h.x) / (d || 1), uy = (e.y - h.y) / (d || 1);
    addFx(s, { type: 'tongue', x: h.x + ux * R0, y: h.y + uy * R0, tx: e.x, ty: e.y, phx: w.id === 'phoenix', t: 0, life: 0.32, seed: e.id });
    damageEnemy(s, e, ws.dmg * FLARE.dmg, ux, uy, FLARE.kb);
    if (ws.burn && !e.dead) { e.burnT = ws.burn; e.burnDmg = ws.dmg * BURN.k; e.burnSrc = w.id; }
  }
  s.events.push('flare');
}

// `shock`: the blow's wave rolls on to `r` times the circle and hits whoever it reaches outside it for `dmg` of the blow
const HAMMER = { windup: 0.22, hold: 0.2, crack: { speed: 150, life: 0.42, dmg: 0.5, spread: 0.55 }, shock: { r: 1.9, dmg: 0.45, kb: 55 } };
function hammerStrike(s, w, ws) {
  const h = s.hero, st = s.stats, R = ws.radius * st.area, D = ws.reach * st.area, C = HAMMER.crack, Sh = HAMMER.shock;
  for (let i = 0; i < ws.count; i++) {
    const a = w.swing.a + i * Math.PI * 2 / ws.count, cx = h.x + Math.cos(a) * D, cy = h.y + Math.sin(a) * D * 0.8;
    const hit = new Set();
    forEnemiesNear(s, cx, cy, R, e => {
      const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy) || 1;
      hit.add(e.id);
      damageEnemy(s, e, ws.dmg, dx / d, dy / d, ws.knock);
    });
    forEnemiesNear(s, cx, cy, R * Sh.r, e => {   // the wave through the ground: lighter, but it reaches further
      if (hit.has(e.id)) return;
      const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy) || 1;
      damageEnemy(s, e, ws.dmg * Sh.dmg, dx / d, dy / d, Sh.kb);
    });
    addFx(s, { type: 'quake', x: cx, y: cy, r: R, a, t: 0, life: ws.cracks ? 0.7 : 0.5, big: !!ws.cracks });
    addFx(s, { type: 'shock', x: cx, y: cy, r: R * Sh.r, r0: R, big: !!ws.cracks, t: 0, life: 0.38 });
    for (let c = 0; c < (ws.cracks || 0); c++) {   // Раскол земли: fiery cracks run on through the ground
      const ca = a + (c - (ws.cracks - 1) / 2) * C.spread;
      s.projectiles.push({ kind: 'crack', x: cx, y: cy, ox: cx, oy: cy, vx: Math.cos(ca) * C.speed, vy: Math.sin(ca) * C.speed,
        dmg: ws.dmg * C.dmg, pierce: 1e9, r: 6 * st.area, life: C.life, maxLife: C.life, hit: new Set(), kb: 30 });
    }
  }
  s.events.push('hammer');
}

// Звёздная поступь: a star goes down every `gap` of the hero's way (Скиталица's burn `trailLife` longer) (several in one step if he dashed), at his feet;
// a jump of more than `jump` (a pull, a reload) starts the trail afresh instead of strewing stars along the gap
const TRAIL = { jump: 60, dy: 4, side: 1.5 };
function trailAct(s, w, ws) {
  const h = s.hero, st = s.stats;
  if (w.lx === undefined) { w.lx = h.x; w.ly = h.y; w.n = 0; }
  let dx = h.x - w.lx, dy = h.y - w.ly, d = Math.hypot(dx, dy);
  if (d > TRAIL.jump) { w.lx = h.x; w.ly = h.y; return; }
  const rows = ws.rows || 1, R = ws.r * st.area, life = ws.life * (1 + (st.trailLife || 0)) * st.dur;
  while (d >= ws.gap) {
    const ux = dx / d, uy = dy / d;
    w.lx += ux * ws.gap; w.ly += uy * ws.gap;
    for (let k = 0; k < rows; k++) {   // Зеркало-двойник: rows side by side across the way, `side` of the sting reach apart
      const o = (k - (rows - 1) / 2) * R * TRAIL.side;
      w.n++;
      s.projectiles.push({ kind: 'star', x: w.lx - uy * o, y: w.ly + ux * o + TRAIL.dy, vx: 0, vy: 0, r: 0, pierce: 1e9, dmg: ws.dmg, R,
        tick: ws.tick, slow: ws.slow || 0, life, maxLife: life, gold: !!WEAPONS[w.id].evolved, seed: (w.n * 0.618034) % 1 });
    }
    dx = h.x - w.lx; dy = h.y - w.ly; d = Math.hypot(dx, dy);
  }
}
// a star stings whoever stands on it; `stepCd` on the foe keeps a crowd of stars from stinging him more than once a tick
function starStep(s, p, dt) {
  const h = s.hero;
  p.life -= dt;
  if (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h) { p.life = 0; return; }   // left far behind
  forEnemiesNear(s, p.x, p.y, p.R, e => {
    if (e.under || e.stepCd > 0) return;
    e.stepCd = p.tick;
    if (p.slow && !e.prop) { e.slowT = Math.max(e.slowT || 0, p.slow); e.slowBy = 'star'; }
    s.softHit = true; damageEnemy(s, e, p.dmg, 0, 0, 0); s.softHit = false;   // a sting of the trail: a scorch, like the flame's tick
  });
}

// Сторожевой идол: `count` idols go down round the hero (only once a foe is near enough to be worth guarding against),
// a little apart so they do not stand on each other; one alone goes down behind the hero, where the chase comes from
// Ваятель (`idolLure`): his idols beckon walkers within `lure` (× area) like a rune does; every foe pressing on one
// wears `chip` s off its time each second, so a crowded idol crumbles sooner
const IDOL = { gap: 16, ring: 22, rise: 0.35, head: 4, spread: 0.2, dartLife: 1.1, lure: 45, chip: 0.35, chipR: 9 };
function idolPlant(s, w, ws, dt) {
  const h = s.hero, st = s.stats;
  w.cd -= dt;
  if (w.cd > 0) return;
  if (!nearestTo(s, h.x, h.y, ws.range * st.area * 1.3)) { w.cd = 0.2; return; }
  w.cd = ws.cd * st.cd;
  const n = ws.count, ring = ws.fan > 1, R = ring ? IDOL.ring : IDOL.gap;
  const back = h.moving ? Math.atan2(-h.dirY, -h.dirX) : h.facing > 0 ? Math.PI : 0;
  const a0 = ring ? s.rng() * Math.PI * 2 : back + (n > 1 ? -Math.PI / 2 : 0);
  for (let i = 0; i < n; i++) {
    const a = a0 + i * (ring ? Math.PI * 2 / n : Math.PI / Math.max(1, n - 1));
    s.projectiles.push({ kind: 'idol', x: h.x + Math.cos(a) * R, y: h.y + Math.sin(a) * R * 0.7, vx: 0, vy: 0, pierce: 1e9, r: 0,
      dmg: ws.dmg, fan: ws.fan || 1, dartPierce: ws.pierce || 1, rate: ws.rate, range: ws.range * st.area, speed: ws.speed,
      life: ws.life * (1 + (st.idolLife || 0)) * st.dur, maxLife: ws.life * (1 + (st.idolLife || 0)) * st.dur, age: 0, shot: IDOL.rise + i * 0.1, flash: 0,   // Ваятель: his stand longer
      gold: !!WEAPONS[w.id].evolved, lure: !!st.idolLure, lured: 0, seed: s.rng() });
    const q = s.projectiles[s.projectiles.length - 1];
    addFx(s, { type: 'quake', x: q.x, y: q.y + 2.5, r: 8, a: q.seed * 6.283, t: 0, life: 0.45, big: false });   // it thuds down in a puff of dust
  }
  s.events.push('idol');
}
// an idol rises out of the ground, then throws a dart (a fan of them, evolved) at the nearest foe whenever it is ready;
// at the end of its time it cracks and crumbles
function idolStep(s, p, dt) {
  const h = s.hero;
  p.life -= dt; p.age += dt;
  if (p.flash > 0) p.flash -= dt;
  if (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h) p.life = 0;   // left far behind
  if (p.lure && p.age >= IDOL.rise) {   // foes crowding a beckoning idol chip at it
    let n = 0;
    forEnemiesNear(s, p.x, p.y, IDOL.chipR, e => { if (!e.prop && !e.sleep && !e.under) n++; });
    if (n) {
      p.life -= dt * n * IDOL.chip;
      if ((p.chipT = (p.chipT || 0) - dt) <= 0) { p.chipT = 0.3; addFx(s, { type: 'spark', x: p.x, y: p.y - 3, vx: (p.seed - 0.5) * 60, vy: -45, c: p.gold ? '#ffd54a' : '#9aa0b8', t: 0, life: 0.3 }); }
    }
  }
  if (p.life <= 0) { addFx(s, { type: 'idolfall', x: p.x, y: p.y, gold: p.gold, t: 0, life: 0.45, seed: Math.floor(p.seed * 1e6) }); s.events.push('idolfall'); return; }
  if ((p.shot -= dt) > 0) return;
  const hy = p.y - IDOL.head, t = nearestTo(s, p.x, hy, p.range);
  if (!t) { p.shot = 0.1; return; }
  p.shot = p.rate * s.stats.cd; p.flash = 0.14;
  const a = Math.atan2(t.y - hy, t.x - p.x);
  for (let i = 0; i < p.fan; i++) {
    const da = (i - (p.fan - 1) / 2) * IDOL.spread;
    s.projectiles.push({ kind: 'dart', x: p.x, y: hy, vx: Math.cos(a + da) * p.speed, vy: Math.sin(a + da) * p.speed,
      dmg: p.dmg, pierce: p.dartPierce, r: 3 * s.stats.area, life: IDOL.dartLife, hit: new Set(), kb: 25, gold: p.gold, src: p.src });
  }
  s.events.push('idolshot');
}

// Зеркальный диск: `r` its reach at size 1; it glances off a frame `edge` inside the view (`top` under the bar at the top
// of the screen), each glance speeding it up by `ramp` of its first speed (up to `rampMax` times); several are fanned
// `fan` apart; the last `fade` s it dims away (the look only). «Перламутровое зерцало» catches shots within r + `catch`
const DISC = { r: 6, edge: 8, top: 22, ramp: 0.12, rampMax: 1.6, fan: 0.5, fade: 0.3, catch: 3 };
function discStep(s, p, dt) {
  const h = s.hero, hw = s.view.w / 2 - DISC.edge, top = s.view.h / 2 - DISC.top, bot = s.view.h / 2 - DISC.edge;
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.flash > 0) p.flash -= dt;
  let side = 0;   // a glance only when it is going out through the frame: a hero running at it pushes the frame over it
  if (p.x > h.x + hw && p.vx > 0) { p.vx = -p.vx; side = 1; }
  else if (p.x < h.x - hw && p.vx < 0) { p.vx = -p.vx; side = 1; }
  if (p.y > h.y + bot && p.vy > 0) { p.vy = -p.vy; side = 2; }
  else if (p.y < h.y - top && p.vy < 0) { p.vy = -p.vy; side = 2; }
  if (side) {
    p.glances++; s.discGlances++; p.flash = 0.15;
    if (p.edge > 0) p.dmg = (p.dmg0 ?? p.dmg) * (1 + p.edge * p.glances);   // Скоморох: each glance adds to the throw
    const sp = Math.hypot(p.vx, p.vy), want = Math.min(p.sp0 * DISC.rampMax, sp + p.sp0 * DISC.ramp);
    p.vx *= want / sp; p.vy *= want / sp;
    addFx(s, { type: 'discglint', x: p.x, y: p.y, side, pearl: p.pearl, t: 0, life: 0.3 });
    s.events.push('discglance');
  }
  if (p.mirror) for (const z of s.hazards) {   // Перламутровое зерцало: a shot it flies through goes back as a pearl
    if (!flyingShot(z) || Math.abs(z.x - p.x) > p.r + DISC.catch + z.r || Math.abs(z.y - p.y) > p.r + DISC.catch + z.r) continue;
    if (Math.hypot(z.x - p.x, z.y - p.y) > p.r + DISC.catch + z.r) continue;
    pearlBack(s, z, p.dmg, p.src); s.discPearls++;
  }
}

// Вязкая элита: a shot inside its circle crawls (moves and ages at `slow`); one loosed inside the circle is free of it
function lagK(s, p, lags, V) {
  let inn = null;
  for (const e of lags) { const dx = p.x - e.x, dy = p.y - e.y; if (dx * dx + dy * dy < V.r * V.r) { inn = e; break; } }
  if (p.lagSeen === undefined) { p.lagSeen = true; if (inn) p.lagFree = true; }
  if (!inn || p.lagFree) { p.lag = false; return 1; }
  if (!p.lagged) {
    p.lagged = true; s.lagShots++;
    if (!inn.lagShots) s.events.push('lagfirst');   // its circle's first catch
    inn.lagShots = (inn.lagShots || 0) + 1;
  }
  p.lag = true;
  return V.slow;
}

function projectileSystem(s, dt) {
  const h = s.hero, V = CONFIG.elite.traits.viscous, lags = [];
  for (const e of s.enemies) if (e.trait === 'viscous' && !e.dead && !e.under) lags.push(e);
  for (const p of s.projectiles) {
    s.dmgSrc = p.src || null;
    let k = 1;   // the pace of this shot's time (Вязкая элита)
    if (p.kind === 'rune') { runeStep(s, p, dt); continue; }
    if (p.kind === 'idol') { idolStep(s, p, dt); continue; }
    if (p.kind === 'star') { starStep(s, p, dt); continue; }
    if (p.kind === 'stone') { stoneStep(s, p, dt); continue; }
    if (p.kind === 'tumble') { tumbleStep(s, p, dt); continue; }
    if (p.kind === 'auger') { augerStep(s, p, dt); continue; }
    if (p.kind === 'whirl') {
      // spiral out and back around the hero
      p.age += dt;
      const k = p.age / p.maxLife, R = p.range * Math.sin(Math.PI * Math.min(1, k)), a = p.a0 + p.age * 4.2;
      const nx = h.x + Math.cos(a) * R, ny = h.y + Math.sin(a) * R * 0.85;
      p.vx = (nx - p.x) / dt; p.vy = (ny - p.y) / dt; p.x = nx; p.y = ny;
    } else if (p.kind === 'disc') {
      discStep(s, p, dt);
    } else if (p.kind === 'sickle') {
      // boomerang: slows down on the way out, turns, then homes back into the hero's hand
      const dx = h.x - p.x, dy = h.y - 3 - p.y, d = Math.hypot(dx, dy) || 1;
      if (!p.back) {
        p.vx += dx / d * p.acc * dt; p.vy += dy / d * p.acc * dt;
        if (p.vx * dx + p.vy * dy > 0) { p.back = true; p.hitT.clear(); }   // on the way back it may hit everyone again
      } else {
        const sp = Math.min(p.vmax, Math.hypot(p.vx, p.vy) + p.acc * dt * 1.5);
        p.vx = dx / d * sp; p.vy = dy / d * sp;
        if (d < 6) p.life = 0;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vacuum) {   // Затмение: crystals and coins it passes fly to the hero
        const V = p.vacuum;
        for (const g of s.gems) if (!g.mag && Math.abs(g.x - p.x) < V && Math.abs(g.y - p.y) < V) { g.mag = true; g.age = 0; }
        for (const c of s.pickups) if (c.kind === 'coin' && !c.mag && Math.abs(c.x - p.x) < V && Math.abs(c.y - p.y) < V) { c.mag = true; c.age = 0; }
      }
    } else {
      if (lags.length && p.kind !== 'thorn') k = lagK(s, p, lags, V);   // a thicket stands still: it is not a shot
      if (p.g) p.vy += p.g * dt * k;
      if (p.homing) {
        p.seek -= dt * k;
        if (p.seek <= 0) { p.seek = 0.12; const t = nearestTo(s, p.x, p.y, 90, p.hit, true); p.tx = t ? t.x : null; p.ty = t ? t.y : null; }
        if (p.tx != null) {
          const sp = Math.hypot(p.vx, p.vy), cur = Math.atan2(p.vy, p.vx), want = Math.atan2(p.ty - p.y, p.tx - p.x);
          let da = want - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          const na = cur + Math.max(-7 * dt * k, Math.min(7 * dt * k, da));
          p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
        }
      }
      p.x += p.vx * dt * k; p.y += p.vy * dt * k;
    }
    p.life -= dt * k;
    if (p.spin) p.rot += p.spin * dt * k;
    forEnemiesNear(s, p.x, p.y, p.r, e => {
      if (p.hitT) {   // re-hits allowed every 0.4 s
        const last = p.hitT.get(e.id);
        if (last !== undefined && s.t - last < 0.4) return;
        p.hitT.set(e.id, s.t);
        const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
        if (p.root) { e.slowT = Math.max(e.slowT || 0, p.root); e.slowBy = 'root'; }
        if (p.leech && !(s.t - (p.leechT ?? -1) < 0.4)) { p.leechT = s.t; h.hp = Math.min(h.maxHp, h.hp + p.leech); }
        s.softHit = p.kind === 'thorn';   // a thicket pricks whoever stands in it twice a second: a scorch; a spinning blade is a blow
        damageEnemy(s, e, p.dmg, (e.x - h.x) / d, (e.y - h.y) / d, p.kb);
        s.softHit = false;
        return;
      }
      if (p.hit.has(e.id) || p.pierce <= 0) return;
      p.hit.add(e.id);
      if (shieldBlocks(s, e, p.vx, p.vy)) { p.pierce = 0; return false; }   // stopped dead on the slab
      const sp = Math.hypot(p.vx, p.vy) || 1;
      if (p.slow) { e.slowT = Math.max(e.slowT || 0, p.slow); e.slowBy = 'ice'; }   // (the slow's kind is only for the look)
      const g0 = s.gems.length;
      damageEnemy(s, e, p.dmg, p.vx / sp, p.vy / sp, p.kb);
      if (p.kind === 'shard') {   // Гранёный венец
        s.crownHits++;
        if (e.dead) {
          s.crownKills++;
          if (p.home) for (let i = g0; i < s.gems.length; i++) { const g = s.gems[i]; if (!g.mag) { g.mag = true; g.age = 0; s.crownHome++; } }   // Самоцветная диадема: its crystal flies home
          if (p.kid) s.crownKidKills++;
          if (p.split > 0) crownShatter(s, p, e);   // Княжна: it bursts and flies on
        }
        addFx(s, { type: 'shardhit', x: e.x, y: e.y - e.r * 0.5, tier: p.tier, t: 0, life: 0.25 });
      }
      if (p.burn && !e.dead && !e.prop) {   // Негасимый фонарь: the flame sets it alight (or keeps it burning)
        if (!(e.burnT > 0)) { e.burnT = 0; e.burnAcc = 0; e.burnDmg = 0; e.burnSrc = p.src; }
        e.burnT = Math.max(e.burnT, p.burn); e.burnDmg = Math.max(e.burnDmg, p.dmg * BURN.k);
      }
      if (p.kind === 'soul') addFx(s, { type: 'soulhit', x: e.x, y: e.y - e.r * 0.5, fire: !!p.burn, t: 0, life: 0.3 });
      if (p.ally && e.dead) s.allyKills++;   // Пленный стрелок's arrow felled it
      p.pierce--;
      if (p.pierce <= 0 && s.stats.temper > 0 && !p.ally && (p.tempered || 0) < CONFIG.hero.temper.most && s.rng() < s.stats.temper) temperShot(s, p, e);
      if (p.pierce <= 0) return false;
    });
    if (p.pierce <= 0) p.life = 0;
    if (p.kind !== 'whirl' && p.kind !== 'thorn' && p.kind !== 'sickle' && p.kind !== 'disc' && (Math.abs(p.x - h.x) > s.view.w || Math.abs(p.y - h.y) > s.view.h)) p.life = 0;
  }
  s.projectiles = s.projectiles.filter(p => p.life > 0);
}

// Калёный наконечник: the shot that would have stopped in `e` goes on through it, a step hotter (CONFIG.hero.temper)
function temperShot(s, p, e) {
  const T = CONFIG.hero.temper;
  if (!p.tempered) p.dmg0 = p.dmg;
  p.pierce = 1; p.tempered = (p.tempered || 0) + 1; s.tempers++;
  p.dmg = p.dmg0 * (1 + T.heat * p.tempered);   // hotter each time it goes on through
  if (p.tempered > s.temperBest) s.temperBest = p.tempered;
  if (s.t - s.temperFxAt < T.fxGap) return;
  s.temperFxAt = s.t;
  const v = Math.hypot(p.vx, p.vy) || 1;
  addFx(s, { type: 'temper', x: e.x + p.vx / v * (e.r + 1), y: e.y - e.r * 0.4 + p.vy / v * (e.r + 1), ux: p.vx / v, uy: p.vy / v, heat: p.tempered, t: 0, life: 0.4, seed: e.id + s.tempers });
  s.events.push('temper');
}

// ---------- pickups ----------

function dropGem(s, x, y, v) {
  if (s.moonUp) { s.moonXp += v * (CONFIG.moon.xp - 1); v *= CONFIG.moon.xp; }   // «Кровавая луна»: the crystals that fall under it are worth more
  if (s.gems.length >= CONFIG.maxGems) {
    // merge into the gem farthest from the hero so the floor never floods
    let far = s.gems[0], fd = -1;
    for (const g of s.gems) {
      const d = Math.abs(g.x - s.hero.x) + Math.abs(g.y - s.hero.y);
      if (d > fd) { fd = d; far = g; }
    }
    far.v += v; far.born = s.t; far.spent = false;   // a crystal that grew starts to melt (and, under Россыпь, to ripen) anew
    return far;
  }
  const g = { x: x + (s.rng() - 0.5) * 4, y: y + (s.rng() - 0.5) * 4, v, vx: 0, vy: 0, mag: false, born: s.t };
  s.gems.push(g);
  return g;
}

// Свисток ласки: the weasel trots at the hero's heels ('home'); when its time comes it picks the best gem lying beyond the
// magnet's reach and runs to where it lies ('run'), sends every gem near there flying to the hero (as the magnet would) and
// runs back ('back'). Nothing can hurt it, and it touches no foe
// Застывший миг: below `low` of his health (and rested) the hero's foes fall all but still for `dur` (+ `durPer` a level) s;
// returns the step the foes and their shots get meanwhile (`slow` of it)
function stasisSystem(s, dt) {
  const C = CONFIG.hero.stasis, h = s.hero, lv = s.stats.stasis;
  if (s.stasisCd > 0) s.stasisCd -= dt;
  if (s.stasisT > 0) {
    s.stasisT -= dt; s.stasisTime += dt;
    if (s.stasisT <= 0) { s.stasisT = 0; s.events.push('stasisout'); }
  } else if (lv > 0 && s.stasisCd <= 0 && h.hp > 0 && h.hp < h.maxHp * C.low) {
    s.stasisDur = s.stasisT = C.dur + C.durPer * (lv - 1); s.stasisCd = C.every + C.everyPer * (lv - 1); s.stasisAt = s.t; s.stasisN++;
    s.events.push('stasisin'); addFx(s, { type: 'stasisin', x: h.x, y: h.y, t: 0, life: 0.6 });
  }
  return s.stasisT > 0 ? dt * C.slow : dt;
}

// Коромысло: a crystal goes into one pail, the next into the other; a full one passes its turn. s.waves, each {id, x, y where
// it was tipped, ux, uy, t, n struck}; a foe a wave has struck carries its id (e.waveN)
const yokeNeed = s => CONFIG.hero.yoke.need + CONFIG.hero.yoke.needPer * (s.stats.yoke - 1);
function yokeFill(s) {
  const need = yokeNeed(s), a = s.yokeA < need, b = s.yokeB < need;
  if (!a && !b) return;
  if (a && (s.yokeTurn === 0 || !b)) { s.yokeTurn = 1; if (++s.yokeA >= need) s.events.push('yokefull'); }
  else { s.yokeTurn = 0; if (++s.yokeB >= need) s.events.push('yokefull'); }
}
const yokeHalf = (C, a, len) => C.near + (C.far - C.near) * Math.max(0, Math.min(1, a / len));   // how wide the wave is `a` along
function yokeSystem(s, dt) {
  const C = CONFIG.hero.yoke, h = s.hero, need = yokeNeed(s);
  for (const w of s.waves) yokeWave(s, w, dt);
  if (s.waves.some(w => w.t >= C.run + 0.6)) s.waves = s.waves.filter(w => w.t < C.run + 0.6);   // what is left of it dries
  s.yokeCd -= dt; s.yokeDrinkT -= dt;
  if (!(s.stats.yoke > 0) || h.hp <= 0) return;
  const heal = C.heal + C.healPer * (s.stats.yoke - 1);
  if (s.yokeB >= need && s.yokeDrinkT <= 0 && h.hp <= h.maxHp - heal) {
    const hp0 = h.hp;
    h.hp = Math.min(h.maxHp, h.hp + heal); s.yokeHeal += h.hp - hp0; s.yokeDrinks++;
    s.yokeB = 0; s.yokeDrinkT = C.drink; s.yokeAtB = s.t;
    addFx(s, { type: 'yokeheal', x: h.x, y: h.y, t: 0, life: 1.3, seed: s.yokeDrinks % 89 });
    addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: heal, heal: true, t: 0, life: 0.7 });
    s.events.push('yokeheal');
  }
  if (s.yokeA >= need && s.yokeCd <= 0) {
    const a = yokeAim(s);
    if (a === null) { s.yokeCd = 0.15; return; }
    s.yokeA = 0; s.yokeCd = C.rest; s.yokeAtA = s.t;
    s.waves.push({ id: ++s.yokeN, x: h.x, y: h.y, ux: Math.cos(a), uy: Math.sin(a), t: 0, n: 0 });
    s.events.push('yokepour');
  }
}
// which way the wave would take the most foes (of 16); null: fewer than `min` whichever way
function yokeAim(s) {
  const C = CONFIG.hero.yoke, h = s.hero, len = C.len * s.stats.area, near = [];
  forEnemiesNear(s, h.x, h.y, len, e => { if (!e.dead && !e.prop && !e.sleep && !e.under && !e.thrall && !e.calm && inSight(s, e)) near.push(e); });
  let best = null, top = C.min - 1;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
    let n = 0;
    for (const e of near) { const dx = e.x - h.x, dy = e.y - h.y, al = dx * ux + dy * uy; if (al > 0 && al < len && Math.abs(dy * ux - dx * uy) < yokeHalf(C, al, len) * s.stats.area) n++; }
    if (n > top) { top = n; best = a; }
  }
  return best;
}
const yokeFront = (C, t) => { const k = Math.min(1, t / C.run); return 1 - (1 - k) * (1 - k); };   // how far of its way it has run: fast at first
function yokeWave(s, w, dt) {
  const C = CONFIG.hero.yoke, len = C.len * s.stats.area, f0 = yokeFront(C, w.t) * len;
  w.t += dt;
  if (w.t - dt >= C.run) return;
  const f = yokeFront(C, w.t) * len, dmg = C.dmg + C.dmgPer * (Math.max(1, s.stats.yoke) - 1), src = s.dmgSrc, k0 = s.kills, hit = [];
  forEnemiesNear(s, w.x + w.ux * f, w.y + w.uy * f, C.far * s.stats.area + 24, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.thrall || e.calm || e.waveN === w.id) return;
    const dx = e.x - w.x, dy = e.y - w.y, al = dx * w.ux + dy * w.uy;
    if (al < f0 - 12 || al > f + e.r || Math.abs(dy * w.ux - dx * w.uy) > yokeHalf(C, al, len) * s.stats.area + e.r * 0.5) return;
    hit.push(e);
  });
  s.dmgSrc = null;
  for (const e of hit) {
    e.waveN = w.id; w.n++;
    if (!e.boss) { e.slowT = Math.max(e.slowT || 0, C.wet); e.slowBy = 'yoke'; }
    addFx(s, { type: 'yokehit', x: e.x, y: e.y, ux: w.ux, uy: w.uy, t: 0, life: 0.35, seed: (e.id * 7 + w.id) % 97 });
    damageEnemy(s, e, dmg, w.ux, w.uy, C.kb);
  }
  s.dmgSrc = src;
  if (!hit.length) return;
  s.yokeHits += hit.length; s.yokeKills += s.kills - k0; s.yokeBest = Math.max(s.yokeBest, w.n);
  s.events.push('yokehit');
}

// Ванька-встанька: s.vanka {id, x, y where he stands (x0, y0 where he hopped from), t in this state, st: 'hop' out | 'sway' | 'bow',
// ux, uy the way he leans in this swing, a how far (0–1), ph 0–1 through the swing (upright, over, upright), hit: struck in it
// yet, n swings, felled, spin swings of the whirl left, gone: the hero has stepped away from him, rest s to his next shove}
const vankaDmg = s => CONFIG.hero.vanka.dmg + CONFIG.hero.vanka.dmgPer * (Math.max(1, s.stats.vanka) - 1);
const vankaFair = e => swordFair(e) && !e.prop;
function vankaSystem(s, dt) {
  const C = CONFIG.hero.vanka, h = s.hero, v = s.vanka;
  s.vankaCd -= dt;
  if (!v) {
    if (s.vankaCd > 0 || !(s.stats.vanka > 0) || h.hp <= 0) return;
    const a = vankaAim(s);
    if (a === null) { s.vankaCd = 0.25; return; }
    s.vankaCd = C.every + C.everyPer * (s.stats.vanka - 1);
    const dx = a.x - h.x, dy = a.y - h.y, d = Math.hypot(dx, dy) || 1, k = Math.max(C.off, d) / d;   // no closer to the hero than `off`
    s.vanka = { id: ++s.vankaN, x: h.x + dx * k, y: h.y + dy * k, x0: h.x, y0: h.y, t: 0, st: 'hop', ux: dx / d, uy: dy / d, a: C.start, ph: 0, hit: false, n: 0, felled: 0, spin: 0, gone: false, rest: 0 };
    s.events.push('vankaout');
    return;
  }
  v.t += dt;
  if (v.st === 'hop') {
    if (v.t < C.rise) return;
    v.st = 'sway'; v.t = 0;
    addFx(s, { type: 'quake', x: v.x, y: v.y + 2.5, r: 9, a: v.id * 2.4, t: 0, life: 0.45, big: false });
    s.events.push('vankaland');
    return;
  }
  if (v.st === 'bow') {   // up, and down with a thump
    if (!v.hit && v.t >= C.fall) { v.hit = true; vankaThump(s, v); }
    if (v.t >= C.off0) { addFx(s, { type: 'puff', x: v.x, y: v.y, r: 9, t: 0, life: 0.4 }); s.vanka = null; }
    return;
  }
  const dx = v.x - h.x, dy = v.y - h.y, d = Math.hypot(dx, dy);
  if (d > C.far0) { addFx(s, { type: 'puff', x: v.x, y: v.y, r: 9, t: 0, life: 0.4 }); s.vanka = null; return; }   // the hero has run off: he goes after him
  v.rest -= dt;
  if (d > C.off) v.gone = true;
  if (v.gone && v.rest <= 0 && d < C.shove && (h.moving || h.dashT > 0) && h.hp > 0) {   // the hero himself gives him a shove
    v.rest = C.rest; v.a = 1; v.ph = 0; v.hit = false; s.vankaShoves++;
    if (d > 0.5) { v.ux = dx / d; v.uy = dy / d; }
    if (h.dashT > 0) v.spin = C.spin;
    s.events.push(v.spin > 0 ? 'vankaspin' : 'vankashove');
  }
  v.ph += dt / C.beat;
  if (!v.hit && v.ph >= 0.5) { v.hit = true; vankaSlap(s, v); }
  if (v.ph < 1) return;
  v.ph -= 1; v.hit = false; v.n++;
  if (v.spin > 0) v.spin--;
  if (v.spin > 0) return;
  v.ux = -v.ux; v.uy = -v.uy; v.a *= C.keep;
  vankaPushed(s, v);
  if (v.t >= C.life) { v.st = 'bow'; v.t = 0; s.events.push('vankabow'); }
}
// where the foes near the hero stand thickest (beside the one with the most others about it); null: too few of them
function vankaAim(s) {
  const C = CONFIG.hero.vanka, h = s.hero, near = [];
  forEnemiesNear(s, h.x, h.y, C.near, e => { if (vankaFair(e) && inSight(s, e)) near.push(e); });
  let best = null, top = C.need - 1;
  for (const e of near) {
    let n = 0;
    for (const o of near) if ((o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y) < C.knot * C.knot) n++;
    if (n > top) { top = n; best = e; }
  }
  return best;
}
// upright again: those who stand at him shove him, and he goes over away from them, further the more of them there are
function vankaPushed(s, v) {
  const C = CONFIG.hero.vanka;
  let n = 0, mx = 0, my = 0;
  forEnemiesNear(s, v.x, v.y, C.touch + 16, e => {
    const dx = v.x - e.x, dy = v.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (!vankaFair(e) || d > C.touch + e.r) return;
    n++; mx += dx / d; my += dy / d;
  });
  if (!n) return;
  const k = Math.min(n, C.most) * C.push, m = Math.hypot(mx, my) || 1, x = v.ux * v.a + mx / m * k * 1.5, y = v.uy * v.a + my / m * k * 1.5, l = Math.hypot(x, y);
  v.a = Math.min(1, v.a + k);
  if (l > 0.05) { v.ux = x / l; v.uy = y / l; }
  addFx(s, { type: 'vankapush', x: v.x - mx / m * 6, y: v.y - my / m * 6, ux: mx / m, uy: my / m, t: 0, life: 0.3, seed: (v.id * 13 + v.n) % 97 });
}
// all the way over: his head strikes whoever stands on that side (in the whirl, everyone round him)
function vankaSlap(s, v) {
  const C = CONFIG.hero.vanka, R = (C.reach + C.far * v.a) * s.stats.area, hit = [];
  forEnemiesNear(s, v.x, v.y, R + 24, e => {
    if (!vankaFair(e)) return;
    const dx = e.x - v.x, dy = e.y - v.y, d = Math.hypot(dx, dy);
    if (d > R + e.r || (!(v.spin > 0) && d > 4 && (dx * v.ux + dy * v.uy) / d < 0.2)) return;
    hit.push(e);
  });
  addFx(s, { type: 'vankaslap', x: v.x, y: v.y, ux: v.ux, uy: v.uy, r: R, a: v.a, all: v.spin > 0, n: hit.length, t: 0, life: 0.28, seed: (v.id * 13 + v.n) % 97 });
  vankaStrike(s, v, hit, vankaDmg(s) * (C.soft + (1 - C.soft) * v.a), C.kb + C.kbFull * v.a, 0);
  s.events.push(hit.length ? (v.a > 0.7 ? 'vankahit2' : 'vankahit') : 'vankatock');
}
function vankaThump(s, v) {
  const C = CONFIG.hero.vanka, R = C.bowR * s.stats.area, hit = [];
  forEnemiesNear(s, v.x, v.y, R + 24, e => { if (vankaFair(e) && Math.hypot(e.x - v.x, e.y - v.y) <= R + e.r) hit.push(e); });
  addFx(s, { type: 'vankathump', x: v.x, y: v.y, r: R, t: 0, life: 0.5, seed: v.id % 97 });
  vankaStrike(s, v, hit, vankaDmg(s) * C.bow, C.kbBow, C.daze);
  s.events.push('vankathump');
}
function vankaStrike(s, v, hit, dmg, kb, daze) {
  const src = s.dmgSrc, k0 = s.kills;
  s.dmgSrc = null;
  for (const e of hit) {
    const dx = e.x - v.x, dy = e.y - v.y, d = Math.hypot(dx, dy), x = d > 0.5 ? dx / d : v.ux, y = d > 0.5 ? dy / d : v.uy;
    damageEnemy(s, e, dmg, x, y, kb);
    if (daze && !e.dead && !e.boss) e.dazeT = Math.max(e.dazeT || 0, daze);
  }
  s.dmgSrc = src;
  v.felled += s.kills - k0; s.vankaKills += s.kills - k0; s.vankaHits += hit.length;
  if (hit.length) s.vankaSlaps++;
  s.vankaBest = Math.max(s.vankaBest, v.felled);
}

// Шапка-невидимка: a blow that would have wounded the hero finds nobody there (hurtHero → hatOn), he goes unseen for a while;
// whoever can be fooled runs to where he was last seen and claws at the air there. Those in the middle of a blow finish it first; a tick lets go of him
function hatSystem(s, dt) {
  const C = CONFIG.hero.hat, h = s.hero;
  if (s.hatT > 0) {
    s.hatT -= dt; s.hatHid += dt;
    if (s.hatT > 0 && h.hp > 0) return;
    s.hatT = 0; s.hatOff = s.t; s.hatCd = Math.max(1, C.rest + C.restPer * (s.stats.hat - 1));
    let n = 0;
    for (const e of s.enemies) if (e.lost) { e.lost = null; e.foundAt = s.t; if (e.hatN === s.hatN && !e.dead) n++; }
    s.hatBest = Math.max(s.hatBest, n);
    addFx(s, { type: 'hatoff', x: s.hatX, y: s.hatY, t: 0, life: 0.45 });
    s.events.push('hatoff');
    return;
  }
  if (s.hatCd > 0) {
    if ((s.hatCd -= dt) > 0) return;
    s.hatCd = 0; s.events.push('hatready');
  }
}
function hatOn(s) {
  const C = CONFIG.hero.hat, h = s.hero;
  h.iframes = Math.max(h.iframes, C.grace);
  s.hatT = C.dur + C.durPer * (s.stats.hat - 1); s.hatX = h.x; s.hatY = h.y; s.hatFace = h.facing; s.hatAt = s.t; s.hatN++;
  addFx(s, { type: 'hat', x: h.x, y: h.y, t: 0, life: 0.5 });
  s.events.push('haton');
}
function hatFools(s, e, def) {   // does the cap hide him from this one? (and it loses him, if it hasn't yet)
  if (e.lost && e.hatN === s.hatN) return true;
  if (!murkBlind(e, def) || e.fearT > 0 || e.thrall) return false;
  if (e.state === 'latch') e.state = null;
  if (e.state) return false;
  e.lost = { x: s.hatX, y: s.hatY, wait: 0 }; e.lostAt = s.t; e.hatN = s.hatN; s.hatLost++;
  return true;
}
function hatRush(s, e, spd) {
  const C = CONFIG.hero.hat, lx = s.hatX - e.x, ly = s.hatY - e.y, ld = Math.hypot(lx, ly) || 1;
  e.cdx = lx / ld; e.cdy = ly / ld;
  if (ld > C.claw) return [lx / ld * spd * C.rush, ly / ld * spd * C.rush];
  const a = s.t * 9 + e.phase;   // there: it snatches at the air, this way and that
  return [Math.cos(a) * spd * 0.5, Math.sin(a * 1.3) * spd * 0.5];
}

function cuckooSystem(s, dt) {   // Часы с кукушкой: true while the weapons hurry
  const C = CONFIG.hero.cuckoo, h = s.hero, t0 = s.cuckT;
  s.cuckRush = Math.max(0, s.cuckRush - dt);
  s.cuckT -= dt;
  if (t0 > C.warn && s.cuckT <= C.warn) {
    if (nearestTo(s, h.x, h.y, C.near)) { s.cuckTk = 0; s.events.push('cucktick'); }
    else s.cuckT = t0;   // nobody about: the hands wait
  } else if (s.cuckT <= C.warn && s.cuckT > 0) {
    const k = Math.floor((C.warn - s.cuckT) / C.warn * 4);
    if (k > s.cuckTk) { s.cuckTk = k; s.events.push(k % 2 ? 'cucktock' : 'cucktick'); }
  }
  if (s.cuckT <= 0) { s.cuckT += C.every; s.cuckLeft = s.stats.cuckoo; s.cuckBeat = 0; s.cuckN++; }
  if (s.cuckLeft > 0 && (s.cuckBeat -= dt) <= 0) {
    s.cuckLeft--; s.cuckBeat += C.beat; s.cuckRush = C.rush; s.cuckAt = s.t; s.cuckCalls++;
    addFx(s, { type: 'cuckoo', x: h.x, y: h.y, n: s.cuckLeft, t: 0, life: 0.7 });
    s.events.push('cuckoo');
  }
  return s.cuckRush > 0;
}
function weaselSystem(s, dt) {
  const h = s.hero, W = CONFIG.hero.weasel, lv = s.stats.weasel;
  const hx = h.x - (h.facing || 1) * W.home, hy = h.y + 4;
  const wz = s.weasel || (s.weasel = { x: hx, y: hy, st: 'home', cd: W.every + W.everyPer * (lv - 1), tx: 0, ty: 0, face: h.facing || 1, t: 0 });
  wz.t += dt;
  const go = (x, y, sp) => {   // runs toward (x, y); true once there
    const dx = x - wz.x, dy = y - wz.y, d = Math.hypot(dx, dy);
    if (d <= sp * dt || d < 0.5) { wz.x = x; wz.y = y; return true; }
    wz.x += dx / d * sp * dt; wz.y += dy / d * sp * dt;
    if (Math.abs(dx) > 0.5) wz.face = dx > 0 ? 1 : -1;
    return false;
  };
  if (wz.st === 'home') {
    const d = Math.hypot(hx - wz.x, hy - wz.y);
    go(hx, hy, Math.max(70, d * 6));   // trots after him, catching up the faster the further behind
    if (d < 3) wz.face = h.facing || 1;
    if ((wz.cd -= dt) > 0) return;
    const magR = CONFIG.hero.magnet * s.stats.magnet;
    let best = null, bv = 0;
    for (const g of s.gems) {
      if (g.mag) continue;
      const d2 = Math.hypot(g.x - h.x, g.y - h.y);
      if (d2 <= magR || d2 > W.reach) continue;
      const v = g.v / (1 + d2 / W.near);
      if (v > bv) { bv = v; best = g; }
    }
    if (!best) { wz.cd = 0.5; return; }
    wz.st = 'run'; wz.tx = best.x; wz.ty = best.y; s.weaselRuns++;
    s.events.push('weaselgo');
    return;
  }
  if (wz.st === 'run') {
    if (!go(wz.tx, wz.ty, W.speed)) return;
    const R = W.scoop + W.scoopPer * (lv - 1);
    let n = 0, xp = 0;
    for (const g of s.gems) if (!g.mag && Math.hypot(g.x - wz.x, g.y - wz.y) < R) { g.mag = true; n++; xp += g.v; }
    s.weaselGems += n; s.weaselXp += xp;
    addFx(s, { type: 'weaselscoop', x: wz.x, y: wz.y, r: R, t: 0, life: 0.45 });
    s.events.push('weaselscoop');
    wz.st = 'back';
    return;
  }
  if (go(hx, hy, W.speed)) { wz.st = 'home'; wz.cd = W.every + W.everyPer * (lv - 1); }
}
// how far off the hero draws crystals and finds to himself
const magReach = s => CONFIG.hero.magnet * s.stats.magnet * (inMortar(s) ? CONFIG.props.mortar.gather : 1);   // Летучая ступа: the broom sweeps them up
// «Пугливые кристаллы»: a crystal that has lain `wake` s has legs. While the hero is near (but not so near that his magnet has
// it) it runs from him until its breath gives out (g.breath), then sits panting (g.pant); g.gait 0..1 is its own pace
// and sway, g.run says it runs this step
function shySystem(s, dt) {
  const C = CONFIG.shy, h = s.hero, R = magReach(s) + C.near;
  for (const g of s.gems) {
    if (g.mag) { if (g.run) { g.run = false; s.shyCaught++; } continue; }
    if (s.t - g.born < C.wake) continue;
    if (g.gait === undefined) { g.gait = s.rng(); g.breath = C.breath; g.pant = 0; g.run = false; }
    if (g.pant > 0) { if ((g.pant -= dt) <= 0) g.breath = C.breath; continue; }
    const dx = g.x - h.x, dy = g.y - h.y, r = g.run ? R + C.far : R;
    if (dx * dx + dy * dy >= r * r || h.hp <= 0) { g.run = false; g.breath = Math.min(C.breath, g.breath + C.mend * dt); continue; }
    if (!g.run) {
      g.run = true; s.shyRuns++;
      if (s.t - s.shySndAt >= 0.7) { s.shySndAt = s.t; s.events.push('shyrun'); }
    }
    if ((g.breath -= dt) <= 0) { g.run = false; g.pant = C.pant; s.shyTired++; continue; }
    const a = Math.atan2(dy, dx) + Math.sin(s.t * 5 + g.gait * 40) * C.wob, v = C.speed * (0.85 + 0.3 * g.gait) * dt;
    g.x += Math.cos(a) * v; g.y += Math.sin(a) * v;
  }
}
function pickupSystem(s, dt) {
  const h = s.hero;
  const magR = magReach(s);
  const pull = (o) => {
    const dx = h.x - o.x, dy = h.y - o.y, d = Math.hypot(dx, dy) || 1;
    if (!o.mag && d < magR) o.mag = true;
    if (o.mag) {
      const sp = Math.min(260, 60 + (o.age = (o.age || 0) + dt) * 400);
      o.x += dx / d * sp * dt; o.y += dy / d * sp * dt;
    }
    return d < 7;
  };
  const melt = gemMelt(s);
  for (let i = s.gems.length - 1; i >= 0; i--) {
    const g = s.gems[i];
    if (melt && !g.mag && s.t - g.born >= melt) {   // Тающие кристаллы: one left lying too long is gone
      s.gems.splice(i, 1); s.melted++;
      addFx(s, { type: 'melt', x: g.x, y: g.y, c: g.v >= 10 ? '#ff6e5e' : g.v >= 3 ? '#8af06c' : '#93d2ff', t: 0, life: 0.5 });
      continue;
    }
    if (pull(g)) {
      s.gems.splice(i, 1);
      crownFeed(s, g);   // Гранёный венец: it comes out again as shards
      const c = g.v >= 10 ? '#ff6e5e' : g.v >= 3 ? '#8af06c' : '#93d2ff';
      let v = g.v * s.stats.growth;
      if (s.stats.sage > 0 && s.rng() < s.stats.sage) {   // Чаша мудреца: this one counts twice
        s.sageDoubles++; s.sageXp += v; v *= 2;
        if (s.t - s.sageFxAt >= CONFIG.hero.sage.fxGap) {
          s.sageFxAt = s.t; s.events.push('sagedouble');
          addFx(s, { type: 'sage', x: h.x, y: h.y, c, side: s.sageDoubles % 2 ? 1 : -1, t: 0, life: 0.65 });
        }
      }
      gainXp(s, v);
      if (s.stats.yoke > 0) yokeFill(s);   // Коромысло
      if (s.windOn) s.windEv++;   // «По ветру»
      if (hasOmen(s, 'dew')) h.hp = Math.min(h.maxHp, h.hp + CONFIG.omen.dew.heal);   // Роса
      s.events.push('gem');
      for (let k = 0; k < 2; k++) addFx(s, { type: 'spark', x: h.x + (s.rng() - 0.5) * 6, y: h.y - 2, vx: (s.rng() - 0.5) * 30, vy: -30 - s.rng() * 30, c, t: 0, life: 0.35 });
    }
  }
  for (let i = s.pickups.length - 1; i >= 0; i--) {
    const p = s.pickups[i];
    if (p.kind === 'mortar' && !mortarFree(s)) continue;   // it waits on the ground while he can't climb in
    if (pull(p)) {
      s.pickups.splice(i, 1);
      if (p.kind === 'potion') { h.hp = Math.min(h.maxHp, h.hp + 30); s.events.push('heal'); }
      if (p.kind === 'chest') {
        const B = p.big ? CONFIG.guardChest : null, n = B ? B.picks : 1;
        chestTurn(s);   // drop what the queue still holds of chests taken elsewhere
        s.chestQ.push(B ? 'big' : 'plain'); for (let k = 1; k < n; k++) s.chestQ.push('more');
        s.pendingChests += n; s.events.push('chest'); if (B) s.events.push('bigchest');
        const [a, b] = B ? B.gold : CONFIG.gold.chest, had = s.gold;
        addGold(s, a + Math.floor(s.rng() * (b - a + 1)));
        s.chestGold = s.gold - had;   // shown when the chest is opened
      }
      if (p.kind === 'coin') { addGold(s, p.v); s.events.push('coin'); }
      if (p.kind === 'pie') { h.hp = Math.min(h.maxHp, h.hp + CONFIG.hut.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.hutPies++; s.events.push('pie'); }   // Избушка на курьих ножках
      if (p.kind === 'loaf') { h.hp = Math.min(h.maxHp, h.hp + ENEMIES.stove.stove.heal); if (hungerOn(s)) feedHero(s, CONFIG.hut.food); s.stoveLoaves++; s.events.push('loaf'); }   // Печь-погорелица
      if (p.kind === 'starshard') {   // Падающая звезда: a whole level at once, and a little healing
        s.shards++;
        h.hp = Math.min(h.maxHp, h.hp + CONFIG.starfall.heal);
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 60, c: '#d8f0ff', t: 0, life: 0.6 });
        s.events.push('starshard');
        gainXp(s, Math.max(0, s.xpNext - s.xp));
      }
      if (p.kind === 'scroll') thunderScroll(s);
      if (p.kind === 'freeze') {
        s.freezeT = CONFIG.props.freeze;
        clearHazards(s, h.x, h.y, Math.hypot(s.view.w, s.view.h) / 2);   // orbs in flight shatter too
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 130, c: '#bfe6ff', t: 0, life: 0.7 });
        addFx(s, { type: 'flash', c: '190,230,255', t: 0, life: 0.4 });
        s.events.push('freeze');
      }
      if (p.kind === 'drum') {   // Боевой барабан: a fresh drum starts the count again, it does not add up
        s.drumT = CONFIG.props.drum.t;
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 70, c: '#ffb04a', t: 0, life: 0.5 });
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 40, c: '#ff6e3a', t: 0, life: 0.35 });
        s.events.push('drum');
      }
      if (p.kind === 'ward') {   // Рябиновый оберег: a fresh one refills the berries and starts the count again
        s.wardT = CONFIG.props.ward.t; s.wardN = CONFIG.props.ward.n; s.wardsPicked++;
        s.events.push('ward');
      }
      if (p.kind === 'mortar') mortarUp(s);   // Летучая ступа
      if (p.kind === 'seine') seineCast(s);   // Невод
      if (p.kind === 'sword') swordDraw(s);   // Меч-кладенец
      if (p.kind === 'salute') saluteTake(s);   // Потешные огни
      if (p.kind === 'cloth') clothTake(s);   // Скатерть-самобранка
      if (p.kind === 'fern') fernTake(s);   // Цвет папоротника
      if (p.kind === 'mirage') {   // Морок: a fresh flask: the old double bursts and a new one stands where he is now
        const M = CONFIG.props.mirage;
        if (s.mirage) mirageBurst(s);
        s.mirage = { x: h.x, y: h.y, t: M.t, flip: h.facing < 0, lured: 0, most: 0 };
        s.mirages++;
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 40, c: '#e0a8ff', t: 0, life: 0.5 });
        s.events.push('mirage');
      }
      if (p.kind === 'key') {   // Ржавый ключ: a cache shows some way off; a fresh key while one waits only winds its time back
        const K = CONFIG.props.key;
        if (s.cache) s.cache.t = K.t;
        else {
          for (let k = 0; k < 6; k++) {   // never in a mire pool (no rng spent past the first try on dry maps)
            const a = s.rng() * Math.PI * 2, d = K.dist[0] + s.rng() * (K.dist[1] - K.dist[0]), x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d;
            if (k < 5 && (bogAt(s, x, y) || bogAt(s, x + K.r, y) || bogAt(s, x - K.r, y))) continue;
            s.cache = { x, y, t: K.t, at: s.t }; break;
          }
        }
        s.keys++;
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 46, c: '#ffd54a', t: 0, life: 0.5 });
        s.events.push('key');
      }
      if (p.kind === 'chalk') {   // Обережный мел: a circle round his feet; a fresh piece draws a new one where he stands
        const C = CONFIG.props.chalk;
        if (s.chalk) addFx(s, { type: 'chalkgone', x: s.chalk.x, y: s.chalk.y, t: 0, life: 0.7 });
        const c = s.chalk = { x: h.x, y: h.y + CONFIG.bog.foot, t: C.t, age: 0, n: ++s.chalks, fxAt: 0, thrown: 0 };
        forEnemiesNear(s, c.x, c.y, C.r * 1.6, e => {   // whoever stood inside is thrown out over the line
          if (e.boss || e.prop || e.sleep || e.under || ENEMIES[e.type].thief) return;
          const dx = e.x - c.x, dy = (e.y + e.r * 0.6 - c.y) / C.squash, d = Math.hypot(dx, dy);
          if (d >= C.r + e.r * 0.6) return;
          const ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0;
          e.kbx += ux * C.kb; e.kby += uy * C.kb * C.squash; c.thrown++;
        });
        addFx(s, { type: 'chalkdraw', x: c.x, y: c.y, t: 0, life: 0.5 });
        s.events.push('chalk');
      }
      if (p.kind === 'flies') {   // Банка светлячков: a fresh jar starts the count again
        s.fliesT = CONFIG.props.flies.t; s.fliesCd = new Array(CONFIG.props.flies.n).fill(0);
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 50, c: '#dcff8a', t: 0, life: 0.5 });
        s.events.push('flies');
      }
      if (p.kind === 'magnet') {
        for (const g of s.gems) { g.mag = true; g.age = 0; }
        for (const c of s.pickups) if (c.kind === 'coin') { c.mag = true; c.age = 0; }
        addFx(s, { type: 'ring', x: h.x, y: h.y, r: 120, c: '#93d2ff', t: 0, life: 0.6 });
        s.events.push('magnet');
      }
    }
  }
}

// ---------- Обережный мел: the chalk circle ----------
// A foe whose feet came over the line (a flattened ring, `squash`) is set back on the rim, the way it came; the first time
// in each circle it counts. Sparks fly where the crowd presses on the line (at most one every `fxGap` s)
function chalkPush(s, e) {
  const C = CONFIG.props.chalk, c = s.chalk, foot = e.r * 0.6, R = C.r + foot;
  const dx = e.x - c.x, dy = (e.y + foot - c.y) / C.squash, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return false;
  const d = Math.sqrt(d2), ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0;
  e.x = c.x + ux * R; e.y = c.y - foot + uy * R * C.squash;
  if (e.kbx * ux + e.kby * uy < 0) { e.kbx = 0; e.kby = 0; }   // a blow that would knock it in spends itself on the line
  if (e.chalkN !== c.n) { e.chalkN = c.n; e.chalkAt = s.t + C.tick; s.chalkFoes++; }
  else if (C.sear > 0 && s.t >= e.chalkAt) {   // the line sears what leans on it (not a weapon: out of the damage list)
    e.chalkAt = s.t + C.tick;
    const src = s.dmgSrc; s.dmgSrc = null; s.softHit = true;
    damageEnemy(s, e, C.sear, ux, uy * C.squash, 0); s.chalkSear++;
    if (e.dead) s.chalkKills++;
    s.dmgSrc = src; s.softHit = false;
  }
  if (s.t >= c.fxAt) { c.fxAt = s.t + C.fxGap; addFx(s, { type: 'chalkspark', x: c.x + ux * C.r, y: c.y + uy * C.r * C.squash, a: Math.atan2(uy, ux), t: 0, life: 0.35 }); }
  return true;
}
// the circle's time; a foe's shot that flies into the ring crumbles on the line, and so does a pine cone or a clump of mire
// thrown to come down inside it, as it comes over the line (a guardian's boulder comes over: he steps over it himself)
function chalkSystem(s, dt) {
  const C = CONFIG.props.chalk, c = s.chalk, foot = CONFIG.bog.foot, inside = (x, y) => Math.hypot(x - c.x, (y - c.y) / C.squash) < C.r;
  c.age += dt;
  for (const z of s.hazards) {
    let x = z.x, y = z.y;
    if (flyingShot(z)) { if (!inside(z.x, z.y + foot)) continue; }
    else if ((z.kind === 'cone' || z.kind === 'muckball') && !z.dead && inside(z.x, z.y)) {   // where it is now on its way down
      const q = Math.min(1, z.t / z.life);
      x = z.x0 + (z.x - z.x0) * q; y = z.y0 + (z.y - z.y0) * q;
      if (!inside(x, y)) continue;
      y -= 6;
    } else continue;
    z.dead = true; s.chalkShots++;
    addFx(s, { type: 'chalkshot', x, y, t: 0, life: 0.4 });
    s.events.push('chalkshot');
  }
  if ((c.t -= dt) <= 0) {   // worn out, the line flares: the crowd about it is thrown back and wades a moment
    s.chalk = null;
    let n = 0;
    forEnemiesNear(s, c.x, c.y, (C.r + C.flare) * 1.2, e => {
      if (e.boss || e.prop || e.sleep || e.under || ENEMIES[e.type].thief) return;
      const dx = e.x - c.x, dy = (e.y + e.r * 0.6 - c.y) / C.squash, d = Math.hypot(dx, dy);
      if (d >= C.r + C.flare + e.r * 0.6) return;
      const ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0;
      e.kbx += ux * C.flareKb; e.kby += uy * C.flareKb * C.squash;
      if (C.slow > 0) { e.slowT = Math.max(e.slowT || 0, C.slow); e.slowBy = 'chalk'; }
      n++;
    });
    s.chalkFlung += n;
    addFx(s, { type: 'chalkgone', x: c.x, y: c.y, n, t: 0, life: 0.7 });
    s.events.push('chalkend');
  }
}

// ---------- Ржавый ключ: the buried cache ----------
// The hero reaching it (feet within `r` + his own radius) breaks it open: a chest at the spot, coins round it. Its time
// out, it sinks back into the ground
function cacheSystem(s, dt) {
  const c = s.cache, h = s.hero, K = CONFIG.props.key;
  if (Math.hypot(h.x - c.x, h.y + CONFIG.bog.foot - c.y) < K.r + h.r) {
    s.pickups.push({ kind: 'chest', x: c.x, y: c.y - CONFIG.bog.foot - 2 });
    const n = K.coins[0] + Math.floor(s.rng() * (K.coins[1] - K.coins[0] + 1));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + 0.4, v = K.coin[0] + Math.floor(s.rng() * (K.coin[1] - K.coin[0] + 1));
      s.pickups.push({ kind: 'coin', x: c.x + Math.cos(a) * 12, y: c.y - CONFIG.bog.foot + Math.sin(a) * 8, v });
    }
    s.cachesOpened++; s.cache = null;
    addFx(s, { type: 'cacheopen', x: c.x, y: c.y, t: 0, life: 0.8 });
    s.events.push('cacheopen');
  } else if ((c.t -= dt) <= 0) {
    s.cachesLost++; s.cache = null;
    addFx(s, { type: 'cachelost', x: c.x, y: c.y, t: 0, life: 0.7 });
    s.events.push('cachelost');
  }
}

// ---------- Падающая звезда ----------
// Where it falls is hashed from the run seed (as the trader's spot), so the rng stream is untouched until it strikes.
// s.star: the star in the sky, landing at (x, y) at time `at`; then a 'starshard' pickup with `life` left
function starfallSystem(s, dt) {
  const F = CONFIG.starfall, h = s.hero;
  for (let i = s.pickups.length - 1; i >= 0; i--) {   // an unclaimed shard burns out
    const p = s.pickups[i];
    if (p.kind !== 'starshard') continue;
    if ((p.life -= dt) <= 0) { s.pickups.splice(i, 1); addFx(s, { type: 'puff', x: p.x, y: p.y, r: 6, t: 0, life: 0.5 }); s.events.push('starfade'); }
  }
  const st = s.star;
  if (st) {
    if (s.t < st.at) return;
    s.star = null;
    forEnemiesNear(s, st.x, st.y, F.r, e => {
      if (e.prop) return;
      const dx = e.x - st.x, dy = e.y - st.y, d = Math.hypot(dx, dy) || 1;
      damageEnemy(s, e, F.dmg + (e.boss || e.lord ? 0 : e.hp * F.pct), dx / d, dy / d, 90);
    });
    s.pickups.push({ kind: 'starshard', x: st.x, y: st.y, life: F.life, maxLife: F.life });
    addFx(s, { type: 'ring', x: st.x, y: st.y, r: F.r * 1.3, c: '#d8f0ff', t: 0, life: 0.55 });
    addFx(s, { type: 'starland', x: st.x, y: st.y, r: F.r, t: 0, life: 0.7 });
    s.events.push('starland');
    return;
  }
  if ((s.finale && !s.endless) || s.t < s.starT) return;
  s.starN++; s.starT = s.t + F.every;
  const fw = h.moving ? Math.atan2(h.dirY, h.dirX) : 0;
  for (let k = 0; k < 6; k++) {
    const u = bogHash(s.bogSeed, 700 + s.starN, k);
    const ang = h.moving ? fw + (u - 0.5) * 2 : u * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
    const R = Math.min(s.view.w / 2 / Math.max(Math.abs(c), 1e-3), s.view.h / 2 / Math.max(Math.abs(sn), 1e-3)) + F.beyond;
    const x = h.x + c * R, y = h.y + sn * R;
    if (bogAt(s, x, y)) continue;
    s.star = { x, y, at: s.t + F.fall, n: s.starN };
    s.events.push('starfall');
    return;
  }
}

// ---------- Алтарь обета ----------
// An altar rises just past the edge of the view (where is hashed from the run seed, so the rng stream
// is untouched until someone swears on it). Standing on it swears a vow: kill `need` in `time` seconds.
function altarSystem(s, dt) {
  const A = CONFIG.altar, h = s.hero;
  s.kps += ((s.kills - s.killsSeen) / dt - s.kps) * Math.min(1, dt / 20);   // kills per second, smoothed over ~20 s
  s.killsSeen = s.kills;
  const a = s.altar, v = s.vow;
  if (v) {
    v.got = s.kills - v.k0; v.t -= dt;
    if (v.got >= v.need) keepVow(s);
    else if (v.t <= 0) breakVow(s);
    return;
  }
  if (a) {
    a.age += dt;
    if (Math.hypot(a.x - h.x, a.y - (h.y + CONFIG.bog.foot)) < A.r) { a.charge += dt; if (a.charge >= A.hold) swearVow(s); }
    else a.charge = Math.max(0, a.charge - dt * 2);
    if (!s.vow && a.charge === 0 && (a.age > A.life || (s.finale && !s.endless))) {   // nobody came: it sinks back
      addFx(s, { type: 'puff', x: a.x, y: a.y, r: 12, t: 0, life: 0.5 });
      s.altar = null; s.altarT = A.every;
    }
    return;
  }
  if (!s.endless && s.t > CONFIG.finale.at - A.time - 15) return;   // no vow that would run into the finale
  if ((s.altarT -= dt) > 0) return;
  s.altarN++;
  const fw = h.moving ? Math.atan2(h.dirY, h.dirX) : 0;
  for (let k = 0; k < 6; k++) {   // mostly ahead of a walking hero, never in a mire pool
    const u = bogHash(s.bogSeed, s.altarN, k);
    const ang = h.moving ? fw + (u - 0.5) * 2.2 : u * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
    const R = Math.min(s.view.w / 2 / Math.max(Math.abs(c), 1e-3), s.view.h / 2 / Math.max(Math.abs(sn), 1e-3)) + 26;
    const x = h.x + c * R, y = h.y + sn * R;
    if (bogAt(s, x, y) || bogAt(s, x + A.r, y) || bogAt(s, x - A.r, y)) continue;
    s.altar = { x, y, age: 0, charge: 0, n: s.altarN };
    s.events.push('altarup');
    return;
  }
  s.altarT = 5;   // all spots were wet: try again a little later
}

// Странствующий торговец: placed like the altar (from the run's bog hash, no rng, so bot runs stay the same)
function traderSystem(s, dt) {
  const T = CONFIG.trader, h = s.hero, tr = s.trader;
  if (s.shop) return;   // the browser pauses the run while the wares are open
  if (tr) {
    tr.age += dt;
    if (Math.hypot(tr.x - h.x, tr.y - (h.y + CONFIG.bog.foot)) < T.r) { tr.charge += dt; if (tr.charge >= T.hold) openShop(s); }
    else tr.charge = Math.max(0, tr.charge - dt * 2);
    if (!s.shop && tr.charge === 0 && (tr.age > T.life || (s.finale && !s.endless))) traderLeaves(s);
    return;
  }
  if ((s.finale && !s.endless) || s.t < s.traderT) return;
  s.traderN++;
  const fw = h.moving ? Math.atan2(h.dirY, h.dirX) : 0;
  for (let k = 0; k < 6; k++) {
    const u = bogHash(s.bogSeed, 500 + s.traderN, k);
    const ang = h.moving ? fw + (u - 0.5) * 2.6 : u * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
    const R = Math.min(s.view.w / 2 / Math.max(Math.abs(c), 1e-3), s.view.h / 2 / Math.max(Math.abs(sn), 1e-3)) + 30;
    const x = h.x + c * R, y = h.y + sn * R;
    if (bogAt(s, x, y) || bogAt(s, x + T.r, y) || bogAt(s, x - T.r, y)) continue;
    if (s.altar && Math.hypot(s.altar.x - x, s.altar.y - y) < 40) continue;
    s.trader = { x, y, age: 0, charge: 0, n: s.traderN };
    s.events.push('trader');
    return;
  }
  s.traderT = s.t + 5;   // all spots were wet: try again a little later
}
// Знак ловчего (CONFIG.hero.mark): the toughest foe on the screen wears the mark until it falls or slips off the screen;
// the next one is picked gap s later. Picked by health left, no rng
const markMight = s => CONFIG.hero.mark.dmg + CONFIG.hero.mark.dmgPer * s.stats.mark;
function markOk(s, e, m) {
  const h = s.hero;
  return !e.dead && !e.prop && !e.sleep && !e.under && !e.blink && !e.illusion && !ENEMIES[e.type].final   // the hunter's eye sees through a double
    && Math.abs(e.x - h.x) < s.view.w / 2 + m && Math.abs(e.y - h.y) < s.view.h / 2 + m;
}
function markSystem(s) {
  const M = CONFIG.hero.mark;
  if (s.markId != null) {
    const e = s.enemies.find(o => o.id === s.markId);
    if (e && e.marked && s.stats.mark > 0 && markOk(s, e, M.margin)) return;
    if (e) e.marked = false;   // it slipped away (or the item is gone): no reward, a new mark a little later
    s.markId = null; s.markT = s.t + M.gap;
    return;
  }
  if (!(s.stats.mark > 0) || s.t < s.markT) return;
  let best = null, bh = 0;
  for (const e of s.enemies) {
    if (!markOk(s, e, -6)) continue;
    const hp = e.hp + (e.ward || 0);
    if (hp > bh) { bh = hp; best = e; }
  }
  if (!best) return;
  best.marked = true; best.markAt = s.t; s.markId = best.id; s.huntMarks++;
  s.events.push('markon');
}
function markFell(s, e) {
  const M = CONFIG.hero.mark, h = s.hero, heal = M.heal + M.healPer * s.stats.mark, was = h.hp;
  if (h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + heal);
  s.huntHeal += h.hp - was; s.huntDown++;
  e.marked = false; s.markId = null; s.markT = s.t + M.gap;
  addFx(s, { type: 'markdown', x: e.x, y: e.y, r: e.r, t: 0, life: 0.5 });
  if (h.hp > was) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - was), heal: true, t: 0, life: 0.8 });
  s.events.push('markdown');
}

// Пленный стрелок (CONFIG.captive): tied to a stake at the edge of the screen ahead (spots by the run's bog hash, like the
// merchant's: a run that never frees him stays the same); cut free he walks at the hero's back and shoots (his arrows
// count for no weapon), then bows, leaves a purse and goes
function captiveSystem(s, dt) {
  const C = CONFIG.captive, h = s.hero, c = s.captive, st = s.stats;
  if (c) {
    c.t += dt;
    if (c.state === 'tied') {
      const near = Math.hypot(c.x - h.x, c.y - (h.y + CONFIG.bog.foot)) < C.r;
      if (near) { if (!c.cut) s.events.push('captivecut'); c.cut += dt; }
      else c.cut = Math.max(0, c.cut - dt * C.heal);
      if (c.cut >= C.need) {
        c.state = 'free'; c.t = 0; c.shotT = 0.5; s.captivesFreed++;
        addFx(s, { type: 'ropes', x: c.x, y: c.y, t: 0, life: 0.6 });
        s.events.push('captivefree');
      } else if (!c.cut && (c.t > C.life || (s.finale && !s.endless))) {
        addFx(s, { type: 'puff', x: c.x, y: c.y, r: 10, t: 0, life: 0.5 });
        s.captive = null; s.captiveT = s.t + C.every; s.events.push('captivegone');
      }
      return;
    }
    if (c.state === 'free') {
      const tx = h.x - h.facing * C.behind, ty = h.y + 3, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      const sp = Math.max(C.speed, CONFIG.hero.speed * st.speed * 1.15) * (d > 50 ? 2.5 : 1);
      c.moving = d > 4;
      if (c.moving) { const k = Math.min(d, sp * dt) / d; c.x += dx * k; c.y += dy * k; if (Math.abs(dx) > 2) c.face = dx > 0 ? 1 : -1; }
      if (c.aim > 0) c.aim -= dt;
      if ((c.shotT -= dt) <= 0) {
        const e = nearestTo(s, c.x, c.y, C.range);
        if (e) {
          const ax = e.x - c.x, ay = e.y - (c.y - 3), ad = Math.hypot(ax, ay) || 1;
          s.projectiles.push({ kind: 'allyarrow', x: c.x, y: c.y - 3, vx: ax / ad * C.arrow, vy: ay / ad * C.arrow, dmg: C.dmg + C.perMin * s.t / 60,
            pierce: C.pierce, r: 2.5, life: C.range / C.arrow + 0.15, hit: new Set(), kb: 30, ally: true });
          c.shotT = C.rate; c.aim = 0.22; c.face = ax > 0 ? 1 : -1; s.allyShots++;
          s.events.push('allyshot');
        } else c.shotT = 0.1;
      }
      if (c.t >= C.serve) {   // his time is up: a bow, a purse left on the ground, and he goes
        s.pickups.push({ kind: 'coin', x: c.x + c.face * 6, y: c.y + 2, v: Math.round(C.gold + C.goldMin * s.t / 60) });
        c.state = 'leave'; c.t = 0; c.lx = c.x - h.x || 1; c.ly = c.y - h.y;
        s.events.push('captivebye');
      }
      return;
    }
    // leaving: he walks off away from the hero and fades
    const l = Math.hypot(c.lx, c.ly) || 1;
    c.x += c.lx / l * C.speed * dt; c.y += c.ly / l * C.speed * dt; c.moving = true; c.face = c.lx > 0 ? 1 : -1;
    if (c.t >= 1.2) { s.captive = null; s.captiveT = s.t + C.every; }
    return;
  }
  if ((s.finale && !s.endless) || s.t < s.captiveT) return;
  s.captiveN++;
  const fw = h.moving ? Math.atan2(h.dirY, h.dirX) : 0;
  for (let k = 0; k < 6; k++) {
    const u = bogHash(s.bogSeed, 700 + s.captiveN, k);
    const ang = h.moving ? fw + (u - 0.5) * 2.2 : u * Math.PI * 2, cs = Math.cos(ang), sn = Math.sin(ang);
    const R = Math.min(s.view.w / 2 / Math.max(Math.abs(cs), 1e-3), s.view.h / 2 / Math.max(Math.abs(sn), 1e-3)) + 20;
    const x = h.x + cs * R, y = h.y + sn * R;
    if (bogAt(s, x, y) || bogAt(s, x + C.r, y) || bogAt(s, x - C.r, y)) continue;
    if ((s.altar && Math.hypot(s.altar.x - x, s.altar.y - y) < 40) || (s.trader && Math.hypot(s.trader.x - x, s.trader.y - y) < 40)) continue;
    s.captive = { x, y, t: 0, cut: 0, state: 'tied', face: x > h.x ? -1 : 1, n: s.captiveN, shotT: 0, aim: 0, moving: false };
    s.events.push('captive');
    return;
  }
  s.captiveT = s.t + 5;   // all spots were wet: try again a little later
}
function traderLeaves(s) {
  const tr = s.trader;
  if (tr) addFx(s, { type: 'puff', x: tr.x, y: tr.y, r: 12, t: 0, life: 0.5 });
  s.trader = null; s.shop = null; s.traderT = s.t + CONFIG.trader.every;
}
function openShop(s) {
  s.shop = { wares: traderWares(s.bogSeed, s.trader ? s.trader.n : s.traderN), sold: [] };
  s.events.push('shop');
}
// what he brings this visit: the potion, and `offer` − 1 of the other wares, picked by the run's bog hash and the
// visit's number (no rng, so bot runs stay the same), shown in the order of the list
function traderWares(seed, n) {
  const all = Object.keys(CONFIG.trader.wares), rest = all.slice(1);
  const pick = rest.map((id, k) => [bogHash(seed, 600 + n, k), id]).sort((a, b) => a[0] - b[0]).slice(0, CONFIG.trader.offer - 1).map(p => p[1]);
  return all.filter((id, k) => k === 0 || pick.includes(id));
}
const warePrice = (s, id) => { const w = CONFIG.trader.wares[id]; return Math.round(w.base + w.perMin * s.t / 60); };
// buys one ware with this run's gold; false when there is no shop, it is sold out or the purse is short
function buyWare(s, id) {
  const sh = s.shop, w = CONFIG.trader.wares[id], h = s.hero;
  if (!sh || !w || sh.sold.includes(id)) return false;
  const price = warePrice(s, id);
  if (s.gold < price) return false;
  s.gold -= price; sh.sold.push(id); s.traderBuys++;
  if (id === 'potion') { h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.5); s.events.push('heal'); }
  else if (id === 'tome') gainXp(s, s.xpNext - s.xp);
  else if (id === 'dice') { s.rerollsUsed--; s.banishesUsed--; }
  else if (id === 'dust') {
    for (const g of s.gems) { g.mag = true; g.age = 0; }
    for (const c of s.pickups) if (c.kind === 'coin') { c.mag = true; c.age = 0; }
  }
  else if (id === 'whet') { s.whets++; recalcStats(s); }   // Точильный камень: damage up to the end of the run
  else if (id === 'casket') s.pickups.push({ kind: 'chest', x: h.x + 4, y: h.y + 3 });   // Запертый ларец: at his feet, opened as the shop closes
  s.events.push('buy');
  return true;
}
function closeShop(s) { if (s.shop) { traderLeaves(s); s.events.push('traderbye'); } }

function swearVow(s) {
  const A = CONFIG.altar, a = s.altar;
  const need = Math.max(A.minNeed, Math.round(s.kps * A.time * A.need / 5) * 5);
  s.vow = { t: A.time, time: A.time, need, got: 0, k0: s.kills };
  a.charge = A.hold;
  addFx(s, { type: 'ring', x: a.x, y: a.y, r: 40, c: '#c9a6ff', t: 0, life: 0.7 });
  s.events.push('vow');
}

function keepVow(s) {
  const A = CONFIG.altar, a = s.altar, h = s.hero;
  s.vow = null; s.altar = null; s.altarT = A.every; s.vowsKept++;
  s.pickups.push({ kind: 'chest', x: h.x + 14, y: h.y - 4 });
  for (let i = 0; i < A.coins; i++) {
    const ang = i / A.coins * Math.PI * 2;
    s.pickups.push({ kind: 'coin', x: h.x + 14 + Math.cos(ang) * 11, y: h.y - 4 + Math.sin(ang) * 8, v: A.coin[0] + i % (A.coin[1] - A.coin[0] + 1) });
  }
  addFx(s, { type: 'ring', x: a.x, y: a.y, r: 46, c: '#ffd27a', t: 0, life: 0.8 });
  addFx(s, { type: 'die', x: a.x, y: a.y - 6, sprite: 'altarStone', flip: false, t: 0, life: 0.4 });
  s.events.push('vowkept');
}

function breakVow(s) {
  const a = s.altar;
  s.vow = null; s.altar = null; s.altarT = CONFIG.altar.every;
  for (let i = 0; i < 6; i++) addFx(s, { type: 'puff', x: a.x + (i % 3 - 1) * 8, y: a.y + (i < 3 ? -3 : 3), r: 6, t: 0, life: 0.5 });
  addFx(s, { type: 'die', x: a.x, y: a.y - 6, sprite: 'altarStone', flip: false, t: 0, life: 0.4 });
  s.events.push('vowbroken');
}

// ---------- lanterns ----------

function propSystem(s, dt) {
  const P = CONFIG.props, h = s.hero, far = Math.hypot(s.view.w, s.view.h) * 0.9;
  for (const p of s.props) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - h.x, p.y - h.y);
    if (d > far) p.dead = true;                  // left far behind: gone quietly
    else if (d < p.r + h.r) breakProp(s, p);     // walked into it
  }
  if (s.props.some(p => p.dead)) s.props = s.props.filter(p => !p.dead);
  const lamps = hasOmen(s, 'lamps');   // Свет фонарей: twice as often, three at once
  if ((s.propT -= dt) > 0 || s.props.length >= (lamps ? CONFIG.omen.lamps.max : P.max)) return;
  s.propT = P.every * (lamps ? CONFIG.omen.lamps.every : 1) * (0.75 + s.rng() * 0.5);
  // just past the edge of the view, mostly ahead of a walking hero
  const a = h.moving && s.rng() < 0.7 ? Math.atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 1.4 : s.rng() * Math.PI * 2;
  const c = Math.cos(a), sn = Math.sin(a);
  const R = Math.min(s.view.w / 2 / Math.max(Math.abs(c), 1e-3), s.view.h / 2 / Math.max(Math.abs(sn), 1e-3)) + 14;
  const x = h.x + c * R, y = h.y + sn * R;
  if (s.t >= P.mimic.from && s.rng() < P.mimic.chance) {   // Фонарь-обманка: looks like any other lantern until it wakes
    const m = spawnEnemy(s, 'mimic', x, y);
    m.sleep = true; m.state = 'sleep';
    if (lamps) s.events.push('lampup');   // the same chime: it must pass for a lantern
    return;
  }
  s.props.push({ id: s.nextId++, prop: true, x, y, r: P.r, dead: false, seed: s.rng() });
  if (lamps) s.events.push('lampup');   // Свет фонарей: a lantern lit somewhere near
}

const mimicSprite = s => 'mimic_' + ((MAPS[s.mapId] || MAPS.forest).look.prop || 'lantern');   // dressed as this map's lantern

// a sleeping Фонарь-обманка: wakes when the hero comes close (or a weapon touches it, see damageEnemy); left far behind, gone
function mimicSleep(s, e) {
  const M = ENEMIES[e.type].mimic, h = s.hero, d = Math.hypot(e.x - h.x, e.y - h.y);
  if (d > Math.hypot(s.view.w, s.view.h) * 0.9) { e.dead = true; return; }
  if (d < M.wake + h.r) wakeMimic(s, e);
}
function wakeMimic(s, e) {
  const M = ENEMIES[e.type].mimic, h = s.hero, dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.sleep = false; e.state = 'wake'; e.stateT = M.rise; e.cdx = dx / d; e.cdy = dy / d;
  addFx(s, { type: 'puff', x: e.x, y: e.y + 3, r: 7, t: 0, life: 0.45 });
  addFx(s, { type: 'ring', x: e.x, y: e.y, r: 18, c: '#ffd27a', t: 0, life: 0.4 });
  s.events.push('mimic');
}

// what a lantern holds: one roll on CONFIG.props.drops (a beaten Фонарь-обманка gives it too)
function propFind(s, x, y) {
  const P = CONFIG.props;
  const lamps = hasOmen(s, 'lamps'), drops = lamps ? P.drops.filter(d => d[0] !== 'coin' && d[0] !== 'gem') : P.drops;   // Свет фонарей: finds only
  let r = s.rng() * drops.reduce((n, d) => n + d[1], 0), kind = drops[0][0];
  for (const [k, w] of drops) if ((r -= w) <= 0) { kind = k; break; }
  if (lamps) s.lampFinds++;
  if (kind === 'potion' && chMod(s, 'potions', 1, (a, v) => a * v) <= 0) kind = 'coin';   // «Без зелий» holds here too
  if (kind === 'coin') s.pickups.push({ kind, x, y, v: P.coin[0] + Math.floor(s.rng() * (P.coin[1] - P.coin[0] + 1)) });
  else if (kind === 'gem') dropGem(s, x, y, P.gem);
  else s.pickups.push({ kind, x, y });
}

function breakProp(s, p) {
  if (p.dead) return;
  p.dead = true; s.propsBroken++;
  propFind(s, p.x, p.y);
  const chips = MAPS[s.mapId].look.propChips || ['#ffb347', '#6b4a2e'];
  addFx(s, { type: 'die', x: p.x, y: p.y - 4, sprite: MAPS[s.mapId].look.prop || 'lantern', flip: false, t: 0, life: 0.3 });
  addFx(s, { type: 'puff', x: p.x, y: p.y + 2, r: 5, t: 0, life: 0.4 });
  for (let i = 0; i < 9; i++) {
    const a = s.rng() * Math.PI * 2, v = 25 + s.rng() * 45;
    addFx(s, { type: 'spark', x: p.x, y: p.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 35, c: chips[i % chips.length], t: 0, life: 0.45 + s.rng() * 0.3 });
  }
  s.events.push('propbreak');
}

// ---------- Летучая ступа: the flying mortar ----------
// Aboard it `h.fly` is { mortar, t0 (took off), end (comes down), told }, so all that lets a hero thrown up by a geyser pass
// lets him pass too; the stick steers him as on foot
function inMortar(s) { const f = s.hero.fly; return !!(f && f.mortar); }
function mortarFree(s) { return !(s.sail && s.sail.ride) && !(s.shaft && s.shaft.ride) && !(s.plough && s.plough.held); }   // his hands and feet are free
function mortarUp(s) {
  const h = s.hero, M = CONFIG.props.mortar;
  s.mortarN++;
  if (inMortar(s)) { h.fly.end = s.t + M.t; h.fly.told = false; s.events.push('mortarmore'); return; }   // already up: the time winds back
  if (s.latchN) shakeTicks(s);
  h.fly = { mortar: true, t0: s.t, end: s.t + M.t, told: false };
  h.dashT = 0; h.vx = h.vy = 0; h.slip = 0; s.ropeT = 0; h.iframes = Math.max(h.iframes, 0.1);
  addFx(s, { type: 'mortarup', x: h.x, y: h.y + CONFIG.bog.foot, t: 0, life: 0.6 });
  s.events.push('mortarup');
}
function mortarSystem(s) {
  const h = s.hero, M = CONFIG.props.mortar, f = h.fly;
  h.iframes = Math.max(h.iframes, 0.1);   // out of every foe's reach
  h.snareT = 0; h.pullT = 0; h.chillT = 0;
  if (!f.told && f.end - s.t <= M.warn) { f.told = true; s.events.push('mortarwarn'); }
  if (s.t >= f.end) mortarLand(s);
}
// it comes down with a crash and flies to staves: the foes in the ring are struck, thrown out and dazed
function mortarLand(s) {
  const h = s.hero, M = CONFIG.props.mortar, foot = CONFIG.bog.foot, src = s.dmgSrc, dmg = M.dmg * enemyHpMul(s);
  let n = 0, k = 0;
  h.fly = null; h.dashT = 0; h.iframes = Math.max(h.iframes, M.grace);
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, h.x, h.y + foot, M.r + 12, e => {
    if (e.dead || e.under || e.blink || e.riseT > 0) return;
    const ex = e.x - h.x, ey = e.y + e.r * 0.5 - h.y - foot, q = Math.hypot(ex, ey / M.squash);
    if (q >= M.r + e.r * 0.5) return;
    const l = Math.hypot(ex, ey), nx = l > 0.5 ? ex / l : 1, ny = l > 0.5 ? ey / l : 0;
    damageEnemy(s, e, dmg, nx, ny, e.boss || e.prop ? 0 : M.kb * (1 - 0.5 * q / (M.r + e.r * 0.5)));   // hardest right under him
    if (e.prop) return;
    n++;
    if (e.dead) k++;
    else if (!e.boss) e.dazeT = Math.max(e.dazeT || 0, M.daze);
  });
  s.dmgSrc = src;
  s.mortarLands++; s.mortarHits += n; s.mortarKills += k; s.mortarBest = Math.max(s.mortarBest, n);
  addFx(s, { type: 'mortarland', x: h.x, y: h.y + foot, r: M.r, n, t: 0, life: 0.9 });
  s.events.push('mortarland');
}

// ---------- Скатерть-самобранка: a table that lays itself behind him, guests, and a knot ----------
// `s.cloth`: id its number, st 'lay' | 'feast' | 'roll' | 'tie', t how long in it, x, y the loose end that follows him, a its way, L how long it
// is, pts the cloth {x, y, a} every `step`, seats the places {x, y (where a foe sits), tx, ty (where the dish stands), d how far along,
// dish, left (1 full … 0 empty), e who has it (a foe's id), ate: the hero has eaten it, t0 when it was laid}, at how far it is rolled up, bx,
// by, ba the roll, got how many are in it, fed how many ate their fill, more: another one waits. On a foe: `e.feastT` 1 on its way, 2 seated,
// 3 full, 4 rolled up; `e.feastI` its place, `e.feastN` the cloth
function clothTake(s) {
  const h = s.hero, C = CONFIG.props.cloth, k = s.cloth;
  s.clothN++;
  if (k && (k.st === 'roll' || k.st === 'tie')) { k.more = true; return; }   // it will lie down again once these are out
  if (k) {
    for (const S of k.seats) if (!S.e) { S.left = 1; S.ate = false; S.t0 = s.t; }
    k.t = 0; s.events.push('clothmore');
    return;
  }
  const a = Math.atan2(h.dirY, h.dirX), x = h.x - h.dirX * 4, y = h.y + CONFIG.bog.foot - h.dirY * 4;
  s.cloth = { id: ++s.clothSeq, st: 'lay', t: 0, x, y, a, L: 0, pts: [{ x, y, a }], seats: [], at: 0, bx: x, by: y, ba: a, got: 0, fed: 0, more: false };
  s.events.push('cloth');
}
function clothGrow(s, k, m) {   // m more of it off the roll, the way it faces
  const C = CONFIG.props.cloth, L0 = k.L;
  k.x += Math.cos(k.a) * m; k.y += Math.sin(k.a) * m; k.L += m;
  const P = k.pts;
  if (k.L >= P.length * C.step) P.push({ x: k.x, y: k.y, a: k.a });
  const n = Math.floor((k.L - 6) / C.seat);
  if (n > Math.floor((L0 - 6) / C.seat) && k.L > 6) {   // the next two places, a dish on each
    for (const m2 of [-1, 1]) {
      const nx = -Math.sin(k.a) * m2, ny = Math.cos(k.a) * m2, j = k.seats.length;
      k.seats.push({ x: k.x + nx * C.off, y: k.y + ny * C.off, tx: k.x + nx * 4.5, ty: k.y + ny * 4.5, d: k.L, dish: (j * 3 + k.id * 2) % 8, left: 1, e: 0, ate: false, t0: s.t });
    }
    s.events.push('clothdish' + n % 3);
  }
}
const feastFit = o => gazeFit(o) && !(o.gazeT > 0) && !(o.jigT > 0) && !(o.fernT > 0) && !o.den && !(o.huskTo > 0) && !o.calm && !ENEMIES[o.type].thief;   // whom it can call to the table
function clothCall(s, k) {   // the free places look for guests
  const C = CONFIG.props.cloth, on = {};
  for (const e of s.enemies) if (e.feastT > 0 && e.feastN === k.id && !e.dead) on[e.id] = 1;
  for (const S of k.seats) if (S.e && !on[S.e]) S.e = 0;   // it was felled at the table: the place is free, and what is left on the dish
  for (let i = 0; i < k.seats.length; i++) {
    const S = k.seats[i];
    if (S.e || S.left <= 0) continue;
    let b = null, bd = C.call;
    forEnemiesNear(s, S.x, S.y, C.call, e => { if (e.boss || e.feastT > 0 || !feastFit(e)) return; const d = Math.hypot(e.x - S.x, e.y - S.y); if (d < bd) { bd = d; b = e; } });
    if (!b) continue;
    S.e = b.id; b.feastT = 1; b.feastI = i; b.feastN = k.id; b.state = null;
  }
}
function feastHold(s, e, dt) {   // off to its place, or at it: no bites, no spells
  const k = s.cloth, C = CONFIG.props.cloth;
  if (!k || k.id !== e.feastN) { feastFree(e); return; }
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (e.feastT === 4) { e.x = k.bx; e.y = k.by - e.r; e.kbx = e.kby = 0; return; }   // in the roll
  const S = k.seats[e.feastI], tx = S.x, ty = S.y - e.r * 0.8, dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), m = Math.max(C.rush, e.speed * C.run) * dt;
  e.kbx *= 0.5; e.kby *= 0.5;
  if (d > m) { e.x += dx / d * m + e.kbx * dt; e.y += dy / d * m + e.kby * dt; return; }
  e.x = tx; e.y = ty;
  if (e.feastT === 1) { e.feastT = 2; s.clothSat++; if (s.t - s.clothSnd > 0.08) { s.clothSnd = s.t; s.events.push('clothsit'); } }
  if (e.feastT === 2) {
    const l0 = S.left; S.left = Math.max(0, S.left - dt / C.eat * (e.elite ? 2 : 1));
    if (Math.floor(S.left * 3) < Math.floor(l0 * 3 - 1e-9)) s.events.push('clothmunch' + e.id % 3);
    if (S.left <= 0) { e.feastT = 3; k.fed++; s.clothFed++; s.clothBest = Math.max(s.clothBest, k.fed); }
  }
}
function feastFree(e) { e.feastT = 0; if (e.under) e.under = false; }
function clothRoll(s, k, dt) {   // from its first end to its last, and the guests in it
  const C = CONFIG.props.cloth, i0 = Math.min(k.pts.length - 1, Math.floor(k.at / C.step));
  k.at = Math.min(k.L, k.at + C.roll * Math.min(1, 0.25 + k.t * 1.6) * dt);
  const i = Math.min(k.pts.length - 1, Math.floor(k.at / C.step)), P = k.pts[i];
  k.bx = P.x; k.by = P.y; k.ba = P.a;
  for (let j = i0; j <= i; j++) {
    const q = k.pts[j];
    forEnemiesNear(s, q.x, q.y, C.sweep + 8, e => {
      if (e.boss || e.prop || e.feastT === 4 || Math.hypot(e.x - q.x, e.y + e.r * 0.8 - q.y) >= C.sweep) return;
      const guest = e.feastT > 0 && e.feastN === k.id;
      if (!guest && !feastFit(e)) return;
      if (e.elite) { if (guest) { feastFree(e); e.dazeT = Math.max(e.dazeT || 0, 0.8); } return; }   // too much for the cloth
      if (k.got >= C.most) { if (guest) feastFree(e); return; }
      e.feastT = 4; e.feastN = k.id; e.under = true; e.state = null; e.kbx = e.kby = 0; k.got++; s.clothRolled++;
      if (k.got % 2) s.events.push('clothgrab' + k.got % 3);
    });
  }
  if (k.at >= k.L) {   // whoever has not reached the table by now goes hungry
    for (const e of s.enemies) if (e.feastT > 0 && e.feastT < 4) feastFree(e);
    k.st = 'tie'; k.t = 0; s.events.push('clothtie');
  }
}
function clothShake(s, k) {   // the knot comes undone and they all fly out
  const C = CONFIG.props.cloth, h = s.hero, x = k.bx, y = k.by, dmg = (C.dmg + C.each * k.got) * enemyHpMul(s), src = s.dmgSrc, near = [];
  let i = 0;
  for (const e of s.enemies) if (e.feastT === 4) {
    const a = i * 2.39996 + k.id, q = 5 + 1.9 * Math.sqrt(i) * 2; i++;
    e.feastT = 0; e.under = false; e.x = x + Math.cos(a) * q; e.y = y + Math.sin(a) * q * C.squash - e.r * 0.8;
    if (!e.dead) near.push(e);
  }
  forEnemiesNear(s, x, y, C.r + 12, e => { if (!e.dead && !e.under && !near.includes(e) && swordFair(e) && Math.hypot(e.x - x, (e.y + e.r * 0.8 - y) / C.squash) < C.r) near.push(e); });
  s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
  for (const e of near) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y + e.r * 0.8 - y, l = Math.hypot(dx, dy) || 1, K0 = s.kills;
    if (!e.boss && !e.prop) e.dazeT = Math.max(e.dazeT || 0, C.daze);
    s.clothStruck++; damageEnemy(s, e, dmg * (e.boss ? C.boss : e.elite ? C.elite : 1), dx / l, dy / l, e.boss || e.prop ? 0 : C.kb);
    if (s.kills > K0) s.clothKills++;
  }
  s.dmgSrc = src;
  addFx(s, { type: 'clothshake', x, y, r: C.r, n: Math.min(30, k.got), big: k.fed >= C.need, t: 0, life: 0.9 });
  s.events.push('clothshake');
  const n = Math.min(C.coins, Math.floor(k.fed / C.per));
  for (let j = 0; j < n; j++) {
    const a = j / n * Math.PI * 2 + 0.4, v = C.gold[0] + Math.floor(s.rng() * (C.gold[1] - C.gold[0] + 1));
    s.pickups.push({ kind: 'coin', x: x + Math.cos(a) * 16, y: y - CONFIG.bog.foot + Math.sin(a) * 10, v }); s.clothGold += v;
  }
  if (k.fed >= C.need) { s.pickups.push({ kind: 'chest', x, y: y - CONFIG.bog.foot }); s.clothChests++; s.events.push('clothprize'); }
  s.cloth = null;
  if (k.more) { s.clothN--; clothTake(s); }
}
function clothSystem(s, dt) {
  const C = CONFIG.props.cloth, h = s.hero, k = s.cloth;
  if (k.st === 'lay') {
    const away = saluteAway(s), gx = h.x - k.x, gy = h.y + CONFIG.bog.foot - k.y, d = Math.hypot(gx, gy);
    k.t += dt;
    if (k.t >= C.lay && k.L < C.least) clothGrow(s, k, C.self * dt);   // he stood still: it lays itself
    else if (!away && k.L < C.len && d > C.rope) { k.a = Math.atan2(gy, gx); clothGrow(s, k, Math.min(d - C.rope, C.len - k.L, C.step)); }
    k.bx = k.x; k.by = k.y; k.ba = k.a;
    if (k.L >= C.len || (k.t >= C.lay && k.L >= C.least)) { k.st = 'feast'; k.t = 0; s.events.push('clothlaid'); }
  } else k.t += dt;
  if (k.st === 'lay' || k.st === 'feast') {
    if (Math.floor(s.t * 6) !== Math.floor((s.t - dt) * 6)) clothCall(s, k);
    if (h.hp < h.maxHp && h.hp > 0 && !saluteAway(s) && chMod(s, 'potions', 1, (a, v) => a * v) > 0) for (const S of k.seats) {   // «Без зелий» holds here too
      if (S.e || S.left <= 0 || Math.hypot(h.x - S.tx, h.y + CONFIG.bog.foot - S.ty) >= C.reach) continue;
      S.left = 0; S.ate = true; h.hp = Math.min(h.maxHp, h.hp + C.bite); s.clothAte++;
      addFx(s, { type: 'clothbite', x: S.tx, y: S.ty, n: S.dish, t: 0, life: 0.5 }); s.events.push('clothbite');
      break;
    }
    if (k.st === 'feast') {
      const bare = k.seats.every(S => S.left <= 0);
      if (bare || k.t >= C.t) { if (bare) s.clothBare++; k.st = 'roll'; k.t = bare ? -0.5 : 0; s.events.push('clothroll'); }   // (a moment for the last to doze off)
    }
  } else if (k.st === 'roll') { if (k.t > 0) clothRoll(s, k, dt); }
  else if (k.t >= C.tie) clothShake(s, k);
}

// ---------- Цвет папоротника: run and don't look back: whoever is left behind is caught by ferns, and a flower of fire bursts on it ----------
// `s.fern`: id its number, t how long it has burned, dx, dy the way he keeps, back how long he has been looking back, n how many the
// ferns have caught, way how far he has run with it, last when they caught the last one. On a foe: `e.fernA` the flower it was
// ahead of him with, `e.fernT` how long the ferns hold it yet, `e.fernD` of how long, `e.fernN` the flower that has caught it.
// `s.fernPots`: {x, y, t, n, big}: the earth opening; `s.fernQ`: {x, y, t}: flowers about to burst where the felled lay
function fernTake(s) {
  const h = s.hero, F = s.fern;
  s.fernN++;
  if (F) { F.t = 0; F.back = 0; s.events.push('fernmore'); return; }   // one burns already: its time winds back
  s.fern = { id: ++s.fernSeq, t: 0, dx: h.dirX, dy: h.dirY, back: 0, n: 0, way: 0, last: -9, x: h.x, y: h.y };
  addFx(s, { type: 'fernlit', x: h.x, y: h.y, t: 0, life: 0.6 });
  s.events.push('fern');
}
const fernFit = o => gazeFit(o) && !(o.gazeT > 0) && !(o.jigT > 0) && !o.den && !(o.huskTo > 0);   // whom ferns can catch
function fernTwine(s, e) {
  const C = CONFIG.props.fern, F = s.fern;
  e.fernN = F.id; e.fernD = e.fernT = C.hold * (e.elite ? C.elite : 1); e.state = null; e.kbx = e.kby = 0;
  F.n++; F.last = s.t; s.fernTwined++; s.fernBest = Math.max(s.fernBest, F.n);
  if (s.t - s.fernSnd > 0.09) { s.fernSnd = s.t; s.events.push('ferntwine'); }
}
function fernHold(s, e, dt) {   // rooted: no steps, no bites, no spells
  e.kbx = e.kby = 0;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if ((e.fernT -= dt) <= 0) { e.fernT = 0; fernBloom(s, e.x, e.y, e); }
}
function fernBloom(s, x, y, own) {   // the flower of fire: its host takes it all, those round it a share
  const C = CONFIG.props.fern, dmg = C.dmg * enemyHpMul(s), src = s.dmgSrc;
  s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
  s.fernBlooms++;
  const L = [];
  forEnemiesNear(s, x, y, C.r, e => { if (e !== own && swordFair(e) && Math.hypot(e.x - x, (e.y - y) / C.squash) < C.r + e.r * 0.5) L.push(e); });
  if (own && !own.dead) L.push(own);
  for (const e of L) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, l = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg * (e === own ? 1 : C.splash), dx / l, dy / l, e.boss || e.prop || e.fernT > 0 ? 0 : C.kb);
    if (e.prop) continue;
    s.fernHits++; if (e.dead) s.fernKills++;
  }
  s.dmgSrc = src;
  addFx(s, { type: 'fernburst', x, y, r: C.r, n: s.fernBlooms % 4, t: 0, life: 0.55 });
  s.events.push('fernbloom' + s.fernBlooms % 3);
}
function fernOut(s) {   // he looked back: the flower is out, the ferns let go
  const F = s.fern;
  for (const e of s.enemies) if (e.fernT > 0) { e.fernT = 0; e.fernW = s.t; }
  addFx(s, { type: 'fernout', x: F.x, y: F.y, t: 0, life: 0.9 });
  s.fernOuts++; s.fern = null; s.events.push('fernout');
}
function fernEnd(s) {   // midnight is past and he has not looked back: the earth opens before him
  const h = s.hero, C = CONFIG.props.fern, F = s.fern;
  s.fern = null;
  if (F.n < 1) { addFx(s, { type: 'fernout', x: F.x, y: F.y, t: 0, life: 0.9 }); s.events.push('fernend'); return; }
  s.fernPots.push({ x: h.x + F.dx * C.far, y: h.y + CONFIG.bog.foot + F.dy * C.far, t: 0, n: Math.min(C.most, Math.ceil(F.n / C.per)), big: F.n >= C.need });
  s.fernDug++; s.events.push(F.n >= C.need ? 'fernbig' : 'fernpot');
}
function fernSystem(s, dt) {
  const C = CONFIG.props.fern, h = s.hero, F = s.fern, foot = CONFIG.bog.foot;
  if (s.fernQ.length) {
    const Q = s.fernQ; s.fernQ = [];
    for (const q of Q) if ((q.t -= dt) > 0) s.fernQ.push(q); else fernBloom(s, q.x, q.y, null);
  }
  if (F && !saluteAway(s)) {
    const w0 = F.way;
    F.t += dt; F.way += Math.min(12, Math.hypot(h.x - F.x, h.y - F.y)); F.x = h.x; F.y = h.y;
    if (Math.floor(F.way / 11) > Math.floor(w0 / 11)) { const k = Math.floor(F.way / 11), m = k % 2 ? 1 : -1; addFx(s, { type: 'fernsprig', x: h.x - F.dy * 6 * m, y: h.y + foot + F.dx * 5 * m, flip: k % 2 === 0, t: 0, life: 1.6 }); }   // ferns come up in his footprints
    if (h.moving) {
      if (h.dirX * F.dx + h.dirY * F.dy < C.look) { if (F.back === 0) s.events.push('fernback'); F.back += dt; }
      else {
        F.back = Math.max(0, F.back - dt);
        const k = Math.min(1, C.ease * dt), x = F.dx + (h.dirX - F.dx) * k, y = F.dy + (h.dirY - F.dy) * k, l = Math.hypot(x, y) || 1;
        F.dx = x / l; F.dy = y / l;
      }
    } else F.back = Math.max(0, F.back - dt);
    if (F.back > C.grace) fernOut(s);
    else {
      forEnemiesNear(s, h.x, h.y, C.ahead, e => {
        if (e.prop || e.boss || e.fernN === F.id || !fernFit(e)) return;
        const x = e.x - h.x, y = e.y - h.y, a = x * F.dx + y * F.dy, b = y * F.dx - x * F.dy;
        if (a > 5) {
          e.fernA = F.id;
          if (a < C.part[0] && Math.abs(b) < C.part[1]) {   // the crowd gives way before the flower
            const m = C.part[2] * (1 - Math.abs(b) / C.part[1] * 0.5) * (e.elite ? 0.5 : 1) * dt * (b < 0 ? -1 : 1);
            e.x -= F.dy * m; e.y += F.dx * m;
          }
        } else if (a < -2 && e.fernA === F.id && h.moving && x * x + y * y < C.wide * C.wide) fernTwine(s, e);
      });
      if (F.t >= C.t) fernEnd(s);
    }
  }
  if (s.fernPots.length) {
    for (const p of s.fernPots) {
      p.t += dt;
      if (p.done || p.t < C.dig) continue;
      p.done = true;
      let g = 0;
      for (let i = 0; i < p.n; i++) {
        const a = i / p.n * Math.PI * 2 + 0.4, v = C.gold[0] + Math.floor(s.rng() * (C.gold[1] - C.gold[0] + 1));
        s.pickups.push({ kind: 'coin', x: p.x + Math.cos(a) * 15, y: p.y - foot + Math.sin(a) * 9, v }); g += v;
      }
      if (p.big) { s.pickups.push({ kind: 'chest', x: p.x, y: p.y - foot }); s.fernChests++; }
      s.fernGold += g; s.events.push('ferngold');
    }
    if (s.fernPots.some(p => p.t > C.dig + 1.2)) s.fernPots = s.fernPots.filter(p => p.t <= C.dig + 1.2);
  }
}

// ---------- Потешные огни: rockets set in a row as he walks, a fuse, and a crowd that stares ----------
// `s.salute`: what he still holds: left (rockets), t how long, way (walked since the last was set), x, y where he was a step ago.
// `s.salRows`: the rows, each {id, pts, lit, at, seen, bird}: pts the rockets {x, y, d how far along the cord, k its number, t since
// it went up (−1: it stands), bx, by the spot it bursts over, at when it was set}, at how far the fire has run, seen how many foes have stared at it (each once: `e.gazeN`), bird the
// Firebird {t, i the burst she flies to next, x, y, dx, dy, flip, end}
const saluteAway = s => !!s.hero.fly || !!(s.shaft && s.shaft.ride);   // in the air or down the shaft: nowhere to set one
function saluteTake(s) {
  const h = s.hero, C = CONFIG.props.salute, S = s.salute;
  s.salN++;
  if (S) { S.left += C.n; S.t = 0; s.events.push('salmore'); return; }
  s.salute = { left: C.n, t: 0, way: C.gap, x: h.x, y: h.y };
  s.events.push('salute');
}
function saluteSet(s) {   // one more in the ground, tied to the last
  const h = s.hero, C = CONFIG.props.salute, S = s.salute;
  let row = s.salRows.find(r => !r.lit);
  if (!row) s.salRows.push(row = { id: ++s.salSeq, pts: [], lit: false, at: 0, seen: 0, bird: null });
  const x = h.x, y = h.y + CONFIG.bog.foot, last = row.pts[row.pts.length - 1];
  row.pts.push({ x, y, d: last ? last.d + Math.hypot(x - last.x, y - last.y) : 0, k: row.pts.length, t: -1, bx: x, by: y, at: s.t });
  S.way = 0; S.left--; s.salSet++;
  s.events.push('salset');
  if (row.pts.length >= C.n) saluteLight(s, row);
  if (S.left <= 0) s.salute = null;
}
function saluteLight(s, row) { row.lit = true; s.events.push('salfuse'); }
const gazeFit = o => quiltFit(o) && !ENEMIES[o.type].egg && !(o.toySt === 'spin') && !(o.swapT > 0);   // who can stop and stare
// everyone within R looks up for `t` s and runs to see it burst at gx, gy (sparks come down there in `till` s; until then no other rocket calls it away)
function saluteGaze(s, row, x, y, R, t, gx, gy, till) {
  const C = CONFIG.props.salute;
  let n = 0;
  forEnemiesNear(s, x, y, R, e => {
    if (!gazeFit(e)) return;
    if (e.gazeN !== row.id) { e.gazeN = row.id; row.seen++; s.salSeen++; }
    if (till && !(s.t < e.gazeE)) { e.gazeX = gx; e.gazeY = gy; e.gazeE = s.t + till; }
    e.gazeT = Math.max(e.gazeT || 0, t * (e.elite ? C.elite : 1)); e.state = null; n++;
  });
  s.salBest = Math.max(s.salBest, row.seen);
  if (n >= 4 && s.t - s.salOoh > 1.1) { s.salOoh = s.t; s.events.push('salgasp'); }
}
// a rocket leans over to where its sparks will meet the most foes, no further than `lean`
function saluteAim(s, p) {
  const C = CONFIG.props.salute;
  let top = 0;
  const count = (x, y) => { let n = 0, sx = 0, sy = 0; forEnemiesNear(s, x, y, C.r, o => { if (o.prop || !swordFair(o) || Math.hypot(o.x - x, (o.y + o.r * 0.5 - y) / C.squash) >= C.r) return; n++; sx += o.x; sy += o.y + o.r * 0.5; }); return { n, x: sx, y: sy }; };
  forEnemiesNear(s, p.x, p.y, C.lean, e => {
    if (e.prop || !swordFair(e)) return;
    const c = count(e.x, e.y + e.r * 0.5);
    if (c.n > top) { top = c.n; p.bx = c.x / c.n; p.by = c.y / c.n; }
  });
}
function gazeHold(e, dt) {   // it runs up to stand under the burst: no bites, no spells, though a blow still shoves it
  const C = CONFIG.props.salute, dx = e.gazeX - e.x, dy = e.gazeY - e.y - e.r * 0.5;
  e.gazeT -= dt;
  if (Math.hypot(dx, dy / C.squash) > 5 + (e.phase * 7 % 1) * 15) { const l = Math.hypot(dx, dy), m = C.run * dt; e.x += dx / l * m; e.y += dy / l * m; }   // (each stops at its own place in the crowd)
  e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
}
// sparks on a foe: a blow, and it is alight. True if it was struck
function saluteSear(s, e, dmg, nx, ny) {
  const C = CONFIG.props.salute, src = s.dmgSrc, d = dmg * enemyHpMul(s);
  s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
  damageEnemy(s, e, d, nx, ny, e.boss || e.prop ? 0 : C.kb);
  s.dmgSrc = src;
  if (e.prop) return false;
  if (e.dead) s.salKills++;
  else if (!(e.burnT > 0)) { e.burnT = C.burn; e.burnDmg = d * 0.2; e.burnSrc = null; e.burnAcc = 0; }
  return true;
}
function saluteRain(s, p) {   // its sparks are down
  const C = CONFIG.props.salute;
  let n = 0;
  forEnemiesNear(s, p.bx, p.by, C.r + 12, e => {
    if (!swordFair(e)) return;
    const ex = e.x - p.bx, ey = e.y + e.r * 0.5 - p.by;
    if (Math.hypot(ex, ey / C.squash) >= C.r + e.r * 0.5) return;
    const l = Math.hypot(ex, ey);
    if (saluteSear(s, e, C.dmg, l > 0.5 ? ex / l : 1, l > 0.5 ? ey / l : 0)) n++;
  });
  s.salHits += n;
  if (n) s.events.push('salhit');
}
function saluteBird(s, row, dt) {   // the Firebird flies back the way the row went, from the last burst to the first, and away
  const C = CONFIG.props.salute, F = C.bird, B = row.bird, P = row.pts;
  B.t += dt;
  if (B.end > 0) { B.end -= dt; B.x += B.dx * F.speed * dt; B.y += B.dy * F.speed * dt; return; }
  let go = F.speed * dt;
  while (go > 0 && B.i >= 0) {
    const p = P[B.i], dx = p.bx - B.x, dy = p.by - B.y, d = Math.hypot(dx, dy);
    if (d > 0.001) { B.dx = dx / d; B.dy = dy / d; }
    const m = Math.min(go, d);
    B.x += B.dx * m; B.y += B.dy * m; go -= m;
    if (Math.abs(B.dx) > 0.25) B.flip = B.dx < 0;
    if (m >= d) B.i--;
  }
  saluteGaze(s, row, B.x, B.y, F.gaze, 0.6);
  forEnemiesNear(s, B.x, B.y, F.r + 12, e => {
    if (e.birdN === row.id || !swordFair(e) || Math.hypot(e.x - B.x, (e.y + e.r * 0.5 - B.y) / C.squash) >= F.r + e.r * 0.5) return;
    e.birdN = row.id;
    if (saluteSear(s, e, F.dmg, B.dx, B.dy)) s.salBirdHits++;
  });
  if (B.i < 0) { B.end = F.away; s.events.push('salaway'); }
}
function saluteSystem(s, dt) {
  const C = CONFIG.props.salute, S = s.salute, h = s.hero;
  if (S) {
    if (!saluteAway(s)) {
      S.t += dt; S.way += Math.min(12, Math.hypot(h.x - S.x, h.y - S.y));   // (a leap across the field counts as a step)
      if (S.way >= C.gap) saluteSet(s);
      else if (S.t >= C.t) {   // his time is out: what stands goes up, the rest was damp
        const row = s.salRows.find(r => !r.lit);
        if (row) saluteLight(s, row);
        s.salute = null;
      }
    }
    S.x = h.x; S.y = h.y;
  }
  for (const row of s.salRows) {
    if (!row.lit) continue;
    row.at += C.cord * dt;
    for (const p of row.pts) {
      if (p.t < 0) {
        if (row.at < p.d) break;
        p.t = 0; s.events.push('salup');
        saluteAim(s, p);
        saluteGaze(s, row, p.x, p.y, C.gaze, C.rise + C.awe, p.bx, p.by, C.rise + C.fall);
        continue;
      }
      const t0 = p.t; p.t += dt;
      if (t0 < C.rise && p.t >= C.rise) {
        s.events.push(p.k % 3 === 1 ? 'salburst1' : p.k % 3 === 2 ? 'salburst2' : 'salburst0');
        saluteGaze(s, row, p.bx, p.by, C.gaze, C.awe, p.bx, p.by, C.fall);
        if (p.k === C.n - 1 && row.seen >= C.need) {
          row.bird = { t: 0, i: p.k - 1, x: p.bx, y: p.by, dx: h.facing < 0 ? -1 : 1, dy: 0, flip: h.facing < 0, end: 0 };
          s.salBirds++; s.events.push('salbird');
        }
      }
      if (t0 < C.rise + C.fall && p.t >= C.rise + C.fall) saluteRain(s, p);
    }
    if (row.bird) saluteBird(s, row, dt);
  }
  if (s.salRows.some(r => saluteOver(r))) s.salRows = s.salRows.filter(r => !saluteOver(r));
}
const saluteOver = r => { const C = CONFIG.props.salute; return r.lit && r.pts[r.pts.length - 1].t > C.rise + C.fall + 0.9 && (!r.bird || (r.bird.i < 0 && r.bird.end <= 0)); };

// ---------- Меч-кладенец: a sword that hews by itself, longer with each foe it fells ----------
// `s.sword`: st up → hold → fly → stuck and t how long in it; a the blade's angle, side the side it rests on (−1, 1), w how long
// the sweep in hand has run (−1: none), a0 → a0 + da the sweep, dur, n its number (each foe is struck once a sweep: `e.swordN`),
// next when the next starts, len the blade, want what it grows to, kills by this one, last when the last sweep ended (for the
// trail); x, y, dx, dy where it flies
function swordDraw(s) {
  const h = s.hero, C = CONFIG.props.sword, W = s.sword;
  s.swordN++;
  if (W && (W.st === 'up' || W.st === 'hold')) { W.st = 'hold'; W.t = 0; W.told = false; s.events.push('swordmore'); return; }   // one is in his hands: its time winds back
  const side = h.facing < 0 ? 1 : -1;
  s.sword = { st: 'up', t: 0, a: -Math.PI / 2, side, w: -1, a0: 0, da: 0, dur: 1, n: ++s.swordSeq, k: 0, next: 0.05, len: C.len, want: C.len, kills: 0, last: -9, rune: 0, x: h.x, y: h.y, dx: h.dirX, dy: h.dirY, told: false, snd: -9 };
  s.events.push('sword');
}
const swordAway = s => !!s.hero.fly || !!(s.shaft && s.shaft.ride);   // on a mortar, thrown by a geyser, down the shaft: the sword waits
const swordRune = W => Math.floor((W.want - CONFIG.props.sword.len) / (CONFIG.props.sword.most - CONFIG.props.sword.len) * 8 + 1e-6);   // how many of its eight runes are lit
function swordHit(s, W, e, dmg, nx, ny) {
  const C = CONFIG.props.sword, src = s.dmgSrc;
  e.swordN = W.n;
  s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
  damageEnemy(s, e, dmg * enemyHpMul(s), nx, ny, e.boss || e.prop ? 0 : C.kb);
  s.dmgSrc = src;
  if (e.prop) return;
  s.swordHits++; if (W.st === 'fly') s.swordThrown++;
  if (s.t - W.snd >= 0.05) { W.snd = s.t; s.events.push('swordhit'); }
  if (!e.dead) return;
  W.kills++; s.swordFelled++; s.swordBest = Math.max(s.swordBest, W.kills);
  if (W.st === 'fly') return;
  W.want = Math.min(C.most, W.want + C.grow); s.swordLong = Math.max(s.swordLong, W.want);
  const r = swordRune(W);
  if (r > W.rune) { W.rune = r; s.events.push(r >= 8 ? 'swordfull' : 'swordgrow'); }
}
const swordFair = e => !(e.dead || e.under || e.blink || e.thrall || e.calm || e.sleep || e.riseT > 0);   // whom it hews: no ally, none asleep, none passing by
// the blade went from angle `a` by `da`: whom and what it met
function swordSweep(s, W, a, da) {
  const h = s.hero, C = CONFIG.props.sword, dir = da < 0 ? -1 : 1, T = Math.PI * 2, R = W.len;
  const met = (x, y, r) => {   // did the blade pass over a thing `r` big there?
    const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
    if (d > R + r) return false;
    if (d < r + 4) return true;
    const half = Math.asin(Math.min(1, (r + 1.5) / d)), q = (((Math.atan2(dy, dx) - a) * dir) % T + T) % T;
    return q <= Math.abs(da) + half || q >= T - half;
  };
  forEnemiesNear(s, h.x, h.y, R, e => {
    if (e.swordN === W.n || !swordFair(e) || !met(e.x, e.y, e.r * 0.7)) return;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1, nx = dx / d - dy / d * dir * 0.5, ny = dy / d + dx / d * dir * 0.5, l = Math.hypot(nx, ny);   // out and along with the blade
    swordHit(s, W, e, C.dmg, nx / l, ny / l);
  });
  for (const z of s.hazards) if (!z.dead && !z.kind && (z.vx || z.vy) && met(z.x, z.y, z.r)) {   // a shot is cut in two
    z.dead = true; s.swordShots++;
    addFx(s, { type: 'swordcut', x: z.x, y: z.y, a: Math.atan2(z.vy, z.vx), t: 0, life: 0.35 });
    s.events.push('swordclang');
  }
}
function swordSystem(s, dt) {
  const W = s.sword, C = CONFIG.props.sword, h = s.hero;
  if (W.st === 'fly') {
    W.t += dt; W.a += dt * 17 * W.side;
    W.x += W.dx * C.fly * dt; W.y += W.dy * C.fly * dt;
    forEnemiesNear(s, W.x, W.y, W.len * C.wide, e => { if (e.swordN !== W.n && swordFair(e)) swordHit(s, W, e, C.dmg * C.thrown, W.dx, W.dy); });
    if (W.t >= C.far / C.fly) { W.st = 'stuck'; W.t = 0; addFx(s, { type: 'swordstick', x: W.x, y: W.y, t: 0, life: 0.5 }); s.events.push('swordstick'); }
    return;
  }
  if (W.st === 'stuck') { if ((W.t += dt) >= C.stuck) { s.sword = null; addFx(s, { type: 'swordgone', x: W.x, y: W.y, v: W.len, t: 0, life: 0.6 }); } return; }
  if (swordAway(s)) { W.w = -1; return; }
  W.t += dt; W.x = h.x; W.y = h.y;
  if (W.st === 'up') { if (W.t >= C.up) { W.st = 'hold'; W.t = 0; } return; }
  W.len = Math.min(W.want, W.len + dt * 14);
  const way = Math.atan2(h.dirY, h.dirX);
  if (W.w >= 0) {   // a sweep in hand: slow at first, then it flies
    const q0 = Math.min(1, W.w / W.dur); W.w += dt; const q1 = Math.min(1, W.w / W.dur), f = q => q * q * (3 - 2 * q), a = W.a0 + W.da * f(q0), da = W.da * (f(q1) - f(q0));
    W.a = a + da; swordSweep(s, W, a, da);
    if (q1 >= 1) { W.w = -1; W.last = s.t; W.next = W.t + C.rest; }
  } else {
    W.a += angDiff(way + W.side * C.arc, W.a) * Math.min(1, dt * 14);   // it rests on his shoulder and turns with him
    if (W.t >= C.t) {   // it leaves his hands
      const l = Math.hypot(h.dirX, h.dirY) || 1;
      W.st = 'fly'; W.t = 0; W.n = ++s.swordSeq; W.dx = h.dirX / l; W.dy = h.dirY / l; W.side = h.facing < 0 ? -1 : 1; s.events.push('swordfly'); return;
    }
    if (W.t >= W.next) {
      const round = ++W.k % C.round === 0, dir = -W.side;
      W.n = ++s.swordSeq; s.swordSwings++;
      W.a0 = W.a; W.da = angDiff(way + dir * C.arc, W.a);
      if (W.da * dir < C.arc) W.da += dir * Math.PI * 2;   // always across the front
      if (round) W.da += dir * Math.PI * 2;
      W.dur = round ? C.spin : C.swing; W.w = 0; W.side = dir;
      s.events.push(round ? 'swordspin' : 'swordswing');
    }
  }
  if (!W.told && C.t - W.t <= C.warn) { W.told = true; s.events.push('swordwarn'); }
}

// ---------- Невод: a fishing net dragged behind the hero ----------
// `s.seine`: x, y, r the bag (flattened by `squash`), vx, vy how it slides, st cast → drag → haul and t how long in it, n how
// many it holds, pool the damage its strands have stored, hum when they last took a blow
const seinable = o => lassoable(o, CONFIG.props.seine.big) && !o.thrall && !o.calm;
function seineCast(s) {
  const h = s.hero, N = CONFIG.props.seine;
  s.seineN++;
  if (s.seine) {   // one is out already: its time winds back
    if (s.seine.st !== 'cast') { s.seine.st = 'drag'; s.seine.t = 0; }
    s.seine.told = false; s.events.push('seinemore'); return;
  }
  const near = [];
  let bx = h.x + (h.facing < 0 ? -1 : 1) * (N.rope + N.open), by = h.y, best = 0;
  forEnemiesNear(s, h.x, h.y, N.cast, e => { if (seinable(e) && Math.hypot(e.x - h.x, e.y - h.y) < N.cast) near.push(e); });
  for (const e of near) {   // round the foe with the most others about it
    let n = 0;
    for (const o of near) if (Math.hypot(o.x - e.x, (o.y - e.y) / N.squash) < N.open) n++;
    if (n > best) { best = n; bx = e.x; by = e.y; }
  }
  s.seine = { st: 'cast', t: 0, x: h.x, y: h.y, x0: h.x, y0: h.y, x1: bx, y1: by, vx: 0, vy: 0, r: 5, n: 0, most: 0, got: 0, pool: 0, hum: -9, snd: -9, grab: -9, taut: false, r1: 0, len: 0, told: false };
  s.events.push('seinecast');
}
// in the net it can do nothing: the bag moves it (seineSystem, right after the foes' steps)
function seineHold(s, e, dt) {
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  e.kbx = e.kby = 0;
  if (!s.seine) e.net = false;
}
const inSeine = (S, o, pad) => Math.hypot(o.x - S.x, (o.y - S.y) / CONFIG.props.seine.squash) < S.r + pad;
// whoever touches it is tangled; crystals and coins are swept up and fly to him
function seineSweep(s, S) {
  const N = CONFIG.props.seine;
  let got = 0;
  if (S.n < N.max) forEnemiesNear(s, S.x, S.y, S.r + 14, e => {
    if (S.n >= N.max || !seinable(e) || !inSeine(S, e, e.r * 0.5)) return;
    e.net = true; e.kbx = e.kby = 0; S.n++; got++;
  });
  if (got) {
    S.got += got; s.seineCaught += got; S.grab = s.t;
    if (s.t - S.snd >= 0.18) { S.snd = s.t; s.events.push('seinegrab'); }
  }
  for (const g of s.gems) if (!g.mag && inSeine(S, g, 4)) { g.mag = true; g.age = 0; s.seineGems++; }
  for (const c of s.pickups) if (c.kind === 'coin' && !c.mag && inSeine(S, c, 4)) { c.mag = true; c.age = 0; }
}
function seineSystem(s, dt) {
  const S = s.seine, N = CONFIG.props.seine, h = s.hero;
  S.t += dt;
  if (S.st === 'cast') {   // it flies out, opening as it goes
    const k = Math.min(1, S.t / N.fly);
    S.x = S.x0 + (S.x1 - S.x0) * k; S.y = S.y0 + (S.y1 - S.y0) * k; S.r = 5 + (N.open - 5) * k;
    if (k < 1) return;
    S.st = 'drag'; S.t = 0; S.r = N.open; S.len = Math.hypot(h.x - S.x, h.y - S.y);
    addFx(s, { type: 'seineland', x: S.x, y: S.y, r: N.open, t: 0, life: 0.5 });
    s.events.push('seineland');
  }
  const own = [];
  for (const e of s.enemies) if (e.net && !e.dead) own.push(e);
  S.n = own.length;
  const x0 = S.x, y0 = S.y;
  if (S.st === 'drag') {
    S.x += S.vx * dt; S.y += S.vy * dt;
    const dx = h.x - S.x, dy = h.y - S.y, d = Math.hypot(dx, dy) || 1, L = S.len = Math.max(N.rope + S.r, S.len - N.reel * dt);
    if (d > L) { S.x += dx / d * (d - L); S.y += dy / d * (d - L); }   // the rope is taut
    const f = Math.max(0, 1 - N.drag * dt) / Math.max(dt, 1e-6);
    S.vx = (S.x - x0) * f; S.vy = (S.y - y0) * f;
    const v = Math.hypot(S.vx, S.vy);
    if (v > 260) { S.vx *= 260 / v; S.vy *= 260 / v; }
    S.taut = d > L;
    S.r += (N.r0 + N.grow * Math.sqrt(S.n) - S.r) * Math.min(1, dt * 5);
    seineSweep(s, S);
    if (!S.told && N.t - S.t <= N.warn) { S.told = true; s.events.push('seinewarn'); }
    if (S.t >= N.t) { S.st = 'haul'; S.t = 0; S.vx = S.vy = 0; S.r1 = S.r; s.events.push('seinehaul'); }
  } else S.r = S.r1 * (1 - 0.45 * Math.min(1, S.t / N.haul));   // pulled tight
  S.most = Math.max(S.most, S.n); s.seineBest = Math.max(s.seineBest, S.n);
  const mx = S.x - x0, my = S.y - y0, k = Math.min(1, dt * 9), n = own.length;
  for (let i = 0; i < n; i++) {   // packed like seeds in a sunflower
    const e = own[i], q = Math.sqrt((i + 0.5) / n) * 0.8 * S.r, a = i * 2.39996;
    e.x += mx; e.y += my;
    e.x += (S.x + Math.cos(a) * q - e.x) * k; e.y += (S.y + Math.sin(a) * q * N.squash - e.y) * k;
  }
  if (S.st === 'haul' && S.t >= N.haul) seineBurst(s, S);
}
// a blow on one of them goes into the strands (all of it from the only one, half from two)
function seineStore(s, e, dmg) {
  const S = s.seine, v = dmg * Math.max(CONFIG.props.seine.share, 1 / Math.max(1, S.n));
  S.pool += v; s.seineStored += v;
  if (!(e.flash > 0)) { e.flash = 0.1; e.soft = true; }
  if (s.t - S.hum >= 0.09) { S.hum = s.t; s.events.push('seinehum'); }
}
// pulled tight, it bursts: the catch is struck, thrown out and dazed, and those about it too, a guardian among them
function seineBurst(s, S) {
  const N = CONFIG.props.seine, src = s.dmgSrc, own = [], by = [], R = S.r1 + N.wide;
  for (const e of s.enemies) if (e.net && !e.dead) own.push(e);
  const n = own.length, base = (N.dmg + N.each * n) * enemyHpMul(s);
  forEnemiesNear(s, S.x, S.y, R + 14, e => { if (!e.dead && !e.net && !e.under && !e.blink && !e.prop && !(e.riseT > 0) && Math.hypot(e.x - S.x, (e.y - S.y) / N.squash) < R + e.r * 0.5) by.push(e); });
  s.seine = null; s.dmgSrc = null; s.seineHauls++;   // not a weapon: stays out of the damage report
  const blow = (e, dmg) => {
    const dx = e.x - S.x, dy = e.y - S.y, l = Math.hypot(dx, dy) || 1;
    damageEnemy(s, e, dmg, dx / l, dy / l, e.boss ? 0 : N.kb);
    if (!e.dead && !e.boss) e.dazeT = Math.max(e.dazeT || 0, N.daze);
  };
  const m = s.fx.length, every = Math.ceil(n / 6);
  let nums = 0;
  for (const e of own) { blow(e, base + S.pool); e.net = false; }
  if (every > 1) s.fx = s.fx.filter((f, i) => i < m || f.type !== 'num' || nums++ % every === 0);   // half a dozen numbers are enough to read
  for (const e of by) if (!e.dead) blow(e, base + S.pool);
  s.dmgSrc = src;
  for (const g of s.gems) if (!g.mag && inSeine(S, g, S.r1 - S.r + 14)) { g.mag = true; g.age = 0; s.seineGems++; }
  addFx(s, { type: 'seineburst', x: S.x, y: S.y, r: S.r1, n, v: Math.round(S.pool), t: 0, life: 0.8 });
  s.events.push(n >= 8 ? 'seineburstbig' : 'seineburst');
}

// Рябиновый оберег: where berry `i` is now, circling the hero's waist (a flattened ring), evenly spaced
function wardPos(s, i) {
  const W = CONFIG.props.ward, h = s.hero, a = s.t * W.spin + i / W.n * Math.PI * 2;
  return [h.x + Math.cos(a) * W.r, h.y - 2 + Math.sin(a) * W.r * 0.55, Math.sin(a)];
}
// Банка светлячков: where firefly `i` is now. They circle the hero, odd and even ones at different speeds so the swarm
// crosses itself, each swinging in and out between the two radii (the ring flattened like the ground)
function flyPos(s, i) {
  const F = CONFIG.props.flies, h = s.hero, a = s.fliesA * (i % 2 ? 1 : 1.3) + i / F.n * Math.PI * 2;
  const rr = F.r[0] + (F.r[1] - F.r[0]) * (0.5 + 0.5 * Math.sin(s.fliesA * 1.7 + i * 1.3));
  return [h.x + Math.cos(a) * rr, h.y - 4 + Math.sin(a) * rr * 0.8];
}
// each rested firefly stings the first foe within its reach (not a lantern, not a sleeping Фонарь-обманка); out of the
// weapons' damage report, like the omens
function fliesSystem(s, dt) {
  const F = CONFIG.props.flies, src = s.dmgSrc;
  s.fliesA += dt * F.spin;
  s.dmgSrc = null;
  for (let i = 0; i < F.n; i++) {
    if ((s.fliesCd[i] = (s.fliesCd[i] || 0) - dt) > 0) continue;
    const [x, y] = flyPos(s, i);
    let hit = null;
    forEnemiesNear(s, x, y, F.reach, e => { if (!hit && !e.prop && !e.sleep) hit = e; });
    if (!hit) continue;
    s.fliesCd[i] = F.hit; s.flyStings++;
    const d = Math.hypot(hit.x - x, hit.y - y) || 1;
    damageEnemy(s, hit, F.dmg, (hit.x - x) / d, (hit.y - y) / d, 0);
    addFx(s, { type: 'spark', x, y, vx: (hit.x - x) / d * 40, vy: (hit.y - y) / d * 40 - 10, c: '#f2ffb0', t: 0, life: 0.25 });
  }
  s.dmgSrc = src;
  if ((s.fliesT = Math.max(0, s.fliesT - dt)) === 0) s.events.push('fliesend');
}

// Морок: the double counts the most foes it held at once; when its time is out, or the hero is a screen away, it bursts
function mirageSystem(s, dt) {
  const m = s.mirage, h = s.hero;
  m.most = Math.max(m.most, m.lured || 0);
  s.mirageMost = Math.max(s.mirageMost, m.most);
  if (Math.abs(m.x - h.x) > s.view.w || Math.abs(m.y - h.y) > s.view.h) m.t = 0;
  if ((m.t -= dt) <= 0) mirageBurst(s);
}
// the haze tears apart: walkers about it wade, slowed (not the guardians nor the Lord, nor a lantern)
function mirageBurst(s) {
  const m = s.mirage, M = CONFIG.props.mirage;
  s.mirage = null;
  let n = 0;
  forEnemiesNear(s, m.x, m.y, M.burst, e => {
    if (e.boss || e.prop || e.sleep) return;
    e.slowT = Math.max(e.slowT || 0, M.slow); e.slowBy = 'mirage'; n++;
  });
  s.mirageSlowed += n;
  addFx(s, { type: 'mirageburst', x: m.x, y: m.y, flip: m.flip, n, t: 0, life: 0.7 });
  s.events.push('mirageburst');
}

// Громовой свиток: lightning on every non-boss enemy on screen
function thunderScroll(s) {
  const h = s.hero, hw = s.view.w / 2 + 8, hh = s.view.h / 2 + 8, src = s.dmgSrc;
  s.dmgSrc = null;                              // not a weapon: stays out of the damage report
  let zaps = 0;
  for (const e of s.enemies.slice()) {
    if (e.dead || e.boss || e.under || e.sleep || Math.abs(e.x - h.x) > hw || Math.abs(e.y - h.y) > hh) continue;
    if (zaps++ < 24) addFx(s, { type: 'zap', x: e.x, y: e.y, t: 0, life: 0.3, seed: Math.floor(s.rng() * 1e6) });
    const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
    damageEnemy(s, e, e.maxHp * CONFIG.props.scroll + 10, (e.x - h.x) / d, (e.y - h.y) / d, 60);
  }
  s.dmgSrc = src;
  addFx(s, { type: 'flash', c: '235,245,255', t: 0, life: 0.35 });
  s.events.push('scroll');
}

function addGold(s, v) {
  const g = Math.max(1, Math.round(v * s.stats.greed));
  s.gold += g;
  addFx(s, { type: 'num', x: s.hero.x, y: s.hero.y - 14, v: g, gold: true, t: 0, life: 0.7 });
}

function gainXp(s, v) {
  s.xp += v;
  while (s.xp >= s.xpNext) {
    s.xp -= s.xpNext;
    s.level++;
    s.xpNext = CONFIG.xpForLevel(s.level);
    s.pendingLevels++;
    s.events.push('levelup');
    if (s.scar > 0) scarHeal(s);   // «Шрамы»: a new level heals them
    if (pouchOn(s)) { s.pouchDrops++; s.pouchWarned = false; addFx(s, { type: 'pouchlight', x: s.hero.x, y: s.hero.y, flip: s.hero.facing < 0, t: 0, life: 0.6 }); }   // «Тяжёлая сума»: emptied
    levelUpWave(s);
    if (hasOmen(s, 'gleam')) gleam(s);
  }
}

// Зарница: each new level lights the sky round the hero: every foe in reach is struck (the wave has already pushed them;
// they are hit where they stood), bolts run out to the nearest few, and the hero heals a little
function gleam(s) {
  const G = CONFIG.omen.gleam, h = s.hero, r = G.r * s.stats.area, src = s.dmgSrc, hit = [];
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  forEnemiesNear(s, h.x, h.y, r, e => {
    if (e.prop || e.sleep) return;   // lanterns and a sleeping mimic are left to the weapons
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    hit.push([d, e.x, e.y]);
    damageEnemy(s, e, G.dmg, dx / d, dy / d, 0);
  });
  s.dmgSrc = src;
  hit.sort((a, b) => a[0] - b[0]);
  hit.slice(0, G.arcs).forEach(([, x, y], i) => addFx(s, { type: 'zap', x, y, fromX: h.x, fromY: h.y - 6, t: 0, life: 0.32, seed: s.level * 131 + i * 17 }));
  addFx(s, { type: 'ring', x: h.x, y: h.y, r, c: '#bfe4ff', t: 0, life: 0.55 });
  h.hp = Math.min(h.maxHp, h.hp + G.heal);
  s.events.push('gleam');
}

// a burst that shoves nearby enemies away, so a level-up is a breather, not a trap
function levelUpWave(s) {
  const h = s.hero, R = CONFIG.levelUpWave.radius;
  if (s.latchN) shakeTicks(s);   // Лесной клещ: the burst throws them off too
  for (const e of s.enemies) {
    if (e.dead || e.boss || e.sleep) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (d > R) continue;
    const k = CONFIG.levelUpWave.push * (1 - d / R * 0.5);
    e.kbx += dx / d * k; e.kby += dy / d * k;
  }
  addFx(s, { type: 'ring', x: h.x, y: h.y, r: R, c: '#ffd54a', t: 0, life: 0.5 });
  clearHazards(s, h.x, h.y, R);
}

// ---------- effects ----------

function addFx(s, f) {
  if (f.type === 'num' && s.fx.length > 140) return;
  s.fx.push(f);
}

function fxSystem(s, dt) {
  for (const f of s.fx) {
    f.t += dt;
    if (f.type === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 120 * dt; }
    if (f.type === 'num') f.y -= 14 * dt;
  }
  s.fx = s.fx.filter(f => f.t < f.life);
}

// ---------- Знамения: a sign from the sky at 5:00 and 10:00, one omen of three kept to the end of the run ----------
const hasOmen = (s, id) => s.omens.includes(id);
// Иней: frost runs out from the hero's feet; every foe within `r` that walks the ground or flies low is slowed (a guardian
// or the Lord only for a moment); a foe hidden in the grass, a vulture up in the sky and a lantern asleep are let be
// Место силы: now and then a golden circle lights up near the hero (ahead of him while he runs); while his feet are in
// it, and `linger` s after he steps out (s.placeLeft), damage +might (recalcStats). It stands `life` s; the next comes
// `every` s after the last one lit up
function placeStep(s, dt) {
  const P = CONFIG.omen.place, h = s.hero, fy = h.y + CONFIG.bog.foot;
  if (!s.place && s.t >= s.placeAt) {
    s.placeAt = s.t + P.every;
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) + (s.rng() - 0.5) * 2 * P.spread : s.rng() * Math.PI * 2, d = P.dist[0] + s.rng() * (P.dist[1] - P.dist[0]);
    s.place = { x: h.x + Math.cos(a) * d, y: fy + Math.sin(a) * d * P.flat, t: 0, seed: s.rng() };
    s.placeN++; s.events.push('placeup');
  }
  const p = s.place;
  let inside = false;
  if (p) {
    p.t += dt;
    if (p.t >= P.life) s.place = null;
    else { const qx = (h.x - p.x) / P.r, qy = (fy - p.y) / (P.r * P.flat); inside = qx * qx + qy * qy < 1; }
  }
  const was = s.placeLeft > 0;
  if (inside) { s.placeTime += dt; s.placeLeft = P.linger; } else if (s.placeLeft > 0) s.placeLeft = Math.max(0, s.placeLeft - dt);
  if (s.placeLeft > 0) s.placeGold += dt;
  if (inside !== s.placeIn) {
    s.placeIn = inside;
    if (inside) { s.placeEnter++; s.events.push('placein'); addFx(s, { type: 'placein', x: h.x, y: h.y, t: 0, life: 0.5 }); }
  }
  if (was !== s.placeLeft > 0) { recalcStats(s); if (was) s.events.push('placeout'); }   // the gold wears off `linger` s after he steps out
}
// Распутье (CONFIG.omen.fork): a rune stone rises ahead of the hero with three roads running on from it: to the sword, to
// the coins, to the heart, each with its price. s.fork {x, y, a bearing, kinds in order, t, got the road taken or -1, gt
// seconds since}; s.forkMight and s.forkWeak: seconds of the sword's strength and of the heart's weakness left
const FORK_ROADS = ['might', 'gold', 'mend'];
function forkEnd(k, i) {
  const F = CONFIG.omen.fork, a = k.a + (i - 1) * F.fan;
  return [k.x + Math.cos(a) * F.len, k.y + Math.sin(a) * F.len];
}
function forkStep(s, dt) {
  const F = CONFIG.omen.fork, h = s.hero, fy = h.y + CONFIG.bog.foot;
  const hot = s.forkMight > 0, weak = s.forkWeak > 0;
  if (hot) { s.forkMight = Math.max(0, s.forkMight - dt); s.forkHot += dt; }
  if (weak) s.forkWeak = Math.max(0, s.forkWeak - dt);
  if (hot && s.forkMight === 0 || weak && s.forkWeak === 0) { recalcStats(s); s.events.push(hot && s.forkMight === 0 ? 'forkend' : 'forkfree'); }
  if (!s.fork && s.t >= s.forkAt) {
    s.forkAt = s.t + F.every;
    const a = h.moving ? Math.atan2(h.dirY, h.dirX) : s.rng() * Math.PI * 2, kinds = FORK_ROADS.slice();
    for (let i = 2; i > 0; i--) { const j = Math.floor(s.rng() * (i + 1)), q = kinds[i]; kinds[i] = kinds[j]; kinds[j] = q; }
    s.fork = { x: h.x + Math.cos(a) * F.dist, y: fy + Math.sin(a) * F.dist, a, kinds, t: 0, got: -1, gt: 0 };
    s.forkN++; s.events.push('forkup');
  }
  const k = s.fork;
  if (!k) return;
  const was = k.t;
  k.t += dt;
  if (k.got >= 0) { if ((k.gt += dt) >= F.sink) s.fork = null; return; }
  if (k.t >= F.life) { s.fork = null; return; }
  if (k.t >= F.life - F.sink) { if (was < F.life - F.sink) s.events.push('forkgone'); return; }   // nobody came: it sinks
  if (was < F.ripe && k.t >= F.ripe) s.events.push('forkripe');
  if (k.t < F.ripe || h.fly || h.hp <= 0) return;
  for (let i = 0; i < 3; i++) {
    const [x, y] = forkEnd(k, i), qx = (h.x - x) / F.end, qy = (fy - y) / (F.end * F.flat);
    if (qx * qx + qy * qy < 1) { forkTake(s, k, i, x, y); break; }
  }
}
// the road is taken: its gift, and its price
function forkTake(s, k, i, x, y) {
  const F = CONFIG.omen.fork, h = s.hero, kind = k.kinds[i];
  k.got = i; k.gt = 0; s.forkTook++;
  if (kind === 'might') {
    const toll = Math.min(h.hp - 1, h.maxHp * F.might.toll);
    if (toll > 0) { h.hp -= toll; s.forkToll += toll; }
    s.forkMight = F.might.t; s.forkM++;
  } else if (kind === 'mend') {
    const hp0 = h.hp;
    h.hp = Math.min(h.maxHp, h.hp + F.mend.heal); s.forkHeal += h.hp - hp0;
    if (h.hp - hp0 >= 1) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
    s.forkWeak = F.mend.t; s.forkH++;
  } else {
    const G = F.gold;
    for (let n = 0; n < G.n; n++) {
      const a = n / G.n * Math.PI * 2 + 0.5, v = G.coin[0] + Math.floor(s.rng() * (G.coin[1] - G.coin[0] + 1));
      s.pickups.push({ kind: 'coin', x: x + Math.cos(a) * G.r, y: y - CONFIG.bog.foot + Math.sin(a) * G.r * F.flat, v }); s.forkCoins += v;
    }
    for (let n = 0; n < G.foes && s.enemies.length < CONFIG.maxEnemies; n++) spawnEnemy(s, forkFoe(s));
    s.forkG++;
  }
  recalcStats(s);
  addFx(s, { type: 'forktake', x, y, kind, t: 0, life: 0.9 });
  s.events.push('fork' + kind);
}
// the foes the coins' road brings are plain ones of the hour: none of those that come only on their own terms
const forkOdd = d => !!(d.latch || d.dive || d.watch || d.banner || d.lob || d.sap || d.siege || d.rank || d.mime || d.stove || d.lens || d.jet || d.skate || d.prowl || d.howl || d.rides || d.hear || d.gaze || d.jab || d.moth || d.toss || d.plague || d.gaggle || d.elk || d.song || d.chain || d.burrow || d.egg || d.lay || d.pack);
function forkFoe(s) {
  let type = pickEnemyType(s);
  for (let n = 0; n < 12 && forkOdd(ENEMIES[type]); n++) type = pickEnemyType(s);
  return forkOdd(ENEMIES[type]) ? 'skeleton' : type;
}
// Чёрная кошка: every `every` s a black cat runs across the screen between the hero and the nearest foe (CONFIG.omen.cat).
// Her path crosses the line to that foe `gap` from the hero, clipped to the screen round him and `edge` beyond it. A foe
// that steps within `w` of the part she has run, while she runs and `life` s after, stumbles and is jinxed (damageEnemy)
function catStep(s, dt) {
  const K = CONFIG.omen.cat, h = s.hero;
  if (!s.cat && s.t >= s.catAt) {
    const t = nearestEnemies(s, 1)[0];
    if (!t) s.catAt = s.t + 1;   // nobody to cross: look again in a second
    else {
      s.catAt = s.t + K.every;
      const D = Math.hypot(t.x - h.x, t.y - h.y), a = Math.atan2(t.y - h.y, t.x - h.x), g = Math.max(K.near, Math.min(K.gap, D * 0.6));
      const nx = Math.cos(a), ny = Math.sin(a), side = s.rng() < 0.5 ? 1 : -1, ux = -ny * side, uy = nx * side;
      const cx = h.x + nx * g, cy = h.y + ny * g, W = s.view.w / 2 + K.edge, H = s.view.h / 2 + K.edge;
      let t0 = -1e9, t1 = 1e9;
      if (Math.abs(ux) > 1e-9) { const a1 = (h.x - W - cx) / ux, a2 = (h.x + W - cx) / ux; t0 = Math.max(t0, Math.min(a1, a2)); t1 = Math.min(t1, Math.max(a1, a2)); }
      if (Math.abs(uy) > 1e-9) { const a1 = (h.y - H - cy) / uy, a2 = (h.y + H - cy) / uy; t0 = Math.max(t0, Math.min(a1, a2)); t1 = Math.min(t1, Math.max(a1, a2)); }
      s.cat = { x: cx + ux * t0, y: cy + uy * t0, ux, uy, nx, ny, len: t1 - t0, d: 0, t: 0, n: 0, seed: s.rng() };
      s.catRuns++; s.events.push('cat');
    }
  }
  const c = s.cat;
  if (!c) return;
  if (c.d < c.len) c.d = Math.min(c.len, c.d + K.speed * dt);
  else if ((c.t += dt) >= K.life) { s.cat = null; return; }
  for (const e of s.enemies) {
    if (e.dead || e.boss || e.under || e.sleep || e.thrall || e.blink || e.catN === s.catRuns || e.state === 'sky' || e.state === 'hide' || e.state === 'fly') continue;
    const rx = e.x - c.x, ry = e.y - c.y, along = rx * c.ux + ry * c.uy;
    if (along < 0 || along > c.d || Math.abs(rx * c.nx + ry * c.ny) > K.w) continue;
    e.catN = s.catRuns; e.jinxT = K.jinx; e.dazeT = Math.max(e.dazeT || 0, K.trip);
    c.n++; s.catTrips++;
    addFx(s, { type: 'cattrip', x: e.x, y: e.y, t: 0, life: 0.45 });
    if (s.t - s.catSndT >= K.snd) { s.catSndT = s.t; s.events.push('cattrip'); }
  }
}
function rimeBurst(s) {
  const R = CONFIG.omen.rime, h = s.hero;
  s.rimeT = 0; s.rimes++;
  let n = 0;
  forEnemiesNear(s, h.x, h.y, R.r, e => {
    if (e.prop || e.sleep || e.state === 'hide' || e.state === 'sky') return;
    e.slowT = Math.max(e.slowT || 0, e.boss ? R.boss : R.slow); e.slowBy = 'ice'; n++;
  });
  s.rimeSlowed += n;
  addFx(s, { type: 'rime', x: h.x, y: h.y, t: 0, life: 0.9, seed: s.rimes });
  s.events.push('rime');
}
function omenSystem(s, dt) {
  const O = CONFIG.omen;
  const at = O.at.length && s.stats.omenEarly ? [O.early, ...O.at] : O.at;   // Звездочёт reads the first sign at 1:30
  if (!s.omenOffer && s.omenN < at.length && s.t >= at[s.omenN]) {
    s.omenN++;
    const pool = Object.keys(OMENS).filter(id => !s.omens.includes(id));
    if (!s.finale && pool.length) {
      s.omenOffer = [];
      while (s.omenOffer.length < O.offer + s.stats.omenPick && pool.length) s.omenOffer.push(pool.splice(Math.floor(s.rng() * pool.length), 1)[0]);
      s.events.push('omen');
      addFx(s, { type: 'flash', c: '170,130,255', t: 0, life: 0.7 });
    }
  }
  if (hasOmen(s, 'poise') && !s.over) {   // Без царапины: one more step for every `every` s since the last wound
    const P = O.poise, n = Math.min(P.cap, Math.floor((s.poiseT += dt) / P.every));
    if (n > s.poise) {
      s.poise = n; s.poiseBest = Math.max(s.poiseBest, n); recalcStats(s);
      addFx(s, { type: 'poiseup', n, full: n >= P.cap, t: 0, life: n >= P.cap ? 0.8 : 0.45 });
      s.events.push(n >= P.cap ? 'poisefull' : 'poiseup');
    }
  }
  if (hasOmen(s, 'thick') && !s.over) {   // В гуще: every `every` s count the foes within `r` (a foe hidden in the grass,
    const T = O.thick, h = s.hero;     // a vulture up in the sky and a lantern not yet awake don't count); each one is +`step` damage
    s.thickSum += s.thick * dt; s.thickHeld += dt;
    if ((s.thickT -= dt) <= 0) {
      s.thickT = T.every;
      let n = 0;
      forEnemiesNear(s, h.x, h.y, T.r, e => { if (!e.prop && !e.sleep && e.state !== 'hide' && e.state !== 'sky' && ++n >= T.cap) return false; });
      if (n !== s.thick) {
        const was = s.thick;
        s.thick = n; s.thickBest = Math.max(s.thickBest, n); recalcStats(s);
        if (n >= T.cap && was < T.cap && s.t - s.thickFullAt >= T.cue) {   // packed in all round: a roar, at most once in `cue` s
          s.thickFullAt = s.t; s.thickFulls++; s.events.push('thickfull');
          addFx(s, { type: 'thickfull', t: 0, life: 0.6 });
        }
      }
    }
  }
  if (hasOmen(s, 'rime') && !s.over && (s.rimeT += dt) >= (s.rimes ? O.rime.every : O.rime.first)) rimeBurst(s);
  if (hasOmen(s, 'year') && !s.over) yearTurn(s, dt);   // Колесо года
  if (hasOmen(s, 'rush') && !s.over) {   // Разбег: a step for every `every` s run without a stop; a stop past `grace` s loses them all
    const R = O.rush, h = s.hero;
    if (s.stillT > R.grace && !(s.t < (s.rushHoldTo || 0))) { s.rushT = 0; if (s.rush) rushDrop(s); }   // (rushHoldTo: main.js, after a panel)
    else if (s.stillT === 0 && !(h.snareT > 0) && !(h.pullT > 0)) {   // a breath's pause, or held by roots or a hook line: he keeps what he has
      const n = Math.min(R.cap, Math.floor((s.rushT += dt) / R.every));
      if (n > s.rush) {
        s.rush = n; s.rushBest = Math.max(s.rushBest, n); recalcStats(s);
        if (n >= R.cap) { s.rushFulls++; s.events.push('rushfull'); addFx(s, { type: 'rushfull', x: h.x, y: h.y, dx: h.moving ? h.dirX : h.facing, dy: h.moving ? h.dirY : 0, t: 0, life: 0.6 }); }
        else s.events.push('rushup');
      }
    }
    s.rushSum += s.rush * dt; s.rushHeld += dt;
  }
  if (hasOmen(s, 'umbra') && !s.over) umbraStep(s);
  if (hasOmen(s, 'place') && !s.over) placeStep(s, dt);
  if (s.debt && !s.over && s.t - s.debt.t0 >= O.debt.t) debtPay(s, false);   // Отсрочка: the debt falls due
  if (hasOmen(s, 'cat') && !s.over) catStep(s, dt);
  if (s.zodiac && !s.over) zodiacStep(s);   // Созвездие
  if (hasOmen(s, 'fork') && !s.over) forkStep(s, dt);   // Распутье
  if (s.comet && !s.over) cometStep(s, dt);   // Хвостатая звезда
  if (s.iris && !s.over) irisStep(s, dt);   // Радуга
  if (s.salt && !s.over) saltStep(s, dt);   // Просыпанная соль
  if (hasOmen(s, 'storm') && (s.stormT -= dt) <= 0) {   // Гроза: the toughest foe on the screen, a boss above all
    const h = s.hero;
    let best = null;
    for (const e of s.enemies) if (!e.dead && !e.under && !e.sleep && !e.prop && Math.abs(e.x - h.x) < s.view.w / 2 && Math.abs(e.y - h.y) < s.view.h / 2 && (!best || e.hp > best.hp)) best = e;
    if (!best) { s.stormT = 0.5; return; }
    s.stormT = O.storm.every;
    const src = s.dmgSrc, x = best.x, y = best.y;
    s.dmgSrc = null;   // not a weapon: stays out of the damage report
    addFx(s, { type: 'zap', x, y, t: 0, life: 0.3, seed: Math.floor(s.rng() * 1e6), omen: true });
    forEnemiesNear(s, x, y, O.storm.r, e => damageEnemy(s, e, O.storm.dmg, 0, 0, 0));
    s.dmgSrc = src;
    s.events.push('zap');
  }
}
// Тень-спутница: where the hero was `lag` s ago (his way kept as [t, x, y, facing left, moving] since the omen came),
// between the two marks around that moment; at first, before he has been anywhere that long, where the way begins
function umbraAt(s) {
  const P = s.umbraPath, t = s.t - CONFIG.omen.umbra.lag;
  if (!P.length) return null;
  let i = 0;
  while (i < P.length - 1 && P[i + 1][0] <= t) i++;
  const a = P[i], b = P[i + 1] || a, k = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0;
  return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, flip: a[3], moving: a[4] };
}
// the shadow walks on: a foe it touches is struck (not a weapon's blow: it stays out of the damage report)
function umbraStep(s) {
  const U = CONFIG.omen.umbra, h = s.hero, P = s.umbraPath;
  P.push([s.t, h.x, h.y, h.facing < 0, !!h.moving]);
  while (P.length > 2 && P[1][0] <= s.t - U.lag) P.shift();
  const sh = umbraAt(s), src = s.dmgSrc;
  s.dmgSrc = null;
  forEnemiesNear(s, sh.x, sh.y, U.r + 12, e => {
    if (e.dead || e.prop || e.sleep || e.under || (e.umbraAt || 0) > s.t || Math.hypot(e.x - sh.x, e.y - sh.y) >= U.r + e.r) return;
    e.umbraAt = s.t + U.every;
    const hp0 = e.hp;
    damageEnemy(s, e, U.dmg * enemyHpMul(s) * (e.boss ? U.boss : 1), 0, 0, 0);   // (damageEnemy adds the might)
    s.umbraHits++; s.umbraDmg += Math.max(0, hp0 - Math.max(0, e.hp)); if (e.dead) s.umbraKills++;
    addFx(s, { type: 'umbrahit', x: e.x, y: e.y, flip: e.x < sh.x, t: 0, life: 0.3 });
    if (s.t - s.umbraCue >= 0.15) { s.umbraCue = s.t; s.events.push('umbrahit'); }
  });
  s.dmgSrc = src;
}
// a wound: the steps fall away (they scatter off the ring at his feet) and the count starts again from nothing
// Разбег: the hero stood still too long: the steps are gone (a gust of dust at his feet when it was worth noticing)
function rushDrop(s) {
  const h = s.hero, n = s.rush;
  s.rush = 0; s.rushDrops++; recalcStats(s);
  if (n >= CONFIG.omen.rush.cue) { addFx(s, { type: 'rushdrop', x: h.x, y: h.y, n, t: 0, life: 0.5 }); s.events.push('rushdrop'); }
}
function poiseBreak(s) {
  const n = s.poise, h = s.hero;
  s.poiseT = 0;
  if (!n) return;
  s.poise = 0; s.poiseBreaks++; recalcStats(s);
  addFx(s, { type: 'poisebreak', x: h.x, y: h.y, n, t: 0, life: 0.55, seed: Math.floor(s.t * 977) % 1000 });
  s.events.push('poisebreak');
}
function omenKill(s, e) {
  const O = CONFIG.omen;
  if (s.debt) debtKill(s);   // Отсрочка
  if (s.zodiac && !e.prop) zodiacStar(s, e);   // Созвездие
  if (s.comet && !e.prop) cometKill(s, e);   // Хвостатая звезда
  if (hasOmen(s, 'wrath') && s.kills % O.wrath.per === 0 && s.kills / O.wrath.per * O.wrath.step <= O.wrath.cap + 1e-9) recalcStats(s);
  if (hasOmen(s, 'reap') && ++s.omenKills % O.reap.every === 0) {   // Жатва: this one bursts
    const src = s.dmgSrc;
    s.dmgSrc = null;
    forEnemiesNear(s, e.x, e.y, O.reap.r * s.stats.area, o => {
      if (o === e) return;
      const d = Math.hypot(o.x - e.x, o.y - e.y) || 1;
      damageEnemy(s, o, O.reap.dmg, (o.x - e.x) / d, (o.y - e.y) / d, 60);
    });
    s.dmgSrc = src;
    addFx(s, { type: 'ring', x: e.x, y: e.y, r: O.reap.r * s.stats.area, c: '#c99cff', t: 0, life: 0.45 });
    s.events.push('reap');
  }
}
// Хвостатая звезда (CONFIG.omen.comet): s.comet {a the way her tail lies and ux, uy the same as a vector, dir which way she turns,
// n foes felled in the light, full s till the lash, whip s into it (−1: none), a0 where it began, id its number (each foe is
// struck once a lash: `e.cometN`), kills by it, at when she rose, rest till when no foe counts}
function cometLit(s, x, y) {
  const C = CONFIG.omen.comet, k = s.comet, dx = x - s.hero.x, dy = y - s.hero.y, d = Math.hypot(dx, dy);
  return d < C.reach && dx * k.ux + dy * k.uy >= d * Math.cos(C.half);
}
function cometMight(s, e) {
  const C = CONFIG.omen.comet;
  s.cometBlows++;
  if (!cometLit(s, e.x, e.y)) return 1;
  s.cometLit++;
  return 1 + C.might * (e.boss ? C.boss : 1);
}
function cometKill(s, e) {
  const C = CONFIG.omen.comet, k = s.comet;
  if (k.whip >= 0 || k.full > 0 || s.t < k.rest || !cometLit(s, e.x, e.y)) return;
  k.n++; s.cometFelled++;
  addFx(s, { type: 'cometmote', x: e.x, y: e.y, n: k.n, t: 0, life: 0.55 });
  s.events.push('cometmote');
  if (k.n >= C.need) { k.full = C.flare; s.events.push('cometfull'); }
}
function cometStep(s, dt) {
  const C = CONFIG.omen.comet, k = s.comet, T = Math.PI * 2;
  if (k.whip >= 0) {
    k.whip += dt;
    const q = Math.min(1, k.whip / C.whip);
    k.a = k.a0 + k.dir * T * q * q * (3 - 2 * q);
    k.ux = Math.cos(k.a); k.uy = Math.sin(k.a);
    cometLash(s, k);
    if (q >= 1) { k.a = k.a0; k.whip = -1; k.dir = -k.dir; k.n = 0; k.rest = s.t + C.rest; s.cometBest = Math.max(s.cometBest, k.kills); }
    return;
  }
  if (k.full > 0) {   // she flares up, the tail stands still
    if ((k.full -= dt) <= 0) { k.full = 0; k.whip = 0; k.a0 = k.a; k.id++; k.kills = 0; s.cometN++; s.events.push('cometwhip'); }
    return;
  }
  k.a += k.dir * T / C.turn * dt;
  k.ux = Math.cos(k.a); k.uy = Math.sin(k.a);
}
function cometLash(s, k) {   // whom the tail passes: thrown on with it and outward
  const C = CONFIG.omen.comet, h = s.hero, src = s.dmgSrc, dmg = C.dmg * enemyHpMul(s), hit = [];
  forEnemiesNear(s, h.x, h.y, C.reach, e => { if (e.cometN !== k.id && !e.prop && swordFair(e) && cometLit(s, e.x, e.y)) hit.push(e); });
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of hit) {
    if (e.dead) continue;
    e.cometN = k.id; s.cometHits++;
    const nx = k.ux * 0.8 - k.uy * k.dir * 0.6, ny = k.uy * 0.8 + k.ux * k.dir * 0.6;
    damageEnemy(s, e, dmg * (e.boss ? C.boss : 1), nx, ny, e.boss ? 0 : C.kb);
    if (e.dead) { k.kills++; s.cometKills++; }
  }
  s.dmgSrc = src;
  if (hit.length) s.events.push('comethit');
}
// Радуга (CONFIG.omen.iris). `s.iris`: st 'rest' → 'rise' → 'drink' → 'fade', t how long in it, at when the next may stand, id its number, ax, ay the
// foot that drinks, bx, by the one that pours, n how many it has drunk, out how many of them are down again, gulp s to the next, side which side
// of it the hero is on, passed: he has run under it. On a foe: `e.irisT` how long it has been on its way (`e.irisN` the rainbow, `e.irisK` which in turn),
// `e.frogT` s it is a frog yet, `e.frogC` its colour (0 … 6), `e.frogH` how far into a hop, `e.frogX`, `e.frogY` where to
const irisFit = o => feastFit(o) && !(o.feastT > 0) && !o.under;
function irisSpot(s, k) {   // the thickest knot he can see; true if it is worth a rainbow
  const C = CONFIG.omen.iris, h = s.hero, L = [];
  forEnemiesNear(s, h.x, h.y, C.reach, e => { if (Math.hypot(e.x - h.x, e.y - h.y) < C.reach && irisFit(e) && !e.boss) L.push(e); });
  let best = C.need - 1;
  for (let i = 0; i < L.length; i += Math.ceil(L.length / 30)) {
    let n = 0;
    if (Math.abs(L[i].x - h.x) > s.view.w / 2 - C.edge || Math.abs(L[i].y - h.y) > s.view.h / 2 - C.edge) continue;
    for (const o of L) if (Math.hypot(o.x - L[i].x, (o.y - L[i].y) / C.squash) < C.r) n++;
    if (n > best) { best = n; k.ax = L[i].x; k.ay = L[i].y; }
  }
  if (best < C.need) return false;
  // the other foot: across the screen on the side with more room, leaning so that the way under lies `off` ahead of him
  const W = s.view.w / 2 - C.edge, H = s.view.h / 2 - C.edge, m = k.ax > h.x ? -1 : 1, X = Math.min(C.span, W + (h.x - k.ax) * m);
  let low = 1e9;
  for (let i = -4; i <= 4; i++) {
    const Y = i / 4 * C.lean * X, l = Math.hypot(X, Y), nx = -Y / l, ny = X * m / l, d = (k.ax - h.x) * nx + (k.ay - h.y) * ny, v = h.dirX * nx + h.dirY * ny;
    const q = ((h.x - k.ax) * X * m + (h.y - k.ay) * Y) / (l * l), p = Math.abs((Math.abs(v) < 0.2 ? Math.abs(d) : d * Math.sign(v)) - C.off) + (q < 0.2 || q > 0.8 ? 40 : 0) + Math.abs(i);
    if (p < low && Math.abs(k.ay + Y - h.y) <= H) { low = p; k.bx = k.ax + X * m; k.by = k.ay + Y; }
  }
  return low < 1e9;
}
const irisSide = (k, h) => (k.bx - k.ax) * (h.y - k.ay) - (k.by - k.ay) * (h.x - k.ax) < 0 ? -1 : 1;
function irisStep(s, dt) {
  const C = CONFIG.omen.iris, k = s.iris, h = s.hero;
  if (s.irisMight > 0 && (s.irisMight -= dt) <= 0) { s.irisMight = 0; recalcStats(s); s.events.push('irisdim'); }
  k.t += dt;
  if (k.st === 'rest') {
    if (s.t < k.at) return;
    if (!irisSpot(s, k)) { k.at = s.t + C.again; s.irisMiss++; return; }
    k.st = 'rise'; k.t = 0; k.id = ++s.irisSeq; k.n = k.out = 0; k.gulp = 0; k.passed = false; k.side = irisSide(k, h); k.at = s.t + C.every; s.irisN++;
    s.events.push('irisrise');
    return;
  }
  if (!k.passed) {   // he runs under it: from one side of the line between its feet to the other
    const a = irisSide(k, h), dx = k.bx - k.ax, dy = k.by - k.ay, q = ((h.x - k.ax) * dx + (h.y - k.ay) * dy) / (dx * dx + dy * dy);
    if (a !== k.side && q > 0.06 && q < 0.94 && !(k.st === 'rise' && q > k.t / C.rise)) {
      k.passed = true; s.irisPass++; s.irisMight = C.glow; recalcStats(s);
      addFx(s, { type: 'irispass', x: h.x, y: h.y, t: 0, life: 0.8 }); s.events.push('irispass');
    }
    k.side = a;
  }
  if (k.st === 'rise') { if (k.t >= C.rise) { k.st = 'drink'; k.t = 0; } return; }
  if (k.st === 'drink') {
    let b = null, bd = C.r;
    forEnemiesNear(s, k.ax, k.ay, C.r * C.draw + 8, e => {
      if (e.boss || !irisFit(e)) return;
      const x = k.ax - e.x, y = k.ay - e.y, d = Math.hypot(x, y / C.squash);
      if (d < C.r * C.draw && d > 3) { const m = Math.min(d, C.pull * (e.elite ? 0.5 : 1) * dt) / d; e.x += x * m; e.y += y * m; }   // it draws them in
      if (d < bd) { bd = d; b = e; }
    });
    if ((k.gulp -= dt) <= 0 && b && k.n < C.most) {
      k.gulp = C.gulp; b.irisT = 1e-6; b.irisN = k.id; b.irisK = k.n++; b.under = true; b.state = null; b.kbx = b.kby = 0; s.irisDrunk++; s.irisBest = Math.max(s.irisBest, k.n);
      s.events.push('irisgulp' + k.n % 3);
    }
    if (k.t >= C.drink || k.n >= C.most) { k.st = 'fade'; k.t = 0; }
    return;
  }
  if (k.t >= C.ride + C.fade) { k.st = 'rest'; k.t = 0; s.events.push('irisfade'); }
}
function irisRide(s, e, dt) {   // up one side and down the other
  const C = CONFIG.omen.iris, k = s.iris, on = k && k.id === e.irisN && k.st !== 'rest';
  if (e.flash > 0) e.flash -= dt;
  e.kbx = e.kby = 0; e.irisT += dt;
  if (on && e.irisT < C.ride) { const q = e.irisT / C.ride; e.x = k.ax + (k.bx - k.ax) * q; e.y = k.ay + (k.by - k.ay) * q; return; }
  const a = e.irisK * 2.39996 + e.irisN, d = 3 + 4.4 * Math.sqrt(e.irisK), src = s.dmgSrc;   // out it falls, a frog
  if (on) { e.x = k.bx + Math.cos(a) * d; e.y = k.by + Math.sin(a) * d * C.squash; k.out++; }
  e.irisT = 0; e.under = false; e.frogT = C.frog * (e.elite ? C.elite : 1); e.frogC = e.irisK % 7; e.frogH = -0.3 * s.rng(); e.frogX = Math.cos(a); e.frogY = Math.sin(a); s.frogN++;
  addFx(s, { type: 'irisplop', x: e.x, y: e.y, n: e.frogC, t: 0, life: 0.45 });
  if (s.t - s.irisSnd > 0.07) { s.irisSnd = s.t; s.events.push('irisplop' + e.irisK % 3); }
  s.dmgSrc = null;   // not a weapon of his: stays out of the damage report
  damageEnemy(s, e, C.dmg * enemyHpMul(s), 0, 0, 0);
  s.dmgSrc = src;
  if (e.dead) s.irisKills++;
}
function frogHold(s, e, dt) {   // hop, sit, hop
  const C = CONFIG.omen.iris;
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (e.jinxT > 0) e.jinxT -= dt;
  e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= 0.86; e.kby *= 0.86;
  if (s.freezeT > 0) return;   // Ледяная печать
  if ((e.frogT -= dt) <= 0) {   // itself again, and none too sure of it
    e.frogT = 0; e.dazeT = Math.max(e.dazeT || 0, C.daze);
    addFx(s, { type: 'irisback', x: e.x, y: e.y, n: e.frogC, t: 0, life: 0.4 });
    if (s.t - s.frogSnd > 0.12) { s.frogSnd = s.t; s.events.push('frogback'); }
    return;
  }
  e.frogH += dt;
  if (e.frogH > C.hop / 2) { const v = C.leap / (C.hop / 2) * dt; e.x += e.frogX * v; e.y += e.frogY * v * C.squash; }
  if (e.frogH >= C.hop) {   // down: sit, and look where to next
    const a = s.rng() * Math.PI * 2;
    e.frogH = -0.35 * s.rng(); e.frogX = Math.cos(a); e.frogY = Math.sin(a);
    if (s.t - s.frogSnd > 0.22 && inSight(s, e)) { s.frogSnd = s.t; s.events.push('frogcroak' + e.frogC % 3); }
  }
}

// Просыпанная соль (CONFIG.omen.salt). `s.salt`: st 'rest' → 'up' (he reaches for a pinch) → 'fly', t how long in it, at when he may
// next throw one, x, y where it is to fall, `to` the foe there, x0, y0 where it left his hand. `s.piles`, the free-for-alls: {id, x, y, st 'spat' (they
// glare at each other) → 'mill', t how long in it, life, n in it now, all who ever were, r, vx, vy, boot when he may kick it again,
// roll till when it rolls from his kick, beat s to the next blows, hits so far}. A foe in one carries its id (e.pile) and since when
// (e.pileT)
const saltFit = o => lassoable(o, CONFIG.omen.salt.big) && fernFit(o) && !(o.fernT > 0) && !o.calm;
const pileRival = e => (e.elite || e.boss) && !(e.dead || e.prop || e.sleep || e.under || e.riseT > 0 || e.state === 'hide' || e.state === 'sky');   // too big to be drawn in: they beat it up
const inPile = (P, x, y) => Math.hypot(x - P.x, (y - P.y) / CONFIG.omen.salt.squash);
function saltSpot(s, k) {   // the thickest knot behind his left shoulder: true if it is worth a pinch
  const C = CONFIG.omen.salt, h = s.hero, l = Math.hypot(h.dirX, h.dirY) || 1, dx = h.dirX / l, dy = h.dirY / l, ca = Math.cos(C.turn), sa = Math.sin(C.turn), bx = dy * sa - dx * ca, by = -dx * sa - dy * ca, lim = Math.cos(C.side), L = [];
  forEnemiesNear(s, h.x, h.y, C.reach, e => {
    const x = e.x - h.x, y = e.y - h.y, d = Math.hypot(x, y);
    if (d < C.reach && x * bx + y * by > d * lim && inSight(s, e) && saltFit(e)) L.push(e);
  });
  let best = C.need - 1;
  for (let i = 0; i < L.length; i += Math.ceil(L.length / 30)) {
    let n = 0;
    if (Math.abs(L[i].x - h.x) > s.view.w / 2 - C.edge || Math.abs(L[i].y - h.y) > s.view.h / 2 - C.edge) continue;   // he should see the brawl he starts
    for (const o of L) if (Math.hypot(o.x - L[i].x, (o.y - L[i].y) / C.squash) < C.r) n++;
    if (n > best) { best = n; k.x = L[i].x; k.y = L[i].y; k.to = L[i].id; }
  }
  return best >= C.need;
}
function saltNear(s, x, y, r) {
  const L = [];
  forEnemiesNear(s, x, y, r + 10, e => { if (saltFit(e) && Math.hypot(e.x - x, (e.y - y) / CONFIG.omen.salt.squash) < r) L.push(e); });
  return L;
}
function saltStep(s, dt) {
  const C = CONFIG.omen.salt, k = s.salt, h = s.hero;
  if (s.piles.length) pileSystem(s, dt);
  k.t += dt;
  if (k.st === 'rest') {
    if (s.t < k.at || k.t < 0.1 || s.piles.length || saluteAway(s)) return;
    k.t = 0;
    if (saltSpot(s, k)) { k.st = 'up'; s.events.push('saltup'); }
  } else if (k.st === 'up') {   // the spot goes with the foe in the middle till he throws
    for (const e of s.enemies) if (e.id === k.to && !e.dead) { k.x = e.x; k.y = e.y; break; }
    if (k.t < C.wind) return;
    const L = saltNear(s, k.x, k.y, C.r * 1.4);
    if (L.length) { let x = 0, y = 0; for (const e of L) { x += e.x; y += e.y; } k.x = x / L.length; k.y = y / L.length; }
    k.st = 'fly'; k.t = 0; k.x0 = h.x; k.y0 = h.y; s.saltN++; s.events.push('salttoss');
  } else if (k.t >= C.fly) { k.st = 'rest'; k.t = 0; saltFall(s, k); }
}
function pileTake(s, P, e) {
  e.pile = P.id; e.pileT = s.t; e.kbx = e.kby = 0; P.n++; P.all++; s.pileIn++;
}
function saltFall(s, k) {   // it comes down: whoever it falls on is ready for a fight
  const C = CONFIG.omen.salt, L = saltNear(s, k.x, k.y, C.r);
  addFx(s, { type: 'saltfall', x: k.x, y: k.y, r: C.r, n: L.length, t: 0, life: 2.4 });
  s.events.push('saltfall');
  if (L.length < 2) { s.saltMiss++; k.at = s.t + C.again; return; }
  k.at = s.t + C.every; s.pileN++; s.saltTook += L.length;
  const P = { id: ++s.pileSeq, x: k.x, y: k.y, st: 'spat', t: 0, life: C.life, n: 0, all: 0, r: 0, vx: 0, vy: 0, boot: 0, roll: 0, beat: 0, low: 0, hits: 0, dead: false };
  for (const e of L) if (P.n < C.most) pileTake(s, P, e);
  s.piles.push(P);
}
// in the free-for-all it does nothing else: pileSystem moves it
function pileHold(s, e, dt) {
  if (e.flash > 0) e.flash -= dt;
  if (e.orbitCd > 0) e.orbitCd -= dt;
  if (e.stepCd > 0) e.stepCd -= dt;
  if (e.dazeT > 0) e.dazeT -= dt;
  e.kbx = e.kby = 0;
  if (!s.piles.some(P => P.id === e.pile)) e.pile = 0;
}
function pileSystem(s, dt) {
  if (s.freezeT > 0) return;   // Ледяная печать: the whole heap of them stands frozen
  for (const P of s.piles) {
    if (P.dead) continue;
    const own = [];
    for (const e of s.enemies) if (e.pile === P.id && !e.dead) own.push(e);
    pileStep(s, P, own, dt);
  }
  if (s.piles.some(P => P.dead)) s.piles = s.piles.filter(P => !P.dead);
}
function pileStep(s, P, own, dt) {
  const C = CONFIG.omen.salt, h = s.hero;
  P.t += dt; P.n = own.length;
  if (P.n > 1) P.low = 0;
  else if (P.st === 'spat') { s.salt.at = Math.min(s.salt.at, s.t + C.again); pileEnd(s, P, own); return; }   // felled before they came to blows
  else if ((P.low += dt) > C.wait) { pileEnd(s, P, own); return; }   // the dust hangs a while: others are on their way
  if (P.st === 'spat') {
    if (P.t < C.spat) return;
    P.st = 'mill'; P.t = 0; P.r = C.r0; P.beat = C.beat;
    for (const e of own) e.pileT = s.t;
    s.events.push('pilestart');
    pileHush(s, P);
  }
  if (P.t >= P.life || Math.hypot(P.x - h.x, P.y - h.y) > C.lost) { pileEnd(s, P, own); return; }
  const free = s.t >= P.roll;
  const hd = Math.hypot(h.x - P.x, h.y - P.y);
  let bx = 0, by = 0, bd = C.hunt, big = null;
  if (free && hd <= C.hunt) forEnemiesNear(s, P.x, P.y, C.hunt, e => { if (!pileRival(e)) return; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; big = e; } });
  if (big && bd > P.r * 0.4) { bx = (big.x - P.x) / bd; by = (big.y - P.y) / bd; }
  const after = free && !big && hd > C.near;   // it keeps up with him and picks up all who are at his heels
  if (after) { bx = (h.x - P.x) / hd; by = (h.y - P.y) / hd; }
  bd = C.seek;
  if (free && !big && !after && P.n < C.most) forEnemiesNear(s, P.x, P.y, C.seek, e => { if (e.pile || !saltFit(e)) return; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; bx = (e.x - P.x) / (d || 1); by = (e.y - P.y) / (d || 1); } });
  const v = big || after ? C.rush : free ? C.speed : 0, k = Math.min(1, (free ? 4 : 1.6) * dt);   // after whoever is nearest, or where he has kicked it
  P.vx += (bx * v - P.vx) * k; P.vy += (by * v - P.vy) * k;
  P.x += P.vx * dt; P.y += P.vy * dt;
  P.r += (C.r0 + C.grow * Math.sqrt(P.n) - P.r) * Math.min(1, dt * 6);
  if (s.t >= P.boot && !h.fly && inPile(P, h.x, h.y) < P.r + C.boot) {   // the hero's boot
    let dx = P.x - h.x, dy = P.y - h.y;
    if (h.moving) { dx = h.dirX; dy = h.dirY; }
    const l = Math.hypot(dx, dy) || 1;
    P.vx = dx / l * C.push; P.vy = dy / l * C.push; P.boot = s.t + C.rest; P.roll = s.t + C.roll; P.life = Math.min(C.cap, P.life + C.kick);
    s.pileKicks++; s.events.push('pilekick');
    addFx(s, { type: 'pilekick', x: h.x + dx / l * 6, y: h.y + CONFIG.bog.foot + dy / l * 6, dx: dx / l, dy: dy / l, t: 0, life: 0.3 });
  }
  let got = 0;
  if (P.n < C.most) forEnemiesNear(s, P.x, P.y, P.r + 12, e => {
    if (P.n >= C.most || e.pile || !saltFit(e) || inPile(P, e.x, e.y) > P.r + e.r * 0.6) return;
    pileTake(s, P, e); own.push(e); got++;
  });
  if (got) {
    P.life = Math.min(C.cap, P.life + C.more * got);
    if (s.t - s.pileSnd >= 0.12) { s.pileSnd = s.t; s.events.push('pilemore'); }
  }
  s.pileBest = Math.max(s.pileBest, P.all);
  const n = own.length, m = Math.min(1, dt * 9);
  for (let i = 0; i < n; i++) {   // round and round each other
    const e = own[i], q = Math.sqrt((i + 0.5) / n) * 0.75 * P.r, a = i * 2.39996 + P.t * 2.6;
    e.x += P.vx * dt; e.y += P.vy * dt;
    e.x += (P.x + Math.cos(a) * q - e.x) * m; e.y += (P.y + Math.sin(a) * q * C.squash - e.y) * m;
  }
  if ((P.beat -= dt) <= 0) { P.beat += C.beat; if (own.length > 1) { P.hits++; pileBeat(s, P, own); } }
}
function pileHush(s, P) {   // everybody turns to look: spells half cast and shots in the air come to nothing
  const C = CONFIG.omen.salt;
  for (const z of s.hazards) if (flyingShot(z) && Math.hypot(z.x - P.x, z.y - P.y) < C.call) {
    z.dead = true; s.pileShots++;
    addFx(s, { type: 'chalkshot', x: z.x, y: z.y, t: 0, life: 0.4 });
  }
  for (const e of s.enemies) if (!e.dead && e.state === 'cast' && ENEMIES[e.type].ranged && Math.hypot(e.x - P.x, e.y - P.y) < C.call) { e.state = null; e.actCd = ENEMIES[e.type].ranged.every; }
}
function pileBeat(s, P, own) {   // everyone gets it from everyone
  const C = CONFIG.omen.salt, src = s.dmgSrc, soft = s.softHit, dmg = C.dmg * (1 + C.each * (Math.min(C.count, own.length) - 1)) * enemyHpMul(s), m = s.fx.length;
  let sum = 0;
  s.dmgSrc = null; s.softHit = true;   // not a weapon: stays out of the damage report
  for (const e of own) { if (e.dead) continue; const hp0 = e.hp; damageEnemy(s, e, dmg, 0, 0, 0); sum += Math.max(0, hp0 - Math.max(0, e.hp)); }
  s.fx = s.fx.filter((f, i) => i < m || f.type !== 'num');   // one number for the lot of them
  const hit = [];
  forEnemiesNear(s, P.x, P.y, P.r + 20, e => { if (pileRival(e) && inPile(P, e.x, e.y) < P.r + e.r) hit.push(e); });
  for (const e of hit) {
    const hp0 = e.hp;
    damageEnemy(s, e, dmg * own.length * C.fist, 0, 0, 0);
    s.pileBig += Math.max(0, hp0 - Math.max(0, e.hp)); if (e.dead) s.pileFelled++;
  }
  s.dmgSrc = src; s.softHit = soft;
  s.pileDmg += sum;
  if (sum >= 1) addFx(s, { type: 'num', x: P.x + (P.hits % 3 - 1) * 5, y: P.y - P.r - 17, v: Math.round(sum), t: 0, life: 0.5 });
  s.events.push('pilehit' + P.hits % 3);
}
function pileEnd(s, P, own) {   // out of breath: they fly apart and lie where they fall
  const C = CONFIG.omen.salt;
  P.dead = true; s.pileBest = Math.max(s.pileBest, P.all);
  for (const e of own) {
    const dx = e.x - P.x, dy = e.y - P.y, l = Math.hypot(dx, dy) || 1;
    e.pile = 0; e.kbx = dx / l * C.kb; e.kby = dy / l * C.kb; e.kbSrc = null; e.kbHit = 0; e.bowl = 0;
    e.dazeT = Math.max(e.dazeT || 0, C.daze);
  }
  if (P.st === 'spat') return;
  addFx(s, { type: 'pileend', x: P.x, y: P.y, r: P.r, n: P.all, t: 0, life: 0.7 });
  s.events.push(P.all >= C.huge ? 'pileendbig' : 'pileend');
}
// Созвездие (CONFIG.omen.zodiac): `s.zodiac.stars` {x, y, t born}, `next` when a kill may light the next one, `shut` when the
// full figure flares (0: not full yet)
function zodiacStar(s, e) {
  const Z = CONFIG.omen.zodiac, z = s.zodiac, h = s.hero;
  if (z.shut || s.t < z.next || Math.hypot(e.x - h.x, e.y - h.y) > Z.reach) return;
  for (const p of z.stars) if (Math.hypot(p.x - e.x, p.y - e.y) < Z.gap) return;
  z.stars.push({ x: e.x, y: e.y, t: s.t }); z.next = s.t + Z.every; s.zodStars++;
  const n = z.stars.length;
  if (n >= Z.n) z.shut = s.t + Z.close;
  s.events.push(n >= Z.n ? 'zodshut' : 'zodstar' + n);
}
// the hull of the stars, going round one way (Andrew's chain)
function zodiacHull(P) {
  const Q = P.slice().sort((a, b) => a.x - b.x || a.y - b.y), side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const half = L => { const H = []; for (const p of L) { while (H.length > 1 && side(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); return H; };
  const lo = half(Q), up = half(Q.slice().reverse());
  return lo.concat(up);
}
// is (x, y) inside the hull, or no further than `pad` from its edge
function inZodiac(H, x, y, pad) {
  let inside = true, near = 1e9;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1;
    if (dx * (y - a.y) - dy * (x - a.x) < 0) inside = false;
    const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l));
    near = Math.min(near, Math.hypot(x - a.x - dx * k, y - a.y - dy * k));
  }
  return inside || near <= pad;
}
function zodiacStep(s) {
  const Z = CONFIG.omen.zodiac, z = s.zodiac;
  if (!z.shut) { while (z.stars.length && s.t - z.stars[0].t >= Z.life) z.stars.shift(); return; }
  if (s.t < z.shut) return;
  const H = zodiacHull(z.stars), hit = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of H) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  forEnemiesNear(s, cx, cy, Math.hypot(x1 - x0, y1 - y0) / 2 + Z.pad + 16, e => {
    if (e.dead || e.prop || e.sleep || e.under || e.riseT > 0 || e.state === 'hide' || e.state === 'sky') return;
    if (inZodiac(H, e.x, e.y, Z.pad + e.r)) hit.push(e);
  });
  const src = s.dmgSrc, dmg = Z.dmg * enemyHpMul(s), m = s.fx.length, every = Math.ceil(hit.length / 8);
  let kills = 0, nums = 0;
  s.dmgSrc = null;   // not a weapon: stays out of the damage report
  for (const e of hit) {
    if (e.dead) continue;
    const hp0 = e.hp, d = Math.hypot(e.x - cx, e.y - cy) || 1;
    damageEnemy(s, e, dmg * (e.boss ? Z.boss : e.elite ? Z.elite : 1), (e.x - cx) / d, (e.y - cy) / d, 0);
    s.zodDmg += Math.max(0, hp0 - Math.max(0, e.hp)); if (e.dead) kills++;
  }
  s.dmgSrc = src;
  if (every > 1) s.fx = s.fx.filter((f, i) => i < m || f.type !== 'num' || nums++ % every === 0);   // eight numbers are enough to read
  for (const g of s.gems) if (!g.mag && inZodiac(H, g.x, g.y, Z.pad)) { g.mag = true; g.age = 0; s.zodGems++; }
  s.zodN++; s.zodHits += hit.length; s.zodKills += kills; s.zodBest = Math.max(s.zodBest, hit.length);
  addFx(s, { type: 'zodiac', x: cx, y: cy, pts: H.map(p => ({ x: p.x, y: p.y })), n: hit.length, t: 0, life: 0.9 });
  s.events.push(hit.length >= 12 ? 'zodflarebig' : 'zodflare');
  z.stars = []; z.shut = 0; z.next = s.t + Z.every;
}
// Россыпь: each crystal lying `ripe` s (not drawn by the magnet, not spent) flares under the first foe to step on it:
// every foe within `r` (× area) takes `dmg`; the crystal stays, spent (one that grows by a merge starts to ripen anew)
function strewStep(s) {
  const W = CONFIG.omen.strew;
  for (const g of s.gems) {
    if (g.mag || g.spent || s.t - g.born < W.ripe) continue;
    let foe = false;
    forEnemiesNear(s, g.x, g.y, W.trip, e => { if (e.prop || e.sleep) return; foe = true; return false; });
    if (!foe) continue;
    g.spent = true; s.strewN++;
    const src = s.dmgSrc, R = W.r * s.stats.area, k0 = s.kills;
    s.dmgSrc = null;
    forEnemiesNear(s, g.x, g.y, R, o => {
      const d = Math.hypot(o.x - g.x, o.y - g.y) || 1;
      if (!o.prop) s.strewFoes++;
      damageEnemy(s, o, W.dmg, (o.x - g.x) / d, (o.y - g.y) / d, W.kb);
    });
    s.dmgSrc = src; s.strewKills += s.kills - k0;
    addFx(s, { type: 'strew', x: g.x, y: g.y, r: R, c: g.v >= 10 ? '255,110,94' : g.v >= 3 ? '138,240,108' : '147,210,255', t: 0, life: 0.45 });
    s.events.push('strew');
  }
}
// Охотничий азарт: a felled elite is a trophy; the first `cap` of them each add `step` damage to the end of the run.
// The trophy flies from where the elite fell to the hero
function huntTrophy(s, e) {
  const H = CONFIG.omen.hunt;
  s.trophies++;
  if (s.trophies <= H.cap) recalcStats(s);
  addFx(s, { type: 'trophy', x: e.x, y: e.y - e.r, n: s.trophies, full: s.trophies >= H.cap, t: 0, life: H.fly + 0.5 });
  s.events.push(s.trophies <= H.cap ? 'trophy' : 'trophyfull');
}
// Колесо года: the seasons turn every `span` s from the moment the omen was taken; a new one shows in a burst round
// the hero and a banner, and its gift goes into the stats (recalcStats)
function yearTurn(s, dt) {
  const Y = CONFIG.omen.year;
  s.yearT += dt;
  const n = Math.floor(s.yearT / Y.span) % 4;
  if (s.yearSeason === 0) s.yearSpring += Math.min(Y.regen * dt, Math.max(0, s.hero.maxHp - s.hero.hp));   // what spring could still mend
  if (n === s.yearSeason) return;
  s.yearSeason = n; s.yearTurns++;
  recalcStats(s);
  s.events.push('yearturn');
  addFx(s, { type: 'yearturn', x: s.hero.x, y: s.hero.y, n, t: 0, life: 0.8 });
}

function takeOmen(s, i) {
  const id = s.omenOffer && s.omenOffer[i];
  if (!id) return false;
  s.omens.push(id); s.omenOffer = null; s.buildVersion++;
  if (id === 'storm') s.stormT = 1;
  if (id === 'place') s.placeAt = s.t + CONFIG.omen.place.first;   // Место силы: the first circle soon after
  if (id === 'zodiac') s.zodiac = { stars: [], next: s.t + CONFIG.omen.zodiac.first, shut: 0 };   // Созвездие
  if (id === 'comet') { const h = s.hero, a = Math.atan2(-h.dirY, -h.dirX); s.comet = { a, ux: Math.cos(a), uy: Math.sin(a), dir: 1, n: 0, full: 0, whip: -1, a0: 0, id: 0, kills: 0, at: s.t, rest: s.t }; s.events.push('cometup'); }   // Хвостатая звезда: her tail starts behind him
  if (id === 'iris') s.iris = { st: 'rest', t: 0, at: s.t + CONFIG.omen.iris.first, id: 0, ax: 0, ay: 0, bx: 0, by: 0, n: 0, out: 0, gulp: 0, side: 0, passed: false };   // Радуга
  if (id === 'salt') s.salt = { st: 'rest', t: 0, at: s.t + CONFIG.omen.salt.first, x: 0, y: 0, x0: 0, y0: 0, to: 0 };   // Просыпанная соль
  if (id === 'fork') s.forkAt = s.t + CONFIG.omen.fork.first;   // Распутье: the first stone soon after
  if (id === 'cat') s.catAt = s.t + CONFIG.omen.cat.first;   // Чёрная кошка: the first cat soon after
  if (id === 'year') { s.yearT = 0; s.yearSeason = 0; s.yearTurns++; s.events.push('yearturn'); addFx(s, { type: 'yearturn', x: s.hero.x, y: s.hero.y, n: 0, t: 0, life: 0.8 }); }   // Колесо года: spring first
  if (id === 'lamps') s.propT = Math.min(s.propT, CONFIG.omen.lamps.first);   // Свет фонарей: the first lantern soon after
  if (id === 'hunt') s.nextElite = s.t + Math.max(0, s.nextElite - s.t) * CONFIG.omen.hunt.every;   // the next elite comes sooner too
  recalcStats(s);
  s.events.push('omenTaken');
  return true;
}

// ---------- level-up choices ----------

// `avoid`: ids to keep out while the pool has enough else (a reroll shows new cards); `strict` keeps them out always.
function getUpgradeChoices(s, n = 3, avoid = null, strict = false) {
  const pool = [], kit = !!s.kitTurn;   // Походный мешок: new items only
  const banned = new Set(s.banned || []);
  const arms = armsOf(s), owned = new Set(arms.flatMap(w => [w.id, WEAPONS[w.id].from]));
  if (!kit) for (const w of arms) if (w.level < WEAPONS[w.id].max && !banned.has(w.id)) pool.push({ kind: 'weapon', id: w.id, level: w.level + 1, weight: 10 });
  if (!kit && arms.length < chMod(s, 'weapons', CONFIG.maxWeapons, Math.min))   // «Аскет»: one weapon only
    for (const id in WEAPONS) if (!owned.has(id) && !WEAPONS[id].evolved && !banned.has(id)) pool.push({ kind: 'weapon', id, level: 1, weight: 8 });
  const pCount = Object.keys(s.passives).filter(id => !PASSIVES[id].free).length;   // `free` items take no slot
  for (const id in PASSIVES) {
    const lvl = s.passives[id] || 0;
    if (lvl >= PASSIVES[id].max || banned.has(id) || (kit && lvl)) continue;
    if (lvl === 0 && !PASSIVES[id].free && pCount >= CONFIG.maxPassives + chMod(s, 'passives', 0, (x, v) => x + v)) continue;   // …and a fifth item
    if (lvl === 0 && PASSIVES[id].with && ![].concat(PASSIVES[id].with).some(w => owned.has(w))) continue;   // companion item: only beside its weapon(s)
    if (lvl === 0 && (s.dashes || 0) < (PASSIVES[id].dashes || 0)) continue;   // a dash item only for one who dashes
    if (lvl === 0 && s.rerollsUsed + s.banishesUsed < (PASSIVES[id].tweaks || 0)) continue;   // the clover only for one who weighs his cards
    pool.push({ kind: 'passive', id, level: lvl + 1, weight: lvl ? 8 : 6 });
  }
  const dry = !pool.length;   // no weapon or item can grow any more
  const out = [];
  const draw = (list, lim = n) => {
    while (out.length < lim && list.length) {
      const total = list.reduce((a, c) => a + c.weight, 0);
      let r = s.rng() * total, i = 0;
      for (; i < list.length; i++) if ((r -= list[i].weight) <= 0) break;
      out.push(list.splice(Math.min(i, list.length - 1), 1)[0]);
    }
  };
  if (avoid) {
    draw(pool.filter(c => !avoid.has(c.id)));
    if (!strict) draw(pool.filter(c => avoid.has(c.id)));
  } else draw(pool);
  // Сверх предела: boons fill the cards the items leave empty; with no item left the bread keeps the last place
  if (out.length < n && !(kit && out.length)) {
    const boons = boonPool(s), lim = n - (dry && !strict ? 1 : 0);
    if (avoid) {
      draw(boons.filter(c => !avoid.has(c.id)), lim);
      if (!strict) draw(boons.filter(c => avoid.has(c.id)), lim);
    } else draw(boons, lim);
    if (dry && !strict) out.push({ kind: 'heal' });
  }
  if (!out.length && !strict) out.push({ kind: 'heal' });
  return out;
}

function boonPool(s) {
  const out = [], banned = new Set(s.banned || []);
  for (const id in BOONS) {
    const lv = s.boons[id] || 0;
    if (!banned.has(id) && lv < (BOONS[id].max || Infinity)) out.push({ kind: 'boon', id, level: lv + 1, weight: 1 });
  }
  return out;
}

// Evolutions available right now: a maxed weapon whose partner passive is owned
function getEvolutions(s) {
  const out = [];
  for (const w of armsOf(s)) {
    if (w.level < WEAPONS[w.id].max) continue;
    for (const id in WEAPONS_EVOLVED) {
      const ev = WEAPONS_EVOLVED[id];
      if (ev.from === w.id && s.passives[ev.needs]) out.push({ kind: 'evolve', id, from: w.id });
    }
  }
  return out;
}

// A chest evolves a weapon when it can, otherwise it offers normal upgrades
function getChestChoices(s, n = 3) {
  const ev = getEvolutions(s);
  return ev.length ? ev : getUpgradeChoices(s, n);
}
// Четырёхлистник: how many cards this choice deals (the rng is only asked when the hero has the clover)
const offerSize = s => s.stats.luck > 0 && s.rng() < s.stats.luck ? 4 : 3;

// ---------- the cards on screen: Переброс and Изгнание ----------
// The cards of a level-up or chest stay in s.offer until one is taken, so a reload shows the same ones.
const isChestTurn = s => s.pendingChests > 0 && s.pendingLevels === 0;
// what the chest now being opened is: 'big' (a guardian's, its first reward), 'more' (the same chest's next one, no
// scene) or 'plain'. s.chestQ holds one entry per pending chest reward; whatever took chests off without it is trimmed
function chestTurn(s) {
  if (!Array.isArray(s.chestQ)) s.chestQ = [];
  if (s.chestQ.length > s.pendingChests) s.chestQ.splice(0, s.chestQ.length - s.pendingChests);
  return s.chestQ.length === s.pendingChests ? s.chestQ[0] || 'plain' : 'plain';
}
function currentOffer(s) {
  if (!s.offer) {
    const n = offerSize(s); s.offer = isChestTurn(s) ? getChestChoices(s, n) : getUpgradeChoices(s, n);
    s.fatePick = fateOn(s) ? fateDraw(s, s.offer) : null;
  }
  return s.offer;
}
// «Жребий»: which of the cards the run gets, drawn as they are dealt (so a reload shows the same): an evolution if one
// is there, else any of them alike
const fateOn = s => chMod(s, 'fate', 0, Math.max) > 0;
function fateDraw(s, offer) {
  const ev = offer.findIndex(c => c.kind === 'evolve');
  return ev >= 0 ? ev : Math.min(offer.length - 1, Math.floor(s.rng() * offer.length));
}
const rerollsLeft = s => Math.max(0, s.stats.rerolls - s.rerollsUsed);
const banishesLeft = s => Math.max(0, s.stats.banishes - s.banishesUsed);
// evolutions and the last-resort heal can't be rerolled or banished (the bread beside boons can't be banished either)
const offerTweakable = s => !fateOn(s) && !!(s.offer && s.offer.some(c => c.kind !== 'heal') && s.offer.every(c => c.kind === 'weapon' || c.kind === 'passive' || c.kind === 'boon' || c.kind === 'heal'));
// Сверх предела, late on: when the cards hold nothing but a handful of coins and the bread, there is nothing to weigh.
// The run takes the bread if the hero has lost most of what it gives back, else the coins, and goes on without a pause.
// Returns the card to take, or -1 when the choice is a real one
function plainOffer(s) {
  const o = currentOffer(s);
  if (!o.length || !o.every(c => c.kind === 'heal' || (c.kind === 'boon' && BOONS[c.id].gold))) return -1;
  const hi = o.findIndex(c => c.kind === 'heal'), gi = o.findIndex(c => c.kind === 'boon');
  if (hi < 0 || gi < 0) return Math.max(hi, gi);
  return s.hero.maxHp - s.hero.hp >= HEAL_OPTION.heal * 0.75 ? hi : gi;
}
function takeOffer(s, i) {
  const c = currentOffer(s)[i];
  if (!c) return false;
  applyUpgrade(s, c);
  s.offer = null; s.fatePick = null; s.kitTurn = false;
  if (fateOn(s)) s.fated++;
  if (s.pendingLevels > 0) s.pendingLevels--; else if (s.pendingChests > 0) { chestTurn(s); s.pendingChests--; s.chestQ.shift(); }
  return true;
}
// a fresh set of cards, other than the ones just shown while the pool allows it
function rerollOffer(s) {
  if (!offerTweakable(s) || rerollsLeft(s) <= 0) return false;
  s.rerollsUsed++;
  s.offer = getUpgradeChoices(s, s.offer.length, new Set(s.offer.map(c => c.id)));
  return true;
}
// the card's item never comes again this run; a new card takes its place if the pool has one
function banishOffer(s, i) {
  const c = s.offer && s.offer[i];
  if (!c || c.kind === 'heal' || !offerTweakable(s) || banishesLeft(s) <= 0) return false;
  s.banishesUsed++;
  s.banned.push(c.id);
  const pick = getUpgradeChoices(s, 1, new Set(s.offer.map(o => o.id)), true)[0];
  if (pick) s.offer[i] = pick; else s.offer.splice(i, 1);
  if (!s.offer.length) s.offer.push({ kind: 'heal' });
  return true;
}

function evolutionOf(weaponId) {
  for (const id in WEAPONS_EVOLVED) if (WEAPONS_EVOLVED[id].from === weaponId) return WEAPONS_EVOLVED[id];
  return null;
}

function describeChoice(c, s) {
  if (c.kind === 'heal') return { name: HEAL_OPTION.name, icon: HEAL_OPTION.icon, badge: '', text: HEAL_OPTION.text };
  if (c.kind === 'boon') {
    const b = BOONS[c.id], had = s && s.boons[c.id] || 0;
    return { name: b.name, icon: b.icon, badge: 'Дар', text: b.text, hint: had ? `Взято: ${had}${b.max ? ' из ' + b.max : ''}` : '' };
  }
  if (c.kind === 'evolve') {
    const d = WEAPONS[c.id];
    return { name: d.name, icon: d.icon, badge: 'Эволюция', text: d.desc };
  }
  const def = c.kind === 'weapon' ? WEAPONS[c.id] : PASSIVES[c.id];
  let text, hint = '';
  if (c.kind === 'weapon') {
    text = c.level === 1 ? def.desc : def.levels[c.level - 2].text;
    const ev = evolutionOf(c.id);
    if (ev) hint = `Эволюция: максимум + «${PASSIVES[ev.needs].name}»`;
  } else {
    text = def.text;
    const owned = s ? armsOf(s).map(w => w.id) : [];
    for (const wid of owned) {
      const ev = evolutionOf(wid);
      if (ev && ev.needs === c.id) { hint = `Ключ к эволюции «${WEAPONS[wid].name}»`; break; }
    }
  }
  return { name: def.name, icon: def.icon, badge: c.level === 1 ? 'Новое' : 'Ур. ' + c.level, text, hint };
}

function applyUpgrade(s, c) {
  const h = s.hero;
  if (c.kind === 'heal') {
    const hp0 = h.hp; h.hp = Math.min(h.maxHp, h.hp + HEAL_OPTION.heal);
    if (h.hp > hp0) addFx(s, { type: 'num', x: h.x, y: h.y - 14, v: Math.round(h.hp - hp0), heal: true, t: 0, life: 0.7 });
    return;
  }
  if (c.kind === 'boon') {
    const b = BOONS[c.id];
    s.boons[c.id] = (s.boons[c.id] || 0) + 1;
    s.buildVersion++;
    if (b.gold) addGold(s, b.gold);
    if (b.stat) recalcStats(s);
    if (b.stat === 'maxHp') h.hp = Math.min(h.maxHp, h.hp + b.per);
    s.events.push('boon');
    return;
  }
  if (c.kind === 'evolve') {
    const w = armsOf(s).find(x => x.id === c.from);
    if (w) { w.id = c.id; w.level = 1; restat(s, w); w.cd = 0.2; w.blades = []; s.buildVersion++; }
    s.evolutions++;
    s.events.push('evolve'); markRun(s, 'evo', c.id);
    return;
  }
  if (c.kind === 'weapon') {
    const w = armsOf(s).find(x => x.id === c.id);
    if (!w) addWeapon(s, c.id);
    else { w.level = c.level; restat(s, w); s.buildVersion++; }
  } else {
    s.passives[c.id] = c.level;
    s.buildVersion++;
    recalcStats(s);
    if (c.id === 'heart') h.hp = Math.min(h.maxHp, h.hp + 20);
    if (PASSIVES[c.id].stat === 'amount') for (const w of armsOf(s)) { restat(s, w); w.blades = []; }
  }
}

// ---------- shrine (meta progression) ----------
// meta = { gold, levels: { id: level } } — persisted by the platform layer, not here.

// heroes: meta.heroes lists the unlocked ids (the wanderer is always free)
// Damage per weapon the hero holds now; an evolved weapon also counts what its base form dealt.
function damageReport(s) {
  const rows = armsOf(s).map(w => {
    const from = WEAPONS[w.id].from;
    return { id: w.id, level: w.level, dmg: Math.round((s.dmgBy[w.id] || 0) + (from ? s.dmgBy[from] || 0 : 0)) };
  });
  const total = rows.reduce((n, r) => n + r.dmg, 0);
  for (const r of rows) r.share = total ? r.dmg / total : 0;
  rows.sort((a, b) => b.dmg - a.dmg);
  return { rows, total, dps: s.t > 0 ? total / s.t : 0 };
}

// ---------- save & resume ----------
// A run in progress is saved as plain JSON so a phone that kills the tab does not lose it.
// Projectiles and effects live a second or two and are dropped; the RNG restarts from a fresh seed.
const SAVE_VERSION = 1;
const SAVE_SKIP = new Set(['rng', 'grid', 'projectiles', 'fx', 'events', 'boss']);
function saveRun(s) {
  const out = {};
  for (const k in s) if (!SAVE_SKIP.has(k)) out[k] = s[k];
  return JSON.stringify({ v: SAVE_VERSION, s: out, boss: s.boss ? s.boss.id : 0 });
}
function loadRun(json) {
  let d;
  try { d = JSON.parse(json); } catch (_) { return null; }
  if (!d || d.v !== SAVE_VERSION || !d.s) return null;
  const s = d.s;
  if (s.over || !HEROES[s.heroId] || !MAPS[s.mapId] || !s.hero || !Array.isArray(s.enemies)) return null;
  s.rng = makeRng((Date.now() ^ Math.floor(s.t * 977)) & 0x7fffffff);
  s.grid = new Map(); s.projectiles = []; s.fx = []; s.events = [];
  // content can change between versions: drop what no longer exists, rebuild weapon stats
  s.enemies = s.enemies.filter(e => ENEMIES[e.type]);
  s.weapons = s.weapons.filter(w => WEAPONS[w.id]);
  s.apart = s.apart || null; s.apartT = s.apartT ?? s.t + CONFIG.apart.first; for (const k of ['apartLack', 'apartN', 'apartFull', 'apartHalf', 'apartSparks', 'apartBites', 'apartTime', 'apartCold', 'apartHits', 'apartKills']) s[k] = s[k] || 0;   // saves before «Душа нараспашку»
  s.odd = s.odd || null; s.oddT = s.oddT ?? s.t + CONFIG.odd.first; for (const k of ['oddSun', 'oddMoon']) s[k] = s[k] ?? -1e9; for (const k of ['oddN', 'oddPairs', 'oddFires', 'oddHits', 'oddFoes', 'oddKills', 'oddBest']) s[k] = s[k] || 0;   // saves before «Чёт и нечет»
  s.giant = s.giant || null; s.giantT = s.giantT ?? s.t + CONFIG.giant.first; s.leanX = s.leanX || 0; s.leanY = s.leanY || 0; s.hero.tumT = s.hero.tumT || 0; s.hero.tumA = s.hero.tumA || 0; for (const k of ['giantN', 'giantRolled', 'giantBumps', 'giantBest', 'giantDown', 'giantSnd']) s[k] = s[k] || 0;   // «Спящий великан»
  s.belt = s.belt && (!s.belt.w || WEAPONS[s.belt.w.id]) ? s.belt : null; s.beltT = s.beltT ?? s.t + CONFIG.belt.first; s.beltLast = s.beltLast || ''; for (const k of ['belts', 'beltGrabs', 'beltHits', 'beltKills', 'beltHome', 'beltOff', 'beltMost']) s[k] = s[k] || 0;   // «Дырявый пояс»
  if (s.belt) { s.belt.i = Math.min(s.belt.i, s.belt.w ? s.weapons.length : s.weapons.length - 1); if (s.belt.w) restWeapon(s, s.belt.w); }
  for (const w of s.weapons) restWeapon(s, w);
  s.jolts = []; s.joltN = s.joltN || 0; s.joltDmg = s.joltDmg || 0; s.joltKills = s.joltKills || 0; s.joltLost = s.joltLost || 0; s.joltBest = s.joltBest || 0; s.joltHop = 0; s.pureHit = false;   // sparks in flight are not kept
  s.wellsOpened = s.wellsOpened || 0; s.abyssGems = s.abyssGems || 0; s.wellHealed = s.wellHealed || 0; s.blocked = s.blocked || 0; s.revenges = s.revenges || 0; s.shellTurned = s.shellTurned || 0; s.bumps = s.bumps || 0; s.bumpDmg = s.bumpDmg || 0; s.bowlBest = s.bowlBest || 0; s.beeStings = s.beeStings || 0; s.beeHops = s.beeHops || 0; s.sageDoubles = s.sageDoubles || 0; s.sageXp = s.sageXp || 0; s.sageFxAt = s.sageFxAt ?? -1e9; s.flintLit = s.flintLit || 0; s.flintFxAt = s.flintFxAt ?? -1e9; s.tempers = s.tempers || 0; s.temperBest = s.temperBest || 0; s.temperFxAt = s.temperFxAt ?? -1e9; s.foxT = s.foxT || 0; s.foxAt = s.foxAt ?? -1e9; s.foxSide = s.foxSide || 1; s.foxDodges = s.foxDodges || 0; s.soulsCaught = s.soulsCaught || 0; s.soulVolleys = s.soulVolleys || 0; s.soulFlames = s.soulFlames || 0; s.threadPegs = s.threadPegs || 0; s.threadTwangs = s.threadTwangs || 0; s.threadHits = s.threadHits || 0; s.soulFxAt = s.soulFxAt ?? -1e9; s.soulFxN = s.soulFxN || 0; s.psnOn = !!s.psnOn; s.sporePuffs = s.sporePuffs || 0; s.sporeLayers = s.sporeLayers || 0; s.sporeFull = s.sporeFull || 0; s.poisonDmg = s.poisonDmg || 0; s.poisonKills = s.poisonKills || 0; s.streak = s.streak || 0; s.streakAt = s.streakAt ?? -1e9; s.streakMark = s.streakMark || 0; s.streakBest = s.streakBest || 0; s.streakMarks = s.streakMarks || 0; s.streaks = s.streaks || 0; s.revengeDmg = s.revengeDmg || 0; s.rallied = s.rallied || 0;
  for (const id in s.passives) if (!PASSIVES[id]) delete s.passives[id];
  s.boons = s.boons || {};
  for (const id in s.boons) if (!BOONS[id]) delete s.boons[id];
  s.omens = (s.omens || []).filter(id => OMENS[id]); s.omenN = s.omenN || 0; s.lampFinds = s.lampFinds || 0; s.omenKills = s.omenKills || 0; s.stormT = s.stormT || 0; s.trophies = s.trophies || 0; s.poiseT = s.poiseT || 0; s.thickT = s.thickT || 0; s.thick = s.thick || 0; s.thickBest = s.thickBest || 0; s.thickFulls = s.thickFulls || 0; s.thickFullAt = s.thickFullAt ?? -1e9; s.thickSum = s.thickSum || 0; s.rimeT = s.rimeT || 0; s.rimes = s.rimes || 0; s.rimeSlowed = s.rimeSlowed || 0; s.thickHeld = s.thickHeld || 0; s.poise = s.poise || 0; s.poiseBest = s.poiseBest || 0; s.poiseBreaks = s.poiseBreaks || 0; s.rimeT = s.rimeT || 0; s.rimes = s.rimes || 0; s.rimeSlowed = s.rimeSlowed || 0;   // Иней
  s.moonUp = !!s.moonUp; s.moonWarn = s.moonWarn ?? -1; s.moons = s.moons || 0; s.moonXp = s.moonXp || 0;   // Кровавая луна (was lost in the comment above until C190)
  s.rushT = s.rushT || 0; s.rush = s.rush || 0; s.rushBest = s.rushBest || 0; s.rushFulls = s.rushFulls || 0; s.rushDrops = s.rushDrops || 0; s.rushSum = s.rushSum || 0; s.rushHeld = s.rushHeld || 0;   // Разбег
  s.place = s.place || null; s.placeAt = s.placeAt || 0; s.placeIn = !!s.placeIn; s.placeLeft = s.placeLeft || 0; s.placeGold = s.placeGold || 0; s.placeN = s.placeN || 0; s.placeTime = s.placeTime || 0; s.placeEnter = s.placeEnter || 0;   // Место силы
  s.umbraPath = s.umbraPath || []; s.umbraHits = s.umbraHits || 0; s.umbraKills = s.umbraKills || 0; s.umbraDmg = s.umbraDmg || 0; if (s.umbraCue === undefined) s.umbraCue = -1e9;   // Тень-спутница
  s.omenOffer = s.omenOffer && s.omenOffer.every(id => OMENS[id]) ? s.omenOffer : null;
  s.boss = s.enemies.find(e => e.id === d.boss) || null;
  s.dmgBy = s.dmgBy || {};
  s.killsBy = s.killsBy || {}; s.killsW = s.killsW || {}; s.killsWBanked = s.killsWBanked || {};
  s.props = (s.props || []).filter(p => !p.dead);
  s.risers = (s.risers || []).filter(r => ENEMIES[r.e.type]); s.bogSeed = s.bogSeed ?? 1;
  s.thiefT = s.thiefT ?? s.t + CONFIG.thief.every; s.thievesCaught = s.thievesCaught || 0;
  s.propT = s.propT ?? CONFIG.props.first; s.propsBroken = s.propsBroken || 0; s.freezeT = s.freezeT || 0; s.drumT = s.drumT || 0; s.closeX = s.closeX || 0; s.closeY = s.closeY || 0; s.closeR = s.closeR || 0; s.closeStep = s.closeStep ?? null; s.closeOut = !!s.closeOut; s.closeOutT = s.closeOutT || 0; s.closeOutRun = s.closeOutRun || 0; s.closeBurnAt = s.closeBurnAt ?? -1e9; s.closeBurns = s.closeBurns || 0; s.numbT = s.numbT || 0; s.numbRate = s.numbRate || 1; s.numbs = s.numbs || 0; s.numbTime = s.numbTime || 0; s.fliesT = s.fliesT || 0; s.wardT = s.wardT || 0; s.wardN = s.wardN || 0; s.wardsPicked = s.wardsPicked || 0; s.wardBlocks = s.wardBlocks || 0; s.cache = s.cache || null; s.keys = s.keys || 0; s.cachesOpened = s.cachesOpened || 0; s.chalk = s.chalk || null; s.chalks = s.chalks || 0; s.chalkFoes = s.chalkFoes || 0; s.chalkShots = s.chalkShots || 0; s.chalkSear = s.chalkSear || 0; s.chalkKills = s.chalkKills || 0; s.chalkFlung = s.chalkFlung || 0; s.cachesLost = s.cachesLost || 0; s.mirage = s.mirage || null; s.mirages = s.mirages || 0; s.mirageMost = s.mirageMost || 0; s.mirageSlowed = s.mirageSlowed || 0; s.fliesA = s.fliesA || 0; s.fliesCd = s.fliesCd || []; s.flyStings = s.flyStings || 0;
  s.latchN = s.latchN || 0; s.latchSlow = s.latchSlow || 0;
  s.starT = s.starT ?? s.t + 60; s.starN = s.starN || 0; s.star = s.star || null; s.shards = s.shards || 0;
  s.riftT = s.riftT ?? (MAPS[s.mapId].rift ? CONFIG.rift.first : 1e9); s.rift = s.rift || null; s.riftN = s.riftN || 0; s.rifts = s.rifts || 0; s.riftHits = s.riftHits || 0; s.riftDry = s.riftDry || 0; s.riftKills = s.riftKills || 0; s.riftBest = s.riftBest || 0;
  s.frights = s.frights || 0; s.frightCue = s.frightCue ?? -1e9;
  s.sapPlanted = s.sapPlanted || 0; s.sapTrips = s.sapTrips || 0; s.sapBursts = s.sapBursts || 0; s.sapHits = s.sapHits || 0; s.sapFoes = s.sapFoes || 0; s.sapKills = s.sapKills || 0; s.sapGas = s.sapGas || 0; s.lastSap = s.lastSap ?? -1e9; s.quarrelShots = s.quarrelShots || 0; s.quarrelHits = s.quarrelHits || 0; s.quarrelFoes = s.quarrelFoes || 0; s.quarrelKills = s.quarrelKills || 0; s.quarrelGrazes = s.quarrelGrazes || 0; s.lastQuarrel = s.lastQuarrel ?? -1e9; s.lensSpots = s.lensSpots || 0; s.lensBurns = s.lensBurns || 0; s.lensFoes = s.lensFoes || 0; s.lensKills = s.lensKills || 0; s.lastLens = s.lastLens ?? -1e9;
  s.jetSweeps = s.jetSweeps || 0; s.jetBurns = s.jetBurns || 0; s.jetFoes = s.jetFoes || 0; s.jetKills = s.jetKills || 0; s.lastJet = s.lastJet ?? -1e9; s.skateSeen = s.skateSeen || 0; s.skateBites = s.skateBites || 0; s.skateTurns = s.skateTurns || 0; s.skateSprays = s.skateSprays || 0; s.skateWet = s.skateWet || 0; s.leopardLeaps = s.leopardLeaps || 0; s.moleRuns = s.moleRuns || 0; s.moleBites = s.moleBites || 0; s.moleLost = s.moleLost || 0; s.moleRingT = s.moleRingT || 0; s.pace = s.pace || 0;
  s.crowHops = s.crowHops || 0; s.crowFreezes = s.crowFreezes || 0; s.crowBites = s.crowBites || 0; s.crowSndT = s.crowSndT || 0;   // and before Пугало (C244)
  s.arrowStuck = s.arrowStuck || 0; s.arrowKills = s.arrowKills || 0;   // and before arrows stuck in foes (C245) s.strawBurn = s.strawBurn || 0; s.leopardBack = s.leopardBack || 0; s.leopardHits = s.leopardHits || 0; s.veilShots = s.veilShots || 0; s.veilHits = s.veilHits || 0; s.strewN = s.strewN || 0; s.strewFoes = s.strewFoes || 0; s.strewKills = s.strewKills || 0; s.cat = s.cat || null; s.catAt = s.catAt || 0; s.catRuns = s.catRuns || 0; s.catTrips = s.catTrips || 0; s.catCrits = s.catCrits || 0; s.catKills = s.catKills || 0; s.catSndT = s.catSndT ?? -1e9; s.restlessDue = s.restlessDue || 0; s.restlessUp = s.restlessUp || 0; s.restlessDown = s.restlessDown || 0; s.seasonRanks = s.seasonRanks || 0; s.seasonTop = s.seasonTop || 0; s.seasonFelled = s.seasonFelled || 0;
  for (const k of ['hurlGrabs', 'hurls', 'hurlHits', 'hurlFoes', 'hurlKills', 'hurlDrops']) s[k] = s[k] || 0;   // Элита-метательница
  for (const k of ['rewindN', 'rewindHeal', 'rewindBroken']) s[k] = s[k] || 0;   // Возвратная элита: steps back, health taken back, echoes broken by the hero
  s.fork = s.fork || null; for (const k of ['forkAt', 'forkMight', 'forkWeak', 'forkN', 'forkTook', 'forkM', 'forkG', 'forkH', 'forkToll', 'forkHeal', 'forkCoins', 'forkHot']) s[k] = s[k] || 0;   // Распутье (C300)
  s.iris = s.iris || null; s.irisSnd = s.irisSnd ?? -9; s.frogSnd = s.frogSnd ?? -9; for (const k of ['irisSeq', 'irisN', 'irisMiss', 'irisDrunk', 'irisKills', 'irisPass', 'irisBest', 'irisMight', 'frogN', 'frogKills']) s[k] = s[k] || 0;   // and before Радуга (C327)
  s.salt = s.salt || null; s.piles = s.piles || []; s.pileSnd = s.pileSnd ?? -9; for (const k of ['pileSeq', 'saltN', 'saltMiss', 'saltTook', 'pileN', 'pileIn', 'pileKills', 'pileKicks', 'pileBest', 'pileDmg', 'pileBig', 'pileFelled', 'pileShots']) s[k] = s[k] || 0;   // Просыпанная соль (C318)
  s.comet = s.comet || null; for (const k of ['cometN', 'cometFelled', 'cometHits', 'cometKills', 'cometBest', 'cometLit', 'cometBlows']) s[k] = s[k] || 0;   // Хвостатая звезда (C309)
  s.zodiac = s.zodiac || null; for (const k of ['zodN', 'zodStars', 'zodHits', 'zodKills', 'zodDmg', 'zodBest', 'zodGems']) s[k] = s[k] || 0;   // Созвездие (C291)
  s.debt = s.debt || null; for (const k of ['debtN', 'debtSum', 'debtCut', 'debtPaid', 'debtHalves', 'debtCalled']) s[k] = s[k] || 0;   // Отсрочка (C281)
  s.burrs = s.burrs || [];   // Репейная элита: the burrs stuck on the hero, and its counts
  for (const k of ['burrSpot', 'burrThrown', 'burrStuck', 'burrPeak', 'burrExtra', 'burrShed']) s[k] = s[k] || 0;
  for (const k of ['tabBeats', 'tabSurged', 'tabBites', 'tabFalls', 'tabDazed']) s[k] = s[k] || 0;   // and before Элита с бубном (C286)
  for (const k of ['leechXp', 'leechT', 'leechSpills', 'leechBack']) s[k] = s[k] || 0;
  s.stare = s.stare || null; s.stareT = s.stareT ?? s.t + CONFIG.stare.first; for (const k of ['stares', 'stareSeen', 'stareHits', 'stareTurns', 'stareFoes', 'stareKills']) s[k] = s[k] || 0;   // «Око сумрака»
  s.shySndAt = s.shySndAt ?? -1e9; for (const k of ['shyRuns', 'shyTired', 'shyCaught']) s[k] = s[k] || 0;   // «Пугливые кристаллы»
  for (const k of ['scar', 'scarSum', 'scarPeak', 'scarHeals']) s[k] = s[k] || 0;   // «Шрамы»
  if (s.leechAt == null) s.leechAt = -1e9;   // Элита-пиявка
  for (const k of ['pouchSlow', 'pouchDrops']) s[k] = s[k] || 0;   // «Тяжёлая сума»: pace lost (in seconds of running), pouches emptied
  s.pouchWarned = !!s.pouchWarned;
  for (const k of ['yearT', 'yearTurns', 'yearSpring']) s[k] = s[k] || 0;   // Колесо года: time since taken, seasons turned, health spring mended
  if (s.yearSeason === undefined) s.yearSeason = -1;
  for (const k of ['harvUps', 'harvThrows', 'harvHits', 'harvCuts', 'harvKills', 'harvDrops']) s[k] = s[k] || 0;   // Жница: sickles raised, thrown, cuts on the hero, foes cut, felled, dropped
  s.laps = s.laps || []; for (const k of ['lapN', 'lapServes', 'lapBacks', 'lapOuts', 'lapLate', 'lapWounds', 'lapHits', 'lapKills']) s[k] = s[k] || 0;   // saves before Элита с лаптой (C331)
  s.doors = s.doors || []; for (const k of ['dorN', 'dorOpens', 'dorIn', 'dorSlams', 'dorFalls', 'dorHits', 'dorKills']) s[k] = s[k] || 0;   // saves before Элита-привратница
  s.husks = s.husks || []; s.huskQ = s.huskQ || []; for (const k of ['matN', 'matOpens', 'matFelled', 'matIn', 'matFoot', 'matBroke', 'matBursts', 'matHits', 'matKills']) s[k] = s[k] || 0;   // saves before Элита-матрёшка (C313)
  for (const k of ['toyBreaks', 'toyRuns', 'toyHits', 'toyKills']) s[k] = s[k] || 0;   // saves before Заводная элита (C304)
  s.swap = s.swap || null; s.swapAt = s.swapAt ?? -1e9; for (const k of ['swaps', 'swapSnaps', 'swapCrowd', 'swapHurts']) s[k] = s[k] || 0;   // saves before Элита-подменыш (C295)
  s.shackle = s.shackle || null; for (const k of ['shackles', 'shackMiss', 'shackSnaps', 'shackOpen', 'shackFall', 'shackDrag', 'shackTaut', 'shackHeld']) s[k] = s[k] || 0; s.charms = s.charms || []; for (const k of ['charmsUp', 'charmsTouched', 'charmsChipped', 'charmsFaded', 'charmGlances', 'charmCut']) s[k] = s[k] || 0;
  s.gyres = s.gyres || []; for (const k of ['gyreUp', 'gyreChips', 'gyreBroken', 'gyreRegrown', 'gyreHits']) s[k] = s[k] || 0;   // Элита в каменном вихре
  s.thunderT = s.thunderT ?? (MAPS[s.mapId].thunder ? CONFIG.thunder.first : 1e9); s.thunder = s.thunder || null; for (const k of ['thunderN', 'thunders', 'thunderHits', 'thunderBurns', 'thunderDry', 'thunderKills', 'thunderBest', 'thunderBolts', 'thunderCells']) s[k] = s[k] || 0;
  s.markId = s.markId ?? null; s.markT = s.markT || 0; s.huntMarks = s.huntMarks || 0; s.huntDown = s.huntDown || 0; s.huntHeal = s.huntHeal || 0; s.lagShots = s.lagShots || 0; s.bindLinks = s.bindLinks || 0; s.bindSnaps = s.bindSnaps || 0; s.bindPassed = s.bindPassed || 0;
  s.captive = s.captive || null; s.captiveT = s.captiveT ?? CONFIG.captive.first; s.captiveN = s.captiveN || 0; s.captivesFreed = s.captivesFreed || 0; s.allyShots = s.allyShots || 0; s.allyKills = s.allyKills || 0;
  s.trader = s.trader || null; s.shop = s.trader && s.shop || null; s.traderT = s.traderT ?? CONFIG.trader.first; s.traderN = s.traderN || 0; s.traderBuys = s.traderBuys || 0; s.whets = s.whets || 0;
  s.altar = s.altar || null; s.vow = s.altar && s.vow || null; s.altarT = s.altarT ?? CONFIG.altar.first;
  s.eliteKinds = s.eliteKinds || []; s.twinPops = s.twinPops || 0; s.twinSwaps = s.twinSwaps || 0; s.gluttonMeals = s.gluttonMeals || 0; s.gluttonSpills = s.gluttonSpills || 0; s.gluttonXp = s.gluttonXp || 0;
  s.rainT = s.rainT ?? (MAPS[s.mapId].meteors ? s.t + 30 : 1e9); s.raining = !!s.raining; s.rainEnd = s.rainEnd || 0; s.rainAcc = s.rainAcc || 0;
  s.caveT = s.caveT ?? (MAPS[s.mapId].cavein ? s.t + 30 : 1e9); s.cave = s.cave || null; s.mounds = s.mounds || []; s.caves = s.caves || 0; s.caveEv = s.caveEv || 0; s.caveBest = s.caveBest || 0; s.caveHits = s.caveHits || 0; s.caveKills = s.caveKills || 0;
  s.ropeT = s.ropeT || 0; s.ropeHits = s.ropeHits || 0; s.ropeTime = s.ropeTime || 0; s.ropePairs = s.ropePairs || 0; s.ropeDrops = s.ropeDrops || 0;
  s.springT = s.springT ?? (MAPS[s.mapId].hotspring ? s.t + 30 : 1e9); s.spring = s.spring || null; s.springN = s.springN || 0; s.springHeal = s.springHeal || 0; s.springTime = s.springTime || 0; s.springThaw = s.springThaw || 0; s.springMelt = s.springMelt || 0; s.springKills = s.springKills || 0; s.springSlowed = s.springSlowed || 0;
  s.geyserT = s.geyserT ?? (MAPS[s.mapId].geyser ? s.t + 30 : 1e9); s.geysers = s.geysers || []; s.geyserN = s.geyserN || 0; s.geyserBlows = s.geyserBlows || 0; s.geyserFlights = s.geyserFlights || 0; s.geyserScalds = s.geyserScalds || 0; s.geyserKills = s.geyserKills || 0; s.geyserLandHits = s.geyserLandHits || 0; if (!inMortar(s) && !s.swap) s.hero.fly = null;
  s.veinT = s.veinT ?? (MAPS[s.mapId].vein ? s.t + 30 : 1e9); s.vein = s.vein || null; for (const k of ['veinN', 'veinChips', 'veinDug', 'veinXp', 'veinDone', 'veinLost', 'veinBest']) s[k] = s[k] || 0;
  s.shaftT = s.shaftT ?? (MAPS[s.mapId].shaft ? s.t + 30 : 1e9); s.shaft = s.shaft || null; for (const k of ['shaftN', 'shaftTrips', 'shaftHits', 'shaftKills', 'shaftUnused']) s[k] = s[k] || 0;
  s.gasT = s.gasT ?? (MAPS[s.mapId].gas ? s.t + 30 : 1e9); s.gas = s.gas || []; s.gasN = s.gasN || 0; s.gasUps = s.gasUps || 0; s.gasBooms = s.gasBooms || 0; s.gasEv = s.gasEv || 0; s.gasBest = s.gasBest || 0; s.gasHits = s.gasHits || 0; s.gasKills = s.gasKills || 0;
  s.eggsLaid = s.eggsLaid || 0; s.eggsHatched = s.eggsHatched || 0;
  s.blasts = s.blasts || 0; s.blastHits = s.blastHits || 0; s.blastsFelled = s.blastsFelled || 0; s.blastKills = s.blastKills || 0;
  s.fairyT = s.fairyT ?? (MAPS[s.mapId].fairy ? s.t + 30 : 1e9); s.fairy = s.fairy || null; s.fairyGrown = s.fairyGrown || 0; s.fairyDone = s.fairyDone || 0;
  s.millT = s.millT ?? (MAPS[s.mapId].mill ? s.t + 30 : 1e9); s.mill = s.mill || null; s.millN = s.millN || 0; s.millPushes = s.millPushes || 0; s.millKills = s.millKills || 0; s.millBest = s.millBest || 0; s.millHits = s.millHits || 0; s.pendT = s.pendT ?? (MAPS[s.mapId].pendulum ? s.t + 30 : 1e9); s.pend = s.pend || null; s.pendN = s.pendN || 0; s.pendCuts = s.pendCuts || 0; s.pendKills = s.pendKills || 0; s.pendBest = s.pendBest || 0; s.pendHits = s.pendHits || 0; s.pendHurt = s.pendHurt || 0;
  s.watchT = s.watchT ?? (MAPS[s.mapId].watch ? s.t + 30 : 1e9); s.watch = s.watch || null; s.watchN = s.watchN || 0; s.watchHeld = s.watchHeld || 0; s.watchLost = s.watchLost || 0;
  s.watchBurnt = s.watchBurnt || 0; s.watchKills = s.watchKills || 0; s.watchWarm = s.watchWarm || 0;
  s.wispT = s.wispT ?? (MAPS[s.mapId].wisps ? s.t + 30 : 1e9); s.wisps = s.wisps && !s.wisps.flare ? s.wisps : null; s.wispN = s.wispN || 0; s.wispCaught = s.wispCaught || 0; s.wispChains = s.wispChains || 0; s.wispOut = s.wispOut || 0; s.wispBurnt = s.wispBurnt || 0; s.wispKills = s.wispKills || 0;
  s.murkT = s.murkT ?? (MAPS[s.mapId].murk ? s.t + 30 : 1e9); s.murk = s.murk || null; for (const k of ['murkN', 'murks', 'murkLost', 'murkFound', 'murkBest']) s[k] = s[k] || 0; s.murkCue = -1e9;
  for (const k of ['ravenDives', 'ravenPecks', 'ravenExec', 'ravenGems', 'ravenSage', 'ravenChains', 'kiteCuts', 'kiteFrights', 'kiteSlowed', 'stakeN', 'stakeRows', 'stakeHits', 'stakeRisen', 'stakeFoes', 'stakeBroken', 'stakeTrod', 'stakeSplint', 'stakeTwins', 'trapAt', 'trapsSet', 'trapsSprung', 'trapsHeld', 'trapsRusted', 'trapKills', 'weaselRuns', 'weaselGems', 'weaselXp', 'stasisT', 'stasisCd', 'stasisAt', 'stasisDur', 'stasisN', 'stasisTime', 'snaresLaid', 'snaresHero', 'snaresFoes', 'snareKills']) s[k] = s[k] || 0;
  s.stakes = s.stakes || []; s.traps = s.traps || []; s.bubbles = s.bubbles || [];
  for (const k of ['bubbleN', 'bubbleCaught', 'bubbleBurst', 'bubbleFaded', 'bubblePops', 'bubbleSplash', 'bubbleKids', 'bubbleSqueeze', 'bubbleHeld', 'bubbleDrifted']) s[k] = s[k] || 0;   // Зачарованные пузыри
  for (const k of ['crownShards', 'crownGems', 'crownLost', 'crownHits', 'crownKills', 'crownHome', 'crownSplits', 'crownKidKills', 'crownSelfN']) s[k] = s[k] || 0;   // Гранёный венец
  for (const k of ['lassoN', 'lassoCaught', 'lassoHits', 'lassoSplash', 'lassoKills', 'lassoBound', 'lassoGems', 'lassoSpins', 'lassoSwept']) s[k] = s[k] || 0;   // Аркан
  s.funnelT = s.funnelT ?? (MAPS[s.mapId].funnel ? s.t + 30 : 1e9); s.funnel = s.funnel || null; s.funnels = s.funnels || 0; s.funnelEv = s.funnelEv || 0; s.funnelBest = s.funnelBest || 0; s.funnelHits = s.funnelHits || 0; s.funnelKills = s.funnelKills || 0;
  s.sailT = s.sailT ?? (MAPS[s.mapId].sail ? s.t + 30 : 1e9); s.sail = s.sail || null; s.sailN = s.sailN || 0; s.sailRides = s.sailRides || 0; s.sailRams = s.sailRams || 0; s.sailKills = s.sailKills || 0; s.sailBest = s.sailBest || 0; s.sailGone = s.sailGone || 0;
  s.caravanT = s.caravanT ?? (MAPS[s.mapId].caravan ? s.t + 30 : 1e9); s.caravan = s.caravan || null;
  for (const k of ['caravanN', 'caravanPacks', 'caravanGold', 'caravanXp', 'caravanPotions', 'caravanLost', 'caravanBest', 'caravanFull', 'caravanHeld']) s[k] = s[k] || 0;
  s.ploughT = s.ploughT ?? (MAPS[s.mapId].plough ? s.t + 30 : 1e9); s.plough = s.plough || null;   // and before the ghost plough (C246)
  for (const k of ['ploughN', 'ploughTaken', 'ploughGone', 'ploughRings', 'ploughHits', 'ploughKills', 'ploughBest']) s[k] = s[k] || 0;
  s.bankShots = s.bankShots || 0; s.bankSndT = s.bankSndT ?? -9;   // and before the snowbanks (C247)
  s.ice = s.ice || []; s.iceSndT = s.iceSndT ?? -9; for (const k of ['iceN', 'iceBreaks', 'iceDunks', 'iceKills']) s[k] = s[k] || 0;   // and before the thin ice (C251)
  s.carrion = s.carrion || []; s.carrionSndT = s.carrionSndT ?? -9; for (const k of ['carrionN', 'carrionGlides', 'carrionFeeds', 'carrionFelled']) s[k] = s[k] || 0;   // and before the carrion (C252)
  s.mothSndT = s.mothSndT ?? -9; for (const k of ['mothLit', 'mothBursts', 'mothHits', 'mothKills', 'mothCaught']) s[k] = s[k] || 0;   // and before the fire moths (C253)
  for (const k of ['pipeN', 'thralls', 'thrallBites', 'thrallKills', 'thrallPassed', 'pipeFed']) s[k] = s[k] || 0;   // and before the pipe (C254)
  for (const k of ['tumbleN', 'tumbleHits', 'tumbleKills', 'tumbleBursts', 'tumbleBurstKills', 'tumbleBest', 'tumbleYoung']) s[k] = s[k] || 0;   // and before the tumbleweed (C259)
  for (const k of ['augerN', 'augerBores', 'augerKills', 'augerLine', 'augerLineKills', 'augerPulls', 'augerBest']) s[k] = s[k] || 0;   // and before the auger (C268)
  for (const k of ['dollPins', 'dollHits', 'dollKills', 'dollKinds', 'dollBest']) s[k] = s[k] || 0;   // and before the wax doll (C274)
  s.vanka = s.vanka || null; s.vankaCd = s.vankaCd ?? CONFIG.hero.vanka.first; for (const k of ['vankaN', 'vankaSlaps', 'vankaHits', 'vankaKills', 'vankaBest', 'vankaShoves']) s[k] = s[k] || 0;   // and before Ванька-встанька
  s.waves = s.waves || []; s.yokeAtA = s.yokeAtA ?? -1e9; s.yokeAtB = s.yokeAtB ?? -1e9; for (const k of ['yokeA', 'yokeB', 'yokeTurn', 'yokeCd', 'yokeDrinkT', 'yokeN', 'yokeHits', 'yokeKills', 'yokeBest', 'yokeDrinks', 'yokeHeal']) s[k] = s[k] || 0;   // and before Коромысло (C303)
  s.quilts = s.quilts || []; for (const k of ['quiltT', 'scraps', 'quiltN', 'quiltScraps', 'quiltCovered', 'quiltFelled', 'quiltBest']) s[k] = s[k] || 0;   // and before Лоскутница (C302)
  s.glasses = s.glasses || []; if (s.glassT === undefined) s.glassT = 1; for (const k of ['glassN', 'glassEchoes', 'glassHits', 'glassKills', 'glassBroke']) s[k] = s[k] || 0;   // and before Зеркальщица (C293)
  for (const k of ['snakeSeq', 'snakeN', 'snakeRings', 'snakeIn', 'snakeKills', 'snakeBest', 'snakeGrazed', 'snakeFlew']) s[k] = s[k] || 0; s.snakeSnd = s.snakeSnd ?? -9;   // before the golden snake (C328)
  for (const k of ['luchN', 'luchCast', 'luchBeats', 'luchBit', 'luchRan', 'luchKills', 'luchBest']) s[k] = s[k] || 0;   // before the splinter (C319)
  s.luchSnd = s.luchSnd ?? -9;
  for (const k of ['gusN', 'gusStamps', 'gusDanced', 'gusHits', 'gusKills', 'gusBest', 'gusReek']) s[k] = s[k] || 0;   // saves from before the psaltery (C310)
  s.beads = s.beads || []; s.beadOff = !!s.beadOff; for (const k of ['beadCd', 'beadRow', 'beadN', 'beadTrips', 'beadFell', 'beadKills', 'beadBest', 'beadGot', 'beadMend', 'beadEased']) s[k] = s[k] || 0;   // before Стеклянные бусы (C321)
  s.yawnT = s.yawnT ?? CONFIG.hero.yawn.first; s.yawnSnd = s.yawnSnd ?? -9; s.napSnd = s.napSnd ?? -9; s.dreamAt = s.dreamAt ?? -9; for (const k of ['yawnW', 'yawnLeft', 'yawnRow', 'yawnF', 'yawnBest', 'napHits', 'napFelled', 'dreamN', 'dreams', 'dreamSaved']) s[k] = s[k] || 0;   // before Сон-трава (C330)
  s.gild = s.gild || null; s.gildQ = s.gildQ || []; s.gildT = s.gildT ?? CONFIG.hero.gild.first; s.gildSnd = s.gildSnd ?? -9; for (const k of ['gildN', 'gildG', 'gildBest', 'gildBroke', 'gildHit', 'gildKills', 'gildFed', 'gildMend', 'gildNear']) s[k] = s[k] || 0;   // before Змеёвка (C329)
  s.tale = s.tale || null; for (const k of ['taleN', 'taleBites', 'taleBit', 'taleBest', 'taleBlown', 'taleLured', 'taleBonk', 'taleKills']) s[k] = s[k] || 0;   // before Сказочница (C320)
  for (const k of ['soloN', 'soloKicks', 'soloHit', 'soloKills', 'soloBest', 'soloDone']) s[k] = s[k] || 0;   // …and from before Гусляр (C311)
  for (const k of ['needleN', 'needleStitch', 'needlePulls', 'needlePulled', 'needleKills', 'needleBest', 'needleHid']) s[k] = s[k] || 0;   // saves from before the needle (C301)
  for (const k of ['hareN', 'hareHits', 'hareKills', 'hareBest']) s[k] = s[k] || 0;   // and before the sun's hare (C292)
  for (const k of ['broomN', 'broomCarried', 'broomHits', 'broomKills', 'broomGems', 'broomBest', 'broomMend']) s[k] = s[k] || 0;   // and before the besom (C282)
  s.helms = s.helms || []; for (const k of ['helmN', 'helmKicks', 'helmRises', 'helmHits', 'helmKills', 'helmChains', 'helmBest']) s[k] = s[k] || 0;   // and before the knight's helmet (C276)
  s.leaves = s.leaves || []; for (const k of ['leafN', 'leafLit', 'leafSwept', 'leafBlazed']) s[k] = s[k] || 0;   // and before Метельщица (C283)
  s.stubs = s.stubs || []; for (const k of ['stubN', 'stubStuck', 'stubPricked']) s[k] = s[k] || 0;   // and before Свечница (C275)
  for (const k of ['heronFlights', 'heronJabs', 'heronHits', 'heronFoes', 'heronKills', 'heronGulps']) s[k] = s[k] || 0;   // and before Цапля (C256)
  s.toadSnaps = s.toadSnaps || 0; if (s.toadSndT === undefined) s.toadSndT = -9;   // and before the toads' tongues (C257)
  s.cloth = s.cloth || null; s.clothSnd = s.clothSnd ?? -9; for (const k of ['clothSeq', 'clothN', 'clothSat', 'clothFed', 'clothAte', 'clothRolled', 'clothStruck', 'clothKills', 'clothChests', 'clothGold', 'clothBest', 'clothBare']) s[k] = s[k] || 0;   // and before Скатерть-самобранка (C326)
  s.fern = s.fern || null; s.fernPots = s.fernPots || []; s.fernQ = s.fernQ || []; s.fernSnd = s.fernSnd ?? -9; for (const k of ['fernSeq', 'fernN', 'fernTwined', 'fernBlooms', 'fernHits', 'fernKills', 'fernOuts', 'fernDug', 'fernGold', 'fernChests', 'fernBest']) s[k] = s[k] || 0;   // and before Цвет папоротника (C317)
  s.salute = s.salute || null; s.salRows = s.salRows || []; s.salOoh = s.salOoh ?? -9; for (const k of ['salSeq', 'salN', 'salSet', 'salSeen', 'salHits', 'salKills', 'salBirds', 'salBirdHits', 'salBest']) s[k] = s[k] || 0;   // and before Потешные огни (C308)
  s.sword = s.sword || null; for (const k of ['swordSeq', 'swordN', 'swordSwings', 'swordHits', 'swordFelled', 'swordShots', 'swordBest', 'swordLong', 'swordThrown']) s[k] = s[k] || 0;   // and before Меч-кладенец (C299)
  s.seine = s.seine || null; for (const k of ['seineN', 'seineCaught', 'seineFelled', 'seineStored', 'seineGems', 'seineBest', 'seineHauls']) s[k] = s[k] || 0;   // and before Невод (C290)
  for (const k of ['mortarN', 'mortarLands', 'mortarHits', 'mortarKills', 'mortarBest']) s[k] = s[k] || 0;   // and before Летучая ступа (C280)
  for (const k of ['packNext', 'packHowls', 'packRushes', 'packSprung', 'packBites', 'packCrashes', 'packDowned', 'packBest', 'packFelled', 'packScared']) s[k] = s[k] || 0;   // and before Седая волчица (C279)
  s.stoveAir = s.stoveAir || []; s.stoveSpit = s.stoveSpit || null;   // and before the stove (C334)
  for (const k of ['stoveT', 'stoveSeen', 'stoveBreaths', 'stoveEaten', 'stoveBites', 'stoveBaked', 'stoveLoaves', 'stoveCoals', 'stoveBurns', 'stoveFull', 'stoveStruck', 'stoveKills', 'stoveHungry']) s[k] = s[k] || 0;
  for (const k of ['mimeSeen', 'mimeDances', 'mimeCuts', 'mimeKills', 'mimeBroke', 'mimeDashed', 'mimeBumps', 'mimeBursts', 'mimeStruck', 'mimeShards', 'mimeOver']) s[k] = s[k] || 0;   // and before Передразница (C325)
  s.castleLast = s.castleLast ?? -1e9; for (const k of ['castleSeen', 'castleRuns', 'castleHits', 'castleTrod', 'castleKills', 'castleBest', 'castleCracks', 'castleProps']) s[k] = s[k] || 0;   // and before Каменная тура (C316)
  for (const k of ['elkNext', 'elkRages', 'elkCharges', 'elkGored', 'elkKills', 'elkHits', 'elkLeft', 'elkCalmed']) s[k] = s[k] || 0;   // and before Сохатый (C258)
  s.rugs = s.rugs || []; for (const k of ['rugN', 'rugNext', 'rugLoads', 'rugFlights', 'rugDrops', 'rugBrought', 'rugShot', 'rugFell', 'rugFellKills', 'rugShed', 'rugRides', 'rugLandHits']) s[k] = s[k] || 0;   // and before Шальной ковёр (C298)
  s.gaggles = s.gaggles || []; for (const k of ['gaggleN', 'gooseNext', 'gooseLots', 'gooseChases', 'gooseBites', 'gooseScares', 'gooseHits', 'gooseKills', 'gooseBest']) s[k] = s[k] || 0;   // and before Гуси (C307)
  s.plague = s.plague || null; for (const k of ['plagueN', 'plagueT', 'locNext', 'locLots', 'locStirs', 'locBreaks', 'locFlights', 'locHits', 'locBest', 'locFelled', 'locSwept', 'locHunts', 'locPecked']) s[k] = s[k] || 0;   // and before Саранча (C289)
  s.rookDives = s.rookDives || 0; s.rookPecks = s.rookPecks || 0; s.rookSndT = s.rookSndT ?? -9;   // and before the rooks at the glow (C250)
  s.mfQ = []; s.mfSndT = s.mfSndT ?? -9; for (const k of ['mfN', 'mfHits', 'mfKills']) s[k] = s[k] || 0;   // and before the misfire (C249)
  s.lshadeT = s.lshadeT ?? (MAPS[s.mapId].longshade ? s.t + 30 : 1e9); s.lshade = s.lshade || null; s.lshadeSndT = s.lshadeSndT ?? -9;   // and before the long shadow (C248)
  s.hatCd = s.hatCd ?? CONFIG.hero.hat.first; s.hatFace = s.hatFace || 1; s.hatAt = s.hatAt ?? -1e9; s.hatOff = s.hatOff ?? -1e9; for (const k of ['hatT', 'hatX', 'hatY', 'hatN', 'hatLost', 'hatBest', 'hatHid']) s[k] = s[k] || 0;   // and before Шапка-невидимка (C294)
  s.cuckT = s.cuckT ?? CONFIG.hero.cuckoo.first; s.cuckAt = s.cuckAt ?? -1e9; for (const k of ['cuckLeft', 'cuckBeat', 'cuckRush', 'cuckTk', 'cuckN', 'cuckCalls']) s[k] = s[k] || 0;   // and before the cuckoo clock (C285)
  for (const k of ['hornN', 'hornBlows', 'hornFoes', 'hornFrights', 'hornBest']) s[k] = s[k] || 0; s.hornAt = s.hornAt ?? -1e9;   // and before the hunting horn (C271)
  s.dwT = s.dwT ?? (MAPS[s.mapId].deadwood ? s.t + 30 : 1e9); s.dw = s.dw || null; for (const k of ['dwN', 'dwHits', 'dwFelled', 'dwCrushed', 'dwKills', 'dwHero', 'dwGone', 'dwBest']) s[k] = s[k] || 0;   // and before the dead trees (C270)
  s.samT = s.samT ?? (MAPS[s.mapId].samovar ? s.t + 30 : 1e9); s.samovar = s.samovar || null; for (const k of ['samN', 'samCones', 'samBoils', 'samCold', 'samHits', 'samKills', 'samBest', 'samShots', 'samTeas', 'briskT']) s[k] = s[k] || 0;   // and before the samovar (C284)
  s.smanT = s.smanT ?? (MAPS[s.mapId].snowman ? s.t + 30 : 1e9); s.sman = s.sman || null; s.smanBalls = s.smanBalls || []; for (const k of ['smanN', 'smanRolled', 'smanUp', 'smanBig', 'smanLost', 'smanShots', 'smanYeti', 'smanNudge', 'smanThrows', 'smanHits', 'smanKills', 'smanSpoilt', 'smanBest']) s[k] = s[k] || 0;   // and before the snowman (C297)
  s.drakeT = s.drakeT ?? (MAPS[s.mapId].drake ? s.t + 30 : 1e9); s.drake = s.drake || null; for (const k of ['drakeN', 'drakeTaken', 'drakeLost', 'drakeHatched', 'drakeWarm', 'drakeGulps', 'drakeBlows', 'drakeHits', 'drakeKills', 'drakeBest', 'drakeSips']) s[k] = s[k] || 0;   // and before the dragon's egg (C288)
  s.sundewT = s.sundewT ?? (MAPS[s.mapId].sundew ? s.t + 30 : 1e9); s.sundew = s.sundew || null; for (const k of ['dewN', 'dewEaten', 'dewBites', 'dewHits', 'dewBlooms', 'dewWithers', 'dewXp']) s[k] = s[k] || 0;   // and before the sundew (C278)
  s.organT = s.organT ?? (MAPS[s.mapId].organ ? s.t + 30 : 1e9); s.organ = s.organ || null; for (const k of ['organN', 'organNotes', 'organMiss', 'organBest', 'organHits', 'organKills', 'organRich', 'organFull', 'organLost']) s[k] = s[k] || 0;   // and before the crystal organ (C333)
  s.gateT = s.gateT ?? (MAPS[s.mapId].gate ? s.t + 30 : 1e9); s.gate = s.gate || null; s.gateSndT = s.gateSndT ?? -9; for (const k of ['gateN', 'gateRuns', 'gateSlams', 'gateCrushed', 'gateKills', 'gateBest', 'gateRich', 'gateLost', 'gateBreach', 'gateShots', 'gateStones']) s[k] = s[k] || 0;   // and before the fort's gates (C324)
  s.hutT = s.hutT ?? (MAPS[s.mapId].hut ? s.t + 30 : 1e9); s.hut = s.hut || null; for (const k of ['hutN', 'hutSat', 'hutLost', 'hutTrod', 'hutKicks', 'hutThumps', 'hutKills', 'hutPies', 'hutBest']) s[k] = s[k] || 0;   // and before the hut (C315)
  s.bkhT = s.bkhT ?? (MAPS[s.mapId].barkhan ? s.t + 30 : 1e9); s.bkh = s.bkh || null; for (const k of ['bkhN', 'bkhCuts', 'bkhHits', 'bkhKills', 'bkhBest', 'bkhGot', 'bkhWhole', 'bkhRich', 'bkhLost']) s[k] = s[k] || 0;   // and before the barkhan (C306)
  s.rickT = s.rickT ?? (MAPS[s.mapId].rick ? s.t + 30 : 1e9); s.rick = s.rick || null; for (const k of ['rickN', 'rickLit', 'rickByFoe', 'rickGone', 'rickSet', 'rickKills', 'rickEmbers', 'rickBest']) s[k] = s[k] || 0;   // and before the hay rick (C262)
  for (const k of ['leafPool', 'leafCalm', 'leafIn', 'leafMended', 'leafMends']) s[k] = s[k] || 0; s.leafOn = !!s.leafOn;   // and before Подорожник (C263)
  for (const k of ['lshadeN', 'lshadeHeld', 'lshadeBest']) s[k] = s[k] || 0;
  s.alarmT = s.alarmT ?? (MAPS[s.mapId].alarm ? s.t + 30 : 1e9); s.alarmOn = !!s.alarmOn; s.alarmEnd = s.alarmEnd || 0; s.alarm = s.alarm || 0; s.tollT = s.tollT || 0;
  s.alarms = s.alarms || 0; s.alarmEv = s.alarmEv || 0; s.alarmBest = s.alarmBest || 0;
  s.herdT = s.herdT ?? (MAPS[s.mapId].herd ? s.t + 30 : 1e9); s.herdLeft = s.herdLeft || 0; s.herdNext = s.herdNext || 0; s.herd = s.herd || null;
  s.herdN = s.herdN || 0; s.herds = s.herds || 0; s.herdEv = s.herdEv || 0; s.herdBest = s.herdBest || 0; s.trampled = s.trampled || 0;
  s.tideT = s.tideT ?? (MAPS[s.mapId].tide ? s.t + 30 : 1e9); s.tideOn = !!s.tideOn; s.tideEnd = s.tideEnd || 0; s.tide = s.tide || 0; s.tides = s.tides || 0; s.tideWet = !!s.tideWet; s.tidesDry = s.tidesDry || 0;
  s.avalT = s.avalT ?? (MAPS[s.mapId].avalanche ? s.t + 30 : 1e9); s.aval = s.aval || null; s.avalN = s.avalN || 0; s.avalanches = s.avalanches || 0; s.avalHits = s.avalHits || 0; s.avalDry = s.avalDry || 0; s.avalBest = s.avalBest || 0; s.buried = s.buried || 0;
  s.windT = s.windT ?? (MAPS[s.mapId].blizzard ? s.t + 30 : 1e9); s.windOn = !!s.windOn; s.windEnd = s.windEnd || 0; s.windDir = s.windDir || 1; s.wind = s.wind || 0; s.winds = s.winds || 0; s.windEv = s.windEv || 0; s.windBest = s.windBest || 0;
  s.rainHit = !!s.rainHit; s.rains = s.rains || 0; s.rainsDry = s.rainsDry || 0;
  s.altarN = s.altarN || 0; s.vowsKept = s.vowsKept || 0; s.kps = s.kps || 0; s.killsSeen = s.kills;
  s.endless = !!s.endless; s.endlessFrom = s.endlessFrom || 0; s.nextLord = s.nextLord || 0; s.lordsDown = s.lordsDown || 0;
  if (s.nightMin === undefined) s.nightMin = nightMinute(s);
  s.dashCd = s.dashCd || 0; s.spareCd = s.spareCd || 0; s.spareMax = s.spareMax || 0; s.spareUsed = s.spareUsed || 0; s.dashSpare = s.dashSpare ?? (s.stats.dashMore || 0); s.hero.dashT = 0; s.hero.vx = s.hero.vx || 0; s.hero.vy = s.hero.vy || 0; s.hero.slip = s.hero.slip || 0;
  s.hurtBy = s.hurtBy || {}; s.lastHurt = s.lastHurt || null; s.dodges = s.dodges || 0;
  s.melted = s.melted || 0; s.blown = s.blown || 0; s.gathered = s.gathered || 0; s.stillT = s.stillT || 0; s.lullOn = !!s.lullOn; s.beastOn = !!s.beastOn; s.beastAt = s.beastAt ?? -9; s.beastT = s.beastT || 0; s.shadeBlinks = s.shadeBlinks || 0;
  s.boulders = s.boulders || 0; s.boulderHits = s.boulderHits || 0;
  s.cones = s.cones || 0; s.coneHops = s.coneHops || 0; s.coneHits = s.coneHits || 0; s.coneHopHits = s.coneHopHits || 0; if (s.lastCone === undefined) s.lastCone = -1e9;
  s.lastDam = s.lastDam ?? -9; s.damId = s.damId || 0; s.dams = s.dams || 0; s.damLogs = s.damLogs || 0; s.damBumpT = s.damBumpT || 0; s.damFoeT = s.damFoeT || 0;
  s.lastMuck = s.lastMuck ?? -9; s.mucks = s.mucks || 0; s.muckHits = s.muckHits || 0; s.lastRing = s.lastRing ?? -9; s.lastBlow = s.lastBlow ?? -1e9; s.lastWhirl = s.lastWhirl ?? -1e9; s.whirls = s.whirls || 0; s.whirlHits = s.whirlHits || 0; s.whirlFoes = s.whirlFoes || 0; s.blows = s.blows || 0; s.blowHits = s.blowHits || 0; s.blownBy = s.blownBy || 0; s.blownAt = s.blownAt ?? -1e9; s.rings = s.rings || 0; s.ringHits = s.ringHits || 0; s.ringGaps = s.ringGaps || 0; s.flailHits = s.flailHits || 0; s.vineLatches = s.vineLatches || 0; s.vineSips = s.vineSips || 0; s.vineHealed = s.vineHealed || 0; s.discThrows = s.discThrows || 0; s.discGlances = s.discGlances || 0; s.discPearls = s.discPearls || 0; s.full = s.full ?? CONFIG.hunger.max; s.starveT = s.starveT || 0; s.starved = s.starved || 0; s.starveDmg = s.starveDmg || 0; s.fed = s.fed || 0;
  s.trail = Array.isArray(s.trail) ? s.trail : []; s.heel = s.heel || null; s.heelFrom = s.heelFrom || 0; s.heelHits = s.heelHits || 0; s.heelWarn = !!s.heelWarn;
  if (!Array.isArray(s.trace)) { s.trace = []; s.traceLow = 1; s.traceEvery = CONFIG.trace.every; s.traceT = s.t + CONFIG.trace.every; s.marks = []; s.brinks = 0; s.brink = false; } for (const g of s.gems) if (g.born === undefined) g.born = s.t;
  if (!Array.isArray(s.chestQ)) s.chestQ = [];
  s.kitLeft = s.kitLeft || 0; s.kitTurn = !!s.kitTurn; s.kitsOpened = s.kitsOpened || 0;
  s.rerollsUsed = s.rerollsUsed || 0; s.banishesUsed = s.banishesUsed || 0; s.banned = s.banned || []; s.offer = s.offer || null; s.fatePick = s.fatePick ?? null; s.fated = s.fated || 0;
  s.challenges = (s.challenges || []).filter(id => CHALLENGES[id]);
  recalcStats(s);
  s.buildVersion++;
  return s;
}

// ---------- achievements ----------

function runStats(s, meta) {
  return { t: s.t, kills: s.kills, level: s.level, gold: s.gold, bossKills: s.bossKills, evolutions: s.evolutions,
    cleanT: s.firstHurt === null ? s.t : s.firstHurt, won: s.won ? 1 : 0, night: s.endless ? s.t : 0, wonPass: s.won && s.mapId === 'pass' ? 1 : 0, wonAsh: s.won && s.mapId === 'ash' ? 1 : 0, wonMarsh: s.won && s.mapId === 'marsh' ? 1 : 0, wonRuins: s.won && s.mapId === 'ruins' ? 1 : 0, wonMines: s.won && s.mapId === 'mines' ? 1 : 0, wonDunes: s.won && s.mapId === 'dunes' ? 1 : 0, wonField: s.won && s.mapId === 'field' ? 1 : 0,
    wonTrials: s.won ? (s.challenges || []).length : 0, wonDark: s.won && (s.challenges || []).includes('dark') ? 1 : 0, wonFate: s.won && (s.challenges || []).includes('fate') ? 1 : 0, wonRestless: s.won && (s.challenges || []).includes('restless') ? 1 : 0, wonStare: s.won && (s.challenges || []).includes('stare') ? 1 : 0, wonBelt: s.won && (s.challenges || []).includes('belt') ? 1 : 0, wonGiant: s.won && (s.challenges || []).includes('giant') ? 1 : 0, wonOdd: s.won && (s.challenges || []).includes('odd') ? 1 : 0, wonApart: s.won && (s.challenges || []).includes('apart') ? 1 : 0, wonSnares: s.won && (s.challenges || []).includes('snares') ? 1 : 0, wonPouch: s.won && (s.challenges || []).includes('pouch') ? 1 : 0, wonScars: s.won && (s.challenges || []).includes('scars') ? 1 : 0, wonShy: s.won && (s.challenges || []).includes('shy') ? 1 : 0, wonClosing: s.won && (s.challenges || []).includes('closing') ? 1 : 0, wonMoon: s.won && (s.challenges || []).includes('moon') ? 1 : 0, wonSeasoned: s.won && (s.challenges || []).includes('seasoned') ? 1 : 0, wonLone: s.won && (s.challenges || []).includes('lone') ? 1 : 0, wonPowder: s.won && (s.challenges || []).includes('powder') ? 1 : 0, wonMelt: s.won && (s.challenges || []).includes('melt') ? 1 : 0, wonIce: s.won && (s.challenges || []).includes('ice') ? 1 : 0, wonHeels: s.won && (s.challenges || []).includes('heels') ? 1 : 0, wonHunger: s.won && (s.challenges || []).includes('hunger') ? 1 : 0, beasts: beastsKnown(meta, s).length, witnessed: witnessed(meta), evoKinds: evolutionsKnown(meta, s).length,
    castleBest: s.castleBest || 0, mimeBroke: s.mimeBroke || 0, stoveFull: s.stoveFull || 0, gateBest: s.gateBest || 0, organFull: s.organFull || 0, hutSat: s.hutSat || 0, gooseBest: s.gooseBest || 0, rugRides: s.rugRides || 0, mortarBest: s.mortarBest || 0, fernBest: s.fernBest || 0, yawnBest: s.yawnBest || 0, clothBest: s.clothBest || 0, seineBest: s.seineBest || 0, swordBest: s.swordBest || 0, salBest: s.salBest || 0, salBirds: s.salBirds || 0, traderBuys: s.traderBuys || 0, shards: s.shards || 0, heroesWon: heroesWon(meta, s), magpies: ((meta && meta.beasts && meta.beasts.magpie) || 0) + ((s.killsBy && s.killsBy.magpie) || 0), vows: s.vowsKept || 0, rainsDry: s.rainsDry || 0, herdBest: s.herdBest || 0, thunderBest: Math.max(s.thunderBest || 0, s.thunder && s.thunder.out < 0 ? s.thunder.kills : 0), caveBest: s.caveBest || 0, helmBest: s.helmBest || 0, gasBest: s.gasBest || 0, veinDone: s.veinDone || 0, funnelBest: s.funnelBest || 0, fairies: s.fairyDone || 0, wispChains: s.wispChains || 0, dewBlooms: s.dewBlooms || 0, samTeas: s.samTeas || 0, drakeHatched: s.drakeHatched || 0, smanBig: s.smanBig || 0, bkhRich: s.bkhRich || 0, murkBest: Math.max(s.murkBest || 0, s.murk ? s.murk.most : 0), watchHeld: s.watchHeld || 0, sailBest: Math.max(s.sailBest || 0, s.sail && s.sail.ride ? s.sail.rams : 0), alarmBest: Math.max(s.alarmBest || 0, s.alarmOn ? s.alarmEv || 0 : 0), tidesDry: s.tidesDry || 0, avalDry: s.avalDry || 0, windBest: Math.max(s.windBest || 0, s.windOn ? s.windEv || 0 : 0), eliteKinds: (s.eliteKinds || []).length,
    streak: s.daily && meta && meta.daily && meta.daily.last === s.daily ? meta.daily.streak : 0,
    shook: s.ticksShook || 0, chainsClean: s.chainsClean || 0, songsMissed: s.songsMissed || 0, dodges: s.dodges || 0, blown: s.blown || 0, unpricked: s.mapId === 'forest' && !(s.hurtBy && s.hurtBy.hedgehog > 0) ? s.t : 0, untouched: s.mapId === 'dunes' && !(s.diveHits > 0) ? s.t : 0, quiet: s.mapId === 'ruins' && !(s.horns > 0) ? s.t : 0 };
}
// marks newly reached achievements in meta, pays their gold, returns their ids
function checkAchievements(s, meta) {
  const st = runStats(s, meta), fresh = [];
  meta.ach = meta.ach || [];
  for (const id in ACHIEVEMENTS) {
    const a = ACHIEVEMENTS[id];
    if (meta.ach.includes(id) || !(st[a.stat] >= a.goal)) continue;
    meta.ach.push(id); meta.gold += a.gold; fresh.push(id);
  }
  return fresh;
}

// Цель забега: one achievement the player pinned (sr_meta.aim: { id, best }, `best` over the runs since). How far this run
// has come (`v` of `goal`), what it lacks for it at all (`need`: 'map' or 'chal'), whether a slip has already `lost` it,
// and whether its count moves during a run (`live`: a win, the streak of days or the heroes' wins do not)
const AIM_STILL = ['wonTrials', 'heroesWon', 'streak'], AIM_ALL = ['beasts', 'witnessed', 'evoKinds', 'magpies'];   // the second: added up over all runs
function aimState(s, meta, id, st = runStats(s, meta)) {
  const a = ACHIEVEMENTS[id], ch = s.challenges || [];
  const need = a.maps && !a.maps.includes(s.mapId) ? 'map' : a.chal ? (ch.includes(a.chal) ? null : 'chal') : a.stat === 'wonTrials' && ch.length < a.goal ? 'chal' : null;
  const lost = !need && (a.stat === 'cleanT' ? s.firstHurt !== null && s.firstHurt < a.goal : a.stat === 'untouched' ? s.diveHits > 0
    : a.stat === 'unpricked' ? !!s.hurtBy && s.hurtBy.hedgehog > 0 : a.stat === 'quiet' ? s.horns > 0 : false);
  return { v: Math.min(a.goal, Math.floor(st[a.stat] || 0)), goal: a.goal, need, lost, live: a.goal > 1 && !AIM_STILL.includes(a.stat) };
}
// the achievement of a single run this one came nearest to without getting it (at least `CONFIG.aimNear` of the way), or null
function aimNear(s, meta) {
  const st = runStats(s, meta);
  let best = null, bk = CONFIG.aimNear;
  for (const id in ACHIEVEMENTS) {
    if ((meta.ach || []).includes(id) || AIM_ALL.includes(ACHIEVEMENTS[id].stat)) continue;
    const A = aimState(s, meta, id, st), k = A.v / A.goal;
    if (A.live && !A.need && k < 1 && (best ? k > bk : k >= bk)) { best = id; bk = k; }
  }
  return best;
}
// the run is over: the pinned goal keeps the best count so far; reached, it is let go
function bankAim(s, meta) {
  const m = meta.aim;
  if (!m) return;
  if ((meta.ach || []).includes(m.id)) { meta.aim = null; return; }
  m.best = Math.max(m.best || 0, aimState(s, meta, m.id).v);
}

// ---------- bestiary ----------
// Kills per enemy type across runs live in meta.beasts; a type is known after the first kill.
function beastsKnown(meta, s) {
  const b = (meta && meta.beasts) || {}, run = (s && s.killsBy) || {};
  return Object.keys(ENEMIES).filter(id => b[id] || run[id]);
}
// Очевидец: the map events and elite gifts met over all runs (main counts both in sr_meta the moment they first come)
function witnessed(meta) {
  const ev = (meta && meta.evs) || {}, gf = (meta && meta.gifts) || {};
  return Object.keys(ev).filter(id => ev[id] > 0).length + Object.keys(CONFIG.elite.traits).filter(id => gf[id] > 0).length;
}
// ---------- Оружейная: weapons held and evolutions made over all runs ----------
// ids held this run; an evolution counts its base weapon too
function armsOfRun(s) {
  const out = new Set();
  for (const w of armsOf(s)) { out.add(w.id); if (WEAPONS[w.id] && WEAPONS[w.id].from) out.add(WEAPONS[w.id].from); }
  return [...out];
}
// banked once per weapon per run, even when Вечная ночь banks the run twice
function bankArms(s, meta) {
  meta.arms = meta.arms || {};
  s.armsBanked = s.armsBanked || [];
  for (const id of armsOfRun(s)) {
    if (!WEAPONS[id] || s.armsBanked.includes(id)) continue;
    meta.arms[id] = (meta.arms[id] || 0) + 1; s.armsBanked.push(id);
  }
}
// Мастерство оружия: a weapon's kills over all runs, its evolution's counted for it (armBase), give it ranks at
// CONFIG.mastery.steps. bankMastery adds what this run has not banked yet (a night after the win banks again), pays
// each rank's gold into meta.gold and returns the new ranks [{ id, rank, gold }]
function armBase(id) { return (WEAPONS[id] && WEAPONS[id].from) || id; }
function masteryRank(n) { return CONFIG.mastery.steps.filter(st => n >= st).length; }
function masteryOfRun(s, meta) {   // what each base weapon would stand at if the run were banked now
  const K = (meta && meta.armKills) || {}, B = s.killsWBanked || {}, out = {};
  for (const id in s.killsW || {}) { const b = armBase(id); out[b] = (b in out ? out[b] : K[b] || 0) + s.killsW[id] - (B[id] || 0); }
  return out;
}
function bankMastery(s, meta) {
  const K = meta.armKills = meta.armKills || {}, M = CONFIG.mastery, now = masteryOfRun(s, meta), out = [];
  for (const b in now) {
    const r0 = masteryRank(K[b] || 0), r1 = masteryRank(now[b]);
    K[b] = now[b];
    for (let r = r0 + 1; r <= r1; r++) { meta.gold += M.gold[r - 1]; out.push({ id: b, rank: r, gold: M.gold[r - 1] }); }
  }
  s.killsWBanked = { ...s.killsW };
  return out;
}
function evolutionsKnown(meta, s) {
  const a = (meta && meta.arms) || {}, run = s ? armsOfRun(s) : [];
  return Object.keys(WEAPONS_EVOLVED).filter(id => a[id] || run.includes(id));
}
// ---------- Летопись: the last runs and the records of each map ----------
// One entry per run. A run that goes on into Вечная ночь keeps the entry banked at the win
// (its id rides along in s.chronId) and updates it when the night ends.
function chronicleEntry(s, result, day, gold) {
  let top = null, most = 0;
  for (const id in s.dmgBy || {}) if (s.dmgBy[id] > most) { most = s.dmgBy[id]; top = id; }
  return { day, r: result, h: s.heroId, m: s.mapId, t: Math.round(s.t), lv: s.level, k: s.kills, g: gold,
    w: armsOf(s).map(w => w.id), top, c: (s.challenges || []).slice(), dy: s.daily ? 1 : 0,
    td: Math.round(most), n: s.endless ? Math.round(s.t - s.endlessFrom) : 0, st: s.streakBest || 0, lords: s.lordsDown || 0, by: !s.ended && (!s.won || s.endless) ? s.lastHurt || null : null };   // who struck the last blow of a fall
}
// runs, wins and the longest run of each hero; an older save rebuilds them from the runs it still keeps
function heroRecs(meta) {
  const R = meta.recs = meta.recs || {};
  if (!R.heroes) {
    R.heroes = {};
    for (const e of meta.runs || []) {
      const hr = R.heroes[e.h] = R.heroes[e.h] || { runs: 0, wins: 0, best: 0 };
      hr.runs++; if (e.r === 'win' || e.r === 'night') hr.wins++; hr.best = Math.max(hr.best, e.t || 0);
    }
  }
  return R.heroes;
}
// how many heroes have beaten the Dusk Lord, this run's hero included once it has
function heroesWon(meta, s) {
  const H = meta ? heroRecs(meta) : {}, ids = new Set(Object.keys(H).filter(id => HEROES[id] && H[id].wins > 0));
  if (s && s.won) ids.add(s.heroId);
  return ids.size;
}
// Рекорды: the best of all runs by each measure (foes beaten, level, gold, the damage of one weapon, the length of
// Вечная ночь), with the hero, the map and the day (meta.recs.top); an older save starts them from the runs it keeps
const REC_KEYS = ['k', 'lv', 'g', 'td', 'n', 'st'];   // …and Серия, the most foes beaten in one streak
function bankRecords(top, e) {
  for (const k of REC_KEYS) if ((e[k] || 0) > ((top[k] || {}).v || 0)) top[k] = { v: e[k], h: e.h, m: e.m, day: e.day, ...(k === 'td' && e.top ? { w: e.top } : {}) };
}
function runRecords(meta) {
  const R = meta.recs = meta.recs || {};
  if (!R.top) { R.top = {}; for (const e of (meta.runs || []).slice().reverse()) bankRecords(R.top, e); }
  return R.top;
}
function bankChronicle(s, meta, e) {
  const R = meta.recs = meta.recs || {};
  R.n = R.n || 0; R.time = R.time || 0; R.kills = R.kills || 0; R.maps = R.maps || {};
  const mr = R.maps[e.m] = R.maps[e.m] || { runs: 0, wins: 0, best: 0 };
  const H = heroRecs(meta), hr = H[e.h] = H[e.h] || { runs: 0, wins: 0, best: 0 };
  meta.runs = meta.runs || [];
  const prev = s.chronId ? meta.runs.find(x => x.id === s.chronId) : null;
  if (prev) {   // the night after a win: one run, one line
    R.time += e.t - prev.t; R.kills += e.k - prev.k;
    Object.assign(prev, e, { id: prev.id, r: 'night', g: prev.g + e.g });
  } else {
    R.n++; R.time += e.t; R.kills += e.k;
    mr.runs++; if (e.r === 'win') mr.wins++;
    hr.runs++; if (e.r === 'win') hr.wins++;
    e.id = R.n; s.chronId = e.id;
    meta.runs.unshift(e);
    meta.runs.length = Math.min(meta.runs.length, CONFIG.chronicle.keep);
  }
  mr.best = Math.max(mr.best, e.t); hr.best = Math.max(hr.best, e.t);
  bankRecords(runRecords(meta), prev || e);
}
function bankBeasts(s, meta, fell = false) {
  meta.beasts = meta.beasts || {};
  for (const [id, n] of Object.entries(s.killsBy || {})) if (ENEMIES[id]) meta.beasts[id] = (meta.beasts[id] || 0) + n;
  // the health each foe took from the hero (only what is not banked yet: a night after the win banks a second time),
  // and, after a fall, who struck the last blow (map events too: their pages in the bestiary show it)
  const W = meta.wounds = meta.wounds || {}, done = s.hurtBanked || {};
  for (const [id, v] of Object.entries(s.hurtBy || {})) {
    const d = v - (done[id] || 0);
    if (d > 0) W[id] = Math.round(((W[id] || 0) + d) * 10) / 10;
  }
  s.hurtBanked = { ...(s.hurtBy || {}) };
  if (fell && ENEMIES[s.lastHurt]) { const F = meta.felled = meta.felled || {}; F[s.lastHurt] = (F[s.lastHurt] || 0) + 1; }
}
// maps where a type turns up: in the roster, as a swarm or as the guardian; the final boss comes everywhere
function beastMaps(id) {
  if (ENEMIES[id].egg) return beastMaps(ENEMIES[id].egg.by);   // an egg turns up where the one who lays it does
  return Object.keys(MAPS).filter(m => ENEMIES[id].final || ENEMIES[id].thief || ENEMIES[id].mimic || MAPS[m].roster.includes(id) || MAPS[m].swarm.includes(id) || MAPS[m].boss === id);
}

// ---------- Поручения дня ----------
function strHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// the day's three goals: one of each tier, of three different kinds, the same all day long
function questPlan(day, meta) {
  const rng = makeRng(strHash('quests:' + day)), pool = [], C = CONFIG.quests;
  for (const [k, Q] of Object.entries(QUESTS)) for (const [goal, tier, text] of Q.goals) pool.push({ k, goal, tier, text });
  const maps = Object.keys(MAPS).filter(id => id !== 'forest' && mapUnlocked(meta, id));
  const heroes = Object.keys(HEROES).filter(id => id !== 'wanderer' && heroUnlocked(meta, id));
  if (maps.length) { const id = maps[Math.floor(rng() * maps.length)]; pool.push({ k: 'map', arg: id, goal: C.map, tier: 1, text: `Продержись 5 минут на карте «${MAPS[id].name}»` }); }
  if (heroes.length) { const id = heroes[Math.floor(rng() * heroes.length)]; pool.push({ k: 'hero', arg: id, goal: C.hero, tier: 0, text: `Продержись 5 минут за героя «${HEROES[id].name}»` }); }
  const list = [];
  for (const tier of [0, 1, 2]) {
    const opts = pool.filter(q => q.tier === tier && !list.some(o => o.k === q.k));
    const q = opts[Math.floor(rng() * opts.length)];
    list.push({ k: q.k, arg: q.arg, goal: q.goal, tier, text: q.text, best: 0, done: false });
  }
  return { day, list, bonus: false };
}
function questValue(q, s) {
  const Q = QUESTS[q.k];
  switch (Q && Q.by) {
    case 'kills': return s.kills;
    case 't': return s.t;
    case 'level': return s.level;
    case 'bossKills': return s.bossKills;
    case 'evolutions': return s.evolutions;
    case 'gold': return s.gold;
    case 'clean': return s.firstHurt === null ? s.t : s.firstHurt;
    case 'traderBuys': return s.traderBuys || 0;
    case 'vows': return s.vowsKept || 0;
    case 'shards': return s.shards || 0;
    case 'props': return s.propsBroken || 0;   // lanterns broken (a false lantern woken is not one)
    case 'dodges': return s.dodges || 0;   // near misses
    case 'eliteKinds': return (s.eliteKinds || []).length;   // different elite gifts beaten
    case 'beast': return (s.killsBy && s.killsBy[Q.type]) || 0;
    case 'map': return s.mapId === q.arg ? s.t : 0;
    case 'hero': return s.heroId === q.arg ? s.t : 0;
  }
  return 0;
}
// raises the day's best values from the run, pays the goals just reached; returns them (null for the all-three bonus)
function checkQuests(s, meta) {
  const Q = meta.quests, fresh = [];
  if (!Q || !Q.list) return fresh;
  for (const q of Q.list) {
    if (q.done) continue;
    const v = questValue(q, s);
    if (v > q.best) q.best = v;
    if (v >= q.goal) { q.done = true; q.best = q.goal; meta.gold += CONFIG.quests.gold[q.tier]; fresh.push(q); }
  }
  if (!Q.bonus && Q.list.every(q => q.done)) { Q.bonus = true; meta.gold += CONFIG.quests.bonus; fresh.push(null); }
  return fresh;
}

function mapUnlocked(meta, id) { return MAPS[id].cost === 0 || (meta.maps || []).includes(id); }
function mapBuy(meta, id) {
  if (mapUnlocked(meta, id) || meta.gold < MAPS[id].cost) return false;
  meta.gold -= MAPS[id].cost;
  meta.maps = [...(meta.maps || []), id];
  return true;
}
// surviving long enough on any map opens the maps that ask for it; returns the newly opened ids
function mapsEarned(meta, survived) {
  const fresh = Object.keys(MAPS).filter(id => !mapUnlocked(meta, id) && MAPS[id].unlockAt && survived >= MAPS[id].unlockAt);
  if (fresh.length) meta.maps = [...(meta.maps || []), ...fresh];
  return fresh;
}

function heroUnlocked(meta, id) { return HEROES[id].cost === 0 || (meta.heroes || []).includes(id); }
function heroBuy(meta, id) {
  if (heroUnlocked(meta, id) || meta.gold < HEROES[id].cost) return false;
  meta.gold -= HEROES[id].cost;
  meta.heroes = [...(meta.heroes || []), id];
  return true;
}

function shrineCanBuy(meta, id) {
  const lvl = meta.levels[id] || 0, def = SHRINE[id];
  return lvl < def.max && meta.gold >= shrineCost(id, lvl + 1);
}

function shrineBuy(meta, id) {
  if (!shrineCanBuy(meta, id)) return false;
  const lvl = meta.levels[id] || 0;
  meta.gold -= shrineCost(id, lvl + 1);
  meta.levels[id] = lvl + 1;
  return true;
}
